import { useNavigate } from 'react-router-dom'
import { BackIcon } from '../assets/icons/BackIcon'
import { PlaceholderScreen } from '../components/PlaceholderScreen'
import styles from './FullScreenPlaceholder.module.css'

/** Full-screen stand-in (no rail) for activity screens built in later phases. */
export function FullScreenPlaceholder({ title }: { title: string }) {
  const navigate = useNavigate()
  return (
    <div className={styles.page}>
      <PlaceholderScreen title={title}>
        <button type="button" className={styles.back} onClick={() => navigate('/home')}>
          <BackIcon size={22} />
          Back to Home
        </button>
      </PlaceholderScreen>
    </div>
  )
}
