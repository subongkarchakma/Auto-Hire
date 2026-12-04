import "server-only"

import type { Vehicle } from "@/lib/types/vehicle"
import { db } from "@/lib/db/mongo"

/**
 * Shape of a `vehicles` document. `_id` is the catalogue's human-readable
 * listing id, so `Vehicle.id` is always the document's `_id` as a string —
 * there is no separate `id` field. `bookingVersion`, `createdAt` and
 * `updatedAt` are concurrency metadata kept out of the public `Vehicle`
 * shape.
 */
type VehicleDocument = Omit<Vehicle, "id"> & {
  _id: string
  bookingVersion: number
  createdAt: Date
  updatedAt: Date
}

const vehicleCollection = db.collection<VehicleDocument>("vehicles")

/**
 * Concurrency metadata stays server-side: every read projects it out, so the
 * DTO only has to remap `_id` onto `Vehicle.id`.
 */
const withoutMetadata = {
  projection: { bookingVersion: 0, createdAt: 0, updatedAt: 0 },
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

/** One vehicle by its `_id` (the catalogue id). */
export async function getVehicleById(id: string): Promise<Vehicle | undefined> {
  const doc = await vehicleCollection.findOne({ _id: id }, withoutMetadata)
  return doc ? toVehicle(doc) : undefined
}
