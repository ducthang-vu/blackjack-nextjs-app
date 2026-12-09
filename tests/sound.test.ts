// The sound setting: off by default, remembered, and safe without storage.
// (The sounds themselves need a browser's Web Audio API; they're checked there.)

type Storage = { getItem: (key: string) => string | null, setItem: (key: string, value: string) => void }

function withWindow(localStorage: Storage) {
    (globalThis as any).window = { localStorage }
}

function memoryStorage(initial: Record<string, string> = {}): Storage & { data: Record<string, string> } {
    const data = { ...initial }
    return { data, getItem: key => data[key] ?? null, setItem: (key, value) => { data[key] = value } }
}

const freshSound = () => {
    jest.resetModules()
    return require('../utils/sound') as typeof import('../utils/sound')
}

afterEach(() => { delete (globalThis as any).window })

test('sound is off by default', () => {
    withWindow(memoryStorage())
    expect(freshSound().isSoundOn()).toBe(false)
})

test('the choice is remembered', () => {
    const storage = memoryStorage()
    withWindow(storage)
    const sound = freshSound()
    sound.setSoundOn(true)
    expect(storage.data[sound.SOUND_STORAGE_KEY]).toBe('on')
    expect(freshSound().isSoundOn()).toBe(true) // e.g. after a reload

    freshSound().setSoundOn(false)
    expect(storage.data.sound).toBe('off')
})

test('listeners hear about changes and can stop listening', () => {
    withWindow(memoryStorage())
    const sound = freshSound()
    const heard: boolean[] = []
    const stop = sound.onSoundChange(on => heard.push(on))
    sound.setSoundOn(true)
    stop()
    sound.setSoundOn(false)
    expect(heard).toEqual([true])
})

test('with storage blocked sound stays off, and turning it on still works for the page', () => {
    withWindow({ getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('blocked') } })
    const sound = freshSound()
    expect(sound.isSoundOn()).toBe(false)
    sound.setSoundOn(true)
    expect(sound.isSoundOn()).toBe(true)
})

test('playing a sound while off, or without Web Audio, does nothing', () => {
    withWindow(memoryStorage())
    const sound = freshSound()
    expect(() => sound.playSound('flip')).not.toThrow()
    sound.setSoundOn(true) // no AudioContext in this environment
    expect(() => sound.playSound('chip')).not.toThrow()
})

test('without a window (server rendering) sound stays off and playing does nothing', () => {
    const sound = freshSound()
    expect(sound.isSoundOn()).toBe(false)
    sound.setSoundOn(true) // can't be saved without a window: applies in memory only
    expect(() => sound.playSound('slide')).not.toThrow()
})

export {}
