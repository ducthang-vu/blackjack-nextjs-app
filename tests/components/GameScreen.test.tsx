/** @jest-environment jsdom */
import React from 'react'
import { screen, fireEvent, act } from '@testing-library/react'
import GameScreen from '../../components/GameScreen'
import { requestStarted } from '../../store/slices/gameSlice'
import { GamePhases } from '../../game/phases'
import { playSound } from '../../utils/sound'
import { renderWithStore, bettingStore, removeMatchMedia, mockReducedMotion, makeStore, Store } from '../dom'
import { setUser } from '../../store/slices/userSlice'
import { gameEvent } from '../../store/slices/gameSlice'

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
const chip = (value: number) => screen.getByRole('button', { name: `Bet $${value}` }) as HTMLButtonElement
const credit = () => document.querySelectorAll('.stat dd')[1].textContent
const onCircle = () => screen.getByRole('group', { name: 'Bet on the table' }).querySelector('.amount')!.textContent

/** You: 10 + 6 = 16, dealer shows 9; the next cards are 2, 10, 9. Bets two $10 chips. */
function dealt() {
    const store = bettingStore(1000, '2', '10', '9', '6', '2', '10', '9')
    renderWithStore(<GameScreen username="tester" />, store)
    fireEvent.click(chip(10))
    fireEvent.click(chip(10))
    fireEvent.click(screen.getByRole('button', { name: /Deal \$20/ }))
    advance(1500) // the deal
    return store
}

test('chips go on the circle with a chip sound, come off the credit shown, and Deal bets them', () => {
    const store = bettingStore(1000)
    renderWithStore(<GameScreen username="tester" />, store)
    expect(onCircle()).toBe('Place your bet')
    expect(labels()).toEqual([])
    fireEvent.click(chip(50))
    fireEvent.click(chip(10))
    expect(playSound).toHaveBeenCalledWith('chip')
    expect(onCircle()).toBe('$60')
    expect(credit()).toBe('$940')
    expect(message()).toBe('Your bet: $60. Add chips, or deal.')
    expect(store.getState().game.credits).toBe(1000) // not staked until the deal
    expect(labels()).toEqual(['Deal $60'])
    fireEvent.click(screen.getByRole('button', { name: /Deal \$60/ }))
    expect(store.getState().game.round.bet).toBe(60)
    expect(store.getState().game.credits).toBe(940)
    expect(phase(store)).toBe(GamePhases.InitialDraw)
})

test('the chips can be taken back before the deal, with the × or Backspace', () => {
    renderWithStore(<GameScreen username="tester" />, bettingStore(1000))
    fireEvent.click(chip(100))
    fireEvent.click(screen.getByRole('button', { name: 'Take back your chips' }))
    expect(onCircle()).toBe('Place your bet')
    expect(credit()).toBe('$1,000')
    key('3')
    key('1')
    expect(onCircle()).toBe('$110')
    key('Backspace')
    expect(onCircle()).toBe('Place your bet')
    key('Backspace') // nothing to take back
    expect(screen.queryByRole('button', { name: 'Take back your chips' })).toBeNull()
})

test('only chips the player has can be bet: none of a value, or not enough credit', () => {
    const store = bettingStore(60) // one $50 and one $10
    renderWithStore(<GameScreen username="tester" />, store)
    expect([10, 50, 100, 500].map(value => chip(value).disabled)).toEqual([false, false, true, true])
    key('3') // no $100 chip
    fireEvent.click(chip(50))
    fireEvent.click(chip(50)) // only one
    key('2')
    expect(onCircle()).toBe('$50')
    fireEvent.click(chip(10))
    expect(chip(10).disabled).toBe(true) // all in
    expect(labels()).toEqual(['Deal $60'])
})

test('between hands, chips start the next hand when dealt', async () => {
    const store = makeStore()
    store.dispatch(setUser('tester'))
    store.dispatch(gameEvent({ type: 'newGame', credits: 1000 }))
    renderWithStore(<GameScreen username="tester" />, store)
    expect(message()).toBe('Welcome tester. Click your chips to place a bet.')
    key('2')
    expect(phase(store)).toBe(GamePhases.PreGame)
    await act(async () => { key('Enter') }) // a first hand needs a shoe
    expect(phase(store)).toBe(GamePhases.InitialDraw)
    expect(store.getState().game.round.bet).toBe(50)
})

test('a chip slides from its stack to the circle, unless motion is reduced', () => {
    const animate = jest.fn()
    HTMLElement.prototype.animate = animate
    try {
        renderWithStore(<GameScreen username="tester" />, bettingStore(1000))
        fireEvent.click(chip(50))
        expect(animate).toHaveBeenCalledTimes(1)
        expect(animate.mock.calls[0][0][1]).toEqual({ transform: 'translate(0, 0)' })
        key('1') // by key: from the player's chips
        expect(animate).toHaveBeenCalledTimes(2)
        mockReducedMotion(true)
        fireEvent.click(chip(10))
        expect(animate).toHaveBeenCalledTimes(2)
    } finally {
        delete (HTMLElement.prototype as { animate?: unknown }).animate
    }
})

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
    key('1') // chips aren't on offer mid-hand
    key('Backspace')
    expect(store.getState().game.round.hands[0].cards).toHaveLength(2)
    expect(phase(store)).toBe(GamePhases.FirstUserAction)

    key('h')
    expect(store.getState().game.round.hands[0].cards).toHaveLength(3) // 18
})

test('Stand by key, the dealer plays by itself, and chips with Enter deal the next hand', async () => {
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
    key('Enter') // no chips down: nothing to deal
    expect(phase(store)).toBe(GamePhases.GameEnded)
    key('1')
    expect(message()).toBe('Your bet: $10. Add chips, or deal.')
    await act(async () => { key('Enter') })
    expect(phase(store)).toBe(GamePhases.InitialDraw)
    expect(store.getState().game.round.bet).toBe(10)
})

test('after a hand, B rebets the same bet with a chip sound, and the button does the same for ×2', () => {
    const store = dealt()
    advance(1100)
    key('r') // surrender: $10 back, 990
    expect(phase(store)).toBe(GamePhases.GameEnded)
    expect(labels()).toEqual(['Rebet $20', 'Rebet ×2 $40'])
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

test('while a new shoe is being fetched, chips, buttons and keys do nothing', () => {
    const store = bettingStore(1000)
    renderWithStore(<GameScreen username="tester" />, store)
    key('1')
    act(() => { store.dispatch(requestStarted()) })
    expect(chip(10).disabled).toBe(true)
    expect(buttons().every(b => b.disabled)).toBe(true)
    key('2')
    key('Enter')
    expect(onCircle()).toBe('$10')
    expect(phase(store)).toBe(GamePhases.BettinStage)
})

test('leaving the screen stops the shortcuts and the automatic steps', () => {
    const store = bettingStore(1000)
    const { unmount } = renderWithStore(<GameScreen username="tester" />, store)
    key('1')
    key('Enter') // bet $10: the deal is due in 1.5 s
    unmount()
    advance(5000)
    key('1')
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
