import { Skeleton } from "@/components/ui/skeleton"

export default function MyVehiclesLoading() {
  return (
    <div className="flex flex-col gap-8">
      <div>
        <Skeleton className="h-3 w-20" />
        <Skeleton className="mt-3 h-10 w-40 max-w-full" />
        <Skeleton className="mt-3 h-4 w-full max-w-2xl" />
        <Skeleton className="mt-4 h-4 w-32" />
      </div>

      <div className="flex flex-col gap-5">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-border/70 bg-card"
          >
            <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:p-5">
              <Skeleton className="h-24 w-32 shrink-0 rounded-lg" />
              <div className="flex-1 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-5 w-48 max-w-full" />
                    <Skeleton className="h-5 w-16 rounded-full" />
                  </div>
                  <Skeleton className="h-5 w-24 rounded-full" />
                </div>
                <Skeleton className="h-4 w-40" />
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <Skeleton className="h-9 w-full" />
                  <Skeleton className="h-9 w-full" />
                  <Skeleton className="h-9 w-full" />
                  <Skeleton className="h-9 w-full" />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-border/70 bg-muted/20 px-4 py-3 sm:px-5">
              <Skeleton className="h-4 w-64 max-w-full" />
              <Skeleton className="h-9 w-28 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
