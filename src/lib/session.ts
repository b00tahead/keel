import "server-only"
import { cookies } from "next/headers"
import { getIronSession, type SessionOptions } from "iron-session"

export type SessionData = {
  userId?: string
}

function sessionPassword() {
  const value = process.env.SESSION_PASSWORD
  if (value && value.length >= 32) return value
  throw new Error("SESSION_PASSWORD must be set to 32 or more characters.")
}

function sessionOptions(): SessionOptions {
  return {
    cookieName: "keel_session",
    password: sessionPassword(),
    ttl: 60 * 60 * 8,
    cookieOptions: {
      httpOnly: true,
      secure: process.env.COOKIE_SECURE === "true",
      sameSite: "lax",
      path: "/",
    },
  }
}

export async function getSession() {
  const cookieStore = await cookies()
  return getIronSession<SessionData>(cookieStore, sessionOptions())
}
