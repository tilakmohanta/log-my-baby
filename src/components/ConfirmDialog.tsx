import { useId } from 'react'
import styles from './ConfirmDialog.module.css'

interface ConfirmDialogProps {
  message: string
  confirmLabel: string
  cancelLabel: string
  onConfirm: () => void
  onCancel: () => void
  /** Escape. Defaults to `onCancel`; set it when Cancel is an action of its own. */
  onDismiss?: () => void
}

/**
 * A rare question that prevents harm (e.g. a double dose). Everyday actions use the Undo
 * snackbar instead. Render it only while it should show.
 */
export function ConfirmDialog({
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  onDismiss = onCancel,
}: ConfirmDialogProps) {
  const messageId = useId()
  return (
    <div
      className={styles.backdrop}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onDismiss()
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={messageId}
        className={styles.dialog}
      >
        <p id={messageId} className={styles.message}>
          {message}
        </p>
        <div className={styles.actions}>
          <button type="button" className={styles.cancel} onClick={onCancel} autoFocus>
            {cancelLabel}
          </button>
          <button type="button" className={styles.confirm} onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
