import { db } from '../db/db'
import { saveSettings } from '../db/settings'
import { DEFAULT_SETTINGS, type Settings } from '../db/types'
import { useSettingsStore } from '../store/settings'

export const SAMPLE_SETTINGS: Settings = {
  ...DEFAULT_SETTINGS,
  babyName: 'Aaru',
  birthAt: new Date(2026, 10, 19).getTime(),
  birthTimeKnown: false,
  gender: 'girl',
}

/** Empties the database, optionally saves `seed`, and reloads the settings cache. */
export async function resetSettings(seed?: Settings): Promise<void> {
  await Promise.all([db.settings.clear(), db.entries.clear(), db.nextFeed.clear()])
  if (seed) await saveSettings(seed)
  useSettingsStore.setState({ status: 'loading', settings: null })
  await useSettingsStore.getState().load()
}
