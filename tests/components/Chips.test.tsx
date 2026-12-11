/** @jest-environment jsdom */
import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import Chip, { CHIP_COLOURS } from '../../components/Chip'
import ChipRack from '../../components/ChipRack'
import BetSpot from '../../components/BetSpot'
import { removeMatchMedia } from '../dom'

beforeEach(removeMatchMedia)

test('a chip shows its value in its colour', () => {
    const { container } = render(<><Chip value={10} /><Chip value={500} /></>)
    const chips = container.querySelectorAll('.chip')
    expect(Array.from(chips).map(chip => chip.textContent)).toEqual(['10', '500'])
    expect((chips[1] as HTMLElement).style.getPropertyValue('--chip-colour')).toBe(CHIP_COLOURS[500])
    expect(chips[0].getAttribute('aria-hidden')).toBe('true')
})

test('the rack shows a stack per chip value, with its count, and reports clicks with the stack', () => {
    const onChip = jest.fn()
    const { container } = render(<ChipRack available={1000} enabled onChip={onChip} />)
    const counts = Array.from(container.querySelectorAll('.count')).map(count => count.firstChild!.textContent)
    expect(counts).toEqual(['×5', '×3', '×3', '×1'])
    // A stack draws at most five chips, and one faint chip when there are none.
    expect(container.querySelectorAll('[data-chip="10"] .pile__chip')).toHaveLength(5)
    const stack = screen.getByRole('button', { name: 'Bet $500' })
    fireEvent.click(stack)
    expect(onChip).toHaveBeenCalledWith(500, stack)
})

test('stacks with no chips, or all stacks when betting is closed, are disabled', () => {
    const { container, rerender } = render(<ChipRack available={60} enabled onChip={jest.fn()} />)
    const disabled = () => ['$10', '$50', '$100', '$500'].map(name => (screen.getByRole('button', { name: `Bet ${name}` }) as HTMLButtonElement).disabled)
    expect(disabled()).toEqual([false, false, true, true])
    expect(container.querySelectorAll('[data-chip="100"] .pile__chip--empty')).toHaveLength(1)
    rerender(<ChipRack available={60} enabled={false} onChip={jest.fn()} />)
    expect(disabled()).toEqual([true, true, true, true])
})

test('the bet circle: a pile for the bet, its amount, and the take-back badge only when offered', () => {
    const onClear = jest.fn()
    const { container, rerender } = render(<BetSpot amount={null} source={() => null} onClear={onClear} />)
    expect(container.querySelector('.amount')!.textContent).toBe('Place your bet')
    expect(container.querySelector('.pile')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Take back your chips' })).toBeNull()

    rerender(<BetSpot amount={660} source={() => null} onClear={onClear} />)
    expect(container.querySelector('.amount')!.textContent).toBe('$660')
    expect(Array.from(container.querySelectorAll('.pile .chip')).map(chip => chip.textContent)).toEqual(['500', '100', '50', '10'])
    fireEvent.click(screen.getByRole('button', { name: 'Take back your chips' }))
    expect(onClear).toHaveBeenCalled()

    rerender(<BetSpot amount={660} source={() => null} />)
    expect(screen.queryByRole('button', { name: 'Take back your chips' })).toBeNull()
})

test('added chips slide in from their source; with no source, or none added, they just appear', () => {
    const animate = jest.fn()
    HTMLElement.prototype.animate = animate
    try {
        const from = document.body.appendChild(document.createElement('div'))
        const { rerender } = render(<BetSpot amount={50} source={() => null} />)
        expect(animate).not.toHaveBeenCalled() // nowhere to slide from
        rerender(<BetSpot amount={100} source={() => from} />)
        expect(animate).toHaveBeenCalledTimes(1)
        rerender(<BetSpot amount={40} source={() => from} />) // fewer chips: nothing slides
        rerender(<BetSpot amount={null} source={() => from} />)
        expect(animate).toHaveBeenCalledTimes(1)
        from.remove()
    } finally {
        delete (HTMLElement.prototype as { animate?: unknown }).animate
    }
})
