#!/usr/bin/env node
import { createProgram, runMenu } from '@xerobi/cli'
import pc from 'picocolors'

import { version } from '../package.json' with { type: 'json' }

try {
  let args: string[] | undefined = process.argv.slice(2)
  if (args.length === 0 && process.stdin.isTTY && process.stdout.isTTY) args = await runMenu()
  if (args) await createProgram({ version }).parseAsync(args, { from: 'user' })
} catch (error) {
  const message = error instanceof Error ? error.message : String(error)
  process.stderr.write(`${pc.red('error')} ${message.replace(/\p{Cc}/gu, ' ')}\n`)
  process.exitCode = 1
}
