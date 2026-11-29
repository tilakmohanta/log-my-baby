import { useCallback } from 'react'
import { getRunningSleep, updateSleep } from '../../db/sleeps'
import { formatDuration } from '../../lib/time'
import { useSnackbar } from '../../store/snackbar'
import { resumeSleep, sleepDurationMs, stopSleep, type SleepEntry } from './sleepLogic'

/**
 * "Woke up" (S7) and the Home STOP button: stops the running sleep now and shows
 * "Sleep saved · 54 m" with Undo, which sets the same sleep running again.
 */
export function useStopSleep() {
  const showSnackbar = useSnackbar((s) => s.show)
  return useCallback(
    async (sleep: SleepEntry) => {
      const { id } = sleep
      if (id === undefined) return
      const endAt = Date.now()
      await updateSleep(id, (e) => (e.endAt === undefined ? stopSleep(e, endAt) : null), endAt)
      showSnackbar({
        message: `Sleep saved · ${formatDuration(sleepDurationMs(sleep, endAt))}`,
        onUndo: () => void undoStop(id),
      })
    },
    [showSnackbar],
  )
}

/** Undo "Woke up", unless a new sleep has started since (only one sleep runs at a time). */
async function undoStop(id: number): Promise<void> {
  if (await getRunningSleep()) return
  await updateSleep(id, resumeSleep)
}
