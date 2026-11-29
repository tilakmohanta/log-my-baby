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
  markStarted: () => void
  setAudioUnlocked: (unlocked: boolean) => void
  setWakeLock: (status: WakeLockStatus) => void
}

export const useSession = create<SessionState>()((set) => ({
  started: false,
  audioUnlocked: false,
  wakeLock: 'idle',
  markStarted: () => set({ started: true }),
  setAudioUnlocked: (audioUnlocked) => set({ audioUnlocked }),
  setWakeLock: (wakeLock) => set({ wakeLock }),
}))
