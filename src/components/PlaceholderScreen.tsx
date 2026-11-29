import type { ReactNode } from 'react'
import styles from './PlaceholderScreen.module.css'

interface PlaceholderScreenProps {
  title: string
  children?: ReactNode
}

/** Temporary body for screens that are built in later phases. */
export function PlaceholderScreen({ title, children }: PlaceholderScreenProps) {
  return (
    <section className={styles.screen} aria-labelledby="screen-title">
      <h1 id="screen-title" className={styles.title}>
        {title}
      </h1>
      <p className={styles.note}>Coming soon</p>
      {children}
    </section>
  )
}
