import { readFile } from 'node:fs/promises'
import { text as readStream } from 'node:stream/consumers'

import { spinner } from '@clack/prompts'
import type { RequestOptions } from '@xerobi/core'
import * as speed from '@xerobi/speed'
import { Command, InvalidArgumentError, Option } from 'commander'

import { bitrate, clean, millis, report, table } from './format.ts'

/** Settings of {@link createProgram}. */
export interface ProgramOptions {
  /** Version printed by `--version`. */
  version?: string
  /** Receives command output. Defaults to stdout. */
  write?: (text: string) => void
  /** Custom `fetch`, used by tests. */
  fetch?: typeof globalThis.fetch
}

interface GlobalFlags {
  apiUrl?: string
  timeout?: number
  json?: boolean
}

const integer = (value: string): number => {
  const parsed = Number(value)
  if (!Number.isSafeInteger(parsed) || parsed < 0) {
    throw new InvalidArgumentError('Expected a whole number, 0 or more.')
  }
  return parsed
}

/** Reads JSON from a file, or from stdin when `file` is `-`. */
const readJson = async <T>(file: string): Promise<T> =>
  JSON.parse(file === '-' ? await readStream(process.stdin) : await readFile(file, 'utf8')) as T

/**
 * Builds the `xerobi` command tree.
 *
 * @example
 * ```ts
 * await createProgram({ version: '1.0.0' }).parseAsync(process.argv)
 * ```
 */
export function createProgram(settings: ProgramOptions = {}): Command {
  const write = settings.write ?? ((text: string) => void process.stdout.write(`${text}\n`))

  const program = new Command('xerobi')
    .description('Xerobi services from your terminal')
    .version(settings.version ?? '0.0.0')
    .addOption(new Option('--api-url <url>', 'API origin').env('XEROBI_API_URL'))
    .option('--timeout <ms>', 'request timeout in milliseconds', integer)
    .option('--json', 'print machine-readable JSON')
    .showHelpAfterError()

  const flags = (): GlobalFlags => program.opts<GlobalFlags>()

  const http = (): RequestOptions => {
    const { apiUrl, timeout } = flags()
    return {
      ...(apiUrl ? { baseUrl: apiUrl } : {}),
      ...(timeout === undefined ? {} : { timeoutMs: timeout }),
      ...(settings.fetch ? { fetch: settings.fetch } : {}),
    }
  }

  const print = <T>(data: T, human: (data: T) => string): void => {
    write(flags().json ? JSON.stringify(data, null, 2) : human(data))
  }

  const group = program.command('speed').description('Internet speed test (free, no login)')

  group
    .command('test', { isDefault: true })
    .description('run the full speed test')
    .option('-s, --save', 'store the result and print a shareable ID')
    .action(async ({ save }: { save?: boolean }) => {
      const live = !flags().json && process.stdout.isTTY ? spinner() : undefined
      live?.start('Connecting')
      try {
        const result = await speed.runSpeedTest({
          ...http(),
          save: save ?? false,
          client: { platform: 'api', appVersion: (settings.version ?? '0.0.0').slice(0, 32) },
          onProgress: (p) => {
            if (p.phase === 'latency') live?.message(`Latency ${millis(p.latencyMs)}`)
            else if (p.phase === 'analyze') live?.message('Scoring')
            else {
              const label = p.phase === 'download' ? 'Download' : 'Upload'
              live?.message(`${label} ${bitrate(p.bps)}`)
            }
          },
        })
        live?.stop('Done')
        print(result, (r) => report(r, r.id))
      } catch (error) {
        live?.error('Failed')
        throw error
      }
    })

  group
    .command('health')
    .description('check that the service is up')
    .action(async () => {
      print(await speed.health(http()), (h) =>
        table([
          ['Status', clean(h.status)],
          ['Version', clean(h.version)],
          ['Time', clean(h.time)],
        ]),
      )
    })

  group
    .command('meta')
    .description('show your connection and the server you reach')
    .action(async () => {
      print(await speed.meta(http()), ({ client, server }) =>
        table([
          ['IP', clean(client.ip)],
          ['Network', `${clean(client.asOrganization)} (AS${clean(client.asn)})`],
          ['Location', `${clean(client.city)}, ${clean(client.country)}`],
          ['Server', `${clean(server.colo)} ${clean(server.city)}`],
        ]),
      )
    })

  group
    .command('config')
    .description('show the recommended test plan')
    .action(async () => {
      print(await speed.config(http()), (c) => JSON.stringify(c, null, 2))
    })

  group
    .command('turn')
    .description('get short-lived TURN credentials')
    .action(async () => {
      print(await speed.turnCredentials(http()), (c) => JSON.stringify(c, null, 2))
    })

  group
    .command('ping')
    .description('measure latency')
    .option('-n, --count <n>', 'number of pings', integer, 5)
    .action(async ({ count }: { count: number }) => {
      const samples: number[] = []
      for (let i = 0; i < count; i++) {
        const start = performance.now()
        await speed.ping(http())
        samples.push(performance.now() - start)
      }
      print({ samples }, () => samples.map(millis).join('\n'))
    })

  group
    .command('download')
    .description('time one download')
    .argument('<bytes>', 'payload size', integer)
    .action(async (bytes: number) => {
      const start = performance.now()
      const received = (await (await speed.download(bytes, http())).arrayBuffer()).byteLength
      const durationMs = performance.now() - start
      const bps = (received * 8000) / durationMs
      print({ bytes: received, durationMs, bps }, () => `${bitrate(bps)} in ${millis(durationMs)}`)
    })

  group
    .command('upload')
    .description('time one upload')
    .argument('<bytes>', 'payload size', integer)
    .action(async (bytes: number) => {
      const start = performance.now()
      const { received } = await speed.upload(new Uint8Array(bytes), http())
      const durationMs = performance.now() - start
      const bps = (received * 8000) / durationMs
      print({ bytes: received, durationMs, bps }, () => `${bitrate(bps)} in ${millis(durationMs)}`)
    })

  group
    .command('analyze')
    .description('score raw samples without storing them')
    .argument('<file>', 'JSON file, or - for stdin')
    .action(async (file: string) => {
      print(await speed.analyze(await readJson<speed.Samples>(file), http()), (a) => report(a))
    })

  group
    .command('save')
    .description('score raw samples and store the result')
    .argument('<file>', 'JSON file, or - for stdin')
    .action(async (file: string) => {
      const data = await readJson<speed.CreateResult>(file)
      print(await speed.createResult(data, http()), (r) => report(r, r.id))
    })

  group
    .command('result')
    .description('show a stored result')
    .argument('<id>', 'result ID')
    .action(async (id: string) => {
      print(await speed.getResult(id, http()), (r) => report(r, r.id))
    })

  return program
}
