import { useCallback, useEffect, useRef, useState } from 'react'
import { isIdle, msUntilIdle } from './idle'

const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'wheel'] as const

/**
 * True once there has been no touch, key or wheel for `delayMs`. Activity is recorded as a
 * timestamp and checked against `Date.now()`, so a throttled tab still gets it right.
 *
 * Once idle, window activity no longer clears it: the glance overlay swallows its own tap
 * and calls `reset()`, so that tap never reaches the button underneath.
 */
export function useIdle(delayMs: number, enabled = true): { idle: boolean; reset: () => void } {
  const lastActivity = useRef(0)
  const idleRef = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [idle, setIdle] = useState(false)

  const schedule = useCallback(() => {
    if (timer.current) clearTimeout(timer.current)
    const check = () => {
      const now = Date.now()
      if (isIdle(lastActivity.current, now, delayMs)) {
        idleRef.current = true
        setIdle(true)
      } else {
        timer.current = setTimeout(check, msUntilIdle(lastActivity.current, now, delayMs))
      }
    }
    timer.current = setTimeout(check, msUntilIdle(lastActivity.current, Date.now(), delayMs))
  }, [delayMs])

  const reset = useCallback(() => {
    lastActivity.current = Date.now()
    idleRef.current = false
    setIdle(false)
    schedule()
  }, [schedule])

  useEffect(() => {
    if (!enabled) return
    lastActivity.current = Date.now()
    schedule()
    const onActivity = () => {
      if (idleRef.current) return
      lastActivity.current = Date.now()
      schedule()
    }
    for (const type of ACTIVITY_EVENTS) window.addEventListener(type, onActivity, true)
    return () => {
      for (const type of ACTIVITY_EVENTS) window.removeEventListener(type, onActivity, true)
      if (timer.current) clearTimeout(timer.current)
    }
  }, [enabled, schedule])

  return { idle: enabled && idle, reset }
}
