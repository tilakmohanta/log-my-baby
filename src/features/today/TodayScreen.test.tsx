import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { routes } from '../../app/routes'
import { SnackbarHost } from '../../components/SnackbarHost'
import { db } from '../../db/db'
import { addEntry } from '../../db/entries'
import { useSession } from '../../store/session'
import { useSnackbar } from '../../store/snackbar'
import { SAMPLE_SETTINGS, resetSettings } from '../../test/settings'

const at = (d: number, h: number, m = 0) => new Date(2026, 10, d, h, m).getTime()
const NOW = at(29, 15)

function renderToday(path = '/today') {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <>
      <RouterProvider router={router} />
      <SnackbarHost />
    </>,
  )
  return router
}

async function seedDay() {
  const feedId = await addEntry({
    type: 'feed',
    startAt: at(29, 4, 58),
    endAt: at(29, 5, 16),
    details: { method: 'bottle', milk: 'pumped', amountMl: 60, leftoverMl: 0, pausedIntervals: [] },
  })
  await addEntry({
    type: 'burp',
    startAt: at(29, 5, 16),
    endAt: at(29, 5, 20),
    details: { result: 'good', count: 2, spitUp: 'none' },
    linkedEntryId: feedId,
  })
  await addEntry({
    type: 'diaper',
    startAt: at(29, 4, 40),
    endAt: at(29, 4, 40),
    details: { kind: 'pee', peeAmount: 'heavy', creamApplied: false },
  })
  // Started yesterday at 11 PM: belongs to yesterday only.
  await addEntry({
    type: 'sleep',
    startAt: at(28, 23),
    endAt: at(29, 2),
    details: { location: 'bassinet' },
  })
  return feedId
}

const row = (name: RegExp) => screen.findByRole('button', { name })

describe('S10 Today', () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(NOW)
    useSession.setState({ started: true, wakeLock: 'active' })
    useSnackbar.setState({ current: null })
    await resetSettings(SAMPLE_SETTINGS)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows the day, its totals and its entries newest first, burps under their feed', async () => {
    await seedDay()
    renderToday()

    expect(screen.getByRole('heading', { name: 'Today' })).toBeInTheDocument()
    expect(screen.getByText('Sun, 29 Nov')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Next day' })).toBeDisabled()

    const feeds = await screen.findByRole('group', { name: 'FEEDS' })
    expect(within(feeds).getByText('1')).toBeInTheDocument()
    expect(within(feeds).getByText('60 ml')).toBeInTheDocument()
    const diapers = screen.getByRole('group', { name: 'DIAPERS' })
    expect(within(diapers).getByText('1 wet · 0 dirty')).toBeInTheDocument()
    // The sleep started yesterday, so today has none.
    expect(
      within(screen.getByRole('group', { name: 'SLEEP' })).getByText('0 m'),
    ).toBeInTheDocument()
    expect(
      within(screen.getByRole('group', { name: 'VITAMIN D' })).getByText('Due'),
    ).toBeInTheDocument()

    await row(/Bottle · 60 ml/)
    const names = within(screen.getByRole('list'))
      .getAllByRole('button')
      .map((b) => b.getAttribute('aria-label'))
    expect(names).toEqual([
      expect.stringMatching(/^4:58 AM, Bottle · 60 ml, Pumped breast milk · 18 min/),
      expect.stringMatching(/^5:16 AM, Burp · Good, 2 burps · 4 min · no spit-up/),
      expect.stringMatching(/^4:40 AM, Pee · Heavy/),
    ])
  })

  it('filters by kind', async () => {
    await seedDay()
    renderToday()
    await row(/Pee · Heavy/)

    await userEvent.click(screen.getByRole('button', { name: 'Diapers' }))
    expect(screen.getByRole('button', { name: 'Diapers' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('button', { name: /Bottle/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Pee · Heavy/ })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Medicine' }))
    expect(screen.getByText('Nothing logged')).toBeInTheDocument()
  })

  it('goes back a day and shows a sleep that crossed midnight on its start day', async () => {
    await seedDay()
    const router = renderToday()
    await row(/Bottle/)

    await userEvent.click(screen.getByRole('button', { name: 'Previous day' }))
    expect(router.state.location.search).toBe('?day=2026-11-28')
    expect(screen.getByRole('heading', { name: 'Yesterday' })).toBeInTheDocument()
    await row(/Sleep · 3 h/)
    expect(screen.queryByRole('button', { name: /Bottle/ })).not.toBeInTheDocument()
    const sleep = screen.getByRole('group', { name: 'SLEEP' })
    expect(within(sleep).getByText('3 h')).toBeInTheDocument()
    expect(
      within(screen.getByRole('group', { name: 'VITAMIN D' })).getByText('Not given'),
    ).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Next day' }))
    expect(screen.getByRole('heading', { name: 'Today' })).toBeInTheDocument()
  })

  it('deletes a feed (and its burp) with Delete, and Undo brings both back', async () => {
    await seedDay()
    renderToday()
    const feed = await row(/Bottle · 60 ml/)

    feed.focus()
    await userEvent.keyboard('{Delete}')
    expect(await screen.findByText('Feed deleted')).toBeInTheDocument()
    await vi.waitFor(async () => expect(await db.entries.count()).toBe(2))
    expect(screen.queryByRole('button', { name: /Burp · Good/ })).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'UNDO' }))
    expect(await row(/Bottle · 60 ml/)).toBeInTheDocument()
    expect(await row(/Burp · Good/)).toBeInTheDocument()
  })

  it('deletes an entry with a swipe left, without opening it', async () => {
    await seedDay()
    const router = renderToday()
    const pee = await row(/Pee · Heavy/)

    fireEvent.pointerDown(pee, { pointerId: 1, clientX: 300, clientY: 20 })
    fireEvent.pointerMove(pee, { pointerId: 1, clientX: 200, clientY: 22 })
    fireEvent.pointerUp(pee, { pointerId: 1, clientX: 200, clientY: 22 })
    fireEvent.click(pee)

    expect(await screen.findByText('Diaper deleted')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/today')
    await vi.waitFor(async () =>
      expect(await db.entries.where('type').equals('diaper').count()).toBe(0),
    )
  })

  it('opens an entry to edit, and + to add one on the shown day', async () => {
    await seedDay()
    const router = renderToday('/today?day=2026-11-28')
    await userEvent.click(await row(/Sleep · 3 h/))
    expect(router.state.location.pathname).toMatch(/^\/entry\/\d+$/)
    expect(await screen.findByRole('heading', { name: 'Edit sleep' })).toBeInTheDocument()

    await router.navigate(-1)
    await userEvent.click(await screen.findByRole('button', { name: 'Add entry' }))
    expect(router.state.location.pathname).toBe('/entry/new')
    expect(router.state.location.search).toBe('?day=2026-11-28')
  })
})
