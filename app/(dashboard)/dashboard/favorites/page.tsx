import type { Metadata } from "next"
import { HeartIcon } from "lucide-react"

import { DashboardPlaceholder } from "@/components/dashboard/dashboard-placeholder"

export const metadata: Metadata = {
  title: "Favorites",
}

export default function FavoritesPage() {
  return (
    <DashboardPlaceholder
      icon={HeartIcon}
      title="Favorites"
      description="Vehicles you save while browsing will be collected here for a quick return."
      bullets={[
        "Open the full vehicle details",
        "Remove a saved vehicle",
        "Saved per account in MongoDB",
      ]}
    />
  )
}
