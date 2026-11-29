import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { routes } from '../../../app/routes'
import { SnackbarHost } from '../../../components/SnackbarHost'
import { db } from '../../../db/db'
import { addEntry } from '../../../db/entries'
import { getNextFeed } from '../../../db/nextFeed'
import type { Entry } from '../../../db/types'
import { useSession } from '../../../store/session'
import { useSnackbar } from '../../../store/snackbar'
import { SAMPLE_SETTINGS, resetSettings } from '../../../test/settings'

const M = 60_000
const at = (d: number, h: number, m = 0) => new Date(2026, 10, d, h, m).getTime()
const NOW = at(29, 15)

/** Opens S11 from Today, so leaving goes back there. */
function renderEntry(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: ['/today', path], initialIndex: 1 })
  render(
    <>
      <RouterProvider router={router} />
      <SnackbarHost />
    </>,
  )
  return router
}

const setInput = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })

const allEntries = () => db.entries.toArray()

describe('S11 Add / Edit entry', () => {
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

  it('adds a forgotten bottle feed and restarts the countdown from it (Flow E)', async () => {
    const router = renderEntry('/entry/new?type=feed')
    expect(await screen.findByRole('heading', { name: 'Add entry' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Feeding' })).toHaveAttribute('aria-pressed', 'true')

    setInput('Start', '13:00')
    setInput('End', '13:20')
    await userEvent.click(screen.getByRole('button', { name: 'Bottle' }))
    await userEvent.click(screen.getByRole('button', { name: '90 ml' }))
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    const dialog = await screen.findByRole('alertdialog')
    expect(dialog).toHaveTextContent('Restart next-feed countdown from this feed (1:00 PM)?')
    expect(screen.getByText('Feed added')).toBeInTheDocument()
    const [feed] = await allEntries()
    expect(feed).toMatchObject({
      type: 'feed',
      startAt: at(29, 13),
      endAt: at(29, 13, 20),
      details: { method: 'bottle', amountMl: 90 },
    })

    await userEvent.click(screen.getByRole('button', { name: 'Yes' }))
    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/today'))
    // Every 3 h, counted from the start.
    expect(await getNextFeed()).toMatchObject({ dueAt: at(29, 13) + 180 * M, intervalMin: 180 })
  })

  it('leaves the countdown alone on No', async () => {
    const router = renderEntry('/entry/new?type=feed')
    await userEvent.click(await screen.findByRole('button', { name: 'Save' }))
    await userEvent.click(await screen.findByRole('button', { name: 'No' }))
    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/today'))
    expect(await getNextFeed()).toBeNull()
    expect(await db.entries.count()).toBe(1)
  })

  it('adds a sleep from 11 PM to 2 AM on an earlier day', async () => {
    renderEntry('/entry/new?type=sleep&day=2026-11-27')
    await screen.findByRole('heading', { name: 'Add entry' })
    expect(screen.getByLabelText('Date')).toHaveValue('2026-11-27')
    setInput('Start', '23:00')
    setInput('End', '02:00')
    await userEvent.click(screen.getByRole('button', { name: 'Bassinet' }))
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    await vi.waitFor(async () => expect(await db.entries.count()).toBe(1))
    expect((await allEntries())[0]).toMatchObject({
      type: 'sleep',
      startAt: at(27, 23),
      endAt: at(28, 2),
      details: { location: 'bassinet' },
    })
  })

  it('refuses a time in the future', async () => {
    renderEntry('/entry/new?type=diaper')
    await screen.findByRole('heading', { name: 'Add entry' })
    expect(screen.queryByLabelText('End')).not.toBeInTheDocument()
    setInput('Time', '16:00')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByRole('alert')).toHaveTextContent('That time is in the future.')
    expect(await db.entries.count()).toBe(0)
  })

  it('logs an Other item: weight with value and unit', async () => {
    renderEntry('/entry/new?type=other')
    await userEvent.click(await screen.findByRole('button', { name: 'Weight' }))
    expect(screen.getByLabelText('Unit')).toHaveValue('kg')
    setInput('Weight', '3.4')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('Weight added')).toBeInTheDocument()
    expect((await allEntries())[0]).toMatchObject({
      type: 'other',
      details: { label: 'weight', value: '3.4', unit: 'kg' },
    })
  })

  it('links a burp added after the fact to the feed it followed', async () => {
    const feedId = await addEntry({
      type: 'feed',
      startAt: at(29, 14, 10),
      endAt: at(29, 14, 30),
      details: {
        method: 'bottle',
        milk: 'formula',
        amountMl: 60,
        leftoverMl: 0,
        pausedIntervals: [],
      },
    })
    renderEntry('/entry/new?type=burp')
    await userEvent.click(await screen.findByRole('button', { name: 'Save' }))
    await vi.waitFor(async () => expect(await db.entries.count()).toBe(2))
    const burp = (await allEntries()).find((e) => e.type === 'burp')
    expect(burp?.linkedEntryId).toBe(feedId)
  })

  it('edits a diaper, and Undo restores the old version', async () => {
    const id = await addEntry({
      type: 'diaper',
      startAt: at(29, 4, 40),
      endAt: at(29, 4, 40),
      details: { kind: 'pee', peeAmount: 'heavy', creamApplied: false },
    })
    const before = (await db.entries.get(id)) as Entry
    const router = renderEntry(`/entry/${id}`)
    expect(await screen.findByRole('heading', { name: 'Edit diaper' })).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Type' })).not.toBeInTheDocument()
    expect(screen.getByLabelText('Time')).toHaveValue('04:40')

    await userEvent.click(screen.getByRole('button', { name: 'Both' }))
    setInput('Time', '04:45')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Diaper saved')).toBeInTheDocument()
    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/today'))
    expect(await db.entries.get(id)).toMatchObject({
      startAt: at(29, 4, 45),
      details: { kind: 'both', peeAmount: 'heavy' },
    })

    await userEvent.click(screen.getByRole('button', { name: 'UNDO' }))
    await vi.waitFor(async () => expect(await db.entries.get(id)).toEqual(before))
  })

  it('deletes from the editor with Undo', async () => {
    const id = await addEntry({
      type: 'sleep',
      startAt: at(29, 10),
      endAt: at(29, 11),
      details: {},
    })
    const router = renderEntry(`/entry/${id}`)
    await userEvent.click(await screen.findByRole('button', { name: 'Delete' }))
    expect(await screen.findByText('Sleep deleted')).toBeInTheDocument()
    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/today'))
    expect(await db.entries.count()).toBe(0)

    await userEvent.click(screen.getByRole('button', { name: 'UNDO' }))
    await vi.waitFor(async () => expect(await db.entries.get(id)).toBeDefined())
  })

  it('sends a running timer to its live screen instead', async () => {
    const id = await addEntry({ type: 'sleep', startAt: at(29, 14), details: {} })
    const router = renderEntry(`/entry/${id}`)
    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/sleep'))
  })
})
