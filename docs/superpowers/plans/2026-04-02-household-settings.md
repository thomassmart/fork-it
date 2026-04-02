# Household Settings Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a household settings page with inline name editing, member list, and shareable invite link, plus a `/join/[code]` page for accepting invites.

**Architecture:** One DB column (`invite_code` on `households`), two new pages (`/household`, `/join/[code]`), two new API routes (PATCH name, POST regenerate), two client components (name editor, invite panel). All DB access uses the service client to bypass the circular RLS on the `users` table. The sign-in page is updated to honour a `?next=` redirect param so unauthenticated invite links work end-to-end.

**Tech Stack:** Next.js 15 App Router, Supabase (`@supabase/supabase-js` service client), Vitest + React Testing Library, CSS custom properties (no new CSS classes needed)

**Working directory:** `/Users/tommy/Code/fork-it/.worktrees/wave-2-visual-redesign`

---

## File Map

| File | Action | Responsibility |
|------|--------|---------------|
| `supabase/migrations/002_household_invite.sql` | Create | Add `invite_code` column |
| `lib/types.ts` | Modify | Add `invite_code` to `Household` type |
| `app/api/households/route.ts` | Modify | Add `PATCH` handler for name update |
| `app/api/households/regenerate-invite/route.ts` | Create | Regenerate invite code |
| `app/household/household-name-editor.tsx` | Create | Client component — inline name edit |
| `app/household/invite-link-panel.tsx` | Create | Client component — copy/regenerate link |
| `app/household/page.tsx` | Create | Server component — settings page |
| `app/join/[code]/page.tsx` | Create | Server component — join via invite |
| `app/auth/sign-in/page.tsx` | Modify | Honour `?next=` redirect param |
| `app/layout.tsx` | Modify | Add Household nav link |

---

### Task 1: DB migration — add invite_code column

**Files:**
- Create: `supabase/migrations/002_household_invite.sql`

- [ ] **Step 1: Create the migration file**

```sql
-- supabase/migrations/002_household_invite.sql
ALTER TABLE households
  ADD COLUMN invite_code uuid UNIQUE NOT NULL DEFAULT gen_random_uuid();
```

- [ ] **Step 2: Apply the migration**

Open the Supabase dashboard → SQL Editor, paste the SQL above, and run it. Verify by checking the `households` table structure — it should now have an `invite_code` column populated on existing rows.

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/002_household_invite.sql
git commit -m "feat: add invite_code to households"
```

---

### Task 2: Update Household type

**Files:**
- Modify: `lib/types.ts`

- [ ] **Step 1: Add invite_code to the Household type**

Find the `Household` type in `lib/types.ts`:

```ts
export type Household = {
  id: string
  name: string
}
```

Replace it with:

```ts
export type Household = {
  id: string
  name: string
  invite_code: string
}
```

- [ ] **Step 2: Verify build passes**

```bash
npm run build
```

Expected: clean build, no TypeScript errors.

- [ ] **Step 3: Commit**

```bash
git add lib/types.ts
git commit -m "feat: add invite_code to Household type"
```

---

### Task 3: PATCH /api/households — update household name

**Files:**
- Modify: `app/api/households/route.ts`

This file already has a `POST` handler. We're adding a `PATCH` handler below it.

- [ ] **Step 1: Add the PATCH handler**

Open `app/api/households/route.ts`. After the closing `}` of the `POST` export, add:

```ts
export async function PATCH(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { name } = await request.json()
  if (!name?.trim()) return NextResponse.json({ error: 'Name required' }, { status: 400 })

  const service = createServiceClient()
  const { data: userData } = await service
    .from('users').select('household_id').eq('id', user.id).single()
  if (!userData?.household_id) return NextResponse.json({ error: 'No household' }, { status: 400 })

  const { data: household, error } = await service
    .from('households')
    .update({ name: name.trim() })
    .eq('id', userData.household_id)
    .select('id, name, invite_code')
    .single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ household })
}
```

- [ ] **Step 2: Verify build passes**

```bash
npm run build
```

Expected: clean build.

- [ ] **Step 3: Commit**

```bash
git add app/api/households/route.ts
git commit -m "feat: PATCH /api/households — update household name"
```

---

### Task 4: POST /api/households/regenerate-invite

**Files:**
- Create: `app/api/households/regenerate-invite/route.ts`

- [ ] **Step 1: Create the route**

```ts
import { NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'

export async function POST() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const service = createServiceClient()
  const { data: userData } = await service
    .from('users').select('household_id').eq('id', user.id).single()
  if (!userData?.household_id) return NextResponse.json({ error: 'No household' }, { status: 400 })

  const { data, error } = await service
    .from('households')
    .update({ invite_code: crypto.randomUUID() })
    .eq('id', userData.household_id)
    .select('invite_code')
    .single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ invite_code: data.invite_code })
}
```

- [ ] **Step 2: Verify build passes**

```bash
npm run build
```

Expected: clean build.

- [ ] **Step 3: Commit**

```bash
git add app/api/households/regenerate-invite/route.ts
git commit -m "feat: POST /api/households/regenerate-invite"
```

---

### Task 5: HouseholdNameEditor component

**Files:**
- Create: `app/household/household-name-editor.tsx`
- Create: `app/household/household-name-editor.test.tsx`

- [ ] **Step 1: Write the failing tests**

Create `app/household/household-name-editor.test.tsx`:

```tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { HouseholdNameEditor } from './household-name-editor'

describe('HouseholdNameEditor', () => {
  it('displays household name in view mode', () => {
    render(<HouseholdNameEditor initialName="Smith Family" householdId="abc" />)
    expect(screen.getByText('Smith Family')).toBeInTheDocument()
  })

  it('switches to edit mode when clicked', () => {
    render(<HouseholdNameEditor initialName="Smith Family" householdId="abc" />)
    fireEvent.click(screen.getByRole('button'))
    expect(screen.getByRole('textbox')).toHaveValue('Smith Family')
  })

  it('cancels edit and restores original name', () => {
    render(<HouseholdNameEditor initialName="Smith Family" householdId="abc" />)
    fireEvent.click(screen.getByRole('button'))
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Jones' } })
    fireEvent.click(screen.getByText('Cancel'))
    expect(screen.getByText('Smith Family')).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('calls PATCH /api/households on save and updates displayed name', async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: true })
    render(<HouseholdNameEditor initialName="Smith Family" householdId="abc" />)
    fireEvent.click(screen.getByRole('button'))
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Jones Family' } })
    fireEvent.click(screen.getByText('Save'))
    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/households',
        expect.objectContaining({
          method: 'PATCH',
          body: JSON.stringify({ name: 'Jones Family' }),
        })
      )
    })
    await waitFor(() => expect(screen.getByText('Jones Family')).toBeInTheDocument())
  })
})
```

- [ ] **Step 2: Run tests and confirm they fail**

```bash
npm test -- household-name-editor
```

Expected: 4 failures — component file doesn't exist yet.

- [ ] **Step 3: Implement the component**

Create `app/household/household-name-editor.tsx`:

```tsx
'use client'
import { useState } from 'react'

type Props = {
  initialName: string
  householdId: string
}

export function HouseholdNameEditor({ initialName }: Props) {
  const [name, setName] = useState(initialName)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(initialName)
  const [saving, setSaving] = useState(false)

  async function handleSave() {
    const trimmed = draft.trim()
    if (!trimmed || trimmed === name) { setEditing(false); return }
    setSaving(true)
    const res = await fetch('/api/households', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: trimmed }),
    })
    if (res.ok) {
      setName(trimmed)
      setEditing(false)
    }
    setSaving(false)
  }

  function handleCancel() {
    setDraft(name)
    setEditing(false)
  }

  if (editing) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <input
          autoFocus
          value={draft}
          onChange={e => setDraft(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') handleSave(); if (e.key === 'Escape') handleCancel() }}
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: '1.8rem',
            fontWeight: 400,
            background: 'var(--surface-hover)',
            border: '1px solid var(--accent)',
            borderRadius: 'var(--radius)',
            color: 'var(--text)',
            padding: '4px 10px',
            outline: 'none',
          }}
        />
        <button onClick={handleSave} disabled={saving} className="btn-primary"
          style={{ fontSize: '0.72rem', padding: '6px 14px' }}>
          {saving ? 'Saving…' : 'Save'}
        </button>
        <button onClick={handleCancel} className="btn-ghost"
          style={{ fontSize: '0.72rem', padding: '6px 12px' }}>
          Cancel
        </button>
      </div>
    )
  }

  return (
    <button
      onClick={() => { setDraft(name); setEditing(true) }}
      style={{
        background: 'none', border: 'none', cursor: 'pointer',
        display: 'flex', alignItems: 'center', gap: '10px', padding: 0,
      }}
    >
      <h1 style={{
        fontFamily: 'var(--font-display)',
        fontSize: '1.8rem',
        fontWeight: 400,
        color: 'var(--text)',
        letterSpacing: '-0.02em',
        margin: 0,
      }}>
        {name}
      </h1>
      <span style={{
        fontSize: '0.68rem', color: 'var(--text-faint)',
        fontFamily: 'var(--font-sans)', letterSpacing: '0.05em',
      }}>
        edit
      </span>
    </button>
  )
}
```

- [ ] **Step 4: Run tests and confirm they pass**

```bash
npm test -- household-name-editor
```

Expected: 4 passing.

- [ ] **Step 5: Commit**

```bash
git add app/household/household-name-editor.tsx app/household/household-name-editor.test.tsx
git commit -m "feat: HouseholdNameEditor component"
```

---

### Task 6: InviteLinkPanel component

**Files:**
- Create: `app/household/invite-link-panel.tsx`
- Create: `app/household/invite-link-panel.test.tsx`

- [ ] **Step 1: Write the failing tests**

Create `app/household/invite-link-panel.test.tsx`:

```tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { InviteLinkPanel } from './invite-link-panel'

describe('InviteLinkPanel', () => {
  it('displays the full invite URL', () => {
    render(<InviteLinkPanel initialCode="abc-123" baseUrl="https://example.com" />)
    expect(screen.getByDisplayValue('https://example.com/join/abc-123')).toBeInTheDocument()
  })

  it('copies the URL to clipboard on Copy click', async () => {
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
    })
    render(<InviteLinkPanel initialCode="abc-123" baseUrl="https://example.com" />)
    fireEvent.click(screen.getByText('Copy link'))
    await waitFor(() =>
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith('https://example.com/join/abc-123')
    )
    expect(screen.getByText('Copied!')).toBeInTheDocument()
  })

  it('updates the URL after regenerate is confirmed', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ invite_code: 'new-xyz-789' }),
    })
    window.confirm = vi.fn().mockReturnValue(true)
    render(<InviteLinkPanel initialCode="abc-123" baseUrl="https://example.com" />)
    fireEvent.click(screen.getByText('Regenerate link'))
    await waitFor(() =>
      expect(screen.getByDisplayValue('https://example.com/join/new-xyz-789')).toBeInTheDocument()
    )
  })

  it('does not regenerate if user cancels the confirmation', async () => {
    global.fetch = vi.fn()
    window.confirm = vi.fn().mockReturnValue(false)
    render(<InviteLinkPanel initialCode="abc-123" baseUrl="https://example.com" />)
    fireEvent.click(screen.getByText('Regenerate link'))
    expect(global.fetch).not.toHaveBeenCalled()
  })
})
```

- [ ] **Step 2: Run tests and confirm they fail**

```bash
npm test -- invite-link-panel
```

Expected: 4 failures.

- [ ] **Step 3: Implement the component**

Create `app/household/invite-link-panel.tsx`:

```tsx
'use client'
import { useState } from 'react'

type Props = {
  initialCode: string
  baseUrl: string
}

export function InviteLinkPanel({ initialCode, baseUrl }: Props) {
  const [code, setCode] = useState(initialCode)
  const [copied, setCopied] = useState(false)
  const [regenerating, setRegenerating] = useState(false)

  const inviteUrl = `${baseUrl}/join/${code}`

  async function handleCopy() {
    await navigator.clipboard.writeText(inviteUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  async function handleRegenerate() {
    if (!confirm('This will invalidate the current link. Anyone with the old link won\'t be able to join. Continue?')) return
    setRegenerating(true)
    const res = await fetch('/api/households/regenerate-invite', { method: 'POST' })
    if (res.ok) {
      const { invite_code } = await res.json()
      setCode(invite_code)
    }
    setRegenerating(false)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
        <input
          readOnly
          value={inviteUrl}
          onFocus={e => e.target.select()}
          style={{
            flex: 1,
            fontFamily: 'var(--font-sans)',
            fontSize: '0.78rem',
            background: 'var(--surface-hover)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            color: 'var(--text)',
            padding: '8px 12px',
            outline: 'none',
          }}
        />
        <button onClick={handleCopy} className="btn-primary"
          style={{ whiteSpace: 'nowrap', fontSize: '0.78rem' }}>
          {copied ? 'Copied!' : 'Copy link'}
        </button>
      </div>
      <button
        onClick={handleRegenerate}
        disabled={regenerating}
        className="btn-ghost"
        style={{ alignSelf: 'flex-start', fontSize: '0.72rem', padding: '6px 12px' }}
      >
        {regenerating ? 'Regenerating…' : 'Regenerate link'}
      </button>
    </div>
  )
}
```

- [ ] **Step 4: Run tests and confirm they pass**

```bash
npm test -- invite-link-panel
```

Expected: 4 passing.

- [ ] **Step 5: Commit**

```bash
git add app/household/invite-link-panel.tsx app/household/invite-link-panel.test.tsx
git commit -m "feat: InviteLinkPanel component"
```

---

### Task 7: Household settings page

**Files:**
- Create: `app/household/page.tsx`

No automated test for this server component — verification is the running app.

- [ ] **Step 1: Create the page**

Create `app/household/page.tsx`:

```tsx
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { HouseholdNameEditor } from './household-name-editor'
import { InviteLinkPanel } from './invite-link-panel'

export const metadata = { title: 'Household' }

export default async function HouseholdPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/sign-in')

  const service = createServiceClient()

  const { data: userData } = await service
    .from('users').select('household_id').eq('id', user.id).single()
  if (!userData?.household_id) redirect('/')

  const { data: household } = await service
    .from('households')
    .select('id, name, invite_code')
    .eq('id', userData.household_id)
    .single()
  if (!household) redirect('/')

  const { data: members } = await service
    .from('users')
    .select('id, name, email')
    .eq('household_id', household.id)
    .order('name')

  const headersList = await headers()
  const host = headersList.get('host') ?? 'localhost:3000'
  const protocol = host.startsWith('localhost') ? 'http' : 'https'
  const baseUrl = `${protocol}://${host}`

  return (
    <div style={{
      maxWidth: '640px', margin: '0 auto',
      padding: '2.5rem 1.5rem',
      display: 'flex', flexDirection: 'column', gap: '3rem',
    }}>
      {/* Name */}
      <div>
        <p className="label" style={{ marginBottom: '0.5rem' }}>Household</p>
        <HouseholdNameEditor initialName={household.name} householdId={household.id} />
      </div>

      {/* Members */}
      <div>
        <span className="accent-rule" />
        <p className="label" style={{ marginBottom: '0.75rem' }}>Members</p>
        <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {(members ?? []).map(member => (
            <li key={member.id} style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              paddingBottom: '10px', borderBottom: '1px solid var(--border-subtle)',
            }}>
              <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.88rem', color: 'var(--text)' }}>
                {member.name || member.email}
              </span>
              <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                {member.email}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Invite */}
      <div>
        <span className="accent-rule" />
        <p className="label" style={{ marginBottom: '0.4rem' }}>Invite link</p>
        <p style={{
          fontFamily: 'var(--font-sans)', fontSize: '0.82rem',
          color: 'var(--text-muted)', marginBottom: '0.75rem',
        }}>
          Anyone with this link can join your household.
        </p>
        <InviteLinkPanel initialCode={household.invite_code} baseUrl={baseUrl} />
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Verify build passes**

```bash
npm run build
```

Expected: clean build.

- [ ] **Step 3: Verify the page works**

Start the dev server (`npm run dev`), navigate to `http://localhost:3000/household`.

Check:
- Household name displays with "edit" label next to it
- Clicking the name opens the inline input
- Members list shows your account
- Invite link is displayed with a copy button

- [ ] **Step 4: Commit**

```bash
git add app/household/page.tsx
git commit -m "feat: household settings page"
```

---

### Task 8: Join page + sign-in next-param

**Files:**
- Create: `app/join/[code]/page.tsx`
- Modify: `app/auth/sign-in/page.tsx`

- [ ] **Step 1: Update sign-in to honour ?next= param**

Open `app/auth/sign-in/page.tsx`. This is a `'use client'` component. It currently does `router.push('/')` after successful sign-in. Update it to read the `next` search param and redirect there instead.

Replace the entire file content with:

```tsx
'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense } from 'react'

function SignInForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) { setError(error.message); setLoading(false); return }
    const next = searchParams.get('next') ?? '/'
    router.push(next)
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" type="email" required value={email}
          onChange={e => setEmail(e.target.value)}
          style={{
            background: 'var(--surface)', border: '1px solid var(--border)',
            borderRadius: 'var(--radius)', color: 'var(--text)',
            fontFamily: 'var(--font-sans)', fontSize: '0.875rem',
            padding: '9px 12px', outline: 'none', width: '100%',
          }} />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <label className="label" htmlFor="password">Password</label>
        <input id="password" type="password" required value={password}
          onChange={e => setPassword(e.target.value)}
          style={{
            background: 'var(--surface)', border: '1px solid var(--border)',
            borderRadius: 'var(--radius)', color: 'var(--text)',
            fontFamily: 'var(--font-sans)', fontSize: '0.875rem',
            padding: '9px 12px', outline: 'none', width: '100%',
          }} />
      </div>
      {error && (
        <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.8rem', color: '#e05a5a' }}>
          {error}
        </p>
      )}
      <button type="submit" disabled={loading} className="btn-primary" style={{ marginTop: '0.5rem' }}>
        {loading ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  )
}

export default function SignInPage() {
  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center',
      justifyContent: 'center', padding: '2rem', background: 'var(--bg)',
    }}>
      <div style={{ width: '100%', maxWidth: '360px' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <h1 style={{
            fontFamily: 'var(--font-display)', fontStyle: 'italic',
            fontWeight: 300, fontSize: '2.5rem', letterSpacing: '-0.02em',
            color: 'var(--text)', marginBottom: '0.5rem',
          }}>Fork It</h1>
          <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Your household recipe manager
          </p>
        </div>
        <Suspense>
          <SignInForm />
        </Suspense>
        <p style={{
          fontFamily: 'var(--font-sans)', fontSize: '0.78rem',
          color: 'var(--text-muted)', textAlign: 'center', marginTop: '1.5rem',
        }}>
          No account?{' '}
          <a href="/auth/sign-up" style={{ color: 'var(--accent)', textDecoration: 'none' }}>
            Sign up
          </a>
        </p>
      </div>
    </div>
  )
}
```

Note: `useSearchParams()` must be inside a `<Suspense>` boundary — that's why the form is split into `SignInForm`.

- [ ] **Step 2: Create the join page**

Create `app/join/[code]/page.tsx`:

```tsx
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'

export default async function JoinPage({
  params,
}: {
  params: Promise<{ code: string }>
}) {
  const { code } = await params

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect(`/auth/sign-in?next=/join/${code}`)

  const service = createServiceClient()

  // User already in a household
  const { data: userData } = await service
    .from('users').select('household_id').eq('id', user.id).single()
  if (userData?.household_id) {
    return (
      <MessagePage
        label="Already joined"
        message="You're already part of a household."
        action={<Link href="/" className="btn-primary" style={{ textDecoration: 'none' }}>Go to recipes</Link>}
      />
    )
  }

  // Look up household by invite code
  const { data: household } = await service
    .from('households')
    .select('id, name')
    .eq('invite_code', code)
    .single()

  if (!household) {
    return (
      <MessagePage
        label="Invalid link"
        message="This invite link is no longer valid."
        action={<Link href="/" className="btn-ghost" style={{ textDecoration: 'none' }}>Go home</Link>}
      />
    )
  }

  // Assign user to household
  await service
    .from('users')
    .update({ household_id: household.id })
    .eq('id', user.id)

  redirect('/')
}

function MessagePage({
  label,
  message,
  action,
}: {
  label: string
  message: string
  action: React.ReactNode
}) {
  return (
    <div style={{
      maxWidth: '400px', margin: '8rem auto',
      padding: '0 1.5rem', textAlign: 'center',
      display: 'flex', flexDirection: 'column', gap: '1.5rem', alignItems: 'center',
    }}>
      <div>
        <p className="label" style={{ marginBottom: '0.5rem' }}>{label}</p>
        <p style={{ fontFamily: 'var(--font-sans)', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          {message}
        </p>
      </div>
      {action}
    </div>
  )
}
```

- [ ] **Step 3: Verify build passes**

```bash
npm run build
```

Expected: clean build.

- [ ] **Step 4: Commit**

```bash
git add app/join/[code]/page.tsx app/auth/sign-in/page.tsx
git commit -m "feat: join page and sign-in next-param support"
```

---

### Task 9: Add Household nav link

**Files:**
- Modify: `app/layout.tsx`

- [ ] **Step 1: Add the nav link**

Open `app/layout.tsx`. Find the nav block:

```tsx
<nav style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
  <Link href="/" className="nav-link">Recipes</Link>
  <Link href="/import" className="nav-link">Import</Link>
  <Link href="/plan" className="nav-link">Plan</Link>
  <Link href="/shopping" className="nav-link">Shopping</Link>
</nav>
```

Replace with:

```tsx
<nav style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
  <Link href="/" className="nav-link">Recipes</Link>
  <Link href="/import" className="nav-link">Import</Link>
  <Link href="/plan" className="nav-link">Plan</Link>
  <Link href="/shopping" className="nav-link">Shopping</Link>
  <Link href="/household" className="nav-link">Household</Link>
</nav>
```

- [ ] **Step 2: Verify build passes**

```bash
npm run build
```

Expected: clean build.

- [ ] **Step 3: Run all tests**

```bash
npm test
```

Expected: all tests pass.

- [ ] **Step 4: Commit**

```bash
git add app/layout.tsx
git commit -m "feat: add Household nav link"
```
