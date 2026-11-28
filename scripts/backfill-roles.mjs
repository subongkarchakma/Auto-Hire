/**
 * One-time maintenance script: every existing Better Auth user gets an explicit
 * role so the database matches what the admin plugin expects.
 *
 * Run with: npm run db:backfill-roles
 */
import { MongoClient } from "mongodb"

const uri = process.env.BETTER_AUTH_DB_URI
const dbName = process.env.BETTER_AUTH_DB_NAME ?? "Auto-Hire"

if (!uri) {
  console.error("Missing BETTER_AUTH_DB_URI. Run with: npm run db:backfill-roles")
  process.exit(1)
}

const client = new MongoClient(uri)

try {
  await client.connect()

  const result = await client
    .db(dbName)
    .collection("user")
    .updateMany(
      { $or: [{ role: { $exists: false } }, { role: null }] },
      { $set: { role: "customer" } }
    )

  console.log(
    `Backfilled ${result.modifiedCount} user(s) to "customer" ` +
      `(${result.matchedCount} matched).`
  )
} catch (error) {
  console.error("Backfill failed:", error)
  process.exitCode = 1
} finally {
  await client.close()
}
