import { describe, expect, it } from 'vitest'
import type { Entry } from '../../db/types'
import { lastGivenToday, vitaminDStatus } from './vitaminD'

const at = (d: number, h: number, m = 0) => new Date(2026, 10, d, h, m).getTime()

function medicine(startAt: number, name = 'Vitamin D'): Entry {
  return {
    type: 'medicine',
    startAt,
    endAt: startAt,
    details: { name, dose: '1 drop' },
    createdAt: startAt,
    updatedAt: startAt,
  }
}

const REMINDER = 10 * 60 // 10:00

describe('lastGivenToday', () => {
  it('finds a dose given today', () => {
    expect(lastGivenToday([medicine(at(29, 10, 5))], at(29, 15))).toBe(at(29, 10, 5))
  })

  it("ignores yesterday's dose, even one late last night", () => {
    expect(lastGivenToday([medicine(at(28, 23, 59))], at(29, 0, 1))).toBeNull()
  })

  it('counts a dose given just after local midnight as today', () => {
    expect(lastGivenToday([medicine(at(29, 0, 0))], at(29, 23, 59))).toBe(at(29, 0, 0))
  })

  it('returns the latest of several doses today', () => {
    const entries = [medicine(at(29, 8)), medicine(at(29, 14)), medicine(at(29, 10))]
    expect(lastGivenToday(entries, at(29, 20))).toBe(at(29, 14))
  })

  it('ignores other medicines and entry types', () => {
    const diaper: Entry = {
      type: 'diaper',
      startAt: at(29, 9),
      details: { kind: 'pee', creamApplied: false },
      createdAt: 0,
      updatedAt: 0,
    }
    expect(lastGivenToday([medicine(at(29, 9), 'Iron'), diaper], at(29, 12))).toBeNull()
  })
})

describe('vitaminDStatus', () => {
  it('is given once logged today, whatever the time', () => {
    expect(vitaminDStatus(at(29, 8), REMINDER, at(29, 7))).toBe('given')
    expect(vitaminDStatus(at(29, 8), REMINDER, at(29, 22))).toBe('given')
  })

  it('is pending before the reminder time', () => {
    expect(vitaminDStatus(null, REMINDER, at(29, 9, 59))).toBe('pending')
  })

  it('is due from the reminder time on, until midnight', () => {
    expect(vitaminDStatus(null, REMINDER, at(29, 10))).toBe('due')
    expect(vitaminDStatus(null, REMINDER, at(29, 23, 59))).toBe('due')
  })

  it('starts over as pending the next morning', () => {
    expect(vitaminDStatus(null, REMINDER, at(30, 0, 1))).toBe('pending')
  })
})
