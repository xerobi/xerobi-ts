import { describe, expect, it } from 'vitest'

import { getResult, runSpeedTest } from '../src/index.ts'
import { fakeApi, plan } from './fake-api.ts'

describe('runSpeedTest', () => {
  it('measures every phase and caps payloads at the server limits', async () => {
    const api = fakeApi(
      plan([
        { type: 'latency', numPackets: 3 },
        { type: 'download', bytes: 5000, count: 2 },
        { type: 'upload', bytes: 100, count: 2 },
      ]),
    )
    const phases: string[] = []
    const result = await runSpeedTest({
      fetch: api.fetch,
      onProgress: (p) => phases.push(p.phase),
    })

    expect(result.summary.download).toBe(5e7)
    expect(result.id).toBeUndefined()
    expect(result.samples.latency).toHaveLength(3)
    expect(result.samples.download?.[0]).toMatchObject({ bytes: 1000 })
    expect(result.samples.download?.[0]?.timings).toHaveLength(2)
    expect(result.samples.upload?.[0]?.timings[0]?.bps).toBeGreaterThan(0)
    expect(phases.at(-1)).toBe('analyze')
  })

  it('skips larger sizes once the link is saturated', async () => {
    const api = fakeApi(
      plan(
        [
          { type: 'download', bytes: 10, count: 1 },
          { type: 'download', bytes: 20, count: 1 },
        ],
        -1,
      ),
    )
    const { samples } = await runSpeedTest({ fetch: api.fetch })
    expect(samples.download?.map((b) => b.bytes)).toEqual([10])
  })

  it('stores the result when save is set', async () => {
    const api = fakeApi()
    const result = await runSpeedTest({ fetch: api.fetch, save: true, client: { platform: 'web' } })
    expect(result.id).toBe('ABC')
    expect(api.paths().at(-1)).toBe('/speed/v1/results')
    expect(api.posted[0]).toMatchObject({ client: { platform: 'web' } })
  })

  it('stops when aborted', async () => {
    const api = fakeApi()
    const signal = AbortSignal.abort()
    await expect(
      runSpeedTest({
        signal,
        fetch: async (url, init) => {
          init?.signal?.throwIfAborted()
          return api.fetch(url, init)
        },
      }),
    ).rejects.toMatchObject({ name: 'AbortError' })
  })
})

describe('getResult', () => {
  it('encodes the ID so it cannot change the path', async () => {
    const api = fakeApi()
    await getResult('../admin', { fetch: api.fetch }).catch(() => {})
    expect(api.paths()).toEqual(['/speed/v1/results/..%2Fadmin'])
  })
})
