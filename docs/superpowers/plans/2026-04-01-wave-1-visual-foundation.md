# Wave 1: Visual Foundation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Get the app running with real UI, seeded data, and the full design system so the design can be reviewed and feedback given before building import, meal planning, shopping list, and cook mode.

**Architecture:** Next.js 16 App Router + Supabase (Postgres, Auth) + shadcn/ui. All design tokens and components are pre-built in `app/globals.css`, `app/layout.tsx`, `components/recipes/recipe-card.tsx`, and `components/recipes/recipe-grid.tsx`. Tasks here scaffold the project, wire up auth, and seed enough recipe data to see the UI working end-to-end.

**Tech Stack:** Next.js 16, Supabase (`@supabase/ssr`, `@supabase/supabase-js`), shadcn/ui, Tailwind CSS, Fraunces + Epilogue (via `next/font/google`), Vitest

**Feedback checkpoint:** After Task 6, the app is running at `http://localhost:3000` with seeded recipes, sign-in/sign-up, and the recipe library + detail pages. This is where to pause and review the design.

---

## Task 1: Project Scaffolding

**Files:**
- Create: Next.js project scaffold
- Create: `vitest.config.ts`
- Create: `vitest.setup.ts`
- Create: `.env.local`
- Modify: `package.json`

- [ ] **Step 1: Scaffold Next.js 16 app**

```bash
npx create-next-app@latest . --typescript --tailwind --app --no-src-dir --import-alias "@/*"
```

When prompted: say Yes to ESLint, No to Turbopack (we'll configure manually), No to `src/` directory, Yes to `@/*` alias.

Expected: Project scaffolded. `package.json`, `app/`, `public/` created.

- [ ] **Step 2: Install dependencies**

```bash
npm install @supabase/ssr @supabase/supabase-js
npm install --save-dev vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom
```

- [ ] **Step 3: Install and init shadcn/ui**

```bash
npx shadcn@latest init
```

When prompted: style = Default, base color = Zinc, CSS variables = yes.

```bash
npx shadcn@latest add button input label card badge separator
```

- [ ] **Step 4: Create vitest.config.ts**

```typescript
// vitest.config.ts
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
  },
  resolve: {
    alias: { '@': resolve(__dirname, '.') },
  },
})
```

- [ ] **Step 5: Create vitest.setup.ts**

```typescript
// vitest.setup.ts
import '@testing-library/jest-dom'
```

- [ ] **Step 6: Add test script to package.json**

In `package.json`, add to `"scripts"`:
```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 7: Create .env.local**

```bash
# .env.local
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```

Get these values from your Supabase project → Settings → API.

- [ ] **Step 8: Add .env.local to .gitignore**

Verify `.gitignore` includes:
```
.env*.local
.superpowers/
```

- [ ] **Step 9: Link to Vercel and pull env vars**

```bash
vercel link
vercel env pull
```

This provisions `VERCEL_OIDC_TOKEN` for AI Gateway. Re-run if token expires (~24h).

- [ ] **Step 10: Verify dev server starts**

```bash
npm run dev
```

Expected: Server at http://localhost:3000 with no errors.

- [ ] **Step 11: Commit**

```bash
git add -A
git commit -m "feat: scaffold Next.js 16 app with Supabase, shadcn, vitest"
```

---

## Task 2: Apply Design System

The design files already exist in the repo. This task copies them into the scaffolded project (overwriting the create-next-app defaults).

**Files:**
- Overwrite: `app/globals.css` ← already authored
- Overwrite: `app/layout.tsx` ← already authored
- Overwrite: `tailwind.config.ts` ← already authored

- [ ] **Step 1: Confirm design files are present**

```bash
ls app/globals.css app/layout.tsx tailwind.config.ts components/recipes/recipe-card.tsx components/recipes/recipe-grid.tsx
```

Expected: All 5 files found. If any are missing, they are in git — `git checkout HEAD -- <file>`.

- [ ] **Step 2: Create lib directory structure**

```bash
mkdir -p lib/supabase lib/import lib/ai lib/shopping
mkdir -p components/meal-plan components/cook
```

- [ ] **Step 3: Verify dev server still starts cleanly**

```bash
npm run dev
```

Expected: No import errors. The homepage renders (may throw a Supabase error until Task 3 is done — that's fine).

- [ ] **Step 4: Commit**

```bash
git add app/globals.css app/layout.tsx tailwind.config.ts
git commit -m "design: apply dark culinary editorial theme"
```

---

## Task 3: Supabase Schema

**Files:**
- Create: `supabase/migrations/001_initial.sql`

- [ ] **Step 1: Create migration file**

```sql
-- supabase/migrations/001_initial.sql

CREATE TABLE households (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL
);

CREATE TABLE users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  household_id uuid REFERENCES households(id),
  email text NOT NULL,
  name text NOT NULL DEFAULT ''
);

CREATE TABLE recipes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  source_url text,
  source_type text NOT NULL DEFAULT 'manual'
    CHECK (source_type IN ('instagram','youtube','tiktok','web','manual')),
  image_url text,
  servings int NOT NULL DEFAULT 4,
  prep_mins int NOT NULL DEFAULT 0,
  cook_mins int NOT NULL DEFAULT 0,
  tags text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE ingredients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id uuid NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  name text NOT NULL,
  quantity numeric NOT NULL DEFAULT 0,
  unit text NOT NULL DEFAULT '',
  notes text,
  sort_order int NOT NULL DEFAULT 0
);

CREATE TABLE steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id uuid NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  sort_order int NOT NULL DEFAULT 0,
  description text NOT NULL,
  duration_secs int
);

CREATE TABLE meal_plan_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  date date NOT NULL,
  slot text NOT NULL CHECK (slot IN ('breakfast','lunch','dinner','snack')),
  recipe_id uuid REFERENCES recipes(id) ON DELETE SET NULL,
  note text,
  CONSTRAINT at_least_one_content CHECK (recipe_id IS NOT NULL OR note IS NOT NULL)
);

-- Enable RLS
ALTER TABLE households ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_plan_entries ENABLE ROW LEVEL SECURITY;

-- Helper: current user's household
CREATE OR REPLACE FUNCTION get_my_household_id()
RETURNS uuid LANGUAGE sql STABLE AS $$
  SELECT household_id FROM users WHERE id = auth.uid()
$$;

-- Policies
CREATE POLICY "view own household" ON households
  FOR SELECT USING (id = get_my_household_id());

CREATE POLICY "view household members" ON users
  FOR SELECT USING (household_id = get_my_household_id());
CREATE POLICY "update own user" ON users
  FOR UPDATE USING (id = auth.uid());
CREATE POLICY "insert own user" ON users
  FOR INSERT WITH CHECK (id = auth.uid());

CREATE POLICY "household recipes" ON recipes
  FOR ALL USING (household_id = get_my_household_id());

CREATE POLICY "household ingredients" ON ingredients
  FOR ALL USING (
    recipe_id IN (SELECT id FROM recipes WHERE household_id = get_my_household_id())
  );

CREATE POLICY "household steps" ON steps
  FOR ALL USING (
    recipe_id IN (SELECT id FROM recipes WHERE household_id = get_my_household_id())
  );

CREATE POLICY "household meal plan" ON meal_plan_entries
  FOR ALL USING (household_id = get_my_household_id());
```

- [ ] **Step 2: Run migration in Supabase dashboard**

Open your Supabase project → SQL Editor → paste the full contents of `001_initial.sql` → Run.

Expected: "Success. No rows returned."

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/001_initial.sql
git commit -m "feat: add database schema and RLS policies"
```

---

## Task 4: Supabase Clients + Auth Middleware

**Files:**
- Create: `lib/supabase/client.ts`
- Create: `lib/supabase/server.ts`
- Create: `proxy.ts`
- Create: `lib/types.ts`

- [ ] **Step 1: Create browser Supabase client**

```typescript
// lib/supabase/client.ts
import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
```

- [ ] **Step 2: Create server Supabase client**

```typescript
// lib/supabase/server.ts
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function createClient() {
  const cookieStore = await cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options))
        },
      },
    }
  )
}

export async function createServiceClient() {
  const cookieStore = await cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options))
        },
      },
    }
  )
}
```

- [ ] **Step 3: Create proxy.ts (auth middleware)**

```typescript
// proxy.ts  — project root, same level as app/
import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'

const PUBLIC_PATHS = ['/auth/sign-in', '/auth/sign-up', '/auth/callback']

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options))
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  const path = request.nextUrl.pathname
  const isPublic = PUBLIC_PATHS.some(p => path.startsWith(p))

  if (!user && !isPublic) {
    return NextResponse.redirect(new URL('/auth/sign-in', request.url))
  }
  if (user && path.startsWith('/auth/sign-in')) {
    return NextResponse.redirect(new URL('/', request.url))
  }

  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api).*)'],
}
```

- [ ] **Step 4: Create shared types**

```typescript
// lib/types.ts
export type Household = {
  id: string
  name: string
}

export type Ingredient = {
  id: string
  recipe_id: string
  name: string
  quantity: number
  unit: string
  notes: string | null
  sort_order: number
}

export type Step = {
  id: string
  recipe_id: string
  sort_order: number
  description: string
  duration_secs: number | null
}

export type Recipe = {
  id: string
  household_id: string
  title: string
  description: string
  source_url: string | null
  source_type: 'instagram' | 'youtube' | 'tiktok' | 'web' | 'manual'
  image_url: string | null
  servings: number
  prep_mins: number
  cook_mins: number
  tags: string[]
  created_at: string
  ingredients?: Ingredient[]
  steps?: Step[]
}

export type MealPlanEntry = {
  id: string
  household_id: string
  date: string
  slot: 'breakfast' | 'lunch' | 'dinner' | 'snack'
  recipe_id: string | null
  note: string | null
  recipe?: Recipe
}

export type ExtractedRecipe = {
  title: string
  description: string
  source_url: string | null
  source_type: Recipe['source_type']
  image_url: string | null
  servings: number
  prep_mins: number
  cook_mins: number
  tags: string[]
  ingredients: Array<Omit<Ingredient, 'id' | 'recipe_id'>>
  steps: Array<Omit<Step, 'id' | 'recipe_id'>>
}

export type AggregatedIngredient = {
  name: string
  totalQuantity: number
  unit: string
  recipeNames: string[]
}
```

- [ ] **Step 5: Commit**

```bash
git add lib/supabase/ lib/types.ts proxy.ts
git commit -m "feat: add Supabase clients, shared types, and auth middleware"
```

---

## Task 5: Auth Pages + Household Onboarding

**Files:**
- Create: `app/auth/sign-in/page.tsx`
- Create: `app/auth/sign-up/page.tsx`
- Create: `app/auth/callback/route.ts`
- Create: `app/auth/onboarding/page.tsx`
- Create: `app/api/households/route.ts`

- [ ] **Step 1: Create sign-in page**

```tsx
// app/auth/sign-in/page.tsx
'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export default function SignInPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) { setError(error.message); setLoading(false); return }
    router.push('/')
    router.refresh()
  }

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

          <button type="submit" disabled={loading} className="btn-primary"
            style={{ marginTop: '0.5rem' }}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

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

- [ ] **Step 2: Create sign-up page**

```tsx
// app/auth/sign-up/page.tsx
'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function SignUpPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const supabase = createClient()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    const { error } = await supabase.auth.signUp({
      email, password, options: { data: { name } },
    })
    if (error) { setError(error.message); return }
    setDone(true)
  }

  const fieldStyle = {
    background: 'var(--surface)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius)', color: 'var(--text)',
    fontFamily: 'var(--font-sans)', fontSize: '0.875rem',
    padding: '9px 12px', outline: 'none', width: '100%',
  }

  if (done) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center', maxWidth: '360px' }}>
        <div style={{
          fontFamily: 'var(--font-display)', fontStyle: 'italic',
          fontSize: '3rem', fontWeight: 300, color: 'var(--accent)', marginBottom: '1rem',
        }}>✓</div>
        <p style={{ fontFamily: 'var(--font-sans)', color: 'var(--text)', marginBottom: '0.5rem' }}>
          Check your email
        </p>
        <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          We sent a confirmation link to {email}
        </p>
      </div>
    </div>
  )

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center',
      justifyContent: 'center', padding: '2rem',
    }}>
      <div style={{ width: '100%', maxWidth: '360px' }}>
        <h1 style={{
          fontFamily: 'var(--font-display)', fontStyle: 'italic', fontWeight: 300,
          fontSize: '2rem', letterSpacing: '-0.02em', color: 'var(--text)',
          marginBottom: '2rem',
        }}>Create account</h1>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {[
            { id: 'name', label: 'Name', type: 'text', val: name, set: setName },
            { id: 'email', label: 'Email', type: 'email', val: email, set: setEmail },
            { id: 'password', label: 'Password', type: 'password', val: password, set: setPassword, min: 8 },
          ].map(f => (
            <div key={f.id} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label className="label" htmlFor={f.id}>{f.label}</label>
              <input id={f.id} type={f.type} required value={f.val}
                minLength={f.min} onChange={e => f.set(e.target.value)} style={fieldStyle} />
            </div>
          ))}

          {error && <p style={{ fontSize: '0.8rem', color: '#e05a5a', fontFamily: 'var(--font-sans)' }}>{error}</p>}

          <button type="submit" className="btn-primary" style={{ marginTop: '0.5rem' }}>
            Create account
          </button>
        </form>

        <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.78rem', color: 'var(--text-muted)', textAlign: 'center', marginTop: '1.5rem' }}>
          Have an account?{' '}
          <a href="/auth/sign-in" style={{ color: 'var(--accent)', textDecoration: 'none' }}>Sign in</a>
        </p>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Create auth callback route**

```typescript
// app/auth/callback/route.ts
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')

  if (code) {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error && data.user) {
      const { data: userData } = await supabase
        .from('users').select('household_id').eq('id', data.user.id).single()
      if (!userData?.household_id) {
        return NextResponse.redirect(`${origin}/auth/onboarding`)
      }
      return NextResponse.redirect(`${origin}/`)
    }
  }
  return NextResponse.redirect(`${origin}/auth/sign-in?error=callback_failed`)
}
```

- [ ] **Step 4: Create household API route**

```typescript
// app/api/households/route.ts
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { name } = await request.json()
  if (!name?.trim()) return NextResponse.json({ error: 'Name required' }, { status: 400 })

  const { data: household, error: hError } = await supabase
    .from('households').insert({ name: name.trim() }).select().single()
  if (hError) return NextResponse.json({ error: hError.message }, { status: 500 })

  const { error: uError } = await supabase.from('users').upsert({
    id: user.id, household_id: household.id,
    email: user.email!, name: user.user_metadata?.name ?? '',
  })
  if (uError) return NextResponse.json({ error: uError.message }, { status: 500 })

  return NextResponse.json({ household })
}
```

- [ ] **Step 5: Create onboarding page**

```tsx
// app/auth/onboarding/page.tsx
'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function OnboardingPage() {
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const res = await fetch('/api/households', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    })
    if (!res.ok) { const d = await res.json(); setError(d.error); return }
    router.push('/')
    router.refresh()
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center',
      justifyContent: 'center', padding: '2rem',
    }}>
      <div style={{ width: '100%', maxWidth: '360px' }}>
        <h1 style={{
          fontFamily: 'var(--font-display)', fontStyle: 'italic', fontWeight: 300,
          fontSize: '2rem', letterSpacing: '-0.02em', marginBottom: '0.5rem', color: 'var(--text)',
        }}>Name your kitchen</h1>
        <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '2rem' }}>
          This is how your household space will be labelled.
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label className="label" htmlFor="name">Household name</label>
            <input id="name" required value={name}
              onChange={e => setName(e.target.value)} placeholder="e.g. The Smiths"
              style={{
                background: 'var(--surface)', border: '1px solid var(--border)',
                borderRadius: 'var(--radius)', color: 'var(--text)',
                fontFamily: 'var(--font-sans)', fontSize: '0.875rem',
                padding: '9px 12px', outline: 'none', width: '100%',
              }} />
          </div>
          {error && <p style={{ fontSize: '0.8rem', color: '#e05a5a', fontFamily: 'var(--font-sans)' }}>{error}</p>}
          <button type="submit" className="btn-primary">Let's cook</button>
        </form>
      </div>
    </div>
  )
}
```

- [ ] **Step 6: Verify auth flow manually**

```bash
npm run dev
```

1. http://localhost:3000 → redirects to /auth/sign-in ✓
2. Sign up → confirmation email sent ✓
3. Confirm email → redirected to /auth/onboarding ✓
4. Name household → redirected to / ✓

- [ ] **Step 7: Commit**

```bash
git add app/auth/ app/api/households/
git commit -m "feat: add auth pages and household onboarding"
```

---

## Task 6: Recipe Library + Seed Data

**Files:**
- Create: `app/api/recipes/route.ts`
- Create: `app/api/recipes/[id]/route.ts`
- Create: `app/recipes/[id]/page.tsx`
- Create: `app/api/seed/route.ts` (dev only — seeding endpoint)

- [ ] **Step 1: Create recipe list + create API route**

```typescript
// app/api/recipes/route.ts
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const search = searchParams.get('search')

  let query = supabase
    .from('recipes')
    .select('*, ingredients(*), steps(*)')
    .order('created_at', { ascending: false })

  if (search) query = query.ilike('title', `%${search}%`)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ recipes: data })
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: userData } = await supabase
    .from('users').select('household_id').eq('id', user.id).single()
  if (!userData?.household_id) return NextResponse.json({ error: 'No household' }, { status: 400 })

  const body = await request.json()
  const { ingredients, steps, ...recipeFields } = body

  const { data: recipe, error: rError } = await supabase
    .from('recipes')
    .insert({ ...recipeFields, household_id: userData.household_id })
    .select().single()
  if (rError) return NextResponse.json({ error: rError.message }, { status: 500 })

  if (ingredients?.length) {
    await supabase.from('ingredients').insert(
      ingredients.map((i: object) => ({ ...i, recipe_id: recipe.id }))
    )
  }
  if (steps?.length) {
    await supabase.from('steps').insert(
      steps.map((s: object) => ({ ...s, recipe_id: recipe.id }))
    )
  }

  return NextResponse.json({ recipe }, { status: 201 })
}
```

- [ ] **Step 2: Create recipe detail API route**

```typescript
// app/api/recipes/[id]/route.ts
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data, error } = await supabase
    .from('recipes').select('*, ingredients(*), steps(*)').eq('id', id).single()
  if (error) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ recipe: data })
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const { ingredients, steps, ...recipeFields } = body

  const { error: rError } = await supabase.from('recipes').update(recipeFields).eq('id', id)
  if (rError) return NextResponse.json({ error: rError.message }, { status: 500 })

  await supabase.from('ingredients').delete().eq('recipe_id', id)
  await supabase.from('steps').delete().eq('recipe_id', id)
  if (ingredients?.length) {
    await supabase.from('ingredients').insert(
      ingredients.map((i: object) => ({ ...i, recipe_id: id }))
    )
  }
  if (steps?.length) {
    await supabase.from('steps').insert(
      steps.map((s: object) => ({ ...s, recipe_id: id }))
    )
  }

  return NextResponse.json({ success: true })
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { error } = await supabase.from('recipes').delete().eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}
```

- [ ] **Step 3: Create recipe detail page**

```tsx
// app/recipes/[id]/page.tsx
import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import type { Recipe } from '@/lib/types'

export default async function RecipeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('recipes').select('*, ingredients(*), steps(*)').eq('id', id).single()

  if (error || !data) notFound()
  const recipe: Recipe = data

  const ingredients = [...(recipe.ingredients ?? [])].sort((a, b) => a.sort_order - b.sort_order)
  const steps = [...(recipe.steps ?? [])].sort((a, b) => a.sort_order - b.sort_order)

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '2.5rem 1.5rem' }}>
      <Link href="/" style={{
        display: 'inline-flex', alignItems: 'center', gap: '6px',
        fontFamily: 'var(--font-sans)', fontSize: '0.72rem', fontWeight: 500,
        letterSpacing: '0.08em', textTransform: 'uppercase',
        color: 'var(--text-muted)', textDecoration: 'none', marginBottom: '2rem',
      }}>← All recipes</Link>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '3rem', alignItems: 'start' }}>
        {/* Left: image */}
        <div>
          {recipe.image_url ? (
            <div style={{ borderRadius: '8px', overflow: 'hidden', aspectRatio: '3/4' }}>
              <img src={recipe.image_url} alt={recipe.title}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            </div>
          ) : (
            <div style={{
              aspectRatio: '3/4', borderRadius: '8px', background: 'var(--surface)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: '1px solid var(--border)',
            }}>
              <span style={{
                fontFamily: 'var(--font-display)', fontStyle: 'italic',
                fontSize: '6rem', fontWeight: 300, color: 'var(--text-faint)',
              }}>
                {recipe.title.charAt(0)}
              </span>
            </div>
          )}
        </div>

        {/* Right: content */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {/* Header */}
          <div>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '0.75rem' }}>
              {recipe.tags.map(tag => (
                <span key={tag} className="tag">{tag}</span>
              ))}
            </div>
            <h1 style={{
              fontFamily: 'var(--font-display)', fontWeight: 400,
              fontSize: '2.5rem', letterSpacing: '-0.025em', lineHeight: 1.1,
              color: 'var(--text)', marginBottom: '0.5rem',
            }}>{recipe.title}</h1>
            {recipe.description && (
              <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                {recipe.description}
              </p>
            )}
            <div style={{ display: 'flex', gap: '1.5rem', marginTop: '1rem' }}>
              {recipe.prep_mins > 0 && (
                <div>
                  <p className="label">Prep</p>
                  <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 400, color: 'var(--text)' }}>
                    {recipe.prep_mins}<span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: '3px' }}>min</span>
                  </p>
                </div>
              )}
              {recipe.cook_mins > 0 && (
                <div>
                  <p className="label">Cook</p>
                  <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 400, color: 'var(--text)' }}>
                    {recipe.cook_mins}<span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: '3px' }}>min</span>
                  </p>
                </div>
              )}
              {recipe.servings > 0 && (
                <div>
                  <p className="label">Serves</p>
                  <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 400, color: 'var(--text)' }}>
                    {recipe.servings}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Cook mode CTA */}
          <div style={{ display: 'flex', gap: '8px' }}>
            <Link href={`/cook/${recipe.id}`} className="btn-primary"
              style={{ textDecoration: 'none' }}>
              Start cooking →
            </Link>
          </div>

          {/* Ingredients */}
          {ingredients.length > 0 && (
            <div>
              <span className="accent-rule" />
              <p className="label" style={{ marginBottom: '0.75rem' }}>Ingredients</p>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {ingredients.map(ing => (
                  <li key={ing.id} style={{
                    display: 'flex', gap: '8px', alignItems: 'baseline',
                    fontFamily: 'var(--font-sans)', fontSize: '0.88rem',
                    paddingBottom: '6px', borderBottom: '1px solid var(--border-subtle)',
                  }}>
                    {ing.quantity > 0 && (
                      <span style={{ color: 'var(--accent)', fontWeight: 500, minWidth: '60px', fontSize: '0.82rem' }}>
                        {ing.quantity} {ing.unit}
                      </span>
                    )}
                    <span style={{ color: 'var(--text)' }}>{ing.name}</span>
                    {ing.notes && <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>({ing.notes})</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Steps */}
          {steps.length > 0 && (
            <div>
              <span className="accent-rule" />
              <p className="label" style={{ marginBottom: '0.75rem' }}>Method</p>
              <ol style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {steps.map((step, i) => (
                  <li key={step.id} style={{ display: 'flex', gap: '1rem' }}>
                    <span style={{
                      fontFamily: 'var(--font-display)', fontStyle: 'italic',
                      fontSize: '1.5rem', fontWeight: 300, color: 'var(--accent)',
                      lineHeight: 1, minWidth: '1.5rem',
                    }}>{i + 1}</span>
                    <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.88rem', lineHeight: 1.7, color: 'var(--text)', marginTop: '2px' }}>
                      {step.description}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Create seed data endpoint (dev only)**

This endpoint creates sample recipes so you can see the design with real content — not just an empty state.

```typescript
// app/api/seed/route.ts
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// Only runs in development
export async function POST() {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'Not available in production' }, { status: 403 })
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Sign in first' }, { status: 401 })

  const { data: userData } = await supabase
    .from('users').select('household_id').eq('id', user.id).single()
  if (!userData?.household_id) {
    return NextResponse.json({ error: 'Complete onboarding first' }, { status: 400 })
  }

  const hid = userData.household_id

  const seedRecipes = [
    {
      title: 'Spaghetti Carbonara',
      description: 'A Roman classic. The secret is in the emulsion — no cream, ever.',
      source_type: 'manual',
      image_url: 'https://images.unsplash.com/photo-1612874742237-6526221588e3?w=600&q=80',
      servings: 2, prep_mins: 10, cook_mins: 20,
      tags: ['italian', 'pasta', 'quick'],
      ingredients: [
        { name: 'spaghetti', quantity: 200, unit: 'g', sort_order: 0 },
        { name: 'guanciale or pancetta', quantity: 100, unit: 'g', sort_order: 1 },
        { name: 'egg yolks', quantity: 3, unit: '', sort_order: 2 },
        { name: 'Pecorino Romano', quantity: 50, unit: 'g', sort_order: 3 },
        { name: 'black pepper', quantity: 0, unit: '', notes: 'freshly cracked, generous', sort_order: 4 },
      ],
      steps: [
        { sort_order: 0, description: 'Bring a large pot of well-salted water to a boil. Add spaghetti and cook until al dente.', duration_secs: null },
        { sort_order: 1, description: 'Meanwhile, cook guanciale in a cold pan over medium heat until the fat renders and it turns golden and crisp.', duration_secs: 480 },
        { sort_order: 2, description: 'Whisk egg yolks with finely grated Pecorino and a generous amount of black pepper in a bowl.', duration_secs: null },
        { sort_order: 3, description: 'Reserve a cup of pasta water, then drain. Remove pan from heat. Add pasta to pan, toss with guanciale and fat.', duration_secs: null },
        { sort_order: 4, description: 'Add egg mixture and toss vigorously, adding pasta water splash by splash until a silky sauce coats every strand.', duration_secs: null },
      ],
    },
    {
      title: 'Thai Green Curry',
      description: 'Fragrant, creamy, and fiery — best made with homemade paste, but store-bought works well.',
      source_type: 'instagram',
      image_url: 'https://images.unsplash.com/photo-1455619452474-d2be8b1e70cd?w=600&q=80',
      servings: 4, prep_mins: 15, cook_mins: 25,
      tags: ['thai', 'curry', 'spicy'],
      ingredients: [
        { name: 'green curry paste', quantity: 3, unit: 'tbsp', sort_order: 0 },
        { name: 'coconut milk', quantity: 400, unit: 'ml', sort_order: 1 },
        { name: 'chicken thighs', quantity: 600, unit: 'g', notes: 'cut into pieces', sort_order: 2 },
        { name: 'kaffir lime leaves', quantity: 4, unit: '', sort_order: 3 },
        { name: 'fish sauce', quantity: 2, unit: 'tbsp', sort_order: 4 },
        { name: 'palm sugar', quantity: 1, unit: 'tsp', sort_order: 5 },
        { name: 'Thai basil', quantity: 0, unit: '', notes: 'handful', sort_order: 6 },
      ],
      steps: [
        { sort_order: 0, description: 'Heat a wok or deep pan over high heat. Add curry paste and fry in a splash of the coconut milk cream (top of the can) for 2 minutes until fragrant.', duration_secs: 120 },
        { sort_order: 1, description: 'Add chicken and stir to coat in the paste. Cook for 3 minutes until sealed on the outside.', duration_secs: 180 },
        { sort_order: 2, description: 'Pour in remaining coconut milk. Add kaffir lime leaves, fish sauce, and palm sugar. Bring to a simmer.', duration_secs: null },
        { sort_order: 3, description: 'Simmer for 15 minutes until chicken is cooked through and sauce has thickened slightly.', duration_secs: 900 },
        { sort_order: 4, description: 'Remove from heat, stir through Thai basil. Serve with jasmine rice.', duration_secs: null },
      ],
    },
    {
      title: 'Sourdough Focaccia',
      description: 'Dimpled, olive-oiled, and impossibly fluffy. A two-day process that is entirely hands-off.',
      source_type: 'web',
      image_url: 'https://images.unsplash.com/photo-1586444248902-2f64eddc13df?w=600&q=80',
      servings: 8, prep_mins: 30, cook_mins: 25,
      tags: ['bread', 'baking', 'vegetarian'],
      ingredients: [
        { name: 'bread flour', quantity: 500, unit: 'g', sort_order: 0 },
        { name: 'water', quantity: 430, unit: 'g', notes: 'room temperature', sort_order: 1 },
        { name: 'sourdough starter', quantity: 100, unit: 'g', notes: 'active', sort_order: 2 },
        { name: 'fine sea salt', quantity: 10, unit: 'g', sort_order: 3 },
        { name: 'extra virgin olive oil', quantity: 0, unit: '', notes: 'very generous', sort_order: 4 },
        { name: 'flaky sea salt', quantity: 0, unit: '', notes: 'for finishing', sort_order: 5 },
      ],
      steps: [
        { sort_order: 0, description: 'Mix flour, water, and starter. Rest for 30 minutes (autolyse).', duration_secs: 1800 },
        { sort_order: 1, description: 'Add salt. Perform 4 sets of stretch-and-folds over 2 hours, every 30 minutes.', duration_secs: 7200 },
        { sort_order: 2, description: 'Oil a baking tray generously. Transfer dough. Refrigerate overnight, uncovered.', duration_secs: null },
        { sort_order: 3, description: 'Remove from fridge 2 hours before baking. Dimple aggressively with oiled fingers. Drizzle more oil into dimples.', duration_secs: null },
        { sort_order: 4, description: 'Bake at 230°C (fan) for 25 minutes until deep golden brown.', duration_secs: 1500 },
      ],
    },
    {
      title: 'Roast Chicken with Herbs',
      description: 'The perfect Sunday roast. A dry brine overnight makes all the difference.',
      source_type: 'manual',
      image_url: 'https://images.unsplash.com/photo-1598103442097-8b74394b95c4?w=600&q=80',
      servings: 4, prep_mins: 20, cook_mins: 75,
      tags: ['chicken', 'roast', 'sunday'],
      ingredients: [
        { name: 'whole chicken', quantity: 1.8, unit: 'kg', sort_order: 0 },
        { name: 'kosher salt', quantity: 0, unit: '', notes: '1 tsp per kg', sort_order: 1 },
        { name: 'unsalted butter', quantity: 50, unit: 'g', notes: 'softened', sort_order: 2 },
        { name: 'thyme', quantity: 6, unit: 'sprigs', sort_order: 3 },
        { name: 'garlic', quantity: 4, unit: 'cloves', notes: 'unpeeled', sort_order: 4 },
        { name: 'lemon', quantity: 1, unit: '', sort_order: 5 },
      ],
      steps: [
        { sort_order: 0, description: 'Pat chicken dry. Salt generously all over including cavity. Refrigerate uncovered overnight.', duration_secs: null },
        { sort_order: 1, description: 'Remove from fridge 1 hour before cooking. Preheat oven to 220°C.', duration_secs: 3600 },
        { sort_order: 2, description: 'Rub softened butter under and over the skin. Stuff cavity with thyme, garlic, and halved lemon.', duration_secs: null },
        { sort_order: 3, description: 'Roast for 20 minutes at 220°C, then reduce to 180°C and roast a further 55 minutes until juices run clear.', duration_secs: 4500 },
        { sort_order: 4, description: 'Rest for at least 15 minutes before carving.', duration_secs: 900 },
      ],
    },
    {
      title: 'Miso Glazed Salmon',
      description: 'Restaurant-quality in 20 minutes flat. The miso caramelises into something extraordinary.',
      source_type: 'instagram',
      image_url: 'https://images.unsplash.com/photo-1485704686097-ed47f7263ca4?w=600&q=80',
      servings: 2, prep_mins: 5, cook_mins: 12,
      tags: ['fish', 'japanese', 'quick', 'weeknight'],
      ingredients: [
        { name: 'salmon fillets', quantity: 2, unit: '', notes: 'skin on, 180g each', sort_order: 0 },
        { name: 'white miso paste', quantity: 2, unit: 'tbsp', sort_order: 1 },
        { name: 'mirin', quantity: 2, unit: 'tbsp', sort_order: 2 },
        { name: 'soy sauce', quantity: 1, unit: 'tbsp', sort_order: 3 },
        { name: 'sesame oil', quantity: 1, unit: 'tsp', sort_order: 4 },
        { name: 'sesame seeds and spring onion', quantity: 0, unit: '', notes: 'to serve', sort_order: 5 },
      ],
      steps: [
        { sort_order: 0, description: 'Mix miso, mirin, soy sauce, and sesame oil into a smooth glaze.', duration_secs: null },
        { sort_order: 1, description: 'Pat salmon dry. Spoon glaze over the top of each fillet. Marinate for at least 15 minutes, or up to overnight.', duration_secs: 900 },
        { sort_order: 2, description: 'Heat oven grill/broiler to high. Line a tray with foil.', duration_secs: null },
        { sort_order: 3, description: 'Grill salmon for 10–12 minutes until glaze is deeply caramelised and fish flakes in the centre.', duration_secs: 720 },
        { sort_order: 4, description: 'Scatter with sesame seeds and sliced spring onion. Serve with steamed rice and pickled ginger.', duration_secs: null },
      ],
    },
  ]

  for (const seed of seedRecipes) {
    const { ingredients, steps, ...fields } = seed
    const { data: recipe, error } = await supabase
      .from('recipes')
      .insert({ ...fields, household_id: hid })
      .select().single()
    if (error || !recipe) continue

    await supabase.from('ingredients').insert(
      ingredients.map(i => ({ ...i, recipe_id: recipe.id }))
    )
    await supabase.from('steps').insert(
      steps.map(s => ({ ...s, recipe_id: recipe.id }))
    )
  }

  return NextResponse.json({ seeded: seedRecipes.length })
}
```

- [ ] **Step 5: Seed the database**

Make sure you're signed in first, then run:

```bash
curl -X POST http://localhost:3000/api/seed
```

Expected: `{"seeded":5}`

- [ ] **Step 6: Review the design at http://localhost:3000**

1. Recipe library loads with 5 seeded recipes in the magazine grid
2. Featured recipe (Spaghetti Carbonara) appears large at the top left
3. Remaining 4 recipes in a responsive 3-column grid
4. Click a recipe → detail page with two-column layout, styled ingredients and method
5. Check the nav, typography, card hover states, animations

**This is the feedback checkpoint.** Review and share what you'd like changed before proceeding to Wave 2.

- [ ] **Step 7: Commit**

```bash
git add app/api/recipes/ app/api/seed/ app/recipes/
git commit -m "feat: recipe library, detail page, and seed data for design review"
```

---

## Wave 1 Complete

At this point you have:
- ✅ Scaffolded Next.js 16 app on Vercel
- ✅ Supabase schema with RLS
- ✅ Sign up / sign in / household onboarding
- ✅ Recipe library with search (homepage)
- ✅ Recipe detail page
- ✅ 5 seeded recipes to visualise the design

**Wave 2** (after design feedback) covers: recipe import pipeline, meal planner, shopping list, cook mode, and production deploy.
