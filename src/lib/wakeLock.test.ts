import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  installWakeLockReacquire,
  requestWakeLock,
  resetWakeLockForTests,
  type WakeLockStatus,
} from './wakeLock'

class FakeSentinel extends EventTarget {
  released = false
  readonly type = 'screen'
  release = async () => {
    this.released = true
    this.dispatchEvent(new Event('release'))
  }
}

function mockWakeLock(request: () => Promise<unknown>) {
  Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true })
}

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', { value: state, configurable: true })
  document.dispatchEvent(new Event('visibilitychange'))
}

describe('wakeLock', () => {
  beforeEach(() => resetWakeLockForTests())
  afterEach(() => {
    Reflect.deleteProperty(navigator, 'wakeLock')
    vi.restoreAllMocks()
  })

  it('requests a screen wake lock and reports active', async () => {
    const request = vi.fn(async () => new FakeSentinel())
    mockWakeLock(request)
    const onStatus = vi.fn()

    await expect(requestWakeLock(onStatus)).resolves.toBe('active')
    expect(request).toHaveBeenCalledWith('screen')
    expect(onStatus).toHaveBeenLastCalledWith('active')
  })

  it('reports unsupported when the API is missing', async () => {
    await expect(requestWakeLock()).resolves.toBe('unsupported')
  })

  it('reports denied when the request is rejected', async () => {
    mockWakeLock(() => Promise.reject(new DOMException('no', 'NotAllowedError')))
    await expect(requestWakeLock()).resolves.toBe('denied')
  })

  it('does not request twice while a lock is held', async () => {
    const request = vi.fn(async () => new FakeSentinel())
    mockWakeLock(request)
    await requestWakeLock()
    await requestWakeLock()
    expect(request).toHaveBeenCalledTimes(1)
  })

  it('reports released when the browser drops the lock', async () => {
    const sentinel = new FakeSentinel()
    mockWakeLock(async () => sentinel)
    const statuses: WakeLockStatus[] = []
    await requestWakeLock((s) => statuses.push(s))
    await sentinel.release()
    expect(statuses).toEqual(['active', 'released'])
  })

  it('re-requests on visibilitychange → visible once started', async () => {
    const sentinel = new FakeSentinel()
    const request = vi.fn(async () => sentinel)
    mockWakeLock(request)
    let started = false
    const cleanup = installWakeLockReacquire(() => started)

    setVisibility('visible')
    expect(request).not.toHaveBeenCalled()

    started = true
    setVisibility('hidden')
    expect(request).not.toHaveBeenCalled()

    setVisibility('visible')
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(1))

    // Browser releases the lock when hidden; coming back must request it again.
    await sentinel.release()
    sentinel.released = false
    setVisibility('visible')
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2))

    cleanup()
    setVisibility('visible')
    expect(request).toHaveBeenCalledTimes(2)
  })
})
