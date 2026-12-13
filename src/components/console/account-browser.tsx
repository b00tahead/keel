"use client"

import { useQuery } from "@tanstack/react-query"
import Link from "next/link"
import { useQueryStates } from "nuqs"
import { useEffect, useRef, useState } from "react"
import { TableFallback } from "@/components/console/skeletons"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
import { REGION_LABEL, REGIONS, TIER_LABEL, TIERS, formatDate } from "@/lib/domain"
import { accountListOptions } from "@/lib/queries"
import {
  accountFiltersActive,
  accountParsers,
  sanitizeAccountFilters,
  type AccountFilters,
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

export function AccountBrowser({ userId }: { userId: string }) {
  const [raw, setRaw] = useQueryStates(accountParsers, {
    history: "replace",
    shallow: true,
    scroll: false,
  })
  const filters = sanitizeAccountFilters(raw)
  const query = useQuery(accountListOptions(userId, filters))
  const [search, setSearch] = useDraft(filters.q, (q) => {
    void setRaw({ q, page: 1 })
  })

  function update(patch: Partial<AccountFilters>) {
    void setRaw({ ...patch, page: patch.page ?? 1 })
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10 md:grid-cols-4">
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="account-search">Search</Label>
          <Input
            id="account-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Name, code, or email"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="account-region">Region</Label>
          <Select
            value={filters.region}
            onValueChange={(region) => update({ region: region as AccountFilters["region"] })}
          >
            <SelectTrigger id="account-region" className="w-full">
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
          <Label htmlFor="tier">Tier</Label>
          <Select
            value={filters.tier}
            onValueChange={(tier) => update({ tier: tier as AccountFilters["tier"] })}
          >
            <SelectTrigger id="tier" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All tiers</SelectItem>
              {TIERS.map((tier) => (
                <SelectItem key={tier} value={tier}>
                  {TIER_LABEL[tier]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="attention">Attention</Label>
          <Select
            value={filters.attention}
            onValueChange={(attention) =>
              update({ attention: attention as AccountFilters["attention"] })
            }
          >
            <SelectTrigger id="attention" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All accounts</SelectItem>
              <SelectItem value="exceptions">Open exceptions</SelectItem>
              <SelectItem value="unassigned">Unassigned freight</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-end">
          <Button
            type="button"
            variant="ghost"
            disabled={!accountFiltersActive(filters)}
            onClick={() =>
              void setRaw({ q: "", region: "all", tier: "all", attention: "all", page: 1 })
            }
          >
            Clear filters
          </Button>
        </div>
      </div>

      <p className="text-sm text-muted-foreground" aria-live="polite">
        {query.data ? `${query.data.total} accounts` : "Loading accounts"}
        {query.isFetching && query.data ? " · updating" : ""}
      </p>

      {query.isPending ? <TableFallback /> : null}
      {query.error ? (
        <div className="rounded-xl bg-card p-6 ring-1 ring-foreground/10">
          <p className="text-sm">{query.error.message}</p>
          <Button className="mt-4" variant="outline" onClick={() => void query.refetch()}>
            Try again
          </Button>
        </div>
      ) : null}
      {query.data && query.data.rows.length === 0 ? (
        <div className="rounded-xl bg-card p-6 ring-1 ring-foreground/10">
          <p className="text-sm">No accounts match these filters.</p>
        </div>
      ) : null}
      {query.data && query.data.rows.length > 0 ? (
        <div className={query.isFetching ? "opacity-70" : undefined}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Account</TableHead>
                <TableHead>Region</TableHead>
                <TableHead>Tier</TableHead>
                <TableHead>Open</TableHead>
                <TableHead>Exceptions</TableHead>
                <TableHead>Since</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {query.data.rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <Link href={`/accounts/${row.id}`} className="font-medium hover:underline">
                      {row.name}
                    </Link>
                    <p className="font-mono text-xs text-muted-foreground">{row.code}</p>
                  </TableCell>
                  <TableCell>{REGION_LABEL[row.region]}</TableCell>
                  <TableCell>{TIER_LABEL[row.tier]}</TableCell>
                  <TableCell className="font-mono tabular-nums">{row.openShipments}</TableCell>
                  <TableCell>
                    {row.exceptions > 0 ? (
                      <Badge variant="destructive">{row.exceptions}</Badge>
                    ) : (
                      <span className="text-muted-foreground">0</span>
                    )}
                  </TableCell>
                  <TableCell>{formatDate(row.since)}</TableCell>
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
