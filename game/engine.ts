/**
 * The blackjack game as a pure state machine: `transition(state, event)` takes
 * the current state and something that happened, and returns the next state.
 * Every rule lives here (what is allowed when, betting and credit, dealing,
 * splitting, the dealer, settlement), with no dependency on Redux or React.
 *
 * An event that isn't allowed in the current state is ignored: `transition`
 * returns the very same state object, so callers can tell nothing happened.
 */
import { produce, Draft } from 'immer'
import type { card as cardInterface } from '../utils/interfaces'
import { getBasicValue, getScore, evaluateResult } from '../utils/functions'
import { computePayout } from '../utils/payout'
import { STARTING_CREDITS, MIN_BET, canAfford, isValidBet } from '../utils/betting'
import { GamePhases } from './phases'

const { PreGame, BettinStage, InitialDraw, FirstUserAction, UserAction,
        BankerAction, Endgame, GameEnded } = GamePhases

/** Decks in the shoe. */
const SHOE_DECKS = 6
const SHOE_SIZE = 52 * SHOE_DECKS
/** Cards discarded from the top of every new shoe. */
const BURN_CARDS = 20
/** Below this many cards left, a hand can't start without a new shoe. */
const RESHUFFLE_THRESHOLD = 40

type Score = string | number | null

/** Rebet the last bet (1) or twice it (2). */
type Rebet = 1 | 2

/** One of the player's hands: the only one, or one of the two after a split. */
interface PlayerHand {
    cards: cardInterface[],
    score: Score,
    /** Credits staked on this hand: the bet, or twice the bet after a double. */
    stake: number,
    doubled: boolean,
    /** Once the round ends: who won this hand, and the credits returned for it. */
    winner: string | null,
    payout: number | null,
}

/** A round: the bet, the player's hand(s), the dealer's cards and where play is. */
interface Round {
    phase: GamePhases,
    /** The bet placed before the deal; a split hand stakes the same again. */
    bet: number | null,
    /** The player's hands: one, or two after a split. */
    hands: PlayerHand[],
    /** Which of the player's hands is being played. */
    active: number,
    banker: cardInterface[],
    bankerScore: Score,
    surrendered: boolean,
    /** Total credits returned to the player; null until the round ends. */
    payout: number | null,
}

interface GameState {
    credits: number,
    /** Cards still to be dealt, in order. */
    shoe: cardInterface[],
    round: Round,
}

type GameEvent =
    /** A new game: credit reset, no hand in play. */
    | { type: 'newGame', credits: number }
    /**
     * Start a hand; `shoe` (shuffled, unburned) replaces a low shoe. With
     * `rebet`, the last round's bet (1) or twice it (2) is placed at once; with
     * `bet`, that amount is.
     */
    | { type: 'startHand', shoe?: cardInterface[], rebet?: Rebet, bet?: number }
    | { type: 'bet', amount: number }
    | { type: 'deal' }
    | { type: 'hit' }
    | { type: 'stand' }
    | { type: 'doubleDown' }
    | { type: 'split' }
    | { type: 'surrender' }
    | { type: 'dealerDraw' }
    | { type: 'endHand' }

const emptyRound = (phase: GamePhases): Round => ({
    phase,
    bet: null,
    hands: [],
    active: 0,
    banker: [],
    bankerScore: null,
    surrendered: false,
    payout: null,
})

const newPlayerHand = (cards: cardInterface[], stake: number): PlayerHand =>
    ({ cards, score: null, stake, doubled: false, winner: null, payout: null })

const initialGameState = (credits: number = STARTING_CREDITS): GameState => ({
    credits,
    shoe: [],
    round: emptyRound(PreGame),
})

const isShoeLow = (state: GameState): boolean => state.shoe.length < RESHUFFLE_THRESHOLD

/** A hand can start between hands; it needs a new shoe first if the current one is low. */
const canStartHand = (state: GameState): boolean => 'startHand' in MACHINE[state.round.phase]
const needsNewShoe = (state: GameState): boolean => canStartHand(state) && isShoeLow(state)

/** The bet a rebet would place: the last round's bet times `rebet`, or null if there's none or it's unaffordable. */
const rebetAmount = (state: GameState, rebet: Rebet): number | null => {
    const amount = state.round.bet === null ? null : state.round.bet * rebet
    return isValidBet(state.credits, amount) ? amount : null
}

/** Whether the player can put chips down now: between hands or while betting, with at least the minimum bet. */
const canPlaceBets = (state: GameState): boolean =>
    (canStartHand(state) || state.round.phase === BettinStage) && state.credits >= MIN_BET

/** Whether the player split this round. */
const isSplit = (round: Round): boolean => round.hands.length > 1

/** The hand being played. */
const activeHand = (round: Round): PlayerHand => round.hands[round.active]

/** Phases the game plays by itself, and the event that moves each one on. */
const AUTOMATIC_EVENTS: Partial<Record<GamePhases, GameEvent>> = {
    [InitialDraw]: { type: 'deal' },
    [BankerAction]: { type: 'dealerDraw' },
    [Endgame]: { type: 'endHand' },
}
const isAutomaticPhase = (phase: GamePhases): boolean => phase in AUTOMATIC_EVENTS
const automaticEvent = (state: GameState): GameEvent | null => AUTOMATIC_EVENTS[state.round.phase] ?? null

/* Helpers that change a draft. */

const draw = (state: Draft<GameState>, count: number) => state.shoe.splice(0, count)

/** Scores a hand: after a split, two cards making 21 are 21, not a blackjack. */
const scoreHand = (round: Draft<Round>, hand: Draft<PlayerHand>) => {
    const score = getScore(hand.cards)
    hand.score = isSplit(round) && score === 'blackjack' ? 21 : score
}

/** Gives the hand one card and scores it. */
const dealTo = (state: Draft<GameState>, hand: Draft<PlayerHand>) => {
    hand.cards.push(...draw(state, 1))
    scoreHand(state.round, hand)
}

/** Ends the round and pays each hand. Every way a round ends goes through here, once. */
const settle = (state: Draft<GameState>) => {
    const round = state.round
    round.hands.forEach((hand, index) => {
        hand.winner = round.surrendered ? 'banker' : evaluateResult(hand.score, round.bankerScore)
        hand.payout = computePayout(hand, {
            bankerScore: round.bankerScore,
            surrendered: round.surrendered,
            // A dealer blackjack only takes the original bet, which the first hand carries.
            originalBet: index === 0 ? round.bet! : 0,
        })
    })
    round.payout = round.hands.reduce((sum, hand) => sum + hand.payout!, 0)
    round.phase = GameEnded
    state.credits += round.payout
}

/**
 * The active hand is done (stood, doubled, busted or made 21): play the next
 * hand, or after the last one let the dealer play, unless every hand is bust.
 */
const nextHand = (state: Draft<GameState>) => {
    const round = state.round
    if (round.active < round.hands.length - 1) {
        round.active += 1
        // A split hand gets its second card when its turn comes.
        dealTo(state, activeHand(round))
        if (activeHand(round).score === 21) nextHand(state)
        else round.phase = FirstUserAction
    } else if (round.hands.every(hand => hand.score === 'busted')) {
        settle(state)
    } else {
        round.phase = BankerAction
    }
}

/** After a Hit: a bust or 21 ends this hand, otherwise the player goes on. */
const afterHit = (state: Draft<GameState>) => {
    const score = activeHand(state.round).score
    if (score === 'busted' || score === 21) nextHand(state)
    else state.round.phase = UserAction
}

/* Transitions. Each runs only in the phases the machine below allows it in;
   one that finds its event not allowed (e.g. a bet the player can't afford)
   returns without changing anything. */

type EventType = GameEvent['type']
type Transition<K extends EventType> = (state: Draft<GameState>, event: Extract<GameEvent, { type: K }>) => void

const newGame: Transition<'newGame'> = (state, { credits }) => {
    state.credits = credits
    state.round = emptyRound(PreGame)
}

const startHand: Transition<'startHand'> = (state, { shoe, rebet, bet: chosen }) => {
    const amount = rebet ? rebetAmount(state, rebet) : chosen ?? null
    if ((rebet || chosen !== undefined) && !isValidBet(state.credits, amount)) return
    if (shoe) state.shoe = shoe.slice(BURN_CARDS)
    else if (isShoeLow(state)) return
    state.round = emptyRound(BettinStage)
    if (amount !== null) bet(state, { type: 'bet', amount })
}

const bet: Transition<'bet'> = (state, { amount }) => {
    if (!isValidBet(state.credits, amount)) return
    state.round.bet = amount
    state.credits -= amount
    state.round.phase = InitialDraw
}

const deal: Transition<'deal'> = state => {
    const round = state.round
    // The first card is burned, then player, dealer, player.
    const [, player1, dealer1, player2] = draw(state, 4)
    round.hands = [newPlayerHand([player1, player2], round.bet!)]
    round.banker = [dealer1]
    scoreHand(round, round.hands[0])
    round.bankerScore = getScore(round.banker)
    if (round.hands[0].score === 'blackjack') {
        // Against a 10 or an ace the dealer draws once, for a possible blackjack.
        round.phase = [10, 11].includes(Number(round.bankerScore)) ? BankerAction : Endgame
    } else {
        round.phase = FirstUserAction
    }
}

const hit: Transition<'hit'> = state => {
    dealTo(state, activeHand(state.round))
    afterHit(state)
}

const stand: Transition<'stand'> = state => {
    nextHand(state)
}

const doubleDown: Transition<'doubleDown'> = state => {
    const hand = activeHand(state.round)
    // On 10 or 11, if the player can stake the bet again; then exactly one more card.
    if (![10, 11].includes(Number(hand.score))) return
    if (!canAfford(state.credits, hand.stake)) return
    state.credits -= hand.stake
    hand.stake *= 2
    hand.doubled = true
    dealTo(state, hand)
    nextHand(state)
}

/** Two cards of the same value can be split once, if the player can stake the bet again. */
const canSplitHand = (state: GameState): boolean => {
    const round = state.round
    const [first, second] = round.hands[0].cards
    return !isSplit(round) && getBasicValue(first.value) === getBasicValue(second.value)
        && canAfford(state.credits, round.bet)
}

const split: Transition<'split'> = state => {
    if (!canSplitHand(state)) return
    const round = state.round
    const [first, second] = round.hands[0].cards
    state.credits -= round.bet!
    round.hands = [newPlayerHand([first], round.bet!), newPlayerHand([second], round.bet!)]
    round.active = 0
    dealTo(state, round.hands[0])
    if (getBasicValue(first.value) === 11) {
        // Split aces get one card each, then the dealer plays.
        dealTo(state, round.hands[1])
        round.active = 1
        round.phase = BankerAction
    } else if (round.hands[0].score === 21) {
        nextHand(state)
    } else {
        round.phase = FirstUserAction
    }
}

const surrender: Transition<'surrender'> = state => {
    if (isSplit(state.round)) return
    state.round.surrendered = true
    settle(state)
}

const dealerDraw: Transition<'dealerDraw'> = state => {
    const round = state.round
    round.banker.push(...draw(state, 1))
    round.bankerScore = getScore(round.banker)
    const score = round.bankerScore
    // The dealer stands on all 17s; one card is enough to check a player blackjack.
    const dealerDone = (typeof score === 'number' && score >= 17)
        || score === 'blackjack' || score === 'busted'
        || round.hands[0].score === 'blackjack'
    if (dealerDone) round.phase = Endgame
}

const endHand: Transition<'endHand'> = state => {
    settle(state)
}

/**
 * The state machine: for each phase, the events it accepts and the transition
 * each one runs. An event a phase doesn't list is ignored.
 *
 *   PreGame ──startHand──▶ Betting ──bet──▶ InitialDraw ──deal──▶ FirstUserAction
 *   FirstUserAction ──hit──▶ UserAction ──hit──▶ … ──stand──▶ BankerAction
 *   FirstUserAction ──doubleDown / stand──▶ BankerAction ──dealerDraw…──▶ Endgame
 *   Endgame ──endHand──▶ GameEnded ──startHand──▶ Betting
 *   FirstUserAction ──split──▶ FirstUserAction (hand 1) … ──▶ FirstUserAction (hand 2) … ──▶ BankerAction
 *   A bust on the last hand in play or a surrender goes straight to GameEnded;
 *   a blackjack skips the player's turn.
 */
const MACHINE: Record<GamePhases, { [K in EventType]?: Transition<K> }> = {
    [PreGame]: { newGame, startHand },
    [BettinStage]: { newGame, bet },
    [InitialDraw]: { deal },
    [FirstUserAction]: { hit, stand, doubleDown, split, surrender },
    [UserAction]: { hit, stand },
    [BankerAction]: { dealerDraw },
    [Endgame]: { endHand },
    [GameEnded]: { newGame, startHand },
}

/** The events a phase accepts. */
const acceptedEvents = (phase: GamePhases): EventType[] => Object.keys(MACHINE[phase]) as EventType[]

/** The next state after `event`, or the same object if `event` isn't allowed now. */
function transition<S extends GameState>(state: S, event: GameEvent): S {
    const run = MACHINE[state.round.phase][event.type] as Transition<EventType> | undefined
    if (!run) return state
    return produce(state, draft => { run(draft as Draft<GameState>, event as never) })
}

const canTransition = (state: GameState, event: GameEvent): boolean => transition(state, event) !== state

export {
    transition, canTransition, acceptedEvents, initialGameState,
    canStartHand, needsNewShoe, isAutomaticPhase, automaticEvent, isSplit, activeHand, rebetAmount, canPlaceBets,
    SHOE_DECKS, SHOE_SIZE, BURN_CARDS, RESHUFFLE_THRESHOLD,
}
export type { GameState, GameEvent, Round, PlayerHand, Score, Rebet }
