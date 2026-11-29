import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BackIcon } from '../../assets/icons/BackIcon'
import { BottleIcon } from '../../assets/icons/BottleIcon'
import { PauseIcon } from '../../assets/icons/PauseIcon'
import { PlayIcon } from '../../assets/icons/PlayIcon'
import { StopIcon } from '../../assets/icons/StopIcon'
import { TimeDialog } from '../../components/TimeDialog'
import { saveFeed } from '../../db/feeds'
import { switchFeedSide, togglePauseFeed } from './feedActions'
import type { BreastSide } from '../../db/types'
import { formatClock, formatTimer } from '../../lib/time'
import { useNow } from '../../lib/useNow'
import {
  activeElapsedMs,
  currentSide,
  isPaused,
  moveStart,
  sideTotalsMs,
  type FeedEntry,
} from './feedLogic'
import styles from './FeedTimer.module.css'
import { useStopFeed } from './useStopFeed'

const SIDES: BreastSide[] = ['left', 'right']

/**
 * S3 Step 2: the live feed timer. Every number is worked out from the stored timestamps;
 * `useNow` only re-renders once a second.
 */
export function FeedTimer({ feed }: { feed: FeedEntry }) {
  const navigate = useNavigate()
  const stop = useStopFeed()
  const now = useNow(1000)
  const [editingStart, setEditingStart] = useState(false)

  const { details } = feed
  const paused = isPaused(details)
  const breast = details.method === 'breast'
  const typeLabel = breast ? 'Breast' : 'Bottle'

  const saveStart = async (ts: number) => {
    const result = moveStart(feed, ts, Date.now())
    if (!result.ok) return result.error
    await saveFeed(result.entry)
    setEditingStart(false)
    return null
  }

  return (
    <div className={styles.page}>
      <section className={styles.main}>
        <div className={styles.top}>
          <button
            type="button"
            className={styles.back}
            aria-label="Change feeding type"
            onClick={() => navigate('/feeding?choose=1')}
          >
            <BackIcon size={22} strokeWidth={2.2} />
          </button>
          <span className={styles.status} role="status">
            <span className={styles.dot} />
            {paused ? 'Paused' : 'Feeding'} · {typeLabel}
          </span>
        </div>

        <div className={styles.clock}>
          <span className={styles.label}>FEEDING FOR</span>
          <span className={styles.time} aria-label="Feeding time">
            {formatTimer(activeElapsedMs(feed, now))}
          </span>
          <span className={styles.started}>
            Started {formatClock(feed.startAt)} ·{' '}
            <button type="button" className={styles.link} onClick={() => setEditingStart(true)}>
              Edit start time
            </button>
          </span>
        </div>

        <div className={styles.actions}>
          <button type="button" className={styles.pause} onClick={() => void togglePauseFeed(feed)}>
            {paused ? <PlayIcon size={22} /> : <PauseIcon size={22} />}
            {paused ? 'Resume' : 'Pause'}
          </button>
          <button type="button" className={styles.stop} onClick={() => void stop(feed)}>
            <StopIcon size={22} />
            STOP
          </button>
        </div>
      </section>

      {details.method === 'breast' ? (
        <section aria-label="Breast side" className={styles.sides}>
          <span className={styles.label}>BREAST SIDE · tap to switch</span>
          <div className={styles.sideGrid}>
            {SIDES.map((side) => {
              const active = currentSide(details) === side
              const ms = sideTotalsMs(details, feed.startAt, now)[side]
              return (
                <button
                  key={side}
                  type="button"
                  aria-pressed={active}
                  className={[styles.side, active ? styles.sideActive : ''].join(' ')}
                  onClick={() => void switchFeedSide(feed, side)}
                >
                  <span className={styles.sideTag}>{active ? 'FEEDING NOW' : 'Tap to switch'}</span>
                  <span className={styles.sideName}>{side.toUpperCase()}</span>
                  <span className={styles.sideTime}>{formatTimer(ms)}</span>
                </button>
              )
            })}
          </div>
        </section>
      ) : (
        <section aria-label="Bottle feed" className={styles.bottle}>
          <span className={styles.bottleIcon}>
            <BottleIcon size={54} strokeWidth={1.8} />
          </span>
          <span className={styles.bottleTitle}>Bottle feed</span>
          <span className={styles.bottleText}>
            Tap STOP when she&apos;s done. You&apos;ll add what was in the bottle and how much she
            drank.
          </span>
        </section>
      )}

      {editingStart && (
        <TimeDialog
          title="When did the feed start?"
          label="Start time"
          initial={feed.startAt}
          onSave={saveStart}
          onCancel={() => setEditingStart(false)}
        />
      )}
    </div>
  )
}
