import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BackIcon } from '../../assets/icons/BackIcon'
import { CheckIcon } from '../../assets/icons/CheckIcon'
import { ClockIcon } from '../../assets/icons/ClockIcon'
import { TimeDialog } from '../../components/TimeDialog'
import { addEntry, deleteEntry } from '../../db/entries'
import { formatClock } from '../../lib/time'
import { useNow } from '../../lib/useNow'
import { useSettings } from '../../store/settings'
import { useSnackbar } from '../../store/snackbar'
import { DiaperFields } from './DiaperFields'
import { buildDiaperDetails, type DiaperForm } from './diaperLogic'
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
  const at = pickedAt ?? now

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

      <DiaperFields form={form} onChange={set} birthAt={settings?.birthAt ?? null} at={at}>
        <button type="button" className={styles.save} disabled={saving} onClick={() => void save()}>
          <CheckIcon size={30} strokeWidth={2.6} />
          Save
        </button>
      </DiaperFields>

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
