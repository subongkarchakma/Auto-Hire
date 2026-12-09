import Image from "next/image"
import { CalendarDaysIcon, CreditCardIcon } from "lucide-react"
import type { VariantProps } from "class-variance-authority"

import { CancelBookingButton } from "@/components/bookings/cancel-booking-button"
import { PayBookingButton } from "@/components/bookings/pay-booking-button"
import { Badge, badgeVariants } from "@/components/ui/badge"
import { todayInTz } from "@/lib/date"
import { formatShortDate, formatUsd } from "@/lib/format"
import type { Booking } from "@/lib/types/booking"
import { rentalTypeLabels } from "@/lib/vehicle-labels"

type BadgeVariant = VariantProps<typeof badgeVariants>["variant"]

type BookingRow = Booking & {
  vehicle: {
    name: string
    imageUrl: string
    imageAlt: string
    location: string
  } | null
}

/** Shared so the customer and owner lists cannot drift apart. */
export const statusLabels: Record<Booking["status"], string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  cancelled: "Cancelled",
  completed: "Completed",
}

export const statusVariants: Record<Booking["status"], BadgeVariant> = {
  pending: "secondary",
  approved: "default",
  rejected: "destructive",
  cancelled: "outline",
  completed: "outline",
}

/** Footer note for bookings whose fate is already settled. */
const settledNotes: Record<Booking["status"], string> = {
  // Never shown: pending is always cancellable.
  pending: "",
  approved: "Approved — the pickup day has passed.",
  rejected: "This booking was rejected.",
  cancelled: "This booking was cancelled.",
  completed: "This booking is completed.",
}

/**
 * `pending` can be cancelled at any time; `approved` only strictly before
 * the pickup day — the same rule Express enforces, computed here so the
 * button only appears when the server would accept it.
 */
function isCancellable(booking: Booking): boolean {
  if (booking.status === "pending") return true
  if (booking.status !== "approved") return false

  return todayInTz(booking.timezone) < booking.pickupDate
}

/**
 * Payment state beside the booking status: `paid` and `failed` come from
 * the stored payment subdocument, while an approved booking that has
 * never been attempted reads as `unpaid`. Statuses where payment cannot
 * yet exist (or no longer applies) show no payment badge. Shared with
 * the admin rentals view so the labels cannot drift apart.
 */
export function paymentBadgeFor(booking: Booking): {
  label: string
  variant: BadgeVariant
} | null {
  if (booking.payment?.status === "paid") {
    return { label: "Paid (simulated)", variant: "default" }
  }
  if (booking.payment?.status === "failed") {
    return { label: "Payment failed", variant: "destructive" }
  }
  if (booking.status === "approved") {
    return { label: "Unpaid", variant: "outline" }
  }
  return null
}

export function BookingList({ bookings }: { bookings: BookingRow[] }) {
  return (
    <ul className="flex flex-col gap-5">
      {bookings.map((booking) => {
        const paid = booking.payment?.status === "paid"
        const declined = booking.payment?.status === "failed"
        // Payable exactly when Express would accept an attempt (D1):
        // approved, strictly before the pickup day, not yet settled.
        const payable =
          booking.status === "approved" &&
          !paid &&
          todayInTz(booking.timezone) < booking.pickupDate
        // D3, mirrored client-side for display only: a settled payment
        // removes the cancel action; the server enforces it regardless.
        const cancellable = isCancellable(booking) && !paid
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

            {payable ? (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 bg-muted/20 px-4 py-3 sm:px-5">
                <p className="text-xs text-muted-foreground">
                  {declined
                    ? "Approved — cancel before the pickup day. Payment declined — retry to complete it."
                    : "Approved — cancel before the pickup day. Simulated payment: no real money moves."}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <PayBookingButton
                    bookingId={booking.id}
                    declined={declined}
                  />
                  <CancelBookingButton bookingId={booking.id} />
                </div>
              </div>
            ) : paid ? (
              <div className="flex items-center gap-1.5 border-t border-border/70 bg-muted/20 px-4 py-3 text-xs text-muted-foreground sm:px-5">
                <CreditCardIcon aria-hidden className="size-3.5 shrink-0" />
                Payment completed — simulated, no real money moved. This booking
                can no longer be cancelled.
              </div>
            ) : cancellable ? (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 bg-muted/20 px-4 py-3 sm:px-5">
                <p className="text-xs text-muted-foreground">
                  {booking.status === "pending"
                    ? "Awaiting owner approval — you can cancel any time."
                    : "Approved — cancel before the pickup day."}
                </p>
                <CancelBookingButton bookingId={booking.id} />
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
