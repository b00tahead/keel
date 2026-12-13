import { NextResponse } from "next/server"
import { requireApiUser } from "@/lib/auth"
import { queryDesk } from "@/lib/data"

export async function GET() {
  const auth = await requireApiUser("desk:manage")
  if (auth.response) return auth.response
  return NextResponse.json(await queryDesk())
}
