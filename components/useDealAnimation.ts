import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { CardCounts, DealDelays, dealDelays, dealFinishTime, DEAL_SLIDE_MS } from '../utils/dealAnimation'
import { playSound } from '../utils/sound'

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

/** Whether the player asked for less motion (follows changes to the setting). */
function usePrefersReducedMotion(): boolean {
    const [reduced, setReduced] = useState(false)
    useEffect(() => {
        const query = window.matchMedia?.(REDUCED_MOTION)
        if (!query) return
        setReduced(query.matches)
        const onChange = () => setReduced(query.matches)
        query.addEventListener('change', onChange)
        return () => query.removeEventListener('change', onChange)
    }, [])
    return reduced
}

interface DealAnimation {
    /** Delay before each card's deal animation; null for cards already on the table. */
    delays: DealDelays,
    /** True while newly dealt cards are still sliding in or flipping. */
    dealing: boolean,
}

/**
 * Tracks which cards are new and when they'll be face up. Cards already on the
 * table when the screen appears (e.g. back from the Rules page) don't count as
 * new. Plays the slide and flip sounds in time with each card.
 */
function useDealAnimation(counts: CardCounts): DealAnimation {
    const seen = useRef<CardCounts>(counts)
    // A split moves the second card to a new hand: each hand keeps one card it
    // already had, and only the cards dealt to them now are new.
    const split = seen.current.player.length > 0 && counts.player.length > seen.current.player.length
    // A new hand clears the table, so counting starts again from zero.
    const before: CardCounts = {
        player: counts.player.map((count, hand) =>
            Math.min(split ? 1 : seen.current.player[hand] ?? 0, count)),
        banker: Math.min(seen.current.banker, counts.banker),
    }
    const delays = dealDelays(before, counts)
    useEffect(() => { seen.current = counts })

    const reduced = usePrefersReducedMotion()
    const finishAt = dealFinishTime(delays)
    const [settled, setSettled] = useState(true)

    // When cards are dealt: wait until they're face up, with a sound for each slide and flip.
    useLayoutEffect(() => {
        if (finishAt === null) {
            setSettled(true)
            return
        }
        const newDelays = [...delays.player.flat(), ...delays.banker].filter((delay): delay is number => delay !== null)
        if (reduced) {
            playSound('flip') // no animation: the cards are simply there
            setSettled(true)
            return
        }
        setSettled(false)
        const timers = newDelays.flatMap(delay => [
            setTimeout(() => playSound('slide'), delay),
            setTimeout(() => playSound('flip'), delay + DEAL_SLIDE_MS),
        ])
        timers.push(setTimeout(() => setSettled(true), finishAt))
        return () => timers.forEach(clearTimeout)
    }, [counts.player.join(), counts.banker])

    // New cards count as dealing from the very render they appear in, so the
    // buttons never flash up before the deal starts.
    const dealing = !reduced && (finishAt !== null || !settled)
    return { delays, dealing }
}

export { useDealAnimation }
