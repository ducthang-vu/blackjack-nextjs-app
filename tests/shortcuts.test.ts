import { shortcutFor, actionForKey } from '../utils/shortcuts'
import { gameView } from '../game/view'
import { atBetting, dealt, run } from './helpers'

const actions = (state: Parameters<typeof gameView>[0]) => gameView(state, 'tester').actions

test('each move has its key', () => {
    expect(shortcutFor({ type: 'hit' })).toBe('H')
    expect(shortcutFor({ type: 'stand' })).toBe('S')
    expect(shortcutFor({ type: 'doubleDown' })).toBe('D')
    expect(shortcutFor({ type: 'surrender' })).toBe('R')
    expect(shortcutFor({ type: 'startHand' })).toBe('Enter')
    expect(shortcutFor({ type: 'split' })).toBe('P')
    expect(shortcutFor({ type: 'startHand', rebet: 1 })).toBe('B')
    expect(shortcutFor({ type: 'startHand', rebet: 2 })).toBe('X')
    expect(shortcutFor({ type: 'newGame', credits: 1000 })).toBe('Enter')
    expect(shortcutFor({ type: 'deal' })).toBeNull()
})

test('bets are 1–5 by size, so a key always means the same bet', () => {
    expect([10, 20, 30, 40, 50].map(amount => shortcutFor({ type: 'bet', amount }))).toEqual(['1', '2', '3', '4', '5'])
    expect(shortcutFor({ type: 'bet', amount: 25 })).toBeNull()

    // With $25 only $10 and $20 are on offer: 2 still means $20, 3 means nothing.
    const offered = actions(atBetting(25))
    expect(actionForKey('2', offered)?.event).toEqual({ type: 'bet', amount: 20 })
    expect(actionForKey('3', offered)).toBeUndefined()
})

test('a key only picks an action that is on offer, upper or lower case', () => {
    const firstMove = actions(dealt({ player: ['10', '6'], dealer: '9' }))
    expect(actionForKey('h', firstMove)?.event).toEqual({ type: 'hit' })
    expect(actionForKey('S', firstMove)?.event).toEqual({ type: 'stand' })
    expect(actionForKey('r', firstMove)?.event).toEqual({ type: 'surrender' })
    expect(actionForKey('d', firstMove)).toBeUndefined() // 16: no Double Down
    expect(actionForKey('1', firstMove)).toBeUndefined() // no bets mid-hand

    const afterHit = actions(run(dealt({ player: ['2', '3'], dealer: '9', next: ['4'] }), { type: 'hit' }))
    expect(actionForKey('r', afterHit)).toBeUndefined() // Surrender is first-action only
})

test('Enter picks the single main action', () => {
    const broke = actions(atBetting(5))
    expect(actionForKey('Enter', broke)?.event).toEqual({ type: 'newGame', credits: 1000 })
    expect(actionForKey('x', broke)).toBeUndefined()
})

export {}
