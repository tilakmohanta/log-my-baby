import type { ReactNode } from 'react'
import { Navigate, type RouteObject } from 'react-router-dom'
import { HomeScreen } from '../features/home/HomeScreen'
import { SettingsScreen } from '../features/settings/SettingsScreen'
import { SetupScreen } from '../features/setup/SetupScreen'
import { TapToStart } from '../features/start/TapToStart'
import { TodayScreen } from '../features/today/TodayScreen'
import { FullScreenPlaceholder } from './FullScreenPlaceholder'
import { RailLayout } from './RailLayout'
import { RequireSettings } from './RequireSettings'
import { RequireStarted } from './RequireStarted'

/** Wraps a screen that needs Tap to start and saved settings. */
function guarded(element: ReactNode): ReactNode {
  return (
    <RequireStarted>
      <RequireSettings>{element}</RequireSettings>
    </RequireStarted>
  )
}

/** Activity screens that open full screen from Home; placeholders until their phase. */
const ACTIVITY_PLACEHOLDERS: { path: string; title: string }[] = [
  { path: '/feeding', title: 'Feeding' },
  { path: '/diaper', title: 'Diaper' },
  { path: '/sleep', title: 'Sleep' },
  { path: '/burp', title: 'Burping' },
  { path: '/other', title: 'Other' },
]

export const routes: RouteObject[] = [
  { path: '/start', element: <TapToStart /> },
  {
    path: '/setup',
    element: (
      <RequireStarted>
        <SetupScreen />
      </RequireStarted>
    ),
  },
  ...ACTIVITY_PLACEHOLDERS.map(({ path, title }) => ({
    path,
    element: guarded(<FullScreenPlaceholder title={title} />),
  })),
  {
    element: guarded(<RailLayout />),
    children: [
      { path: '/home', element: <HomeScreen /> },
      { path: '/today', element: <TodayScreen /> },
      { path: '/settings', element: <SettingsScreen /> },
    ],
  },
  { path: '/', element: <Navigate to="/home" replace /> },
  { path: '*', element: <Navigate to="/home" replace /> },
]
