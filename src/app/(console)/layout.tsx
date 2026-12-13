import { Suspense, type ReactNode } from "react"
import { ConsoleNav, ConsoleTopbar } from "@/components/console/shell"
import { NavFallback, TopbarFallback } from "@/components/console/skeletons"
import { Providers } from "@/components/providers"

export default function ConsoleLayout({ children }: { children: ReactNode }) {
  return (
    <Providers>
      <div className="min-h-full lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
        >
          Skip to content
        </a>
        <Suspense fallback={<NavFallback />}>
          <ConsoleNav />
        </Suspense>
        <div className="flex min-w-0 flex-col">
          <Suspense fallback={<TopbarFallback />}>
            <ConsoleTopbar />
          </Suspense>
          <main id="content" className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">{children}</div>
          </main>
        </div>
      </div>
    </Providers>
  )
}
