import React, { useEffect, useRef } from 'react'

import GameBoard from './GameBoard'
import ActionBar from './ActionBar'
import { useDealAnimation } from './useDealAnimation'

import { useAppDispatch, useAppSelector } from '../store/store'
import { gameView, GameAction } from '../game/view'
import { isAutomaticPhase } from '../game/engine'
import { GamePhases } from '../game/phases'
import { startHand, play, autoAdvance } from '../store/actions/GameActions'
import { CARD_CODES } from '../services/deckService'
import { preloadCardImages } from '../utils/cardImages'
import { shortcutFor, actionForKey } from '../utils/shortcuts'
import { playSound } from '../utils/sound'


interface GameProps {
    username: string
}

/** Pause before each automatic step: the deal, each dealer card, the result. */
const AUTOMATIC_STEP_DELAY_MS = 1500

/** Key presses that belong to whatever has focus, not to the game. */
const isTypingTarget = (target: EventTarget | null): boolean =>
    target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))


const Game = ({ username }:GameProps): React.JSX.Element => {
    const game = useAppSelector(state => state.game)
    const dispatch = useAppDispatch()

    // Message, buttons and pot are worked out from the game state on every render.
    const { message, actions, pot } = gameView(game, username)
    const round = game.round
    const { banker, bankerScore, hands } = round
    const playing = [GamePhases.FirstUserAction, GamePhases.UserAction].includes(round.phase)

    // While new cards slide in and flip, the moves wait, and the message stays as
    // it was so it doesn't give away a card that's still face down.
    const { delays, dealing } = useDealAnimation({ player: hands.map(hand => hand.cards.length), banker: banker.length })
    const lastMessage = useRef(message)
    if (!dealing) lastMessage.current = message
    const shownMessage = dealing ? lastMessage.current : message
    const blocked = dealing || game.pending

    // Each action sends its event to the game; starting a hand may first fetch a shoe.
    const run = ({ event }: GameAction) => {
        if (event.type === 'bet' || (event.type === 'startHand' && event.rebet)) playSound('chip')
        dispatch(event.type === 'startHand' ? startHand(event.rebet) : play(event))
    }

    // Keyboard shortcuts for the actions on offer (see utils/shortcuts.ts).
    const current = useRef({ actions, blocked, run })
    current.current = { actions, blocked, run }
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || isTypingTarget(e.target)) return
            // Enter on a focused button already clicks it.
            if (e.key === 'Enter' && e.target instanceof HTMLButtonElement) return
            const { actions, blocked, run } = current.current
            if (blocked) return
            const action = actionForKey(e.key, actions)
            if (!action) return
            e.preventDefault()
            run(action)
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
    }, [])

    // Fetch every card face up front, so cards are ready when they're dealt.
    useEffect(() => preloadCardImages(CARD_CODES), [])

    // The deal, the dealer's cards and the end of the hand play by themselves,
    // one step per pause. Every change to the hand schedules the next step, and
    // the cleanup cancels a pending one (a new step, or leaving the screen).
    useEffect(() => {
        if (!isAutomaticPhase(round.phase)) return
        const timer = setTimeout(() => dispatch(autoAdvance()), AUTOMATIC_STEP_DELAY_MS)
        return () => clearTimeout(timer)
    }, [round])

    return (
        <div className="game">
            <GameBoard
                bankerCards={banker}
                bankerScore={bankerScore}
                playerHands={hands}
                active={playing ? round.active : null}
                delays={delays}
            />
            <ActionBar
                username={username}
                credits={game.credits}
                pot={pot}
                message={shownMessage}
                buttons={actions.map(action => ({
                    label: action.label,
                    onClick: () => run(action),
                    shortcut: shortcutFor(action.event),
                }))}
                disabled={game.pending}
                waiting={dealing}
            />
            <style jsx>{`
                .game {
                    display: flex;
                    flex-direction: column;
                    gap: var(--space-4);
                }
            `}</style>
        </div>
    )
}

export default Game
