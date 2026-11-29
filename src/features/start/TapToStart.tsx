import { useNavigate, useSearchParams } from 'react-router-dom'
import { useSettings } from '../../store/settings'
import { safeNextPath } from './nextPath'
import { startSession } from './startSession'
import styles from './TapToStart.module.css'

/** S0 — shown on every fresh launch. The one tap unlocks sound and keeps the screen on. */
export function TapToStart() {
  const navigate = useNavigate()
  const [params] = useSearchParams()

  const { settings } = useSettings()
  const babyName = settings?.babyName || 'Baby'

  const handleStart = () => {
    startSession()
    navigate(safeNextPath(params.get('next')), { replace: true })
  }

  return (
    <main className={styles.screen}>
      <p className={styles.app}>Log My Baby</p>
      <h1 className={styles.name}>{babyName}</h1>
      <button type="button" className={styles.start} onClick={handleStart} autoFocus>
        Tap to start
      </button>
      <p className={styles.hint}>Keeps the screen on and turns on the feed chime</p>
    </main>
  )
}
