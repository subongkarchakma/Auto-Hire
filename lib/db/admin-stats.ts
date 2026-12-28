import "server-only"

import { isRole, roleLabels, roleNames } from "@/lib/auth/roles"
import { db } from "@/lib/db/mongo"
import type { BookingStatus } from "@/lib/types/booking"

/**
 * One row of an M11 Stage 6 distribution: a display label, a count, and
 * whether the bucket is a known value of its domain or a fallback for data
 * this code does not recognise. Labels are resolved inside this module —
 * never the raw stored value — so a page can only ever render the strings
 * below, never arbitrary text out of the database.
 */
export type AdminStatBucket = {
  label: string
  count: number
  /** Known buckets render even at zero; fallback buckets only when counted. */
  known: boolean
}

export type AdminStatGroup = {
  /** Every document counted — unexpected and missing values included. */
  total: number
  /** Known buckets first, in canonical order, then any fallback buckets. */
  buckets: AdminStatBucket[]
}

/** Minimal document shapes: only the field each aggregation groups on. */
type RoleStatsDocument = { role?: unknown }
type AvailabilityStatsDocument = { available?: unknown }
type StatusStatsDocument = { status?: unknown }

const userCollection = db.collection<RoleStatsDocument>("user")
const vehicleCollection = db.collection<AvailabilityStatsDocument>("vehicles")
const bookingCollection = db.collection<StatusStatsDocument>("bookings")

/** One raw `$group` row, before it is classified into a bucket. */
type GroupedRow = { value: unknown; count: number }

/** Marker: the field exists but holds no value we recognise. */
const UNEXPECTED = Symbol("admin-stats:unexpected")
/** Marker: the field is absent or null on the document. */
const MISSING = Symbol("admin-stats:missing")

type BucketKey = string | typeof UNEXPECTED | typeof MISSING

/** A bucket every document of the domain always gets, zero included. */
type KnownBucket = { key: string; label: string }

/** Fixed labels for the two fallback buckets; never derived from data. */
type FallbackLabels = { unexpected: string; missing: string }

/**
 * Booking statuses and their labels. Mirrors `statusLabels` in
 * `components/bookings/booking-list.tsx` — kept local so `lib/db` never
 * imports a component — and typed as a full `Record`, so a status added to
 * the union cannot ship without a label here too.
 */
const bookingStatusLabels: Record<BookingStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  cancelled: "Cancelled",
  completed: "Completed",
}

/** String keys keep insertion order, so this list stays in canonical order. */
const bookingStatusNames = Object.keys(bookingStatusLabels) as BookingStatus[]

const roleBuckets: readonly KnownBucket[] = roleNames.map((role) => ({
  key: role,
  label: roleLabels[role],
}))

/** Canonical keys for the boolean `available` flag, in display order. */
const availabilityBuckets: readonly KnownBucket[] = [
  { key: "active", label: "Active" },
  { key: "inactive", label: "Inactive" },
]

const bookingStatusBuckets: readonly KnownBucket[] = bookingStatusNames.map(
  (status) => ({ key: status, label: bookingStatusLabels[status] })
)

/** Narrows a known bucket value back onto the `BookingStatus` union. */
function isKnownStatus(value: string): value is BookingStatus {
  return (bookingStatusNames as readonly string[]).includes(value)
}

/**
 * Collapses raw `$group` rows into one display group.
 *
 * Every known key keeps a bucket even when nothing matched it (a zero is a
 * fact, not an absence), documents whose value is present but unrecognised
 * merge into a single `unexpected` bucket, and documents with the field
 * absent or null merge into `missing` — deliberately separate buckets, so
 * e.g. a vehicle with no `available` field is never counted as inactive.
 * `total` sums every row, so known + fallback always reconciles with it.
 */
function toGroup(
  rows: readonly GroupedRow[],
  known: readonly KnownBucket[],
  fallback: FallbackLabels,
  classify: (value: unknown) => BucketKey
): AdminStatGroup {
  const counts = new Map<string, number>(known.map((bucket) => [bucket.key, 0]))
  let unexpected = 0
  let missing = 0
  let total = 0

  for (const row of rows) {
    total += row.count
    const key = classify(row.value)

    if (key === UNEXPECTED) {
      unexpected += row.count
      continue
    }
    if (key === MISSING) {
      missing += row.count
      continue
    }

    const counted = counts.get(key)
    if (counted === undefined) {
      // Defensive: a classifier returned a key this group does not know.
      unexpected += row.count
    } else {
      counts.set(key, counted + row.count)
    }
  }

  const buckets: AdminStatBucket[] = known.map((bucket) => ({
    label: bucket.label,
    count: counts.get(bucket.key) ?? 0,
    known: true,
  }))

  if (unexpected > 0) {
    buckets.push({
      label: fallback.unexpected,
      count: unexpected,
      known: false,
    })
  }
  if (missing > 0) {
    buckets.push({ label: fallback.missing, count: missing, known: false })
  }

  return { total, buckets }
}

function classifyRole(value: unknown): BucketKey {
  if (value === null || value === undefined) return MISSING
  return isRole(value) ? value : UNEXPECTED
}

function classifyAvailability(value: unknown): BucketKey {
  // Absent and `false` are different facts: a listing with no `available`
  // field is unknown, never inactive.
  if (value === null || value === undefined) return MISSING
  if (value === true) return "active"
  if (value === false) return "inactive"
  return UNEXPECTED
}

function classifyStatus(value: unknown): BucketKey {
  if (value === null || value === undefined) return MISSING
  if (typeof value === "string" && isKnownStatus(value)) return value
  return UNEXPECTED
}

/**
 * Accounts by role (M11 Stage 6): one read-only `$group` over `user.role`,
 * no projection of anything else. Accounts predating the role plugin have
 * no `role` field at all — they land in `missing` rather than being counted
 * as customers, which is what the backfill script exists to fix.
 */
export async function getRoleStats(): Promise<AdminStatGroup> {
  const rows = await userCollection
    .aggregate<{ _id: unknown; count: number }>([
      { $group: { _id: "$role", count: { $sum: 1 } } },
    ])
    .toArray()

  return toGroup(
    rows.map((row) => ({ value: row._id, count: row.count })),
    roleBuckets,
    { unexpected: "Unknown role", missing: "No role recorded" },
    classifyRole
  )
}

/**
 * Listings by availability (M11 Stage 6): one read-only `$group` over the
 * boolean `available` flag. `false` (inactive), an absent field and a
 * non-boolean value are three different outcomes and are never merged —
 * the whole point of this read is that "unknown" stays visible.
 */
export async function getVehicleAvailabilityStats(): Promise<AdminStatGroup> {
  const rows = await vehicleCollection
    .aggregate<{ _id: unknown; count: number }>([
      { $group: { _id: "$available", count: { $sum: 1 } } },
    ])
    .toArray()

  return toGroup(
    rows.map((row) => ({ value: row._id, count: row.count })),
    availabilityBuckets,
    {
      unexpected: "Unknown availability",
      missing: "No availability recorded",
    },
    classifyAvailability
  )
}

/**
 * Rentals by status (M11 Stage 6): one read-only `$group` over
 * `bookings.status`. Every known status keeps its bucket even at zero, and
 * a document with a status this build does not know about is counted as
 * `unexpected` instead of silently disappearing from the overview.
 */
export async function getBookingStatusStats(): Promise<AdminStatGroup> {
  const rows = await bookingCollection
    .aggregate<{ _id: unknown; count: number }>([
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ])
    .toArray()

  return toGroup(
    rows.map((row) => ({ value: row._id, count: row.count })),
    bookingStatusBuckets,
    { unexpected: "Unknown status", missing: "No status recorded" },
    classifyStatus
  )
}
