import type { BabySettings, Gender } from '../../../db/types'
import { fromBirthAt, toBirthAt } from '../../../lib/birth'

/** What the Baby inputs hold while editing: raw input strings, not yet a timestamp. */
export interface BabyForm {
  babyName: string
  date: string
  time: string
  gender: Gender
}

export const EMPTY_BABY_FORM: BabyForm = { babyName: '', date: '', time: '', gender: 'girl' }

export function babyFormFrom(s: BabySettings): BabyForm {
  return { babyName: s.babyName, gender: s.gender, ...fromBirthAt(s.birthAt, s.birthTimeKnown) }
}

export interface BabyFormErrors {
  babyName?: string
  date?: string
}

/** Validates the form. `value` is the settings to save, or null while anything is invalid. */
export function validateBabyForm(
  form: BabyForm,
  now: number,
): { value: BabySettings | null; birthAt: number | null; errors: BabyFormErrors } {
  const errors: BabyFormErrors = {}
  const babyName = form.babyName.trim()
  if (!babyName) errors.babyName = "Enter the baby's name"

  const birthAt = toBirthAt(form.date, form.time)
  if (birthAt === null) errors.date = 'Enter the date of birth'
  else if (birthAt > now) errors.date = "Date of birth can't be in the future"

  const valid = !errors.babyName && !errors.date && birthAt !== null
  return {
    value: valid
      ? { babyName, birthAt, birthTimeKnown: form.time !== '', gender: form.gender }
      : null,
    birthAt,
    errors,
  }
}
