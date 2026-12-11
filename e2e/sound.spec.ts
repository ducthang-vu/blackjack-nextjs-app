import { test, expect, Page } from '@playwright/test'
import { stackShoe, blockOutsideRequests, signIn, betAndDeal } from './helpers'

/** Counts Web Audio activity in the page, so sounds can be checked without speakers. */
async function countAudio(page: Page) {
    await page.addInitScript(() => {
        const counts = { contexts: 0, noises: 0, tones: 0 }
        ;(window as any).__audio = counts
        const Original = window.AudioContext
        window.AudioContext = class extends Original {
            constructor(...args: ConstructorParameters<typeof AudioContext>) { super(...args); counts.contexts++ }
            createBufferSource() { counts.noises++; return super.createBufferSource() }
            createOscillator() { counts.tones++; return super.createOscillator() }
        }
    })
}
const audio = (page: Page) => page.evaluate(() => (window as any).__audio)

test('sound is off by default: playing makes no sound at all', async ({ page }) => {
    await countAudio(page)
    await stackShoe(page, ['2C', '0H', '6S', '9D'])
    await signIn(page)
    await expect(page.getByRole('button', { name: 'Sound off' })).toHaveAttribute('aria-pressed', 'false')
    await betAndDeal(page, 20)
    expect(await audio(page)).toEqual({ contexts: 0, noises: 0, tones: 0 })
})

test('turned on, bets clink and cards slide and flip; the choice survives a reload', async ({ page }) => {
    await countAudio(page)
    await stackShoe(page, ['2C', '0H', '6S', '9D'])
    await signIn(page)
    await page.getByRole('button', { name: 'Sound off' }).click()
    await expect(page.getByRole('button', { name: 'Sound on' })).toHaveAttribute('aria-pressed', 'true')
    await betAndDeal(page, 20)
    // Two $10 chips: two tones each. Three cards: a slide and a flip each.
    expect(await audio(page)).toEqual({ contexts: 1, noises: 6, tones: 4 })
    await page.reload()
    await expect(page.getByRole('button', { name: 'Sound on' })).toHaveAttribute('aria-pressed', 'true')
})

test('the game makes no request outside the app', async ({ page }) => {
    const outside = await blockOutsideRequests(page)
    await signIn(page)
    await betAndDeal(page, 20)
    await page.goto('/rules')
    await page.goto('/info')
    expect(outside).toEqual([])
})
