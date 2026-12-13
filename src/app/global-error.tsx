"use client"

import "./globals.css"

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="en">
      <body className="min-h-full bg-background px-6 py-20 text-foreground">
        <h1 className="text-2xl font-medium">Keel hit an unexpected error</h1>
        <p className="mt-2 text-sm text-muted-foreground">{error.message}</p>
        {error.digest ? (
          <p className="mt-2 font-mono text-xs text-muted-foreground">Reference {error.digest}</p>
        ) : null}
        <button
          type="button"
          className="mt-6 rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground"
          onClick={() => reset()}
        >
          Try again
        </button>
      </body>
    </html>
  )
}
