import { Outlet } from 'react-router-dom'
import { StillFeedingPrompt } from '../features/feeding/StillFeedingPrompt'

/** Wraps every screen after setup: the screen itself plus app-wide prompts (Flow F). */
export function ActivityLayout() {
  return (
    <>
      <Outlet />
      <StillFeedingPrompt />
    </>
  )
}
