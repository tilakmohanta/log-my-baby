import type { NextFeed } from '../../db/types'

const MIN = 60_000

/** "Snooze 15 min". */
export const SNOOZE_MS = 15 * MIN
/** The alert turns from amber to red this long after the due time. */
export const OVERDUE_RED_AFTER_MS = 15 * MIN
/** The chime repeats this often while the alert is open. */
export const CHIME_REPEAT_MS = 2 * MIN

export interface FeedAlert {
  /** `due` = amber, `overdue` = red (15 min or more past the due time). */
  level: 'due' | 'overdue'
  dueAt: number
  /** How long past the due time (≥ 0). */
  overdueMs: number
  /**
   * Identifies one firing: the same due time after a snooze is a new firing (it chimes
   * again), but re-renders and reloads of the same firing share the key.
   */
  key: string
}

interface AlertContext {
  alertsOn: boolean
  /** A feed timer is running: the feed is being handled, so stay quiet. */
  feedRunning: boolean
}

/**
 * S14: whether the feed-due alert shows right now. It shows from the due time until it is
 * handled (dismissed or a feed started), except while snoozed. State lives in the nextFeed
 * record, so it survives a reload and never fires again for a handled due time.
 */
export function getFeedAlert(
  next: NextFeed | null,
  now: number,
  { alertsOn, feedRunning }: AlertContext,
): FeedAlert | null {
  if (!next || next.off || !alertsOn || feedRunning) return null
  if (next.handledDueAt === next.dueAt) return null
  if (now < next.dueAt) return null
  if (next.snoozedUntil !== null && now < next.snoozedUntil) return null

  const overdueMs = now - next.dueAt
  return {
    level: overdueMs >= OVERDUE_RED_AFTER_MS ? 'overdue' : 'due',
    dueAt: next.dueAt,
    overdueMs,
    key: `${next.dueAt}:${next.snoozedUntil ?? 0}`,
  }
}

export function snooze(next: NextFeed, now: number): NextFeed {
  return { ...next, snoozedUntil: now + SNOOZE_MS }
}

/** Dismiss or Start feeding: this due time never alerts again. */
export function dismiss(next: NextFeed): NextFeed {
  return { ...next, handledDueAt: next.dueAt, snoozedUntil: null }
}

/**
 * S9: change this round's interval. The due time is counted again from the same feed
 * (due − old interval + new interval), turned back on, with snooze and dismiss cleared.
 */
export function withInterval(next: NextFeed, intervalMin: number): NextFeed {
  const baseAt = next.dueAt - next.intervalMin * MIN
  return {
    ...next,
    dueAt: baseAt + intervalMin * MIN,
    intervalMin,
    off: false,
    snoozedUntil: null,
    handledDueAt: null,
  }
}

/** S9: no countdown or alert until the next feed is saved. */
export function turnOffThisRound(next: NextFeed): NextFeed {
  return { ...next, off: true, snoozedUntil: null }
}

/** Whether the chime should play now, given when it last played for this firing. */
export function chimeDue(lastChimeAt: number | null, now: number): boolean {
  return lastChimeAt === null || now - lastChimeAt >= CHIME_REPEAT_MS
}
