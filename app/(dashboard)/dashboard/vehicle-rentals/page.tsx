import type { Metadata } from "next"
import { ClipboardListIcon } from "lucide-react"

import { OwnerBookingList } from "@/components/bookings/owner-booking-list"
import { ButtonLink } from "@/components/shared/button-link"
import { EmptyState } from "@/components/shared/empty-state"
import { requireRole } from "@/lib/auth/session"
import { getBookingsForOwner } from "@/lib/db/bookings"
import { getUsersByIds } from "@/lib/db/users"
import { getVehiclesByIds } from "@/lib/db/vehicles"

export const metadata: Metadata = {
  title: "Vehicle rentals",
}

/**
 * Owner-only list of the requests made against this owner's vehicles.
 * `requireRole(["owner"])` is the authoritative gate — customers and
 * admins land on `/forbidden` — and the query itself only ever asks for
 * the signed-in owner's bookings (the `ownerId` snapshotted onto each
 * booking at creation). Express stays the authority for every decision;
 * this page only reads and joins for display.
 */
export default async function VehicleRentalsPage() {
  const session = await requireRole(["owner"], "/dashboard/vehicle-rentals")

  const bookings = await getBookingsForOwner(session.user.id)
  const vehicles = await getVehiclesByIds([
    ...new Set(bookings.map((booking) => booking.vehicleId)),
  ])
  const customers = await getUsersByIds([
    ...new Set(bookings.map((booking) => booking.customerId)),
  ])

  const vehicleById = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle]))
  const customerById = new Map(
    customers.map((customer) => [customer.id, customer])
  )

  const rows = bookings.map((booking) => ({
    ...booking,
    vehicle: vehicleById.get(booking.vehicleId) ?? null,
    customer: customerById.get(booking.customerId) ?? null,
  }))

  return (
    <div className="flex flex-col gap-8">
      <header>
        <p className="text-sm text-muted-foreground">Hosting</p>
        <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          Vehicle rentals
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-pretty text-muted-foreground sm:text-base">
          Every booking request for the vehicles you own, with the renter, dates
          and total. Approving holds the dates for that customer; rejecting
          frees them for everyone else.
        </p>
      </header>

      {rows.length === 0 ? (
        <EmptyState
          icon={ClipboardListIcon}
          title="No booking requests yet"
          description="When a customer reserves one of your vehicles, the request will appear here with its dates, total and status."
        >
          <ButtonLink href="/dashboard/vehicles" variant="brand">
            Manage your vehicles
          </ButtonLink>
        </EmptyState>
      ) : (
        <OwnerBookingList bookings={rows} />
      )}
    </div>
  )
}
