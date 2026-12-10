/** @jest-environment jsdom */
import { configureStore } from '@reduxjs/toolkit'
import userReducer, { setUser } from '../store/slices/userSlice'
import gameReducer, { gameEvent, requestStarted } from '../store/slices/gameSlice'
import { sessionRestored, sessionEnded } from '../store/actions/session'
import { loadSavedGame, writeSavedGame, isSavedGame, SAVE_KEY, SavedGame } from '../store/persistence'
import { persistStore, snapshot } from '../store/persistStore'
import { initialGameState } from '../game/engine'
import { emptyStats } from '../game/stats'
import { GamePhases } from '../game/phases'
import { dealt, run } from './helpers'

const makeStore = () => configureStore({ reducer: { user: userReducer, game: gameReducer } })

/** A save in the middle of a split hand, with some stats. */
function aSave(): SavedGame {
    const state = run(dealt({ player: ['8', '8'], dealer: '6', next: ['3'] }), { type: 'split' })
    return {
        version: 1,
        username: 'Thang',
        game: { credits: state.credits, shoe: state.shoe, round: state.round },
        stats: { ...emptyStats(), hands: 3, wins: 1, losses: 2, net: -20, biggestWin: 20, bestStreak: 1 },
    }
}

const stored = () => JSON.parse(localStorage.getItem(SAVE_KEY)!)

beforeEach(() => localStorage.clear())
afterEach(() => jest.restoreAllMocks())

describe('checking a save', () => {
    test('a real save is accepted, also between hands and before the first hand', () => {
        expect(isSavedGame(aSave())).toBe(true)
        const ended = run(dealt({ player: ['10', '9'], dealer: '6', next: ['10', '2'] }), { type: 'stand' }, { type: 'dealerDraw' }, { type: 'dealerDraw' }, { type: 'endHand' })
        expect(isSavedGame({ ...aSave(), game: { credits: ended.credits, shoe: ended.shoe, round: ended.round } })).toBe(true)
        expect(isSavedGame({ ...aSave(), game: initialGameState(1000) })).toBe(true)
    })

    const broken: [string, (save: any) => void][] = [
        ['an old version', save => { save.version = 0 }],
        ['no name', save => { save.username = '  ' }],
        ['a name that is too long', save => { save.username = 'x'.repeat(25) }],
        ['negative credit', save => { save.game.credits = -1 }],
        ['credit that is not a number', save => { save.game.credits = '1000' }],
        ['infinite credit', save => { save.game.credits = Infinity }],
        ['an unknown phase', save => { save.game.round.phase = 'Cheating' }],
        ['a card with a bad value', save => { save.game.shoe[0].value = 'JOKER' }],
        ['a card value that is not text', save => { save.game.shoe[0].value = 7 }],
        ['a card with an extra field', save => { save.game.shoe[0].extra = 1 }],
        ['a card missing a field', save => { delete save.game.shoe[0].suit }],
        ['a bad score', save => { save.game.round.hands[0].score = 'lots' }],
        ['a bad winner', save => { save.game.round.hands[0].winner = 'me' }],
        ['three hands', save => { save.game.round.hands.push(save.game.round.hands[0]) }],
        ['an active hand that does not exist', save => { save.game.round.active = 2 }],
        ['a fractional hand count', save => { save.stats.hands = 1.5 }],
        ['a net that is not a number', save => { save.stats.net = null }],
        ['stats missing a field', save => { delete save.stats.streak }],
        ['the shoe as an object', save => { save.game.shoe = {} }],
        ['the game as a list', save => { save.game = [] }],
        ['an extra field', save => { save.cheat = true }],
    ]
    test.each(broken)('rejects %s', (_, breakIt) => {
        const save: any = JSON.parse(JSON.stringify(aSave())) // a plain copy: the game state itself is frozen
        breakIt(save)
        expect(isSavedGame(save)).toBe(false)
    })

    test('rejects things that are not saves at all', () => {
        for (const value of [null, 42, 'save', [], {}]) expect(isSavedGame(value)).toBe(false)
    })
})

describe('reading and writing', () => {
    test('round trip; nothing saved yet reads as null', () => {
        expect(loadSavedGame()).toBeNull()
        writeSavedGame(aSave())
        expect(loadSavedGame()).toEqual(aSave())
        writeSavedGame(null)
        expect(localStorage.getItem(SAVE_KEY)).toBeNull()
    })

    test('a corrupt or invalid save reads as null', () => {
        localStorage.setItem(SAVE_KEY, '{not json')
        expect(loadSavedGame()).toBeNull()
        localStorage.setItem(SAVE_KEY, JSON.stringify({ ...aSave(), version: 99 }))
        expect(loadSavedGame()).toBeNull()
    })

    test('blocked storage: nothing is read, and writing does not throw', () => {
        jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked') })
        jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })
        expect(loadSavedGame()).toBeNull()
        expect(() => writeSavedGame(aSave())).not.toThrow()
    })
})

describe('the store', () => {
    test('restoring a save resumes the player, the hand and the stats; a fetch under way is dropped', () => {
        const store = makeStore()
        store.dispatch(requestStarted())
        store.dispatch(sessionRestored(aSave()))
        const { user, game } = store.getState()
        expect(user).toEqual({ username: 'Thang', ready: true })
        expect(game.round).toEqual(aSave().game.round)
        expect(game.credits).toBe(aSave().game.credits)
        expect(game.stats.hands).toBe(3)
        expect(game.pending).toBe(false)
    })

    test('nothing to restore: ready, and the game is untouched', () => {
        const store = makeStore()
        const before = store.getState().game
        store.dispatch(sessionRestored(null))
        expect(store.getState().user).toEqual({ username: null, ready: true })
        expect(store.getState().game).toBe(before)
    })

    test('a new game resets the player, credit, hand and stats', () => {
        const store = makeStore()
        store.dispatch(sessionRestored(aSave()))
        store.dispatch(sessionEnded())
        expect(store.getState().user).toEqual({ username: null, ready: true })
        expect(store.getState().game).toEqual({ ...initialGameState(), pending: false, stats: emptyStats() })
    })
})

describe('persistStore', () => {
    test('restores the saved game, then saves every change without the pending flag', () => {
        writeSavedGame(aSave())
        const store = makeStore()
        const setItem = jest.spyOn(Storage.prototype, 'setItem')
        const stop = persistStore(store)
        expect(store.getState().user.username).toBe('Thang')
        expect(setItem).not.toHaveBeenCalled() // restoring doesn't write

        store.dispatch(gameEvent({ type: 'stand' })) // hand 1 stands, hand 2 gets its card
        expect(stored().game.round.active).toBe(1)
        expect(stored()).not.toHaveProperty('game.pending')
        expect(stored()).toEqual(snapshot(store.getState()))

        setItem.mockClear()
        store.dispatch(gameEvent({ type: 'bet', amount: 10 })) // not allowed now: nothing changes
        expect(setItem).not.toHaveBeenCalled()

        store.dispatch(sessionEnded())
        expect(localStorage.getItem(SAVE_KEY)).toBeNull()

        stop()
        store.dispatch(setUser('Ana'))
        expect(localStorage.getItem(SAVE_KEY)).toBeNull() // no longer saving
    })

    test('with no save, a new player is saved once they sign in', () => {
        const store = makeStore()
        persistStore(store)
        expect(store.getState().user).toEqual({ username: null, ready: true })
        store.dispatch(setUser('Ana'))
        store.dispatch(gameEvent({ type: 'newGame', credits: 1000 }))
        expect(stored()).toMatchObject({ version: 1, username: 'Ana', game: { credits: 1000, round: { phase: GamePhases.PreGame } } })
    })
})
