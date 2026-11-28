import type { Metadata } from "next"
import { MailIcon } from "lucide-react"

import { ProfileNameForm } from "@/components/dashboard/profile-name-form"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { requireSession, sessionRole } from "@/lib/auth/session"
import { roleDescriptions, roleLabels } from "@/lib/auth/roles"
import { formatMonthYear } from "@/lib/format"

export const metadata: Metadata = {
  title: "Profile",
}

function initials(name: string) {
  const parts = name.split(/\s+/).filter(Boolean).slice(0, 2)

  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("") || "A"
}

export default async function ProfilePage() {
  const session = await requireSession("/dashboard/profile")
  const role = sessionRole(session)
  const { user } = session

  return (
    <div className="flex flex-col gap-8">
      <header>
        <p className="text-sm text-muted-foreground">Account</p>
        <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          Your profile
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-pretty text-muted-foreground sm:text-base">
          The details below identify you across Auto-Hire. Only an administrator
          can change your role.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-start">
        <section
          aria-labelledby="identity-heading"
          className="rounded-xl bg-card p-5 ring-1 ring-foreground/10 sm:p-6"
        >
          <h2 id="identity-heading" className="sr-only">
            Account details
          </h2>

          <div className="flex items-center gap-4">
            <Avatar size="lg" className="size-14">
              {user.image ? <AvatarImage src={user.image} alt="" /> : null}
              <AvatarFallback className="text-base">
                {initials(user.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate font-heading text-lg font-medium">
                {user.name}
              </p>
              <p className="flex items-center gap-1.5 truncate text-sm text-muted-foreground">
                <MailIcon aria-hidden className="size-3.5 shrink-0" />
                {user.email}
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{roleLabels[role]}</Badge>
            <Badge variant="outline">
              Member since {formatMonthYear(user.createdAt)}
            </Badge>
          </div>

          <p className="mt-4 text-sm text-muted-foreground">
            {roleDescriptions[role]}
          </p>
        </section>

        <section
          aria-labelledby="edit-heading"
          className="rounded-xl bg-card p-5 ring-1 ring-foreground/10 sm:p-6"
        >
          <h2
            id="edit-heading"
            className="font-heading text-lg font-semibold tracking-tight"
          >
            Edit profile
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Phone number, address and profile photo are added with the profile
            API in the next milestone.
          </p>

          <div className="mt-5">
            <ProfileNameForm initialName={user.name} />
          </div>
        </section>
      </div>
    </div>
  )
}
