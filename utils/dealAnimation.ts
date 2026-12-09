/**
 * Timing of the deal animation: each new card slides face down from the top of
 * the table to its place, then flips. Cards dealt together go one after the
 * other, in deal order. Pure, so it can be tested without rendering.
 */

/** Time between cards dealt together. */
const DEAL_STAGGER_MS = 150
/** Slide from the top of the table to the card's place. */
const DEAL_SLIDE_MS = 450
/** Flip from face down to face up. */
const DEAL_FLIP_MS = 350

/** Cards on the table: in each of the player's hands (one, or two after a split), and the dealer's. */
interface CardCounts {
    player: number[],
    banker: number,
}

/** For each new card, the delay before it starts moving; null for cards already on the table. */
interface DealDelays {
    player: (number | null)[][],
    banker: (number | null)[],
}

/** A card's place: one of the player's hands (by index) or the dealer's. */
type Slot = [hand: number | 'banker', index: number]

/**
 * Delays for the cards that weren't on the table before (`seen`). The first
 * deal goes player, dealer, player; any other new cards go to the player's
 * hands first, in order, then to the dealer.
 */
function dealDelays(seen: CardCounts, now: CardCounts): DealDelays {
    const newPlayer: Slot[] = now.player.flatMap((count, hand) =>
        range(seen.player[hand] ?? 0, count).map(i => [hand, i] as Slot))
    const newBanker: Slot[] = range(seen.banker, now.banker).map(i => ['banker', i] as Slot)
    const firstDeal = seen.player.every(count => count === 0) && seen.banker === 0
        && now.player.length === 1 && now.player[0] >= 2 && now.banker >= 1
    const order: Slot[] = firstDeal
        ? [[0, 0], ['banker', 0], [0, 1], ...newPlayer.slice(2), ...newBanker.slice(1)]
        : [...newPlayer, ...newBanker]

    const delays: DealDelays = {
        player: now.player.map(count => Array(count).fill(null)),
        banker: Array(now.banker).fill(null),
    }
    order.forEach(([hand, index], position) => {
        const cards = hand === 'banker' ? delays.banker : delays.player[hand]
        cards[index] = position * DEAL_STAGGER_MS
    })
    return delays
}

/** When a card dealt after `delay` shows its face. */
const revealTime = (delay: number): number => delay + DEAL_SLIDE_MS + DEAL_FLIP_MS

/** When a hand's score may show: after its last new card is face up, or null if nothing new was dealt. */
function scoreRevealTime(delays: (number | null)[]): number | null {
    const dealt = delays.filter((delay): delay is number => delay !== null)
    return dealt.length ? revealTime(Math.max(...dealt)) : null
}

/** When every newly dealt card, on both sides, is face up; null if nothing new was dealt. */
function dealFinishTime(delays: DealDelays): number | null {
    return scoreRevealTime([...delays.player.flat(), ...delays.banker])
}

const range = (from: number, to: number): number[] =>
    Array.from({ length: Math.max(to - from, 0) }, (_, i) => from + i)

export { dealDelays, revealTime, scoreRevealTime, dealFinishTime, DEAL_STAGGER_MS, DEAL_SLIDE_MS, DEAL_FLIP_MS }
export type { CardCounts, DealDelays }
