import { db } from './db'
import { addEntry, runningEntry } from './entries'
import type { EntryOfType } from './types'

type SleepEntry = EntryOfType<'sleep'>

/** Starts the sleep timer (an entry with no end time) and returns its id. */
export async function startSleep(startAt = Date.now()): Promise<number> {
  return addEntry({ type: 'sleep', startAt, details: {} }, startAt)
}

export async function getRunningSleep(): Promise<SleepEntry | null> {
  return (await runningEntry('sleep')) ?? null
}

/**
 * Changes a sleep entry from its stored row inside one transaction, so a quick chip tap and
 * "Woke up" never overwrite each other. `change` returns the new entry, or null to keep it.
 */
export async function updateSleep(
  id: number,
  change: (sleep: SleepEntry) => SleepEntry | null,
  now = Date.now(),
): Promise<void> {
  await db.transaction('rw', db.entries, async () => {
    const entry = await db.entries.get(id)
    if (entry?.type !== 'sleep') return
    const next = change(entry)
    if (next) await db.entries.put({ ...next, updatedAt: now })
  })
}
