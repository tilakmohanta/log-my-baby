const pad = (n: number) => String(n).padStart(2, '0')

/** "HH:mm" → minutes after midnight, or null when the text is not a valid time. */
export function hhmmToMinutes(value: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(value)
  if (!match) return null
  const h = Number(match[1])
  const m = Number(match[2])
  if (h > 23 || m > 59) return null
  return h * 60 + m
}

/** Minutes after midnight → "HH:mm". */
export function minutesToHhmm(minutes: number): string {
  return `${pad(Math.floor(minutes / 60) % 24)}:${pad(minutes % 60)}`
}

/**
 * Date input ("YYYY-MM-DD") plus optional time input ("HH:mm") → UTC timestamp of that local
 * moment. Without a time, local midnight. Null when the date is missing or invalid.
 */
export function toBirthAt(date: string, time = ''): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  if (!match) return null
  const [y, mo, d] = [Number(match[1]), Number(match[2]) - 1, Number(match[3])]
  const minutes = time ? hhmmToMinutes(time) : 0
  if (minutes === null) return null
  const at = new Date(y, mo, d, Math.floor(minutes / 60), minutes % 60)
  // Reject dates the Date constructor rolled over (e.g. 2026-02-31).
  if (at.getFullYear() !== y || at.getMonth() !== mo || at.getDate() !== d) return null
  return at.getTime()
}

/** UTC timestamp → the local values for the date and time inputs. */
export function fromBirthAt(birthAt: number, timeKnown: boolean): { date: string; time: string } {
  const at = new Date(birthAt)
  return {
    date: `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`,
    time: timeKnown ? `${pad(at.getHours())}:${pad(at.getMinutes())}` : '',
  }
}
