/**
 * Basic strategy for this game's house rules: the move that loses least in the
 * long run for the player's cards against the dealer's up card. Pure; it only
 * suggests, the player decides.
 *
 * The house rules it is worked out for (see the Rules page):
 * - the dealer stands on all 17s and has no hole card, but a dealer blackjack
 *   only takes the original bet (doubles and split bets come back), so moves
 *   are chosen as if the dealer had no blackjack, like the usual US chart;
 * - double down on 10 or 11 only, also after a split; no soft doubles;
 * - split once, split aces get one card each;
 * - surrender on the first two cards, before the dealer draws, and you get half
 *   back even if the dealer then gets blackjack: that is early surrender, so it
 *   is worth it more often than the usual late surrender (e.g. hard 5–7 and
 *   12–17 against an ace).
 *
 * The tables come from an exact expected-value calculation for these rules
 * (infinite deck). They match the standard 6-deck chart for these rules, except
 * that with doubling only on 10 or 11, hands the usual chart doubles (9, soft
 * 13–18) hit or stand instead, and 4,4 is split against a 6 only (splitting
 * against a 5 is a near tie).
 */
import { GamePhases } from './phases'
import { GameState, canTransition, activeHand } from './engine'
import { getBasicValue, cardsSum, isSoft } from '../utils/functions'

type Move = 'hit' | 'stand' | 'doubleDown' | 'split' | 'surrender'

/**
 * A table entry: H hit, S stand, D double (else hit), R surrender (else the
 * move after it). One entry per dealer up card: 2, 3, 4, 5, 6, 7, 8, 9, 10, A.
 */
type Entry = 'H' | 'S' | 'D' | 'RH' | 'RS'

const row = (spec: string): Entry[] => spec.split(' ') as Entry[]

/** Hard totals (no ace counted as 11). Below 5 is the same as 5 except against an ace. */
const HARD: Record<number, Entry[]> = {
    4: row('H H H H H H H H H H'),
    5: row('H H H H H H H H H RH'),
    6: row('H H H H H H H H H RH'),
    7: row('H H H H H H H H H RH'),
    8: row('H H H H H H H H H H'),
    9: row('H H H H H H H H H H'),
    10: row('D D D D D D D D H H'),
    11: row('D D D D D D D D D H'),
    12: row('H H S S S H H H H RH'),
    13: row('S S S S S H H H H RH'),
    14: row('S S S S S H H H RH RH'),
    15: row('S S S S S H H H RH RH'),
    16: row('S S S S S H H RH RH RH'),
    17: row('S S S S S S S S S RS'),
}

/** Soft totals (an ace counted as 11); 19 and up always stand. */
const SOFT: Record<number, Entry[]> = {
    12: row('H H H H H H H H H H'),
    13: row('H H H H H H H H H H'),
    14: row('H H H H H H H H H H'),
    15: row('H H H H H H H H H H'),
    16: row('H H H H H H H H H H'),
    17: row('H H H H H H H H H H'),
    18: row('S S S S S S S H H H'),
}

/**
 * Pairs, by card value: P split, R surrender, - play the total.
 * 5,5 and 10,10 are never split.
 */
const PAIRS: Record<number, string[]> = {
    2: 'P P P P P P - - - -'.split(' '),
    3: 'P P P P P P - - - -'.split(' '),
    4: '- - - - P - - - - -'.split(' '),
    5: '- - - - - - - - - -'.split(' '),
    6: 'P P P P P - - - - -'.split(' '),
    7: 'P P P P P P - - - -'.split(' '),
    8: 'P P P P P P P P R R'.split(' '),
    9: 'P P P P P - P P - -'.split(' '),
    10: '- - - - - - - - - -'.split(' '),
    11: 'P P P P P P P P P P'.split(' '),
}

/** The table entry for a total: from the soft or hard table, standing on anything higher. */
function totalEntry(total: number, soft: boolean, column: number): Entry {
    const table = soft ? SOFT : HARD
    if (total > (soft ? 18 : 17)) return 'S'
    return table[Math.max(total, soft ? 12 : 4)][column]
}

/**
 * The basic-strategy move for the hand being played, among the moves on offer
 * now; null when it isn't the player's turn.
 */
function recommendedMove(state: GameState): Move | null {
    const round = state.round
    if (![GamePhases.FirstUserAction, GamePhases.UserAction].includes(round.phase)) return null
    const can = (move: Move) => canTransition(state, { type: move })
    const hand = activeHand(round)
    const column = getBasicValue(round.banker[0].value) - 2

    const [first, second] = hand.cards
    if (hand.cards.length === 2 && getBasicValue(first.value) === getBasicValue(second.value) && can('split')) {
        const pair = PAIRS[getBasicValue(first.value)][column]
        // Surrender is always on offer while a pair can still be split.
        if (pair === 'R') return 'surrender'
        if (pair === 'P') return 'split'
    }

    const entry = totalEntry(cardsSum(hand.cards), isSoft(hand.cards), column)
    if (entry === 'D') return can('doubleDown') ? 'doubleDown' : 'hit'
    if (entry === 'RH' || entry === 'RS') {
        if (can('surrender')) return 'surrender'
        return entry === 'RH' ? 'hit' : 'stand'
    }
    return entry === 'H' ? 'hit' : 'stand'
}

const MOVE_LABELS: Record<Move, string> = {
    hit: 'Hit',
    stand: 'Stand',
    doubleDown: 'Double Down',
    split: 'Split',
    surrender: 'Surrender',
}

export { recommendedMove, MOVE_LABELS, HARD, SOFT, PAIRS }
export type { Move }
