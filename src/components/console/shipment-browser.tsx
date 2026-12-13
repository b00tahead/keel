"use client"

import { useQuery } from "@tanstack/react-query"
import Link from "next/link"
import { useQueryStates } from "nuqs"
import { useEffect, useRef, useState } from "react"
import { PriorityText, StatusBadge } from "@/components/console/status-badge"
import { ShipmentStatusControl } from "@/components/console/shipment-actions"
import { TableFallback } from "@/components/console/skeletons"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  formatDate,
  formatMoney,
  PRIORITIES,
  PRIORITY_LABEL,
  REGIONS,
  REGION_LABEL,
  SHIPMENT_STATUSES,
  STATUS_LABEL,
  type Role,
} from "@/lib/domain"
import { shipmentListOptions } from "@/lib/queries"
import {
  sanitizeShipmentFilters,
  shipmentFiltersActive,
  shipmentParsers,
  type ShipmentFilters,
} from "@/lib/search-params"

function useDraft(value: string, onCommit: (value: string) => void) {
  const [draft, setDraft] = useState(value)
  const commitRef = useRef(onCommit)
  commitRef.current = onCommit

  useEffect(() => {
    setDraft(value)
  }, [value])

  useEffect(() => {
    if (draft === value) return
    const handle = window.setTimeout(() => {
      commitRef.current(draft)
    }, 300)
    return () => window.clearTimeout(handle)
  }, [draft, value])

  return [draft, setDraft] as const
}

export function ShipmentBrowser({ userId, role }: { userId: string; role: Role }) {
  const [raw, setRaw] = useQueryStates(shipmentParsers, {
    history: "replace",
    shallow: true,
    scroll: false,
  })
  const filters = sanitizeShipmentFilters(raw)
  const query = useQuery(shipmentListOptions(userId, role, filters))

  function update(patch: Partial<ShipmentFilters>) {
    void setRaw({ ...patch, page: patch.page ?? 1 })
  }

  const [search, setSearch] = useDraft(filters.q, (q) => update({ q }))
  const [min, setMin] = useDraft(filters.min?.toString() ?? "", (value) =>
    update({ min: value === "" ? null : Number(value) }),
  )
  const [max, setMax] = useDraft(filters.max?.toString() ?? "", (value) =>
    update({ max: value === "" ? null : Number(value) }),
  )

  return (
    <div className="space-y-4">
      <div className="grid gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10 md:grid-cols-2 xl:grid-cols-4">
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="shipment-search">Search</Label>
          <Input
            id="shipment-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Number, account, or port"
          />
        </div>
        <div className="space-y-2">
          <Label>Status</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="w-full justify-start font-normal">
                {filters.status.length === 0
                  ? "Any status"
                  : filters.status.map((status) => STATUS_LABEL[status]).join(", ")}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-56 space-y-2">
              {SHIPMENT_STATUSES.map((status) => (
                <label key={status} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={filters.status.includes(status)}
                    onCheckedChange={(checked) => {
                      const next =
                        checked === true
                          ? [...filters.status, status]
                          : filters.status.filter((item) => item !== status)
                      update({
                        status: SHIPMENT_STATUSES.filter((item) => next.includes(item)),
                      })
                    }}
                  />
                  {STATUS_LABEL[status]}
                </label>
              ))}
            </PopoverContent>
          </Popover>
        </div>
        <div className="space-y-2">
          <Label htmlFor="region">Region</Label>
          <Select
            value={filters.region}
            onValueChange={(region) => update({ region: region as ShipmentFilters["region"] })}
          >
            <SelectTrigger id="region" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All regions</SelectItem>
              {REGIONS.map((region) => (
                <SelectItem key={region} value={region}>
                  {REGION_LABEL[region]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="priority">Priority</Label>
          <Select
            value={filters.priority}
            onValueChange={(priority) =>
              update({ priority: priority as ShipmentFilters["priority"] })
            }
          >
            <SelectTrigger id="priority" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All priorities</SelectItem>
              {PRIORITIES.map((priority) => (
                <SelectItem key={priority} value={priority}>
                  {PRIORITY_LABEL[priority]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="assignee">Assignee</Label>
          <Select
            value={filters.assignee}
            onValueChange={(assignee) =>
              update({ assignee: assignee as ShipmentFilters["assignee"] })
            }
          >
            <SelectTrigger id="assignee" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="any">Anyone</SelectItem>
              <SelectItem value="me">Assigned to me</SelectItem>
              <SelectItem value="unassigned">Unassigned</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="min">Minimum ($)</Label>
          <Input
            id="min"
            inputMode="numeric"
            value={min}
            onChange={(event) => setMin(event.target.value.replace(/[^\d]/g, ""))}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="max">Maximum ($)</Label>
          <Input
            id="max"
            inputMode="numeric"
            value={max}
            onChange={(event) => setMax(event.target.value.replace(/[^\d]/g, ""))}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="from">Booked from</Label>
          <Input
            id="from"
            type="date"
            value={filters.from ?? ""}
            onChange={(event) => update({ from: event.target.value || null })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="to">Booked to</Label>
          <Input
            id="to"
            type="date"
            value={filters.to ?? ""}
            onChange={(event) => update({ to: event.target.value || null })}
          />
        </div>
        <div className="flex items-end">
          <Button
            type="button"
            variant="ghost"
            disabled={!shipmentFiltersActive(filters)}
            onClick={() =>
              void setRaw({
                q: "",
                status: [],
                region: "all",
                priority: "all",
                assignee: "any",
                min: null,
                max: null,
                from: null,
                to: null,
                page: 1,
              })
            }
          >
            Clear filters
          </Button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
        <p aria-live="polite">
          {query.data
            ? `${query.data.total} shipment${query.data.total === 1 ? "" : "s"}`
            : "Loading the book"}
          {query.isFetching && query.data ? " · updating" : ""}
        </p>
      </div>

      {query.isPending ? <TableFallback /> : null}
      {query.error ? (
        <div className="rounded-xl bg-card p-6 ring-1 ring-foreground/10">
          <p className="text-sm">{query.error.message}</p>
          <Button className="mt-4" variant="outline" onClick={() => void query.refetch()}>
            Try again
          </Button>
        </div>
      ) : null}
      {query.data && query.data.total === 0 ? (
        <div className="rounded-xl bg-card p-6 ring-1 ring-foreground/10">
          <p className="text-sm">No shipments match these filters.</p>
        </div>
      ) : null}
      {query.data && query.data.total > 0 && query.data.rows.length === 0 ? (
        <div className="rounded-xl bg-card p-6 ring-1 ring-foreground/10">
          <p className="text-sm">This page is empty.</p>
          <Button className="mt-4" variant="outline" onClick={() => update({ page: 1 })}>
            Back to the first page
          </Button>
        </div>
      ) : null}
      {query.data && query.data.rows.length > 0 ? (
        <div className={query.isFetching ? "opacity-70" : undefined} aria-busy={query.isFetching}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Shipment</TableHead>
                <TableHead>Account</TableHead>
                <TableHead>Lane</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>ETA</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {query.data.rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <Link href={`/shipments/${row.id}`} className="font-medium hover:underline">
                      {row.number}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {row.assignee ?? "Unassigned"}
                    </p>
                  </TableCell>
                  <TableCell>
                    <Link href={`/accounts/${row.accountId}`} className="hover:underline">
                      {row.account}
                    </Link>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{row.lane}</TableCell>
                  <TableCell>
                    <ShipmentStatusControl
                      shipmentId={row.id}
                      status={row.status}
                      role={role}
                      userId={userId}
                    />
                  </TableCell>
                  <TableCell>
                    <PriorityText priority={row.priority} />
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{formatDate(row.eta)}</TableCell>
                  <TableCell className="text-right font-mono tabular-nums">
                    {formatMoney(row.amount)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="mt-4 flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Page {query.data.page} of {query.data.pageCount}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={filters.page <= 1}
                onClick={() => update({ page: filters.page - 1 })}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={filters.page >= query.data.pageCount}
                onClick={() => update({ page: filters.page + 1 })}
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
