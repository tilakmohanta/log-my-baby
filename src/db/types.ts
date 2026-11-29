export type Gender = 'girl' | 'boy' | 'unspecified'
export type CountFrom = 'start' | 'end'
export type MilkUnits = 'ml' | 'oz'

/** The one settings record (SPEC §6). Times of day are minutes after local midnight. */
export interface Settings {
  babyName: string
  /** Moment of birth as a UTC timestamp (ms). Local midnight of the birth date when no time is known. */
  birthAt: number
  birthTimeKnown: boolean
  gender: Gender
  feedIntervalMin: number
  countFrom: CountFrom
  units: MilkUnits
  defaultBottleMl: number
  vitaminDTimeMin: number
  vitaminDDose: string
  nightStartMin: number
  nightEndMin: number
  alertLeadMin: number
  glanceDelaySec: number
  lastBackupAt: number | null
}

export type BabySettings = Pick<Settings, 'babyName' | 'birthAt' | 'birthTimeKnown' | 'gender'>

/** Defaults for everything except the baby's own details, which Setup collects. */
export const DEFAULT_SETTINGS: Omit<Settings, keyof BabySettings> = {
  feedIntervalMin: 180,
  countFrom: 'start',
  units: 'ml',
  defaultBottleMl: 60,
  vitaminDTimeMin: 10 * 60,
  vitaminDDose: '',
  nightStartMin: 20 * 60,
  nightEndMin: 7 * 60,
  alertLeadMin: 15,
  glanceDelaySec: 60,
  lastBackupAt: null,
}
