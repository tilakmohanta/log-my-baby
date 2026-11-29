import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { routes } from '../../app/routes'
import { SnackbarHost } from '../../components/SnackbarHost'
import { db } from '../../db/db'
import { useSession } from '../../store/session'
import { useSnackbar } from '../../store/snackbar'
import { SAMPLE_SETTINGS, resetSettings } from '../../test/settings'

const M = 60_000
const NOW = new Date(2026, 10, 29, 5, 22).getTime()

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

const diapers = () => db.entries.where('type').equals('diaper').toArray()

describe('S6 Diaper', () => {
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

  it('Flow B: Pee → Heavy → Save, snackbar with Undo, Home tile updates', async () => {
    const router = renderAt('/home')
    await userEvent.click(screen.getByRole('button', { name: /^Diaper/ }))
    expect(router.state.location.pathname).toBe('/diaper')

    // Pee is already picked; the poop panel asks for Poop or Both.
    expect(screen.getByRole('button', { name: 'Pee' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('Pick Poop or Both to add details.')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Heavy' }))
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/home'))
    const [entry] = await diapers()
    expect(entry).toMatchObject({
      startAt: NOW,
      endAt: NOW,
      details: { kind: 'pee', peeAmount: 'heavy', creamApplied: false },
    })
    expect(await screen.findByRole('status')).toHaveTextContent('Diaper logged')
    expect(await screen.findByText('Pee · heavy')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'UNDO' }))
    await vi.waitFor(async () => expect(await diapers()).toHaveLength(0))
  })

  it('poop: optional colour and texture, safety note for red, cream toggle', async () => {
    renderAt('/diaper')
    await userEvent.click(screen.getByRole('button', { name: 'Poop' }))
    expect(screen.getByText('No pee in this diaper.')).toBeInTheDocument()

    const colours = screen.getByRole('group', { name: 'Poop colour' })
    await userEvent.click(within(colours).getByRole('button', { name: 'Red' }))
    expect(screen.getByRole('note')).toHaveTextContent(
      'This colour can be worth checking with your paediatrician.',
    )
    await userEvent.click(within(colours).getByRole('button', { name: 'Mustard yellow' }))
    expect(screen.queryByRole('note')).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Seedy' }))
    await userEvent.click(screen.getByRole('button', { name: /Rash cream applied/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    await vi.waitFor(async () => expect(await diapers()).toHaveLength(1))
    expect((await diapers())[0].details).toEqual({
      kind: 'poop',
      poopColour: 'mustard',
      poopTexture: 'seedy',
      creamApplied: true,
    })
  })

  it('black shows the note only after the first days', async () => {
    // SAMPLE_SETTINGS: born 10 days before NOW.
    renderAt('/diaper')
    await userEvent.click(screen.getByRole('button', { name: 'Both' }))
    await userEvent.click(screen.getByRole('button', { name: 'Black' }))
    expect(screen.getByRole('note')).toBeInTheDocument()
  })

  it('the time can be moved back', async () => {
    renderAt('/diaper')
    await userEvent.click(screen.getByRole('button', { name: /Change time/ }))
    const dialog = screen.getByRole('dialog', { name: 'When was the change?' })
    const input = within(dialog).getByLabelText('Time')
    await userEvent.clear(input)
    await userEvent.type(input, '05:02')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }))

    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    await vi.waitFor(async () => expect(await diapers()).toHaveLength(1))
    expect((await diapers())[0].startAt).toBe(NOW - 20 * M)
  })
})
