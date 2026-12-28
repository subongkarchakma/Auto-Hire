import Image from "next/image"
import { CreditCardIcon } from "lucide-react"

import {
  paymentBadgeFor,
  statusLabels,
  statusVariants,
} from "@/components/bookings/booking-list"
import { Badge } from "@/components/ui/badge"
import { todayInTz } from "@/lib/date"
import { formatShortDate, formatUsd } from "@/lib/format"
import type { BookingWithParties } from "@/lib/db/bookings"
import type { Booking } from "@/lib/types/booking"
import type { Vehicle } from "@/lib/types/vehicle"
import { rentalTypeLabels } from "@/lib/vehicle-labels"

type AdminRentalRow = BookingWithParties & {
  vehicle: Pick<Vehicle, "name" | "imageUrl" | "imageAlt" | "location"> | null
  customer: { name: string; email: string } | null
  owner: { name: string; email: string } | null
}

/** Status note for bookings with no payment state to report. */
const statusNotes: Record<Booking["status"], string> = {
  pending: "Awaiting the owner's decision.",
  approved: "Approved — awaiting payment.",
  rejected: "This booking was rejected.",
  cancelled: "This booking was cancelled.",
  completed: "This booking is completed.",
}

/**
 * The footer note: the stored payment state wins when there is one
 * (a `failed` payment can outlive a later cancellation), otherwise the
 * booking's own status — with the approved case split by the D1 payment
 * window so a closed window is never described as "awaiting".
 */
function noteFor(booking: AdminRentalRow): string {
  if (booking.payment?.status === "paid") {
    const paidOn = booking.payment.paidAt
      ? ` on ${formatShortDate(booking.payment.paidAt.slice(0, 10))}`
      : ""
    const tries =
      booking.payment.attempts === 1
        ? "1 attempt"
        : `${booking.payment.attempts} attempts`
    return `Paid${paidOn} — simulated, ${tries}.`
  }
  if (booking.payment?.status === "failed") {
    const tries =
      booking.payment.attempts === 1
        ? "1 attempt"
        : `${booking.payment.attempts} attempts`
    return `Payment declined after ${tries} — not settled.`
  }
  if (
    booking.status === "approved" &&
    todayInTz(booking.timezone) >= booking.pickupDate
  ) {
    return "Approved — the pickup day has arrived; the payment window has closed."
  }
  return statusNotes[booking.status]
}

/**
 * The marketplace-wide rental list behind `/admin/rentals` (M10/D5):
 * every booking with its vehicle, both parties, price, status and
 * simulated payment state. Strictly read-only — no decision, cancel or
 * pay actions exist in this component, matching the endpoint it is fed
 * by (`getAllBookings` only ever reads).
 */
export function AdminRentalList({ rows }: { rows: AdminRentalRow[] }) {
  return (
    <ul className="flex flex-col gap-5">
      {rows.map((booking) => {
        const paymentBadge = paymentBadgeFor(booking)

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
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant={statusVariants[booking.status]}>
                      {statusLabels[booking.status]}
                    </Badge>
                    {paymentBadge ? (
                      <Badge variant={paymentBadge.variant}>
                        {paymentBadge.label}
                      </Badge>
                    ) : null}
                  </div>
                </div>

                <div className="mt-3 flex flex-col gap-1 text-sm sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4">
                  <span className="flex min-w-0 items-baseline gap-1.5">
                    <span className="text-xs text-muted-foreground">
                      Customer
                    </span>
                    <span className="font-medium">
                      {booking.customer?.name || "Unknown renter"}
                    </span>
                    {booking.customer?.email ? (
                      <span className="truncate text-muted-foreground">
                        {booking.customer.email}
                      </span>
                    ) : null}
                  </span>
                  <span className="flex min-w-0 items-baseline gap-1.5">
                    <span className="text-xs text-muted-foreground">Owner</span>
                    <span className="font-medium">
                      {booking.owner?.name || "Unknown owner"}
                    </span>
                    {booking.owner?.email ? (
                      <span className="truncate text-muted-foreground">
                        {booking.owner.email}
                      </span>
                    ) : null}
                  </span>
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

                {/* M11 Stage 7: read-only detail in a native <details>, so
                    the card keeps zero client JS. Dates, total and the
                    requested date stay above — never duplicated here. */}
                <details className="mt-3">
                  <summary className="cursor-pointer text-sm text-muted-foreground select-none">
                    Inspect
                  </summary>
                  <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 rounded-xl border border-border/70 bg-muted/30 p-3 text-xs">
                    <dt className="text-muted-foreground">Timezone</dt>
                    <dd className="text-right">{booking.timezone}</dd>
                    <dt className="text-muted-foreground">Unit price</dt>
                    <dd className="text-right">
                      {formatUsd(booking.unitPrice)} ·{" "}
                      {rentalTypeLabels[booking.rentalType]}
                    </dd>
                    <dt className="text-muted-foreground">Payment attempts</dt>
                    <dd className="text-right">
                      {booking.payment?.attempts ?? 0}
                    </dd>
                    <dt className="text-muted-foreground">Paid at</dt>
                    <dd className="text-right">
                      {booking.payment?.paidAt
                        ? formatShortDate(booking.payment.paidAt.slice(0, 10))
                        : "—"}
                    </dd>
                  </dl>
                </details>
              </div>
            </div>

            <div className="flex items-center gap-1.5 border-t border-border/70 bg-muted/20 px-4 py-3 text-xs text-muted-foreground sm:px-5">
              <CreditCardIcon aria-hidden className="size-3.5 shrink-0" />
              {noteFor(booking)}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
