/** @jest-environment jsdom */
// Utilities that only do something in a browser: theme, image preloading, Web Audio.

beforeEach(() => {
    jest.resetModules()
    localStorage.clear()
    delete document.documentElement.dataset.theme
})

describe('theme', () => {
    const load = () => require('../utils/theme') as typeof import('../utils/theme')

    test('reads a saved theme, falling back to system', () => {
        const theme = load()
        expect(theme.readStoredTheme()).toBe('system')
        localStorage.setItem('theme', 'dark')
        expect(theme.readStoredTheme()).toBe('dark')
        localStorage.setItem('theme', 'neon')
        expect(theme.readStoredTheme()).toBe('system')
    })

    test('applying a theme sets or clears the override and saves it', () => {
        const theme = load()
        theme.applyTheme('dark')
        expect(document.documentElement.dataset.theme).toBe('dark')
        theme.applyTheme('system')
        expect(document.documentElement.dataset.theme).toBeUndefined()
        expect(localStorage.getItem('theme')).toBe('system')
    })

    test('works with storage blocked', () => {
        const theme = load()
        const get = jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked') })
        const set = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })
        expect(theme.readStoredTheme()).toBe('system')
        expect(() => theme.applyTheme('light')).not.toThrow()
        expect(document.documentElement.dataset.theme).toBe('light')
        get.mockRestore(); set.mockRestore()
    })

    test('the inline script applies a saved light/dark theme before first paint', () => {
        const { themeInitScript } = load()
        localStorage.setItem('theme', 'dark')
        new Function(themeInitScript)()
        expect(document.documentElement.dataset.theme).toBe('dark')
    })
})

describe('preloadCardImages', () => {
    test('starts loading each card once per page load', () => {
        const { preloadCardImages } = require('../utils/cardImages') as typeof import('../utils/cardImages')
        const created: string[] = []
        const RealImage = window.Image
        window.Image = class { decoding = ''; set src(value: string) { created.push(value) } } as unknown as typeof Image
        preloadCardImages(['KH', '0S'])
        preloadCardImages(['AD'])
        expect(created).toEqual(['/cards/KH.webp', '/cards/0S.webp'])
        window.Image = RealImage
    })
})

describe('Web Audio sounds', () => {
    /** A fake AudioContext that records what's created. */
    function fakeAudio({ state = 'running', rejectResume = false } = {}) {
        const log: string[] = []
        const param = () => ({ value: 0, setValueAtTime: jest.fn(), linearRampToValueAtTime: jest.fn(), exponentialRampToValueAtTime: jest.fn() })
        const node = (kind: string) => {
            log.push(kind)
            const n: any = { connect: jest.fn(() => n), start: jest.fn(), stop: jest.fn(), frequency: param(), Q: param(), gain: param() }
            return n
        }
        class FakeContext {
            state = state
            currentTime = 0
            sampleRate = 8000
            destination = {}
            constructor() { log.push('context') }
            resume() { log.push('resume'); return rejectResume ? Promise.reject(new Error('no')) : Promise.resolve() }
            createBuffer(_c: number, length: number) { log.push('buffer'); return { getChannelData: () => new Float32Array(length) } }
            createBufferSource() { return node('source') }
            createBiquadFilter() { return node('filter') }
            createGain() { return node('gain') }
            createOscillator() { return node('oscillator') }
        }
        return { FakeContext, log }
    }
    const load = () => require('../utils/sound') as typeof import('../utils/sound')

    afterEach(() => {
        delete (window as any).AudioContext
        delete (window as any).webkitAudioContext
    })

    test('each sound builds its noise or tones, once sound is on', () => {
        const { FakeContext, log } = fakeAudio()
        ;(window as any).AudioContext = FakeContext
        const sound = load()
        sound.playSound('flip')
        expect(log).toEqual([]) // off: nothing
        sound.setSoundOn(true)
        sound.playSound('slide')
        sound.playSound('flip')
        sound.playSound('chip')
        expect(log.filter(k => k === 'context')).toHaveLength(1) // one context, reused
        expect(log.filter(k => k === 'source')).toHaveLength(2) // slide + flip noise
        expect(log.filter(k => k === 'filter')).toHaveLength(2)
        expect(log.filter(k => k === 'oscillator')).toHaveLength(2) // chip: two tones
    })

    test('a suspended context is resumed, and a refused resume is harmless', async () => {
        const { FakeContext, log } = fakeAudio({ state: 'suspended', rejectResume: true })
        ;(window as any).webkitAudioContext = FakeContext // older Safari
        const sound = load()
        sound.setSoundOn(true)
        sound.playSound('chip')
        await Promise.resolve()
        expect(log).toContain('resume')
        expect(log).toContain('oscillator')
    })

    test('without Web Audio, sound does nothing', () => {
        const sound = load()
        sound.setSoundOn(true)
        expect(() => sound.playSound('slide')).not.toThrow()
    })
})
