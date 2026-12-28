import type { Metadata } from "next"
import Link from "next/link"
import {
  ArrowRightIcon,
  ReceiptTextIcon,
  ShieldCheckIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react"

import {
  getBookingStatusStats,
  getRoleStats,
  getVehicleAvailabilityStats,
  type AdminStatGroup,
} from "@/lib/db/admin-stats"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "Overview",
}

type StatsSection = {
  id: string
  icon: LucideIcon
  title: string
  description: string
  /** The detail page this section summarises. */
  href: string
  linkLabel: string
  /** Domain word used by the fallback footnote. */
  noun: string
  group: AdminStatGroup
}

/**
 * One distribution card. Known buckets always render — including at zero —
 * as solid tiles; the fallback buckets for unexpected or missing values
 * render as dashed tiles, so an anomaly is visible without any raw stored
 * value ever reaching the markup.
 */
function StatsCard({ section }: { section: StatsSection }) {
  const Icon = section.icon
  const hasFallback = section.group.buckets.some((bucket) => !bucket.known)

  return (
    <section
      aria-labelledby={`${section.id}-heading`}
      className="rounded-xl bg-card p-5 ring-1 ring-foreground/10 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand-strong">
            <Icon aria-hidden className="size-5" />
          </span>
          <div>
            <h2
              id={`${section.id}-heading`}
              className="font-heading text-lg font-semibold tracking-tight"
            >
              {section.title}
            </h2>
            <p className="mt-1 max-w-xl text-sm text-muted-foreground">
              {section.description}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-5">
          <div className="text-right">
            <p className="font-heading text-2xl font-semibold tabular-nums">
              {section.group.total}
            </p>
            <p className="text-xs text-muted-foreground">Total</p>
          </div>
          <Link
            href={section.href}
            className="group inline-flex items-center gap-1 text-sm font-medium text-muted-foreground transition hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            {section.linkLabel}
            <ArrowRightIcon
              aria-hidden
              className="size-4 transition group-hover:translate-x-0.5"
            />
          </Link>
        </div>
      </div>

      <dl className="mt-5 flex flex-wrap gap-3">
        {section.group.buckets.map((bucket) => (
          <div
            key={bucket.label}
            className={cn(
              "w-40 rounded-xl border p-4",
              bucket.known
                ? "border-border/70 bg-muted/30"
                : "border-dashed border-border bg-muted/20"
            )}
          >
            <dt className="text-sm text-muted-foreground">{bucket.label}</dt>
            <dd className="mt-1 font-heading text-2xl font-semibold tabular-nums">
              {bucket.count}
            </dd>
          </div>
        ))}
      </dl>

      {hasFallback ? (
        <p className="mt-3 text-xs text-pretty text-muted-foreground">
          Dashed tiles hold values outside the known set: they are counted in
          the total, never folded into a known {section.noun}.
        </p>
      ) : null}
    </section>
  )
}

/**
 * Admin overview (M11 Stage 6) — read-only by construction: the `(admin)`
 * layout is the authoritative role gate, `lib/db/admin-stats.ts` only ever
 * runs `$group`, and this page renders counts plus links to the detail
 * views. It offers no actions of its own.
 */
export default async function AdminOverviewPage() {
  const [roles, availability, statuses] = await Promise.all([
    getRoleStats(),
    getVehicleAvailabilityStats(),
    getBookingStatusStats(),
  ])

  const sections: StatsSection[] = [
    {
      id: "roles",
      icon: UsersIcon,
      title: "Accounts by role",
      description: "Every account, grouped by the role it holds.",
      href: "/admin/users",
      linkLabel: "All users",
      noun: "role",
      group: roles,
    },
    {
      id: "availability",
      icon: ShieldCheckIcon,
      title: "Listings by availability",
      description: "Active and inactive listings across the catalogue.",
      href: "/admin/vehicles",
      linkLabel: "All vehicles",
      noun: "availability state",
      group: availability,
    },
    {
      id: "statuses",
      icon: ReceiptTextIcon,
      title: "Rentals by status",
      description: "Every booking, grouped by its current status.",
      href: "/admin/rentals",
      linkLabel: "All rentals",
      noun: "booking status",
      group: statuses,
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="text-sm text-muted-foreground">Admin</p>
        <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          Overview
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-pretty text-muted-foreground sm:text-base">
          Read-only totals for the whole marketplace: accounts, listings and
          rentals. Every known role, availability state and booking status is
          listed even when its count is zero; values we do not recognise are
          counted in the total under a fallback label instead of being folded
          into a known bucket.
        </p>
      </header>

      {sections.map((section) => (
        <StatsCard key={section.id} section={section} />
      ))}
    </div>
  )
}
