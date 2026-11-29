import { Chip } from '../../components/Chip'
import { ChipGroup, type ChipOption } from '../../components/ChipGroup'
import { Stepper } from '../../components/Stepper'
import type { BottleFeedDetails, BreastFeedDetails, BreastSide } from '../../db/types'
import { formatTimer } from '../../lib/time'
import type { FeedFieldsValue } from './feedFieldsLogic'
import styles from './FeedFields.module.css'
import { SIDE_LABEL } from './useStopFeed'

const MILKS: ChipOption<BottleFeedDetails['milk']>[] = [
  { value: 'pumped', label: 'Pumped breast milk' },
  { value: 'formula', label: 'Formula' },
  { value: 'mixed', label: 'Mixed' },
]
const TOP_UPS: ChipOption<BreastFeedDetails['topUp']>[] = [
  { value: 'none', label: 'No top-up' },
  { value: 'pumped', label: 'Pumped milk' },
  { value: 'formula', label: 'Formula' },
]
const BOTTLE_QUICK = [30, 60, 90, 120]
const TOP_UP_QUICK = [10, 20, 30, 60]
const ML = { min: 0, max: 400, step: 5 }
const SIDE_MAX_SEC = 3 * 3600

const formatMl = (ml: number) => `${ml} ml`

interface FeedFieldsProps {
  value: FeedFieldsValue
  onChange: (patch: Partial<FeedFieldsValue>) => void
  /** "Next time start with", shown beside the side times of a breast feed. */
  nextSide: BreastSide
}

/**
 * The S4 feed details for the chosen method: side times and top-up for breast, milk and
 * amount for a bottle. Shared by S4 and S11.
 */
export function FeedFields({ value, onChange, nextSide }: FeedFieldsProps) {
  if (value.method === 'breast') {
    return (
      <>
        <div className={styles.sideRow}>
          <div className={styles.sideBox}>
            <span className={styles.boxLabel}>LEFT</span>
            <Stepper
              label="Left side time"
              value={value.leftSec}
              min={0}
              max={SIDE_MAX_SEC}
              step={60}
              format={(s) => formatTimer(s * 1000)}
              compact
              onChange={(leftSec) => onChange({ leftSec })}
            />
          </div>
          <div className={styles.sideBox}>
            <span className={styles.boxLabel}>RIGHT</span>
            <Stepper
              label="Right side time"
              value={value.rightSec}
              min={0}
              max={SIDE_MAX_SEC}
              step={60}
              format={(s) => formatTimer(s * 1000)}
              compact
              onChange={(rightSec) => onChange({ rightSec })}
            />
          </div>
          <div className={styles.nextBox}>
            <span className={styles.nextLabel}>NEXT TIME START WITH</span>
            <span className={styles.nextSide}>{SIDE_LABEL[nextSide]}</span>
          </div>
        </div>
        <ChipGroup
          label="Top-up bottle after?"
          options={TOP_UPS}
          value={value.topUp}
          onChange={(topUp) => onChange({ topUp })}
        />
        {value.topUp !== 'none' && (
          <AmountRow
            label="Top-up amount"
            value={value.topUpMl}
            quick={TOP_UP_QUICK}
            onChange={(topUpMl) => onChange({ topUpMl })}
          />
        )}
      </>
    )
  }

  return (
    <>
      <ChipGroup
        label="What was in the bottle?"
        options={MILKS}
        value={value.milk}
        onChange={(milk) => onChange({ milk })}
      />
      <span className={styles.sectionLabel}>How much did she drink?</span>
      <AmountRow
        label="Bottle amount"
        value={value.amountMl}
        quick={BOTTLE_QUICK}
        onChange={(amountMl) => onChange({ amountMl })}
      />
      <div className={styles.inline}>
        <Chip
          selected={value.leftoverOn}
          onClick={() => onChange({ leftoverOn: !value.leftoverOn })}
        >
          Some left over
        </Chip>
        {value.leftoverOn && (
          <Stepper
            label="Left over"
            value={value.leftoverMl}
            min={0}
            max={value.amountMl}
            step={ML.step}
            format={formatMl}
            onChange={(leftoverMl) => onChange({ leftoverMl })}
          />
        )}
      </div>
    </>
  )
}

interface AmountRowProps {
  label: string
  value: number
  quick: number[]
  onChange: (ml: number) => void
}

/** A 5 ml stepper with quick-pick chips. */
export function AmountRow({ label, value, quick, onChange }: AmountRowProps) {
  return (
    <div className={styles.amount}>
      <Stepper
        label={label}
        value={value}
        min={ML.min}
        max={ML.max}
        step={ML.step}
        format={formatMl}
        onChange={onChange}
      />
      <div className={styles.quick}>
        {quick.map((ml) => (
          <Chip
            key={ml}
            selected={value === ml}
            onClick={() => onChange(ml)}
            aria-label={`${ml} ml`}
          >
            {ml}
          </Chip>
        ))}
      </div>
    </div>
  )
}
