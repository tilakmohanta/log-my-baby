import { useCallback, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { BackIcon } from '../../assets/icons/BackIcon'
import { ForwardIcon } from '../../assets/icons/ForwardIcon'
import { PlusIcon } from '../../assets/icons/PlusIcon'
import { Chip } from '../../components/Chip'
import { deleteEntryWithLinked, entriesForDay, restoreEntries } from '../../db/entries'
import type { Entry } from '../../db/types'
import { formatClock, localDayBounds } from '../../lib/time'
import { useLiveQuery } from '../../lib/useLiveQuery'
import { useNow } from '../../lib/useNow'
import { useSettings } from '../../store/settings'
import { useSnackbar } from '../../store/snackbar'
import { DayTotals } from './DayTotals'
import { TimelineRow } from './TimelineRow'
import {
  FILTERS,
  buildTimeline,
  dayLabel,
  dayTotals,
  entryDetail,
  entryTitle,
  entryTone,
  fromDayParam,
  shiftDay,
  toDayParam,
  vitaminDTile,
  type TodayFilter,
} from './todayLogic'
import styles from './TodayScreen.module.css'

/** Where tapping a running timer goes: its live screen, not the editor. */
const LIVE_PATH: Partial<Record<Entry['type'], string>> = {
  feed: '/feeding',
  sleep: '/sleep',
  burp: '/burp',
}

const DELETED_LABEL: Record<Entry['type'], string> = {
  feed: 'Feed',
  diaper: 'Diaper',
  sleep: 'Sleep',
  burp: 'Burp',
  medicine: 'Medicine',
  pump: 'Pumping',
  other: 'Entry',
}

/** S10 Today: day picker, day totals, filter chips and the day's entries, newest first. */
export function TodayScreen() {
  const navigate = useNavigate()
  const { settings } = useSettings()
  const showSnackbar = useSnackbar((s) => s.show)
  const [params, setParams] = useSearchParams()
  const [filter, setFilter] = useState<TodayFilter>('all')
  const now = useNow(30_000)

  const todayStart = localDayBounds(now).start
  const picked = fromDayParam(params.get('day'))
  // A future day (or a bad value) falls back to today.
  const dayStart = picked !== null && picked <= todayStart ? picked : todayStart
  const isToday = dayStart === todayStart

  const query = useCallback(() => entriesForDay(dayStart), [dayStart])
  const entries = useLiveQuery(query)

  if (!settings) return null

  const goToDay = (ts: number) =>
    setParams(ts === todayStart ? {} : { day: toDayParam(ts) }, { replace: true })

  const remove = async (entry: Entry) => {
    if (entry.id === undefined) return
    const rows = await deleteEntryWithLinked(entry.id)
    if (rows.length === 0) return
    showSnackbar({
      message: `${DELETED_LABEL[entry.type]} deleted`,
      onUndo: () => void restoreEntries(rows),
    })
  }

  const open = (entry: Entry) => {
    const live = entry.endAt === undefined ? LIVE_PATH[entry.type] : undefined
    navigate(live ?? `/entry/${entry.id}`)
  }

  const label = dayLabel(dayStart, now)
  const rows = entries ? buildTimeline(entries, filter) : []

  const renderRow = (entry: Entry, child = false) => (
    <TimelineRow
      key={entry.id}
      tone={entryTone(entry)}
      time={formatClock(entry.startAt)}
      title={entryTitle(entry, settings.units)}
      detail={entryDetail(entry, settings.units, now)}
      child={child}
      onOpen={() => open(entry)}
      onDelete={() => void remove(entry)}
    />
  )

  return (
    <div className={styles.page}>
      <section className={styles.summary}>
        <div className={styles.dayPicker}>
          <button
            type="button"
            className={styles.dayButton}
            aria-label="Previous day"
            onClick={() => goToDay(shiftDay(dayStart, -1))}
          >
            <BackIcon size={22} strokeWidth={2.2} />
          </button>
          <div className={styles.day}>
            <h1 className={styles.dayTitle}>{label.title}</h1>
            <span className={styles.dayDate}>{label.date}</span>
          </div>
          <button
            type="button"
            className={styles.dayButton}
            aria-label="Next day"
            disabled={isToday}
            onClick={() => goToDay(shiftDay(dayStart, 1))}
          >
            <ForwardIcon size={22} strokeWidth={2.2} />
          </button>
        </div>
        {entries && (
          <DayTotals
            totals={dayTotals(entries)}
            vitaminD={vitaminDTile(entries, dayStart, now, settings.vitaminDTimeMin)}
            units={settings.units}
          />
        )}
      </section>

      <section className={styles.list} aria-label="Entries">
        <div className={styles.filters} role="group" aria-label="Show">
          {FILTERS.map(({ value, label: name }) => (
            <Chip
              key={value}
              selected={filter === value}
              className={styles.filter}
              onClick={() => setFilter(value)}
            >
              {name}
            </Chip>
          ))}
          <button
            type="button"
            className={styles.add}
            aria-label="Add entry"
            onClick={() => navigate(`/entry/new?day=${toDayParam(dayStart)}`)}
          >
            <PlusIcon size={26} strokeWidth={2.4} />
          </button>
        </div>

        {entries && rows.length === 0 ? (
          <div className={styles.empty}>
            <p className={styles.emptyTitle}>Nothing logged</p>
            <p className={styles.emptyHint}>Tap + to add something you forgot to log.</p>
          </div>
        ) : (
          <ul className={styles.rows}>
            {rows.map(({ entry, children }) => [
              renderRow(entry),
              ...children.map((c) => renderRow(c, true)),
            ])}
          </ul>
        )}
      </section>
    </div>
  )
}
