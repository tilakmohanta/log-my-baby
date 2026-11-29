import { describe, expect, it } from 'vitest'
import { fromBirthAt, hhmmToMinutes, minutesToHhmm, toBirthAt } from './birth'

describe('birth helpers', () => {
  it('builds a local timestamp from date and optional time', () => {
    expect(toBirthAt('2026-11-19')).toBe(new Date(2026, 10, 19).getTime())
    expect(toBirthAt('2026-11-19', '06:45')).toBe(new Date(2026, 10, 19, 6, 45).getTime())
  })

  it('rejects missing or invalid values', () => {
    expect(toBirthAt('')).toBeNull()
    expect(toBirthAt('2026-02-31')).toBeNull()
    expect(toBirthAt('2026-11-19', '25:00')).toBeNull()
  })

  it('round-trips to input values', () => {
    expect(fromBirthAt(toBirthAt('2026-11-19', '06:45')!, true)).toEqual({
      date: '2026-11-19',
      time: '06:45',
    })
    expect(fromBirthAt(toBirthAt('2026-11-19')!, false)).toEqual({ date: '2026-11-19', time: '' })
  })

  it('converts times of day', () => {
    expect(hhmmToMinutes('07:00')).toBe(420)
    expect(hhmmToMinutes('7:00')).toBeNull()
    expect(minutesToHhmm(1200)).toBe('20:00')
    expect(minutesToHhmm(605)).toBe('10:05')
  })
})
