/**
 * Session stats, worked out from settled rounds. Pure: `recordRound` takes the
 * stats so far and a round that has just ended, and returns the new stats.
 *
 * A round is one deal; after a split it has two hands, and each hand counts
 * on its own as a win, a loss, a push or a surrender. The net result, the
 * biggest win and the streaks are per round (both split hands together).
 */
import type { Round } from './engine'

interface SessionStats {
    /** Hands played: one per round, two after a split. */
    hands: number,
    wins: number,
    losses: number,
    pushes: number,
    /** Blackjacks dealt to the player (each also counts as a win or a push). */
    blackjacks: number,
    surrenders: number,
    /** Credits won minus credits lost, over all rounds. */
    net: number,
    /** The most a single round has won, net; 0 if no round has won yet. */
    biggestWin: number,
    /** Rounds won in a row: a loss ends a streak, a push leaves it as it is. */
    streak: number,
    bestStreak: number,
}

const emptyStats = (): SessionStats => ({
    hands: 0, wins: 0, losses: 0, pushes: 0, blackjacks: 0, surrenders: 0,
    net: 0, biggestWin: 0, streak: 0, bestStreak: 0,
})

/** The stats after `round`, which has just been settled. */
function recordRound(stats: SessionStats, round: Round): SessionStats {
    const next = { ...stats, hands: stats.hands + round.hands.length }
    for (const hand of round.hands) {
        if (hand.score === 'blackjack') next.blackjacks += 1
        if (round.surrendered) next.surrenders += 1
        else if (hand.winner === 'player') next.wins += 1
        else if (hand.winner === 'tie') next.pushes += 1
        else next.losses += 1
    }
    const staked = round.hands.reduce((sum, hand) => sum + hand.stake, 0)
    const net = round.payout! - staked
    next.net += net
    next.biggestWin = Math.max(next.biggestWin, net)
    if (net > 0) next.streak += 1
    else if (net < 0) next.streak = 0
    next.bestStreak = Math.max(next.bestStreak, next.streak)
    return next
}

/** Hands won out of hands played, from 0 to 1; null before the first hand. */
const winRate = (stats: SessionStats): number | null => stats.hands ? stats.wins / stats.hands : null

export { emptyStats, recordRound, winRate }
export type { SessionStats }
