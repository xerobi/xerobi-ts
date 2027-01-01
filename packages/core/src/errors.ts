/**
 * Base class of every error thrown by the SDK. Catch it to handle any Xerobi failure.
 *
 * @example
 * ```ts
 * try {
 *   await health()
 * } catch (error) {
 *   if (error instanceof XerobiError) console.error(error.message)
 * }
 * ```
 */
export class XerobiError extends Error {
  override name: string = 'XerobiError'
}

/** The request never got a response: offline, DNS failure, CORS or timeout. */
export class XerobiNetworkError extends XerobiError {
  override name: string = 'XerobiNetworkError'
}

/** Error body returned by Xerobi APIs. */
export interface ApiErrorBody {
  /** Machine-readable code, for example `bytes_exceeds_limit`. */
  code?: string
  /** Human-readable description. */
  message?: string
  /** Server request ID. Include it in bug reports. */
  requestId?: string
  /** Extra structured information. */
  details?: unknown
}

/** The server answered with a non-2xx status. */
export class XerobiApiError extends XerobiError {
  override name: string = 'XerobiApiError'
  /** HTTP status code. */
  readonly status: number
  /** Machine-readable error code, if the server sent one. */
  readonly code: string | undefined
  /** Server request ID, if the server sent one. */
  readonly requestId: string | undefined
  /** Extra structured information sent by the server. */
  readonly details: unknown

  /**
   * @param status - HTTP status code.
   * @param body - Parsed error payload. May be empty.
   */
  constructor(status: number, body: ApiErrorBody = {}) {
    super(body.message ?? `Xerobi API request failed with HTTP ${status}`)
    this.status = status
    this.code = body.code
    this.requestId = body.requestId
    this.details = body.details
  }
}
