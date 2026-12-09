interface SettledHand {
    winner: string | null,
    playerScore: string | number | null,
    bankerScore: string | number | null,
    ammountBet: number | null,
    surrendered: boolean,
    doubled: boolean,
}

/** A doubled hand lost to a dealer blackjack: only the original bet is lost (international rule). */
const isDoubleRefunded = ({ winner, bankerScore, doubled }: SettledHand): boolean =>
    doubled && winner === 'banker' && bankerScore === 'blackjack'

/**
 * Credits returned to the player when a hand ends. The bet was already
 * deducted when it was placed, so a win returns stake + winnings.
 */
function computePayout(hand: SettledHand): number {
    const { winner, playerScore, ammountBet, surrendered } = hand
    const bet = ammountBet ?? 0
    if (surrendered) return bet / 2
    // The dealer drew its second card after the player doubled, so the double comes back.
    if (isDoubleRefunded(hand)) return bet / 2
    switch (winner) {
        case 'player':
            return playerScore === 'blackjack' ? 2.5 * bet : 2 * bet
        case 'tie':
            return bet
        default:
            return 0
    }
}

export { computePayout, isDoubleRefunded }
export type { SettledHand }
