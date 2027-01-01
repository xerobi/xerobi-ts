import type { RequestOptions } from '@xerobi/core'

import { analyze, config, createResult, download, ping, upload } from './endpoints.ts'
import type { Analysis, BandwidthBucket, CreateResult, Samples } from './types.ts'

/** Progress report emitted by {@link runSpeedTest}. */
export type Progress =
  | { phase: 'latency'; latencyMs: number }
  | { phase: 'download' | 'upload'; bytes: number; bps: number }
  | { phase: 'analyze' }

/** Options of {@link runSpeedTest}. */
export interface SpeedTestOptions extends RequestOptions {
  /** Called after every measured request. */
  onProgress?: (progress: Progress) => void
  /** Store the result and return a shareable `id`. Defaults to `false`. */
  save?: boolean
  /** Client information attached to a saved result. */
  client?: CreateResult['client']
}

/** Outcome of {@link runSpeedTest}. */
export interface SpeedTestResult extends Analysis {
  /** Shareable ID. Present only when `save` was set. */
  id?: string
  /** Raw samples collected on this machine. */
  samples: Samples
}

const timed = async (task: () => Promise<unknown>): Promise<number> => {
  const start = performance.now()
  await task()
  return performance.now() - start
}

/** Reads and discards a body chunk by chunk, so large payloads are never held in memory. */
const drain = async (response: Response): Promise<number> => {
  const reader = response.body?.getReader()
  if (!reader) return (await response.arrayBuffer()).byteLength
  let received = 0
  for (;;) {
    const chunk = await reader.read()
    if (chunk.done) return received
    received += chunk.value.byteLength
  }
}

/** Runs `transfer` while pinging every `everyMs`, to measure latency under load. */
const underLoad = async (
  transfer: () => Promise<unknown>,
  probe: (() => Promise<unknown>) | undefined,
  everyMs: number,
): Promise<{ durationMs: number; pings: number[] }> => {
  const pings: number[] = []
  let done = false
  let wake = (): void => {}
  const loop = async (): Promise<void> => {
    while (probe && !done) {
      await new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, everyMs)
        wake = () => {
          clearTimeout(timer)
          resolve()
        }
      })
      if (done) return
      // A failed ping only loses a sample; the transfer reports real failures.
      const elapsed = await timed(probe).catch(() => undefined)
      if (elapsed !== undefined && !done) pings.push(elapsed)
    }
  }
  const probing = loop()
  try {
    return { durationMs: await timed(transfer), pings }
  } finally {
    done = true
    wake()
    await probing
  }
}

/**
 * Runs the full speed test: latency, download, upload, then scoring.
 * Works with no arguments, in browsers, Node.js, Bun, Deno and edge runtimes.
 *
 * The plan comes from {@link config}, so every Xerobi client behaves the same.
 * Packet loss is not measured, because it needs WebRTC.
 *
 * A full run can transfer hundreds of megabytes on a fast connection.
 *
 * @example
 * ```ts
 * const { summary, scores, id } = await runSpeedTest({
 *   save: true,
 *   onProgress: (p) => console.log(p.phase),
 * })
 * ```
 *
 * @throws {@link XerobiApiError} or {@link XerobiNetworkError}. Aborting `signal` rejects with its reason.
 */
export async function runSpeedTest(options: SpeedTestOptions = {}): Promise<SpeedTestResult> {
  const { onProgress, save, client, ...http } = options
  const plan = await config(http)
  const { loadedLatency, calculation, limits } = plan
  const latency: number[] = []
  const buckets = {
    download: new Map<number, Required<BandwidthBucket>>(),
    upload: new Map<number, Required<BandwidthBucket>>(),
  }
  const saturated = new Set<string>()
  const probe = (): Promise<void> => ping(http)

  // Warm up the connection so the first sample does not include the TLS handshake.
  await probe()

  for (const step of plan.measurements) {
    if (step.type === 'packetLoss') continue
    if (step.type === 'latency') {
      for (let i = 0; i < step.numPackets && latency.length < 2000; i++) {
        const latencyMs = await timed(probe)
        latency.push(latencyMs)
        onProgress?.({ phase: 'latency', latencyMs })
      }
      continue
    }

    const direction = step.type
    const limit = direction === 'download' ? limits.maxDownloadBytes : limits.maxUploadBytes
    const bytes = Math.min(step.bytes, limit)
    if (saturated.has(direction) || bytes <= 0) continue

    const bucket = buckets[direction].get(bytes) ?? { bytes, timings: [], loadedLatency: [] }
    buckets[direction].set(bytes, bucket)
    const payload = direction === 'upload' ? new Uint8Array(bytes) : undefined
    let fastest = Number.POSITIVE_INFINITY

    for (let i = 0; i < step.count; i++) {
      let moved = 0
      const { durationMs, pings } = await underLoad(
        async () => {
          moved = payload
            ? (await upload(payload, http)).received
            : await drain(await download(bytes, http))
        },
        loadedLatency[direction] ? probe : undefined,
        loadedLatency.throttleMs,
      )
      const bps = (moved * 8000) / Math.max(durationMs, 1)
      fastest = Math.min(fastest, durationMs)
      if (bucket.timings.length < 100) bucket.timings.push({ bps, durationMs })
      if (durationMs >= loadedLatency.minRequestDurationMs) {
        bucket.loadedLatency.push(...pings)
        const excess = bucket.loadedLatency.length - Math.min(loadedLatency.maxPoints, 2000)
        if (excess > 0) bucket.loadedLatency.splice(0, excess)
      }
      onProgress?.({ phase: direction, bytes, bps })
    }

    // The link is saturated: larger payloads would only waste data.
    if (!step.bypassMinDuration && fastest > calculation.finishRequestDurationMs) {
      saturated.add(direction)
    }
  }

  const samples: Samples = {
    latency,
    download: [...buckets.download.values()].slice(-20),
    upload: [...buckets.upload.values()].slice(-20),
  }
  onProgress?.({ phase: 'analyze' })
  if (!save) return { ...(await analyze(samples, http)), samples }

  const stored = await createResult(client ? { ...samples, client } : samples, http)
  return { id: stored.id, summary: stored.summary, scores: stored.scores, samples }
}
