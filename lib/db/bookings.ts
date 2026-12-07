import "server-only"

import { ObjectId } from "mongodb"

import type { Booking, BookingStatus } from "@/lib/types/booking"
import type { RentalType } from "@/lib/types/vehicle"
import { db } from "@/lib/db/mongo"

/**
 * Shape of a `bookings` document. `customerId` is the renter's
 * `user._id`; `ownerId` is snapshotted from the vehicle at creation. The
 * date fields are ISO calendar strings on purpose — they compare
 * lexicographically and cannot drift across a DST boundary.
 */
type BookingDocument = {
  _id: ObjectId
  vehicleId: string
  customerId: ObjectId
  ownerId: ObjectId
  rentalType: RentalType
  status: BookingStatus
  pickupDate: string
  returnDate: string
  days: number
  timezone: string
  unitPrice: number
  totalPrice: number
  currency: string
  createdAt: Date
  updatedAt: Date
}

const bookingCollection = db.collection<BookingDocument>("bookings")

function toBooking(doc: BookingDocument): Booking {
  return {
    id: doc._id.toHexString(),
    vehicleId: doc.vehicleId,
    rentalType: doc.rentalType,
    status: doc.status,
    pickupDate: doc.pickupDate,
    returnDate: doc.returnDate,
    days: doc.days,
    timezone: doc.timezone,
    unitPrice: doc.unitPrice,
    totalPrice: doc.totalPrice,
    currency: doc.currency,
    createdAt: doc.createdAt.toISOString(),
  }
}

/**
 * One customer's bookings, newest first. The caller's id is part of the
 * query itself, so another customer's records are never fetched — there is
 * no post-filter that could be forgotten.
 */
export async function getBookingsForCustomer(
  customerId: string
): Promise<Booking[]> {
  const docs = await bookingCollection
    .find({ customerId: new ObjectId(customerId) })
    .sort({ createdAt: -1 })
    .toArray()

  return docs.map(toBooking)
}

/**
 * A booking plus the renter's id, for the owner-side list. The public
 * `Booking` shape deliberately omits both party ids, so this widens it
 * rather than leaking `customerId` into the customer-facing DTO.
 */
export type BookingWithCustomer = Booking & { customerId: string }

/**
 * One owner's bookings, newest first — every request made against the
 * vehicles that owner holds (the `ownerId` snapshotted at creation, so a
 * later ownership change never rewrites history). As with the customer
 * read, the caller's id is part of the query itself: another owner's
 * records are never fetched, and there is no post-filter to forget.
 */
export async function getBookingsForOwner(
  ownerId: string
): Promise<BookingWithCustomer[]> {
  const docs = await bookingCollection
    .find({ ownerId: new ObjectId(ownerId) })
    .sort({ createdAt: -1 })
    .toArray()

  return docs.map((doc) => ({
    ...toBooking(doc),
    customerId: doc.customerId.toHexString(),
  }))
}
