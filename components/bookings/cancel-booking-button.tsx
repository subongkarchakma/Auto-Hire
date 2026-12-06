"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"

/**
 * Cancels a booking through the BFF proxy. Eligibility (ownership, status,
 * pickup day) is decided by the server — this only renders the action for
 * bookings the page determined to be cancellable and reports the outcome.
 */
export function CancelBookingButton({ bookingId }: { bookingId: string }) {
  const router = useRouter()
  const [pending, setPending] = useState(false)

  async function handleCancel() {
    setPending(true)
    try {
      const response = await fetch(
        `/api/bookings/${encodeURIComponent(bookingId)}/cancel`,
        { method: "POST" }
      )
      const body = (await response.json().catch(() => null)) as {
        message?: string
      } | null

      if (!response.ok) {
        throw new Error(
          typeof body?.message === "string"
            ? body.message
            : "The booking could not be cancelled."
        )
      }

      toast.success("Booking cancelled", {
        description: "Those dates are available for booking again.",
      })
      router.refresh()
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "The booking could not be cancelled."
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleCancel}
      disabled={pending}
    >
      {pending ? "Cancelling…" : "Cancel booking"}
    </Button>
  )
}
