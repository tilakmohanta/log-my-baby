import { BurpIcon } from '../../assets/icons/BurpIcon'
import { StopIcon } from '../../assets/icons/StopIcon'
import { BigButton } from '../../components/BigButton'
import { formatElapsed, formatTimer } from '../../lib/time'
import { useNow } from '../../lib/useNow'
import type { BurpEntry } from '../burp/burpLogic'
import { sleepDurationMs, type SleepEntry } from '../sleep/sleepLogic'
import { activeElapsedMs, currentSide, isPaused, type FeedEntry } from '../feeding/feedLogic'
import { SIDE_LABEL } from '../feeding/useStopFeed'
import styles from './ActiveTimerBanner.module.css'

/** Running timers on Home tick every second; the rest of Home refreshes every 30 s. */
const TIMER_TICK_MS = 1_000

interface ActiveTimerBannerProps {
  feed: FeedEntry
  onOpen: () => void
}

/** "Feeding · 12:34 · Left breast" across the top of the grid; tapping opens the live timer. */
export function ActiveTimerBanner({ feed, onOpen }: ActiveTimerBannerProps) {
  const now = useNow(TIMER_TICK_MS)
  const what =
    feed.details.method === 'breast' ? `${SIDE_LABEL[currentSide(feed.details)]} breast` : 'Bottle'
  const state = isPaused(feed.details) ? 'Paused' : 'Feeding'
  return (
    <button type="button" className={styles.banner} onClick={onOpen}>
      <span className={styles.dot} />
      {state} · <span className={styles.time}>{formatTimer(activeElapsedMs(feed, now))}</span> ·{' '}
      {what}
      <span className={styles.open}>Open timer</span>
    </button>
  )
}

/** The Feeding grid button while a feed runs: STOP with the running time. */
export function FeedStopButton({
  feed,
  onStop,
  onLongPress,
}: {
  feed: FeedEntry
  onStop: () => void
  onLongPress?: () => void
}) {
  const now = useNow(TIMER_TICK_MS)
  return (
    <BigButton
      tone="stop"
      icon={<StopIcon size={26} />}
      title="STOP"
      subtitle={`Feeding ${formatTimer(activeElapsedMs(feed, now))}`}
      aria-label="Stop feeding"
      onClick={onStop}
      onLongPress={onLongPress}
    />
  )
}

/** The Sleep grid button while she sleeps: STOP with "Sleeping 0:25" (h:mm); tapping saves. */
export function SleepStopButton({
  sleep,
  onStop,
  onLongPress,
}: {
  sleep: SleepEntry
  onStop: () => void
  onLongPress?: () => void
}) {
  const now = useNow(TIMER_TICK_MS)
  return (
    <BigButton
      tone="stop"
      icon={<StopIcon size={26} />}
      title="STOP"
      subtitle={`Sleeping ${formatElapsed(sleepDurationMs(sleep, now))}`}
      aria-label="Stop sleep"
      onClick={onStop}
      onLongPress={onLongPress}
    />
  )
}

/** The Burping grid button while a burp timer runs: shows the time and opens S5. */
export function BurpRunningButton({
  burp,
  onOpen,
  onLongPress,
}: {
  burp: BurpEntry
  onOpen: () => void
  onLongPress?: () => void
}) {
  const now = useNow(TIMER_TICK_MS)
  return (
    <BigButton
      tone="burp"
      icon={<BurpIcon size={30} />}
      title="Burping"
      subtitle={`${formatTimer(now - burp.startAt)} · tap to open`}
      onClick={onOpen}
      onLongPress={onLongPress}
    />
  )
}
