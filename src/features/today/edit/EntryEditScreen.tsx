import { useEffect, useState } from 'react'
import { Navigate, useParams, useSearchParams } from 'react-router-dom'
import { getEntry } from '../../../db/entries'
import type { Entry } from '../../../db/types'
import { lastBottleMl } from '../../../db/feeds'
import { localDayBounds } from '../../../lib/time'
import { useNow } from '../../../lib/useNow'
import { useSettings } from '../../../store/settings'
import { loadChooseData, type ChooseData } from '../../feeding/feedingData'
import { fromDayParam } from '../todayLogic'
import { EntryForm } from './EntryForm'
import { entryToForm, newEntryForm, parseEditType, type FormDefaults } from './entryFormLogic'

/** Where a running timer is edited instead: its live screen. */
const LIVE_PATH = { feed: '/feeding', sleep: '/sleep', burp: '/burp' } as const

interface LoadedData {
  entry: Entry | null
  bottleMl: number
  choose: ChooseData
}

async function loadData(id: number | null, fallbackMl: number): Promise<LoadedData> {
  const [entry, bottleMl, choose] = await Promise.all([
    id === null ? Promise.resolve(undefined) : getEntry(id),
    lastBottleMl(fallbackMl),
    loadChooseData(),
  ])
  return { entry: entry ?? null, bottleMl, choose }
}

/**
 * S11 routes: `/entry/new?type=feed&day=2026-11-29` adds an entry (type pre-selected from a
 * Home long-press), `/entry/:id` edits one.
 */
export function EntryEditScreen() {
  const { id: idParam } = useParams()
  const [params] = useSearchParams()
  const { settings } = useSettings()
  const id = idParam === undefined ? null : Number(idParam)
  const fallbackMl = settings?.defaultBottleMl ?? 60
  const now = useNow()

  // Loaded once, not live: the form owns its state, and deleting the entry from the form must
  // not bounce this screen while it navigates back.
  const [data, setData] = useState<LoadedData>()
  useEffect(() => {
    let alive = true
    void loadData(id, fallbackMl).then((loaded) => {
      if (alive) setData(loaded)
    })
    return () => {
      alive = false
    }
  }, [id, fallbackMl])

  if (!settings || data === undefined) return null

  const defaults: FormDefaults = {
    units: settings.units,
    bottleMl: data.bottleMl,
    startSide: data.choose.startSide,
    lastMethod: data.choose.lastFeed?.details.method ?? 'breast',
    vitaminDDose: settings.vitaminDDose,
  }

  if (id !== null) {
    const { entry } = data
    if (!entry) return <Navigate to="/today" replace />
    if (entry.endAt === undefined) {
      const live = LIVE_PATH[entry.type as keyof typeof LIVE_PATH]
      return <Navigate to={live ?? '/today'} replace />
    }
    return (
      <EntryForm key={`edit-${entry.id}`} original={entry} initial={entryToForm(entry, defaults)} />
    )
  }

  const day = fromDayParam(params.get('day'))
  const dayTs = day !== null && day <= now ? day : localDayBounds(now).start
  const type = parseEditType(params.get('type')) ?? 'feed'
  return (
    <EntryForm
      key={`new-${type}`}
      original={null}
      initial={newEntryForm(type, dayTs, now, defaults)}
    />
  )
}
