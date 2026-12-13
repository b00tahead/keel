import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function AccountNotFound() {
  return (
    <div className="rounded-xl bg-card p-6 ring-1 ring-foreground/10">
      <h2 className="text-lg font-medium">That account is not on the desk</h2>
      <Button asChild className="mt-4" variant="outline">
        <Link href="/accounts">Back to accounts</Link>
      </Button>
    </div>
  )
}
