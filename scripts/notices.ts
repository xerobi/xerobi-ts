/** Writes the licenses of every third-party package bundled into the CLI. */
import { readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const root = join(import.meta.dirname, '..')
const seen = new Map<string, string>()

const visit = (dir: string): void => {
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
  for (const name of Object.keys(pkg.dependencies ?? {})) {
    if (name.startsWith('@xerobi/') || seen.has(name)) continue
    // Bun's isolated layout puts a package's dependencies next to it.
    let found: string | undefined
    for (let at = realpathSync(dir); at !== dirname(at) && !found; at = dirname(at)) {
      try {
        const candidate = realpathSync(join(at, 'node_modules', name))
        readFileSync(join(candidate, 'package.json'))
        found = candidate
      } catch {
        try {
          const sibling = realpathSync(join(at, name))
          if (at.endsWith('node_modules')) found = sibling
        } catch {}
      }
    }
    if (!found) throw new Error(`Cannot locate bundled dependency ${name}`)
    const license = readdirSync(found).find((file) => /^licen[cs]e/i.test(file))
    if (!license) throw new Error(`No license file for ${name}`)
    seen.set(name, readFileSync(join(found, license), 'utf8').trim())
    visit(found)
  }
}

visit(join(root, 'packages/cli'))

const body = [...seen].sort().map(([name, text]) => `## ${name}\n\n\`\`\`\n${text}\n\`\`\``)
writeFileSync(
  join(root, 'packages/xerobi/dist/THIRD_PARTY_LICENSES.md'),
  `# Bundled third-party software\n\n${body.join('\n\n')}\n`,
)
