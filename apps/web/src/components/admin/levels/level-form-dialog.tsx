"use client";

import { Button } from "@student-management-system/ui/components/button";
import { Checkbox } from "@student-management-system/ui/components/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@student-management-system/ui/components/dialog";
import { Input } from "@student-management-system/ui/components/input";
import { Label } from "@student-management-system/ui/components/label";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { notify } from "@/utils/notify";
import { trpc } from "@/utils/trpc";

type Course = { id: number; name: string };

type CreateProps = { mode: "create" };
type EditProps = {
  mode: "edit";
  initialValues: { id: number; name: string; courseIds: number[] };
};

type LevelFormDialogProps = (CreateProps | EditProps) & {
  courses: Course[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
};

const LEVEL_NAME_MAX_LENGTH = 50;

export function LevelFormDialog(props: LevelFormDialogProps) {
  const { courses, onOpenChange, onSuccess, open } = props;
  const isEdit = props.mode === "edit";
  const initial = isEdit ? props.initialValues : undefined;

  const [name, setName] = useState(initial?.name ?? "");
  const [courseIds, setCourseIds] = useState<number[]>(
    initial?.courseIds ?? []
  );

  useEffect(() => {
    if (!open) {
      return;
    }
    setName(initial?.name ?? "");
    setCourseIds(initial?.courseIds ?? []);
  }, [open, initial?.name, initial?.courseIds]);

  const createMutation = useMutation(
    trpc.levels.create.mutationOptions({
      onSuccess: () => {
        notify.success("Level added");
        onSuccess();
      },
      onError: (err) => {
        notify.error(err.message);
      },
    })
  );

  const updateMutation = useMutation(
    trpc.levels.update.mutationOptions({
      onSuccess: () => {
        notify.success("Level updated");
        onSuccess();
      },
      onError: (err) => {
        notify.error(err.message);
      },
    })
  );

  const pending = createMutation.isPending || updateMutation.isPending;
  const allSelected =
    courses.length > 0 && courses.every((c) => courseIds.includes(c.id));

  const toggleCourse = (courseId: number, checked: boolean) => {
    setCourseIds((prev) =>
      checked
        ? [...new Set([...prev, courseId])]
        : prev.filter((id) => id !== courseId)
    );
  };

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      notify.error("Level name is required");
      return;
    }
    if (isEdit && initial) {
      updateMutation.mutate({ id: initial.id, name: trimmedName, courseIds });
    } else {
      createMutation.mutate({ name: trimmedName, courseIds });
    }
  }

  let submitLabel = "Add level";
  if (pending) {
    submitLabel = "Saving…";
  } else if (isEdit) {
    submitLabel = "Save changes";
  }

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit level" : "Add level"}</DialogTitle>
          <DialogDescription>
            Pick the courses that offer this level. The Add Student form only
            lists a course&apos;s linked levels.
          </DialogDescription>
        </DialogHeader>

        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-2">
            <Label htmlFor="level-name">Name</Label>
            <Input
              autoComplete="off"
              className="h-10 rounded-[8px] px-3 text-sm"
              id="level-name"
              maxLength={LEVEL_NAME_MAX_LENGTH}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Level 1 - 3"
              required
              value={name}
            />
            {isEdit ? (
              <p className="text-xs text-muted-foreground">
                Renaming also updates students already on this level.
              </p>
            ) : null}
          </div>

          <fieldset className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <legend className="text-sm font-medium">Courses</legend>
              {courses.length > 0 ? (
                <button
                  className="text-xs font-medium text-primary hover:underline"
                  onClick={() =>
                    setCourseIds(allSelected ? [] : courses.map((c) => c.id))
                  }
                  type="button"
                >
                  {allSelected ? "Clear all" : "Select all"}
                </button>
              ) : null}
            </div>
            {courses.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No courses yet. Add courses on the Courses page first.
              </p>
            ) : (
              <div className="flex max-h-56 flex-col gap-1 overflow-y-auto rounded-[8px] border border-border p-2">
                {courses.map((course) => {
                  const inputId = `level-course-${course.id}`;
                  return (
                    <label
                      className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-1.5 text-sm hover:bg-muted"
                      htmlFor={inputId}
                      key={course.id}
                    >
                      <Checkbox
                        checked={courseIds.includes(course.id)}
                        id={inputId}
                        onCheckedChange={(checked) =>
                          toggleCourse(course.id, checked)
                        }
                      />
                      {course.name}
                    </label>
                  );
                })}
              </div>
            )}
          </fieldset>

          <DialogFooter className="mt-2">
            <Button
              className="h-10 rounded-[8px] px-4 text-sm"
              disabled={pending}
              onClick={() => onOpenChange(false)}
              type="button"
              variant="outline"
            >
              Cancel
            </Button>
            <Button
              className="h-10 rounded-[8px] px-4 text-sm"
              disabled={pending}
              type="submit"
            >
              {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
