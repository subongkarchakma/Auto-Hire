import { CheckIcon, type LucideIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"

/**
 * Inside-dashboard stand-in for a section that ships in a later milestone.
 * Keeps the navigation honest without sending people to a dead link.
 */
export function DashboardPlaceholder({
  icon: Icon,
  title,
  description,
  bullets,
}: {
  icon: LucideIcon
  title: string
  description: string
  bullets?: string[]
}) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-card p-6 sm:p-10">
      <div className="flex flex-wrap items-center gap-3">
        <div className="grid size-11 place-items-center rounded-xl bg-brand-soft text-brand-strong ring-1 ring-brand/20">
          <Icon aria-hidden className="size-5" />
        </div>
        <Badge variant="outline">Next milestone</Badge>
      </div>

      <h1 className="mt-5 font-heading text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
        {title}
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-pretty text-muted-foreground sm:text-base">
        {description}
      </p>

      {bullets?.length ? (
        <ul className="mt-6 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
          {bullets.map((bullet) => (
            <li
              key={bullet}
              className="flex items-start gap-2 rounded-lg bg-muted/40 px-3 py-2"
            >
              <CheckIcon
                aria-hidden
                className="mt-0.5 size-4 shrink-0 text-brand-strong"
              />
              <span>{bullet}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
