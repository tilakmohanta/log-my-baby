import type { NightDimMode } from '../db/types'

const DAY_MIN = 24 * 60

/** Minutes after local midnight for a timestamp. */
function minuteOfDay(ts: number): number {
  const d = new Date(ts)
  return d.getHours() * 60 + d.getMinutes()
}

/**
 * Whether `now` falls in the night hours [start, end), both minutes after local midnight.
 * A range that wraps midnight (20:00–07:00) is handled; start === end means no night at all.
 */
export function isNightTime(now: number, startMin: number, endMin: number): boolean {
  const start = ((startMin % DAY_MIN) + DAY_MIN) % DAY_MIN
  const end = ((endMin % DAY_MIN) + DAY_MIN) % DAY_MIN
  if (start === end) return false
  const m = minuteOfDay(now)
  return start < end ? m >= start && m < end : m >= start || m < end
}

/** Whether the UI should be dimmed now, for the Display setting. */
export function isDimmed(
  mode: NightDimMode,
  now: number,
  startMin: number,
  endMin: number,
): boolean {
  if (mode === 'always') return true
  if (mode === 'off') return false
  return isNightTime(now, startMin, endMin)
}
