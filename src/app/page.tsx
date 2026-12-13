import Link from "next/link"
import { Mark } from "@/components/console/mark"
import { Button } from "@/components/ui/button"

const desks = [
  {
    title: "Admin",
    body: "Move the book, void a booking, and invite the next person onto the desk.",
  },
  {
    title: "Operator",
    body: "Update shipment status and leave notes on the accounts you work.",
  },
  {
    title: "Viewer",
    body: "Read revenue, exceptions, and the activity log without changing the book.",
  },
]

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-10 px-6 py-20">
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-primary">
          <Mark className="size-5" />
          <p className="text-sm font-medium tracking-tight">Keel</p>
        </div>
        <h1 className="max-w-xl text-4xl font-medium tracking-tight">
          The freight desk, with a role for every person on it.
        </h1>
        <p className="max-w-xl text-base text-muted-foreground">
          Review the book, filter a lane, and update a shipment. Access is checked on the server,
          and the people who can only read the numbers stay that way.
        </p>
        <Button asChild>
          <Link href="/sign-in">Sign in to the desk</Link>
        </Button>
      </div>
      <ul className="grid gap-4 sm:grid-cols-3">
        {desks.map((desk) => (
          <li key={desk.title} className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
            <p className="text-sm font-medium">{desk.title}</p>
            <p className="mt-2 text-sm text-muted-foreground">{desk.body}</p>
          </li>
        ))}
      </ul>
    </main>
  )
}
