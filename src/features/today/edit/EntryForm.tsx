import { useId, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { BackIcon } from '../../../assets/icons/BackIcon'
import { CheckIcon } from '../../../assets/icons/CheckIcon'
import { Chip } from '../../../components/Chip'
import { ChipGroup, type ChipOption } from '../../../components/ChipGroup'
import { ConfirmDialog } from '../../../components/ConfirmDialog'
import { Field } from '../../../components/Field'
import { Stepper } from '../../../components/Stepper'
import { feedBefore } from '../../../db/burps'
import {
  addEntry,
  deleteEntry,
  deleteEntryWithLinked,
  restoreEntries,
  updateEntry,
} from '../../../db/entries'
import { startNextFeed } from '../../../db/nextFeed'
import type { Entry, OtherDetails } from '../../../db/types'
import { formatClock } from '../../../lib/time'
import { useSettings } from '../../../store/settings'
import { useSnackbar } from '../../../store/snackbar'
import { BurpFields } from '../../burp/BurpFields'
import { DiaperFields } from '../../diaper/DiaperFields'
import { FeedFields } from '../../feeding/FeedFields'
import { feedLastSide, type FeedFieldsValue } from '../../feeding/feedFieldsLogic'
import { nextFeedDueAt, type FeedMethod } from '../../feeding/feedLogic'
import { nextStartSide } from '../../feeding/startSide'
import { SleepFields } from '../../sleep/SleepFields'
import { OTHER_LABELS } from '../todayLogic'
import {
  EDIT_TYPES,
  buildEntry,
  formStartAt,
  isSingleTime,
  otherHasValue,
  otherUnit,
  resolveTimes,
  type EditType,
  type EntryFormState,
} from './entryFormLogic'
import styles from './EntryForm.module.css'

const METHODS: ChipOption<FeedMethod>[] = [
  { value: 'breast', label: 'Breast (direct)' },
  { value: 'bottle', label: 'Bottle' },
]

const VALUE_LABEL: Record<OtherDetails['label'], string> = {
  pumping: 'Amount',
  bath: '',
  temperature: 'Temperature',
  weight: 'Weight',
  note: 'Note',
}

const TYPE_LABEL: Record<EditType, string> = {
  feed: 'Feed',
  diaper: 'Diaper',
  sleep: 'Sleep',
  burp: 'Burp',
  vitd: 'Vitamin D',
  other: 'Entry',
}

interface EntryFormProps {
  /** The saved entry when editing; null when adding. */
  original: Entry | null
  initial: EntryFormState
}

/**
 * S11 Add / Edit entry: type, start and end time (one time for diaper, Vitamin D and other),
 * the same fields as the type's own screen, and notes. Save · Delete.
 */
export function EntryForm({ original, initial }: EntryFormProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const { settings } = useSettings()
  const showSnackbar = useSnackbar((s) => s.show)
  const notesId = useId()
  const [form, setForm] = useState(initial)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  /** A saved feed waiting for the "Restart next-feed countdown?" answer. */
  const [savedFeed, setSavedFeed] = useState<{ startAt: number; endAt: number } | null>(null)

  const editing = original !== null
  const single = isSingleTime(form.type)
  const set = <K extends keyof EntryFormState>(key: K, value: EntryFormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }))
    setError(null)
  }
  const patchFeed = (patch: Partial<FeedFieldsValue>) => set('feed', { ...form.feed, ...patch })

  /** Back to where S11 was opened from (Today or Home). */
  const leave = () => {
    if (location.key !== 'default') navigate(-1)
    else navigate('/today', { replace: true })
  }

  const label =
    form.type === 'other'
      ? (OTHER_LABELS.find((o) => o.value === form.other.label)?.label ?? 'Entry')
      : TYPE_LABEL[form.type]

  const save = async () => {
    if (busy) return
    const times = resolveTimes(form, Date.now())
    if (!times.ok) {
      setError(times.error)
      return
    }
    setBusy(true)
    const built = buildEntry(form, times, original)
    if (original?.id !== undefined) {
      await updateEntry({ ...original, ...built, id: original.id } as Entry)
      showSnackbar({ message: `${label} saved`, onUndo: () => void restoreEntries([original]) })
    } else {
      const linked = built.type === 'burp' ? await feedBefore(built.startAt) : undefined
      const id = await addEntry(linked !== undefined ? { ...built, linkedEntryId: linked } : built)
      showSnackbar({ message: `${label} added`, onUndo: () => void deleteEntry(id) })
    }
    if (built.type === 'feed') setSavedFeed(times)
    else leave()
  }

  const remove = async () => {
    if (busy || original?.id === undefined) return
    setBusy(true)
    const rows = await deleteEntryWithLinked(original.id)
    showSnackbar({ message: `${label} deleted`, onUndo: () => void restoreEntries(rows) })
    leave()
  }

  const restartCountdown = async (restart: boolean) => {
    if (restart && savedFeed && settings) {
      const interval = settings.feedIntervalMin
      await startNextFeed(nextFeedDueAt(savedFeed, interval, settings.countFrom), interval)
    }
    leave()
  }

  return (
    <div className={styles.page} data-tone={form.type}>
      <header className={styles.header}>
        <button type="button" className={styles.back} aria-label="Back" onClick={leave}>
          <BackIcon size={22} strokeWidth={2.2} />
        </button>
        <h1 className={styles.title}>{editing ? `Edit ${label.toLowerCase()}` : 'Add entry'}</h1>
        {!editing && (
          <div role="group" aria-label="Type" className={styles.types}>
            {EDIT_TYPES.map(({ value, label: name }) => (
              <Chip
                key={value}
                selected={form.type === value}
                className={styles.type}
                onClick={() => set('type', value)}
              >
                {name}
              </Chip>
            ))}
          </div>
        )}
      </header>

      <div className={styles.body}>
        <section className={styles.form} aria-label={`${label} details`}>
          <div className={styles.times}>
            <Field
              label="Date"
              type="date"
              className={styles.date}
              value={form.date}
              onChange={(e) => set('date', e.target.value)}
            />
            <Field
              label={single ? 'Time' : 'Start'}
              type="time"
              className={styles.time}
              value={form.startTime}
              onChange={(e) => set('startTime', e.target.value)}
            />
            {!single && (
              <Field
                label="End"
                type="time"
                className={styles.time}
                value={form.endTime}
                onChange={(e) => set('endTime', e.target.value)}
              />
            )}
          </div>
          {error && (
            <p role="alert" className={styles.error}>
              {error}
            </p>
          )}

          <TypeFields form={form} set={set} patchFeed={patchFeed} original={original} />

          <div className={styles.notes}>
            <label htmlFor={notesId} className={styles.sectionLabel}>
              Notes
            </label>
            <textarea
              id={notesId}
              className={styles.textarea}
              rows={2}
              placeholder="Optional"
              value={form.notes}
              onChange={(e) => set('notes', e.target.value)}
            />
          </div>
        </section>

        <div className={styles.side}>
          <button type="button" className={styles.save} disabled={busy} onClick={() => void save()}>
            <CheckIcon size={30} strokeWidth={2.6} />
            Save
          </button>
          {editing && (
            <button
              type="button"
              className={styles.delete}
              disabled={busy}
              onClick={() => void remove()}
            >
              Delete
            </button>
          )}
        </div>
      </div>

      {savedFeed && (
        <ConfirmDialog
          message={`Restart next-feed countdown from this feed (${formatClock(savedFeed.startAt)})?`}
          confirmLabel="Yes"
          cancelLabel="No"
          onConfirm={() => void restartCountdown(true)}
          onCancel={() => void restartCountdown(false)}
        />
      )}
    </div>
  )
}

interface TypeFieldsProps {
  form: EntryFormState
  set: <K extends keyof EntryFormState>(key: K, value: EntryFormState[K]) => void
  patchFeed: (patch: Partial<FeedFieldsValue>) => void
  original: Entry | null
}

/** The fields of the chosen type, shared with that type's own screen. */
function TypeFields({ form, set, patchFeed, original }: TypeFieldsProps) {
  const { settings } = useSettings()

  switch (form.type) {
    case 'feed': {
      const base = original?.type === 'feed' ? original.details : null
      const lastSide = base
        ? feedLastSide(form.feed, base)
        : form.feed.leftSec >= form.feed.rightSec
          ? 'left'
          : 'right'
      const nextSide =
        nextStartSide({ leftSec: form.feed.leftSec, rightSec: form.feed.rightSec, lastSide }) ??
        'left'
      return (
        <>
          <ChipGroup
            label="Feed type"
            options={METHODS}
            value={form.feed.method}
            onChange={(method) => patchFeed({ method })}
          />
          <FeedFields value={form.feed} onChange={patchFeed} nextSide={nextSide} />
        </>
      )
    }
    case 'diaper':
      return (
        <div className={styles.group}>
          <DiaperFields
            form={form.diaper}
            onChange={(patch) => set('diaper', { ...form.diaper, ...patch })}
            birthAt={settings?.birthAt ?? null}
            at={formStartAt(form) ?? settings?.birthAt ?? 0}
          />
        </div>
      )
    case 'sleep':
      return <SleepFields value={form.sleep} onChange={(sleep) => set('sleep', sleep)} />
    case 'burp':
      return (
        <>
          <div className={styles.inline}>
            <span className={styles.sectionLabel}>Burps</span>
            <Stepper
              label="Burps"
              value={form.burp.count}
              min={0}
              max={30}
              step={1}
              onChange={(count) => set('burp', { ...form.burp, count })}
            />
          </div>
          <BurpFields
            value={form.burp}
            onChange={(patch) => set('burp', { ...form.burp, ...patch })}
          />
        </>
      )
    case 'vitd':
      return (
        <Field
          label="Dose"
          className={styles.wide}
          placeholder="e.g. 400 IU"
          value={form.medicine.dose}
          onChange={(e) => set('medicine', { ...form.medicine, dose: e.target.value })}
        />
      )
    case 'other': {
      const { label, value, unit } = form.other
      const units = settings?.units ?? 'ml'
      return (
        <>
          <ChipGroup
            label="What?"
            options={OTHER_LABELS}
            value={label}
            onChange={(next) =>
              set('other', { ...form.other, label: next, unit: otherUnit(next, units) })
            }
          />
          {otherHasValue(label) && (
            <div className={styles.inline}>
              <Field
                label={VALUE_LABEL[label]}
                className={label === 'note' ? styles.wide : styles.value}
                inputMode={label === 'note' ? 'text' : 'decimal'}
                value={value}
                onChange={(e) => set('other', { ...form.other, value: e.target.value })}
              />
              {label !== 'note' && (
                <Field
                  label="Unit"
                  className={styles.unit}
                  value={unit}
                  onChange={(e) => set('other', { ...form.other, unit: e.target.value })}
                />
              )}
            </div>
          )}
        </>
      )
    }
  }
}
