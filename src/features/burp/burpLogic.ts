import type { BurpDetails, EntryOfType } from '../../db/types'

export type BurpEntry = EntryOfType<'burp'>
export type BurpResult = BurpDetails['result']
export type SpitUp = BurpDetails['spitUp']

export const RESULT_OPTIONS: { value: BurpResult; label: string }[] = [
  { value: 'good', label: 'Good burp' },
  { value: 'small', label: 'Small burp' },
  { value: 'none', label: 'No burp' },
]

export const SPIT_UP_OPTIONS: { value: SpitUp; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'little', label: 'A little' },
  { value: 'lot', label: 'A lot' },
]
