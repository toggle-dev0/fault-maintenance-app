"use client"

import { useActionState } from "react"

import {
  updateRepair,
  type UpdateRepairState,
} from "@/app/(app)/assignments/[id]/actions"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { REPAIR_NOTE_MAX } from "@/lib/faults"
import { cn } from "@/lib/utils"
import { STATUS_LABELS, TECHNICIAN_NEXT_STATUS } from "@/types/fault"
import type { FaultStatus } from "@/types/fault"

type UpdatePanelProps = {
  faultId: string
  status: FaultStatus
  className?: string
}

const initialState: UpdateRepairState = {
  fieldErrors: {},
  formError: null,
}

export function UpdatePanel({
  faultId,
  status,
  className,
}: UpdatePanelProps) {
  const [state, formAction, pending] = useActionState(
    updateRepair,
    initialState
  )
  const nextStatus = TECHNICIAN_NEXT_STATUS[status]

  if (!nextStatus) {
    return null
  }

  return (
    <section
      className={cn(
        "rounded-[24px] border border-border bg-card p-5 shadow-[var(--shadow-floating)] sm:p-6 dark:shadow-none",
        className
      )}
    >
      <h2 className="font-heading text-2xl leading-tight tracking-[-0.03em] text-foreground sm:text-[28px]">
        Update repair
      </h2>

      <form action={formAction} className="mt-5 space-y-5">
        <input type="hidden" name="faultId" value={faultId} />

        {state.formError ? (
          <p
            role="alert"
            className="rounded-[12px] border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {state.formError}
          </p>
        ) : null}

        <div className="space-y-2">
          <Label htmlFor="repair-status">Status</Label>
          <select
            id="repair-status"
            name="status"
            defaultValue={status}
            aria-invalid={Boolean(state.fieldErrors.status)}
            aria-describedby={
              state.fieldErrors.status ? "repair-status-error" : undefined
            }
            className="h-12 w-full rounded-[16px] border border-input bg-input/70 px-4 text-base text-foreground"
          >
            {[status, nextStatus].map((option) => (
              <option key={option} value={option}>
                {STATUS_LABELS[option]}
              </option>
            ))}
          </select>
          {state.fieldErrors.status ? (
            <p
              id="repair-status-error"
              role="alert"
              className="text-sm text-destructive"
            >
              {state.fieldErrors.status}
            </p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="repair-note">Repair note</Label>
          <textarea
            id="repair-note"
            name="note"
            maxLength={REPAIR_NOTE_MAX}
            aria-invalid={Boolean(state.fieldErrors.note)}
            aria-describedby={
              state.fieldErrors.note
                ? "repair-note-error repair-note-help"
                : "repair-note-help"
            }
            className="min-h-32 w-full resize-y rounded-[16px] border border-input bg-input/70 px-4 py-3 text-base text-foreground"
          />
          <p id="repair-note-help" className="text-sm text-muted-foreground">
            Visible to the person who reported the fault.
          </p>
          {state.fieldErrors.note ? (
            <p
              id="repair-note-error"
              role="alert"
              className="text-sm text-destructive"
            >
              {state.fieldErrors.note}
            </p>
          ) : null}
        </div>

        <Button
          type="submit"
          disabled={pending}
          className="h-11 w-full rounded-[16px] px-6 text-base font-semibold lg:h-10"
        >
          Save update
        </Button>
      </form>
    </section>
  )
}
