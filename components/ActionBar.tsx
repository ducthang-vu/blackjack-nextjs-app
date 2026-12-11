import React from 'react'

interface ActionBarProps {
    username: string,
    credits: number,
    /** The bet on the table, or null between hands. */
    pot: number | null,
    message: string,
    /** While cards are still being dealt: the hint waits for them. */
    waiting?: boolean,
    /** The suggested move, once asked for; null while it isn't shown. */
    hint?: string | null,
    /** Shows the suggested move; the Hint button is offered only when this is given. */
    onHint?: () => void,
}

const money = (amount: number): string =>
    `$${amount.toLocaleString('en-US', { maximumFractionDigits: 2 })}`

/** The player's side of the game: who's playing, their money, the message and the hint. */
const ActionBar = ({ username, credits, pot, message, waiting = false, hint = null, onHint }: ActionBarProps): React.JSX.Element => (
    <section className="panel action-bar" aria-label="Game status">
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
        <div className="message-row">
            <p className="message" aria-live="polite">{message}</p>
            {onHint && !waiting && !hint &&
                <button type="button" className="hint-button" onClick={onHint} aria-keyshortcuts="?">
                    Hint<kbd className="key" aria-hidden="true">?</kbd>
                </button>
            }
        </div>
        {hint && !waiting && <p className="hint" role="status">Basic strategy: <strong>{hint}</strong></p>}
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

            .message-row {
                display: flex;
                align-items: baseline;
                justify-content: space-between;
                gap: var(--space-3);
            }

            .message {
                font-size: 18px;
                font-weight: 600;
            }

            .hint-button {
                flex: none;
                border: none;
                background: none;
                padding: 0;
                color: var(--accent);
                font: inherit;
                font-size: 14px;
                font-weight: 600;
                cursor: pointer;
            }

            .hint-button:hover {
                text-decoration: underline;
            }

            .hint {
                margin: 0;
                color: var(--text-muted);
            }

            .hint strong {
                color: var(--text);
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

            @media (max-width: 640px) {
                .action-bar {
                    padding: var(--space-3);
                    gap: var(--space-2);
                }

                .message {
                    font-size: 16px;
                }

                .stats {
                    gap: var(--space-4);
                }
            }
        `}</style>
    </section>
)

export default ActionBar
