import type { ApiErrorBody } from './errors.ts'
import { XerobiApiError, XerobiNetworkError } from './errors.ts'

/** Production API origin used when `baseUrl` is not given. */
export const DEFAULT_BASE_URL = 'https://api.xerobi.com'

/** Timeout applied to JSON requests when `timeoutMs` is not given. */
export const DEFAULT_TIMEOUT_MS = 30_000

/**
 * Options accepted by every SDK function. All of them are optional.
 *
 * @example
 * ```ts
 * const options = { baseUrl: 'http://localhost:8787', timeoutMs: 5000 }
 * await health(options)
 * ```
 */
export interface RequestOptions {
  /** API origin. Defaults to {@link DEFAULT_BASE_URL}. */
  baseUrl?: string
  /** Custom `fetch`, for proxies, tests or extra runtimes. Defaults to `globalThis.fetch`. */
  fetch?: typeof globalThis.fetch
  /** Extra headers sent with the request. */
  headers?: HeadersInit
  /** Cancels the request. */
  signal?: AbortSignal
  /** Abort after this many milliseconds. `0` disables the timeout. */
  timeoutMs?: number
  /**
   * OAuth 2.0 access token, or a function that returns a fresh one.
   * Sent as `Authorization: Bearer`. Public services do not need it.
   */
  token?: string | (() => string | Promise<string>)
}

/**
 * Sends a request to a Xerobi API. Service packages are built on this;
 * use it directly to call an endpoint the SDK does not wrap yet.
 *
 * @param path - Path starting with `/`, for example `/speed/v1/ping`.
 * @param init - Standard `RequestInit`.
 * @param options - SDK options.
 * @returns The successful `Response`. Its body is unread.
 * @throws {@link XerobiApiError} on a non-2xx status.
 * @throws {@link XerobiNetworkError} if no response arrived.
 */
export async function request(
  path: string,
  init: RequestInit = {},
  options: RequestOptions = {},
): Promise<Response> {
  const { baseUrl = DEFAULT_BASE_URL, token, signal, timeoutMs = DEFAULT_TIMEOUT_MS } = options

  const headers = new Headers(init.headers)
  new Headers(options.headers).forEach((value, key) => {
    headers.set(key, value)
  })
  if (token) {
    headers.set('authorization', `Bearer ${typeof token === 'function' ? await token() : token}`)
  }

  const signals: AbortSignal[] = []
  if (signal) signals.push(signal)
  if (timeoutMs > 0) signals.push(AbortSignal.timeout(timeoutMs))

  const send = options.fetch ?? globalThis.fetch
  let response: Response
  try {
    response = await send(baseUrl.replace(/\/+$/, '') + path, {
      ...init,
      headers,
      signal: signals.length ? AbortSignal.any(signals) : null,
    })
  } catch (cause) {
    // A cancellation by the caller is not a network failure.
    if (signal?.aborted) throw cause
    throw new XerobiNetworkError(`Could not reach ${baseUrl}`, { cause })
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => undefined)) as
      | { error?: ApiErrorBody }
      | undefined
    throw new XerobiApiError(response.status, body?.error)
  }
  return response
}

/**
 * Same as {@link request}, then parses the JSON body.
 *
 * @typeParam T - Expected response shape. It is not validated at runtime.
 */
export async function requestJson<T>(
  path: string,
  init?: RequestInit,
  options?: RequestOptions,
): Promise<T> {
  const response = await request(path, init, options)
  return (await response.json()) as T
}
