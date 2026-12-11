/**
 * Keyboard shortcuts for the game's actions. Pure: which key belongs to which
 * action, and which of the actions on offer a key press means.
 */
import type { GameEvent } from '../game/engine'
import type { GameAction } from '../game/view'
import { CHIP_VALUES } from './betting'

/**
 * The key for an action, as shown on its button: H/S/D/P/R for the moves,
 * Enter for dealing or starting over, and B / X for Rebet / Rebet ×2.
 * The chips have keys too (chipKey), and Backspace takes them back.
 */
function shortcutFor(event: GameEvent): string | null {
    switch (event.type) {
        case 'hit': return 'H'
        case 'stand': return 'S'
        case 'doubleDown': return 'D'
        case 'split': return 'P'
        case 'surrender': return 'R'
        case 'bet':
            return 'Enter'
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

/** The key for a chip: 1 for the smallest, 2 for the next, and so on. */
const chipKey = (value: number): string => String(CHIP_VALUES.indexOf(value) + 1)

/** The chip a key press means, if any. */
const chipForKey = (key: string): number | undefined => CHIP_VALUES.find(value => chipKey(value) === key)

export { shortcutFor, actionForKey, chipKey, chipForKey }
