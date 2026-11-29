import type { DiaperDetails, PoopColour } from '../../db/types'

export type DiaperKind = DiaperDetails['kind']
export type PeeAmount = NonNullable<DiaperDetails['peeAmount']>
export type PoopTexture = NonNullable<DiaperDetails['poopTexture']>

const HOUR_MS = 60 * 60_000

/** Black poop (meconium) is normal in the first days; from this age it is worth checking. */
export const BLACK_POOP_CHECK_AFTER_MS = 72 * HOUR_MS

/** A wet diaper: there was pee in it. */
export function isWet(kind: DiaperKind): boolean {
  return kind === 'pee' || kind === 'both'
}

/** A dirty diaper: there was poop in it. */
export function isDirty(kind: DiaperKind): boolean {
  return kind === 'poop' || kind === 'both'
}

/** Everything S6 lets you pick, including choices that don't apply to the kind. */
export interface DiaperForm {
  kind: DiaperKind
  peeAmount: PeeAmount
  poopColour: PoopColour | null
  poopTexture: PoopTexture | null
  creamApplied: boolean
}

/** The details to save: pee amount only when wet, colour and texture only when dirty. */
export function buildDiaperDetails(form: DiaperForm): DiaperDetails {
  const details: DiaperDetails = { kind: form.kind, creamApplied: form.creamApplied }
  if (isWet(form.kind)) details.peeAmount = form.peeAmount
  if (isDirty(form.kind)) {
    if (form.poopColour) details.poopColour = form.poopColour
    if (form.poopTexture) details.poopTexture = form.poopTexture
  }
  return details
}

/**
 * Whether to show the gentle "worth checking with your paediatrician" line: always for red
 * and white/pale, and for black once the baby is past the first few days.
 */
export function colourNeedsCheck(colour: PoopColour | null, birthAt: number, at: number): boolean {
  if (colour === 'red' || colour === 'pale') return true
  if (colour === 'black') return at - birthAt >= BLACK_POOP_CHECK_AFTER_MS
  return false
}

export const KIND_OPTIONS: { value: DiaperKind; label: string }[] = [
  { value: 'pee', label: 'Pee' },
  { value: 'poop', label: 'Poop' },
  { value: 'both', label: 'Both' },
  { value: 'dry', label: 'Dry' },
]

export const PEE_OPTIONS: { value: PeeAmount; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'medium', label: 'Medium' },
  { value: 'heavy', label: 'Heavy' },
]

export const TEXTURE_OPTIONS: { value: PoopTexture; label: string }[] = [
  { value: 'runny', label: 'Runny' },
  { value: 'seedy', label: 'Seedy' },
  { value: 'soft', label: 'Soft' },
  { value: 'formed', label: 'Formed' },
]

/** Swatches in mockup order; `cssVar` is the theme colour of the circle. */
export const POOP_COLOURS: { value: PoopColour; label: string; cssVar: string }[] = [
  { value: 'mustard', label: 'Mustard yellow', cssVar: 'var(--poop-mustard)' },
  { value: 'green', label: 'Green', cssVar: 'var(--poop-green)' },
  { value: 'brown', label: 'Brown', cssVar: 'var(--poop-brown)' },
  { value: 'black', label: 'Black', cssVar: 'var(--poop-black)' },
  { value: 'red', label: 'Red', cssVar: 'var(--poop-red)' },
  { value: 'pale', label: 'White / pale', cssVar: 'var(--poop-pale)' },
]
