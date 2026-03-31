# Recipe App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a household recipe app with recipe library + AI import, weekly meal planner, shopping list, and cook mode — deployed on Vercel with Supabase as the backend.

**Architecture:** Next.js 16 App Router on Vercel. All data mutations go through Route Handlers (`/api/...`) — no Server Actions — so React Native can consume the same API later. Supabase provides Postgres (with RLS for household isolation), Auth, and Storage. AI recipe extraction uses Vercel AI Gateway + AI SDK v6.

**Tech Stack:** Next.js 16, Supabase (`@supabase/ssr`, `@supabase/supabase-js`), shadcn/ui, Tailwind CSS, Vercel AI Gateway, AI SDK v6 (`ai`, `@ai-sdk/react`), dnd-kit (`@dnd-kit/core`), date-fns, Zod, Vitest

---

## File Map

```
fork-it/
├── proxy.ts                              Auth middleware (Next.js 16)
├── app/
│   ├── layout.tsx                        Root layout (fonts, providers)
│   ├── page.tsx                          Recipe library (/)
│   ├── auth/
│   │   ├── sign-in/page.tsx              Sign in form
│   │   ├── sign-up/page.tsx              Sign up form
│   │   ├── onboarding/page.tsx           Create household (post sign-up)
│   │   └── callback/route.ts             Supabase email confirmation handler
│   ├── import/page.tsx                   Paste URL → review → save
│   ├── plan/page.tsx                     Weekly meal planner
│   ├── shopping/page.tsx                 Shopping list
│   ├── recipes/[id]/page.tsx             Recipe detail
│   ├── cook/
│   │   └── [id]/
│   │       ├── page.tsx                  Cook mode (fullscreen follow)
│   │       └── print/page.tsx            Print layout
│   └── api/
│       ├── recipes/
│       │   ├── route.ts                  GET /api/recipes, POST /api/recipes
│       │   ├── import/route.ts           POST /api/recipes/import
│       │   └── [id]/route.ts             GET, PUT, DELETE /api/recipes/[id]
│       ├── meal-plan/
│       │   ├── route.ts                  GET ?week=, POST /api/meal-plan
│       │   └── [id]/route.ts             PUT, DELETE /api/meal-plan/[id]
│       └── shopping-list/route.ts        GET ?week= aggregated ingredients
├── components/
│   ├── recipes/
│   │   ├── recipe-card.tsx               Recipe card for grid
│   │   ├── recipe-grid.tsx               Searchable recipe grid
│   │   └── recipe-form.tsx               Create/edit form (used in import review)
│   ├── meal-plan/
│   │   ├── week-grid.tsx                 7-column week grid container
│   │   ├── day-column.tsx                Single day column
│   │   └── meal-slot.tsx                 Droppable meal slot cell
│   ├── cook/
│   │   ├── step-display.tsx              Single step + optional timer
│   │   └── cook-progress.tsx             Step X of N nav + prev/next
│   └── ui/                               shadcn components (auto-generated)
├── lib/
│   ├── types.ts                          All shared TypeScript types
│   ├── supabase/
│   │   ├── client.ts                     Browser Supabase client
│   │   └── server.ts                     Server Supabase client (cookie-based)
│   ├── import/
│   │   ├── detect-source.ts              Detect URL source type
│   │   └── fetch-instagram.ts            Scrape Instagram OG tags
│   ├── ai/
│   │   └── extract-recipe.ts             AI SDK extraction → structured recipe
│   └── shopping/
│       └── aggregate-ingredients.ts      Sum ingredients across meal plan week
└── supabase/
    └── migrations/
        └── 001_initial.sql               Schema + RLS policies
```

---

## Task 1: Project Scaffolding

**Files:**
- Create: `package.json` (via create-next-app)
- Create: `vitest.config.ts`
- Create: `.env.local` (from template)
- Create: `.gitignore`

- [ ] **Step 1: Scaffold Next.js 16 app**

```bash
npx create-next-app@latest . --typescript --tailwind --app --no-src-dir --import-alias "@/*"
```

Expected: Next.js project created in current directory.

- [ ] **Step 2: Install dependencies**

```bash
npm install @supabase/ssr @supabase/supabase-js
npm install ai @ai-sdk/react zod
npm install @dnd-kit/core @dnd-kit/utilities
npm install date-fns
npm install --save-dev vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom
```

- [ ] **Step 3: Install and init shadcn/ui**

```bash
npx shadcn@latest init
```

When prompted: style = Default, base color = Zinc, CSS variables = yes.

Then install the components used throughout:

```bash
npx shadcn@latest add button input label card badge separator sheet dialog toast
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

In `package.json`, add to `scripts`:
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

These values come from your Supabase project dashboard → Settings → API.

- [ ] **Step 8: Add .env.local to .gitignore**

Verify `.gitignore` contains:
```
.env*.local
.superpowers/
```

Add `.superpowers/` if not present.

- [ ] **Step 9: Link to Vercel and pull env vars**

```bash
vercel link
vercel env pull
```

This provisions the `VERCEL_OIDC_TOKEN` needed for AI Gateway. Re-run if the token expires (~24h).

- [ ] **Step 10: Verify dev server starts**

```bash
npm run dev
```

Expected: Server running at http://localhost:3000 with no errors.

- [ ] **Step 11: Commit**

```bash
git add -A
git commit -m "feat: scaffold Next.js 16 app with Supabase, shadcn, dnd-kit, vitest"
```

---

## Task 2: Database Schema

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

-- Enable RLS on all tables
ALTER TABLE households ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_plan_entries ENABLE ROW LEVEL SECURITY;

-- Helper: get current user's household_id
CREATE OR REPLACE FUNCTION get_my_household_id()
RETURNS uuid LANGUAGE sql STABLE AS $$
  SELECT household_id FROM users WHERE id = auth.uid()
$$;

-- Households: members can view their own
CREATE POLICY "view own household" ON households
  FOR SELECT USING (id = get_my_household_id());

-- Users: household members can see each other
CREATE POLICY "view household members" ON users
  FOR SELECT USING (household_id = get_my_household_id());
CREATE POLICY "update own user" ON users
  FOR UPDATE USING (id = auth.uid());
CREATE POLICY "insert own user" ON users
  FOR INSERT WITH CHECK (id = auth.uid());

-- Recipes: full access within household
CREATE POLICY "household recipes" ON recipes
  FOR ALL USING (household_id = get_my_household_id());

-- Ingredients: access via recipe ownership
CREATE POLICY "household ingredients" ON ingredients
  FOR ALL USING (
    recipe_id IN (SELECT id FROM recipes WHERE household_id = get_my_household_id())
  );

-- Steps: access via recipe ownership
CREATE POLICY "household steps" ON steps
  FOR ALL USING (
    recipe_id IN (SELECT id FROM recipes WHERE household_id = get_my_household_id())
  );

-- Meal plan: full access within household
CREATE POLICY "household meal plan" ON meal_plan_entries
  FOR ALL USING (household_id = get_my_household_id());
```

- [ ] **Step 2: Run migration in Supabase dashboard**

Open your Supabase project → SQL Editor → paste the contents of `001_initial.sql` → Run.

Expected: All tables created with no errors.

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/001_initial.sql
git commit -m "feat: add database schema and RLS policies"
```

---

## Task 3: Supabase Client Helpers + Auth Middleware

**Files:**
- Create: `lib/supabase/client.ts`
- Create: `lib/supabase/server.ts`
- Create: `proxy.ts`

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
            cookieStore.set(name, value, options)
          )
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
            cookieStore.set(name, value, options)
          )
        },
      },
    }
  )
}
```

- [ ] **Step 3: Create proxy.ts (auth middleware)**

```typescript
// proxy.ts  (project root, same level as app/)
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

- [ ] **Step 4: Commit**

```bash
git add lib/supabase/ proxy.ts
git commit -m "feat: add Supabase client helpers and auth middleware"
```

---

## Task 4: Auth Pages + Household Onboarding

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
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function SignInPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const router = useRouter()
  const supabase = createClient()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) { setError(error.message); return }
    router.push('/')
    router.refresh()
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Sign in to Fork It</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={email}
                onChange={e => setEmail(e.target.value)} required />
            </div>
            <div className="space-y-1">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" value={password}
                onChange={e => setPassword(e.target.value)} required />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full">Sign in</Button>
          </form>
          <p className="text-sm text-center mt-4 text-muted-foreground">
            No account? <a href="/auth/sign-up" className="underline">Sign up</a>
          </p>
        </CardContent>
      </Card>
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
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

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
      email,
      password,
      options: { data: { name } },
    })
    if (error) { setError(error.message); return }
    setDone(true)
  }

  if (done) return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardContent className="pt-6 text-center space-y-2">
          <p className="font-semibold">Check your email</p>
          <p className="text-sm text-muted-foreground">
            We sent a confirmation link to {email}
          </p>
        </CardContent>
      </Card>
    </div>
  )

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader><CardTitle>Create your account</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="name">Name</Label>
              <Input id="name" value={name} onChange={e => setName(e.target.value)} required />
            </div>
            <div className="space-y-1">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={email}
                onChange={e => setEmail(e.target.value)} required />
            </div>
            <div className="space-y-1">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" value={password}
                onChange={e => setPassword(e.target.value)} required minLength={8} />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full">Create account</Button>
          </form>
          <p className="text-sm text-center mt-4 text-muted-foreground">
            Have an account? <a href="/auth/sign-in" className="underline">Sign in</a>
          </p>
        </CardContent>
      </Card>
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
      // Check if user already has a household
      const { data: userData } = await supabase
        .from('users')
        .select('household_id')
        .eq('id', data.user.id)
        .single()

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
  if (!name?.trim()) {
    return NextResponse.json({ error: 'Household name required' }, { status: 400 })
  }

  // Create household
  const { data: household, error: hError } = await supabase
    .from('households')
    .insert({ name: name.trim() })
    .select()
    .single()
  if (hError) return NextResponse.json({ error: hError.message }, { status: 500 })

  // Create user record linked to household
  const { error: uError } = await supabase
    .from('users')
    .upsert({
      id: user.id,
      household_id: household.id,
      email: user.email!,
      name: user.user_metadata?.name ?? '',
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
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'

export default function OnboardingPage() {
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    const res = await fetch('/api/households', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    })
    if (!res.ok) {
      const { error } = await res.json()
      setError(error)
      return
    }
    router.push('/')
    router.refresh()
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Name your household</CardTitle>
          <CardDescription>
            This is how your space will be labelled. You can invite others later.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="name">Household name</Label>
              <Input id="name" placeholder="e.g. The Smiths"
                value={name} onChange={e => setName(e.target.value)} required />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full">Let's go</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
```

- [ ] **Step 6: Verify auth flow manually**

```bash
npm run dev
```

1. Go to http://localhost:3000 → should redirect to /auth/sign-in
2. Click "Sign up" → create account → check email for confirmation link
3. Click confirmation link → redirected to /auth/onboarding
4. Enter household name → redirected to /
5. Sign out → back to /auth/sign-in

- [ ] **Step 7: Commit**

```bash
git add app/auth/ app/api/households/
git commit -m "feat: add auth pages and household onboarding"
```

---

## Task 5: Shared Types + Recipe CRUD API

**Files:**
- Create: `lib/types.ts`
- Create: `app/api/recipes/route.ts`
- Create: `app/api/recipes/[id]/route.ts`

- [ ] **Step 1: Create shared types**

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

// Shape returned by the AI extractor and used in the import review form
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

- [ ] **Step 2: Create recipe list + create route**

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
  const tag = searchParams.get('tag')

  let query = supabase
    .from('recipes')
    .select('*, ingredients(*), steps(*)')
    .order('created_at', { ascending: false })

  if (search) query = query.ilike('title', `%${search}%`)
  if (tag) query = query.contains('tags', [tag])

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ recipes: data })
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: userData } = await supabase
    .from('users')
    .select('household_id')
    .eq('id', user.id)
    .single()
  if (!userData?.household_id) {
    return NextResponse.json({ error: 'No household' }, { status: 400 })
  }

  const body: import('@/lib/types').ExtractedRecipe = await request.json()
  const { ingredients, steps, ...recipeFields } = body

  const { data: recipe, error: rError } = await supabase
    .from('recipes')
    .insert({ ...recipeFields, household_id: userData.household_id })
    .select()
    .single()
  if (rError) return NextResponse.json({ error: rError.message }, { status: 500 })

  if (ingredients.length) {
    await supabase.from('ingredients').insert(
      ingredients.map(i => ({ ...i, recipe_id: recipe.id }))
    )
  }
  if (steps.length) {
    await supabase.from('steps').insert(
      steps.map(s => ({ ...s, recipe_id: recipe.id }))
    )
  }

  return NextResponse.json({ recipe }, { status: 201 })
}
```

- [ ] **Step 3: Create recipe detail route**

```typescript
// app/api/recipes/[id]/route.ts
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data, error } = await supabase
    .from('recipes')
    .select('*, ingredients(*), steps(*)')
    .eq('id', id)
    .single()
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

  const body: import('@/lib/types').ExtractedRecipe = await request.json()
  const { ingredients, steps, ...recipeFields } = body

  const { error: rError } = await supabase
    .from('recipes')
    .update(recipeFields)
    .eq('id', id)
  if (rError) return NextResponse.json({ error: rError.message }, { status: 500 })

  // Replace ingredients and steps
  await supabase.from('ingredients').delete().eq('recipe_id', id)
  await supabase.from('steps').delete().eq('recipe_id', id)
  if (ingredients.length) {
    await supabase.from('ingredients').insert(
      ingredients.map(i => ({ ...i, recipe_id: id }))
    )
  }
  if (steps.length) {
    await supabase.from('steps').insert(
      steps.map(s => ({ ...s, recipe_id: id }))
    )
  }

  return NextResponse.json({ success: true })
}

export async function DELETE(
  _request: Request,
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

- [ ] **Step 4: Commit**

```bash
git add lib/types.ts app/api/recipes/
git commit -m "feat: add shared types and recipe CRUD API routes"
```

---

## Task 6: Recipe Library UI

**Files:**
- Create: `components/recipes/recipe-card.tsx`
- Create: `components/recipes/recipe-grid.tsx`
- Modify: `app/page.tsx`
- Create: `app/recipes/[id]/page.tsx`
- Modify: `app/layout.tsx`

- [ ] **Step 1: Create recipe card component**

```tsx
// components/recipes/recipe-card.tsx
import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import type { Recipe } from '@/lib/types'

export function RecipeCard({ recipe }: { recipe: Recipe }) {
  const totalMins = recipe.prep_mins + recipe.cook_mins
  return (
    <Link href={`/recipes/${recipe.id}`}>
      <div className="group rounded-lg border bg-card overflow-hidden hover:shadow-md transition-shadow">
        {recipe.image_url ? (
          <div className="aspect-video w-full overflow-hidden bg-muted">
            <img src={recipe.image_url} alt={recipe.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
          </div>
        ) : (
          <div className="aspect-video w-full bg-muted flex items-center justify-center text-3xl">
            🍴
          </div>
        )}
        <div className="p-3 space-y-1">
          <h3 className="font-semibold leading-tight line-clamp-2">{recipe.title}</h3>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {totalMins > 0 && <span>{totalMins} min</span>}
            {recipe.servings > 0 && <span>· {recipe.servings} serves</span>}
          </div>
          {recipe.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-1">
              {recipe.tags.slice(0, 3).map(tag => (
                <Badge key={tag} variant="secondary" className="text-xs">{tag}</Badge>
              ))}
            </div>
          )}
        </div>
      </div>
    </Link>
  )
}
```

- [ ] **Step 2: Create recipe grid with search**

```tsx
// components/recipes/recipe-grid.tsx
'use client'
import { useState, useEffect } from 'react'
import { RecipeCard } from './recipe-card'
import { Input } from '@/components/ui/input'
import type { Recipe } from '@/lib/types'

export function RecipeGrid() {
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    fetch(`/api/recipes?${params}`, { signal: controller.signal })
      .then(r => r.json())
      .then(({ recipes }) => { setRecipes(recipes ?? []); setLoading(false) })
      .catch(() => {})
    return () => controller.abort()
  }, [search])

  return (
    <div className="space-y-4">
      <Input
        placeholder="Search recipes..."
        value={search}
        onChange={e => setSearch(e.target.value)}
        className="max-w-sm"
      />
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="rounded-lg border bg-muted animate-pulse aspect-[3/4]" />
          ))}
        </div>
      ) : recipes.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          {search ? 'No recipes match your search.' : 'No recipes yet. Import one to get started.'}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {recipes.map(recipe => <RecipeCard key={recipe.id} recipe={recipe} />)}
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 3: Update root layout with nav**

```tsx
// app/layout.tsx
import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import './globals.css'
import Link from 'next/link'

const geistSans = Geist({ subsets: ['latin'], variable: '--font-geist-sans' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })

export const metadata: Metadata = {
  title: 'Fork It',
  description: 'Your household recipe manager',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen bg-background text-foreground`}>
        <nav className="border-b">
          <div className="max-w-7xl mx-auto px-4 h-14 flex items-center gap-6">
            <Link href="/" className="font-bold text-lg">Fork It</Link>
            <Link href="/import" className="text-sm text-muted-foreground hover:text-foreground">Import</Link>
            <Link href="/plan" className="text-sm text-muted-foreground hover:text-foreground">Plan</Link>
            <Link href="/shopping" className="text-sm text-muted-foreground hover:text-foreground">Shopping</Link>
          </div>
        </nav>
        <main className="max-w-7xl mx-auto px-4 py-6">
          {children}
        </main>
      </body>
    </html>
  )
}
```

- [ ] **Step 4: Update home page**

```tsx
// app/page.tsx
import { RecipeGrid } from '@/components/recipes/recipe-grid'
import { Button } from '@/components/ui/button'
import Link from 'next/link'

export default function HomePage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Recipes</h1>
        <Button asChild>
          <Link href="/import">Import recipe</Link>
        </Button>
      </div>
      <RecipeGrid />
    </div>
  )
}
```

- [ ] **Step 5: Create recipe detail page**

```tsx
// app/recipes/[id]/page.tsx
import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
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
    .from('recipes')
    .select('*, ingredients(*), steps(*)')
    .eq('id', id)
    .single()

  if (error || !data) notFound()
  const recipe: Recipe = data

  const ingredients = [...(recipe.ingredients ?? [])].sort((a, b) => a.sort_order - b.sort_order)
  const steps = [...(recipe.steps ?? [])].sort((a, b) => a.sort_order - b.sort_order)

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {recipe.image_url && (
        <div className="aspect-video rounded-xl overflow-hidden">
          <img src={recipe.image_url} alt={recipe.title} className="w-full h-full object-cover" />
        </div>
      )}
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-3xl font-bold">{recipe.title}</h1>
          <Button asChild variant="outline" size="sm">
            <Link href={`/cook/${recipe.id}`}>Cook mode</Link>
          </Button>
        </div>
        {recipe.description && (
          <p className="text-muted-foreground">{recipe.description}</p>
        )}
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          {recipe.prep_mins > 0 && <span>Prep {recipe.prep_mins} min</span>}
          {recipe.cook_mins > 0 && <span>Cook {recipe.cook_mins} min</span>}
          {recipe.servings > 0 && <span>{recipe.servings} serves</span>}
        </div>
        {recipe.tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {recipe.tags.map(tag => <Badge key={tag} variant="secondary">{tag}</Badge>)}
          </div>
        )}
      </div>

      <Separator />

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">Ingredients</h2>
        <ul className="space-y-1">
          {ingredients.map(ing => (
            <li key={ing.id} className="text-sm flex gap-2">
              <span className="font-medium tabular-nums">
                {ing.quantity > 0 ? ing.quantity : ''} {ing.unit}
              </span>
              <span>{ing.name}</span>
              {ing.notes && <span className="text-muted-foreground">({ing.notes})</span>}
            </li>
          ))}
        </ul>
      </div>

      <Separator />

      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Method</h2>
        <ol className="space-y-4">
          {steps.map((step, i) => (
            <li key={step.id} className="flex gap-3">
              <span className="font-bold text-muted-foreground min-w-6">{i + 1}.</span>
              <p className="text-sm leading-relaxed">{step.description}</p>
            </li>
          ))}
        </ol>
      </div>

      {recipe.source_url && (
        <p className="text-xs text-muted-foreground">
          Source: <a href={recipe.source_url} target="_blank" rel="noopener noreferrer"
            className="underline">{recipe.source_url}</a>
        </p>
      )}
    </div>
  )
}
```

- [ ] **Step 6: Verify recipe library manually**

```bash
npm run dev
```

1. Sign in → confirm recipe grid loads at /
2. Recipe search filters by title
3. Clicking a recipe card goes to /recipes/[id]

- [ ] **Step 7: Commit**

```bash
git add components/recipes/ app/page.tsx app/layout.tsx app/recipes/
git commit -m "feat: add recipe library and detail UI"
```

---

## Task 7: Recipe Import Pipeline

**Files:**
- Create: `lib/import/detect-source.ts`
- Create: `lib/import/fetch-instagram.ts`
- Create: `lib/ai/extract-recipe.ts`
- Create: `app/api/recipes/import/route.ts`
- Create: `lib/import/detect-source.test.ts`

- [ ] **Step 1: Write failing test for URL detection**

```typescript
// lib/import/detect-source.test.ts
import { describe, it, expect } from 'vitest'
import { detectSourceType } from './detect-source'

describe('detectSourceType', () => {
  it('detects instagram', () => {
    expect(detectSourceType('https://www.instagram.com/p/ABC123/')).toBe('instagram')
    expect(detectSourceType('https://instagram.com/reel/XYZ/')).toBe('instagram')
  })
  it('detects youtube', () => {
    expect(detectSourceType('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('youtube')
    expect(detectSourceType('https://youtu.be/dQw4w9WgXcQ')).toBe('youtube')
  })
  it('detects tiktok', () => {
    expect(detectSourceType('https://www.tiktok.com/@user/video/123')).toBe('tiktok')
  })
  it('falls back to web for other URLs', () => {
    expect(detectSourceType('https://www.taste.com.au/recipes/pasta')).toBe('web')
    expect(detectSourceType('https://example.com')).toBe('web')
  })
})
```

- [ ] **Step 2: Run test to confirm it fails**

```bash
npm test lib/import/detect-source.test.ts
```

Expected: FAIL — `detectSourceType` is not defined.

- [ ] **Step 3: Implement detectSourceType**

```typescript
// lib/import/detect-source.ts
import type { Recipe } from '@/lib/types'

export function detectSourceType(url: string): Recipe['source_type'] {
  const hostname = new URL(url).hostname.replace('www.', '')
  if (hostname === 'instagram.com') return 'instagram'
  if (hostname === 'youtube.com' || hostname === 'youtu.be') return 'youtube'
  if (hostname === 'tiktok.com') return 'tiktok'
  return 'web'
}
```

- [ ] **Step 4: Run test to confirm it passes**

```bash
npm test lib/import/detect-source.test.ts
```

Expected: PASS — 4 tests passing.

- [ ] **Step 5: Create Instagram scraper**

```typescript
// lib/import/fetch-instagram.ts
export type ScrapedContent = {
  text: string       // caption text
  imageUrl: string | null
  sourceUrl: string
}

export async function fetchInstagram(url: string): Promise<ScrapedContent> {
  // Fetch public Instagram page and extract OG metadata
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    },
  })

  if (!res.ok) throw new Error(`Failed to fetch Instagram URL: ${res.status}`)
  const html = await res.text()

  const description = extractMetaContent(html, 'og:description')
    ?? extractMetaContent(html, 'description')
    ?? ''
  const imageUrl = extractMetaContent(html, 'og:image') ?? null

  return { text: description, imageUrl, sourceUrl: url }
}

function extractMetaContent(html: string, property: string): string | null {
  const patterns = [
    new RegExp(`<meta[^>]+property=["']${property}["'][^>]+content=["']([^"']+)["']`, 'i'),
    new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+property=["']${property}["']`, 'i'),
    new RegExp(`<meta[^>]+name=["']${property}["'][^>]+content=["']([^"']+)["']`, 'i'),
  ]
  for (const pattern of patterns) {
    const match = html.match(pattern)
    if (match?.[1]) return match[1].replace(/&#039;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&')
  }
  return null
}
```

- [ ] **Step 6: Create AI recipe extractor**

```typescript
// lib/ai/extract-recipe.ts
import { generateText, Output } from 'ai'
import { z } from 'zod'
import type { ExtractedRecipe } from '@/lib/types'

const recipeSchema = z.object({
  title: z.string(),
  description: z.string().default(''),
  servings: z.number().int().min(1).default(4),
  prep_mins: z.number().int().min(0).default(0),
  cook_mins: z.number().int().min(0).default(0),
  tags: z.array(z.string()).default([]),
  ingredients: z.array(z.object({
    name: z.string(),
    quantity: z.number().default(0),
    unit: z.string().default(''),
    notes: z.string().default(''),
    sort_order: z.number().int(),
  })).default([]),
  steps: z.array(z.object({
    sort_order: z.number().int(),
    description: z.string(),
    duration_secs: z.number().int().nullable().default(null),
  })).default([]),
})

export async function extractRecipe(
  content: string,
  sourceType: string,
): Promise<ExtractedRecipe & { source_url: null; image_url: null }> {
  const result = await generateText({
    model: 'anthropic/claude-sonnet-4.6',
    output: Output.object({ schema: recipeSchema }),
    prompt: `Extract a recipe from the following ${sourceType} content. 
For each step, if the step mentions a cooking duration (e.g. "cook for 10 minutes"), set duration_secs to the number of seconds.
Assign sort_order starting from 0, incrementing by 1.

Content:
${content}`,
  })

  const extracted = result.object as z.infer<typeof recipeSchema>
  return {
    ...extracted,
    source_url: null,
    source_type: sourceType as ExtractedRecipe['source_type'],
    image_url: null,
  }
}
```

- [ ] **Step 7: Create import API route**

```typescript
// app/api/recipes/import/route.ts
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { detectSourceType } from '@/lib/import/detect-source'
import { fetchInstagram } from '@/lib/import/fetch-instagram'
import { extractRecipe } from '@/lib/ai/extract-recipe'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { url } = await request.json()
  if (!url?.trim()) {
    return NextResponse.json({ error: 'URL required' }, { status: 400 })
  }

  let parsedUrl: URL
  try {
    parsedUrl = new URL(url)
  } catch {
    return NextResponse.json({ error: 'Invalid URL' }, { status: 400 })
  }

  const sourceType = detectSourceType(url)

  if (sourceType !== 'instagram') {
    return NextResponse.json(
      { error: 'Only Instagram import is supported in this version.' },
      { status: 422 }
    )
  }

  let content: string
  let imageUrl: string | null = null

  try {
    const scraped = await fetchInstagram(url)
    content = scraped.text
    imageUrl = scraped.imageUrl
  } catch (err) {
    return NextResponse.json(
      { error: `Could not fetch the Instagram post: ${(err as Error).message}` },
      { status: 422 }
    )
  }

  if (!content.trim()) {
    return NextResponse.json(
      { error: 'No text content found in this post. Try pasting the recipe manually.' },
      { status: 422 }
    )
  }

  const extracted = await extractRecipe(content, sourceType)
  const draft = { ...extracted, source_url: url, image_url: imageUrl }

  return NextResponse.json({ draft })
}
```

- [ ] **Step 8: Run URL detection tests**

```bash
npm test
```

Expected: All tests passing.

- [ ] **Step 9: Commit**

```bash
git add lib/import/ lib/ai/ app/api/recipes/import/
git commit -m "feat: add recipe import pipeline with Instagram scraping and AI extraction"
```

---

## Task 8: Import Review UI

**Files:**
- Create: `components/recipes/recipe-form.tsx`
- Create: `app/import/page.tsx`

- [ ] **Step 1: Create recipe form component**

This form is used both for import review and manual recipe creation.

```tsx
// components/recipes/recipe-form.tsx
'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { ExtractedRecipe } from '@/lib/types'

type Props = {
  initial: Partial<ExtractedRecipe>
  recipeId?: string  // if set, PUT instead of POST
}

export function RecipeForm({ initial, recipeId }: Props) {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [title, setTitle] = useState(initial.title ?? '')
  const [description, setDescription] = useState(initial.description ?? '')
  const [servings, setServings] = useState(initial.servings ?? 4)
  const [prepMins, setPrepMins] = useState(initial.prep_mins ?? 0)
  const [cookMins, setCookMins] = useState(initial.cook_mins ?? 0)
  const [tags, setTags] = useState((initial.tags ?? []).join(', '))
  const [ingredients, setIngredients] = useState(
    (initial.ingredients ?? []).map(i => ({
      ...i, _key: Math.random().toString(36).slice(2),
    }))
  )
  const [steps, setSteps] = useState(
    (initial.steps ?? []).map(s => ({
      ...s, _key: Math.random().toString(36).slice(2),
    }))
  )

  function addIngredient() {
    setIngredients(prev => [...prev, {
      name: '', quantity: 0, unit: '', notes: '',
      sort_order: prev.length, _key: Math.random().toString(36).slice(2),
    }])
  }

  function addStep() {
    setSteps(prev => [...prev, {
      description: '', duration_secs: null,
      sort_order: prev.length, _key: Math.random().toString(36).slice(2),
    }])
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')

    const payload: ExtractedRecipe = {
      title, description,
      source_url: initial.source_url ?? null,
      source_type: initial.source_type ?? 'manual',
      image_url: initial.image_url ?? null,
      servings, prep_mins: prepMins, cook_mins: cookMins,
      tags: tags.split(',').map(t => t.trim()).filter(Boolean),
      ingredients: ingredients.map(({ _key, ...i }, idx) => ({ ...i, sort_order: idx })),
      steps: steps.map(({ _key, ...s }, idx) => ({ ...s, sort_order: idx })),
    }

    const url = recipeId ? `/api/recipes/${recipeId}` : '/api/recipes'
    const method = recipeId ? 'PUT' : 'POST'
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })

    if (!res.ok) {
      const { error } = await res.json()
      setError(error)
      setSaving(false)
      return
    }

    const data = await res.json()
    const id = recipeId ?? data.recipe?.id
    router.push(`/recipes/${id}`)
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl">
      {initial.image_url && (
        <div className="aspect-video rounded-xl overflow-hidden max-w-sm">
          <img src={initial.image_url} alt="" className="w-full h-full object-cover" />
        </div>
      )}

      <div className="space-y-1">
        <Label>Title</Label>
        <Input value={title} onChange={e => setTitle(e.target.value)} required />
      </div>

      <div className="space-y-1">
        <Label>Description</Label>
        <Input value={description} onChange={e => setDescription(e.target.value)} />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="space-y-1">
          <Label>Servings</Label>
          <Input type="number" min={1} value={servings}
            onChange={e => setServings(Number(e.target.value))} />
        </div>
        <div className="space-y-1">
          <Label>Prep (min)</Label>
          <Input type="number" min={0} value={prepMins}
            onChange={e => setPrepMins(Number(e.target.value))} />
        </div>
        <div className="space-y-1">
          <Label>Cook (min)</Label>
          <Input type="number" min={0} value={cookMins}
            onChange={e => setCookMins(Number(e.target.value))} />
        </div>
      </div>

      <div className="space-y-1">
        <Label>Tags (comma separated)</Label>
        <Input value={tags} onChange={e => setTags(e.target.value)}
          placeholder="italian, pasta, quick" />
      </div>

      <div className="space-y-2">
        <Label>Ingredients</Label>
        {ingredients.map((ing, i) => (
          <div key={ing._key} className="flex gap-2 items-center">
            <Input className="w-16" type="number" min={0} step="any"
              placeholder="Qty" value={ing.quantity || ''}
              onChange={e => setIngredients(prev => prev.map((x, j) =>
                j === i ? { ...x, quantity: Number(e.target.value) } : x))} />
            <Input className="w-20" placeholder="Unit" value={ing.unit}
              onChange={e => setIngredients(prev => prev.map((x, j) =>
                j === i ? { ...x, unit: e.target.value } : x))} />
            <Input placeholder="Ingredient name" value={ing.name}
              onChange={e => setIngredients(prev => prev.map((x, j) =>
                j === i ? { ...x, name: e.target.value } : x))} />
            <Button type="button" variant="ghost" size="sm"
              onClick={() => setIngredients(prev => prev.filter((_, j) => j !== i))}>
              ✕
            </Button>
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" onClick={addIngredient}>
          + Add ingredient
        </Button>
      </div>

      <div className="space-y-2">
        <Label>Steps</Label>
        {steps.map((step, i) => (
          <div key={step._key} className="flex gap-2 items-start">
            <span className="font-mono text-sm text-muted-foreground mt-2 min-w-6">{i + 1}.</span>
            <Input value={step.description}
              onChange={e => setSteps(prev => prev.map((x, j) =>
                j === i ? { ...x, description: e.target.value } : x))} />
            <Button type="button" variant="ghost" size="sm"
              onClick={() => setSteps(prev => prev.filter((_, j) => j !== i))}>
              ✕
            </Button>
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" onClick={addStep}>
          + Add step
        </Button>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Button type="submit" disabled={saving}>
        {saving ? 'Saving...' : recipeId ? 'Save changes' : 'Save recipe'}
      </Button>
    </form>
  )
}
```

- [ ] **Step 2: Create import page**

```tsx
// app/import/page.tsx
'use client'
import { useState } from 'react'
import { RecipeForm } from '@/components/recipes/recipe-form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { ExtractedRecipe } from '@/lib/types'

export default function ImportPage() {
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [draft, setDraft] = useState<ExtractedRecipe | null>(null)

  async function handleImport(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    setDraft(null)

    const res = await fetch('/api/recipes/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    })

    const data = await res.json()
    setLoading(false)

    if (!res.ok) { setError(data.error); return }
    setDraft(data.draft)
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Import Recipe</h1>

      {!draft && (
        <form onSubmit={handleImport} className="space-y-3 max-w-lg">
          <div className="space-y-1">
            <Label htmlFor="url">Instagram URL</Label>
            <div className="flex gap-2">
              <Input id="url" type="url" value={url}
                onChange={e => setUrl(e.target.value)}
                placeholder="https://www.instagram.com/p/..."
                required />
              <Button type="submit" disabled={loading}>
                {loading ? 'Extracting...' : 'Import'}
              </Button>
            </div>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <p className="text-xs text-muted-foreground">
            Paste an Instagram post URL. The recipe will be extracted automatically — you can edit it before saving.
          </p>
        </form>
      )}

      {draft && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Review extracted recipe</h2>
            <Button variant="ghost" size="sm" onClick={() => setDraft(null)}>
              ← Try another URL
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            Check the details below and make any corrections before saving.
          </p>
          <RecipeForm initial={draft} />
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 3: Verify import flow manually**

```bash
npm run dev
```

1. Go to http://localhost:3000/import
2. Paste an Instagram recipe post URL
3. Confirm loading state shows → extracted recipe appears in form
4. Edit any incorrect fields → click Save recipe → redirected to recipe detail

- [ ] **Step 4: Commit**

```bash
git add components/recipes/recipe-form.tsx app/import/
git commit -m "feat: add recipe import review UI"
```

---

## Task 9: Meal Planner API Routes

**Files:**
- Create: `app/api/meal-plan/route.ts`
- Create: `app/api/meal-plan/[id]/route.ts`
- Create: `lib/shopping/aggregate-ingredients.ts`
- Create: `lib/shopping/aggregate-ingredients.test.ts`
- Create: `app/api/shopping-list/route.ts`

- [ ] **Step 1: Write failing test for ingredient aggregation**

```typescript
// lib/shopping/aggregate-ingredients.test.ts
import { describe, it, expect } from 'vitest'
import { aggregateIngredients } from './aggregate-ingredients'
import type { MealPlanEntry } from '@/lib/types'

const entry = (recipeName: string, ings: Array<{ name: string; quantity: number; unit: string }>): MealPlanEntry => ({
  id: '1', household_id: 'h1', date: '2026-04-01', slot: 'dinner',
  recipe_id: 'r1', note: null,
  recipe: {
    id: 'r1', household_id: 'h1', title: recipeName,
    description: '', source_url: null, source_type: 'manual',
    image_url: null, servings: 4, prep_mins: 0, cook_mins: 0,
    tags: [], created_at: '',
    ingredients: ings.map((i, idx) => ({
      id: String(idx), recipe_id: 'r1', notes: null, sort_order: idx, ...i,
    })),
    steps: [],
  },
})

describe('aggregateIngredients', () => {
  it('sums matching ingredient name+unit across recipes', () => {
    const entries = [
      entry('Pasta', [{ name: 'garlic', quantity: 2, unit: 'cloves' }]),
      entry('Soup', [{ name: 'garlic', quantity: 3, unit: 'cloves' }]),
    ]
    const result = aggregateIngredients(entries)
    expect(result).toHaveLength(1)
    expect(result[0]).toMatchObject({ name: 'garlic', totalQuantity: 5, unit: 'cloves' })
    expect(result[0].recipeNames).toContain('Pasta')
    expect(result[0].recipeNames).toContain('Soup')
  })

  it('does not merge different units', () => {
    const entries = [
      entry('A', [{ name: 'flour', quantity: 200, unit: 'g' }]),
      entry('B', [{ name: 'flour', quantity: 1, unit: 'cup' }]),
    ]
    const result = aggregateIngredients(entries)
    expect(result).toHaveLength(2)
  })

  it('ignores entries with no recipe', () => {
    const noteEntry: MealPlanEntry = {
      id: '2', household_id: 'h1', date: '2026-04-01', slot: 'lunch',
      recipe_id: null, note: 'Leftovers',
    }
    const result = aggregateIngredients([noteEntry])
    expect(result).toHaveLength(0)
  })
})
```

- [ ] **Step 2: Run test to confirm it fails**

```bash
npm test lib/shopping/aggregate-ingredients.test.ts
```

Expected: FAIL — `aggregateIngredients` is not defined.

- [ ] **Step 3: Implement aggregateIngredients**

```typescript
// lib/shopping/aggregate-ingredients.ts
import type { MealPlanEntry, AggregatedIngredient } from '@/lib/types'

export function aggregateIngredients(entries: MealPlanEntry[]): AggregatedIngredient[] {
  const map = new Map<string, AggregatedIngredient>()

  for (const entry of entries) {
    if (!entry.recipe?.ingredients) continue
    const recipeName = entry.recipe.title

    for (const ing of entry.recipe.ingredients) {
      const key = `${ing.name.toLowerCase().trim()}|${ing.unit.toLowerCase().trim()}`
      const existing = map.get(key)
      if (existing) {
        existing.totalQuantity += ing.quantity
        if (!existing.recipeNames.includes(recipeName)) {
          existing.recipeNames.push(recipeName)
        }
      } else {
        map.set(key, {
          name: ing.name,
          totalQuantity: ing.quantity,
          unit: ing.unit,
          recipeNames: [recipeName],
        })
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name))
}
```

- [ ] **Step 4: Run test to confirm it passes**

```bash
npm test lib/shopping/aggregate-ingredients.test.ts
```

Expected: PASS — 3 tests passing.

- [ ] **Step 5: Create meal plan API routes**

```typescript
// app/api/meal-plan/route.ts
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const week = searchParams.get('week') // e.g. "2026-W14"
  if (!week) return NextResponse.json({ error: 'week parameter required' }, { status: 400 })

  const { start, end } = weekToDateRange(week)

  const { data, error } = await supabase
    .from('meal_plan_entries')
    .select('*, recipe:recipes(*, ingredients(*), steps(*))')
    .gte('date', start)
    .lte('date', end)
    .order('date')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ entries: data })
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: userData } = await supabase
    .from('users').select('household_id').eq('id', user.id).single()
  if (!userData?.household_id) {
    return NextResponse.json({ error: 'No household' }, { status: 400 })
  }

  const body = await request.json()
  const { date, slot, recipe_id, note } = body

  if (!recipe_id && !note) {
    return NextResponse.json({ error: 'recipe_id or note required' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('meal_plan_entries')
    .insert({ household_id: userData.household_id, date, slot, recipe_id, note })
    .select()
    .single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ entry: data }, { status: 201 })
}

// "2026-W14" → { start: "2026-03-30", end: "2026-04-05" }
function weekToDateRange(isoWeek: string): { start: string; end: string } {
  const [yearStr, weekStr] = isoWeek.split('-W')
  const year = parseInt(yearStr)
  const week = parseInt(weekStr)

  // Jan 4 is always in week 1
  const jan4 = new Date(year, 0, 4)
  const startOfWeek1 = new Date(jan4)
  startOfWeek1.setDate(jan4.getDate() - ((jan4.getDay() + 6) % 7))

  const start = new Date(startOfWeek1)
  start.setDate(startOfWeek1.getDate() + (week - 1) * 7)

  const end = new Date(start)
  end.setDate(start.getDate() + 6)

  return {
    start: start.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10),
  }
}
```

```typescript
// app/api/meal-plan/[id]/route.ts
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const { recipe_id, note } = body

  if (!recipe_id && !note) {
    return NextResponse.json({ error: 'recipe_id or note required' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('meal_plan_entries')
    .update({ recipe_id: recipe_id ?? null, note: note ?? null })
    .eq('id', id)
    .select()
    .single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ entry: data })
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { error } = await supabase.from('meal_plan_entries').delete().eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}
```

- [ ] **Step 6: Create shopping list API route**

```typescript
// app/api/shopping-list/route.ts
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { aggregateIngredients } from '@/lib/shopping/aggregate-ingredients'
import type { MealPlanEntry } from '@/lib/types'

export async function GET(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const week = searchParams.get('week')
  if (!week) return NextResponse.json({ error: 'week parameter required' }, { status: 400 })

  const { start, end } = weekToDateRange(week)

  const { data, error } = await supabase
    .from('meal_plan_entries')
    .select('*, recipe:recipes(*, ingredients(*))')
    .gte('date', start)
    .lte('date', end)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const aggregated = aggregateIngredients(data as MealPlanEntry[])
  return NextResponse.json({ ingredients: aggregated })
}

function weekToDateRange(isoWeek: string): { start: string; end: string } {
  const [yearStr, weekStr] = isoWeek.split('-W')
  const year = parseInt(yearStr)
  const week = parseInt(weekStr)
  const jan4 = new Date(year, 0, 4)
  const startOfWeek1 = new Date(jan4)
  startOfWeek1.setDate(jan4.getDate() - ((jan4.getDay() + 6) % 7))
  const start = new Date(startOfWeek1)
  start.setDate(startOfWeek1.getDate() + (week - 1) * 7)
  const end = new Date(start)
  end.setDate(start.getDate() + 6)
  return {
    start: start.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10),
  }
}
```

- [ ] **Step 7: Run all tests**

```bash
npm test
```

Expected: All tests passing (detect-source + aggregate-ingredients).

- [ ] **Step 8: Commit**

```bash
git add app/api/meal-plan/ app/api/shopping-list/ lib/shopping/
git commit -m "feat: add meal plan and shopping list API routes"
```

---

## Task 10: Meal Planner UI

**Files:**
- Create: `components/meal-plan/meal-slot.tsx`
- Create: `components/meal-plan/day-column.tsx`
- Create: `components/meal-plan/week-grid.tsx`
- Create: `app/plan/page.tsx`

- [ ] **Step 1: Create meal slot component (droppable)**

```tsx
// components/meal-plan/meal-slot.tsx
'use client'
import { useDroppable } from '@dnd-kit/core'
import { Badge } from '@/components/ui/badge'
import type { MealPlanEntry } from '@/lib/types'

type Props = {
  date: string
  slot: MealPlanEntry['slot']
  entry?: MealPlanEntry
  onRemove?: (id: string) => void
}

export function MealSlot({ date, slot, entry, onRemove }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: `${date}|${slot}` })

  return (
    <div
      ref={setNodeRef}
      className={`min-h-10 rounded border-2 border-dashed p-1 transition-colors text-xs
        ${isOver ? 'border-primary bg-primary/10' : 'border-border bg-background'}
        ${entry ? 'border-solid border-border' : ''}`}
    >
      {entry?.recipe ? (
        <div className="flex items-start justify-between gap-1">
          <span className="leading-tight line-clamp-2 font-medium">{entry.recipe.title}</span>
          {onRemove && (
            <button onClick={() => onRemove(entry.id)}
              className="text-muted-foreground hover:text-foreground shrink-0">✕</button>
          )}
        </div>
      ) : entry?.note ? (
        <div className="flex items-start justify-between gap-1">
          <span className="leading-tight italic text-muted-foreground line-clamp-2">{entry.note}</span>
          {onRemove && (
            <button onClick={() => onRemove(entry.id)}
              className="text-muted-foreground hover:text-foreground shrink-0">✕</button>
          )}
        </div>
      ) : (
        <span className="text-muted-foreground/50">drop here</span>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Create day column component**

```tsx
// components/meal-plan/day-column.tsx
import { MealSlot } from './meal-slot'
import { format } from 'date-fns'
import type { MealPlanEntry } from '@/lib/types'

const SLOTS: MealPlanEntry['slot'][] = ['breakfast', 'lunch', 'dinner', 'snack']

type Props = {
  date: Date
  entries: MealPlanEntry[]
  onRemove: (id: string) => void
}

export function DayColumn({ date, entries, onRemove }: Props) {
  const dateStr = format(date, 'yyyy-MM-dd')
  const isToday = format(new Date(), 'yyyy-MM-dd') === dateStr

  return (
    <div className="flex flex-col gap-1 min-w-0">
      <div className={`text-center pb-1 border-b mb-1 ${isToday ? 'text-primary font-bold' : 'text-muted-foreground'}`}>
        <div className="text-xs font-semibold uppercase">{format(date, 'EEE')}</div>
        <div className="text-sm">{format(date, 'd')}</div>
      </div>
      {SLOTS.map(slot => {
        const entry = entries.find(e => e.date === dateStr && e.slot === slot)
        return (
          <div key={slot}>
            <div className="text-[10px] text-muted-foreground uppercase mb-0.5">{slot}</div>
            <MealSlot date={dateStr} slot={slot} entry={entry} onRemove={onRemove} />
          </div>
        )
      })}
    </div>
  )
}
```

- [ ] **Step 3: Create week grid component**

```tsx
// components/meal-plan/week-grid.tsx
'use client'
import { useState, useEffect, useCallback } from 'react'
import { DndContext, type DragEndEvent } from '@dnd-kit/core'
import { useDraggable } from '@dnd-kit/core'
import { DayColumn } from './day-column'
import { Button } from '@/components/ui/button'
import { getISOWeek, getISOWeekYear, addWeeks, subWeeks, startOfISOWeek, addDays } from 'date-fns'
import type { MealPlanEntry, Recipe } from '@/lib/types'

function currentISOWeek(): string {
  const now = new Date()
  return `${getISOWeekYear(now)}-W${String(getISOWeek(now)).padStart(2, '0')}`
}

function DraggableRecipe({ recipe }: { recipe: Recipe }) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({ id: recipe.id })
  const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined
  return (
    <div ref={setNodeRef} style={style} {...listeners} {...attributes}
      className="text-xs p-2 rounded border bg-card cursor-grab active:cursor-grabbing truncate">
      {recipe.title}
    </div>
  )
}

export function WeekGrid() {
  const [week, setWeek] = useState(currentISOWeek)
  const [entries, setEntries] = useState<MealPlanEntry[]>([])
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [loading, setLoading] = useState(true)

  const weekStart = startOfISOWeek(parseISOWeek(week))
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))

  useEffect(() => {
    fetch('/api/recipes').then(r => r.json()).then(({ recipes }) => setRecipes(recipes ?? []))
  }, [])

  useEffect(() => {
    setLoading(true)
    fetch(`/api/meal-plan?week=${week}`)
      .then(r => r.json())
      .then(({ entries }) => { setEntries(entries ?? []); setLoading(false) })
  }, [week])

  const handleDragEnd = useCallback(async (event: DragEndEvent) => {
    const { active, over } = event
    if (!over) return

    const recipeId = active.id as string
    const [date, slot] = (over.id as string).split('|') as [string, MealPlanEntry['slot']]

    // Optimistic update
    const recipe = recipes.find(r => r.id === recipeId)
    if (!recipe) return
    const tempEntry: MealPlanEntry = {
      id: `temp-${Date.now()}`, household_id: '', date, slot,
      recipe_id: recipeId, note: null, recipe,
    }
    setEntries(prev => [...prev.filter(e => !(e.date === date && e.slot === slot)), tempEntry])

    const res = await fetch('/api/meal-plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date, slot, recipe_id: recipeId }),
    })
    const { entry } = await res.json()
    setEntries(prev => prev.map(e => e.id === tempEntry.id ? { ...entry, recipe } : e))
  }, [recipes])

  const handleRemove = useCallback(async (id: string) => {
    setEntries(prev => prev.filter(e => e.id !== id))
    await fetch(`/api/meal-plan/${id}`, { method: 'DELETE' })
  }, [])

  return (
    <DndContext onDragEnd={handleDragEnd}>
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm"
            onClick={() => setWeek(w => offsetWeek(w, -1))}>←</Button>
          <span className="font-semibold text-sm">{week}</span>
          <Button variant="outline" size="sm"
            onClick={() => setWeek(w => offsetWeek(w, 1))}>→</Button>
          <Button variant="ghost" size="sm"
            onClick={() => setWeek(currentISOWeek())}>Today</Button>
        </div>

        <div className="flex gap-4">
          {/* Recipe sidebar */}
          <div className="w-48 shrink-0 space-y-2">
            <p className="text-xs font-semibold uppercase text-muted-foreground">Recipes</p>
            <div className="space-y-1 max-h-[600px] overflow-y-auto pr-1">
              {recipes.map(r => <DraggableRecipe key={r.id} recipe={r} />)}
            </div>
          </div>

          {/* Week grid */}
          {loading ? (
            <div className="flex-1 grid grid-cols-7 gap-2">
              {days.map((_, i) => <div key={i} className="animate-pulse bg-muted rounded h-64" />)}
            </div>
          ) : (
            <div className="flex-1 grid grid-cols-7 gap-2 min-w-0">
              {days.map(day => (
                <DayColumn key={day.toISOString()} date={day}
                  entries={entries} onRemove={handleRemove} />
              ))}
            </div>
          )}
        </div>
      </div>
    </DndContext>
  )
}

function parseISOWeek(isoWeek: string): Date {
  const [yearStr, weekStr] = isoWeek.split('-W')
  const year = parseInt(yearStr)
  const week = parseInt(weekStr)
  const jan4 = new Date(year, 0, 4)
  const start = startOfISOWeek(jan4)
  return addDays(start, (week - 1) * 7)
}

function offsetWeek(isoWeek: string, offset: number): string {
  const date = addWeeks(parseISOWeek(isoWeek), offset)
  return `${getISOWeekYear(date)}-W${String(getISOWeek(date)).padStart(2, '0')}`
}
```

- [ ] **Step 4: Create meal plan page**

```tsx
// app/plan/page.tsx
import { WeekGrid } from '@/components/meal-plan/week-grid'
import { Button } from '@/components/ui/button'
import Link from 'next/link'

export default function PlanPage() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Meal Plan</h1>
        <Button asChild variant="outline">
          <Link href="/shopping">View shopping list →</Link>
        </Button>
      </div>
      <WeekGrid />
    </div>
  )
}
```

- [ ] **Step 5: Verify meal planner manually**

```bash
npm run dev
```

1. Go to http://localhost:3000/plan
2. Confirm week grid renders with Mon–Sun columns and 4 meal slots per day
3. Drag a recipe from the sidebar and drop it into a slot — confirm it appears
4. Navigate to previous/next week
5. Confirm removed entries disappear

- [ ] **Step 6: Commit**

```bash
git add components/meal-plan/ app/plan/
git commit -m "feat: add meal planner with drag-and-drop week grid"
```

---

## Task 11: Shopping List UI

**Files:**
- Create: `app/shopping/page.tsx`

- [ ] **Step 1: Create shopping list page**

```tsx
// app/shopping/page.tsx
'use client'
import { useState, useEffect } from 'react'
import { getISOWeek, getISOWeekYear } from 'date-fns'
import { Button } from '@/components/ui/button'
import type { AggregatedIngredient } from '@/lib/types'

function currentISOWeek() {
  const now = new Date()
  return `${getISOWeekYear(now)}-W${String(getISOWeek(now)).padStart(2, '0')}`
}

function offsetWeek(isoWeek: string, offset: number): string {
  const [y, w] = isoWeek.split('-W').map(Number)
  const date = new Date(y, 0, 4)
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7) + (w - 1 + offset) * 7)
  return `${getISOWeekYear(date)}-W${String(getISOWeek(date)).padStart(2, '0')}`
}

export default function ShoppingPage() {
  const [week, setWeek] = useState(currentISOWeek)
  const [ingredients, setIngredients] = useState<AggregatedIngredient[]>([])
  const [checked, setChecked] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    setChecked(new Set())
    fetch(`/api/shopping-list?week=${week}`)
      .then(r => r.json())
      .then(({ ingredients }) => { setIngredients(ingredients ?? []); setLoading(false) })
  }, [week])

  function toggle(key: string) {
    setChecked(prev => {
      const next = new Set(prev)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })
  }

  const unchecked = ingredients.filter(i => !checked.has(i.name + i.unit))
  const done = ingredients.filter(i => checked.has(i.name + i.unit))

  return (
    <div className="max-w-lg space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Shopping List</h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm"
            onClick={() => setWeek(w => offsetWeek(w, -1))}>←</Button>
          <span className="text-sm font-medium">{week}</span>
          <Button variant="outline" size="sm"
            onClick={() => setWeek(w => offsetWeek(w, 1))}>→</Button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-8 bg-muted animate-pulse rounded" />
          ))}
        </div>
      ) : ingredients.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          No recipes planned for this week.{' '}
          <a href="/plan" className="underline">Add some to the meal plan.</a>
        </p>
      ) : (
        <div className="space-y-6">
          <ul className="space-y-1">
            {unchecked.map(ing => {
              const key = ing.name + ing.unit
              return (
                <li key={key}>
                  <label className="flex items-center gap-3 py-1.5 cursor-pointer group">
                    <input type="checkbox" className="rounded"
                      checked={false} onChange={() => toggle(key)} />
                    <span className="flex-1 text-sm">
                      {ing.totalQuantity > 0 && (
                        <span className="font-medium tabular-nums mr-1">
                          {ing.totalQuantity} {ing.unit}
                        </span>
                      )}
                      {ing.name}
                    </span>
                    <span className="text-xs text-muted-foreground hidden group-hover:block">
                      {ing.recipeNames.join(', ')}
                    </span>
                  </label>
                </li>
              )
            })}
          </ul>

          {done.length > 0 && (
            <div className="space-y-1 opacity-50">
              <p className="text-xs text-muted-foreground uppercase">Done</p>
              {done.map(ing => {
                const key = ing.name + ing.unit
                return (
                  <label key={key} className="flex items-center gap-3 py-1.5 cursor-pointer">
                    <input type="checkbox" className="rounded"
                      checked={true} onChange={() => toggle(key)} />
                    <span className="text-sm line-through">
                      {ing.totalQuantity > 0 && `${ing.totalQuantity} ${ing.unit} `}{ing.name}
                    </span>
                  </label>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Verify shopping list manually**

```bash
npm run dev
```

1. Add recipes to the meal planner for the current week
2. Go to http://localhost:3000/shopping
3. Confirm ingredients are listed and aggregated correctly
4. Check off items — they move to the Done section
5. Navigate to another week — checklist resets

- [ ] **Step 3: Commit**

```bash
git add app/shopping/
git commit -m "feat: add shopping list with weekly ingredient aggregation"
```

---

## Task 12: Cook Mode

**Files:**
- Create: `components/cook/step-display.tsx`
- Create: `components/cook/cook-progress.tsx`
- Create: `app/cook/[id]/page.tsx`
- Create: `app/cook/[id]/print/page.tsx`

- [ ] **Step 1: Create step display with timer**

```tsx
// components/cook/step-display.tsx
'use client'
import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import type { Step } from '@/lib/types'

function formatTime(secs: number): string {
  const m = Math.floor(secs / 60)
  const s = secs % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

export function StepDisplay({ step }: { step: Step }) {
  const [remaining, setRemaining] = useState(step.duration_secs ?? 0)
  const [running, setRunning] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    setRemaining(step.duration_secs ?? 0)
    setRunning(false)
  }, [step.id, step.duration_secs])

  useEffect(() => {
    if (running && remaining > 0) {
      intervalRef.current = setInterval(() => {
        setRemaining(r => {
          if (r <= 1) { setRunning(false); return 0 }
          return r - 1
        })
      }, 1000)
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [running, remaining])

  const done = remaining === 0 && step.duration_secs

  return (
    <div className="space-y-6">
      <p className="text-2xl leading-relaxed font-medium">{step.description}</p>

      {step.duration_secs && step.duration_secs > 0 && (
        <div className="flex items-center gap-4 p-4 rounded-xl bg-card border">
          <span className={`text-4xl font-mono font-bold tabular-nums
            ${done ? 'text-green-500' : running ? 'text-primary' : 'text-foreground'}`}>
            {done ? '✓ Done' : formatTime(remaining)}
          </span>
          {!done && (
            <Button onClick={() => setRunning(r => !r)} variant="outline">
              {running ? 'Pause' : remaining === step.duration_secs ? 'Start timer' : 'Resume'}
            </Button>
          )}
          {!done && remaining < step.duration_secs && !running && (
            <Button variant="ghost" size="sm"
              onClick={() => { setRemaining(step.duration_secs!); setRunning(false) }}>
              Reset
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Create cook progress nav**

```tsx
// components/cook/cook-progress.tsx
import { Button } from '@/components/ui/button'

type Props = {
  current: number  // 0-indexed
  total: number
  onPrev: () => void
  onNext: () => void
}

export function CookProgress({ current, total, onPrev, onNext }: Props) {
  return (
    <div className="flex items-center justify-between">
      <Button onClick={onPrev} disabled={current === 0} variant="outline" size="lg">
        ← Back
      </Button>
      <div className="text-center">
        <div className="text-sm text-muted-foreground">Step</div>
        <div className="text-2xl font-bold">{current + 1} <span className="text-muted-foreground text-lg">/ {total}</span></div>
        <div className="flex gap-1 mt-2 justify-center">
          {Array.from({ length: total }).map((_, i) => (
            <div key={i} className={`h-1.5 w-6 rounded-full transition-colors
              ${i === current ? 'bg-primary' : i < current ? 'bg-primary/40' : 'bg-muted'}`} />
          ))}
        </div>
      </div>
      <Button onClick={onNext} disabled={current === total - 1} size="lg">
        Next →
      </Button>
    </div>
  )
}
```

- [ ] **Step 3: Create cook mode page**

```tsx
// app/cook/[id]/page.tsx
'use client'
import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { StepDisplay } from '@/components/cook/step-display'
import { CookProgress } from '@/components/cook/cook-progress'
import Link from 'next/link'
import type { Recipe, Step } from '@/lib/types'

export default function CookPage() {
  const { id } = useParams<{ id: string }>()
  const [recipe, setRecipe] = useState<Recipe | null>(null)
  const [steps, setSteps] = useState<Step[]>([])
  const [current, setCurrent] = useState(0)

  useEffect(() => {
    fetch(`/api/recipes/${id}`)
      .then(r => r.json())
      .then(({ recipe }) => {
        setRecipe(recipe)
        setSteps([...(recipe.steps ?? [])].sort((a: Step, b: Step) => a.sort_order - b.sort_order))
      })
  }, [id])

  // Request screen wake lock
  useEffect(() => {
    let wakeLock: WakeLockSentinel | null = null
    if ('wakeLock' in navigator) {
      navigator.wakeLock.request('screen').then(lock => { wakeLock = lock })
    }
    return () => { wakeLock?.release() }
  }, [])

  if (!recipe) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  }

  if (steps.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <p className="text-muted-foreground">This recipe has no steps.</p>
        <Link href={`/recipes/${id}`} className="underline text-sm">Back to recipe</Link>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Minimal header */}
      <div className="flex items-center justify-between px-6 py-4 border-b">
        <Link href={`/recipes/${id}`}
          className="text-sm text-muted-foreground hover:text-foreground">
          ← {recipe.title}
        </Link>
        <Link href={`/cook/${id}/print`} target="_blank"
          className="text-sm text-muted-foreground hover:text-foreground">
          🖨 Print recipe
        </Link>
      </div>

      {/* Step content */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="max-w-2xl w-full">
          <StepDisplay step={steps[current]} />
        </div>
      </div>

      {/* Navigation */}
      <div className="px-8 pb-8">
        <div className="max-w-2xl mx-auto">
          <CookProgress
            current={current}
            total={steps.length}
            onPrev={() => setCurrent(c => Math.max(0, c - 1))}
            onNext={() => setCurrent(c => Math.min(steps.length - 1, c + 1))}
          />
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Create print page**

```tsx
// app/cook/[id]/print/page.tsx
import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import type { Recipe } from '@/lib/types'

export default async function PrintPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('recipes')
    .select('*, ingredients(*), steps(*)')
    .eq('id', id)
    .single()

  if (error || !data) notFound()
  const recipe: Recipe = data

  const ingredients = [...(recipe.ingredients ?? [])].sort((a, b) => a.sort_order - b.sort_order)
  const steps = [...(recipe.steps ?? [])].sort((a, b) => a.sort_order - b.sort_order)

  return (
    <html lang="en">
      <head>
        <title>{recipe.title}</title>
        <style>{`
          body { font-family: Georgia, serif; max-width: 720px; margin: 40px auto; padding: 0 20px; color: #111; }
          h1 { font-size: 2rem; margin-bottom: 0.25rem; }
          .meta { color: #666; font-size: 0.9rem; margin-bottom: 1.5rem; }
          h2 { font-size: 1.1rem; text-transform: uppercase; letter-spacing: 0.05em; margin-top: 2rem; border-bottom: 1px solid #ccc; padding-bottom: 4px; }
          li { margin-bottom: 0.4rem; font-size: 0.95rem; }
          ol li { margin-bottom: 0.75rem; line-height: 1.6; }
          @media print { button { display: none; } }
        `}</style>
      </head>
      <body>
        <button onClick={() => window.print()}
          style={{ marginBottom: '1rem', padding: '6px 16px', cursor: 'pointer' }}>
          Print
        </button>

        <h1>{recipe.title}</h1>
        <div className="meta">
          {recipe.prep_mins > 0 && `Prep ${recipe.prep_mins} min · `}
          {recipe.cook_mins > 0 && `Cook ${recipe.cook_mins} min · `}
          {recipe.servings} serves
        </div>

        {recipe.description && <p>{recipe.description}</p>}

        <h2>Ingredients</h2>
        <ul>
          {ingredients.map(ing => (
            <li key={ing.id}>
              {ing.quantity > 0 ? `${ing.quantity} ${ing.unit} ` : ''}{ing.name}
              {ing.notes ? ` (${ing.notes})` : ''}
            </li>
          ))}
        </ul>

        <h2>Method</h2>
        <ol>
          {steps.map(step => (
            <li key={step.id}>{step.description}</li>
          ))}
        </ol>

        {recipe.source_url && (
          <p style={{ marginTop: '2rem', fontSize: '0.8rem', color: '#999' }}>
            Source: {recipe.source_url}
          </p>
        )}
      </body>
    </html>
  )
}
```

- [ ] **Step 5: Verify cook mode manually**

```bash
npm run dev
```

1. Open a recipe with steps → click "Cook mode" button
2. Confirm fullscreen layout with step text, prev/next nav, progress dots
3. For a step with `duration_secs > 0`, confirm timer appears and counts down
4. Click "Print recipe" → print layout opens in new tab, looks clean
5. `Ctrl+P` in print tab → no nav or buttons visible

- [ ] **Step 6: Run all tests**

```bash
npm test
```

Expected: All tests passing.

- [ ] **Step 7: Commit**

```bash
git add components/cook/ app/cook/
git commit -m "feat: add cook mode with step navigation, timers, and print layout"
```

---

## Task 13: Deploy to Vercel

**Files:**
- Create: `vercel.ts` (optional, for explicit config)

- [ ] **Step 1: Final test run**

```bash
npm test
```

Expected: All tests passing.

- [ ] **Step 2: Build check**

```bash
npm run build
```

Expected: Build succeeds with no type errors or missing modules.

- [ ] **Step 3: Set Supabase env vars in Vercel**

```bash
vercel env add NEXT_PUBLIC_SUPABASE_URL production
vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY production
vercel env add SUPABASE_SERVICE_ROLE_KEY production
```

Enter the values from your Supabase dashboard when prompted.

- [ ] **Step 4: Deploy to preview**

```bash
vercel deploy
```

Expected: Deployment URL printed (e.g. `https://fork-it-xyz.vercel.app`).

- [ ] **Step 5: Smoke test the preview deployment**

1. Open the preview URL
2. Sign up, create household, confirm redirect to recipe library
3. Import a recipe from Instagram
4. Add the recipe to the meal plan
5. View the shopping list
6. Open cook mode

- [ ] **Step 6: Deploy to production**

```bash
vercel --prod
```

- [ ] **Step 7: Final commit**

```bash
git add .
git commit -m "feat: complete recipe app — all pillars shipped"
```
