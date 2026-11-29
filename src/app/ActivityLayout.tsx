import { Outlet } from 'react-router-dom'
import { FeedDueAlert } from '../features/feedAlert/FeedDueAlert'
import { StillFeedingPrompt } from '../features/feeding/StillFeedingPrompt'
import { GlanceMode } from '../features/glance/GlanceMode'
import { isDimmed } from '../lib/night'
import { useNow } from '../lib/useNow'
import { useSettings } from '../store/settings'
import styles from './ActivityLayout.module.css'
import { useAutoBackup } from './useAutoBackup'

/** Night dimming is re-checked this often. */
const NIGHT_TICK_MS = 60_000

/**
 * Wraps every screen after setup: the screen itself plus app-wide prompts, glance mode and
 * alerts. Night dimming and big text apply to everything inside the wrapper; the feed-due
 * alert sits outside it so it always shows at full strength (S14).
 */
export function ActivityLayout() {
  const { settings } = useSettings()
  const now = useNow(NIGHT_TICK_MS)
  useAutoBackup()

  const night = settings
    ? isDimmed(settings.nightDim, now, settings.nightStartMin, settings.nightEndMin)
    : false

  return (
    <>
      <div className={styles.wrapper} data-night={night} data-big-text={settings?.bigText ?? false}>
        <Outlet />
        <StillFeedingPrompt />
        {night && <div className={styles.dim} data-testid="night-dim" aria-hidden="true" />}
        <GlanceMode />
      </div>
      {/* Last and outside the wrapper, so it stacks above everything at full strength. */}
      <FeedDueAlert />
    </>
  )
}
