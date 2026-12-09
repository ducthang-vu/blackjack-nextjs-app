// Helpers for component tests (jsdom). Not a test file itself.
import React from 'react'
import { render } from '@testing-library/react'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import userReducer, { setUser } from '../store/slices/userSlice'
import gameReducer, { gameEvent } from '../store/slices/gameSlice'
import { shoeOf } from './helpers'

const makeStore = () => configureStore({ reducer: { user: userReducer, game: gameReducer } })
type Store = ReturnType<typeof makeStore>

/** Renders `ui` with a Redux store (a fresh one unless given). */
function renderWithStore(ui: React.ReactElement, store: Store = makeStore()) {
    return { store, ...render(<Provider store={store}>{ui}</Provider>) }
}

/** A signed-in player at the betting stage, dealing from a shoe that starts with `values` (after the burn). */
function bettingStore(credits = 1000, ...values: string[]) {
    const store = makeStore()
    store.dispatch(setUser('tester'))
    store.dispatch(gameEvent({ type: 'newGame', credits }))
    store.dispatch(gameEvent({ type: 'startHand', shoe: shoeOf(...values) }))
    return store
}

/** A controllable `window.matchMedia` for `prefers-reduced-motion`. */
function mockReducedMotion(matches: boolean) {
    const listeners = new Set<() => void>()
    const query = {
        matches,
        addEventListener: (_: string, listener: () => void) => listeners.add(listener),
        removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
    }
    window.matchMedia = jest.fn(() => query) as unknown as typeof window.matchMedia
    return {
        set(value: boolean) {
            query.matches = value
            listeners.forEach(listener => listener())
        },
        listeners,
    }
}

function removeMatchMedia() {
    delete (window as { matchMedia?: unknown }).matchMedia
}

export { makeStore, renderWithStore, bettingStore, mockReducedMotion, removeMatchMedia }
export type { Store }
