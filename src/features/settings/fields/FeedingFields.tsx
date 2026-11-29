import { ChipGroup, type ChipOption } from '../../../components/ChipGroup'
import { IntervalPicker } from '../../../components/IntervalPicker'
import type { CountFrom, MilkUnits, Settings } from '../../../db/types'
import styles from './fields.module.css'

export type FeedingValue = Pick<Settings, 'feedIntervalMin' | 'countFrom' | 'units'>

const COUNT_FROM: ChipOption<CountFrom>[] = [
  { value: 'start', label: 'Start of feed' },
  { value: 'end', label: 'End of feed' },
]
const UNITS: ChipOption<MilkUnits>[] = [
  { value: 'ml', label: 'ml' },
  { value: 'oz', label: 'oz' },
]

interface FeedingFieldsProps {
  value: FeedingValue
  onChange: (patch: Partial<FeedingValue>) => void
}

export function FeedingFields({ value, onChange }: FeedingFieldsProps) {
  return (
    <div className={`${styles.section} ${styles.roomy}`}>
      <IntervalPicker
        label="Next feed, by default, in"
        value={value.feedIntervalMin}
        onChange={(feedIntervalMin) => onChange({ feedIntervalMin })}
      />
      <ChipGroup
        layout="inline"
        label="Count the next feed from"
        options={COUNT_FROM}
        value={value.countFrom}
        onChange={(countFrom) => onChange({ countFrom })}
      />
      <ChipGroup
        layout="inline"
        label="Milk units"
        options={UNITS}
        value={value.units}
        onChange={(units) => onChange({ units })}
      />
    </div>
  )
}
