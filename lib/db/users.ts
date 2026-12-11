import "server-only"

import { ObjectId, type Filter } from "mongodb"

import { db } from "@/lib/db/mongo"

/**
 * Contact details of a booking's renter, as the owner-side list shows
 * them. Only `name` and `email` are read — every other account field
 * (role, sessions, verification state) stays out of the query and off the
 * wire.
 */
export type BookingCustomer = {
  id: string
  name: string
  email: string
}

/** The Better Auth `user` document, projected down to what we serve. */
type UserDocument = {
  _id: ObjectId
  name: string
  email: string
  /** Free-form per Better Auth; absent on documents predating backfill. */
  role?: string
  createdAt?: Date
}

const userCollection = db.collection<UserDocument>("user")

/**
 * Several renters by `user._id`, for joining onto a page's bookings.
 *
 * The ids arrive from booking documents (always `ObjectId`s written by the
 * server), and an empty list short-circuits before any query runs. A user
 * deleted since the booking was made simply drops out of the result — the
 * caller renders the row without contact details rather than failing.
 */
export async function getUsersByIds(ids: string[]): Promise<BookingCustomer[]> {
  if (ids.length === 0) return []

  const docs = await userCollection
    .find(
      { _id: { $in: ids.map((id) => new ObjectId(id)) } },
      { projection: { name: 1, email: 1 } }
    )
    .toArray()

  return docs.map((doc) => ({
    id: doc._id.toHexString(),
    name: doc.name ?? "",
    email: doc.email ?? "",
  }))
}

/**
 * One account as the admin's read-only list shows it (M11 Stage 4).
 *
 * Deliberately narrow: no `_id`, no password, no sessions and no tokens.
 * The type and the query projection below agree field-for-field, so
 * nothing sensitive can reach the page even by accident — and because no
 * id is returned, none can appear in the rendered HTML either.
 */
export type AdminUser = {
  name: string
  email: string
  /** Raw stored value; the page labels anything unrecognised itself. */
  role: string
  createdAt: Date | null
}

type GetAllUsersOptions = {
  /** Substring matched literally against name and email, any casing. */
  q?: string
  /** Exact equality match, e.g. "owner". Unknown values simply match none. */
  role?: string
}

/** Escapes regex metacharacters so a search term matches literally. */
function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

/**
 * Every account for the admin users page, newest first.
 *
 * Read-only by design (D1): this helper only ever runs `find` with a
 * whitelisted projection — it cannot write, and the `(admin)` layout's
 * `requireRole(["admin"])` is the gate in front of it. `q` and `role` are
 * optional server-side filters; the page validates both before calling.
 */
export async function getAllUsers({
  q,
  role,
}: GetAllUsersOptions = {}): Promise<AdminUser[]> {
  const filter: Filter<UserDocument> = {}

  const query = q?.trim()
  if (query) {
    const pattern = new RegExp(escapeRegExp(query), "i")
    filter.$or = [{ name: pattern }, { email: pattern }]
  }
  if (role) filter.role = role

  const docs = await userCollection
    .find(filter, { projection: { name: 1, email: 1, role: 1, createdAt: 1 } })
    .sort({ createdAt: -1 })
    .toArray()

  return docs.map((doc) => ({
    name: doc.name ?? "",
    email: doc.email ?? "",
    role: doc.role ?? "",
    createdAt: doc.createdAt ?? null,
  }))
}
