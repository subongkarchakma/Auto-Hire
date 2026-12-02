/**
 * Thin fetch wrapper for the Express backend.
 *
 * It handles the two things every API call needs — a fresh access token and
 * a typed failure — and leaves every decision (redirects, toasts, retry
 * prompts) to the caller. Nothing here navigates or mutates app state.
 *
 * Requires `NEXT_PUBLIC_API_BASE_URL` in `.env`.
 */

/** Base URL of the Express backend, e.g. `http://localhost:5000`. */
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL

/** Same-origin Better Auth endpoint that mints a JWT for the session. */
const TOKEN_ENDPOINT = "/api/auth/token"

/** Refresh the token this long before it actually expires. */
const TOKEN_SKEW_MS = 60_000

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
}

/** Cached JWT and the wall-clock time at which it must be replaced. */
let cachedToken: { value: string; expiresAt: number } | null = null

/**
 * Call the backend with `path` (relative to `NEXT_PUBLIC_API_BASE_URL`) and
 * a Bearer token attached.
 *
 * - 401 refreshes the token and retries the request exactly once, then
 *   throws {@link BackendAuthError}.
 * - 403 throws {@link BackendForbiddenError}.
 * - Every other non-2xx status throws {@link BackendError}, including the
 *   backend's 503 `auth_unavailable`, which is never retried here because
 *   the caller should treat it as "service unavailable", not "signed out".
 * - A 2xx response is returned untouched for the caller to parse.
 */
export async function backendFetch(
  path: string,
  options: BackendFetchOptions = {}
): Promise<Response> {
  const { headers, ...init } = options

  const send = (token: string): Promise<Response> =>
    fetch(resolveUrl(path), {
      ...init,
      headers: {
        ...headers,
        Authorization: `Bearer ${token}`,
      },
    })

  let response = await send(await getToken())

  if (response.status === 401) {
    // The token may have been revoked or expired early: start over once.
    cachedToken = null
    response = await send(await getToken())

    if (response.status === 401) {
      throw await toBackendError(response)
    }
  }

  if (!response.ok) {
    throw await toBackendError(response)
  }

  return response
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

/** Return the cached token, minting a new one when it is missing or stale. */
async function getToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now()) {
    return cachedToken.value
  }

  const token = await fetchToken()
  cachedToken = { value: token, expiresAt: readExpiry(token) - TOKEN_SKEW_MS }
  return token
}

/**
 * Mint a JWT for the current session. This is a same-origin request, so the
 * session cookie travels with it and no CORS preflight is involved.
 */
async function fetchToken(): Promise<string> {
  let response: Response
  try {
    response = await fetch(TOKEN_ENDPOINT, { credentials: "include" })
  } catch {
    throw new BackendError(
      "Could not reach the authentication service.",
      0,
      "token_unavailable"
    )
  }

  if (response.status === 401) {
    throw new BackendAuthError(
      "Your session has expired. Please sign in again.",
      401,
      "session_expired"
    )
  }
  if (!response.ok) {
    throw new BackendError(
      "Could not mint an access token.",
      response.status,
      "token_unavailable"
    )
  }

  const body = (await response.json().catch(() => null)) as {
    token?: unknown
  } | null
  if (typeof body?.token !== "string" || body.token === "") {
    throw new BackendError(
      "The authentication service returned an empty token.",
      response.status,
      "token_unavailable"
    )
  }

  return body.token
}

/**
 * Read `exp` from a token's payload without verifying it — this only decides
 * when to refresh, and the backend still verifies everything. An unreadable
 * payload simply means "do not cache".
 */
function readExpiry(token: string): number {
  const segment = token.split(".")[1]
  if (!segment) return 0

  try {
    const base64 = segment.replace(/-/g, "+").replace(/_/g, "/")
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4)
    const payload = JSON.parse(atob(padded)) as { exp?: unknown }
    if (typeof payload.exp === "number" && Number.isFinite(payload.exp)) {
      return payload.exp * 1000
    }
  } catch {
    // Falls through to "never cache".
  }

  return 0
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
