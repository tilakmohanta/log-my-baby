import { useEffect } from 'react'
import { RouterProvider, createBrowserRouter } from 'react-router-dom'
import { SnackbarHost } from '../components/SnackbarHost'
import { installWakeLockReacquire } from '../lib/wakeLock'
import { useSession } from '../store/session'
import { useSettingsStore } from '../store/settings'
import { routes } from './routes'

const router = createBrowserRouter(routes)

export function App() {
  useEffect(() => {
    void useSettingsStore.getState().load()
  }, [])

  useEffect(
    () =>
      installWakeLockReacquire(
        () => useSession.getState().started,
        (status) => useSession.getState().setWakeLock(status),
      ),
    [],
  )

  return (
    <>
      <RouterProvider router={router} />
      <SnackbarHost />
    </>
  )
}
