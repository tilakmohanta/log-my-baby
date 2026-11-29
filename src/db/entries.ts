import Dexie from 'dexie'
import { localDayBounds } from '../lib/time'
import { db } from './db'
import type { Entry, EntryOfType, EntryType } from './types'

/** Fields the caller provides; timestamps and id are filled in here. */
export type NewEntry = Entry extends infer E
  ? E extends Entry
    ? Omit<E, 'id' | 'createdAt' | 'updatedAt'>
    : never
  : never

/** Saves a new entry and returns its id. */
export async function addEntry(entry: NewEntry, now = Date.now()): Promise<number> {
  const id = await db.entries.add({ ...entry, createdAt: now, updatedAt: now } as Entry)
  return id as number
}

/** Saves changes to an existing entry, stamping `updatedAt`. */
export async function updateEntry(entry: Entry, now = Date.now()): Promise<void> {
  await db.entries.put({ ...entry, updatedAt: now })
}

export async function getEntry(id: number): Promise<Entry | undefined> {
  return db.entries.get(id)
}

export async function deleteEntry(id: number): Promise<void> {
  await db.entries.delete(id)
}

/** All entries of one type, newest start first. */
function byTypeNewestFirst(type: EntryType) {
  return db.entries
    .where('[type+startAt]')
    .between([type, Dexie.minKey], [type, Dexie.maxKey])
    .reverse()
}

/**
 * The newest entry of a type (by start time). With `completedOnly`, entries whose timer is
 * still running are skipped; `where` adds any other condition.
 */
export async function latestEntry<T extends EntryType>(
  type: T,
  options: { completedOnly?: boolean; where?: (entry: EntryOfType<T>) => boolean } = {},
): Promise<EntryOfType<T> | undefined> {
  const { completedOnly = false, where } = options
  const found = await byTypeNewestFirst(type)
    .filter((e) => {
      if (completedOnly && e.endAt === undefined) return false
      return where ? where(e as EntryOfType<T>) : true
    })
    .first()
  return found as EntryOfType<T> | undefined
}

/** The running timer of a type (an entry with no end time), if any. */
export async function runningEntry<T extends EntryType>(
  type: T,
): Promise<EntryOfType<T> | undefined> {
  const found = await byTypeNewestFirst(type)
    .filter((e) => e.endAt === undefined)
    .first()
  return found as EntryOfType<T> | undefined
}

/** Entries that started on the local day containing `dayTs`, oldest first. Optionally one type. */
export async function entriesForDay<T extends EntryType = EntryType>(
  dayTs: number,
  type?: T,
): Promise<EntryOfType<T>[]> {
  const { start, end } = localDayBounds(dayTs)
  const rows = type
    ? await db.entries.where('[type+startAt]').between([type, start], [type, end]).toArray()
    : await db.entries.where('startAt').between(start, end).toArray()
  return rows as EntryOfType<T>[]
}

/**
 * Deletes an entry and the burps linked to it, in one transaction. Returns the deleted rows,
 * so Undo can put them back with `restoreEntries`.
 */
export async function deleteEntryWithLinked(id: number): Promise<Entry[]> {
  return db.transaction('rw', db.entries, async () => {
    const entry = await db.entries.get(id)
    if (!entry) return []
    const linked = await db.entries.filter((e) => e.linkedEntryId === id).toArray()
    const rows = [entry, ...linked]
    await db.entries.bulkDelete(rows.map((e) => e.id!))
    return rows
  })
}

/** Puts deleted (or previous versions of) entries back with their original ids. */
export async function restoreEntries(rows: readonly Entry[]): Promise<void> {
  await db.entries.bulkPut([...rows])
}
