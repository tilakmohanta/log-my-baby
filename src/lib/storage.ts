/**
 * Ask the browser to keep IndexedDB data permanently so it is never evicted.
 * Resolves true when storage is (or already was) persistent. Never throws.
 */
export async function requestPersistentStorage(): Promise<boolean> {
  const storage = typeof navigator !== 'undefined' ? navigator.storage : undefined
  if (!storage?.persist) return false
  try {
    if (storage.persisted && (await storage.persisted())) return true
    return await storage.persist()
  } catch {
    return false
  }
}
