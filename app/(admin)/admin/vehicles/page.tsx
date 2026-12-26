import type { Metadata } from "next"
import { ShieldCheckIcon } from "lucide-react"

import { AdminTable } from "@/components/admin/admin-table"
import { AdminToolbar } from "@/components/admin/admin-toolbar"
import { VehicleActionControl } from "@/components/admin/vehicle-action-control"
import { Badge } from "@/components/ui/badge"
import { getUsersByIds } from "@/lib/db/users"
import { getAllVehiclesForAdmin } from "@/lib/db/vehicles"
import { formatShortDate, formatUsd } from "@/lib/format"

export const metadata: Metadata = {
  title: "All vehicles",
}

type AdminVehiclesPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

function readParam(
  params: Record<string, string | string[] | undefined>,
  name: string
) {
  const value = params[name]
  return typeof value === "string" ? value : undefined
}

/** Availability filter options; the first entry is the `any` sentinel. */
const availabilityOptions = [
  { value: "any", label: "Any availability" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
]

/**
 * Admin vehicle management (M11 Stage 5). Reads run server-side behind
 * the `(admin)` layout gate; the only mutation is the Activate/Deactivate
 * control, which PATCHes the Stage 2 BFF → Stage 1 Express endpoint and
 * touches nothing but the listing's `available` flag. The owner column
 * shows joined display fields — the raw `ownerId` hex never reaches the
 * markup. Inspect panels are native `<details>`: zero client JS.
 */
export default async function AdminVehiclesPage({
  searchParams,
}: AdminVehiclesPageProps) {
  const params = await searchParams

  const query = (readParam(params, "q") ?? "").trim().slice(0, 80)
  const availabilityParam = readParam(params, "availability")
  const availability =
    availabilityParam === "active"
      ? true
      : availabilityParam === "inactive"
        ? false
        : undefined

  const vehicles = await getAllVehiclesForAdmin({
    q: query || undefined,
    availability,
  })

  const owners = await getUsersByIds([
    ...new Set(vehicles.map((vehicle) => vehicle.ownerId).filter(Boolean)),
  ])
  const ownerById = new Map(owners.map((owner) => [owner.id, owner]))

  const rows = vehicles.map((vehicle) => {
    const owner = vehicle.ownerId ? ownerById.get(vehicle.ownerId) : undefined

    return (
      <tr key={vehicle.id}>
        <td className="px-4 py-3">
          <span className="font-medium">{vehicle.name}</span>
          <span className="block text-xs text-muted-foreground">
            {vehicle.model} · {vehicle.year}
          </span>
        </td>
        <td className="px-4 py-3">
          {owner ? (
            <>
              <span className="block">{owner.name || "—"}</span>
              <span className="block text-xs text-muted-foreground">
                {owner.email}
              </span>
            </>
          ) : (
            <span className="text-muted-foreground">Unknown owner</span>
          )}
        </td>
        <td className="px-4 py-3 whitespace-nowrap">
          {formatUsd(vehicle.pricePerDay)}
          <span className="text-xs text-muted-foreground"> / day</span>
        </td>
        <td className="px-4 py-3">
          <Badge variant={vehicle.available ? "secondary" : "outline"}>
            {vehicle.available ? "Active" : "Inactive"}
          </Badge>
        </td>
        <td className="px-4 py-3">
          <details className="w-56">
            <summary className="cursor-pointer text-sm text-muted-foreground select-none">
              Inspect
            </summary>
            <div className="mt-2 space-y-1 rounded-xl border border-border/70 bg-muted/30 p-3 text-xs">
              <p className="text-pretty">{vehicle.description}</p>
              <dl className="grid grid-cols-2 gap-x-3 gap-y-1 pt-1">
                <dt className="text-muted-foreground">Category</dt>
                <dd className="text-right">{vehicle.category}</dd>
                <dt className="text-muted-foreground">Transmission</dt>
                <dd className="text-right">{vehicle.transmission}</dd>
                <dt className="text-muted-foreground">Fuel</dt>
                <dd className="text-right">{vehicle.fuel}</dd>
                <dt className="text-muted-foreground">Seats</dt>
                <dd className="text-right">{vehicle.seats}</dd>
                <dt className="text-muted-foreground">Location</dt>
                <dd className="text-right">{vehicle.location}</dd>
                <dt className="text-muted-foreground">Listed</dt>
                <dd className="text-right">
                  {vehicle.createdAt
                    ? formatShortDate(
                        vehicle.createdAt.toISOString().slice(0, 10)
                      )
                    : "—"}
                </dd>
              </dl>
            </div>
          </details>
        </td>
        <td className="px-4 py-3">
          <VehicleActionControl id={vehicle.id} available={vehicle.available} />
        </td>
      </tr>
    )
  })

  return (
    <div className="flex flex-col gap-8">
      <header>
        <p className="text-sm text-muted-foreground">Admin</p>
        <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          All vehicles
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-pretty text-muted-foreground sm:text-base">
          Every listing in the marketplace, with its owner and availability.
          Activate or deactivate listings here — bookings are never modified.
        </p>
      </header>

      <AdminToolbar
        basePath="/admin/vehicles"
        values={{
          q: query,
          availability:
            availability === true
              ? "active"
              : availability === false
                ? "inactive"
                : "any",
        }}
        search={{
          name: "q",
          label: "Search vehicles",
          placeholder: "Name, model or id",
        }}
        filters={[
          {
            name: "availability",
            label: "Availability",
            options: availabilityOptions,
          },
        ]}
      />

      <AdminTable
        label="All vehicles"
        headers={[
          "Vehicle",
          "Owner",
          "Price/day",
          "Availability",
          "Details",
          "Action",
        ]}
        rows={rows}
        empty={{
          icon: ShieldCheckIcon,
          title: "No vehicles match",
          description:
            "Try a different search term or clear the filters to see every listing.",
        }}
      />
    </div>
  )
}
