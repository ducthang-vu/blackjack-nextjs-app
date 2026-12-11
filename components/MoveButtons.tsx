import React from 'react'

interface MoveButton {
    label: string,
    onClick: () => void,
    /** Keyboard shortcut shown on the button, e.g. "H" or "Enter". */
    shortcut?: string | null,
}

interface MoveButtonsProps {
    buttons: MoveButton[],
    disabled: boolean,
    /** While cards are still being dealt: buttons keep their place but are hidden and can't be used. */
    waiting?: boolean,
}

/** Shorter labels for a phone, where five moves share one row. */
const SHORT_LABELS: Record<string, string> = { 'Double Down': 'Double' }

/** The player's moves (Deal, Hit, Stand…), on the table next to their chips. */
const MoveButtons = ({ buttons, disabled, waiting = false }: MoveButtonsProps): React.JSX.Element => (
    <div
        className={`buttons${waiting ? ' buttons--waiting' : ''}`}
        role="group"
        aria-label="Your moves"
        aria-hidden={waiting || undefined}
    >
        {buttons.map(({ label, onClick, shortcut }) =>
            <button
                key={label}
                type="button"
                className={`btn${buttons.length === 1 ? ' btn-primary' : ''}`}
                onClick={onClick}
                disabled={disabled || waiting}
                aria-keyshortcuts={shortcut ?? undefined}
                aria-label={SHORT_LABELS[label] ? label : undefined}
            >
                {SHORT_LABELS[label] ?
                    <>
                        <span className="label--long">{label}</span>
                        <span className="label--short" aria-hidden="true">{SHORT_LABELS[label]}</span>
                    </> :
                    label
                }
                {shortcut && <kbd className="key" aria-hidden="true">{shortcut === 'Enter' ? '↵' : shortcut}</kbd>}
            </button>
        )}
        <style jsx>{`
            .buttons {
                display: flex;
                flex-wrap: wrap;
                justify-content: center;
                gap: var(--space-2);
                /* Keeps the row's height when there's nothing to do, so the table doesn't jump. */
                min-height: 40px;
            }

            .buttons--waiting {
                visibility: hidden;
            }

            .label--short {
                display: none;
            }

            /* Key hints only where there's a keyboard and a precise pointer. */
            .key {
                display: none;
                margin-left: var(--space-2);
                min-width: 18px;
                padding: 0 4px;
                border-radius: 4px;
                border: 1px solid currentColor;
                font: inherit;
                font-size: 11px;
                line-height: 16px;
                opacity: 0.55;
            }

            @media (hover: hover) and (pointer: fine) {
                .key {
                    display: inline-block;
                }
            }

            /* On a phone the moves share one row, each as wide as its label needs. */
            @media (max-width: 640px) {
                .buttons {
                    flex-wrap: nowrap;
                    gap: 6px;
                }

                .buttons .btn {
                    flex: 1 1 auto;
                    min-width: 0;
                    padding-inline: var(--space-2);
                    white-space: nowrap;
                    font-size: 14px;
                }

                .label--long {
                    display: none;
                }

                .label--short {
                    display: inline;
                }

                /* No room for key hints next to five moves. */
                .key {
                    display: none;
                }
            }
        `}</style>
    </div>
)

export default MoveButtons
