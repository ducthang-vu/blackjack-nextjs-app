/** @jest-environment jsdom */
import React from 'react'
import { screen, fireEvent } from '@testing-library/react'
import SignIn from '../../components/SignIn'
import { renderWithStore } from '../dom'

test('Play is disabled until a name is typed', () => {
    renderWithStore(<SignIn />)
    const play = screen.getByRole('button', { name: 'Play' }) as HTMLButtonElement
    expect(play.disabled).toBe(true)
    fireEvent.change(screen.getByLabelText('Your name'), { target: { value: 'Thang' } })
    expect(play.disabled).toBe(false)
})

test('signing in sets the name (trimmed) and starts a game with $1000', () => {
    const { store } = renderWithStore(<SignIn />)
    fireEvent.change(screen.getByLabelText('Your name'), { target: { value: '  Thang  ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Play' }))
    expect(store.getState().user.username).toBe('Thang')
    expect(store.getState().game.credits).toBe(1000)
})

test('a name of only spaces does nothing, even if the form is submitted', () => {
    const { store, container } = renderWithStore(<SignIn />)
    fireEvent.change(screen.getByLabelText('Your name'), { target: { value: '   ' } })
    fireEvent.submit(container.querySelector('form')!)
    expect(store.getState().user.username).toBeNull()
})
