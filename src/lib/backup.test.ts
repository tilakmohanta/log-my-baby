import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../db/db'
import { addEntry } from '../db/entries'
import { startNextFeed } from '../db/nextFeed'
import { SAMPLE_SETTINGS, resetSettings } from '../test/settings'
import { csvField, entriesToCsv } from '../features/settings/exportCsv'
import {
  autoBackupDue,
  exportBackup,
  parseBackup,
  replaceAllData,
  serializeBackup,
  type BackupFile,
} from './backup'

const M = 60_000
const NOW = new Date(2026, 10, 29, 9, 0).getTime()

async function seed() {
  await resetSettings({ ...SAMPLE_SETTINGS, nightDim: 'always', lastBackupAt: NOW - 1000 })
  const feedId = await addEntry(
    {
      type: 'feed',
      startAt: NOW - 60 * M,
      endAt: NOW - 45 * M,
      details: {
        method: 'bottle',
        milk: 'pumped',
        amountMl: 90,
        leftoverMl: 10,
        pausedIntervals: [],
      },
    },
    NOW,
  )
  await addEntry(
    {
      type: 'burp',
      startAt: NOW - 44 * M,
      endAt: NOW - 40 * M,
      linkedEntryId: feedId,
      details: { result: 'good', count: 2, spitUp: 'little' },
    },
    NOW,
  )
  await addEntry(
    {
      type: 'diaper',
      startAt: NOW - 30 * M,
      notes: 'Rash, "light", on left',
      details: { kind: 'both', peeAmount: 'heavy', poopColour: 'mustard', creamApplied: true },
    },
    NOW,
  )
  await addEntry({ type: 'sleep', startAt: NOW - 10 * M, details: {} }, NOW)
  await startNextFeed(NOW + 120 * M, 180)
}

const withoutExportedAt = (backup: BackupFile) => ({ ...backup, exportedAt: 0 })

describe('backup round-trip', () => {
  beforeEach(seed)

  it('export → JSON → import gives the same data', async () => {
    const original = await exportBackup(NOW)
    expect(original.entries).toHaveLength(4)
    const text = serializeBackup(original)

    // Wipe the device and put in something else, then import.
    await resetSettings({ ...SAMPLE_SETTINGS, babyName: 'Other' })
    await addEntry({ type: 'sleep', startAt: NOW, details: {} }, NOW)

    const parsed = parseBackup(text)
    if (!parsed.ok) throw new Error(parsed.error)
    await replaceAllData(parsed.backup)

    const after = await exportBackup(NOW + 5_000)
    expect(withoutExportedAt(after)).toEqual(withoutExportedAt(original))
  })

  it('keeps entry ids so links (burp → feed) survive', async () => {
    const original = await exportBackup(NOW)
    const parsed = parseBackup(serializeBackup(original))
    if (!parsed.ok) throw new Error(parsed.error)
    await db.entries.clear()
    await replaceAllData(parsed.backup)
    const burp = (await db.entries.toArray()).find((e) => e.type === 'burp')!
    const feed = await db.entries.get(burp.linkedEntryId!)
    expect(feed?.type).toBe('feed')
  })
})

describe('parseBackup', () => {
  const valid = async () => JSON.parse(serializeBackup(await exportBackup(NOW))) as BackupFile
  beforeEach(seed)

  it('rejects text that is not JSON', () => {
    expect(parseBackup('{nope')).toEqual({ ok: false, error: 'This file is not valid JSON.' })
  })

  it('rejects another app or a newer version', async () => {
    const file = await valid()
    expect(parseBackup(JSON.stringify({ ...file, app: 'other' })).ok).toBe(false)
    const v2 = parseBackup(JSON.stringify({ ...file, version: 2 }))
    expect(v2).toEqual({ ok: false, error: 'Unsupported backup version (2).' })
  })

  it('rejects a bad entry and says which', async () => {
    const file = await valid()
    file.entries[1] = { ...file.entries[1], type: 'banana' } as never
    expect(parseBackup(JSON.stringify(file))).toEqual({
      ok: false,
      error: 'Entry 2 has an unknown type.',
    })
  })

  it('rejects a backup without settings, or with a wrongly typed setting', async () => {
    const file = await valid()
    expect(parseBackup(JSON.stringify({ ...file, settings: null })).ok).toBe(false)
    const bad = { ...file, settings: { ...file.settings, feedIntervalMin: '3h' } }
    expect(parseBackup(JSON.stringify(bad))).toEqual({
      ok: false,
      error: 'Setting "feedIntervalMin" has the wrong type.',
    })
  })

  it('fills settings an older backup lacks with the defaults', async () => {
    const file = await valid()
    const older: Partial<BackupFile['settings']> = { ...file.settings }
    delete older.bigText
    const parsed = parseBackup(JSON.stringify({ ...file, settings: older }))
    expect(parsed.ok && parsed.backup.settings.bigText).toBe(false)
  })
})

describe('autoBackupDue', () => {
  const day = (h: number, m = 0, d = 29) => new Date(2026, 10, d, h, m).getTime()

  it('is due when there has never been a backup', () => {
    expect(autoBackupDue(null, day(9))).toBe(true)
  })

  it('is not due again the same local day', () => {
    expect(autoBackupDue(day(0, 5), day(23, 59))).toBe(false)
  })

  it('is due again after midnight', () => {
    expect(autoBackupDue(day(23, 59, 28), day(0, 1))).toBe(true)
  })
})

describe('CSV export', () => {
  beforeEach(seed)

  it('quotes fields with commas, quotes or line breaks', () => {
    expect(csvField('plain')).toBe('plain')
    expect(csvField('a, b')).toBe('"a, b"')
    expect(csvField('say "hi"')).toBe('"say ""hi"""')
    expect(csvField('two\nlines')).toBe('"two\nlines"')
  })

  it('writes a header and one row per entry, oldest first', async () => {
    const entries = await db.entries.toArray()
    const lines = entriesToCsv(entries, 'ml', NOW).trimEnd().split('\r\n')
    expect(lines[0]).toBe('Type,Start,End,Duration (min),Summary,Details')
    expect(lines).toHaveLength(5)
    expect(lines[1]).toMatch(/^feed,2026-11-29 08:00,2026-11-29 08:15,15,Bottle · 80 ml,/)
    // Running sleep: no end, no duration.
    expect(lines[4]).toMatch(/^sleep,2026-11-29 08:50,,,Sleep · running,/)
    // The diaper note has commas and quotes, so its field is quoted.
    expect(lines[3]).toContain('""light""')
  })
})
