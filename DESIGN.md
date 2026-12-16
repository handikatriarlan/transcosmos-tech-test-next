# Folio Design Direction

Folio is the working product name for this task workspace. The wordmark is set in Geist as a placeholder identity until a real logo exists.

Design Read: task workspace for small product teams, in a warm editorial productivity style, dial ENERGY 2 / RHYTHM 2 / MOTION 1.

## Why this direction

- **Warm paper canvas (`#f5f0e6`) with ink text (`#231f1a`)**: long work sessions read better on a quiet warm surface than on sterile white, and the warmth sets the product apart from cool blue-gray admin templates.
- **One accent, vermilion (`#b83a1f`)**: used only for primary actions, active navigation icons, links, and focus rings. Everything else relies on ink, paper, and hairline borders.
- **Geist + Geist Mono**: Geist carries the UI hierarchy (tight tracking on headings, relaxed line height for body copy); Geist Mono is reserved for timestamps and counts with `tabular-nums`.
- **Two layers of depth**: canvas `#f5f0e6` plus surface `#fffdf9`. Cards use hairline borders first and a soft shadow only for auth sheets and overlays. Dialog and toast are the only layers that lift above the page.
- **Editorial layout**: clear left-aligned scan path, sentence-case labels, thin horizontal rules to group structure, generous space between sections and tight space inside items. No uppercase eyebrow labels, no decorative gradients, no background patterns, no glow.
- **Radius hierarchy**: 6px for badges, 10px for controls, 14px for cards, 18px for sheets and dialogs. Pills are not the default shape.
- **Icons**: `lucide-react` at 16px, chosen for direct meaning (list for tasks, activity pulse for events, message square for comments, calendar for due dates). Decorative icons are `aria-hidden`.

## Tokens

Defined in `app/globals.css` and exposed to Tailwind through `@theme inline`.

| Token | Value | Use |
| --- | --- | --- |
| `canvas` | `#f5f0e6` | Page background |
| `canvas-deep` | `#ece5d8` | Sidebar, skeleton, quiet hover |
| `surface` | `#fffdf9` | Cards, forms, dialogs |
| `surface-muted` | `#f9f5ed` | Subtle inset areas |
| `ink` | `#231f1a` | Primary text |
| `ink-soft` | `#4b4339` | Secondary text |
| `muted` | `#6a6054` | Metadata and helper copy |
| `line` / `line-strong` | `#e3dacb` / `#cdc1ae` | Hairline dividers and input borders |
| `accent` | `#b83a1f` | Primary action, links, active icon, focus |
| `success` / `warning` / `info` / `danger` | `#2f6244` / `#8a5310` / `#2c5a7c` / `#b42318` | Status only, always paired with text |
| `ink-panel` / `on-ink` | `#231f1a` / `#f6efe4` | Auth brand panel |

Dark mode is intentionally out of scope (listed as a non-goal); the light palette is designed for WCAG AA contrast on every text token.

## Type scale

- Auth page title: 28px semibold, tight tracking
- Page title: 24–28px semibold
- Section title: 16px semibold
- Item title: 14px semibold or medium
- Body: 14px regular, relaxed leading
- Metadata: 12–13px, muted, `tabular-nums` for counts and dates

## Layout rules

- Mobile first at 360px; three real states: single column under 640px, comfortable tablet spacing 640–1023px, sidebar grid from 1024px.
- Desktop shell: 264px sidebar plus content column capped at 72rem. Sidebar is dimmer than the content it supports.
- Mobile navigation lives behind a labeled "Menu" button and opens a right-side dialog. Every touch target is at least 44px.
- Forms stack in one column; buttons may stretch full width on mobile.
- Motion is functional only: 150ms color and opacity transitions, native focus rings, and `prefers-reduced-motion` disables transitions.
