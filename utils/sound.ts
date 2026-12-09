/**
 * Optional game sounds, off by default. They're synthesised with the Web Audio
 * API (short filtered noise and tones), so there are no audio files to load.
 * The on/off choice is remembered in localStorage, like the theme.
 */

type SoundName = 'slide' | 'flip' | 'chip'

const SOUND_STORAGE_KEY = 'sound'
/** Overall volume: kept low, these are background effects. */
const VOLUME = 0.12

let enabled: boolean | null = null
let context: AudioContext | null = null
const listeners = new Set<(on: boolean) => void>()

function isSoundOn(): boolean {
    if (enabled === null) {
        try {
            enabled = typeof window !== 'undefined' && window.localStorage.getItem(SOUND_STORAGE_KEY) === 'on'
        } catch {
            enabled = false // storage unavailable: stay off
        }
    }
    return enabled
}

function setSoundOn(on: boolean): void {
    enabled = on
    try {
        window.localStorage.setItem(SOUND_STORAGE_KEY, on ? 'on' : 'off')
    } catch {
        // storage unavailable: the choice applies for this page view only
    }
    // Browsers only allow audio after a user gesture; this is called from one.
    if (on) audioContext()
    listeners.forEach(listener => listener(on))
}

/** Calls `listener` whenever sound is turned on or off; returns a function to stop. */
function onSoundChange(listener: (on: boolean) => void): () => void {
    listeners.add(listener)
    return () => { listeners.delete(listener) }
}

function audioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    const Context = window.AudioContext ?? (window as any).webkitAudioContext
    if (!Context) return null
    context ??= new Context()
    if (context.state === 'suspended') context.resume().catch(() => {})
    return context
}

/** A short burst of white noise through a band-pass filter, with a quick fade. */
function noise(ctx: AudioContext, { duration, frequency, q, gain }: { duration: number, frequency: number, q: number, gain: number }) {
    const length = Math.ceil(ctx.sampleRate * duration)
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1

    const source = ctx.createBufferSource()
    source.buffer = buffer
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = frequency
    filter.Q.value = q
    const envelope = ctx.createGain()
    const now = ctx.currentTime
    envelope.gain.setValueAtTime(0, now)
    envelope.gain.linearRampToValueAtTime(gain * VOLUME, now + duration * 0.15)
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration)

    source.connect(filter).connect(envelope).connect(ctx.destination)
    source.start(now)
    source.stop(now + duration)
}

/** A short, fast-decaying tone. */
function tone(ctx: AudioContext, { frequency, duration, gain, delay = 0 }: { frequency: number, duration: number, gain: number, delay?: number }) {
    const oscillator = ctx.createOscillator()
    oscillator.type = 'triangle'
    oscillator.frequency.value = frequency
    const envelope = ctx.createGain()
    const start = ctx.currentTime + delay
    envelope.gain.setValueAtTime(gain * VOLUME, start)
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration)
    oscillator.connect(envelope).connect(ctx.destination)
    oscillator.start(start)
    oscillator.stop(start + duration)
}

/** Plays a game sound, if sound is on. */
function playSound(name: SoundName): void {
    if (!isSoundOn()) return
    const ctx = audioContext()
    if (!ctx) return
    switch (name) {
        case 'slide': // a card sliding across the felt
            noise(ctx, { duration: 0.18, frequency: 1800, q: 0.8, gain: 0.6 })
            break
        case 'flip': // a card snapping face up
            noise(ctx, { duration: 0.05, frequency: 3500, q: 1.5, gain: 1 })
            break
        case 'chip': // two chips touching
            tone(ctx, { frequency: 2600, duration: 0.08, gain: 0.5 })
            tone(ctx, { frequency: 3300, duration: 0.07, gain: 0.35, delay: 0.045 })
            break
    }
}

export { isSoundOn, setSoundOn, onSoundChange, playSound, SOUND_STORAGE_KEY }
export type { SoundName }
