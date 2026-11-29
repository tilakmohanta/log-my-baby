import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { WakeLockWarning } from '../../components/WakeLockWarning'
import type { Settings } from '../../db/types'
import { burnInOffset } from '../../lib/idle'
import { localDayBounds } from '../../lib/time'
import { useIdle } from '../../lib/useIdle'
import { useLiveQuery } from '../../lib/useLiveQuery'
import { useNow } from '../../lib/useNow'
import { useSettings } from '../../store/settings'
import { loadHomeData } from '../home/homeData'
import { getNextFeedState } from '../home/nextFeedState'
import styles from './GlanceMode.module.css'
import { glanceCountdown, glanceLastFed, glanceRunning } from './glanceLogic'

/**
 * S15: after the glance delay with no touch, cover the screen with the next-feed countdown,
 * the last feed and any running timer. One tap anywhere goes to Home. The feed-due alert is
 * rendered after this (higher z-index), so it still shows over it.
 */
export function GlanceMode() {
  const { settings } = useSettings()
  const delayMs = (settings?.glanceDelaySec ?? 60) * 1000
  const { idle, reset } = useIdle(delayMs, Boolean(settings))
  const navigate = useNavigate()

  if (!idle || !settings) return null
  return (
    <GlanceView
      settings={settings}
      onReturn={() => {
        reset()
        navigate('/home')
      }}
    />
  )
}

/** Mounted only while showing, so its 1 s tick and live query stop when it closes. */
function GlanceView({ settings, onReturn }: { settings: Settings; onReturn: () => void }) {
  const now = useNow(1_000)
  const dayStart = localDayBounds(now).start
  const query = useCallback(() => loadHomeData(dayStart), [dayStart])
  const data = useLiveQuery(query)

  const countdown = data
    ? glanceCountdown(getNextFeedState(data.nextFeed, now, settings.alertLeadMin))
    : null
  const lastFed = data ? glanceLastFed(data, now, settings.units) : null
  const running = data
    ? glanceRunning(
        { feed: data.runningFeed, sleep: data.runningSleep, burp: data.runningBurp },
        now,
      )
    : null
  const { x, y } = burnInOffset(now)

  return (
    <div className={styles.glance} data-testid="glance">
      <button
        type="button"
        className={styles.tap}
        aria-label="Return to Home"
        autoFocus
        onClick={onReturn}
      >
        <span className={styles.content} style={{ transform: `translate(${x}px, ${y}px)` }}>
          {countdown && (
            <>
              <span className={styles.label}>{countdown.label}</span>
              <span className={styles.countdown}>{countdown.value}</span>
            </>
          )}
          {lastFed && <span className={styles.lastFed}>{lastFed}</span>}
          {running && <span className={styles.running}>{running}</span>}
        </span>
      </button>
      <WakeLockWarning className={styles.warning} />
    </div>
  )
}
