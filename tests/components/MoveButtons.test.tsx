/** @jest-environment jsdom */
import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import MoveButtons from '../../components/MoveButtons'

test('a single move is the primary button, with Enter as its key', () => {
    const onClick = jest.fn()
    render(<MoveButtons disabled={false} buttons={[{ label: 'Deal $20', onClick, shortcut: 'Enter' }]} />)
    expect(screen.getByRole('group', { name: 'Your moves' })).toBeTruthy()
    const button = screen.getByRole('button', { name: /Deal \$20/ })
    expect(button.classList.contains('btn-primary')).toBe(true)
    expect(button.getAttribute('aria-keyshortcuts')).toBe('Enter')
    expect(button.querySelector('kbd')!.textContent).toBe('↵')
    fireEvent.click(button)
    expect(onClick).toHaveBeenCalledTimes(1)
})

test('several moves are plain buttons; a missing shortcut shows no key', () => {
    render(<MoveButtons disabled={false} buttons={[
        { label: 'Hit', onClick: jest.fn(), shortcut: 'H' },
        { label: 'Other', onClick: jest.fn(), shortcut: null },
        { label: 'Third', onClick: jest.fn() },
    ]} />)
    const hit = screen.getByRole('button', { name: /Hit/ })
    expect(hit.classList.contains('btn')).toBe(true)
    expect(hit.classList.contains('btn-primary')).toBe(false)
    expect(hit.querySelector('kbd')!.textContent).toBe('H')
    const other = screen.getByRole('button', { name: 'Other' })
    expect(other.querySelector('kbd')).toBeNull()
    expect(other.hasAttribute('aria-keyshortcuts')).toBe(false)
})

test('no moves still keeps the row, so the table does not jump', () => {
    const { container } = render(<MoveButtons disabled={false} buttons={[]} />)
    expect(container.querySelector('.buttons')).toBeTruthy()
    expect(container.querySelector('button')).toBeNull()
})

test('while cards are dealt the buttons keep their place but are hidden and disabled', () => {
    const { container } = render(<MoveButtons disabled={false} waiting buttons={[{ label: 'Hit', onClick: jest.fn(), shortcut: 'H' }]} />)
    const row = container.querySelector('.buttons')!
    expect(row.classList.contains('buttons--waiting')).toBe(true)
    expect(row.getAttribute('aria-hidden')).toBe('true')
    expect((container.querySelector('button') as HTMLButtonElement).disabled).toBe(true)
})

test('buttons are disabled while the game is busy', () => {
    const { container } = render(<MoveButtons disabled buttons={[{ label: 'Hit', onClick: jest.fn() }]} />)
    const row = container.querySelector('.buttons')!
    expect(row.classList.contains('buttons--waiting')).toBe(false)
    expect(row.hasAttribute('aria-hidden')).toBe(false)
    expect((container.querySelector('button') as HTMLButtonElement).disabled).toBe(true)
})

test('Double Down has a shorter label for phones, but keeps its full name', () => {
    render(<MoveButtons disabled={false} buttons={[{ label: 'Double Down', onClick: jest.fn(), shortcut: 'D' }]} />)
    const button = screen.getByRole('button', { name: 'Double Down' })
    expect(button.querySelector('.label--long')!.textContent).toBe('Double Down')
    expect(button.querySelector('.label--short')!.textContent).toBe('Double')
})
