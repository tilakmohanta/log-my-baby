import { create } from 'zustand'

export const SNACKBAR_DURATION_MS = 5_000

export interface SnackbarItem {
  /** Changes with every show(), so the host restarts its hide timer. */
  key: number
  message: string
  onUndo?: () => void
  durationMs: number
}

interface SnackbarState {
  current: SnackbarItem | null
  /** Shows a snackbar, replacing any that is showing. */
  show: (options: { message: string; onUndo?: () => void; durationMs?: number }) => void
  /** Hides the snackbar; with a key, only if that one is still showing. */
  hide: (key?: number) => void
}

let nextKey = 1

export const useSnackbar = create<SnackbarState>()((set, get) => ({
  current: null,
  show: ({ message, onUndo, durationMs = SNACKBAR_DURATION_MS }) =>
    set({ current: { key: nextKey++, message, onUndo, durationMs } }),
  hide: (key) => {
    if (key === undefined || get().current?.key === key) set({ current: null })
  },
}))
