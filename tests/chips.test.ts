import { chipStacks, betChips, hasChip } from '../utils/chips'
import { isValidBet, MIN_BET, CHIP_VALUES } from '../utils/betting'

const stacks = (amount: number) => Object.fromEntries(chipStacks(amount).map(({ value, count }) => [value, count]))
const total = (amount: number) => chipStacks(amount).reduce((sum, { value, count }) => sum + value * count, 0)

test('chips are $10, $50, $100 and $500; the minimum bet is one $10 chip', () => {
    expect(CHIP_VALUES).toEqual([10, 50, 100, 500])
    expect(MIN_BET).toBe(10)
})

test('a bet is affordable, at least the minimum, and made of chips', () => {
    expect(isValidBet(100, 10)).toBe(true)
    expect(isValidBet(100, 100)).toBe(true)
    expect(isValidBet(100, 110)).toBe(false) // more than the credit
    expect(isValidBet(100, 5)).toBe(false) // below the minimum
    expect(isValidBet(100, 25)).toBe(false) // not made of chips
    expect(isValidBet(100, null)).toBe(false)
    expect(isValidBet(null, 10)).toBe(false)
})

test('the credit as stacks: few chips, with some small ones changed from larger chips', () => {
    expect(stacks(1000)).toEqual({ 10: 5, 50: 3, 100: 3, 500: 1 })
    expect(stacks(60)).toEqual({ 10: 1, 50: 1, 100: 0, 500: 0 }) // the only $50 isn't changed
    expect(stacks(40)).toEqual({ 10: 4, 50: 0, 100: 0, 500: 0 })
    expect(stacks(100)).toEqual({ 10: 5, 50: 1, 100: 0, 500: 0 }) // a lone $100 is changed, so $50 can be bet
    expect(stacks(500)).toEqual({ 10: 5, 50: 3, 100: 3, 500: 0 })
    expect(stacks(0)).toEqual({ 10: 0, 50: 0, 100: 0, 500: 0 })
    expect(stacks(-20)).toEqual({ 10: 0, 50: 0, 100: 0, 500: 0 })
})

test('the stacks are always worth the credit, less anything below the smallest chip', () => {
    for (const amount of [5, 10, 55, 60, 150, 495, 985, 1000, 1015, 2500, 12345]) {
        expect(total(amount)).toBe(Math.floor(amount / 10) * 10)
    }
})

test('a bet on the table is as few chips as possible, largest at the bottom', () => {
    expect(betChips(660)).toEqual([500, 100, 50, 10])
    expect(betChips(20)).toEqual([10, 10])
    expect(betChips(0)).toEqual([])
})

test('hasChip: whether the player has a chip of that value', () => {
    expect(hasChip(60, 50)).toBe(true)
    expect(hasChip(60, 100)).toBe(false)
    expect(hasChip(0, 10)).toBe(false)
})
