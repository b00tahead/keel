import { HydrationBoundary } from "@tanstack/react-query"
import { Suspense } from "react"
import { AccountBrowser } from "@/components/console/account-browser"
import { PageHeader } from "@/components/console/page-header"
import { PageFallback } from "@/components/console/skeletons"
import { requirePermission } from "@/lib/auth"
import { queryAccounts } from "@/lib/data"
import { dehydrate } from "@/lib/hydrate"
import { accountListKey } from "@/lib/queries"
import { readAccountFilters } from "@/lib/search-params"

export const metadata = { title: "Accounts" }

type SearchParams = Record<string, string | string[] | undefined>

export default function AccountsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  return (
    <>
      <PageHeader
        eyebrow="Accounts"
        title="Accounts"
        description="Filter by region, tier, or the freight that still needs a person."
      />
      <Suspense fallback={<PageFallback />}>
        <AccountsScreen searchParams={searchParams} />
      </Suspense>
    </>
  )
}

async function AccountsScreen({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const [params, user] = await Promise.all([
    searchParams,
    requirePermission("accounts:read"),
  ])
  const filters = readAccountFilters(params)
  const data = await queryAccounts(filters)
  const state = await dehydrate(
    [{ queryKey: accountListKey(user.id, filters), data }],
    ["accounts", "shipments"],
  )

  return (
    <HydrationBoundary state={state}>
      <AccountBrowser userId={user.id} />
    </HydrationBoundary>
  )
}
