import React from 'react'
import Chip from './Chip'
import { chipStacks } from '../utils/chips'
import { chipKey } from '../utils/shortcuts'

interface ChipRackProps {
    /** The player's credit not yet on the table, shown as stacks of chips. */
    available: number,
    /** Whether chips can be put down now. */
    enabled: boolean,
    /** A chip was clicked; `from` is its stack, for the chip's slide to the bet. */
    onChip: (value: number, from: HTMLElement) => void,
}

/** At most this many chips are drawn in a stack; the count says how many there are. */
const MAX_DRAWN = 5

/** The player's chips, in front of their cards: one stack per chip value, together worth their credit. */
const ChipRack = ({ available, enabled, onChip }: ChipRackProps): React.JSX.Element => (
    <div className="rack" role="group" aria-label="Your chips">
        {chipStacks(available).map(({ value, count }) => {
            const usable = enabled && count > 0
            return (
                <button
                    key={value}
                    type="button"
                    className="stack"
                    data-chip={value}
                    disabled={!usable}
                    aria-label={`Bet $${value}`}
                    aria-keyshortcuts={chipKey(value)}
                    onClick={event => onChip(value, event.currentTarget)}
                >
                    <span className="pile" style={{ '--drawn': Math.max(1, Math.min(count, MAX_DRAWN)) } as React.CSSProperties}>
                        {Array.from({ length: Math.max(1, Math.min(count, MAX_DRAWN)) }, (_, index) =>
                            <span key={index} className={`pile__chip${count === 0 ? ' pile__chip--empty' : ''}`} style={{ '--i': index } as React.CSSProperties}>
                                <Chip value={value} />
                            </span>
                        )}
                    </span>
                    <span className="count">
                        {`×${count}`}
                        <kbd className="key" aria-hidden="true">{chipKey(value)}</kbd>
                    </span>
                </button>
            )
        })}
        <style jsx>{`
            .rack {
                --chip-size: 44px;
                --chip-lift: 4px;
                display: flex;
                justify-content: center;
                /* Stacks stand on a common baseline, so short ones sit low, not hang from the top. */
                align-items: flex-end;
                gap: var(--space-3);
            }

            .stack {
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 2px;
                padding: 0;
                border: none;
                background: none;
                color: var(--text-muted);
                font: inherit;
                cursor: pointer;
                -webkit-tap-highlight-color: transparent;
            }

            .stack:disabled {
                cursor: default;
            }

            .stack:disabled .pile {
                opacity: 0.45;
            }

            .stack:focus-visible {
                outline: 2px solid var(--accent);
                outline-offset: 4px;
                border-radius: var(--radius-small);
            }

            /* A pile: each chip a little higher than the one below it. */
            .pile {
                position: relative;
                width: var(--chip-size);
                height: calc(var(--chip-size) + (var(--drawn) - 1) * var(--chip-lift));
                transition: transform 120ms ease-out;
            }

            .stack:not(:disabled):hover .pile {
                transform: translateY(-3px);
            }

            .stack:not(:disabled):active .pile {
                transform: translateY(0);
            }

            .pile__chip {
                position: absolute;
                left: 0;
                bottom: calc(var(--i) * var(--chip-lift));
            }

            .pile__chip--empty {
                opacity: 0.4;
            }

            .count {
                font-size: 12px;
                font-weight: 600;
                font-variant-numeric: tabular-nums;
            }

            /* Key hints only where there's a keyboard and a precise pointer. */
            .key {
                display: none;
                margin-left: 4px;
                padding: 0 3px;
                border-radius: 3px;
                border: 1px solid currentColor;
                font: inherit;
                font-size: 10px;
                line-height: 13px;
                opacity: 0.7;
            }

            @media (hover: hover) and (pointer: fine) {
                .key {
                    display: inline-block;
                }
            }

            @media (max-width: 640px) {
                .rack {
                    --chip-size: 38px;
                    --chip-lift: 3px;
                    gap: var(--space-2);
                }
            }

            @media (prefers-reduced-motion: reduce) {
                .pile {
                    transition: none;
                }
            }
        `}</style>
    </div>
)

export default ChipRack
