import { backendErrorResponse, backendFetch } from "@/lib/backend-fetch"
import { getServerSession } from "@/lib/auth/session"

/**
 * `POST /api/bookings/[id]/pay` — browser-facing proxy to the Express
 * API. Express derives the simulated outcome from the booking's payment
 * state in the database; this handler only authenticates and relays.
 * The request body is never read or forwarded — the browser has no
 * channel to influence the result — and the JWT is minted inside
 * `backendFetch` from the session cookie, never leaving the server.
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
      `/api/bookings/${encodeURIComponent(id)}/pay`,
      { method: "POST", requestHeaders: request.headers }
    )

    return Response.json(await response.json(), { status: response.status })
  } catch (error) {
    return backendErrorResponse(error, "POST /api/bookings/[id]/pay")
  }
}
