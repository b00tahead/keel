import { HydrationBoundary } from "@tanstack/react-query"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { AccountDetailView } from "@/components/console/account-detail"
import { PageFallback } from "@/components/console/skeletons"
import { requirePermission } from "@/lib/auth"
import { queryAccount } from "@/lib/data"
import { dehydrate } from "@/lib/hydrate"
import { accountDetailKey } from "@/lib/queries"

export const metadata = { title: "Account" }

export default function AccountPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageFallback />}>
      {params.then(({ id }) => (
        <AccountScreen id={id} />
      ))}
    </Suspense>
  )
}

async function AccountScreen({ id }: { id: string }) {
  const user = await requirePermission("accounts:read")
  const account = await queryAccount(id, user.role)
  if (!account) notFound()

  const state = await dehydrate(
    [{ queryKey: accountDetailKey(user.id, user.role, id), data: account }],
    ["accounts", `account:${id}`, "shipments"],
  )

  return (
    <HydrationBoundary state={state}>
      <AccountDetailView id={id} userId={user.id} role={user.role} userName={user.name} />
    </HydrationBoundary>
  )
}
