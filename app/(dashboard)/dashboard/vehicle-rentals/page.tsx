import type { Metadata } from "next"
import { ClipboardListIcon } from "lucide-react"

import { DashboardPlaceholder } from "@/components/dashboard/dashboard-placeholder"
import { requireRole } from "@/lib/auth/session"

export const metadata: Metadata = {
  title: "Vehicle rentals",
}

export default async function VehicleRentalsPage() {
  await requireRole(["owner"], "/dashboard/vehicle-rentals")

  return (
    <DashboardPlaceholder
      icon={ClipboardListIcon}
      title="Vehicle rentals"
      description="Booking requests for the vehicles you own will be listed here once the booking flow lands."
      bullets={[
        "Approve or decline requests",
        "Customer and rental period",
        "Earnings per completed rental",
        "Only rentals for your own vehicles",
      ]}
    />
  )
}
