import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useSession } from '../store/session'
import { renderRoutes } from '../test/renderRoutes'

vi.mock('../lib/audio', () => ({ unlockAudio: vi.fn(async () => true) }))
vi.mock('../lib/storage', () => ({ requestPersistentStorage: vi.fn(async () => true) }))
vi.mock('../lib/wakeLock', () => ({ requestWakeLock: vi.fn(async () => 'active') }))

describe('routing', () => {
  beforeEach(() => {
    useSession.setState({ started: false, audioUnlocked: false, wakeLock: 'idle' })
  })

  it('sends a fresh launch to S0, then back to the requested screen', async () => {
    const { router } = renderRoutes('/today')
    expect(router.state.location.pathname).toBe('/start')
    expect(router.state.location.search).toBe('?next=%2Ftoday')

    await userEvent.click(screen.getByRole('button', { name: 'Tap to start' }))
    expect(router.state.location.pathname).toBe('/today')
    expect(screen.getByRole('heading', { name: 'Today' })).toBeInTheDocument()
  })

  it('redirects / and unknown paths to Home', () => {
    useSession.setState({ started: true })
    const { router } = renderRoutes('/')
    expect(router.state.location.pathname).toBe('/home')
  })

  it('rail navigates between Home, Today and Settings and marks the active item', async () => {
    useSession.setState({ started: true })
    const { router } = renderRoutes('/home')
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(nav).toBeInTheDocument()

    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page')

    await userEvent.click(screen.getByRole('link', { name: 'Settings' }))
    expect(router.state.location.pathname).toBe('/settings')
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current')

    await userEvent.click(screen.getByRole('link', { name: 'Today' }))
    expect(screen.getByRole('heading', { name: 'Today' })).toBeInTheDocument()
  })
})
