import type { Metadata } from "next"
import { ReceiptTextIcon } from "lucide-react"

import { AdminToolbar } from "@/components/admin/admin-toolbar"
import { AdminRentalList } from "@/components/bookings/admin-rental-list"
import { statusLabels } from "@/components/bookings/booking-list"
import { EmptyState } from "@/components/shared/empty-state"
import { getAllBookings } from "@/lib/db/bookings"
import { getUsersByIds } from "@/lib/db/users"
import { getVehiclesByIds } from "@/lib/db/vehicles"
import type { Booking } from "@/lib/types/booking"

export const metadata: Metadata = {
  title: "All rentals",
}

type AdminRentalsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

function readParam(
  params: Record<string, string | string[] | undefined>,
  name: string
) {
  const value = params[name]
  return typeof value === "string" ? value : undefined
}

/** Status filter options; the first entry is the toolbar's `any` sentinel. */
const statusOptions = [
  { value: "any", label: "Any status" },
  ...(Object.keys(statusLabels) as Booking["status"][]).map((status) => ({
    value: status,
    label: statusLabels[status],
  })),
]

/**
 * Payment filter options. `none` is a real state — a booking that never
 * attempted a payment — not a missing value to be guessed at.
 */
const paymentOptions = [
  { value: "any", label: "Any payment" },
  { value: "paid", label: "Paid" },
  { value: "failed", label: "Declined" },
  { value: "none", label: "Not attempted" },
]

function isBookingStatus(value: string): value is Booking["status"] {
  return (Object.keys(statusLabels) as string[]).includes(value)
}

function isPaymentFilter(value: string): value is "paid" | "failed" | "none" {
  return value === "paid" || value === "failed" || value === "none"
}

/** The stored payment state, or `none` while no attempt has been made. */
function paymentStateOf(booking: Booking): "paid" | "failed" | "none" {
  return booking.payment?.status ?? "none"
}

/** Case-insensitive substring over the display fields the join produced. */
function matchesQuery(
  booking: {
    vehicle: { name: string } | null
    customer: { name: string; email: string } | null
    owner: { name: string; email: string } | null
  },
  query: string
) {
  const haystack = [
    booking.vehicle?.name,
    booking.customer?.name,
    booking.customer?.email,
    booking.owner?.name,
    booking.owner?.email,
  ]
    .filter((value): value is string => Boolean(value))
    .join(" ")
    .toLowerCase()

  return haystack.includes(query)
}

/**
 * Marketplace-wide rental view (M10/D5, extended by M11 Stage 7): every
 * booking with its vehicle, both parties, price, status and simulated
 * payment state, plus URL-driven status/payment/name filters. The `(admin)`
 * layout is the authoritative role gate — this page adds no actions of its
 * own: it reads every booking once, joins display fields for display, and
 * filters in memory after the join. Nothing here approves, rejects, cancels
 * or pays.
 *
 * With no filters the rendered output is the M10 output: the same header,
 * the same list, in the same order.
 */
export default async function AdminRentalsPage({
  searchParams,
}: AdminRentalsPageProps) {
  const params = await searchParams

  const query = (readParam(params, "q") ?? "").trim().slice(0, 80)
  const statusParam = readParam(params, "status")
  const status = statusParam && isBookingStatus(statusParam) ? statusParam : ""
  const paymentParam = readParam(params, "payment")
  const payment =
    paymentParam && isPaymentFilter(paymentParam) ? paymentParam : ""

  const bookings = await getAllBookings()

  const vehicles = await getVehiclesByIds([
    ...new Set(bookings.map((booking) => booking.vehicleId)),
  ])
  const vehicleById = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle]))

  const users = await getUsersByIds([
    ...new Set(
      bookings.flatMap((booking) => [booking.customerId, booking.ownerId])
    ),
  ])
  const userById = new Map(users.map((user) => [user.id, user]))

  const rows = bookings.map((booking) => ({
    ...booking,
    vehicle: vehicleById.get(booking.vehicleId) ?? null,
    customer: userById.get(booking.customerId) ?? null,
    owner: userById.get(booking.ownerId) ?? null,
  }))

  const filtered = rows.filter((row) => {
    if (status && row.status !== status) return false
    if (payment && paymentStateOf(row) !== payment) return false
    if (query && !matchesQuery(row, query.toLowerCase())) return false
    return true
  })

  return (
    <div className="flex flex-col gap-8">
      <header>
        <p className="text-sm text-muted-foreground">Admin</p>
        <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          All rentals
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-pretty text-muted-foreground sm:text-base">
          Every booking across the marketplace, with its parties, price, status
          and simulated payment state. This view is read-only.
        </p>
      </header>

      <AdminToolbar
        basePath="/admin/rentals"
        values={{
          q: query,
          status: status || "any",
          payment: payment || "any",
        }}
        search={{
          name: "q",
          label: "Search rentals",
          placeholder: "Vehicle, customer or owner",
        }}
        filters={[
          { name: "status", label: "Status", options: statusOptions },
          { name: "payment", label: "Payment", options: paymentOptions },
        ]}
      />

      {rows.length === 0 ? (
        <EmptyState
          icon={ReceiptTextIcon}
          title="No rentals yet"
          description="Once customers start booking, every rental will appear here with its payment state."
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={ReceiptTextIcon}
          title="No rentals match"
          description="Try a different search term or clear the filters to see every booking."
        />
      ) : (
        <AdminRentalList rows={filtered} />
      )}
    </div>
  )
}
