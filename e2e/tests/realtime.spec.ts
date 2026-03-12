import { test, expect, chromium } from '@playwright/test'
import { ALICE, BOB, CONV, loginViaApi } from '../helpers/auth'

const API = 'http://localhost:8080'

test.describe('Suite 4 — Real-time (WebSocket)', () => {
  test('4.1 sent message appears in thread via WebSocket echo — no page reload', async ({ page }) => {
    await loginViaApi(page, ALICE, `/inbox/${CONV.d2}`)
    // Wait for messages to be loaded and stable
    await expect(page.getByText('Hello, I would like to book a massage session')).toBeVisible({ timeout: 10_000 })

    const composer = page.getByPlaceholder(/Type a message/i)
    const msg = `WS echo ${Date.now()}`
    await composer.fill(msg)

    // Track whether a full page navigation occurred
    let navigated = false
    page.on('framenavigated', (frame) => {
      if (frame === page.mainFrame()) navigated = true
    })

    await page.getByRole('button', { name: 'Send' }).click()

    // Message appears via WS echo (POST → backend → Redis → hub → browser).
    // Scope to the bubble div to avoid strict-mode violations from sidebar card previews.
    await expect(
      page.locator('div.rounded-2xl').filter({ hasText: msg }),
    ).toBeVisible({ timeout: 8_000 })
    expect(navigated).toBe(false)
  })

  test("4.2 message sent by one agent appears in another agent's open conversation", async ({ browser }) => {
    // Page 1 — Alice opens conversation d2 and waits for it to stabilise
    const ctxAlice = await browser.newContext()
    const pageAlice = await ctxAlice.newPage()
    await loginViaApi(pageAlice, ALICE, `/inbox/${CONV.d2}`)
    await expect(pageAlice.getByText('Hello, I would like to book a massage session')).toBeVisible({ timeout: 10_000 })

    // Page 2 — Bob opens the same conversation (subscribes to its WS channel)
    const ctxBob = await browser.newContext()
    const pageBob = await ctxBob.newPage()
    await loginViaApi(pageBob, BOB, `/inbox/${CONV.d2}`)
    await expect(pageBob.getByText('Hello, I would like to book a massage session')).toBeVisible({ timeout: 10_000 })

    // Alice sends a message
    const msg = `Cross-agent ${Date.now()}`
    await pageAlice.getByPlaceholder(/Type a message/i).fill(msg)
    await pageAlice.getByRole('button', { name: 'Send' }).click()

    // Bob receives it via WebSocket without any user action.
    // Scope to the bubble div to avoid strict-mode violations from card previews.
    await expect(
      pageBob.locator('div.rounded-2xl').filter({ hasText: msg }),
    ).toBeVisible({ timeout: 8_000 })

    await ctxAlice.close()
    await ctxBob.close()
  })
})
