import "server-only"

import { ObjectId } from "mongodb"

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
