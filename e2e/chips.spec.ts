import { test, expect, Page } from '@playwright/test'
import { stackShoe, signIn, chip, message, credit, collectErrors, movesReady } from './helpers'

const circle = (page: Page) => page.getByRole('group', { name: 'Bet on the table' })
const box = async (page: Page, selector: string) => page.locator(selector).first().evaluate(el => {
    const r = el.getBoundingClientRect()
    return { top: Math.round(r.top + scrollY), bottom: Math.round(r.bottom + scrollY), left: Math.round(r.left), right: Math.round(r.right) }
})

test('chips slide from your stacks to the circle, can be taken back, and are dealt as the bet', async ({ page }) => {
    const errors = collectErrors(page)
    await stackShoe(page, ['2C', '0H', '6S', '9D'])
    await signIn(page)

    // Mid-slide the chip is on its way from its stack to the circle; then it rests on the circle.
    type Box = Awaited<ReturnType<typeof box>>
    const centre = (b: Box) => ({ x: (b.left + b.right) / 2, y: (b.top + b.bottom) / 2 })
    const distance = (a: Box, b: Box) => Math.hypot(centre(a).x - centre(b).x, centre(a).y - centre(b).y)
    const stack = await box(page, '[data-chip="50"] .pile')
    await chip(page, 50).click()
    await page.waitForTimeout(80)
    const sliding = await box(page, '.spot .pile__chip:last-child')
    const ring = await box(page, '.spot .ring')
    const route = distance(stack, ring)
    expect(distance(sliding, ring)).toBeGreaterThan(route * 0.1)
    expect(distance(sliding, ring)).toBeLessThan(route)
    await expect.poll(async () => distance(await box(page, '.spot .pile__chip:last-child'), ring), { timeout: 2_000 }).toBeLessThan(20)

    await expect(circle(page)).toContainText('$50')
    await expect(credit(page)).toHaveText('$950')
    await page.getByRole('button', { name: 'Take back your chips' }).click()
    await expect(circle(page)).toContainText('Place your bet')
    await expect(credit(page)).toHaveText('$1,000')

    await chip(page, 10).click()
    await chip(page, 10).click()
    await expect(message(page)).toHaveText('Your bet: $20. Add chips, or deal.')
    await page.getByRole('button', { name: /Deal \$20/ }).click()
    await movesReady(page)
    await expect(circle(page)).toContainText('$20')
    await expect(chip(page, 10)).toBeDisabled() // no betting mid-hand
    expect(errors).toEqual([])
})

test('the circle sits between the dealer and you, your chips in front of your cards, and neither moves on the deal', async ({ page, isMobile }) => {
    await stackShoe(page, ['2C', '0H', '6S', '9D'])
    await signIn(page)
    await chip(page, 10).click()
    const before = { circle: await box(page, '.spot .ring'), rack: await box(page, '[aria-label="Your chips"]') }
    await page.getByRole('button', { name: /Deal \$10/ }).click()
    await movesReady(page)
    const after = { circle: await box(page, '.spot .ring'), rack: await box(page, '[aria-label="Your chips"]') }
    expect(after).toEqual(before)

    const dealer = await box(page, `[aria-label="Dealer's cards"]`)
    const you = await box(page, '[aria-label="Your cards"]')
    if (isMobile) {
        // Hands side by side; the circle and the chips in a row under them.
        expect(after.circle.top).toBeGreaterThan(Math.max(dealer.bottom, you.bottom))
        expect(after.rack.left).toBeGreaterThan(after.circle.right)
    } else {
        expect(after.circle.top).toBeGreaterThan(dealer.bottom)
        expect(after.circle.bottom).toBeLessThan(you.top)
        expect(after.rack.top).toBeGreaterThan(you.bottom)
    }
})

test('your chip stacks stand on a common baseline, whatever their height', async ({ page }) => {
    await signIn(page)
    const bottoms = await page.locator('.pile').evaluateAll(piles => piles.map(pile => Math.round(pile.getBoundingClientRect().bottom)))
    expect(bottoms).toHaveLength(4)
    expect(new Set(bottoms).size).toBe(1)
})
