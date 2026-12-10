import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"

import { EmptyState } from "@/components/shared/empty-state"

type AdminTableProps = {
  /** Column headings, in order. */
  headers: string[]
  /** One `<tr>` element per row, supplied by the page. */
  rows: ReactNode[]
  /** Shown instead of the table when there are no rows. */
  empty: { icon: LucideIcon; title: string; description: string }
  /** Accessible name for the table, e.g. "All users". */
  label: string
}

/**
 * Shared presentational table for admin lists (users, vehicles). The page
 * passes header labels and one `<tr>` per row; an empty result renders the
 * shared EmptyState instead. No fetching, no actions — read-only
 * presentation, so every list built on it inherits the same markup.
 */
export function AdminTable({ headers, rows, empty, label }: AdminTableProps) {
  if (rows.length === 0) {
    return (
      <EmptyState
        icon={empty.icon}
        title={empty.title}
        description={empty.description}
      />
    )
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-border/70 bg-card shadow-sm ring-1 ring-foreground/5">
      <table
        aria-label={label}
        className="w-full min-w-[36rem] text-left text-sm"
      >
        <thead>
          <tr className="border-b border-border/70 bg-muted/40 text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {headers.map((header) => (
              <th key={header} scope="col" className="px-4 py-3">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border/70">{rows}</tbody>
      </table>
    </div>
  )
}
