"use client"

import { Button } from "@/components/ui/button"

export default function ShipmentsError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="rounded-xl bg-card p-6 ring-1 ring-foreground/10">
      <h2 className="text-lg font-medium">The book failed to load</h2>
      <p className="mt-2 text-sm text-muted-foreground">{error.message}</p>
      <Button className="mt-4" onClick={() => reset()}>
        Try again
      </Button>
    </div>
  )
}
