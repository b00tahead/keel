import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-full w-full max-w-lg flex-1 flex-col justify-center gap-4 px-6 py-20">
      <h1 className="text-2xl font-medium tracking-tight">That page is not on the desk</h1>
      <Button asChild variant="outline" className="w-fit">
        <Link href="/">Back to Keel</Link>
      </Button>
    </main>
  )
}
