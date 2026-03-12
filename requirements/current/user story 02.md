# User Story 02

## Stories

**As a CS Agent**, I want to see who I am logged in as at all times, so that I never act under the wrong identity in a shared workstation environment.

**As a CS Agent**, I want to see which agent currently owns each conversation, so that I can avoid duplicating effort and know who is responsible.

**As a CS Agent**, I want opening a conversation to automatically place me into it as a participant, so that I do not need a separate manual join step.

**As a CS Agent**, I want to take ownership of any conversation and to release ownership when I am done, so that responsibility for a conversation is always clearly assigned to one person.

---

## Action Items

- **Agent Identity Bar** — Display the current agent's name and online status persistently at the top of the inbox, with a logout action.
- **Inline Ownership Display** — Show the owning agent's identifier on every conversation card in all lists (Waiting, All Chat, My Ongoing).
- **Implicit Join on Open** — Opening any conversation card automatically joins the current agent as a participant; no separate join or exit button is required.
- **Ownership Transfer Controls** — Provide Take Ownership and Release Ownership actions for the currently open conversation.

---

## Acceptance Criteria

### Agent Identity Bar

- A persistent bar must be displayed at the top of the inbox at all times.
- The bar must show the current agent's name and online status.
- The bar must include a logout action.

### Inline Ownership Display

- Every conversation card in the Waiting, All Chat, and My Ongoing lists must display the owning agent's identifier.
- Conversations with no owner (i.e. waiting for pickup) display no owner identifier.
- The current agent's cards must be distinguishable as owned by self (e.g. "you" label).

### Implicit Join on Open

- Clicking any conversation card in any list must automatically join the current agent into that conversation as a participant.
- No explicit Join or Exit button is presented to the agent.

### Ownership Controls

- The currently open conversation must surface a **Take Ownership** action, allowing the agent to become the owner.
- The currently open conversation must surface a **Release Ownership** action, allowing the current owner to relinquish ownership.
- The current owner of the conversation must be visible alongside these controls.
- An agent cannot take ownership of a conversation that is already owned by another agent.
