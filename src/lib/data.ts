import "server-only"
import { cacheLife, cacheTag } from "next/cache"
import {
  ACCOUNT_PAGE_SIZE,
  SHIPMENT_PAGE_SIZE,
  STATUS_LABEL,
  type AccountDetail,
  type AccountList,
  type AccountRow,
  type ActivityItem,
  type Overview,
  type Role,
  type ShipmentDetail,
  type ShipmentList,
  type ShipmentRow,
  type ShipmentStatus,
  type TeamMember,
} from "@/lib/domain"
import type { AccountFilters, ShipmentFilters } from "@/lib/search-params"
import {
  listAccounts,
  listActivity,
  listNotes,
  listShipments,
  listUsers,
  type ShipmentRecord,
} from "@/lib/store"

const ANCHOR_MS = Date.UTC(2026, 11, 13, 15, 0, 0)
const DAY = 86_400_000

function dayKey(iso: string) {
  return iso.slice(0, 10)
}

function redact(row: ShipmentRow, role: Role): ShipmentRow {
  if (role === "admin") return row
  return { ...row, margin: null }
}

function toRow(shipment: ShipmentRecord, role: Role): ShipmentRow {
  const account = listAccounts().find((item) => item.id === shipment.accountId)
  const assignee = listUsers().find((user) => user.id === shipment.assigneeId)
  return redact(
    {
      id: shipment.id,
      number: shipment.number,
      accountId: shipment.accountId,
      account: account?.name ?? "Unknown account",
      accountCode: account?.code ?? "",
      status: shipment.status,
      region: shipment.region,
      priority: shipment.priority,
      origin: shipment.origin,
      destination: shipment.destination,
      lane: `${shipment.origin} → ${shipment.destination}`,
      amount: shipment.amount,
      margin: shipment.margin,
      pieces: shipment.pieces,
      placedAt: shipment.placedAt,
      eta: shipment.eta,
      assigneeId: shipment.assigneeId,
      assignee: assignee?.name ?? null,
      deskNote: shipment.deskNote,
    },
    role,
  )
}

function matchesShipment(
  shipment: ShipmentRecord,
  filters: ShipmentFilters,
  assigneeId: string | null,
) {
  if (filters.status.length > 0 && !filters.status.includes(shipment.status)) return false
  if (filters.region !== "all" && shipment.region !== filters.region) return false
  if (filters.priority !== "all" && shipment.priority !== filters.priority) return false
  if (filters.assignee === "me" && shipment.assigneeId !== assigneeId) return false
  if (filters.assignee === "unassigned" && shipment.assigneeId) return false
  if (filters.min != null && shipment.amount < filters.min * 100) return false
  if (filters.max != null && shipment.amount > filters.max * 100) return false
  const placed = dayKey(shipment.placedAt)
  if (filters.from && placed < filters.from) return false
  if (filters.to && placed > filters.to) return false
  if (filters.q) {
    const account = listAccounts().find((item) => item.id === shipment.accountId)
    const haystack = [
      shipment.number,
      shipment.origin,
      shipment.destination,
      account?.name,
      account?.code,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
    if (!haystack.includes(filters.q.toLowerCase())) return false
  }
  return true
}

async function loadShipments(
  filters: ShipmentFilters,
  role: Role,
  assigneeId: string | null,
): Promise<ShipmentList> {
  "use cache"
  cacheLife("minutes")
  cacheTag("shipments")

  const matched = listShipments()
    .filter((shipment) => matchesShipment(shipment, filters, assigneeId))
    .sort((a, b) => (a.placedAt < b.placedAt ? 1 : -1))
  const total = matched.length
  const pageCount = Math.max(1, Math.ceil(total / SHIPMENT_PAGE_SIZE))
  const start = (filters.page - 1) * SHIPMENT_PAGE_SIZE
  return {
    rows: matched.slice(start, start + SHIPMENT_PAGE_SIZE).map((shipment) => toRow(shipment, role)),
    total,
    page: filters.page,
    pageCount,
  }
}

export async function queryShipments(filters: ShipmentFilters, user: TeamMember) {
  return loadShipments(filters, user.role, filters.assignee === "me" ? user.id : null)
}

async function loadShipment(id: string, role: Role): Promise<ShipmentDetail | null> {
  "use cache"
  cacheLife("minutes")
  cacheTag("shipments", `shipment:${id}`)

  const shipment = listShipments().find((item) => item.id === id)
  if (!shipment) return null
  const account = listAccounts().find((item) => item.id === shipment.accountId)
  const timeline = listActivity()
    .filter((item) => item.shipmentId === id)
    .slice(0, 12)
  return {
    ...toRow(shipment, role),
    accountEmail: account?.email ?? "",
    timeline,
  }
}

export async function queryShipment(id: string, role: Role) {
  return loadShipment(id, role)
}

function accountStats(accountId: string) {
  const shipments = listShipments().filter((shipment) => shipment.accountId === accountId)
  return {
    openShipments: shipments.filter(
      (shipment) => shipment.status !== "arrived" && shipment.status !== "cancelled",
    ).length,
    exceptions: shipments.filter((shipment) => shipment.status === "exception").length,
    noteCount: listNotes().filter((note) => note.accountId === accountId).length,
  }
}

async function loadAccounts(filters: AccountFilters): Promise<AccountList> {
  "use cache"
  cacheLife("minutes")
  cacheTag("accounts", "shipments")

  const rows = listAccounts()
    .map((account): AccountRow => ({
      ...account,
      ...accountStats(account.id),
    }))
    .filter((account) => {
      if (filters.region !== "all" && account.region !== filters.region) return false
      if (filters.tier !== "all" && account.tier !== filters.tier) return false
      if (filters.attention === "exceptions" && account.exceptions === 0) return false
      if (filters.attention === "unassigned") {
        const hasUnassigned = listShipments().some(
          (shipment) =>
            shipment.accountId === account.id &&
            !shipment.assigneeId &&
            shipment.status !== "arrived" &&
            shipment.status !== "cancelled",
        )
        if (!hasUnassigned) return false
      }
      if (filters.q) {
        const haystack = `${account.name} ${account.code} ${account.email}`.toLowerCase()
        if (!haystack.includes(filters.q.toLowerCase())) return false
      }
      return true
    })
    .sort((a, b) => b.openShipments - a.openShipments || a.name.localeCompare(b.name))

  const total = rows.length
  const pageCount = Math.max(1, Math.ceil(total / ACCOUNT_PAGE_SIZE))
  const start = (filters.page - 1) * ACCOUNT_PAGE_SIZE
  return {
    rows: rows.slice(start, start + ACCOUNT_PAGE_SIZE),
    total,
    page: filters.page,
    pageCount,
  }
}

export async function queryAccounts(filters: AccountFilters) {
  return loadAccounts(filters)
}

async function loadAccount(id: string, role: Role): Promise<AccountDetail | null> {
  "use cache"
  cacheLife("minutes")
  cacheTag("accounts", `account:${id}`, "shipments")

  const account = listAccounts().find((item) => item.id === id)
  if (!account) return null
  const notes = listNotes()
    .filter((note) => note.accountId === id)
    .map(({ accountId: _accountId, authorId: _authorId, ...note }) => note)
  const shipments = listShipments()
    .filter((shipment) => shipment.accountId === id)
    .sort((a, b) => (a.placedAt < b.placedAt ? 1 : -1))
    .slice(0, 8)
    .map((shipment) => toRow(shipment, role))
  return {
    ...account,
    ...accountStats(id),
    notes,
    shipments,
  }
}

export async function queryAccount(id: string, role: Role) {
  return loadAccount(id, role)
}

async function loadDesk(): Promise<TeamMember[]> {
  "use cache"
  cacheLife("minutes")
  cacheTag("desk")
  return listUsers()
}

export async function queryDesk() {
  return loadDesk()
}

async function loadActivity(): Promise<ActivityItem[]> {
  "use cache"
  cacheLife("minutes")
  cacheTag("activity")
  return listActivity().slice(0, 40)
}

export async function queryActivity() {
  return loadActivity()
}

async function loadOverview(role: Role): Promise<Overview> {
  "use cache"
  cacheLife("minutes")
  cacheTag("overview", "shipments")

  const shipments = listShipments()
  const openShipments = shipments.filter(
    (shipment) => shipment.status !== "arrived" && shipment.status !== "cancelled",
  ).length
  const exceptions = shipments.filter((shipment) => shipment.status === "exception").length

  const recentStart = ANCHOR_MS - 30 * DAY
  const priorStart = ANCHOR_MS - 60 * DAY
  const revenueOf = (shipment: ShipmentRecord) =>
    shipment.status === "cancelled" ? 0 : shipment.amount
  const inWindow = (shipment: ShipmentRecord, start: number, end: number) => {
    const placed = Date.parse(shipment.placedAt)
    return placed >= start && placed < end
  }
  const revenue30d = shipments
    .filter((shipment) => inWindow(shipment, recentStart, ANCHOR_MS + DAY))
    .reduce((sum, shipment) => sum + revenueOf(shipment), 0)
  const priorRevenue = shipments
    .filter((shipment) => inWindow(shipment, priorStart, recentStart))
    .reduce((sum, shipment) => sum + revenueOf(shipment), 0)

  const rate = (start: number, end: number) => {
    const arrived = shipments.filter(
      (shipment) =>
        shipment.status === "arrived" && inWindow(shipment, start, end),
    )
    if (arrived.length === 0) return 0
    return arrived.filter((shipment) => shipment.onTime).length / arrived.length
  }
  const onTimeRate = rate(recentStart, ANCHOR_MS + DAY)
  const priorOnTime = rate(priorStart, recentStart)

  const series = Array.from({ length: 30 }, (_, index) => {
    const daysAgo = 29 - index
    const start = ANCHOR_MS - daysAgo * DAY
    const key = new Date(start).toISOString().slice(0, 10)
    const dayShipments = shipments.filter(
      (shipment) => dayKey(shipment.placedAt) === key && shipment.status !== "cancelled",
    )
    return {
      date: key,
      revenue: dayShipments.reduce((sum, shipment) => sum + shipment.amount, 0),
      shipments: dayShipments.length,
    }
  })

  const byStatus = (Object.keys(STATUS_LABEL) as ShipmentStatus[]).map((status) => ({
    status,
    count: shipments.filter((shipment) => shipment.status === status).length,
  }))

  const recent = [...shipments]
    .sort((a, b) => (a.placedAt < b.placedAt ? 1 : -1))
    .slice(0, 6)
    .map((shipment) => toRow(shipment, role))

  return {
    openShipments,
    exceptions,
    revenue30d,
    onTimeRate,
    revenueDelta: priorRevenue === 0 ? 0 : (revenue30d - priorRevenue) / priorRevenue,
    onTimeDelta: onTimeRate - priorOnTime,
    series,
    byStatus,
    recent,
  }
}

export async function queryOverview(role: Role) {
  return loadOverview(role)
}
