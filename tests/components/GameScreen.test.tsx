/** @jest-environment jsdom */
import React from 'react'
import { screen, fireEvent, act } from '@testing-library/react'
import GameScreen from '../../components/GameScreen'
import { requestStarted } from '../../store/slices/gameSlice'
import { GamePhases } from '../../game/phases'
import { playSound } from '../../utils/sound'
import { renderWithStore, bettingStore, removeMatchMedia, Store } from '../dom'

jest.mock('../../utils/sound', () => ({ playSound: jest.fn() }))

beforeEach(() => {
    jest.useFakeTimers()
    removeMatchMedia()
})
afterEach(() => jest.useRealTimers())

const message = () => document.querySelector('.message')!.textContent
const buttons = () => Array.from(document.querySelectorAll('.action-bar .buttons button')) as HTMLButtonElement[]
const labels = () => buttons().map(b => b.firstChild!.textContent)
const waiting = () => document.querySelector('.buttons')!.classList.contains('buttons--waiting')
const phase = (store: Store) => store.getState().game.round.phase
const advance = (ms: number) => act(() => { jest.advanceTimersByTime(ms) })
const key = (k: string, init: KeyboardEventInit = {}, target: Window | Element = window) =>
    act(() => { fireEvent.keyDown(target, { key: k, ...init }) })

/** You: 10 + 6 = 16, dealer shows 9; the next cards are 2, 10, 9. */
function dealt() {
    const store = bettingStore(1000, '2', '10', '9', '6', '2', '10', '9')
    renderWithStore(<GameScreen username="tester" />, store)
    fireEvent.click(screen.getByRole('button', { name: /\$20/ }))
    advance(1500) // the deal
    return store
}

test('betting plays the chip sound; the deal waits, then offers the moves', () => {
    const store = dealt()
    expect(playSound).toHaveBeenCalledWith('chip')
    expect(store.getState().game.credits).toBe(980)
    // Cards are sliding in: the moves wait and the message doesn't give the cards away yet.
    expect(waiting()).toBe(true)
    expect(message()).toBe('You have posted $20.')
    advance(1100)
    expect(waiting()).toBe(false)
    expect(message()).toBe('Do your move!')
    expect(labels()).toEqual(['Hit', 'Stand', 'Surrender'])
})

test('keys are ignored while dealing, with a modifier, on repeat, while typing, on a focused button, or if not on offer', () => {
    const store = dealt()
    key('h') // still dealing
    advance(1100)
    key('h', { ctrlKey: true })
    key('h', { metaKey: true })
    key('h', { altKey: true })
    key('h', { repeat: true })
    const input = document.body.appendChild(document.createElement('input'))
    key('h', {}, input)
    input.remove()
    key('Enter', {}, buttons()[0]) // the button's own click handles Enter
    key('x') // no such action
    key('1') // bets aren't on offer mid-hand
    expect(store.getState().game.round.hands[0].cards).toHaveLength(2)
    expect(phase(store)).toBe(GamePhases.FirstUserAction)

    key('h')
    expect(store.getState().game.round.hands[0].cards).toHaveLength(3) // 18
})

test('Stand by key, the dealer plays by itself, and Enter starts the next hand', () => {
    const store = dealt()
    advance(1100)
    key('s')
    expect(phase(store)).toBe(GamePhases.BankerAction)
    advance(1500) // dealer 9 + 2 = 11
    advance(1500) // + 10 = 21
    advance(1500) // the result
    expect(phase(store)).toBe(GamePhases.GameEnded)
    advance(1100)
    expect(message()).toBe('You lost, try again!')
    key('Enter')
    expect(phase(store)).toBe(GamePhases.BettinStage)
    expect(message()).toBe('tester, make your bet')
})

test('after a hand, B rebets the same bet with a chip sound, and the button does the same for ×2', () => {
    const store = dealt()
    advance(1100)
    key('r') // surrender: $10 back, 990
    expect(phase(store)).toBe(GamePhases.GameEnded)
    expect(labels()).toEqual(['Start new hand', 'Rebet $20', 'Rebet ×2 $40'])
    ;(playSound as jest.Mock).mockClear()
    key('b')
    expect(phase(store)).toBe(GamePhases.InitialDraw)
    expect(store.getState().game.credits).toBe(970)
    expect(playSound).toHaveBeenCalledWith('chip')
})

test('Rebet ×2 by its button', () => {
    const store = dealt()
    advance(1100)
    key('r')
    fireEvent.click(screen.getByRole('button', { name: /Rebet ×2/ }))
    expect(store.getState().game.round.bet).toBe(40)
    expect(store.getState().game.credits).toBe(950)
})

test('clicking a move sends it to the game', () => {
    const store = dealt()
    advance(1100)
    fireEvent.click(screen.getByRole('button', { name: /Surrender/ }))
    expect(phase(store)).toBe(GamePhases.GameEnded)
    expect(store.getState().game.credits).toBe(990)
})

test('while a new shoe is being fetched, buttons and keys do nothing', () => {
    const store = bettingStore(1000)
    renderWithStore(<GameScreen username="tester" />, store)
    act(() => { store.dispatch(requestStarted()) })
    expect(buttons().every(b => b.disabled)).toBe(true)
    key('2')
    expect(phase(store)).toBe(GamePhases.BettinStage)
})

test('leaving the screen stops the shortcuts and the automatic steps', () => {
    const store = bettingStore(1000)
    const { unmount } = renderWithStore(<GameScreen username="tester" />, store)
    key('2') // bet $20: the deal is due in 1.5 s
    unmount()
    advance(5000)
    key('2')
    expect(phase(store)).toBe(GamePhases.InitialDraw) // not dealt while away
})

test('Hint shows the basic-strategy move for the decision it was asked for', () => {
    dealt() // 16 v 9: surrender
    advance(1100)
    const hint = () => screen.queryByRole('status')?.textContent
    expect(hint()).toBeUndefined()
    fireEvent.click(screen.getByRole('button', { name: /Hint/ }))
    expect(hint()).toBe('Basic strategy: Surrender')
    key('h') // 16 + 2 = 18: the hint was for the last decision
    advance(1100)
    expect(hint()).toBeUndefined()
    key('?')
    expect(hint()).toBe('Basic strategy: Stand')
})

test('? does nothing when there is no move to suggest', () => {
    const store = bettingStore(1000)
    renderWithStore(<GameScreen username="tester" />, store)
    key('?')
    expect(screen.queryByRole('status')).toBeNull()
    expect(screen.queryByRole('button', { name: /Hint/ })).toBeNull()
})

test('session stats update once the cards are face up, and can be reset', () => {
    const store = dealt()
    advance(1100)
    const stat = (label: string) => screen.getByText(label).nextElementSibling!.textContent
    expect(stat('Hands')).toBe('0')
    expect(stat('Win rate')).toBe('–')
    key('h') // 18
    advance(1100)
    key('h') // + 10: bust, settled at once, but the card is still turning over
    expect(store.getState().game.stats.hands).toBe(1)
    expect(stat('Hands')).toBe('0')
    advance(1100)
    expect(stat('Hands')).toBe('1')
    expect(stat('Losses')).toBe('1')
    expect(stat('Net')).toBe('−$20')
    fireEvent.click(screen.getByRole('button', { name: 'Reset stats' }))
    expect(stat('Hands')).toBe('0')
})

test('New game asks first, then starts again from the sign-in screen', () => {
    const store = dealt()
    advance(1100)
    const confirm = jest.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
    fireEvent.click(screen.getByRole('button', { name: 'New game', hidden: true }))
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('Start a new game?'))
    expect(store.getState().user.username).toBe('tester') // cancelled
    fireEvent.click(screen.getByRole('button', { name: 'New game', hidden: true }))
    expect(store.getState().user.username).toBeNull()
    expect(store.getState().game.credits).toBe(1000)
    expect(phase(store)).toBe(GamePhases.PreGame)
    confirm.mockRestore()
})
