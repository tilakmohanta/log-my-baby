import { useState } from 'react'
import { ChipGroup, type ChipOption } from '../../../components/ChipGroup'
import { Stepper } from '../../../components/Stepper'
import type { CountFrom, MilkUnits, Settings } from '../../../db/types'
import styles from './fields.module.css'
import { CUSTOM_INTERVAL, formatInterval, isPresetInterval } from './interval'

export type FeedingValue = Pick<Settings, 'feedIntervalMin' | 'countFrom' | 'units'>

type IntervalChoice = 120 | 180 | 'custom'

const INTERVALS: ChipOption<IntervalChoice>[] = [
  { value: 120, label: '2 h' },
  { value: 180, label: '3 h' },
  { value: 'custom', label: 'Custom' },
]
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
  // Custom stays selected even if the stepper lands on 2 h or 3 h.
  const [custom, setCustom] = useState(() => !isPresetInterval(value.feedIntervalMin))
  const choice: IntervalChoice = custom ? 'custom' : (value.feedIntervalMin as 120 | 180)

  const pickInterval = (next: IntervalChoice) => {
    if (next === 'custom') {
      setCustom(true)
      if (isPresetInterval(value.feedIntervalMin)) {
        onChange({ feedIntervalMin: CUSTOM_INTERVAL.initial })
      }
    } else {
      setCustom(false)
      onChange({ feedIntervalMin: next })
    }
  }

  return (
    <div className={`${styles.section} ${styles.roomy}`}>
      <ChipGroup
        layout="inline"
        label="Next feed, by default, in"
        options={INTERVALS}
        value={choice}
        onChange={pickInterval}
      >
        {custom && (
          <Stepper
            label="Custom interval"
            value={value.feedIntervalMin}
            min={CUSTOM_INTERVAL.min}
            max={CUSTOM_INTERVAL.max}
            step={CUSTOM_INTERVAL.step}
            format={formatInterval}
            onChange={(feedIntervalMin) => onChange({ feedIntervalMin })}
          />
        )}
      </ChipGroup>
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
