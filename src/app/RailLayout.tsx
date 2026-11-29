import { Outlet } from 'react-router-dom'
import { NavRail } from '../components/NavRail'
import styles from './RailLayout.module.css'

/** Main-tab layout: slim navigation rail on the left, the active screen on the right. */
export function RailLayout() {
  return (
    <div className={styles.layout}>
      <NavRail />
      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  )
}
