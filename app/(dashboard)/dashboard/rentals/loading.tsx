import { Skeleton } from "@/components/ui/skeleton"

export default function RentalsLoading() {
  return (
    <div className="flex flex-col gap-8">
      <div>
        <Skeleton className="h-3 w-20" />
        <Skeleton className="mt-3 h-10 w-56 max-w-full" />
        <Skeleton className="mt-3 h-4 w-full max-w-2xl" />
      </div>

      <div className="flex flex-col gap-5">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-border/70 bg-card p-4 sm:p-5"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <Skeleton className="h-24 w-32 shrink-0 rounded-lg" />
              <div className="flex-1 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <Skeleton className="h-5 w-48 max-w-full" />
                  <Skeleton className="h-5 w-20 rounded-full" />
                </div>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <Skeleton className="h-9 w-full" />
                  <Skeleton className="h-9 w-full" />
                  <Skeleton className="h-9 w-full" />
                  <Skeleton className="h-9 w-full" />
                </div>
              </div>
            </div>
            <Skeleton className="mt-4 h-9 w-full sm:hidden" />
          </div>
        ))}
      </div>
    </div>
  )
}
