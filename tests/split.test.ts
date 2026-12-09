// Splitting pairs: the engine's rules and what the view says about them.
import { transition, automaticEvent, canTransition, GameState } from '../game/engine'
import { gameView } from '../game/view'
import { GamePhases } from '../game/phases'
import { run, dealt, values } from './helpers'

const { FirstUserAction, UserAction, BankerAction, GameEnded } = GamePhases

const phase = (state: GameState) => state.round.phase
const hands = (state: GameState) => state.round.hands.map(hand => values(hand.cards))
const view = (state: GameState) => gameView(state, 'tester')
const labels = (state: GameState) => view(state).actions.map(action => action.label)

/** Plays the dealer's turn and the end of the round, as the timer would. */
const playOut = (state: GameState) => {
    let next = state
    for (let event = automaticEvent(next); event; event = automaticEvent(next)) next = transition(next, event)
    return next
}

describe('when a split is allowed', () => {
    test('two cards of the same value split into two hands, staking the bet again', () => {
        const state = run(dealt({ player: ['8', '8'], dealer: '6', next: ['10'] }), { type: 'split' })
        expect(hands(state)).toEqual([['8', '10'], ['8']]) // the first hand gets its second card now
        expect(state.round.hands.map(hand => hand.stake)).toEqual([20, 20])
        expect(state.credits).toBe(960)
        expect(state.round.active).toBe(0)
        expect(phase(state)).toBe(FirstUserAction)
        expect(view(state).pot).toBe(40)
    })

    test('any two 10-value cards are a pair', () => {
        expect(canTransition(dealt({ player: ['KING', 'QUEEN'], dealer: '6' }), { type: 'split' })).toBe(true)
        expect(canTransition(dealt({ player: ['10', 'JACK'], dealer: '6' }), { type: 'split' })).toBe(true)
    })

    test('not with different values, not after a Hit, and not without credit for the second bet', () => {
        expect(canTransition(dealt({ player: ['8', '9'], dealer: '6' }), { type: 'split' })).toBe(false)
        const afterHit = run(dealt({ player: ['2', '2'], dealer: '6', next: ['3'] }), { type: 'hit' })
        expect(phase(afterHit)).toBe(UserAction)
        expect(canTransition(afterHit, { type: 'split' })).toBe(false)
        expect(canTransition(dealt({ player: ['8', '8'], dealer: '6', credits: 35 }), { type: 'split' })).toBe(false) // 15 left
    })

    test('only once: no re-split, and no surrender after a split', () => {
        const state = run(dealt({ player: ['8', '8'], dealer: '6', next: ['8'] }), { type: 'split' })
        expect(hands(state)[0]).toEqual(['8', '8'])
        expect(transition(state, { type: 'split' })).toBe(state)
        expect(transition(state, { type: 'surrender' })).toBe(state)
    })

    test('the view offers Split exactly when the engine allows it', () => {
        expect(labels(dealt({ player: ['8', '8'], dealer: '6' }))).toEqual(['Hit', 'Stand', 'Split', 'Surrender'])
        expect(labels(dealt({ player: ['5', '5'], dealer: '6' }))).toEqual(['Hit', 'Stand', 'Double Down', 'Split', 'Surrender'])
        expect(labels(dealt({ player: ['8', '9'], dealer: '6' }))).not.toContain('Split')
        const split = run(dealt({ player: ['8', '8'], dealer: '6', next: ['3'] }), { type: 'split' })
        expect(labels(split)).toEqual(['Hit', 'Stand', 'Double Down']) // double after split; no re-split or surrender
    })
})

describe('playing the two hands', () => {
    test('one after the other: the second hand gets its second card when its turn comes', () => {
        // Hand 1: 8+10 → stand on 18. Hand 2: 8+3 → double, draws 9 → 20. Dealer 6+10+2 → 18.
        let state = run(dealt({ player: ['8', '8'], dealer: '6', next: ['10', '3', '9', '10', '2'] }), { type: 'split' })
        expect(view(state).message).toBe('Hand 1 of 2: your score is 18. Make your move!')
        state = transition(state, { type: 'stand' })
        expect(state.round.active).toBe(1)
        expect(hands(state)).toEqual([['8', '10'], ['8', '3']])
        expect(phase(state)).toBe(FirstUserAction)
        expect(view(state).message).toBe('Hand 2 of 2: your score is 11. Make your move!')

        state = transition(state, { type: 'doubleDown' })
        expect(hands(state)[1]).toEqual(['8', '3', '9'])
        expect(state.round.hands[1].stake).toBe(40)
        expect(state.credits).toBe(940)
        expect(phase(state)).toBe(BankerAction)
        expect(view(state).pot).toBe(60)

        state = playOut(state)
        expect(phase(state)).toBe(GameEnded)
        expect(state.round.hands.map(hand => [hand.winner, hand.payout])).toEqual([['tie', 20], ['player', 80]])
        expect(state.round.payout).toBe(100)
        expect(state.credits).toBe(1040)
        expect(view(state).message).toBe('Hand 1 pushes, hand 2 wins. $100 back to you.')
    })

    test('a Hit to 21, or a bust, ends that hand and moves to the next', () => {
        // Hand 1: 8+3, hit 10 → 21. Hand 2: 8+5, hit 10 → 23 bust. Dealer 6+10+10 → bust.
        let state = run(dealt({ player: ['8', '8'], dealer: '6', next: ['3', '10', '5', '10', '10', '10'] }), { type: 'split' })
        state = transition(state, { type: 'hit' })
        expect(state.round.hands[0].score).toBe(21)
        expect(state.round.active).toBe(1)
        state = transition(state, { type: 'hit' })
        expect(state.round.hands[1].score).toBe('busted')
        expect(phase(state)).toBe(BankerAction) // one hand is still in play
        state = playOut(state)
        expect(state.round.bankerScore).toBe('busted')
        // A bust loses even when the dealer busts too.
        expect(state.round.hands.map(hand => [hand.winner, hand.payout])).toEqual([['player', 40], ['banker', 0]])
        expect(state.credits).toBe(1000)
        expect(view(state).message).toBe('Hand 1 wins, hand 2 busts. $40 back to you.')
    })

    test('a hit message names the hand', () => {
        // Hand 2: 8+2, hit 3 → 13.
        const state = run(dealt({ player: ['8', '8'], dealer: '6', next: ['10', '2', '3'] }), { type: 'split' }, { type: 'stand' }, { type: 'hit' })
        expect(phase(state)).toBe(UserAction)
        expect(view(state).message).toBe('Hand 2 of 2: your score is 13. Make your move: hit or stand?')
    })

    test('when both hands bust the dealer doesn\'t play', () => {
        let state = run(dealt({ player: ['8', '8'], dealer: '6', next: ['10', '5', '10', '5'] }), { type: 'split' })
        state = run(state, { type: 'hit' }, { type: 'hit' })
        expect(phase(state)).toBe(GameEnded)
        expect(state.round.banker).toHaveLength(1)
        expect(state.round.payout).toBe(0)
        expect(state.credits).toBe(960)
        expect(view(state).message).toBe('Hand 1 busts, hand 2 busts. Try again!')
    })

    test('a 21 on a split hand is 21, not blackjack, and moves on by itself', () => {
        const state = run(dealt({ player: ['KING', 'QUEEN'], dealer: '6', next: ['ACE', '5'] }), { type: 'split' })
        expect(state.round.hands[0].score).toBe(21)
        expect(state.round.active).toBe(1)
        expect(hands(state)[1]).toEqual(['QUEEN', '5'])
        expect(phase(state)).toBe(FirstUserAction)

        const both = run(dealt({ player: ['KING', 'QUEEN'], dealer: '6', next: ['ACE', 'ACE'] }), { type: 'split' })
        expect(both.round.hands.map(hand => hand.score)).toEqual([21, 21])
        expect(phase(both)).toBe(BankerAction)
    })

    test('split aces get one card each, then the dealer plays', () => {
        // A+K = 21 (not blackjack), A+9 = 20; dealer 6+10+2 → 18.
        let state = run(dealt({ player: ['ACE', 'ACE'], dealer: '6', next: ['KING', '9', '10', '2'] }), { type: 'split' })
        expect(hands(state)).toEqual([['ACE', 'KING'], ['ACE', '9']])
        expect(state.round.hands.map(hand => hand.score)).toEqual([21, 20])
        expect(phase(state)).toBe(BankerAction)
        expect(view(state).actions).toEqual([])
        state = playOut(state)
        expect(state.round.hands.map(hand => hand.payout)).toEqual([40, 40]) // even money: neither is a blackjack
        expect(state.credits).toBe(1040)
    })
})

describe('a dealer blackjack after a split only takes the original bet', () => {
    test('the split bet comes back', () => {
        // Hand 1: 8+10 → 18, stand. Hand 2: 8+9 → 17, stand. Dealer 10 draws an ace.
        const state = playOut(run(dealt({ player: ['8', '8'], dealer: '10', next: ['10', '9', 'ACE'] }),
            { type: 'split' }, { type: 'stand' }, { type: 'stand' }))
        expect(state.round.bankerScore).toBe('blackjack')
        expect(state.round.hands.map(hand => hand.payout)).toEqual([0, 20])
        expect(state.credits).toBe(980) // down $20, the original bet
        expect(view(state).message).toBe('Banker has blackjack. Only your original bet is lost: $20 is back to you.')
    })

    test('doubles on either hand come back too', () => {
        // Hand 1: 8+3 → double, 9 → 20. Hand 2: 8+2 → double, 9 → 19. Dealer 10 draws an ace.
        const state = playOut(run(dealt({ player: ['8', '8'], dealer: '10', next: ['3', '9', '2', '9', 'ACE'] }),
            { type: 'split' }, { type: 'doubleDown' }, { type: 'doubleDown' }))
        expect(state.round.hands.map(hand => [hand.stake, hand.payout])).toEqual([[40, 20], [40, 40]])
        expect(state.credits).toBe(980)
    })

    test('a busted hand was already lost', () => {
        // Hand 1: 8+10, hit 5 → bust. Hand 2: 8+9 → 17, stand. Dealer 10 draws an ace.
        const state = playOut(run(dealt({ player: ['8', '8'], dealer: '10', next: ['10', '5', '9', 'ACE'] }),
            { type: 'split' }, { type: 'hit' }, { type: 'stand' }))
        expect(state.round.hands.map(hand => hand.payout)).toEqual([0, 20])
        expect(state.credits).toBe(980)
    })
})
