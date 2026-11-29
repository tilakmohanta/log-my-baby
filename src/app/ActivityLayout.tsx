import { Outlet } from 'react-router-dom'
import { FeedDueAlert } from '../features/feedAlert/FeedDueAlert'
import { StillFeedingPrompt } from '../features/feeding/StillFeedingPrompt'

/** Wraps every screen after setup: the screen itself plus app-wide prompts and alerts. */
export function ActivityLayout() {
  return (
    <>
      <Outlet />
      <StillFeedingPrompt />
      {/* Last, so it stacks above everything else (S14). */}
      <FeedDueAlert />
    </>
  )
}
