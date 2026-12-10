"use client"

import Link from "next/link"
import { useRouter, usePathname } from "next/navigation"
import {
  CalendarDaysIcon,
  CarFrontIcon,
  ClipboardListIcon,
  HeartIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  ReceiptTextIcon,
  ShieldCheckIcon,
  UserRoundIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react"
import { toast } from "sonner"

import { authClient } from "@/lib/auth-client"
import type { Role } from "@/lib/auth/roles"
import { cn } from "@/lib/utils"

type NavItem = {
  label: string
  /** Omitted for action items, which render as buttons instead of links. */
  href?: string
  icon: LucideIcon
  roles: readonly Role[]
  /** Runs an in-place action instead of navigating. */
  action?: "sign-out"
}

type NavSection = {
  title: string
  items: NavItem[]
}

const everyRole: readonly Role[] = ["customer", "owner", "admin"]
// Admins manage the platform, not the marketplace: they get no renting
// navigation at all, so the ADMINISTRATION Overview is their only one.
const renterRoles: readonly Role[] = ["customer", "owner"]

/**
 * Dashboard navigation is role-aware on the client for presentation only.
 * Every destination repeats the check server-side via `requireRole`.
 */
const navSections: NavSection[] = [
  {
    title: "Renting",
    items: [
      {
        label: "Overview",
        href: "/dashboard",
        icon: LayoutDashboardIcon,
        roles: renterRoles,
      },
      {
        label: "My rentals",
        href: "/dashboard/rentals",
        icon: CalendarDaysIcon,
        roles: renterRoles,
      },
      {
        label: "Favorites",
        href: "/dashboard/favorites",
        icon: HeartIcon,
        roles: renterRoles,
      },
    ],
  },
  {
    title: "Hosting",
    items: [
      {
        label: "My vehicles",
        href: "/dashboard/vehicles",
        icon: CarFrontIcon,
        roles: ["owner"],
      },
      {
        label: "Vehicle rentals",
        href: "/dashboard/vehicle-rentals",
        icon: ClipboardListIcon,
        roles: ["owner"],
      },
    ],
  },
  {
    title: "Administration",
    items: [
      {
        label: "Overview",
        href: "/admin",
        icon: LayoutDashboardIcon,
        roles: ["admin"],
      },
      {
        label: "All users",
        href: "/admin/users",
        icon: UsersIcon,
        roles: ["admin"],
      },
      {
        label: "All vehicles",
        href: "/admin/vehicles",
        icon: ShieldCheckIcon,
        roles: ["admin"],
      },
      {
        label: "All rentals",
        href: "/admin/rentals",
        icon: ReceiptTextIcon,
        roles: ["admin"],
      },
    ],
  },
  {
    title: "Account",
    items: [
      {
        label: "Profile",
        href: "/dashboard/profile",
        icon: UserRoundIcon,
        roles: everyRole,
      },
      {
        label: "Sign out",
        icon: LogOutIcon,
        roles: ["admin"],
        action: "sign-out",
      },
    ],
  },
]

function isActive(pathname: string, href: string) {
  // Root sections (`/dashboard`, `/admin`) match only their own path so
  // the Overview item does not stay lit across every nested page.
  if (href === "/dashboard" || href === "/admin") return pathname === href
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function DashboardNav({
  role,
  onNavigate,
}: {
  role: Role
  onNavigate?: () => void
}) {
  const pathname = usePathname()
  const router = useRouter()

  // Same sequence as the shell footer's sign-out, so the nav entry behaves
  // identically — only its placement differs.
  const handleSignOut = async () => {
    await authClient.signOut()
    toast.success("Signed out.")
    router.push("/")
    router.refresh()
  }

  const sections = navSections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => item.roles.includes(role)),
    }))
    .filter((section) => section.items.length > 0)

  return (
    <nav aria-label="Dashboard" className="flex flex-col gap-6">
      {sections.map((section) => (
        <div key={section.title}>
          <p className="px-2.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {section.title}
          </p>
          <ul className="mt-2 flex flex-col gap-0.5">
            {section.items.map((item) => {
              const Icon = item.icon
              const itemClass = cn(
                "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-medium transition-colors",
                item.href && isActive(pathname, item.href)
                  ? "bg-brand-soft text-brand-strong"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )

              if (item.action === "sign-out") {
                return (
                  <li key={item.label}>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className={itemClass}
                    >
                      <Icon aria-hidden className="size-4 shrink-0" />
                      {item.label}
                    </button>
                  </li>
                )
              }

              if (!item.href) return null
              const active = isActive(pathname, item.href)

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={itemClass}
                  >
                    <Icon aria-hidden className="size-4 shrink-0" />
                    {item.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )
}
