import type { MilkUnits } from '../db/types'

const MIN_MS = 60_000
const HOUR_MIN = 60
const DAY_MIN = 24 * HOUR_MIN

/** "1 h 18 m", "2 h", "40 m" from whole minutes. */
function hoursMinutes(totalMin: number): string {
  const h = Math.floor(totalMin / HOUR_MIN)
  const m = totalMin % HOUR_MIN
  if (h === 0) return `${m} m`
  return m === 0 ? `${h} h` : `${h} h ${m} m`
}

/** "h:mm" from whole minutes. */
function clockHm(totalMin: number): string {
  const h = Math.floor(totalMin / HOUR_MIN)
  const m = totalMin % HOUR_MIN
  return `${h}:${String(m).padStart(2, '0')}`
}

/**
 * How long ago, for the "Last" tiles: "just now", "40 m ago", "1 h 18 m ago", "2 h ago",
 * "2 d ago". Counts whole elapsed minutes; future times read as "just now".
 */
export function formatAgo(elapsedMs: number): string {
  const min = Math.floor(Math.max(0, elapsedMs) / MIN_MS)
  if (min < 1) return 'just now'
  if (min < DAY_MIN) return `${hoursMinutes(min)} ago`
  return `${Math.floor(min / DAY_MIN)} d ago`
}

/** A length of time in whole minutes: "2 h 20 m", "25 m", "0 m". */
export function formatDuration(ms: number): string {
  return hoursMinutes(Math.floor(Math.max(0, ms) / MIN_MS))
}

/**
 * Time left until something, rounded UP to the minute so it never shows 0 before it's due:
 * `formatCountdown` → "1:42", `formatCountdownWords` → "1 h 42 m".
 */
export function formatCountdown(remainingMs: number): string {
  return clockHm(Math.ceil(Math.max(0, remainingMs) / MIN_MS))
}

export function formatCountdownWords(remainingMs: number): string {
  return hoursMinutes(Math.ceil(Math.max(0, remainingMs) / MIN_MS))
}

/** A running timer in "h:mm" (whole elapsed minutes): "0:25". */
export function formatElapsed(elapsedMs: number): string {
  return clockHm(Math.floor(Math.max(0, elapsedMs) / MIN_MS))
}

/** A feed interval in minutes: "3 h", "2 h 30 m". */
export function formatInterval(minutes: number): string {
  return hoursMinutes(minutes)
}

// The design and SPEC use 12-hour "6:40 AM" everywhere; the app's text is English only, so the
// format is pinned rather than following the device locale (which may be 24-hour).
const clockFormat = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
})

/** Wall-clock time, 12-hour: "6:40 AM". */
export function formatClock(ts: number): string {
  return clockFormat.format(ts)
}

/** Wall-clock time of a "minutes after midnight" setting on the given day: "10:00 AM". */
export function formatTimeOfDay(minutes: number, dayTs = Date.now()): string {
  return formatClock(atLocalTime(dayTs, minutes))
}

/** Local midnight of the day containing `ts`, and the next local midnight (DST safe). */
export function localDayBounds(ts: number): { start: number; end: number } {
  const d = new Date(ts)
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const end = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime()
  return { start, end }
}

/** The timestamp of `minutes` after local midnight on the day containing `dayTs`. */
export function atLocalTime(dayTs: number, minutes: number): number {
  const d = new Date(dayTs)
  return new Date(
    d.getFullYear(),
    d.getMonth(),
    d.getDate(),
    Math.floor(minutes / HOUR_MIN),
    minutes % HOUR_MIN,
  ).getTime()
}

const ML_PER_OZ = 29.5735

/** A milk amount (always stored in ml) in the chosen units: "60 ml", "2 oz", "1.5 oz". */
export function formatAmount(ml: number, units: MilkUnits): string {
  if (units === 'ml') return `${Math.round(ml)} ml`
  const oz = Math.round((ml / ML_PER_OZ) * 2) / 2
  return `${oz} oz`
}

/** A live stopwatch: "0:07", "18:04", and "1:05:09" from one hour. */
export function formatTimer(elapsedMs: number): string {
  const total = Math.floor(Math.max(0, elapsedMs) / 1000)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = String(total % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

/** A long stopwatch that always shows hours: "0:00:07", "0:54:05", "12:03:09". */
export function formatTimerHms(elapsedMs: number): string {
  const total = Math.floor(Math.max(0, elapsedMs) / 1000)
  const h = Math.floor(total / 3600)
  const m = String(Math.floor((total % 3600) / 60)).padStart(2, '0')
  const s = String(total % 60).padStart(2, '0')
  return `${h}:${m}:${s}`
}

/** "HH:MM" (24-hour) for an `<input type="time">`. */
export function toTimeInputValue(ts: number): string {
  const d = new Date(ts)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

/**
 * The most recent moment, at or before `now`, with this "HH:MM" wall-clock time: a time later
 * than now means yesterday. Null for an empty or malformed value.
 */
export function pastTimeFromInput(value: string, now: number): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(value)
  if (!match) return null
  const minutes = Number(match[1]) * HOUR_MIN + Number(match[2])
  const today = atLocalTime(now, minutes)
  if (today <= now) return today
  const d = new Date(now)
  return atLocalTime(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1).getTime(), minutes)
}
