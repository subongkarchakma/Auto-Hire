import { Skeleton } from "@/components/ui/skeleton"

/**
 * Instant fallback for every route under `/admin`: this segment's loading
 * file wraps its page and all nested children (users, vehicles, rentals),
 * mirroring the shared admin page shape — header, toolbar, list rows.
 */
export default function AdminLoading() {
  return (
    <div className="flex flex-col gap-8" aria-busy="true">
      <header className="flex flex-col gap-3">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-9 w-56 max-w-full" />
        <Skeleton className="h-4 w-full max-w-2xl" />
      </header>

      <div className="flex flex-col gap-4 rounded-2xl border border-border/70 bg-card p-4 shadow-sm ring-1 ring-foreground/5 sm:flex-row sm:items-end">
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-11 w-full" />
        </div>
        <div className="space-y-2 sm:w-44">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-11 w-full" />
        </div>
        <Skeleton className="h-11 w-28" />
      </div>

      <div className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-sm ring-1 ring-foreground/5">
        <div className="border-b border-border/70 bg-muted/40 px-4 py-3">
          <Skeleton className="h-3 w-40" />
        </div>
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="flex items-center gap-4 border-b border-border/70 px-4 py-4 last:border-b-0"
          >
            <Skeleton className="h-4 w-40 max-w-[45%]" />
            <Skeleton className="h-4 w-32 max-w-[35%]" />
            <Skeleton className="ml-auto h-5 w-20 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  )
}
