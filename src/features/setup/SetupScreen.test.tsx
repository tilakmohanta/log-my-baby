import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { loadSettings } from '../../db/settings'
import { fromBirthAt } from '../../lib/birth'
import { useSession } from '../../store/session'
import { renderRoutes } from '../../test/renderRoutes'
import { SAMPLE_SETTINGS, resetSettings } from '../../test/settings'

const DAY = 86_400_000
const daysAgo = (n: number) => fromBirthAt(Date.now() - n * DAY, false).date

function fillBaby(name: string, date: string) {
  fireEvent.change(screen.getByLabelText("BABY'S NAME"), { target: { value: name } })
  fireEvent.change(screen.getByLabelText('DATE OF BIRTH'), { target: { value: date } })
}

describe('S1 Setup', () => {
  beforeEach(async () => {
    useSession.setState({ started: true })
    await resetSettings()
  })

  it('needs a name and a past date of birth before Next', async () => {
    renderRoutes('/setup')
    expect(screen.getByRole('heading', { name: 'About your baby' })).toBeInTheDocument()
    const next = screen.getByRole('button', { name: 'Next' })
    expect(next).toBeDisabled()

    fillBaby('Aaru', daysAgo(-3))
    expect(next).toBeDisabled()
    expect(screen.getByRole('status')).toHaveTextContent("can't be in the future")

    fillBaby('Aaru', daysAgo(10))
    expect(next).toBeEnabled()
    expect(screen.getByText('She is 10 days old')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Boy' }))
    expect(screen.getByText('He is 10 days old')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Prefer not to say' }))
    expect(screen.getByText('Aaru is 10 days old')).toBeInTheDocument()
  })

  it('walks through the three steps and saves everything on Start logging', async () => {
    const { router } = renderRoutes('/setup')
    fillBaby('Aaru', daysAgo(10))
    fireEvent.change(screen.getByLabelText(/TIME OF BIRTH/), { target: { value: '06:45' } })
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))

    expect(screen.getByRole('heading', { name: 'Feeding' })).toBeInTheDocument()
    expect(screen.getByRole('listitem', { current: 'step' })).toHaveTextContent('Feeding')
    expect(screen.getByRole('button', { name: '3 h' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'Custom' }))
    expect(screen.getByRole('group', { name: 'Custom interval' })).toHaveTextContent('2 h 30 m')
    await userEvent.click(screen.getByRole('button', { name: 'Increase custom interval' }))
    expect(screen.getByRole('group', { name: 'Custom interval' })).toHaveTextContent('2 h 45 m')
    await userEvent.click(screen.getByRole('button', { name: 'End of feed' }))
    await userEvent.click(screen.getByRole('button', { name: 'oz' }))
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))

    expect(screen.getByRole('heading', { name: 'Reminders & night mode' })).toBeInTheDocument()
    expect(screen.getByLabelText('VITAMIN D REMINDER')).toHaveValue('10:00')
    expect(screen.getByLabelText('DIM SCREEN FROM')).toHaveValue('20:00')
    expect(screen.getByLabelText('UNTIL')).toHaveValue('07:00')
    fireEvent.change(screen.getByLabelText(/DOSE/), { target: { value: '1 drop / 400 IU' } })

    // Back keeps the custom interval.
    await userEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByRole('group', { name: 'Custom interval' })).toHaveTextContent('2 h 45 m')
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))

    await userEvent.click(screen.getByRole('button', { name: 'Start logging' }))
    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/home'))

    const saved = await loadSettings()
    expect(saved).toMatchObject({
      babyName: 'Aaru',
      gender: 'girl',
      birthTimeKnown: true,
      feedIntervalMin: 165,
      countFrom: 'end',
      units: 'oz',
      vitaminDTimeMin: 600,
      vitaminDDose: '1 drop / 400 IU',
      nightStartMin: 1200,
      nightEndMin: 420,
    })
    expect(fromBirthAt(saved!.birthAt, true)).toEqual({ date: daysAgo(10), time: '06:45' })
  })

  it('goes straight to Home when settings already exist', async () => {
    await resetSettings(SAMPLE_SETTINGS)
    const { router } = renderRoutes('/setup')
    expect(router.state.location.pathname).toBe('/home')
  })
})
