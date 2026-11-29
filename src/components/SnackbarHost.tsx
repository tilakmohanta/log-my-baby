import { useEffect } from 'react'
import { useSnackbar } from '../store/snackbar'
import { Snackbar } from './Snackbar'

/** Renders the current snackbar once for the whole app and hides it after its duration. */
export function SnackbarHost() {
  const current = useSnackbar((s) => s.current)
  const hide = useSnackbar((s) => s.hide)

  useEffect(() => {
    if (!current) return
    const id = setTimeout(() => hide(current.key), current.durationMs)
    return () => clearTimeout(id)
  }, [current, hide])

  if (!current) return null
  const { key, message, onUndo } = current
  return (
    <Snackbar
      key={key}
      message={message}
      onUndo={
        onUndo &&
        (() => {
          hide(key)
          onUndo()
        })
      }
    />
  )
}
