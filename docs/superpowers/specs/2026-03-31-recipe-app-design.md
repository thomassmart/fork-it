# Recipe App — Design Spec
_Date: 2026-03-31_

## Overview

A household recipe app with three pillars: a recipe database with AI-powered import from social media and web, a weekly meal planner with drag-and-drop scheduling, and a cook mode with step-by-step guidance and print support.

**Target users:** Household (2–6 people sharing one account space). Designed to scale to multi-tenant SaaS later without data model changes.

**Platform:** Web-first (Next.js on Vercel). React Native mobile app planned for the future — API layer is designed for it from day one.

**Geography:** Australian market. Shopping list will eventually integrate with Woolworths and Coles online ordering.

---

## Tech Stack

| Layer | Choice | Reason |
|-------|--------|--------|
| Framework | Next.js 16 (App Router) | Server Components, Route Handlers, Vercel-native |
| Deployment | Vercel | Zero-config, preview deployments |
| Database | Supabase Postgres | Managed Postgres + RLS for household isolation |
| Auth | Supabase Auth | Email/password + magic link, built into Supabase |
| Storage | Supabase Storage | Recipe images |
| AI | Vercel AI Gateway + AI SDK | Recipe extraction, structured output, provider fallback |
| UI | shadcn/ui + Tailwind | Component library, dark mode support |

All data mutations go through **Route Handlers** (`/api/...`), not Server Actions. This keeps the API consumable by React Native with no refactoring when mobile is built.

---

## Data Model

```sql
households
  id uuid PK
  name text

users
  id uuid PK
  household_id uuid FK → households
  email text
  name text

recipes
  id uuid PK
  household_id uuid FK → households
  title text
  description text
  source_url text nullable
  source_type text  -- 'instagram' | 'youtube' | 'tiktok' | 'web' | 'manual'
  image_url text nullable
  servings int
  prep_mins int
  cook_mins int
  tags text[]
  created_at timestamptz

ingredients
  id uuid PK
  recipe_id uuid FK → recipes
  name text
  quantity numeric
  unit text
  notes text nullable
  sort_order int

steps
  id uuid PK
  recipe_id uuid FK → recipes
  sort_order int
  description text
  duration_secs int nullable  -- drives cook mode timers

meal_plan_entries
  id uuid PK
  household_id uuid FK → households
  date date
  slot text  -- 'breakfast' | 'lunch' | 'dinner' | 'snack'
  recipe_id uuid nullable FK → recipes
  note text nullable  -- free text when no recipe is assigned
```

**Supabase RLS** policies enforce `household_id` scoping. `recipes` and `meal_plan_entries` filter directly on `household_id`. `ingredients` and `steps` have no `household_id` — their RLS policies join through `recipes` (`WHERE recipe_id IN (SELECT id FROM recipes WHERE household_id = [current household])`). The current household is resolved from `auth.uid()` via a lookup on the `users` table.

`meal_plan_entries` has a check constraint: at least one of `recipe_id` or `note` must be non-null — a slot can't be saved empty.

This is the foundation for going multi-tenant: households become billing units with no schema changes needed.

---

## API Surface

```
POST   /api/recipes/import          Trigger AI extraction from URL
GET    /api/recipes                 List recipes (search, filter by tags)
POST   /api/recipes                 Create recipe manually
GET    /api/recipes/[id]            Get single recipe
PUT    /api/recipes/[id]            Update recipe
DELETE /api/recipes/[id]            Delete recipe

GET    /api/meal-plan?week=YYYY-WW  Get entries for a week
PUT    /api/meal-plan/[id]          Update a meal plan entry
DELETE /api/meal-plan/[id]          Remove a meal plan entry
POST   /api/meal-plan               Add recipe or note to a slot

GET    /api/shopping-list?week=YYYY-WW  Aggregate ingredients for the week
```

---

## Feature: Recipe Import Pipeline

Priority source: **Instagram** (phase 1). YouTube, TikTok, and generic web URLs are phase 2.

```
User pastes URL
  → POST /api/recipes/import
  → Detect source type
  → Instagram: fetch post caption + image via public URL scraping
  → AI SDK streamText + Output.object() via AI Gateway (claude-sonnet-4-6)
  → Structured output: { title, description, servings, prep_mins, cook_mins,
                          ingredients: [{name, quantity, unit}],
                          steps: [{sort_order, description, duration_secs}],
                          tags[] }
  → Return draft recipe (NOT saved yet)
  → User reviews/edits on import review screen
  → User confirms → POST /api/recipes to save
```

The import always lands on a **review/edit screen** before saving. This is the safety net for imperfect AI extractions — users can correct any field before the recipe enters their library.

**Known limitation:** Instagram and TikTok have no public video transcript API. Extraction quality depends on the post caption. Video-only recipes with sparse captions will extract poorly — the review screen handles this gracefully.

---

## Feature: Meal Planner

**Layout:** 7-column grid (Mon–Sun). Rows are meal slots (breakfast, lunch, dinner, snack). Each cell can hold a recipe (dragged in) or a free-text note.

**Interactions:**
- Drag a recipe card from the sidebar recipe list onto any cell
- Click a cell to add a note or search/assign a recipe
- Click an assigned recipe to open its detail page
- Navigate forward/back by week

**Shopping list:** `GET /api/shopping-list?week=YYYY-WW` aggregates all ingredients from recipes assigned in the week. Groups by ingredient name, sums quantities where units match. Displayed as a checklist. Future: export to Woolworths/Coles online cart via their respective APIs.

---

## Feature: Cook Mode

Accessed at `/cook/[id]`. Launches as a **fullscreen experience** — main navigation is hidden. Screen wake lock is requested to prevent the display sleeping mid-cook.

**Follow mode (default):**
- One step displayed at a time, large text
- Previous / Next navigation
- If `steps.duration_secs` is set, a countdown timer appears with a tap-to-start button
- Progress indicator (Step X of N)

**Print mode:**
- 🖨 button in the corner opens `/cook/[id]/print` in a new tab
- Print page is a clean single-column layout: title, metadata, ingredients list, numbered steps
- Styled for `@media print` — no nav, no buttons, black text on white

---

## Feature: Auth & Household Sharing

- Sign up creates a new household and makes you the owner
- Invite by email — invitee signs up (or logs in) and joins the household
- All content is household-scoped; no per-item permissions
- Supabase Auth handles sessions (JWT), RLS handles data isolation

---

## Navigation Structure

```
/                  Recipe library — grid view, search, tag filters
/import            Paste URL → AI extraction → review/edit → save
/plan              Weekly meal planner — 7-column grid, drag & drop
/shopping          Shopping list for current week (checklist)
/recipes/[id]      Recipe detail (ingredients, steps, edit button)
/cook/[id]         Cook mode — fullscreen follow mode
/cook/[id]/print   Print-optimised recipe layout
```

---

## Phase 2 (out of scope for initial build)

- YouTube, TikTok, generic web URL import
- Woolworths / Coles shopping cart integration
- React Native mobile app (API is ready for it)
- Multi-tenant SaaS (households as billing units)
- Recipe scaling (adjust servings, quantities recalculate)
- Nutritional information
