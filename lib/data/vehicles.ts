import type {
  Vehicle,
  VehicleCategory,
  VehicleFilters,
} from "@/lib/types/vehicle"

/**
 * Presentation helpers shared by server and client components. The listing
 * records themselves live in `lib/data/vehicle-catalog.ts` (the seed source)
 * and in MongoDB, served through `lib/db/vehicles.ts`.
 */
export const categoryLabels: Record<VehicleCategory, string> = {
  suv: "SUV",
  sedan: "Sedan",
  luxury: "Luxury",
  electric: "Electric",
  van: "Van",
  convertible: "Convertible",
}

export type VehicleCategoryInfo = {
  value: VehicleCategory
  label: string
  blurb: string
}

export const vehicleCategories: VehicleCategoryInfo[] = [
  { value: "suv", label: "SUV", blurb: "Room for the whole crew" },
  { value: "sedan", label: "Sedan", blurb: "Comfort for the daily drive" },
  { value: "luxury", label: "Luxury", blurb: "Arrive in something special" },
  { value: "electric", label: "Electric", blurb: "Quiet, clean, and quick" },
  { value: "van", label: "Van", blurb: "Space for gear and detours" },
  {
    value: "convertible",
    label: "Convertible",
    blurb: "Open-air weekend escapes",
  },
]

export function filterVehicles(
  list: Vehicle[],
  filters: VehicleFilters
): Vehicle[] {
  const query = filters.query?.trim().toLowerCase() ?? ""

  return list.filter((vehicle) => {
    if (
      filters.category &&
      filters.category !== "any" &&
      vehicle.category !== filters.category
    ) {
      return false
    }

    if (
      filters.location &&
      filters.location !== "any" &&
      vehicle.location !== filters.location
    ) {
      return false
    }

    if (
      typeof filters.maxPrice === "number" &&
      vehicle.pricePerDay > filters.maxPrice
    ) {
      return false
    }

    if (filters.availableOnly && !vehicle.available) {
      return false
    }

    if (query) {
      const haystack = [
        vehicle.name,
        vehicle.model,
        vehicle.location,
        categoryLabels[vehicle.category],
      ]
        .join(" ")
        .toLowerCase()

      if (!haystack.includes(query)) {
        return false
      }
    }

    return true
  })
}

/** Same-category listings first, then the rest, for the details page. */
export function getRelatedVehicles(
  list: Vehicle[],
  vehicle: Vehicle,
  limit = 3
): Vehicle[] {
  const sameCategory = list.filter(
    (item) => item.id !== vehicle.id && item.category === vehicle.category
  )
  const others = list.filter(
    (item) => item.id !== vehicle.id && item.category !== vehicle.category
  )

  return [...sameCategory, ...others].slice(0, limit)
}
