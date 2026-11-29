import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { routes } from '../../app/routes'
import { db } from '../../db/db'
import { addEntry } from '../../db/entries'
import { startSleep } from '../../db/sleeps'
import { getNextFeed, setNextFeed } from '../../db/nextFeed'
import type { EntryOfType } from '../../db/types'
import { formatClock } from '../../lib/time'
import { useSession } from '../../store/session'
import { SAMPLE_SETTINGS, resetSettings } from '../../test/settings'
import { newFeedDetails } from './feedLogic'

const M = 60_000
const NOW = new Date(2026, 10, 29, 5, 0).getTime()

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

/** Taps Breast or Bottle on S3 Step 1 once it is ready (disabled until its data loads). */
async function choose(name: RegExp) {
  // The last-feed line renders together with the data that enables the buttons. (vi.waitFor
  // would advance the faked clock.)
  await screen.findByText(/^(Last feed:|No feeds logged yet)/)
  const button = screen.getByRole('button', { name })
  expect(button).toBeEnabled()
  await userEvent.click(button)
}

async function onlyFeed(): Promise<EntryOfType<'feed'>> {
  const feeds = await db.entries.where('type').equals('feed').toArray()
  expect(feeds).toHaveLength(1)
  return feeds[0] as EntryOfType<'feed'>
}

describe('Feeding flow', () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(NOW)
    useSession.setState({ started: true, wakeLock: 'active', stillFeedingSnooze: null })
    await resetSettings(SAMPLE_SETTINGS)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('breast: choose → switch side → STOP → details → Save → burp → Skip', async () => {
    const router = renderAt('/home')
    await userEvent.click(await screen.findByRole('button', { name: /^Feeding/ }))
    expect(router.state.location.pathname).toBe('/feeding')

    await choose(/^Breast \(direct\)/)
    expect(await screen.findByText('FEEDING FOR')).toBeInTheDocument()
    const started = await onlyFeed()
    expect(started.startAt).toBe(NOW)
    expect(started.endAt).toBeUndefined()

    vi.setSystemTime(NOW + 6 * M)
    await userEvent.click(screen.getByRole('button', { name: /RIGHT/ }))
    await vi.waitFor(async () =>
      expect(screen.getByRole('button', { name: /RIGHT/ })).toHaveAttribute('aria-pressed', 'true'),
    )

    vi.setSystemTime(NOW + 10 * M)
    await userEvent.click(screen.getByRole('button', { name: 'STOP' }))
    await vi.waitFor(() =>
      expect(router.state.location.pathname).toMatch(/^\/feeding\/\d+\/details$/),
    )

    expect(await screen.findByText('BREASTFEED DONE')).toBeInTheDocument()
    expect(screen.getByText('10 min')).toBeInTheDocument()
    const left = screen.getByRole('group', { name: 'Left side time' })
    const right = screen.getByRole('group', { name: 'Right side time' })
    expect(within(left).getByRole('status')).toHaveTextContent('6:00')
    expect(within(right).getByRole('status')).toHaveTextContent('4:00')
    // Right was used less, so start with it next time.
    expect(screen.getByText('NEXT TIME START WITH').nextSibling).toHaveTextContent('Right')

    await userEvent.click(screen.getByRole('button', { name: 'Formula' }))
    await userEvent.click(screen.getByRole('button', { name: '20 ml' }))
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/burp'))
    const feed = await onlyFeed()
    expect(feed.endAt).toBe(NOW + 10 * M)
    expect(feed.details).toMatchObject({
      method: 'breast',
      leftSec: 360,
      rightSec: 240,
      lastSide: 'right',
      topUp: 'formula',
      topUpMl: 20,
    })
    // Default 3 h, counted from the start of the feed.
    expect(await getNextFeed()).toMatchObject({ dueAt: NOW + 180 * M, intervalMin: 180 })
    expect(await screen.findByRole('status')).toHaveTextContent(
      `Feed saved · next feed due ${formatClock(NOW + 180 * M)}`,
    )

    // The burp timer follows the feed and is linked to it.
    const burps = await db.entries.where('type').equals('burp').toArray()
    expect(burps).toHaveLength(1)
    expect(burps[0].linkedEntryId).toBe(feed.id)
    expect(burps[0].endAt).toBeUndefined()

    await userEvent.click(screen.getByRole('button', { name: 'Skip' }))
    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/home'))
    expect(await db.entries.where('type').equals('burp').count()).toBe(0)
  })

  it('bottle: defaults to the last bottle amount; quick chip, 2 h from the end', async () => {
    await resetSettings({ ...SAMPLE_SETTINGS, countFrom: 'end' })
    await addEntry({
      type: 'feed',
      startAt: NOW - 200 * M,
      endAt: NOW - 180 * M,
      details: {
        method: 'bottle',
        milk: 'formula',
        amountMl: 75,
        leftoverMl: 0,
        pausedIntervals: [],
      },
    })
    const router = renderAt('/feeding')
    expect(await screen.findByText(/^Last feed: Bottle · 75 ml · 3 h ago$/)).toBeInTheDocument()
    await choose(/^Bottle/)
    expect(await screen.findByRole('region', { name: 'Bottle feed' })).toBeInTheDocument()

    vi.setSystemTime(NOW + 15 * M)
    await userEvent.click(screen.getByRole('button', { name: 'STOP' }))
    expect(await screen.findByText('BOTTLE FEED DONE')).toBeInTheDocument()
    const amount = screen.getByRole('group', { name: 'Bottle amount' })
    expect(within(amount).getByRole('status')).toHaveTextContent('75 ml')

    await userEvent.click(screen.getByRole('button', { name: '90 ml' }))
    await userEvent.click(within(amount).getByRole('button', { name: 'Increase bottle amount' }))
    await userEvent.click(screen.getByRole('button', { name: '2 h' }))
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/burp'))
    const feeds = await db.entries.where('type').equals('feed').sortBy('startAt')
    expect(feeds[1].details).toMatchObject({ method: 'bottle', milk: 'pumped', amountMl: 95 })
    expect(await getNextFeed()).toMatchObject({ dueAt: NOW + 15 * M + 120 * M, intervalMin: 120 })
  })

  it('an early feed resets the countdown and its alert state on save', async () => {
    // Not due for another hour; the last round was snoozed, dismissed and turned off.
    await setNextFeed({
      dueAt: NOW + 60 * M,
      intervalMin: 180,
      snoozedUntil: NOW + 5 * M,
      off: true,
      handledDueAt: NOW + 60 * M,
    })
    const router = renderAt('/feeding')
    await choose(/^Bottle/)
    vi.setSystemTime(NOW + 10 * M)
    await userEvent.click(await screen.findByRole('button', { name: 'STOP' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Save' }))

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/burp'))
    expect(await getNextFeed()).toEqual({
      id: 'current',
      dueAt: NOW + 180 * M,
      intervalMin: 180,
      snoozedUntil: null,
      off: false,
      handledDueAt: null,
    })
  })

  it('"Was it a bottle? Change" switches the type in the details', async () => {
    renderAt('/feeding')
    await choose(/^Breast \(direct\)/)
    vi.setSystemTime(NOW + 5 * M)
    await userEvent.click(await screen.findByRole('button', { name: 'STOP' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Was it a bottle? Change' }))
    expect(screen.getByText('BOTTLE FEED DONE')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    await vi.waitFor(async () => expect((await onlyFeed()).details.method).toBe('bottle'))
  })

  it('pause and resume are saved as intervals and leave the elapsed time out', async () => {
    renderAt('/feeding')
    await choose(/^Bottle/)
    vi.setSystemTime(NOW + 2 * M)
    await userEvent.click(await screen.findByRole('button', { name: 'Pause' }))
    expect(await screen.findByRole('button', { name: 'Resume' })).toBeInTheDocument()
    vi.setSystemTime(NOW + 7 * M)
    await userEvent.click(screen.getByRole('button', { name: 'Resume' }))
    await vi.waitFor(async () =>
      expect((await onlyFeed()).details.pausedIntervals).toEqual([
        { startAt: NOW + 2 * M, endAt: NOW + 7 * M },
      ]),
    )
    vi.setSystemTime(NOW + 10 * M)
    await userEvent.click(screen.getByRole('button', { name: 'STOP' }))
    expect(await screen.findByText('5 min')).toBeInTheDocument()
  })

  it('back from the timer changes the type and keeps the start time', async () => {
    const router = renderAt('/feeding')
    await choose(/^Bottle/)
    vi.setSystemTime(NOW + 3 * M)
    await userEvent.click(await screen.findByRole('button', { name: 'Change feeding type' }))
    await choose(/^Breast \(direct\)/)
    expect(await screen.findByRole('region', { name: 'Breast side' })).toBeInTheDocument()
    expect(router.state.location.search).toBe('')
    const feed = await onlyFeed()
    expect(feed).toMatchObject({ startAt: NOW, details: { method: 'breast' } })
  })

  it('edit start time moves the start back', async () => {
    renderAt('/feeding')
    await choose(/^Bottle/)
    await userEvent.click(await screen.findByRole('button', { name: 'Edit start time' }))
    const input = screen.getByLabelText('Start time')
    await userEvent.clear(input)
    await userEvent.type(input, '04:45')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    await vi.waitFor(async () => expect((await onlyFeed()).startAt).toBe(NOW - 15 * M))
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })
})

describe('running feed after a reload', () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(NOW)
    useSession.setState({ started: true, wakeLock: 'active', stillFeedingSnooze: null })
    await resetSettings(SAMPLE_SETTINGS)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  async function seedRunning(minutesAgo: number) {
    const startAt = NOW - minutesAgo * M
    return addEntry({
      type: 'feed',
      startAt,
      details: newFeedDetails('breast', startAt, 'left', 60),
    })
  }

  it('Home shows the banner and turns Feeding into STOP; the banner opens the timer', async () => {
    await seedRunning(12)
    const router = renderAt('/home')
    const banner = await screen.findByRole('button', { name: /^Feeding · 12:00 · Left breast/ })
    const stop = screen.getByRole('button', { name: 'Stop feeding' })
    expect(stop).toHaveTextContent('Feeding 12:00')

    await userEvent.click(banner)
    expect(router.state.location.pathname).toBe('/feeding')
    expect(await screen.findByLabelText('Feeding time')).toHaveTextContent('12:00')
  })

  it('STOP on Home stops the feed and opens the details', async () => {
    await seedRunning(20)
    const router = renderAt('/home')
    await userEvent.click(await screen.findByRole('button', { name: 'Stop feeding' }))
    await vi.waitFor(() => expect(router.state.location.pathname).toMatch(/\/details$/))
    expect((await onlyFeed()).endAt).toBe(NOW)
  })

  it('Flow F: asks "Still feeding?" after an hour', async () => {
    await seedRunning(65)
    renderAt('/home')
    const dialog = await screen.findByRole('alertdialog')
    expect(dialog).toHaveTextContent('Feeding timer still running (1 h 5 m). Still feeding?')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Still feeding' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('Flow F: "Stop now" stops the feed', async () => {
    await seedRunning(65)
    const router = renderAt('/feeding')
    await userEvent.click(await screen.findByRole('button', { name: 'Stop now' }))
    await vi.waitFor(() => expect(router.state.location.pathname).toMatch(/\/details$/))
    await vi.waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
  })

  it('does not ask before an hour', async () => {
    await seedRunning(30)
    renderAt('/home')
    await screen.findByRole('button', { name: 'Stop feeding' })
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  describe('starting a feed while she sleeps (S7)', () => {
    const sleepRow = async () => {
      const rows = await db.entries.where('type').equals('sleep').toArray()
      expect(rows).toHaveLength(1)
      return rows[0] as EntryOfType<'sleep'>
    }

    it('"End sleep now?" → Yes ends the sleep when the feed starts', async () => {
      await startSleep(NOW - 90 * M)
      renderAt('/feeding')
      await choose(/^Breast \(direct\)/)
      const dialog = await screen.findByRole('alertdialog', { name: 'End sleep now?' })
      await userEvent.click(within(dialog).getByRole('button', { name: 'Yes' }))

      expect(await screen.findByText('FEEDING FOR')).toBeInTheDocument()
      expect((await sleepRow()).endAt).toBe((await onlyFeed()).startAt)
    })

    it('"Keep both" starts the feed and the sleep keeps running', async () => {
      await startSleep(NOW - 90 * M)
      renderAt('/feeding')
      await choose(/^Bottle/)
      await userEvent.click(await screen.findByRole('button', { name: 'Keep both' }))

      expect(await screen.findByText('FEEDING FOR')).toBeInTheDocument()
      expect((await onlyFeed()).details.method).toBe('bottle')
      expect((await sleepRow()).endAt).toBeUndefined()
    })

    it('Escape closes the question without starting a feed', async () => {
      await startSleep(NOW - 90 * M)
      renderAt('/feeding')
      await choose(/^Bottle/)
      await screen.findByRole('alertdialog')
      await userEvent.keyboard('{Escape}')
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
      expect(await db.entries.where('type').equals('feed').count()).toBe(0)
    })
  })
})
