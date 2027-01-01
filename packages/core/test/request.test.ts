import { describe, expect, it, vi } from 'vitest'

import { request, XerobiApiError, XerobiNetworkError } from '../src/index.ts'

const reply = (body: unknown, status = 200) =>
  vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }))

describe('request', () => {
  it('uses the production origin by default and sends no credentials', async () => {
    const fetch = reply({})
    await request('/x', {}, { fetch })
    const [url, init] = fetch.mock.calls[0] ?? []
    expect(url).toBe('https://api.xerobi.com/x')
    expect(new Headers(init?.headers).has('authorization')).toBe(false)
  })

  it('trims trailing slashes and adds headers and a token', async () => {
    const fetch = reply({})
    await request(
      '/x',
      {},
      { fetch, baseUrl: 'http://local//', headers: { 'x-a': '1' }, token: async () => 'abc' },
    )
    const [url, init] = fetch.mock.calls[0] ?? []
    expect(url).toBe('http://local/x')
    const headers = new Headers(init?.headers)
    expect(headers.get('authorization')).toBe('Bearer abc')
    expect(headers.get('x-a')).toBe('1')
  })

  it('turns an error body into XerobiApiError', async () => {
    const fetch = reply({ error: { code: 'nope', message: 'No', requestId: 'r1' } }, 400)
    const error = await request('/x', {}, { fetch }).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(XerobiApiError)
    expect(error).toMatchObject({ status: 400, code: 'nope', message: 'No', requestId: 'r1' })
  })

  it('copes with a non-JSON error body', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(
      async () => new Response('<html>', { status: 502 }),
    )
    await expect(request('/x', {}, { fetch })).rejects.toMatchObject({ status: 502 })
  })

  it('wraps network failures', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(async () => {
      throw new TypeError('offline')
    })
    await expect(request('/x', {}, { fetch })).rejects.toBeInstanceOf(XerobiNetworkError)
  })

  it('keeps the reason when the caller aborts', async () => {
    const signal = AbortSignal.abort(new Error('stop'))
    const fetch = vi.fn<typeof globalThis.fetch>(async (_url, init) => {
      throw init?.signal?.reason
    })
    await expect(request('/x', {}, { fetch, signal })).rejects.toThrow('stop')
  })
})
