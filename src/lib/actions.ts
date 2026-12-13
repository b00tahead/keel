"use server"

import { updateTag } from "next/cache"
import { redirect } from "next/navigation"
import { INVITE_PASSWORD } from "@/lib/demo-accounts"
import {
  inviteSchema,
  noteSchema,
  safeNextPath,
  signInSchema,
  statusSchema,
  voidSchema,
  type ActionResult,
  type InviteInput,
  type NoteInput,
  type StatusInput,
  type TeamMember,
  type VoidInput,
} from "@/lib/domain"
import { authorizeAction } from "@/lib/auth"
import { getSession } from "@/lib/session"
import {
  addAccountNote,
  authenticate,
  inviteMember,
  updateShipmentStatus,
  voidShipment,
} from "@/lib/store"

export type SignInState = { error?: string }

async function performSignIn(formData: FormData): Promise<SignInState> {
  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  })
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form." }
  }

  const user = authenticate(parsed.data.email, parsed.data.password)
  if (!user) {
    return { error: "Email or password does not match a Keel account." }
  }

  const session = await getSession()
  session.userId = user.id
  await session.save()
  redirect(safeNextPath(formData.get("from")) ?? "/overview")
}

export async function signInAction(
  _state: SignInState,
  formData: FormData,
): Promise<SignInState> {
  return performSignIn(formData)
}

export async function signInWithForm(formData: FormData) {
  await performSignIn(formData)
}

export async function signOutAction() {
  const session = await getSession()
  session.destroy()
  redirect("/sign-in")
}

function bustShipment(shipmentId: string, accountId: string) {
  updateTag("shipments")
  updateTag(`shipment:${shipmentId}`)
  updateTag("overview")
  updateTag("activity")
  updateTag("accounts")
  updateTag(`account:${accountId}`)
}

export async function updateShipmentStatusAction(
  input: StatusInput,
): Promise<ActionResult<{ id: string; status: StatusInput["status"] }>> {
  const user = await authorizeAction("shipments:update")
  if (!user) return { ok: false, error: "You do not have access to update shipments." }
  const parsed = statusSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid status." }
  }

  const result = updateShipmentStatus(parsed.data.shipmentId, parsed.data.status, user)
  if (!result) return { ok: false, error: "That shipment is no longer on the book." }
  if ("error" in result) return { ok: false, error: result.error ?? "The shipment could not be updated." }

  bustShipment(result.shipment.id, result.shipment.accountId)
  return { ok: true, data: { id: result.shipment.id, status: parsed.data.status } }
}

export async function voidShipmentAction(
  input: VoidInput,
): Promise<ActionResult<{ id: string }>> {
  const user = await authorizeAction("shipments:void")
  if (!user) return { ok: false, error: "You do not have access to void bookings." }
  const parsed = voidSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the reason." }
  }

  const result = voidShipment(parsed.data.shipmentId, parsed.data.reason, user)
  if (!result) return { ok: false, error: "That shipment is no longer on the book." }
  if ("error" in result) return { ok: false, error: result.error ?? "The booking could not be voided." }

  bustShipment(result.shipment.id, result.shipment.accountId)
  return { ok: true, data: { id: result.shipment.id } }
}

export async function addAccountNoteAction(
  input: NoteInput,
): Promise<ActionResult<{ id: string }>> {
  const user = await authorizeAction("accounts:write")
  if (!user) return { ok: false, error: "You do not have access to write notes." }
  const parsed = noteSchema.safeParse(input)
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check the note.",
      field: "body",
    }
  }

  const note = addAccountNote(parsed.data.accountId, parsed.data.body, user)
  if (!note) return { ok: false, error: "That account is no longer on the desk." }

  updateTag("accounts")
  updateTag(`account:${parsed.data.accountId}`)
  updateTag("activity")
  return { ok: true, data: { id: note.id } }
}

export async function inviteMemberAction(
  input: InviteInput,
): Promise<ActionResult<TeamMember & { password: string }>> {
  const actor = await authorizeAction("desk:manage")
  if (!actor) return { ok: false, error: "You do not have access to invite people." }
  const parsed = inviteSchema.safeParse(input)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    const field = issue?.path[0]
    return {
      ok: false,
      error: issue?.message ?? "Check the invite.",
      field: field === "name" || field === "email" || field === "role" ? field : undefined,
    }
  }

  const result = inviteMember({ ...parsed.data, actor })
  if ("error" in result) {
    return { ok: false, error: result.error ?? "That person could not be invited.", field: result.field }
  }

  updateTag("desk")
  updateTag("activity")
  return { ok: true, data: { ...result.user, password: INVITE_PASSWORD } }
}
