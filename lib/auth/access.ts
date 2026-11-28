import { createAccessControl } from "better-auth/plugins/access"
import { adminAc, defaultStatements } from "better-auth/plugins/admin/access"

import type { Role } from "@/lib/auth/roles"

/**
 * Single source of truth for role capabilities.
 *
 * `defaultStatements` keeps the `user` and `session` actions that Better Auth's
 * admin endpoints check (`user:list`, `user:set-role`, `user:ban`, ...). The
 * extra resources describe the Auto-Hire domain. Express mirrors the checks it
 * needs in `backend/src/auth/roles.js`; it never imports this module.
 *
 * Passing `roles` to the admin plugin is required: `setRole` rejects any value
 * that is not a key of this object.
 */
export const ac = createAccessControl({
  ...defaultStatements,
  vehicle: ["read", "create", "update", "delete", "moderate"] as const,
  rental: ["create", "read", "update", "cancel", "moderate"] as const,
  favorite: ["read", "create", "delete"] as const,
  profile: ["read", "update"] as const,
})

export const roles = {
  customer: ac.newRole({
    user: [],
    session: [],
    vehicle: ["read"],
    rental: ["create", "read", "cancel"],
    favorite: ["read", "create", "delete"],
    profile: ["read", "update"],
  }),
  owner: ac.newRole({
    user: [],
    session: [],
    vehicle: ["read", "create", "update", "delete"],
    rental: ["create", "read", "update", "cancel"],
    favorite: ["read", "create", "delete"],
    profile: ["read", "update"],
  }),
  admin: ac.newRole({
    ...adminAc.statements,
    vehicle: ["read", "create", "update", "delete", "moderate"],
    rental: ["create", "read", "update", "cancel", "moderate"],
    favorite: ["read", "create", "delete"],
    profile: ["read", "update"],
  }),
} satisfies Record<Role, unknown>
