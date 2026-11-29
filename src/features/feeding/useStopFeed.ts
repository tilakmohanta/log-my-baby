import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { saveFeed } from '../../db/feeds'
import { stopFeed, type FeedEntry } from './feedLogic'

/** Stops a running feed (now, or at an earlier `endAt`) and opens S4 Details. */
export function useStopFeed() {
  const navigate = useNavigate()
  return useCallback(
    async (feed: FeedEntry, endAt = Date.now()) => {
      await saveFeed(stopFeed(feed, endAt))
      navigate(`/feeding/${feed.id}/details`)
    },
    [navigate],
  )
}

export const SIDE_LABEL = { left: 'Left', right: 'Right' } as const
