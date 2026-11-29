import { Field } from '../../../components/Field'
import type { Settings } from '../../../db/types'
import { hhmmToMinutes, minutesToHhmm } from '../../../lib/birth'
import styles from './fields.module.css'

export type ReminderValue = Pick<Settings, 'vitaminDTimeMin' | 'vitaminDDose'>

interface ReminderFieldsProps {
  value: ReminderValue
  onChange: (patch: Partial<ReminderValue>) => void
}

export function ReminderFields({ value, onChange }: ReminderFieldsProps) {
  return (
    <div className={styles.row}>
      <Field
        className={styles.narrow}
        label="VITAMIN D REMINDER"
        type="time"
        value={minutesToHhmm(value.vitaminDTimeMin)}
        onChange={(e) => {
          const minutes = hhmmToMinutes(e.target.value)
          if (minutes !== null) onChange({ vitaminDTimeMin: minutes })
        }}
      />
      <Field
        className={styles.wide}
        label={
          <>
            DOSE <span className={styles.optional}>(as on the label)</span>
          </>
        }
        type="text"
        placeholder="e.g. 1 drop / 400 IU"
        autoComplete="off"
        value={value.vitaminDDose}
        onChange={(e) => onChange({ vitaminDDose: e.target.value })}
      />
    </div>
  )
}
