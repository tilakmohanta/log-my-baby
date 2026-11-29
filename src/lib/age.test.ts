import { describe, expect, it } from 'vitest'
import { agePreview, formatAge, getAge } from './age'
import { toBirthAt } from './birth'

// All dates are local, so the tests pass in any time zone.
const at = (y: number, m: number, d: number, h = 0, min = 0) =>
  new Date(y, m - 1, d, h, min).getTime()
const NOW = at(2026, 11, 29, 9, 30)
const ageText = (birthAt: number, now = NOW) => {
  const age = getAge(birthAt, now)
  return age && formatAge(age)
}

describe('getAge / formatAge', () => {
  it('0 days: born today, with or without a time of birth', () => {
    expect(getAge(at(2026, 11, 29), NOW)).toEqual({ unit: 'days', days: 0 })
    expect(getAge(at(2026, 11, 29, 6, 15), NOW)).toEqual({ unit: 'days', days: 0 })
    expect(ageText(at(2026, 11, 29))).toBe('born today')
  })

  it('1 day (singular) and 13 days', () => {
    expect(ageText(at(2026, 11, 28))).toBe('1 day old')
    expect(ageText(at(2026, 11, 16))).toBe('13 days old')
  })

  it('2 weeks exactly switches to weeks', () => {
    expect(getAge(at(2026, 11, 15), NOW)).toEqual({ unit: 'weeks', weeks: 2, days: 0 })
    expect(ageText(at(2026, 11, 15))).toBe('2 weeks old')
  })

  it('2 weeks 3 days', () => {
    expect(ageText(at(2026, 11, 12))).toBe('2 weeks 3 days old')
    expect(ageText(at(2026, 11, 14))).toBe('2 weeks 1 day old')
  })

  it('stays in weeks until 3 full calendar months', () => {
    // 2026-08-30 → 2026-11-29 is 2 months 30 days (91 days = 13 weeks).
    expect(ageText(at(2026, 8, 30))).toBe('13 weeks old')
  })

  it('3 months exactly switches to months', () => {
    expect(getAge(at(2026, 8, 29), NOW)).toEqual({ unit: 'months', months: 3 })
    expect(ageText(at(2026, 8, 29))).toBe('3 months old')
    expect(ageText(at(2025, 11, 29))).toBe('12 months old')
  })

  it('a future date has no age', () => {
    expect(getAge(at(2026, 11, 30), NOW)).toBeNull()
    expect(getAge(at(2026, 11, 29, 9, 31), NOW)).toBeNull()
  })

  it('missing time of birth counts from local midnight', () => {
    const noTime = toBirthAt('2026-11-16')!
    expect(noTime).toBe(at(2026, 11, 16))
    expect(ageText(noTime, at(2026, 11, 29, 0, 0))).toBe('13 days old')
  })

  it('a time of birth not yet reached today counts one day less', () => {
    const born = toBirthAt('2026-11-16', '21:00')!
    expect(ageText(born, at(2026, 11, 29, 20, 59))).toBe('12 days old')
    expect(ageText(born, at(2026, 11, 29, 21, 0))).toBe('13 days old')
    // Same rule for months.
    const bornAug = toBirthAt('2026-08-29', '21:00')!
    expect(ageText(bornAug, at(2026, 11, 29, 20, 0))).toBe('13 weeks old')
    expect(ageText(bornAug, at(2026, 11, 29, 21, 0))).toBe('3 months old')
  })
})

describe('agePreview', () => {
  const birthAt = at(2026, 11, 19)

  it('uses the pronoun for girl and boy', () => {
    expect(agePreview({ gender: 'girl', babyName: 'Aaru', birthAt }, NOW)).toBe(
      'She is 10 days old',
    )
    expect(agePreview({ gender: 'boy', babyName: 'Aaru', birthAt }, NOW)).toBe('He is 10 days old')
  })

  it('uses the name (or "Baby") for prefer not to say', () => {
    expect(agePreview({ gender: 'unspecified', babyName: 'Aaru', birthAt }, NOW)).toBe(
      'Aaru is 10 days old',
    )
    expect(agePreview({ gender: 'unspecified', babyName: ' ', birthAt }, NOW)).toBe(
      'Baby is 10 days old',
    )
  })

  it('says "was born today" on day 0', () => {
    expect(agePreview({ gender: 'girl', babyName: '', birthAt: at(2026, 11, 29) }, NOW)).toBe(
      'She was born today',
    )
  })

  it('is empty for a missing or future date', () => {
    expect(agePreview({ gender: 'girl', babyName: '', birthAt: null }, NOW)).toBe('')
    expect(agePreview({ gender: 'girl', babyName: '', birthAt: at(2027, 1, 1) }, NOW)).toBe('')
  })
})
