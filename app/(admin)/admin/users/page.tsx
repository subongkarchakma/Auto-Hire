import type { Metadata } from "next"
import { UsersIcon } from "lucide-react"

import { AdminTable } from "@/components/admin/admin-table"
import { AdminToolbar } from "@/components/admin/admin-toolbar"
import { Badge } from "@/components/ui/badge"
import { isRole, roleLabels, roleNames } from "@/lib/auth/roles"
import { getAllUsers } from "@/lib/db/users"
import { formatShortDate } from "@/lib/format"

export const metadata: Metadata = {
  title: "All users",
}

type AdminUsersPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

function readParam(
  params: Record<string, string | string[] | undefined>,
  name: string
) {
  const value = params[name]
  return typeof value === "string" ? value : undefined
}

/** Role filter options; the first entry is the toolbar's `any` sentinel. */
const roleOptions = [
  { value: "any", label: "Any role" },
  ...roleNames.map((role) => ({ value: role, label: roleLabels[role] })),
]

/** Badge styling per known role; anything unrecognised stays neutral. */
function roleBadge(role: string): {
  label: string
  variant: "default" | "secondary" | "outline"
} {
  if (!isRole(role)) return { label: "Unknown", variant: "outline" }
  if (role === "admin") return { label: roleLabels.admin, variant: "default" }
  if (role === "owner") return { label: roleLabels.owner, variant: "secondary" }
  return { label: roleLabels.customer, variant: "outline" }
}

/**
 * Admin account directory (M11 Stage 4) — read-only by construction: the
 * `(admin)` layout is the authoritative role gate, the helper projects
 * only display fields, and this page offers filters, never actions.
 * Search and role filtering happen server-side from the URL, so results
 * stay shareable and refresh-safe.
 */
export default async function AdminUsersPage({
  searchParams,
}: AdminUsersPageProps) {
  const params = await searchParams

  const query = (readParam(params, "q") ?? "").trim().slice(0, 80)
  const roleParam = readParam(params, "role")
  const role = roleParam && isRole(roleParam) ? roleParam : ""

  const users = await getAllUsers({
    q: query || undefined,
    role: role || undefined,
  })

  const rows = users.map((user) => {
    const badge = roleBadge(user.role)

    return (
      <tr key={user.email}>
        <td className="px-4 py-3 font-medium">{user.name || "—"}</td>
        <td className="px-4 py-3 text-muted-foreground">{user.email}</td>
        <td className="px-4 py-3">
          <Badge variant={badge.variant}>{badge.label}</Badge>
        </td>
        <td className="px-4 py-3 text-muted-foreground">
          {user.createdAt
            ? formatShortDate(user.createdAt.toISOString().slice(0, 10))
            : "—"}
        </td>
      </tr>
    )
  })

  return (
    <div className="flex flex-col gap-8">
      <header>
        <p className="text-sm text-muted-foreground">Admin</p>
        <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          All users
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-pretty text-muted-foreground sm:text-base">
          Every account on the marketplace, with its role and join date. This
          view is read-only.
        </p>
      </header>

      <AdminToolbar
        basePath="/admin/users"
        values={{ q: query, role: role || "any" }}
        search={{
          name: "q",
          label: "Search accounts",
          placeholder: "Name or email",
        }}
        filters={[{ name: "role", label: "Role", options: roleOptions }]}
      />

      <AdminTable
        label="All users"
        headers={["Name", "Email", "Role", "Joined"]}
        rows={rows}
        empty={{
          icon: UsersIcon,
          title: "No users match",
          description:
            "Try a different search term or clear the filters to see every account.",
        }}
      />
    </div>
  )
}
