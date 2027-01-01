import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { fakeApi, plan } from '../../speed/test/fake-api.ts'
import { createProgram } from '../src/index.ts'

const run = async (args: string[]) => {
  const api = fakeApi(plan([{ type: 'latency', numPackets: 1 }]))
  const output: string[] = []
  const program = createProgram({ fetch: api.fetch, write: (text) => output.push(text) })
  await program.parseAsync(args, { from: 'user' })
  return { api, output: output.join('\n') }
}

describe('xerobi speed', () => {
  it('runs the full test by default and prints JSON', async () => {
    const { output } = await run(['speed', '--json'])
    expect(JSON.parse(output).summary.latency).toBe(12)
  })

  it('prints a readable report and the ID with --save', async () => {
    const { output } = await run(['speed', 'test', '--save'])
    expect(output).toContain('50.0 Mbps')
    expect(output).toContain('ABC')
  })

  it('strips terminal escapes sent by the server', async () => {
    const { output } = await run(['speed', 'meta'])
    expect(output).not.toContain('\u001b[2J')
    expect(output).toContain('Evil[2JNet')
  })

  it.each([
    [['speed', 'health'], '/speed/v1/health'],
    [['speed', 'ping', '-n', '2'], '/speed/v1/ping'],
    [['speed', 'download', '10'], '/speed/v1/download'],
    [['speed', 'upload', '10'], '/speed/v1/upload'],
    [['speed', 'config'], '/speed/v1/config'],
  ])('%j calls %s', async (args, path) => {
    const { api } = await run(args)
    expect(api.paths()).toContain(path)
  })

  it.each(['analyze', 'save'])('%s reads samples from a file', async (command) => {
    const dir = await mkdtemp(join(tmpdir(), 'xerobi-'))
    const file = join(dir, 'samples.json')
    await writeFile(file, '{"latency":[1,2]}')
    const { api } = await run(['speed', command, file])
    expect(api.posted[0]).toEqual({ latency: [1, 2] })
  })

  it('honours --api-url', async () => {
    const { api } = await run(['--api-url', 'http://local', 'speed', 'health'])
    expect(api.fetch.mock.calls[0]?.[0]).toBe('http://local/speed/v1/health')
  })
})
