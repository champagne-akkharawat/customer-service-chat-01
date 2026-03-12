import { test, expect } from '@playwright/test'
import { ALICE, CONV, loginViaApi, getToken } from '../helpers/auth'

const API = 'http://localhost:8080'

test.describe('Suite 3 — Conversation detail', () => {
  test('3.1 message thread loads for a conversation with history', async ({ page }) => {
    // d2: Nopporn on IG — 4 seed messages (Alice + Nopporn exchange)
    await loginViaApi(page, ALICE, `/inbox/${CONV.d2}`)

    // At least one message bubble should be present
    // Seed: "Hello, I would like to book a massage session"
    await expect(page.getByText('Hello, I would like to book a massage session')).toBeVisible()
    await expect(page.getByText('Hi Nopporn! Of course, which date works for you?')).toBeVisible()
  })

  test('3.2 customer panel shows customer details', async ({ page }) => {
    // d2 customer: Nopporn Wattana
    await loginViaApi(page, ALICE, `/inbox/${CONV.d2}`)

    await expect(page.getByText('Nopporn Wattana')).toBeVisible()
  })

  test('3.3 sending a message clears the composer and shows the message in the thread', async ({ page }) => {
    // d2 is Alice's conversation — she can send
    await loginViaApi(page, ALICE, `/inbox/${CONV.d2}`)

    const composer = page.getByPlaceholder(/Type a message/i)
    await expect(composer).toBeVisible()

    const msg = `E2E test message ${Date.now()}`
    await composer.fill(msg)
    await page.getByRole('button', { name: 'Send' }).click()

    // Composer should clear
    await expect(composer).toHaveValue('')

    // Message should appear in the thread (arrives via WebSocket echo)
    await expect(page.getByText(msg)).toBeVisible()
  })

  test('3.4 taking ownership of an unowned conversation updates the assignment label', async ({ page, request }) => {
    // d1: Somchai on LINE — waiting, unowned
    await loginViaApi(page, ALICE, `/inbox/${CONV.d1}`)

    // Should start as unassigned
    await expect(page.getByText('Unassigned')).toBeVisible()

    await page.getByRole('button', { name: 'Take Ownership' }).click()

    // Label should update to show Alice owns it
    await expect(page.getByText('Owned by you')).toBeVisible()

    // Clean up: release so other tests see the conversation as unowned
    const token = await getToken(request, ALICE)
    await request.put(`${API}/conversations/${CONV.d1}/ownership`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { action: 'release' },
    })
  })
})
