import { Skeleton } from "@/components/ui/skeleton"

export function NavFallback() {
  return (
    <aside className="hidden border-r bg-sidebar p-4 lg:block">
      <Skeleton className="h-6 w-24" />
      <div className="mt-6 space-y-2">
        {Array.from({ length: 5 }, (_, index) => (
          <Skeleton key={index} className="h-9 w-full" />
        ))}
      </div>
    </aside>
  )
}

export function TopbarFallback() {
  return (
    <div className="flex h-14 items-center justify-end border-b px-4">
      <Skeleton className="h-8 w-24" />
    </div>
  )
}

export function KpiFallback() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 4 }, (_, index) => (
        <Skeleton key={index} className="h-28 rounded-xl" />
      ))}
    </div>
  )
}

export function ChartFallback() {
  return <Skeleton className="h-80 rounded-xl" />
}

export function TableFallback() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-10 w-full" />
      {Array.from({ length: 6 }, (_, index) => (
        <Skeleton key={index} className="h-12 w-full" />
      ))}
    </div>
  )
}

export function PageFallback() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-16 w-72" />
      <TableFallback />
    </div>
  )
}
