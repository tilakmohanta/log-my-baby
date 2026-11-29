import type { MilkUnits } from '../../db/types'
import { formatAgo, formatClock, formatElapsed, formatTimeOfDay } from '../../lib/time'
import type { HomeData } from './homeData'
import styles from './LastTiles.module.css'
import { diaperDetail, feedDetail, sleepDetail } from './tileDetails'
import type { VitaminDStatus } from './vitaminD'

interface TileProps {
  tone: 'feed' | 'diaper' | 'sleep' | 'vitd'
  label: string
  headline: string
  detail: string
  amber?: boolean
}

function Tile({ tone, label, headline, detail, amber = false }: TileProps) {
  return (
    <div className={[styles.tile, styles[tone], amber ? styles.amber : ''].join(' ').trim()}>
      <span className={styles.label}>{label}</span>
      <span className={styles.headline}>{headline}</span>
      <span className={styles.detail}>{detail}</span>
    </div>
  )
}

const EMPTY = { headline: '—', detail: 'Nothing yet' }

interface LastTilesProps {
  data: HomeData
  now: number
  units: MilkUnits
  vitaminDTimeMin: number
  vitaminD: VitaminDStatus
}

/** S2 "Last" tiles (2 × 2): Fed, Diaper, Slept, Vitamin D. */
export function LastTiles({ data, now, units, vitaminDTimeMin, vitaminD }: LastTilesProps) {
  const { lastFeed, lastDiaper, lastSleep, runningSleep, vitaminDGivenAt } = data

  const fed = lastFeed
    ? { headline: formatAgo(now - lastFeed.startAt), detail: feedDetail(lastFeed.details, units) }
    : EMPTY

  const diaper = lastDiaper
    ? { headline: formatAgo(now - lastDiaper.startAt), detail: diaperDetail(lastDiaper.details) }
    : EMPTY

  const slept = runningSleep
    ? {
        headline: `Sleeping ${formatElapsed(now - runningSleep.startAt)}`,
        detail: `Since ${formatClock(runningSleep.startAt)}`,
      }
    : lastSleep
      ? {
          headline: formatAgo(now - (lastSleep.endAt ?? lastSleep.startAt)),
          detail: sleepDetail(lastSleep),
        }
      : EMPTY

  const vit =
    vitaminDGivenAt !== null
      ? { headline: `Given ${formatClock(vitaminDGivenAt)} ✓`, detail: 'Today' }
      : { headline: 'Not given', detail: `Due ${formatTimeOfDay(vitaminDTimeMin, now)}` }

  return (
    <div className={styles.grid}>
      <Tile tone="feed" label="FED" {...fed} />
      <Tile tone="diaper" label="DIAPER" {...diaper} />
      <Tile tone="sleep" label="SLEPT" {...slept} />
      <Tile tone="vitd" label="VITAMIN D" amber={vitaminD === 'due'} {...vit} />
    </div>
  )
}
