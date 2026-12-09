import { computePayout } from '../utils/payout'

const hand = (overrides = {}) => ({
    winner: 'player',
    playerScore: 20,
    bankerScore: 18,
    ammountBet: 20,
    surrendered: false,
    doubled: false,
    ...overrides,
})

test('win returns stake plus even money', () => {
    expect(computePayout(hand())).toBe(40)
})

test('blackjack returns stake plus 3:2', () => {
    expect(computePayout(hand({ playerScore: 'blackjack' }))).toBe(50)
})

test('tie returns the stake', () => {
    expect(computePayout(hand({ winner: 'tie' }))).toBe(20)
})

test('loss and bust return nothing', () => {
    expect(computePayout(hand({ winner: 'banker' }))).toBe(0)
    expect(computePayout(hand({ winner: 'banker', playerScore: 'busted' }))).toBe(0)
})

test('surrender returns half the stake', () => {
    expect(computePayout(hand({ winner: 'banker', surrendered: true }))).toBe(10)
})

describe('a doubled hand ($20 bet doubled to $40)', () => {
    const doubled = (overrides = {}) => hand({ ammountBet: 40, doubled: true, ...overrides })

    test('against a dealer blackjack, the double ($20) comes back', () => {
        expect(computePayout(doubled({ winner: 'banker', playerScore: 21, bankerScore: 'blackjack' }))).toBe(20)
    })

    test('losing to any other dealer hand loses the whole doubled stake', () => {
        expect(computePayout(doubled({ winner: 'banker', playerScore: 19, bankerScore: 20 }))).toBe(0)
        expect(computePayout(doubled({ winner: 'banker', playerScore: 21, bankerScore: 21 }))).toBe(0)
    })

    test('a win still pays on the doubled stake', () => {
        expect(computePayout(doubled({ winner: 'player', playerScore: 21, bankerScore: 'busted' }))).toBe(80)
    })

    test('an undoubled hand against a dealer blackjack loses the bet', () => {
        expect(computePayout(hand({ winner: 'banker', bankerScore: 'blackjack' }))).toBe(0)
    })
})

test('a hand without a bet pays nothing', () => {
    expect(computePayout(hand({ ammountBet: null }))).toBe(0)
})

export {}
