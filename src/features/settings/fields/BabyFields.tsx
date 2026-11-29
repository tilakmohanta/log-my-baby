import { ChipGroup, type ChipOption } from '../../../components/ChipGroup'
import { Field } from '../../../components/Field'
import type { Gender } from '../../../db/types'
import type { BabyForm, BabyFormErrors } from './babyForm'
import styles from './fields.module.css'

const GENDERS: ChipOption<Gender>[] = [
  { value: 'girl', label: 'Girl' },
  { value: 'boy', label: 'Boy' },
  { value: 'unspecified', label: 'Prefer not to say' },
]

interface BabyFieldsProps {
  value: BabyForm
  onChange: (patch: Partial<BabyForm>) => void
  /** Latest selectable date of birth, "YYYY-MM-DD". */
  maxDate: string
  errors?: BabyFormErrors
}

export function BabyFields({ value, onChange, maxDate, errors = {} }: BabyFieldsProps) {
  return (
    <div className={styles.section}>
      <Field
        label="BABY'S NAME"
        type="text"
        placeholder="e.g. Aaru"
        autoComplete="off"
        value={value.babyName}
        onChange={(e) => onChange({ babyName: e.target.value })}
        error={errors.babyName}
      />
      <div className={styles.row}>
        <Field
          className={styles.wide}
          label="DATE OF BIRTH"
          type="date"
          max={maxDate}
          value={value.date}
          onChange={(e) => onChange({ date: e.target.value })}
          error={errors.date}
        />
        <Field
          className={styles.narrow}
          label={
            <>
              TIME OF BIRTH <span className={styles.optional}>(optional)</span>
            </>
          }
          type="time"
          value={value.time}
          onChange={(e) => onChange({ time: e.target.value })}
        />
      </div>
      <ChipGroup
        label="Gender"
        options={GENDERS}
        value={value.gender}
        onChange={(gender) => onChange({ gender })}
      />
    </div>
  )
}
