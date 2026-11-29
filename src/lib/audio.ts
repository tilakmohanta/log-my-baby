/**
 * Shared Web Audio context. Browsers start audio "suspended" until a user gesture, so
 * unlockAudio() must be called from the "Tap to start" click handler. The feed-due chime
 * (phase 5) plays through the same context.
 */

type AudioContextCtor = typeof AudioContext

let context: AudioContext | null = null

function getAudioContextCtor(): AudioContextCtor | undefined {
  if (typeof window === 'undefined') return undefined
  const w = window as typeof window & { webkitAudioContext?: AudioContextCtor }
  return w.AudioContext ?? w.webkitAudioContext
}

/** Returns the single shared AudioContext, creating it on first use (null if unsupported). */
export function getAudioContext(): AudioContext | null {
  if (context) return context
  const Ctor = getAudioContextCtor()
  if (!Ctor) return null
  context = new Ctor()
  return context
}

/**
 * Unlocks audio: resumes the context and plays a one-sample silent buffer, which is what
 * mobile browsers require. Call synchronously inside a user gesture. Never throws.
 */
export async function unlockAudio(): Promise<boolean> {
  const ctx = getAudioContext()
  if (!ctx) return false
  try {
    const buffer = ctx.createBuffer(1, 1, 22050)
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.connect(ctx.destination)
    source.start(0)
    if (ctx.state !== 'running') await ctx.resume()
    return ctx.state === 'running'
  } catch {
    return false
  }
}

/** Test helper: drop the shared context. */
export function resetAudioForTests(): void {
  context = null
}
