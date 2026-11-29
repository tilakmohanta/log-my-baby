import type { MilkUnits } from '../../db/types'
import { formatAgo, formatCountdown, formatElapsed, formatTimer } from '../../lib/time'
import type { BurpEntry } from '../burp/burpLogic'
import { activeElapsedMs, isPaused, type FeedEntry } from '../feeding/feedLogic'
import type { HomeData } from '../home/homeData'
import type { NextFeedState } from '../home/nextFeedState'
import { feedDetail } from '../home/tileDetails'
import { sleepDurationMs, type SleepEntry } from '../sleep/sleepLogic'

/** S15: the huge countdown and its small label. */
export function glanceCountdown(state: NextFeedState): { label: string; value: string } {
  switch (state.status) {
    case 'none':
      return { label: 'Next feed', value: '—' }
    case 'off':
      return { label: 'Next feed', value: 'Off' }
    case 'overdue':
      return { label: 'Overdue by', value: formatElapsed(-state.remainingMs) }
    default:
      return { label: 'Next feed in', value: formatCountdown(state.remainingMs) }
  }
}

/** "Last fed 1 h 18 m ago · 60 ml · bottle", or null before the first feed. */
export function glanceLastFed(data: HomeData, now: number, units: MilkUnits): string | null {
  if (!data.lastFeed) return null
  return `Last fed ${formatAgo(now - data.lastFeed.startAt)} · ${feedDetail(data.lastFeed.details, units)}`
}

/** "Feeding 12:04 · Sleeping 0:45" for whatever timers are running, or null. */
export function glanceRunning(
  timers: { feed: FeedEntry | null; sleep: SleepEntry | null; burp: BurpEntry | null },
  now: number,
): string | null {
  const parts: string[] = []
  if (timers.feed) {
    const state = isPaused(timers.feed.details) ? 'Feeding paused' : 'Feeding'
    parts.push(`${state} ${formatTimer(activeElapsedMs(timers.feed, now))}`)
  }
  if (timers.sleep) parts.push(`Sleeping ${formatElapsed(sleepDurationMs(timers.sleep, now))}`)
  if (timers.burp) parts.push(`Burping ${formatTimer(now - timers.burp.startAt)}`)
  return parts.length ? parts.join(' · ') : null
}
