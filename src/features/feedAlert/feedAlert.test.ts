import { describe, expect, it } from 'vitest'
import type { NextFeed } from '../../db/types'
import {
  CHIME_REPEAT_MS,
  chimeDue,
  dismiss,
  getFeedAlert,
  snooze,
  turnOffThisRound,
  withInterval,
} from './feedAlert'

const M = 60_000
const DUE = new Date(2026, 10, 29, 6, 40).getTime()
const ON = { alertsOn: true, feedRunning: false }

function next(extra: Partial<NextFeed> = {}): NextFeed {
  return {
    id: 'current',
    dueAt: DUE,
    intervalMin: 180,
    snoozedUntil: null,
    off: false,
    handledDueAt: null,
    ...extra,
  }
}

describe('getFeedAlert: due / overdue', () => {
  it('stays quiet before the due time, even inside the amber lead time', () => {
    expect(getFeedAlert(next(), DUE - 1, ON)).toBeNull()
    expect(getFeedAlert(next(), DUE - 10 * M, ON)).toBeNull()
  })

  it('is amber ("due") from the due time until 15 min overdue', () => {
    expect(getFeedAlert(next(), DUE, ON)).toMatchObject({ level: 'due', overdueMs: 0 })
    expect(getFeedAlert(next(), DUE + 15 * M - 1, ON)?.level).toBe('due')
  })

  it('is red ("overdue") from 15 min past the due time', () => {
    expect(getFeedAlert(next(), DUE + 15 * M, ON)).toMatchObject({
      level: 'overdue',
      overdueMs: 15 * M,
    })
  })

  it('never shows with no record, the round off, alerts off, or a feed running', () => {
    const at = DUE + 5 * M
    expect(getFeedAlert(null, at, ON)).toBeNull()
    expect(getFeedAlert(next({ off: true }), at, ON)).toBeNull()
    expect(getFeedAlert(next(), at, { alertsOn: false, feedRunning: false })).toBeNull()
    expect(getFeedAlert(next(), at, { alertsOn: true, feedRunning: true })).toBeNull()
  })
})

describe('snooze', () => {
  it('hides the alert for 15 min, then it fires again as a new firing', () => {
    const at = DUE + 2 * M
    const before = getFeedAlert(next(), at, ON)!
    const snoozed = snooze(next(), at)
    expect(snoozed.snoozedUntil).toBe(at + 15 * M)

    expect(getFeedAlert(snoozed, at, ON)).toBeNull()
    expect(getFeedAlert(snoozed, at + 15 * M - 1, ON)).toBeNull()
    const again = getFeedAlert(snoozed, at + 15 * M, ON)!
    expect(again.level).toBe('overdue')
    // A different key, so the chime plays again straight away.
    expect(again.key).not.toBe(before.key)
  })
})

describe('dismiss', () => {
  it('silences this due time for good, including after a reload', () => {
    const dismissed = dismiss(snooze(next(), DUE))
    expect(dismissed).toMatchObject({ handledDueAt: DUE, snoozedUntil: null })
    expect(getFeedAlert(dismissed, DUE + 1 * M, ON)).toBeNull()
    expect(getFeedAlert(dismissed, DUE + 5 * 60 * M, ON)).toBeNull()
  })

  it('a new due time (next feed saved) fires again', () => {
    const dismissed = dismiss(next())
    const newRound = { ...dismissed, dueAt: DUE + 180 * M }
    expect(getFeedAlert(newRound, DUE + 180 * M, ON)).not.toBeNull()
  })
})

describe('no double firing', () => {
  it('the same firing keeps one key across ticks', () => {
    const a = getFeedAlert(next(), DUE + 1 * M, ON)!
    const b = getFeedAlert(next(), DUE + 20 * M, ON)!
    expect(a.key).toBe(b.key)
  })

  it('chimeDue: plays at first, not again within 2 min, again at 2 min', () => {
    expect(chimeDue(null, DUE)).toBe(true)
    expect(chimeDue(DUE, DUE)).toBe(false)
    expect(chimeDue(DUE, DUE + CHIME_REPEAT_MS - 1)).toBe(false)
    expect(chimeDue(DUE, DUE + CHIME_REPEAT_MS)).toBe(true)
  })
})

describe('S9 panel changes', () => {
  it('withInterval counts the new interval from the same feed and clears alert state', () => {
    const changed = withInterval(next({ snoozedUntil: DUE + M, handledDueAt: DUE, off: true }), 120)
    expect(changed).toMatchObject({
      dueAt: DUE - 60 * M,
      intervalMin: 120,
      off: false,
      snoozedUntil: null,
      handledDueAt: null,
    })
    expect(withInterval(next(), 225).dueAt).toBe(DUE + 45 * M)
  })

  it('turnOffThisRound silences the countdown and the alert', () => {
    const off = turnOffThisRound(next())
    expect(off.off).toBe(true)
    expect(getFeedAlert(off, DUE + M, ON)).toBeNull()
  })
})
