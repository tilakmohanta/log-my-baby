import { afterEach, describe, expect, it, vi } from 'vitest'
import { requestPersistentStorage } from './storage'

function mockStorage(storage: Partial<StorageManager> | undefined) {
  Object.defineProperty(navigator, 'storage', { value: storage, configurable: true })
}

describe('requestPersistentStorage', () => {
  afterEach(() => Reflect.deleteProperty(navigator, 'storage'))

  it('asks the browser to persist data', async () => {
    const persist = vi.fn(async () => true)
    mockStorage({ persist, persisted: async () => false })
    await expect(requestPersistentStorage()).resolves.toBe(true)
    expect(persist).toHaveBeenCalledTimes(1)
  })

  it('skips the request when already persisted', async () => {
    const persist = vi.fn(async () => true)
    mockStorage({ persist, persisted: async () => true })
    await expect(requestPersistentStorage()).resolves.toBe(true)
    expect(persist).not.toHaveBeenCalled()
  })

  it('returns false when unsupported', async () => {
    mockStorage(undefined)
    await expect(requestPersistentStorage()).resolves.toBe(false)
  })
})
