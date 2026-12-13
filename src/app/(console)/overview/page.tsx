import { Suspense } from "react"
import { RevenueChart, StatusChart } from "@/components/console/charts"
import { PageHeader } from "@/components/console/page-header"
import { ChartFallback, KpiFallback, TableFallback } from "@/components/console/skeletons"
import { StatusBadge } from "@/components/console/status-badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { requirePermission } from "@/lib/auth"
import { queryOverview } from "@/lib/data"
import { formatCompact, formatDate, formatMoney, formatPercent, STATUS_LABEL } from "@/lib/domain"
import Link from "next/link"

export const metadata = { title: "Overview" }

export default function OverviewPage() {
  return (
    <>
      <PageHeader
        eyebrow="Book"
        title="Overview"
        description="Thirty days of freight, counted from the same cached read the charts use."
      />
      <Suspense fallback={<KpiFallback />}>
        <KpiRow />
      </Suspense>
      <div className="grid gap-4 lg:grid-cols-5">
        <Suspense fallback={<ChartFallback />}>
          <RevenueCard />
        </Suspense>
        <Suspense fallback={<ChartFallback />}>
          <StatusCard />
        </Suspense>
      </div>
      <Suspense fallback={<TableFallback />}>
        <RecentShipments />
      </Suspense>
    </>
  )
}

async function KpiRow() {
  const user = await requirePermission("shipments:read")
  const overview = await queryOverview(user.role)

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Kpi label="Open shipments" value={String(overview.openShipments)} />
      <Kpi label="Exceptions" value={String(overview.exceptions)} />
      <Kpi
        label="Revenue, 30 days"
        value={formatCompact(overview.revenue30d)}
        detail={`${overview.revenueDelta >= 0 ? "+" : ""}${formatPercent(overview.revenueDelta)} vs the prior 30 days`}
      />
      <Kpi
        label="On-time arrivals"
        value={formatPercent(overview.onTimeRate)}
        detail={`${overview.onTimeDelta >= 0 ? "+" : ""}${formatPercent(overview.onTimeDelta)} vs the prior 30 days`}
      />
    </div>
  )
}

function Kpi({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-2 font-mono text-2xl tabular-nums">{value}</p>
      {detail ? <p className="mt-2 text-xs text-muted-foreground">{detail}</p> : null}
    </div>
  )
}

async function RevenueCard() {
  const user = await requirePermission("shipments:read")
  const overview = await queryOverview(user.role)
  return (
    <section className="rounded-xl bg-card p-4 ring-1 ring-foreground/10 lg:col-span-3">
      <h2 className="text-sm font-medium">Booked revenue</h2>
      <p className="mb-4 text-xs text-muted-foreground">Voided bookings are left out.</p>
      <RevenueChart data={overview.series} />
    </section>
  )
}

async function StatusCard() {
  const user = await requirePermission("shipments:read")
  const overview = await queryOverview(user.role)
  return (
    <section className="rounded-xl bg-card p-4 ring-1 ring-foreground/10 lg:col-span-2">
      <h2 className="text-sm font-medium">By status</h2>
      <p className="mb-4 text-xs text-muted-foreground">
        {overview.byStatus.map((item) => `${STATUS_LABEL[item.status]} ${item.count}`).join(" · ")}
      </p>
      <StatusChart data={overview.byStatus} />
    </section>
  )
}

async function RecentShipments() {
  const user = await requirePermission("shipments:read")
  const overview = await queryOverview(user.role)
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-medium">Latest bookings</h2>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Shipment</TableHead>
            <TableHead>Account</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Booked</TableHead>
            <TableHead className="text-right">Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {overview.recent.map((shipment) => (
            <TableRow key={shipment.id}>
              <TableCell>
                <Link href={`/shipments/${shipment.id}`} className="hover:underline">
                  {shipment.number}
                </Link>
              </TableCell>
              <TableCell>{shipment.account}</TableCell>
              <TableCell>
                <StatusBadge status={shipment.status} />
              </TableCell>
              <TableCell>{formatDate(shipment.placedAt)}</TableCell>
              <TableCell className="text-right font-mono tabular-nums">
                {formatMoney(shipment.amount)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  )
}
