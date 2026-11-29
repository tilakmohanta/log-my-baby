import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { DEFAULT_SETTINGS, type Settings } from '../../db/types'
import { agePreview } from '../../lib/age'
import { fromBirthAt } from '../../lib/birth'
import { useNow } from '../../lib/useNow'
import { useSettings, useSettingsStore } from '../../store/settings'
import { BabyFields } from '../settings/fields/BabyFields'
import { EMPTY_BABY_FORM, validateBabyForm, type BabyForm } from '../settings/fields/babyForm'
import { FeedingFields } from '../settings/fields/FeedingFields'
import { NightFields } from '../settings/fields/NightFields'
import { ReminderFields } from '../settings/fields/ReminderFields'
import fieldStyles from '../settings/fields/fields.module.css'
import styles from './SetupScreen.module.css'

const STEPS = ['Baby', 'Feeding', 'Reminders'] as const
const TITLES = ['About your baby', 'Feeding', 'Reminders & night mode'] as const

type Rest = Omit<Settings, 'babyName' | 'birthAt' | 'birthTimeKnown' | 'gender'>

/** S1 — first-launch setup: Baby → Feeding → Reminders, then "Start logging". */
export function SetupScreen() {
  const { status, settings } = useSettings()
  const navigate = useNavigate()
  const now = useNow()
  const [step, setStep] = useState(0)
  const [baby, setBaby] = useState<BabyForm>(EMPTY_BABY_FORM)
  const [rest, setRest] = useState<Rest>(DEFAULT_SETTINGS)
  const [saving, setSaving] = useState(false)

  if (status === 'loading') return null
  if (settings && !saving) return <Navigate to="/home" replace />

  const { value: babyValue, birthAt, errors } = validateBabyForm(baby, now)
  const preview = agePreview({ ...baby, birthAt }, now)
  // Only explain why Next is disabled once something has been typed.
  const hint =
    !babyValue && (baby.babyName || baby.date) ? (errors.babyName ?? errors.date ?? '') : ''
  const isLast = step === STEPS.length - 1
  const patchRest = (patch: Partial<Rest>) => setRest((r) => ({ ...r, ...patch }))

  const finish = async () => {
    if (!babyValue) return
    setSaving(true)
    await useSettingsStore.getState().save({ ...rest, ...babyValue })
    navigate('/home', { replace: true })
  }

  return (
    <main className={styles.screen}>
      <aside className={styles.aside}>
        <div className={styles.brand}>
          <span className={styles.appName}>Log My Baby</span>
          <span className={styles.subtitle}>Quick setup · 1 minute</span>
        </div>
        <ol className={styles.steps} aria-label="Setup steps">
          {STEPS.map((label, i) => (
            <li
              key={label}
              className={i === step ? `${styles.step} ${styles.current}` : styles.step}
              aria-current={i === step ? 'step' : undefined}
            >
              <span
                className={i <= step ? `${styles.num} ${styles.numOn}` : styles.num}
                aria-hidden="true"
              >
                {i < step ? '✓' : i + 1}
              </span>
              {label}
            </li>
          ))}
        </ol>
        <span className={styles.later}>You can change all of this later in Settings.</span>
      </aside>

      <section className={styles.card} aria-labelledby="setup-title">
        <h1 id="setup-title" className={styles.title}>
          {TITLES[step]}
        </h1>

        {step === 0 && (
          <BabyFields
            value={baby}
            onChange={(patch) => setBaby((b) => ({ ...b, ...patch }))}
            maxDate={fromBirthAt(now, false).date}
          />
        )}
        {step === 1 && <FeedingFields value={rest} onChange={patchRest} />}
        {step === 2 && (
          <div className={`${fieldStyles.section} ${fieldStyles.roomy}`}>
            <ReminderFields value={rest} onChange={patchRest} />
            <NightFields value={rest} onChange={patchRest} />
            <p className={fieldStyles.note}>
              The feed-due alert shows on the full screen with a chime, even when dimmed.
            </p>
          </div>
        )}

        <div className={styles.footer}>
          {hint && step === 0 ? (
            <span className={styles.hint} role="status">
              {hint}
            </span>
          ) : (
            <span className={styles.preview}>{preview}</span>
          )}
          <span className={styles.spacer} />
          {step > 0 && (
            <Button variant="secondary" onClick={() => setStep(step - 1)}>
              Back
            </Button>
          )}
          {isLast ? (
            <Button onClick={finish} disabled={!babyValue || saving}>
              Start logging
            </Button>
          ) : (
            <Button onClick={() => setStep(step + 1)} disabled={!babyValue}>
              Next
            </Button>
          )}
        </div>
      </section>
    </main>
  )
}
