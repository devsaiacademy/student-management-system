"use client";

import type { UserRole } from "@student-management-system/db/schema/constants";
import { Button } from "@student-management-system/ui/components/button";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";

import { trpc } from "@/utils/trpc";

import { CourseCard } from "./course-card";
import { CourseFormDialog } from "./course-form-dialog";
import { DeleteCourseDialog } from "./delete-course-dialog";

type Course = {
  id: number;
  name: string;
  description: string;
};

type Level = {
  id: number;
  name: string;
  courseIds: number[];
};

type CoursesManagerProps = {
  callerRole: UserRole;
  initialCourses: Course[];
  initialLevels: Level[];
};

export function CoursesManager({
  callerRole,
  initialCourses,
  initialLevels,
}: CoursesManagerProps) {
  const queryClient = useQueryClient();
  // Only admin and super_admin can mutate courses. Staff (and any other
  // role that reaches this page) see a read-only list. The tRPC procedures
  // re-check the role server-side, so this is purely UX.
  const canManage = callerRole === "admin" || callerRole === "super_admin";

  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [deleting, setDeleting] = useState<Course | null>(null);

  const coursesQuery = useQuery({
    ...trpc.courses.list.queryOptions(),
    initialData: initialCourses,
  });
  const courses = coursesQuery.data ?? initialCourses;

  const levelsQuery = useQuery({
    ...trpc.levels.list.queryOptions(),
    initialData: initialLevels,
  });
  // Level names per course, in the levels' own order (list is pre-sorted).
  const levelNamesByCourse = new Map<number, string[]>();
  for (const level of levelsQuery.data ?? initialLevels) {
    for (const courseId of level.courseIds) {
      const names = levelNamesByCourse.get(courseId) ?? [];
      names.push(level.name);
      levelNamesByCourse.set(courseId, names);
    }
  }

  const invalidate = () => {
    void queryClient.invalidateQueries({
      queryKey: trpc.courses.list.queryOptions().queryKey,
    });
    // Deleting a course drops its level links.
    void queryClient.invalidateQueries({
      queryKey: trpc.levels.pathKey(),
    });
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex justify-center px-6 py-5 md:px-12">
        <h1 className="text-lg font-medium text-foreground">Courses</h1>
      </header>

      <div className="flex-1 overflow-y-auto px-6 pt-1 pb-6 md:px-12">
        {courses.length === 0 ? (
          <div className="flex items-center justify-center py-20 text-sm text-muted-foreground">
            {canManage ? (
              <>
                No courses yet. Click{" "}
                <strong className="mx-1 font-medium">+ Add Course</strong> to
                add one.
              </>
            ) : (
              "No courses available yet."
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((course, index) => (
              <CourseCard
                canManage={canManage}
                course={course}
                index={index}
                key={course.id}
                levelNames={levelNamesByCourse.get(course.id) ?? []}
                onDelete={() => setDeleting(course)}
                onEdit={() => setEditing(course)}
              />
            ))}
          </div>
        )}
      </div>

      {canManage ? (
        <footer className="flex justify-end px-6 py-4 md:px-12">
          <Button
            className="h-10 rounded-[8px] px-4 text-sm"
            onClick={() => setAdding(true)}
            type="button"
          >
            <Plus aria-hidden className="size-4" />
            Add Course
          </Button>
        </footer>
      ) : null}

      <CourseFormDialog
        mode="create"
        onOpenChange={setAdding}
        onSuccess={() => {
          setAdding(false);
          invalidate();
        }}
        open={adding}
      />

      {editing ? (
        <CourseFormDialog
          initialValues={editing}
          mode="edit"
          onOpenChange={(open) => {
            if (!open) {
              setEditing(null);
            }
          }}
          onSuccess={() => {
            setEditing(null);
            invalidate();
          }}
          open={editing !== null}
        />
      ) : null}

      <DeleteCourseDialog
        course={deleting}
        onOpenChange={(open) => {
          if (!open) {
            setDeleting(null);
          }
        }}
        onSuccess={() => {
          setDeleting(null);
          invalidate();
        }}
        open={deleting !== null}
      />
    </div>
  );
}
