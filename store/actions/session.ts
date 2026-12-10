/** Events for the whole session, handled by both slices. */
import { createAction } from '@reduxjs/toolkit'
import type { SavedGame } from '../persistence'

/** The saved game was checked when the app started: the game to resume, or null to start fresh. */
const sessionRestored = createAction<SavedGame | null>('session/restored')

/** The player starts again from the sign-in screen: name, credit, hand and stats are all reset. */
const sessionEnded = createAction('session/ended')

export { sessionRestored, sessionEnded }
