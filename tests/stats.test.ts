import { emptyStats, recordRound, winRate, SessionStats } from '../game/stats'
import { transition, automaticEvent, GameState } from '../game/engine'
import { run, dealt } from './helpers'

/** Plays the automatic steps, as the timer would. */
const playOut = (state: GameState) => {
    let next = state
    for (let event = automaticEvent(next); event; event = automaticEvent(next)) next = transition(next, event)
    return next
}

const record = (state: GameState, stats: SessionStats = emptyStats()) => recordRound(stats, playOut(state).round)

const win = () => run(dealt({ player: ['10', '9'], dealer: '6', next: ['10', '2'] }), { type: 'stand' }) // 19 v 18
const loss = () => run(dealt({ player: ['10', '7'], dealer: '6', next: ['10', '2'] }), { type: 'stand' }) // 17 v 18
const push = () => run(dealt({ player: ['10', '8'], dealer: '6', next: ['2', '10'] }), { type: 'stand' }) // 18 v 18

test('no hands yet', () => {
    expect(emptyStats()).toEqual({
        hands: 0, wins: 0, losses: 0, pushes: 0, blackjacks: 0, surrenders: 0,
        net: 0, biggestWin: 0, streak: 0, bestStreak: 0,
    })
    expect(winRate(emptyStats())).toBeNull()
})

test('a win, a loss and a push', () => {
    expect(record(win())).toMatchObject({ hands: 1, wins: 1, net: 20, biggestWin: 20, streak: 1, bestStreak: 1 })
    expect(record(loss())).toMatchObject({ hands: 1, losses: 1, net: -20, biggestWin: 0, streak: 0 })
    expect(record(push())).toMatchObject({ hands: 1, pushes: 1, net: 0 })
})

test('a blackjack counts as a win and a blackjack', () => {
    const stats = record(dealt({ player: ['ACE', 'KING'], dealer: '6' }))
    expect(stats).toMatchObject({ hands: 1, wins: 1, blackjacks: 1, net: 30, biggestWin: 30 })
})

test('a surrender', () => {
    const stats = record(run(dealt({ player: ['10', '6'], dealer: 'KING' }), { type: 'surrender' }))
    expect(stats).toMatchObject({ hands: 1, surrenders: 1, wins: 0, losses: 0, net: -10, streak: 0 })
})

test('a doubled win counts the whole stake', () => {
    const state = run(dealt({ player: ['6', '5'], dealer: '6', next: ['10', '10', '2'] }), { type: 'doubleDown' }) // 21 v 18
    expect(record(state)).toMatchObject({ wins: 1, net: 40, biggestWin: 40 })
})

test('split hands count on their own; the net is for the round', () => {
    // 8s split v 6: hand 1 8+10 = 18, hand 2 8+9 = 17; the dealer makes 6+10+2 = 18.
    const state = run(
        dealt({ player: ['8', '8'], dealer: '6', next: ['10', '9', '10', '2'] }),
        { type: 'split' }, { type: 'stand' }, { type: 'stand' },
    )
    expect(record(state)).toMatchObject({ hands: 2, pushes: 1, losses: 1, net: -20 })
})

test('a dealer blackjack after a double only costs the original bet', () => {
    const state = run(dealt({ player: ['6', '5'], dealer: 'KING', next: ['10', 'ACE'] }), { type: 'doubleDown' })
    expect(record(state)).toMatchObject({ losses: 1, net: -20 })
})

test('streaks: a loss ends one, a push leaves it as it is', () => {
    let stats = emptyStats()
    for (const round of [win, win, push, win, loss, win]) stats = record(round(), stats)
    expect(stats).toMatchObject({ hands: 6, wins: 4, losses: 1, pushes: 1, streak: 1, bestStreak: 3, net: 60 })
    expect(winRate(stats)).toBeCloseTo(4 / 6)
})

test('the biggest win is the best single round', () => {
    let stats = record(win())
    stats = record(dealt({ player: ['ACE', 'KING'], dealer: '6' }), stats)
    stats = record(win(), stats)
    expect(stats.biggestWin).toBe(30)
})
