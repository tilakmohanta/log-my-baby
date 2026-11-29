import type { SleepDetails } from '../../db/types'
import { FELL_ASLEEP_OPTIONS, LOCATION_OPTIONS } from './sleepLogic'
import styles from './SleepFields.module.css'

interface SleepFieldsProps {
  value: SleepDetails
  onChange: (details: SleepDetails) => void
}

/** S7 sleep details: where she is sleeping and how she fell asleep. */
export function SleepFields({ value, onChange }: SleepFieldsProps) {
  /** A second tap on the chosen chip clears it (both questions are optional). */
  const toggle = <K extends keyof SleepDetails>(key: K, chosen: SleepDetails[K]) =>
    onChange({ ...value, [key]: value[key] === chosen ? undefined : chosen })

  return (
    <>
      <div role="group" aria-labelledby="sleep-where" className={styles.group}>
        <span id="sleep-where" className={styles.groupLabel}>
          WHERE IS SHE SLEEPING?
        </span>
        <div className={styles.places}>
          {LOCATION_OPTIONS.map(({ value: v, label }) => (
            <button
              key={v}
              type="button"
              aria-pressed={value.location === v}
              className={styles.chip}
              onClick={() => toggle('location', v)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div role="group" aria-labelledby="sleep-how" className={styles.group}>
        <span id="sleep-how" className={styles.groupLabel}>
          HOW DID SHE FALL ASLEEP? <span className={styles.optional}>(optional)</span>
        </span>
        <div className={styles.how}>
          {FELL_ASLEEP_OPTIONS.map(({ value: v, label }) => (
            <button
              key={v}
              type="button"
              aria-pressed={value.fellAsleep === v}
              className={[styles.chip, styles.small].join(' ')}
              onClick={() => toggle('fellAsleep', v)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </>
  )
}
