"use client"

import { useId, useState } from "react"
import { useRouter } from "next/navigation"
import { CalendarDaysIcon, MapPinIcon } from "lucide-react"
import { toast } from "sonner"

import { ButtonLink } from "@/components/shared/button-link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { addDays, daySpan, isValidIsoDate, todayInTz } from "@/lib/date"
import { formatShortDate, formatUsd } from "@/lib/format"
import type { RentalType, Vehicle } from "@/lib/types/vehicle"
import { cn } from "@/lib/utils"
import { rentalTypeLabels } from "@/lib/vehicle-labels"

const rentalTypeSuffix: Record<RentalType, string> = {
  daily: "/ day",
  weekly: "/ week",
  monthly: "/ month",
}

/** Days one priced unit covers — also the minimum span per rental type. */
const rentalTypeDays: Record<RentalType, number> = {
  daily: 1,
  weekly: 7,
  monthly: 30,
}

/** Mirrors `MAX_RENTAL_DAYS` in the backend's `booking-rules.js`. */
const MAX_RENTAL_DAYS = 90

type VehicleBookingCardProps = {
  vehicle: Vehicle
}

/**
 * Sticky price and booking panel: rental type, pickup/return dates and a
 * live total. The total here is an estimate for planning only — Express
 * recomputes the price from the stored vehicle record when the booking is
 * created, and its answer is the one that counts.
 */
export function VehicleBookingCard({ vehicle }: VehicleBookingCardProps) {
  const router = useRouter()
  const ids = useId()

  const [rentalType, setRentalType] = useState<RentalType>(
    vehicle.rentalTypes[0] ?? "daily"
  )
  const [pickupDate, setPickupDate] = useState("")
  const [returnDate, setReturnDate] = useState("")
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const prices: Record<RentalType, number> = {
    daily: vehicle.pricePerDay,
    weekly: vehicle.pricePerWeek,
    monthly: vehicle.pricePerMonth,
  }

  const price = prices[rentalType]
  const perDayEquivalent = Math.round(price / rentalTypeDays[rentalType])

  const availabilityLabel = vehicle.available
    ? "Available now"
    : vehicle.availableFrom
      ? `Available from ${formatShortDate(vehicle.availableFrom)}`
      : "Currently unavailable"

  // The server rejects bookings before this line too — this only keeps the
  // form from offering dates it would refuse.
  const today = todayInTz(vehicle.timezone)
  const minPickup =
    vehicle.availableFrom && vehicle.availableFrom > today
      ? vehicle.availableFrom
      : today
  const bookable = vehicle.available || Boolean(vehicle.availableFrom)
  const minReturn = pickupDate ? addDays(pickupDate, 1) : minPickup

  const hasDates =
    pickupDate !== "" &&
    returnDate !== "" &&
    isValidIsoDate(pickupDate) &&
    isValidIsoDate(returnDate) &&
    returnDate > pickupDate
  const previewDays = hasDates ? daySpan(pickupDate, returnDate) : 0
  const previewUnits =
    previewDays > 0 ? Math.ceil(previewDays / rentalTypeDays[rentalType]) : 0
  const previewTotal = previewUnits > 0 ? price * previewUnits : 0
  const showPreview =
    previewDays > 0 &&
    pickupDate >= minPickup &&
    previewDays <= MAX_RENTAL_DAYS &&
    previewDays >= rentalTypeDays[rentalType]

  function validateDates(): string | null {
    if (!pickupDate || !returnDate) {
      return "Choose pickup and return dates."
    }
    if (!isValidIsoDate(pickupDate) || !isValidIsoDate(returnDate)) {
      return "Enter a real pickup and return date."
    }
    if (pickupDate < minPickup) {
      return `Pickup can't be before ${formatShortDate(minPickup)}.`
    }
    if (returnDate <= pickupDate) {
      return "Return date must be after the pickup date."
    }

    const days = daySpan(pickupDate, returnDate)

    if (days > MAX_RENTAL_DAYS) {
      return `Rentals are limited to ${MAX_RENTAL_DAYS} days.`
    }

    const minimum = rentalTypeDays[rentalType]
    if (days < minimum) {
      return `${rentalTypeLabels[rentalType]} rentals need at least ${minimum} ${
        minimum === 1 ? "day" : "days"
      }.`
    }

    return null
  }

  async function handleBook() {
    setFieldError(null)

    const problem = validateDates()
    if (problem) {
      setFieldError(problem)
      return
    }

    setSubmitting(true)
    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          vehicleId: vehicle.id,
          rentalType,
          pickupDate,
          returnDate,
        }),
      })
      const body = (await response.json().catch(() => null)) as {
        message?: string
      } | null

      if (!response.ok) {
        throw new Error(
          typeof body?.message === "string"
            ? body.message
            : "The booking could not be created."
        )
      }

      toast.success("Booking requested", {
        description:
          "Your booking is pending approval. Track it under My rentals.",
      })
      setPickupDate("")
      setReturnDate("")
      router.refresh()
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "The booking could not be created."
      )
    } finally {
      setSubmitting(false)
    }
  }

  const pickupId = `${ids}-pickup`
  const returnId = `${ids}-return`

  return (
    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-sm ring-1 ring-foreground/5 sm:p-6">
      <p className="text-xs font-medium text-muted-foreground">From</p>
      <p className="mt-1 flex items-baseline gap-1.5">
        <span className="font-heading text-3xl font-semibold">
          {formatUsd(price)}
        </span>
        <span className="text-sm text-muted-foreground">
          {rentalTypeSuffix[rentalType]}
        </span>
      </p>
      {rentalType !== "daily" ? (
        <p className="mt-1 text-xs text-muted-foreground">
          About {formatUsd(perDayEquivalent)} per day
        </p>
      ) : null}

      <div
        role="group"
        aria-label="Rental type"
        className="mt-4 flex gap-1 rounded-lg bg-muted p-1"
      >
        {vehicle.rentalTypes.map((type) => {
          const active = type === rentalType

          return (
            <button
              key={type}
              type="button"
              aria-pressed={active}
              onClick={() => setRentalType(type)}
              className={cn(
                "flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors",
                active
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {rentalTypeLabels[type]}
            </button>
          )
        })}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor={pickupId}
            className="text-xs font-medium text-muted-foreground"
          >
            Pickup
          </Label>
          <Input
            id={pickupId}
            type="date"
            value={pickupDate}
            min={minPickup}
            onChange={(event) => {
              setPickupDate(event.target.value)
              setFieldError(null)
            }}
            aria-invalid={fieldError ? true : undefined}
            aria-describedby={fieldError ? `${ids}-dates-error` : undefined}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor={returnId}
            className="text-xs font-medium text-muted-foreground"
          >
            Return
          </Label>
          <Input
            id={returnId}
            type="date"
            value={returnDate}
            min={minReturn}
            onChange={(event) => {
              setReturnDate(event.target.value)
              setFieldError(null)
            }}
            aria-invalid={fieldError ? true : undefined}
            aria-describedby={fieldError ? `${ids}-dates-error` : undefined}
          />
        </div>
      </div>

      {fieldError ? (
        <p
          id={`${ids}-dates-error`}
          role="alert"
          className="mt-2 text-xs text-destructive"
        >
          {fieldError}
        </p>
      ) : null}

      {showPreview ? (
        <div className="mt-4 rounded-lg bg-muted/40 px-3 py-2.5 ring-1 ring-foreground/5">
          <p className="text-xs font-medium text-muted-foreground">
            Estimated total
          </p>
          <p className="mt-0.5 font-heading text-2xl font-semibold">
            {formatUsd(previewTotal)}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {previewDays} {previewDays === 1 ? "day" : "days"} · the server
            confirms the final total when you book
          </p>
        </div>
      ) : null}

      <dl className="mt-5 flex flex-col gap-3 text-sm">
        <div className="flex items-start gap-2">
          <CalendarDaysIcon
            aria-hidden
            className="mt-0.5 size-4 shrink-0 text-muted-foreground"
          />
          <div>
            <dt className="sr-only">Availability</dt>
            <dd
              className={cn(
                "font-medium",
                vehicle.available ? "text-brand-strong" : "text-foreground"
              )}
            >
              {availabilityLabel}
            </dd>
          </div>
        </div>

        <div className="flex items-start gap-2">
          <MapPinIcon
            aria-hidden
            className="mt-0.5 size-4 shrink-0 text-muted-foreground"
          />
          <div>
            <dt className="sr-only">Pickup location</dt>
            <dd>{vehicle.location}</dd>
          </div>
        </div>
      </dl>

      <Button
        type="button"
        variant="brand"
        size="xl"
        className="mt-5 w-full"
        onClick={handleBook}
        disabled={submitting || !bookable}
      >
        {submitting ? "Booking…" : "Reserve this car"}
      </Button>
      <ButtonLink
        href="/vehicles"
        variant="outline"
        size="xl"
        className="mt-2 w-full"
      >
        Back to all vehicles
      </ButtonLink>

      <p className="mt-4 text-xs text-pretty text-muted-foreground">
        Illustrative demo listing — prices, owner details, and rental terms are
        not real. No payment is taken.
      </p>
    </div>
  )
}
