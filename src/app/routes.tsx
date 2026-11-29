import type { ReactNode } from 'react'
import { Navigate, type RouteObject } from 'react-router-dom'
import { BurpScreen } from '../features/burp/BurpScreen'
import { DiaperScreen } from '../features/diaper/DiaperScreen'
import { FeedDetailsScreen } from '../features/feeding/FeedDetailsScreen'
import { FeedingScreen } from '../features/feeding/FeedingScreen'
import { HomeScreen } from '../features/home/HomeScreen'
import { SettingsScreen } from '../features/settings/SettingsScreen'
import { SleepScreen } from '../features/sleep/SleepScreen'
import { SetupScreen } from '../features/setup/SetupScreen'
import { TapToStart } from '../features/start/TapToStart'
import { EntryEditScreen } from '../features/today/edit/EntryEditScreen'
import { TodayScreen } from '../features/today/TodayScreen'
import { ActivityLayout } from './ActivityLayout'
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
  {
    element: guarded(<ActivityLayout />),
    children: [
      { path: '/feeding', element: <FeedingScreen /> },
      { path: '/feeding/:id/details', element: <FeedDetailsScreen /> },
      { path: '/diaper', element: <DiaperScreen /> },
      { path: '/burp', element: <BurpScreen /> },
      { path: '/sleep', element: <SleepScreen /> },
      { path: '/entry/new', element: <EntryEditScreen /> },
      { path: '/entry/:id', element: <EntryEditScreen /> },
      {
        element: <RailLayout />,
        children: [
          { path: '/home', element: <HomeScreen /> },
          { path: '/today', element: <TodayScreen /> },
          { path: '/settings', element: <SettingsScreen /> },
        ],
      },
    ],
  },
  { path: '/', element: <Navigate to="/home" replace /> },
  { path: '*', element: <Navigate to="/home" replace /> },
]
