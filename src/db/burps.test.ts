import { beforeEach, describe, expect, it } from 'vitest'
import { db } from './db'
import { addBurpTap, getRunningBurp, setBurpDetails, startBurp, stopBurp } from './burps'
import type { EntryOfType } from './types'

const M = 60_000
const T0 = new Date(2026, 10, 29, 5, 0).getTime()

async function burp(id: number): Promise<EntryOfType<'burp'>> {
  const row = await db.entries.get(id)
  if (row?.type !== 'burp') throw new Error('not a burp')
  return row
}

describe('burp timer and linking', () => {
  beforeEach(async () => {
    await db.entries.clear()
  })

  it('after a feed: starts a burp linked to that feed, with defaults', async () => {
    const id = await startBurp({ feedId: 42 }, T0)
    expect(await burp(id)).toMatchObject({
      type: 'burp',
      startAt: T0,
      linkedEntryId: 42,
      details: { result: 'good', count: 0, spitUp: 'none' },
    })
    expect((await burp(id)).endAt).toBeUndefined()
  })

  it('from Home: starts an unlinked burp', async () => {
    const id = await startBurp({}, T0)
    expect((await burp(id)).linkedEntryId).toBeUndefined()
  })

  it('reuses a running burp and links it to the feed', async () => {
    const first = await startBurp({}, T0)
    const second = await startBurp({ feedId: 7 }, T0 + M)
    expect(second).toBe(first)
    expect(await db.entries.count()).toBe(1)
    expect((await burp(first)).linkedEntryId).toBe(7)
  })

  it('never re-links a burp that already follows a feed', async () => {
    const id = await startBurp({ feedId: 7 }, T0)
    await startBurp({ feedId: 8 }, T0 + M)
    expect((await burp(id)).linkedEntryId).toBe(7)
  })

  it('counts taps, keeps the answers, and stops', async () => {
    const id = await startBurp({ feedId: 7 }, T0)
    await Promise.all([addBurpTap(id), addBurpTap(id), setBurpDetails(id, { spitUp: 'little' })])
    await setBurpDetails(id, { result: 'small' })
    await stopBurp(id, T0 + 4 * M)

    expect(await burp(id)).toMatchObject({
      endAt: T0 + 4 * M,
      linkedEntryId: 7,
      details: { result: 'small', count: 2, spitUp: 'little' },
    })
    expect(await getRunningBurp()).toBeNull()
  })

  it('never stops before it started', async () => {
    const id = await startBurp({}, T0)
    await stopBurp(id, T0 - M)
    expect((await burp(id)).endAt).toBe(T0)
  })
})
