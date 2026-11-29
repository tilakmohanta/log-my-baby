import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { addEntry } from '../../db/entries'
import { getNextFeed, setNextFeed, startNextFeed } from '../../db/nextFeed'
import { playChime } from '../../lib/chime'
import { formatClock } from '../../lib/time'
import { useSession } from '../../store/session'
import { renderRoutes } from '../../test/renderRoutes'
import { SAMPLE_SETTINGS, resetSettings } from '../../test/settings'

vi.mock('../../lib/chime', () => ({ playChime: vi.fn() }))

const M = 60_000
const NOW = new Date(2026, 10, 29, 6, 45).getTime()
const DUE = NOW - 5 * M

async function seedLastFeed() {
  await addEntry({
    type: 'feed',
    startAt: DUE - 180 * M,
    endAt: DUE - 165 * M,
    details: { method: 'bottle', milk: 'pumped', amountMl: 60, leftoverMl: 0, pausedIntervals: [] },
  })
}

const findAlert = () => screen.findByRole('alertdialog', { name: 'Feed due' })

describe('S14 feed-due alert', () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(NOW)
    vi.mocked(playChime).mockClear()
    useSession.setState({ started: true, wakeLock: 'active' })
    await resetSettings({ ...SAMPLE_SETTINGS, chimeVolume: 70 })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows over Home when due, amber, with the last feed, and chimes once', async () => {
    await seedLastFeed()
    await startNextFeed(DUE, 180)
    renderRoutes('/home')

    const alert = await findAlert()
    expect(alert).toHaveAttribute('data-level', 'due')
    expect(alert).toHaveTextContent('Last fed 3 h 5 m ago · 60 ml · bottle')
    expect(alert).toHaveTextContent(`Due ${formatClock(DUE)}`)
    expect(playChime).toHaveBeenCalledTimes(1)
    expect(playChime).toHaveBeenCalledWith(70)
  })

  it('is red once 15 minutes overdue', async () => {
    await startNextFeed(NOW - 20 * M, 180)
    renderRoutes('/settings')
    const alert = await findAlert()
    expect(alert).toHaveAttribute('data-level', 'overdue')
    expect(alert).toHaveTextContent('Overdue by 20 m')
  })

  it('does not show before the due time, or while alerts are off', async () => {
    await startNextFeed(NOW + 1 * M, 180)
    const { unmount } = renderRoutes('/home')
    await screen.findByRole('region', { name: 'Next feed' })
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    unmount()

    await resetSettings({ ...SAMPLE_SETTINGS, alertsOn: false })
    await startNextFeed(DUE, 180)
    renderRoutes('/home')
    await screen.findByRole('region', { name: 'Next feed' })
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(playChime).not.toHaveBeenCalled()
  })

  it('Snooze 15 min hides it and stores the snooze', async () => {
    await startNextFeed(DUE, 180)
    renderRoutes('/home')
    await userEvent.click(within(await findAlert()).getByRole('button', { name: 'Snooze 15 min' }))

    await vi.waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(await getNextFeed()).toMatchObject({ snoozedUntil: NOW + 15 * M, handledDueAt: null })
  })

  it('Dismiss stores the handled due time; after a reload it does not fire again', async () => {
    await startNextFeed(DUE, 180)
    const { unmount } = renderRoutes('/home')
    await userEvent.click(within(await findAlert()).getByRole('button', { name: 'Dismiss' }))
    await vi.waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(await getNextFeed()).toMatchObject({ handledDueAt: DUE })
    expect(playChime).toHaveBeenCalledTimes(1)

    // "Reload": a fresh mount reads the same database.
    unmount()
    renderRoutes('/home')
    await screen.findByRole('region', { name: 'Next feed' })
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(playChime).toHaveBeenCalledTimes(1)
  })

  it('an unhandled alert comes back after a reload', async () => {
    await startNextFeed(DUE, 180)
    const { unmount } = renderRoutes('/home')
    await findAlert()
    unmount()
    renderRoutes('/home')
    expect(await findAlert()).toBeInTheDocument()
  })

  it('Start feeding opens S3 Step 1 and marks this due time handled', async () => {
    await startNextFeed(DUE, 180)
    const { router } = renderRoutes('/home')
    await userEvent.click(within(await findAlert()).getByRole('button', { name: 'Start feeding' }))

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/feeding'))
    expect(await screen.findByRole('button', { name: /^Bottle/ })).toBeInTheDocument()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(await getNextFeed()).toMatchObject({ handledDueAt: DUE })
  })

  it('does not chime again when the record changes but the firing is the same', async () => {
    await startNextFeed(DUE, 180)
    renderRoutes('/home')
    await findAlert()
    // An unrelated write re-runs the live query and re-renders the overlay.
    const current = (await getNextFeed())!
    await setNextFeed({ ...current })
    await addEntry({
      type: 'diaper',
      startAt: NOW,
      endAt: NOW,
      details: { kind: 'pee', creamApplied: false },
    })
    await findAlert()
    expect(playChime).toHaveBeenCalledTimes(1)
  })
})
