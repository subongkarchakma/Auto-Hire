import type { Metadata } from "next"
import { CalendarDaysIcon } from "lucide-react"

import { BookingList } from "@/components/bookings/booking-list"
import { ButtonLink } from "@/components/shared/button-link"
import { EmptyState } from "@/components/shared/empty-state"
import { requireRole } from "@/lib/auth/session"
import { getBookingsForCustomer } from "@/lib/db/bookings"
import { getVehiclesByIds } from "@/lib/db/vehicles"

export const metadata: Metadata = {
  title: "My rentals",
}

/**
 * Customer-only bookings list. `requireRole(["customer"])` is the
 * authoritative gate — owners and admins land on `/forbidden` — and the
 * query itself only ever asks for the signed-in customer's bookings.
 */
export default async function MyRentalsPage() {
  const session = await requireRole(["customer"], "/dashboard/rentals")

  const bookings = await getBookingsForCustomer(session.user.id)
  const vehicles = await getVehiclesByIds([
    ...new Set(bookings.map((booking) => booking.vehicleId)),
  ])
  const vehicleById = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle]))

  const rows = bookings.map((booking) => ({
    ...booking,
    vehicle: vehicleById.get(booking.vehicleId) ?? null,
  }))

  return (
    <div className="flex flex-col gap-8">
      <header>
        <p className="text-sm text-muted-foreground">Renting</p>
        <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          My rentals
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-pretty text-muted-foreground sm:text-base">
          Every booking you make, with its dates, total and status. Pending
          bookings wait for the owner&apos;s approval; you can cancel eligible
          bookings here.
        </p>
      </header>

      {rows.length === 0 ? (
        <EmptyState
          icon={CalendarDaysIcon}
          title="No bookings yet"
          description="When you reserve a vehicle, it will appear here with its dates, total and status."
        >
          <ButtonLink href="/vehicles" variant="brand">
            Browse vehicles
          </ButtonLink>
        </EmptyState>
      ) : (
        <BookingList bookings={rows} />
      )}
    </div>
  )
}
