import React from 'react'

interface ActionButton {
    label: string,
    onClick: () => void,
    /** Keyboard shortcut shown on the button, e.g. "H" or "Enter". */
    shortcut?: string | null,
}

interface ActionBarProps {
    username: string,
    credits: number,
    /** The bet on the table, or null between hands. */
    pot: number | null,
    message: string,
    buttons: ActionButton[],
    disabled: boolean,
    /** While cards are still being dealt: buttons keep their place but are hidden and can't be used. */
    waiting?: boolean,
}

const money = (amount: number): string =>
    `$${amount.toLocaleString('en-US', { maximumFractionDigits: 2 })}`

/** The player's side of the game: who's playing, their money, the message and the available moves. */
const ActionBar = ({ username, credits, pot, message, buttons, disabled, waiting = false }: ActionBarProps): React.JSX.Element => (
    <section className="panel action-bar" aria-label="Your moves">
        <dl className="stats">
            <div className="stat">
                <dt>Player</dt>
                <dd>{username}</dd>
            </div>
            <div className="stat">
                <dt>Credit</dt>
                <dd>{money(credits)}</dd>
            </div>
            <div className="stat">
                <dt>Bet</dt>
                <dd>{pot === null ? '–' : money(pot)}</dd>
            </div>
        </dl>
        <p className="message" aria-live="polite">{message}</p>
        {buttons.length > 0 &&
            <div className={`buttons${waiting ? ' buttons--waiting' : ''}`} aria-hidden={waiting || undefined}>
                {buttons.map(({ label, onClick, shortcut }) =>
                    <button
                        key={label}
                        type="button"
                        className={`btn${buttons.length === 1 ? ' btn-primary' : ''}`}
                        onClick={onClick}
                        disabled={disabled || waiting}
                        aria-keyshortcuts={shortcut ?? undefined}
                    >
                        {label}
                        {shortcut && <kbd className="key" aria-hidden="true">{shortcut === 'Enter' ? '↵' : shortcut}</kbd>}
                    </button>
                )}
            </div>
        }
        <style jsx>{`
            .action-bar {
                padding: var(--space-4);
                display: flex;
                flex-direction: column;
                gap: var(--space-3);
            }

            .stats {
                margin: 0;
                display: flex;
                gap: var(--space-5);
            }

            .stat dt {
                font-size: 12px;
                text-transform: uppercase;
                letter-spacing: 0.04em;
                color: var(--text-muted);
            }

            .stat dd {
                margin: 0;
                font-weight: 600;
                font-variant-numeric: tabular-nums;
                overflow-wrap: anywhere;
            }

            .message {
                font-size: 18px;
                font-weight: 600;
            }

            .buttons {
                display: flex;
                flex-wrap: wrap;
                gap: var(--space-2);
            }

            .buttons--waiting {
                visibility: hidden;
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

            /* On a phone the bar stays at the bottom of the screen, next to the cards. */
            @media (max-width: 640px) {
                .action-bar {
                    position: sticky;
                    bottom: var(--space-2);
                    z-index: 1;
                    padding: var(--space-3);
                    gap: var(--space-2);
                }

                .message {
                    font-size: 16px;
                }

                .stats {
                    gap: var(--space-4);
                }

                .buttons {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(56px, 1fr));
                }
            }
        `}</style>
    </section>
)

export default ActionBar
