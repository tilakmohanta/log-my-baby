import { describe, expect, it } from 'vitest'
import {
  atLocalTime,
  formatClock,
  formatTimer,
  formatTimerHms,
  pastTimeFromInput,
  toTimeInputValue,
  formatAgo,
  formatAmount,
  formatCountdown,
  formatCountdownWords,
  formatDuration,
  formatElapsed,
  formatInterval,
  formatTimeOfDay,
  localDayBounds,
} from './time'

const S = 1000
const M = 60 * S
const H = 60 * M

describe('formatAgo', () => {
  it('says "just now" under a minute, and for clock skew into the future', () => {
    expect(formatAgo(0)).toBe('just now')
    expect(formatAgo(59 * S)).toBe('just now')
    expect(formatAgo(-5 * M)).toBe('just now')
  })

  it('counts whole minutes under an hour', () => {
    expect(formatAgo(1 * M)).toBe('1 m ago')
    expect(formatAgo(40 * M + 59 * S)).toBe('40 m ago')
    expect(formatAgo(59 * M + 59 * S)).toBe('59 m ago')
  })

  it('uses hours and minutes from one hour, dropping "0 m"', () => {
    expect(formatAgo(60 * M)).toBe('1 h ago')
    expect(formatAgo(1 * H + 18 * M)).toBe('1 h 18 m ago')
    expect(formatAgo(23 * H + 59 * M)).toBe('23 h 59 m ago')
  })

  it('switches to days from 24 hours', () => {
    expect(formatAgo(24 * H)).toBe('1 d ago')
    expect(formatAgo(50 * H)).toBe('2 d ago')
  })
})

describe('durations and countdowns', () => {
  it('formats durations in whole minutes', () => {
    expect(formatDuration(25 * M + 40 * S)).toBe('25 m')
    expect(formatDuration(2 * H + 20 * M)).toBe('2 h 20 m')
    expect(formatDuration(3 * H)).toBe('3 h')
    expect(formatDuration(20 * S)).toBe('0 m')
  })

  it('rounds countdowns up so they never show zero early', () => {
    expect(formatCountdown(1 * H + 42 * M)).toBe('1:42')
    expect(formatCountdown(1 * H + 41 * M + 1 * S)).toBe('1:42')
    expect(formatCountdown(30 * S)).toBe('0:01')
    expect(formatCountdown(0)).toBe('0:00')
    expect(formatCountdownWords(1 * H + 41 * M + 1 * S)).toBe('1 h 42 m')
  })

  it('formats a running timer from whole elapsed minutes', () => {
    expect(formatElapsed(25 * M + 59 * S)).toBe('0:25')
    expect(formatElapsed(2 * H + 5 * M)).toBe('2:05')
  })

  it('formats feed intervals', () => {
    expect(formatInterval(180)).toBe('3 h')
    expect(formatInterval(150)).toBe('2 h 30 m')
  })
})

describe('local days', () => {
  it('finds local midnight and the next one', () => {
    const t = new Date(2026, 10, 29, 15, 30).getTime()
    expect(localDayBounds(t)).toEqual({
      start: new Date(2026, 10, 29).getTime(),
      end: new Date(2026, 10, 30).getTime(),
    })
  })

  it('places a minutes-after-midnight setting on a day', () => {
    const t = new Date(2026, 10, 29, 15, 30).getTime()
    expect(atLocalTime(t, 10 * 60 + 5)).toBe(new Date(2026, 10, 29, 10, 5).getTime())
  })
})

describe('formatAmount', () => {
  it('shows ml, or oz rounded to the nearest half', () => {
    expect(formatAmount(60, 'ml')).toBe('60 ml')
    expect(formatAmount(60, 'oz')).toBe('2 oz')
    expect(formatAmount(45, 'oz')).toBe('1.5 oz')
  })
})

describe('formatClock', () => {
  it('uses 12-hour time with AM/PM, as in the design', () => {
    expect(formatClock(new Date(2026, 10, 29, 6, 40).getTime())).toBe('6:40 AM')
    expect(formatClock(new Date(2026, 10, 29, 17, 5).getTime())).toBe('5:05 PM')
    expect(formatTimeOfDay(10 * 60, new Date(2026, 10, 29).getTime())).toBe('10:00 AM')
  })
})

describe('formatTimer / time inputs', () => {
  it('formats m:ss and h:mm:ss', () => {
    expect(formatTimer(7_000)).toBe('0:07')
    expect(formatTimer((18 * 60 + 4) * 1000)).toBe('18:04')
    expect(formatTimer((3600 + 5 * 60 + 9) * 1000)).toBe('1:05:09')
    expect(formatTimer(-5)).toBe('0:00')
  })

  it('formatTimerHms always shows the hour (S7 sleep timer)', () => {
    expect(formatTimerHms(7_000)).toBe('0:00:07')
    expect(formatTimerHms((54 * 60 + 5) * 1000)).toBe('0:54:05')
    expect(formatTimerHms((12 * 3600 + 3 * 60 + 9) * 1000)).toBe('12:03:09')
    expect(formatTimerHms(-5)).toBe('0:00:00')
  })

  it('reads a time input as the latest past moment', () => {
    const now = new Date(2026, 10, 29, 6, 0).getTime()
    expect(toTimeInputValue(now)).toBe('06:00')
    expect(pastTimeFromInput('05:40', now)).toBe(new Date(2026, 10, 29, 5, 40).getTime())
    expect(pastTimeFromInput('23:50', now)).toBe(new Date(2026, 10, 28, 23, 50).getTime())
    expect(pastTimeFromInput('', now)).toBeNull()
  })
})
