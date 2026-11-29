import { useEffect } from 'react'
import { RouterProvider, createBrowserRouter } from 'react-router-dom'
import { installWakeLockReacquire } from '../lib/wakeLock'
import { useSession } from '../store/session'
import { routes } from './routes'

const router = createBrowserRouter(routes)

export function App() {
  useEffect(
    () =>
      installWakeLockReacquire(
        () => useSession.getState().started,
        (status) => useSession.getState().setWakeLock(status),
      ),
    [],
  )

  return <RouterProvider router={router} />
}
