"use client"

import { useQuery } from "@tanstack/react-query"
import type { ReactNode } from "react"
import Link from "next/link"
import { ShipmentStatusControl, VoidShipmentDialog } from "@/components/console/shipment-actions"
import { PriorityText, StatusBadge } from "@/components/console/status-badge"
import { TableFallback } from "@/components/console/skeletons"
import { Button } from "@/components/ui/button"
import { formatDate, formatMoney, REGION_LABEL, type Role } from "@/lib/domain"
import { shipmentDetailOptions } from "@/lib/queries"

export function ShipmentDetailView({
  id,
  userId,
  role,
}: {
  id: string
  userId: string
  role: Role
}) {
  const query = useQuery(shipmentDetailOptions(userId, role, id))

  if (query.isPending) return <TableFallback />
  if (query.error || !query.data) {
    return (
      <div className="rounded-xl bg-card p-6 ring-1 ring-foreground/10">
        <p className="text-sm">{query.error?.message ?? "This shipment could not be loaded."}</p>
        <Button className="mt-4" variant="outline" onClick={() => void query.refetch()}>
          Try again
        </Button>
      </div>
    )
  }

  const shipment = query.data

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <p className="font-mono text-xs text-muted-foreground uppercase">Shipment</p>
          <h1 className="text-2xl font-medium tracking-tight">{shipment.number}</h1>
          <p className="text-sm text-muted-foreground">{shipment.lane}</p>
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge status={shipment.status} />
            <PriorityText priority={shipment.priority} />
            <span className="text-sm text-muted-foreground">{REGION_LABEL[shipment.region]}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <ShipmentStatusControl
            shipmentId={shipment.id}
            status={shipment.status}
            role={role}
            userId={userId}
          />
          <VoidShipmentDialog
            shipmentId={shipment.id}
            number={shipment.number}
            status={shipment.status}
            role={role}
          />
        </div>
      </div>

      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Fact label="Account">
          <Link href={`/accounts/${shipment.accountId}`} className="hover:underline">
            {shipment.account}
          </Link>
        </Fact>
        <Fact label="Amount">{formatMoney(shipment.amount)}</Fact>
        {shipment.margin != null ? <Fact label="Margin">{formatMoney(shipment.margin)}</Fact> : null}
        <Fact label="Pieces">{shipment.pieces}</Fact>
        <Fact label="Booked">{formatDate(shipment.placedAt)}</Fact>
        <Fact label="ETA">{formatDate(shipment.eta)}</Fact>
        <Fact label="Assignee">{shipment.assignee ?? "Unassigned"}</Fact>
        <Fact label="Contact">{shipment.accountEmail}</Fact>
      </dl>

      {shipment.deskNote ? (
        <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <p className="text-xs text-muted-foreground">Desk note</p>
          <p className="mt-1 text-sm">{shipment.deskNote}</p>
        </div>
      ) : null}

      <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
        <h2 className="text-sm font-medium">Activity</h2>
        <ol className="mt-4 space-y-4">
          {shipment.timeline.map((entry) => (
            <li key={entry.id} className="grid grid-cols-[8rem_1fr] gap-4 text-sm">
              <time className="font-mono text-xs text-muted-foreground" dateTime={entry.at}>
                {formatDate(entry.at)}
              </time>
              <div>
                <p>{entry.summary}</p>
                <p className="text-xs text-muted-foreground">{entry.actorName}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm">{children}</dd>
    </div>
  )
}
