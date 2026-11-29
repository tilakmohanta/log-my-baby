import { useEffect } from 'react'
import { autoBackupDue, downloadBackup } from '../lib/backup'
import { useSettingsStore } from '../store/settings'

/** How often to check whether today's backup has been made. */
const CHECK_MS = 60 * 60_000

/** One backup at a time, even across StrictMode's double effects. */
let inFlight = false

/** Downloads today's backup if it hasn't been made yet, then records the time. */
export async function runAutoBackupIfDue(now = Date.now()): Promise<boolean> {
  const { settings, update } = useSettingsStore.getState()
  if (inFlight || !settings || !autoBackupDue(settings.lastBackupAt, now)) return false
  inFlight = true
  try {
    await downloadBackup(now)
    await update({ lastBackupAt: now })
    return true
  } catch (error) {
    console.error('Automatic backup failed', error)
    return false
  } finally {
    inFlight = false
  }
}

/** Daily automatic JSON backup (SPEC §2): checks now and then every hour. */
export function useAutoBackup(): void {
  useEffect(() => {
    void runAutoBackupIfDue()
    const id = setInterval(() => void runAutoBackupIfDue(), CHECK_MS)
    return () => clearInterval(id)
  }, [])
}
