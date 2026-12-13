import * as z from "zod"

export const ROLES = ["admin", "operator", "viewer"] as const
export type Role = (typeof ROLES)[number]

export const SHIPMENT_STATUSES = [
  "booked",
  "loading",
  "underway",
  "arrived",
  "exception",
  "cancelled",
] as const
export type ShipmentStatus = (typeof SHIPMENT_STATUSES)[number]

export const OPERATOR_STATUSES = [
  "booked",
  "loading",
  "underway",
  "arrived",
  "exception",
] as const
export type OperatorStatus = (typeof OPERATOR_STATUSES)[number]

export const REGIONS = ["atlantic", "pacific", "gulf", "mediterranean"] as const
export type Region = (typeof REGIONS)[number]

export const PRIORITIES = ["standard", "expedited", "critical"] as const
export type Priority = (typeof PRIORITIES)[number]

export const TIERS = ["standard", "priority", "enterprise"] as const
export type Tier = (typeof TIERS)[number]

export const PERMISSIONS = [
  "shipments:read",
  "shipments:update",
  "shipments:void",
  "accounts:read",
  "accounts:write",
  "activity:read",
  "desk:manage",
] as const
export type Permission = (typeof PERMISSIONS)[number]

export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  admin: PERMISSIONS,
  operator: [
    "shipments:read",
    "shipments:update",
    "accounts:read",
    "accounts:write",
    "activity:read",
  ],
  viewer: ["shipments:read", "accounts:read", "activity:read"],
}

export const PERMISSION_LABEL: Record<Permission, string> = {
  "shipments:read": "Read the book of shipments",
  "shipments:update": "Move a shipment between statuses",
  "shipments:void": "Void a booking",
  "accounts:read": "Read accounts",
  "accounts:write": "Add account notes",
  "activity:read": "Read the desk activity",
  "desk:manage": "Invite people onto the desk",
}

export const ROLE_LABEL: Record<Role, string> = {
  admin: "Admin",
  operator: "Operator",
  viewer: "Viewer",
}

export const STATUS_LABEL: Record<ShipmentStatus, string> = {
  booked: "Booked",
  loading: "Loading",
  underway: "Underway",
  arrived: "Arrived",
  exception: "Exception",
  cancelled: "Voided",
}

export const REGION_LABEL: Record<Region, string> = {
  atlantic: "Atlantic",
  pacific: "Pacific",
  gulf: "Gulf",
  mediterranean: "Mediterranean",
}

export const PRIORITY_LABEL: Record<Priority, string> = {
  standard: "Standard",
  expedited: "Expedited",
  critical: "Critical",
}

export const TIER_LABEL: Record<Tier, string> = {
  standard: "Standard",
  priority: "Priority",
  enterprise: "Enterprise",
}

export const SHIPMENT_PAGE_SIZE = 10
export const ACCOUNT_PAGE_SIZE = 8

export type TeamMember = {
  id: string
  name: string
  email: string
  role: Role
  title: string
}

export type ShipmentRow = {
  id: string
  number: string
  accountId: string
  account: string
  accountCode: string
  status: ShipmentStatus
  region: Region
  priority: Priority
  origin: string
  destination: string
  lane: string
  amount: number
  margin: number | null
  pieces: number
  placedAt: string
  eta: string
  assigneeId: string | null
  assignee: string | null
  deskNote: string | null
}

export type ShipmentList = {
  rows: ShipmentRow[]
  total: number
  page: number
  pageCount: number
}

export type TimelineEntry = {
  id: string
  at: string
  summary: string
  actorName: string
}

export type ShipmentDetail = ShipmentRow & {
  accountEmail: string
  timeline: TimelineEntry[]
}

export type AccountRow = {
  id: string
  name: string
  code: string
  email: string
  region: Region
  tier: Tier
  since: string
  openShipments: number
  exceptions: number
  noteCount: number
}

export type AccountList = {
  rows: AccountRow[]
  total: number
  page: number
  pageCount: number
}

export type AccountNote = {
  id: string
  body: string
  createdAt: string
  authorName: string
}

export type AccountDetail = AccountRow & {
  notes: AccountNote[]
  shipments: ShipmentRow[]
}

export type ActivityItem = {
  id: string
  at: string
  actorName: string
  summary: string
  shipmentId: string | null
  accountId: string | null
}

export type Overview = {
  openShipments: number
  exceptions: number
  revenue30d: number
  onTimeRate: number
  revenueDelta: number
  onTimeDelta: number
  series: { date: string; revenue: number; shipments: number }[]
  byStatus: { status: ShipmentStatus; count: number }[]
  recent: ShipmentRow[]
}

export type ActionFailure = { ok: false; error: string; field?: string }
export type ActionSuccess<T> = { ok: true; data: T }
export type ActionResult<T> = ActionSuccess<T> | ActionFailure

export function can(role: Role, permission: Permission) {
  return ROLE_PERMISSIONS[role].includes(permission)
}

export function navigationFor(role: Role) {
  const items = [
    { href: "/overview", label: "Overview" },
    { href: "/shipments", label: "Shipments" },
    { href: "/accounts", label: "Accounts" },
    { href: "/activity", label: "Activity" },
  ]
  if (can(role, "desk:manage")) {
    items.push({ href: "/desk", label: "Desk" })
  }
  return items
}

export function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase()
}

export function formatMoney(cents: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(cents / 100)
}

export function formatCompact(cents: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(cents / 100)
}

export function formatDate(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(iso))
}

export function formatDay(day: string) {
  const [year, month, date] = day.split("-").map(Number)
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, (month ?? 1) - 1, date ?? 1)))
}

export function formatPercent(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "percent",
    maximumFractionDigits: 0,
  }).format(value)
}

export function safeNextPath(value: unknown) {
  if (typeof value !== "string") return null
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/sign-in")) {
    return null
  }
  return value
}

export const signInSchema = z.object({
  email: z.email("Enter the email on the desk."),
  password: z.string().min(1, "Enter the password."),
})

export const inviteSchema = z.object({
  name: z.string().trim().min(2, "Enter a name."),
  email: z.email("Enter a valid email."),
  role: z.enum(["operator", "viewer"]),
})

export const noteSchema = z.object({
  accountId: z.string().min(1),
  body: z
    .string()
    .trim()
    .min(8, "Add a little more detail.")
    .max(500, "Keep the note under 500 characters."),
})

export const voidSchema = z.object({
  shipmentId: z.string().min(1),
  reason: z.string().trim().min(8, "Give a short reason for voiding the booking."),
})

export const statusSchema = z.object({
  shipmentId: z.string().min(1),
  status: z.enum(OPERATOR_STATUSES),
})

export type InviteInput = z.infer<typeof inviteSchema>
export type NoteInput = z.infer<typeof noteSchema>
export type VoidInput = z.infer<typeof voidSchema>
export type StatusInput = z.infer<typeof statusSchema>
