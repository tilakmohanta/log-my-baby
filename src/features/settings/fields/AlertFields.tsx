import { useId, type ReactNode } from 'react'
import { ChipGroup, type ChipOption } from '../../../components/ChipGroup'
import { Stepper } from '../../../components/Stepper'
import type { Settings } from '../../../db/types'
import { playChime } from '../../../lib/chime'
import styles from './fields.module.css'

export type AlertValue = Pick<Settings, 'alertsOn' | 'alertLeadMin' | 'chimeVolume'>

const ON_OFF: ChipOption<'on' | 'off'>[] = [
  { value: 'on', label: 'On' },
  { value: 'off', label: 'Off' },
]

interface AlertFieldsProps {
  value: AlertValue
  onChange: (patch: Partial<AlertValue>) => void
}

/** S12 Alerts: feed-due alert on/off, how early the card warns, chime volume. */
export function AlertFields({ value, onChange }: AlertFieldsProps) {
  return (
    <div className={`${styles.section} ${styles.roomy}`}>
      <ChipGroup
        layout="inline"
        label="Feed-due alert"
        options={ON_OFF}
        value={value.alertsOn ? 'on' : 'off'}
        onChange={(v) => onChange({ alertsOn: v === 'on' })}
      />
      <LabelledRow label="Warn before due">
        <Stepper
          label="Warn before due"
          value={value.alertLeadMin}
          min={0}
          max={60}
          step={5}
          format={(m) => `${m} min`}
          onChange={(alertLeadMin) => onChange({ alertLeadMin })}
        />
      </LabelledRow>
      <LabelledRow label="Chime volume">
        <Stepper
          label="Chime volume"
          value={value.chimeVolume}
          min={0}
          max={100}
          step={10}
          format={(v) => `${v} %`}
          onChange={(chimeVolume) => onChange({ chimeVolume })}
        />
        <button
          type="button"
          className={styles.testButton}
          onClick={() => playChime(value.chimeVolume)}
        >
          Test chime
        </button>
      </LabelledRow>
      <p className={styles.note}>
        The Home card turns amber this early. When the feed is due, a full-screen alert shows with a
        chime every 2 minutes until you start feeding, snooze or dismiss it.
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
