import type { Metadata } from "next"
import { CompassIcon } from "lucide-react"

import { ButtonLink } from "@/components/shared/button-link"

export const metadata: Metadata = {
  title: "Page not found",
}

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-3xl flex-col items-center justify-center px-4 py-20 text-center sm:px-6">
      <div className="grid size-14 place-items-center rounded-2xl bg-brand-soft text-brand-strong ring-1 ring-brand/20">
        <CompassIcon aria-hidden className="size-7" />
      </div>

      <p className="mt-6 font-mono text-xs tracking-[0.2em] text-muted-foreground uppercase">
        404
      </p>
      <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
        We could not find that page
      </h1>
      <p className="mt-3 max-w-md text-base text-pretty text-muted-foreground">
        The link may be outdated, or the vehicle you were looking for is no
        longer listed.
      </p>

      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <ButtonLink href="/" variant="brand" size="xl">
          Back to home
        </ButtonLink>
        <ButtonLink href="/vehicles" variant="outline" size="xl">
          Browse vehicles
        </ButtonLink>
      </div>
    </main>
  )
}
