"use client"

import { useEffect } from "react"
import { AlertTriangleIcon, RotateCcwIcon } from "lucide-react"

import { ButtonLink } from "@/components/shared/button-link"
import { Button } from "@/components/ui/button"

/**
 * Route-level error boundary. Next renders this inside the root layout, so the
 * theme, fonts and toaster are still available.
 */
export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-3xl flex-col items-center justify-center px-4 py-20 text-center sm:px-6">
      <div className="grid size-14 place-items-center rounded-2xl bg-destructive/10 text-destructive">
        <AlertTriangleIcon aria-hidden className="size-7" />
      </div>

      <h1 className="mt-6 font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
        Something went wrong
      </h1>
      <p className="mt-3 max-w-md text-base text-pretty text-muted-foreground">
        We could not finish loading this page. Try again — if it keeps
        happening, the service may be temporarily unavailable.
      </p>

      {error.digest ? (
        <p className="mt-4 rounded-lg bg-muted/50 px-3 py-1.5 font-mono text-xs text-muted-foreground">
          Reference: {error.digest}
        </p>
      ) : null}

      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <Button onClick={reset} variant="brand" size="xl">
          <RotateCcwIcon aria-hidden />
          Try again
        </Button>
        <ButtonLink href="/" variant="outline" size="xl">
          Back to home
        </ButtonLink>
      </div>
    </main>
  )
}
