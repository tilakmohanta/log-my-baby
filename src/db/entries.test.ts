import { beforeEach, describe, expect, it } from 'vitest'
import { db } from './db'
import { addEntry, deleteEntry, entriesForDay, latestEntry, runningEntry } from './entries'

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
})
