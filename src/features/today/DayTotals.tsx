import { formatAmount, formatDuration } from '../../lib/time'
import type { MilkUnits } from '../../db/types'
import styles from './DayTotals.module.css'
import type { DayTotals as Totals, VitaminDTile } from './todayLogic'

interface DayTotalsProps {
  totals: Totals
  vitaminD: VitaminDTile
  units: MilkUnits
}

/** The 2 × 2 S10 day totals: feeds, diapers, sleep, Vitamin D. */
export function DayTotals({ totals, vitaminD, units }: DayTotalsProps) {
  const { feeds, diapers, sleep } = totals
  const feedParts = [formatAmount(feeds.ml, units)]
  if (feeds.breastMin > 0) feedParts.push(`${feeds.breastMin} min breast`)
  return (
    <section className={styles.grid} aria-label="Day totals">
      <Tile tone="feed" label="FEEDS" value={String(feeds.count)} detail={feedParts.join(' · ')} />
      <Tile
        tone="diaper"
        label="DIAPERS"
        value={String(diapers.count)}
        detail={`${diapers.wet} wet · ${diapers.dirty} dirty`}
      />
      <Tile
        tone="sleep"
        label="SLEEP"
        value={formatDuration(sleep.totalMs)}
        detail={
          sleep.longestMs > 0 ? `Longest ${formatDuration(sleep.longestMs)}` : 'No sleep logged'
        }
      />
      <Tile tone="vitd" label="VITAMIN D" value={vitaminD.value} detail={vitaminD.detail} />
    </section>
  )
}

interface TileProps {
  tone: 'feed' | 'diaper' | 'sleep' | 'vitd'
  label: string
  value: string
  detail: string
}

function Tile({ tone, label, value, detail }: TileProps) {
  return (
    <div className={[styles.tile, styles[tone]].join(' ')} role="group" aria-label={label}>
      <span className={styles.label}>{label}</span>
      <span className={styles.value}>{value}</span>
      {detail && <span className={styles.detail}>{detail}</span>}
    </div>
  )
}
