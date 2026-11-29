import { screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { startNextFeed } from '../db/nextFeed'
import { useSession } from '../store/session'
import { renderRoutes } from '../test/renderRoutes'
import { SAMPLE_SETTINGS, resetSettings } from '../test/settings'

vi.mock('../lib/chime', () => ({ playChime: vi.fn() }))

describe('night dimming and big text', () => {
  beforeEach(() => {
    useSession.setState({ started: true, wakeLock: 'active' })
  })

  it('"always" dims the screens, but the feed-due alert sits outside the dimmed wrapper', async () => {
    await resetSettings({ ...SAMPLE_SETTINGS, nightDim: 'always', lastBackupAt: Date.now() })
    await startNextFeed(Date.now() - 60_000, 180)
    renderRoutes('/home')

    const dim = await screen.findByTestId('night-dim')
    const wrapper = dim.parentElement!
    expect(wrapper).toHaveAttribute('data-night', 'true')

    const alert = await screen.findByRole('alertdialog', { name: 'Feed due' })
    expect(wrapper.contains(alert)).toBe(false)
  })

  it('"off" never dims', async () => {
    await resetSettings({ ...SAMPLE_SETTINGS, nightDim: 'off', lastBackupAt: Date.now() })
    renderRoutes('/home')
    await screen.findByRole('navigation', { name: 'Main' })
    expect(screen.queryByTestId('night-dim')).not.toBeInTheDocument()
  })

  it('big text is flagged on the wrapper', async () => {
    await resetSettings({ ...SAMPLE_SETTINGS, bigText: true, lastBackupAt: Date.now() })
    renderRoutes('/home')
    const nav = await screen.findByRole('navigation', { name: 'Main' })
    expect(nav.closest('[data-big-text]')).toHaveAttribute('data-big-text', 'true')
  })

  it('shows a wake-lock warning in the rail when the lock is lost', async () => {
    useSession.setState({ wakeLock: 'released' })
    await resetSettings({ ...SAMPLE_SETTINGS, lastBackupAt: Date.now() })
    renderRoutes('/home')
    expect(
      await screen.findByRole('button', { name: 'Screen may turn off — tap to keep awake' }),
    ).toBeInTheDocument()
  })
})
