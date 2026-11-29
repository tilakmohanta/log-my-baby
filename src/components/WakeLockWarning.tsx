import { WarningIcon } from '../assets/icons/WarningIcon'
import { isWakeLockLost, requestWakeLock } from '../lib/wakeLock'
import { useSession } from '../store/session'
import styles from './WakeLockWarning.module.css'

/**
 * A small warning shown while the screen wake lock is lost. Tapping it asks for the lock
 * again (a tap is a user gesture, which some browsers need).
 */
export function WakeLockWarning({ className }: { className?: string }) {
  const wakeLock = useSession((s) => s.wakeLock)
  const setWakeLock = useSession((s) => s.setWakeLock)
  if (!isWakeLockLost(wakeLock)) return null
  return (
    <button
      type="button"
      className={[styles.warning, className].filter(Boolean).join(' ')}
      aria-label="Screen may turn off — tap to keep awake"
      title="Screen may turn off — tap to keep awake"
      onClick={(e) => {
        e.stopPropagation()
        void requestWakeLock(setWakeLock)
      }}
    >
      <WarningIcon size={22} />
    </button>
  )
}
