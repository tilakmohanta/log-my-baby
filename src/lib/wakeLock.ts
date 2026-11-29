/**
 * Screen Wake Lock helpers. The browser drops the lock whenever the page is hidden, so it
 * must be requested again each time the page becomes visible (see installWakeLockReacquire).
 */

export type WakeLockStatus = 'idle' | 'active' | 'released' | 'unsupported' | 'denied'

type StatusListener = (status: WakeLockStatus) => void

let sentinel: WakeLockSentinel | null = null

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
 * `shouldHold()` is true (i.e. the user has passed "Tap to start"). Returns a cleanup.
 */
export function installWakeLockReacquire(
  shouldHold: () => boolean,
  onStatus?: StatusListener,
): () => void {
  const handler = () => {
    if (document.visibilityState === 'visible' && shouldHold()) {
      void requestWakeLock(onStatus)
    }
  }
  document.addEventListener('visibilitychange', handler)
  return () => document.removeEventListener('visibilitychange', handler)
}

/** Test helper: forget the current sentinel. */
export function resetWakeLockForTests(): void {
  sentinel = null
}
