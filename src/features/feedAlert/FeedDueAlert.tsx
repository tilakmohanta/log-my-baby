import { useEffect, useId, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { latestEntry, runningEntry } from '../../db/entries'
import { getNextFeed, setNextFeed } from '../../db/nextFeed'
import type { NextFeed } from '../../db/types'
import { playChime } from '../../lib/chime'
import { formatAgo, formatClock, formatDuration } from '../../lib/time'
import { useLiveQuery } from '../../lib/useLiveQuery'
import { useNow } from '../../lib/useNow'
import { useSettings } from '../../store/settings'
import { feedDetail } from '../home/tileDetails'
import styles from './FeedDueAlert.module.css'
import { chimeDue, dismiss, getFeedAlert, snooze, type FeedAlert } from './feedAlert'

/** How often the overlay checks whether the feed has become due. */
const TICK_MS = 5_000

async function loadAlertData() {
  const [nextFeed, runningFeed, lastFeed] = await Promise.all([
    getNextFeed(),
    runningEntry('feed'),
    latestEntry('feed', { completedOnly: true }),
  ])
  return { nextFeed, feedRunning: Boolean(runningFeed), lastFeed: lastFeed ?? null }
}

/**
 * S14: full-screen feed-due alert over every screen after setup, with a chime that repeats
 * every 2 minutes until it is handled. All state is in the nextFeed record.
 */
export function FeedDueAlert() {
  const data = useLiveQuery(loadAlertData)
  const { settings } = useSettings()
  const now = useNow(TICK_MS)

  const alert =
    data && settings
      ? getFeedAlert(data.nextFeed, now, {
          alertsOn: settings.alertsOn,
          feedRunning: data.feedRunning,
        })
      : null

  useChime(alert, now, settings?.chimeVolume ?? 0)

  if (!alert || !data?.nextFeed || !settings) return null
  return (
    <FeedDueOverlay
      alert={alert}
      nextFeed={data.nextFeed}
      lastFedLine={
        data.lastFeed
          ? `Last fed ${formatAgo(now - data.lastFeed.startAt)} · ${feedDetail(data.lastFeed.details, settings.units)}`
          : null
      }
    />
  )
}

/** Plays the chime when a firing starts, then every 2 minutes while it stays open. */
function useChime(alert: FeedAlert | null, now: number, volume: number): void {
  // Survives re-renders and StrictMode's double effects, so one firing never chimes twice.
  const last = useRef<{ key: string; at: number } | null>(null)
  const key = alert?.key ?? null

  useEffect(() => {
    if (key === null) {
      last.current = null
      return
    }
    const lastAt = last.current?.key === key ? last.current.at : null
    if (!chimeDue(lastAt, now)) return
    last.current = { key, at: now }
    playChime(volume)
  }, [key, now, volume])
}

interface FeedDueOverlayProps {
  alert: FeedAlert
  nextFeed: NextFeed
  lastFedLine: string | null
}

function FeedDueOverlay({ alert, nextFeed, lastFedLine }: FeedDueOverlayProps) {
  const navigate = useNavigate()
  const titleId = useId()
  const overdue = alert.level === 'overdue'

  const startFeeding = async () => {
    await setNextFeed(dismiss(nextFeed))
    navigate('/feeding')
  }

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className={[styles.overlay, overdue ? styles.overdue : styles.due].join(' ')}
      data-level={alert.level}
    >
      <div className={styles.content}>
        <h2 id={titleId} className={styles.title}>
          Feed due
        </h2>
        {lastFedLine && <p className={styles.lastFed}>{lastFedLine}</p>}
        <p className={styles.status}>
          {overdue
            ? `Overdue by ${formatDuration(alert.overdueMs)}`
            : `Due ${formatClock(alert.dueAt)}`}
        </p>
      </div>
      <div className={styles.actions}>
        <button
          type="button"
          className={styles.dismiss}
          onClick={() => void setNextFeed(dismiss(nextFeed))}
        >
          Dismiss
        </button>
        <button
          type="button"
          className={styles.snooze}
          onClick={() => void setNextFeed(snooze(nextFeed, Date.now()))}
        >
          Snooze 15 min
        </button>
        <button
          type="button"
          className={styles.start}
          autoFocus
          onClick={() => void startFeeding()}
        >
          Start feeding
        </button>
      </div>
    </div>
  )
}
