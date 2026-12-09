import type { RentalType } from "@/lib/types/vehicle"

export type BookingStatus =
  "pending" | "approved" | "rejected" | "cancelled" | "completed"

/**
 * The simulated payment state (M10/D4). Absent on a booking until its
 * first pay attempt; then strictly forward-only: `failed` → `paid`.
 * `attempts` counts successful state transitions (1 = declined once,
 * 2 = settled) and is observability only — never an input to the
 * outcome rule. `simulated` marks that no real money moved.
 */
export type BookingPayment = {
  status: "failed" | "paid"
  attempts: number
  simulated: boolean
  /** Set only once the payment reaches `paid`. */
  paidAt?: string
}

/**
 * A customer's booking as the API and database reads serve it.
 *
 * `unitPrice`, `totalPrice` and `currency` are snapshots taken by the
 * server from the vehicle record at creation — a later price change never
 * rewrites history. `pickupDate`/`returnDate` are ISO calendar strings
 * (`YYYY-MM-DD`, half-open `[pickup, return)`) so they compare as plain
 * strings everywhere.
 */
export type Booking = {
  id: string
  vehicleId: string
  rentalType: RentalType
  status: BookingStatus
  pickupDate: string
  returnDate: string
  days: number
  /** IANA timezone snapshotted from the vehicle; authority for "today". */
  timezone: string
  unitPrice: number
  totalPrice: number
  currency: string
  createdAt: string
  /** Simulated payment state; absent until the first pay attempt. */
  payment?: BookingPayment
}
