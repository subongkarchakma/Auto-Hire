import { backendErrorResponse, backendFetch } from "@/lib/backend-fetch"
import { getServerSession } from "@/lib/auth/session"

/**
 * `PATCH /api/admin/vehicles/[id]/availability` — browser-facing proxy to
 * the Express API. This handler only proves a session exists and forwards
 * the body; the admin role gate, the catalogue-id rule and the field
 * whitelist are all enforced by Express, which stays the single authority.
 * The JWT is minted inside `backendFetch` from the session cookie and
 * never leaves the server — browser JavaScript only ever sees the
 * `{ error, message }` / `{ vehicle }` envelopes relayed below.
 */
export async function PATCH(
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
    const response = await backendFetch(
      `/api/admin/vehicles/${encodeURIComponent(id)}/availability`,
      {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
        requestHeaders: request.headers,
      }
    )

    return Response.json(await response.json(), { status: response.status })
  } catch (error) {
    return backendErrorResponse(
      error,
      "PATCH /api/admin/vehicles/[id]/availability"
    )
  }
}
