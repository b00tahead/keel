import "server-only"
import type { Role } from "@/lib/domain"

export const INVITE_PASSWORD = "welcome-aboard"

export const DEMO_ACCOUNTS: {
  id: string
  name: string
  email: string
  password: string
  role: Role
  title: string
}[] = [
  {
    id: "usr_avery",
    name: "Avery Chen",
    email: "avery@keel.example",
    password: "harbor-admin",
    role: "admin",
    title: "Director of operations",
  },
  {
    id: "usr_jordan",
    name: "Jordan Hale",
    email: "jordan@keel.example",
    password: "harbor-ops",
    role: "operator",
    title: "Desk operator",
  },
  {
    id: "usr_riley",
    name: "Riley Moss",
    email: "riley@keel.example",
    password: "harbor-view",
    role: "viewer",
    title: "Finance viewer",
  },
]
