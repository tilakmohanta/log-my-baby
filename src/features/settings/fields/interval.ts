export const INTERVAL_PRESETS = [120, 180] as const
export const CUSTOM_INTERVAL = { min: 60, max: 360, step: 15, initial: 150 } as const

export function isPresetInterval(minutes: number): boolean {
  return (INTERVAL_PRESETS as readonly number[]).includes(minutes)
}

/** 150 → "2 h 30 m", 180 → "3 h". */
export function formatInterval(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return [h ? `${h} h` : '', m ? `${m} m` : ''].filter(Boolean).join(' ') || '0 m'
}
