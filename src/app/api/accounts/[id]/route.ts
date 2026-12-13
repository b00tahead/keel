import { NextResponse } from "next/server"
import { requireApiUser } from "@/lib/auth"
import { queryAccount } from "@/lib/data"

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser("accounts:read")
  if (auth.response) return auth.response

  const { id } = await context.params
  const account = await queryAccount(id, auth.user.role)
  if (!account) {
    return NextResponse.json({ error: "Account not found." }, { status: 404 })
  }
  return NextResponse.json(account)
}
