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
import { Input } from "@student-management-system/ui/components/input";
import { Label } from "@student-management-system/ui/components/label";
import { Textarea } from "@student-management-system/ui/components/textarea";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { notify } from "@/utils/notify";
import { trpc } from "@/utils/trpc";

const DESCRIPTION_MAX_LENGTH = 255;
// Matched by description on the server (joining-date lock, schedule rebuild),
// so it can't be renamed.
const INITIAL_PAYMENT = "Initial Payment";

type EditPaymentProps = {
  studentId: number;
  payment: {
    id: number;
    label: string;
    amount: number;
    dueDate: string;
    description: string | null;
  };
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function EditPayment({
  studentId,
  payment,
  open,
  onOpenChange,
}: EditPaymentProps) {
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState(String(payment.amount));
  const [dueDate, setDueDate] = useState(payment.dueDate);
  const [description, setDescription] = useState(payment.description ?? "");

  // Start from the row's current values every time the dialog opens.
  useEffect(() => {
    if (open) {
      setAmount(String(payment.amount));
      setDueDate(payment.dueDate);
      setDescription(payment.description ?? "");
    }
  }, [open, payment.amount, payment.dueDate, payment.description]);

  const updatePayment = useMutation(
    trpc.payments.updatePayment.mutationOptions({
      onSuccess: async () => {
        notify.success("The payment has been updated");
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: trpc.payments.getStudentPayments.queryOptions({
              studentId,
            }).queryKey,
          }),
          queryClient.invalidateQueries({
            queryKey: trpc.enrollments.getStudentEnrollment.queryOptions({
              studentId,
            }).queryKey,
          }),
        ]);
        onOpenChange(false);
      },
      onError: (error) => {
        notify.error(error.message);
      },
    })
  );

  const isInitialPayment = payment.description === INITIAL_PAYMENT;
  const parsedAmount = Number.parseInt(amount, 10);
  const trimmedDescription = description.trim();
  const isFormValid =
    Number.isFinite(parsedAmount) && parsedAmount > 0 && dueDate.length > 0;
  const isChanged =
    parsedAmount !== payment.amount ||
    dueDate !== payment.dueDate ||
    trimmedDescription !== (payment.description ?? "");

  const handleConfirm = () => {
    if (!(isFormValid && isChanged)) {
      return;
    }
    updatePayment.mutate({
      paymentId: payment.id,
      amount: parsedAmount,
      dueDate,
      description: trimmedDescription,
    });
  };

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit {payment.label}</DialogTitle>
          <DialogDescription>
            Changing the joining date or the student&apos;s fees later
            recalculates the schedule and can overwrite these edits.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label
              className="text-xs font-medium"
              htmlFor="edit-payment-amount"
            >
              Amount <span className="text-destructive">*</span>
            </Label>
            <Input
              className="h-9 rounded-[8px]"
              id="edit-payment-amount"
              inputMode="numeric"
              min={1}
              onChange={(event) => setAmount(event.target.value)}
              step={1}
              type="number"
              value={amount}
            />
          </div>

          <div className="space-y-2">
            <Label
              className="text-xs font-medium"
              htmlFor="edit-payment-due-date"
            >
              Due Date <span className="text-destructive">*</span>
            </Label>
            <Input
              className="h-9 rounded-[8px]"
              id="edit-payment-due-date"
              onChange={(event) => setDueDate(event.target.value)}
              type="date"
              value={dueDate}
            />
          </div>

          <div className="space-y-2">
            <Label
              className="text-xs font-medium"
              htmlFor="edit-payment-description"
            >
              Description
            </Label>
            <Textarea
              className="rounded-[8px]"
              disabled={isInitialPayment}
              id="edit-payment-description"
              maxLength={DESCRIPTION_MAX_LENGTH}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Optional"
              rows={2}
              value={description}
            />
            {isInitialPayment ? (
              <p className="text-xs text-muted-foreground">
                The Initial Payment description can&apos;t be changed.
              </p>
            ) : null}
          </div>
        </div>

        <DialogFooter>
          <Button
            className="ml-auto max-w-fit rounded-[5px]"
            disabled={!(isFormValid && isChanged) || updatePayment.isPending}
            onClick={handleConfirm}
            size="sm"
            variant="blue"
          >
            {updatePayment.isPending ? "Saving..." : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
