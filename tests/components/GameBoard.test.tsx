/** @jest-environment jsdom */
import React from 'react'
import { render, screen } from '@testing-library/react'
import GameBoard from '../../components/GameBoard'
import { makeCards } from '../../utils/functions'

type Score = number | string | null
interface TestHand { cards: string[], score: Score, stake?: number, winner?: string | null, payout?: number | null }

const noDelays = (player: number[], banker: number) => ({
    player: player.map(count => Array(count).fill(null)),
    banker: Array(banker).fill(null),
})

/** Renders the board with the dealer's cards and the player's hands (cards as values). */
function board({ banker, bankerScore, hands, active = null, delays }: {
    banker: string[], bankerScore: Score, hands: TestHand[], active?: number | null,
    delays?: { player: (number | null)[][], banker: (number | null)[] },
}) {
    const playerHands = hands.map(({ cards, score, stake = 20, winner = null, payout = null }) =>
        ({ cards: makeCards(...cards), score, stake, winner, payout }))
    return render(
        <GameBoard
            bankerCards={makeCards(...banker)}
            bankerScore={bankerScore}
            playerHands={playerHands}
            active={active}
            delays={delays ?? noDelays(hands.map(hand => hand.cards.length), banker.length)}
        />,
    )
}

const scores = (container: HTMLElement) => Array.from(container.querySelectorAll('.score')).map(s => s.textContent)

test('before the first deal the table shows an empty state and the house rules', () => {
    board({ banker: [], bankerScore: null, hands: [] })
    expect(screen.getByText('No cards on the table')).toBeTruthy()
    expect(screen.getByText('Blackjack pays 3 to 2 · Dealer stands on all 17s')).toBeTruthy()
})

test('each hand is a labelled cascade with its score', () => {
    const { container } = board({ banker: ['6'], bankerScore: 6, hands: [{ cards: ['10', '9'], score: 19 }] })
    expect(screen.getByRole('list', { name: "Dealer's cards" }).querySelectorAll('li')).toHaveLength(1)
    const yours = screen.getByRole('list', { name: 'Your cards' })
    expect(yours.querySelectorAll('li')).toHaveLength(2)
    expect((yours as HTMLElement).style.getPropertyValue('--count')).toBe('2')
    expect((yours.querySelectorAll('li')[1] as HTMLElement).style.getPropertyValue('--i')).toBe('1')
    expect(scores(container)).toEqual(['6', '19'])
    expect(screen.getByText('You')).toBeTruthy()
})

test('a soft hand shows both totals', () => {
    const { container } = board({ banker: ['ACE'], bankerScore: 11, hands: [{ cards: ['ACE', '6'], score: 17 }] })
    expect(scores(container)).toEqual(['1 / 11', '7 / 17'])
})

test('blackjack and bust are named, and styled', () => {
    const { container } = board({ banker: ['ACE', 'KING'], bankerScore: 'blackjack', hands: [{ cards: ['KING', '6', '9'], score: 'busted' }] })
    const [dealer, player] = Array.from(container.querySelectorAll('.score'))
    expect(dealer.textContent).toBe('Blackjack')
    expect(dealer.classList.contains('score--blackjack')).toBe(true)
    expect(player.textContent).toBe('Bust')
    expect(player.classList.contains('score--bust')).toBe(true)
})

test('a score with no value shows nothing', () => {
    const { container } = board({ banker: ['6'], bankerScore: null, hands: [{ cards: ['2'], score: 2 }] })
    expect(container.querySelector('.score')!.textContent).toBe('')
})

test('new cards animate, and their hand\'s score fades in once they are face up', () => {
    const { container } = board({
        banker: ['6'], bankerScore: 6, hands: [{ cards: ['10', '9'], score: 19 }],
        delays: { player: [[0, 300]], banker: [150] },
    })
    const [dealerScore, playerScore] = Array.from(container.querySelectorAll('.score')) as HTMLElement[]
    expect(playerScore.classList.contains('revealing')).toBe(true)
    expect(playerScore.style.animationDelay).toBe('1100ms') // 300 + slide 450 + flip 350
    expect(dealerScore.style.animationDelay).toBe('950ms')
    expect(container.querySelectorAll('.CardComponent.dealing')).toHaveLength(3)
})

test('cards already on the table don\'t animate and their scores show at once', () => {
    const { container } = board({ banker: ['6'], bankerScore: 6, hands: [{ cards: ['10', '9'], score: 19 }] })
    expect(container.querySelectorAll('.revealing')).toHaveLength(0)
    expect(container.querySelectorAll('.CardComponent.shown')).toHaveLength(3)
})

describe('after a split', () => {
    test('the two hands sit side by side with their stakes, and the active one is marked', () => {
        const { container } = board({
            banker: ['6'], bankerScore: 6, active: 1,
            hands: [{ cards: ['8', '10'], score: 18, stake: 40 }, { cards: ['8', '3'], score: 11 }],
        })
        expect(container.querySelector('.GameBoardComponent--split')).toBeTruthy()
        expect(screen.getByRole('list', { name: 'Your hand 1' }).querySelectorAll('li')).toHaveLength(2)
        expect(screen.getByRole('list', { name: 'Your hand 2' }).querySelectorAll('li')).toHaveLength(2)
        expect(screen.getByText('Hand 1')).toBeTruthy()
        expect(Array.from(container.querySelectorAll('.hand__note')).map(n => n.textContent)).toEqual(['Bet $40', 'Bet $20'])
        const [first, second] = Array.from(container.querySelectorAll('.player-hands > .hand'))
        expect(first.classList.contains('hand--active')).toBe(false)
        expect(second.classList.contains('hand--active')).toBe(true)
        expect(second.getAttribute('aria-current')).toBe('true')
    })

    test('once the round ends each hand shows its result, and none is active', () => {
        const { container } = board({
            banker: ['10', '8'], bankerScore: 18,
            hands: [
                { cards: ['10', '10'], score: 20, winner: 'player', payout: 40 },
                { cards: ['10', '8'], score: 18, winner: 'tie', payout: 20 },
            ],
        })
        expect(Array.from(container.querySelectorAll('.hand__note')).map(r => r.textContent)).toEqual(['Won $40', 'Push $20'])
        expect(container.querySelector('.hand--active')).toBeNull()
    })

    test('a lost hand says so; a hand refunded after a dealer blackjack shows what came back', () => {
        const { container } = board({
            banker: ['10', 'ACE'], bankerScore: 'blackjack',
            hands: [
                { cards: ['9', '10'], score: 19, winner: 'banker', payout: 0 },
                { cards: ['9', '9'], score: 18, winner: 'banker', payout: 20 },
            ],
        })
        expect(Array.from(container.querySelectorAll('.hand__note')).map(r => r.textContent)).toEqual(['Lost', '$20 back'])
    })
})
