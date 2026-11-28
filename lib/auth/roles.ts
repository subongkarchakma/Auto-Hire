/**
 * Application roles. Kept free of Better Auth imports so both client and
 * server code can use the same list, labels and guards.
 *
 * The capability definitions that Better Auth enforces live in
 * `lib/auth/access.ts`; this file only describes the role values.
 */
export const roleNames = ["customer", "owner", "admin"] as const

export type Role = (typeof roleNames)[number]

export const roleLabels: Record<Role, string> = {
  customer: "Customer",
  owner: "Vehicle owner",
  admin: "Admin",
}

export const roleDescriptions: Record<Role, string> = {
  customer: "Browse vehicles, save favourites and book rentals.",
  owner: "Everything a customer can do, plus listing and managing vehicles.",
  admin: "Moderate listings, rentals and user roles across the marketplace.",
}

export function isRole(value: unknown): value is Role {
  return (
    typeof value === "string" &&
    (roleNames as readonly string[]).includes(value)
  )
}

/**
 * Roles are stored as a free-form string by Better Auth. Anything missing or
 * unrecognised falls back to the least privileged role instead of failing
 * open.
 */
export function parseRole(value: unknown): Role {
  return isRole(value) ? value : "customer"
}

export function hasRole(value: unknown, allowed: readonly Role[]): boolean {
  return allowed.includes(parseRole(value))
}

/** Capability helpers shared by navigation and route guards. */
export const can = {
  rentVehicles: () => true,
  listVehicles: (role: unknown) => hasRole(role, ["owner"]),
  moderateVehicles: (role: unknown) => hasRole(role, ["admin"]),
  manageUsers: (role: unknown) => hasRole(role, ["admin"]),
} as const
