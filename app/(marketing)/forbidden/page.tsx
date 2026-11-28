import type { Metadata } from "next"
import { ShieldAlertIcon } from "lucide-react"

import { ButtonLink } from "@/components/shared/button-link"

export const metadata: Metadata = {
  title: "Access denied",
  robots: { index: false, follow: false },
}

/**
 * Shown when a signed-in user opens an area their role does not cover. The
 * check that sends them here lives in `requireRole`, never in the UI alone.
 */
export default function ForbiddenPage() {
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col items-center px-4 py-20 text-center sm:px-6 sm:py-28">
      <div className="grid size-14 place-items-center rounded-2xl bg-destructive/10 text-destructive">
        <ShieldAlertIcon aria-hidden className="size-7" />
      </div>

      <p className="mt-6 font-mono text-xs tracking-[0.2em] text-muted-foreground uppercase">
        403
      </p>
      <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
        You do not have access to this area
      </h1>
      <p className="mt-3 max-w-md text-base text-pretty text-muted-foreground">
        This page is limited to a different account role. If you believe you
        should be able to open it, contact an administrator to review your role.
      </p>

      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <ButtonLink href="/dashboard" variant="brand" size="xl">
          Go to dashboard
        </ButtonLink>
        <ButtonLink href="/" variant="outline" size="xl">
          Back to home
        </ButtonLink>
      </div>
    </section>
  )
}
