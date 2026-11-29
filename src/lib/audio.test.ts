import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getAudioContext, resetAudioForTests, unlockAudio } from './audio'

class FakeAudioContext {
  static instances = 0
  state: AudioContextState = 'suspended'
  destination = {}
  resume = vi.fn(async () => {
    this.state = 'running'
  })
  createBuffer = vi.fn(() => ({}))
  createBufferSource = vi.fn(() => ({ buffer: null, connect: vi.fn(), start: vi.fn() }))
  constructor() {
    FakeAudioContext.instances++
  }
}

describe('audio', () => {
  beforeEach(() => {
    resetAudioForTests()
    FakeAudioContext.instances = 0
    vi.stubGlobal('AudioContext', FakeAudioContext)
  })
  afterEach(() => vi.unstubAllGlobals())

  it('resumes the context and plays a silent buffer', async () => {
    await expect(unlockAudio()).resolves.toBe(true)
    const ctx = getAudioContext() as unknown as FakeAudioContext
    expect(ctx.resume).toHaveBeenCalledTimes(1)
    expect(ctx.createBufferSource).toHaveBeenCalledTimes(1)
  })

  it('reuses one shared context', async () => {
    await unlockAudio()
    await unlockAudio()
    expect(FakeAudioContext.instances).toBe(1)
    expect(getAudioContext()).toBe(getAudioContext())
  })

  it('returns false when Web Audio is unavailable', async () => {
    vi.stubGlobal('AudioContext', undefined)
    await expect(unlockAudio()).resolves.toBe(false)
  })
})
