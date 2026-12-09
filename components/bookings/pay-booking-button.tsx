"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"

/**
 * Pays for a booking through the BFF proxy with the simulated outcome
 * Express derives from the booking's payment state. The request carries
 * no body — the browser cannot influence the result — and this component
 * only reports what came back: a declined attempt (HTTP 200, `failed`)
 * stays retryable, a settled one (`paid`) is terminal.
 */
export function PayBookingButton({
  bookingId,
  declined,
}: {
  bookingId: string
  declined: boolean
}) {
  const router = useRouter()
  const [pending, setPending] = useState(false)

  async function handlePay() {
    setPending(true)
    try {
      const response = await fetch(
        `/api/bookings/${encodeURIComponent(bookingId)}/pay`,
        { method: "POST" }
      )
      const body = (await response.json().catch(() => null)) as {
        booking?: { payment?: { status?: string } }
        message?: string
      } | null

      if (!response.ok) {
        throw new Error(
          typeof body?.message === "string"
            ? body.message
            : "The payment could not be processed."
        )
      }

      if (body?.booking?.payment?.status === "paid") {
        toast.success("Payment completed", {
          description: "Simulated payment — no real money moved.",
        })
      } else {
        toast.error("Payment declined", {
          description:
            "This simulated attempt was declined. Try again to complete it.",
        })
      }
      router.refresh()
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "The payment could not be processed."
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <Button
      type="button"
      variant="brand"
      size="sm"
      onClick={handlePay}
      disabled={pending}
    >
      {pending ? "Processing…" : declined ? "Retry payment" : "Pay now"}
    </Button>
  )
}
