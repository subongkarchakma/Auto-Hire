import Image from "next/image"
import { CalendarDaysIcon, MailIcon, UserRoundIcon } from "lucide-react"

import { BookingDecisionButtons } from "@/components/bookings/booking-decision-buttons"
import {
  statusLabels,
  statusVariants,
} from "@/components/bookings/booking-list"
import { Badge } from "@/components/ui/badge"
import { todayInTz } from "@/lib/date"
import { formatShortDate, formatUsd } from "@/lib/format"
import type { BookingWithCustomer } from "@/lib/db/bookings"
import type { Booking } from "@/lib/types/booking"
import type { Vehicle } from "@/lib/types/vehicle"
import { rentalTypeLabels } from "@/lib/vehicle-labels"

type OwnerBookingRow = BookingWithCustomer & {
  vehicle: Pick<Vehicle, "name" | "imageUrl" | "imageAlt" | "location"> | null
  customer: { name: string; email: string } | null
}

/** Footer note for bookings whose fate is already settled. */
const settledNotes: Record<Booking["status"], string> = {
  // Never shown: pending always renders the decision buttons.
  pending: "",
  approved: "Approved — these dates are held for the customer.",
  rejected: "Rejected — these dates are available for booking again.",
  cancelled: "This booking was cancelled by the customer.",
  completed: "This booking is completed.",
}

/**
 * The same rule the server enforces (and the same one the customer list
 * mirrors for cancel): approval is only offered strictly before the pickup
 * day, so the button only appears when Express would accept it. Rejection
 * has no date gate — a stale request can always be declined.
 */
function isApprovable(booking: Booking): boolean {
  if (booking.status !== "pending") return false
  return todayInTz(booking.timezone) < booking.pickupDate
}

/**
 * One owner's incoming requests: who rented what, for which dates, at
 * what price, with the approve/reject actions on anything still pending.
 * Row structure mirrors the customer `BookingList` so both sides of the
 * marketplace read the same.
 */
export function OwnerBookingList({
  bookings,
}: {
  bookings: OwnerBookingRow[]
}) {
  return (
    <ul className="flex flex-col gap-5">
      {bookings.map((booking) => {
        const approvable = isApprovable(booking)

        return (
          <li
            key={booking.id}
            className="overflow-hidden rounded-2xl border border-border/70 bg-card ring-1 ring-foreground/5"
          >
            <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:p-5">
              {booking.vehicle ? (
                <Image
                  src={booking.vehicle.imageUrl}
                  alt={booking.vehicle.imageAlt}
                  width={128}
                  height={96}
                  className="h-24 w-32 shrink-0 rounded-lg object-cover"
                />
              ) : (
                <div className="grid h-24 w-32 shrink-0 place-items-center rounded-lg bg-muted px-3 text-center text-xs text-muted-foreground">
                  Vehicle no longer listed
                </div>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="truncate font-heading text-base font-semibold">
                      {booking.vehicle?.name ?? booking.vehicleId}
                    </h2>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {booking.vehicle?.location ?? "—"}
                    </p>
                  </div>
                  <Badge variant={statusVariants[booking.status]}>
                    {statusLabels[booking.status]}
                  </Badge>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                  <span className="flex items-center gap-1.5">
                    <UserRoundIcon
                      aria-hidden
                      className="size-3.5 shrink-0 text-muted-foreground"
                    />
                    <span className="font-medium">
                      {booking.customer?.name || "Unknown renter"}
                    </span>
                  </span>
                  {booking.customer?.email ? (
                    <span className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
                      <MailIcon aria-hidden className="size-3.5 shrink-0" />
                      <span className="truncate">{booking.customer.email}</span>
                    </span>
                  ) : null}
                </div>

                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
                  <div>
                    <dt className="text-xs text-muted-foreground">Dates</dt>
                    <dd className="font-medium">
                      {formatShortDate(booking.pickupDate)} –{" "}
                      {formatShortDate(booking.returnDate)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Duration</dt>
                    <dd className="font-medium">
                      {booking.days} {booking.days === 1 ? "day" : "days"} ·{" "}
                      {rentalTypeLabels[booking.rentalType]}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Total</dt>
                    <dd className="font-medium">
                      {formatUsd(booking.totalPrice)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Requested</dt>
                    <dd className="font-medium">
                      {formatShortDate(booking.createdAt.slice(0, 10))}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            {booking.status === "pending" ? (
              <div className="border-t border-border/70 bg-muted/20 px-4 py-3 sm:px-5">
                <BookingDecisionButtons
                  bookingId={booking.id}
                  canApprove={approvable}
                />
              </div>
            ) : (
              <div className="flex items-center gap-1.5 border-t border-border/70 bg-muted/20 px-4 py-3 text-xs text-muted-foreground sm:px-5">
                <CalendarDaysIcon aria-hidden className="size-3.5 shrink-0" />
                {settledNotes[booking.status]}
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
