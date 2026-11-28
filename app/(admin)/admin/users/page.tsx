import type { Metadata } from "next"
import { UsersIcon } from "lucide-react"

import { DashboardPlaceholder } from "@/components/dashboard/dashboard-placeholder"

export const metadata: Metadata = {
  title: "All users",
}

export default function AdminUsersPage() {
  return (
    <DashboardPlaceholder
      icon={UsersIcon}
      title="All users"
      description="Review every account and change roles. Role changes are authorized by Better Auth on the server, never by the browser alone."
      bullets={[
        "Search and paginate accounts",
        "Promote a customer to vehicle owner",
        "Grant or revoke admin access",
        "Unknown roles are rejected",
      ]}
    />
  )
}
