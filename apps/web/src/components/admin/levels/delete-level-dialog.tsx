"use client";

import { Button } from "@student-management-system/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@student-management-system/ui/components/dialog";
import { useMutation } from "@tanstack/react-query";

import { notify } from "@/utils/notify";
import { trpc } from "@/utils/trpc";

type DeleteLevelDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  level: { id: number; name: string } | null;
};

export function DeleteLevelDialog({
  onOpenChange,
  onSuccess,
  open,
  level,
}: DeleteLevelDialogProps) {
  const deleteMutation = useMutation(
    trpc.levels.delete.mutationOptions({
      onSuccess: () => {
        notify.success("Level removed");
        onSuccess();
      },
      onError: (err) => {
        notify.error(err.message);
      },
    })
  );

  function handleConfirm() {
    if (!level) {
      return;
    }
    deleteMutation.mutate({ id: level.id });
  }

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Delete level</DialogTitle>
          <DialogDescription>
            {level
              ? `Permanently remove "${level.name}". Existing students keep their level label, but it won't appear in the Add Student dropdown anymore. This cannot be undone.`
              : null}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            className="h-10 rounded-[8px] px-4 text-sm"
            disabled={deleteMutation.isPending}
            onClick={() => onOpenChange(false)}
            type="button"
            variant="outline"
          >
            Cancel
          </Button>
          <Button
            className="h-10 rounded-[8px] px-4 text-sm"
            disabled={deleteMutation.isPending}
            onClick={handleConfirm}
            type="button"
            variant="destructive"
          >
            {deleteMutation.isPending ? "Deleting…" : "Delete"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
