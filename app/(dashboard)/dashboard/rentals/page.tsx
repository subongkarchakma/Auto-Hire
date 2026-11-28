import type { Metadata } from "next"
import { CalendarDaysIcon } from "lucide-react"

import { DashboardPlaceholder } from "@/components/dashboard/dashboard-placeholder"

export const metadata: Metadata = {
  title: "My rentals",
}

export default function MyRentalsPage() {
  return (
    <DashboardPlaceholder
      icon={CalendarDaysIcon}
      title="My rentals"
      description="Every booking you make will appear here with its dates, total and payment state."
      bullets={[
        "Vehicle and rental period",
        "Booking and payment status",
        "Total paid per rental",
        "Cancel an upcoming booking",
      ]}
    />
  )
}
