import { type Page, type APIRequestContext } from '@playwright/test'

const API = 'http://localhost:8080'

export const ALICE = { email: 'alice@aura.test', password: 'password123', fullName: 'Alice Chen' }
export const BOB   = { email: 'bob@aura.test',   password: 'password123', fullName: 'Bob Tanaka' }

// Known seed conversation IDs
export const CONV = {
  // waiting, unowned — Somchai on LINE
  d1: 'd1000000-0000-0000-0000-000000000001',
  // ongoing, Alice owns — Nopporn on IG (4 messages)
  d2: 'd1000000-0000-0000-0000-000000000002',
  // ongoing, Bob owns — Malee on FB
  d3: 'd1000000-0000-0000-0000-000000000003',
  // waiting, unowned — Somchai on IG
  d4: 'd1000000-0000-0000-0000-000000000004',
  // ongoing, Alice owns — Malee on LINE
  d5: 'd1000000-0000-0000-0000-000000000005',
}

/** Log in via API, inject the token into localStorage, then navigate to `path`. */
export async function loginViaApi(
  page: Page,
  user: { email: string; password: string },
  path = '/inbox',
) {
  const res = await page.request.post(`${API}/auth/login`, {
    data: { email: user.email, password: user.password },
  })
  const { token, agent } = await res.json()

  // Navigate first so localStorage is on the right origin
  await page.goto('/')
  await page.evaluate(
    ({ token, agent }: { token: string; agent: object }) => {
      localStorage.setItem('auth_token', token)
      localStorage.setItem('auth_agent', JSON.stringify(agent))
    },
    { token, agent },
  )

  await page.goto(path)
  return { token, agent }
}

/** Acquire an API token without touching a browser page (useful for background API calls). */
export async function getToken(request: APIRequestContext, user: { email: string; password: string }) {
  const res = await request.post(`${API}/auth/login`, {
    data: { email: user.email, password: user.password },
  })
  const { token } = await res.json()
  return token as string
}
