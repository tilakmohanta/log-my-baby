export type Gender = 'girl' | 'boy' | 'unspecified'
export type CountFrom = 'start' | 'end'
export type MilkUnits = 'ml' | 'oz'
/** Night dimming: during the night hours, all the time, or never. */
export type NightDimMode = 'auto' | 'always' | 'off'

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
  nightDim: NightDimMode
  /** Larger next-feed, "Last" and running-timer readouts. */
  bigText: boolean
  /** Home card turns amber this many minutes before the feed is due. */
  alertLeadMin: number
  /** S14 feed-due alert on/off. */
  alertsOn: boolean
  /** Chime volume, 0–100. */
  chimeVolume: number
  glanceDelaySec: number
  /** When the last daily automatic backup was downloaded (UTC ms). */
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
  nightDim: 'auto',
  bigText: false,
  alertLeadMin: 15,
  alertsOn: true,
  chimeVolume: 60,
  glanceDelaySec: 60,
  lastBackupAt: null,
}

/* ---------- Entries (SPEC §6) ---------- */

export type EntryType = 'feed' | 'diaper' | 'sleep' | 'burp' | 'medicine' | 'pump' | 'other'

export type BreastSide = 'left' | 'right'

/** A pause inside a running timer. `endAt` is missing while still paused. */
export interface PausedInterval {
  startAt: number
  endAt?: number
}

/** One stretch on one breast; it lasts until the next segment starts (or the feed ends). */
export interface SideSegment {
  side: BreastSide
  startAt: number
}

export interface BreastFeedDetails {
  method: 'breast'
  /** Filled in when the timer stops (and editable in S4); 0 while it runs. */
  leftSec: number
  rightSec: number
  lastSide: BreastSide
  /** Side switches recorded by the live timer; the first starts at the entry's startAt. */
  segments: SideSegment[]
  topUp: 'none' | 'pumped' | 'formula'
  topUpMl: number
  pausedIntervals: PausedInterval[]
}

export interface BottleFeedDetails {
  method: 'bottle'
  milk: 'pumped' | 'formula' | 'mixed'
  /** What was in the bottle. Drank = amountMl − leftoverMl. */
  amountMl: number
  leftoverMl: number
  pausedIntervals: PausedInterval[]
}

export type FeedDetails = BreastFeedDetails | BottleFeedDetails

export type PoopColour = 'mustard' | 'green' | 'brown' | 'black' | 'red' | 'pale'

export interface DiaperDetails {
  kind: 'pee' | 'poop' | 'both' | 'dry'
  peeAmount?: 'light' | 'medium' | 'heavy'
  poopColour?: PoopColour
  poopTexture?: 'runny' | 'seedy' | 'soft' | 'formed'
  creamApplied: boolean
}

export interface SleepDetails {
  location?: 'crib' | 'bassinet' | 'arms' | 'pram' | 'car-seat'
  fellAsleep?: 'feeding' | 'rocking' | 'own'
}

export interface BurpDetails {
  result: 'good' | 'small' | 'none'
  count: number
  spitUp: 'none' | 'little' | 'lot'
}

export interface MedicineDetails {
  name: string
  dose: string
}

/** SPEC §6 lists `pump` as a type but gives no fields; amount is the useful one. */
export interface PumpDetails {
  amountMl?: number
}

export interface OtherDetails {
  label: 'pumping' | 'bath' | 'temperature' | 'weight' | 'note'
  value?: string
  unit?: string
}

interface EntryDetailsMap {
  feed: FeedDetails
  diaper: DiaperDetails
  sleep: SleepDetails
  burp: BurpDetails
  medicine: MedicineDetails
  pump: PumpDetails
  other: OtherDetails
}

interface EntryOf<T extends EntryType> {
  /** Auto-incremented by Dexie; missing before the first save. */
  id?: number
  type: T
  /** UTC ms. */
  startAt: number
  /** UTC ms; missing while a timer runs. */
  endAt?: number
  details: EntryDetailsMap[T]
  /** Burp → the feed it followed. */
  linkedEntryId?: number
  notes?: string
  createdAt: number
  updatedAt: number
}

/** One row of the `entries` table, discriminated on `type`. */
export type Entry = { [T in EntryType]: EntryOf<T> }[EntryType]

/** The entry shape for one type, e.g. `EntryOfType<'feed'>`. */
export type EntryOfType<T extends EntryType> = Extract<Entry, { type: T }>

/* ---------- Next-feed countdown (SPEC §6) ---------- */

export const NEXT_FEED_ID = 'current'

export interface NextFeed {
  id: typeof NEXT_FEED_ID
  /** UTC ms the next feed is due. */
  dueAt: number
  intervalMin: number
  snoozedUntil: number | null
  /** Turned off for this round. */
  off: boolean
  /** The due time whose alert was dismissed or started; it never fires again. */
  handledDueAt: number | null
}
