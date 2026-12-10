import type { Metadata } from "next"
import Link from "next/link"
import {
  ArrowRightIcon,
  CarFrontIcon,
  KeyRoundIcon,
  ShieldCheckIcon,
  UserRoundIcon,
  type LucideIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { requireSession, sessionRole } from "@/lib/auth/session"
import { roleDescriptions, roleLabels, type Role } from "@/lib/auth/roles"
import { formatMonthYear } from "@/lib/format"

export const metadata: Metadata = {
  title: "Dashboard",
}

type QuickLink = {
  href: string
  icon: LucideIcon
  title: string
  description: string
}

function linksForRole(role: Role): QuickLink[] {
  const links: QuickLink[] = [
    {
      href: "/vehicles",
      icon: CarFrontIcon,
      title: "Browse vehicles",
      description: "Compare daily rates, locations and availability.",
    },
    {
      href: "/dashboard/profile",
      icon: UserRoundIcon,
      title: "Your profile",
      description: "Review the details saved on your account.",
    },
  ]

  if (role === "owner") {
    links.push({
      href: "/dashboard/vehicles",
      icon: KeyRoundIcon,
      title: "Your listings",
      description: "Add a vehicle and follow its review status.",
    })
  }

  if (role === "admin") {
    links.push({
      href: "/admin/vehicles",
      icon: ShieldCheckIcon,
      title: "Moderation queue",
      description: "Review listing details and manage vehicle availability.",
    })

    // Admins manage the platform, not the catalogue: the customer-facing
    // browse CTA is hidden for them (Profile stays).
    return links.filter((link) => link.href !== "/vehicles")
  }

  return links
}

function QuickLinkCard({ link }: { link: QuickLink }) {
  const Icon = link.icon

  return (
    <Link
      href={link.href}
      className="group rounded-xl bg-card p-5 ring-1 ring-foreground/10 transition hover:ring-brand/40 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="grid size-10 place-items-center rounded-lg bg-brand-soft text-brand-strong">
          <Icon aria-hidden className="size-5" />
        </div>
        <ArrowRightIcon
          aria-hidden
          className="size-4 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-foreground"
        />
      </div>
      <p className="mt-4 font-heading text-base font-medium">{link.title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{link.description}</p>
    </Link>
  )
}

export default async function DashboardPage() {
  const session = await requireSession("/dashboard")
  const role = sessionRole(session)
  const firstName = session.user.name.trim().split(/\s+/)[0] || "there"

  return (
    <div className="flex flex-col gap-8">
      <header>
        <p className="text-sm text-muted-foreground">Dashboard</p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            Welcome back, {firstName}
          </h1>
          <Badge variant="secondary">{roleLabels[role]}</Badge>
        </div>
        <p className="mt-3 max-w-2xl text-sm text-pretty text-muted-foreground sm:text-base">
          {roleDescriptions[role]}
        </p>
      </header>

      <section aria-labelledby="quick-links-heading">
        <h2
          id="quick-links-heading"
          className="font-heading text-lg font-semibold tracking-tight"
        >
          Where to next
        </h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {linksForRole(role).map((link) => (
            <QuickLinkCard key={link.href} link={link} />
          ))}
        </div>
      </section>

      <section
        aria-labelledby="account-heading"
        className="rounded-xl bg-card p-5 ring-1 ring-foreground/10 sm:p-6"
      >
        <h2
          id="account-heading"
          className="font-heading text-lg font-semibold tracking-tight"
        >
          Account
        </h2>
        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-muted-foreground">Email</dt>
            <dd className="mt-1 truncate font-medium">{session.user.email}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Role</dt>
            <dd className="mt-1 font-medium">{roleLabels[role]}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Member since</dt>
            <dd className="mt-1 font-medium">
              {formatMonthYear(session.user.createdAt)}
            </dd>
          </div>
        </dl>
      </section>
    </div>
  )
}
