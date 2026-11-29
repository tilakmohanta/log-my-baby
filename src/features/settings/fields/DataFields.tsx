import { useEffect, useState, type ChangeEvent } from 'react'
import { ConfirmDialog } from '../../../components/ConfirmDialog'
import { db } from '../../../db/db'
import type { Settings } from '../../../db/types'
import {
  downloadBackup,
  downloadFile,
  exportBackup,
  fileDate,
  parseBackup,
  replaceAllData,
  type BackupFile,
} from '../../../lib/backup'
import { requestPersistentStorage } from '../../../lib/storage'
import { useSession } from '../../../store/session'
import { useSettingsStore } from '../../../store/settings'
import { useSnackbar } from '../../../store/snackbar'
import { entriesToCsv } from '../exportCsv'
import styles from './fields.module.css'

const dateTime = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
})

/** "Sun, Nov 29, 6:40 AM". */
function formatWhen(ts: number): string {
  return dateTime.format(ts)
}

/** Puts a backup on the device and refreshes the settings cache. */
async function applyBackup(backup: BackupFile): Promise<void> {
  await replaceAllData(backup)
  await useSettingsStore.getState().load()
}

/** S12 Data: last automatic backup, export JSON / CSV, import a backup, storage warning. */
export function DataFields({ settings }: { settings: Settings }) {
  const [pending, setPending] = useState<BackupFile | null>(null)
  const [error, setError] = useState<string | null>(null)
  const showSnackbar = useSnackbar((s) => s.show)

  const exportCsv = async () => {
    const now = Date.now()
    const entries = await db.entries.toArray()
    downloadFile(
      `log-my-baby-${fileDate(now)}.csv`,
      'text/csv',
      entriesToCsv(entries, settings.units, now),
    )
  }

  const chooseFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget
    const file = input.files?.[0]
    input.value = '' // choosing the same file again still fires a change
    if (!file) return
    const result = parseBackup(await file.text())
    if (result.ok) {
      setError(null)
      setPending(result.backup)
    } else {
      setPending(null)
      setError(result.error)
    }
  }

  const confirmImport = async (backup: BackupFile) => {
    setPending(null)
    const before = await exportBackup()
    await applyBackup(backup)
    showSnackbar({
      message: `Backup imported · ${backup.entries.length} entries`,
      onUndo: () => void applyBackup(before),
    })
  }

  return (
    <div className={`${styles.section} ${styles.roomy}`}>
      <StorageWarning />

      <p className={styles.dataLine}>
        Last automatic backup:{' '}
        <strong>{settings.lastBackupAt ? formatWhen(settings.lastBackupAt) : 'Never'}</strong>
      </p>
      <p className={styles.note}>
        A JSON backup of everything is downloaded once a day. Keep the files: Import puts one back.
      </p>

      <div className={styles.buttonRow}>
        <button type="button" className={styles.testButton} onClick={() => void downloadBackup()}>
          Export JSON
        </button>
        <button type="button" className={styles.testButton} onClick={() => void exportCsv()}>
          Export CSV
        </button>
        <label className={styles.testButton}>
          Import JSON
          <input
            type="file"
            accept="application/json,.json"
            className={styles.fileInput}
            onChange={(e) => void chooseFile(e)}
          />
        </label>
      </div>

      {error && (
        <p role="alert" className={styles.error}>
          Can’t import: {error}
        </p>
      )}

      {pending && (
        <ConfirmDialog
          message={`Replace all data on this device with the backup from ${formatWhen(pending.exportedAt)} (${pending.entries.length} entries)?`}
          confirmLabel="Replace data"
          cancelLabel="Cancel"
          onConfirm={() => void confirmImport(pending)}
          onCancel={() => setPending(null)}
        />
      )}
    </div>
  )
}

/** Shown when the browser hasn't promised to keep the data (navigator.storage.persist()). */
function StorageWarning() {
  const persistent = useSession((s) => s.storagePersistent)
  const setPersistent = useSession((s) => s.setStoragePersistent)

  // Re-check on open: the browser may have granted it since Tap to start.
  useEffect(() => {
    const storage = typeof navigator !== 'undefined' ? navigator.storage : undefined
    if (!storage?.persisted) return
    storage.persisted().then(setPersistent, () => {})
  }, [setPersistent])

  if (persistent !== false) return null
  return (
    <div role="status" className={styles.warningBox}>
      <span>
        Storage isn’t persistent: the browser may clear the data. Export a backup regularly.
      </span>
      <button
        type="button"
        className={styles.testButton}
        onClick={() => void requestPersistentStorage().then(setPersistent)}
      >
        Try again
      </button>
    </div>
  )
}
