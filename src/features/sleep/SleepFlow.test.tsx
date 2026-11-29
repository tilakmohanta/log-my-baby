import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { routes } from '../../app/routes'
import { SnackbarHost } from '../../components/SnackbarHost'
import { db } from '../../db/db'
import { startSleep } from '../../db/sleeps'
import type { EntryOfType } from '../../db/types'
import { formatClock } from '../../lib/time'
import { useSession } from '../../store/session'
import { useSnackbar } from '../../store/snackbar'
import { SAMPLE_SETTINGS, resetSettings } from '../../test/settings'

const M = 60_000
const NOW = new Date(2026, 10, 29, 5, 20).getTime()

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

const sleeps = async () =>
  (await db.entries.where('type').equals('sleep').toArray()) as EntryOfType<'sleep'>[]

describe('S7 Sleep (Flow C)', () => {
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

  it('Home Sleep starts the timer; it survives a reload; Woke up saves', async () => {
    let router = renderAt('/home')
    const button = await screen.findByRole('button', { name: /^Sleep/ })
    await vi.waitFor(() => expect(button).toBeEnabled())
    // vi.waitFor advances the faked clock; put it back.
    vi.setSystemTime(NOW)
    await userEvent.click(button)
    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/sleep'))
    expect(await screen.findByText('ASLEEP FOR')).toBeInTheDocument()
    expect(screen.getByText(`Fell asleep ${formatClock(NOW)} ·`, { exact: false })).toBeVisible()

    const where = screen.getByRole('group', { name: 'WHERE IS SHE SLEEPING?' })
    await userEvent.click(within(where).getByRole('button', { name: 'Bassinet' }))
    await vi.waitFor(async () => expect((await sleeps())[0].details.location).toBe('bassinet'))

    // "Reload": a fresh app restores the running timer from the database.
    cleanup()
    vi.setSystemTime(NOW + (54 * 60 + 5) * 1000)
    router = renderAt('/sleep')
    expect(await screen.findByLabelText('Asleep for')).toHaveTextContent('0:54:05')
    expect(
      within(screen.getByRole('group', { name: 'WHERE IS SHE SLEEPING?' })).getByRole('button', {
        name: 'Bassinet',
      }),
    ).toHaveAttribute('aria-pressed', 'true')

    await userEvent.click(screen.getByRole('button', { name: /^Woke up/ }))
    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/home'))
    const [entry] = await sleeps()
    expect(entry.endAt).toBe(NOW + (54 * 60 + 5) * 1000)
    expect(await screen.findByText('Sleep saved · 54 m')).toBeInTheDocument()
    expect(await screen.findByText('54 m')).toBeInTheDocument()

    // Undo sets the same sleep running again.
    await userEvent.click(screen.getByRole('button', { name: 'UNDO' }))
    await vi.waitFor(async () => expect((await sleeps())[0].endAt).toBeUndefined())
  })

  it('while sleeping, Home shows STOP and the Slept tile; STOP saves', async () => {
    await startSleep(NOW - 25 * M)
    renderAt('/home')
    const stop = await screen.findByRole('button', { name: 'Stop sleep' })
    // The STOP button and the Slept tile both say so.
    expect(stop).toHaveTextContent('Sleeping 0:25')
    expect(screen.getAllByText('Sleeping 0:25')).toHaveLength(2)

    await userEvent.click(stop)
    await vi.waitFor(async () => expect((await sleeps())[0].endAt).toBe(NOW))
    expect(await screen.findByRole('button', { name: /^Sleep/ })).toHaveTextContent(
      'Tap to start timer',
    )
  })

  it('"Fell asleep · Edit" moves the start back', async () => {
    await startSleep(NOW)
    renderAt('/sleep')
    await userEvent.click(await screen.findByRole('button', { name: 'Edit when she fell asleep' }))
    const dialog = screen.getByRole('dialog', { name: 'When did she fall asleep?' })
    const input = within(dialog).getByLabelText('Fell asleep at')
    await userEvent.clear(input)
    await userEvent.type(input, '05:00')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
    await vi.waitFor(async () => expect((await sleeps())[0].startAt).toBe(NOW - 20 * M))
  })

  it('with no running sleep, /sleep goes Home', async () => {
    const router = renderAt('/sleep')
    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/home'))
  })
})
