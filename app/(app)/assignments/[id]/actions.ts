"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

import { getCurrentUser } from "@/lib/auth/session"
import { REPAIR_NOTE_MAX } from "@/lib/faults"
import { createClient } from "@/lib/supabase/server"
import {
  FAULT_STATUSES,
  TECHNICIAN_NEXT_STATUS,
  USER_ROLES,
  isFaultStatus,
} from "@/types/fault"

const updateRepairSchema = z.object({
  faultId: z.string().uuid(),
  status: z.enum(FAULT_STATUSES),
  note: z
    .string()
    .trim()
    .max(REPAIR_NOTE_MAX)
    .transform((value) => (value.length === 0 ? null : value)),
})

type UpdateRepairField = "status" | "note"

export type UpdateRepairState = {
  fieldErrors: Partial<Record<UpdateRepairField, string>>
  formError: string | null
}

function errorState(formError: string): UpdateRepairState {
  return { fieldErrors: {}, formError }
}

export async function updateRepair(
  _previousState: UpdateRepairState,
  formData: FormData
): Promise<UpdateRepairState> {
  const parsed = updateRepairSchema.safeParse({
    faultId: formData.get("faultId"),
    status: formData.get("status"),
    note: formData.get("note"),
  })

  if (!parsed.success) {
    const fieldErrors: UpdateRepairState["fieldErrors"] = {}
    let hasFaultIdError = false

    for (const issue of parsed.error.issues) {
      const field = issue.path[0]

      if (field === "status" && !fieldErrors.status) {
        fieldErrors.status = "Choose a valid status."
      } else if (field === "note" && !fieldErrors.note) {
        fieldErrors.note =
          issue.code === "too_big"
            ? `Repair note must be ${REPAIR_NOTE_MAX} characters or fewer.`
            : "Enter a valid repair note."
      } else if (field === "faultId") {
        hasFaultIdError = true
      }
    }

    return {
      fieldErrors,
      formError: hasFaultIdError
        ? "Unable to save. Please try again."
        : null,
    }
  }

  const user = await getCurrentUser()
  if (!user) {
    return errorState("You do not have permission to do this.")
  }

  const supabase = await createClient()
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle()

  if (profileError) {
    return errorState("Unable to save. Please try again.")
  }

  if (
    profile?.role !== USER_ROLES[1] ||
    user.mustChangePassword
  ) {
    return errorState("You do not have permission to do this.")
  }

  const { data: fault, error: faultError } = await supabase
    .from("faults")
    .select("id, status")
    .eq("id", parsed.data.faultId)
    .eq("assigned_to", user.id)
    .maybeSingle()

  if (faultError) {
    return errorState("Unable to save. Please try again.")
  }

  if (!fault) {
    return errorState("This fault is no longer assigned to you.")
  }

  if (!isFaultStatus(fault.status)) {
    return errorState("That status change is not allowed.")
  }

  const statusChanged = parsed.data.status !== fault.status
  const nextStatus = TECHNICIAN_NEXT_STATUS[fault.status]

  if (statusChanged && parsed.data.status !== nextStatus) {
    return errorState("That status change is not allowed.")
  }

  if (!parsed.data.note && !statusChanged) {
    return errorState("Add a note or change the status.")
  }

  let noteSaved = false

  if (parsed.data.note) {
    const { error: noteError } = await supabase.from("fault_updates").insert({
      fault_id: fault.id,
      author_id: user.id,
      kind: "note",
      note: parsed.data.note,
    })

    if (noteError) {
      return errorState("Unable to save. Please try again.")
    }

    noteSaved = true
  }

  if (statusChanged) {
    const { data, error: statusError } = await supabase
      .from("faults")
      .update({ status: parsed.data.status })
      .eq("id", fault.id)
      .eq("assigned_to", user.id)
      .eq("status", fault.status)
      .select("id")
      .single()

    if (statusError || !data) {
      const pagePath = `/assignments/${fault.id}`

      if (noteSaved) {
        revalidatePath(pagePath)
      }

      if (statusError?.code === "PGRST116" || (!statusError && !data)) {
        return errorState(
          "The status changed in the meantime. Reload the page and try again."
        )
      }

      if (noteSaved) {
        return errorState(
          "Your note was saved, but the status could not be changed. Please try again."
        )
      }

      return errorState("Unable to save. Please try again.")
    }
  }

  redirect(`/assignments/${parsed.data.faultId}?saved=1`)
}
