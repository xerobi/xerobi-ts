import { vi } from 'vitest'

import type { MeasurementStep, Samples } from '../src/index.ts'

export const plan = (measurements: MeasurementStep[], finishRequestDurationMs = 1000) => ({
  version: 1,
  measurements,
  loadedLatency: {
    download: true,
    upload: true,
    throttleMs: 1,
    maxPoints: 20,
    minRequestDurationMs: 0,
    pingIntervalMs: 1,
  },
  calculation: { finishRequestDurationMs },
  limits: { maxDownloadBytes: 1000, maxUploadBytes: 500 },
})

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

/** In-memory stand-in for the Speed Test API. */
export const fakeApi = (testPlan = plan([])) => {
  const posted: Samples[] = []
  const summary = { download: 5e7, upload: 1e7, latency: 12 }
  const fetch = vi.fn<typeof globalThis.fetch>(async (input, init) => {
    const url = new URL(String(input))
    const path = url.pathname.replace('/speed/v1', '')
    if (path === '/config') return json(testPlan)
    if (path === '/ping') return new Response(null, { status: 204 })
    if (path === '/download') {
      return new Response(new Uint8Array(Number(url.searchParams.get('bytes'))))
    }
    if (path === '/upload') {
      const body = init?.body as Uint8Array
      return json({ received: body.byteLength })
    }
    if (path === '/health') return json({ status: 'ok', version: '1', time: 'now' })
    if (path === '/meta') {
      return json({
        client: { ip: '1.1.1.1', asOrganization: 'Evil\u001b[2JNet', asn: 1 },
        server: { colo: 'DAC' },
      })
    }
    if (path === '/analyze' || path === '/results') {
      posted.push(JSON.parse(String(init?.body)) as Samples)
      const analysis = { summary, scores: {} }
      return json(path === '/results' ? { id: 'ABC', ...analysis } : analysis)
    }
    return json({ error: { message: 'Not found' } }, 404)
  })
  const paths = () => fetch.mock.calls.map(([url]) => new URL(String(url)).pathname)
  return { fetch, posted, paths }
}
