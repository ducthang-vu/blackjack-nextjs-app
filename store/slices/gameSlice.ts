/**
 * Holds the game in the store. All the rules are in the game's state machine
 * (game/engine.ts); this slice only applies game events through `transition`,
 * records each round in the session stats once it has been settled, and tracks
 * whether a new shoe is being fetched.
 */
import { createAction, UnknownAction } from '@reduxjs/toolkit'
import { GameState, GameEvent, initialGameState, transition } from '../../game/engine'
import { GamePhases } from '../../game/phases'
import { SessionStats, emptyStats, recordRound } from '../../game/stats'

interface GameSliceState extends GameState {
    /** True while a new shoe is being fetched; player actions are ignored meanwhile. */
    pending: boolean,
    stats: SessionStats,
}

/** Something happened in the game; the state machine decides what it changes. */
const gameEvent = createAction<GameEvent>('game/event')
const requestStarted = createAction('game/requestStarted')
const requestFinished = createAction('game/requestFinished')
const statsReset = createAction('game/statsReset')

const initialState: GameSliceState = { ...initialGameState(), pending: false, stats: emptyStats() }

const settled = (before: GameState, after: GameState): boolean =>
    after.round.phase === GamePhases.GameEnded && before.round.phase !== GamePhases.GameEnded

function gameReducer(state: GameSliceState = initialState, action: UnknownAction): GameSliceState {
    if (gameEvent.match(action)) {
        const next = transition(state, action.payload)
        return settled(state, next) ? { ...next, stats: recordRound(state.stats, next.round) } : next
    }
    if (requestStarted.match(action)) return { ...state, pending: true }
    if (requestFinished.match(action)) return { ...state, pending: false }
    if (statsReset.match(action)) return { ...state, stats: emptyStats() }
    return state
}

export type { GameSliceState }
export { gameEvent, requestStarted, requestFinished, statsReset }
export default gameReducer
