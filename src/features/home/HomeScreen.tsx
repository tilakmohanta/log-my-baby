import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BottleIcon } from '../../assets/icons/BottleIcon'
import { BurpIcon } from '../../assets/icons/BurpIcon'
import { DiaperIcon } from '../../assets/icons/DiaperIcon'
import { MoonIcon } from '../../assets/icons/MoonIcon'
import { PlusIcon } from '../../assets/icons/PlusIcon'
import { SunIcon } from '../../assets/icons/SunIcon'
import { BigButton } from '../../components/BigButton'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { formatAge, getAge } from '../../lib/age'
import { useStopFeed } from '../feeding/useStopFeed'
import { useStopSleep } from '../sleep/useStopSleep'
import { startBurp } from '../../db/burps'
import { startSleep } from '../../db/sleeps'
import { formatClock, localDayBounds } from '../../lib/time'
import { useLiveQuery } from '../../lib/useLiveQuery'
import { useNow } from '../../lib/useNow'
import { useSession } from '../../store/session'
import { useSettings } from '../../store/settings'
import { loadHomeData } from './homeData'
import styles from './HomeScreen.module.css'
import { LastTiles } from './LastTiles'
import { NextFeedCard } from './NextFeedCard'
import { NextFeedPanel } from './NextFeedPanel'
import {
  ActiveTimerBanner,
  BurpRunningButton,
  FeedStopButton,
  SleepStopButton,
} from './ActiveTimerBanner'
import { getNextFeedState } from './nextFeedState'
import { nextStartSide } from '../feeding/startSide'
import { useVitaminD } from './useVitaminD'
import { VitaminDBanner } from './VitaminDBanner'
import { vitaminDStatus } from './vitaminD'

/** "Last" times and the countdown refresh this often. */
const TICK_MS = 30_000

/** S2 Home: info column (header, next-feed card, "Last" tiles) and the 3 × 2 button grid. */
export function HomeScreen() {
  const navigate = useNavigate()
  const { settings } = useSettings()
  const wakeLock = useSession((s) => s.wakeLock)
  const stopFeed = useStopFeed()
  const stopSleep = useStopSleep()
  const now = useNow(TICK_MS)
  const [panelOpen, setPanelOpen] = useState(false)

  // Re-subscribe at local midnight so "given today" moves to the new day.
  const dayStart = localDayBounds(now).start
  const query = useCallback(() => loadHomeData(dayStart), [dayStart])
  const data = useLiveQuery(query)
  const runningFeed = data?.runningFeed ?? null
  const runningSleep = data?.runningSleep ?? null
  const runningBurp = data?.runningBurp ?? null
  const [starting, setStarting] = useState(false)

  /** Starts a timer once (a double tap must not start two), then opens its screen. */
  const startTimer = async (start: () => Promise<unknown>, path: string) => {
    if (starting) return
    setStarting(true)
    await start()
    navigate(path)
  }

  /** Long-press: S11 with the type picked, to log something that already happened. */
  const addPast = (type: string) => () => navigate(`/entry/new?type=${type}`)

  const givenAt = data?.vitaminDGivenAt ?? null
  const vitamin = useVitaminD(settings?.vitaminDDose ?? '', givenAt)

  // RequireSettings guarantees settings; this only satisfies the type.
  if (!settings) return null

  const age = getAge(settings.birthAt, now)
  const vitStatus = vitaminDStatus(givenAt, settings.vitaminDTimeMin, now)
  const showWakeNotice = wakeLock === 'unsupported' || wakeLock === 'denied'

  return (
    <div className={styles.home}>
      <section className={styles.info} aria-label="Summary">
        <header className={styles.header}>
          <h1 className={styles.name}>{settings.babyName || 'Baby'}</h1>
          {age && <span className={styles.age}>{formatAge(age)}</span>}
        </header>

        {data && (
          <>
            <NextFeedCard
              nextFeed={data.nextFeed}
              state={getNextFeedState(data.nextFeed, now, settings.alertLeadMin)}
              startSide={nextStartSide(data.lastBreastFeed)}
              onOpen={() => setPanelOpen(true)}
            />
            <LastTiles
              data={data}
              now={now}
              units={settings.units}
              vitaminDTimeMin={settings.vitaminDTimeMin}
              vitaminD={vitStatus}
            />
          </>
        )}

        {showWakeNotice && (
          <p role="status" className={styles.notice}>
            Screen may turn off: keep-awake isn&apos;t available here
            {wakeLock === 'denied' ? ' (needs HTTPS)' : ''}.
          </p>
        )}
      </section>

      <div className={styles.actions}>
        {runningFeed && (
          <ActiveTimerBanner feed={runningFeed} onOpen={() => navigate('/feeding')} />
        )}
        <section className={styles.grid} aria-label="Quick log">
          {data && vitStatus === 'due' && <VitaminDBanner onMarkGiven={vitamin.log} />}

          {runningFeed ? (
            <FeedStopButton
              feed={runningFeed}
              onStop={() => void stopFeed(runningFeed)}
              onLongPress={addPast('feed')}
            />
          ) : (
            <BigButton
              tone="feed"
              icon={<BottleIcon size={30} />}
              title="Feeding"
              subtitle="Tap to start timer"
              onClick={() => navigate('/feeding')}
              onLongPress={addPast('feed')}
            />
          )}
          <BigButton
            tone="diaper"
            icon={<DiaperIcon size={30} />}
            title="Diaper"
            subtitle="Quick log"
            onClick={() => navigate('/diaper')}
            onLongPress={addPast('diaper')}
          />
          {runningSleep ? (
            <SleepStopButton
              sleep={runningSleep}
              onStop={() => void stopSleep(runningSleep)}
              onLongPress={addPast('sleep')}
            />
          ) : (
            <BigButton
              tone="sleep"
              icon={<MoonIcon size={30} />}
              title="Sleep"
              subtitle="Tap to start timer"
              disabled={!data}
              onClick={() => void startTimer(() => startSleep(), '/sleep')}
              onLongPress={addPast('sleep')}
            />
          )}
          {runningBurp ? (
            <BurpRunningButton
              burp={runningBurp}
              onOpen={() => navigate('/burp')}
              onLongPress={addPast('burp')}
            />
          ) : (
            <BigButton
              tone="burp"
              icon={<BurpIcon size={30} />}
              title="Burping"
              subtitle="Tap to start timer"
              disabled={!data}
              onClick={() => void startTimer(() => startBurp(), '/burp')}
              onLongPress={addPast('burp')}
            />
          )}
          <BigButton
            tone="vitd"
            icon={<SunIcon size={30} />}
            title="Vitamin D"
            subtitle={givenAt !== null ? `Given ${formatClock(givenAt)} ✓` : 'Tap to log dose'}
            onClick={vitamin.log}
            onLongPress={addPast('vitd')}
            disabled={!data}
          />
          <BigButton
            tone="other"
            icon={<PlusIcon size={30} strokeWidth={2.2} />}
            title="Other"
            subtitle="Pump, bath, note"
            onClick={() => navigate('/entry/new?type=other')}
            onLongPress={addPast('other')}
          />
        </section>
      </div>

      {panelOpen && data?.nextFeed && (
        <NextFeedPanel nextFeed={data.nextFeed} onClose={() => setPanelOpen(false)} />
      )}

      {vitamin.confirming && givenAt !== null && (
        <ConfirmDialog
          message={`Already given at ${formatClock(givenAt)}. Log another dose?`}
          confirmLabel="Log another dose"
          cancelLabel="Cancel"
          onConfirm={vitamin.confirm}
          onCancel={vitamin.cancel}
        />
      )}
    </div>
  )
}
