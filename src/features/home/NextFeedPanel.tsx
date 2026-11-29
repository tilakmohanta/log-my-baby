import { useId, useState } from 'react'
import { IntervalPicker } from '../../components/IntervalPicker'
import { setNextFeed } from '../../db/nextFeed'
import type { NextFeed } from '../../db/types'
import { formatClock } from '../../lib/time'
import { turnOffThisRound, withInterval } from '../feedAlert/feedAlert'
import styles from './NextFeedPanel.module.css'

interface NextFeedPanelProps {
  nextFeed: NextFeed
  onClose: () => void
}

/** S9 panel: change this round to 2 h / 3 h / Custom, or turn it off until the next feed. */
export function NextFeedPanel({ nextFeed, onClose }: NextFeedPanelProps) {
  const titleId = useId()
  const [intervalMin, setIntervalMin] = useState(nextFeed.intervalMin)
  const preview = withInterval(nextFeed, intervalMin)

  const save = async (next: NextFeed) => {
    await setNextFeed(next)
    onClose()
  }

  return (
    <div
      className={styles.backdrop}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose()
      }}
    >
      <div role="dialog" aria-modal="true" aria-labelledby={titleId} className={styles.dialog}>
        <div className={styles.head}>
          <h2 id={titleId} className={styles.title}>
            Next feed
          </h2>
          <span className={styles.preview} aria-live="polite">
            Due {formatClock(preview.dueAt)}
          </span>
        </div>

        <IntervalPicker label="Next feed in" value={intervalMin} onChange={setIntervalMin} />

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.off}
            disabled={nextFeed.off}
            onClick={() => void save(turnOffThisRound(nextFeed))}
          >
            {nextFeed.off ? 'Off this round' : 'Turn off this round'}
          </button>
          <button type="button" className={styles.cancel} onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className={styles.save}
            autoFocus
            onClick={() => void save(preview)}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  )
}
