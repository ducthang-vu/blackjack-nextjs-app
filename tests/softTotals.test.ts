import { isSoft, scoreLabel, getScore, makeCards } from '../utils/functions'

const label = (...values: string[]) => {
    const cards = makeCards(...values)
    return scoreLabel(cards, getScore(cards))
}

describe('isSoft', () => {
    test('an ace that still counts as 11 makes the hand soft', () => {
        expect(isSoft(makeCards('ACE', '6'))).toBe(true)
        expect(isSoft(makeCards('ACE', 'ACE'))).toBe(true) // 2 / 12
        expect(isSoft(makeCards('ACE', '2', '3'))).toBe(true)
    })

    test('no ace, or an ace that has to count as 1, is hard', () => {
        expect(isSoft(makeCards('10', '6'))).toBe(false)
        expect(isSoft(makeCards('ACE', '6', '9'))).toBe(false) // 16, the ace counts as 1
        expect(isSoft(makeCards('ACE', 'ACE', '10'))).toBe(false) // 12
    })
})

describe('scoreLabel', () => {
    test('a soft hand below 21 shows both totals', () => {
        expect(label('ACE', '6')).toBe('7 / 17')
        expect(label('ACE', 'ACE')).toBe('2 / 12')
        expect(label('ACE', '2', '3')).toBe('6 / 16')
    })

    test('a soft 21 shows only 21', () => {
        expect(label('ACE', '5', '5')).toBe(21)
    })

    test('once the ace counts as 1, only the hard total', () => {
        expect(label('ACE', '6', '9')).toBe(16)
    })

    test('hard hands, blackjack, bust and no score are unchanged', () => {
        expect(label('10', '7')).toBe(17)
        expect(label('ACE', 'KING')).toBe('blackjack')
        expect(label('10', '9', '5')).toBe('busted')
        expect(scoreLabel([], null)).toBe(null)
    })
})
