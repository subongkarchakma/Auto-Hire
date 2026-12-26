import "server-only"

import { ObjectId, type Filter } from "mongodb"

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

/**
 * One vehicle as the admin list shows it (M11 Stage 5): the public shape
 * plus the two bookkeeping fields the page needs — `ownerId` for joining
 * the owner's display name/email (never rendered itself) and `createdAt`
 * for the inspect panel. `bookingVersion` and `updatedAt` stay excluded,
 * so no write-token or server timestamp leaves the database.
 */
export type AdminVehicle = Vehicle & {
  /** Owner's `user._id` as a hex string — a join key, not display data. */
  ownerId: string
  createdAt: Date | null
}

type GetAllVehiclesForAdminOptions = {
  /** Substring matched literally against name, model or catalogue id. */
  q?: string
  /** `true` = active only, `false` = inactive only, absent = every listing. */
  availability?: boolean
}

/** Escapes regex metacharacters so a search term matches literally. */
function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

/**
 * Every listing for the admin vehicles page, in the seeded catalogue
 * order (same order as `getVehicles()` so snapshot comparisons stay
 * deterministic). Read-only by design (D3): this helper only ever runs
 * `find` — availability itself is changed exclusively through the
 * admin availability endpoint, never here.
 */
export async function getAllVehiclesForAdmin({
  q,
  availability,
}: GetAllVehiclesForAdminOptions = {}): Promise<AdminVehicle[]> {
  const filter: Filter<VehicleDocument> = {}

  const query = q?.trim()
  if (query) {
    const pattern = new RegExp(escapeRegExp(query), "i")
    filter.$or = [{ name: pattern }, { model: pattern }, { _id: pattern }]
  }
  if (typeof availability === "boolean") filter.available = availability

  const docs = await vehicleCollection
    .find(filter, { projection: { bookingVersion: 0, updatedAt: 0 } })
    .toArray()

  return docs.map((doc) => {
    const { _id, ownerId, ...fields } = doc
    return {
      ...fields,
      id: _id,
      ownerId: String(ownerId ?? ""),
      createdAt: doc.createdAt ?? null,
    }
  })
}
