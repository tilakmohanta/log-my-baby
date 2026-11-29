import { describe, expect, it } from 'vitest'
import type { Entry } from '../../../db/types'
import { VITAMIN_D_NAME } from '../../home/vitaminD'
import {
  buildEntry,
  editTypeOf,
  entryToForm,
  newEntryForm,
  parseEditType,
  resolveTimes,
  type EntryFormState,
  type FormDefaults,
} from './entryFormLogic'

const M = 60_000
const at = (d: number, h: number, m = 0) => new Date(2026, 10, d, h, m).getTime()
const NOW = at(29, 15, 12)

const DEFAULTS: FormDefaults = {
  units: 'ml',
  bottleMl: 60,
  startSide: 'right',
  lastMethod: 'breast',
  vitaminDDose: '400 IU',
}

const form = (patch: Partial<EntryFormState>, type: EntryFormState['type'] = 'sleep') => ({
  ...newEntryForm(type, NOW, NOW, DEFAULTS),
  ...patch,
})

describe('newEntryForm', () => {
  it('ends now and lasts the type default, today', () => {
    const f = newEntryForm('feed', at(29, 0), NOW, DEFAULTS)
    expect(f).toMatchObject({ date: '2026-11-29', startTime: '14:52', endTime: '15:12' })
    // A breast feed puts the whole time on the side to start with.
    expect(f.feed).toMatchObject({ method: 'breast', leftSec: 0, rightSec: 20 * 60, amountMl: 60 })
  })

  it('uses the same time of day on an earlier day', () => {
    const f = newEntryForm('sleep', at(27, 0), NOW, DEFAULTS)
    expect(f).toMatchObject({ date: '2026-11-27', startTime: '14:12', endTime: '15:12' })
  })

  it('gives single-time types one time and the Vitamin D dose from settings', () => {
    const f = newEntryForm('vitd', at(29, 0), NOW, DEFAULTS)
    expect(f).toMatchObject({
      startTime: '15:12',
      medicine: { name: VITAMIN_D_NAME, dose: '400 IU' },
    })
  })
})

describe('resolveTimes', () => {
  it('reads date and times', () => {
    expect(
      resolveTimes(form({ date: '2026-11-29', startTime: '05:00', endTime: '05:20' }), NOW),
    ).toEqual({
      ok: true,
      startAt: at(29, 5),
      endAt: at(29, 5, 20),
    })
  })

  it('takes an end before the start as the next day (11 PM – 2 AM)', () => {
    expect(
      resolveTimes(form({ date: '2026-11-27', startTime: '23:00', endTime: '02:00' }), NOW),
    ).toEqual({
      ok: true,
      startAt: at(27, 23),
      endAt: at(28, 2),
    })
  })

  it('uses one time for single-time types', () => {
    const f = form({ date: '2026-11-29', startTime: '04:40', endTime: '01:00' }, 'diaper')
    expect(resolveTimes(f, NOW)).toEqual({ ok: true, startAt: at(29, 4, 40), endAt: at(29, 4, 40) })
  })

  it('refuses the future, an empty length and missing values', () => {
    const err = (patch: Partial<EntryFormState>) => {
      const r = resolveTimes(form(patch), NOW)
      return r.ok ? null : r.error
    }
    expect(err({ date: '2026-11-29', startTime: '16:00', endTime: '17:00' })).toBe(
      'That time is in the future.',
    )
    expect(err({ date: '2026-11-29', startTime: '14:00', endTime: '15:30' })).toBe(
      'The end time is in the future.',
    )
    expect(err({ date: '2026-11-29', startTime: '14:00', endTime: '14:00' })).toBe(
      'The end must be after the start.',
    )
    expect(err({ date: '', startTime: '14:00' })).toBe('Enter a date and time.')
    expect(err({ date: '2026-11-29', startTime: '14:00', endTime: '' })).toBe('Enter an end time.')
  })
})

describe('buildEntry', () => {
  const times = { startAt: at(29, 5), endAt: at(29, 5, 20) }

  it('builds a new breast feed with side times, a segment and the last side', () => {
    const f = form({ notes: '  sleepy feed ' }, 'feed')
    const e = buildEntry({ ...f, feed: { ...f.feed, leftSec: 600, rightSec: 300 } }, times, null)
    expect(e).toMatchObject({
      type: 'feed',
      ...times,
      notes: 'sleepy feed',
      details: {
        method: 'breast',
        leftSec: 600,
        rightSec: 300,
        lastSide: 'left',
        segments: [{ side: 'left', startAt: times.startAt }],
        topUp: 'none',
        topUpMl: 0,
      },
    })
  })

  it('builds a bottle feed', () => {
    const f = form({}, 'feed')
    const e = buildEntry({ ...f, feed: { ...f.feed, method: 'bottle', amountMl: 90 } }, times, null)
    expect(e.details).toEqual({
      method: 'bottle',
      milk: 'pumped',
      amountMl: 90,
      leftoverMl: 0,
      pausedIntervals: [],
    })
  })

  it('keeps timer data and the burp link when editing', () => {
    const burp: Entry = {
      id: 7,
      type: 'burp',
      startAt: at(29, 5, 20),
      endAt: at(29, 5, 24),
      details: { result: 'good', count: 2, spitUp: 'none' },
      linkedEntryId: 3,
      createdAt: 0,
      updatedAt: 0,
    }
    const f = entryToForm(burp, DEFAULTS)
    expect(f).toMatchObject({
      type: 'burp',
      startTime: '05:20',
      endTime: '05:24',
      burp: { count: 2 },
    })
    const e = buildEntry({ ...f, burp: { ...f.burp, spitUp: 'lot' } }, times, burp)
    expect(e).toMatchObject({
      type: 'burp',
      linkedEntryId: 3,
      details: { spitUp: 'lot', count: 2 },
    })
  })

  it('round-trips a diaper', () => {
    const diaper: Entry = {
      id: 1,
      type: 'diaper',
      startAt: at(29, 4, 40),
      endAt: at(29, 4, 40),
      details: { kind: 'both', peeAmount: 'heavy', poopColour: 'green', creamApplied: true },
      createdAt: 0,
      updatedAt: 0,
    }
    const f = entryToForm(diaper, DEFAULTS)
    expect(
      buildEntry(f, { startAt: diaper.startAt, endAt: diaper.startAt }, diaper).details,
    ).toEqual(diaper.details)
  })

  it('saves Vitamin D as a medicine and other items as label, value and unit', () => {
    const t = { startAt: at(29, 10), endAt: at(29, 10) }
    expect(buildEntry(form({}, 'vitd'), t, null)).toMatchObject({
      type: 'medicine',
      details: { name: VITAMIN_D_NAME, dose: '400 IU' },
    })
    const other = form({}, 'other')
    expect(
      buildEntry({ ...other, other: { label: 'weight', value: ' 3.4 ', unit: 'kg' } }, t, null),
    ).toMatchObject({ type: 'other', details: { label: 'weight', value: '3.4', unit: 'kg' } })
    expect(
      buildEntry({ ...other, other: { label: 'bath', value: 'x', unit: 'kg' } }, t, null).details,
    ).toEqual({ label: 'bath' })
    expect(
      buildEntry({ ...other, other: { label: 'note', value: 'Hiccups', unit: 'kg' } }, t, null)
        .details,
    ).toEqual({ label: 'note', value: 'Hiccups' })
  })
})

describe('types', () => {
  it('maps saved entries and URL values to S11 types', () => {
    expect(parseEditType('vitd')).toBe('vitd')
    expect(parseEditType('pump')).toBeNull()
    expect(parseEditType(null)).toBeNull()
    expect(
      editTypeOf({
        type: 'medicine',
        startAt: 0,
        details: { name: VITAMIN_D_NAME, dose: '' },
        createdAt: 0,
        updatedAt: 0,
      }),
    ).toBe('vitd')
  })

  it('keeps the default lengths for timed types', () => {
    const f = newEntryForm('burp', at(29, 0), NOW, DEFAULTS)
    const r = resolveTimes(f, NOW)
    expect(r.ok && r.endAt - r.startAt).toBe(5 * M)
  })
})
