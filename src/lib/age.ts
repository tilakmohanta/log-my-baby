import type { Gender } from '../db/types'

export type Age =
  | { unit: 'days'; days: number }
  | { unit: 'weeks'; weeks: number; days: number }
  | { unit: 'months'; months: number }

const DAY_MS = 86_400_000

function msOfDay(d: Date): number {
  return ((d.getHours() * 60 + d.getMinutes()) * 60 + d.getSeconds()) * 1000 + d.getMilliseconds()
}

function localDayNumber(d: Date): number {
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS
}

/**
 * Age in the SPEC format: days up to 2 weeks, then weeks and days up to 3 months, then months.
 * Counts full elapsed days and months on the local calendar (DST safe). Null if birth is in the future.
 */
export function getAge(birthAt: number, now: number): Age | null {
  if (now < birthAt) return null
  const birth = new Date(birthAt)
  const today = new Date(now)
  const timeNotReached = msOfDay(today) < msOfDay(birth)

  const days = localDayNumber(today) - localDayNumber(birth) - (timeNotReached ? 1 : 0)
  if (days < 14) return { unit: 'days', days }

  let months =
    (today.getFullYear() - birth.getFullYear()) * 12 + (today.getMonth() - birth.getMonth())
  if (
    today.getDate() < birth.getDate() ||
    (today.getDate() === birth.getDate() && timeNotReached)
  ) {
    months -= 1
  }
  if (months < 3) return { unit: 'weeks', weeks: Math.floor(days / 7), days: days % 7 }
  return { unit: 'months', months }
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

/** "13 days old", "2 weeks 3 days old", "3 months old"; day 0 is "born today". */
export function formatAge(age: Age): string {
  switch (age.unit) {
    case 'days':
      return age.days === 0 ? 'born today' : `${plural(age.days, 'day')} old`
    case 'weeks':
      return `${plural(age.weeks, 'week')}${age.days ? ` ${plural(age.days, 'day')}` : ''} old`
    case 'months':
      return `${plural(age.months, 'month')} old`
  }
}

/** The live preview line: "She is 10 days old", "He was born today", "Aaru is 3 months old". */
export function agePreview(
  baby: { gender: Gender; babyName: string; birthAt: number | null },
  now: number,
): string {
  if (baby.birthAt === null) return ''
  const age = getAge(baby.birthAt, now)
  if (!age) return ''
  const subject =
    baby.gender === 'girl' ? 'She' : baby.gender === 'boy' ? 'He' : baby.babyName.trim() || 'Baby'
  const text = formatAge(age)
  return text === 'born today' ? `${subject} was born today` : `${subject} is ${text}`
}
