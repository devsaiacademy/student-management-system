import type { CreateStudentInput } from "@student-management-system/api/schemas/student";
import {
  DURATIONS,
  EMI_MONTHS_OPTIONS,
  REACHED_US_BY_OPTIONS,
} from "@student-management-system/db/schema/constants";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@student-management-system/ui/components/card";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@student-management-system/ui/components/form";
import { Input } from "@student-management-system/ui/components/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@student-management-system/ui/components/select";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useWatch } from "react-hook-form";
import type { UseFormReturn } from "react-hook-form";
import { toCurrency } from "to-words/en-IN";

import { trpc } from "@/utils/trpc";

import { DatePickerField } from "./date-picker-field";
import { LabeledRadio } from "./labeled-radio";
import { LabeledSelect } from "./labeled-select";

export function EnrollmentCard({
  form,
  mode = "create",
  feesLocked = false,
}: {
  form: UseFormReturn<CreateStudentInput>;
  mode?: "create" | "edit";
  // True when a tuition/kit payment has already been recorded — the fee
  // schedule can't be rebuilt, so the fee fields are disabled on edit.
  feesLocked?: boolean;
}) {
  // On edit, the joining date and the initial deposit are managed by their
  // own dedicated detail-page actions, so they're read-only in this form.
  const isEdit = mode === "edit";
  // Schedule-affecting fields are locked once money has been recorded.
  const feesDisabled = isEdit && feesLocked;
  const [paymentPlan, setPaymentPlan] = useState(form.watch("paymentPlan"));
  const [kitProvided, setKitProvided] = useState<boolean>(
    Boolean(form.watch("kitProvided"))
  );

  // "Closed By" options are sourced from user_profiles workers (admin /
  // super_admin / staff). Empty array while loading or on error so the
  // dropdown stays open-able but shows no items.
  const workersQuery = useQuery(trpc.users.staffs.queryOptions());
  const closedByOptions = (workersQuery.data ?? []).map((w) => w.name);

  // Course options come from the `courses` table — admins manage them on
  // /admin/courses. Empty while loading so the trigger stays clickable.
  const coursesQuery = useQuery(trpc.courses.list.queryOptions());
  const courseOptions = (coursesQuery.data ?? []).map((c) => c.name);

  const { levelOptions, levelHint, levelDisabled } = useCourseLevels(form);

  return (
    <Card
      className="animate-in fade-in slide-in-from-bottom-3 rounded-[12px] transition-shadow duration-200 hover:shadow-sm"
      style={{
        animationDelay: "120ms",
        animationDuration: "400ms",
        animationFillMode: "backwards",
      }}
    >
      <CardHeader className="border-b">
        <CardTitle>Enrollment Details</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-x-8 gap-y-4 md:grid-cols-2">
          <div className="space-y-4 md:space-y-6">
            <LabeledSelect
              control={form.control}
              name="course"
              label="Course"
              placeholder="Select a Course"
              options={courseOptions}
            />
            <LabeledSelect
              control={form.control}
              name="duration"
              label="Duration"
              placeholder="Select a Duration"
              options={DURATIONS}
            />
            <LabeledSelect
              control={form.control}
              name="level"
              label="Level"
              placeholder="Select a Level"
              options={levelOptions}
              disabled={levelDisabled}
              hint={levelHint}
            />
            <LabeledSelect
              control={form.control}
              name="closedBy"
              label="Closed By"
              placeholder="Closed By"
              options={closedByOptions}
            />
            <DatePickerField
              control={form.control}
              name="admissionDate"
              label="Admission Date"
            />
            <DatePickerField
              control={form.control}
              name="joiningDate"
              label="Joining Date"
              disabled={isEdit}
            />
          </div>

          <div className="space-y-4">
            {feesDisabled && (
              <p className="rounded-[8px] bg-amber-50 px-3 py-2 text-xs text-amber-700">
                Fees and payment plan are locked because a payment has already
                been recorded. Mark those payments unpaid to edit them.
              </p>
            )}
            <FeesField control={form.control} disabled={feesDisabled} />
            <InitialPaymentField control={form.control} disabled={isEdit} />

            <LabeledRadio
              control={form.control}
              name="paymentPlan"
              label="Payment Plan"
              disabled={feesDisabled}
              options={[
                { value: "single", label: "Single" },
                { value: "installment", label: "Installment" },
              ]}
              onValueChange={(value) => {
                if (value === "single") {
                  setPaymentPlan("single");
                  form.setValue("emiMonths", null, { shouldValidate: true });
                } else {
                  setPaymentPlan("installment");
                  form.setValue("emiMonths", 2, { shouldValidate: true });
                }
              }}
            />

            {paymentPlan === "installment" && (
              <FormField
                control={form.control}
                name="emiMonths"
                render={({ field }) => (
                  <FormItem className="grid grid-cols-[140px_1fr] items-center gap-x-3 gap-y-1 space-y-0">
                    <FormLabel className="text-sm">Emi Duration</FormLabel>
                    <div>
                      <FormControl>
                        <Select
                          disabled={feesDisabled}
                          value={
                            field.value == null
                              ? undefined
                              : String(field.value)
                          }
                          onValueChange={(value) =>
                            field.onChange(Number(value))
                          }
                        >
                          <SelectTrigger className="h-8 w-full max-w-[300px] rounded-[8px] text-sm">
                            <SelectValue placeholder="Select duration" />
                          </SelectTrigger>
                          <SelectContent
                            className="rounded-[6px]"
                            alignItemWithTrigger={false}
                          >
                            {EMI_MONTHS_OPTIONS.map((months) => (
                              <SelectItem key={months} value={String(months)}>
                                {months} Months
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FormControl>
                      <FormMessage className="mt-1" />
                    </div>
                  </FormItem>
                )}
              />
            )}

            <LabeledSelect
              control={form.control}
              name="reachedUsBy"
              label="Reached Us By"
              placeholder="Select Medium"
              options={REACHED_US_BY_OPTIONS}
            />

            <LabeledRadio
              control={form.control}
              name="kitProvided"
              label="Kit Provided"
              disabled={feesDisabled}
              options={[
                { value: true, label: "Yes" },
                { value: false, label: "No" },
              ]}
              onValueChange={(value) => {
                // LabeledRadio's generic types value as string, but Base UI
                // passes the RadioGroupItem's actual value prop through. For
                // this radio the options are booleans, so `value` is the
                // boolean at runtime.
                const enabled = (value as unknown) === true || value === "true";
                setKitProvided(enabled);
                if (!enabled) {
                  form.setValue("kitCost", undefined, { shouldValidate: true });
                }
              }}
            />

            {kitProvided ? (
              <KitCostField control={form.control} disabled={feesDisabled} />
            ) : null}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Level options are the levels linked to the selected course on
// /admin/levels. Switching course clears a level the new course doesn't
// offer. On edit, the student's saved level stays selectable even if it was
// unlinked later, so the form can still be saved unchanged.
function useCourseLevels(form: UseFormReturn<CreateStudentInput>) {
  // useWatch (not form.watch): the React Compiler memoizes this card, so only
  // a real subscription re-renders it when the course changes.
  const course = useWatch({ control: form.control, name: "course" }) ?? "";
  const level = useWatch({ control: form.control, name: "level" }) ?? "";
  const savedLevel = useRef(form.getValues("level"));
  const savedCourse = useRef(form.getValues("course"));

  const levelsQuery = useQuery({
    ...trpc.levels.forCourse.queryOptions({ course }),
    enabled: course.length > 0,
  });
  const offered = levelsQuery.data ?? [];

  const keepSaved =
    savedLevel.current !== "" &&
    course === savedCourse.current &&
    !offered.includes(savedLevel.current);
  const levelOptions = keepSaved ? [...offered, savedLevel.current] : offered;

  useEffect(() => {
    if (!levelsQuery.data || level === "") {
      return;
    }
    const stillValid =
      levelsQuery.data.includes(level) ||
      (course === savedCourse.current && level === savedLevel.current);
    if (!stillValid) {
      form.setValue("level", "", { shouldValidate: false });
    }
  }, [course, form, level, levelsQuery.data]);

  let levelHint: string | undefined;
  if (course === "") {
    levelHint = "Pick a course first";
  } else if (levelsQuery.isSuccess && levelOptions.length === 0) {
    levelHint =
      "No levels linked to this course. Link them on the Levels page.";
  }

  return {
    levelOptions,
    levelHint,
    levelDisabled: course === "" || levelOptions.length === 0,
  };
}

function KitCostField({
  control,
  disabled,
}: {
  control: UseFormReturn<CreateStudentInput>["control"];
  disabled?: boolean;
}) {
  return (
    <FormField
      control={control}
      name="kitCost"
      render={({ field }) => (
        <FormItem className="grid grid-cols-[140px_1fr] items-center gap-x-3 gap-y-1 space-y-0">
          <FormLabel className="text-sm">Kit Cost</FormLabel>
          <div>
            <FormControl>
              <Input
                className="max-w-[300px] rounded-[8px] text-sm"
                type="number"
                inputMode="numeric"
                min={0}
                disabled={disabled}
                placeholder="Amount in rupees (0 if complementary)"
                value={typeof field.value === "number" ? field.value : ""}
                onChange={(event) => {
                  const rupees = event.target.value;
                  field.onChange(rupees === "" ? undefined : Number(rupees));
                }}
                onBlur={field.onBlur}
                ref={field.ref}
                name={field.name}
              />
            </FormControl>
            <FormMessage className="mt-1" />
            {typeof field.value === "number" && field.value >= 0 && (
              <p className="mt-1 text-xs text-muted-foreground">
                {toCurrency(field.value)}
              </p>
            )}
          </div>
        </FormItem>
      )}
    />
  );
}

function InitialPaymentField({
  control,
  disabled,
}: {
  control: UseFormReturn<CreateStudentInput>["control"];
  disabled?: boolean;
}) {
  return (
    <FormField
      control={control}
      name="initialPayment"
      render={({ field }) => (
        <FormItem className="grid grid-cols-[140px_1fr] items-center gap-x-3 gap-y-1 space-y-0">
          <FormLabel className="text-sm">Initial Payment</FormLabel>
          <div>
            <FormControl>
              <Input
                className="max-w-[300px] rounded-[8px] text-sm"
                type="number"
                inputMode="numeric"
                min={0}
                disabled={disabled}
                placeholder="Amount paid upfront (0 if none)"
                value={typeof field.value === "number" ? field.value : ""}
                onChange={(event) => {
                  const rupees = event.target.value;
                  field.onChange(rupees === "" ? undefined : Number(rupees));
                }}
                onBlur={field.onBlur}
                ref={field.ref}
                name={field.name}
              />
            </FormControl>
            <FormMessage className="mt-1" />
            {typeof field.value === "number" && field.value > 0 && (
              <p className="mt-1 text-xs text-muted-foreground">
                {toCurrency(field.value)}
              </p>
            )}
          </div>
        </FormItem>
      )}
    />
  );
}

function FeesField({
  control,
  disabled,
}: {
  control: UseFormReturn<CreateStudentInput>["control"];
  disabled?: boolean;
}) {
  return (
    <FormField
      control={control}
      name="totalFees"
      render={({ field }) => (
        <FormItem className="grid grid-cols-[140px_1fr] items-center gap-x-3 gap-y-1 space-y-0">
          <FormLabel className="text-sm">Fees</FormLabel>
          <div>
            <FormControl>
              <Input
                className="max-w-[300px] rounded-[8px] text-sm"
                type="number"
                inputMode="numeric"
                disabled={disabled}
                placeholder="Amount in rupees"
                value={
                  typeof field.value === "number" && field.value > 0
                    ? field.value
                    : ""
                }
                onChange={(event) => {
                  const rupees = event.target.value;
                  field.onChange(
                    rupees === "" ? ("" as unknown as number) : Number(rupees)
                  );
                }}
                onBlur={field.onBlur}
                ref={field.ref}
                name={field.name}
              />
            </FormControl>
            <FormMessage className="mt-1" />
            {typeof field.value === "number" && field.value > 0 && (
              <p className="mt-1 text-xs text-muted-foreground">
                {toCurrency(field.value)}
              </p>
            )}
          </div>
        </FormItem>
      )}
    />
  );
}
