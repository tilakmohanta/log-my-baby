import type {
  BreastFeedDetails,
  BreastSide,
  CountFrom,
  EntryOfType,
  FeedDetails,
  PausedInterval,
} from '../../db/types'
import { bottleDrankMl } from '../home/tileDetails'

/**
 * Feed timer logic. A running feed is only timestamps (start, pauses, side switches); every
 * duration is worked out from them and `now`, never counted in memory.
 */

export type FeedEntry = EntryOfType<'feed'>
export type FeedMethod = FeedDetails['method']

const MIN = 60_000

/** Fresh details for a feed that starts now, with defaults that make a plain "Save" valid. */
export function newFeedDetails(
  method: FeedMethod,
  startAt: number,
  side: BreastSide,
  bottleMl: number,
  pausedIntervals: PausedInterval[] = [],
): FeedDetails {
  if (method === 'breast') {
    return {
      method,
      leftSec: 0,
      rightSec: 0,
      lastSide: side,
      segments: [{ side, startAt }],
      topUp: 'none',
      topUpMl: 0,
      pausedIntervals,
    }
  }
  return { method, milk: 'pumped', amountMl: bottleMl, leftoverMl: 0, pausedIntervals }
}

/** Time inside [from, to] covered by pauses; a pause still open runs to `to`. */
export function pausedMsBetween(paused: PausedInterval[], from: number, to: number): number {
  let total = 0
  for (const p of paused) {
    const start = Math.max(p.startAt, from)
    const end = Math.min(p.endAt ?? to, to)
    if (end > start) total += end - start
  }
  return total
}

export function isPaused(details: FeedDetails): boolean {
  const last = details.pausedIntervals.at(-1)
  return last !== undefined && last.endAt === undefined
}

/** Feeding time so far (or in total once stopped), without the pauses. */
export function activeElapsedMs(entry: FeedEntry, now: number): number {
  const end = entry.endAt ?? now
  const paused = pausedMsBetween(entry.details.pausedIntervals, entry.startAt, end)
  return Math.max(0, end - entry.startAt - paused)
}

/** The side she is on now (the last switch). */
export function currentSide(details: BreastFeedDetails): BreastSide {
  return details.segments.at(-1)?.side ?? details.lastSide
}

/** Time on each side between `startAt` and `end`, without the pauses. */
export function sideTotalsMs(
  details: BreastFeedDetails,
  startAt: number,
  end: number,
): Record<BreastSide, number> {
  const totals: Record<BreastSide, number> = { left: 0, right: 0 }
  const segments = details.segments.length
    ? details.segments
    : [{ side: details.lastSide, startAt }]
  segments.forEach((segment, i) => {
    const from = i === 0 ? startAt : Math.max(segment.startAt, startAt)
    const to = Math.min(segments[i + 1]?.startAt ?? end, end)
    if (to <= from) return
    totals[segment.side] += to - from - pausedMsBetween(details.pausedIntervals, from, to)
  })
  return totals
}

/** Switch to `side` at `now`. No change if she is already on it. */
export function switchSide(
  details: BreastFeedDetails,
  side: BreastSide,
  now: number,
): BreastFeedDetails {
  if (currentSide(details) === side) return details
  return { ...details, lastSide: side, segments: [...details.segments, { side, startAt: now }] }
}

export function pause<D extends FeedDetails>(details: D, now: number): D {
  if (isPaused(details)) return details
  return { ...details, pausedIntervals: [...details.pausedIntervals, { startAt: now }] }
}

export function resume<D extends FeedDetails>(details: D, now: number): D {
  if (!isPaused(details)) return details
  const intervals = details.pausedIntervals.slice(0, -1)
  const open = details.pausedIntervals.at(-1)!
  return { ...details, pausedIntervals: [...intervals, { startAt: open.startAt, endAt: now }] }
}

/**
 * Stops the feed at `endAt` (now, or an earlier "Stop at…" time). Pauses and side switches
 * after `endAt` are dropped, an open pause is closed, and the per-side seconds are filled in.
 */
export function stopFeed(entry: FeedEntry, endAt: number): FeedEntry {
  const end = Math.max(entry.startAt, endAt)
  const pausedIntervals = entry.details.pausedIntervals
    .filter((p) => p.startAt < end)
    .map((p) => ({ startAt: p.startAt, endAt: Math.min(p.endAt ?? end, end) }))

  if (entry.details.method === 'bottle') {
    return { ...entry, endAt: end, details: { ...entry.details, pausedIntervals } }
  }

  const kept = entry.details.segments.filter((s, i) => i === 0 || s.startAt < end)
  const details: BreastFeedDetails = { ...entry.details, segments: kept, pausedIntervals }
  const totals = sideTotalsMs(details, entry.startAt, end)
  return {
    ...entry,
    endAt: end,
    details: {
      ...details,
      leftSec: Math.round(totals.left / 1000),
      rightSec: Math.round(totals.right / 1000),
      lastSide: currentSide(details),
    },
  }
}

export type MoveStartResult = { ok: true; entry: FeedEntry } | { ok: false; error: string }

/**
 * Moves the start time (Flow F: started the timer late). It must stay before the first pause
 * and the first side switch, and not be in the future.
 */
export function moveStart(entry: FeedEntry, newStart: number, now: number): MoveStartResult {
  const end = entry.endAt ?? now
  if (newStart > end) return { ok: false, error: 'The start can’t be after now.' }

  const firstPause = entry.details.pausedIntervals[0]?.startAt ?? Infinity
  const firstSwitch =
    entry.details.method === 'breast' ? (entry.details.segments[1]?.startAt ?? Infinity) : Infinity
  if (newStart > Math.min(firstPause, firstSwitch)) {
    return { ok: false, error: 'Pick a time before the first pause or side switch.' }
  }

  if (entry.details.method === 'bottle') return { ok: true, entry: { ...entry, startAt: newStart } }
  const [first, ...rest] = entry.details.segments
  const segments = first ? [{ ...first, startAt: newStart }, ...rest] : rest
  return {
    ok: true,
    entry: { ...entry, startAt: newStart, details: { ...entry.details, segments } },
  }
}

/** When the next feed is due: the interval counted from the start or the end of this feed. */
export function nextFeedDueAt(
  feed: { startAt: number; endAt?: number },
  intervalMin: number,
  countFrom: CountFrom,
): number {
  const from = countFrom === 'end' ? (feed.endAt ?? feed.startAt) : feed.startAt
  return from + intervalMin * MIN
}

/** Milk she drank in this feed: the bottle (minus leftover), or a breast feed's top-up. */
export function feedMl(details: FeedDetails): number {
  if (details.method === 'bottle') return bottleDrankMl(details)
  return details.topUp === 'none' ? 0 : details.topUpMl
}

/** Over this long a running feed triggers "Still feeding?" (Flow F). */
export const STILL_FEEDING_AFTER_MS = 60 * MIN
