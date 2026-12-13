import { NextResponse } from "next/server"
import { requireApiUser } from "@/lib/auth"
import { queryShipment } from "@/lib/data"

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser("shipments:read")
  if (auth.response) return auth.response

  const { id } = await context.params
  const shipment = await queryShipment(id, auth.user.role)
  if (!shipment) {
    return NextResponse.json({ error: "Shipment not found." }, { status: 404 })
  }
  return NextResponse.json(shipment)
}
