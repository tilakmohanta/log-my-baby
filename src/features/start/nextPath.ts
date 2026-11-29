const DEFAULT_NEXT = '/home'

/** Validates the `?next=` target: only in-app paths, never S0 itself or another origin. */
export function safeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/start')) {
    return DEFAULT_NEXT
  }
  return raw
}
