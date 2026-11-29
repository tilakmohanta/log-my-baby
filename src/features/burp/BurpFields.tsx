import type { BurpDetails } from '../../db/types'
import { RESULT_OPTIONS, SPIT_UP_OPTIONS } from './burpLogic'
import styles from './BurpFields.module.css'

type BurpChoice = Pick<BurpDetails, 'result' | 'spitUp'>

interface BurpFieldsProps {
  value: BurpChoice
  onChange: (patch: Partial<BurpChoice>) => void
}

/** S5 burp details: how it went and any spit-up. */
export function BurpFields({ value, onChange }: BurpFieldsProps) {
  return (
    <>
      <OptionRow
        label="HOW DID IT GO?"
        options={RESULT_OPTIONS}
        value={value.result}
        onChange={(result) => onChange({ result })}
      />
      <OptionRow
        label="SPIT-UP?"
        options={SPIT_UP_OPTIONS}
        value={value.spitUp}
        onChange={(spitUp) => onChange({ spitUp })}
      />
    </>
  )
}

interface OptionRowProps<T> {
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}

function OptionRow<T extends string>({ label, options, value, onChange }: OptionRowProps<T>) {
  return (
    <div role="group" aria-label={label} className={styles.group}>
      <span className={styles.groupLabel}>{label}</span>
      <div className={styles.row}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={option.value === value}
            className={styles.chip}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}
