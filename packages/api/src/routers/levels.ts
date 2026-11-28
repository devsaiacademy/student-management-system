import { db } from "@student-management-system/db";
import { courses } from "@student-management-system/db/schema/courses";
import { enrollments } from "@student-management-system/db/schema/enrollment";
import {
  courseLevels,
  levels,
} from "@student-management-system/db/schema/levels";
import { TRPCError } from "@trpc/server";
import { asc, eq, max } from "drizzle-orm";
import z from "zod";

import { adminProcedure, protectedProcedure, router } from "../index";
import { levelInputSchema } from "../schemas/level";

const idSchema = z.object({ id: z.number().int().positive() });

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

function translateUniqueViolation(error: unknown): never {
  const message = error instanceof Error ? error.message : "";
  if (message.includes("levels_name_unique")) {
    throw new TRPCError({
      code: "CONFLICT",
      message: "A level with this name already exists",
    });
  }
  if (error instanceof TRPCError) {
    throw error;
  }
  throw new TRPCError({
    code: "INTERNAL_SERVER_ERROR",
    message: message || "Failed to save level",
    cause: error,
  });
}

async function replaceCourseLinks(
  tx: Tx,
  levelId: number,
  courseIds: number[]
) {
  await tx.delete(courseLevels).where(eq(courseLevels.levelId, levelId));
  const uniqueIds = [...new Set(courseIds)];
  if (uniqueIds.length === 0) {
    return;
  }
  await tx
    .insert(courseLevels)
    .values(uniqueIds.map((courseId) => ({ courseId, levelId })));
}

function translateLinkError(error: unknown): never {
  const message = error instanceof Error ? error.message : "";
  if (message.includes("course_levels_course_id_fk")) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message:
        "One of the selected courses no longer exists. Refresh and try again.",
    });
  }
  translateUniqueViolation(error);
}

export const levelsRouter = router({
  // Every level with the ids of the courses that offer it.
  list: protectedProcedure.query(async () => {
    const [levelRows, linkRows] = await Promise.all([
      db
        .select({ id: levels.id, name: levels.name })
        .from(levels)
        .orderBy(asc(levels.sortOrder), asc(levels.name)),
      db
        .select({
          levelId: courseLevels.levelId,
          courseId: courseLevels.courseId,
        })
        .from(courseLevels),
    ]);

    const courseIdsByLevel = new Map<number, number[]>();
    for (const link of linkRows) {
      const ids = courseIdsByLevel.get(link.levelId) ?? [];
      ids.push(link.courseId);
      courseIdsByLevel.set(link.levelId, ids);
    }

    return levelRows.map((level) => ({
      ...level,
      courseIds: courseIdsByLevel.get(level.id) ?? [],
    }));
  }),

  // Level names offered by one course, for the Add Student dropdown.
  forCourse: protectedProcedure
    .input(z.object({ course: z.string().trim().min(1).max(100) }))
    .query(async ({ input }) => {
      const rows = await db
        .select({ name: levels.name })
        .from(levels)
        .innerJoin(courseLevels, eq(courseLevels.levelId, levels.id))
        .innerJoin(courses, eq(courses.id, courseLevels.courseId))
        .where(eq(courses.name, input.course))
        .orderBy(asc(levels.sortOrder), asc(levels.name));
      return rows.map((row) => row.name);
    }),

  create: adminProcedure.input(levelInputSchema).mutation(async ({ input }) => {
    try {
      return await db.transaction(async (tx) => {
        // New levels go to the end of the list.
        const [last] = await tx
          .select({ value: max(levels.sortOrder) })
          .from(levels);
        const [inserted] = await tx
          .insert(levels)
          .values({ name: input.name, sortOrder: (last?.value ?? 0) + 1 })
          .returning({ id: levels.id, name: levels.name });
        if (!inserted) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to save level",
          });
        }
        await replaceCourseLinks(tx, inserted.id, input.courseIds);
        return inserted;
      });
    } catch (error) {
      translateLinkError(error);
    }
  }),

  update: adminProcedure
    .input(idSchema.extend(levelInputSchema.shape))
    .mutation(async ({ input }) => {
      try {
        return await db.transaction(async (tx) => {
          const [current] = await tx
            .select({ name: levels.name })
            .from(levels)
            .where(eq(levels.id, input.id))
            .for("update")
            .limit(1);
          if (!current) {
            throw new TRPCError({
              code: "NOT_FOUND",
              message: "Level not found",
            });
          }

          const [updated] = await tx
            .update(levels)
            .set({ name: input.name })
            .where(eq(levels.id, input.id))
            .returning({ id: levels.id, name: levels.name });

          // Enrollments store the level by name, so a rename carries over to
          // existing students.
          if (updated && current.name !== input.name) {
            await tx
              .update(enrollments)
              .set({ level: input.name })
              .where(eq(enrollments.level, current.name));
          }

          await replaceCourseLinks(tx, input.id, input.courseIds);
          return updated;
        });
      } catch (error) {
        translateLinkError(error);
      }
    }),

  delete: adminProcedure.input(idSchema).mutation(async ({ input }) => {
    const [deleted] = await db
      .delete(levels)
      .where(eq(levels.id, input.id))
      .returning({ id: levels.id });
    if (!deleted) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Level not found" });
    }
    return deleted;
  }),
});
