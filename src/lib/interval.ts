export const INTERVAL_PRESETS = [120, 180] as const
export const CUSTOM_INTERVAL = { min: 60, max: 360, step: 15, initial: 150 } as const

export function isPresetInterval(minutes: number): boolean {
  return (INTERVAL_PRESETS as readonly number[]).includes(minutes)
}
