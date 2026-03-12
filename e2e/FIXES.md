# E2E Test Session — Fixes & Results

## Final Test Run: 14 / 14 passing ✅

| # | Test | Result |
|---|------|--------|
| 1.1 | Login with valid credentials redirects to /inbox | ✅ |
| 1.2 | Login with wrong password shows error message | ✅ |
| 1.3 | Visiting /inbox while logged out redirects to /login | ✅ |
| 1.4 | Logout redirects to /login and blocks /inbox | ✅ |
| 2.1 | Conversations load after login | ✅ |
| 2.2 | LINE channel filter shows only LINE conversations | ✅ |
| 2.3 | Search filters conversations by customer name | ✅ |
| 2.4 | Clicking a conversation navigates to its detail page | ✅ |
| 3.1 | Message thread loads for a conversation with history | ✅ |
| 3.2 | Customer panel shows customer details | ✅ |
| 3.3 | Sending a message clears the composer and shows it in the thread | ✅ |
| 3.4 | Taking ownership of an unowned conversation updates the label | ✅ |
| 4.1 | Sent message appears in thread via WebSocket echo | ✅ |
| 4.2 | Message sent by one agent appears in another agent's open conversation | ✅ |

---

## Fixes Made

### Fix 1 — Auth token=null flash on first render
**Commit:** `be9b20f`
**File:** `frontend/lib/auth/AuthContext.tsx`

**Root cause:**
`AuthProvider` initialised `token` and `agent` as `useState(null)` and restored
them from `localStorage` in a `useEffect`. Effects run *after* the first render,
so on every page load the initial render saw `token === null`. `InboxLayout`
reacts to that with `router.replace('/login')`, unmounting the page before the
effect could restore the session. This made every test that used `loginViaApi`
appear to be immediately logged out.

**Fix:**
Replaced the `useEffect` with lazy `useState` initialisers
(`useState(() => localStorage.getItem('auth_token'))`). Lazy initialisers run
*synchronously* during the first render, so the token is available before any
effects or redirects fire.

---

### Fix 2 — pnpm native build scripts blocked in Docker
**Commit:** `38e634d`
**Files:** `frontend/package.json`, `frontend/pnpm-lock.yaml`, `frontend/.gitignore`

**Root cause:**
pnpm v10 blocks native postinstall scripts by default as a security measure.
`esbuild` and `sharp` both require a native postinstall to download/compile
platform binaries. Without it they install but their binaries are missing,
causing `next build` to fail inside the Docker container with module-not-found
errors.

**Fix:**
Added `"pnpm": { "onlyBuiltDependencies": ["esbuild", "sharp"] }` to
`frontend/package.json` to explicitly allow those two packages to run their
build scripts. Also committed `pnpm-lock.yaml` (required for `pnpm install
--frozen-lockfile` in the Dockerfile) and `.gitignore` to exclude
`node_modules`.

---

### Fix 3 — Docker COPY overwrote installed node_modules
**Commit:** `dd9427c`
**Files:** `frontend/.dockerignore`, `frontend/public/.gitkeep`

**Root cause:**
The Dockerfile ran `pnpm install` (populating `/app/node_modules`), then
`COPY . .` which overwrote that directory with the local `node_modules` from the
build context. On Windows the local copy was absent or incomplete, so the Next.js
binary was missing. Separately, `COPY --from=builder /app/public ./public` failed
because no `public/` directory existed in the repo.

**Fix:**
Added `frontend/.dockerignore` to exclude `node_modules`, `.next`, and `.git`
from the build context, so `COPY . .` never touches the installed modules.
Added `frontend/public/.gitkeep` so the directory exists and the Dockerfile
`COPY` step succeeds.

---

### Fix 4 — Tailwind v4 unknown utility classes
**Commit:** `c2e129c`
**File:** `frontend/app/globals.css`

**Root cause:**
Tailwind v4 changed how CSS-variable–based design tokens work. Classes like
`bg-background`, `text-primary`, `border-border` require an explicit `@theme`
block that maps the CSS variable names (e.g. `--background`) to Tailwind's
internal token names (`--color-background`). Without it the build fails with
`Cannot apply unknown utility class 'bg-background'`.

**Fix:**
Added an `@theme { }` block at the top of `globals.css` that maps every
design-token variable defined in the `:root` block to its corresponding Tailwind
`--color-*` name.

---

### Fix 5 — Go migration runner crashed on already-existing tables
**Commit:** `b221263`
**File:** `infra/postgres/init.sql`

**Root cause:**
`infra/postgres/init.sql` creates all schema and seed data directly when the
Postgres container first starts. The Go backend also runs a migration runner on
startup that checks a `schema_migrations` table and applies any missing SQL
files. Because `init.sql` did not create or populate `schema_migrations`, the
runner found the table empty and tried to re-apply `001_initial_schema.sql`,
which failed with `ERROR: relation "agents" already exists`.

**Fix:**
Appended a `CREATE TABLE IF NOT EXISTS schema_migrations` statement and two
`INSERT … ON CONFLICT DO NOTHING` rows (for `001_initial_schema.sql` and
`002_seed_data.sql`) to `init.sql` so the runner sees both migrations as already
applied.

---

### Fix 6 — LocalStack SQS queues not created on Windows
**Commit:** `80f4691`
**File:** `docker-compose.yml`

**Root cause:**
The original compose file mounted `infra/localstack/init-sqs.sh` into
LocalStack's init directory. On Windows, shell scripts copied via Docker bind
mounts do not have the executable bit set, so LocalStack's init runner silently
skipped the script. The backend started without the `aura-incoming` /
`aura-outgoing` SQS queues and crashed on first use with `NonExistentQueue`.

**Fix:**
Removed the volume mount entirely. Moved queue creation into the LocalStack
`healthcheck` command using `awslocal sqs create-queue` (which is idempotent —
safe to run on every health probe). The backend service only starts once
LocalStack reports healthy, by which point the queues are guaranteed to exist.

---

### Fix 7 — E2E test selector ambiguity and missing wait conditions
**Commit:** `7eba024`
**Files:** `e2e/helpers/auth.ts`, `e2e/playwright.config.ts`, `e2e/tests/*.spec.ts`

**Root cause:**
Several tests failed due to race conditions or over-broad selectors:

- `loginViaApi` navigated to the target page before setting localStorage, so
  some pages rendered before the token was available.
- Test 1.4 clicked Logout before the inbox had finished loading, so the click
  landed on a not-yet-mounted button.
- Test 2.2 used `getByRole('button', { name: 'LINE' })` which matched both the
  filter chip *and* conversation cards whose last message contained the word
  "LINE", triggering a strict-mode violation.
- Conversation tests (3.1–3.4) asserted on thread content or customer panel
  before the full data-load cycle (conversation + messages + customer) had
  completed.
- Realtime tests (4.1–4.2) composed messages before the page had settled,
  before the WebSocket `view:open` subscription was sent.

**Fix:**
- `loginViaApi`: set localStorage *then* navigate, and wait for the agent's
  display name before returning.
- Test 1.4 / inbox `beforeEach`: wait for conversation cards before interacting.
- Test 2.2: added `exact: true` to the LINE button selector.
- Conversation tests: wait for the ownership section (the last thing to render)
  before asserting on thread or customer panel content.
- Realtime tests: wait for a known seed message to be visible before composing,
  ensuring the WS subscription is established.

---

### Fix 8 — WS `message.new` payload mismatched MessageDTO interface
**Commit:** `abe3105`
**File:** `backend/internal/service/message_service.go`

**Root cause:**
The backend published `message.new` events with a flat JSON structure
(`senderType`, `senderAgentId`, `senderName`, `senderShortName`) but the
frontend `Message` interface (and `MessageBubble`) expect a nested `sender`
object matching the REST `MessageDTO` (`sender: { type, agentId, fullName,
shortName }`). When `messageAppend` appended the WS payload to the messages
array, `MessageBubble` tried to access `msg.sender.type` → `undefined` →
client-side exception → Next.js "Application error" page replaced the whole
conversation view. This caused tests 3.3, 4.1, and 4.2 to fail.

**Fix:**
Restructured the Redis publish payload to use the same nested `sender` object
and camelCase field names as the REST `MessageDTO` JSON tags.

---

### Fix 9 — Test 2.2: Nopporn visible after LINE filter because MyOngoingColumn is unfiltered
**Commit:** `16d5497`
**File:** `e2e/tests/inbox.spec.ts`

**Root cause:**
The LINE channel filter only applies to `InboxColumn`. `MyOngoingColumn` (Alice's
ongoing conversations) is an independent sidebar and always shows Nopporn/IG
because Alice owns that conversation. `getByRole('button', { name: /Nopporn/i })`
matched the card in `MyOngoingColumn`, causing `toHaveCount(0)` to fail even
though the filter was working correctly.

**Fix:**
Scoped the assertion to `page.locator('section')` elements, which only exist
inside `InboxColumn` (the "Waiting for pickup" and "All chat" sections).
`MyOngoingColumn` renders with plain `div` elements, so Nopporn's card there
is excluded from the assertion.

---

### Fix 10 — Tests 3.3 / 4.1 / 4.2: strict mode violation matching message text across multiple locations
**Commit:** `1b9f2d8`
**Files:** `e2e/tests/conversation.spec.ts`, `e2e/tests/realtime.spec.ts`

**Root cause:**
After Fix 8, the `message.new` WS event correctly delivered the new message
to the thread. Simultaneously, the `conversation.updated` global event updated
the `lastMessage` field on both sidebar columns (InboxColumn and
MyOngoingColumn). `page.getByText(msg)` therefore resolved to 3–4 DOM nodes
(thread bubble + 2 card previews + sometimes the textarea), and Playwright's
strict mode threw immediately on multi-match.

**Fix:**
Scoped the message-visible assertion to `div.rounded-2xl` — the CSS class on
the `MessageBubble` content wrapper. This is unique to the thread and never
applied to card preview paragraphs or the composer textarea.

---

## All Tests Passing

All 14 tests pass as of commit `1b9f2d8`. Total: 10 fixes across backend,
frontend, infrastructure, and E2E test code.
