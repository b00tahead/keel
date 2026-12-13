import "server-only"
import { cacheLife } from "next/cache"
import { forbidden, redirect } from "next/navigation"
import { can, type Permission, type TeamMember } from "@/lib/domain"
import { getSession } from "@/lib/session"
import { findUserById } from "@/lib/store"

export async function readCurrentUser(): Promise<TeamMember | null> {
  "use cache: private"
  cacheLife("minutes")

  const session = await getSession()
  if (!session.userId) return null
  return findUserById(session.userId)
}

export async function getCurrentUser() {
  const user = await readCurrentUser()
  if (!user) redirect("/sign-in")
  return user
}

export async function requirePermission(permission: Permission) {
  const user = await getCurrentUser()
  if (!can(user.role, permission)) forbidden()
  return user
}

export async function authorizeAction(permission: Permission) {
  const user = await readCurrentUser()
  if (!user) redirect("/sign-in")
  if (!can(user.role, permission)) return null
  return user
}

export async function requireApiUser(permission: Permission) {
  const user = await readCurrentUser()
  if (!user) {
    return {
      user: null,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    }
  }
  if (!can(user.role, permission)) {
    return {
      user: null,
      response: Response.json({ error: "Forbidden" }, { status: 403 }),
    }
  }
  return { user, response: null }
}
