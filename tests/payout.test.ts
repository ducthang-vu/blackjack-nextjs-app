import { computePayout } from '../utils/payout'

const hand = (overrides = {}) => ({ winner: 'player', score: 20, stake: 20, ...overrides })
const table = (overrides = {}) => ({ bankerScore: 18, surrendered: false, originalBet: 20, ...overrides })

test('win returns stake plus even money', () => {
    expect(computePayout(hand(), table())).toBe(40)
})

test('blackjack returns stake plus 3:2', () => {
    expect(computePayout(hand({ score: 'blackjack' }), table())).toBe(50)
})

test('tie returns the stake', () => {
    expect(computePayout(hand({ winner: 'tie' }), table())).toBe(20)
})

test('loss and bust return nothing', () => {
    expect(computePayout(hand({ winner: 'banker' }), table())).toBe(0)
    expect(computePayout(hand({ winner: 'banker', score: 'busted' }), table())).toBe(0)
})

test('surrender returns half the stake', () => {
    expect(computePayout(hand({ winner: 'banker' }), table({ surrendered: true }))).toBe(10)
})

describe('against a dealer blackjack only the original bet is lost (international rule)', () => {
    const blackjack = table({ bankerScore: 'blackjack' })

    test('a doubled hand ($20 bet, $40 stake) gets the double back', () => {
        expect(computePayout(hand({ winner: 'banker', score: 21, stake: 40 }), blackjack)).toBe(20)
    })

    test('a split hand (no original bet on it) gets its whole stake back', () => {
        expect(computePayout(hand({ winner: 'banker', score: 18, stake: 20 }), table({ bankerScore: 'blackjack', originalBet: 0 }))).toBe(20)
        expect(computePayout(hand({ winner: 'banker', score: 20, stake: 40 }), table({ bankerScore: 'blackjack', originalBet: 0 }))).toBe(40)
    })

    test('an undoubled first hand loses its bet', () => {
        expect(computePayout(hand({ winner: 'banker' }), blackjack)).toBe(0)
    })

    test('a busted hand was lost before the dealer played', () => {
        expect(computePayout(hand({ winner: 'banker', score: 'busted' }), table({ bankerScore: 'blackjack', originalBet: 0 }))).toBe(0)
    })
})

test('a doubled hand losing to anything but a blackjack loses the whole stake', () => {
    expect(computePayout(hand({ winner: 'banker', score: 19, stake: 40 }), table({ bankerScore: 20 }))).toBe(0)
    expect(computePayout(hand({ winner: 'banker', score: 20, stake: 40 }), table({ bankerScore: 21 }))).toBe(0)
})

test('a doubled win pays on the doubled stake', () => {
    expect(computePayout(hand({ score: 21, stake: 40 }), table({ bankerScore: 'busted' }))).toBe(80)
})
