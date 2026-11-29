import Dexie, { type EntityTable } from 'dexie'
import type { Entry, NextFeed, Settings } from './types'

export const SETTINGS_ID = 'settings'

export interface SettingsRow extends Settings {
  id: typeof SETTINGS_ID
}

export class LogMyBabyDb extends Dexie {
  settings!: EntityTable<SettingsRow, 'id'>
  entries!: EntityTable<Entry, 'id'>
  nextFeed!: EntityTable<NextFeed, 'id'>

  constructor() {
    super('log-my-baby')
    this.version(1).stores({ settings: 'id' })
    this.version(2).stores({
      settings: 'id',
      entries: '++id, type, startAt, [type+startAt]',
      nextFeed: 'id',
    })
  }
}

export const db = new LogMyBabyDb()
