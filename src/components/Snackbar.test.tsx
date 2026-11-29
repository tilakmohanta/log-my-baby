import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useSnackbar } from '../store/snackbar'
import { SnackbarHost } from './SnackbarHost'

describe('Snackbar', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    useSnackbar.setState({ current: null })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows the message with Undo, which runs the callback and hides it', () => {
    const onUndo = vi.fn()
    render(<SnackbarHost />)
    act(() => useSnackbar.getState().show({ message: 'Diaper logged', onUndo }))

    expect(screen.getByRole('status')).toHaveTextContent('Diaper logged')
    act(() => screen.getByRole('button', { name: 'UNDO' }).click())

    expect(onUndo).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('hides itself after 5 seconds', () => {
    render(<SnackbarHost />)
    act(() => useSnackbar.getState().show({ message: 'Saved' }))

    act(() => vi.advanceTimersByTime(4_999))
    expect(screen.getByRole('status')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'UNDO' })).not.toBeInTheDocument()

    act(() => vi.advanceTimersByTime(1))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('a new snackbar replaces the old one and gets its own full 5 seconds', () => {
    render(<SnackbarHost />)
    act(() => useSnackbar.getState().show({ message: 'First' }))
    act(() => vi.advanceTimersByTime(4_000))
    act(() => useSnackbar.getState().show({ message: 'Second' }))

    expect(screen.getByRole('status')).toHaveTextContent('Second')
    act(() => vi.advanceTimersByTime(4_000))
    expect(screen.getByRole('status')).toHaveTextContent('Second')
    act(() => vi.advanceTimersByTime(1_000))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})
