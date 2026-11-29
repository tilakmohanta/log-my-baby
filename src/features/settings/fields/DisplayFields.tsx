import { useId, type ReactNode } from 'react'
import { ChipGroup, type ChipOption } from '../../../components/ChipGroup'
import { Stepper } from '../../../components/Stepper'
import type { NightDimMode, Settings } from '../../../db/types'
import { NightFields } from './NightFields'
import styles from './fields.module.css'

export type DisplayValue = Pick<
  Settings,
  'nightDim' | 'nightStartMin' | 'nightEndMin' | 'glanceDelaySec' | 'bigText'
>

const DIM_OPTIONS: ChipOption<NightDimMode>[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'always', label: 'Always' },
  { value: 'off', label: 'Off' },
]

const ON_OFF: ChipOption<'on' | 'off'>[] = [
  { value: 'on', label: 'On' },
  { value: 'off', label: 'Off' },
]

/** "45 s", "1 min", "1 min 30 s". */
function formatDelay(sec: number): string {
  if (sec < 60) return `${sec} s`
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return s ? `${m} min ${s} s` : `${m} min`
}

interface DisplayFieldsProps {
  value: DisplayValue
  onChange: (patch: Partial<DisplayValue>) => void
}

/** S12 Display: night dimming (auto / always / off) and its hours, glance delay, big text. */
export function DisplayFields({ value, onChange }: DisplayFieldsProps) {
  return (
    <div className={`${styles.section} ${styles.roomy}`}>
      <ChipGroup
        layout="inline"
        label="Night dimming"
        options={DIM_OPTIONS}
        value={value.nightDim}
        onChange={(nightDim) => onChange({ nightDim })}
      />
      {value.nightDim === 'auto' && <NightFields value={value} onChange={onChange} />}
      <LabelledRow label="Glance after">
        <Stepper
          label="Glance after"
          value={value.glanceDelaySec}
          min={30}
          max={300}
          step={15}
          format={formatDelay}
          onChange={(glanceDelaySec) => onChange({ glanceDelaySec })}
        />
      </LabelledRow>
      <ChipGroup
        layout="inline"
        label="Big text"
        options={ON_OFF}
        value={value.bigText ? 'on' : 'off'}
        onChange={(v) => onChange({ bigText: v === 'on' })}
      />
      <p className={styles.note}>
        The screen dims during night hours; the feed-due alert still shows at full strength. With no
        touch for the glance delay, only the next feed and last feed show in huge text. Big text
        enlarges the next-feed card, the “Last” tiles and running timers.
      </p>
    </div>
  )
}

function LabelledRow({ label, children }: { label: string; children: ReactNode }) {
  const id = useId()
  return (
    <div role="group" aria-labelledby={id} className={styles.labelledRow}>
      <span id={id} className={styles.rowLabel}>
        {label}
      </span>
      {children}
    </div>
  )
}
