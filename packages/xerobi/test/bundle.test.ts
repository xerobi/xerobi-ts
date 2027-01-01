import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { cp, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

import { build } from 'esbuild'
import { rolldown } from 'rolldown'
import { beforeAll, describe, expect, it } from 'vitest'

const root = join(import.meta.dirname, '..')

/** Bundles a snippet against the built package, as an app bundler would. */
const bundle = async (code: string) => {
  const result = await build({
    stdin: { contents: code, resolveDir: root },
    bundle: true,
    minify: true,
    format: 'esm',
    write: false,
    // Ignore the repo's tsconfig paths, so this resolves `dist` like a real app.
    tsconfigRaw: {},
  })
  const text = result.outputFiles[0]?.text ?? ''
  return { text, gzip: gzipSync(text).length }
}

describe('tree shaking (run `bun run build` first)', () => {
  beforeAll(() => {
    expect(existsSync(join(root, 'dist/index.js'))).toBe(true)
  })

  it('keeps only the function you import', async () => {
    const { text, gzip } = await bundle(`import { ping } from 'xerobi/speed'; ping()`)
    expect(text).toContain('/ping')
    expect(text).not.toContain('/turn-credentials')
    expect(text).not.toContain('/analyze')
    expect(gzip).toBeLessThan(900)
  })

  // Rolldown (Vite) shakes re-exported namespaces. esbuild does not, so the docs recommend subpaths.
  it('shakes the namespace export in Rolldown', async () => {
    const entry = '\0app'
    const app = await rolldown({
      input: entry,
      cwd: root,
      plugins: [
        {
          name: 'app',
          resolveId: (id, importer) => {
            if (id === entry) return id
            if (importer === entry) return join(root, 'dist/index.js')
            return id === 'xerobi/speed' ? join(root, 'dist/speed.js') : null
          },
          load: (id) => (id === entry ? `import { speed } from 'xerobi'; speed.health()` : null),
        },
      ],
    })
    const { output } = await app.generate({ format: 'esm', minify: true })
    const code = output.map((chunk) => ('code' in chunk ? chunk.code : '')).join('')
    expect(code).toContain('/health')
    expect(code).not.toContain('/turn-credentials')
  })

  it('keeps the full speed test small and free of CLI code', async () => {
    const { text, gzip } = await bundle(
      `import { runSpeedTest } from 'xerobi/speed'; runSpeedTest()`,
    )
    expect(text).not.toContain('commander')
    expect(gzip).toBeLessThan(2500)
  })
})

describe('published files', () => {
  it('run from a folder without node_modules', async () => {
    // What a fresh install gets: no workspace packages, no CLI libraries.
    const dir = await mkdtemp(join(tmpdir(), 'xerobi-pack-'))
    await cp(join(root, 'dist'), join(dir, 'dist'), { recursive: true })
    await cp(join(root, 'package.json'), join(dir, 'package.json'))
    const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))

    const node = (args: string[]) =>
      execFileSync(process.execPath, args, { cwd: dir }).toString().trim()

    expect(node(['dist/cli.js', '--version'])).toBe(version)
    const imports = `const x = await import('xerobi'); console.log(typeof x.speed.ping)`
    expect(node(['--input-type=module', '-e', imports])).toBe('function')
    await rm(dir, { recursive: true, force: true })
  })
})
