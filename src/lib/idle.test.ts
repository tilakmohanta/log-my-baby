import { act, fireEvent, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BURN_IN_STEP_MS, burnInOffset, isIdle, msUntilIdle } from './idle'
import { useIdle } from './useIdle'

describe('isIdle / msUntilIdle', () => {
  it('becomes idle exactly at the delay', () => {
    expect(isIdle(1_000, 60_999, 60_000)).toBe(false)
    expect(isIdle(1_000, 61_000, 60_000)).toBe(true)
    expect(msUntilIdle(1_000, 31_000, 60_000)).toBe(30_000)
    expect(msUntilIdle(1_000, 90_000, 60_000)).toBe(0)
  })
})

describe('burnInOffset', () => {
  it('stays put within a step and moves at the next one', () => {
    const t = 10 * BURN_IN_STEP_MS
    expect(burnInOffset(t)).toEqual(burnInOffset(t + BURN_IN_STEP_MS - 1))
    expect(burnInOffset(t)).not.toEqual(burnInOffset(t + BURN_IN_STEP_MS))
  })

  it('never shifts more than 6 px', () => {
    for (let i = 0; i < 50; i++) {
      const { x, y } = burnInOffset(i * BURN_IN_STEP_MS)
      expect(Math.abs(x)).toBeLessThanOrEqual(6)
      expect(Math.abs(y)).toBeLessThanOrEqual(6)
    }
  })
})

describe('useIdle', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('turns idle after the delay with no touch', () => {
    const { result } = renderHook(() => useIdle(60_000))
    act(() => vi.advanceTimersByTime(59_999))
    expect(result.current.idle).toBe(false)
    act(() => vi.advanceTimersByTime(1))
    expect(result.current.idle).toBe(true)
  })

  it('a touch restarts the delay', () => {
    const { result } = renderHook(() => useIdle(60_000))
    act(() => vi.advanceTimersByTime(40_000))
    fireEvent.pointerDown(window)
    act(() => vi.advanceTimersByTime(40_000))
    expect(result.current.idle).toBe(false)
    act(() => vi.advanceTimersByTime(20_000))
    expect(result.current.idle).toBe(true)
  })

  it('once idle, only reset() clears it (the glance tap must not fall through)', () => {
    const { result } = renderHook(() => useIdle(60_000))
    act(() => vi.advanceTimersByTime(60_000))
    fireEvent.pointerDown(window)
    expect(result.current.idle).toBe(true)

    act(() => result.current.reset())
    expect(result.current.idle).toBe(false)
    act(() => vi.advanceTimersByTime(60_000))
    expect(result.current.idle).toBe(true)
  })

  it('never turns idle while disabled', () => {
    const { result } = renderHook(() => useIdle(60_000, false))
    act(() => vi.advanceTimersByTime(120_000))
    expect(result.current.idle).toBe(false)
  })
})
