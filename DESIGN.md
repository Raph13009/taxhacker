---
name: TaxHacker
description: Reverse-engineer a company's tax position. A bold, hard-edged tool for founders and CFOs.
colors:
  paper: "#fafaf7"
  ink: "#0a0a0a"
  card: "#ffffff"
  muted: "#efefea"
  muted-ink: "#55554f"
  grid: "#dcdcd5"
  canvas: "#f3f3ee"
  neutral: "#b9b9b0"
  acid: "#d4ff3a"
  ledger-green: "#138a3f"
  amber: "#c27400"
  signal-red: "#e8401f"
  risk-wash: "#fdebe6"
  risk-ink: "#8a2410"
typography:
  display:
    fontFamily: "Space Grotesk, system-ui, sans-serif"
    fontSize: "44px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Space Grotesk, system-ui, sans-serif"
    fontSize: "34px"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.04em"
  title:
    fontFamily: "Space Grotesk, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 700
    letterSpacing: "-0.03em"
  body:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  figure:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontWeight: 500
    letterSpacing: "-0.02em"
    fontFeature: "tnum"
  small:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "10.5px"
    fontWeight: 500
    letterSpacing: "0.06em"
  logo:
    fontFamily: "Space Grotesk, system-ui, sans-serif"
    fontWeight: 700
    letterSpacing: "-0.045em"
rounded:
  none: "0px"
  pill: "999px"
components:
  button-primary:
    backgroundColor: "{colors.acid}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    height: "32px"
  button-outline:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    height: "32px"
  button-outline-hover:
    backgroundColor: "{colors.muted}"
  toggle-on:
    backgroundColor: "{colors.acid}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
  badge-success:
    textColor: "{colors.ledger-green}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
  badge-warning:
    textColor: "{colors.amber}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
  badge-risk:
    textColor: "{colors.signal-red}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
  card:
    backgroundColor: "{colors.card}"
    rounded: "{rounded.none}"
  input:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    height: "32px"
  switch-on:
    backgroundColor: "{colors.acid}"
    rounded: "{rounded.pill}"
    width: "40px"
    height: "22px"
  nav-rail:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  nav-item-active:
    backgroundColor: "{colors.acid}"
    textColor: "{colors.ink}"
---

# Design System: TaxHacker

Source of truth in code:

- Tokens: [`src/app/globals.css`](src/app/globals.css) (CSS variables + Tailwind `@theme`).
- Components: [`src/components/ui`](src/components/ui) (shadcn/ui, restyled) and [`src/components/brand`](src/components/brand) (`Logo`, `PageHeader`, `KpiCard`, `StatusBadge`, `RiskBadge`).
- Chart colours: [`src/taxhacker/lib/palette.ts`](src/taxhacker/lib/palette.ts).
- Live reference: `/design-system`.
- Legacy views: `src/taxhacker/styles/identity-bridge.css` maps the old `th-*` classes onto the tokens. See [Working with the legacy views](#working-with-the-legacy-views).

## Overview

**Creative North Star: "The Marked-Up Ledger"**

A tax file someone went through with a black pen and a yellow highlighter. Paper-white surfaces, ink outlines, and one acid-yellow accent that says "act here" or "this is selected". Nothing is soft: corners are square, shadows are solid offsets, not blur.

The tool is dense and numeric. Figures and labels are set in a monospace so columns line up and amounts read as data. Titles are short, heavy and tight. Colour other than yellow carries meaning only: green is money kept, amber needs a decision, red is risk.

**Key characteristics:**

- Off-white paper, pure ink, acid yellow. No gradients, no tints for decoration.
- Square corners everywhere except switches.
- 1.5px ink outlines and hard offset shadows (3px small, 5px large).
- Space Grotesk titles, Inter body, JetBrains Mono for every figure and label.
- Status colour is semantic, never decorative.

## Colors

Two neutrals and one loud accent, plus three status colours that only ever mean something.

### Primary

- **Acid Yellow** (`#d4ff3a`, `--primary`): primary buttons, the active nav item, selected toggles, slider thumbs, the logo block, text selection. Always with ink text. Never used for text on paper (unreadable).

### Neutral

- **Ink** (`#0a0a0a`, `--foreground`): text, outlines, offset shadows, the nav rail background, the "on" thumb of a switch.
- **Paper** (`#fafaf7`, `--background`): page background.
- **Card White** (`#ffffff`, `--card`): cards, inputs, popovers.
- **Muted** (`#efefea`, `--muted`): hover fill, unselected switch track, muted badges.
- **Muted Ink** (`#55554f`, `--muted-foreground`): secondary text and labels. 7:1 on paper.
- **Grid** (`#dcdcd5`): chart gridlines, slider track.
- **Canvas** (`#f3f3ee`): background behind diagrams (React Flow, maps, Sankey).
- **Neutral** (`#b9b9b0`, `--chart-2`): costs and "before" values in charts.

### Status

- **Ledger Green** (`#138a3f`, `--success`): savings, money kept, "ready", "live".
- **Amber** (`#c27400`, `--warning`): needs evidence, not validated, demo, deferred.
- **Signal Red** (`#e8401f`, `--destructive`): risk, abuse, investigation, errors.
- **Risk Wash / Risk Ink** (`#fdebe6` / `#8a2410`): background and text of risk rows and the investigation panel, where red text on a red tint must stay readable.

### Named rules

**The Highlighter Rule.** Yellow marks the one thing to do or the one thing selected. If two yellow things sit side by side, separate them or demote one.

**The Meaning-Only Rule.** Green, amber and red are never decoration. A metric is ink unless its value is a saving (green) or a risk (red).

## Typography

**Display / titles:** Space Grotesk 700 (`--font-heading`).
**Body:** Inter (`--font-sans`).
**Figures and labels:** JetBrains Mono 500 (`--font-mono`).

**Character:** a geometric grotesk with attitude over a neutral workhorse, with a monospace for anything you might add up.

### Hierarchy

- **Display** (700, 44px, 1.0, −0.04em): hero titles such as the Lab.
- **Headline** (700, 34px, 1.05, −0.04em): page titles.
- **Title** (700, 17px, −0.03em): card and section titles.
- **Body** (400, 14px, 1.5): prose. Keep paragraphs under ~70ch.
- **Small** (400, 11.5–13px): hints under metrics, meta lines, small buttons (`size="sm"`, 0.8rem).
- **Figure** (`num` utility: mono 500, −0.02em, tabular numerals): every amount, rate and count.
- **Label** (`text-label` utility: mono 500, 10.5px, +0.06em, uppercase): metric labels, table headers.
- **Logo** (`font-logo`: Space Grotesk 700, −0.045em) on the yellow block. Locked; use `<Logo />`.

### Named rules

**The Column Rule.** If a reader might compare or add it, it is set in mono with tabular numerals.

**The Title-First Rule.** Nothing sits above a page title. Context ("simulated", "FY2025") goes in a small framed mono tag under it (`PageHeader tag="…"`).

## Layout

App shell: fixed black nav rail on the left, a sticky top bar with a 1.5px ink bottom border, content on paper. Below 1080px the rail becomes a drawer opened from a menu button, and the top bar shortens its labels.

Content uses 12–16px gaps between cards and 16–18px internal padding. Dense data tables and metric grids are expected; whitespace comes from consistent gaps, not big margins.

## Elevation & Depth

Depth is structural, not ambient: solid ink offset shadows, never blur.

### Shadow vocabulary

- **Hard** (`shadow-hard`, `5px 5px 0 0 var(--foreground)`): top-level cards, panels, dialogs.
- **Hard small** (`shadow-hard-sm`, `3px 3px 0 0 var(--foreground)`): primary buttons, selected toggles, menus, nested tiles on hover.
- **Pressed**: a primary button translates 2px right and down and drops its shadow on `:active`.

**The Stack-Once Rule.** Only the outermost surface gets the 5px shadow. Things inside a card get an outline and at most the 3px shadow.

## Shapes

`--radius` is `0`. Every component is square. The only round shapes are the switch track and thumb, which read as a physical toggle. Outlines are 1.5px ink; tone (good / warn / bad) is shown with a full outline in the status colour, never a coloured stripe on one side.

## Components

All components live in `src/components/ui` and already carry the identity. Import them instead of styling raw elements.

### Buttons (`Button`)

- **Primary** (`variant="default"`): yellow, ink text, 1.5px ink outline, 3px hard shadow; lighter yellow on hover; presses in on click. One per area.
- **Outline**: paper fill, ink outline, muted fill on hover. Secondary actions and navigation links (`asChild` around a `Link`).
- **Ghost / Link**: low-emphasis. Link is ink with a yellow underline.
- **Sizes:** default 32px tall; `sm` 28px for inline controls; `icon` for menu buttons.

### Toggles (`ToggleGroup`, `variant="outline"`)

Mode and scenario switchers. Unselected: outlined white. Selected: yellow, semibold, 3px shadow. For switchers that change the URL, use outline `Button`s with `aria-current="page"` and the same selected look.

### Badges (`Badge`, `StatusBadge`, `RiskBadge`)

Square, mono 11px. Variants: `success`, `warning`, `risk`, `muted` (tinted fill, coloured text), `outline` (ink outline, e.g. "Demo data"), `default` (yellow). Status badges are filled, risk badges are outlined so both can sit together.

### Cards (`Card`, `KpiCard`)

White, 1.5px ink outline, 5px hard shadow, square. `KpiCard` puts a mono uppercase label over a mono figure; figure tone follows the Meaning-Only rule.

### Inputs (`Input`, `Textarea`, `Select`)

White, ink outline, square, 32px tall. Focus shows a 2px ink outline with offset. Errors use `aria-invalid` (red outline) and a red helper line under the field.

### Switch and Slider

- **Switch:** 40×22 rounded track with ink outline; muted when off, yellow when on; white thumb turns ink when on.
- **Slider:** grey track, ink fill, square yellow thumb with ink outline. Give every slider an `aria-label`.

### Navigation

Black rail, paper text at 72% opacity, icons 16px. Hover adds a faint paper wash; the active item is yellow with ink text. The logo sits at the top with a muted mono tagline.

## Do's and Don'ts

### Do

- **Do** build new screens with `@/components/ui` and `@/components/brand`, and Tailwind utilities on top of the tokens (`bg-primary`, `text-muted-foreground`, `shadow-hard`, `num`, `text-label`).
- **Do** take chart colours from `PALETTE` in `src/taxhacker/lib/palette.ts`.
- **Do** put context under the title with `PageHeader tag`.
- **Do** keep motion between 150 and 250ms, ease-out.

### Don't

- **Don't** add new `th-*` classes or hard-coded hex colours in views.
- **Don't** round corners (except switches) or use blurred shadows.
- **Don't** put yellow text on paper, or use green/red for decoration.
- **Don't** put a kicker or eyebrow line above a page title.
- **Don't** mark tone with a coloured stripe on one side of a card; outline the whole card.

## Working with the legacy views

The original views (`src/taxhacker/views`) still use `th-*` classes from `taxhacker.css`. That file is wrapped in `@layer components` and otherwise untouched. `identity-bridge.css`, loaded after it and scoped to `.th-shell`, maps those classes to the tokens. Its first block is generated by `scripts/gen-identity-bridge.py`; rerun it if `taxhacker.css` gains new hard-coded colours or radii. When a view moves fully to shadcn components, delete its rules from the bridge.
