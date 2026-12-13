import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function ConsoleForbidden() {
  return (
    <div className="rounded-xl bg-card p-6 ring-1 ring-foreground/10">
      <h2 className="text-lg font-medium">This part of the desk is closed</h2>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        Your role can read the book. Invites and voids stay with an admin.
      </p>
      <Button asChild className="mt-4" variant="outline">
        <Link href="/overview">Back to the overview</Link>
      </Button>
    </div>
  )
}
