import { describe, expect, it } from 'vitest'

import { distTag, nextVersion } from '../../../scripts/lib/version.ts'

describe('nextVersion', () => {
  it.each([
    ['0.1.0', 'patch', undefined, '0.1.1'],
    ['0.1.1', 'minor', undefined, '0.2.0'],
    ['0.2.3', 'major', undefined, '1.0.0'],
    ['0.1.0', 'current', undefined, '0.1.0'],
    ['0.1.0', '2.0.0', undefined, '2.0.0'],
    ['0.1.0', 'minor', 'beta', '0.2.0-beta.0'],
    ['0.2.0-beta.0', 'minor', 'beta', '0.2.0-beta.1'],
    ['0.2.0-beta.1', 'minor', undefined, '0.2.0'],
    ['0.2.0-beta.1', 'patch', undefined, '0.2.0'],
    ['1.0.0-next.2', 'major', undefined, '1.0.0'],
  ])('%s + %s (%s) = %s', (current, bump, tag, expected) => {
    expect(nextVersion(current, bump, tag)).toBe(expected)
  })

  it('rejects unknown bumps and unsafe tags', () => {
    expect(() => nextVersion('0.1.0', 'huge')).toThrow()
    expect(() => nextVersion('0.1.0', 'patch', 'x; rm')).toThrow()
  })

  it('derives the npm tag from the version', () => {
    expect(distTag('1.0.0')).toBe('latest')
    expect(distTag('1.0.0-beta.3')).toBe('beta')
  })
})
