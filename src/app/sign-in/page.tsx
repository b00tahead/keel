import Link from "next/link"
import { Suspense } from "react"
import { Mark } from "@/components/console/mark"
import { SignInForm } from "@/components/console/sign-in-form"
import { Button } from "@/components/ui/button"
import { signInWithForm } from "@/lib/actions"
import { DEMO_ACCOUNTS } from "@/lib/demo-accounts"
import { ROLE_LABEL, safeNextPath } from "@/lib/domain"

export const metadata = { title: "Sign in" }

type SearchParams = Record<string, string | string[] | undefined>

export default function SignInPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 items-center px-6 py-16">
      <div className="grid w-full gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-4">
          <Link href="/" className="inline-flex items-center gap-2 text-primary">
            <Mark className="size-5" />
            <span className="text-sm font-medium">Keel</span>
          </Link>
          <h1 className="text-3xl font-medium tracking-tight">Sign in</h1>
          <p className="max-w-md text-sm text-muted-foreground">
            Three people already work this desk. Use a password, or continue as one of them. The
            session is an encrypted cookie, and every later check reads it on the server.
          </p>
        </div>
        <Suspense fallback={<div className="h-80 rounded-xl bg-card ring-1 ring-foreground/10" />}>
          {searchParams.then((params) => (
            <SignInScreen params={params} />
          ))}
        </Suspense>
      </div>
    </main>
  )
}

function SignInScreen({ params }: { params: SearchParams }) {
  const from = safeNextPath(params.from) ?? ""

  return (
    <div className="space-y-6 rounded-xl bg-card p-5 ring-1 ring-foreground/10">
      <SignInForm from={from} />
      <div className="space-y-3">
        <p className="text-xs text-muted-foreground">Demo accounts</p>
        {DEMO_ACCOUNTS.map((account) => (
          <form key={account.id} action={signInWithForm} className="rounded-lg bg-muted/60 p-3">
            <input type="hidden" name="email" value={account.email} />
            <input type="hidden" name="password" value={account.password} />
            <input type="hidden" name="from" value={from} />
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm">{account.name}</p>
                <p className="font-mono text-xs text-muted-foreground">
                  {ROLE_LABEL[account.role]} · {account.email} · {account.password}
                </p>
              </div>
              <Button type="submit" size="sm" variant="outline">
                Continue
              </Button>
            </div>
          </form>
        ))}
      </div>
    </div>
  )
}
