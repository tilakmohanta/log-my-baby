import type { BreastFeedDetails, BreastSide } from '../../db/types'

/**
 * Which breast to start with next time: the side used less in the last breast feed. On a
 * tie, the side she did not finish on. Null when there is no breast feed yet.
 */
export function nextStartSide(
  last: Pick<BreastFeedDetails, 'leftSec' | 'rightSec' | 'lastSide'> | null | undefined,
): BreastSide | null {
  if (!last) return null
  if (last.leftSec < last.rightSec) return 'left'
  if (last.rightSec < last.leftSec) return 'right'
  return last.lastSide === 'left' ? 'right' : 'left'
}
