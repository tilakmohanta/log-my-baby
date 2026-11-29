import { useRef, useState, type PointerEvent } from 'react'
import styles from './TimelineRow.module.css'

/** A horizontal move past this many px is a swipe, not a tap. */
const SWIPE_START_PX = 10
/** Swiped left past this share of the row width deletes it. */
const DELETE_SHARE = 0.35

interface TimelineRowProps {
  tone: 'feed' | 'burp' | 'diaper' | 'sleep' | 'vitd' | 'other'
  time: string
  title: string
  detail: string
  /** A burp under its feed: indented, darker. */
  child?: boolean
  onOpen: () => void
  onDelete: () => void
}

/**
 * One S10 entry: coloured dot, time, title, detail. Tap opens it; swipe left (or press
 * Delete on the focused row) deletes it, with Undo offered by the caller.
 */
export function TimelineRow({
  tone,
  time,
  title,
  detail,
  child,
  onOpen,
  onDelete,
}: TimelineRowProps) {
  const start = useRef<{ x: number; y: number; id: number } | null>(null)
  const swiped = useRef(false)
  const [dx, setDx] = useState(0)

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    start.current = { x: e.clientX, y: e.clientY, id: e.pointerId }
    swiped.current = false
  }

  const onPointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    const s = start.current
    if (!s || s.id !== e.pointerId) return
    const moveX = e.clientX - s.x
    if (!swiped.current) {
      // Only a mostly horizontal drag to the left is a swipe; vertical drags scroll the list.
      if (Math.abs(moveX) < SWIPE_START_PX || Math.abs(moveX) < Math.abs(e.clientY - s.y)) return
      swiped.current = true
      e.currentTarget.setPointerCapture?.(e.pointerId)
    }
    setDx(Math.min(0, moveX))
  }

  const onPointerEnd = (e: PointerEvent<HTMLButtonElement>) => {
    if (!start.current) return
    start.current = null
    if (!swiped.current) return
    const width = e.currentTarget.offsetWidth || 1
    if (-dx > width * DELETE_SHARE) onDelete()
    setDx(0)
  }

  return (
    <li className={[styles.item, child ? styles.child : ''].join(' ').trim()}>
      {dx < 0 && (
        <span className={styles.behind} aria-hidden="true">
          Delete
        </span>
      )}
      <button
        type="button"
        className={styles.row}
        style={dx ? { transform: `translateX(${dx}px)`, transition: 'none' } : undefined}
        aria-label={`${time}, ${title}${detail ? `, ${detail}` : ''}. Swipe left or press Delete to delete`}
        onClick={() => {
          // The click that ends a swipe must not also open the entry.
          if (swiped.current) {
            swiped.current = false
            return
          }
          onOpen()
        }}
        onKeyDown={(e) => {
          if (e.key === 'Delete' || e.key === 'Backspace') {
            e.preventDefault()
            onDelete()
          }
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={() => {
          start.current = null
          setDx(0)
        }}
      >
        <span className={[styles.dot, styles[tone]].join(' ')} />
        <span className={styles.time}>{time}</span>
        <span className={styles.text}>
          <span className={styles.title}>{title}</span>
          {detail && <span className={styles.detail}>{detail}</span>}
        </span>
      </button>
    </li>
  )
}
