import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { unlockAudio } from '../../lib/audio'
import { requestPersistentStorage } from '../../lib/storage'
import { requestWakeLock } from '../../lib/wakeLock'
import { useSession } from '../../store/session'
import { renderRoutes } from '../../test/renderRoutes'
import { SAMPLE_SETTINGS, resetSettings } from '../../test/settings'

vi.mock('../../lib/audio', () => ({ unlockAudio: vi.fn(async () => true) }))
vi.mock('../../lib/storage', () => ({ requestPersistentStorage: vi.fn(async () => true) }))
vi.mock('../../lib/wakeLock', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../lib/wakeLock')>()),
  requestWakeLock: vi.fn(async (onStatus?: (s: string) => void) => {
    onStatus?.('active')
    return 'active'
  }),
}))

describe('S0 Tap to start', () => {
  beforeEach(async () => {
    useSession.setState({ started: false, audioUnlocked: false, wakeLock: 'idle' })
    vi.clearAllMocks()
    await resetSettings(SAMPLE_SETTINGS)
  })

  it("shows the app name, the baby's name and one big start button", () => {
    renderRoutes('/start')
    expect(screen.getByText('Log My Baby')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Aaru' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tap to start' })).toBeInTheDocument()
  })

  it('unlocks audio, requests the wake lock and persistence, then opens Home', async () => {
    const { router } = renderRoutes('/start')
    await userEvent.click(screen.getByRole('button', { name: 'Tap to start' }))

    expect(unlockAudio).toHaveBeenCalledTimes(1)
    expect(requestWakeLock).toHaveBeenCalledTimes(1)
    expect(requestPersistentStorage).toHaveBeenCalledTimes(1)
    expect(router.state.location.pathname).toBe('/home')
    expect(screen.getByRole('region', { name: 'Quick log' })).toBeInTheDocument()

    const state = useSession.getState()
    expect(state.started).toBe(true)
    await vi.waitFor(() => expect(useSession.getState().wakeLock).toBe('active'))
    await vi.waitFor(() => expect(useSession.getState().audioUnlocked).toBe(true))
  })

  it('starts even when the wake lock is unavailable, and says so on Home', async () => {
    vi.mocked(requestWakeLock).mockImplementationOnce(async (onStatus) => {
      onStatus?.('unsupported')
      return 'unsupported'
    })
    renderRoutes('/start')
    await userEvent.click(screen.getByRole('button', { name: 'Tap to start' }))

    expect(screen.getByRole('region', { name: 'Quick log' })).toBeInTheDocument()
    expect(await screen.findByRole('status')).toHaveTextContent(/Screen may turn off/)
  })
})
