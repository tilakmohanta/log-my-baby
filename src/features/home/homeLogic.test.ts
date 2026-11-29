import { describe, expect, it } from 'vitest'
import type { BreastFeedDetails } from '../../db/types'
import { nextStartSide } from '../feeding/startSide'
import { diaperDetail, feedDetail } from './tileDetails'

const breast = (leftSec: number, rightSec: number, extra: Partial<BreastFeedDetails> = {}) =>
  ({
    method: 'breast',
    leftSec,
    rightSec,
    lastSide: 'left',
    segments: [],
    topUp: 'none',
    topUpMl: 0,
    pausedIntervals: [],
    ...extra,
  }) satisfies BreastFeedDetails

describe('nextStartSide', () => {
  it('picks the side used less', () => {
    expect(nextStartSide(breast(600, 300))).toBe('right')
    expect(nextStartSide(breast(200, 300))).toBe('left')
  })

  it('on a tie, starts on the side she did not finish on', () => {
    expect(nextStartSide(breast(300, 300, { lastSide: 'left' }))).toBe('right')
    expect(nextStartSide(breast(300, 300, { lastSide: 'right' }))).toBe('left')
  })

  it('is null without a breast feed', () => {
    expect(nextStartSide(null)).toBeNull()
  })
})

describe('tile details', () => {
  it('describes feeds', () => {
    expect(
      feedDetail(
        { method: 'bottle', milk: 'pumped', amountMl: 70, leftoverMl: 10, pausedIntervals: [] },
        'ml',
      ),
    ).toBe('60 ml · bottle')
    expect(feedDetail(breast(600, 240), 'ml')).toBe('Breast · 14 m')
    expect(feedDetail(breast(600, 240, { topUp: 'formula', topUpMl: 20 }), 'ml')).toBe(
      'Breast · 14 m + 20 ml',
    )
  })

  it('describes diapers', () => {
    expect(diaperDetail({ kind: 'pee', peeAmount: 'heavy', creamApplied: false })).toBe(
      'Pee · heavy',
    )
    expect(diaperDetail({ kind: 'poop', poopTexture: 'seedy', creamApplied: false })).toBe(
      'Poop · seedy',
    )
    expect(diaperDetail({ kind: 'dry', creamApplied: false })).toBe('Dry')
  })
})
