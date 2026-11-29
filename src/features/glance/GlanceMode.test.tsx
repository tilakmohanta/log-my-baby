import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { addEntry } from '../../db/entries'
import { startNextFeed } from '../../db/nextFeed'
import { useSession } from '../../store/session'
import { renderRoutes } from '../../test/renderRoutes'
import { SAMPLE_SETTINGS, resetSettings } from '../../test/settings'

vi.mock('../../lib/chime', () => ({ playChime: vi.fn() }))

const M = 60_000
// Real timers: the idle check compares Date.now() against the last touch.
const findGlance = () => screen.findByTestId('glance', {}, { timeout: 3_000 })

async function seedFeedAndSleep(now: number) {
  await addEntry({
    type: 'feed',
    startAt: now - 78 * M,
    endAt: now - 60 * M,
    details: { method: 'bottle', milk: 'pumped', amountMl: 60, leftoverMl: 0, pausedIntervals: [] },
  })
  await addEntry({ type: 'sleep', startAt: now - 45 * M, details: {} })
}

describe('S15 glance mode', () => {
  beforeEach(async () => {
    useSession.setState({ started: true, wakeLock: 'active' })
    // Shortest possible delay so the test runs in about a second.
    await resetSettings({ ...SAMPLE_SETTINGS, glanceDelaySec: 1, lastBackupAt: Date.now() })
  })

  it('after the delay, shows the countdown, last feed and running timer; a tap goes Home', async () => {
    const now = Date.now()
    await seedFeedAndSleep(now)
    await startNextFeed(now + 102 * M + 30_000, 180)
    const { router } = renderRoutes('/today')

    const glance = await findGlance()
    await waitFor(() => expect(glance).toHaveTextContent('Next feed in'))
    expect(glance).toHaveTextContent('1:43')
    expect(glance).toHaveTextContent('Last fed 1 h 18 m ago · 60 ml · bottle')
    expect(glance).toHaveTextContent('Sleeping 0:45')

    await userEvent.click(screen.getByRole('button', { name: 'Return to Home' }))
    expect(router.state.location.pathname).toBe('/home')
    expect(screen.queryByTestId('glance')).not.toBeInTheDocument()
  })

  it('a touch before the delay keeps it away', async () => {
    renderRoutes('/home')
    await new Promise((r) => setTimeout(r, 600))
    await userEvent.pointer({ target: document.body, keys: '[MouseLeft]' })
    await new Promise((r) => setTimeout(r, 600))
    expect(screen.queryByTestId('glance')).not.toBeInTheDocument()
    await findGlance()
  })

  it('the feed-due alert still appears over glance mode', async () => {
    await startNextFeed(Date.now() - 5 * M, 180)
    renderRoutes('/home')

    const glance = await findGlance()
    const alert = await screen.findByRole('alertdialog', { name: 'Feed due' })
    // The alert comes later in the document (and has the higher z-index), so it is on top.
    expect(glance.compareDocumentPosition(alert) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    await waitFor(() => expect(glance).toHaveTextContent('Overdue by'))
  })
})
