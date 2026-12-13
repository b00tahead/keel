import { HydrationBoundary } from "@tanstack/react-query"
import { Suspense } from "react"
import { PageHeader } from "@/components/console/page-header"
import { ShipmentBrowser } from "@/components/console/shipment-browser"
import { PageFallback } from "@/components/console/skeletons"
import { requirePermission } from "@/lib/auth"
import { queryShipments } from "@/lib/data"
import { dehydrate } from "@/lib/hydrate"
import { shipmentListKey } from "@/lib/queries"
import { readShipmentFilters } from "@/lib/search-params"

export const metadata = { title: "Shipments" }

type SearchParams = Record<string, string | string[] | undefined>

export default function ShipmentsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  return (
    <>
      <PageHeader
        eyebrow="Book"
        title="Shipments"
        description="Filters live in the URL. The first paint is prefetched on the server, and later changes refetch through TanStack Query."
      />
      <Suspense fallback={<PageFallback />}>
        <ShipmentsScreen searchParams={searchParams} />
      </Suspense>
    </>
  )
}

async function ShipmentsScreen({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const [params, user] = await Promise.all([
    searchParams,
    requirePermission("shipments:read"),
  ])
  const filters = readShipmentFilters(params)
  const data = await queryShipments(filters, user)
  const state = await dehydrate(
    [{ queryKey: shipmentListKey(user.id, user.role, filters), data }],
    ["shipments"],
  )

  return (
    <HydrationBoundary state={state}>
      <ShipmentBrowser userId={user.id} role={user.role} />
    </HydrationBoundary>
  )
}
