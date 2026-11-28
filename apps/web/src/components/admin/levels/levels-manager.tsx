"use client";

import type { UserRole } from "@student-management-system/db/schema/constants";
import { Button } from "@student-management-system/ui/components/button";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";

import { trpc } from "@/utils/trpc";

import { DeleteLevelDialog } from "./delete-level-dialog";
import { LevelCard } from "./level-card";
import { LevelFormDialog } from "./level-form-dialog";

type Level = {
  id: number;
  name: string;
  courseIds: number[];
};

type Course = {
  id: number;
  name: string;
  description: string;
};

type LevelsManagerProps = {
  callerRole: UserRole;
  initialLevels: Level[];
  initialCourses: Course[];
};

export function LevelsManager({
  callerRole,
  initialLevels,
  initialCourses,
}: LevelsManagerProps) {
  const queryClient = useQueryClient();
  // Only admin and super_admin can change levels; the tRPC procedures
  // re-check the role server-side, so this is purely UX.
  const canManage = callerRole === "admin" || callerRole === "super_admin";

  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Level | null>(null);
  const [deleting, setDeleting] = useState<Level | null>(null);

  const levelsQuery = useQuery({
    ...trpc.levels.list.queryOptions(),
    initialData: initialLevels,
  });
  const coursesQuery = useQuery({
    ...trpc.courses.list.queryOptions(),
    initialData: initialCourses,
  });
  const levels = levelsQuery.data ?? initialLevels;
  const courses = coursesQuery.data ?? initialCourses;
  const courseNameById = new Map(courses.map((c) => [c.id, c.name]));

  const invalidate = () => {
    void queryClient.invalidateQueries({
      queryKey: trpc.levels.pathKey(),
    });
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex justify-center px-6 py-5 md:px-12">
        <h1 className="text-lg font-medium text-foreground">Levels</h1>
      </header>

      <div className="flex-1 overflow-y-auto px-6 pt-1 pb-6 md:px-12">
        {levels.length === 0 ? (
          <div className="flex items-center justify-center py-20 text-sm text-muted-foreground">
            {canManage ? (
              <>
                No levels yet. Click{" "}
                <strong className="mx-1 font-medium">+ Add Level</strong> to add
                one.
              </>
            ) : (
              "No levels available yet."
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {levels.map((level, index) => (
              <LevelCard
                canManage={canManage}
                courseNames={level.courseIds
                  .map((id) => courseNameById.get(id))
                  .filter((name): name is string => name !== undefined)
                  .sort((a, b) => a.localeCompare(b))}
                index={index}
                key={level.id}
                level={level}
                onDelete={() => setDeleting(level)}
                onEdit={() => setEditing(level)}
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
            Add Level
          </Button>
        </footer>
      ) : null}

      <LevelFormDialog
        courses={courses}
        mode="create"
        onOpenChange={setAdding}
        onSuccess={() => {
          setAdding(false);
          invalidate();
        }}
        open={adding}
      />

      {editing ? (
        <LevelFormDialog
          courses={courses}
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

      <DeleteLevelDialog
        level={deleting}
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
