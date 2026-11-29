---
name: batkle-design
description: Batkle's design system for every screen - the landing page, marketing and legal pages, and the app (components/landing, components/app, app/). Load it before creating, redesigning or adjusting any page, section, component, dialog, empty state or style, and before reviewing UI for consistency. Covers tokens, the app kit, when to use raised cards vs hairline boxes vs the yellow fill, section layouts, real product visuals, motion, copy voice, and the looks the owner has rejected as "AI-made".
---

# Batkle design system

One product feel everywhere: the same tokens, type, surfaces and voice. Each page still gets a layout built for
what people do on it - never a copy of another page's layout, never a one-off look.

A PostToolUse hook (`.claude/hooks/design-check.cjs`) checks every edit to UI files against the mechanical rules
below and reports what it finds. Treat its notes as review comments: fix them, or keep the code and say why.

## 1. Tokens

Use the `bk-*` tokens (tailwind.config.js, themed in app/globals.css and components/landing/landing.css). They switch
for dark mode on their own, so a page built from tokens needs almost no `dark:` classes.

| Token | Use |
|---|---|
| `bg-bk-bg` | page background (cream in light mode) |
| `bg-bk-alt` | alternate section band, nested tint inside a card, sticky bars |
| `bg-bk-surface` | cards, inputs, buttons, chips |
| `text-bk-fg` / `text-bk-muted` | text / secondary text |
| `border-bk-line` | hairlines (dividers, hairline boxes, table rules) |
| `border-bk-field` | control borders (inputs, outline buttons, chips) |
| `bk-butter` `#FFD84D` | the one accent: primary buttons, the recommended plan, highlights, focus of attention |
| `bk-ink` `#14131A` | text on butter, dark panels, the selected chip |
| `bk-cream`, `bk-chip` | text on ink, neutral chips |

- Never Tailwind's stock palette (`bg-gray-100`, `text-blue-600`...) and never the old shadcn tokens
  (`bg-background`, `text-muted-foreground`, `bg-card`...) outside `components/ui/`.
- Hex values only for real data (a sample brand's colours, a render) and the success green
  `text-[#1E8A5A] dark:text-[#4CC38A]`.
- Type: `font-bk-display` (bold, `tracking-[-0.04em]`, use `displayClass`) for headings and big numbers;
  `font-bk-body` for everything else. Eyebrows: 11 px bold uppercase `tracking-[0.14em] text-bk-muted`.
- Radii: cards and boxes `rounded-2xl`; posts and thumbnails `rounded-lg`/`rounded-[10px]`; buttons `rounded-lg`
  (app) / `rounded-xl` (landing); chips and pills `rounded-full`.
- Shadows: only `shadow-bk-card` (raised surface) and `shadow-bk-pop` (menus, popovers, dialogs). No coloured or
  glowing shadows.

## 2. Surfaces - pick by job

| Surface | Classes | When |
|---|---|---|
| **Raised card** (app default) | `panelClass` = `rounded-2xl bg-bk-surface shadow-bk-card`, `raisedClass` | app cards, sidebar items, the active row, settings sections, notices. No `border` on raised cards. Selected = a ring (`ring-2 ring-bk-butter` or `ring-bk-fg`), not a border colour. |
| **Hairline box** | `rounded-2xl border border-bk-line bg-bk-surface` (stronger: `border-bk-fg/70`) | things compared side by side or read line by line: pricing plans, comparison tables, the landing page's sections, a "without" column. |
| **Hairline list** | `border-t border-bk-fg` on the list, `border-b border-bk-line` per row | feature lists, FAQ, notes, settings rows. Rules carry the structure; no box. |
| **Ruled columns** | `border-t-[3px] border-bk-fg pt-4` per column | 3-5 parallel points (steps, audiences). Number, title, one or two lines. |
| **Butter fill** | `border-bk-ink bg-bk-butter text-bk-ink` | one highlighted thing per view: the recommended plan, "with Batkle", a selected picker card's tick. |
| **Ink panel** | `rounded-[24px] bg-bk-ink text-bk-cream` (dark mode: `dark:bg-bk-surface` with an inset `ring-bk-line`) | the final call to action, a featured "post ready" card. |

Controls keep their borders in every context: inputs (`border-bk-field`), outline buttons, chips, thumbnails,
swatches. Floating layers (dialogs, menus, sticky save bars) keep their edge.

Buttons: `appButton(variant, size)` in the app, `buttonClass(variant, size)` on the landing page.
`primary` = butter, `ink` = dark, `outline`, `quiet`. One primary per view.

## 3. App pages (components/app)

- Shell: `appLayer`, `pageShell` + `pageInner` (1160 px).
- Header: `PageHeader` - eyebrow "{Brand} · Area", a short title, one line of description, the primary action on
  the right.
- Then `SegmentedTabs`, `Notice`, `EmptyState`, `panelClass` cards (all from components/app/ui.jsx), `appField`
  inputs (components/app/field.js), `DesignCard` (components/app/DesignPicker.jsx) for any design picking, the
  yellow radio cards (UpgradeDialog) for choices.
- Layout from the task: a list, a detail page ("← All ads") and a steps popup beat a side-by-side split. Dashboards
  follow "API & usage": stat tiles, tabs, card sections.
- Settings screens: plain words (never enum names like `auto_daily`), visual choices, live preview beside what it
  previews, a sticky save bar.

## 4. Landing and marketing pages (components/landing)

The page reads like a printed brochure: cream canvas, generous space, big bold headlines, hairlines for structure.

- Header: one floating raised bar (`rounded-2xl bg-bk-surface/90 shadow-bk-card backdrop-blur-md`).
- Hero: headline left (`like you.` style highlight band in butter), one line of lead, the website field with its
  button inside, one reassurance line with a green check. Right (the wider column): real posts, large, hanging from
  the wire (`HeroPosts`), a hairline, then the "Try a sample site" chips (brand logo, domain, flag) and what Batkle
  read (language with flag, font, colour dots). Background `#FBFAF7` with the dot grid; nothing else behind the posts.
- Sections: `Section` (hairline on top, `py-20 sm:py-28 lg:py-[120px]`), alternate `tone="alt"` bands.
  `SectionTitle` 34-54 px, max ~13em, no eyebrows above titles.
- Common shapes: title left + hairline list right (sticky title); title + lead in two columns above a full-width
  visual; ruled columns; hairline boxes for pricing (Pro filled butter); FAQ as a hairline accordion; final CTA in
  an ink panel with butter words; one-row footer (logo, links, ©).

## 5. Visuals: real product, varied

- Show the real thing: actual renders from the design engine, the real app UI (`AppPreview`, mocks built from app
  components), real plan numbers from `lib/billing/plans.ts`. No illustrations of features, no stock 3D, no icon
  tiles standing in for a product picture.
- Vary what is shown. Sample brands: Cedar Ridge Builders (construction, en-US), Halden (fintech, en-GB), Le Fournil
  (bakery, fr-FR), Casa Clara (cleaning, pt-PT), Estudio Mandarina (studio, es-ES). Spread them across sections;
  don't repeat the same post or headline in more than one place.
- Post images: lossless WebP only, `-lg` versions for expanded views, `loading="lazy"` below the fold.
- Languages use flags (`Flag`, `flagOf(locale)`), not language names alone.
- Renders must have no tofu boxes (Greek/Arabic need non-latin font subsets first).

## 6. Motion

Light, smooth and quiet: reveals (`reveal(i)`, `animate-bk-enter`), the progress fill (`bk-fill`), a gentle sway.
When content swaps in place (the hero's posts), dissolve: the new one fades in over the old from a soft blur while
its picture settles from 1.04x, nothing else moves (`bk-dissolve`). Everything respects `prefers-reduced-motion` (`motion-safe:` or a JS check),
auto-advance pauses off-screen and while a dialog is open, and the user can always drive it by hand.

## 7. Copy

- Plain words a busy owner understands at a glance. Name actions by their outcome ("Create post", "Save for
  later", "Suggest an idea").
- No AI phrasing: unlock, supercharge, elevate, seamless, effortless, game-changer, unleash, empower,
  "whether you're a ... or a ...", templated audience call-outs.
- Stories are "Story · One frame" with frames, never slides or captions.
- Sample content is labelled "for illustration" once, quietly.

## 8. Rejected looks (the owner called these "AI-made")

- Gradients as decoration (backgrounds, buttons, text). Allowed: a black-to-transparent scrim over a photo for
  legibility, and the butter highlight band under a word.
- Glassy floating cards (`bg-white/10 border-white/20 backdrop-blur`), coloured glows and glow blobs, big soft
  circles or "suns" behind images.
- Grids of icon tiles with a blurb each. Show the product instead.
- Crowns, sparkles and rockets; skeleton bars standing in for content in upgrade prompts.
- Dots under carousels, round floating slider arrows over content, tilted fans of cards, card flips, sliding deals.
- Showy swaps (2026-11-29): posts unrolling in behind a moving mask, and posts dropping off and swinging back on.
  The owner wants swaps smooth.
- Domain chips floating on top of images.

## 9. Before calling a UI change done

1. Run the tests that touch it (`node --test tests/landingPricing.test.cjs tests/clientImports.test.cjs` for the
   landing page).
2. Build a preview (never probe the user's dev server) and screenshot desktop light, desktop dark and a 390 px
   phone; walk the page first so lazy images load. Check for sideways scroll.
3. Compare against a sibling page or the landing reference: same tokens, same surfaces, nothing off-system, no
   empty space the layout doesn't need.
