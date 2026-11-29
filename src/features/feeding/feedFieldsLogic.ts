import type { BottleFeedDetails, BreastFeedDetails, BreastSide, FeedDetails } from '../../db/types'
import type { FeedMethod } from './feedLogic'

/** Top-up amount offered when a milk is first picked. */
const TOP_UP_DEFAULT_ML = 30

/**
 * Everything the feed fields (S4, S11) let you pick, for both methods at once, so switching
 * breast ↔ bottle and back keeps what was entered.
 */
export interface FeedFieldsValue {
  method: FeedMethod
  leftSec: number
  rightSec: number
  topUp: BreastFeedDetails['topUp']
  topUpMl: number
  milk: BottleFeedDetails['milk']
  amountMl: number
  leftoverOn: boolean
  leftoverMl: number
}

/**
 * Field values from saved details. When the details are the other method, its fields start
 * from defaults: the whole `totalSec` on `startSide`, or a `bottleMl` bottle.
 */
export function feedFieldsFrom(
  details: FeedDetails,
  defaults: { totalSec: number; startSide: BreastSide; bottleMl: number },
): FeedFieldsValue {
  const { totalSec, startSide, bottleMl } = defaults
  const breast = details.method === 'breast' ? details : null
  const bottle = details.method === 'bottle' ? details : null
  return {
    method: details.method,
    leftSec: breast ? breast.leftSec : startSide === 'left' ? totalSec : 0,
    rightSec: breast ? breast.rightSec : startSide === 'right' ? totalSec : 0,
    topUp: breast?.topUp ?? 'none',
    topUpMl: breast && breast.topUpMl > 0 ? breast.topUpMl : TOP_UP_DEFAULT_ML,
    milk: bottle?.milk ?? 'pumped',
    amountMl: bottle ? bottle.amountMl : bottleMl,
    leftoverOn: bottle !== null && bottle.leftoverMl > 0,
    leftoverMl: bottle?.leftoverMl ?? 0,
  }
}

/** The side she fed on last: kept from a saved breast feed, else the side with more time. */
export function feedLastSide(value: FeedFieldsValue, original: FeedDetails): BreastSide {
  if (original.method === 'breast') return original.lastSide
  return value.leftSec >= value.rightSec ? 'left' : 'right'
}

/** The details to save. Timer data (segments, pauses) is kept from `original`. */
export function buildFeedDetails(
  value: FeedFieldsValue,
  original: FeedDetails,
  startAt: number,
): FeedDetails {
  const { pausedIntervals } = original
  if (value.method === 'breast') {
    const lastSide = feedLastSide(value, original)
    return {
      method: 'breast',
      leftSec: value.leftSec,
      rightSec: value.rightSec,
      lastSide,
      segments: original.method === 'breast' ? original.segments : [{ side: lastSide, startAt }],
      topUp: value.topUp,
      topUpMl: value.topUp === 'none' ? 0 : value.topUpMl,
      pausedIntervals,
    }
  }
  return {
    method: 'bottle',
    milk: value.milk,
    amountMl: value.amountMl,
    leftoverMl: value.leftoverOn ? Math.min(value.leftoverMl, value.amountMl) : 0,
    pausedIntervals,
  }
}
