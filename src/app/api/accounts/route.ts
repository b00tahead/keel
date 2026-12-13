import { NextResponse } from "next/server"
import { requireApiUser } from "@/lib/auth"
import { queryAccounts } from "@/lib/data"
import { readAccountFilters } from "@/lib/search-params"

export async function GET(request: Request) {
  const auth = await requireApiUser("accounts:read")
  if (auth.response) return auth.response

  const filters = readAccountFilters(new URL(request.url).searchParams)
  const data = await queryAccounts(filters)
  return NextResponse.json(data)
}
