import type { Entry, EntryOfType, EntryType, MilkUnits, OtherDetails } from '../../db/types'
import {
  formatAmount,
  formatClock,
  formatDuration,
  atLocalTime,
  localDayBounds,
} from '../../lib/time'
import {
  KIND_OPTIONS,
  PEE_OPTIONS,
  POOP_COLOURS,
  TEXTURE_OPTIONS,
  isDirty,
  isWet,
} from '../diaper/diaperLogic'
import { activeElapsedMs, feedMl } from '../feeding/feedLogic'
import { bottleDrankMl } from '../home/tileDetails'
import { isVitaminD, lastGivenToday, vitaminDStatus } from '../home/vitaminD'
import { FELL_ASLEEP_OPTIONS, LOCATION_OPTIONS } from '../sleep/sleepLogic'

/**
 * S10 Today: which entries belong to a day, the day totals and the timeline rows.
 *
 * An entry belongs to the local day of its start time, so a sleep from 11 PM to 2 AM counts
 * once, in full, on the day it started.
 */

const MIN_MS = 60_000

/* ---------- Day ---------- */

/** Whether an entry started on the local day containing `dayTs`. */
export function isOnDay(entry: Entry, dayTs: number): boolean {
  const { start, end } = localDayBounds(dayTs)
  return entry.startAt >= start && entry.startAt < end
}

/** Local midnight of the day before / after the day containing `dayTs`. */
export function shiftDay(dayTs: number, days: number): number {
  const d = new Date(dayTs)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days).getTime()
}

/** "2026-11-29" for the local day containing `ts` (the `?day=` URL value). */
export function toDayParam(ts: number): string {
  const d = new Date(ts)
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

/** Local midnight of a "YYYY-MM-DD" value, or null when it isn't one. */
export function fromDayParam(value: string | null): number | null {
  const match = value ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null
  if (!match) return null
  const ts = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])).getTime()
  return toDayParam(ts) === value ? ts : null
}

const weekdayFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'long' })
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
})

/** Day picker title and date: "Today" / "Yesterday" / "Friday", and "Sun, 29 Nov". */
export function dayLabel(dayTs: number, now: number): { title: string; date: string } {
  const today = localDayBounds(now).start
  const day = localDayBounds(dayTs).start
  const title =
    day === today ? 'Today' : day === shiftDay(today, -1) ? 'Yesterday' : weekdayFormat.format(day)
  return { title, date: dateFormat.format(day).replace(/^(\w+) /, '$1, ') }
}

/* ---------- Totals ---------- */

export interface DayTotals {
  feeds: { count: number; ml: number; breastMin: number }
  diapers: { count: number; wet: number; dirty: number }
  sleep: { totalMs: number; longestMs: number }
}

/**
 * Totals for the entries of one day. Milk includes breast-feed top-ups and leaves out what was
 * left in the bottle. A diaper with both counts as wet and as dirty. Sleep counts finished
 * sleeps only.
 */
export function dayTotals(entries: readonly Entry[]): DayTotals {
  const totals: DayTotals = {
    feeds: { count: 0, ml: 0, breastMin: 0 },
    diapers: { count: 0, wet: 0, dirty: 0 },
    sleep: { totalMs: 0, longestMs: 0 },
  }
  let breastSec = 0
  for (const e of entries) {
    if (e.type === 'feed') {
      totals.feeds.count++
      totals.feeds.ml += feedMl(e.details)
      if (e.details.method === 'breast') breastSec += e.details.leftSec + e.details.rightSec
    } else if (e.type === 'diaper') {
      totals.diapers.count++
      if (isWet(e.details.kind)) totals.diapers.wet++
      if (isDirty(e.details.kind)) totals.diapers.dirty++
    } else if (e.type === 'sleep' && e.endAt !== undefined) {
      const ms = Math.max(0, e.endAt - e.startAt)
      totals.sleep.totalMs += ms
      totals.sleep.longestMs = Math.max(totals.sleep.longestMs, ms)
    }
  }
  totals.feeds.breastMin = Math.round(breastSec / 60)
  return totals
}

export interface VitaminDTile {
  value: string
  detail: string
}

/**
 * The Vitamin D tile for a day. Today: "Given" / "Due" (reminder time passed) / "Not yet".
 * A past day: "Given" or "Not given".
 */
export function vitaminDTile(
  entries: readonly Entry[],
  dayTs: number,
  now: number,
  reminderMin: number,
): VitaminDTile {
  const isToday = localDayBounds(dayTs).start === localDayBounds(now).start
  const givenAt = lastGivenToday(entries, dayTs)
  if (givenAt !== null) return { value: 'Given', detail: `at ${formatClock(givenAt)}` }
  if (!isToday) return { value: 'Not given', detail: '' }
  const reminder = formatClock(atLocalTime(now, reminderMin))
  return vitaminDStatus(null, reminderMin, now) === 'due'
    ? { value: 'Due', detail: `at ${reminder}` }
    : { value: 'Not yet', detail: `due ${reminder}` }
}

/* ---------- Timeline ---------- */

export type TodayFilter = 'all' | 'feeds' | 'diapers' | 'sleep' | 'medicine'

export const FILTERS: { value: TodayFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'feeds', label: 'Feeds' },
  { value: 'diapers', label: 'Diapers' },
  { value: 'sleep', label: 'Sleep' },
  { value: 'medicine', label: 'Medicine' },
]

const FILTER_TYPES: Record<Exclude<TodayFilter, 'all'>, EntryType[]> = {
  feeds: ['feed', 'burp'],
  diapers: ['diaper'],
  sleep: ['sleep'],
  medicine: ['medicine'],
}

export interface TimelineRow {
  entry: Entry
  /** Burps that followed this feed, oldest first, shown indented under it. */
  children: Entry[]
}

/**
 * Timeline rows, newest start first. A burp sits under the feed it is linked to when that
 * feed is in the list; otherwise it is a row of its own.
 */
export function buildTimeline(entries: readonly Entry[], filter: TodayFilter): TimelineRow[] {
  const shown =
    filter === 'all' ? entries : entries.filter((e) => FILTER_TYPES[filter].includes(e.type))
  const feedIds = new Set(shown.filter((e) => e.type === 'feed').map((e) => e.id))
  const children = new Map<number, Entry[]>()
  const rows: TimelineRow[] = []
  for (const e of shown) {
    const parent = e.type === 'burp' ? e.linkedEntryId : undefined
    if (parent !== undefined && feedIds.has(parent)) {
      children.set(parent, [...(children.get(parent) ?? []), e])
    } else {
      rows.push({ entry: e, children: [] })
    }
  }
  rows.sort((a, b) => b.entry.startAt - a.entry.startAt)
  for (const row of rows) {
    const kids = row.entry.id !== undefined ? children.get(row.entry.id) : undefined
    if (kids) row.children = kids.sort((a, b) => a.startAt - b.startAt)
  }
  return rows
}

/* ---------- Row text ---------- */

const labelOf = <T extends string>(options: { value: T; label: string }[], value: T) =>
  options.find((o) => o.value === value)?.label ?? value

const MILK_LABEL = { pumped: 'Pumped breast milk', formula: 'Formula', mixed: 'Mixed' } as const
const TOP_UP_LABEL = { pumped: 'pumped', formula: 'formula' } as const
const BURP_TITLE: Record<EntryOfType<'burp'>['details']['result'], string> = {
  good: 'Good',
  small: 'Small',
  none: 'No burp',
}
const SPIT_UP_TEXT = { none: 'no spit-up', little: 'a little spit-up', lot: 'a lot of spit-up' }

export const OTHER_LABELS: { value: OtherDetails['label']; label: string }[] = [
  { value: 'pumping', label: 'Pumping' },
  { value: 'bath', label: 'Bath' },
  { value: 'temperature', label: 'Temperature' },
  { value: 'weight', label: 'Weight' },
  { value: 'note', label: 'Note' },
]

/** Whole minutes, at least 1: "18 min". */
const minutes = (ms: number) => `${Math.max(1, Math.round(ms / MIN_MS))} min`
/** Whole minutes of seconds on one side: "20". */
const sideMin = (sec: number) => String(Math.round(sec / 60))

/** The row's colour dot, as an activity name in the theme. */
export function entryTone(entry: Entry): 'feed' | 'burp' | 'diaper' | 'sleep' | 'vitd' | 'other' {
  switch (entry.type) {
    case 'feed':
    case 'burp':
    case 'diaper':
    case 'sleep':
      return entry.type
    case 'medicine':
      return 'vitd'
    default:
      return 'other'
  }
}

/** The row's bold line: "Bottle · 60 ml", "Burp · Good", "Pee · Heavy", "Sleep · 2 h 20 m". */
export function entryTitle(entry: Entry, units: MilkUnits): string {
  const running = entry.endAt === undefined
  switch (entry.type) {
    case 'feed': {
      const d = entry.details
      const name = d.method === 'bottle' ? 'Bottle' : 'Breast'
      if (running) return `${name} · running`
      if (d.method === 'bottle') return `Bottle · ${formatAmount(bottleDrankMl(d), units)}`
      return `Breast · ${minutes((d.leftSec + d.rightSec) * 1000)}`
    }
    case 'burp':
      return running ? 'Burp · running' : `Burp · ${BURP_TITLE[entry.details.result]}`
    case 'diaper': {
      const d = entry.details
      const kind = labelOf(KIND_OPTIONS, d.kind)
      if (d.kind === 'dry') return kind
      if (d.kind === 'poop')
        return d.poopTexture ? `${kind} · ${labelOf(TEXTURE_OPTIONS, d.poopTexture)}` : kind
      return d.peeAmount ? `${kind} · ${labelOf(PEE_OPTIONS, d.peeAmount)}` : kind
    }
    case 'sleep':
      return running ? 'Sleep · running' : `Sleep · ${formatDuration(entry.endAt! - entry.startAt)}`
    case 'medicine':
      return entry.details.name
    case 'pump':
      return entry.details.amountMl
        ? `Pumping · ${formatAmount(entry.details.amountMl, units)}`
        : 'Pumping'
    case 'other': {
      const { label, value, unit } = entry.details
      const name = labelOf(OTHER_LABELS, label)
      if (label === 'note' || !value) return name
      return `${name} · ${[value, unit].filter(Boolean).join(' ')}`
    }
  }
}

/** The row's second line: the rest of the details, then any notes. */
export function entryDetail(entry: Entry, units: MilkUnits, now: number): string {
  const parts: string[] = []
  const running = entry.endAt === undefined
  switch (entry.type) {
    case 'feed': {
      const d = entry.details
      if (running) {
        parts.push(`Started ${formatClock(entry.startAt)}`)
      } else if (d.method === 'bottle') {
        parts.push(MILK_LABEL[d.milk], minutes(activeElapsedMs(entry, entry.endAt!)))
        if (d.leftoverMl > 0) parts.push(`${formatAmount(d.leftoverMl, units)} left`)
      } else {
        parts.push(`Left ${sideMin(d.leftSec)} · Right ${sideMin(d.rightSec)}`)
        if (d.topUp !== 'none' && d.topUpMl > 0)
          parts.push(`+ ${formatAmount(d.topUpMl, units)} ${TOP_UP_LABEL[d.topUp]}`)
      }
      break
    }
    case 'burp': {
      const d = entry.details
      parts.push(`${d.count} ${d.count === 1 ? 'burp' : 'burps'}`)
      parts.push(minutes((entry.endAt ?? now) - entry.startAt))
      parts.push(SPIT_UP_TEXT[d.spitUp])
      break
    }
    case 'diaper': {
      const d = entry.details
      if (d.poopColour && isDirty(d.kind)) parts.push(labelOf(POOP_COLOURS, d.poopColour))
      if (d.kind === 'both' && d.poopTexture) parts.push(labelOf(TEXTURE_OPTIONS, d.poopTexture))
      if (d.creamApplied) parts.push('Rash cream')
      else if (parts.length === 0) parts.push('No rash cream')
      break
    }
    case 'sleep': {
      const d = entry.details
      if (d.location) parts.push(labelOf(LOCATION_OPTIONS, d.location))
      if (d.fellAsleep)
        parts.push(`fell asleep ${labelOf(FELL_ASLEEP_OPTIONS, d.fellAsleep).toLowerCase()}`)
      parts.push(
        running
          ? `asleep for ${formatDuration(now - entry.startAt)}`
          : `until ${formatClock(entry.endAt!)}`,
      )
      break
    }
    case 'medicine':
      if (entry.details.dose) parts.push(entry.details.dose)
      else if (isVitaminD(entry)) parts.push('Dose given')
      break
    case 'other':
      if (entry.details.label === 'note' && entry.details.value) parts.push(entry.details.value)
      break
    case 'pump':
      break
  }
  if (entry.notes) parts.push(entry.notes)
  return parts.join(' · ')
}
