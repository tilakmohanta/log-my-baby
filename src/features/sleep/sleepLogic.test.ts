import { describe, expect, it } from 'vitest'
import {
  endSleepForFeed,
  moveSleepStart,
  resumeSleep,
  sleepDurationMs,
  stopSleep,
  type SleepEntry,
} from './sleepLogic'

const M = 60_000
const T0 = new Date(2026, 10, 29, 5, 20).getTime()

const running: SleepEntry = {
  id: 1,
  type: 'sleep',
  startAt: T0,
  details: { location: 'bassinet' },
  createdAt: T0,
  updatedAt: T0,
}

describe('sleep duration', () => {
  it('counts up from the start while running', () => {
    expect(sleepDurationMs(running, T0 + 54 * M)).toBe(54 * M)
  })

  it('uses the end time once stopped, whatever now is', () => {
    expect(sleepDurationMs({ ...running, endAt: T0 + 140 * M }, T0 + 999 * M)).toBe(140 * M)
  })

  it('is never negative (clock moved back)', () => {
    expect(sleepDurationMs(running, T0 - 5 * M)).toBe(0)
  })
})

describe('stop / resume', () => {
  it('stops at the given time, never before the start', () => {
    expect(stopSleep(running, T0 + 30 * M).endAt).toBe(T0 + 30 * M)
    expect(stopSleep(running, T0 - M).endAt).toBe(T0)
  })

  it('undo removes the end time and keeps the details', () => {
    const resumed = resumeSleep(stopSleep(running, T0 + 30 * M))
    expect('endAt' in resumed).toBe(false)
    expect(resumed.details).toEqual({ location: 'bassinet' })
  })
})

describe('moveSleepStart', () => {
  it('moves the start back', () => {
    const result = moveSleepStart(running, T0 - 15 * M, T0 + 10 * M)
    expect(result).toEqual({ ok: true, entry: { ...running, startAt: T0 - 15 * M } })
  })

  it('rejects a start after now', () => {
    expect(moveSleepStart(running, T0 + 20 * M, T0 + 10 * M).ok).toBe(false)
  })
})

describe('end sleep when a feed starts', () => {
  it('ends the sleep at the feed start', () => {
    const ended = endSleepForFeed(running, T0 + 95 * M)
    expect(ended.endAt).toBe(T0 + 95 * M)
    expect(sleepDurationMs(ended, T0 + 200 * M)).toBe(95 * M)
  })
})
