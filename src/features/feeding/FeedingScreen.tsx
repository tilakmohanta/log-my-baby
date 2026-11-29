import { useSearchParams } from 'react-router-dom'
import { getRunningFeed } from '../../db/feeds'
import { useLiveQuery } from '../../lib/useLiveQuery'
import { FeedChoose } from './FeedChoose'
import { FeedTimer } from './FeedTimer'

/**
 * S3. Shows the live timer while a feed runs (also after a reload), otherwise Step 1 Choose.
 * `?choose=1` is the timer's back arrow: Choose again, to change the type of the running feed.
 */
export function FeedingScreen() {
  const running = useLiveQuery(getRunningFeed)
  const [params] = useSearchParams()
  if (running === undefined) return null
  if (running && params.get('choose') !== '1') return <FeedTimer feed={running} />
  return <FeedChoose running={running} />
}
