import { useState } from 'react'
import { addEntry, deleteEntry } from '../../db/entries'
import { formatClock } from '../../lib/time'
import { useSnackbar } from '../../store/snackbar'
import { VITAMIN_D_NAME } from './vitaminD'

/**
 * S8 one-tap Vitamin D. Logs at once with an Undo snackbar; if a dose was already given
 * today, asks first (`confirming`) to prevent a double dose.
 */
export function useVitaminD(dose: string, givenTodayAt: number | null) {
  const [confirming, setConfirming] = useState(false)
  const showSnackbar = useSnackbar((s) => s.show)

  const logNow = async () => {
    const at = Date.now()
    const id = await addEntry({
      type: 'medicine',
      startAt: at,
      endAt: at,
      details: { name: VITAMIN_D_NAME, dose },
    })
    showSnackbar({
      message: `Vitamin D logged at ${formatClock(at)}`,
      onUndo: () => void deleteEntry(id),
    })
  }

  return {
    confirming,
    log: () => {
      if (givenTodayAt !== null) setConfirming(true)
      else void logNow()
    },
    confirm: () => {
      setConfirming(false)
      void logNow()
    },
    cancel: () => setConfirming(false),
  }
}
