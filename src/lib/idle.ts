/** Idle detection for S15 glance mode, plus the burn-in shift. Pure, so it is easy to test. */

/** Whether `delayMs` has passed since the last touch. */
export function isIdle(lastActivityAt: number, now: number, delayMs: number): boolean {
  return now - lastActivityAt >= delayMs
}

/** How long until it becomes idle; 0 once it is. */
export function msUntilIdle(lastActivityAt: number, now: number, delayMs: number): number {
  return Math.max(0, lastActivityAt + delayMs - now)
}

/** Glance content moves to the next offset this often. */
export const BURN_IN_STEP_MS = 3 * 60_000

/** Small offsets (px) around the centre, at most 6 px in any direction. */
const OFFSETS: readonly { x: number; y: number }[] = [
  { x: 0, y: 0 },
  { x: 6, y: -4 },
  { x: -5, y: 5 },
  { x: 4, y: 6 },
  { x: -6, y: -5 },
  { x: 2, y: -6 },
  { x: -3, y: 3 },
  { x: 6, y: 2 },
]

/** Where the glance content sits at `now`; it changes every `stepMs`. */
export function burnInOffset(now: number, stepMs = BURN_IN_STEP_MS): { x: number; y: number } {
  const index = Math.floor(now / stepMs) % OFFSETS.length
  return OFFSETS[index]
}
