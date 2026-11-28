import type { Metadata } from "next"
import { ShieldCheckIcon } from "lucide-react"

import { DashboardPlaceholder } from "@/components/dashboard/dashboard-placeholder"

export const metadata: Metadata = {
  title: "All vehicles",
}

export default function AdminVehiclesPage() {
  return (
    <DashboardPlaceholder
      icon={ShieldCheckIcon}
      title="All vehicles"
      description="Moderate the catalogue. Pending listings stay out of the public catalogue until they are approved."
      bullets={[
        "Approve or reject pending listings",
        "Record a reason when rejecting",
        "Update or delete any listing",
        "Filter by pending, approved or rejected",
      ]}
    />
  )
}
