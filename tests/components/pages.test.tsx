/** @jest-environment jsdom */
import React from 'react'
import { render, screen, act } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import Home from '../../pages/index'
import Rules from '../../pages/rules'
import Info from '../../pages/info'
import ErrorPage from '../../pages/_error'
import MyApp from '../../pages/_app'
import Document from '../../pages/_document'
import store from '../../store/store'
import { setUser } from '../../store/slices/userSlice'
import { sessionRestored } from '../../store/actions/session'
import { renderWithStore } from '../dom'

let pathname = '/'
jest.mock('next/router', () => ({ useRouter: () => ({ pathname }) }))
// _document's building blocks only work inside Next's server render; plain stand-ins are enough to check our markup.
jest.mock('next/document', () => ({
    Html: ({ children, ...props }: any) => <html {...props}>{children}</html>,
    Head: ({ children }: any) => <head>{children}</head>,
    Main: () => <main id="__next" />,
    NextScript: () => <script id="next-script" />,
}))

test('home shows nothing until the saved game is checked, then sign-in until there is a player, then the game', () => {
    const { store: s, container } = renderWithStore(<Home />)
    expect(container.querySelector('main')!.textContent).toBe('')
    act(() => { s.dispatch(sessionRestored(null)) })
    expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy()
    act(() => { s.dispatch(setUser('Thang')) })
    expect(screen.getByText('Thang')).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Table' })).toBeTruthy()
})

test('the header marks the current page; the footer credits the author', () => {
    pathname = '/rules'
    renderWithStore(<Rules />)
    const rules = screen.getByRole('link', { name: 'Rules' })
    expect(rules.getAttribute('aria-current')).toBe('page')
    expect(rules.classList.contains('nav-link--active')).toBe(true)
    const play = screen.getByRole('link', { name: 'Play' })
    expect(play.hasAttribute('aria-current')).toBe(false)
    expect(screen.getByText('Made by Thang, 09/2020')).toBeTruthy()
    const github = screen.getByRole('link', { name: 'GitHub' })
    expect(github.getAttribute('href')).toBe('https://github.com/ducthang-vu')
    expect(github.getAttribute('target')).toBe('_blank')
    expect(github.getAttribute('rel')).toBe('noopener noreferrer')
    expect(github.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true')
    const linkedin = screen.getByRole('link', { name: 'LinkedIn' })
    expect(linkedin.getAttribute('href')).toBe('https://www.linkedin.com/in/ducthangvu/')
    expect(linkedin.getAttribute('target')).toBe('_blank')
    expect(linkedin.getAttribute('rel')).toBe('noopener noreferrer')
    expect(linkedin.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true')
    pathname = '/'
})

test('the rules page lists the house rules and keyboard shortcuts', () => {
    renderWithStore(<Rules />)
    expect(screen.getByRole('heading', { name: 'Rules' })).toBeTruthy()
    expect(screen.getByText('You can double down on a first-two-card total of 10 or 11.')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Keyboard' })).toBeTruthy()
})

test('the info page credits the card images', () => {
    renderWithStore(<Info />)
    expect(screen.getByRole('link', { name: 'GNU LGPL v3.0' }).getAttribute('href')).toBe('/cards/LICENSE-LGPL-3.0.txt')
})

describe('error page', () => {
    test('tells a missing page apart from an error, with or without a status code', () => {
        const { unmount } = renderWithStore(<ErrorPage statusCode={404} />)
        expect(screen.getByRole('heading', { name: 'Page not found' })).toBeTruthy()
        unmount()
        const second = renderWithStore(<ErrorPage statusCode={500} />)
        expect(screen.getByText('An unexpected error occurred (500).')).toBeTruthy()
        second.unmount()
        renderWithStore(<ErrorPage />)
        expect(screen.getByText('An unexpected error occurred.')).toBeTruthy()
    })

    test('takes the status code from the response, then the error, else 404', () => {
        expect(ErrorPage.getInitialProps({ res: { statusCode: 500 } } as any)).toEqual({ statusCode: 500 })
        expect(ErrorPage.getInitialProps({ err: { statusCode: 403 } } as any)).toEqual({ statusCode: 403 })
        expect(ErrorPage.getInitialProps({} as any)).toEqual({ statusCode: 404 })
    })
})

test('the app wraps every page in the store, and resumes the saved game once mounted', () => {
    const Page = ({ greeting }: { greeting: string }) => <p>{greeting} {store.getState() ? 'with store' : ''}</p>
    const { unmount } = render(<MyApp Component={Page as any} pageProps={{ greeting: 'Hi' }} router={undefined as any} />)
    expect(screen.getByText('Hi with store')).toBeTruthy()
    expect(store.getState().user.ready).toBe(true)
    unmount()
})

test('the document applies the saved theme before first paint', () => {
    const html = renderToStaticMarkup(<Document />)
    expect(html).toContain('<html lang="en">')
    expect(html).toContain('localStorage.getItem')
    expect(html).toContain('id="__next"')
})
