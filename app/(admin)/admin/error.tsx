"use client"

import { useEffect } from "react"
import { AlertTriangleIcon, RotateCcwIcon } from "lucide-react"

import { ButtonLink } from "@/components/shared/button-link"
import { Button } from "@/components/ui/button"

/**
 * Error boundary for every route under `/admin`. It wraps this segment's
 * loading state, page and nested children — the `(admin)` layout above it
 * stays mounted, so the shell and role gate remain intact. `retry`
 * re-fetches and re-renders the segment (stable since Next 16.3).
 */
export default function AdminError({
  error,
  retry,
}: {
  error: Error & { digest?: string }
  retry: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-16 text-center">
      <div className="grid size-12 place-items-center rounded-xl bg-destructive/10 text-destructive ring-1 ring-destructive/20">
        <AlertTriangleIcon aria-hidden className="size-6" />
      </div>

      <h1 className="mt-5 font-heading text-2xl font-semibold text-balance sm:text-3xl">
        Something went wrong
      </h1>
      <p className="mt-3 max-w-md text-sm text-pretty text-muted-foreground sm:text-base">
        We could not finish loading this admin page. Try again — if it keeps
        happening, the service may be temporarily unavailable.
      </p>

      {error.digest ? (
        <p className="mt-4 rounded-lg bg-muted/50 px-3 py-1.5 font-mono text-xs text-muted-foreground">
          Reference: {error.digest}
        </p>
      ) : null}

      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <Button onClick={retry} variant="brand">
          <RotateCcwIcon aria-hidden />
          Try again
        </Button>
        <ButtonLink href="/admin" variant="outline">
          Back to overview
        </ButtonLink>
      </div>
    </div>
  )
}
