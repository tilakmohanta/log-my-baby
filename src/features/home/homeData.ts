import { entriesForDay, latestEntry, runningEntry } from '../../db/entries'
import { getNextFeed } from '../../db/nextFeed'
import type { BreastFeedDetails, EntryOfType, NextFeed } from '../../db/types'
import { lastGivenToday } from './vitaminD'

export interface HomeData {
  lastFeed: EntryOfType<'feed'> | null
  runningFeed: EntryOfType<'feed'> | null
  lastBreastFeed: BreastFeedDetails | null
  lastDiaper: EntryOfType<'diaper'> | null
  lastSleep: EntryOfType<'sleep'> | null
  runningSleep: EntryOfType<'sleep'> | null
  runningBurp: EntryOfType<'burp'> | null
  vitaminDGivenAt: number | null
  nextFeed: NextFeed | null
}

/** Everything Home shows, for the local day containing `dayTs`. Used as a live query. */
export async function loadHomeData(dayTs: number): Promise<HomeData> {
  const [
    lastFeed,
    runningFeed,
    lastBreast,
    lastDiaper,
    lastSleep,
    runningSleep,
    runningBurp,
    medicine,
    nextFeed,
  ] = await Promise.all([
    latestEntry('feed', { completedOnly: true }),
    runningEntry('feed'),
    latestEntry('feed', { completedOnly: true, where: (e) => e.details.method === 'breast' }),
    latestEntry('diaper'),
    latestEntry('sleep', { completedOnly: true }),
    runningEntry('sleep'),
    runningEntry('burp'),
    entriesForDay(dayTs, 'medicine'),
    getNextFeed(),
  ])
  return {
    lastFeed: lastFeed ?? null,
    runningFeed: runningFeed ?? null,
    lastBreastFeed: lastBreast?.details.method === 'breast' ? lastBreast.details : null,
    lastDiaper: lastDiaper ?? null,
    lastSleep: lastSleep ?? null,
    runningSleep: runningSleep ?? null,
    runningBurp: runningBurp ?? null,
    vitaminDGivenAt: lastGivenToday(medicine, dayTs),
    nextFeed,
  }
}
