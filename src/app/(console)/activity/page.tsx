import Link from "next/link"
import { Suspense } from "react"
import { PageHeader } from "@/components/console/page-header"
import { TableFallback } from "@/components/console/skeletons"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { requirePermission } from "@/lib/auth"
import { queryActivity } from "@/lib/data"
import { formatDate } from "@/lib/domain"

export const metadata = { title: "Activity" }

export default function ActivityPage() {
  return (
    <>
      <PageHeader
        eyebrow="Desk"
        title="Activity"
        description="Status changes, notes, and invites land here after the server cache is updated."
      />
      <Suspense fallback={<TableFallback />}>
        <ActivityTable />
      </Suspense>
    </>
  )
}

async function ActivityTable() {
  await requirePermission("activity:read")
  const activity = await queryActivity()

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>When</TableHead>
          <TableHead>Who</TableHead>
          <TableHead>What</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {activity.map((item) => (
          <TableRow key={item.id}>
            <TableCell className="whitespace-nowrap font-mono text-xs">
              <time dateTime={item.at}>{formatDate(item.at)}</time>
            </TableCell>
            <TableCell>{item.actorName}</TableCell>
            <TableCell>
              {item.summary}{" "}
              {item.shipmentId ? (
                <Link href={`/shipments/${item.shipmentId}`} className="text-primary hover:underline">
                  Open shipment
                </Link>
              ) : null}
              {item.accountId && !item.shipmentId ? (
                <Link href={`/accounts/${item.accountId}`} className="text-primary hover:underline">
                  Open account
                </Link>
              ) : null}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
