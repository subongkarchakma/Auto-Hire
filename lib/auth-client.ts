import { adminClient } from "better-auth/client/plugins"
import { createAuthClient } from "better-auth/react"

import { ac, roles } from "@/lib/auth/access"

export const authClient = createAuthClient({
  /** The base URL of the server (optional when using the same domain) */
  baseURL: process.env.BETTER_AUTH_URL,
  plugins: [adminClient({ ac, roles })],
})

export const { signIn, signUp, signOut, useSession } = authClient
