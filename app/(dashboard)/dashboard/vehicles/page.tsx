import type { Metadata } from "next"
import { CarFrontIcon } from "lucide-react"

import { ButtonLink } from "@/components/shared/button-link"
import { EmptyState } from "@/components/shared/empty-state"
import { OwnerVehicleList } from "@/components/vehicles/owner-vehicle-list"
import { requireRole } from "@/lib/auth/session"
import { getVehiclesForOwner } from "@/lib/db/vehicles"

export const metadata: Metadata = {
  title: "My vehicles",
}

/**
 * Owner-only listing of this account's vehicles. `requireRole(["owner"])` is
 * the authoritative gate — customers land on `/forbidden` — and the query
 * itself only asks MongoDB for listings whose `ownerId` matches the
 * signed-in owner (written by `npm run db:link-owner`), so nothing is
 * fetched-and-filtered client-side. Availability never hides a row: an
 * unavailable vehicle stays listed with its status. Read-only, like the
 * other dashboard reads — Express is not involved in display.
 */
export default async function MyVehiclesPage() {
  const session = await requireRole(["owner"], "/dashboard/vehicles")

  const vehicles = await getVehiclesForOwner(session.user.id)

  return (
    <div className="flex flex-col gap-8">
      <header>
        <p className="text-sm text-muted-foreground">Hosting</p>
        <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          My vehicles
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-pretty text-muted-foreground sm:text-base">
          Every listing you publish, with its rates, location and availability.
          Unavailable vehicles stay here too, so you always see when they
          return.
        </p>
        {vehicles.length > 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">
            <span aria-live="polite" className="font-medium text-foreground">
              {vehicles.length === 1
                ? "1 vehicle"
                : `${vehicles.length} vehicles`}
            </span>{" "}
            listed
          </p>
        ) : null}
      </header>

      {vehicles.length === 0 ? (
        <EmptyState
          icon={CarFrontIcon}
          title="No vehicles yet"
          description="Listings you publish will appear here with their rates and availability."
        >
          <ButtonLink href="/vehicles" variant="brand">
            Browse the public catalogue
          </ButtonLink>
        </EmptyState>
      ) : (
        <OwnerVehicleList vehicles={vehicles} />
      )}
    </div>
  )
}
