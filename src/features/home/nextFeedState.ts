import type { NextFeed } from '../../db/types'

export type NextFeedStatus = 'none' | 'off' | 'normal' | 'soon' | 'overdue'

export interface NextFeedState {
  status: NextFeedStatus
  /** Time until due; negative once overdue. 0 for none / off. */
  remainingMs: number
  /** Share of the interval that has passed, 0–1 (1 once due). */
  progress: number
}

/**
 * S9 card state. `soon` (amber) from `leadMin` minutes before the due time, `overdue` (red)
 * from the due time on. No record → `none`; turned off for this round → `off`.
 */
export function getNextFeedState(
  next: NextFeed | null,
  now: number,
  leadMin: number,
): NextFeedState {
  if (!next) return { status: 'none', remainingMs: 0, progress: 0 }
  if (next.off) return { status: 'off', remainingMs: 0, progress: 0 }

  const remainingMs = next.dueAt - now
  const intervalMs = next.intervalMin * 60_000
  const progress =
    intervalMs > 0 ? Math.min(1, Math.max(0, (intervalMs - remainingMs) / intervalMs)) : 1

  let status: NextFeedStatus = 'normal'
  if (remainingMs <= 0) status = 'overdue'
  else if (remainingMs <= leadMin * 60_000) status = 'soon'

  return { status, remainingMs, progress: status === 'overdue' ? 1 : progress }
}
