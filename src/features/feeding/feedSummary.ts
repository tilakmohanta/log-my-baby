import type { FeedDetails, MilkUnits } from '../../db/types'
import { formatAmount, formatDuration } from '../../lib/time'
import { bottleDrankMl } from '../home/tileDetails'

/** "Bottle · 60 ml", "Breast · 14 m", "Breast · 14 m + 20 ml" (S3 last-feed line). */
export function feedSummary(details: FeedDetails, units: MilkUnits): string {
  if (details.method === 'bottle') return `Bottle · ${formatAmount(bottleDrankMl(details), units)}`
  const time = `Breast · ${formatDuration((details.leftSec + details.rightSec) * 1000)}`
  return details.topUp !== 'none' && details.topUpMl > 0
    ? `${time} + ${formatAmount(details.topUpMl, units)}`
    : time
}
