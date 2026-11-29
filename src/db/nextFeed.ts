import { db } from './db'
import { NEXT_FEED_ID, type NextFeed } from './types'

export async function getNextFeed(): Promise<NextFeed | null> {
  return (await db.nextFeed.get(NEXT_FEED_ID)) ?? null
}

export async function setNextFeed(next: Omit<NextFeed, 'id'>): Promise<void> {
  await db.nextFeed.put({ ...next, id: NEXT_FEED_ID })
}
