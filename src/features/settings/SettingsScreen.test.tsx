import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { loadSettings } from '../../db/settings'
import { useSession } from '../../store/session'
import { renderRoutes } from '../../test/renderRoutes'
import { SAMPLE_SETTINGS, resetSettings } from '../../test/settings'

describe('S12 Settings', () => {
  beforeEach(async () => {
    useSession.setState({ started: true })
    await resetSettings(SAMPLE_SETTINGS)
  })

  it('shows the Baby group first, filled from the saved record', () => {
    renderRoutes('/settings')
    expect(screen.getByRole('button', { name: 'Baby' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByLabelText("BABY'S NAME")).toHaveValue('Aaru')
    expect(screen.getByLabelText('DATE OF BIRTH')).toHaveValue('2026-11-19')
    expect(screen.getByRole('button', { name: 'Girl' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('saves each change straight away', async () => {
    renderRoutes('/settings')
    await userEvent.click(screen.getByRole('button', { name: 'Boy' }))
    await vi.waitFor(async () => expect((await loadSettings())?.gender).toBe('boy'))

    await userEvent.click(screen.getByRole('button', { name: 'Feeding' }))
    await userEvent.click(screen.getByRole('button', { name: 'oz' }))
    await userEvent.click(screen.getByRole('button', { name: '2 h' }))
    await vi.waitFor(async () =>
      expect(await loadSettings()).toMatchObject({ units: 'oz', feedIntervalMin: 120 }),
    )

    await userEvent.click(screen.getByRole('button', { name: 'Reminders' }))
    fireEvent.change(screen.getByLabelText('VITAMIN D REMINDER'), { target: { value: '09:15' } })
    await vi.waitFor(async () => expect((await loadSettings())?.vitaminDTimeMin).toBe(555))

    await userEvent.click(screen.getByRole('button', { name: 'Display' }))
    fireEvent.change(screen.getByLabelText('DIM SCREEN FROM'), { target: { value: '21:30' } })
    await vi.waitFor(async () => expect((await loadSettings())?.nightStartMin).toBe(1290))
  })

  it('shows an error and does not save an empty name', async () => {
    renderRoutes('/settings')
    fireEvent.change(screen.getByLabelText("BABY'S NAME"), { target: { value: '' } })
    expect(screen.getByRole('alert')).toHaveTextContent("Enter the baby's name")
    fireEvent.change(screen.getByLabelText("BABY'S NAME"), { target: { value: 'Mira' } })
    await vi.waitFor(async () => expect((await loadSettings())?.babyName).toBe('Mira'))
  })
})
