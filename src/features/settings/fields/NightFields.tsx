import { Field } from '../../../components/Field'
import type { Settings } from '../../../db/types'
import { hhmmToMinutes, minutesToHhmm } from '../../../lib/birth'
import styles from './fields.module.css'

export type NightValue = Pick<Settings, 'nightStartMin' | 'nightEndMin'>

interface NightFieldsProps {
  value: NightValue
  onChange: (patch: Partial<NightValue>) => void
}

export function NightFields({ value, onChange }: NightFieldsProps) {
  const timeField = (key: keyof NightValue, label: string) => (
    <Field
      className={styles.narrow}
      label={label}
      type="time"
      value={minutesToHhmm(value[key])}
      onChange={(e) => {
        const minutes = hhmmToMinutes(e.target.value)
        if (minutes !== null) onChange({ [key]: minutes })
      }}
    />
  )
  return (
    <div className={styles.row}>
      {timeField('nightStartMin', 'DIM SCREEN FROM')}
      {timeField('nightEndMin', 'UNTIL')}
    </div>
  )
}
