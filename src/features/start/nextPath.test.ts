import { describe, expect, it } from 'vitest'
import { safeNextPath } from './nextPath'

describe('safeNextPath', () => {
  it.each([
    [null, '/home'],
    ['', '/home'],
    ['/today', '/today'],
    ['/settings?tab=data', '/settings?tab=data'],
    ['//evil.example', '/home'],
    ['https://evil.example', '/home'],
    ['/start', '/home'],
    ['/start?next=/today', '/home'],
  ])('%s → %s', (raw, expected) => {
    expect(safeNextPath(raw)).toBe(expected)
  })
})
