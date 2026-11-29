import { db } from './db'
import { NEXT_FEED_ID, type NextFeed } from './types'

export async function getNextFeed(): Promise<NextFeed | null> {
  const row = await db.nextFeed.get(NEXT_FEED_ID)
  if (!row) return null
  // Rows saved before phase 5 have no handledDueAt.
  return { ...row, handledDueAt: row.handledDueAt ?? null }
}

export async function setNextFeed(next: Omit<NextFeed, 'id'>): Promise<void> {
  await db.nextFeed.put({ ...next, id: NEXT_FEED_ID })
}

/** Starts a fresh countdown round (after a feed is saved): on, not snoozed, not handled. */
export async function startNextFeed(dueAt: number, intervalMin: number): Promise<void> {
  await setNextFeed({ dueAt, intervalMin, snoozedUntil: null, off: false, handledDueAt: null })
}
