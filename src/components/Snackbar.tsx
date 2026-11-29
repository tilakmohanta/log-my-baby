import styles from './Snackbar.module.css'

interface SnackbarProps {
  message: string
  onUndo?: () => void
}

/** "Diaper logged · UNDO": a short confirmation with an optional Undo, bottom centre. */
export function Snackbar({ message, onUndo }: SnackbarProps) {
  return (
    <div role="status" className={styles.snackbar}>
      <span>{message}</span>
      {onUndo && (
        <button type="button" className={styles.undo} onClick={onUndo}>
          UNDO
        </button>
      )}
    </div>
  )
}
