/** Credits a new player starts with (and gets back when starting over). */
const STARTING_CREDITS = 1000

/** The chips on the table, smallest first. A bet is made of these, so it's always a multiple of the smallest. */
const CHIP_VALUES = [10, 50, 100, 500]

/** The smallest bet: one of the smallest chips. */
const MIN_BET = CHIP_VALUES[0]

/** Whether the player can stake `amount` with the credits they have. */
const canAfford = (credits: number | null, amount: number | null): boolean =>
    amount !== null && amount > 0 && credits !== null && amount <= credits

/** Whether `amount` is a bet the player can place: affordable, at least the minimum, and made of chips. */
const isValidBet = (credits: number | null, amount: number | null): boolean =>
    canAfford(credits, amount) && amount! >= MIN_BET && amount! % MIN_BET === 0

export { STARTING_CREDITS, CHIP_VALUES, MIN_BET, canAfford, isValidBet }
