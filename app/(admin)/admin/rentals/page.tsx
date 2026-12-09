import type { Metadata } from "next"
import { ReceiptTextIcon } from "lucide-react"

import { AdminRentalList } from "@/components/bookings/admin-rental-list"
import { EmptyState } from "@/components/shared/empty-state"
import { getAllBookings } from "@/lib/db/bookings"
import { getUsersByIds } from "@/lib/db/users"
import { getVehiclesByIds } from "@/lib/db/vehicles"

export const metadata: Metadata = {
  title: "All rentals",
}

/**
 * Marketplace-wide, read-only rental view (M10/D5). The `(admin)` layout
 * is the authoritative role gate — this page adds no actions of its own:
 * it reads every booking once, joins vehicle and account names for
 * display, and renders status plus simulated payment state. Nothing here
 * approves, rejects, cancels or pays.
 */
export default async function AdminRentalsPage() {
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

      {rows.length === 0 ? (
        <EmptyState
          icon={ReceiptTextIcon}
          title="No rentals yet"
          description="Once customers start booking, every rental will appear here with its payment state."
        />
      ) : (
        <AdminRentalList rows={rows} />
      )}
    </div>
  )
}
