import { db } from './db'
import { addEntry, latestEntry, runningEntry, updateEntry } from './entries'
import type { BurpDetails, EntryOfType } from './types'

type BurpEntry = EntryOfType<'burp'>

/** Defaults for a new burp timer, so "Stop & save" alone always works. */
export const NEW_BURP_DETAILS: BurpDetails = { result: 'good', count: 0, spitUp: 'none' }

export async function getRunningBurp(): Promise<BurpEntry | null> {
  return (await runningEntry('burp')) ?? null
}

/**
 * Starts the burp timer and returns its id. After a feed, pass `feedId` so the burp is linked
 * to it. A burp timer that is already running is reused (and linked, if it wasn't yet).
 */
export async function startBurp(
  options: { feedId?: number } = {},
  now = Date.now(),
): Promise<number> {
  const { feedId } = options
  const running = await getRunningBurp()
  if (running?.id !== undefined) {
    if (feedId !== undefined && running.linkedEntryId === undefined) {
      await updateEntry({ ...running, linkedEntryId: feedId }, now)
    }
    return running.id
  }
  return addEntry(
    {
      type: 'burp',
      startAt: now,
      details: { ...NEW_BURP_DETAILS },
      ...(feedId !== undefined ? { linkedEntryId: feedId } : {}),
    },
    now,
  )
}

/**
 * Changes a burp's details inside one transaction, from the stored row, so quick taps
 * (count, result, spit-up) never overwrite each other.
 */
async function patchBurpDetails(
  id: number,
  patch: (details: BurpDetails) => Partial<BurpDetails>,
  now: number,
): Promise<void> {
  await db.transaction('rw', db.entries, async () => {
    const entry = await db.entries.get(id)
    if (entry?.type !== 'burp') return
    await db.entries.put({
      ...entry,
      details: { ...entry.details, ...patch(entry.details) },
      updatedAt: now,
    })
  })
}

/** One more tap on "Burped!". */
export async function addBurpTap(id: number, now = Date.now()): Promise<void> {
  await patchBurpDetails(id, (d) => ({ count: d.count + 1 }), now)
}

/** Sets the result or spit-up of a burp. */
export async function setBurpDetails(
  id: number,
  values: Partial<Pick<BurpDetails, 'result' | 'spitUp'>>,
  now = Date.now(),
): Promise<void> {
  await patchBurpDetails(id, () => values, now)
}

/** Stops the burp timer at `endAt` (never before it started), from the stored row. */
export async function stopBurp(id: number, endAt = Date.now()): Promise<void> {
  await db.transaction('rw', db.entries, async () => {
    const entry = await db.entries.get(id)
    if (entry?.type !== 'burp') return
    await db.entries.put({ ...entry, endAt: Math.max(entry.startAt, endAt), updatedAt: endAt })
  })
}

/** A burp this long after a feed started still belongs to that feed. */
const BURP_LINK_WINDOW_MS = 60 * 60_000

/** The feed a burp logged after the fact followed: the latest feed started within 60 min before. */
export async function feedBefore(at: number): Promise<number | undefined> {
  const feed = await latestEntry('feed', { where: (e) => e.startAt <= at })
  return feed && at - feed.startAt <= BURP_LINK_WINDOW_MS ? feed.id : undefined
}
