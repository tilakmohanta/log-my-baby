import { useId, type ReactNode } from 'react'
import { Chip } from './Chip'
import styles from './ChipGroup.module.css'

export interface ChipOption<T> {
  value: T
  label: string
}

interface ChipGroupProps<T> {
  label: string
  options: ChipOption<T>[]
  value: T
  onChange: (value: T) => void
  /** "stacked": label above the chips. "inline": label in a fixed column on the left. */
  layout?: 'stacked' | 'inline'
  /** Extra content after the chips (e.g. a stepper for "Custom"). */
  children?: ReactNode
}

/** A labelled single-choice set of chips. */
export function ChipGroup<T extends string | number>({
  label,
  options,
  value,
  onChange,
  layout = 'stacked',
  children,
}: ChipGroupProps<T>) {
  const labelId = useId()
  return (
    <div role="group" aria-labelledby={labelId} className={styles[layout]}>
      <span id={labelId} className={styles.label}>
        {label}
      </span>
      <div className={styles.chips}>
        {options.map((option) => (
          <Chip
            key={String(option.value)}
            selected={option.value === value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </Chip>
        ))}
        {children}
      </div>
    </div>
  )
}
