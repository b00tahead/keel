import { NextResponse } from "next/server"
import { requireApiUser } from "@/lib/auth"
import { queryShipments } from "@/lib/data"
import { readShipmentFilters } from "@/lib/search-params"

export async function GET(request: Request) {
  const auth = await requireApiUser("shipments:read")
  if (auth.response) return auth.response

  const filters = readShipmentFilters(new URL(request.url).searchParams)
  const data = await queryShipments(filters, auth.user)
  return NextResponse.json(data)
}
