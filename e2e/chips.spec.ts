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

test('your moves sit on the table next to your chips, in front of your cards', async ({ page, isMobile }) => {
    // A pair of fives: all five moves at once (Hit, Stand, Double Down, Split, Surrender).
    await stackShoe(page, ['2C', '5H', '6D', '5S'])
    await signIn(page)
    const table = page.locator('.GameBoardComponent')
    const rack = page.getByRole('group', { name: 'Your chips' })
    const moves = page.getByRole('group', { name: 'Your moves' })

    await chip(page, 10).click()
    const deal = moves.getByRole('button', { name: /Deal \$10/ })
    await expect(deal).toBeVisible()

    await deal.click()
    await movesReady(page)
    await expect(moves.getByRole('button', { name: /Hit/ })).toBeVisible()

    const [t, r, m, you] = await Promise.all([table, rack, moves, page.getByRole('list', { name: 'Your cards' })].map(l => l.boundingBox()))
    // Inside the table, below your cards.
    for (const box of [r!, m!]) {
        expect(box.x).toBeGreaterThanOrEqual(t!.x)
        expect(box.x + box.width).toBeLessThanOrEqual(t!.x + t!.width + 1)
        expect(box.y + box.height).toBeLessThanOrEqual(t!.y + t!.height)
        expect(box.y).toBeGreaterThan(you!.y)
    }
    if (isMobile) {
        // A row of their own just under the chips.
        expect(m!.y).toBeGreaterThanOrEqual(r!.y + r!.height)
        expect(m!.y - (r!.y + r!.height)).toBeLessThan(40)
    } else {
        // Beside the chips, on the same row.
        expect(m!.x).toBeGreaterThanOrEqual(r!.x + r!.width)
        expect(m!.y).toBeLessThan(r!.y + r!.height)
        expect(m!.y + m!.height).toBeGreaterThan(r!.y)
    }
    // Every move fits on screen, its label not cut off.
    for (const button of await moves.getByRole('button').all()) {
        const b = (await button.boundingBox())!
        expect(b.x).toBeGreaterThanOrEqual(0)
        expect(b.x + b.width).toBeLessThanOrEqual(page.viewportSize()!.width)
        expect(await button.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
    }
})
