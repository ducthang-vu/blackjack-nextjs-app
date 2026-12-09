/** @jest-environment jsdom */
import React from 'react'
import { render } from '@testing-library/react'
import Card from '../../components/Card'

const king = { code: 'KH', value: 'KING', suit: 'HEARTS', image: '' }

test('a card already on the table is simply shown, face up, with its picture and label', () => {
    const { container } = render(<Card card={king} />)
    const card = container.querySelector('.CardComponent') as HTMLElement
    expect(card.classList.contains('shown')).toBe(true)
    expect(card.getAttribute('style')).toBeNull()
    const img = container.querySelector('img')!
    expect(img.getAttribute('src')).toBe('/cards/KH.webp')
    expect(img.getAttribute('alt')).toBe('king of hearts')
})

test('a dealt card starts at the top centre of the table', () => {
    const table = document.createElement('div')
    table.className = 'GameBoardComponent'
    document.body.appendChild(table)
    table.getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 300 } as DOMRect)

    const { container } = render(<Card card={king} dealDelay={150} />, { container: table })
    const card = container.querySelector('.CardComponent') as HTMLElement
    expect(card.classList.contains('dealing')).toBe(true)
    // jsdom lays nothing out, so the card is at 0,0: the offset is to the table's top centre (+8 px).
    expect(card.style.getPropertyValue('--from-x')).toBe('200px')
    expect(card.style.getPropertyValue('--from-y')).toBe('8px')
    expect(card.style.getPropertyValue('--delay')).toBe('150ms')
    table.remove()
})

test('a dealt card outside a table slides in from just above its place', () => {
    const { container } = render(<Card card={king} dealDelay={0} />)
    const card = container.querySelector('.CardComponent') as HTMLElement
    expect(card.classList.contains('dealing')).toBe(true)
    expect(card.style.getPropertyValue('--from-x')).toBe('0px')
    expect(card.style.getPropertyValue('--from-y')).toBe('-60px')
})
