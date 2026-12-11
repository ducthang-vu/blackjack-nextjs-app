/** @jest-environment jsdom */
import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import ActionBar from '../../components/ActionBar'

const base = { username: 'tester', credits: 1000, pot: null, message: 'Hello' }

test('shows the player, credit and no bet between hands', () => {
    const { container } = render(<ActionBar {...base} credits={1234.5} />)
    expect(screen.getByText('tester')).toBeTruthy()
    expect(screen.getByText('$1,234.5')).toBeTruthy()
    expect(screen.getByText('–')).toBeTruthy()
    expect(screen.getByText('Hello')).toBeTruthy()
    expect(container.querySelector('button')).toBeNull() // moves live on the table
})

test('shows the bet on the table', () => {
    render(<ActionBar {...base} pot={20} />)
    expect(screen.getByText('$20')).toBeTruthy()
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

