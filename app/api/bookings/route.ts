import { backendErrorResponse, backendFetch } from "@/lib/backend-fetch"
import { getServerSession } from "@/lib/auth/session"

/**
 * `POST /api/bookings` — browser-facing proxy to the Express API.
 *
 * The handler only proves there is a session and forwards the body; every
 * rule (role, ownership, dates, price, availability) is enforced by
 * Express, which stays the single authority. The JWT is minted inside
 * `backendFetch` from the session cookie and never leaves the server.
 */
export async function POST(request: Request) {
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

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json(
      { error: "invalid_body", message: "A JSON object body is required." },
      { status: 400 }
    )
  }

  try {
    const response = await backendFetch("/api/bookings", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      requestHeaders: request.headers,
    })

    return Response.json(await response.json(), { status: response.status })
  } catch (error) {
    return backendErrorResponse(error, "POST /api/bookings")
  }
}
