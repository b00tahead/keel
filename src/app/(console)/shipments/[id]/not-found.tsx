import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function ShipmentNotFound() {
  return (
    <div className="rounded-xl bg-card p-6 ring-1 ring-foreground/10">
      <h2 className="text-lg font-medium">That shipment is not on the book</h2>
      <Button asChild className="mt-4" variant="outline">
        <Link href="/shipments">Back to shipments</Link>
      </Button>
    </div>
  )
}
