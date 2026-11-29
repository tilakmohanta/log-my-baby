import { useCallback } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { getFeed, lastBottleMl } from '../../db/feeds'
import { useLiveQuery } from '../../lib/useLiveQuery'
import { useSettings } from '../../store/settings'
import { FeedDetailsForm } from './FeedDetailsForm'
import { loadChooseData } from './feedingData'

/** S4 route: loads the stopped feed and the defaults, then shows the form. */
export function FeedDetailsScreen() {
  const id = Number(useParams().id)
  const { settings } = useSettings()
  const fallbackMl = settings?.defaultBottleMl ?? 60

  const query = useCallback(async () => {
    const [feed, bottleMl, choose] = await Promise.all([
      getFeed(id),
      lastBottleMl(fallbackMl),
      loadChooseData(),
    ])
    return { feed, bottleMl, startSide: choose.startSide }
  }, [id, fallbackMl])
  const data = useLiveQuery(query)

  if (!settings || data === undefined) return null
  // Unknown id, or the timer is still running: back to S3.
  if (!data.feed || data.feed.endAt === undefined) return <Navigate to="/feeding" replace />

  return (
    <FeedDetailsForm
      key={data.feed.id}
      feed={data.feed}
      settings={settings}
      lastBottleMl={data.bottleMl}
      startSide={data.startSide}
    />
  )
}
