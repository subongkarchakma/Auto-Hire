"use client"

import { useState, type ReactNode } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { CarFrontIcon, LogOutIcon, MenuIcon } from "lucide-react"
import { toast } from "sonner"

import { DashboardNav } from "@/components/dashboard/dashboard-nav"
import { ButtonLink } from "@/components/shared/button-link"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { authClient } from "@/lib/auth-client"
import { roleLabels, type Role } from "@/lib/auth/roles"
import { siteConfig } from "@/lib/site"

export type DashboardUser = {
  name: string
  email: string
  image?: string | null
  role: Role
}

function initials(name: string) {
  const parts = name.split(/\s+/).filter(Boolean).slice(0, 2)

  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("") || "A"
}

function UserAvatar({ user }: { user: DashboardUser }) {
  return (
    <Avatar size="sm">
      {user.image ? <AvatarImage src={user.image} alt="" /> : null}
      <AvatarFallback>{initials(user.name)}</AvatarFallback>
    </Avatar>
  )
}

/**
 * Shared chrome for the customer/owner dashboard and the admin area. The
 * server layout has already verified the session and role before this renders.
 */
export function DashboardShell({
  user,
  children,
}: {
  user: DashboardUser
  children: ReactNode
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const router = useRouter()

  const handleSignOut = async () => {
    await authClient.signOut()
    toast.success("Signed out.")
    router.push("/")
    router.refresh()
  }

  return (
    <div className="min-h-svh bg-muted/20">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border/70 bg-background lg:flex">
        <div className="flex h-16 shrink-0 items-center border-b border-border/70 px-4">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-lg focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <span
              aria-hidden
              className="grid size-8 place-items-center rounded-lg bg-brand text-brand-foreground"
            >
              <CarFrontIcon className="size-4" />
            </span>
            <span className="font-heading text-lg font-semibold tracking-tight">
              {siteConfig.name}
            </span>
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-5">
          <DashboardNav role={user.role} />
        </div>

        <div className="shrink-0 border-t border-border/70 p-3">
          <div className="flex items-center gap-2.5 rounded-lg bg-muted/50 p-2.5">
            <UserAvatar user={user} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{user.name}</p>
              <p className="truncate text-xs text-muted-foreground">
                {user.email}
              </p>
            </div>
          </div>

          <div className="mt-2 flex items-center justify-between gap-2">
            <Badge variant="secondary">{roleLabels[user.role]}</Badge>
            {/* Admins sign out from the nav's ACCOUNT section instead. */}
            {user.role !== "admin" ? (
              <Button variant="ghost" size="sm" onClick={handleSignOut}>
                <LogOutIcon aria-hidden />
                Sign out
              </Button>
            ) : null}
          </div>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border/70 bg-background/80 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="lg:hidden"
                  aria-label="Open dashboard menu"
                />
              }
            >
              <MenuIcon aria-hidden />
            </SheetTrigger>
            <SheetContent side="right" className="w-full max-w-xs gap-0">
              <SheetHeader className="border-b">
                <SheetTitle className="font-heading text-lg">
                  Dashboard
                </SheetTitle>
                <SheetDescription>
                  {roleLabels[user.role]} workspace
                </SheetDescription>
              </SheetHeader>

              <div className="flex-1 overflow-y-auto px-3 py-5">
                <DashboardNav
                  role={user.role}
                  onNavigate={() => setMenuOpen(false)}
                />
              </div>

              {user.role !== "admin" ? (
                <div className="border-t border-border/70 p-3">
                  <Button
                    variant="ghost"
                    className="w-full justify-start"
                    onClick={handleSignOut}
                  >
                    <LogOutIcon aria-hidden />
                    Sign out
                  </Button>
                </div>
              ) : null}
            </SheetContent>
          </Sheet>

          <Link
            href="/dashboard"
            className="flex items-center gap-2 rounded-lg focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none lg:hidden"
          >
            <span
              aria-hidden
              className="grid size-8 place-items-center rounded-lg bg-brand text-brand-foreground"
            >
              <CarFrontIcon className="size-4" />
            </span>
            <span className="font-heading text-base font-semibold tracking-tight">
              {siteConfig.name}
            </span>
          </Link>

          <div className="ml-auto flex items-center gap-3">
            <Badge variant="secondary" className="hidden sm:inline-flex">
              {roleLabels[user.role]}
            </Badge>
            <ButtonLink
              href="/"
              variant="ghost"
              size="sm"
              className="hidden sm:inline-flex"
            >
              Back to site
            </ButtonLink>
            <span className="lg:hidden">
              <UserAvatar user={user} />
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
          {children}
        </main>
      </div>
    </div>
  )
}
