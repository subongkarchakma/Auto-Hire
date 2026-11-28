import type { ReactNode } from "react"

import { DashboardShell } from "@/components/dashboard/dashboard-shell"
import { requireSession, sessionRole } from "@/lib/auth/session"

// Session checks read cookies and the database, so this area is never cached.
export const dynamic = "force-dynamic"

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode
}) {
  const session = await requireSession("/dashboard")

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
