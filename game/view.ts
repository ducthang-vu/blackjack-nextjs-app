/**
 * What the game screen shows, worked out from the game state. Pure: the same
 * state always gives the same view. Which actions are on offer is decided by
 * the engine (`canTransition`), so the rules aren't repeated here.
 */
import { GamePhases } from './phases'
import { GameState, GameEvent, PlayerHand, Rebet, canTransition, canStartHand, isSplit, activeHand, rebetAmount } from './engine'
import { BET_OPTIONS, STARTING_CREDITS } from '../utils/betting'
import { scoreLabel } from '../utils/functions'
import { Move, recommendedMove } from './strategy'

/** A button: its label and the event it sends. */
interface GameAction {
    label: string,
    event: GameEvent,
}

interface GameView {
    message: string,
    actions: GameAction[],
    /** The credits on the table, or null when there's no hand in play. */
    pot: number | null,
    /** The basic-strategy move for the hand being played; null when it isn't the player's turn. */
    hint: Move | null,
}

const { PreGame, BettinStage, InitialDraw, FirstUserAction, UserAction,
        BankerAction, Endgame, GameEnded } = GamePhases

/** Every action the game can offer, in the order buttons are shown. */
const CANDIDATES: GameAction[] = [
    ...BET_OPTIONS.map(amount => ({ label: `$${amount}`, event: { type: 'bet', amount } as GameEvent })),
    { label: 'Hit', event: { type: 'hit' } },
    { label: 'Stand', event: { type: 'stand' } },
    { label: 'Double Down', event: { type: 'doubleDown' } },
    { label: 'Split', event: { type: 'split' } },
    { label: 'Surrender', event: { type: 'surrender' } },
]
const START_HAND: GameAction = { label: 'Start new hand', event: { type: 'startHand' } }
const START_OVER: GameAction = { label: `Start over with $${STARTING_CREDITS}`, event: { type: 'newGame', credits: STARTING_CREDITS } }

/** After a hand: the same bet again, or twice it, in one click (when affordable). */
const rebets = (state: GameState): GameAction[] => ([1, 2] as Rebet[]).flatMap(rebet => {
    const amount = rebetAmount(state, rebet)
    if (amount === null) return []
    return [{ label: rebet === 1 ? `Rebet $${amount}` : `Rebet ×2 $${amount}`, event: { type: 'startHand', rebet } as GameEvent }]
})

function availableActions(state: GameState): GameAction[] {
    // Starting a hand may need a new shoe first (fetched by the store), so ask the engine directly.
    if (canStartHand(state)) return [START_HAND, ...rebets(state)]
    const actions = CANDIDATES.filter(action => canTransition(state, action.event))
    // Betting with no bet affordable: offer a fresh start instead of a dead end.
    if (state.round.phase === BettinStage && !actions.length) return [START_OVER]
    return actions
}

const OUTCOME: Record<string, string> = { player: 'wins', tie: 'pushes', banker: 'loses' }
const outcome = (hand: PlayerHand) => hand.score === 'busted' ? 'busts' : OUTCOME[hand.winner!]

function resultMessage(state: GameState): string {
    const { surrendered, payout, hands, bankerScore } = state.round
    const [first] = hands
    if (surrendered) return `You have surrendered! Half pot ($${payout}) is back to you. You can start a new hand!`
    // A dealer blackjack only took the original bet; doubles and split bets came back.
    if (bankerScore === 'blackjack' && payout! > 0 && hands.every(hand => hand.winner === 'banker')) {
        return isSplit(state.round)
            ? `Banker has blackjack. Only your original bet is lost: $${payout} is back to you.`
            : `Banker has blackjack. Your double ($${payout}) is back to you.`
    }
    if (isSplit(state.round)) {
        const summary = hands.map((hand, index) => `${index ? 'hand' : 'Hand'} ${index + 1} ${outcome(hand)}`).join(', ')
        return payout ? `${summary}. $${payout} back to you.` : `${summary}. Try again!`
    }
    if (first.winner === 'player') return `You have been awarded $${payout}, congratulations!`
    if (first.winner === 'tie') return `The game is a tie, you have $${payout} back!`
    return 'You lost, try again!'
}

function endgameMessage(state: GameState): string {
    const { hands, bankerScore } = state.round
    if (hands[0].score === 'blackjack') return 'Blackjack!'
    if (bankerScore === 'blackjack') return 'Banker has blackjack!'
    if (bankerScore === 'busted') return 'Banker busts!'
    return `Banker stands on ${bankerScore}.`
}

/** The player's move prompt; after a split it names the hand being played. */
function moveMessage(state: GameState, prompt: string): string {
    const round = state.round
    const hand = activeHand(round)
    const score = scoreLabel(hand.cards, hand.score)
    if (!isSplit(round)) return round.phase === FirstUserAction ? 'Do your move!' : `Your score is ${score}. ${prompt}`
    return `Hand ${round.active + 1} of ${round.hands.length}: your score is ${score}. ${prompt}`
}

function message(state: GameState, username: string, actions: GameAction[]): string {
    const round = state.round
    switch (round.phase) {
        case PreGame: return `Welcome ${username}. Please, start a new hand!`
        case BettinStage:
            return actions[0] === START_OVER
                ? `You don't have enough credit for the minimum bet of $${BET_OPTIONS[0]}.`
                : `${username}, make your bet`
        case InitialDraw: return `You have posted $${round.bet}.`
        case FirstUserAction: return moveMessage(state, 'Make your move!')
        case UserAction: return moveMessage(state, 'Make your move: hit or stand?')
        case BankerAction: return 'Banker is drawing...!'
        case Endgame: return endgameMessage(state)
        case GameEnded: return resultMessage(state)
    }
}

/** Credits on the table: the bet before the deal, then every hand's stake. */
const potOf = (state: GameState): number =>
    state.round.hands.length ? state.round.hands.reduce((sum, hand) => sum + hand.stake, 0) : state.round.bet!

function gameView(state: GameState, username: string): GameView {
    const actions = availableActions(state)
    const handInPlay = ![PreGame, BettinStage, GameEnded].includes(state.round.phase)
    return {
        message: message(state, username, actions),
        actions,
        pot: handInPlay ? potOf(state) : null,
        hint: recommendedMove(state),
    }
}

export { gameView }
export type { GameView, GameAction }
