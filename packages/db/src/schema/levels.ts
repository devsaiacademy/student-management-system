import { sql } from "drizzle-orm";
import {
  foreignKey,
  integer,
  pgPolicy,
  pgTable,
  primaryKey,
  serial,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

import { courses } from "./courses";

// Admin-managed level catalogue (replaces the old hard-coded `level` enum).
// Enrollments store the level by name, like they do for courses.
export const levels = pgTable(
  "levels",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 50 }).notNull().unique(),
    // Controls dropdown and chart order; lower comes first.
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  () => [
    pgPolicy("levels_select_policy", {
      for: "select",
      to: "authenticated",
      using: sql`true`,
    }),
    pgPolicy("levels_insert_policy", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`public.current_user_role() IN ('admin', 'super_admin')`,
    }),
    pgPolicy("levels_update_policy", {
      for: "update",
      to: "authenticated",
      using: sql`public.current_user_role() IN ('admin', 'super_admin')`,
    }),
    pgPolicy("levels_delete_policy", {
      for: "delete",
      to: "authenticated",
      using: sql`public.current_user_role() IN ('admin', 'super_admin')`,
    }),
  ]
).enableRLS();

// Which levels a course offers. The Add Student level dropdown only lists the
// levels linked to the selected course.
export const courseLevels = pgTable(
  "course_levels",
  {
    courseId: integer("course_id").notNull(),
    levelId: integer("level_id").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.courseId, table.levelId] }),
    foreignKey({
      columns: [table.courseId],
      foreignColumns: [courses.id],
      name: "course_levels_course_id_fk",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.levelId],
      foreignColumns: [levels.id],
      name: "course_levels_level_id_fk",
    }).onDelete("cascade"),
    pgPolicy("course_levels_select_policy", {
      for: "select",
      to: "authenticated",
      using: sql`true`,
    }),
    pgPolicy("course_levels_insert_policy", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`public.current_user_role() IN ('admin', 'super_admin')`,
    }),
    pgPolicy("course_levels_delete_policy", {
      for: "delete",
      to: "authenticated",
      using: sql`public.current_user_role() IN ('admin', 'super_admin')`,
    }),
  ]
).enableRLS();
