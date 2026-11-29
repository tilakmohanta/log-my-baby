import { Navigate, type RouteObject } from 'react-router-dom'
import { HomeScreen } from '../features/home/HomeScreen'
import { SettingsScreen } from '../features/settings/SettingsScreen'
import { TapToStart } from '../features/start/TapToStart'
import { TodayScreen } from '../features/today/TodayScreen'
import { RailLayout } from './RailLayout'
import { RequireStarted } from './RequireStarted'

export const routes: RouteObject[] = [
  { path: '/start', element: <TapToStart /> },
  {
    element: (
      <RequireStarted>
        <RailLayout />
      </RequireStarted>
    ),
    children: [
      { path: '/home', element: <HomeScreen /> },
      { path: '/today', element: <TodayScreen /> },
      { path: '/settings', element: <SettingsScreen /> },
    ],
  },
  { path: '/', element: <Navigate to="/home" replace /> },
  { path: '*', element: <Navigate to="/home" replace /> },
]
