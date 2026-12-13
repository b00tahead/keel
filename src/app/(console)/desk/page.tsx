import { HydrationBoundary } from "@tanstack/react-query"
import { Suspense } from "react"
import { DeskPanel } from "@/components/console/desk-panel"
import { PageHeader } from "@/components/console/page-header"
import { PageFallback } from "@/components/console/skeletons"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { requirePermission } from "@/lib/auth"
import { queryDesk } from "@/lib/data"
import {
  PERMISSION_LABEL,
  PERMISSIONS,
  ROLE_LABEL,
  ROLE_PERMISSIONS,
  ROLES,
} from "@/lib/domain"
import { dehydrate } from "@/lib/hydrate"
import { deskKey } from "@/lib/queries"

export const metadata = { title: "Desk" }

export default function DeskPage() {
  return (
    <>
      <PageHeader
        eyebrow="Access"
        title="Desk"
        description="Admins invite operators and viewers. The permission check on the invite action is the one that counts."
      />
      <Suspense fallback={<PageFallback />}>
        <DeskScreen />
      </Suspense>
    </>
  )
}

async function DeskScreen() {
  const user = await requirePermission("desk:manage")
  const members = await queryDesk()
  const state = await dehydrate([{ queryKey: deskKey(user.id), data: members }], ["desk"])

  return (
    <div className="space-y-8">
      <HydrationBoundary state={state}>
        <DeskPanel userId={user.id} />
      </HydrationBoundary>
      <section className="space-y-3">
        <h2 className="text-sm font-medium">What each role can do</h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Permission</TableHead>
              {ROLES.map((role) => (
                <TableHead key={role}>{ROLE_LABEL[role]}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {PERMISSIONS.map((permission) => (
              <TableRow key={permission}>
                <TableCell>{PERMISSION_LABEL[permission]}</TableCell>
                {ROLES.map((role) => (
                  <TableCell key={role}>{ROLE_PERMISSIONS[role].includes(permission) ? "Yes" : "—"}</TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>
    </div>
  )
}
