# Fork It — Visual Redesign Spec

**Date:** 2026-04-02
**Status:** Approved

## Overview

Replace the current dark editorial theme (near-black, Fraunces serif, terracotta) with a warm light theme that is easier to read and feels like a natural, cozy recipe notebook. Fix an existing CSS variable collision bug that was causing buttons to render transparent.

## Design Direction

Warm Light — cream background, Playfair Display italic headings, Inter for all UI text, sage green accent. Readable, warm, and natural without being precious.

---

## Colour Tokens

### Backgrounds
| Token | Value | Usage |
|-------|-------|-------|
| `--bg` | `#f5f0ea` | Page background |
| `--surface` | `#faf7f4` | Cards, panels, nav |
| `--surface-hover` | `#f0ebe3` | Hovered surfaces, input backgrounds |
| `--surface-raised` | `#ede8e0` | Active nav, elevated cards |

### Text
| Token | Value | Usage |
|-------|-------|-------|
| `--text` | `#2d2417` | Primary text |
| `--text-muted` | `#9c8c7c` | Secondary text, meta, placeholders |
| `--text-faint` | `#c4b8a8` | Disabled, placeholder glyphs |

### Accent — Sage Green
| Token | Value | Usage |
|-------|-------|-------|
| `--accent` | `#5a7a5a` | Buttons, tags, ingredient quantities, links |
| `--accent-light` | `#7a9a7a` | Hover state, source badges |
| `--accent-dim` | `rgba(90,122,90,0.12)` | Tag backgrounds, focus rings |

### Borders & Structure
| Token | Value | Usage |
|-------|-------|-------|
| `--border` | `#e4d8cc` | Card borders, section dividers, input borders |
| `--border-subtle` | `#ede8e0` | Row separators within cards |

---

## Typography

### Fonts
- **Display:** Playfair Display (`next/font/google`, variable, `axes: ['opsz']`) — `--font-display`
- **Body/UI:** Inter (`next/font/google`, variable, `subsets: ['latin']`) — `--font-sans`

### Scale
| Role | Font | Size | Weight | Style | Notes |
|------|------|------|--------|-------|-------|
| Logo / page title | Playfair Display | 2.25rem | 400 | italic | `letter-spacing: -0.02em` |
| Recipe title (card) | Playfair Display | 1.1rem | 600 | normal | |
| Recipe title (featured) | Playfair Display | 1.35rem | 600 | normal | |
| Recipe title (detail) | Playfair Display | 2.5rem | 600 | normal | |
| Section title | Playfair Display | 2rem | 400 | italic | |
| Body / description | Inter | 0.95rem | 400 | | `line-height: 1.6` |
| Card meta (time/serves) | Inter | 0.78rem | 400 | | muted colour |
| Nav links | Inter | 0.75rem | 500 | | uppercase, `letter-spacing: 0.06em` |
| Labels / tags | Inter | 0.65–0.68rem | 600 | | uppercase, `letter-spacing: 0.1em` |
| Buttons | Inter | 0.78rem | 600 | | uppercase, `letter-spacing: 0.05em` |
| Inputs | Inter | 0.95rem | 400 | | |

Base font size: 16px on `html`.

---

## Components

### Buttons

**Primary**
- Background: `--accent` (`#5a7a5a`)
- Text: `#fff`
- Hover: `#4a6a4a`
- Padding: `9px 18px`
- Border-radius: `5px`
- Font: Inter 0.78rem 600, uppercase

**Ghost**
- Background: transparent
- Border: `1px solid var(--border)`
- Text: `--text-muted`
- Hover: border `--text-faint`, text `--text`, background `--surface`

### Cards

- Background: `--surface`
- Border: `1px solid var(--border)`
- Border-radius: `8px`
- Hover: `translateY(-2px)` + `box-shadow: 0 6px 24px rgba(45,36,23,0.12)`
- Placeholder: warm gradient (`#ede8e0` → `#e4ddd4`), Playfair italic glyph in `--text-faint`
- Tag: Inter 0.65rem 600 uppercase, `--accent` colour

### Navigation

- Height: `56px`
- Background: `rgba(250,247,244,0.92)` + `backdrop-filter: blur(12px)`
- Border-bottom: `1px solid var(--border)`
- Logo: Playfair Display italic 1.4rem
- Links: Inter 0.75rem 500 uppercase, muted; active gets `--surface-raised` pill background
- Active indicator: `--accent` underline on active nav tab (detail pages)

### Inputs / Forms

- Background: `--surface-hover` (`#f0ebe3`)
- Border: `1px solid var(--border)`
- Border-radius: `4px`
- Padding: `10px 13px`
- Font: Inter 0.95rem
- Focus: border `--accent`, box-shadow `0 0 0 2px var(--accent-dim)`

### Accent Rule

- 28px wide, 2px tall, `--accent` colour
- Used as a section separator above ingredient and method headings

### Tags

- Font: Inter 0.65rem 600 uppercase, `--accent` colour
- Background: `--accent-dim`
- Border-radius: `20px`
- Padding: `2px 8px`

---

## Bug Fix: CSS Variable Collision

`globals.css` currently defines `--accent` and `--border` twice in the same `:root` block — once as valid hex/rgba values and once as shadcn HSL fragments (e.g. `24 65% 52%`). The second definition overwrites the first, producing invalid CSS color values that render transparent. The fix:

1. Remove the duplicate shadcn HSL `:root` block that conflicts with the design tokens.
2. Keep only the shadcn `@layer base` oklch variables (for shadcn component compatibility) under distinct variable names or inside the layer where they don't overwrite the design tokens.
3. Ensure `--accent` and `--border` resolve to valid CSS colors at the `:root` level.

---

## Scope

This redesign covers:

- `app/globals.css` — full token replacement, fix variable collision, update all CSS classes
- `app/layout.tsx` — swap Fraunces + Epilogue for Playfair Display + Inter
- `tailwind.config.ts` — update color and font mappings to new tokens
- All page and component files that reference old design tokens (colours and font sizes are via CSS variables, so most will update automatically; any hardcoded hex values or font names need updating)

## Out of Scope

- No changes to routing, data fetching, auth, or database schema
- No new pages or features
- No changes to the shadcn component API or variants
