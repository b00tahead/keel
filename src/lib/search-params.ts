import {
  createLoader,
  createSerializer,
  parseAsArrayOf,
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
  type inferParserType,
  type LoaderInput,
} from "nuqs/server"
import {
  PRIORITIES,
  REGIONS,
  SHIPMENT_STATUSES,
  TIERS,
} from "@/lib/domain"

const assignee = ["any", "me", "unassigned"] as const
const attention = ["all", "exceptions", "unassigned"] as const

export const shipmentParsers = {
  q: parseAsString.withDefault(""),
  status: parseAsArrayOf(parseAsStringLiteral(SHIPMENT_STATUSES)).withDefault([]),
  region: parseAsStringLiteral(["all", ...REGIONS]).withDefault("all"),
  priority: parseAsStringLiteral(["all", ...PRIORITIES]).withDefault("all"),
  assignee: parseAsStringLiteral(assignee).withDefault("any"),
  min: parseAsInteger,
  max: parseAsInteger,
  from: parseAsString,
  to: parseAsString,
  page: parseAsInteger.withDefault(1),
}

export const accountParsers = {
  q: parseAsString.withDefault(""),
  region: parseAsStringLiteral(["all", ...REGIONS]).withDefault("all"),
  tier: parseAsStringLiteral(["all", ...TIERS]).withDefault("all"),
  attention: parseAsStringLiteral(attention).withDefault("all"),
  page: parseAsInteger.withDefault(1),
}

export type ShipmentFilters = inferParserType<typeof shipmentParsers>
export type AccountFilters = inferParserType<typeof accountParsers>

const loadShipmentFiltersRaw = createLoader(shipmentParsers)
const loadAccountFiltersRaw = createLoader(accountParsers)

export const serializeShipmentFilters = createSerializer(shipmentParsers)
export const serializeAccountFilters = createSerializer(accountParsers)

function validDay(value: string | null) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const [year, month, day] = value.split("-").map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return null
  }
  return value
}

function money(value: number | null) {
  if (value == null || !Number.isFinite(value) || value < 0) return null
  return Math.round(value)
}

export function sanitizeShipmentFilters(filters: ShipmentFilters): ShipmentFilters {
  return {
    q: filters.q.trim(),
    status: SHIPMENT_STATUSES.filter((status) => filters.status.includes(status)),
    region: filters.region,
    priority: filters.priority,
    assignee: filters.assignee,
    min: money(filters.min),
    max: money(filters.max),
    from: validDay(filters.from),
    to: validDay(filters.to),
    page: Number.isFinite(filters.page) && filters.page > 0 ? Math.floor(filters.page) : 1,
  }
}

export function sanitizeAccountFilters(filters: AccountFilters): AccountFilters {
  return {
    q: filters.q.trim(),
    region: filters.region,
    tier: filters.tier,
    attention: filters.attention,
    page: Number.isFinite(filters.page) && filters.page > 0 ? Math.floor(filters.page) : 1,
  }
}

export function readShipmentFilters(input: LoaderInput) {
  return sanitizeShipmentFilters(loadShipmentFiltersRaw(input))
}

export function readAccountFilters(input: LoaderInput) {
  return sanitizeAccountFilters(loadAccountFiltersRaw(input))
}

export function shipmentFiltersActive(filters: ShipmentFilters) {
  return (
    filters.q.length > 0 ||
    filters.status.length > 0 ||
    filters.region !== "all" ||
    filters.priority !== "all" ||
    filters.assignee !== "any" ||
    filters.min != null ||
    filters.max != null ||
    filters.from != null ||
    filters.to != null
  )
}

export function accountFiltersActive(filters: AccountFilters) {
  return (
    filters.q.length > 0 ||
    filters.region !== "all" ||
    filters.tier !== "all" ||
    filters.attention !== "all"
  )
}
