import type { EntryOfType, SleepDetails } from '../../db/types'

export type SleepEntry = EntryOfType<'sleep'>
export type SleepLocation = NonNullable<SleepDetails['location']>
export type FellAsleep = NonNullable<SleepDetails['fellAsleep']>

/** How long she slept (or has been asleep so far, while the timer runs). Never negative. */
export function sleepDurationMs(entry: SleepEntry, now: number): number {
  return Math.max(0, (entry.endAt ?? now) - entry.startAt)
}

/** Stops the sleep at `endAt`, never before it started. */
export function stopSleep(entry: SleepEntry, endAt: number): SleepEntry {
  return { ...entry, endAt: Math.max(entry.startAt, endAt) }
}

export type MoveSleepStartResult = { ok: true; entry: SleepEntry } | { ok: false; error: string }

/** "Fell asleep … · Edit": the new start can't be after now (or after the end, if stopped). */
export function moveSleepStart(
  entry: SleepEntry,
  newStart: number,
  now: number,
): MoveSleepStartResult {
  if (newStart > (entry.endAt ?? now)) return { ok: false, error: 'The start can’t be after now.' }
  return { ok: true, entry: { ...entry, startAt: newStart } }
}

/** Undo of "Woke up": the same sleep running again. */
export function resumeSleep(entry: SleepEntry): SleepEntry {
  const running = { ...entry }
  delete running.endAt
  return running
}

/** "End sleep now?" → Yes: the sleep ends when the feed starts. */
export function endSleepForFeed(sleep: SleepEntry, feedStartAt: number): SleepEntry {
  return stopSleep(sleep, feedStartAt)
}

export const LOCATION_OPTIONS: { value: SleepLocation; label: string }[] = [
  { value: 'crib', label: 'Crib' },
  { value: 'bassinet', label: 'Bassinet' },
  { value: 'arms', label: 'In arms' },
  { value: 'pram', label: 'Pram' },
  { value: 'car-seat', label: 'Car seat' },
]

export const FELL_ASLEEP_OPTIONS: { value: FellAsleep; label: string }[] = [
  { value: 'feeding', label: 'Feeding' },
  { value: 'rocking', label: 'Rocking' },
  { value: 'own', label: 'On her own' },
]
