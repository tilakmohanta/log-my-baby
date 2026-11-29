import type { NewEntry } from '../../../db/entries'
import { NEW_BURP_DETAILS } from '../../../db/burps'
import type {
  BottleFeedDetails,
  BreastSide,
  BurpDetails,
  Entry,
  MedicineDetails,
  MilkUnits,
  OtherDetails,
  SleepDetails,
} from '../../../db/types'
import { buildDiaperDetails, type DiaperForm } from '../../diaper/diaperLogic'
import {
  buildFeedDetails,
  feedFieldsFrom,
  type FeedFieldsValue,
} from '../../feeding/feedFieldsLogic'
import type { FeedMethod } from '../../feeding/feedLogic'
import { VITAMIN_D_NAME } from '../../home/vitaminD'
import { toDayParam } from '../todayLogic'

/**
 * S11 Add / Edit entry: the form state for every type at once (so switching type while adding
 * keeps what was entered), defaults, time parsing and the entry to save.
 */

const MIN_MS = 60_000
const DAY_MS = 24 * 60 * MIN_MS

export type EditType = 'feed' | 'diaper' | 'sleep' | 'burp' | 'vitd' | 'other'

export const EDIT_TYPES: { value: EditType; label: string }[] = [
  { value: 'feed', label: 'Feeding' },
  { value: 'diaper', label: 'Diaper' },
  { value: 'sleep', label: 'Sleep' },
  { value: 'burp', label: 'Burp' },
  { value: 'vitd', label: 'Vitamin D' },
  { value: 'other', label: 'Other' },
]

/** Types logged at one moment: a single time picker, and `endAt` equals `startAt`. */
export function isSingleTime(type: EditType): boolean {
  return type === 'diaper' || type === 'vitd' || type === 'other'
}

/** Default length of an entry added after the fact. */
const DEFAULT_DURATION_MIN: Record<EditType, number> = {
  feed: 20,
  sleep: 60,
  burp: 5,
  diaper: 0,
  vitd: 0,
  other: 0,
}

export function parseEditType(value: string | null): EditType | null {
  return EDIT_TYPES.some((t) => t.value === value) ? (value as EditType) : null
}

/** The S11 type of a saved entry. */
export function editTypeOf(entry: Entry): EditType {
  switch (entry.type) {
    case 'medicine':
      return 'vitd'
    case 'pump':
      return 'other'
    default:
      return entry.type
  }
}

/** Default unit for an Other item; pumping follows the milk units setting. */
export function otherUnit(label: OtherDetails['label'], units: MilkUnits): string {
  switch (label) {
    case 'pumping':
      return units
    case 'temperature':
      return '°C'
    case 'weight':
      return 'kg'
    default:
      return ''
  }
}

/** Whether an Other item has a value to enter (bath has none, a note's value is its text). */
export function otherHasValue(label: OtherDetails['label']): boolean {
  return label !== 'bath'
}

export interface EntryFormState {
  type: EditType
  /** "YYYY-MM-DD" of the start. */
  date: string
  /** "HH:MM" (24-hour) start, and end for timed types. */
  startTime: string
  endTime: string
  feed: FeedFieldsValue
  diaper: DiaperForm
  sleep: SleepDetails
  burp: BurpDetails
  medicine: MedicineDetails
  other: { label: OtherDetails['label']; value: string; unit: string }
  notes: string
}

/** What new-entry defaults come from. */
export interface FormDefaults {
  units: MilkUnits
  bottleMl: number
  startSide: BreastSide
  /** The method of the last feed, so a forgotten feed starts the same way. */
  lastMethod: FeedMethod
  vitaminDDose: string
}

/** A blank base for a new feed: no timer data, and side times come from the form. */
const NO_FEED: BottleFeedDetails = {
  method: 'bottle',
  milk: 'pumped',
  amountMl: 0,
  leftoverMl: 0,
  pausedIntervals: [],
}

const pad = (n: number) => String(n).padStart(2, '0')

/** "HH:MM" of a timestamp, local time. */
export function toTimeValue(ts: number): string {
  const d = new Date(ts)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** The whole minute at or before `ts`. */
const floorMinute = (ts: number) => Math.floor(ts / MIN_MS) * MIN_MS

function baseState(type: EditType, startAt: number, endAt: number, d: FormDefaults) {
  const totalSec = Math.round((endAt - startAt) / 1000)
  // From a blank bottle, so a breast feed puts the whole time on the side to start with.
  const feed = {
    ...feedFieldsFrom(NO_FEED, { totalSec, startSide: d.startSide, bottleMl: d.bottleMl }),
    method: d.lastMethod,
    amountMl: d.bottleMl,
  }
  return {
    type,
    date: toDayParam(startAt),
    startTime: toTimeValue(startAt),
    endTime: toTimeValue(endAt),
    feed,
    diaper: {
      kind: 'pee',
      peeAmount: 'medium',
      poopColour: null,
      poopTexture: null,
      creamApplied: false,
    },
    sleep: {},
    burp: { ...NEW_BURP_DETAILS, count: 1 },
    medicine: { name: VITAMIN_D_NAME, dose: d.vitaminDDose },
    other: { label: 'pumping', value: '', unit: otherUnit('pumping', d.units) },
    notes: '',
  } satisfies EntryFormState
}

/**
 * A new entry of `type` on the day containing `dayTs`: it ends at the current time of day
 * (never in the future) and lasts the type's default length.
 */
export function newEntryForm(
  type: EditType,
  dayTs: number,
  now: number,
  defaults: FormDefaults,
): EntryFormState {
  const n = new Date(now)
  const day = new Date(dayTs)
  const sameTime = new Date(
    day.getFullYear(),
    day.getMonth(),
    day.getDate(),
    n.getHours(),
    n.getMinutes(),
  ).getTime()
  const endAt = floorMinute(Math.min(sameTime, now))
  const startAt = endAt - DEFAULT_DURATION_MIN[type] * MIN_MS
  return baseState(type, startAt, endAt, defaults)
}

/** The form for editing a saved entry. */
export function entryToForm(entry: Entry, defaults: FormDefaults): EntryFormState {
  const endAt = entry.endAt ?? entry.startAt
  const state: EntryFormState = {
    ...baseState(editTypeOf(entry), entry.startAt, endAt, defaults),
    notes: entry.notes ?? '',
  }
  switch (entry.type) {
    case 'feed':
      state.feed = feedFieldsFrom(entry.details, {
        totalSec: Math.round((endAt - entry.startAt) / 1000),
        startSide: defaults.startSide,
        bottleMl: defaults.bottleMl,
      })
      break
    case 'diaper': {
      const d = entry.details
      state.diaper = {
        kind: d.kind,
        peeAmount: d.peeAmount ?? 'medium',
        poopColour: d.poopColour ?? null,
        poopTexture: d.poopTexture ?? null,
        creamApplied: d.creamApplied,
      }
      break
    }
    case 'sleep':
      state.sleep = { ...entry.details }
      break
    case 'burp':
      state.burp = { ...entry.details }
      break
    case 'medicine':
      state.medicine = { ...entry.details }
      break
    case 'pump':
      state.other = {
        label: 'pumping',
        value: entry.details.amountMl ? String(entry.details.amountMl) : '',
        unit: 'ml',
      }
      break
    case 'other':
      state.other = {
        label: entry.details.label,
        value: entry.details.value ?? '',
        unit: entry.details.unit ?? '',
      }
      break
  }
  return state
}

/** The start from the date and start-time inputs, or null while either is incomplete. */
export function formStartAt(form: EntryFormState): number | null {
  const date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(form.date)
  const start = /^(\d{2}):(\d{2})$/.exec(form.startTime)
  if (!date || !start) return null
  return new Date(
    Number(date[1]),
    Number(date[2]) - 1,
    Number(date[3]),
    Number(start[1]),
    Number(start[2]),
  ).getTime()
}

export type ResolvedTimes =
  { ok: true; startAt: number; endAt: number } | { ok: false; error: string }

/**
 * Start and end timestamps from the date and time inputs. An end time earlier than the start
 * means the next day, so a sleep from 11 PM to 2 AM works. Nothing may be in the future.
 */
export function resolveTimes(form: EntryFormState, now: number): ResolvedTimes {
  const date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(form.date)
  const startAt = formStartAt(form)
  if (!date || startAt === null) return { ok: false, error: 'Enter a date and time.' }
  const [y, mo, d] = [Number(date[1]), Number(date[2]) - 1, Number(date[3])]
  if (startAt > now) return { ok: false, error: 'That time is in the future.' }
  if (isSingleTime(form.type)) return { ok: true, startAt, endAt: startAt }

  const end = /^(\d{2}):(\d{2})$/.exec(form.endTime)
  if (!end) return { ok: false, error: 'Enter an end time.' }
  let endAt = new Date(y, mo, d, Number(end[1]), Number(end[2])).getTime()
  if (endAt < startAt) endAt = new Date(y, mo, d + 1, Number(end[1]), Number(end[2])).getTime()
  if (endAt === startAt) return { ok: false, error: 'The end must be after the start.' }
  if (endAt - startAt >= DAY_MS) return { ok: false, error: 'That is longer than a day.' }
  if (endAt > now) return { ok: false, error: 'The end time is in the future.' }
  return { ok: true, startAt, endAt }
}

/**
 * The entry to save from the form, the resolved times and (when editing) the saved original.
 * Timer data the form doesn't show (feed pauses, the burp-to-feed link) is kept.
 */
export function buildEntry(
  form: EntryFormState,
  times: { startAt: number; endAt: number },
  original: Entry | null,
): NewEntry {
  const { startAt, endAt } = times
  const notes = form.notes.trim() || undefined
  const common = { startAt, endAt, notes }
  switch (form.type) {
    case 'feed': {
      const base = original?.type === 'feed' ? original.details : NO_FEED
      const details = buildFeedDetails(form.feed, base, startAt)
      if (details.method === 'breast' && details.segments.length > 0) {
        // The first side starts when the feed does.
        const [first, ...rest] = details.segments
        details.segments = [{ ...first, startAt }, ...rest]
      }
      return { type: 'feed', ...common, details }
    }
    case 'diaper':
      return { type: 'diaper', ...common, details: buildDiaperDetails(form.diaper) }
    case 'sleep':
      return { type: 'sleep', ...common, details: { ...form.sleep } }
    case 'burp': {
      const linkedEntryId = original?.type === 'burp' ? original.linkedEntryId : undefined
      return {
        type: 'burp',
        ...common,
        details: { ...form.burp },
        ...(linkedEntryId !== undefined ? { linkedEntryId } : {}),
      }
    }
    case 'vitd':
      return {
        type: 'medicine',
        ...common,
        details: { name: form.medicine.name, dose: form.medicine.dose.trim() },
      }
    case 'other': {
      const { label } = form.other
      const value = otherHasValue(label) ? form.other.value.trim() : ''
      const unit = label === 'note' || !value ? '' : form.other.unit.trim()
      return {
        type: 'other',
        ...common,
        details: { label, ...(value ? { value } : {}), ...(unit ? { unit } : {}) },
      }
    }
  }
}
