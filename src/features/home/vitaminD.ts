import type { Entry, EntryOfType } from '../../db/types'
import { atLocalTime, localDayBounds } from '../../lib/time'

export const VITAMIN_D_NAME = 'Vitamin D'

export type VitaminDStatus = 'given' | 'pending' | 'due'

export function isVitaminD(entry: Entry): entry is EntryOfType<'medicine'> {
  return entry.type === 'medicine' && entry.details.name === VITAMIN_D_NAME
}

/** When Vitamin D was last given on the local day containing `now`, or null if not today. */
export function lastGivenToday(entries: readonly Entry[], now: number): number | null {
  const { start, end } = localDayBounds(now)
  let latest: number | null = null
  for (const e of entries) {
    if (!isVitaminD(e) || e.startAt < start || e.startAt >= end) continue
    if (latest === null || e.startAt > latest) latest = e.startAt
  }
  return latest
}

/**
 * Given today → `given`. Not given and the reminder time (minutes after local midnight) has
 * passed → `due` (amber tile + banner). Otherwise `pending`.
 */
export function vitaminDStatus(
  givenTodayAt: number | null,
  reminderMin: number,
  now: number,
): VitaminDStatus {
  if (givenTodayAt !== null) return 'given'
  return now >= atLocalTime(now, reminderMin) ? 'due' : 'pending'
}
