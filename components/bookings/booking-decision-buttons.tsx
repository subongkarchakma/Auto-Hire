"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"

type Decision = "approve" | "reject"

const successCopy: Record<Decision, { title: string; description: string }> = {
  approve: {
    title: "Booking approved",
    description: "These dates are held for the customer.",
  },
  reject: {
    title: "Booking rejected",
    description: "Those dates are available for booking again.",
  },
}

/**
 * Approve/reject a pending request through the BFF proxy. Ownership,
 * status, pickup day and availability are decided by the server — this
 * only renders the actions and reports the outcome. The pickup-day rule
 * is mirrored here (`canApprove`) the same way the customer list mirrors
 * the cancel rule, so the button only appears when the server would
 * accept it; the server stays the authority either way.
 */
export function BookingDecisionButtons({
  bookingId,
  canApprove,
}: {
  bookingId: string
  canApprove: boolean
}) {
  const router = useRouter()
  const [pending, setPending] = useState<Decision | null>(null)

  async function handleDecision(decision: Decision) {
    setPending(decision)
    try {
      const response = await fetch(
        `/api/bookings/${encodeURIComponent(bookingId)}/${decision}`,
        { method: "POST" }
      )
      const body = (await response.json().catch(() => null)) as {
        message?: string
      } | null

      if (!response.ok) {
        throw new Error(
          typeof body?.message === "string"
            ? body.message
            : `The booking could not be ${
                decision === "approve" ? "approved" : "rejected"
              }.`
        )
      }

      toast.success(successCopy[decision].title, {
        description: successCopy[decision].description,
      })
      router.refresh()
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "The decision could not be saved."
      )
    } finally {
      setPending(null)
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-xs text-pretty text-muted-foreground">
        {canApprove
          ? "Approving holds these dates; rejecting frees them for other customers."
          : "The pickup day has passed — this request can no longer be approved."}
      </p>
      <div className="flex flex-wrap gap-2">
        {canApprove ? (
          <Button
            type="button"
            variant="brand"
            size="sm"
            onClick={() => handleDecision("approve")}
            disabled={pending !== null}
          >
            {pending === "approve" ? "Approving…" : "Approve"}
          </Button>
        ) : null}
        <Button
          type="button"
          variant="destructive"
          size="sm"
          onClick={() => handleDecision("reject")}
          disabled={pending !== null}
        >
          {pending === "reject" ? "Rejecting…" : "Reject"}
        </Button>
      </div>
    </div>
  )
}
