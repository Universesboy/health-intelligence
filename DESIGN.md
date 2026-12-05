---
version: alpha
name: Coachchalk
description: >-
  Design system for the Coachchalk family of coaching apps — Coachchalk 粉笔教练 (lessons, students, billing),
  Coach Health 健康助手 (recovery and health data) and Coachchalk Performance 粉笔表现 (athlete development).
  The look comes straight from the logo: a courtside chalkboard. Board green (#1e2a24) carries structure and
  primary actions, Chalk lime (#c8f169) is the mark drawn on the board, Paper (#f3f1e7) is the warm page it
  all sits on. Inter for reading, Space Grotesk for headings and numbers. Calm, precise, coach-to-coach:
  real data, no hype, nothing decorative that gets between a coach and the next action.

colors:
  # Brand trinity (from the logo)
  primary: "#1e2a24"            # Board
  primary-hover: "#2c3b33"
  primary-soft: "#eef6d8"       # active nav, selected rows
  primary-border: "#cfe3a0"
  accent: "#c8f169"             # Chalk — only on Board, or with Board text on top
  accent-hover: "#b8e553"
  on-primary: "#c8f169"         # text/icons on a Board surface
  on-accent: "#1e2a24"
  canvas: "#f3f1e7"             # Paper — page background
  # Neutrals
  surface: "#ffffff"
  surface-muted: "#efede3"
  surface-hover: "#f9f8f3"
  board-layer: "#2a3a31"        # stacked "paper" behind the Board hero
  border: "#e0ddd0"
  border-strong: "#cbc7b6"
  border-input: "#8a8d82"
  ink: "#1e2a24"
  ink-secondary: "#4b5650"
  ink-muted: "#5e6b64"
  ink-placeholder: "#687370"
  # Status
  success: "#1f7a4d"
  success-soft: "#e7f4ec"
  warning: "#9a5b00"
  warning-soft: "#fdf3e1"
  danger: "#b42318"
  danger-hover: "#95180f"
  danger-soft: "#fdecea"
  danger-border: "#f0bdb7"
  on-danger: "#ffffff"           # text on a danger button
  info: "#1d5fa8"
  info-soft: "#e8f1fb"
  focus: "#1d5fa8"
  # AI layer (shared rule, first shipped in Performance)
  ai: "#5b3fa8"
  ai-soft: "#efe9fb"
  # Coachchalk lesson types
  lesson-private: "#1f5c45"
  lesson-private-soft: "#e6f0eb"
  lesson-group: "#2f6fb0"
  lesson-group-soft: "#e7f0fa"
  lesson-class: "#6b4fa8"
  lesson-class-soft: "#f0ebf9"
  # Coach Health data series
  series-sleep: "#5560d6"
  series-activity: "#2f8f5b"
  series-load: "#b86e0b"
  series-body: "#2a73a8"
  series-recovery: "#0f8f7a"
  # Performance training dimensions
  series-technique: "#2a73a8"
  series-tactics: "#5560d6"
  series-footwork: "#0f8f7a"
  series-physical: "#b86e0b"
  series-mental: "#a3477a"
  # Dark theme (follows the phone's setting). Same roles, only the values that change; Chalk and the
  # Board hero keep their colours. Checked by scripts/check_design.py (text pairs >= 4.5:1).
  dark:
    canvas: "#121915"
    surface: "#1a231e"
    surface-muted: "#212b25"
    surface-hover: "#232e28"
    border: "#2f3b34"
    border-strong: "#45524b"
    border-input: "#7f8c85"
    ink: "#eceee4"
    ink-secondary: "#c4ccc5"
    ink-muted: "#a2ada6"
    ink-placeholder: "#8f9a93"
    primary: "#2b3c32"
    primary-hover: "#354a3e"
    primary-soft: "#26321c"
    primary-border: "#4b6127"
    on-danger: "#1a0f0d"
    success: "#5fc98e"
    success-soft: "#163021"
    warning: "#f2b45a"
    warning-soft: "#33260f"
    danger: "#ff8f85"
    danger-hover: "#ffb3ab"
    danger-soft: "#3b1b18"
    danger-border: "#6e2f29"
    info: "#82b8f2"
    info-soft: "#14273c"
    focus: "#82b8f2"
    ai: "#b9a2f2"
    ai-soft: "#2a2241"
    series-sleep: "#949bf2"
    series-activity: "#5fc98e"
    series-load: "#f2a94f"
    series-body: "#74b4e4"
    series-recovery: "#4fd2ba"

typography:
  display-lg:
    fontFamily: "Space Grotesk, Inter, PingFang SC, Noto Sans SC, sans-serif"
    fontSize: 34px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: -0.02em
  display-md:
    fontFamily: "Space Grotesk, Inter, PingFang SC, Noto Sans SC, sans-serif"
    fontSize: 26px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: -0.015em
  page-title:
    fontFamily: "Space Grotesk, Inter, PingFang SC, Noto Sans SC, sans-serif"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: -0.015em
  section-title:
    fontFamily: "Space Grotesk, Inter, PingFang SC, Noto Sans SC, sans-serif"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: -0.01em
  card-title:
    fontFamily: "Inter, PingFang SC, Noto Sans SC, sans-serif"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: -0.005em
  body:
    fontFamily: "Inter, PingFang SC, Hiragino Sans GB, Microsoft YaHei, Noto Sans SC, sans-serif"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.55
  body-sm:
    fontFamily: "Inter, PingFang SC, Noto Sans SC, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
  caption:
    fontFamily: "Inter, PingFang SC, Noto Sans SC, sans-serif"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "Inter, PingFang SC, Noto Sans SC, sans-serif"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: 0.04em
  button:
    fontFamily: "Inter, PingFang SC, Noto Sans SC, sans-serif"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1
  numeral-lg:
    fontFamily: "Space Grotesk, Inter, sans-serif"
    fontSize: 34px
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: -0.02em
    fontFeature: '"tnum" 1'
  numeral:
    fontFamily: "Space Grotesk, Inter, sans-serif"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: -0.02em
    fontFeature: '"tnum" 1'

rounded:
  sm: 6px
  md: 8px
  lg: 12px
  card: 16px
  xl: 18px
  full: 999px

spacing:
  "1": 4px
  "2": 8px
  "3": 12px
  "4": 16px
  "5": 20px
  "6": 24px
  "8": 32px
  control-h: 40px
  control-h-sm: 32px
  tap-target: 44px
  page-gutter-phone: 16px
  page-gutter-desktop: 32px
  section-gap: 28px
  section-gap-phone: 24px

motion:
  fast:
    duration: 120ms
    timingFunction: "cubic-bezier(.2, .7, .2, 1)"
  base:
    duration: 160ms
    timingFunction: "cubic-bezier(.2, .7, .2, 1)"
  settle:
    duration: 500ms
    timingFunction: "cubic-bezier(.2, .7, .2, 1)"

components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: 0 16px
    height: 40px
  button-primary-active:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.md}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: 0 16px
    height: 40px
  button-accent:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    height: 40px
  button-ghost:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink-secondary}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    height: 40px
  button-danger:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.danger}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    height: 40px
  button-ai:
    backgroundColor: "{colors.ai-soft}"
    textColor: "{colors.ai}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    height: 40px
  button-small:
    typography: "{typography.caption}"
    rounded: "{rounded.md}"
    padding: 0 12px
    height: 32px
  chip:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    padding: 0 12px
    height: 32px
  chip-selected:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.accent}"
    rounded: "{rounded.full}"
  text-input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: 0 12px
    height: 40px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: 16px 20px
  card-flat:
    backgroundColor: "{colors.surface-hover}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: 16px 20px
  board-hero:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.display-md}"
    rounded: "{rounded.xl}"
    padding: 26px 28px
  status-plate:
    backgroundColor: "{colors.board-layer}"
    textColor: "{colors.on-primary}"
    typography: "{typography.numeral}"
    rounded: "{rounded.lg}"
  pill-neutral:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.ink-secondary}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: 2px 9px
  pill-brand:
    backgroundColor: "{colors.primary-soft}"
    textColor: "{colors.primary}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
  pill-success:
    backgroundColor: "{colors.success-soft}"
    textColor: "{colors.success}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
  pill-warning:
    backgroundColor: "{colors.warning-soft}"
    textColor: "{colors.warning}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
  pill-danger:
    backgroundColor: "{colors.danger-soft}"
    textColor: "{colors.danger}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
  pill-info:
    backgroundColor: "{colors.info-soft}"
    textColor: "{colors.info}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
  pill-ai:
    backgroundColor: "{colors.ai-soft}"
    textColor: "{colors.ai}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
  sidebar-nav-item:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-secondary}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.md}"
    padding: 8px 10px
    height: 40px
  sidebar-nav-item-active:
    backgroundColor: "{colors.primary-soft}"
    textColor: "{colors.primary}"
    rounded: "{rounded.md}"
  bottom-nav:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.label}"
    height: 64px
  brand-mark:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.primary}"
    rounded: "{rounded.md}"
    size: 32px
  metric-tile:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.numeral-lg}"
    rounded: "{rounded.card}"
    padding: 16px 20px
---

# Coachchalk Design System

> One file every agent reads before it draws a pixel for Coachchalk, Coach Health or Coachchalk Performance.
> Token values are copied from the live code (see **Sources**), not invented. If this file and the code disagree,
> the code wins for today and the disagreement goes into **Known Gaps** until it is resolved.

## Overview

Coachchalk looks like the whiteboard on the side of a badminton court. A coach counts lessons there in chalk tally
marks — four strokes and a cross stroke — and that is the logo: a Chalk-lime tile with Board-green strokes. The
whole interface extends that one image. **Board** (`{colors.primary}` #1e2a24, a deep green-black) is structure and
decision: primary buttons, the active nav item, the one dark "board" hero on a page. **Chalk**
(`{colors.accent}` #c8f169) is what gets written on the board: the brand mark, a highlighted number, a selected
chip's text. **Paper** (`{colors.canvas}` #f3f1e7) is the warm off-white page everything rests on. White cards sit
on Paper with a hairline border.

The personality is a good head coach's clipboard: calm, exact, a little athletic, never loud. It serves a coach who
opens the app between lessons on a phone, so the first job of every page is the next action, and the second is
trustworthy data. Decoration has to earn its place by explaining something.

**The family.** Three apps share tokens, not components (different stacks: React/vinext, Hono server HTML, React SPA
on a Worker). Each app has the same trinity, type, spacing and nav pattern, plus one app-specific layer:

| App | Mark (Chalk tile, Board strokes) | App layer |
|---|---|---|
| Coachchalk 粉笔教练 — lessons, students, billing | Five-bar tally: four strokes + cross stroke | Lesson-type colours (private / group / class) |
| Coach Health 健康助手 — recovery, health data | "羽球之心": shuttlecock whose cork is a heart | Data series (sleep, activity, load, body, recovery), 28-day baseline band |
| Coachchalk Performance 粉笔表现 — athlete development | Two tally strokes + rising shuttle arc with a dot | AI colour, five training-dimension series, isometric status plates |

A new app in the family gets: the same trinity, a mark that is a Chalk tile with a Board-stroke glyph built from the
tally idea, and at most one app layer of its own. It does not get a new brand colour.

**Key characteristics**
- Paper canvas, white cards, one Board surface per page. Contrast comes from Board vs Paper, not from colour variety.
- Chalk is a highlight, used sparingly and only on Board or under Board text.
- Two typefaces with fixed roles: Space Grotesk speaks headings and numbers, Inter does all reading.
- Status colour is always paired with words. Colour alone never carries meaning.
- AI output is visibly different (purple) until a coach confirms it.
- Missing data looks missing (empty slot, dashed outline, 未记录), never like a zero.

## Colors

### Brand trinity

| Token | Hex | Role | Never |
|---|---|---|---|
| `{colors.primary}` Board | #1e2a24 | Primary button fill, active nav text, Board hero, body text (`{colors.ink}` is the same value) | Large background areas outside the one hero |
| `{colors.accent}` Chalk | #c8f169 | Brand-mark tile, text/icons on Board, `button-accent` fill with Board text, focus highlight on Board | Text, borders or icons on Paper or white (1.14:1 / 1.29:1 — invisible) |
| `{colors.canvas}` Paper | #f3f1e7 | Page background, top bar backdrop (82% opacity + blur) | Card fill (cards are white) |

`{colors.primary-soft}` #eef6d8 and `{colors.primary-border}` #cfe3a0 are Chalk diluted into Paper; use them for the
active nav row, selected list rows and brand pills. That is how Chalk shows up on light surfaces.

### Neutrals and text
Text is Board-tinted, never pure black: `{colors.ink}` #1e2a24 for body, `{colors.ink-secondary}` #4b5650,
`{colors.ink-muted}` #5e6b64 for captions, `{colors.ink-placeholder}` #687370. Borders: `{colors.border}` #e0ddd0
(card hairline), `{colors.border-strong}` #cbc7b6 (secondary button, hovered card), `{colors.border-input}` #8a8d82
(form controls, meets the 3:1 non-text contrast rule).

### Status
success #1f7a4d · warning #9a5b00 · danger #b42318 · info #1d5fa8, each with a `-soft` tint for pills and banners.
`{colors.focus}` #1d5fa8 is the 2px focus ring everywhere.

### AI
`{colors.ai}` #5b3fa8 on `{colors.ai-soft}` #efe9fb marks anything an AI produced that a coach has not confirmed:
suggestions, drafted plans, parsed commands, AI buttons, the unread-suggestion counter. After the coach confirms, the
content takes normal colours. Purple is reserved for this meaning in all three apps.

### App layers
- Coachchalk lesson types: private #1f5c45, group #2f6fb0, class #6b4fa8 (each with `-soft`).
- Coach Health series: sleep #5560d6, activity #2f8f5b, load #b86e0b, body #2a73a8, recovery #0f8f7a.
- Performance dimensions: technique #2a73a8, tactics #5560d6, footwork #0f8f7a, physical #b86e0b, mental #a3477a.

Series colours are for chart marks, legend swatches and pill text on their `-soft` tint. Several fall below 4.5:1 on
white (load 3.98, recovery/footwork 4.02), so they are not used for running text.

### Dark theme
`colors.dark.*` holds the values that change when the phone is set to dark (`prefers-color-scheme: dark`); the app
follows the system, with no separate switch. Paper becomes a near-black Board green (`{colors.dark.canvas}` #121915),
cards `{colors.dark.surface}` #1a231e set apart by their hairline border rather than shadow, text is Paper-tinted
(`{colors.dark.ink}` #eceee4, never pure white). Chalk and the Board hero keep their colours; the hero gets a
`{colors.dark.border-strong}` hairline so it still reads as the page's one dark card. Status, AI and series colours are
lifted so every text pair is at least 4.5:1 on canvas, surface and surface-muted, and on its own `-soft` tint.
Where light uses Board as a text or line colour on a light surface (active nav, brand pills, chart target and mean
lines, selected chips), dark uses Chalk `{colors.accent}` instead, and the primary button gets a
`{colors.dark.primary-border}` hairline. Danger buttons put `{colors.dark.on-danger}` text on the lighter danger fill. Translucent bars (top bar, sidebar,
phone nav) use the dark surface, a little more opaque than in light (about .8–.9) so text behind them stays quiet.
Text on Chalk and the checked-choice fill stay Board #1e2a24 in both themes. Set `color-scheme: light dark` and the `theme-color` meta for
both schemes, so form controls, scrollbars and the iOS status bar follow. The web manifest has no per-scheme colours, so
its `theme_color` / `background_color` stay Paper. Adopted first in Coach Health
(2026-12-05); Coachchalk and Performance follow in their own PRs.

### Measured contrast (WCAG 2.x)

| Foreground on background | Ratio | Allowed use |
|---|---|---|
| Chalk on Board | 11.50 | Any text |
| Board on Paper | 13.14 | Any text |
| Board on primary-soft | 13.32 | Any text |
| ink-secondary on Paper | 6.75 | Any text |
| ink-muted on Paper / white | 4.93 / 5.58 | Body and captions |
| ai on ai-soft | 6.51 | Any text |
| white on ai | 7.72 | Counter badge |
| success / warning / danger / info on their soft | 4.70 / 4.93 / 5.75 / 5.66 | Pills, banners |
| border-input on white | 3.38 | Control outlines only (≥3:1) |
| Chalk on Paper / white | 1.14 / 1.29 | **Never** — decoration behind Board text only |

## Typography

- **Space Grotesk** 600 with slight negative tracking: page titles, section titles, the Board hero headline, and every
  number a coach reads at a glance (`.num`, metric tiles, plates). Numbers always use tabular figures.
- **Inter**: everything else — body, labels, buttons, inputs, table cells.
- Chinese falls back to PingFang SC → Hiragino Sans GB → Microsoft YaHei → Noto Sans SC. Never set a Latin display
  face on a Chinese-only string expecting it to change; the fallback renders it.
- Use the role, not a raw size:

| Role | Token | Desktop | Phone ≤760px |
|---|---|---|---|
| Page title | `{typography.page-title}` | 24px | 18px in the top bar, two lines max |
| Section | `{typography.section-title}` | 18px | 18px |
| Card title | `{typography.card-title}` | 16px | 16px |
| Body | `{typography.body}` | 15px | 15px |
| Caption / hint | `{typography.caption}` | 13px | 13px |
| Label / pill | `{typography.label}` | 12px | 12px |

Weights are 400 and 600 only (700 for the wordmark in the brand lock-up). Emphasis comes from Space Grotesk or size
before weight. Grey helper text is one short sentence; a page gets at most one intro paragraph, 68ch max.

## Layout

- 4px grid: `{spacing.1}` 4 … `{spacing.8}` 32.
- Desktop: fixed left sidebar (≈232–240px) with brand lock-up, nav, app switcher; content column max ≈1160–1280px,
  32px side padding; sticky top bar with Paper at 82% + blur.
- Phone (≤760px): sidebar becomes a 5-item bottom nav (64px), page gutter 16px, no horizontal page scroll — wide
  tables scroll inside their own wrapper.
- Rhythm: 28px between sections (24px phone), 12px between stacked cards, card padding 16px 20px (14px 16px phone).
- Home priority: what needs the coach today → key metrics → updates → setup checklist (finished items hidden).
- Tap targets on phone: 44px for icon buttons, rows, nav items, back arrow; 36px for small buttons and chips.

## Elevation & Depth

Depth is quiet, like paper on a desk. Cards are separated by space and a 1px `{colors.border}` hairline with a soft
shadow (`0 1px 2px rgba(23,32,28,.04), 0 6px 16px -12px rgba(23,32,28,.14)`). Hovering a linked card changes its
border to `{colors.border-strong}`; it does not lift.

The single heavy surface is the **Board hero**: Board fill, `--shadow-board`, two thinner `{colors.board-layer}`
sheets peeking out below like stacked boards, and at most a 1.2° `rotateX` that settles flat. Status plates on it are
stacked with CSS 3D transforms. Use CSS 3D only; no WebGL/three.js for decoration (≈150KB for one ornament hurts
phones).

## Shapes

Radius ladder: 6 (small controls) · 8 (buttons, inputs, nav items, brand-mark tile) · 12 (plates, inner panels) ·
16 (cards; 14 on phone) · 18 (Board hero) · full (pills, chips). Strokes and icons: Lucide-style 24px grid, 2px stroke,
round caps — the same round-capped stroke as the chalk tally in the logo. Icons are inline SVG; no icon fonts.

## Motion

120ms for colour/press feedback, 160ms for small transitions, one 500ms settle for the Board hero. Easing
`cubic-bezier(.2,.7,.2,1)`. Press = 1px translateY. Nothing loops or animates continuously. Everything turns off
under `prefers-reduced-motion`.

## Voice & Content Strategy

- Coach-to-coach, Chinese first, short. Say what happened and what to do next: "3 位学员课包不足 2 次" beats
  "Low balance alert".
- Numbers carry their source in one line ("近 7 天 / 近 4 周周均").
- Missing values are words: 未记录 / 无计划 / 数据不足 — never 0 or "—" alone.
- Times are shown in the coach's own time zone (America/Vancouver), never as UTC. Store UTC; format at the edge.
- A daily focus or recommendation starts with a verb and says what to do today ("今天示范以口述为主"), then why in
  one line with its numbers. A finding without an action belongs on a detail page, not in the hero.
- Every chart has a text summary (figcaption or aria-label) saying the same thing in words.
- Percentages only over what is due (future items this week are not misses).
- AI copy states it is a suggestion and names the confirm step: "AI 建议 · 确认后才会写入".
- Product names: Coachchalk / 粉笔教练, Coach Health / 健康助手, Coachchalk Performance / 粉笔表现. Never "CoachOS"
  in UI (legacy internal name).

## Components

Defined in YAML above; behaviour notes:

- **Buttons**: one `button-primary` (Board fill, Chalk text) per view region. `button-secondary` white with
  `{colors.border-strong}` outline. `button-accent` (Chalk fill, Board text) only for a celebratory or "start" moment on
  a Board surface. `button-ai` for any action that asks AI. Disabled = 50% opacity. Heights 40 / 32 / 26 (dense tables).
- **Chips**: filters. Selected chip = Board fill with Chalk text — the logo in miniature.
- **Pills**: a state the coach acts on. If every row shares a label, show it once above the list; pills sit
  right-aligned at row end.
- **Brand mark**: 32px Chalk tile, 8px radius, Board strokes, small inner highlight. Lock-up = mark + wordmark
  (Space Grotesk 700 16px) + muted subtitle.
- **Board hero**: the page's single dark card — headline, key status plates, legend. Plate colours: green on track,
  amber watch, red needs action, grey not enough data, always with text beside.
- **Metric tile**: label (caption) → number (`numeral-lg`) → one-line source/delta. Empty = 未记录, not 0.
- **Charts**: server or inline SVG with real values; missing day = gap; personal baseline as a grey band
  (median ± 1.4826×MAD, 28 days); series colours from the app layer. Phones have no hover, so a mark's value is
  never only in a hover title: tapping or dragging across a chart shows the nearest day's date and value in a readout
  line under it, and arrow keys do the same when the chart has focus.
- **Empty states**: one dashed 44px row for an empty day; a full empty state only when the whole page is empty, with
  one primary action.
- **Forms**: 40px inputs, `{colors.border-input}` outline, labels above, errors in danger with text. Copy never
  promises a save the UI does not do: if it says "点一下就保存", the tap saves. Every save answers with a visible
  confirmation (inline "已保存" or a toast) in the place the coach is looking.
- **Deltas** (a value against the coach's own baseline): colour follows whether the change is good for the goal, not
  its size: success = better, warning = worse, neutral = no direction (e.g. teaching minutes) or within the baseline
  band. Always with an arrow and the baseline value in words.

## Do's and Don'ts

**Do**
- Reference tokens (`var(--color-brand)`, `{colors.primary}`); never paste a raw hex into a component.
- Keep exactly one Board surface per page and one primary button per region.
- Put Chalk on Board. On light surfaces use `primary-soft` / `primary-border` instead.
- Use Space Grotesk tabular numbers for anything a coach compares.
- Check every page at 375px and 1280px.
- Pair status colour with a word; give every chart a sentence.

**Don't**
- Don't add a new brand colour, gradient brand, or second accent. No neon, glow, particles, glassmorphism panels,
  game-style UI, or continuously running animation.
- Don't put Chalk text, borders or icons on Paper or white.
- Don't use purple for anything except unconfirmed AI output.
- Don't draw missing data as zero, or fake data in a production view.
- Don't use pure black (#000) text or pure white page backgrounds.
- Don't use emoji as icons, or icon fonts.
- Don't let a series colour carry running text below 4.5:1.

## Responsive Behavior

Breakpoint 760px. Above: sidebar + content column. Below: bottom nav (5 items), page title moves into the top bar at
18px, the Board hero drops decorative 3D plates and shows status as one compact legend row (the first screen
must show today's focus and the primary input), grids collapse to one column, tables scroll inside `.table-wrap`,
cards use 14px radius and 14px 16px padding. No horizontal page scroll at 375px, ever.

Phone stability (touch screens and ≤1023px):
- Text fields (input, select, textarea) are at least 16px. iPhone Safari zooms the page into a smaller field and
  leaves it zoomed, so the fixed bottom nav floats mid-screen and the page swims. Never fix this with
  `maximum-scale` or `user-scalable=no` (blocks pinch zoom). Guarded by `tests/mobile-stability.test.mjs`.
- Nothing the coach must tap may stay under the bottom nav: `html` carries `scroll-padding-bottom` of the nav
  height + safe area, and a card that appears with a confirm button (assistant preview) scrolls its buttons above
  the nav.
- While the on-screen keyboard is up, the bottom nav steps aside (`html[data-keyboard]`) and returns when it closes.

## Agent Prompt Guide

**Before generating**: read this file's YAML and the target repo's `:root` block (`app/globals.css`,
`src/web/html.ts` or `web/src/styles.css`). Reuse existing classes/components before writing new CSS.

**Prompt template** (copy and fill):

```
Build <page/component> for <Coachchalk | Coach Health | Coachchalk Performance>, following DESIGN.md.
Purpose for the coach: <the one action or decision this page serves>.
Data: <real source / API>; show missing values as 未记录, never 0.
Use: Paper canvas, white cards, <one Board hero? yes/no>, one primary button (Board + Chalk text),
Space Grotesk for headings and numbers, Inter for text, tokens only (no raw hex).
App layer: <lesson-type colours | health series | AI purple + training dimensions>.
Done when: looks right at 375px and 1280px, contrast ≥4.5:1 for text, every colour is a defined token,
every chart has a text summary, and it passes the Review Checklist below. Attach screenshots at both widths.
```

**Self-check after generating** (the agent answers each before saying it's done): Is there any Chalk on a light
surface? Any raw hex? More than one Board surface or primary button per region? Any purple that isn't AI? Any zero
standing in for missing data? Any number not in Space Grotesk tabular? Anything wider than 375px?

## Iteration Guide

The same file lives at the root of all three repos (AI-Coach-OS, health-intelligence, athlete-performance).
The AI-Coach-OS copy is canonical: change it there first, then copy it byte-for-byte to the other two.

This file improves through use. The rule: **change DESIGN.md first, then code** — a review finding that only gets
fixed in code will be re-broken by the next generated page.

### Review Checklist (run on every UI PR and every AI-generated page)
1. Tokens only: `grep` the diff for `#[0-9a-f]{3,6}` outside `:root`; every `var(--color-*)` used is defined (an
   undefined variable silently fell back and broke five pages in Performance's pass 2).
2. 375px: no horizontal scroll, tap targets 44/36px, page title ≤2 lines.
3. 1280px: one Board surface, one primary per region, section rhythm 28px.
4. Contrast: text ≥4.5:1, control outlines ≥3:1; no Chalk on light.
5. Data truth: missing ≠ 0, source line on numbers, chart text summary, AI content in purple until confirmed.
6. Brand feel (score 1–5): "Does this look like it was drawn on the same board as the logo?" Anything ≤3 needs a
   one-line reason in the feedback log.

### Feedback loop
1. **Capture**: when a page fails the checklist or Colin says "不像我们的", add a line to **Feedback Log** (date, app,
   page, what was off, screenshot link).
2. **Classify**: token wrong/missing → edit YAML; rule unclear → edit the relevant section; agent ignored a clear
   rule → strengthen the Agent Prompt Guide self-check; same issue ≥2 times → promote it to an automated check
   (lint rule, test, or CI grep), which beats any sentence in this file.
3. **Change**: edit DESIGN.md, bump `Revision`, add a Changelog entry, run
   `npx @google/design.md lint DESIGN.md` (0 errors; offline fallback `python3 scripts/check_design.py DESIGN.md`) and `npx @google/design.md diff <old> DESIGN.md` (no new
   warnings), then sync the three `:root` blocks in the same PR set.
4. **Prune**: every 10 entries in the Feedback Log, review: merge duplicate rules, delete rules no page has broken in
   three months. A shorter file is followed more reliably.

### Working on one thing at a time
Refer to a single component key (`{components.board-hero}`) when asking an agent for a change. Variants are new keys
(`-active`, `-selected`), not prose. Hover is documented in prose only; YAML carries default and active states.

## Known Gaps

Drift between the three repos, found while compiling this file. Suggested target in **bold**; until a PR unifies
them, follow the repo you are in.

1. Card radius: Coachchalk 12px (`--radius-lg`) · Performance 16px · Coach Health 18px → **16px cards, 18px Board
   hero**.
2. Card shadow: Coachchalk `--shadow-xs` · Performance quiet `--shadow-card` · Coach Health stronger `--shadow-card`
   → **Performance's quiet version**.
3. Motion duration: Coachchalk 120ms · Performance/Health 160ms → **120ms feedback, 160ms transitions** (as above).
4. Shell sizes: sidebar 240 vs 232px, content max 1280 vs 1160px → **pick one in the next shared-token PR**.
5. Coachchalk mark: `BrandMark.tsx` draws four strokes + cross (five-bar tally), `public/favicon.svg` draws three
   strokes + cross → **favicon should match the five-bar mark**.
6. Coach Health mark: its DESIGN_SYSTEM.md table says "three strokes + pulse", but `src/web/brand.ts` ships
   "羽球之心" (shuttlecock + heart) → **update the doc to the shipped logo, or confirm which is final**.
7. Type-role tokens (`--fs-page` … `--fs-caption`) exist only in Performance → **add to the other two**.
8. AI purple exists only in Performance; Coachchalk's assistant has no reserved AI colour yet → **adopt `--color-ai`**.
9. `--text-3xl` (34px) exists only in Performance; Coachchalk uses `--color-class` #6b4fa8, close to AI purple
   #5b3fa8 → **watch for confusion if both appear on one page**.
10. Dark theme defined in `colors.dark.*` (rev 3, see Colors › Dark theme). Coach Health uses it; Coachchalk and
    Performance are still light-only.
11. Tokens are hand-copied into three `:root` blocks. Long-term fix: generate `tokens.css` from this file with
    `npx @google/design.md export --format css-tailwind DESIGN.md` and import it in each repo.

## Sources

- Coachchalk: `AI-Coach-OS/app/globals.css`, `app/ui/BrandMark.tsx`, `lib/brand.ts`, `public/favicon.svg`
- Coach Health: `health-intelligence/docs/DESIGN_SYSTEM.md`, `src/web/html.ts`, `src/web/brand.ts`
- Coachchalk Performance: `athlete-performance/docs/DESIGN_SYSTEM.md`, `web/src/styles.css`, `web/src/brand.ts`
- Format: Google DESIGN.md spec (github.com/google-labs-code/design.md, alpha) and VoltAgent/awesome-design-md samples.

## Changelog

Revision 1 — 2026-12-02. First family-level DESIGN.md compiled from the three repos. No token values changed.

Revision 3 — 2026-12-05. Voice: local time zone, verb-first daily focus. Components: honest save copy with visible
confirmation; delta colour by direction; charts readable by tap and keyboard. Responsive: phone Board hero without
decorative plates. Colors: dark theme `colors.dark.*` following the system setting (light token values unchanged).

Revision 2 — 2026-12-03. Responsive Behavior: phone stability rules (16px text fields, nothing under the bottom nav,
nav steps aside for the keyboard). No token values changed.

## Feedback Log

| Date | App | Page | What was off | Fix (section / rev) |
|---|---|---|---|---|
| 2026-12-03 | Coachchalk | Today › assistant preview (iPhone PWA) | Confirm button hidden under the bottom nav; 15px textarea made iOS zoom the page, nav stuck mid-screen, page swam | Responsive Behavior › Phone stability / rev 2 |
| 2026-12-03 | Coachchalk | Club court receipt page (/api/public/court) | Plain page off-brand (black button, no mark, no dark mode), Chinese and English mixed in one line ("1 片 court"), back-to-back times answered line by line | Shared public-page shell (lib/public-page.ts) used by every outside-facing page; page follows the request's language. No rule change: Components › Buttons and Voice already cover it |
| 2026-12-05 | Coach Health | Whole app at night (iPhone, dark system setting) | Light-only pages glare during bedtime check-in and sleep review; Colin chose "follow the phone" on 2026-12-05 | Colors › Dark theme, `colors.dark.*` / rev 3 |
| 2026-12-05 | Coach Health | Trends charts (iPhone) | Day values lived only in SVG `<title>` hover text, which iOS never shows; no way to read one day's number on the phone. Review: rest days (0 load) must be readable too, and pinch zoom must keep working over a chart | Components › Charts / rev 3 |
| 2026-12-05 | Coach Health | Today (iPhone 14 Pro, 393×852) | 3D status plates took ~350pt, check-in on screen 2–3; focus items were observations ("步数低于平常") not actions; "点一下就保存" needed a second tap and showed no confirmation; times shown in UTC; better sleep and fewer lessons coloured as warnings; chips/small buttons 32px | Voice / Components › Forms, Deltas / Responsive / rev 3 |
