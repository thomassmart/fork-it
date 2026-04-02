# Household Settings — Design Spec

**Date:** 2026-04-02
**Status:** Approved

## Overview

A household settings page where members can view and edit the household name, see who else is in the household, and invite new members via a shareable link. Invites work via a unique code stored on the household — anyone with the link can join.

---

## Database

### Migration

```sql
ALTER TABLE households
  ADD COLUMN invite_code uuid UNIQUE NOT NULL DEFAULT gen_random_uuid();
```

No new tables. The invite code lives directly on `households`. Regenerating creates a new code, invalidating all previous links.

---

## Routes

### `/household` — Settings page

Server component. Requires auth; redirect to `/auth/sign-in` if unauthenticated.

Sections:
1. **Household name** — displayed as an editable heading. Clicking it (or an edit icon) reveals an inline text input + Save/Cancel. On save, calls `PATCH /api/households`.
2. **Members** — list of all users in the household, showing name and email.
3. **Invite link** — shows the full `/join/[code]` URL in a read-only input with a "Copy" button. A "Regenerate link" button (with a confirmation step) calls `POST /api/households/regenerate-invite` and refreshes the displayed URL.

### `/join/[code]` — Join via invite

Server component. Behaviour:

| State | Action |
|-------|--------|
| Not signed in | Redirect to `/auth/sign-in?next=/join/[code]` |
| Signed in, already has a household | Show message: "You're already part of a household." with a link home |
| Signed in, no household, invalid code | Show message: "This invite link is no longer valid." |
| Signed in, no household, valid code | Assign user to household, redirect to `/` |

---

## API Routes

### `PATCH /api/households`

Updates household name.

**Auth:** user must be authenticated and a member of the household (verified via service client lookup).

**Request body:** `{ name: string }`

**Validation:** name must be non-empty after trim.

**Response:** `{ household: { id, name } }`

### `POST /api/households/regenerate-invite`

Generates a new `invite_code` on the user's household, invalidating the previous one.

**Auth:** user must be authenticated and a member of the household.

**Response:** `{ invite_code: string }`

### `GET /api/join/[code]`

Looks up household by `invite_code`. Assigns the authenticated user to that household (sets `household_id` on their users row). Redirects to `/`.

**Auth:** must be signed in (handled on the page — this route receives an already-authenticated request).

**Error cases:** unknown code → 404; user already has a household → 400.

---

## Navigation

Add a `Household` link to `AppNav` in `app/layout.tsx`, alongside the existing Recipes / Import / Plan / Shopping links.

```tsx
<Link href="/household" className="nav-link">Household</Link>
```

---

## Components

All new UI uses existing CSS classes and design tokens (`--accent`, `--surface`, `--border`, `--text`, `.btn-primary`, `.btn-ghost`, `.label`). No new CSS classes needed.

### Inline name editor

A small client component (`HouseholdNameEditor`) that receives the current name as a prop, toggles between display and edit mode, and calls `PATCH /api/households` on save.

### Invite link panel

A client component (`InviteLinkPanel`) that receives the initial invite code as a prop and the household's base URL. Handles clipboard copy and calls `POST /api/households/regenerate-invite` on regenerate (with a `window.confirm` gate).

---

## Scope

- `supabase/migrations/002_household_invite.sql` — add `invite_code` column
- `app/household/page.tsx` — settings page (server component)
- `app/household/household-name-editor.tsx` — inline name edit (client component)
- `app/household/invite-link-panel.tsx` — invite link + regenerate (client component)
- `app/join/[code]/page.tsx` — join via invite (server component)
- `app/api/households/route.ts` — add `PATCH` handler
- `app/api/households/regenerate-invite/route.ts` — new route
- `app/api/join/[code]/route.ts` — new route (or handled directly in page)
- `app/layout.tsx` — add Household nav link

## Out of Scope

- Removing members from a household
- Leaving a household
- Transferring household ownership
- Email-based invites
- Invite expiry
