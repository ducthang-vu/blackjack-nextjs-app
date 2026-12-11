import { Page, expect } from '@playwright/test'
import { CARD_CODES } from '../services/deckService'
import { SHOE_DECKS, BURN_CARDS } from '../game/engine'
import { CHIP_VALUES } from '../utils/betting'

/**
 * Makes the next shoe deal `codes` first (after the 20-card burn), e.g.
 * ['2C', '0H', '6S', '9D', ...] for: deal burn, your card, dealer's card, your card, then later cards.
 *
 * The game shuffles with a Fisher–Yates shuffle driven by crypto.getRandomValues
 * (services/deckService.ts). This works out, for each step of that shuffle, the
 * random value that puts the wanted card in place, and replays those values in the
 * browser, so no test-only code is needed in the app. Card codes: rank (A, 2–9, 0
 * for ten, J, Q, K) then suit (S, H, D, C).
 */
async function stackShoe(page: Page, codes: string[]): Promise<void> {
    const start: string[] = Array.from({ length: SHOE_DECKS }, () => CARD_CODES).flat()

    // The order we want: the given codes right after the burn, every other card anywhere.
    const rest = [...start]
    for (const code of codes) {
        const index = rest.indexOf(code)
        if (index < 0) throw new Error(`No ${code} left in a ${SHOE_DECKS}-deck shoe`)
        rest.splice(index, 1)
    }
    const wanted = [...rest.slice(0, BURN_CARDS), ...codes, ...rest.slice(BURN_CARDS)]

    // Fisher–Yates from the end: step i picks j ≤ i and swaps it into place i, which then never changes.
    const values: number[] = []
    const shoe = [...start]
    for (let i = shoe.length - 1; i > 0; i--) {
        const j = shoe.slice(0, i + 1).lastIndexOf(wanted[i])
        values.push(j)
        ;[shoe[i], shoe[j]] = [shoe[j], shoe[i]]
    }

    await page.addInitScript((scripted: number[]) => {
        const queue = [...scripted]
        crypto.getRandomValues = (<T extends ArrayBufferView | null>(array: T): T => {
            const view = array as unknown as Uint32Array
            for (let k = 0; k < view.length; k++) view[k] = queue.length ? queue.shift()! : 0
            return array
        }) as Crypto['getRandomValues']
    }, values)
}

/** Fails the test if the page asks for anything outside the app. Returns the list of such requests. */
async function blockOutsideRequests(page: Page): Promise<string[]> {
    const outside: string[] = []
    await page.route('**/*', route => {
        const url = new URL(route.request().url())
        if (url.hostname === 'localhost') return route.continue()
        outside.push(url.href)
        return route.abort()
    })
    return outside
}

/** Collects page errors and console errors. */
function collectErrors(page: Page): string[] {
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
    return errors
}

async function signIn(page: Page, name = 'Thang') {
    await page.goto('/')
    await page.getByLabel('Your name').fill(name)
    await page.getByRole('button', { name: 'Play' }).click()
    await expect(page.locator('.message')).toHaveText(`Welcome ${name}. Click your chips to place a bet.`)
}

/** Waits until the cards just dealt are face up and the moves (or the next hand) are offered. */
async function movesReady(page: Page) {
    await expect(page.locator('.buttons:not(.buttons--waiting) button:enabled').first()).toBeVisible({ timeout: 10_000 })
}

/** The stack of the player's chips of `value`. */
const chip = (page: Page, value: number) => page.getByRole('button', { name: `Bet $${value}`, exact: true })

/** Puts chips worth `amount` on the circle, using the largest chips the player has, and deals. */
async function bet(page: Page, amount = 20) {
    let rest = amount
    while (rest > 0) {
        const values = [...CHIP_VALUES].reverse().filter(value => value <= rest)
        const enabled = await Promise.all(values.map(value => chip(page, value).isEnabled()))
        const value = values[enabled.indexOf(true)]
        if (value === undefined) throw new Error(`No chip to make up $${rest} of a $${amount} bet`)
        await chip(page, value).click()
        rest -= value
    }
    await page.getByRole('button', { name: new RegExp(`Deal \\$${amount}`) }).click()
}

/** Bets and deals, then waits until the moves are offered (or the hand is over). */
async function betAndDeal(page: Page, amount = 20) {
    await bet(page, amount)
    // The message keeps "You have posted…" until the dealt cards are face up.
    await expect(page.locator('.message')).not.toHaveText(`You have posted $${amount}.`, { timeout: 10_000 })
    await movesReady(page)
}

const message = (page: Page) => page.locator('.message')
const credit = (page: Page) => page.locator('.stat dd').nth(1)
const yourCards = (page: Page) => page.getByRole('list', { name: 'Your cards' }).locator('.CardComponent')
const dealerCards = (page: Page) => page.getByRole('list', { name: "Dealer's cards" }).locator('.CardComponent')

/** Page-relative positions of every card on the table, per hand. */
const cardPositions = (page: Page) => page.evaluate(() => {
    const positions = (label: string) => Array.from(document.querySelectorAll(`[aria-label="${label}"] .CardComponent`))
        .map(card => { const r = card.getBoundingClientRect(); return [Math.round(r.left + scrollX), Math.round(r.top + scrollY)] })
    return { dealer: positions("Dealer's cards"), you: positions('Your cards') }
})

export { stackShoe, blockOutsideRequests, collectErrors, signIn, chip, bet, betAndDeal, movesReady, message, credit, yourCards, dealerCards, cardPositions }
