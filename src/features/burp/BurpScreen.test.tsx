import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { routes } from '../../app/routes'
import { SnackbarHost } from '../../components/SnackbarHost'
import { startBurp } from '../../db/burps'
import { db } from '../../db/db'
import { startNextFeed } from '../../db/nextFeed'
import type { EntryOfType } from '../../db/types'
import { formatClock } from '../../lib/time'
import { useSession } from '../../store/session'
import { useSnackbar } from '../../store/snackbar'
import { SAMPLE_SETTINGS, resetSettings } from '../../test/settings'

const M = 60_000
const NOW = new Date(2026, 10, 29, 5, 0).getTime()

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <>
      <RouterProvider router={router} />
      <SnackbarHost />
    </>,
  )
  return router
}

const burps = async () =>
  (await db.entries.where('type').equals('burp').toArray()) as EntryOfType<'burp'>[]

describe('S5 Burping', () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(NOW)
    useSession.setState({ started: true, wakeLock: 'active', stillFeedingSnooze: null })
    useSnackbar.setState({ current: null })
    await resetSettings(SAMPLE_SETTINGS)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('after a feed: banner, Burped! ×2, result, spit-up, Stop & save', async () => {
    await startNextFeed(NOW + 180 * M, 180)
    await startBurp({ feedId: 99 }, NOW)
    const router = renderAt('/burp')

    expect(await screen.findByRole('status')).toHaveTextContent(
      `Feed saved · next feed due ${formatClock(NOW + 180 * M)}`,
    )
    expect(screen.getByText('BURPING FOR')).toBeInTheDocument()

    const counter = screen.getByRole('button', { name: /^Burped!/ })
    await userEvent.click(counter)
    await vi.waitFor(() => expect(counter).toHaveTextContent('1'))
    await userEvent.click(counter)
    await vi.waitFor(() => expect(counter).toHaveTextContent('2'))

    const result = screen.getByRole('group', { name: 'HOW DID IT GO?' })
    await userEvent.click(within(result).getByRole('button', { name: 'Small burp' }))
    const spit = screen.getByRole('group', { name: 'SPIT-UP?' })
    await userEvent.click(within(spit).getByRole('button', { name: 'A little' }))
    await vi.waitFor(() =>
      expect(within(spit).getByRole('button', { name: 'A little' })).toHaveAttribute(
        'aria-pressed',
        'true',
      ),
    )

    vi.setSystemTime(NOW + 3 * M)
    await userEvent.click(screen.getByRole('button', { name: 'Stop & save' }))
    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/home'))

    const [entry] = await burps()
    expect(entry).toMatchObject({
      startAt: NOW,
      endAt: NOW + 3 * M,
      linkedEntryId: 99,
      details: { result: 'small', count: 2, spitUp: 'little' },
    })
    expect(await screen.findByText('Burp logged')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'UNDO' }))
    await vi.waitFor(async () => expect(await burps()).toHaveLength(0))
  })

  it('Skip throws the running burp away', async () => {
    await startBurp({ feedId: 99 }, NOW)
    const router = renderAt('/burp')
    await userEvent.click(await screen.findByRole('button', { name: 'Skip' }))
    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/home'))
    expect(await burps()).toHaveLength(0)
  })

  it('from Home: starts an unlinked burp (no banner); Home shows it running', async () => {
    const router = renderAt('/home')
    const button = await screen.findByRole('button', { name: /^Burping/ })
    await vi.waitFor(() => expect(button).toBeEnabled())
    // vi.waitFor advances the faked clock; put it back.
    vi.setSystemTime(NOW)
    await userEvent.click(button)
    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/burp'))
    expect(await screen.findByText('BURPING FOR')).toBeInTheDocument()
    expect(screen.queryByText(/Feed saved/)).not.toBeInTheDocument()
    const [entry] = await burps()
    expect(entry.linkedEntryId).toBeUndefined()

    // Back keeps the timer; the Home button opens it again.
    vi.setSystemTime(NOW + 2 * M)
    await userEvent.click(screen.getByRole('button', { name: 'Back to Home' }))
    const running = await screen.findByRole('button', { name: /tap to open/ })
    expect(running).toHaveTextContent('2:00 · tap to open')
    await userEvent.click(running)
    expect(router.state.location.pathname).toBe('/burp')
    expect(await burps()).toHaveLength(1)
  })

  it('with no running burp, /burp goes Home', async () => {
    const router = renderAt('/burp')
    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/home'))
  })
})
