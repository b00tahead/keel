"use client"

import { cn } from "cn"
import {
  Building2,
  LayoutDashboard,
  ScrollText,
  Ship,
  Users,
  type LucideIcon,
} from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"

const icons: Record<string, LucideIcon> = {
  "/overview": LayoutDashboard,
  "/shipments": Ship,
  "/accounts": Building2,
  "/activity": ScrollText,
  "/desk": Users,
}

export function NavLinks({
  items,
  onNavigate,
}: {
  items: { href: string; label: string }[]
  onNavigate?: () => void
}) {
  const pathname = usePathname()

  return (
    <nav className="flex flex-1 flex-col gap-1 px-3 py-2" aria-label="Desk">
      {items.map((item) => {
        const Icon = icons[item.href]
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`)
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors",
              active
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-muted-foreground hover:bg-sidebar-accent/70 hover:text-foreground",
            )}
          >
            {Icon ? <Icon className="size-4" /> : null}
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
