import { useNavigate } from 'react-router-dom'
import { getNextFeed } from '../../db/nextFeed'
import { formatClock } from '../../lib/time'
import { useLiveQuery } from '../../lib/useLiveQuery'
import styles from './BurpPlaceholder.module.css'

/**
 * Stand-in for S5 until phase 6: confirms the feed was saved and offers Skip. The feed's id
 * arrives as `?feed=` so the real burp screen can link to it.
 */
export function BurpPlaceholder() {
  const navigate = useNavigate()
  const nextFeed = useLiveQuery(getNextFeed)

  return (
    <div className={styles.page}>
      {nextFeed && !nextFeed.off && (
        <p role="status" className={styles.banner}>
          Feed saved · next feed due {formatClock(nextFeed.dueAt)}
        </p>
      )}
      <h1 className={styles.title}>Burping</h1>
      <p className={styles.note}>The burp timer is coming soon.</p>
      <button type="button" className={styles.skip} onClick={() => navigate('/home')}>
        Skip
      </button>
    </div>
  )
}
