import { unlockAudio } from '../../lib/audio'
import { requestPersistentStorage } from '../../lib/storage'
import { requestWakeLock } from '../../lib/wakeLock'
import { useSession } from '../../store/session'

/**
 * Runs everything the "Tap to start" gesture unlocks. Must be called synchronously from the
 * click handler: audio resume and the wake-lock request both need the user gesture. Nothing
 * here blocks the app from starting; statuses are filled in as the promises settle.
 */
export function startSession(): void {
  const { markStarted, setAudioUnlocked, setWakeLock, setStoragePersistent } = useSession.getState()

  void unlockAudio().then(setAudioUnlocked)
  void requestWakeLock(setWakeLock)
  void requestPersistentStorage().then(setStoragePersistent)

  markStarted()
}
