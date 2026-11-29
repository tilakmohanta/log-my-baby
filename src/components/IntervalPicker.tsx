import { useState } from 'react'
import { CUSTOM_INTERVAL, isPresetInterval } from '../lib/interval'
import { formatInterval } from '../lib/time'
import { ChipGroup, type ChipOption } from './ChipGroup'
import { Stepper } from './Stepper'

type IntervalChoice = 120 | 180 | 'custom'

const INTERVALS: ChipOption<IntervalChoice>[] = [
  { value: 120, label: '2 h' },
  { value: 180, label: '3 h' },
  { value: 'custom', label: 'Custom' },
]

interface IntervalPickerProps {
  label: string
  /** Minutes. */
  value: number
  onChange: (minutes: number) => void
  layout?: 'stacked' | 'inline'
}

/** 2 h / 3 h / Custom chips; Custom reveals a 15-minute stepper (1 h – 6 h). */
export function IntervalPicker({ label, value, onChange, layout = 'inline' }: IntervalPickerProps) {
  // Custom stays selected even if the stepper lands on 2 h or 3 h.
  const [custom, setCustom] = useState(() => !isPresetInterval(value))
  const choice: IntervalChoice = custom ? 'custom' : (value as 120 | 180)

  const pick = (next: IntervalChoice) => {
    if (next === 'custom') {
      setCustom(true)
      if (isPresetInterval(value)) onChange(CUSTOM_INTERVAL.initial)
    } else {
      setCustom(false)
      onChange(next)
    }
  }

  return (
    <ChipGroup layout={layout} label={label} options={INTERVALS} value={choice} onChange={pick}>
      {custom && (
        <Stepper
          label="Custom interval"
          value={value}
          min={CUSTOM_INTERVAL.min}
          max={CUSTOM_INTERVAL.max}
          step={CUSTOM_INTERVAL.step}
          format={formatInterval}
          onChange={onChange}
        />
      )}
    </ChipGroup>
  )
}
