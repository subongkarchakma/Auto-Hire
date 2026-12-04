/**
 * Idempotent vehicle seed: upserts every listing from
 * `lib/data/vehicle-catalog.ts` into the `vehicles` collection.
 *
 * Re-running is safe. Catalogue fields are re-asserted and `updatedAt` is
 * refreshed, while `bookingVersion` and `createdAt` are only written when a
 * document is first inserted. The catalogue `id` becomes the document's
 * `_id`, so records are never duplicated and no separate `id` field is
 * stored alongside `_id`.
 *
 * Run with: npm run db:seed-vehicles
 */
import { MongoClient } from "mongodb"

import { vehicleCatalogue } from "../lib/data/vehicle-catalog.ts"

const uri = process.env.BETTER_AUTH_DB_URI
const dbName = process.env.BETTER_AUTH_DB_NAME ?? "Auto-Hire"

if (!uri) {
  console.error("Missing BETTER_AUTH_DB_URI. Run with: npm run db:seed-vehicles")
  process.exit(1)
}

const client = new MongoClient(uri)

try {
  await client.connect()

  const collection = client.db(dbName).collection("vehicles")

  let inserted = 0
  let updated = 0

  for (const vehicle of vehicleCatalogue) {
    const { id, ...fields } = vehicle

    const result = await collection.updateOne(
      { _id: id },
      {
        $set: { ...fields, updatedAt: new Date() },
        $setOnInsert: { bookingVersion: 0, createdAt: new Date() },
      },
      { upsert: true }
    )

    if (result.upsertedCount > 0) {
      inserted += 1
    } else if (result.modifiedCount > 0) {
      updated += 1
    }
  }

  const count = await collection.countDocuments()

  console.log(
    `Seeded ${vehicleCatalogue.length} vehicle(s): ` +
      `${inserted} inserted, ${updated} updated. ` +
      `${count} document(s) in "vehicles".`
  )
} catch (error) {
  console.error("Vehicle seed failed:", error)
  process.exitCode = 1
} finally {
  await client.close()
}
