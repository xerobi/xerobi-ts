/**
 * Release `xerobi`.
 *
 *   bun run publish <patch|minor|major|current|x.y.z> [--tag beta] [--dry-run] [--local]
 *
 * By default this bumps the version, commits, tags and pushes. GitHub Actions then
 * publishes to npm with trusted publishing and creates the GitHub release.
 * `--local` publishes to npm from this machine, which the very first release needs.
 */
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseArgs } from 'node:util'

import { distTag, nextVersion } from './lib/version.ts'

const root = join(import.meta.dirname, '..')
const manifest = join(root, 'packages/xerobi/package.json')

const run = (command: string, args: string[], cwd = root): void => {
  execFileSync(command, args, { cwd, stdio: 'inherit' })
}
const read = (command: string, args: string[]): string =>
  execFileSync(command, args, { cwd: root, encoding: 'utf8' }).trim()

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    tag: { type: 'string' },
    'dry-run': { type: 'boolean', default: false },
    local: { type: 'boolean', default: false },
  },
})
const [bump] = positionals
if (!bump) {
  console.error(
    'Usage: bun run publish <patch|minor|major|current|x.y.z> [--tag beta] [--dry-run] [--local]',
  )
  process.exit(1)
}
const dryRun = values['dry-run']

const pkg = JSON.parse(readFileSync(manifest, 'utf8'))
const version = nextVersion(pkg.version, bump, values.tag)
const gitTag = `v${version}`
console.log(`\nReleasing xerobi ${pkg.version} -> ${version} (npm tag: ${distTag(version)})\n`)

const problems: string[] = []
if (read('git', ['status', '--porcelain']))
  problems.push('The working tree has uncommitted changes.')
if (read('git', ['branch', '--show-current']) !== 'main') problems.push('You are not on main.')
if (read('git', ['tag', '--list', gitTag])) problems.push(`Tag ${gitTag} already exists.`)
if (problems.length) {
  console.error(problems.join('\n'))
  if (!dryRun) process.exit(1)
  console.error('(dry run: continuing)\n')
}

for (const script of ['check', 'typecheck', 'build', 'test', 'docs:build']) {
  run('bun', ['run', script])
}

if (dryRun) {
  run('bun', ['pm', 'pack', '--dry-run'], join(root, 'packages/xerobi'))
  console.log(`\nDry run complete. Nothing was changed. A real run would release ${gitTag}.`)
  process.exit(0)
}

if (version !== pkg.version) {
  pkg.version = version
  writeFileSync(manifest, `${JSON.stringify(pkg, null, 2)}\n`)
  run('bun', ['install', '--lockfile-only'])
  run('bun', ['run', 'build'])
  run('git', ['add', manifest, 'bun.lock'])
  run('git', ['commit', '-m', `chore(release): ${gitTag}`])
}

if (values.local) {
  const out = mkdtempSync(join(tmpdir(), 'xerobi-release-'))
  run('bun', ['pm', 'pack', '--destination', out], join(root, 'packages/xerobi'))
  // Run npm outside the repo: the root `devEngines` only allows bun.
  run(
    'npm',
    [
      'publish',
      join(out, `xerobi-${version}.tgz`),
      '--access',
      'public',
      '--tag',
      distTag(version),
    ],
    out,
  )
}

run('git', ['tag', '-a', gitTag, '-m', gitTag])
run('git', ['push', '--atomic', 'origin', 'main', gitTag])
console.log(`\nPushed ${gitTag}. Follow the release at https://github.com/xerobi/xerobi-ts/actions`)
