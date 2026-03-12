import { test, expect } from '@playwright/test'
import { ALICE, loginViaApi } from '../helpers/auth'

test.describe('Suite 1 — Authentication', () => {
  test('1.1 login with valid credentials redirects to /inbox', async ({ page }) => {
    await page.goto('/login')
    await page.fill('#email', ALICE.email)
    await page.fill('#password', ALICE.password)
    await page.click('button[type="submit"]')

    await expect(page).toHaveURL(/\/inbox/, { timeout: 8_000 })
    await expect(page.getByText(ALICE.fullName)).toBeVisible()
  })

  test('1.2 login with wrong password shows error message', async ({ page }) => {
    await page.goto('/login')
    await page.fill('#email', ALICE.email)
    await page.fill('#password', 'wrong-password')
    await page.click('button[type="submit"]')

    await expect(page.getByText('Invalid email or password')).toBeVisible()
    await expect(page).toHaveURL(/\/login/)
  })

  test('1.3 visiting /inbox while logged out redirects to /login', async ({ page }) => {
    await page.goto('/inbox')
    await expect(page).toHaveURL(/\/login/, { timeout: 8_000 })
  })

  test('1.4 logout redirects to /login and blocks /inbox', async ({ page }) => {
    await loginViaApi(page, ALICE, '/inbox')
    await expect(page).toHaveURL(/\/inbox/)

    // Wait for the inbox to settle before clicking Logout
    await expect(
      page.getByRole('button', { name: /Somchai|Nopporn|Malee/i }).first()
    ).toBeVisible({ timeout: 10_000 })

    await page.getByRole('button', { name: 'Logout' }).click()
    await expect(page).toHaveURL(/\/login/, { timeout: 8_000 })

    // Confirm /inbox is no longer accessible
    await page.goto('/inbox')
    await expect(page).toHaveURL(/\/login/, { timeout: 8_000 })
  })
})
