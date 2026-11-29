import type { ButtonHTMLAttributes, ReactNode } from 'react'
import styles from './BigButton.module.css'

export type BigButtonTone = 'feed' | 'diaper' | 'sleep' | 'burp' | 'vitd' | 'other' | 'stop'

interface BigButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'title'> {
  tone: BigButtonTone
  icon: ReactNode
  title: string
  subtitle: string
}

/** A Home grid button: coloured tile, icon chip top-left, title and subtitle at the bottom. */
export function BigButton({
  tone,
  icon,
  title,
  subtitle,
  className,
  type = 'button',
  ...rest
}: BigButtonProps) {
  return (
    <button
      type={type}
      className={[styles.button, styles[tone], className ?? ''].join(' ').trim()}
      {...rest}
    >
      <span className={styles.chip}>{icon}</span>
      <span className={styles.text}>
        <span className={styles.title}>{title}</span>
        <span className={styles.subtitle}>{subtitle}</span>
      </span>
    </button>
  )
}
