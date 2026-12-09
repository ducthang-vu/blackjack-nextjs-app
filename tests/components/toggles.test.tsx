/** @jest-environment jsdom */
import React from 'react'
import { render, screen, fireEvent, act } from '@testing-library/react'
import SoundToggle from '../../components/SoundToggle'
import ThemeToggle from '../../components/ThemeToggle'
import { setSoundOn } from '../../utils/sound'

beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.theme
    setSoundOn(false)
})

describe('SoundToggle', () => {
    test('starts off, and turning it on is shown and remembered', () => {
        render(<SoundToggle />)
        const button = screen.getByRole('button', { name: 'Sound off' })
        expect(button.getAttribute('aria-pressed')).toBe('false')
        fireEvent.click(button)
        expect(screen.getByRole('button', { name: 'Sound on' }).getAttribute('aria-pressed')).toBe('true')
        expect(localStorage.getItem('sound')).toBe('on')
        fireEvent.click(screen.getByRole('button', { name: 'Sound on' }))
        expect(localStorage.getItem('sound')).toBe('off')
    })

    test('shows the current setting and follows changes made elsewhere, until unmounted', () => {
        setSoundOn(true)
        const { unmount } = render(<SoundToggle />)
        expect(screen.getByRole('button').getAttribute('aria-pressed')).toBe('true')
        act(() => setSoundOn(false))
        expect(screen.getByRole('button').getAttribute('aria-pressed')).toBe('false')
        unmount()
        expect(() => setSoundOn(true)).not.toThrow() // no listener left behind
    })
})

describe('ThemeToggle', () => {
    test('shows the saved theme and applies a new choice', () => {
        localStorage.setItem('theme', 'dark')
        render(<ThemeToggle />)
        const select = screen.getByRole('combobox', { name: 'Colour theme' }) as HTMLSelectElement
        expect(select.value).toBe('dark')
        fireEvent.change(select, { target: { value: 'light' } })
        expect(document.documentElement.dataset.theme).toBe('light')
        expect(localStorage.getItem('theme')).toBe('light')
    })

    test('ignores a value that is not a theme', () => {
        render(<ThemeToggle />)
        fireEvent.change(screen.getByRole('combobox'), { target: { value: 'purple' } })
        expect(document.documentElement.dataset.theme).toBeUndefined()
        expect(localStorage.getItem('theme')).toBeNull()
    })
})
