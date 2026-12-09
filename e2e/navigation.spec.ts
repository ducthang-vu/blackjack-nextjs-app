import { test, expect, Page } from '@playwright/test'
import { stackShoe, signIn, betAndDeal, message, credit, yourCards } from './helpers'

const goTo = async (page: Page, name: 'Rules' | 'Info' | 'Play') => {
    await page.getByRole('link', { name, exact: true }).click()
    await expect(page.getByRole('link', { name, exact: true })).toHaveAttribute('aria-current', 'page')
}

test('going to Rules and back shows the same result and pays nothing extra', async ({ page }) => {
    await stackShoe(page, ['2C', '0H', '6S', '9D', '0S', '2H']) // a $40 win
    await signIn(page)
    await betAndDeal(page, 20)
    await page.getByRole('button', { name: /Stand/ }).click()
    await expect(message(page)).toHaveText('You have been awarded $40, congratulations!', { timeout: 10_000 })
    await expect(credit(page)).toHaveText('$1,020')

    for (const _ of [1, 2, 3]) {
        await goTo(page, 'Rules')
        await expect(page.getByRole('heading', { name: 'Rules' })).toBeVisible()
        await goTo(page, 'Play')
        await expect(message(page)).toHaveText('You have been awarded $40, congratulations!')
        await expect(credit(page)).toHaveText('$1,020')
    }
    // Cards shown again are just there: nothing is dealt a second time.
    await expect(page.locator('.CardComponent.dealing')).toHaveCount(0)
})

test('the game pauses while away and resumes once on return', async ({ page }) => {
    await stackShoe(page, ['2C', '0H', '6S', '9D'])
    await signIn(page)
    await page.getByRole('button', { name: /Start new hand/ }).click()
    await page.getByRole('button', { name: /\$20/ }).click() // the deal is due in 1.5 s
    await goTo(page, 'Info')
    await page.waitForTimeout(3_000)
    await goTo(page, 'Play')
    await expect(message(page)).toHaveText('You have posted $20.')
    await expect(yourCards(page)).toHaveCount(0) // not dealt while away
    await expect(yourCards(page)).toHaveCount(2, { timeout: 5_000 })
    await expect(message(page)).toHaveText('Do your move!', { timeout: 5_000 })
})

test('the Rules and Info pages are reachable and the error page explains a missing page', async ({ page }) => {
    await page.goto('/rules')
    await expect(page.getByRole('heading', { name: 'Keyboard' })).toBeVisible()
    await page.goto('/info')
    await expect(page.getByRole('heading', { name: 'Credits' })).toBeVisible()
    const response = await page.goto('/no-such-page')
    expect(response!.status()).toBe(404)
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
    await page.getByRole('link', { name: 'Back to the game' }).click()
    await expect(page.getByLabel('Your name')).toBeVisible()
})
