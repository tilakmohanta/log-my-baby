import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BackIcon } from '../../assets/icons/BackIcon'
import { BottleIcon } from '../../assets/icons/BottleIcon'
import { HeartIcon } from '../../assets/icons/HeartIcon'
import { lastBottleMl, saveFeed, startFeed } from '../../db/feeds'
import { formatAgo } from '../../lib/time'
import { feedSummary } from './feedSummary'
import { useLiveQuery } from '../../lib/useLiveQuery'
import { useNow } from '../../lib/useNow'
import { useSettings } from '../../store/settings'
import styles from './FeedChoose.module.css'
import { loadChooseData } from './feedingData'
import { newFeedDetails, type FeedEntry, type FeedMethod } from './feedLogic'
import { SIDE_LABEL } from './useStopFeed'

interface FeedChooseProps {
  /** The running feed when we came back from the timer to change its type. */
  running: FeedEntry | null
}

/** S3 Step 1: Breast (direct) or Bottle. Either tap starts the timer at once. */
export function FeedChoose({ running }: FeedChooseProps) {
  const navigate = useNavigate()
  const { settings } = useSettings()
  const data = useLiveQuery(loadChooseData)
  const now = useNow(30_000)
  const [busy, setBusy] = useState(false)

  const start = async (method: FeedMethod) => {
    if (busy || !data || !settings) return
    setBusy(true)
    const ml = await lastBottleMl(settings.defaultBottleMl)
    const at = Date.now()
    if (running) {
      // Changing the type keeps the start time (and any pauses).
      if (running.details.method !== method) {
        const details = newFeedDetails(
          method,
          running.startAt,
          data.startSide,
          ml,
          running.details.pausedIntervals,
        )
        await saveFeed({ ...running, details }, at)
      }
    } else {
      await startFeed(newFeedDetails(method, at, data.startSide, ml), at)
    }
    navigate('/feeding', { replace: true })
  }

  const last = data?.lastFeed
  const units = settings?.units ?? 'ml'
  const lastLine = last
    ? `Last feed: ${feedSummary(last.details, units)} · ${formatAgo(now - (last.endAt ?? last.startAt))}`
    : 'No feeds logged yet'

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <button
          type="button"
          className={styles.back}
          aria-label="Back to Home"
          onClick={() => navigate('/home')}
        >
          <BackIcon size={22} strokeWidth={2.2} />
        </button>
        <h1 className={styles.title}>How is she feeding?</h1>
        {data && <span className={styles.last}>{lastLine}</span>}
      </header>
      <div className={styles.choices}>
        <button
          type="button"
          className={styles.choice}
          disabled={!data || busy}
          onClick={() => void start('breast')}
        >
          <span className={styles.icon}>
            <HeartIcon size={36} />
          </span>
          <span className={styles.text}>
            <span className={styles.name}>Breast (direct)</span>
            <span className={styles.sub}>
              Starts timer · start with{' '}
              <span className={styles.side}>{data ? SIDE_LABEL[data.startSide] : ''}</span>
            </span>
          </span>
        </button>
        <button
          type="button"
          className={styles.choice}
          disabled={!data || busy}
          onClick={() => void start('bottle')}
        >
          <span className={styles.icon}>
            <BottleIcon size={36} />
          </span>
          <span className={styles.text}>
            <span className={styles.name}>Bottle</span>
            <span className={styles.sub}>Starts timer · pumped milk or formula</span>
          </span>
        </button>
      </div>
    </div>
  )
}
