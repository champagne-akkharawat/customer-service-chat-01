# User Story

## Stories

**As a CRM Manager / CS Supervisor**, I want to view all customer message contacts from every connected channel (e.g., LINE, Instagram, Facebook) in a single unified inbox screen, so that my team can monitor and manage conversations efficiently without switching tools or pages.

**As a CRM Manager / CS Supervisor**, I want the inbox to **clearly separate "Waiting for agent pickup" and "Ongoing chats"**, so that agents can prioritize the right conversations and reduce missed responses.

---

## Action Items

- **Unified Multi-Channel Inbox** — Display all message contacts across connected channels in one screen.
- **Conversation State Segmentation** — Show separate lists for "Waiting for agent pickup", "My ongoing chat", and "All chat".
- **Channel-Aware Contact & Conversation Display** — Show channel indicator and load the correct conversation thread per channel/contact.
- **Search & Sorting** — Allow searching contacts and sorting by recency / status.

---

## Acceptance Criteria

### Connected Channel Coverage

- The inbox must display contacts and conversations from all channels that are connected under the account (e.g., LINE, IG, Facebook).
- The system must show channel identity per conversation/contact (icon + channel name).

### Unified Inbox Layout Requirements

The inbox page must provide these regions:

| Region | Contents |
|---|---|
| **Left column** | "Chat waiting for agent to pick up" list, "All chat" list |
| **Secondary column** | "My on-going chat" list |
| **Main workspace** | Customer social profile header, conversation bubble/thread area, composer / response area (if enabled by role) |
| **Right panel** | Customer Info Panel |

### Conversation Lists and State Rules

Each conversation must have a clear state label:

- `Waiting for agent pickup`
- `Ongoing` (owned by me)
- `All chat` (includes any agent that owns the chat)

**"Waiting for agent pickup" list** must only include conversations that:
- Are incoming and not currently owned by an agent
- Require agent action (e.g., handed off / waiting state)

**"My on-going chat" list** must only include conversations owned by the current user.

**"All chat" list** must include all conversations visible to the user.

### Sorting, Search, and Filtering

- **Default sorting:** Most recent activity first within each list.
- **Search:** Must support searching by customer display name and customer info.
- **Filtering:** By channel (LINE / IG / Facebook)
