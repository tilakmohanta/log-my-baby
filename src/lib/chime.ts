import { getAudioContext } from './audio'

/** Two soft bell notes (E5 then C5), each with a quiet overtone. Seconds from the start. */
const NOTES = [
  { freq: 659.25, at: 0 },
  { freq: 523.25, at: 0.45 },
]
const NOTE_LENGTH_S = 1.4
/** Peak gain at 100 % volume; kept gentle so it never startles at 3 AM. */
const MAX_GAIN = 0.4

/**
 * The feed-due chime, generated with Web Audio (no audio file). `volume` is 0–100. Does
 * nothing if audio is unsupported or the volume is 0. Never throws.
 */
export function playChime(volume: number): void {
  const ctx = getAudioContext()
  const peak = (Math.min(100, Math.max(0, volume)) / 100) * MAX_GAIN
  if (!ctx || peak <= 0) return
  try {
    if (ctx.state !== 'running') void ctx.resume()
    const start = ctx.currentTime + 0.05
    for (const note of NOTES) {
      bell(ctx, note.freq, start + note.at, peak)
    }
  } catch {
    // Audio is a nice-to-have; the overlay still shows.
  }
}

function bell(ctx: AudioContext, freq: number, at: number, peak: number): void {
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(peak, at + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + NOTE_LENGTH_S)
  gain.connect(ctx.destination)

  for (const [multiple, level] of [
    [1, 1],
    [2.76, 0.12],
  ] as const) {
    const osc = ctx.createOscillator()
    const partial = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = freq * multiple
    partial.gain.value = level
    osc.connect(partial)
    partial.connect(gain)
    osc.start(at)
    osc.stop(at + NOTE_LENGTH_S + 0.05)
  }
}
