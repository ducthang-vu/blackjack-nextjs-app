import { shortcutFor, actionForKey, chipKey, chipForKey } from '../utils/shortcuts'
import { gameView } from '../game/view'
import { atBetting, dealt, run } from './helpers'

const actions = (state: Parameters<typeof gameView>[0], staged = 0) => gameView(state, 'tester', staged).actions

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

test('chips are 1–4 by value, and Enter deals the chips on the circle', () => {
    expect([10, 50, 100, 500].map(chipKey)).toEqual(['1', '2', '3', '4'])
    expect(['1', '2', '3', '4', '5', 'a'].map(chipForKey)).toEqual([10, 50, 100, 500, undefined, undefined])
    expect(shortcutFor({ type: 'bet', amount: 70 })).toBe('Enter')
    expect(actionForKey('Enter', actions(atBetting(1000), 70))?.event).toEqual({ type: 'bet', amount: 70 })
    expect(actionForKey('Enter', actions(atBetting(1000)))).toBeUndefined() // no chips down yet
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
