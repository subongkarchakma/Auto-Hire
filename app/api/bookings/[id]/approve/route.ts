import { backendErrorResponse, backendFetch } from "@/lib/backend-fetch"
import { getServerSession } from "@/lib/auth/session"

/**
 * `POST /api/bookings/[id]/approve` — browser-facing proxy to the Express
 * API. Express decides eligibility (owner role, ownership, pending status,
 * pickup day, availability) against the database; this handler only
 * authenticates and relays. The JWT is minted inside `backendFetch` from
 * the session cookie and never leaves the server.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  const session = await getServerSession(request.headers)

  if (session.status !== "authenticated") {
    return Response.json(
      session.status === "unauthenticated"
        ? { error: "unauthenticated", message: "Sign in to continue." }
        : {
            error: "auth_unavailable",
            message: "The sign-in service is unavailable. Try again later.",
          },
      { status: session.status === "unauthenticated" ? 401 : 503 }
    )
  }

  try {
    const response = await backendFetch(
      `/api/bookings/${encodeURIComponent(id)}/approve`,
      { method: "POST", requestHeaders: request.headers }
    )

    return Response.json(await response.json(), { status: response.status })
  } catch (error) {
    return backendErrorResponse(error, "POST /api/bookings/[id]/approve")
  }
}
