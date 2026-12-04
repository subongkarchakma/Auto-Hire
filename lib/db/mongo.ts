import "server-only"

import { MongoClient } from "mongodb"

/**
 * Shared MongoDB client for server-only code: `lib/auth.ts` and the `lib/db`
 * data-access modules. Created once at module load so a missing URI fails
 * fast, the way the auth setup always has.
 */
export const client = new MongoClient(process.env.BETTER_AUTH_DB_URI as string)

export const db = client.db("Auto-Hire")
