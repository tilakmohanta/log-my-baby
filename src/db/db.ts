import Dexie, { type EntityTable } from 'dexie'
import type { Settings } from './types'

export const SETTINGS_ID = 'settings'

export interface SettingsRow extends Settings {
  id: typeof SETTINGS_ID
}

export class LogMyBabyDb extends Dexie {
  settings!: EntityTable<SettingsRow, 'id'>

  constructor() {
    super('log-my-baby')
    // The `entries` table arrives in a later phase as version(2).
    this.version(1).stores({ settings: 'id' })
  }
}

export const db = new LogMyBabyDb()
