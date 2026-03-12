import { test, expect } from '@playwright/test'
import { ALICE, CONV, loginViaApi, getToken } from '../helpers/auth'

const API = 'http://localhost:8080'

test.describe('Suite 3 — Conversation detail', () => {
  test('3.1 message thread loads for a conversation with history', async ({ page }) => {
    // d2: Nopporn on IG — 4 seed messages
    await loginViaApi(page, ALICE, `/inbox/${CONV.d2}`)
    // Wait for ownership section → confirms conv + customer data fully loaded
    await expect(page.getByText(/Owned by you|Owned by|Unassigned/i).first()).toBeVisible({ timeout: 10_000 })

    await expect(page.getByText('Hello, I would like to book a massage session')).toBeVisible({ timeout: 10_000 })
    await expect(page.getByText('Hi Nopporn! Of course, which date works for you?')).toBeVisible()
  })

  test('3.2 customer panel shows customer details', async ({ page }) => {
    await loginViaApi(page, ALICE, `/inbox/${CONV.d2}`)
    await expect(page.getByText(/Owned by you|Owned by|Unassigned/i).first()).toBeVisible({ timeout: 10_000 })

    // The customer panel (right sidebar, border-l) shows the full name
    await expect(page.locator('.border-l').getByText('Nopporn Wattana')).toBeVisible({ timeout: 8_000 })
  })

  test('3.3 sending a message clears the composer and shows the message in the thread', async ({ page }) => {
    await loginViaApi(page, ALICE, `/inbox/${CONV.d2}`)
    // Wait for messages to load before typing
    await expect(page.getByText('Hello, I would like to book a massage session')).toBeVisible({ timeout: 10_000 })

    const composer = page.getByPlaceholder(/Type a message/i)
    await expect(composer).toBeVisible()

    const msg = `E2E test message ${Date.now()}`
    await composer.fill(msg)
    await page.getByRole('button', { name: 'Send' }).click()

    // Composer clears
    await expect(composer).toHaveValue('')
    // Message arrives via WebSocket echo — scope to the bubble div to avoid matching
    // the sidebar card preview that also shows the same text as lastMessage.
    await expect(
      page.locator('div.rounded-2xl').filter({ hasText: msg }),
    ).toBeVisible({ timeout: 8_000 })
  })

  test('3.4 taking ownership of an unowned conversation updates the assignment label', async ({ page, request }) => {
    // d1: Somchai on LINE — waiting, unowned
    await loginViaApi(page, ALICE, `/inbox/${CONV.d1}`)
    await expect(page.getByText('Unassigned')).toBeVisible({ timeout: 10_000 })

    await page.getByRole('button', { name: 'Take Ownership' }).click()
    await expect(page.getByText('Owned by you')).toBeVisible({ timeout: 8_000 })

    // Clean up: release so subsequent tests see d1 as unowned
    const token = await getToken(request, ALICE)
    await request.put(`${API}/conversations/${CONV.d1}/ownership`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { action: 'release' },
    })
  })
})
