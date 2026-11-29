import type { ReactNode } from 'react'
import type { PoopColour } from '../../db/types'
import {
  KIND_OPTIONS,
  PEE_OPTIONS,
  POOP_COLOURS,
  TEXTURE_OPTIONS,
  colourNeedsCheck,
  isDirty,
  isWet,
  type DiaperForm,
} from './diaperLogic'
import styles from './DiaperFields.module.css'

interface DiaperFieldsProps {
  form: DiaperForm
  onChange: (patch: Partial<DiaperForm>) => void
  /** For the colour safety line: the baby's birth and the change time. */
  birthAt: number | null
  at: number
  /** Placed at the end of the details row (S6 puts its big Save button here). */
  children?: ReactNode
}

/** The S6 diaper questions: what was in it, pee amount, poop colour and texture, cream. */
export function DiaperFields({ form, onChange: set, birthAt, at, children }: DiaperFieldsProps) {
  const wet = isWet(form.kind)
  const dirty = isDirty(form.kind)
  const warn = dirty && birthAt !== null && colourNeedsCheck(form.poopColour, birthAt, at)
  const colourName = POOP_COLOURS.find((c) => c.value === form.poopColour)?.label

  const pickColour = (colour: PoopColour) =>
    set({ poopColour: form.poopColour === colour ? null : colour })

  return (
    <>
      <div role="group" aria-label="What was in it?" className={styles.kinds}>
        {KIND_OPTIONS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={form.kind === value}
            className={styles.kind}
            onClick={() => set({ kind: value })}
          >
            {label}
          </button>
        ))}
      </div>

      <div className={styles.body}>
        <section className={[styles.panel, styles.peePanel].join(' ')} aria-labelledby="pee-label">
          <span id="pee-label" className={styles.label}>
            HOW MUCH PEE?
          </span>
          {wet ? (
            <div role="group" aria-labelledby="pee-label" className={styles.row}>
              {PEE_OPTIONS.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={form.peeAmount === value}
                  className={styles.chip}
                  onClick={() => set({ peeAmount: value })}
                >
                  {label}
                </button>
              ))}
            </div>
          ) : (
            <span className={styles.hint}>No pee in this diaper.</span>
          )}
          <button
            type="button"
            aria-pressed={form.creamApplied}
            className={styles.cream}
            onClick={() => set({ creamApplied: !form.creamApplied })}
          >
            Rash cream applied?{' '}
            <span className={styles.creamValue}>{form.creamApplied ? 'Yes' : 'No'}</span>
          </button>
        </section>

        <section
          className={[styles.panel, styles.poopPanel].join(' ')}
          aria-labelledby="poop-label"
        >
          <span id="poop-label" className={styles.label}>
            POOP COLOUR &amp; TEXTURE <span className={styles.optional}>(optional)</span>
          </span>
          {dirty ? (
            <>
              <div role="group" aria-label="Poop colour" className={styles.row}>
                {POOP_COLOURS.map(({ value, label, cssVar }) => (
                  <button
                    key={value}
                    type="button"
                    aria-label={label}
                    aria-pressed={form.poopColour === value}
                    className={styles.swatch}
                    onClick={() => pickColour(value)}
                  >
                    <span className={styles.swatchDot} style={{ background: cssVar }} />
                  </button>
                ))}
                {colourName && <span className={styles.colourName}>{colourName}</span>}
              </div>
              <div role="group" aria-label="Poop texture" className={styles.row}>
                {TEXTURE_OPTIONS.map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={form.poopTexture === value}
                    className={styles.chip}
                    onClick={() => set({ poopTexture: form.poopTexture === value ? null : value })}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {warn && (
                <p role="note" className={styles.warn}>
                  This colour can be worth checking with your paediatrician.
                </p>
              )}
            </>
          ) : (
            <span className={styles.hint}>Pick Poop or Both to add details.</span>
          )}
        </section>
        {children}
      </div>
    </>
  )
}
