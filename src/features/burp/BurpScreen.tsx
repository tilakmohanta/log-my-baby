import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { BackIcon } from '../../assets/icons/BackIcon'
import { addBurpTap, getRunningBurp, setBurpDetails, stopBurp } from '../../db/burps'
import { deleteEntry } from '../../db/entries'
import { getNextFeed } from '../../db/nextFeed'
import type { BurpDetails } from '../../db/types'
import { formatClock, formatTimer } from '../../lib/time'
import { useLiveQuery } from '../../lib/useLiveQuery'
import { useNow } from '../../lib/useNow'
import { useSnackbar } from '../../store/snackbar'
import { RESULT_OPTIONS, SPIT_UP_OPTIONS, type BurpEntry } from './burpLogic'
import styles from './BurpScreen.module.css'

async function loadBurpData() {
  const [burp, nextFeed] = await Promise.all([getRunningBurp(), getNextFeed()])
  return { burp, nextFeed }
}

/** S5 route: the running burp timer, restored from the database; Home when there is none. */
export function BurpScreen() {
  const data = useLiveQuery(loadBurpData)
  if (data === undefined) return null
  if (!data.burp) return <Navigate to="/home" replace />
  const { nextFeed } = data
  const dueAt =
    data.burp.linkedEntryId !== undefined && nextFeed && !nextFeed.off ? nextFeed.dueAt : null
  return <BurpTimer burp={data.burp} feedDueAt={dueAt} />
}

interface BurpTimerProps {
  burp: BurpEntry
  /** After a feed: when the next one is due, for the "Feed saved" banner. */
  feedDueAt: number | null
}

function BurpTimer({ burp, feedDueAt }: BurpTimerProps) {
  const navigate = useNavigate()
  const showSnackbar = useSnackbar((s) => s.show)
  const now = useNow(1000)
  const [busy, setBusy] = useState(false)
  const { details } = burp

  const update = (values: Partial<Pick<BurpDetails, 'result' | 'spitUp'>>) => {
    if (burp.id !== undefined) void setBurpDetails(burp.id, values)
  }

  const finish = async (save: boolean) => {
    if (busy || burp.id === undefined) return
    setBusy(true)
    const id = burp.id
    if (save) {
      await stopBurp(id)
      showSnackbar({ message: 'Burp logged', onUndo: () => void deleteEntry(id) })
    } else {
      await deleteEntry(id)
    }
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
          {feedDueAt !== null && (
            <p role="status" className={styles.banner}>
              Feed saved · next feed due {formatClock(feedDueAt)}
            </p>
          )}
        </div>

        <div className={styles.clock}>
          <span className={styles.label}>BURPING FOR</span>
          <span className={styles.time} aria-label="Burping time">
            {formatTimer(now - burp.startAt)}
          </span>
        </div>

        <button
          type="button"
          className={styles.counter}
          aria-label={`Burped! ${details.count} so far. Tap each time she burps`}
          onClick={() => {
            if (burp.id !== undefined) void addBurpTap(burp.id)
          }}
        >
          <span className={styles.counterText}>
            <span className={styles.counterTitle}>Burped!</span>
            <span className={styles.counterSub}>Tap each time she burps</span>
          </span>
          <span className={styles.count}>{details.count}</span>
        </button>
      </section>

      <section className={styles.panel} aria-label="Burp details">
        <OptionRow
          label="HOW DID IT GO?"
          options={RESULT_OPTIONS}
          value={details.result}
          onChange={(result) => update({ result })}
        />
        <OptionRow
          label="SPIT-UP?"
          options={SPIT_UP_OPTIONS}
          value={details.spitUp}
          onChange={(spitUp) => update({ spitUp })}
        />
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.skip}
            disabled={busy}
            onClick={() => void finish(false)}
          >
            Skip
          </button>
          <button
            type="button"
            className={styles.save}
            disabled={busy}
            onClick={() => void finish(true)}
          >
            Stop &amp; save
          </button>
        </div>
      </section>
    </div>
  )
}

interface OptionRowProps<T> {
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}

function OptionRow<T extends string>({ label, options, value, onChange }: OptionRowProps<T>) {
  return (
    <div role="group" aria-label={label} className={styles.group}>
      <span className={styles.groupLabel}>{label}</span>
      <div className={styles.row}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={option.value === value}
            className={styles.chip}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}
