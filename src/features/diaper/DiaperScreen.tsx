import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BackIcon } from '../../assets/icons/BackIcon'
import { CheckIcon } from '../../assets/icons/CheckIcon'
import { ClockIcon } from '../../assets/icons/ClockIcon'
import { TimeDialog } from '../../components/TimeDialog'
import { addEntry, deleteEntry } from '../../db/entries'
import type { PoopColour } from '../../db/types'
import { formatClock } from '../../lib/time'
import { useNow } from '../../lib/useNow'
import { useSettings } from '../../store/settings'
import { useSnackbar } from '../../store/snackbar'
import {
  KIND_OPTIONS,
  PEE_OPTIONS,
  POOP_COLOURS,
  TEXTURE_OPTIONS,
  buildDiaperDetails,
  colourNeedsCheck,
  isDirty,
  isWet,
  type DiaperForm,
} from './diaperLogic'
import styles from './DiaperScreen.module.css'

const INITIAL_FORM: DiaperForm = {
  kind: 'pee',
  peeAmount: 'medium',
  poopColour: null,
  poopTexture: null,
  creamApplied: false,
}

/** S6 Diaper quick log: most changes are Pee → amount → Save. */
export function DiaperScreen() {
  const navigate = useNavigate()
  const { settings } = useSettings()
  const showSnackbar = useSnackbar((s) => s.show)
  const now = useNow(30_000)
  const [form, setForm] = useState<DiaperForm>(INITIAL_FORM)
  /** The changed time, or null for "Now". */
  const [pickedAt, setPickedAt] = useState<number | null>(null)
  const [editingTime, setEditingTime] = useState(false)
  const [saving, setSaving] = useState(false)

  const set = (patch: Partial<DiaperForm>) => setForm((f) => ({ ...f, ...patch }))
  const wet = isWet(form.kind)
  const dirty = isDirty(form.kind)
  const at = pickedAt ?? now
  const warn = dirty && settings !== null && colourNeedsCheck(form.poopColour, settings.birthAt, at)
  const colourName = POOP_COLOURS.find((c) => c.value === form.poopColour)?.label

  const save = async () => {
    if (saving) return
    setSaving(true)
    const time = pickedAt ?? Date.now()
    const id = await addEntry({
      type: 'diaper',
      startAt: time,
      endAt: time,
      details: buildDiaperDetails(form),
    })
    showSnackbar({ message: 'Diaper logged', onUndo: () => void deleteEntry(id) })
    navigate('/home')
  }

  const pickColour = (colour: PoopColour) =>
    set({ poopColour: form.poopColour === colour ? null : colour })

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <button
          type="button"
          className={styles.back}
          aria-label="Back to Home"
          onClick={() => navigate('/home')}
        >
          <BackIcon size={22} strokeWidth={2.2} />
        </button>
        <h1 className={styles.title}>Diaper change</h1>
        <button
          type="button"
          className={styles.time}
          aria-label={`Time: ${pickedAt === null ? 'now' : formatClock(pickedAt)}. Change time`}
          onClick={() => setEditingTime(true)}
        >
          <ClockIcon size={18} />
          {pickedAt === null ? `Now · ${formatClock(now)}` : formatClock(pickedAt)}
        </button>
      </header>

      <div role="group" aria-label="What was in it?" className={styles.kinds}>
        {KIND_OPTIONS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={form.kind === value}
            className={styles.kind}
            onClick={() => set({ kind: value })}
          >
            {label}
          </button>
        ))}
      </div>

      <div className={styles.body}>
        <section className={[styles.panel, styles.peePanel].join(' ')} aria-labelledby="pee-label">
          <span id="pee-label" className={styles.label}>
            HOW MUCH PEE?
          </span>
          {wet ? (
            <div role="group" aria-labelledby="pee-label" className={styles.row}>
              {PEE_OPTIONS.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={form.peeAmount === value}
                  className={styles.chip}
                  onClick={() => set({ peeAmount: value })}
                >
                  {label}
                </button>
              ))}
            </div>
          ) : (
            <span className={styles.hint}>No pee in this diaper.</span>
          )}
          <button
            type="button"
            aria-pressed={form.creamApplied}
            className={styles.cream}
            onClick={() => set({ creamApplied: !form.creamApplied })}
          >
            Rash cream applied?{' '}
            <span className={styles.creamValue}>{form.creamApplied ? 'Yes' : 'No'}</span>
          </button>
        </section>

        <section
          className={[styles.panel, styles.poopPanel].join(' ')}
          aria-labelledby="poop-label"
        >
          <span id="poop-label" className={styles.label}>
            POOP COLOUR &amp; TEXTURE <span className={styles.optional}>(optional)</span>
          </span>
          {dirty ? (
            <>
              <div role="group" aria-label="Poop colour" className={styles.row}>
                {POOP_COLOURS.map(({ value, label, cssVar }) => (
                  <button
                    key={value}
                    type="button"
                    aria-label={label}
                    aria-pressed={form.poopColour === value}
                    className={styles.swatch}
                    onClick={() => pickColour(value)}
                  >
                    <span className={styles.swatchDot} style={{ background: cssVar }} />
                  </button>
                ))}
                {colourName && <span className={styles.colourName}>{colourName}</span>}
              </div>
              <div role="group" aria-label="Poop texture" className={styles.row}>
                {TEXTURE_OPTIONS.map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={form.poopTexture === value}
                    className={styles.chip}
                    onClick={() => set({ poopTexture: form.poopTexture === value ? null : value })}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {warn && (
                <p role="note" className={styles.warn}>
                  This colour can be worth checking with your paediatrician.
                </p>
              )}
            </>
          ) : (
            <span className={styles.hint}>Pick Poop or Both to add details.</span>
          )}
        </section>

        <button type="button" className={styles.save} disabled={saving} onClick={() => void save()}>
          <CheckIcon size={30} strokeWidth={2.6} />
          Save
        </button>
      </div>

      {editingTime && (
        <TimeDialog
          title="When was the change?"
          label="Time"
          initial={at}
          onSave={(ts) => {
            setPickedAt(ts)
            setEditingTime(false)
            return null
          }}
          onCancel={() => setEditingTime(false)}
        />
      )}
    </div>
  )
}
