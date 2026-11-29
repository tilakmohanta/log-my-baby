import { useEffect, useRef, type PointerEvent } from 'react'

/** Hold this long to long-press. */
export const LONG_PRESS_MS = 500
/** Moving the finger further than this cancels the long-press (it's a scroll or swipe). */
const MOVE_CANCEL_PX = 10

export interface LongPress {
  /** Spread onto the element. */
  handlers: {
    onPointerDown: (e: PointerEvent) => void
    onPointerMove: (e: PointerEvent) => void
    onPointerUp: () => void
    onPointerLeave: () => void
    onPointerCancel: () => void
    onContextMenu: (e: { preventDefault: () => void }) => void
  }
  /**
   * Call at the start of the element's click handler: true when the click ends a long-press
   * and must be ignored (the long-press already acted).
   */
  consumeClick: () => boolean
}

/**
 * Long-press on any pointer (finger, mouse, pen). With no callback, the handlers do nothing,
 * so a component can always call the hook.
 */
export function useLongPress(onLongPress?: () => void, delayMs = LONG_PRESS_MS): LongPress {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const origin = useRef<{ x: number; y: number } | null>(null)
  const fired = useRef(false)
  const callback = useRef(onLongPress)

  useEffect(() => {
    callback.current = onLongPress
  }, [onLongPress])

  const cancel = () => {
    if (timer.current !== null) clearTimeout(timer.current)
    timer.current = null
    origin.current = null
  }

  useEffect(() => cancel, [])

  return {
    handlers: {
      onPointerDown: (e) => {
        fired.current = false
        if (!callback.current) return
        cancel()
        origin.current = { x: e.clientX, y: e.clientY }
        timer.current = setTimeout(() => {
          timer.current = null
          fired.current = true
          callback.current?.()
        }, delayMs)
      },
      onPointerMove: (e) => {
        const o = origin.current
        if (o && Math.hypot(e.clientX - o.x, e.clientY - o.y) > MOVE_CANCEL_PX) cancel()
      },
      onPointerUp: cancel,
      onPointerLeave: cancel,
      onPointerCancel: cancel,
      // Android opens a context menu on a long touch; the long-press replaces it.
      onContextMenu: (e) => {
        if (callback.current) e.preventDefault()
      },
    },
    consumeClick: () => {
      if (!fired.current) return false
      fired.current = false
      return true
    },
  }
}
