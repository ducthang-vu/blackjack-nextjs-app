/** @jest-environment jsdom */
import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import ActionBar from '../../components/ActionBar'

const base = { username: 'tester', credits: 1000, pot: null, message: 'Hello', buttons: [], disabled: false }

test('shows the player, credit and no bet between hands', () => {
    const { container } = render(<ActionBar {...base} credits={1234.5} />)
    expect(screen.getByText('tester')).toBeTruthy()
    expect(screen.getByText('$1,234.5')).toBeTruthy()
    expect(screen.getByText('–')).toBeTruthy()
    expect(screen.getByText('Hello')).toBeTruthy()
    expect(container.querySelector('.buttons')).toBeNull() // no buttons, no row
})

test('shows the bet on the table', () => {
    render(<ActionBar {...base} pot={20} />)
    expect(screen.getByText('$20')).toBeTruthy()
})

test('a single action is the primary button, with Enter as its key', () => {
    const onClick = jest.fn()
    render(<ActionBar {...base} buttons={[{ label: 'Start new hand', onClick, shortcut: 'Enter' }]} />)
    const button = screen.getByRole('button', { name: /Start new hand/ })
    expect(button.classList.contains('btn-primary')).toBe(true)
    expect(button.getAttribute('aria-keyshortcuts')).toBe('Enter')
    expect(button.querySelector('kbd')!.textContent).toBe('↵')
    fireEvent.click(button)
    expect(onClick).toHaveBeenCalledTimes(1)
})

test('several actions are plain buttons; a missing shortcut shows no key', () => {
    render(<ActionBar {...base} buttons={[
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

test('while cards are dealt the buttons keep their place but are hidden and disabled', () => {
    const { container } = render(<ActionBar {...base} waiting buttons={[{ label: 'Hit', onClick: jest.fn(), shortcut: 'H' }]} />)
    const row = container.querySelector('.buttons')!
    expect(row.classList.contains('buttons--waiting')).toBe(true)
    expect(row.getAttribute('aria-hidden')).toBe('true')
    expect((container.querySelector('button') as HTMLButtonElement).disabled).toBe(true)
})

test('Hint shows the suggested move when asked for, and waits for the cards', () => {
    const onHint = jest.fn()
    const { rerender } = render(<ActionBar {...base} onHint={onHint} />)
    const hint = screen.getByRole('button', { name: /Hint/ })
    expect(hint.getAttribute('aria-keyshortcuts')).toBe('?')
    fireEvent.click(hint)
    expect(onHint).toHaveBeenCalledTimes(1)

    rerender(<ActionBar {...base} onHint={onHint} hint="Stand" />)
    expect(screen.getByRole('status').textContent).toBe('Basic strategy: Stand')
    expect(screen.queryByRole('button', { name: /Hint/ })).toBeNull() // already shown

    rerender(<ActionBar {...base} onHint={onHint} hint="Stand" waiting />)
    expect(screen.queryByRole('status')).toBeNull()
    expect(screen.queryByRole('button', { name: /Hint/ })).toBeNull()
})

test('no Hint button when there is nothing to suggest', () => {
    render(<ActionBar {...base} />)
    expect(screen.queryByRole('button', { name: /Hint/ })).toBeNull()
})

test('buttons are disabled while the game is busy', () => {
    const { container } = render(<ActionBar {...base} disabled buttons={[{ label: 'Hit', onClick: jest.fn() }]} />)
    const row = container.querySelector('.buttons')!
    expect(row.classList.contains('buttons--waiting')).toBe(false)
    expect(row.hasAttribute('aria-hidden')).toBe(false)
    expect((container.querySelector('button') as HTMLButtonElement).disabled).toBe(true)
})
