/** @jest-environment jsdom */
import { renderHook, act } from '@testing-library/react'
import { useDealAnimation } from '../../components/useDealAnimation'
import { playSound } from '../../utils/sound'
import { mockReducedMotion, removeMatchMedia } from '../dom'

jest.mock('../../utils/sound', () => ({ playSound: jest.fn() }))
const played = playSound as jest.Mock

beforeEach(() => {
    jest.useFakeTimers()
    removeMatchMedia()
})
afterEach(() => jest.useRealTimers())

/** Renders the hook, keeping every render's result (delays only show on the render the cards appear in). */
function hook(player: number[], banker: number) {
    const renders: ReturnType<typeof useDealAnimation>[] = []
    const rendered = renderHook(({ counts }) => {
        const value = useDealAnimation(counts)
        renders.push(value)
        return value
    }, { initialProps: { counts: { player, banker } } })
    return { ...rendered, renders }
}

test('cards already on the table are not dealt again', () => {
    const { result } = hook([3], 2)
    expect(result.current.dealing).toBe(false)
    expect(result.current.delays).toEqual({ player: [[null, null, null]], banker: [null, null] })
    expect(played).not.toHaveBeenCalled()
})

test('a deal counts as dealing until its last card is face up, with a slide and a flip sound per card', () => {
    const { result, rerender, renders } = hook([], 0)
    const before = renders.length
    rerender({ counts: { player: [2], banker: 1 } })
    // The render the cards appear in already counts as dealing, with each card's delay in deal order.
    expect(renders[before].dealing).toBe(true)
    expect(renders[before].delays).toEqual({ player: [[0, 300]], banker: [150] })
    expect(result.current.dealing).toBe(true)

    act(() => { jest.advanceTimersByTime(1099) })
    expect(result.current.dealing).toBe(true)
    act(() => { jest.advanceTimersByTime(1) }) // 300 + slide 450 + flip 350
    expect(result.current.dealing).toBe(false)
    expect(played.mock.calls.map(([name]) => name).sort()).toEqual(['flip', 'flip', 'flip', 'slide', 'slide', 'slide'])
})

test('a new hand clearing the table mid-deal cancels the pending deal', () => {
    const { result, rerender } = hook([], 0)
    rerender({ counts: { player: [2], banker: 1 } })
    act(() => { jest.advanceTimersByTime(100) })
    rerender({ counts: { player: [], banker: 0 } })
    expect(result.current.dealing).toBe(false)
    act(() => { jest.advanceTimersByTime(2000) })
    expect(played.mock.calls.length).toBeLessThan(6) // the rest of the deal's sounds never play
})

test('with reduced motion nothing waits, and one flip sound marks the cards', () => {
    mockReducedMotion(true)
    const { result, rerender } = hook([], 0)
    rerender({ counts: { player: [2], banker: 1 } })
    expect(result.current.dealing).toBe(false)
    expect(played).toHaveBeenCalledTimes(1)
    expect(played).toHaveBeenCalledWith('flip')
})

test('follows the reduced-motion setting as it changes, and stops listening when unmounted', () => {
    const media = mockReducedMotion(false)
    const { result, rerender, unmount } = hook([], 0)
    act(() => media.set(true))
    rerender({ counts: { player: [2], banker: 1 } })
    expect(result.current.dealing).toBe(false)
    unmount()
    expect(media.listeners.size).toBe(0)
})

test('a split keeps one card in each hand: only the cards dealt to them now animate', () => {
    const { rerender, renders } = hook([2], 1)
    const before = renders.length
    rerender({ counts: { player: [2, 1], banker: 1 } }) // hand 1 gets a new second card; hand 2 has the moved card
    expect(renders[before].delays).toEqual({ player: [[null, 0], [null]], banker: [null] })
    act(() => { jest.advanceTimersByTime(800) })
    const next = renders.length
    rerender({ counts: { player: [3, 2], banker: 1 } }) // later: a card to each hand, in order
    expect(renders[next].delays).toEqual({ player: [[null, null, 0], [null, 150]], banker: [null] })
})
