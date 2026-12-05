/**
 * Associates the demo catalogue with an owner account by writing the owner's
 * `user._id` onto each listing's `ownerId`.
 *
 * Fill-only by design: a vehicle that already has an `ownerId` is never
 * touched, so existing ownership is always preserved and the script is safe
 * to re-run. Ownership held by a different account is reported rather than
 * overwritten, and listings are only ever reported as linked when they were
 * actually linked to the requested owner in this run.
 *
 * Every check runs before the single write below, so a missing owner, the
 * wrong role or an incomplete catalogue all abort without modifying any
 * records.
 *
 * The account itself is created at `/sign-up` so its password never reaches
 * this script, the repository or the shell. Roles are assigned with
 * `npm run db:set-role`, never here.
 *
 * Run with:
 *   npm run db:link-owner -- --email dev-owner-test@example.com
 */
import { MongoClient } from "mongodb"

import { vehicleCatalogue } from "../lib/data/vehicle-catalog.ts"

const args = process.argv.slice(2)

function readArg(name) {
  const index = args.indexOf(`--${name}`)
  return index === -1 ? undefined : args[index + 1]
}

const email = readArg("email")?.trim().toLowerCase()

if (!email) {
  console.error("Usage: npm run db:link-owner -- --email <address>")
  process.exit(1)
}

const uri = process.env.BETTER_AUTH_DB_URI
const dbName = process.env.BETTER_AUTH_DB_NAME ?? "Auto-Hire"

if (!uri) {
  console.error("Missing BETTER_AUTH_DB_URI. Run with: npm run db:link-owner")
  process.exit(1)
}

// The same ids `db:seed-vehicles` upserts, so the pre-flight below checks
// exactly the documents the seed owns.
const catalogueIds = vehicleCatalogue.map((vehicle) => vehicle.id)

const client = new MongoClient(uri)

try {
  await client.connect()

  const db = client.db(dbName)
  const vehicles = db.collection("vehicles")
  const owner = await db.collection("user").findOne({ email })

  if (!owner) {
    console.error(
      `No user found with email ${email}. Register it at /sign-up first.`
    )
    process.exitCode = 1
  } else if (owner.role !== "owner") {
    console.error(
      `Role for ${email} is ${JSON.stringify(owner.role)}, expected "owner".\n` +
        `Run: npm run db:set-role -- --email ${email} --role owner`
    )
    process.exitCode = 1
  } else {
    const ownerId = String(owner._id)

    const found = await vehicles
      .find({ _id: { $in: catalogueIds } }, { projection: { ownerId: 1 } })
      .toArray()

    const present = new Set(found.map((doc) => doc._id))
    const missing = catalogueIds.filter((id) => !present.has(id))

    if (missing.length > 0) {
      console.error(
        `Missing ${missing.length} catalogue vehicle(s): ` +
          `${missing.join(", ")}.\n` +
          `Aborting without modifying any records.`
      )
      process.exitCode = 1
    } else {
      console.log(`Owner: ${email} (${ownerId})`)
      console.log(
        `Catalogue check: ${catalogueIds.length}/${catalogueIds.length} present.`
      )

      const ownedByThis = found.filter((doc) => String(doc.ownerId) === ownerId)
      const ownedByOther = found.filter(
        (doc) => doc.ownerId && String(doc.ownerId) !== ownerId
      )

      // The only write in this script: fill in a missing ownerId.
      const result = await vehicles.updateMany(
        { _id: { $in: catalogueIds }, ownerId: { $exists: false } },
        { $set: { ownerId: owner._id } }
      )

      console.log(`Linked to ${email}: ${result.modifiedCount} vehicle(s)`)
      console.log(
        `Already owned by ${email} (left unchanged): ${ownedByThis.length}`
      )
      console.log(
        `Owned by a different user (preserved): ${ownedByOther.length}`
      )

      if (ownedByOther.length > 0) {
        console.warn(
          `Discrepancy: ${ownedByOther.length} catalogue vehicle(s) belong ` +
            `to another account and were left untouched:`
        )
        for (const doc of ownedByOther) {
          console.warn(`  - ${doc._id} (owner ${String(doc.ownerId)})`)
        }
      }
    }
  }
} catch (error) {
  console.error("Linking vehicles to the owner failed:", error)
  process.exitCode = 1
} finally {
  await client.close()
}
