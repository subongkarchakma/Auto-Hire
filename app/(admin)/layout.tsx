import type { ReactNode } from "react"

import { DashboardShell } from "@/components/dashboard/dashboard-shell"
import { requireRole, sessionRole } from "@/lib/auth/session"

export const dynamic = "force-dynamic"

/**
 * Admin area guard. `proxy.ts` only checks that a cookie exists; this layout is
 * the authoritative check, and every Express admin endpoint repeats it.
 */
export default async function AdminLayout({
  children,
}: {
  children: ReactNode
}) {
  const session = await requireRole(["admin"], "/admin")

  return (
    <DashboardShell
      user={{
        name: session.user.name,
        email: session.user.email,
        image: session.user.image,
        role: sessionRole(session),
      }}
    >
      {children}
    </DashboardShell>
  )
}
