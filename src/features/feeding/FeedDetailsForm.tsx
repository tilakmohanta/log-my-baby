import { useId, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { IntervalPicker } from '../../components/IntervalPicker'
import { startBurp } from '../../db/burps'
import { saveFeed } from '../../db/feeds'
import { startNextFeed } from '../../db/nextFeed'
import type { BreastSide, Settings } from '../../db/types'
import { formatClock } from '../../lib/time'
import styles from './FeedDetailsForm.module.css'
import { FeedFields } from './FeedFields'
import {
  buildFeedDetails,
  feedFieldsFrom,
  feedLastSide,
  type FeedFieldsValue,
} from './feedFieldsLogic'
import { activeElapsedMs, nextFeedDueAt, type FeedEntry } from './feedLogic'
import { nextStartSide } from './startSide'

interface FeedDetailsFormProps {
  feed: FeedEntry
  settings: Settings
  /** Default bottle amount: the last bottle's, or the setting. */
  lastBottleMl: number
  /** Where to put the time if a bottle feed is changed to breast. */
  startSide: BreastSide
}

/** S4: details after Stop. Every field has a default, so Save alone always works. */
export function FeedDetailsForm({ feed, settings, lastBottleMl, startSide }: FeedDetailsFormProps) {
  const navigate = useNavigate()
  const notesId = useId()
  const original = feed.details
  const totalSec = Math.round(activeElapsedMs(feed, feed.endAt!) / 1000)

  const [fields, setFields] = useState<FeedFieldsValue>(() =>
    feedFieldsFrom(original, { totalSec, startSide, bottleMl: lastBottleMl }),
  )
  const [intervalMin, setIntervalMin] = useState(settings.feedIntervalMin)
  const [notesOpen, setNotesOpen] = useState(Boolean(feed.notes))
  const [notes, setNotes] = useState(feed.notes ?? '')
  const [saving, setSaving] = useState(false)

  const breast = fields.method === 'breast'
  const nextSide =
    nextStartSide({
      leftSec: fields.leftSec,
      rightSec: fields.rightSec,
      lastSide: feedLastSide(fields, original),
    }) ?? 'left'
  const patch = (change: Partial<FeedFieldsValue>) => setFields((f) => ({ ...f, ...change }))

  const save = async () => {
    if (saving) return
    setSaving(true)
    const now = Date.now()
    const trimmed = notes.trim()
    const saved: FeedEntry = {
      ...feed,
      details: buildFeedDetails(fields, original, feed.startAt),
      notes: trimmed || undefined,
    }
    await saveFeed(saved, now)
    // A fresh round, so an early feed resets the countdown and any alert state.
    await startNextFeed(nextFeedDueAt(saved, intervalMin, settings.countFrom), intervalMin)
    if (feed.id !== undefined) await startBurp({ feedId: feed.id })
    navigate('/burp', { replace: true })
  }

  const minutes = Math.max(1, Math.round(totalSec / 60))

  return (
    <div className={styles.page}>
      <section className={styles.summary}>
        <div className={styles.done}>
          <span className={styles.doneLabel}>
            {breast ? 'BREASTFEED DONE' : 'BOTTLE FEED DONE'}
          </span>
          <span className={styles.doneTime}>{minutes} min</span>
          <span className={styles.doneRange}>
            {formatClock(feed.startAt)} – {formatClock(feed.endAt!)}
          </span>
        </div>
        <button
          type="button"
          className={styles.swap}
          onClick={() => patch({ method: breast ? 'bottle' : 'breast' })}
        >
          {breast ? 'Was it a bottle? Change' : 'Was it breast? Change'}
        </button>
      </section>

      <section className={styles.form} aria-label="Feed details">
        <div className={styles.fields}>
          <FeedFields value={fields} onChange={patch} nextSide={nextSide} />

          {notesOpen ? (
            <div className={styles.notes}>
              <label htmlFor={notesId} className={styles.sectionLabel}>
                Notes
              </label>
              <textarea
                id={notesId}
                className={styles.textarea}
                rows={2}
                placeholder="Spit-up, fussy, sleepy feed…"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          ) : (
            <button type="button" className={styles.addNote} onClick={() => setNotesOpen(true)}>
              + Add note
            </button>
          )}
        </div>

        <div className={styles.footer}>
          <IntervalPicker label="Next feed in" value={intervalMin} onChange={setIntervalMin} />
          <button
            type="button"
            className={styles.save}
            disabled={saving}
            onClick={() => void save()}
          >
            Save
          </button>
        </div>
      </section>
    </div>
  )
}
