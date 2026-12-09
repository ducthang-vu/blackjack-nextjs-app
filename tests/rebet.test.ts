// Rebet and Rebet ×2: the next hand with the last bet (or twice it) in one click.
import { configureStore } from '@reduxjs/toolkit'
import userReducer from '../store/slices/userSlice'
import gameReducer, { gameEvent } from '../store/slices/gameSlice'
import { startHand } from '../store/actions/GameActions'
import { newDeckDraw } from '../services/deckService'
import { transition, rebetAmount, initialGameState, GameState, SHOE_SIZE } from '../game/engine'
import { gameView } from '../game/view'
import { GamePhases } from '../game/phases'
import { makeCards } from '../utils/functions'
import { run, dealt, shoeOf } from './helpers'

jest.mock('../services/deckService', () => ({
    ...jest.requireActual('../services/deckService'),
    newDeckDraw: jest.fn(),
}))
const mockedDraw = newDeckDraw as jest.Mock
beforeEach(() => mockedDraw.mockReset())

const { BettinStage, InitialDraw, GameEnded } = GamePhases
const labels = (state: GameState) => gameView(state, 'tester').actions.map(action => action.label)

/** A $20 hand lost to a surrender ($10 back), leaving `credits - 10`. */
const afterHand = (credits = 1000, bet = 20) =>
    run(dealt({ player: ['10', '6'], dealer: '10', credits, bet }), { type: 'surrender' })

describe('engine', () => {
    test('Rebet starts the next hand with the same bet placed', () => {
        const ended = afterHand()
        expect(ended.round.phase).toBe(GameEnded)
        const next = transition(ended, { type: 'startHand', rebet: 1 })
        expect(next.round.phase).toBe(InitialDraw)
        expect(next.round.bet).toBe(20)
        expect(next.credits).toBe(970)
    })

    test('Rebet ×2 places twice the last bet', () => {
        const next = transition(afterHand(), { type: 'startHand', rebet: 2 })
        expect(next.round.bet).toBe(40)
        expect(next.credits).toBe(950)
    })

    test('the last bet is the bet placed, not a doubled stake', () => {
        const doubled = run(dealt({ player: ['5', '6'], dealer: '9', next: ['10', '10', '10'] }), { type: 'doubleDown' },
            { type: 'dealerDraw' }, { type: 'endHand' })
        expect(doubled.round.hands[0].stake).toBe(40)
        expect(rebetAmount(doubled, 1)).toBe(20)
    })

    test('not before any bet, and not when the credit doesn\'t cover it', () => {
        const fresh = initialGameState(1000)
        expect(rebetAmount(fresh, 1)).toBeNull()
        const started = run(fresh, { type: 'startHand', shoe: shoeOf() })
        expect(started.round.phase).toBe(BettinStage)
        const poor = afterHand(50, 40) // 10 + 20 back = 30 left
        expect(poor.credits).toBe(30)
        expect(rebetAmount(poor, 1)).toBeNull()
        expect(transition(poor, { type: 'startHand', rebet: 1 })).toBe(poor)
    })

    test('a rebet with a new shoe places the bet on the new shoe', () => {
        const ended = afterHand()
        const shoe = makeCards(...Array(20).fill('2'), ...Array(200).fill('9'))
        const next = transition(ended, { type: 'startHand', shoe, rebet: 1 })
        expect(next.round.bet).toBe(20)
        expect(next.shoe).toHaveLength(200) // the new shoe, burned
    })
})

describe('view', () => {
    test('after a hand: Start new hand, Rebet and Rebet ×2 when affordable', () => {
        expect(labels(afterHand())).toEqual(['Start new hand', 'Rebet $20', 'Rebet ×2 $40'])
        expect(labels(afterHand(55, 30))).toEqual(['Start new hand', 'Rebet $30']) // 40 left: not 60
        expect(labels(afterHand(50, 40))).toEqual(['Start new hand']) // 30 left
    })

    test('no rebet before the first hand', () => {
        expect(labels(initialGameState(1000))).toEqual(['Start new hand'])
    })
})

describe('store', () => {
    const storeAfterHand = () => {
        const store = configureStore({ reducer: { user: userReducer, game: gameReducer } })
        store.dispatch(gameEvent({ type: 'newGame', credits: 1000 }))
        store.dispatch(gameEvent({ type: 'startHand', shoe: shoeOf('2', '10', '10', '6') }))
        store.dispatch(gameEvent({ type: 'bet', amount: 20 }))
        store.dispatch(gameEvent({ type: 'deal' }))
        store.dispatch(gameEvent({ type: 'surrender' }))
        return store
    }

    test('Rebet with enough cards left places the bet at once', async () => {
        const store = storeAfterHand()
        await store.dispatch(startHand(1))
        expect(mockedDraw).not.toHaveBeenCalled()
        expect(store.getState().game.round.phase).toBe(InitialDraw)
        expect(store.getState().game.credits).toBe(970)
    })

    test('Rebet with a low shoe fetches a new one, then places the bet', async () => {
        mockedDraw.mockResolvedValue({ success: true, deck_id: 'x', remaining: 0, cards: makeCards(...Array(SHOE_SIZE).fill('3')) })
        const store = configureStore({ reducer: { user: userReducer, game: gameReducer } })
        store.dispatch(gameEvent({ type: 'newGame', credits: 1000 }))
        // 39 cards after the burn: the deal takes 4, leaving 35, below the 40 that need a new shoe.
        store.dispatch(gameEvent({ type: 'startHand', shoe: makeCards(...Array(20).fill('2'), '2', '10', '10', '6', ...Array(35).fill('3')) }))
        store.dispatch(gameEvent({ type: 'bet', amount: 20 }))
        store.dispatch(gameEvent({ type: 'deal' }))
        store.dispatch(gameEvent({ type: 'surrender' }))
        expect(store.getState().game.round.phase).toBe(GameEnded)
        expect(store.getState().game.credits).toBe(990)

        await store.dispatch(startHand(2))
        expect(mockedDraw).toHaveBeenCalledTimes(1)
        expect(store.getState().game.round.bet).toBe(40)
        expect(store.getState().game.credits).toBe(950)
    })

    test('an unaffordable rebet does nothing, and fetches nothing', async () => {
        const store = storeAfterHand()
        store.dispatch(gameEvent({ type: 'newGame', credits: 15 }))
        await store.dispatch(startHand(1)) // no last bet after a new game
        expect(store.getState().game.round.phase).toBe(GamePhases.PreGame)
        expect(mockedDraw).not.toHaveBeenCalled()
    })
})
