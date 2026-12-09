/**
 * Keyboard shortcuts for the game's actions. Pure: which key belongs to which
 * action, and which of the actions on offer a key press means.
 */
import type { GameEvent } from '../game/engine'
import type { GameAction } from '../game/view'
import { BET_OPTIONS } from './betting'

/**
 * The key for an action, as shown on its button: H/S/D/P/R for the moves,
 * 1–5 for the bets (by bet size, so a key always means the same bet),
 * Enter for starting a hand or starting over, and B / X for Rebet / Rebet ×2.
 */
function shortcutFor(event: GameEvent): string | null {
    switch (event.type) {
        case 'hit': return 'H'
        case 'stand': return 'S'
        case 'doubleDown': return 'D'
        case 'split': return 'P'
        case 'surrender': return 'R'
        case 'bet': {
            const index = BET_OPTIONS.indexOf(event.amount)
            return index >= 0 && index < 9 ? String(index + 1) : null
        }
        case 'startHand':
            return event.rebet === 2 ? 'X' : event.rebet === 1 ? 'B' : 'Enter'
        case 'newGame':
            return 'Enter'
        default:
            return null
    }
}

/** The action on offer that a key press (KeyboardEvent.key) means, if any. */
function actionForKey(key: string, actions: GameAction[]): GameAction | undefined {
    const pressed = key.length === 1 ? key.toUpperCase() : key
    return actions.find(action => shortcutFor(action.event) === pressed)
}

export { shortcutFor, actionForKey }
