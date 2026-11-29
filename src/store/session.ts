import { create } from 'zustand'
import type { WakeLockStatus } from '../lib/wakeLock'

/**
 * In-memory session state. Deliberately NOT persisted: every fresh launch (reload, phone
 * restart) starts with `started: false`, which sends the user through S0 "Tap to start".
 */
interface SessionState {
  started: boolean
  audioUnlocked: boolean
  wakeLock: WakeLockStatus
  /** Result of navigator.storage.persist(); null until known. */
  storagePersistent: boolean | null
  /** "Still feeding" (Flow F): don't ask again about this feed until `until`. */
  stillFeedingSnooze: { feedId: number; until: number } | null
  markStarted: () => void
  setAudioUnlocked: (unlocked: boolean) => void
  setWakeLock: (status: WakeLockStatus) => void
  setStoragePersistent: (persistent: boolean) => void
  snoozeStillFeeding: (feedId: number, until: number) => void
}

export const useSession = create<SessionState>()((set) => ({
  started: false,
  audioUnlocked: false,
  wakeLock: 'idle',
  storagePersistent: null,
  stillFeedingSnooze: null,
  markStarted: () => set({ started: true }),
  setAudioUnlocked: (audioUnlocked) => set({ audioUnlocked }),
  setWakeLock: (wakeLock) => set({ wakeLock }),
  setStoragePersistent: (storagePersistent) => set({ storagePersistent }),
  snoozeStillFeeding: (feedId, until) => set({ stillFeedingSnooze: { feedId, until } }),
}))
