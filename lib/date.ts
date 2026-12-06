/**
 * ISO calendar-date helpers (`YYYY-MM-DD`) shared by client and server
 * components.
 *
 * Dates are compared as strings — zero-padded ISO dates compare and sort
 * correctly — and arithmetic goes through UTC so no DST boundary can shift
 * a day. The vehicle's IANA timezone is authoritative for "today"; the
 * server enforces the same rules in `booking-rules.js`.
 */

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
const DAY_MS = 86_400_000

/** The IANA timezone this environment is running in. */
export function localTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone
}

/** Whether `timeZone` is an IANA zone this runtime accepts. */
export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone })
    return true
  } catch {
    return false
  }
}

/** Format a moment as `YYYY-MM-DD` in the given timezone. */
function isoInTz(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date)

  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((piece) => piece.type === type)?.value ?? ""

  return `${part("year")}-${part("month")}-${part("day")}`
}

/** The calendar date (`YYYY-MM-DD`) right now in `timeZone`. */
export function todayInTz(timeZone: string): string {
  return isoInTz(new Date(), timeZone)
}

/** Whether `value` is a real calendar date in `YYYY-MM-DD` form. */
export function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false

  const [year, month, day] = value.split("-").map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

/** The ISO date `days` calendar days after `isoDate`. */
export function addDays(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split("-").map(Number)
  const date = new Date(Date.UTC(year, month - 1, day + days))

  return date.toISOString().slice(0, 10)
}

/** Whole days from `from` to `to`; both must be valid ISO dates. */
export function daySpan(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS)
}
