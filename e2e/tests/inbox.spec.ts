import { test, expect } from '@playwright/test'
import { ALICE, loginViaApi } from '../helpers/auth'

test.describe('Suite 2 — Inbox', () => {
  test.beforeEach(async ({ page }) => {
    await loginViaApi(page, ALICE, '/inbox')
    // Wait for conversation cards to be visible (data fully loaded and stable)
    await expect(
      page.getByRole('button', { name: /Somchai|Nopporn|Malee/i }).first()
    ).toBeVisible({ timeout: 10_000 })
  })

  test('2.1 conversations load after login', async ({ page }) => {
    // Both sections should render with seed data
    await expect(page.getByText(/Waiting for pickup/i)).toBeVisible()
    await expect(page.getByText(/All chat/i)).toBeVisible()

    // At least one conversation card should be present
    const cards = page.getByRole('button', { name: /Somchai|Nopporn|Malee/i })
    await expect(cards.first()).toBeVisible()
  })

  test('2.2 LINE channel filter shows only LINE conversations', async ({ page }) => {
    await page.getByRole('button', { name: 'LINE', exact: true }).click()

    // Seed: Somchai on LINE (d1) and Malee on LINE (d5) — both should be visible
    await expect(page.getByRole('button', { name: /Somchai/i }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: /Malee/i }).first()).toBeVisible()

    // Nopporn is on IG only — should not appear in the filtered inbox sections.
    // Scope to <section> elements (Waiting / All chat) to exclude the MyOngoing sidebar
    // which is unaffected by the channel filter.
    await expect(
      page.locator('section').getByRole('button', { name: /Nopporn/i }),
    ).toHaveCount(0)
  })

  test('2.3 search filters conversations by customer name', async ({ page }) => {
    await page.getByPlaceholder(/search/i).fill('Nopporn')

    await expect(page.getByRole('button', { name: /Nopporn/i }).first()).toBeVisible()
    // Somchai should be hidden
    await expect(page.getByRole('button', { name: /Somchai/i })).toHaveCount(0)
  })

  test('2.4 clicking a conversation navigates to its detail page', async ({ page }) => {
    // Click the first visible conversation card
    const firstCard = page.getByRole('button', { name: /Somchai|Nopporn|Malee/i }).first()
    await firstCard.click()

    await expect(page).toHaveURL(/\/inbox\/[0-9a-f-]+$/, { timeout: 8_000 })
    // Thread pane should be visible
    await expect(page.getByPlaceholder(/Type a message/i)).toBeVisible()
  })
})
