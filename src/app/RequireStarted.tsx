import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useSession } from '../store/session'

/** Sends every fresh launch through S0 "Tap to start", then back to where it was headed. */
export function RequireStarted({ children }: { children: ReactNode }) {
  const started = useSession((s) => s.started)
  const location = useLocation()

  if (!started) {
    const next = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`/start?next=${next}`} replace />
  }
  return children
}
