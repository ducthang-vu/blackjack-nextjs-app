import { recommendedMove, HARD, SOFT, PAIRS, Move } from '../game/strategy'
import { canTransition, GameState } from '../game/engine'
import { run, atBetting, dealt } from './helpers'

const CARD: Record<string, string> = { A: 'ACE', T: 'KING' }
const name = (c: string) => CARD[c] ?? c
const UP = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'A']

/** The move for two cards (e.g. "9", "7") against an up card ("T" ten, "A" ace). */
const move = (a: string, b: string, up: string, { credits = 1000, next = [] as string[] } = {}) =>
    recommendedMove(dealt({ player: [name(a), name(b)], dealer: name(up), next, credits }))

describe('the usual decisions', () => {
    test.each([
        // hard totals
        ['9', '7', 'T', 'surrender'], // 16 v 10: early surrender
        ['9', '7', '9', 'surrender'],
        ['9', '7', '8', 'hit'],
        ['9', '7', '6', 'stand'],
        ['9', '6', 'T', 'surrender'],
        ['9', '5', 'T', 'surrender'], // 14 v 10
        ['9', '4', 'T', 'hit'], // 13 v 10
        ['9', '4', 'A', 'surrender'], // 13 v A
        ['T', '7', 'A', 'surrender'], // 17 v A
        ['T', '7', 'T', 'stand'],
        ['T', '2', '3', 'hit'], // 12 v 3
        ['T', '2', '4', 'stand'],
        ['7', '4', 'T', 'doubleDown'], // 11 v 10
        ['7', '4', 'A', 'hit'], // 11 v A: the dealer stands on soft 17
        ['6', '4', '9', 'doubleDown'],
        ['6', '4', 'T', 'hit'],
        ['5', '4', '5', 'hit'], // 9: only 10 and 11 can be doubled
        ['4', '3', 'A', 'surrender'], // 7 v A
        ['5', '3', 'A', 'hit'], // 8 v A
        ['T', '8', 'A', 'stand'],
        // soft totals (no soft doubles)
        ['A', '7', '2', 'stand'],
        ['A', '7', '6', 'stand'],
        ['A', '7', '8', 'stand'],
        ['A', '7', '9', 'hit'],
        ['A', '7', 'A', 'hit'],
        ['A', '6', '4', 'hit'],
        ['A', '8', 'T', 'stand'],
        // pairs
        ['A', 'A', 'T', 'split'],
        ['8', '8', '6', 'split'],
        ['8', '8', '9', 'split'],
        ['8', '8', 'T', 'surrender'],
        ['8', '8', 'A', 'surrender'],
        ['9', '9', '7', 'stand'],
        ['9', '9', '8', 'split'],
        ['9', '9', 'T', 'stand'],
        ['T', 'T', '6', 'stand'],
        ['5', '5', '9', 'doubleDown'],
        ['4', '4', '5', 'hit'],
        ['4', '4', '6', 'split'],
        ['2', '2', '7', 'split'],
        ['2', '2', '8', 'hit'],
        ['3', '3', 'A', 'surrender'],
        ['6', '6', '2', 'split'],
        ['6', '6', '7', 'hit'],
        ['7', '7', 'T', 'surrender'],
    ])('%s,%s v %s: %s', (a, b, up, expected) => {
        expect(move(a, b, up)).toBe(expected)
    })
})

describe('when the best move is not on offer', () => {
    test('a double the player can\'t afford becomes a hit', () => {
        expect(move('7', '4', '6', { credits: 30 })).toBe('hit')
    })

    test('a pair the player can\'t afford to split is played as a total', () => {
        expect(move('8', '8', '6', { credits: 30 })).toBe('stand') // hard 16 v 6
        expect(move('A', 'A', '6', { credits: 30 })).toBe('hit') // soft 12
        expect(move('2', '2', 'A', { credits: 30 })).toBe('hit') // hard 4 v A
        expect(move('8', '8', 'T', { credits: 30 })).toBe('surrender') // hard 16 v 10
    })

    test('after a hit there is no surrender or double', () => {
        const hit = (state: GameState) => run(state, { type: 'hit' })
        // 6 + 3 + 7 = 16 v 10: hit; 10 + 3 + 4 = 17 v A: stand; 2 + 3 + 6 = 11 v 6: hit; 2 + 3 + 8 = 13 v 6: stand.
        expect(recommendedMove(hit(dealt({ player: ['6', '3'], dealer: 'KING', next: ['7'] })))).toBe('hit')
        expect(recommendedMove(hit(dealt({ player: ['10', '3'], dealer: 'ACE', next: ['4'] })))).toBe('stand')
        expect(recommendedMove(hit(dealt({ player: ['2', '3'], dealer: '6', next: ['6'] })))).toBe('hit')
        expect(recommendedMove(hit(dealt({ player: ['2', '3'], dealer: '6', next: ['8'] })))).toBe('stand')
    })

    test('after a split: no surrender or second split, but doubles', () => {
        // Split 8s v 10; hand 1 gets a 3 (11: double), then a 8 again for hand 2 (16 v 10: hit, no surrender).
        let state = run(dealt({ player: ['8', '8'], dealer: 'KING', next: ['3', '5', '8'] }), { type: 'split' })
        expect(recommendedMove(state)).toBe('doubleDown')
        state = run(state, { type: 'doubleDown' })
        expect(state.round.active).toBe(1)
        expect(recommendedMove(state)).toBe('hit')
        // Split 7s v 6, hand 1 gets another 7: no second split, hard 14 v 6 stands.
        state = run(dealt({ player: ['7', '7'], dealer: '6', next: ['7'] }), { type: 'split' })
        expect(recommendedMove(state)).toBe('stand')
    })
})

test('no hint when it isn\'t the player\'s turn', () => {
    expect(recommendedMove(atBetting(1000))).toBeNull()
    expect(recommendedMove(run(dealt({ player: ['10', '9'], dealer: '6' }), { type: 'stand' }))).toBeNull()
})

test('every two-card hand gets a move the game accepts', () => {
    const cards = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'A']
    for (const a of cards) for (const b of cards) for (const up of UP) {
        const state = dealt({ player: [name(a), name(b)], dealer: name(up) })
        const suggestion = recommendedMove(state)
        if (state.round.hands[0].score === 'blackjack') {
            expect(suggestion).toBeNull()
        } else {
            expect(canTransition(state, { type: suggestion as Move })).toBe(true)
        }
    }
})

test('the tables have an entry for every up card', () => {
    for (const table of [HARD, SOFT, PAIRS]) {
        for (const entries of Object.values(table)) expect(entries).toHaveLength(UP.length)
    }
})
