/** @jest-environment jsdom */
import React from 'react'
import { render, screen, fireEvent, act } from '@testing-library/react'
import SoundToggle from '../../components/SoundToggle'
import ThemeToggle, { nextTheme } from '../../components/ThemeToggle'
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
    test('shows the saved theme, and each click moves to the next one and remembers it', () => {
        localStorage.setItem('theme', 'light')
        render(<ThemeToggle />)
        const button = screen.getByRole('button', { name: 'Theme: Light' })
        expect(button.getAttribute('title')).toBe('Theme: Light (switch to Dark)')
        fireEvent.click(button)
        expect(screen.getByRole('button', { name: 'Theme: Dark' })).toBeTruthy()
        expect(document.documentElement.dataset.theme).toBe('dark')
        expect(localStorage.getItem('theme')).toBe('dark')
        fireEvent.click(button)
        expect(screen.getByRole('button', { name: 'Theme: System' })).toBeTruthy()
        expect(document.documentElement.dataset.theme).toBeUndefined()
        expect(localStorage.getItem('theme')).toBe('system')
        fireEvent.click(button)
        expect(document.documentElement.dataset.theme).toBe('light')
    })

    test('starts at System when nothing is saved', () => {
        render(<ThemeToggle />)
        expect(screen.getByRole('button', { name: 'Theme: System' }).getAttribute('title')).toBe('Theme: System (switch to Light)')
    })
})

test('nextTheme cycles System, Light, Dark', () => {
    expect([nextTheme('system'), nextTheme('light'), nextTheme('dark')]).toEqual(['light', 'dark', 'system'])
})
