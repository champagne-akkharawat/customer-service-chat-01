# After-Session Report — 2026-03-11

**Session**: Implement phases 8–14 of `frontend/PLAN.md`
**Model**: claude-sonnet-4-6
**Peak context usage**: ~23% (46.8k / 200k tokens)

---

## What was accomplished

All 7 remaining phases implemented, committed, and marked done:

| Phase | Deliverable | Commit |
|---|---|---|
| 8 | `ProfileHeader`, `MessageBubble`, `SystemEvent`, `ThreadArea` (auto-scroll), `Composer`, `MainWorkspace` | `a1a8a4c` |
| 9 | All 6 right panel sections — `IdentitySection`, `ContactInfoSection`, `ConversationMetaSection`, `TagsSection`, `AgentNoteSection` (500ms debounce), `OrderHistorySection` | `9ac83bc` |
| 10 | Route handlers (`/api/conversations`, `/api/conversations/[id]/messages`, `/api/customers/[id]`), API client, `useConversations`, `useActiveConversation` hooks | `8f73631` |
| 11 | SSE stream route, `useRealtimeInbox` hook with reconnect logic, wired into InboxShell | `ea988dc` |
| 12 | Server actions (pickUp/transfer/resolve/sendMessage/saveNote), `TransferDialog`, all buttons wired end-to-end | `dac478f` |
| 13 | ARIA labels, keyboard nav (↑↓/Enter) on lists, `ContactCardSkeleton`, message skeletons, empty states, composer auto-focus | `00e4f15` |
| 14 | `Composer.test.tsx` + `test-helpers.ts`; 76 total tests passing across 6 test files | `123a041` |

---

## Workflow used

1. Explore agent → map existing codebase (phases 1–7 already done)
2. General-purpose agent per phase → implement, stage with `git add -A`
3. Manual step after each agent: mark PLAN.md, `git add PLAN.md`, `git commit`

---

## What worked well

- **Sequential agent isolation** — Each phase agent got a clean context, preventing cross-phase confusion and keeping per-agent token counts reasonable (~25–57k each)
- **Auto-permission for git/bash** — No friction on staging/committing; the workflow flowed without interruptions
- **Detailed prompts with types inline** — Agents rarely had to ask clarifying questions

---

## Problems identified

### 1. Expensive initial Explore agent (36k tokens, 60s)
The Explore agent returned a massive formatted summary including full TypeScript type definitions. That content then sat in my context for the rest of the session.

**Better approach**: Skip the Explore agent entirely. Use targeted `Glob` + `Read` on 2–3 key files (`InboxShell.tsx`, `inboxStore.ts`, one section component). Costs ~500 tokens instead of 36k.

### 2. Phase 13 took ~28 minutes (1.7M ms)
The Polish & a11y phase read 10 files before touching anything, then applied changes across many components. This is the classic "do everything in one pass" trap.

**Better approach**: Split it into two focused sub-agents run in parallel:
- Agent A: ARIA + keyboard nav (list components only)
- Agent B: Skeletons + empty states (shared components + ThreadArea)

These are independent and have no shared file overlap.

### 3. Redundant `git add` → commit split
Workflow was: agent stages files → mark PLAN.md done → add PLAN.md → commit. This created two separate operations where one would do.

**Better approach**: Put the PLAN.md marking instruction *inside* the agent prompt: *"After staging all changes, also update PLAN.md line X to mark the phase done, add it, then run git commit with this exact message format."* One round-trip instead of two.

### 4. Type definitions duplicated in every prompt
Each agent prompt included 30–50 lines of TypeScript interface definitions that the agents could (and often did) re-read from source anyway.

**Better approach**: Replace inline types with file references: *"Key types are in `src/types/` — read them as needed."* Saves ~500–1000 tokens per prompt, ~4–7k across all phases.

### 5. Phase 12 discovered a missing dependency mid-flight
The Transfer dialog required `shadcn/ui Dialog` but it wasn't installed, so the agent improvised a wrapper around `@base-ui/react`. This worked but produced non-standard code.

**Better approach**: Add a dependency audit step before Phase 12: *"Check `package.json` for shadcn Dialog; if missing, run `pnpm dlx shadcn@latest add dialog` first."* One line in the prompt prevents improvised solutions.

### 6. Phases 11 and 12 could have been partially parallelized
The SSE route handler (Phase 11) and the server actions file stubs (Phase 12) don't share any files. The SSE stream route is entirely independent of `actions/conversations.ts`.

**Better approach**: Run Phase 11 (SSE) and the server-action scaffolding portion of Phase 12 as parallel agents, then run a third agent to wire everything together.

---

## Estimated savings if optimized

| Change | Time saved | Tokens saved |
|---|---|---|
| Skip Explore → use 3 targeted Reads | ~60s | ~35k |
| Split Phase 13 into 2 parallel agents | ~15 min | ~10k |
| Include PLAN.md + commit in agent prompt | ~30s × 7 | ~2k |
| Remove inline type definitions from prompts | — | ~5k |
| Parallelize Phase 11 + Phase 12 scaffolding | ~3 min | — |
| **Total** | **~20 min** | **~52k tokens** |

---

## Recommended prompt template for future phase agents

```
Phase N goal: [1 sentence]

Files to read first (do not skip): [list 3-5 specific files]
Key types: see src/types/ — read as needed
Existing stores: see src/stores/ — read before use

[Implementation instructions]

When done:
1. Stage all changes: git add -A from repo root
2. In frontend/PLAN.md, change line "| **N** |..." to "| ~~**N**~~ | ~~...~~ ✅ |"
3. Commit with message: [exact message template]
Report only: files created/modified + any blockers.
```

This consolidates the post-phase work into the agent itself and eliminates the back-and-forth between agent completion and manual follow-up steps.
