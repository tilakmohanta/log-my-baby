import { describe, expect, it } from 'vitest'
import type { Entry, EntryOfType, FeedDetails } from '../../db/types'
import { VITAMIN_D_NAME } from '../home/vitaminD'
import {
  buildTimeline,
  dayLabel,
  dayTotals,
  entryDetail,
  entryTitle,
  fromDayParam,
  isOnDay,
  shiftDay,
  toDayParam,
  vitaminDTile,
} from './todayLogic'

const M = 60_000
/** Local time (Asia/Kolkata in tests) on a November 2026 day. */
const at = (d: number, h: number, m = 0) => new Date(2026, 10, d, h, m).getTime()
const NOW = at(29, 15)

let nextId = 1
function entry<T extends Entry['type']>(
  type: T,
  startAt: number,
  endAt: number | undefined,
  details: EntryOfType<T>['details'],
  extra: Partial<Entry> = {},
): Entry {
  return {
    id: nextId++,
    type,
    startAt,
    endAt,
    details,
    createdAt: startAt,
    updatedAt: startAt,
    ...extra,
  } as Entry
}

const bottle = (amountMl: number, leftoverMl = 0): FeedDetails => ({
  method: 'bottle',
  milk: 'pumped',
  amountMl,
  leftoverMl,
  pausedIntervals: [],
})
const breast = (leftMin: number, rightMin: number, topUpMl = 0): FeedDetails => ({
  method: 'breast',
  leftSec: leftMin * 60,
  rightSec: rightMin * 60,
  lastSide: 'right',
  segments: [],
  topUp: topUpMl > 0 ? 'formula' : 'none',
  topUpMl,
  pausedIntervals: [],
})

describe('day split (local midnight)', () => {
  it('runs the tests in the wall phone time zone', () => {
    // 18:30 UTC is local midnight in Asia/Kolkata (UTC+5:30).
    expect(new Date(Date.UTC(2026, 10, 28, 18, 30)).getHours()).toBe(0)
  })

  it('puts an entry on the local day it started', () => {
    const late = entry('diaper', at(28, 23, 59), at(28, 23, 59), {
      kind: 'dry',
      creamApplied: false,
    })
    const early = entry('diaper', at(29, 0, 0), at(29, 0, 0), { kind: 'dry', creamApplied: false })
    expect(isOnDay(late, at(28, 12))).toBe(true)
    expect(isOnDay(late, at(29, 12))).toBe(false)
    expect(isOnDay(early, at(29, 12))).toBe(true)
    expect(isOnDay(early, at(28, 12))).toBe(false)
  })

  it('counts a sleep across midnight once, in full, on its start day', () => {
    const sleep = entry('sleep', at(28, 23), at(29, 2), { location: 'crib' })
    const all = [sleep]
    const day28 = all.filter((e) => isOnDay(e, at(28, 12)))
    const day29 = all.filter((e) => isOnDay(e, at(29, 12)))
    expect(dayTotals(day28).sleep).toEqual({ totalMs: 180 * M, longestMs: 180 * M })
    expect(dayTotals(day29).sleep).toEqual({ totalMs: 0, longestMs: 0 })
  })

  it('moves between days and reads ?day= values', () => {
    expect(shiftDay(at(29, 15), -1)).toBe(at(28, 0))
    expect(shiftDay(at(29, 15), 1)).toBe(at(30, 0))
    expect(toDayParam(at(29, 23, 59))).toBe('2026-11-29')
    expect(fromDayParam('2026-11-29')).toBe(at(29, 0))
    expect(fromDayParam('2026-02-30')).toBeNull()
    expect(fromDayParam('soon')).toBeNull()
    expect(fromDayParam(null)).toBeNull()
  })

  it('labels the day picker', () => {
    expect(dayLabel(at(29, 0), NOW)).toEqual({ title: 'Today', date: 'Sun, 29 Nov' })
    expect(dayLabel(at(28, 0), NOW).title).toBe('Yesterday')
    expect(dayLabel(at(26, 0), NOW).title).toBe('Thursday')
  })
})

describe('dayTotals', () => {
  it('adds up feeds, diapers and sleep', () => {
    const entries = [
      entry('feed', at(29, 5), at(29, 5, 18), bottle(60)),
      entry('feed', at(29, 8), at(29, 8, 20), bottle(90, 15)), // drank 75
      entry('feed', at(29, 1, 35), at(29, 2, 10), breast(20, 14, 20)), // + 20 ml top-up
      entry('feed', at(29, 12), undefined, breast(0, 0)), // running
      entry('diaper', at(29, 4), at(29, 4), {
        kind: 'pee',
        peeAmount: 'heavy',
        creamApplied: false,
      }),
      entry('diaper', at(29, 6), at(29, 6), { kind: 'poop', creamApplied: false }),
      entry('diaper', at(29, 7), at(29, 7), {
        kind: 'both',
        peeAmount: 'light',
        creamApplied: true,
      }),
      entry('diaper', at(29, 9), at(29, 9), { kind: 'dry', creamApplied: false }),
      entry('sleep', at(29, 2, 10), at(29, 4, 30), {}),
      entry('sleep', at(29, 10), at(29, 11, 45), {}),
      entry('sleep', at(29, 14), undefined, {}), // running: not counted yet
    ]
    expect(dayTotals(entries)).toEqual({
      feeds: { count: 4, ml: 60 + 75 + 20, breastMin: 34 },
      diapers: { count: 4, wet: 2, dirty: 2 },
      sleep: { totalMs: (140 + 105) * M, longestMs: 140 * M },
    })
  })

  it('is all zeros for an empty day', () => {
    expect(dayTotals([])).toEqual({
      feeds: { count: 0, ml: 0, breastMin: 0 },
      diapers: { count: 0, wet: 0, dirty: 0 },
      sleep: { totalMs: 0, longestMs: 0 },
    })
  })
})

describe('vitaminDTile', () => {
  const vitD = (t: number) => entry('medicine', t, t, { name: VITAMIN_D_NAME, dose: '400 IU' })
  const REMINDER = 10 * 60

  it('shows when it was given', () => {
    expect(vitaminDTile([vitD(at(29, 10, 5))], at(29, 0), NOW, REMINDER)).toEqual({
      value: 'Given',
      detail: 'at 10:05 AM',
    })
  })

  it('is due today after the reminder time, and "not yet" before it', () => {
    expect(vitaminDTile([], at(29, 0), NOW, REMINDER)).toEqual({
      value: 'Due',
      detail: 'at 10:00 AM',
    })
    expect(vitaminDTile([], at(29, 0), at(29, 8), REMINDER)).toEqual({
      value: 'Not yet',
      detail: 'due 10:00 AM',
    })
  })

  it('says "Not given" for a past day without a dose', () => {
    expect(vitaminDTile([], at(28, 0), NOW, REMINDER)).toEqual({ value: 'Not given', detail: '' })
  })
})

describe('buildTimeline', () => {
  const feed = entry('feed', at(29, 4, 58), at(29, 5, 16), bottle(60))
  const burp = entry(
    'burp',
    at(29, 5, 16),
    at(29, 5, 20),
    { result: 'good', count: 2, spitUp: 'none' },
    { linkedEntryId: feed.id },
  )
  const orphanBurp = entry('burp', at(29, 9), at(29, 9, 3), {
    result: 'small',
    count: 1,
    spitUp: 'little',
  })
  const pee = entry('diaper', at(29, 4, 40), at(29, 4, 40), {
    kind: 'pee',
    peeAmount: 'heavy',
    creamApplied: false,
  })
  const sleep = entry('sleep', at(29, 2, 10), at(29, 4, 30), { location: 'bassinet' })
  const vitD = entry('medicine', at(29, 10), at(29, 10), { name: VITAMIN_D_NAME, dose: '' })
  const weight = entry('other', at(29, 11), at(29, 11), {
    label: 'weight',
    value: '3.4',
    unit: 'kg',
  })
  // Insert order differs from start order on purpose.
  const all = [sleep, burp, pee, feed, orphanBurp, vitD, weight]

  it('lists newest first with burps under their feed', () => {
    const rows = buildTimeline(all, 'all')
    expect(rows.map((r) => r.entry.id)).toEqual([
      weight.id,
      vitD.id,
      orphanBurp.id,
      feed.id,
      pee.id,
      sleep.id,
    ])
    expect(rows.find((r) => r.entry.id === feed.id)?.children.map((c) => c.id)).toEqual([burp.id])
  })

  it('shows a burp on its own when its feed is on another day', () => {
    const rows = buildTimeline([burp], 'all')
    expect(rows).toEqual([{ entry: burp, children: [] }])
  })

  it('filters by kind; Feeds keeps the burps', () => {
    const ids = (f: Parameters<typeof buildTimeline>[1]) =>
      buildTimeline(all, f).map((r) => r.entry.id)
    expect(ids('feeds')).toEqual([orphanBurp.id, feed.id])
    expect(buildTimeline(all, 'feeds')[1].children).toHaveLength(1)
    expect(ids('diapers')).toEqual([pee.id])
    expect(ids('sleep')).toEqual([sleep.id])
    expect(ids('medicine')).toEqual([vitD.id])
  })
})

describe('row text', () => {
  const text = (e: Entry) => [entryTitle(e, 'ml'), entryDetail(e, 'ml', NOW)]

  it('describes feeds', () => {
    expect(text(entry('feed', at(29, 4, 58), at(29, 5, 16), bottle(60)))).toEqual([
      'Bottle · 60 ml',
      'Pumped breast milk · 18 min',
    ])
    expect(text(entry('feed', at(29, 1, 35), at(29, 2, 10), breast(20, 14)))).toEqual([
      'Breast · 34 min',
      'Left 20 · Right 14',
    ])
    expect(text(entry('feed', at(29, 1), at(29, 1, 30), breast(20, 10, 30)))[1]).toBe(
      'Left 20 · Right 10 · + 30 ml formula',
    )
    expect(text(entry('feed', at(29, 14, 50), undefined, breast(0, 0)))).toEqual([
      'Breast · running',
      'Started 2:50 PM',
    ])
  })

  it('describes burps, diapers, sleep, Vitamin D and other items', () => {
    expect(
      text(
        entry('burp', at(29, 5, 16), at(29, 5, 20), { result: 'good', count: 2, spitUp: 'none' }),
      ),
    ).toEqual(['Burp · Good', '2 burps · 4 min · no spit-up'])
    expect(
      text(
        entry('diaper', at(29, 4), at(29, 4), {
          kind: 'pee',
          peeAmount: 'heavy',
          creamApplied: false,
        }),
      ),
    ).toEqual(['Pee · Heavy', 'No rash cream'])
    expect(
      text(
        entry('diaper', at(29, 1, 30), at(29, 1, 30), {
          kind: 'both',
          peeAmount: 'medium',
          poopColour: 'mustard',
          poopTexture: 'seedy',
          creamApplied: true,
        }),
      ),
    ).toEqual(['Both · Medium', 'Mustard yellow · Seedy · Rash cream'])
    expect(text(entry('sleep', at(29, 2, 10), at(29, 4, 30), { location: 'bassinet' }))).toEqual([
      'Sleep · 2 h 20 m',
      'Bassinet · until 4:30 AM',
    ])
    expect(
      text(entry('medicine', at(29, 10), at(29, 10), { name: VITAMIN_D_NAME, dose: '400 IU' })),
    ).toEqual(['Vitamin D', '400 IU'])
    expect(
      text(entry('other', at(29, 11), at(29, 11), { label: 'weight', value: '3.4', unit: 'kg' })),
    ).toEqual(['Weight · 3.4 kg', ''])
    expect(
      text(
        entry(
          'other',
          at(29, 11),
          at(29, 11),
          { label: 'note', value: 'Hiccups' },
          { notes: 'after feed' },
        ),
      ),
    ).toEqual(['Note', 'Hiccups · after feed'])
  })
})
