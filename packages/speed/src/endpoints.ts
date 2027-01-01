import type { RequestOptions } from '@xerobi/core'
import { request, requestJson } from '@xerobi/core'

import type {
  Analysis,
  CreateResult,
  Health,
  Meta,
  Samples,
  StoredResult,
  TestConfig,
  TurnCredentials,
  UploadResult,
} from './types.ts'

const BASE = '/speed/v1'
const NO_STORE: RequestInit = { cache: 'no-store' }

const post = (body: unknown): RequestInit => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

/** Checks that the service is alive. `GET /speed/v1/health` */
export function health(options?: RequestOptions): Promise<Health> {
  return requestJson(`${BASE}/health`, NO_STORE, options)
}

/** Returns your network details and the data center serving you. `GET /speed/v1/meta` */
export function meta(options?: RequestOptions): Promise<Meta> {
  return requestJson(`${BASE}/meta`, NO_STORE, options)
}

/** Returns the recommended test plan. `GET /speed/v1/config` */
export function config(options?: RequestOptions): Promise<TestConfig> {
  return requestJson(`${BASE}/config`, NO_STORE, options)
}

/** Returns TURN credentials for a packet loss test. `GET /speed/v1/turn-credentials` */
export function turnCredentials(options?: RequestOptions): Promise<TurnCredentials> {
  return requestJson(`${BASE}/turn-credentials`, NO_STORE, options)
}

/** Latency probe. Time the call to get the round trip. `GET /speed/v1/ping` */
export async function ping(options?: RequestOptions): Promise<void> {
  await request(`${BASE}/ping`, NO_STORE, options)
}

/**
 * Requests a payload of `bytes` zero bytes. `GET /speed/v1/download`
 *
 * No timeout applies unless you set `timeoutMs`.
 *
 * @returns The raw `Response`, so you can stream and time the body yourself.
 */
export function download(bytes: number, options?: RequestOptions): Promise<Response> {
  return request(`${BASE}/download?bytes=${bytes}`, NO_STORE, { timeoutMs: 0, ...options })
}

/**
 * Uploads a payload which the server discards. `POST /speed/v1/upload`
 *
 * No timeout applies unless you set `timeoutMs`.
 */
export function upload(
  body: Blob | ArrayBuffer | Uint8Array<ArrayBuffer> | string,
  options?: RequestOptions,
): Promise<UploadResult> {
  return requestJson(`${BASE}/upload`, { method: 'POST', body }, { timeoutMs: 0, ...options })
}

/** Turns raw samples into a summary and quality scores. Stores nothing. `POST /speed/v1/analyze` */
export function analyze(samples: Samples, options?: RequestOptions): Promise<Analysis> {
  return requestJson(`${BASE}/analyze`, post(samples), options)
}

/** Analyzes samples, stores the outcome and returns a shareable ID. `POST /speed/v1/results` */
export function createResult(data: CreateResult, options?: RequestOptions): Promise<StoredResult> {
  return requestJson(`${BASE}/results`, post(data), options)
}

/** Fetches a stored result. Unknown or expired IDs throw with status 404. `GET /speed/v1/results/{id}` */
export function getResult(id: string, options?: RequestOptions): Promise<StoredResult> {
  return requestJson(`${BASE}/results/${encodeURIComponent(id)}`, {}, options)
}
