import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { BackIcon } from '../../assets/icons/BackIcon'
import { MoonIcon } from '../../assets/icons/MoonIcon'
import { TimeDialog } from '../../components/TimeDialog'
import { getRunningSleep, updateSleep } from '../../db/sleeps'
import { formatClock, formatTimerHms } from '../../lib/time'
import { useLiveQuery } from '../../lib/useLiveQuery'
import { useNow } from '../../lib/useNow'
import { SleepFields } from './SleepFields'
import { moveSleepStart, sleepDurationMs, type SleepEntry } from './sleepLogic'
import styles from './SleepScreen.module.css'
import { useStopSleep } from './useStopSleep'

/** S7 route: the running sleep timer, restored from the database; Home when there is none. */
export function SleepScreen() {
  const sleep = useLiveQuery(getRunningSleep)
  if (sleep === undefined) return null
  if (!sleep) return <Navigate to="/home" replace />
  return <SleepTimer sleep={sleep} />
}

function SleepTimer({ sleep }: { sleep: SleepEntry }) {
  const navigate = useNavigate()
  const stop = useStopSleep()
  const now = useNow(1000)
  const [editingStart, setEditingStart] = useState(false)
  const [busy, setBusy] = useState(false)
  const id = sleep.id

  const saveStart = async (ts: number) => {
    const result = moveSleepStart(sleep, ts, Date.now())
    if (!result.ok) return result.error
    if (id !== undefined) await updateSleep(id, (e) => ({ ...e, startAt: ts }))
    setEditingStart(false)
    return null
  }

  const wokeUp = async () => {
    if (busy) return
    setBusy(true)
    await stop(sleep)
    navigate('/home', { replace: true })
  }

  return (
    <div className={styles.page}>
      <section className={styles.main}>
        <div className={styles.top}>
          <button
            type="button"
            className={styles.back}
            aria-label="Back to Home"
            onClick={() => navigate('/home')}
          >
            <BackIcon size={22} strokeWidth={2.2} />
          </button>
          <span className={styles.status} role="status">
            <MoonIcon size={16} strokeWidth={2.2} />
            Sleeping
          </span>
        </div>

        <div className={styles.clock}>
          <span className={styles.label}>ASLEEP FOR</span>
          <span className={styles.time} aria-label="Asleep for">
            {formatTimerHms(sleepDurationMs(sleep, now))}
          </span>
          <span className={styles.started}>
            Fell asleep {formatClock(sleep.startAt)} ·{' '}
            <button
              type="button"
              className={styles.link}
              aria-label="Edit when she fell asleep"
              onClick={() => setEditingStart(true)}
            >
              Edit
            </button>
          </span>
        </div>
      </section>

      <section className={styles.side} aria-label="Sleep details">
        <SleepFields
          value={sleep.details}
          onChange={(details) => {
            if (id !== undefined) void updateSleep(id, (e) => ({ ...e, details }))
          }}
        />

        <button type="button" className={styles.woke} disabled={busy} onClick={() => void wokeUp()}>
          <span className={styles.wokeTitle}>Woke up</span>
          <span className={styles.wokeSub}>Stops the timer and saves</span>
        </button>
      </section>

      {editingStart && (
        <TimeDialog
          title="When did she fall asleep?"
          label="Fell asleep at"
          initial={sleep.startAt}
          onSave={saveStart}
          onCancel={() => setEditingStart(false)}
        />
      )}
    </div>
  )
}
