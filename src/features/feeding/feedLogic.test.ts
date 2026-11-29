import { describe, expect, it } from 'vitest'
import type { BreastFeedDetails, BottleFeedDetails } from '../../db/types'
import {
  activeElapsedMs,
  feedMl,
  isPaused,
  moveStart,
  newFeedDetails,
  nextFeedDueAt,
  pause,
  pausedMsBetween,
  resume,
  sideTotalsMs,
  stopFeed,
  switchSide,
  type FeedEntry,
} from './feedLogic'
import { nextStartSide } from './startSide'

const S = 1000
const M = 60 * S
const T0 = new Date(2026, 10, 29, 5, 0).getTime()

function breastFeed(details: Partial<BreastFeedDetails> = {}, endAt?: number): FeedEntry {
  const base = newFeedDetails('breast', T0, 'left', 60) as BreastFeedDetails
  return {
    id: 1,
    type: 'feed',
    startAt: T0,
    endAt,
    details: { ...base, ...details },
    createdAt: T0,
    updatedAt: T0,
  }
}

function bottleFeed(details: Partial<BottleFeedDetails> = {}): FeedEntry {
  const base = newFeedDetails('bottle', T0, 'left', 60) as BottleFeedDetails
  return {
    id: 2,
    type: 'feed',
    startAt: T0,
    details: { ...base, ...details },
    createdAt: T0,
    updatedAt: T0,
  }
}

describe('elapsed time with pauses', () => {
  it('counts from the start timestamp', () => {
    expect(activeElapsedMs(bottleFeed(), T0 + 7 * M + 5 * S)).toBe(7 * M + 5 * S)
  })

  it('leaves out closed and still-open pauses', () => {
    const feed = bottleFeed({
      pausedIntervals: [{ startAt: T0 + 5 * M, endAt: T0 + 8 * M }, { startAt: T0 + 20 * M }],
    })
    // 25 min wall clock − 3 min − 5 min (open pause up to now)
    expect(activeElapsedMs(feed, T0 + 25 * M)).toBe(17 * M)
    expect(isPaused(feed.details)).toBe(true)
  })

  it('pause/resume record intervals and ignore repeats', () => {
    let d = newFeedDetails('bottle', T0, 'left', 60)
    d = pause(d, T0 + M)
    expect(pause(d, T0 + 2 * M)).toBe(d)
    d = resume(d, T0 + 4 * M)
    expect(resume(d, T0 + 5 * M)).toBe(d)
    expect(d.pausedIntervals).toEqual([{ startAt: T0 + M, endAt: T0 + 4 * M }])
  })

  it('pausedMsBetween only counts the overlap', () => {
    const paused = [{ startAt: T0 - 5 * M, endAt: T0 + 2 * M }, { startAt: T0 + 9 * M }]
    expect(pausedMsBetween(paused, T0, T0 + 10 * M)).toBe(3 * M)
  })
})

describe('per-side totals', () => {
  it('splits time at each switch', () => {
    let d = breastFeed().details as BreastFeedDetails
    d = switchSide(d, 'right', T0 + 6 * M)
    d = switchSide(d, 'left', T0 + 10 * M)
    expect(sideTotalsMs(d, T0, T0 + 12 * M)).toEqual({ left: 8 * M, right: 4 * M })
    expect(d.lastSide).toBe('left')
  })

  it('switching to the side she is on does nothing', () => {
    const d = breastFeed().details as BreastFeedDetails
    expect(switchSide(d, 'left', T0 + M)).toBe(d)
  })

  it('leaves out a pause that spans a switch', () => {
    const d = breastFeed({
      segments: [
        { side: 'left', startAt: T0 },
        { side: 'right', startAt: T0 + 10 * M },
      ],
      pausedIntervals: [{ startAt: T0 + 8 * M, endAt: T0 + 12 * M }],
    }).details as BreastFeedDetails
    expect(sideTotalsMs(d, T0, T0 + 20 * M)).toEqual({ left: 8 * M, right: 8 * M })
  })

  it('stopFeed closes an open pause and fills the side seconds', () => {
    const feed = breastFeed({
      segments: [
        { side: 'left', startAt: T0 },
        { side: 'right', startAt: T0 + 7 * M },
      ],
      lastSide: 'right',
      pausedIntervals: [{ startAt: T0 + 15 * M }],
    })
    const stopped = stopFeed(feed, T0 + 20 * M)
    expect(stopped.endAt).toBe(T0 + 20 * M)
    expect(stopped.details.pausedIntervals).toEqual([{ startAt: T0 + 15 * M, endAt: T0 + 20 * M }])
    expect(stopped.details).toMatchObject({ leftSec: 7 * 60, rightSec: 8 * 60, lastSide: 'right' })
    expect(activeElapsedMs(stopped, T0 + 99 * M)).toBe(15 * M)
  })

  it('"Stop at…" an earlier time drops later switches and pauses', () => {
    const feed = breastFeed({
      segments: [
        { side: 'left', startAt: T0 },
        { side: 'right', startAt: T0 + 30 * M },
      ],
      pausedIntervals: [{ startAt: T0 + 40 * M }],
    })
    const stopped = stopFeed(feed, T0 + 20 * M)
    expect(stopped.details).toMatchObject({
      leftSec: 20 * 60,
      rightSec: 0,
      lastSide: 'left',
      pausedIntervals: [],
    })
  })
})

describe('moveStart', () => {
  it('moves the start and the first segment back', () => {
    const result = moveStart(breastFeed(), T0 - 10 * M, T0 + 5 * M)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.entry.startAt).toBe(T0 - 10 * M)
    expect((result.entry.details as BreastFeedDetails).segments[0].startAt).toBe(T0 - 10 * M)
  })

  it('refuses a start after the first switch or pause, or in the future', () => {
    const switched = breastFeed({
      segments: [
        { side: 'left', startAt: T0 },
        { side: 'right', startAt: T0 + 3 * M },
      ],
    })
    expect(moveStart(switched, T0 + 4 * M, T0 + 10 * M).ok).toBe(false)
    const paused = bottleFeed({ pausedIntervals: [{ startAt: T0 + 2 * M }] })
    expect(moveStart(paused, T0 + 3 * M, T0 + 10 * M).ok).toBe(false)
    expect(moveStart(bottleFeed(), T0 + 11 * M, T0 + 10 * M).ok).toBe(false)
  })
})

describe('next side', () => {
  it('is the side used less, or on a tie the side she did not finish on', () => {
    expect(nextStartSide({ leftSec: 600, rightSec: 300, lastSide: 'right' })).toBe('right')
    expect(nextStartSide({ leftSec: 200, rightSec: 300, lastSide: 'left' })).toBe('left')
    expect(nextStartSide({ leftSec: 300, rightSec: 300, lastSide: 'right' })).toBe('left')
  })
})

describe('next-feed due time', () => {
  const feed = { startAt: T0, endAt: T0 + 18 * M }
  it('counts from the start of the feed', () => {
    expect(nextFeedDueAt(feed, 180, 'start')).toBe(T0 + 180 * M)
  })
  it('counts from the end of the feed', () => {
    expect(nextFeedDueAt(feed, 120, 'end')).toBe(T0 + 18 * M + 120 * M)
  })
})

describe('feedMl', () => {
  it('bottle: what she drank (amount − leftover)', () => {
    expect(feedMl(bottleFeed({ amountMl: 90, leftoverMl: 15 }).details)).toBe(75)
  })
  it('breast: the top-up counts toward the ml total', () => {
    expect(feedMl(breastFeed({ topUp: 'formula', topUpMl: 30 }).details)).toBe(30)
    expect(feedMl(breastFeed({ topUp: 'none', topUpMl: 30 }).details)).toBe(0)
  })
})
