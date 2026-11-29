import { liveQuery } from 'dexie'
import { useEffect, useState } from 'react'

/**
 * Runs a Dexie query and re-runs it whenever the tables it read from change, so the UI
 * updates as soon as an entry is added, edited or undone. Returns undefined until the first
 * result arrives; make the query itself return null for "nothing found".
 *
 * `query` must be stable (module-level or wrapped in useCallback): a new function restarts
 * the subscription.
 */
export function useLiveQuery<T>(query: () => Promise<T>): T | undefined {
  const [value, setValue] = useState<T | undefined>(undefined)

  useEffect(() => {
    const subscription = liveQuery(query).subscribe({
      next: setValue,
      error: (error: unknown) => console.error('Live query failed', error),
    })
    return () => subscription.unsubscribe()
  }, [query])

  return value
}
