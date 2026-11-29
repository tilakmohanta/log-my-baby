import { describe, expect, it } from 'vitest'
import type { NextFeed } from '../../db/types'
import { getNextFeedState } from './nextFeedState'

const M = 60_000
const NOW = new Date(2026, 10, 29, 5, 0).getTime()

function next(dueInMin: number, extra: Partial<NextFeed> = {}): NextFeed {
  return {
    id: 'current',
    dueAt: NOW + dueInMin * M,
    intervalMin: 180,
    snoozedUntil: null,
    off: false,
    handledDueAt: null,
    ...extra,
  }
}

describe('getNextFeedState', () => {
  it('is none without a record, and off when turned off for this round', () => {
    expect(getNextFeedState(null, NOW, 15).status).toBe('none')
    expect(getNextFeedState(next(60, { off: true }), NOW, 15).status).toBe('off')
  })

  it('is normal while more than the lead time remains', () => {
    const s = getNextFeedState(next(102), NOW, 15)
    expect(s.status).toBe('normal')
    expect(s.remainingMs).toBe(102 * M)
    expect(s.progress).toBeCloseTo(78 / 180)
    expect(getNextFeedState(next(15), NOW - 1, 15).status).toBe('normal')
  })

  it('turns amber (soon) at exactly the lead time', () => {
    expect(getNextFeedState(next(15), NOW, 15).status).toBe('soon')
    expect(getNextFeedState(next(1), NOW, 15).status).toBe('soon')
  })

  it('uses the lead time from settings', () => {
    expect(getNextFeedState(next(20), NOW, 15).status).toBe('normal')
    expect(getNextFeedState(next(20), NOW, 30).status).toBe('soon')
  })

  it('is overdue from the due time on, with a full ring', () => {
    const due = getNextFeedState(next(0), NOW, 15)
    expect(due.status).toBe('overdue')
    expect(due.progress).toBe(1)

    const late = getNextFeedState(next(-10), NOW, 15)
    expect(late.status).toBe('overdue')
    expect(late.remainingMs).toBe(-10 * M)
  })

  it('clamps progress to 0 when the due time is further out than the interval', () => {
    expect(getNextFeedState(next(200), NOW, 15).progress).toBe(0)
  })
})
