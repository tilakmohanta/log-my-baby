/**
 * DEV ONLY. Fills the database with a realistic last 24 hours so Home can be checked against
 * the design. Loaded from main.tsx only under `import.meta.env.DEV` when the URL has `?seed`.
 */
import { atLocalTime } from '../lib/time'
import { db } from './db'
import { addEntry } from './entries'
import { startNextFeed } from './nextFeed'
import { loadSettings, saveSettings } from './settings'
import { DEFAULT_SETTINGS, type DiaperDetails, type Settings } from './types'

const MIN = 60_000
const DAY = 24 * 60 * MIN

const DIAPERS: DiaperDetails[] = [
  { kind: 'pee', peeAmount: 'heavy', creamApplied: false },
  {
    kind: 'both',
    peeAmount: 'medium',
    poopColour: 'mustard',
    poopTexture: 'seedy',
    creamApplied: true,
  },
  { kind: 'pee', peeAmount: 'light', creamApplied: false },
  { kind: 'poop', poopColour: 'mustard', poopTexture: 'soft', creamApplied: false },
]

export async function seedDemoDay(now = Date.now()): Promise<void> {
  let settings = await loadSettings()
  if (!settings) {
    const sample: Settings = {
      ...DEFAULT_SETTINGS,
      babyName: 'Baby',
      birthAt: now - 10 * DAY,
      birthTimeKnown: false,
      gender: 'girl',
      vitaminDDose: '1 drop / 400 IU',
    }
    await saveSettings(sample)
    settings = sample
  }

  await db.transaction('rw', db.entries, db.nextFeed, async () => {
    await db.entries.clear()
    await db.nextFeed.clear()

    const interval = settings.feedIntervalMin * MIN
    const latestFeedStart = now - 78 * MIN

    // 8 feeds, newest first, about one interval apart; the newest is a 60 ml bottle.
    for (let k = 0; k < 8; k++) {
      const start = latestFeedStart - k * interval + (k % 3) * 4 * MIN
      const isBottle = k % 2 === 0
      const length = (isBottle ? 18 : 24) * MIN
      const end = start + length

      const feedId = await addEntry({
        type: 'feed',
        startAt: start,
        endAt: end,
        details: isBottle
          ? {
              method: 'bottle',
              milk: k % 4 === 0 ? 'pumped' : 'formula',
              amountMl: 60 + (k % 3) * 10,
              leftoverMl: 0,
              pausedIntervals: [],
            }
          : {
              method: 'breast',
              leftSec: 14 * 60,
              rightSec: 10 * 60,
              lastSide: 'right',
              segments: [
                { side: 'left', startAt: start },
                { side: 'right', startAt: start + 14 * MIN },
              ],
              topUp: k === 3 ? 'pumped' : 'none',
              topUpMl: k === 3 ? 20 : 0,
              pausedIntervals: [],
            },
      })

      await addEntry({
        type: 'burp',
        startAt: end + 2 * MIN,
        endAt: end + 6 * MIN,
        linkedEntryId: feedId,
        details: { result: k % 3 === 2 ? 'small' : 'good', count: 1 + (k % 3), spitUp: 'none' },
      })

      // A nappy change before each feed.
      await addEntry({
        type: 'diaper',
        startAt: start - 5 * MIN,
        endAt: start - 5 * MIN,
        details: DIAPERS[k % DIAPERS.length],
      })

      // Sleep after the burp, until shortly before the following (newer) feed.
      const sleepStart = end + 10 * MIN
      const sleepEnd = k === 0 ? now - 25 * MIN : start + interval - 15 * MIN
      if (sleepEnd > sleepStart) {
        await addEntry({
          type: 'sleep',
          startAt: sleepStart,
          endAt: sleepEnd,
          details: { location: k % 2 === 0 ? 'bassinet' : 'crib' },
        })
      }
    }

    // The latest change, 40 minutes ago.
    await addEntry({
      type: 'diaper',
      startAt: now - 40 * MIN,
      endAt: now - 40 * MIN,
      details: { kind: 'pee', peeAmount: 'heavy', creamApplied: false },
    })

    // Vitamin D given yesterday only, so today it is pending or due.
    const yesterdayDose = atLocalTime(now - DAY, settings.vitaminDTimeMin + 5)
    await addEntry({
      type: 'medicine',
      startAt: yesterdayDose,
      endAt: yesterdayDose,
      details: { name: 'Vitamin D', dose: settings.vitaminDDose },
    })

    await startNextFeed(latestFeedStart + interval, settings.feedIntervalMin)
  })
}

/**
 * DEV ONLY: makes the next feed due in `minutes` (a fresh round, so the alert fires), to test
 * S14 without waiting hours. Loaded from main.tsx when the URL has `?due` or `?due=N`.
 */
export async function makeFeedDueSoon(minutes = 1, now = Date.now()): Promise<void> {
  const settings = await loadSettings()
  await startNextFeed(
    now + minutes * MIN,
    settings?.feedIntervalMin ?? DEFAULT_SETTINGS.feedIntervalMin,
  )
}
