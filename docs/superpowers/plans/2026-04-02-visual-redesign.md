# Visual Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the dark editorial theme with a warm light theme (cream background, Playfair Display + Inter fonts, sage green accent) and fix the CSS variable collision bug that was making buttons transparent.

**Architecture:** Three focused changes in order: (1) fonts in layout.tsx, (2) all design tokens and CSS classes in globals.css, (3) Tailwind color/font mappings in tailwind.config.ts. Most pages use CSS custom properties so they update automatically — only `layout.tsx`'s hardcoded nav background needs a manual fix.

**Tech Stack:** Next.js 15, `next/font/google` (Playfair Display + Inter), Tailwind CSS v3, CSS custom properties

---

### Task 1: Swap fonts in layout.tsx

**Files:**
- Modify: `app/layout.tsx`

Note: There are no unit tests to write for font loading — verification is a clean build. Skip the failing-test step; go straight to the implementation.

- [ ] **Step 1: Replace the font imports and config**

Open `app/layout.tsx`. Replace the entire font block (the `import { Fraunces, Epilogue }` line and both `const fraunces` / `const epilogue` declarations) with:

```tsx
import { Playfair_Display, Inter } from 'next/font/google'

const playfairDisplay = Playfair_Display({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-display',
  display: 'swap',
})

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
})
```

- [ ] **Step 2: Update the className on `<html>`**

Find the `<html>` element. It currently references `fraunces.variable` and `epilogue.variable`. Update it:

```tsx
<html lang="en" className={cn(playfairDisplay.variable, inter.variable, "font-sans")}>
```

- [ ] **Step 3: Fix the hardcoded nav background color**

In the `AppNav` function, find the inline `background` style:

```tsx
background: 'rgba(14, 13, 12, 0.88)',
```

Replace with the new cream value:

```tsx
background: 'rgba(250, 247, 244, 0.92)',
```

- [ ] **Step 4: Verify the build passes**

```bash
cd /path/to/project && npm run build
```

Expected: build completes with no errors. Fix any TypeScript errors before continuing.

- [ ] **Step 5: Commit**

```bash
git add app/layout.tsx
git commit -m "design: swap fonts to Playfair Display + Inter"
```

---

### Task 2: Replace design tokens and CSS classes in globals.css

**Files:**
- Modify: `app/globals.css`

This is the largest change. It has three parts: (a) replace the `:root` token block with the new warm palette and remove the shadcn HSL overwrites that caused the collision bug, (b) update all CSS utility classes, (c) remove the dark-theme grain overlay.

- [ ] **Step 1: Replace the `:root` token block**

Find the entire `:root { ... }` block near the top of `globals.css` (ends around the shadcn mapping comment). Replace the whole block with:

```css
:root {
  /* Backgrounds */
  --bg:            #f5f0ea;
  --surface:       #faf7f4;
  --surface-hover: #f0ebe3;
  --surface-raised:#ede8e0;

  /* Text */
  --text:          #2d2417;
  --text-muted:    #9c8c7c;
  --text-faint:    #c4b8a8;

  /* Accent — sage green */
  --accent:        #5a7a5a;
  --accent-light:  #7a9a7a;
  --accent-dim:    rgba(90, 122, 90, 0.12);

  /* Borders */
  --border:        #e4d8cc;
  --border-subtle: #ede8e0;

  /* Fonts */
  --font-display:  'Playfair Display', Georgia, serif;
  --font-sans:     'Inter', system-ui, sans-serif;
  --font-mono:     'Courier New', monospace;

  /* Radius */
  --radius-sm:     2px;
  --radius:        5px;
  --radius-lg:     8px;
  --radius-xl:     12px;

  /* Shadows */
  --shadow-card:   0 2px 8px rgba(45, 36, 23, 0.08), 0 1px 2px rgba(45, 36, 23, 0.06);
  --shadow-hover:  0 6px 24px rgba(45, 36, 23, 0.12), 0 2px 8px rgba(45, 36, 23, 0.08);
}
```

This removes the duplicate `--accent: 24 65% 52%` and `--border: 30 8% 17%` shadcn HSL fragments that were overwriting the design token values and causing buttons to render transparent.

- [ ] **Step 2: Update the body base styles**

Find the `body { ... }` block (outside `@layer base`). Replace it:

```css
body {
  background-color: var(--bg);
  color: var(--text);
  font-family: var(--font-sans);
  font-weight: 400;
  line-height: 1.6;
  min-height: 100vh;
}
```

- [ ] **Step 3: Remove the grain overlay**

Find and delete the entire `body::before { ... }` block (the SVG noise grain). It was designed for the dark background and is not needed on the light theme.

- [ ] **Step 4: Update the `.display` and `.display-italic` typography classes**

Find these two classes and update the font-weight values to match the new font (Playfair Display):

```css
.display {
  font-family: var(--font-display);
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.1;
}

.display-italic {
  font-family: var(--font-display);
  font-weight: 400;
  font-style: italic;
  letter-spacing: -0.01em;
  line-height: 1.1;
}
```

- [ ] **Step 5: Update `.nav-link` styles**

Find the `.nav-link` block and replace it:

```css
.nav-link {
  font-family: var(--font-sans);
  font-size: 0.75rem;
  font-weight: 500;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-muted);
  text-decoration: none;
  padding: 5px 12px;
  border-radius: 20px;
  transition: color 0.15s, background 0.15s;
}

.nav-link:hover {
  color: var(--text);
  background: var(--surface-hover);
}

.nav-link.active {
  color: var(--text);
  background: var(--surface-raised);
}
```

- [ ] **Step 6: Update `.recipe-card` styles**

Find the `.recipe-card` block and replace it:

```css
.recipe-card {
  position: relative;
  border-radius: var(--radius-lg);
  overflow: hidden;
  background: var(--surface);
  border: 1px solid var(--border);
  cursor: pointer;
  transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1),
              box-shadow 0.25s cubic-bezier(0.22, 1, 0.36, 1),
              border-color 0.2s;
  text-decoration: none;
  display: block;
  color: inherit;
}

.recipe-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-hover);
}
```

- [ ] **Step 7: Update `.recipe-card__placeholder` styles**

Find the `.recipe-card__placeholder` block and replace it:

```css
.recipe-card__placeholder {
  width: 100%;
  aspect-ratio: 3 / 4;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(
    135deg,
    #ede8e0 0%,
    #e4ddd4 100%
  );
}
```

- [ ] **Step 8: Update `.recipe-card__title` and card title sizes**

Find the `.recipe-card__title` block and replace it:

```css
.recipe-card__title {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: 1.1rem;
  line-height: 1.25;
  letter-spacing: -0.01em;
  color: var(--text);
  margin-bottom: 0.35rem;
}

.recipe-card--featured .recipe-card__title {
  font-size: 1.35rem;
}
```

- [ ] **Step 9: Update `.section-title` styles**

Find the `.section-title` block and replace it:

```css
.section-title {
  font-family: var(--font-display);
  font-weight: 400;
  font-style: italic;
  font-size: 2.25rem;
  letter-spacing: -0.02em;
  line-height: 1;
  color: var(--text);
}
```

- [ ] **Step 10: Update `.label` styles**

Find the `.label` block and replace it:

```css
.label {
  font-family: var(--font-sans);
  font-size: 0.68rem;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--text-muted);
}
```

- [ ] **Step 11: Update `.tag` styles**

Find the `.tag` block and replace it:

```css
.tag {
  display: inline-block;
  font-size: 0.65rem;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  padding: 2px 8px;
  border-radius: 20px;
  background: var(--accent-dim);
  color: var(--accent);
  border: none;
}
```

- [ ] **Step 12: Update `.btn-primary` styles**

Find the `.btn-primary` block and replace it:

```css
.btn-primary {
  background: var(--accent);
  color: #fff;
  font-family: var(--font-sans);
  font-size: 0.78rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  padding: 9px 18px;
  border-radius: var(--radius);
  border: none;
  cursor: pointer;
  transition: background 0.15s, transform 0.1s;
  display: inline-block;
}

.btn-primary:hover {
  background: #4a6a4a;
}

.btn-primary:active {
  transform: scale(0.98);
}
```

- [ ] **Step 13: Update `.btn-ghost` styles**

Find the `.btn-ghost` block and replace it:

```css
.btn-ghost {
  background: transparent;
  color: var(--text-muted);
  font-family: var(--font-sans);
  font-size: 0.78rem;
  font-weight: 500;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  padding: 9px 14px;
  border-radius: var(--radius);
  border: 1px solid var(--border);
  cursor: pointer;
  transition: color 0.15s, border-color 0.15s, background 0.15s;
}

.btn-ghost:hover {
  color: var(--text);
  border-color: var(--text-faint);
  background: var(--surface);
}
```

- [ ] **Step 14: Update input/form overrides**

Find the `input, textarea, select` block and replace it:

```css
input, textarea, select {
  background: var(--surface-hover) !important;
  border-color: var(--border) !important;
  color: var(--text) !important;
}

input::placeholder, textarea::placeholder {
  color: var(--text-faint) !important;
}

input:focus, textarea:focus {
  border-color: var(--accent) !important;
  box-shadow: 0 0 0 2px var(--accent-dim) !important;
}
```

- [ ] **Step 15: Update `.skeleton` shimmer**

Find the `.skeleton` block and replace it:

```css
.skeleton {
  background: linear-gradient(
    90deg,
    var(--surface) 25%,
    var(--surface-raised) 50%,
    var(--surface) 75%
  );
  background-size: 800px 100%;
  animation: shimmer 1.4s ease infinite;
  border-radius: var(--radius);
}
```

- [ ] **Step 16: Update `@layer base` body/html applies**

Find the `@layer base { ... }` block near the bottom. The `body` and `html` rules inside it should already use plain CSS (from our earlier fix). Confirm they read:

```css
  body {
    background-color: var(--bg);
    color: var(--text);
  }
  html {
    font-family: var(--font-sans);
  }
```

If they still have `@apply` directives, replace them with the above.

- [ ] **Step 17: Verify build passes**

```bash
npm run build
```

Expected: clean build, no CSS or TypeScript errors.

- [ ] **Step 18: Commit**

```bash
git add app/globals.css
git commit -m "design: warm light tokens — cream bg, sage green accent, fix CSS collision bug"
```

---

### Task 3: Update Tailwind config

**Files:**
- Modify: `tailwind.config.ts`

- [ ] **Step 1: Replace the colors and borderRadius in the theme**

Open `tailwind.config.ts` and replace the `theme.extend` block with:

```ts
theme: {
  extend: {
    fontFamily: {
      display: ['var(--font-display)', 'Georgia', 'serif'],
      sans:    ['var(--font-sans)', 'system-ui', 'sans-serif'],
    },
    colors: {
      bg:              'var(--bg)',
      surface:         'var(--surface)',
      'surface-hover': 'var(--surface-hover)',
      'surface-raised':'var(--surface-raised)',
      accent:          'var(--accent)',
      'accent-light':  'var(--accent-light)',
      border:          'var(--border)',
      text:            'var(--text)',
      'text-muted':    'var(--text-muted)',
      'text-faint':    'var(--text-faint)',
    },
    borderRadius: {
      DEFAULT: 'var(--radius)',
      sm:  'var(--radius-sm)',
      lg:  'var(--radius-lg)',
      xl:  'var(--radius-xl)',
    },
  },
},
```

- [ ] **Step 2: Verify build passes**

```bash
npm run build
```

Expected: clean build.

- [ ] **Step 3: Commit**

```bash
git add tailwind.config.ts
git commit -m "design: update Tailwind config for warm light tokens"
```

---

### Task 4: Smoke-test the running app

**Files:** None modified

- [ ] **Step 1: Start the dev server**

```bash
npm run dev
```

Expected: server starts on http://localhost:3000 with no console errors.

- [ ] **Step 2: Check the sign-in page**

Open http://localhost:3000/auth/sign-in

Verify:
- Cream background (`#f5f0ea`)
- "Fork It" logo in Playfair Display italic
- Input fields have warm background with visible borders
- "Sign in" button is sage green and clearly visible (this is the bug fix — it was transparent before)
- Body text is readable Inter

- [ ] **Step 3: Check the recipes page (after signing in)**

Verify:
- Navigation bar has cream/frosted background (not dark)
- Page title "Recipes" is in Playfair Display italic
- Recipe cards have warm surface background with warm borders
- "+ Import" button is sage green and visible
- Card placeholder glyphs are in Playfair Display italic

- [ ] **Step 4: Check the recipe detail page**

Navigate to any recipe. Verify:
- Recipe title is large Playfair Display
- Ingredient quantities are sage green
- Step numbers are sage green italic
- "Start cooking →" button is sage green and visible
- Accent rule lines are sage green

- [ ] **Step 5: Final commit if any last-minute fixes were needed**

If you made any minor fixes during smoke testing, commit them:

```bash
git add -A
git commit -m "design: smoke test fixes"
```
