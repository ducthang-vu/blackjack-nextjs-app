/** One of the player's hands as it is settled. */
interface SettledHand {
    winner: string | null,
    score: string | number | null,
    /** Credits staked on the hand (twice the bet after a double). */
    stake: number,
}

interface Settlement {
    bankerScore: string | number | null,
    surrendered: boolean,
    /**
     * Of this hand's stake, what a dealer blackjack takes: the original bet
     * on the first hand, nothing on a split hand. The dealer draws its second
     * card only after the player has acted, so under the international rule
     * a dealer blackjack takes only the original bet; doubles and split bets
     * come back.
     */
    originalBet: number,
}

/**
 * Credits returned to the player for a hand when the round ends. The stake
 * was already deducted when it was placed, so a win returns stake + winnings.
 */
function computePayout({ winner, score, stake }: SettledHand, { bankerScore, surrendered, originalBet }: Settlement): number {
    if (surrendered) return stake / 2
    switch (winner) {
        case 'player':
            return score === 'blackjack' ? 2.5 * stake : 2 * stake
        case 'tie':
            return stake
        default:
            // A busted hand is lost before the dealer plays; any other loss to a blackjack returns the extras.
            return bankerScore === 'blackjack' && score !== 'busted' ? stake - originalBet : 0
    }
}

export { computePayout }
export type { SettledHand, Settlement }
