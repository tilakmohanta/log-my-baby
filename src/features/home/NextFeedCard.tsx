import type { BreastSide, NextFeed } from '../../db/types'
import {
  formatClock,
  formatCountdown,
  formatCountdownWords,
  formatDuration,
  formatElapsed,
  formatInterval,
} from '../../lib/time'
import styles from './NextFeedCard.module.css'
import type { NextFeedState } from './nextFeedState'

const RADIUS = 48
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

interface NextFeedCardProps {
  nextFeed: NextFeed | null
  state: NextFeedState
  startSide: BreastSide | null
  /** Opens the S9 panel (change interval / turn off). Only offered once a round exists. */
  onOpen?: () => void
}

function lines(nextFeed: NextFeed | null, state: NextFeedState) {
  if (!nextFeed || state.status === 'none') {
    return { ring: '—', label: 'NEXT FEED', main: 'Not set', sub: 'Log a feed to start it' }
  }
  if (state.status === 'off') {
    return { ring: '—', label: 'NEXT FEED', main: 'Off', sub: 'Turned off this round' }
  }
  if (state.status === 'overdue') {
    const over = -state.remainingMs
    return {
      ring: `+${formatElapsed(over)}`,
      label: 'OVERDUE BY',
      main: formatDuration(over),
      sub: `Was due ${formatClock(nextFeed.dueAt)}`,
    }
  }
  return {
    ring: formatCountdown(state.remainingMs),
    label: 'NEXT FEED IN',
    main: formatCountdownWords(state.remainingMs),
    sub: `Due ${formatClock(nextFeed.dueAt)} · every ${formatInterval(nextFeed.intervalMin)}`,
  }
}

/**
 * S9: the next-feed countdown card on Home. Amber when due soon, red when overdue. Tapping
 * it opens the panel to change this round.
 */
export function NextFeedCard({ nextFeed, state, startSide, onOpen }: NextFeedCardProps) {
  const { ring, label, main, sub } = lines(nextFeed, state)
  const percent = Math.round(state.progress * 100)
  const side = startSide === 'left' ? 'Left' : startSide === 'right' ? 'Right' : null
  const tappable = Boolean(nextFeed && onOpen)

  const body = (
    <>
      <svg
        className={styles.ring}
        width="112"
        height="112"
        viewBox="0 0 112 112"
        role="img"
        aria-label={`Next feed countdown, ${percent} percent elapsed`}
      >
        <circle className={styles.track} cx="56" cy="56" r={RADIUS} />
        {state.progress > 0 && (
          <circle
            className={styles.arc}
            cx="56"
            cy="56"
            r={RADIUS}
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE * (1 - state.progress)}
            transform="rotate(-90 56 56)"
          />
        )}
        <text className={styles.ringText} x="56" y="62" textAnchor="middle">
          {ring}
        </text>
      </svg>
      <div className={styles.lines}>
        <span className={styles.label}>{label}</span>
        <span className={styles.main}>{main}</span>
        <span className={styles.sub}>{sub}</span>
        {side && <span className={styles.side}>Start with: {side}</span>}
      </div>
    </>
  )

  return (
    <section
      aria-label="Next feed"
      className={[styles.card, styles[state.status]].join(' ')}
      data-status={state.status}
    >
      {tappable ? (
        <button type="button" className={styles.body} aria-haspopup="dialog" onClick={onOpen}>
          {body}
        </button>
      ) : (
        <div className={styles.body}>{body}</div>
      )}
    </section>
  )
}
