/**
 * Thin fetch wrapper for the Express backend, server-side only.
 *
 * It handles the two things every API call needs — a fresh access token and
 * a typed failure — and leaves every decision (redirects, toasts, retry
 * prompts) to the caller. Nothing here navigates or mutates app state.
 *
 * The JWT is minted here from the incoming browser request's session
 * cookie via `auth.api.getToken`, so it exists only inside Route Handlers
 * and never reaches browser code. Tokens are minted per call and never
 * cached: module scope is shared across requests, so a cached token would
 * leak one caller's credentials to another.
 *
 * Requires `NEXT_PUBLIC_API_BASE_URL` in `.env`.
 */
import "server-only"

import { auth } from "@/lib/auth"

/** Base URL of the Express backend, e.g. `http://localhost:5000`. */
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL

/**
 * A request that did not succeed.
 *
 * `status` is the backend's HTTP status, or `0` when the request never
 * reached it (misconfiguration or network failure). `code` is the machine
 * readable reason: the backend's `error` field when there is one.
 */
export class BackendError extends Error {
  readonly status: number
  readonly code: string

  constructor(message: string, status: number, code: string) {
    super(message)
    this.name = "BackendError"
    this.status = status
    this.code = code
  }
}

/** 401: no valid token. Signing in again is the caller's decision to make. */
export class BackendAuthError extends BackendError {
  constructor(message: string, status = 401, code = "invalid_token") {
    super(message, status, code)
    this.name = "BackendAuthError"
  }
}

/** 403: authenticated, but the role is not allowed. Never retried. */
export class BackendForbiddenError extends BackendError {
  constructor(message: string, status = 403, code = "forbidden_role") {
    super(message, status, code)
    this.name = "BackendForbiddenError"
  }
}

export type BackendFetchOptions = Omit<RequestInit, "headers"> & {
  headers?: Record<string, string>
  /**
   * Headers of the incoming browser request. The session cookie travels in
   * them; the JWT is minted from them here, on the server, and attached to
   * the outgoing request as `Authorization: Bearer <jwt>`.
   */
  requestHeaders: Headers
}

/**
 * Call the backend with `path` (relative to `NEXT_PUBLIC_API_BASE_URL`) and
 * a freshly minted Bearer token attached.
 *
 * - 403 throws {@link BackendForbiddenError}.
 * - Every other non-2xx status throws {@link BackendError}, including the
 *   backend's 503 `auth_unavailable`, which is never retried here because
 *   the caller should treat it as "service unavailable", not "signed out".
 * - A 2xx response is returned untouched for the caller to parse.
 */
export async function backendFetch(
  path: string,
  options: BackendFetchOptions
): Promise<Response> {
  const { headers, requestHeaders, ...init } = options

  const response = await fetch(resolveUrl(path), {
    ...init,
    headers: {
      ...headers,
      Authorization: `Bearer ${await mintToken(requestHeaders)}`,
    },
  })

  if (!response.ok) {
    throw await toBackendError(response)
  }

  return response
}

/**
 * Relay a failure from {@link backendFetch} as the backend's own
 * `{ error, message }` envelope, preserving its status. Anything that is
 * not a `BackendError` never reached the backend and is logged here.
 */
export function backendErrorResponse(
  error: unknown,
  context: string
): Response {
  if (error instanceof BackendError) {
    return Response.json(
      { error: error.code, message: error.message },
      { status: error.status >= 400 ? error.status : 500 }
    )
  }

  console.error(`[api] ${context}:`, error)
  return Response.json(
    {
      error: "internal_error",
      message: "Something went wrong. Please try again.",
    },
    { status: 500 }
  )
}

/** Join a request path onto the configured backend base URL. */
function resolveUrl(path: string): string {
  if (!API_BASE_URL) {
    throw new BackendError(
      "NEXT_PUBLIC_API_BASE_URL is not configured.",
      0,
      "config_error"
    )
  }
  if (/^https?:\/\//i.test(path)) return path

  const base = API_BASE_URL.replace(/\/+$/, "")
  return `${base}${path.startsWith("/") ? path : `/${path}`}`
}

/**
 * Mint a JWT for the caller's session, server-side. A missing or expired
 * session surfaces as a 401-typed error, matching how the backend reports
 * its own `invalid_token`.
 */
async function mintToken(requestHeaders: Headers): Promise<string> {
  let token: string | null = null

  try {
    token = (await auth.api.getToken({ headers: requestHeaders })).token
  } catch {
    // The session middleware rejects a missing/expired session with a 401;
    // treated as "signed out" below rather than an outage.
    token = null
  }

  if (typeof token !== "string" || token === "") {
    throw new BackendAuthError(
      "Your session has expired. Please sign in again.",
      401,
      "session_expired"
    )
  }

  return token
}

/** Turn a failed response into the typed error the caller can catch. */
async function toBackendError(response: Response): Promise<BackendError> {
  const fallback = {
    message: `The backend responded with status ${response.status}.`,
    code: `http_${response.status}`,
  }

  let body: Record<string, unknown> | null = null
  try {
    body = (await response.json()) as Record<string, unknown>
  } catch {
    body = null
  }

  const message =
    typeof body?.message === "string" ? body.message : fallback.message
  const code = typeof body?.error === "string" ? body.error : fallback.code

  if (response.status === 401) return new BackendAuthError(message, 401, code)
  if (response.status === 403) {
    return new BackendForbiddenError(message, 403, code)
  }
  return new BackendError(message, response.status, code)
}
