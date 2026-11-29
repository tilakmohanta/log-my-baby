import { create } from 'zustand'
import { loadSettings, patchSettings, saveSettings } from '../db/settings'
import type { Settings } from '../db/types'

/** In-memory cache of the settings record. Dexie is the source of truth; writes go there first. */
interface SettingsState {
  status: 'loading' | 'ready'
  settings: Settings | null
  load: () => Promise<void>
  save: (settings: Settings) => Promise<void>
  update: (patch: Partial<Settings>) => Promise<void>
}

export const useSettingsStore = create<SettingsState>()((set) => ({
  status: 'loading',
  settings: null,
  load: async () => {
    const settings = await loadSettings()
    set({ status: 'ready', settings })
  },
  save: async (settings) => {
    await saveSettings(settings)
    set({ status: 'ready', settings })
  },
  update: async (patch) => {
    const settings = await patchSettings(patch)
    set({ settings })
  },
}))

/** Typed access to the saved settings for screens. */
export function useSettings() {
  const status = useSettingsStore((s) => s.status)
  const settings = useSettingsStore((s) => s.settings)
  const update = useSettingsStore((s) => s.update)
  return { status, settings, update }
}
