import { describe, expect, it } from 'vitest'
import { isDimmed, isNightTime } from './night'

const at = (h: number, m = 0) => new Date(2026, 10, 29, h, m).getTime()
const NIGHT_START = 20 * 60
const NIGHT_END = 7 * 60

describe('isNightTime (20:00–07:00, across midnight)', () => {
  it.each([
    [19, 59, false],
    [20, 0, true],
    [23, 59, true],
    [0, 0, true],
    [3, 30, true],
    [6, 59, true],
    [7, 0, false],
    [12, 0, false],
  ])('%i:%i → %s', (h, m, expected) => {
    expect(isNightTime(at(h, m), NIGHT_START, NIGHT_END)).toBe(expected)
  })
})

describe('isNightTime (same-day range)', () => {
  it('13:00–15:00 includes the start, excludes the end', () => {
    expect(isNightTime(at(12, 59), 13 * 60, 15 * 60)).toBe(false)
    expect(isNightTime(at(13, 0), 13 * 60, 15 * 60)).toBe(true)
    expect(isNightTime(at(14, 59), 13 * 60, 15 * 60)).toBe(true)
    expect(isNightTime(at(15, 0), 13 * 60, 15 * 60)).toBe(false)
  })

  it('start === end means no night hours', () => {
    expect(isNightTime(at(20, 0), 20 * 60, 20 * 60)).toBe(false)
    expect(isNightTime(at(3, 0), 20 * 60, 20 * 60)).toBe(false)
  })
})

describe('isDimmed', () => {
  it('auto follows the night hours', () => {
    expect(isDimmed('auto', at(22), NIGHT_START, NIGHT_END)).toBe(true)
    expect(isDimmed('auto', at(12), NIGHT_START, NIGHT_END)).toBe(false)
  })

  it('always dims, off never does', () => {
    expect(isDimmed('always', at(12), NIGHT_START, NIGHT_END)).toBe(true)
    expect(isDimmed('off', at(22), NIGHT_START, NIGHT_END)).toBe(false)
  })
})
