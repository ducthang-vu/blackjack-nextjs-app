/**
 * How amounts are shown as chips. Pure.
 */
import { CHIP_VALUES } from './betting'

interface ChipStack {
    value: number,
    count: number,
}

/** Small chips the player is given before larger ones, so small bets stay possible. */
const KEEP: Record<number, number> = { 10: 5, 50: 3, 100: 2 }

/** What a chip is changed into when smaller ones are needed: the next value down. */
const changeFor = (value: number): [number, number] => {
    const smaller = CHIP_VALUES[CHIP_VALUES.indexOf(value) - 1]
    return [smaller, value / smaller]
}

/**
 * The player's credit as stacks of chips, one stack per chip value, smallest first,
 * as a casino would hand them over: as few chips as possible, but with a few of
 * each small chip, changed from larger chips the player has more than one of, and
 * at least one of each small chip whenever the credit allows it. Anything below
 * the smallest chip isn't shown.
 */
function chipStacks(amount: number): ChipStack[] {
    const counts = new Map<number, number>(betChips(amount).reduce(
        (map, value) => map.set(value, map.get(value)! + 1),
        new Map<number, number>(CHIP_VALUES.map(value => [value, 0])),
    ))
    for (const value of CHIP_VALUES.filter(value => value in KEEP)) {
        while (counts.get(value)! < KEEP[value]) {
            // Change the smallest larger chip the player has more than one of; with
            // none of this chip at all, the smallest larger chip there is.
            const larger = CHIP_VALUES.find(other => other > value && counts.get(other)! > 1)
                ?? (counts.get(value) === 0 ? CHIP_VALUES.find(other => other > value && counts.get(other)! > 0) : undefined)
            if (larger === undefined) break
            const [smaller, count] = changeFor(larger)
            counts.set(larger, counts.get(larger)! - 1)
            counts.set(smaller, counts.get(smaller)! + count)
        }
    }
    return CHIP_VALUES.map(value => ({ value, count: counts.get(value)! }))
}

/** An amount on the table as a pile of chips, largest at the bottom, using as few chips as possible. */
function betChips(amount: number): number[] {
    const chips: number[] = []
    let rest = Math.max(amount, 0)
    for (const value of [...CHIP_VALUES].reverse()) {
        while (rest >= value) {
            chips.push(value)
            rest -= value
        }
    }
    return chips
}

/** Whether the player has a chip of `value` among their stacks for `amount`. */
const hasChip = (amount: number, value: number): boolean =>
    chipStacks(amount).some(stack => stack.value === value && stack.count > 0)

export { chipStacks, betChips, hasChip }
export type { ChipStack }
