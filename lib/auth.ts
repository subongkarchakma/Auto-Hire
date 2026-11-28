import { betterAuth } from "better-auth"
import { admin, jwt } from "better-auth/plugins"
import { mongodbAdapter } from "@better-auth/mongo-adapter"
import { MongoClient } from "mongodb"

import { ac, roles } from "@/lib/auth/access"
import { parseRole } from "@/lib/auth/roles"

const client = new MongoClient(process.env.BETTER_AUTH_DB_URI as string)
const db = client.db("Auto-Hire")

export const auth = betterAuth({
  database: mongodbAdapter(db, {
    client,
  }),
  emailAndPassword: {
    enabled: true,
  },
  plugins: [
    admin({
      defaultRole: "customer",
      adminRoles: ["admin"],
      ac,
      roles,
    }),
    jwt({
      jwt: {
        issuer: process.env.JWT_ISSUER ?? "auto-hire-web",
        audience: process.env.JWT_AUDIENCE ?? "auto-hire-api",
        expirationTime: "10m",
        // Role is included for convenience; Express re-reads the authoritative
        // role from MongoDB before authorizing any request.
        definePayload: ({ user }) => ({ role: parseRole(user.role) }),
      },
    }),
  ],
})
