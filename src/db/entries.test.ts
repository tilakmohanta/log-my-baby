import { beforeEach, describe, expect, it } from 'vitest'
import { db } from './db'
import { dayTotals } from '../features/today/todayLogic'
import {
  addEntry,
  deleteEntry,
  deleteEntryWithLinked,
  entriesForDay,
  latestEntry,
  restoreEntries,
  runningEntry,
} from './entries'

const at = (d: number, h: number, m = 0) => new Date(2026, 10, d, h, m).getTime()

function diaper(startAt: number) {
  return addEntry({
    type: 'diaper',
    startAt,
    endAt: startAt,
    details: { kind: 'pee', peeAmount: 'light', creamApplied: false },
  })
}

function sleep(startAt: number, endAt?: number) {
  return addEntry({ type: 'sleep', startAt, endAt, details: {} })
}

describe('entries queries', () => {
  beforeEach(async () => {
    await db.entries.clear()
  })

  it('adds entries with timestamps and deletes them', async () => {
    const id = await diaper(at(29, 5))
    const row = await db.entries.get(id)
    expect(row?.createdAt).toBeTypeOf('number')
    expect(row?.updatedAt).toBe(row?.createdAt)
    await deleteEntry(id)
    expect(await db.entries.count()).toBe(0)
  })

  it('finds the latest entry of a type by start time, not insert order', async () => {
    await diaper(at(29, 6))
    await diaper(at(29, 4))
    await sleep(at(29, 7), at(29, 8))
    expect((await latestEntry('diaper'))?.startAt).toBe(at(29, 6))
    expect(await latestEntry('feed')).toBeUndefined()
  })

  it('skips a running timer when only completed entries are wanted', async () => {
    await sleep(at(29, 1), at(29, 3))
    await sleep(at(29, 5))
    expect((await latestEntry('sleep'))?.startAt).toBe(at(29, 5))
    expect((await latestEntry('sleep', { completedOnly: true }))?.startAt).toBe(at(29, 1))
  })

  it('finds the running timer of a type', async () => {
    expect(await runningEntry('sleep')).toBeUndefined()
    await sleep(at(29, 1), at(29, 3))
    await sleep(at(29, 5))
    expect((await runningEntry('sleep'))?.startAt).toBe(at(29, 5))
  })

  it('filters with a custom condition', async () => {
    await addEntry({
      type: 'feed',
      startAt: at(29, 2),
      endAt: at(29, 3),
      details: {
        method: 'breast',
        leftSec: 1,
        rightSec: 1,
        lastSide: 'left',
        segments: [],
        topUp: 'none',
        topUpMl: 0,
        pausedIntervals: [],
      },
    })
    await addEntry({
      type: 'feed',
      startAt: at(29, 5),
      endAt: at(29, 6),
      details: {
        method: 'bottle',
        milk: 'formula',
        amountMl: 60,
        leftoverMl: 0,
        pausedIntervals: [],
      },
    })
    const breast = await latestEntry('feed', { where: (e) => e.details.method === 'breast' })
    expect(breast?.startAt).toBe(at(29, 2))
  })

  it('lists the entries of one local day, from midnight up to (not including) the next', async () => {
    await diaper(at(28, 23, 59))
    await diaper(at(29, 0, 0))
    await diaper(at(29, 23, 59))
    await diaper(at(30, 0, 0))
    await sleep(at(29, 12), at(29, 13))

    const day = await entriesForDay(at(29, 12))
    expect(day).toHaveLength(3)
    const diapers = await entriesForDay(at(29, 12), 'diaper')
    expect(diapers.map((e) => e.startAt)).toEqual([at(29, 0, 0), at(29, 23, 59)])
  })

  it('splits days at local midnight in Asia/Kolkata, not UTC', async () => {
    // 23:59 IST on the 28th is 18:29 UTC; 00:00 IST on the 29th is 18:30 UTC the day before.
    await diaper(Date.UTC(2026, 10, 28, 18, 29))
    await diaper(Date.UTC(2026, 10, 28, 18, 30))
    expect((await entriesForDay(at(28, 12))).map((e) => e.startAt)).toEqual([at(28, 23, 59)])
    expect((await entriesForDay(at(29, 12))).map((e) => e.startAt)).toEqual([at(29, 0, 0)])
  })

  it('counts a sleep from 11 PM to 2 AM once, on its start day', async () => {
    await sleep(at(28, 23), at(29, 2))
    const day28 = await entriesForDay(at(28, 12))
    const day29 = await entriesForDay(at(29, 12))
    expect(day28).toHaveLength(1)
    expect(day29).toHaveLength(0)
    expect(dayTotals(day28).sleep.totalMs).toBe(3 * 60 * 60_000)
    expect(dayTotals(day29).sleep.totalMs).toBe(0)
  })

  it('deletes a feed with its linked burps, and Undo restores them with the same ids', async () => {
    const feedId = await addEntry({
      type: 'feed',
      startAt: at(29, 5),
      endAt: at(29, 5, 20),
      details: {
        method: 'bottle',
        milk: 'pumped',
        amountMl: 60,
        leftoverMl: 0,
        pausedIntervals: [],
      },
    })
    const burpId = await addEntry({
      type: 'burp',
      startAt: at(29, 5, 20),
      endAt: at(29, 5, 25),
      details: { result: 'good', count: 1, spitUp: 'none' },
      linkedEntryId: feedId,
    })
    const otherId = await diaper(at(29, 6))

    const deleted = await deleteEntryWithLinked(feedId)
    expect(deleted.map((e) => e.id)).toEqual([feedId, burpId])
    expect((await db.entries.toArray()).map((e) => e.id)).toEqual([otherId])

    await restoreEntries(deleted)
    expect((await db.entries.toArray()).map((e) => e.id).sort()).toEqual(
      [feedId, burpId, otherId].sort(),
    )
    expect((await db.entries.get(burpId))?.linkedEntryId).toBe(feedId)
  })

  it('deleting a missing entry does nothing', async () => {
    expect(await deleteEntryWithLinked(999)).toEqual([])
  })
})
