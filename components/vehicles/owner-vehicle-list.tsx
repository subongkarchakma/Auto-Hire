import Image from "next/image"
import {
  CalendarDaysIcon,
  CogIcon,
  FuelIcon,
  MapPinIcon,
  UsersIcon,
} from "lucide-react"

import { ButtonLink } from "@/components/shared/button-link"
import { Badge } from "@/components/ui/badge"
import { categoryLabels } from "@/lib/data/vehicles"
import { formatShortDate, formatUsd } from "@/lib/format"
import type { RentalType, Vehicle } from "@/lib/types/vehicle"
import {
  fuelLabels,
  rentalTypeLabels,
  transmissionLabels,
} from "@/lib/vehicle-labels"

const priceUnits: Record<RentalType, string> = {
  daily: "day",
  weekly: "week",
  monthly: "month",
}

/** The rate this vehicle charges for one of its offered rental types. */
function priceFor(vehicle: Vehicle, rentalType: RentalType): number {
  if (rentalType === "daily") return vehicle.pricePerDay
  if (rentalType === "weekly") return vehicle.pricePerWeek
  return vehicle.pricePerMonth
}

/**
 * One owner's listings: photo, name, category, location, availability and a
 * rate cell for every rental type the vehicle actually offers (a daily-only
 * vehicle never advertises weekly or monthly prices). Row structure mirrors
 * `OwnerBookingList` so the owner side of the dashboard reads the same.
 * Read-only — there are no edit or delete actions here.
 */
export function OwnerVehicleList({ vehicles }: { vehicles: Vehicle[] }) {
  return (
    <ul className="flex flex-col gap-5">
      {vehicles.map((vehicle) => (
        <li
          key={vehicle.id}
          className="overflow-hidden rounded-2xl border border-border/70 bg-card ring-1 ring-foreground/5"
        >
          <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:p-5">
            <Image
              src={vehicle.imageUrl}
              alt={vehicle.imageAlt}
              width={128}
              height={96}
              className="h-24 w-32 shrink-0 rounded-lg object-cover"
            />

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate font-heading text-base font-semibold">
                      {vehicle.name}
                    </h2>
                    <Badge variant="outline">
                      {categoryLabels[vehicle.category]}
                    </Badge>
                  </div>
                  <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted-foreground">
                    <MapPinIcon aria-hidden className="size-3.5 shrink-0" />
                    {vehicle.location}
                  </p>
                </div>

                <Badge variant={vehicle.available ? "default" : "secondary"}>
                  {vehicle.available ? "Available" : "Unavailable"}
                </Badge>
              </div>

              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
                {vehicle.rentalTypes.map((rentalType) => (
                  <div key={rentalType}>
                    <dt className="text-xs text-muted-foreground">
                      {rentalTypeLabels[rentalType]}
                    </dt>
                    <dd className="font-medium">
                      {formatUsd(priceFor(vehicle, rentalType))}{" "}
                      <span className="text-xs font-normal text-muted-foreground">
                        / {priceUnits[rentalType]}
                      </span>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 bg-muted/20 px-4 py-3 sm:px-5">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              {!vehicle.available ? (
                <span className="flex items-center gap-1.5 font-medium text-foreground">
                  <CalendarDaysIcon aria-hidden className="size-3.5 shrink-0" />
                  Currently unavailable
                  {vehicle.availableFrom
                    ? ` · Available from ${formatShortDate(vehicle.availableFrom)}`
                    : ""}
                </span>
              ) : null}
              <span className="flex items-center gap-1.5">
                <UsersIcon aria-hidden className="size-3.5 shrink-0" />
                {vehicle.seats} seats
              </span>
              <span className="flex items-center gap-1.5">
                <CogIcon aria-hidden className="size-3.5 shrink-0" />
                {transmissionLabels[vehicle.transmission]}
              </span>
              <span className="flex items-center gap-1.5">
                <FuelIcon aria-hidden className="size-3.5 shrink-0" />
                {fuelLabels[vehicle.fuel]}
              </span>
            </p>

            <ButtonLink
              href={`/vehicles/${vehicle.id}`}
              variant="outline"
              size="sm"
              className="h-9 px-3.5"
            >
              View details
              <span className="sr-only"> for {vehicle.name}</span>
            </ButtonLink>
          </div>
        </li>
      ))}
    </ul>
  )
}
