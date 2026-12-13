"use client"

import { Button } from "@/components/ui/button"

export default function ConsoleError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="rounded-xl bg-card p-6 ring-1 ring-foreground/10">
      <h2 className="text-lg font-medium">This view failed to load</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        {error.message || "The desk hit an unexpected error."}
      </p>
      {error.digest ? (
        <p className="mt-2 font-mono text-xs text-muted-foreground">Reference {error.digest}</p>
      ) : null}
      <Button className="mt-4" onClick={() => reset()}>
        Try again
      </Button>
    </div>
  )
}
