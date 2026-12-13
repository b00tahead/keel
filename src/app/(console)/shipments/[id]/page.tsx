import { HydrationBoundary } from "@tanstack/react-query"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { ShipmentDetailView } from "@/components/console/shipment-detail"
import { PageFallback } from "@/components/console/skeletons"
import { requirePermission } from "@/lib/auth"
import { queryShipment } from "@/lib/data"
import { dehydrate } from "@/lib/hydrate"
import { shipmentDetailKey } from "@/lib/queries"

export const metadata = { title: "Shipment" }

export default function ShipmentPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageFallback />}>
      {params.then(({ id }) => (
        <ShipmentScreen id={id} />
      ))}
    </Suspense>
  )
}

async function ShipmentScreen({ id }: { id: string }) {
  const user = await requirePermission("shipments:read")
  const shipment = await queryShipment(id, user.role)
  if (!shipment) notFound()

  const state = await dehydrate(
    [{ queryKey: shipmentDetailKey(user.id, user.role, id), data: shipment }],
    ["shipments", `shipment:${id}`],
  )

  return (
    <HydrationBoundary state={state}>
      <ShipmentDetailView id={id} userId={user.id} role={user.role} />
    </HydrationBoundary>
  )
}
