/** @jest-environment jsdom */
import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import StatsPanel from '../../components/StatsPanel'
import { emptyStats } from '../../game/stats'

const stat = (label: string) => screen.getByText(label).nextElementSibling!.textContent

test('before the first hand: zeros, dashes and no reset', () => {
    render(<StatsPanel stats={emptyStats()} onReset={jest.fn()} onNewGame={jest.fn()} />)
    expect(screen.getByText('Session').tagName).toBe('SUMMARY')
    expect(stat('Hands')).toBe('0')
    expect(stat('Win rate')).toBe('–')
    expect(stat('Net')).toBe('$0')
    expect(stat('Biggest win')).toBe('–')
    expect((screen.getByRole('button', { name: 'Reset stats', hidden: true }) as HTMLButtonElement).disabled).toBe(true)
})

test('after some hands: rate, signed net, biggest win and streaks; reset', () => {
    const onReset = jest.fn()
    const stats = { ...emptyStats(), hands: 3, wins: 2, losses: 1, blackjacks: 1, net: 1250, biggestWin: 1230, streak: 1, bestStreak: 2 }
    const onNewGame = jest.fn()
    render(<StatsPanel stats={stats} onReset={onReset} onNewGame={onNewGame} />)
    expect(stat('Win rate')).toBe('67%')
    expect(stat('Net')).toBe('+$1,250')
    expect(stat('Biggest win')).toBe('$1,230')
    expect(stat('Blackjacks')).toBe('1')
    expect(stat('Streak')).toBe('1')
    expect(stat('Best streak')).toBe('2')
    fireEvent.click(screen.getByRole('button', { name: 'Reset stats', hidden: true }))
    expect(onReset).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name: 'New game', hidden: true }))
    expect(onNewGame).toHaveBeenCalledTimes(1)
})
