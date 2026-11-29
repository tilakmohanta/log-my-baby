import { useId, useState, type FormEvent } from 'react'
import { pastTimeFromInput, toTimeInputValue } from '../lib/time'
import { Field } from './Field'
import styles from './TimeDialog.module.css'

interface TimeDialogProps {
  title: string
  /** The input's label, e.g. "Start time". */
  label: string
  initial: number
  saveLabel?: string
  /**
   * Called with the picked moment (a time later than now means yesterday). Return an error
   * message to keep the dialog open, or null when done.
   */
  onSave: (ts: number) => Promise<string | null> | string | null
  onCancel: () => void
}

/** A small modal to pick a past wall-clock time. Render it only while it should show. */
export function TimeDialog({
  title,
  label,
  initial,
  saveLabel = 'Save',
  onSave,
  onCancel,
}: TimeDialogProps) {
  const titleId = useId()
  const [value, setValue] = useState(() => toTimeInputValue(initial))
  const [error, setError] = useState<string | undefined>()

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const ts = pastTimeFromInput(value, Date.now())
    if (ts === null) {
      setError('Enter a time.')
      return
    }
    const result = await onSave(ts)
    if (result) setError(result)
  }

  return (
    <div
      className={styles.backdrop}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onCancel()
      }}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={styles.dialog}
        onSubmit={submit}
      >
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        <Field
          label={label}
          type="time"
          value={value}
          error={error}
          autoFocus
          onChange={(e) => {
            setValue(e.target.value)
            setError(undefined)
          }}
        />
        <div className={styles.actions}>
          <button type="button" className={styles.cancel} onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className={styles.save}>
            {saveLabel}
          </button>
        </div>
      </form>
    </div>
  )
}
