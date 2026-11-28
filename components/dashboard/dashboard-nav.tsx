"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  CalendarDaysIcon,
  CarFrontIcon,
  ClipboardListIcon,
  HeartIcon,
  LayoutDashboardIcon,
  ReceiptTextIcon,
  ShieldCheckIcon,
  UserRoundIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react"

import type { Role } from "@/lib/auth/roles"
import { cn } from "@/lib/utils"

type NavItem = {
  label: string
  href: string
  icon: LucideIcon
  roles: readonly Role[]
}

type NavSection = {
  title: string
  items: NavItem[]
}

const everyRole: readonly Role[] = ["customer", "owner", "admin"]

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
        roles: everyRole,
      },
      {
        label: "My rentals",
        href: "/dashboard/rentals",
        icon: CalendarDaysIcon,
        roles: everyRole,
      },
      {
        label: "Favorites",
        href: "/dashboard/favorites",
        icon: HeartIcon,
        roles: everyRole,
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
    ],
  },
]

function isActive(pathname: string, href: string) {
  return href === "/dashboard"
    ? pathname === "/dashboard"
    : pathname === href || pathname.startsWith(`${href}/`)
}

export function DashboardNav({
  role,
  onNavigate,
}: {
  role: Role
  onNavigate?: () => void
}) {
  const pathname = usePathname()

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
              const active = isActive(pathname, item.href)
              const Icon = item.icon

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                      active
                        ? "bg-brand-soft text-brand-strong"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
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
