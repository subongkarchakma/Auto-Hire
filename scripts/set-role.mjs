/**
 * Bootstrap / recovery helper for changing a single user's role directly in
 * MongoDB. The admin UI uses Better Auth's `set-role` endpoint instead; this
 * exists so the first admin can be created without one.
 *
 * Run with:
 *   npm run db:set-role -- --email you@example.com --role admin
 */
import { MongoClient } from "mongodb"

const ROLES = ["customer", "owner", "admin"]

const args = process.argv.slice(2)

function readArg(name) {
  const index = args.indexOf(`--${name}`)
  return index === -1 ? undefined : args[index + 1]
}

const email = readArg("email")?.trim().toLowerCase()
const role = readArg("role")?.trim()

if (!email || !role) {
  console.error(
    `Usage: npm run db:set-role -- --email <address> --role <${ROLES.join("|")}>`
  )
  process.exit(1)
}

if (!ROLES.includes(role)) {
  console.error(`Unknown role "${role}". Use one of: ${ROLES.join(", ")}.`)
  process.exit(1)
}

const uri = process.env.BETTER_AUTH_DB_URI
const dbName = process.env.BETTER_AUTH_DB_NAME ?? "Auto-Hire"

if (!uri) {
  console.error("Missing BETTER_AUTH_DB_URI. Run with: npm run db:set-role")
  process.exit(1)
}

const client = new MongoClient(uri)

try {
  await client.connect()

  const result = await client
    .db(dbName)
    .collection("user")
    .updateOne({ email }, { $set: { role } })

  if (result.matchedCount === 0) {
    console.error(`No user found with email ${email}.`)
    process.exitCode = 1
  } else {
    console.log(`Set ${email} to role "${role}".`)
  }
} catch (error) {
  console.error("Role update failed:", error)
  process.exitCode = 1
} finally {
  await client.close()
}
