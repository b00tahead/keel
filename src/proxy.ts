import { NextResponse, type NextRequest } from "next/server"

const protectedPaths = [
  /^\/overview(?:\/|$)/,
  /^\/shipments(?:\/|$)/,
  /^\/accounts(?:\/|$)/,
  /^\/activity(?:\/|$)/,
  /^\/desk(?:\/|$)/,
  /^\/api\/(?:shipments|accounts|desk)(?:\/|$)/,
]

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const hasSession = Boolean(request.cookies.get("keel_session")?.value)
  const isProtected = protectedPaths.some((pattern) => pattern.test(pathname))

  if (isProtected && !hasSession) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    const url = request.nextUrl.clone()
    url.pathname = "/sign-in"
    url.search = ""
    url.searchParams.set("from", pathname)
    return NextResponse.redirect(url)
  }

  if (pathname === "/sign-in" && hasSession) {
    const url = request.nextUrl.clone()
    url.pathname = "/overview"
    url.search = ""
    return NextResponse.redirect(url)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
}
