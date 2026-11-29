import type { DiaperDetails, EntryOfType, FeedDetails, MilkUnits } from '../../db/types'
import { formatAmount, formatDuration } from '../../lib/time'

/** What she actually drank from a bottle: amount in the bottle minus what was left over. */
export function bottleDrankMl(details: Extract<FeedDetails, { method: 'bottle' }>): number {
  return Math.max(0, details.amountMl - details.leftoverMl)
}

/** Fed tile detail: "60 ml · bottle", "Breast · 14 m", "Breast · 14 m + 20 ml". */
export function feedDetail(details: FeedDetails, units: MilkUnits): string {
  if (details.method === 'bottle') return `${formatAmount(bottleDrankMl(details), units)} · bottle`
  const time = `Breast · ${formatDuration((details.leftSec + details.rightSec) * 1000)}`
  return details.topUp !== 'none' && details.topUpMl > 0
    ? `${time} + ${formatAmount(details.topUpMl, units)}`
    : time
}

const KIND_LABEL: Record<DiaperDetails['kind'], string> = {
  pee: 'Pee',
  poop: 'Poop',
  both: 'Both',
  dry: 'Dry',
}

/** Diaper tile detail: "Pee · heavy", "Poop · seedy", "Both · medium", "Dry". */
export function diaperDetail(details: DiaperDetails): string {
  const label = KIND_LABEL[details.kind]
  const extra =
    details.kind === 'poop'
      ? details.poopTexture
      : details.kind === 'dry'
        ? undefined
        : details.peeAmount
  return extra ? `${label} · ${extra}` : label
}

/** Slept tile detail: how long the last sleep lasted. */
export function sleepDetail(sleep: EntryOfType<'sleep'>): string {
  return formatDuration((sleep.endAt ?? sleep.startAt) - sleep.startAt)
}
