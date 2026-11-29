import { SETTINGS_ID, db } from './db'
import { DEFAULT_SETTINGS, type Settings } from './types'

export async function loadSettings(): Promise<Settings | null> {
  const row = await db.settings.get(SETTINGS_ID)
  if (!row) return null
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id, ...settings } = row
  // Records saved by older versions lack newer fields; fill those with the defaults.
  return { ...DEFAULT_SETTINGS, ...settings }
}

export async function saveSettings(settings: Settings): Promise<void> {
  await db.settings.put({ ...settings, id: SETTINGS_ID })
}

/** Applies a partial change to the stored record. Fails if Setup has not saved one yet. */
export async function patchSettings(patch: Partial<Settings>): Promise<Settings> {
  return db.transaction('rw', db.settings, async () => {
    const current = await loadSettings()
    if (!current) throw new Error('No settings saved yet')
    const next = { ...current, ...patch }
    await saveSettings(next)
    return next
  })
}
