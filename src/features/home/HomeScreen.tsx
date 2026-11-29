import { PlaceholderScreen } from '../../components/PlaceholderScreen'
import { useSession } from '../../store/session'
import styles from './HomeScreen.module.css'

export function HomeScreen() {
  const wakeLock = useSession((s) => s.wakeLock)
  const showNotice = wakeLock === 'unsupported' || wakeLock === 'denied'

  return (
    <PlaceholderScreen title="Home">
      {showNotice && (
        <p role="status" className={styles.notice}>
          Screen may turn off: keep-awake isn&apos;t available here
          {wakeLock === 'denied' ? ' (needs HTTPS)' : ''}.
        </p>
      )}
    </PlaceholderScreen>
  )
}
