import { latestEntry } from '../../db/entries'
import type { BreastSide, EntryOfType } from '../../db/types'
import { nextStartSide } from './startSide'

export interface ChooseData {
  lastFeed: EntryOfType<'feed'> | null
  /** The breast side to start with; Left when there has been no breast feed yet. */
  startSide: BreastSide
}

/** What S3 Step 1 shows. Used as a live query. */
export async function loadChooseData(): Promise<ChooseData> {
  const [lastFeed, lastBreast] = await Promise.all([
    latestEntry('feed', { completedOnly: true }),
    latestEntry('feed', { completedOnly: true, where: (e) => e.details.method === 'breast' }),
  ])
  const breast = lastBreast?.details.method === 'breast' ? lastBreast.details : null
  return { lastFeed: lastFeed ?? null, startSide: nextStartSide(breast) ?? 'left' }
}
