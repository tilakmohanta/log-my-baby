import type { ComponentType } from 'react'
import { NavLink } from 'react-router-dom'
import type { IconProps } from '../assets/icons/Icon'
import { HomeIcon } from '../assets/icons/HomeIcon'
import { SettingsIcon } from '../assets/icons/SettingsIcon'
import { TodayIcon } from '../assets/icons/TodayIcon'
import styles from './NavRail.module.css'
import { WakeLockWarning } from './WakeLockWarning'

interface RailItem {
  to: string
  label: string
  icon: ComponentType<IconProps>
}

const ITEMS: RailItem[] = [
  { to: '/home', label: 'Home', icon: HomeIcon },
  { to: '/today', label: 'Today', icon: TodayIcon },
  { to: '/settings', label: 'Settings', icon: SettingsIcon },
]

export function NavRail() {
  return (
    <nav aria-label="Main" className={styles.rail}>
      {ITEMS.map(({ to, label, icon: ItemIcon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) => (isActive ? `${styles.item} ${styles.active}` : styles.item)}
        >
          <ItemIcon size={22} />
          <span>{label}</span>
        </NavLink>
      ))}
      <WakeLockWarning className={styles.warning} />
    </nav>
  )
}
