import { saveFeed } from '../../db/feeds'
import type { BreastSide } from '../../db/types'
import { isPaused, pause, resume, switchSide, type FeedEntry } from './feedLogic'

/** Live-timer actions: each one stamps the current time and saves. */

export async function togglePauseFeed(feed: FeedEntry): Promise<void> {
  const at = Date.now()
  const details = isPaused(feed.details) ? resume(feed.details, at) : pause(feed.details, at)
  await saveFeed({ ...feed, details }, at)
}

export async function switchFeedSide(feed: FeedEntry, side: BreastSide): Promise<void> {
  if (feed.details.method !== 'breast') return
  const at = Date.now()
  await saveFeed({ ...feed, details: switchSide(feed.details, side, at) }, at)
}
