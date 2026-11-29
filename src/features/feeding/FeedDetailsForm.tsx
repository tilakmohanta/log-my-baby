import { useId, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Chip } from '../../components/Chip'
import { ChipGroup, type ChipOption } from '../../components/ChipGroup'
import { IntervalPicker } from '../../components/IntervalPicker'
import { Stepper } from '../../components/Stepper'
import { startBurp } from '../../db/burps'
import { saveFeed } from '../../db/feeds'
import { startNextFeed } from '../../db/nextFeed'
import type {
  BottleFeedDetails,
  BreastFeedDetails,
  BreastSide,
  FeedDetails,
  Settings,
} from '../../db/types'
import { formatClock, formatTimer } from '../../lib/time'
import styles from './FeedDetailsForm.module.css'
import { activeElapsedMs, nextFeedDueAt, type FeedEntry, type FeedMethod } from './feedLogic'
import { nextStartSide } from './startSide'
import { SIDE_LABEL } from './useStopFeed'

const MILKS: ChipOption<BottleFeedDetails['milk']>[] = [
  { value: 'pumped', label: 'Pumped breast milk' },
  { value: 'formula', label: 'Formula' },
  { value: 'mixed', label: 'Mixed' },
]
const TOP_UPS: ChipOption<BreastFeedDetails['topUp']>[] = [
  { value: 'none', label: 'No top-up' },
  { value: 'pumped', label: 'Pumped milk' },
  { value: 'formula', label: 'Formula' },
]
const BOTTLE_QUICK = [30, 60, 90, 120]
const TOP_UP_QUICK = [10, 20, 30, 60]
const TOP_UP_DEFAULT_ML = 30
const ML = { min: 0, max: 400, step: 5 }
const SIDE_MAX_SEC = 3 * 3600

const formatMl = (ml: number) => `${ml} ml`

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

  const [method, setMethod] = useState<FeedMethod>(original.method)
  // Breast
  const [leftSec, setLeftSec] = useState(() =>
    original.method === 'breast' ? original.leftSec : startSide === 'left' ? totalSec : 0,
  )
  const [rightSec, setRightSec] = useState(() =>
    original.method === 'breast' ? original.rightSec : startSide === 'right' ? totalSec : 0,
  )
  const [topUp, setTopUp] = useState<BreastFeedDetails['topUp']>(
    original.method === 'breast' ? original.topUp : 'none',
  )
  const [topUpMl, setTopUpMl] = useState(() =>
    original.method === 'breast' && original.topUpMl > 0 ? original.topUpMl : TOP_UP_DEFAULT_ML,
  )
  // Bottle
  const [milk, setMilk] = useState<BottleFeedDetails['milk']>(
    original.method === 'bottle' ? original.milk : 'pumped',
  )
  const [amountMl, setAmountMl] = useState(() =>
    original.method === 'bottle' ? original.amountMl : lastBottleMl,
  )
  const [leftoverOn, setLeftoverOn] = useState(
    original.method === 'bottle' && original.leftoverMl > 0,
  )
  const [leftoverMl, setLeftoverMl] = useState(() =>
    original.method === 'bottle' ? original.leftoverMl : 0,
  )
  // Both
  const [intervalMin, setIntervalMin] = useState(settings.feedIntervalMin)
  const [notesOpen, setNotesOpen] = useState(Boolean(feed.notes))
  const [notes, setNotes] = useState(feed.notes ?? '')
  const [saving, setSaving] = useState(false)

  const breast = method === 'breast'
  const lastSide: BreastSide =
    original.method === 'breast' ? original.lastSide : leftSec >= rightSec ? 'left' : 'right'
  const nextSide = nextStartSide({ leftSec, rightSec, lastSide }) ?? 'left'

  const buildDetails = (): FeedDetails => {
    const { pausedIntervals } = original
    if (breast) {
      return {
        method: 'breast',
        leftSec,
        rightSec,
        lastSide,
        segments:
          original.method === 'breast'
            ? original.segments
            : [{ side: lastSide, startAt: feed.startAt }],
        topUp,
        topUpMl: topUp === 'none' ? 0 : topUpMl,
        pausedIntervals,
      }
    }
    return {
      method: 'bottle',
      milk,
      amountMl,
      leftoverMl: leftoverOn ? Math.min(leftoverMl, amountMl) : 0,
      pausedIntervals,
    }
  }

  const save = async () => {
    if (saving) return
    setSaving(true)
    const now = Date.now()
    const trimmed = notes.trim()
    const saved: FeedEntry = { ...feed, details: buildDetails(), notes: trimmed || undefined }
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
          onClick={() => setMethod(breast ? 'bottle' : 'breast')}
        >
          {breast ? 'Was it a bottle? Change' : 'Was it breast? Change'}
        </button>
      </section>

      <section className={styles.form} aria-label="Feed details">
        <div className={styles.fields}>
          {breast ? (
            <>
              <div className={styles.sideRow}>
                <div className={styles.sideBox}>
                  <span className={styles.boxLabel}>LEFT</span>
                  <Stepper
                    label="Left side time"
                    value={leftSec}
                    min={0}
                    max={SIDE_MAX_SEC}
                    step={60}
                    format={(s) => formatTimer(s * 1000)}
                    compact
                    onChange={setLeftSec}
                  />
                </div>
                <div className={styles.sideBox}>
                  <span className={styles.boxLabel}>RIGHT</span>
                  <Stepper
                    label="Right side time"
                    value={rightSec}
                    min={0}
                    max={SIDE_MAX_SEC}
                    step={60}
                    format={(s) => formatTimer(s * 1000)}
                    compact
                    onChange={setRightSec}
                  />
                </div>
                <div className={styles.nextBox}>
                  <span className={styles.nextLabel}>NEXT TIME START WITH</span>
                  <span className={styles.nextSide}>{SIDE_LABEL[nextSide]}</span>
                </div>
              </div>
              <ChipGroup
                label="Top-up bottle after?"
                options={TOP_UPS}
                value={topUp}
                onChange={setTopUp}
              />
              {topUp !== 'none' && (
                <AmountRow
                  label="Top-up amount"
                  value={topUpMl}
                  quick={TOP_UP_QUICK}
                  onChange={setTopUpMl}
                />
              )}
            </>
          ) : (
            <>
              <ChipGroup
                label="What was in the bottle?"
                options={MILKS}
                value={milk}
                onChange={setMilk}
              />
              <span className={styles.sectionLabel}>How much did she drink?</span>
              <AmountRow
                label="Bottle amount"
                value={amountMl}
                quick={BOTTLE_QUICK}
                onChange={setAmountMl}
              />
              <div className={styles.inline}>
                <Chip selected={leftoverOn} onClick={() => setLeftoverOn(!leftoverOn)}>
                  Some left over
                </Chip>
                {leftoverOn && (
                  <Stepper
                    label="Left over"
                    value={leftoverMl}
                    min={0}
                    max={amountMl}
                    step={ML.step}
                    format={formatMl}
                    onChange={setLeftoverMl}
                  />
                )}
              </div>
            </>
          )}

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

interface AmountRowProps {
  label: string
  value: number
  quick: number[]
  onChange: (ml: number) => void
}

/** A 5 ml stepper with quick-pick chips. */
function AmountRow({ label, value, quick, onChange }: AmountRowProps) {
  return (
    <div className={styles.amount}>
      <Stepper
        label={label}
        value={value}
        min={ML.min}
        max={ML.max}
        step={ML.step}
        format={formatMl}
        onChange={onChange}
      />
      <div className={styles.quick}>
        {quick.map((ml) => (
          <Chip
            key={ml}
            selected={value === ml}
            onClick={() => onChange(ml)}
            aria-label={`${ml} ml`}
          >
            {ml}
          </Chip>
        ))}
      </div>
    </div>
  )
}
