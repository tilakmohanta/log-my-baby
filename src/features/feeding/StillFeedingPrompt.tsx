import { useId, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { TimeDialog } from '../../components/TimeDialog'
import { getRunningFeed } from '../../db/feeds'
import { formatDuration } from '../../lib/time'
import { useLiveQuery } from '../../lib/useLiveQuery'
import { useNow } from '../../lib/useNow'
import { useSession } from '../../store/session'
import styles from './StillFeedingPrompt.module.css'
import { activeElapsedMs, STILL_FEEDING_AFTER_MS } from './feedLogic'
import { useStopFeed } from './useStopFeed'

/** "Still feeding" waits this long before asking again. */
const SNOOZE_MS = 30 * 60_000

/** Flow F: when a feed timer has run over an hour, ask whether she is still feeding. */
export function StillFeedingPrompt() {
  const feed = useLiveQuery(getRunningFeed)
  const now = useNow(15_000)
  const snooze = useSession((s) => s.stillFeedingSnooze)
  const snoozeStillFeeding = useSession((s) => s.snoozeStillFeeding)
  const stop = useStopFeed()
  const { pathname } = useLocation()
  const messageId = useId()
  const [pickingEnd, setPickingEnd] = useState(false)

  if (!feed || feed.id === undefined) return null
  const elapsed = activeElapsedMs(feed, now)
  const snoozed = snooze?.feedId === feed.id && now < snooze.until
  if (elapsed <= STILL_FEEDING_AFTER_MS || snoozed || pathname.endsWith('/details')) return null

  if (pickingEnd) {
    return (
      <TimeDialog
        title="When did she stop feeding?"
        label="End time"
        initial={now}
        saveLabel="Stop"
        onSave={async (endAt) => {
          if (endAt < feed.startAt) return 'That is before the feed started.'
          setPickingEnd(false)
          await stop(feed, endAt)
          return null
        }}
        onCancel={() => setPickingEnd(false)}
      />
    )
  }

  return (
    <div className={styles.backdrop}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={messageId}
        className={styles.dialog}
      >
        <p id={messageId} className={styles.message}>
          Feeding timer still running ({formatDuration(elapsed)}). Still feeding?
        </p>
        <div className={styles.actions}>
          <button type="button" className={styles.stop} onClick={() => void stop(feed)}>
            Stop now
          </button>
          <button type="button" className={styles.secondary} onClick={() => setPickingEnd(true)}>
            Stop at…
          </button>
          <button
            type="button"
            className={styles.primary}
            autoFocus
            onClick={() => snoozeStillFeeding(feed.id!, Date.now() + SNOOZE_MS)}
          >
            Still feeding
          </button>
        </div>
      </div>
    </div>
  )
}
