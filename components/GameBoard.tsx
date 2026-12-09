import React, { useState } from 'react'
import { card as cardInterface } from '../utils/interfaces'
import { scoreLabel } from '../utils/functions'
import { DealDelays, scoreRevealTime } from '../utils/dealAnimation'
import Card from './Card'


/** One of the player's hands, as the board shows it. */
interface BoardHand {
    cards: cardInterface[],
    score: number|string|null,
    stake: number,
    /** Once the round ends: who won the hand, and what it paid. */
    winner: string|null,
    payout: number|null,
}

interface GameBoardProps {
    bankerCards: cardInterface[],
    bankerScore: number|string|null,
    /** The player's hands: one, or two after a split. */
    playerHands: BoardHand[],
    /** The hand being played, or null when the player isn't playing. */
    active: number|null,
    /** Deal animation delays for each card (see useDealAnimation). */
    delays: DealDelays,
}

/** A split hand's result: what it won, or what came back. */
const resultText = ({ winner, payout }: BoardHand): string =>
    winner === 'player' ? `Won $${payout}` : winner === 'tie' ? `Push $${payout}` : payout ? `$${payout} back` : 'Lost'

const scoreText = (score: number|string|null): string =>
    score === 'blackjack' ? 'Blackjack' : score === 'busted' ? 'Bust' : String(score ?? '')

/** A hand's score, shown once its newly dealt cards are face up. */
const Score = ({ score, revealAfter }: { score: number|string|null, revealAfter: number | null }): React.JSX.Element => {
    const [delay] = useState(revealAfter) // fixed when this score first appears
    const tone = score === 'busted' ? ' score--bust' : score === 'blackjack' ? ' score--blackjack' : ''
    return (
        <span
            className={`score${tone}${delay === null ? '' : ' revealing'}`}
            style={delay === null ? undefined : { animationDelay: `${delay}ms` }}
        >
            {scoreText(score)}
            <style jsx>{`
                .score {
                    display: inline-block;
                    min-width: 32px;
                    padding: 0 var(--space-2);
                    border-radius: 999px;
                    background: var(--surface-muted);
                    font-size: 14px;
                    font-weight: 700;
                    line-height: 24px;
                    text-align: center;
                    font-variant-numeric: tabular-nums;
                }

                .score--blackjack {
                    background: var(--accent);
                    color: var(--accent-text);
                }

                .score--bust {
                    color: var(--text-muted);
                    text-decoration: line-through;
                }

                .revealing {
                    animation: score-in 200ms ease-out both;
                }

                @keyframes score-in {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }

                @media (prefers-reduced-motion: reduce) {
                    .revealing {
                        animation: none;
                    }
                }
            `}</style>
        </span>
    )
}

const Hand = ({ label, cardsLabel, cards, score, delays, active = false, note = null }: {
    label: string, cardsLabel: string, cards: cardInterface[], score: number|string|null, delays: (number | null)[],
    active?: boolean, note?: string|null,
}): React.JSX.Element => (
    <div className={`hand${active ? ' hand--active' : ''}`} aria-current={active || undefined}>
        <div className="hand__head">
            <h2 className="hand__label">{label}</h2>
            <Score key={String(score)} score={scoreLabel(cards, score)} revealAfter={scoreRevealTime(delays)} />
        </div>
        {note && <p className="hand__note">{note}</p>}
        {/* Cascade, as dealt at a casino: each card on top of the previous one,
            a little lower and to the right, so every card's corner stays visible. */}
        <ul className="hand__cards" aria-label={cardsLabel} style={{ '--count': cards.length } as React.CSSProperties}>
            {cards.map((card, index) =>
                <li key={index} style={{ '--i': index } as React.CSSProperties}>
                    <Card card={card} dealDelay={delays[index]} />
                </li>
            )}
        </ul>
        <style jsx>{`
            .hand {
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: var(--space-2);
            }

            .hand__head {
                display: flex;
                align-items: center;
                justify-content: center;
                flex-wrap: wrap;
                gap: var(--space-1) var(--space-2);
            }

            .hand--active .hand__label {
                color: var(--accent);
            }

            .hand__note {
                font-size: 13px;
                font-weight: 600;
                white-space: nowrap;
            }

            .hand__label {
                font-size: 13px;
                font-weight: 600;
                text-transform: uppercase;
                letter-spacing: 0.06em;
                color: var(--text-muted);
                white-space: nowrap;
            }

            /* The box is one card wide and centred, so the first card is centred and
               stays put; later cards overlap down and to the right of it. It reserves
               room for a few cards so a growing hand doesn't move anything else. */
            .hand__cards {
                position: relative;
                width: var(--card-width);
                height: calc(var(--card-height) + (var(--count) - 1) * var(--stack-dy));
                min-height: var(--stack-reserve);
            }

            .hand__cards li {
                position: absolute;
                left: calc(var(--i) * var(--stack-dx));
                top: calc(var(--i) * var(--stack-dy));
            }
        `}</style>
    </div>
)

const GameBoard = (
    {
        bankerCards,
        bankerScore,
        playerHands,
        active,
        delays
    }:GameBoardProps):React.JSX.Element => {
    const split = playerHands.length > 1

    return (
            <section className={`GameBoardComponent panel${split ? ' GameBoardComponent--split' : ''}`} aria-label="Table">
                {playerHands.length ?
                    <div className="hands">
                        <Hand label="Dealer" cardsLabel="Dealer's cards" cards={bankerCards} score={bankerScore} delays={delays.banker} />
                        {split ?
                            <div className="player-hands">
                                {playerHands.map((hand, index) =>
                                    <Hand
                                        key={index}
                                        label={`Hand ${index + 1}`}
                                        cardsLabel={`Your hand ${index + 1}`}
                                        cards={hand.cards}
                                        score={hand.score}
                                        delays={delays.player[index]}
                                        active={index === active}
                                        note={hand.winner ? resultText(hand) : `Bet $${hand.stake}`}
                                    />
                                )}
                            </div> :
                            <Hand label="You" cardsLabel="Your cards" cards={playerHands[0].cards} score={playerHands[0].score} delays={delays.player[0]} />
                        }
                    </div> :
                    <div className="empty">
                        <p className="empty__title">No cards on the table</p>
                        <p className="empty__text">Start a hand and place a bet to deal.</p>
                    </div>
                }
                <p className="house-rules">Blackjack pays 3 to 2 · Dealer stands on all 17s</p>
                <style jsx>{`
                    .GameBoardComponent {
                        --card-height: 120px;
                        --card-width: calc(var(--card-height) * 0.75);
                        /* Each card in a cascade sits this far right of and below the previous one. */
                        --stack-dx: calc(var(--card-height) * 0.13);
                        --stack-dy: calc(var(--card-height) * 0.23);
                        /* Room kept for a four-card hand, so most hands never change the table's height. */
                        --stack-reserve: calc(var(--card-height) + 3 * var(--stack-dy));
                        position: relative;
                        padding: var(--space-5);
                        display: flex;
                        flex-direction: column;
                        gap: var(--space-5);
                        /* Two reserved hands, their labels, and the house rules: as tall as a dealt table. */
                        min-height: calc(2 * var(--stack-reserve) + 190px);
                    }

                    .hands {
                        display: flex;
                        flex-direction: column;
                        gap: var(--space-5);
                    }

                    /* After a split: the two hands side by side, each with room for its cascade. */
                    .player-hands {
                        display: flex;
                        justify-content: center;
                        gap: var(--space-5);
                    }

                    .player-hands > :global(.hand) {
                        min-width: calc(var(--card-width) + 3 * var(--stack-dx) + 2 * var(--space-2));
                        padding: var(--space-2);
                        border-radius: var(--radius);
                    }

                    .player-hands > :global(.hand--active) {
                        box-shadow: 0 0 0 2px var(--accent);
                    }

                    .empty {
                        flex: 1;
                        display: flex;
                        flex-direction: column;
                        align-items: center;
                        justify-content: center;
                        gap: var(--space-1);
                        text-align: center;
                    }

                    .empty__title {
                        font-weight: 600;
                    }

                    .empty__text,
                    .house-rules {
                        color: var(--text-muted);
                    }

                    .house-rules {
                        margin-top: auto;
                        font-size: 13px;
                        text-align: center;
                    }

                    /* Phones are narrow but short: the two hands sit side by side, so neither
                       can push the other down and the table plus action bar fit on one screen. */
                    @media (max-width: 640px) {
                        .GameBoardComponent {
                            --card-height: 100px;
                            padding: var(--space-4);
                            gap: var(--space-4);
                            min-height: calc(var(--stack-reserve) + 110px);
                        }

                        .hands {
                            flex-direction: row;
                            gap: var(--space-3);
                        }

                        .hands > :global(*) {
                            flex: 1;
                            min-width: 0;
                        }

                        /* Three cascades in a row: smaller cards so they fit. */
                        .GameBoardComponent--split {
                            --card-height: 76px;
                        }

                        .GameBoardComponent--split .hands > :global(.player-hands) {
                            flex: 2;
                        }

                        .player-hands {
                            gap: var(--space-2);
                        }

                        .player-hands > :global(.hand) {
                            min-width: 0;
                            flex: 1;
                        }
                    }
                `}
                </style>
            </section>
        )
}

export default GameBoard
