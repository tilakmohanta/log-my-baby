import { useState } from 'react'
import type { Settings } from '../../db/types'
import { agePreview } from '../../lib/age'
import { fromBirthAt } from '../../lib/birth'
import { useNow } from '../../lib/useNow'
import { useSettings } from '../../store/settings'
import { AlertFields } from './fields/AlertFields'
import { BabyFields } from './fields/BabyFields'
import { babyFormFrom, validateBabyForm, type BabyForm } from './fields/babyForm'
import { FeedingFields } from './fields/FeedingFields'
import { NightFields } from './fields/NightFields'
import { ReminderFields } from './fields/ReminderFields'
import fieldStyles from './fields/fields.module.css'
import styles from './SettingsScreen.module.css'

const GROUPS = ['Baby', 'Feeding', 'Alerts', 'Reminders', 'Display'] as const
type Group = (typeof GROUPS)[number]

/** S12 — every Setup field, grouped. Each change is saved right away. */
export function SettingsScreen() {
  const { settings, update } = useSettings()
  const [group, setGroup] = useState<Group>('Baby')

  // The rail routes only render once settings exist (RequireSettings).
  if (!settings) return null
  const save = (patch: Partial<Settings>) => void update(patch)

  return (
    <section className={styles.screen} aria-labelledby="settings-title">
      <div className={styles.aside}>
        <h1 id="settings-title" className={styles.heading}>
          Settings
        </h1>
        <div className={styles.groups} role="group" aria-label="Settings groups">
          {GROUPS.map((g) => (
            <button
              key={g}
              type="button"
              className={g === group ? `${styles.group} ${styles.current}` : styles.group}
              aria-pressed={g === group}
              onClick={() => setGroup(g)}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.card}>
        <h2 className={styles.title}>{group}</h2>
        {group === 'Baby' && <BabySettingsForm settings={settings} onSave={save} />}
        {group === 'Feeding' && <FeedingFields value={settings} onChange={save} />}
        {group === 'Alerts' && <AlertFields value={settings} onChange={save} />}
        {group === 'Reminders' && <ReminderFields value={settings} onChange={save} />}
        {group === 'Display' && (
          <div className={fieldStyles.section}>
            <NightFields value={settings} onChange={save} />
            <p className={fieldStyles.note}>
              The screen dims during these hours. The feed-due alert still shows at full strength.
            </p>
          </div>
        )}
      </div>
    </section>
  )
}

/** Keeps the raw inputs locally so an in-progress edit (empty name) is shown but not saved. */
function BabySettingsForm({
  settings,
  onSave,
}: {
  settings: Settings
  onSave: (patch: Partial<Settings>) => void
}) {
  const now = useNow()
  const [form, setForm] = useState<BabyForm>(() => babyFormFrom(settings))
  const { birthAt, errors } = validateBabyForm(form, now)

  const change = (patch: Partial<BabyForm>) => {
    const next = { ...form, ...patch }
    setForm(next)
    const { value } = validateBabyForm(next, Date.now())
    if (value) onSave(value)
  }

  return (
    <>
      <BabyFields
        value={form}
        onChange={change}
        maxDate={fromBirthAt(now, false).date}
        errors={errors}
      />
      <span className={styles.preview}>{agePreview({ ...form, birthAt }, now)}</span>
    </>
  )
}
