/**
 * Screen Wake Lock helpers. The browser drops the lock whenever the page is hidden, so it
 * must be requested again each time the page becomes visible (see installWakeLockReacquire).
 */

export type WakeLockStatus = 'idle' | 'active' | 'released' | 'unsupported' | 'denied'

type StatusListener = (status: WakeLockStatus) => void

let sentinel: WakeLockSentinel | null = null
/** Set by installWakeLockReacquire: called when the lock is released, after the status. */
let onReleased: (() => void) | null = null

export function isWakeLockSupported(): boolean {
  return typeof navigator !== 'undefined' && 'wakeLock' in navigator && !!navigator.wakeLock
}

/** Requests the screen wake lock. Never throws; resolves with the resulting status. */
export async function requestWakeLock(onStatus?: StatusListener): Promise<WakeLockStatus> {
  if (!isWakeLockSupported()) {
    onStatus?.('unsupported')
    return 'unsupported'
  }
  if (sentinel && !sentinel.released) {
    onStatus?.('active')
    return 'active'
  }
  try {
    const lock = await navigator.wakeLock.request('screen')
    sentinel = lock
    lock.addEventListener('release', () => {
      if (sentinel === lock) sentinel = null
      onStatus?.('released')
      onReleased?.()
    })
    onStatus?.('active')
    return 'active'
  } catch {
    // NotAllowedError: page hidden, no user gesture, insecure context or a battery policy.
    onStatus?.('denied')
    return 'denied'
  }
}

/**
 * Re-requests the wake lock whenever the page becomes visible again, as long as
 * `shouldHold()` is true (i.e. the user has passed "Tap to start"). If the browser drops the
 * lock while the page is still visible (e.g. a battery policy), it retries once; the retry
 * allowance comes back each time the page becomes visible. Returns a cleanup.
 */
export function installWakeLockReacquire(
  shouldHold: () => boolean,
  onStatus?: StatusListener,
): () => void {
  let retried = false
  const handler = () => {
    if (document.visibilityState === 'visible' && shouldHold()) {
      retried = false
      void requestWakeLock(onStatus)
    }
  }
  const released = () => {
    if (retried || document.visibilityState !== 'visible' || !shouldHold()) return
    retried = true
    void requestWakeLock(onStatus)
  }
  onReleased = released
  document.addEventListener('visibilitychange', handler)
  return () => {
    document.removeEventListener('visibilitychange', handler)
    if (onReleased === released) onReleased = null
  }
}

/** Whether the screen may turn off: the lock is missing while the app should hold it. */
export function isWakeLockLost(status: WakeLockStatus): boolean {
  return status === 'released' || status === 'denied' || status === 'unsupported'
}

/** Test helper: forget the current sentinel. */
export function resetWakeLockForTests(): void {
  sentinel = null
}
