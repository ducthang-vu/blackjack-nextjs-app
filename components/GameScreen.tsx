import React, { useEffect, useRef, useState } from 'react'

import GameBoard from './GameBoard'
import ActionBar from './ActionBar'
import MoveButtons from './MoveButtons'
import BetSpot from './BetSpot'
import ChipRack from './ChipRack'
import StatsPanel from './StatsPanel'
import { useDealAnimation } from './useDealAnimation'

import { useAppDispatch, useAppSelector } from '../store/store'
import { gameView, GameAction } from '../game/view'
import { isAutomaticPhase, Round } from '../game/engine'
import { MOVE_LABELS } from '../game/strategy'
import { GamePhases } from '../game/phases'
import { startHand, placeBet, play, autoAdvance } from '../store/actions/GameActions'
import { statsReset } from '../store/slices/gameSlice'
import { sessionEnded } from '../store/actions/session'
import { CARD_CODES } from '../services/deckService'
import { preloadCardImages } from '../utils/cardImages'
import { shortcutFor, actionForKey, chipForKey } from '../utils/shortcuts'
import { hasChip } from '../utils/chips'
import { playSound } from '../utils/sound'


interface GameProps {
    username: string
}

const NEW_GAME_WARNING = 'Start a new game? Your name, credit, any bet on the table and your stats will be reset.'

/** Pause before each automatic step: the deal, each dealer card, the result. */
const AUTOMATIC_STEP_DELAY_MS = 1500

/** Key presses that belong to whatever has focus, not to the game. */
const isTypingTarget = (target: EventTarget | null): boolean =>
    target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))


const Game = ({ username }:GameProps): React.JSX.Element => {
    const game = useAppSelector(state => state.game)
    const dispatch = useAppDispatch()

    // The chips the player has put on the circle for the next bet. They leave the
    // player's credit only when the hand is dealt, so they can still be taken back.
    const [staged, setStaged] = useState<number[]>([])
    const stagedTotal = staged.reduce((sum, value) => sum + value, 0)

    // Message, buttons and pot are worked out from the game state on every render.
    const { message, actions, pot, hint, betting } = gameView(game, username, stagedTotal)
    if (!betting && staged.length) setStaged([]) // the bet was placed (or can't be any more)
    const available = game.credits - stagedTotal
    const round = game.round
    const { banker, bankerScore, hands } = round
    const playing = [GamePhases.FirstUserAction, GamePhases.UserAction].includes(round.phase)

    // While new cards slide in and flip, the moves wait, and the message stays as
    // it was so it doesn't give away a card that's still face down.
    const { delays, dealing } = useDealAnimation({ player: hands.map(hand => hand.cards.length), banker: banker.length })
    const lastMessage = useRef(message)
    if (!dealing) lastMessage.current = message
    const shownMessage = dealing ? lastMessage.current : message
    // The stats wait for the cards too, so they don't give the result away.
    const lastStats = useRef(game.stats)
    if (!dealing) lastStats.current = game.stats

    // The hint is shown on request, for the decision it was asked for: any
    // change to the round (a move, the next hand) hides it again.
    const [hintFor, setHintFor] = useState<Round | null>(null)
    const showHint = () => setHintFor(round)
    const blocked = dealing || game.pending
    const canBet = betting && !blocked

    // Chips slide to the bet from the stack clicked, or else from the player's chips.
    const rackRef = useRef<HTMLDivElement>(null)
    const chipSource = useRef<HTMLElement | null>(null)
    const putChip = (value: number, from: HTMLElement | null = null) => {
        if (!canBet || !hasChip(available, value)) return
        chipSource.current = from
        playSound('chip')
        setStaged([...staged, value])
    }
    const takeBack = () => setStaged([])

    // Each action sends its event to the game; starting a hand may first fetch a shoe,
    // and dealing places the chips on the circle as the bet.
    const run = ({ event }: GameAction) => {
        chipSource.current = null
        if (event.type === 'startHand' && event.rebet) playSound('chip')
        dispatch(event.type === 'startHand' ? startHand(event.rebet) : event.type === 'bet' ? placeBet(event.amount) : play(event))
    }

    // Keyboard shortcuts for the actions on offer and the chips (see utils/shortcuts.ts).
    const current = useRef({ actions, blocked, run, hint, showHint, putChip, takeBack, staged })
    current.current = { actions, blocked, run, hint, showHint, putChip, takeBack, staged }
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || isTypingTarget(e.target)) return
            // Enter on a focused button already clicks it.
            if (e.key === 'Enter' && e.target instanceof HTMLButtonElement) return
            const { actions, blocked, run, hint, showHint, putChip, takeBack, staged } = current.current
            if (blocked) return
            if (e.key === '?' && hint) {
                e.preventDefault()
                showHint()
                return
            }
            const chip = chipForKey(e.key)
            if (chip !== undefined) {
                e.preventDefault()
                putChip(chip)
                return
            }
            if (e.key === 'Backspace' && staged.length) {
                e.preventDefault()
                takeBack()
                return
            }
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
                betSpot={
                    <BetSpot
                        amount={pot}
                        source={() => chipSource.current ?? rackRef.current}
                        onClear={staged.length && canBet ? takeBack : undefined}
                    />
                }
                rack={
                    <div ref={rackRef}>
                        <ChipRack available={available} enabled={canBet} onChip={putChip} />
                    </div>
                }
                moves={
                    <MoveButtons
                        buttons={actions.map(action => ({
                            label: action.label,
                            onClick: () => run(action),
                            shortcut: shortcutFor(action.event),
                        }))}
                        disabled={game.pending}
                        waiting={dealing}
                    />
                }
            />
            <ActionBar
                username={username}
                credits={available}
                pot={pot}
                message={shownMessage}
                waiting={dealing}
                hint={hint && hintFor === round ? MOVE_LABELS[hint] : null}
                onHint={hint ? showHint : undefined}
            />
            <StatsPanel
                stats={lastStats.current}
                onReset={() => dispatch(statsReset())}
                onNewGame={() => {
                    if (window.confirm(NEW_GAME_WARNING)) dispatch(sessionEnded())
                }}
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
