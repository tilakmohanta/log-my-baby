import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { useLongPress } from '../lib/useLongPress'
import styles from './BigButton.module.css'

export type BigButtonTone = 'feed' | 'diaper' | 'sleep' | 'burp' | 'vitd' | 'other' | 'stop'

interface BigButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'title'> {
  tone: BigButtonTone
  icon: ReactNode
  title: string
  subtitle: string
  /** Hold the button (S2: log something that already happened). Its click is then skipped. */
  onLongPress?: () => void
}

/** A Home grid button: coloured tile, icon chip top-left, title and subtitle at the bottom. */
export function BigButton({
  tone,
  icon,
  title,
  subtitle,
  className,
  type = 'button',
  onLongPress,
  onClick,
  ...rest
}: BigButtonProps) {
  const longPress = useLongPress(onLongPress)
  return (
    <button
      type={type}
      className={[styles.button, styles[tone], className ?? ''].join(' ').trim()}
      {...longPress.handlers}
      {...rest}
      onClick={(e) => {
        if (!longPress.consumeClick()) onClick?.(e)
      }}
    >
      <span className={styles.chip}>{icon}</span>
      <span className={styles.text}>
        <span className={styles.title}>{title}</span>
        <span className={styles.subtitle}>{subtitle}</span>
      </span>
    </button>
  )
}
