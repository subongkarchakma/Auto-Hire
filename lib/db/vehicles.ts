import "server-only"

import { ObjectId } from "mongodb"

import type { Vehicle } from "@/lib/types/vehicle"
import { db } from "@/lib/db/mongo"

/**
 * Shape of a `vehicles` document. `_id` is the catalogue's human-readable
 * listing id, so `Vehicle.id` is always the document's `_id` as a string —
 * there is no separate `id` field. `ownerId`, `bookingVersion`, `createdAt`
 * and `updatedAt` are server-side bookkeeping kept out of the public
 * `Vehicle` shape.
 */
type VehicleDocument = Omit<Vehicle, "id"> & {
  _id: string
  /** Owner's `user._id`. Written by `npm run db:link-owner`. */
  ownerId: ObjectId
  bookingVersion: number
  createdAt: Date
  updatedAt: Date
}

const vehicleCollection = db.collection<VehicleDocument>("vehicles")

/**
 * Server-side bookkeeping stays off the wire: every read projects it out, so
 * the DTO only has to remap `_id` onto `Vehicle.id`.
 */
const withoutMetadata = {
  projection: { ownerId: 0, bookingVersion: 0, createdAt: 0, updatedAt: 0 },
} as const

function toVehicle(doc: VehicleDocument): Vehicle {
  const { _id, ...fields } = doc
  return { ...fields, id: _id }
}

/** Every vehicle, in storage order (the seeded catalogue order). */
export async function getVehicles(): Promise<Vehicle[]> {
  const docs = await vehicleCollection.find({}, withoutMetadata).toArray()
  return docs.map(toVehicle)
}

/**
 * The listings one owner holds, in storage order. The ownership test lives
 * inside the query itself (`ownerId` is a real `user._id` written by
 * `npm run db:link-owner`), so an owner only ever receives their own rows and
 * unavailable units stay included. Same bookkeeping projection as every read.
 */
export async function getVehiclesForOwner(ownerId: string): Promise<Vehicle[]> {
  const docs = await vehicleCollection
    .find({ ownerId: new ObjectId(ownerId) }, withoutMetadata)
    .toArray()

  return docs.map(toVehicle)
}

/** One vehicle by its `_id` (the catalogue id). */
export async function getVehicleById(id: string): Promise<Vehicle | undefined> {
  const doc = await vehicleCollection.findOne({ _id: id }, withoutMetadata)
  return doc ? toVehicle(doc) : undefined
}

/** Several vehicles by `_id`, with the same projection as every read. */
export async function getVehiclesByIds(ids: string[]): Promise<Vehicle[]> {
  if (ids.length === 0) return []

  const docs = await vehicleCollection
    .find({ _id: { $in: ids } }, withoutMetadata)
    .toArray()

  return docs.map(toVehicle)
}
