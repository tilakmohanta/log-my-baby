import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../db/db'
import { addEntry } from '../../db/entries'
import { loadSettings } from '../../db/settings'
import { exportBackup, serializeBackup } from '../../lib/backup'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import { routes } from '../../app/routes'
import { SnackbarHost } from '../../components/SnackbarHost'
import { useSession } from '../../store/session'
import { useSnackbar } from '../../store/snackbar'
import { SAMPLE_SETTINGS, resetSettings } from '../../test/settings'

const M = 60_000

async function backupWithOneDiaper(): Promise<string> {
  await resetSettings({ ...SAMPLE_SETTINGS, babyName: 'Backup baby', lastBackupAt: Date.now() })
  await addEntry({
    type: 'diaper',
    startAt: Date.now() - 30 * M,
    details: { kind: 'pee', peeAmount: 'heavy', creamApplied: false },
  })
  return serializeBackup(await exportBackup())
}

async function openData() {
  const router = createMemoryRouter(routes, { initialEntries: ['/settings'] })
  render(
    <>
      <RouterProvider router={router} />
      <SnackbarHost />
    </>,
  )
  await userEvent.click(screen.getByRole('button', { name: 'Data' }))
}

const fileInput = () => screen.getByLabelText('Import JSON')

describe('S12 Settings → Data', () => {
  beforeEach(() => {
    useSession.setState({ started: true, storagePersistent: true })
    useSnackbar.setState({ current: null })
  })

  it('shows the last automatic backup time', async () => {
    await resetSettings({
      ...SAMPLE_SETTINGS,
      lastBackupAt: new Date(2026, 10, 29, 6, 40).getTime(),
    })
    await openData()
    expect(screen.getByText(/Last automatic backup/)).toHaveTextContent('Sun, Nov 29, 6:40 AM')
  })

  it('import: validates, asks before replacing, replaces, and Undo puts the old data back', async () => {
    const text = await backupWithOneDiaper()
    await resetSettings({ ...SAMPLE_SETTINGS, lastBackupAt: Date.now() })
    await addEntry({ type: 'sleep', startAt: Date.now() - 10 * M, details: {} })
    await openData()

    await userEvent.upload(
      fileInput(),
      new File([text], 'backup.json', { type: 'application/json' }),
    )
    const dialog = await screen.findByRole('alertdialog')
    expect(dialog).toHaveTextContent('Replace all data on this device')
    expect(dialog).toHaveTextContent('(1 entries)')
    // Nothing is replaced before confirming.
    expect((await loadSettings())?.babyName).toBe('Aaru')

    await userEvent.click(screen.getByRole('button', { name: 'Replace data' }))
    await waitFor(async () => expect((await loadSettings())?.babyName).toBe('Backup baby'))
    expect((await db.entries.toArray()).map((e) => e.type)).toEqual(['diaper'])

    await userEvent.click(await screen.findByRole('button', { name: 'UNDO' }))
    await waitFor(async () => expect((await loadSettings())?.babyName).toBe('Aaru'))
    expect((await db.entries.toArray()).map((e) => e.type)).toEqual(['sleep'])
  })

  it('cancel leaves the data alone', async () => {
    const text = await backupWithOneDiaper()
    await resetSettings({ ...SAMPLE_SETTINGS, lastBackupAt: Date.now() })
    await openData()
    await userEvent.upload(fileInput(), new File([text], 'backup.json'))
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(await db.entries.count()).toBe(0)
  })

  it('an invalid file shows an error and asks nothing', async () => {
    await resetSettings({ ...SAMPLE_SETTINGS, lastBackupAt: Date.now() })
    await openData()
    await userEvent.upload(fileInput(), new File(['{"app":"other"}'], 'x.json'))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Can’t import: This is not a Log My Baby backup.',
    )
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('warns when storage is not persistent', async () => {
    useSession.setState({ storagePersistent: false })
    await resetSettings({ ...SAMPLE_SETTINGS, lastBackupAt: Date.now() })
    await openData()
    expect(screen.getByRole('status')).toHaveTextContent('Storage isn’t persistent')
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })

  it('export buttons download files', async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    await resetSettings({ ...SAMPLE_SETTINGS, lastBackupAt: Date.now() })
    await openData()
    await userEvent.click(screen.getByRole('button', { name: 'Export JSON' }))
    await userEvent.click(screen.getByRole('button', { name: 'Export CSV' }))
    await waitFor(() => expect(click).toHaveBeenCalledTimes(2))
    click.mockRestore()
  })
})
