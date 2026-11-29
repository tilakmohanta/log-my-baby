import type { Entry, MilkUnits } from '../../db/types'
import { entryDetail, entryTitle } from '../today/todayLogic'

/** CSV export (S12 Data), handy for the paediatrician: one readable row per entry. */

const HEADER = ['Type', 'Start', 'End', 'Duration (min)', 'Summary', 'Details']

const dateTime = new Intl.DateTimeFormat('en-GB', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

/** "2026-11-29 06:40" in local time. */
export function csvDateTime(ts: number): string {
  const parts = Object.fromEntries(dateTime.formatToParts(ts).map((p) => [p.type, p.value]))
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}`
}

/** Quotes a field when it holds a comma, quote or line break (RFC 4180). */
export function csvField(value: string | number): string {
  const text = String(value)
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export function entriesToCsv(entries: readonly Entry[], units: MilkUnits, now: number): string {
  const rows = [...entries]
    .sort((a, b) => a.startAt - b.startAt)
    .map((e) => [
      e.type,
      csvDateTime(e.startAt),
      e.endAt === undefined ? '' : csvDateTime(e.endAt),
      e.endAt === undefined ? '' : Math.round((e.endAt - e.startAt) / 60_000),
      entryTitle(e, units),
      entryDetail(e, units, now),
    ])
  return [HEADER, ...rows].map((row) => row.map(csvField).join(',')).join('\r\n') + '\r\n'
}
