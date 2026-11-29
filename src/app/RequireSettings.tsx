import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useSettings } from '../store/settings'

/** Sends the very first launch to S1 Setup; renders nothing while settings load. */
export function RequireSettings({ children }: { children: ReactNode }) {
  const { status, settings } = useSettings()
  if (status === 'loading') return null
  if (!settings) return <Navigate to="/setup" replace />
  return children
}
