import styles from './Stepper.module.css'

interface StepperProps {
  /** Accessible name, e.g. "Custom interval". */
  label: string
  value: number
  min: number
  max: number
  step: number
  onChange: (value: number) => void
  format?: (value: number) => string
}

/** − value + control with large touch targets. */
export function Stepper({ label, value, min, max, step, onChange, format = String }: StepperProps) {
  return (
    <div role="group" aria-label={label} className={styles.stepper}>
      <button
        type="button"
        className={styles.button}
        aria-label={`Decrease ${label.toLowerCase()}`}
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - step))}
      >
        −
      </button>
      <output className={styles.value} aria-live="polite">
        {format(value)}
      </output>
      <button
        type="button"
        className={styles.button}
        aria-label={`Increase ${label.toLowerCase()}`}
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + step))}
      >
        +
      </button>
    </div>
  )
}
