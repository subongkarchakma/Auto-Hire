"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"

/**
 * Activate/Deactivate a listing through the Stage 2 BFF proxy, which
 * forwards to the Express availability endpoint — the single authority:
 * it re-reads the admin role, validates the catalogue slug and whitelists
 * exactly `available` + `updatedAt`, so no booking can ever be touched
 * from here. The browser sends only a same-origin path and the boolean;
 * the JWT is minted server-side inside `backendFetch` and never reaches
 * this component.
 */
export function VehicleActionControl({
  id,
  available,
}: {
  id: string
  available: boolean
}) {
  const router = useRouter()
  const [pending, setPending] = useState(false)

  async function handleToggle() {
    setPending(true)
    try {
      const response = await fetch(
        `/api/admin/vehicles/${encodeURIComponent(id)}/availability`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ available: !available }),
        }
      )
      const body = (await response.json().catch(() => null)) as {
        vehicle?: { available?: boolean }
        message?: string
      } | null

      if (!response.ok) {
        throw new Error(
          typeof body?.message === "string"
            ? body.message
            : "The availability could not be updated."
        )
      }

      if (body?.vehicle?.available === !available) {
        toast.success(available ? "Vehicle deactivated" : "Vehicle activated", {
          description: available
            ? "New bookings and approvals are blocked until it is reactivated."
            : "Bookings can be created and approved again.",
        })
      } else {
        toast.error("The availability could not be updated.")
      }
      router.refresh()
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "The availability could not be updated."
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <Button
      type="button"
      variant={available ? "outline" : "brand"}
      size="sm"
      onClick={handleToggle}
      disabled={pending}
    >
      {pending ? "Saving…" : available ? "Deactivate" : "Activate"}
    </Button>
  )
}
