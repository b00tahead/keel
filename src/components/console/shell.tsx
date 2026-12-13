import { Mark } from "@/components/console/mark"
import { MobileNav } from "@/components/console/mobile-nav"
import { NavLinks } from "@/components/console/nav-links"
import { signOutAction } from "@/lib/actions"
import { getCurrentUser } from "@/lib/auth"
import { initials, navigationFor, ROLE_LABEL } from "@/lib/domain"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"

export async function ConsoleNav() {
  const user = await getCurrentUser()
  const items = navigationFor(user.role)

  return (
    <aside className="hidden border-r border-sidebar-border bg-sidebar lg:flex lg:min-h-full lg:flex-col">
      <div className="flex h-14 items-center gap-2 px-4">
        <Mark className="size-5 text-primary" />
        <span className="text-sm font-medium tracking-tight">Keel</span>
      </div>
      <NavLinks items={items} />
      <div className="mt-auto flex items-center gap-3 border-t border-sidebar-border px-4 py-4">
        <Avatar size="sm">
          <AvatarFallback>{initials(user.name)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate text-sm">{user.name}</p>
          <p className="truncate text-xs text-muted-foreground">{ROLE_LABEL[user.role]}</p>
        </div>
      </div>
    </aside>
  )
}

export async function ConsoleTopbar() {
  const user = await getCurrentUser()
  const items = navigationFor(user.role)

  return (
    <header className="flex h-14 items-center gap-3 border-b px-4">
      <MobileNav items={items} />
      <p className="text-sm font-medium lg:hidden">Keel</p>
      <div className="ml-auto flex items-center gap-3">
        <div className="hidden text-right sm:block">
          <p className="text-sm leading-none">{user.name}</p>
          <p className="mt-1 text-xs text-muted-foreground">{user.title}</p>
        </div>
        <form action={signOutAction}>
          <Button type="submit" variant="outline" size="sm">
            Sign out
          </Button>
        </form>
      </div>
    </header>
  )
}
