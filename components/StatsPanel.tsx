import React from 'react'
import { SessionStats, winRate } from '../game/stats'

interface StatsPanelProps {
    stats: SessionStats,
    onReset: () => void,
}

const money = (amount: number): string =>
    `${amount < 0 ? '−' : ''}$${Math.abs(amount).toLocaleString('en-US', { maximumFractionDigits: 2 })}`

const signed = (amount: number): string => amount > 0 ? `+${money(amount)}` : money(amount)

/** This session's results, folded away until opened. */
const StatsPanel = ({ stats, onReset }: StatsPanelProps): React.JSX.Element => {
    const rate = winRate(stats)
    const items: [string, string][] = [
        ['Hands', String(stats.hands)],
        ['Win rate', rate === null ? '–' : `${Math.round(rate * 100)}%`],
        ['Net', signed(stats.net)],
        ['Wins', String(stats.wins)],
        ['Losses', String(stats.losses)],
        ['Pushes', String(stats.pushes)],
        ['Blackjacks', String(stats.blackjacks)],
        ['Surrenders', String(stats.surrenders)],
        ['Biggest win', stats.biggestWin ? money(stats.biggestWin) : '–'],
        ['Streak', String(stats.streak)],
        ['Best streak', String(stats.bestStreak)],
    ]
    return (
        <details className="panel stats-panel">
            <summary>Session stats</summary>
            <dl className="grid">
                {items.map(([label, value]) =>
                    <div key={label} className="item">
                        <dt>{label}</dt>
                        <dd>{value}</dd>
                    </div>
                )}
            </dl>
            <button type="button" className="btn" onClick={onReset} disabled={!stats.hands}>Reset stats</button>
            <style jsx>{`
                .stats-panel {
                    padding: var(--space-3) var(--space-4);
                }

                summary {
                    cursor: pointer;
                    font-weight: 600;
                }

                .grid {
                    margin: var(--space-3) 0;
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
                    gap: var(--space-3);
                }

                dt {
                    font-size: 12px;
                    text-transform: uppercase;
                    letter-spacing: 0.04em;
                    color: var(--text-muted);
                }

                dd {
                    margin: 0;
                    font-weight: 600;
                    font-variant-numeric: tabular-nums;
                }
            `}</style>
        </details>
    )
}

export default StatsPanel
