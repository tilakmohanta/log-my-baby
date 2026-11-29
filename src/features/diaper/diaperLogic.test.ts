import { describe, expect, it } from 'vitest'
import {
  BLACK_POOP_CHECK_AFTER_MS,
  buildDiaperDetails,
  colourNeedsCheck,
  isDirty,
  isWet,
  type DiaperForm,
} from './diaperLogic'

const H = 60 * 60_000
const BIRTH = new Date(2026, 10, 19).getTime()

const FORM: DiaperForm = {
  kind: 'pee',
  peeAmount: 'heavy',
  poopColour: 'mustard',
  poopTexture: 'seedy',
  creamApplied: false,
}

describe('wet / dirty classification', () => {
  it.each([
    ['pee', true, false],
    ['poop', false, true],
    ['both', true, true],
    ['dry', false, false],
  ] as const)('%s → wet %s, dirty %s', (kind, wet, dirty) => {
    expect(isWet(kind)).toBe(wet)
    expect(isDirty(kind)).toBe(dirty)
  })
})

describe('buildDiaperDetails', () => {
  it('pee keeps the amount and drops the poop fields', () => {
    expect(buildDiaperDetails(FORM)).toEqual({
      kind: 'pee',
      peeAmount: 'heavy',
      creamApplied: false,
    })
  })

  it('poop keeps colour and texture and drops the pee amount', () => {
    expect(buildDiaperDetails({ ...FORM, kind: 'poop', creamApplied: true })).toEqual({
      kind: 'poop',
      poopColour: 'mustard',
      poopTexture: 'seedy',
      creamApplied: true,
    })
  })

  it('both keeps everything; colour and texture stay optional', () => {
    expect(buildDiaperDetails({ ...FORM, kind: 'both' })).toEqual({
      kind: 'both',
      peeAmount: 'heavy',
      poopColour: 'mustard',
      poopTexture: 'seedy',
      creamApplied: false,
    })
    expect(
      buildDiaperDetails({ ...FORM, kind: 'both', poopColour: null, poopTexture: null }),
    ).toEqual({ kind: 'both', peeAmount: 'heavy', creamApplied: false })
  })

  it('dry has only the kind and cream', () => {
    expect(buildDiaperDetails({ ...FORM, kind: 'dry' })).toEqual({
      kind: 'dry',
      creamApplied: false,
    })
  })
})

describe('colourNeedsCheck (safety note)', () => {
  it('always for red and white/pale', () => {
    expect(colourNeedsCheck('red', BIRTH, BIRTH + H)).toBe(true)
    expect(colourNeedsCheck('pale', BIRTH, BIRTH + H)).toBe(true)
  })

  it('black only from 72 h old (meconium before that)', () => {
    expect(BLACK_POOP_CHECK_AFTER_MS).toBe(72 * H)
    expect(colourNeedsCheck('black', BIRTH, BIRTH + 71 * H)).toBe(false)
    expect(colourNeedsCheck('black', BIRTH, BIRTH + 72 * H)).toBe(true)
  })

  it('never for the usual colours or no colour', () => {
    for (const colour of ['mustard', 'green', 'brown'] as const) {
      expect(colourNeedsCheck(colour, BIRTH, BIRTH + 500 * H)).toBe(false)
    }
    expect(colourNeedsCheck(null, BIRTH, BIRTH + 500 * H)).toBe(false)
  })
})
