import type { Metadata } from "next"
import { CarFrontIcon } from "lucide-react"

import { DashboardPlaceholder } from "@/components/dashboard/dashboard-placeholder"
import { requireRole } from "@/lib/auth/session"

export const metadata: Metadata = {
  title: "My vehicles",
}

export default async function MyVehiclesPage() {
  await requireRole(["owner"], "/dashboard/vehicles")

  return (
    <DashboardPlaceholder
      icon={CarFrontIcon}
      title="My vehicles"
      description="Listings you publish live here. New and edited listings wait for admin approval before they appear publicly."
      bullets={[
        "Add a vehicle with photos and terms",
        "Update or delete your own listings",
        "Follow pending, approved and rejected states",
        "See the public listing for approved vehicles",
      ]}
    />
  )
}
