"use client"

import {
  useEffect,
  useRef,
  useState,
  useTransition,
  useId,
  type FormEvent,
} from "react"
import { useRouter } from "next/navigation"
import { SearchIcon, XIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

type Option = { value: string; label: string }

type Filter = {
  /** URL query parameter this filter writes, e.g. `role`. */
  name: string
  label: string
  /** First option must be the `any` sentinel; it is omitted from the URL. */
  options: Option[]
}

type AdminToolbarProps = {
  basePath: string
  /** URL-derived values for this page, e.g. `{ q: "ann", role: "owner" }`. */
  values: Record<string, string>
  search: { name: string; label: string; placeholder: string }
  filters?: Filter[]
  clearLabel?: string
}

const ANY = "any"

/**
 * URL-driven search + filter bar for admin lists. Every apply writes
 * `basePath?...` with `router.replace`, so results stay shareable and
 * server-rendered (GET semantics: the page reads `searchParams` and does
 * the filtering). The text input keeps local state between navigations;
 * selects apply immediately. This component only navigates — it never
 * reads or touches data, and the server page owns all validation.
 */
export function AdminToolbar({
  basePath,
  values,
  search,
  filters = [],
  clearLabel = "Clear filters",
}: AdminToolbarProps) {
  const router = useRouter()
  const ids = useId()
  const [isPending, startTransition] = useTransition()
  const [query, setQuery] = useState(values[search.name] ?? "")

  // Remembers the query this component last pushed to the URL, so a
  // server response for our own navigation does not overwrite newer
  // keystrokes (same pattern as the marketing vehicle filters).
  const lastAppliedQuery = useRef<string | null>(null)
  const urlQuery = values[search.name] ?? ""

  useEffect(() => {
    if (urlQuery === lastAppliedQuery.current) return

    lastAppliedQuery.current = urlQuery
    setQuery(urlQuery)
  }, [urlQuery])

  function navigate(next: Record<string, string>) {
    const params = new URLSearchParams()
    const trimmed = (next[search.name] ?? "").trim()

    if (trimmed) params.set(search.name, trimmed)
    for (const filter of filters) {
      const value = next[filter.name] ?? ANY
      if (value !== ANY) params.set(filter.name, value)
    }

    const queryString = params.toString()

    startTransition(() => {
      router.replace(queryString ? `${basePath}?${queryString}` : basePath, {
        scroll: false,
      })
    })
  }

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    lastAppliedQuery.current = query.trim()
    navigate({ ...values, [search.name]: query })
  }

  function clear() {
    setQuery("")
    lastAppliedQuery.current = ""
    navigate({})
  }

  const active =
    (values[search.name] ?? "") !== "" ||
    filters.some((filter) => (values[filter.name] ?? ANY) !== ANY)

  return (
    <form
      onSubmit={apply}
      role="search"
      aria-label="List filters"
      className="flex flex-col gap-4 rounded-2xl border border-border/70 bg-card p-4 shadow-sm ring-1 ring-foreground/5 sm:flex-row sm:items-end"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <label
          htmlFor={`${ids}-search`}
          className="text-xs font-medium text-muted-foreground"
        >
          {search.label}
        </label>
        <div className="relative">
          <SearchIcon
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id={`${ids}-search`}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={search.placeholder}
            autoComplete="off"
            className="h-11 pl-9"
          />
        </div>
      </div>

      {filters.map((filter) => (
        <div key={filter.name} className="flex flex-col gap-1.5 sm:w-44">
          <span
            id={`${ids}-${filter.name}`}
            className="text-xs font-medium text-muted-foreground"
          >
            {filter.label}
          </span>
          <Select
            items={filter.options}
            value={values[filter.name] ?? ANY}
            onValueChange={(value) =>
              navigate({ ...values, [filter.name]: (value as string) ?? ANY })
            }
          >
            <SelectTrigger
              aria-labelledby={`${ids}-${filter.name}`}
              className="h-11 w-full data-[size=default]:h-11"
            >
              <SelectValue placeholder={filter.options[0]?.label} />
            </SelectTrigger>
            <SelectContent>
              {filter.options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ))}

      <div className="flex items-center gap-2">
        <Button type="submit" variant="brand" className="h-11 px-5">
          Apply
        </Button>
        {active ? (
          <Button
            type="button"
            variant="ghost"
            className="h-11"
            onClick={clear}
          >
            <XIcon aria-hidden />
            {clearLabel}
          </Button>
        ) : null}
        <span aria-live="polite" className="text-xs text-muted-foreground">
          {isPending ? "Updating results\u2026" : ""}
        </span>
      </div>
    </form>
  )
}
