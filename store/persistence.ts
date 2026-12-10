/**
 * Keeps the player's progress across reloads: the name, the game (credit,
 * shoe, the hand in play) and the session stats are saved to localStorage
 * after every change, and restored when the app starts in the browser.
 *
 * A save is versioned and checked before it is used: storage can be edited
 * by hand or left over from an older version, and a save that doesn't look
 * exactly right is ignored, so the game starts fresh. If storage is
 * unavailable (blocked, private mode) the game simply isn't saved.
 */
import type { GameState, Round } from '../game/engine'
import type { SessionStats } from '../game/stats'
import { GamePhases } from '../game/phases'
import { emptyStats } from '../game/stats'
import { getBasicValue } from '../utils/functions'

const SAVE_KEY = 'blackjack-save'
/** Bump when the saved shape changes: older saves are then ignored. */
const SAVE_VERSION = 1

interface SavedGame {
    version: typeof SAVE_VERSION,
    username: string,
    game: GameState,
    stats: SessionStats,
}

/* Checks for each part of a save. */

type Check = (value: unknown) => boolean

const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value)
const isString: Check = value => typeof value === 'string'
const isBoolean: Check = value => typeof value === 'boolean'
const isCount: Check = value => Number.isSafeInteger(value) && (value as number) >= 0
const isAmount: Check = value => typeof value === 'number' && Number.isFinite(value) && value >= 0
const orNull = (check: Check): Check => value => value === null || check(value)
const listOf = (check: Check): Check => value => Array.isArray(value) && value.every(check)

/** An object with exactly these fields, each passing its check. */
const shape = (fields: Record<string, Check>): Check => value =>
    isObject(value)
    && Object.keys(value).length === Object.keys(fields).length
    && Object.entries(fields).every(([key, check]) => key in value && check(value[key]))

const isCardValue: Check = value => {
    if (typeof value !== 'string') return false
    try {
        getBasicValue(value)
        return true
    } catch {
        return false
    }
}

const isCard = shape({ code: isString, value: isCardValue, suit: isString, image: isString })
const isScore: Check = value => value === null || value === 'blackjack' || value === 'busted' || isCount(value)
const isWinner: Check = value => value === null || value === 'player' || value === 'banker' || value === 'tie'
const isPhase: Check = value => Object.values(GamePhases).includes(value as GamePhases)

const isPlayerHand = shape({
    cards: listOf(isCard), score: isScore, stake: isAmount, doubled: isBoolean, winner: isWinner, payout: orNull(isAmount),
})

const isRound: Check = value =>
    shape({
        phase: isPhase, bet: orNull(isAmount), hands: listOf(isPlayerHand), active: isCount,
        banker: listOf(isCard), bankerScore: isScore, surrendered: isBoolean, payout: orNull(isAmount),
    })(value)
    // At most two hands (one split), and the active one must exist once dealt.
    && (value as Round).hands.length <= 2
    && ((value as Round).hands.length === 0 || (value as Round).active < (value as Round).hands.length)

const isGameState = shape({ credits: isAmount, shoe: listOf(isCard), round: isRound })

const isStats = shape(Object.fromEntries(Object.keys(emptyStats()).map(key => [key, isCount])))
// Net and biggest win can be negative or zero; everything else counts up.
const isSessionStats: Check = value =>
    isObject(value) && isStats({ ...value, net: 0 }) && typeof value.net === 'number' && Number.isFinite(value.net)

const isSavedGame = shape({
    version: value => value === SAVE_VERSION,
    username: value => typeof value === 'string' && value.trim().length > 0 && value.length <= 24,
    game: isGameState,
    stats: isSessionStats,
})

/** The saved game, if there is one and it is valid; null otherwise (and on any storage error). */
function loadSavedGame(): SavedGame | null {
    try {
        const raw = window.localStorage.getItem(SAVE_KEY)
        if (raw === null) return null
        const saved: unknown = JSON.parse(raw)
        return isSavedGame(saved) ? saved as SavedGame : null
    } catch {
        return null
    }
}

/** Saves the game, or removes the save when nobody is signed in. Storage errors are ignored. */
function writeSavedGame(saved: SavedGame | null): void {
    try {
        if (saved) window.localStorage.setItem(SAVE_KEY, JSON.stringify(saved))
        else window.localStorage.removeItem(SAVE_KEY)
    } catch {
        // Storage unavailable or full: the game goes on, it just isn't saved.
    }
}

export { loadSavedGame, writeSavedGame, isSavedGame, SAVE_KEY, SAVE_VERSION }
export type { SavedGame }
