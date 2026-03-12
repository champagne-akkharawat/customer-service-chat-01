import { test, expect, chromium } from '@playwright/test'
import { ALICE, BOB, CONV, loginViaApi } from '../helpers/auth'

const API = 'http://localhost:8080'

test.describe('Suite 4 — Real-time (WebSocket)', () => {
  test('4.1 sent message appears in thread via WebSocket echo — no page reload', async ({ page }) => {
    // Alice sends a message to her conversation; the reply travels:
    //   POST /messages → backend → Redis pub/sub → WS hub → browser → store → render
    await loginViaApi(page, ALICE, `/inbox/${CONV.d2}`)

    const composer = page.getByPlaceholder(/Type a message/i)
    await expect(composer).toBeVisible()

    const msg = `WS echo ${Date.now()}`
    await composer.fill(msg)

    // Intercept navigation to confirm no full reload occurs
    let navigated = false
    page.on('framenavigated', () => { navigated = true })

    await page.getByRole('button', { name: 'Send' }).click()

    // Message appears
    await expect(page.getByText(msg)).toBeVisible()
    expect(navigated).toBe(false)
  })

  test('4.2 message sent by one agent appears in another agent\'s open conversation', async ({ browser }) => {
    // Page 1 — Alice opens the conversation
    const ctxAlice = await browser.newContext()
    const pageAlice = await ctxAlice.newPage()
    await loginViaApi(pageAlice, ALICE, `/inbox/${CONV.d2}`)
    await expect(pageAlice.getByPlaceholder(/Type a message/i)).toBeVisible()

    // Page 2 — Bob opens the same conversation (to receive WS events for it)
    const ctxBob = await browser.newContext()
    const pageBob = await ctxBob.newPage()
    await loginViaApi(pageBob, BOB, `/inbox/${CONV.d2}`)
    await expect(pageBob.getByPlaceholder(/Type a message/i)).toBeVisible()

    // Alice sends a message
    const msg = `Cross-agent ${Date.now()}`
    await pageAlice.getByPlaceholder(/Type a message/i).fill(msg)
    await pageAlice.getByRole('button', { name: 'Send' }).click()

    // Bob's view should receive the new message via WebSocket
    await expect(pageBob.getByText(msg)).toBeVisible({ timeout: 8_000 })

    await ctxAlice.close()
    await ctxBob.close()
  })
})
