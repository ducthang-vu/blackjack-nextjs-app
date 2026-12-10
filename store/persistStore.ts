/**
 * Connects the store to the saved game (store/persistence.ts): restores it
 * once, then saves after every change to the player or the game.
 */
import type { RootState } from './store'
import type { Store } from '@reduxjs/toolkit'
import { loadSavedGame, writeSavedGame, SavedGame, SAVE_VERSION } from './persistence'
import { sessionRestored } from './actions/session'

/** What is saved: nothing without a player; never the `pending` flag. */
function snapshot({ user, game }: RootState): SavedGame | null {
    if (!user.username) return null
    const { credits, shoe, round, stats } = game
    return { version: SAVE_VERSION, username: user.username, game: { credits, shoe, round }, stats }
}

/** Restores the saved game into `store`, then keeps it saved. Returns a function that stops saving. */
function persistStore(store: Store<RootState>): () => void {
    store.dispatch(sessionRestored(loadSavedGame()))
    let { user, game } = store.getState()
    return store.subscribe(() => {
        const state = store.getState()
        if (state.user === user && state.game === game) return
        ({ user, game } = state)
        writeSavedGame(snapshot(state))
    })
}

export { persistStore, snapshot }
