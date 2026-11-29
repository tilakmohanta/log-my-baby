import { SETTINGS_ID, db } from '../db/db'
import { loadSettings } from '../db/settings'
import {
  DEFAULT_SETTINGS,
  type Entry,
  type EntryType,
  type NextFeed,
  type Settings,
} from '../db/types'
import { localDayBounds } from './time'

/**
 * JSON backup of everything on the device: the settings record, every entry and the
 * next-feed round. Used by the daily automatic backup, Export and Import (S12 Data).
 */

export const BACKUP_APP = 'log-my-baby'
export const BACKUP_VERSION = 1

export interface BackupFile {
  app: typeof BACKUP_APP
  version: typeof BACKUP_VERSION
  /** UTC ms. */
  exportedAt: number
  settings: Settings
  entries: Entry[]
  nextFeed: NextFeed | null
}

export async function exportBackup(now = Date.now()): Promise<BackupFile> {
  return db.transaction('r', db.settings, db.entries, db.nextFeed, async () => {
    const [settings, entries, nextFeed] = await Promise.all([
      loadSettings(),
      db.entries.orderBy('id').toArray(),
      db.nextFeed.toArray(),
    ])
    if (!settings) throw new Error('No settings saved yet')
    return {
      app: BACKUP_APP,
      version: BACKUP_VERSION,
      exportedAt: now,
      settings,
      entries,
      nextFeed: nextFeed[0] ?? null,
    }
  })
}

export function serializeBackup(backup: BackupFile): string {
  return JSON.stringify(backup, null, 2)
}

export type ParseResult = { ok: true; backup: BackupFile } | { ok: false; error: string }

const ENTRY_TYPES: readonly EntryType[] = [
  'feed',
  'diaper',
  'sleep',
  'burp',
  'medicine',
  'pump',
  'other',
]

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

function entryError(value: unknown, index: number): string | null {
  const where = `Entry ${index + 1}`
  if (!isObject(value)) return `${where} is not an object.`
  if (!isNum(value.id)) return `${where} has no id.`
  if (!ENTRY_TYPES.includes(value.type as EntryType)) return `${where} has an unknown type.`
  if (!isNum(value.startAt)) return `${where} has no start time.`
  if (value.endAt !== undefined && !isNum(value.endAt)) return `${where} has a bad end time.`
  if (!isObject(value.details)) return `${where} has no details.`
  if (!isNum(value.createdAt) || !isNum(value.updatedAt)) return `${where} has no timestamps.`
  return null
}

function settingsError(value: unknown): string | null {
  if (!isObject(value)) return 'The backup has no settings.'
  if (typeof value.babyName !== 'string') return 'Settings have no baby name.'
  if (!isNum(value.birthAt)) return 'Settings have no date of birth.'
  for (const [key, def] of Object.entries(DEFAULT_SETTINGS)) {
    const v = value[key]
    if (v === undefined || def === null) continue // older backups may lack newer fields
    if (typeof v !== typeof def) return `Setting "${key}" has the wrong type.`
  }
  return null
}

function nextFeedError(value: unknown): string | null {
  if (value === null) return null
  if (!isObject(value) || !isNum(value.dueAt) || !isNum(value.intervalMin)) {
    return 'The next-feed record is not valid.'
  }
  return null
}

/** Checks a backup file's text. Nothing is written. */
export function parseBackup(text: string): ParseResult {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return { ok: false, error: 'This file is not valid JSON.' }
  }
  if (!isObject(data) || data.app !== BACKUP_APP) {
    return { ok: false, error: 'This is not a Log My Baby backup.' }
  }
  if (data.version !== BACKUP_VERSION) {
    return { ok: false, error: `Unsupported backup version (${String(data.version)}).` }
  }
  if (!isNum(data.exportedAt)) return { ok: false, error: 'The backup has no export date.' }
  if (!Array.isArray(data.entries)) return { ok: false, error: 'The backup has no entries.' }

  const settings = data.settings
  const nextFeed = data.nextFeed ?? null
  const error =
    settingsError(settings) ??
    nextFeedError(nextFeed) ??
    data.entries.map(entryError).find((e) => e !== null) ??
    null
  if (error) return { ok: false, error }

  return {
    ok: true,
    backup: {
      app: BACKUP_APP,
      version: BACKUP_VERSION,
      exportedAt: data.exportedAt,
      // Older backups may lack newer settings; fill those with the defaults.
      settings: { ...DEFAULT_SETTINGS, ...(settings as Settings) },
      entries: data.entries as Entry[],
      nextFeed: nextFeed as NextFeed | null,
    },
  }
}

/** Replaces everything on the device with the backup, in one transaction. */
export async function replaceAllData(backup: BackupFile): Promise<void> {
  await db.transaction('rw', db.settings, db.entries, db.nextFeed, async () => {
    await Promise.all([db.settings.clear(), db.entries.clear(), db.nextFeed.clear()])
    await db.settings.put({ ...backup.settings, id: SETTINGS_ID })
    if (backup.entries.length) await db.entries.bulkPut(backup.entries)
    if (backup.nextFeed) await db.nextFeed.put(backup.nextFeed)
  })
}

/** The daily automatic backup is due when none has been made on today's local day. */
export function autoBackupDue(lastBackupAt: number | null, now: number): boolean {
  return lastBackupAt === null || lastBackupAt < localDayBounds(now).start
}

/** "2026-11-29" (local date), for file names. */
export function fileDate(ts: number): string {
  const d = new Date(ts)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Saves text as a downloaded file. */
export function downloadFile(name: string, mime: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: mime }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.style.display = 'none'
  document.body.append(a)
  a.click()
  a.remove()
  // Give the browser a moment to start the download before freeing the blob.
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/** Exports everything and downloads it as `log-my-baby-backup-YYYY-MM-DD.json`. */
export async function downloadBackup(now = Date.now()): Promise<void> {
  const backup = await exportBackup(now)
  downloadFile(
    `log-my-baby-backup-${fileDate(now)}.json`,
    'application/json',
    serializeBackup(backup),
  )
}
