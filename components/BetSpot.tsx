import React, { useLayoutEffect, useRef } from 'react'
import Chip from './Chip'
import { betChips } from '../utils/chips'

interface BetSpotProps {
    /** The credits on the table, or null when there are none. */
    amount: number | null,
    /** Where chips that are added come from (the stack clicked, or the player's chips), for their slide in. */
    source: () => HTMLElement | null,
    /** Takes the chips back; offered while the bet can still change. */
    onClear?: () => void,
}

/** How long a chip takes to slide from the player's chips to the bet. */
const SLIDE_MS = 350

/** At most this many chips are drawn in the pile. */
const MAX_DRAWN = 12

const reducedMotion = (): boolean =>
    typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Slides `chip` in from `from`: it starts over `from` and moves to where it is. */
function slideIn(chip: HTMLElement, from: HTMLElement) {
    if (typeof chip.animate !== 'function' || reducedMotion()) return
    const start = from.getBoundingClientRect()
    const end = chip.getBoundingClientRect()
    const dx = start.left + start.width / 2 - (end.left + end.width / 2)
    const dy = start.top + start.height / 2 - (end.top + end.height / 2)
    chip.animate(
        [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }],
        { duration: SLIDE_MS, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
    )
}

/** The betting circle in the middle of the table, with the bet on it as a pile of chips. */
const BetSpot = ({ amount, source, onClear }: BetSpotProps): React.JSX.Element => {
    const chips = betChips(amount ?? 0).slice(0, MAX_DRAWN)
    const top = useRef<HTMLSpanElement>(null)
    const shown = useRef(amount ?? 0)

    // When chips are added, the top chip slides in from where they came from.
    useLayoutEffect(() => {
        const before = shown.current
        shown.current = amount ?? 0
        const from = source()
        if ((amount ?? 0) > before && top.current && from) slideIn(top.current, from)
    }, [amount])

    return (
        <div className="spot" aria-label="Bet on the table" role="group">
            <div className="ring">
                {chips.length > 0 &&
                    <span className="pile" style={{ '--drawn': chips.length } as React.CSSProperties}>
                        {chips.map((value, index) =>
                            <span
                                key={index}
                                ref={index === chips.length - 1 ? top : undefined}
                                className="pile__chip"
                                style={{ '--i': index } as React.CSSProperties}
                            >
                                <Chip value={value} />
                            </span>
                        )}
                    </span>
                }
                {onClear && amount ?
                    <button type="button" className="clear" onClick={onClear} aria-label="Take back your chips" aria-keyshortcuts="Backspace">×</button> :
                    null
                }
            </div>
            <p className="amount">{amount ? `$${amount}` : 'Place your bet'}</p>
            <style jsx>{`
                .spot {
                    --chip-size: 44px;
                    --chip-lift: 4px;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: var(--space-1);
                }

                .ring {
                    position: relative;
                    display: grid;
                    place-items: end center;
                    width: 72px;
                    height: 72px;
                    padding-bottom: 12px;
                    border-radius: 50%;
                    border: 2px dashed color-mix(in srgb, var(--text-muted) 55%, transparent);
                }

                .pile {
                    position: relative;
                    width: var(--chip-size);
                    height: calc(var(--chip-size) + (var(--drawn) - 1) * var(--chip-lift));
                }

                .pile__chip {
                    position: absolute;
                    left: 0;
                    bottom: calc(var(--i) * var(--chip-lift));
                }

                .amount {
                    font-size: 13px;
                    font-weight: 600;
                    color: var(--text-muted);
                    font-variant-numeric: tabular-nums;
                }

                /* A small badge on the ring's edge: takes the chips back before the deal. */
                .clear {
                    position: absolute;
                    top: -4px;
                    right: -4px;
                    z-index: 1;
                    display: grid;
                    place-items: center;
                    width: 22px;
                    height: 22px;
                    padding: 0;
                    border-radius: 50%;
                    border: 1px solid var(--border);
                    background: var(--surface);
                    color: var(--text);
                    font: inherit;
                    font-size: 15px;
                    font-weight: 600;
                    line-height: 1;
                    cursor: pointer;
                    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
                }

                .clear:hover {
                    border-color: var(--text-muted);
                }

                @media (max-width: 640px) {
                    .spot {
                        --chip-size: 38px;
                        --chip-lift: 3px;
                    }

                    .ring {
                        width: 60px;
                        height: 60px;
                        padding-bottom: 9px;
                    }
                }
            `}</style>
        </div>
    )
}

export default BetSpot
export { SLIDE_MS }
