/** @jest-environment jsdom */
import React from 'react'
import { render, screen } from '@testing-library/react'
import GameBoard from '../../components/GameBoard'
import { makeCards } from '../../utils/functions'

const noDelays = (player: number, banker: number) => ({ player: Array(player).fill(null), banker: Array(banker).fill(null) })

test('before the first deal the table shows an empty state and the house rules', () => {
    render(<GameBoard bankerCards={[]} playerCards={[]} bankerScore={null} playerScore={null} delays={noDelays(0, 0)} />)
    expect(screen.getByText('No cards on the table')).toBeTruthy()
    expect(screen.getByText('Blackjack pays 3 to 2 · Dealer stands on all 17s')).toBeTruthy()
})

test('each hand is a labelled cascade with its score', () => {
    const { container } = render(
        <GameBoard bankerCards={makeCards('6')} playerCards={makeCards('10', '9')} bankerScore={6} playerScore={19} delays={noDelays(2, 1)} />,
    )
    expect(screen.getByRole('list', { name: "Dealer's cards" }).querySelectorAll('li')).toHaveLength(1)
    const yours = screen.getByRole('list', { name: 'Your cards' })
    expect(yours.querySelectorAll('li')).toHaveLength(2)
    expect((yours as HTMLElement).style.getPropertyValue('--count')).toBe('2')
    expect((yours.querySelectorAll('li')[1] as HTMLElement).style.getPropertyValue('--i')).toBe('1')
    const scores = Array.from(container.querySelectorAll('.score')).map(s => s.textContent)
    expect(scores).toEqual(['6', '19'])
})

test('a soft hand shows both totals', () => {
    const { container } = render(
        <GameBoard bankerCards={makeCards('ACE')} playerCards={makeCards('ACE', '6')} bankerScore={11} playerScore={17} delays={noDelays(2, 1)} />,
    )
    const scores = Array.from(container.querySelectorAll('.score')).map(s => s.textContent)
    expect(scores).toEqual(['1 / 11', '7 / 17'])
})

test('blackjack and bust are named, and styled', () => {
    const { container } = render(
        <GameBoard bankerCards={makeCards('ACE', 'KING')} playerCards={makeCards('KING', '6', '9')} bankerScore="blackjack" playerScore="busted" delays={noDelays(3, 2)} />,
    )
    const [dealer, player] = Array.from(container.querySelectorAll('.score'))
    expect(dealer.textContent).toBe('Blackjack')
    expect(dealer.classList.contains('score--blackjack')).toBe(true)
    expect(player.textContent).toBe('Bust')
    expect(player.classList.contains('score--bust')).toBe(true)
})

test('a score with no value shows nothing', () => {
    const { container } = render(<GameBoard bankerCards={makeCards('6')} playerCards={makeCards('2')} bankerScore={null} playerScore={2} delays={noDelays(1, 1)} />)
    expect(container.querySelector('.score')!.textContent).toBe('')
})

test('new cards animate, and their hand\'s score fades in once they are face up', () => {
    const { container } = render(
        <GameBoard bankerCards={makeCards('6')} playerCards={makeCards('10', '9')} bankerScore={6} playerScore={19}
            delays={{ player: [0, 300], banker: [150] }} />,
    )
    const [dealerScore, playerScore] = Array.from(container.querySelectorAll('.score')) as HTMLElement[]
    expect(playerScore.classList.contains('revealing')).toBe(true)
    expect(playerScore.style.animationDelay).toBe('1100ms') // 300 + slide 450 + flip 350
    expect(dealerScore.style.animationDelay).toBe('950ms')
    expect(container.querySelectorAll('.CardComponent.dealing')).toHaveLength(3)
})

test('cards already on the table don\'t animate and their scores show at once', () => {
    const { container } = render(<GameBoard bankerCards={makeCards('6')} playerCards={makeCards('10', '9')} bankerScore={6} playerScore={19} delays={noDelays(2, 1)} />)
    expect(container.querySelectorAll('.revealing')).toHaveLength(0)
    expect(container.querySelectorAll('.CardComponent.shown')).toHaveLength(3)
})
