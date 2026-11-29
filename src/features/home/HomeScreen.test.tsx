import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { routes } from '../../app/routes'
import { SnackbarHost } from '../../components/SnackbarHost'
import { db } from '../../db/db'
import { addEntry } from '../../db/entries'
import { getNextFeed, startNextFeed } from '../../db/nextFeed'
import { formatClock } from '../../lib/time'
import { useSession } from '../../store/session'
import { useSnackbar } from '../../store/snackbar'
import { SAMPLE_SETTINGS, resetSettings } from '../../test/settings'

const M = 60_000
// 3 PM: after the 10:00 Vitamin D reminder.
const NOW = new Date(2026, 10, 29, 15, 0).getTime()

function renderHome() {
  const router = createMemoryRouter(routes, { initialEntries: ['/home'] })
  render(
    <>
      <RouterProvider router={router} />
      <SnackbarHost />
    </>,
  )
  return router
}

async function seedFeedAndDiaper() {
  await addEntry({
    type: 'feed',
    startAt: NOW - 78 * M,
    endAt: NOW - 60 * M,
    details: { method: 'bottle', milk: 'pumped', amountMl: 60, leftoverMl: 0, pausedIntervals: [] },
  })
  await addEntry({
    type: 'diaper',
    startAt: NOW - 40 * M,
    endAt: NOW - 40 * M,
    details: { kind: 'pee', peeAmount: 'heavy', creamApplied: false },
  })
}

const vitaminCount = () => db.entries.where('type').equals('medicine').count()

describe('S2 Home', () => {
  beforeEach(async () => {
    // Fake only the clock, so Dexie and user events keep real timers.
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(NOW)
    useSession.setState({ started: true, wakeLock: 'active' })
    useSnackbar.setState({ current: null })
    await resetSettings(SAMPLE_SETTINGS)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows the name, age, countdown and "Last" tiles from the database', async () => {
    await seedFeedAndDiaper()
    await startNextFeed(NOW + 102 * M, 180)
    renderHome()

    expect(screen.getByRole('heading', { name: 'Aaru' })).toBeInTheDocument()
    expect(screen.getByText('10 days old')).toBeInTheDocument()

    const card = await screen.findByRole('region', { name: 'Next feed' })
    expect(card).toHaveAttribute('data-status', 'normal')
    expect(within(card).getByText('1:42')).toBeInTheDocument()
    expect(within(card).getByText('1 h 42 m')).toBeInTheDocument()
    expect(within(card).getByText(/· every 3 h$/)).toBeInTheDocument()

    expect(screen.getByText('1 h 18 m ago')).toBeInTheDocument()
    expect(screen.getByText('60 ml · bottle')).toBeInTheDocument()
    expect(screen.getByText('40 m ago')).toBeInTheDocument()
    expect(screen.getByText('Pee · heavy')).toBeInTheDocument()
  })

  it('turns the card amber 15 minutes before and red when overdue', async () => {
    await startNextFeed(NOW + 10 * M, 180)
    renderHome()
    const card = await screen.findByRole('region', { name: 'Next feed' })
    expect(card).toHaveAttribute('data-status', 'soon')

    await startNextFeed(NOW - 10 * M, 180)
    await vi.waitFor(() => expect(card).toHaveAttribute('data-status', 'overdue'))
    expect(within(card).getByText('OVERDUE BY')).toBeInTheDocument()
    expect(within(card).getByText('10 m')).toBeInTheDocument()
  })

  it('S9: tapping the card changes this round to 2 h, or turns it off', async () => {
    // Due in 1 h on a 3 h interval, so the feed started 2 h ago.
    await startNextFeed(NOW + 60 * M, 180)
    renderHome()
    const card = await screen.findByRole('region', { name: 'Next feed' })

    await userEvent.click(within(card).getByRole('button'))
    let panel = screen.getByRole('dialog', { name: 'Next feed' })
    await userEvent.click(within(panel).getByRole('button', { name: '2 h' }))
    expect(panel).toHaveTextContent(`Due ${formatClock(NOW)}`)
    await userEvent.click(within(panel).getByRole('button', { name: 'Save' }))

    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(await getNextFeed()).toMatchObject({ dueAt: NOW, intervalMin: 120, off: false })

    await userEvent.click(within(card).getByRole('button'))
    panel = screen.getByRole('dialog', { name: 'Next feed' })
    await userEvent.click(within(panel).getByRole('button', { name: 'Turn off this round' }))
    await vi.waitFor(() => expect(card).toHaveAttribute('data-status', 'off'))
    expect(await getNextFeed()).toMatchObject({ off: true })
  })

  it('S9: the card is not tappable before any feed is logged', async () => {
    renderHome()
    const card = await screen.findByRole('region', { name: 'Next feed' })
    expect(within(card).queryByRole('button')).not.toBeInTheDocument()
  })

  it('opens the Diaper quick log from the grid', async () => {
    const router = renderHome()
    await userEvent.click(screen.getByRole('button', { name: /^Diaper/ }))
    expect(router.state.location.pathname).toBe('/diaper')
    await userEvent.click(screen.getByRole('button', { name: 'Back to Home' }))
    expect(router.state.location.pathname).toBe('/home')
  })

  it('Vitamin D: due banner, one-tap log with Undo', async () => {
    renderHome()
    const banner = await screen.findByRole('alert')
    expect(banner).toHaveTextContent('Vitamin D due')
    expect(screen.getByText('Not given')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /^Vitamin D/ }))

    expect(await screen.findByRole('status')).toHaveTextContent(
      `Vitamin D logged at ${formatClock(NOW)}`,
    )
    await vi.waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
    // Both the "Last" tile and the grid button say so.
    expect(screen.getAllByText(`Given ${formatClock(NOW)} ✓`)).toHaveLength(2)
    expect(await vitaminCount()).toBe(1)

    await userEvent.click(screen.getByRole('button', { name: 'UNDO' }))
    await vi.waitFor(async () => expect(await vitaminCount()).toBe(0))
    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })

  it('"Mark as given" on the banner logs the dose', async () => {
    renderHome()
    await userEvent.click(await screen.findByRole('button', { name: 'Mark as given' }))
    await vi.waitFor(async () => expect(await vitaminCount()).toBe(1))
  })

  it('Vitamin D: asks before a second dose on the same day', async () => {
    await addEntry({
      type: 'medicine',
      startAt: NOW - 5 * 60 * M,
      endAt: NOW - 5 * 60 * M,
      details: { name: 'Vitamin D', dose: '' },
    })
    renderHome()
    const button = screen.getByRole('button', { name: /^Vitamin D/ })
    await vi.waitFor(() => expect(button).toHaveTextContent('Given'))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    await userEvent.click(button)
    const dialog = screen.getByRole('alertdialog')
    expect(dialog).toHaveTextContent(
      `Already given at ${formatClock(NOW - 5 * 60 * M)}. Log another dose?`,
    )
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(await vitaminCount()).toBe(1)

    await userEvent.click(button)
    await userEvent.click(screen.getByRole('button', { name: 'Log another dose' }))
    await vi.waitFor(async () => expect(await vitaminCount()).toBe(2))
  })

  it('"+ Other" opens S11 with Other picked', async () => {
    const router = renderHome()
    await userEvent.click(await screen.findByRole('button', { name: /Other/ }))
    expect(router.state.location.pathname).toBe('/entry/new')
    expect(router.state.location.search).toBe('?type=other')
    expect(await screen.findByRole('button', { name: 'Other' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('long-press on Feeding opens S11 with Feeding picked, without starting a feed', async () => {
    const router = renderHome()
    const feeding = await screen.findByRole('button', { name: /Feeding/ })

    fireEvent.pointerDown(feeding, { pointerId: 1, clientX: 10, clientY: 10 })
    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/entry/new'), {
      timeout: 1500,
    })
    expect(router.state.location.search).toBe('?type=feed')
    expect(await screen.findByRole('button', { name: 'Feeding' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(await db.entries.count()).toBe(0)
  })

  it('a short tap is not a long-press', async () => {
    const router = renderHome()
    const diaper = await screen.findByRole('button', { name: /Diaper/ })
    fireEvent.pointerDown(diaper, { pointerId: 1, clientX: 10, clientY: 10 })
    fireEvent.pointerUp(diaper, { pointerId: 1, clientX: 10, clientY: 10 })
    fireEvent.click(diaper)
    expect(router.state.location.pathname).toBe('/diaper')
    // The cancelled timer never fires.
    await new Promise((r) => setTimeout(r, 700))
    expect(router.state.location.pathname).toBe('/diaper')
  })
})
