"use client"

import { useQuery } from "@tanstack/react-query"
import Link from "next/link"
import { NoteForm } from "@/components/console/note-form"
import { StatusBadge } from "@/components/console/status-badge"
import { TableFallback } from "@/components/console/skeletons"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  can,
  formatDate,
  formatMoney,
  REGION_LABEL,
  TIER_LABEL,
  type Role,
} from "@/lib/domain"
import { accountDetailOptions } from "@/lib/queries"

export function AccountDetailView({
  id,
  userId,
  role,
  userName,
}: {
  id: string
  userId: string
  role: Role
  userName: string
}) {
  const query = useQuery(accountDetailOptions(userId, role, id))

  if (query.isPending) return <TableFallback />
  if (query.error || !query.data) {
    return (
      <div className="rounded-xl bg-card p-6 ring-1 ring-foreground/10">
        <p className="text-sm">{query.error?.message ?? "This account could not be loaded."}</p>
        <Button className="mt-4" variant="outline" onClick={() => void query.refetch()}>
          Try again
        </Button>
      </div>
    )
  }

  const account = query.data

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="font-mono text-xs text-muted-foreground uppercase">{account.code}</p>
        <h1 className="text-2xl font-medium tracking-tight">{account.name}</h1>
        <p className="text-sm text-muted-foreground">
          {TIER_LABEL[account.tier]} · {REGION_LABEL[account.region]} · {account.email}
        </p>
      </div>

      <dl className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <dt className="text-xs text-muted-foreground">Open shipments</dt>
          <dd className="mt-1 font-mono text-2xl tabular-nums">{account.openShipments}</dd>
        </div>
        <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <dt className="text-xs text-muted-foreground">Exceptions</dt>
          <dd className="mt-1 font-mono text-2xl tabular-nums">{account.exceptions}</dd>
        </div>
        <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <dt className="text-xs text-muted-foreground">Customer since</dt>
          <dd className="mt-1 text-sm">{formatDate(account.since)}</dd>
        </div>
      </dl>

      <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
        <h2 className="text-sm font-medium">Recent shipments</h2>
        <Table className="mt-3">
          <TableHeader>
            <TableRow>
              <TableHead>Shipment</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Lane</TableHead>
              <TableHead className="text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {account.shipments.map((shipment) => (
              <TableRow key={shipment.id}>
                <TableCell>
                  <Link href={`/shipments/${shipment.id}`} className="hover:underline">
                    {shipment.number}
                  </Link>
                </TableCell>
                <TableCell>
                  <StatusBadge status={shipment.status} />
                </TableCell>
                <TableCell>{shipment.lane}</TableCell>
                <TableCell className="text-right font-mono tabular-nums">
                  {formatMoney(shipment.amount)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-4">
          <h2 className="text-sm font-medium">Notes</h2>
          {account.notes.length === 0 ? (
            <p className="text-sm text-muted-foreground">No notes on this account yet.</p>
          ) : (
            <ul className="space-y-3">
              {account.notes.map((note) => (
                <li key={note.id} className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
                  <p className="text-sm">{note.body}</p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {note.authorName} · <time dateTime={note.createdAt}>{formatDate(note.createdAt)}</time>
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
        {can(role, "accounts:write") ? (
          <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
            <NoteForm accountId={account.id} userId={userId} role={role} authorName={userName} />
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Viewers can read notes. Operators and admins can add them.
          </p>
        )}
      </div>
    </div>
  )
}
