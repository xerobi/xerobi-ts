/** Version bumps accepted by `bun run publish`. */
export type Bump = 'patch' | 'minor' | 'major' | 'current'

const SEMVER = /^(\d+)\.(\d+)\.(\d+)(?:-([a-z]+)\.(\d+))?$/

/**
 * Computes the version to release.
 *
 * With `tag`, the result is a prerelease such as `0.2.0-beta.0`. Repeating the
 * command on that prerelease only raises the last number.
 *
 * @param current - Version in `package.json`.
 * @param bump - `patch`, `minor`, `major`, `current`, or an exact version.
 * @param tag - npm dist-tag for a prerelease, for example `beta` or `next`.
 */
export function nextVersion(current: string, bump: string, tag?: string): string {
  if (SEMVER.test(bump)) return bump
  const match = SEMVER.exec(current)
  if (!match) throw new Error(`Unsupported version: ${current}`)
  if (bump === 'current') return current
  if (tag && !/^[a-z]+$/.test(tag)) throw new Error('A tag may contain lowercase letters only.')
  const [major = 0, minor = 0, patch = 0] = match.slice(1, 4).map(Number)
  const [pre, count] = [match[4], Number(match[5] ?? 0)]

  // A running prerelease already carries the target version.
  if (pre && tag === pre) return `${major}.${minor}.${patch}-${pre}.${count + 1}`

  let base: string
  if (bump === 'major') {
    base = pre && minor === 0 && patch === 0 ? `${major}.0.0` : `${major + 1}.0.0`
  } else if (bump === 'minor') {
    base = pre && patch === 0 ? `${major}.${minor}.0` : `${major}.${minor + 1}.0`
  } else if (bump === 'patch') {
    base = `${major}.${minor}.${pre ? patch : patch + 1}`
  } else {
    throw new Error(`Unknown bump "${bump}". Use patch, minor, major, current or x.y.z.`)
  }
  return tag ? `${base}-${tag}.0` : base
}

/** npm dist-tag of a version: `latest`, or the prerelease name. */
export const distTag = (version: string): string => SEMVER.exec(version)?.[4] ?? 'latest'
