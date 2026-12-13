# Keel

Freight operations desk built with the Next.js App Router, Cache Components, and TanStack Query.

## Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Copy `.env.example` to `.env.local` if it is not already there. `SESSION_PASSWORD` must be at least 32 characters.

## Demo accounts

| Person | Role | Email | Password |
| --- | --- | --- | --- |
| Avery Chen | Admin | avery@keel.example | harbor-admin |
| Jordan Hale | Operator | jordan@keel.example | harbor-ops |
| Riley Moss | Viewer | riley@keel.example | harbor-view |

Invited people sign in with `welcome-aboard`.

## How it is put together

- The shell outside Suspense is static. The signed-in name and the book stream in after the session cookie is read.
- Shipment, account, and overview reads use `use cache` with tags. Mutations call `updateTag` from server actions so the next read sees the write.
- Filterable tables prefetch that cached read into TanStack Query. Changing a filter refetches `/api/shipments` or `/api/accounts` and updates the same cache optimistically when a status, note, or invite is saved.
- `src/proxy.ts` only checks that a session cookie exists. Pages and actions call `getCurrentUser()` / `authorizeAction()` and enforce the role.
- Replace `src/lib/session.ts` with Clerk's `auth()` or Auth.js if you move this desk onto a hosted identity provider. Keep the permission checks in `src/lib/auth.ts`.
