import { addEntry, getEntry, latestEntry, runningEntry, updateEntry } from './entries'
import type { EntryOfType, FeedDetails } from './types'

type FeedEntry = EntryOfType<'feed'>

/** Starts a feed timer (an entry with no end time) and returns its id. */
export async function startFeed(details: FeedDetails, startAt = Date.now()): Promise<number> {
  return addEntry({ type: 'feed', startAt, details }, startAt)
}

export async function getRunningFeed(): Promise<FeedEntry | null> {
  return (await runningEntry('feed')) ?? null
}

export async function getFeed(id: number): Promise<FeedEntry | null> {
  const entry = await getEntry(id)
  return entry?.type === 'feed' ? entry : null
}

export async function saveFeed(feed: FeedEntry, now = Date.now()): Promise<void> {
  await updateEntry(feed, now)
}

/** The amount of the last bottle (the S4 default), or `fallback` if there was none. */
export async function lastBottleMl(fallback: number): Promise<number> {
  const last = await latestEntry('feed', {
    completedOnly: true,
    where: (e) => e.details.method === 'bottle',
  })
  return last?.details.method === 'bottle' ? last.details.amountMl : fallback
}
