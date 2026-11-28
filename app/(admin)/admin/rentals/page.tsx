import type { Metadata } from "next"
import { ReceiptTextIcon } from "lucide-react"

import { DashboardPlaceholder } from "@/components/dashboard/dashboard-placeholder"

export const metadata: Metadata = {
  title: "All rentals",
}

export default function AdminRentalsPage() {
  return (
    <DashboardPlaceholder
      icon={ReceiptTextIcon}
      title="All rentals"
      description="A marketplace-wide view of bookings, payment state and the vehicle involved."
      bullets={[
        "Every rental with its status",
        "Payment state per booking",
        "Customer and owner details",
        "Filter by rental state",
      ]}
    />
  )
}
