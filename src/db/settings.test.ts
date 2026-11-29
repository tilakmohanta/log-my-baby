import { beforeEach, describe, expect, it } from 'vitest'
import { SAMPLE_SETTINGS } from '../test/settings'
import { db } from './db'
import { loadSettings, patchSettings, saveSettings } from './settings'

describe('settings table', () => {
  beforeEach(async () => {
    await db.settings.clear()
  })

  it('loads null before Setup has saved anything', async () => {
    expect(await loadSettings()).toBeNull()
  })

  it('saves and loads the one record', async () => {
    await saveSettings(SAMPLE_SETTINGS)
    expect(await loadSettings()).toEqual(SAMPLE_SETTINGS)
    await saveSettings({ ...SAMPLE_SETTINGS, babyName: 'Mira' })
    expect(await db.settings.count()).toBe(1)
  })

  it('patches fields and keeps the rest', async () => {
    await saveSettings(SAMPLE_SETTINGS)
    const next = await patchSettings({ units: 'oz', feedIntervalMin: 150 })
    expect(next).toEqual({ ...SAMPLE_SETTINGS, units: 'oz', feedIntervalMin: 150 })
    expect(await loadSettings()).toEqual(next)
  })

  it('refuses to patch when nothing is saved', async () => {
    await expect(patchSettings({ units: 'oz' })).rejects.toThrow()
  })
})
