import "server-only"
import { scryptSync, randomBytes, timingSafeEqual } from "node:crypto"
import { DEMO_ACCOUNTS, INVITE_PASSWORD } from "@/lib/demo-accounts"
import type {
  AccountNote,
  ActivityItem,
  Priority,
  Region,
  Role,
  ShipmentStatus,
  TeamMember,
  Tier,
} from "@/lib/domain"

const ANCHOR_MS = Date.UTC(2026, 11, 13, 15, 0, 0)

export type AccountRecord = {
  id: string
  name: string
  code: string
  email: string
  region: Region
  tier: Tier
  since: string
}

export type ShipmentRecord = {
  id: string
  number: string
  accountId: string
  status: ShipmentStatus
  region: Region
  priority: Priority
  origin: string
  destination: string
  amount: number
  margin: number
  pieces: number
  placedAt: string
  eta: string
  assigneeId: string | null
  deskNote: string | null
  onTime: boolean | null
}

type StoredUser = TeamMember & { passwordHash: string }

type StoredActivity = ActivityItem & { actorId: string }

type NoteRecord = AccountNote & { accountId: string; authorId: string }

type Database = {
  users: StoredUser[]
  accounts: AccountRecord[]
  shipments: ShipmentRecord[]
  notes: NoteRecord[]
  activity: StoredActivity[]
}

function hashPassword(password: string, salt = randomBytes(16).toString("hex")) {
  const hash = scryptSync(password, salt, 32).toString("hex")
  return `${salt}:${hash}`
}

function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":")
  if (!salt || !hash) return false
  const next = scryptSync(password, salt, 32)
  const previous = Buffer.from(hash, "hex")
  if (next.length !== previous.length) return false
  return timingSafeEqual(next, previous)
}

function toPublicUser(user: StoredUser): TeamMember {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    title: user.title,
  }
}

function mulberry32(seed: number) {
  let state = seed
  return () => {
    state |= 0
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function pick<T>(rng: () => number, values: readonly T[]) {
  return values[Math.floor(rng() * values.length)]
}

function iso(daysAgo: number, hour: number) {
  return new Date(ANCHOR_MS - daysAgo * 86_400_000 - hour * 3_600_000).toISOString()
}

const lanes: Record<Region, [string, string][]> = {
  atlantic: [
    ["Rotterdam", "Savannah"],
    ["Antwerp", "Newark"],
    ["Halifax", "Hamburg"],
    ["Le Havre", "Charleston"],
  ],
  pacific: [
    ["Busan", "Oakland"],
    ["Yokohama", "Seattle"],
    ["Kaohsiung", "Long Beach"],
    ["Shanghai", "Vancouver"],
  ],
  gulf: [
    ["Houston", "Veracruz"],
    ["New Orleans", "Tampico"],
    ["Mobile", "Cartagena"],
    ["Houston", "Santos"],
  ],
  mediterranean: [
    ["Valencia", "Genoa"],
    ["Piraeus", "Alexandria"],
    ["Barcelona", "Istanbul"],
    ["Genoa", "Casablanca"],
  ],
}

const statusWeights: { status: ShipmentStatus; weight: number }[] = [
  { status: "booked", weight: 14 },
  { status: "loading", weight: 12 },
  { status: "underway", weight: 28 },
  { status: "arrived", weight: 30 },
  { status: "exception", weight: 9 },
  { status: "cancelled", weight: 7 },
]

function weightedStatus(rng: () => number) {
  const total = statusWeights.reduce((sum, item) => sum + item.weight, 0)
  let cursor = rng() * total
  for (const item of statusWeights) {
    cursor -= item.weight
    if (cursor <= 0) return item.status
  }
  return "booked" as const
}

function seed(): Database {
  const rng = mulberry32(0x6ee1)
  const users: StoredUser[] = DEMO_ACCOUNTS.map((account) => ({
    id: account.id,
    name: account.name,
    email: account.email,
    role: account.role,
    title: account.title,
    passwordHash: hashPassword(account.password),
  }))

  const accountSeeds: [string, string, Region, Tier, string][] = [
    ["Northwind Provisions", "northwind", "atlantic", "enterprise", "2016-03-18"],
    ["Hale & Cedar", "hale", "pacific", "priority", "2018-11-02"],
    ["Marlow Citrus", "marlow", "gulf", "standard", "2021-06-09"],
    ["Sable Ceramics", "sable", "mediterranean", "priority", "2019-01-22"],
    ["Oster Fisheries", "oster", "atlantic", "enterprise", "2014-08-30"],
    ["Kite & Loom", "kite", "pacific", "standard", "2022-02-14"],
    ["Brasa Coffee", "brasa", "gulf", "priority", "2020-09-07"],
    ["Veld Spice", "veld", "mediterranean", "enterprise", "2017-05-19"],
    ["Plover Paper", "plover", "atlantic", "standard", "2023-01-11"],
    ["Iona Glass", "iona", "pacific", "priority", "2019-10-28"],
    ["Redhook Timber", "redhook", "gulf", "enterprise", "2015-12-04"],
    ["Cairn Botanics", "cairn", "mediterranean", "standard", "2021-04-16"],
  ]

  const accounts: AccountRecord[] = accountSeeds.map(
    ([name, code, region, tier, since]) => ({
      id: `acc_${code}`,
      name,
      code,
      email: `ops@${code}.example`,
      region,
      tier,
      since,
    }),
  )

  const priorities: Priority[] = ["standard", "standard", "standard", "expedited", "critical"]
  const shipments: ShipmentRecord[] = []
  const activity: StoredActivity[] = []

  for (let index = 0; index < 60; index += 1) {
    const account = pick(rng, accounts)
    const region = rng() > 0.25 ? account.region : pick(rng, ["atlantic", "pacific", "gulf", "mediterranean"] as const)
    const [origin, destination] = pick(rng, lanes[region])
    const status = weightedStatus(rng)
    const daysAgo = Math.floor(rng() * 44)
    const hour = Math.floor(rng() * 10) + 6
    const placedAt = iso(daysAgo, hour)
    const transitDays = 4 + Math.floor(rng() * 14)
    const eta = new Date(Date.parse(placedAt) + transitDays * 86_400_000).toISOString()
    const amount = (18_000 + Math.floor(rng() * 220_000)) * 100
    const margin = Math.round(amount * (0.08 + rng() * 0.14))
    const assigneeRoll = rng()
    const assigneeId = assigneeRoll < 0.42 ? "usr_jordan" : assigneeRoll < 0.7 ? "usr_avery" : null
    const priority = status === "exception" && rng() > 0.4 ? "critical" : pick(rng, priorities)
    const onTime = status === "arrived" ? rng() > 0.18 : null
    const deskNote =
      status === "exception"
        ? pick(rng, [
            "Customs hold at destination.",
            "Reefer temperature drifted overnight.",
            "Consignee missed the delivery window.",
            "Transshipment missed the feeder.",
          ])
        : status === "cancelled"
          ? "Booking released before cargo gated in."
          : null

    const shipment: ShipmentRecord = {
      id: `shp_${String(index + 1).padStart(3, "0")}`,
      number: `KL-${10420 + index}`,
      accountId: account.id,
      status,
      region,
      priority,
      origin,
      destination,
      amount,
      margin,
      pieces: 4 + Math.floor(rng() * 70),
      placedAt,
      eta,
      assigneeId,
      deskNote,
      onTime,
    }
    shipments.push(shipment)

    const actor = users.find((user) => user.id === (assigneeId ?? "usr_avery")) ?? users[0]
    activity.push({
      id: `act_${shipment.id}`,
      at: placedAt,
      actorId: actor.id,
      actorName: actor.name,
      summary: `Opened ${shipment.number} for ${account.name}.`,
      shipmentId: shipment.id,
      accountId: account.id,
    })
    if (status === "exception" && deskNote) {
      activity.push({
        id: `act_${shipment.id}_ex`,
        at: eta,
        actorId: "usr_jordan",
        actorName: "Jordan Hale",
        summary: `Flagged ${shipment.number}: ${deskNote}`,
        shipmentId: shipment.id,
        accountId: account.id,
      })
    }
  }

  const notes: NoteRecord[] = [
    {
      id: "note_001",
      accountId: "acc_oster",
      authorId: "usr_jordan",
      authorName: "Jordan Hale",
      body: "Oster wants the Halifax fish lane kept on the Tuesday feeder. Do not roll it to Thursday.",
      createdAt: iso(6, 9),
    },
    {
      id: "note_002",
      accountId: "acc_northwind",
      authorId: "usr_avery",
      authorName: "Avery Chen",
      body: "Northwind will prepay the next three Atlantic bookings. Margin stays on the enterprise schedule.",
      createdAt: iso(12, 11),
    },
    {
      id: "note_003",
      accountId: "acc_brasa",
      authorId: "usr_jordan",
      authorName: "Jordan Hale",
      body: "Brasa asked for a call before any Gulf exception is released to the consignee.",
      createdAt: iso(3, 15),
    },
  ]

  activity.sort((a, b) => (a.at < b.at ? 1 : -1))

  return { users, accounts, shipments, notes, activity }
}

const db = seed()
let clock = ANCHOR_MS

function nowIso() {
  clock += 60_000
  return new Date(clock).toISOString()
}

function pushActivity(entry: StoredActivity) {
  db.activity.unshift(entry)
  if (db.activity.length > 200) db.activity.length = 200
}

export function authenticate(email: string, password: string) {
  const user = db.users.find((item) => item.email === email.trim().toLowerCase())
  if (!user || !verifyPassword(password, user.passwordHash)) return null
  return toPublicUser(user)
}

export function findUserById(id: string) {
  const user = db.users.find((item) => item.id === id)
  return user ? toPublicUser(user) : null
}

export function listUsers() {
  return db.users.map(toPublicUser)
}

export function listAccounts() {
  return db.accounts.map((account) => ({ ...account }))
}

export function listShipments() {
  return db.shipments.map((shipment) => ({ ...shipment }))
}

export function listNotes() {
  return db.notes.map((note) => ({ ...note }))
}

export function listActivity() {
  return db.activity.map(({ actorId: _actorId, ...activity }) => activity)
}

export function updateShipmentStatus(
  id: string,
  status: ShipmentStatus,
  actor: TeamMember,
) {
  const current = db.shipments.find((shipment) => shipment.id === id)
  if (!current) return null
  if (current.status === "cancelled") return { error: "A voided booking cannot be moved." as const }
  const next: ShipmentRecord = {
    ...current,
    status,
    deskNote:
      status === "exception"
        ? current.deskNote ?? "Flagged from the desk."
        : status === "cancelled"
          ? current.deskNote
          : null,
    onTime: status === "arrived" ? (current.onTime ?? true) : null,
  }
  db.shipments = db.shipments.map((shipment) => (shipment.id === id ? next : shipment))
  pushActivity({
    id: `act_${crypto.randomUUID()}`,
    at: nowIso(),
    actorId: actor.id,
    actorName: actor.name,
    summary: `Moved ${next.number} to ${status === "cancelled" ? "voided" : status}.`,
    shipmentId: next.id,
    accountId: next.accountId,
  })
  return { shipment: { ...next } }
}

export function voidShipment(id: string, reason: string, actor: TeamMember) {
  const current = db.shipments.find((shipment) => shipment.id === id)
  if (!current) return null
  if (current.status === "cancelled") return { error: "This booking is already void." as const }
  const next: ShipmentRecord = {
    ...current,
    status: "cancelled",
    deskNote: reason,
    onTime: null,
  }
  db.shipments = db.shipments.map((shipment) => (shipment.id === id ? next : shipment))
  pushActivity({
    id: `act_${crypto.randomUUID()}`,
    at: nowIso(),
    actorId: actor.id,
    actorName: actor.name,
    summary: `Voided ${next.number}. ${reason}`,
    shipmentId: next.id,
    accountId: next.accountId,
  })
  return { shipment: { ...next } }
}

export function addAccountNote(accountId: string, body: string, actor: TeamMember) {
  const account = db.accounts.find((item) => item.id === accountId)
  if (!account) return null
  const note: NoteRecord = {
    id: `note_${crypto.randomUUID()}`,
    accountId,
    authorId: actor.id,
    authorName: actor.name,
    body,
    createdAt: nowIso(),
  }
  db.notes = [note, ...db.notes]
  pushActivity({
    id: `act_${crypto.randomUUID()}`,
    at: note.createdAt,
    actorId: actor.id,
    actorName: actor.name,
    summary: `Noted ${account.name}.`,
    shipmentId: null,
    accountId,
  })
  return {
    id: note.id,
    body: note.body,
    createdAt: note.createdAt,
    authorName: note.authorName,
  }
}

export function inviteMember(input: {
  name: string
  email: string
  role: Extract<Role, "operator" | "viewer">
  actor: TeamMember
}) {
  const email = input.email.trim().toLowerCase()
  if (db.users.some((user) => user.email === email)) {
    return { error: "That email is already on the desk." as const, field: "email" as const }
  }
  const user: StoredUser = {
    id: `usr_${crypto.randomUUID()}`,
    name: input.name.trim(),
    email,
    role: input.role,
    title: "Invited member",
    passwordHash: hashPassword(INVITE_PASSWORD),
  }
  db.users = [...db.users, user]
  pushActivity({
    id: `act_${crypto.randomUUID()}`,
    at: nowIso(),
    actorId: input.actor.id,
    actorName: input.actor.name,
    summary: `Invited ${user.name} as ${user.role}.`,
    shipmentId: null,
    accountId: null,
  })
  return { user: toPublicUser(user) }
}
