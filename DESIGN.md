---
name: Bisa
description: A local-first agentic IDE whose one colour means "this waits on you".
colors:
  accent: "oklch(0.52 0.17 240)"
  accent-ink: "oklch(0.46 0.16 240)"
  accent-soft: "oklch(0.94 0.035 240)"
  accent-contrast: "oklch(1 0 0)"
  harbor-amber: "oklch(0.54 0.16 58)"
  orchard-blossom: "oklch(0.54 0.18 350)"
  dune-indigo: "oklch(0.52 0.19 265)"
  suede-cobalt: "oklch(0.5 0.17 250)"
  overlay-violet: "oklch(0.53 0.21 295)"
  overlay-teal: "oklch(0.52 0.11 190)"
  overlay-rose: "oklch(0.53 0.19 12)"
  bg: "oklch(0.965 0.006 235 / 0.92)"
  surface: "oklch(0.995 0.003 235 / 0.72)"
  surface-2: "oklch(0.865 0.012 235 / 0.92)"
  border: "oklch(0.55 0.02 235 / 0.28)"
  text: "oklch(0.22 0.015 235)"
  text-dim: "oklch(0.42 0.02 235)"
  selected: "color-mix(in oklch, oklch(0.22 0.015 235) 9%, transparent)"
  hairline: "color-mix(in oklch, oklch(0.55 0.02 235 / 0.28) 65%, transparent)"
  overlay: "oklch(0.2 0.02 235 / 0.35)"
  warn: "oklch(0.47 0.13 90)"
  warn-soft: "oklch(0.95 0.045 90)"
  danger: "oklch(0.49 0.2 22)"
  danger-soft: "oklch(0.955 0.045 22)"
  ok: "oklch(0.45 0.13 155)"
  ok-soft: "oklch(0.95 0.04 155)"
  step-event: "oklch(0.5 0.07 197)"
  step-gateway: "oklch(0.5 0.07 307)"
  step-loop: "oklch(0.5 0.07 122)"
  step-task: "oklch(0.5 0.02 255)"
typography:
  title:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "18px"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "-0.025em"
  dialog-title:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.5
    letterSpacing: "-0.025em"
  body:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  row:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.45
  bar-title:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  heading-group:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.5
  prose-h1:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "22px"
    fontWeight: 600
    lineHeight: 1.3
  prose-h2:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "18px"
    fontWeight: 600
    lineHeight: 1.3
  prose-h3:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.3
  prose-body:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.625
  label:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1.4
  meta:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.4
  badge:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "11px"
    fontWeight: 500
    lineHeight: 1.35
  mono:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.4
    fontFeature: "\"tnum\""
rounded:
  sm: "4px"
  control: "12px"
  card: "16px"
  pill: "9999px"
spacing:
  grid: "4px"
  row-sm: "28px"
  row: "36px"
  row-lg: "44px"
  chrome: "40px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-contrast}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "32px"
  button-default:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "32px"
  button-default-hover:
    backgroundColor: "{colors.surface-2}"
  button-default-active:
    backgroundColor: "{colors.selected}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.text-dim}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "32px"
  button-ghost-hover:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.text}"
  button-danger:
    backgroundColor: "transparent"
    textColor: "{colors.danger}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "32px"
  button-danger-hover:
    backgroundColor: "{colors.danger-soft}"
  button-sm:
    typography: "{typography.row}"
    padding: "0 8px"
    height: "28px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.row}"
    rounded: "{rounded.control}"
    padding: "6px 10px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.card}"
    padding: "12px"
  chip-neutral:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.text-dim}"
    typography: "{typography.meta}"
    rounded: "{rounded.pill}"
    padding: "0 8px"
    height: "20px"
  chip-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.text-dim}"
    typography: "{typography.meta}"
    rounded: "{rounded.pill}"
    padding: "0 8px"
    height: "20px"
  wait-badge:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.accent-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 8px 0 6px"
    height: "20px"
  count-badge:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-contrast}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 4px"
    height: "16px"
  nav-row:
    backgroundColor: "transparent"
    textColor: "{colors.text-dim}"
    typography: "{typography.row}"
    rounded: "{rounded.control}"
    padding: "0 8px"
    height: "{spacing.row}"
  nav-row-active:
    backgroundColor: "{colors.selected}"
    textColor: "{colors.text}"
  menu-item:
    textColor: "{colors.text}"
    typography: "{typography.row}"
    rounded: "{rounded.sm}"
    padding: "6px 10px"
  menu-item-highlighted:
    backgroundColor: "{colors.selected}"
  tooltip:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.meta}"
    rounded: "{rounded.control}"
    padding: "4px 8px"
  dialog:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.card}"
    padding: "16px 20px"
---

# Design System: Bisa

## Overview

**Creative North Star: "One Light On The Desk"**

Bisa is an Operate surface: a window a developer sits in for hours, running several coding harnesses beside terminals, an editor and an embedded browser. The system is built so that exactly one thing in the window glows, and that thing is whatever waits on the person. Everything else (the place you stand, the tab you are on, the chosen option, the identity of an agent) is drawn in neutrals that lean toward the family's hue. The accent is a summons, never decoration.

The visual world is a role contract, not a stylesheet (`desktop/src/theme/tokens.css`). Components ask for `surface`, `text-dim` or `danger-soft`, and whichever of the five families is mounted answers. Glass is the default and owns bare `:root`: cool translucent panes frosted over the desktop behind the window. Harbor, Orchard and Dune are opaque siblings that differ by the hue of their neutrals; Suede is the matte family with no drop shadows. Six orthogonal dials compose on `<html>`: theme, accent, density, UI font, mono font and type scale. Every family is held to a contrast promise and the role contract by tests (`theme/themes.test.mjs`, `theme/roles.test.mjs`).

Density is calm rather than packed: a 14px body, 12px as the reading floor, a 4px grid, three structural row heights that the Compact setting moves, sentence-case labels and open empty states. Motion is short, flat and skippable, and reduced motion is honoured at the token, so a component written next year inherits it.

**Key Characteristics:**
- One accent per family, spent only on what asks for the person's attention.
- Neutral "you are here": selection, active tabs and pressed toggles use the derived `selected` wash, never the accent.
- Five families, light and dark each, swapped as data on the same role names.
- Elevation is two theme-owned roles (`shadow-raised`, `shadow-floating`); components never name a shadow of their own.
- System UI font stack by default; Inter or Atkinson Hyperlegible and JetBrains Mono or IBM Plex Mono as bundled, offline dials.
- Doors, not prose: empty states are open (no box) and carry their next action.
- A workflow scans by family: each step kind's glyph wears a quiet tinted-neutral ink beside the shape that already tells it apart.
- A run's canvas is a live map: one moving accent flow toward where the run stands, a breathing ring on running work, a twice-called ring on a step waiting on you.

## Colors

A neutral field tinted by each family's hue, one saturated accent per family, and a status ramp (warn, danger, ok) that stays in the same hues across families so a board of states reads as one system. The frontmatter carries the default family, Glass light; the other families answer the same roles.

**The Status Words Rule.** A status ink is drawn as a word — a chip's label, an added line of a patch, a modified file's name — so `warn`, `ok` and `danger` each hold 4.5:1 on the page, a card, a pressed step (`surface-2`, which is every hovered row and inset group) and their own wash, in every family, both sides, a glass family over white and over black (`theme/statusInk.test.mjs`). The light sides therefore sit near the lightness of `accent-ink`, not of a fill. A caution said in a whole sentence still keeps its words in `text` and gives the warn colour to its glyph (the kit's warn `Note`).

### Primary
- **Glass Clear Blue** (`accent`, hue 240): the summons. Primary button fills, needs-you and waiting counts, the "waiting on you" badge's dot, an "on" Switch and a checked Checkbox, live/working dots, focus rings, the caret and drag-and-drop targets. Glass dark answers `oklch(0.75 0.13 240)`.
- **Accent Ink** (`accent-ink`): the accent at text contrast, for accent-coloured words (the wait badge's label, links in running prose via `.prose-i a` and `.link-url`). `accent` alone is a fill, border or dot colour, never body text.
- **Accent Wash** (`accent-soft`): the ground of a summons: `WaitBadge`, `Chip tone="accent"` (running work), banners that ask the person to act now (Inbox's decision banner, the publish gate, `NeedsAction`, `AskCard`, `StepActions`, the proposed-plan landing, People's join requests, the editor's "Changed on disk" bar and the designer's save conflict), and drop zones at 30 to 60%. Find matches are not on it: they wear the warn wash.
- **Accent Contrast** (`accent-contrast`): text on an accent fill, and also on a `danger` fill; the two fills sit at the same lightness in every family by construction, so one role covers both.
- **Per-family accents:** Harbor Amber (hue 58), Orchard Blossom (hue 350), Dune Twilight Indigo (hue 265), Suede Cobalt (hue 250), each with its own dark-side values in `theme/themes/*.css`.
- **Accent overlays** (`theme/accents.css`): Violet (295), Teal (190) and Rose (12) replace only the four accent roles, with a light set and a dark set chosen by `data-scheme` (or `prefers-color-scheme` before any script runs). "Amber" in the picker means removing the overlay and using the family's own accent.

### Neutral
- **Frosted Page** (`bg`) and **Frosted Pane** (`surface`): Glass's ground and the panes laid over it, both translucent (alpha 0.92 and 0.72 light; 0.97 and 0.7 dark). Opaque families answer solid values (Harbor light `bg` 0.975, `surface` 0.995; dark 0.20 and 0.235).
- **Pressed Step** (`surface-2`): hover and pressed grounds, inset groups (`bg-surface-2/50` to `/70`), neutral chips, the segmented control's track, code blocks.
- **Edge** (`border`): the outer edge of a pane, card, control or popover.
- **Hairline** (derived, `border` at 65%): dividers inside a surface, such as between rows, under a dialog header, above its footer, under a tab strip.
- **Selected** (derived, `text` at 9%): where you are. The current sidebar row, the pressed toggle, the chosen option, a highlighted menu row, the keyboard cursor row, the active `IconRail` item. It leans with the family's text hue and needs no contrast promise because no word is drawn in it.
- **Ink** (`text`) and **Secondary Ink** (`text-dim`): body and meta. `text-dim` stays above 4.5:1 in every family on its own surfaces.
- **Scrim** (`overlay`): behind dialogs, with a 1px backdrop blur.

### Status
- **Warn** (hue 85 to 90): a condition you should know about, not one that blocks you. Used sparingly; never the summons.
- **Danger** (hue 22 to 25): destructive actions and failures; arrives as `danger-soft` behind `danger` text, or as the solid confirm in a destructive dialog.
- **OK** (hue 155): accepted, done, finished.

### Step-family inks (`theme/tokens.css`, `views/_workflow/familyInk.ts`)
Four quiet inks name what kind of step a glyph stands for: **Steel Cyan** (`step-event`, hue 197, what happens), **Dusty Mauve** (`step-gateway`, hue 307, what routes), **Sage** (`step-loop`, hue 122, what repeats) and **Slate** (`step-task`, hue 255 at near-zero chroma, what works; most steps are tasks, so structure is what the eye finds first). They are shared by every family: light values sit in `@theme`; the dark side answers `oklch(0.78 0.065 …)` (slate `0.78 0.02 255`) in plain blocks keyed on `data-scheme`, or `prefers-color-scheme` before any script runs. An accent overlay that lands near an ink moves the ink, never the accent: teal moves the event ink to hue 222, violet moves the gateway ink to 328, on both sides.

They are worn through `familyInk` / `familyFrame` / `familyColor` only: the kind glyph on canvas nodes, the palette, the inspector header, library thumbnails (SVG `color`), the current-step pill, a run's step rows and plan proposals. An event's ring and a gateway's diamond, the small marks that frame the glyph, take the ink's edge at 45% over a 10% wash. Goal step chips keep the state colour, not the family ink — and a chip's state is never hue alone: a failed step wears the danger glyph (a corner badge where the disc has room), a step called off or passed over is a hollow dashed disc, one that waits on the person takes the accent, and each chip is named in words, *name: kind, state*. The current step's ring is `text` at 70%, 3:1 against the card in every family.

### Families (`desktop/src/theme/themes/*.css`)

| Family | Neutral hue | Accent | Opacity | Radii control / card | Raised | Floating |
|---|---|---|---|---|---|---|
| Glass (default, owns `:root`) | 235 cool | Clear blue 240 | translucent, frosted 18px blur, saturate 1.35 light / 1.2 dark | 12 / 16 | inner 1px light line + whisper shadow | inner light line over a soft deep drop |
| Harbor | 240 cool grey | Amber 58 | opaque | 10 / 14 | Tailwind's sm pair | Tailwind's lg pair |
| Orchard | 150 green-grey | Blossom 350 | opaque | 10 / 14 | Tailwind's sm pair | Tailwind's lg pair |
| Dune | 60 to 70 warm sand | Indigo 265 | opaque | 10 / 14 | Tailwind's sm pair | Tailwind's lg pair |
| Suede | 60 to 68 taupe, matte | Cobalt 250 | opaque; light `bg` 0.935 (paper), dark `bg` 0.245 | 12 / 16 | `none` | wide, soft, low-alpha bloom in the neutral's hue |

With no `data-theme` and a dark OS, the `prefers-color-scheme` block answers Glass dark before any script runs.

### Named Rules
**The One Summons Rule.** The accent means your attention. It appears on primary buttons, waiting-on-you badges and the needs-you count, "new" markers, an "on" Switch and a checked Checkbox (a decided state the person set), live/working dots and running states (a run canvas's live flow and step rings included), banners that ask for a decision now, focus rings and the caret, drag-and-drop target feedback and links in running prose. Nothing else wears it. A find's matches are not a summons but a place you looked: they wear the warn role's wash — a quarter, the current match at half and underlined — in a rendering (`::highlight(bisa-find)`, `styles.css`) and in the terminal (`findDecorations`, `terminal/xtermTheme.mjs`) alike. Unread is news, not a summons: unread counts are neutral, and Inbox's source-tab counts are `quiet`. The sides of a conflict are neutral and told apart by glyph; tag names are neutral. A meter's share measures and summons nobody: `ui/Meter.tsx` has no accent tone — `quiet` by default, a status colour where a limit is a state. Inside an editor's text the colour is the language's: a keyword, a type and a tag wear the accent's inks (`ui/editorTheme.mjs`) as every editor colours them, and none is a summons, because code is not the interface speaking.

**The Neutral Here Rule.** The place you stand is not asking for anything. Selection, active tabs, pressed toggles, chosen options and identity chips use `selected`, `text`, or neutral tones; active indicator bars and tab underlines are drawn in `text` (at 70% on rails).

**The Waiting-On-You Rule.** "Waiting on you" is unified on the accent: the goal strip's holder tones are `you` = accent and `agents` = text (`views/_goals/goalStripModel.mjs`); Inbox and Pulse map the activity `wait` tone to accent ink; the NeedsAction, AskCard, YourMoveBand and StepActions treatments are accent-tinted. Warn stays for genuine caution.

**The Quiet Kind Rule.** A step's kind is never a summons or a state. Its ink is a tinted neutral (chroma at most 0.08, against the 0.12 and more of every accent and status), keeps at least 30° from the three status hues and from every family's accent and chosen overlay, and holds 3:1 against a card on its side. It goes on the glyph only, never on a card's ground, edge or text, and always beside the shape (ring, diamond, plain card) that already tells the families apart. `theme/stepInks.test.mjs` holds all of it.

**The Brand Ink Rule.** A connector's mark is the one place a colour that is not ours is drawn. A glyph wears its brand's colour exactly as the brand gives it, on the glyph alone — never as a wash, an edge, a chip or a tint on words — and only where it can be seen: `connectorMarkModel.inkFor` holds it to 1.6:1 against every ground of its side (the page, a card and a raised card of every family, Glass over a white and over a black wallpaper) and gives it up for `text` where it falls short — a near-black on a dark side, a pale yellow on a light one. A brand's colour is never shifted to pass: it is the brand's, or it is not used. The floor is the floor of *can be seen*, under the 3:1 a step family's ink holds, because that ink is ours to set and this one is not; which brands give up their colour on each side is written out in `ui/connectorMarkModel.test.mjs`, so a theme edit or a new brand that moves the line is looked at. A brand's colour says *which platform* — never a state, never a summons: where colour means state (a goal's step chips, the current-step pill) the kind's glyph stays, in the state's colour.

**The Words Stay Solid Rule.** On Glass, `bg`, `surface`, `surface-2` and `border` carry alpha; text, the accent and status colours never do, and every contrast bar is measured over the composite on both white and black — mixed as a webview paints it, on the encoded sRGB values and not in linear light (`theme/contrast.mjs`), so the bar is held against the colour that is drawn. A band that stays put while words scroll under it lays two sheets of its own role — a thread's sticky day divider is `bg` over `bg` (`ui/DayDivider.tsx`), the Your-move band `surface` over `bg` — so the words never ghost through its rule; two sheets reach the sheet floor on every family (`theme/themes.test.mjs`), and a band is never a pane, since a frost on every divider in a long thread would stack a blur per day. A state is said the same way: what is off, kept or put away steps its words to `text-dim` at full strength and may fade its marks — a bar, a chip, an icon — never the words (a kept usage report: `harnessUsageModel.usageInk`); and a status colour is laid on whole wherever it is drawn — the role's soft wash under the plain edge for a box, the solid colour for a small mark's edge — held for every source of the app by `scenarios/cautions.test.mjs`. The fade of a disabled control is the control's own (Buttons, Inputs).

## Typography

**Body Font:** the system UI stack (`ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, …`), with Inter Variable (cv11, ss01; no root numeral setting, so `.tnum` always wins) or Atkinson Hyperlegible as opt-in dials.
**Mono Font:** the system mono stack (`ui-monospace, SFMono-Regular, Menlo, Consolas`), with JetBrains Mono Variable or IBM Plex Mono as opt-in dials.

**Character:** a tool's type: the face the person's OS already tuned, set small and steady, with hierarchy carried by weight and ink rather than size jumps. The bundled faces ship in the app and load on demand (`theme/fonts.css`, `shell/theme.ts`); there is no display face.

Every size is a multiple of `--type-rem` (`1rem × --type-scale`), so the text-size setting moves type and the row heights together, and composes with webview zoom. Each step carries its own line height (`theme/tokens.css`).

### Hierarchy
- **Bar title** (600, 16px `text-base`, tight leading, tracking-tight): the top bar's screen name, the page's only `h1` (`ui/PageHeader.tsx`, `level="h1"`).
- **Title** (600, 18px `text-lg`, tight leading, tracking-tight): the thing a detail is about (a goal, a team, a run) via `PageHeader`. Its words keep a 16rem floor: in a narrow pane the header's actions drop to a row of their own under the title, at the same far edge, rather than squeeze it.
- **Dialog title** (600, 16px `text-base`, tracking-tight): dialog and alert headers.
- **Content heading** (600, 14px `text-sm`, 1.5, full `text`): the one heading tier inside content: `Section` titles (`ui/Card.tsx`) and the h2/h3 of views, in order with no level skipped (a Settings panel's groups are `h3`, under its title).
- **Panel title** (600, 16px `text-base`): a Settings panel's own name — the `h2` under the screen's bar title (`views/Settings.tsx`).
- **Body** (400, 14px `text-sm`, 1.5): the document default on `body`; empty-state titles at 600.
- **Document** (400, 14px `text-sm`, `leading-relaxed`): rendered Markdown (`ui/Markdown.tsx`); its headings are 22 / 18 / 16 at 600 and 1.3 (`.prose-i`). A fold that reads smaller (`ThinkingBlock`) passes 13px through `StreamedMarkdown`'s `textClass`.
- **Row** (400, 13px `text-xs`, 1.45): dense rows, sidebar rows, menu rows, inputs, tabs, empty-state hints.
- **Label** (600, 12px `text-2xs`, 1.4, `text-dim`): group and section labels in panes and lists (`SectionHeader`), field labels at 500.
- **Meta** (400, 12px `text-2xs`, `text-dim`): counts, timestamps, hints and explanatory paragraphs (`leading-relaxed`, `max-w-measure`). By far the most used step in the build.
- **Badge** (500, 11px `text-3xs`, 1.35): badges, glyph labels and the status bar's stat labels. Never running text.

### Named Rules
**The Sentence Case Rule.** Labels and headings are sentence case with no `uppercase` and no wide tracking; lowercase data (a kind, a tag, a step family) gets `capitalize`. A chip that stands alone at the head of its row (the goal holder chip, `views/_goals/HolderBadge.tsx`) capitalises only its first letter (`first-letter:uppercase`), while the model keeps the word as it reads mid-sentence. No eyebrows or kickers above headings, and no section numbers.

**The Twelve Floor Rule.** 12px (`text-2xs`) is the floor for anything a person reads; 11px is reserved for badges and glyph labels.

**The Measure Rule.** Running text is held to `max-w-measure` (`--container-measure: 36em`, about 70 characters of the face at any scale step), never Tailwind's `max-w-prose` (65ch ran past 85 characters). Every `h1` to `h3` wraps balanced and every `p` wraps pretty (`styles.css`); in a document, paragraphs, list items and quotes hold the measure while tables and code keep their width.

**The Tabular Rule.** Timestamps, counters, ids and code use tabular numerals (`.tnum`, `time`, `code`).

## Layout

The shell is a fixed frame: a frosted sidebar on the left (`shell/Sidebar.tsx`, gutter `px-2`), a top bar of `chrome` height (40px; 36px compact) holding the screen title and a 256px search door, a content column, optional right panes with a 40px `IconRail`, and a footer status bar of the same `chrome` height. Panes are marked `data-pane` so a glass family frosts them.

Spacing sits on Tailwind's 4px grid: tight inside a group (`gap-1` to `gap-2`), clearly more between groups (`gap-5` to `gap-8`). Gutters are `px-6` on index screens, `px-4` on panes, inspectors and page headers, `px-2` to `px-3` in rails and trees; dialogs use 20px sides.

**The Window Is The Frame Rule** (`styles.css`, `App.tsx`). The window never scrolls: the top bar and the footer stay where they are, and each screen owns the region that does. `html` and `body` clip; `main` and the side pane's slot are positioned, so anything absolutely placed inside a screen — a screen-reader-only line included — is anchored to, and clipped by, its own region; a scroll box that holds such a line is `relative`. A screen fills the region it is given by flex (`min-h-0 flex-1` in a flex column), never by the window's height, and a thread's host is a flex column so the thread scrolls itself. Guarded by `scenarios/windowFrame.test.mjs`.

**The One Band Rule** (`ui/ScreenBar.tsx`). Every index screen (Inbox, Agents, Teams, Workflows, Goals, Pulse, Channels, Messages) opens with the same band under the chrome: at least 44px tall, on the `px-6` gutter, one hairline under it, never scrolling with the list. Its view switch is a `Tabs` with `bare`, standing the band's height so the underline lands on the band's hairline (one line, never a strip's short line plus the band's); a tab's own inset is given back so its word starts on the gutter. Then what narrows the list (search, filters), wrapping among themselves on a narrow screen. At the right edge: the count, quiet tools (re-read, the Browser door), then the screen's one primary create action, always last. It is the screen's only primary: an empty list under the band keeps its doors as default buttons (Workflows' *Browse templates*, Messages' *New message*), never a second accent. A band that wraps keeps its tabs on its base (their underline still on the hairline) and its count and primary on its first line. Tags sit at the head of the list under the band (`TagFilterBar`, `mb-3` to `mb-4`), right above what they narrow. A screen that is empty or still reading returns its empty state or skeleton without the band.

Components respond to their container, not the viewport: Agents and Teams' list-detail splits at `@2xl`, Settings › Appearance tiles at `@xl` / `@2xl`, the workflow inspector's forms at `@xs` / `@sm` / `@lg` under the Inspector's `@container` root, a goal's step rows show their holder and time columns only from `@md` of the step list (`StepRow`; narrower, the name keeps the row), and every dialog body is an `@container` (`ui/dialogLayout.mjs`), so a form reads the same in a dialog, a pane or a full screen. The Inbox list takes `clamp(16rem, 38%, 22rem)` of its screen. Card grids add columns from their own room, never the window's: the workflow library and the template gallery are `repeat(auto-fill, minmax(13.75rem, 1fr))` (`libraryLayout.mjs`), three columns beside a 1024px window's sidebar, four at 1440, six at 1920. Lists of rows fill the body's width, left on the gutter, never a centred column; a goal's progress list caps at `max-w-4xl` on the page's edge so a step's state stays near its name. Placeholders are open empty states, not boxed panels.

**A detail beside its list stays in view.** On Agents and Teams the detail column is sticky beside the roster (`@2xl`), with a scroll of its own when it is the taller: the roster ran past two screens while the detail fit in a third of one, and opening the eleventh agent scrolled its detail out of sight. Stacked under a narrow roster it scrolls with the page.

**Room for the work.** Side columns give way before the work does. The Details pane (`shell/auxPaneModel.mjs`) takes up to seven tenths of the room but never leaves the screen beside it under `SCREEN_MIN_WIDTH` (420px): on a 1024px window the default pane gave a goal's page 364px and its steps lost their names. The workflow designer shares its row the way the Project IDE does (`ideColumnsModel.fitColumns`): past the canvas's least, the right column narrows to its own least, then the Steps palette folds to its glyphs (`Palette` `compact`: each kind's name moves into its tooltip and accessible name, the groups parted by hairlines). Both are drawn widths of the moment; the widths a person stored are never touched. A header row that cannot fit its tools at a column's narrowest wraps and keeps its door on the right (`ml-auto`; the right panel's Git header), and a line of names truncates to an ellipsis (a channel's roster and topic); neither runs past its edge.

Three structural heights carry every list, and density moves only these (`theme/density.css`): `row-sm` 28px (trees, graphs), `row` 36px (dense lists and every sidebar row; 32px compact), `row-lg` 44px (Inbox rows; 38px compact). Pulse rows sit on `row`. Padding and gaps do not shrink in Compact, so dense rows stay legible.

**Dock clearance.** The notes and draw docks float over content at a placement the person chose and are never moved. Their paint keeps off the chrome at the top and off the footer at the bottom (`dockModel`'s `top` and `bottom` keep-outs; the stored placement is never rewritten), and the Notes and Draw panels end above the docks' row (`PANEL_ABOVE_DOCKS`: the footer, 8px, a dock, 8px), so a dock covers neither a footer switch nor a panel's corner at any text size. Each dock publishes its painted box (`ui/dockClearance.ts`); the content column stamps `--dock-clear-bottom` and `data-dock-clear` only while a dock is in its lower half, and `styles.css` adds that much room after every `[data-scroll-keep]` scroll region and `[data-dock-room]` virtual list, with an 8px gap. Sideways strips (`.overflow-x-auto`) are left alone; a bottom-pinned composer reads `useDockOverlap` to keep its right-end controls reachable.

**First places.** What floats starts where nothing stands on anything else, and nothing moves once a person has placed it. The notes dock, the drawings dock and the pet share one row from the bottom-right corner, 12px apart (`ui/firstPlacesModel.mjs`, read by the three stores). Addon windows nobody placed stand side by side from their own corner, clear of that row at the bottom right (`addonWindowModel.firstPlaces`, `BOTTOM_RIGHT_CLEARANCE`); when a corner's row is full the next starts a row further in — above a bottom corner's, below a top corner's, clear of the tallest window of the row before — and only a viewport with no room for another row steps a window in from the corner by a bar's height, so each keeps its bar in reach. Under about 1100px of window the Notes and Draw panels open narrower (`shell/floatingPanelModel.mjs`: 420 and 540 in place of 560 and 720); a width a person dragged is theirs.

**Settings** (`views/Settings.tsx`): one content width, `max-w-3xl`, for every panel, so moving between panels never moves the column. Registry settings are rows in one Card split by hairlines (`views/_settings/RegistryPanel.tsx`), each key's own spelling behind a copy glyph whose tooltip is the key. Explicit-save forms end in the shared `SaveFooter` (`views/_settings/SaveFooter.tsx`): right-aligned under a hairline, "Unsaved changes" beside Discard and Save while the form holds edits, and leaving the panel with unsaved edits asks first (`unsavedModel.mjs`). Rows that write as you go show a quiet `SavedNote` ("Saved", `text-dim`, `role="status"`, gone after 2s); typed settings keep a draft and commit it on blur, Enter or unmount, never per keystroke (`settingDraftModel.mjs`). The rail keeps its scroll place, and arriving at a panel by its route reveals the current row when that place hides it (the kept place yielding first).

**Status bar** (`shell/StatusBar.tsx`): the footer is an `@container`, and its read-outs are glyphs with values, never words: the terminals, harnesses, ports and browser-tab counts draw a glyph and a number, and the network draws its glyph and a dot in its tone (danger down, ok up, quiet before the first read) with the word *VPN* only while a tunnel is up (`networkStatModel.barWord`). Each trigger's name and tooltip say what it counts. Every stat opens from a real button trigger (toggles carry `aria-pressed`), with no button nested inside another; a row in a count's list that cannot open says why the kit's way (a Tooltip on a focusable wrapper and words for a screen reader), never in a `title`. Toasts sit above the footer (`ui/Toast.tsx` offsets by the `chrome` height).

**Project IDE columns** (`views/_workbench/ideColumnsModel.mjs`): the rail and the right panel keep the widths the person set while the centre keeps 360px; past that the right panel gives way first, to its least, then the rail to its, and then the rail folds — for as long as the window is that narrow, never in the stored widths or switches. A folded rail's toggle reads shut, and asking for it (the button or `⌘B`) makes its room by shutting the right panel: the last ask wins. The centre's landing shrinks with its column and its path ends in an ellipsis. What never resizes — the occupant rail's 40px and one 4px resize handle per open side column (`fixedWidth`) — is in the budget the columns share, so the row is never wider than the window and the occupant rail's right edge never falls off it.

**Element defaults sit in the base layer** (`styles.css`): `h1`–`h3` balance and `p` wraps pretty under `@layer base`, because `text-wrap` sets the longhand `white-space: nowrap` does and an unlayered element rule would outrank every layered utility — a `truncate` paragraph would wrap.

**Footer usage** (`shell/UsageStat.tsx`, `shell/HarnessUsageLine.tsx`) is capped at `max-w-[60vw]`; on a narrow line the reset note is what gives way (it truncates first) so every meter stays readable.

### Known limits (decisions, not rules)
- **Canvas zoom:** the workflow canvas opens with `fitView` (`ui/FlowCanvas.tsx`), so on a tall graph the whole flow fits and node glyphs, inks and rings draw small until the person zooms. A fit never magnifies: a short flow is drawn at its own size (at most 1×), not stretched to the canvas.
- **Workflow thumbnails** (`views/_workflow/thumbnailModel.mjs`, `WorkflowThumbnail.tsx`) draw the designer's own layout at canvas coordinates and fit it into the card with `preserveAspectRatio="xMidYMid meet"`. There is no fixed thumbnail scale: library thumbnails are small, a tall or wide workflow draws smaller still, and the stroke compensates from the scale the card's box fits the picture at (`max(1.5, 1.25 / fitted)`), so a line is never thinner than about a pixel and a tall flow reads as its shape.
- **Atkinson Hyperlegible** ships only 400 and 700, so medium (500) and semibold (600) fall back to the nearest weight; closing it needs a new font dependency.
- **Font-load reflow:** choosing a bundled, non-system face loads it on demand, and text reflows once when it arrives.

## Elevation & Depth

A hybrid, owned per family. Depth is first tonal (`bg` under `surface`, `surface-2` for pressed and inset), then two shadow roles that Tailwind's `shadow-sm`, `shadow-lg` and `shadow-xl` resolve to, so a component asks for "raised" or "floating" and never names a shadow. On Glass, a third layer is the material itself: panes blur what is behind them.

### Shadow Vocabulary
- **Raised** (`--shadow-raised`, via `shadow-sm`): primary and default buttons, cards, the pressed segment. Glass: `inset 0 1px 0 0 oklch(1 0 0 / 0.55), 0 1px 2px 0 oklch(0.2 0.02 235 / 0.06)`; Harbor, Orchard, Dune: `0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)`; Suede: `none`.
- **Floating** (`--shadow-floating`, via `shadow-lg` / `shadow-xl`): menus, popovers, tooltips, dialogs. Glass: `inset 0 1px 0 0 oklch(1 0 0 / 0.6), 0 12px 32px -8px oklch(0.2 0.02 235 / 0.28), 0 2px 6px -2px oklch(0.2 0.02 235 / 0.1)`; opaque families: `0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)`; Suede: `0 16px 40px -12px oklch(0.27 0.014 60 / 0.22)`.
- **Material** (`--material-blur`, `--material-saturate`): Glass `blur(18px) saturate(1.35)` light, `saturate(1.2)` dark, applied only to `[data-pane]` elements and the page's ground (`theme/material.css`); opaque families answer `0px` and `1` and never match the rule. The ground frosts on a layer under the content (`body::before`, laid in `styles.css`), never on `body` itself: an element with a backdrop-filter is the Backdrop Root of everything inside it (drafts.csswg.org/filter-effects-2), so a frosted `body` would leave every dialog, menu and pane nothing to frost, and the page's words would read through them (`theme/themes.test.mjs` holds it).

### Named Rules
**The Two Shadows Rule.** Raised or floating, from the family; nothing else. Interaction-specific lifts (the Board card in flight, the tree's nest ring) live as named classes in `styles.css`, not in components, and are built from the two roles: the card in flight is the family's floating shadow with the accent's one-pixel edge (`.board-card-lift`), never a literal shadow.

**The Panes Frost Rule.** Only panes frost. A dialog over a right panel stacks two blurs, which is the most there is; a surface read for minutes (the notes overlay) lays its own near-opaque ground. Code and terminals stay solid. A pane hidden in place frosts nothing: WebKit paints a hidden element's backdrop while anything inside it is visible, so a pane kept mounted and hidden — the terminal layer over the centre — drops its backdrop with its visibility (`shell/centerSlotModel.mjs`, `slotStyle`; `theme/material.css`).

**The Live Page Rule.** A browser tab is a native view that paints over every DOM element, so the app decides what may stand over it. A *surface* — a dialog, a menu, a popover, the palette, a maximized Notes or Draw panel — makes the page step aside while it is open (`ui/openSurfaces.ts`). A *floating overlay* — the Notes and Draw panels while floating, their docks, the pet, an addon window — never does: it says its painted box (`shell/browserClear.ts`), and the browser layer cuts a hole for it (`browser.rs`, `BisaBrowserLayer`: a Core Animation mask for what shows, `hitTest:` for what is clicked), so the overlay shows and takes its own clicks while the page stays full size and live around it. Never freeze a page into a picture or shrink it to make room for an overlay. Off macOS the layer cannot cut yet; an addon window still hides by intersection there.

## Shapes

Soft, consistent corners from two theme-owned radii: `radius-control` for buttons, inputs, rows, menus, popovers and tooltips, and `radius-card` for cards, dialogs and tiles (Glass and Suede 12 / 16; Harbor, Orchard, Dune 10 / 14). Small 4px corners (`rounded`) are for menu-item highlights inset from the panel's edge, checkboxes and the focus ring; pills (`rounded-full`) for chips, badges, tags and dots. Pixel radii (`rounded-[Npx]`) are forbidden by a test. Borders are 1px; a dashed border means "absent" or "add here" (an unbound agent slot, a missing artifact, a drop zone, a placeholder chip), never a frame for content.

## Components

### Buttons
Decisive and ranked: the split is consequence, not looks (`ui/Button.tsx`).
- **Shape:** the control radius, 1px border; `md` 32px tall with 12px sides, `sm` 28px with 8px, `icon` 28px square.
- **Primary:** accent fill, accent-contrast text, raised. Hover lowers opacity to 90%, press to 80%.
- **Default:** surface with the edge border, raised; hover `surface-2`, press `selected`.
- **Ghost:** transparent, `text-dim`; hover `surface-2` with full ink. For actions inside a row.
- **Pressed toggle:** a default or ghost button that carries `aria-pressed` stays on `selected` (a ghost with full ink) while it is on, so a call site names the state and the kit draws it.
- **Danger:** transparent outline with danger text, `danger-soft` on hover. A destructive confirmation fills its one button solid danger (`SOLID_DANGER`).
- **States:** a press darkens the ground and never moves the button; disabled is 45% opacity with no pointer events. All transitions use `.anim` (colour, border, opacity, transform at `motion-fast`).
- **Disabled with a reason** (`disabledReason`): the reason rides a focusable wrapper with a Tooltip and sr-only words beside the button, so pointer, keyboard and screen reader all learn why. The wrapper stands whenever the prop is passed (the Tooltip goes `active` only while disabled), so a button that disables under the keyboard is never remounted.
- **Destructive confirmations:** what cannot be taken back asks first in a danger `ConfirmDialog`: stopping a run (`views/_workflow/StopRunDialog.tsx`), Undo all (its title names the file count), discarding a goal's workflow drawing that differs from the stored one (`draftChanged`), rotating a hook secret, retracting a message, deleting a conversation (the ask names it and counts the messages that go with it). A destructive dialog the kit's `ConfirmDialog` cannot draw — retiring a goal or a workflow with a choice that destroys (`RetireDialog`), deleting a branch (`DeleteBranchDialog`), deleting a library ref — fills its one confirm the same solid danger (`SOLID_DANGER`, exported by the kit); the outline `danger` variant is for the row verb that opens such a dialog, a deny, and an act that can be undone.
- **Delete from a list row:** a record you would otherwise have to open to delete (a note, a drawing) wears a trash on its row: a 24px ghost glyph at the row's right edge, `text-dim` at rest and `danger` on `danger-soft` under the pointer, shown on hover or focus (`.row-actions`). It is the row button's sibling in a `group relative` wrapper, never nested inside it, its name says which record (*Delete "Roadmap"*), the row reserves its width so text never runs under it, and it asks in the same danger `ConfirmDialog` as the open record's Delete (`notes/NoteOverlay.tsx`, `draw/DrawOverlay.tsx`).

- **A confirmation names its object:** *Delete connector*, *Forget account*, *Remove relay*, *Leave workspace* — never the bare verb, which is the row's word. **One fill a region:** an empty list's door is its empty state's alone (the toolbar's twin waits until there is a row), and where two ways lead in, the fill is the one most people take (a connector from the Library; a code host's CLI sign-in over a pasted token).

**The Irreversible Asks Rule.** What cannot be taken back is asked first, in a danger `ConfirmDialog` with one solid danger confirm that names what will go. What can be undone, or an untouched draft, goes at once. The question is never opened for an act the desktop already knows will be refused: the verb stands disabled with its reason instead (a connector that still holds accounts, `deleteHeldBy`). An answer to an ask — approving or declining a gate — is not asked a second time: the ask is the question. An act that replaces what a person typed keeps the way back, and so asks nothing: a note's *Take theirs* leaves the typed text behind *Restore my version*.

### Chips and badges
- **Neutral chip** (default tone): a borderless pill in `surface-2/70` with `text-dim` words, 20px tall, 12px medium. A row of tags reads as words, not buttons.
- **Quiet chip:** outlined in `border`, transparent. The state that has not happened yet (pending, skipped, cancelled).
- **Status chips:** `accent` for running, claimed or in-progress work; `warn` for waiting-at-a-condition and review; `danger` for failed, rejected or blocked; `ok` for done and accepted. Each carries a glyph from `ui/icons` as well as colour. A step that is still *pending* is no chip at all, only dim words (`StepStateChip`) — and so is one *cancelled* or *skipped*: each is the absence of work, and a column of bordered chips for steps that never ran buried the one that had moved or failed. A wait that is the person's (`yours`) is the accent chip *waiting on you* (The Waiting-On-You Rule); `warn` stays for a wait on the world.
- **Tag filters** (`TagFilterBar`): the six most-used tags, then *N more* to unfold the rest (*Show less* folds them back) once two or more would hide; a tag that is on always shows. Fourteen tags in a row were a wall to read past before the first card.
- **Avatars** (`ui/avatarModel.mjs`): an identicon's ground is OKLCH lightness 0.52 at chroma 0.13 in ten hues (never violet), so its white initials read at 4.5:1 or better in every hue; the test measures each one.
- **A chip is a word or two, never a sentence.** A chip does not wrap (`whitespace-nowrap`), so a reason set in one runs out of its card. A state that needs saying why is a chip of at most three words in its tone, with the tone's glyph, and the sentence beside it as a 12px line wrapping at the measure (`views/_settings/ReadyLine.tsx`: the Decision-Making Agent's and the classifier's readiness).
- **A chip that is a picture** (`views/_studio/CapturePreview.tsx`): a device's capture wears its picture where another context chip wears a glyph — a fixed 16px box with the small radius, a hairline edge and `surface-2` behind it (a light screen on a light chip is a picture, not a hole), the screen's top showing — and its name is the door: it underlines on hover and opens a popover with the picture whole (at most 28rem or 60% of the window tall), the marked rectangle outlined 2px in the accent, the note in 12px `text` over where in 11px `text-dim`. The device glyph stands in while the thumbnail is made and where the machine does not hold the bytes, and then the popover says so in words: never a broken image. A tray line that names the capture is the same door.
- **A fact about a row is not news.** *Installed* in the Library is the quiet chip with a check, and a Guard rule's verdict — *runs*, *refused*, *asks you*, *classifier first* — a neutral chip with its glyph (never a cross: on a chip a cross reads as *remove*). `ok` is kept for an outcome that just arrived or a health that was checked; a column of green chips was the loudest thing in a list whose act is Install.
- **Wait badge:** the one badge that always catches the eye: accent wash, accent-ink 12px semibold label, a 6px accent dot as its mark.
- **Count badge:** accent (or danger) fill with accent-contrast numerals for what needs the person; `neutral` (edge-bordered `surface-2`, `text-dim`) for unread; `quiet` for counts that are facts, not calls (Inbox's source tabs). Dots for "that", numbers for "how many"; the working dot pings only under `motion-safe`.

### Cards / Containers
- **Corner Style:** the card radius.
- **Background:** `surface` on the page's `bg`.
- **Shadow Strategy:** raised (see Elevation).
- **Border:** 1px `border`; clickable cards brighten the border toward `text-dim/30` and move to `surface-2` on hover. A clickable card is one `<button>` and contains no other buttons.
- **Internal Padding:** 12px.
- **Nesting:** never a bordered card inside a bordered card; inner groups are `surface-2/50` with the control radius, or rows split by hairlines.
- **The open card** (`Card selected`; the Agents and Teams rosters): the `selected` ground and a `text/50` edge — The Neutral Here Rule on a card, never the accent — with `aria-current` on the card's own button, so the mark is not an edge's shade alone.
- **Section:** a heading at 14px semibold full ink (the content-heading tier) over its content, with an optional right-hand action; an `h2`, or an `h3` (`level={3}`, same look) under a page whose own name is the `h2` — an agent's and a team's page.

### Inputs / Fields
- **Style:** native controls with one class (`CONTROL`): surface ground, 1px edge, control radius, 6px by 10px padding, 13px text, `text-dim` placeholder; hover nudges the border toward `text-dim/40`.
- **Focus:** the border turns accent and nothing else; no ring, no halo (`styles.css` removes the keyboard outline on fields). Grouped controls with a glyph (`.control-group`) turn the outer box's border accent.
- **Slider** (`ui/Slider.tsx`): keyboard focus is the app's ring on the thumb. The thumb's own 2px edge goes clear and two solid pixels of accent stand outside it, so the gap shows whatever ground the slider is on. Never a halo of a part of the accent.
- **Read-only** (a form that is read, not edited — the workflow inspector while a goal runs the workflow; `ui/ReadOnlyScope.tsx`): a text value is `readonly`, not disabled — full `text` ink on `surface-2`, default cursor, in the tab order, selectable, no placeholder — and a list of words is plain chips (`ui/ReadWords.tsx`). Selects, switches, checkboxes and buttons in that form are disabled as below. Why the form is read-only is said once: by its note at the top of the pane, and not there where the screen's own band already says it (the designer while a goal runs the workflow; `inspectorModel`, `saidAbove`).
- **Disabled:** 60% opacity, not-allowed cursor. Field labels are 12px medium `text-dim` above the control; hints 12px below, set to the measure however wide the control is.
- **Error:** `Field`'s `error` is the reason a value was refused or put back, in 12px `danger` text under the control with `role="alert"`; the wrapped control gets `aria-invalid` and the error in its `aria-describedby`. Said where the value was typed, never only in a tooltip.
- **Hints sit outside the label:** for Field, Checkbox and Switch the hint is a sibling of the `<label>`, tied to the control by `aria-describedby`, so it describes the control rather than naming it.
- **Labelled** (`ui/Labelled.tsx`): the same caption-over-content shape built from a `<div>`, for a label over a group of controls — a list of rules, cases, options or boundary events, a source picked beside its value. Never wrap a group of controls or a copy button in `Field`. Its `error` is the group's refusal, in the danger ink under the group with `role="alert"`, as `Field`'s is under its control.
- **Note** (`ui/Note.tsx`): a fact a pane needs the person to know, in a quiet box — `neutral` (`surface-2/70` with the edge) for a plain fact, `warn` (`warn-soft`, `role="status"`) for a condition worth caution — with its one `door` as a small raised button under the sentence (a note lives in narrow columns, where a button beside the words left them one per line): why a form is read-only and what to do about it, that a step has already run. Never the accent: a note asks for nothing. A failure is `ErrorNote`.
- **A line in a tone** (`ui/Note.tsx`'s `ToneLine`): a sentence that reports a state inside a card, with no box of its own. A caution is `text` ink behind the caution glyph in `warn`; a failure is `danger` ink; a good outcome is plain `text`; anything else `text-dim`. A status colour is a glyph's and a chip's, never the ink of a sentence: `warn` and `ok` hold 3:1 against their wash, not the 4.5:1 a 12px sentence needs. In Settings a test holds it (`scenarios/cautions.test.mjs`).
- **Marks in a catalog sentence** (`ui/Marked.tsx`, `ui/inlineMarksModel.mjs`): a help sentence's backticks, `*emphasis*` and `**strong**` are drawn — code in mono, strong in `text` — never printed as typed. A star inside a word is a star.
- **A number's measure** (`views/_settings/settingMeasureModel.mjs`): a registry number says its unit and its range beside the box (*ms · 100 to 10,000*), read from the key's suffix and the registry's bounds, and tied to the box by `aria-describedby`.
- **A draft lands on the way out** (`ui/useCommitOnUnmount`): a field that commits on blur — a JSON body, a number, a template, an id, a branch, a path — commits what is pending when it unmounts without a blur, so another step picked or a pane switched never loses the last thing typed. A refused value goes, as it would on a refused blur.
- **A field's own action** (`Field`'s `action`): a small control that works on the field's value — the pull request dialog's *Suggest* — sits at the end of the label's line, `h-6` so the line does not grow, outside the `<label>` so it is never part of the field's name. An agent-drafted value wears the agent glyph, lands in the field to be read and edited, never writes over what was typed while it was asked, and says what it did under the fields with *Undo* (`prFormModel.applyPrSuggestion`), as the commit composer's *Suggest* does for a message.
- **A tray of chips' doors** (`views/_workbench/ContextTray.tsx`): the message field keeps a floor of 160px in its wrapping row, so narrow panes wrap the doors below it instead of squeezing it; the agent chip and **Send** wrap as one. A tray that offers two requests (a device's captures: a `sm` segmented control, *Change this* / *Review this screen*) puts what is asked and the message on one line and the doors on the next at every width, and that line's secondary doors (*To a harness*, *Attach*) fold to their glyphs below 32rem of line (`sr-only @lg:not-sr-only`, the device bar's rule), each still named. The pressed segment is neutral: it is where you stand, not a call.
- **The message box** (`ui/Composer.tsx`): one line at the centre of the paperclip and *Send* beside it, growing with what is written up to its own ceiling and giving a deleted line back (`ui/useAutoGrow.ts`), then scrolling. The box, not the text area, shows the focus. *Send* carries the rule for Enter in its tip and why it waits in the kit's `disabledReason`. A thread that takes no message (an archived conversation) draws no box, no address tray and no reply line: the reason stands where they stood, in a `Note` with the way back as its door, kept clear of a floating dock as the box is. Never a dead box under a placeholder that still invites a question; a draft typed before is kept and comes back with the box.
- **A picker's cursor** (`ui/AgentPicker.tsx`): the row the arrows are on wears `selected` only while the picker holds the focus (`wash="focused"`), so the first row of a list standing in a form never reads as picked; a list that is open only while in use (the `@` dropdown) washes always. A picked row is marked by its tick. The harness on a row is its mark and its word with no edge, never a chip beside the tag chips.
- **Your own messages** wear a 2px rail of the whole `text-dim` ink at the row's leading edge, reserved transparent on every other row so nothing shifts. Neutral, never the accent: your own words are not waiting on you.
- **Checkbox:** a drawn 14px box with the small radius, accent fill and contrast check when on.
- **Switch** (`ui/Switch.tsx`): a setting that takes effect now (a Checkbox is a value to submit). On, it fills with the accent, like a checked Checkbox; off, a clear track with a `text-dim` edge and a `text-dim` thumb — a control's edge has to be seen against the card it stands on, and `surface-2` inside the hairline edge was a shape nobody could find on a light card. Its `hint` may be drawn content (a rule's matcher in mono). `hideLabel` keeps the name for assistive technology but draws none, for a switch at the end of a row whose words already say what it turns on.

### Navigation
- **Sidebar rows** (`shell/SidebarSection.tsx`): `row` height, control radius, 13px; resting `text-dim`, hover `surface-2`, active `selected` ground (a shared-layout marker that glides between rows) with medium full ink. Section labels are 12px semibold `text-dim` with a rotating chevron and a quiet count; row actions appear on hover or focus (`.row-actions`). The Inbox door shows two counts, never one sum (`sidebarModel.inboxBadge`): what needs the person in the accent, and beside it what is merely unread, neutral. The collapsed rail has room for one number: the needs count with a neutral dot while anything is also unread, or the unread count alone, neutral, when nothing is owed (`shell/SidebarRail.tsx`). Only the needs count replays `motion-pop`, and only when it rises (`useArrivals`), never when it falls or a screen mounts with it standing. Channel, DM and hosted unread counts are neutral. A list that could not be read shows no create door.
- **Tabs** (`ui/Tabs.tsx`): 13px medium on a hairline, the glyph sized in `em` beside it so a folded tab grows with the text-size dial; a strip that must fit a narrow pane gives every tab a glyph and a fold turn, from the edge in — the goal's Details pane's five (Files `file`, Projects `project`, Work `workItem`, Properties `settings`, then Details `info`; `goalInspectorModel.PANEL_FOLD`) — and folds the outer ones to their glyphs when the strip is tight; a tab with no glyph never folds and keeps its word, so a strip that must fold gives every tab one; the active tab's underline is a 2px `text` bar seated on the strip's last two pixels (inside the clip the folding needs), which slides between tabs (skipped under reduced motion). Strips that do not fit fold to glyphs in declared stages; nothing wraps. The Pulse's eight give way one a turn (Goals, then Workflows, Agents, Projects, Channels, Node, Workspace; *All* last — `pulseModel` `fold`), so a window a little too narrow loses one word, not eight. A strip that switches one region names it (`panel`): each tab then controls that region and the region is a tab panel labelled by the chosen tab (`ui/tabsPanelModel.mjs`, the Pulse's feed); a strip that names none points at no panel — never at an id nothing wears.
- **Tab strip** (`ui/TabStrip.tsx`, editor and terminal tabs): the open tab is `selected/50` with a `text/70` edge. `role="tablist"` sits on the scroller, and the strip is one tab stop (the open tab, or the first); ← → move focus, Home and End jump to the ends, nothing wraps, and Enter or Space opens (`ui/tabStripModel.mjs`). The unsaved mark is a drawn 6px dot, not a glyph, in the tab's own ink (`bg-current`): unsaved is a fact, not a summons, so neither the dot (the tab strip's, the file tree's) nor the editor's *Unsaved* chip wears the accent.
- **Segmented control:** a `surface-2/70` track with a hairline edge; the pressed segment becomes `surface` with full ink and the raised shadow. For two to four options; past that, a select. The track wears the kit's ring as well as its segments: Radix's roving focus makes the group a tab stop that hands focus on to the pressed segment, and when focus rests on the track itself there is something to see.
- **Icon rail:** 40px column; the showing item is `selected` with a 2px `text/70` indicator bar.
- **Menus and popovers** (`ui/surfaces.ts`): one floating surface (control radius, edge border, surface, floating shadow, `motion-pop`); menu rows are 13px, inset 4px from the panel with a small corner, highlighted with `selected` (danger rows with `danger-soft`). A trigger is a styled `<span>` that Radix wraps in its own button; a trigger that is already a button — a `<button>`, the kit's `Button` — becomes the trigger itself (`ui/triggers.ts`), never a button inside a button. A popover's panel carries its trigger's name, so it is never a nameless `dialog` to a screen reader; a right-click menu carries a name too — the row's where its caller gives one, else *Actions* (`ui/ContextMenu.tsx`). A menu taller than the room the window leaves scrolls inside itself (`MENU_FIT`: the primitive's own available height), so a long list keeps its last row in reach; a row that leads with its verb may name what type-ahead finds it by (`MenuItem.typeahead`). A row's hover verbs (`.row-actions`) stay drawn while a menu or popover of their own is open, so a panel never hangs from a bar that faded; a bar of several verbs on a row is a `toolbar` with one Tab stop and the arrows between its verbs (`ui/useToolbarKeys.ts`).
- **Tooltips:** 12px on the floating surface, never interactive, for names of glyph-only controls and the reason a button is disabled — a floating dock, the pet and an addon window's grip, close and corner are named this way, with the chord where there is one (`chordLabel`), and their tips stand by while they are dragged; a fact is never carried by a native `title`; one `TooltipProvider` at the app root, so a second tip skips the open delay while the pointer sweeps along a toolbar.
- **A floating editor's header** (`notes/NoteEditor.tsx`, `draw/DrawEditor.tsx` over `shell/documentSaveModel.mjs`): the title, what the record is about as the chip its list row wears, then where the save stands in a word or two — *Unsaved*, *Saving…*, *Saved*, *Not saved*, *Conflict*, the last two in `danger` — and a Save that says why when it cannot be pressed (`disabledReason`). The sentence — what failed, what to choose — is a row under the header, never in it. In a narrow panel the chip gives its word up before the title is squeezed: the glyph stands alone, the word still read out and whole in the tooltip (a container query on the header). A drawing's trash closes the drawing's own verbs, a hairline apart from the window's (Maximize, Close), and hovers as a list row's trash does.
- **Unsaved work on the way out** (`router.guardLeaving`, `views/_settings/unsavedModel.mjs`): a form that saves by a button asks once, before the address moves, on every way out — a rail row, a sidebar link, Back and Forward, a jump from the palette. The question is the router's, asked before the place memory records anything; a screen that holds such a form registers the guard and never asks for itself.
- **A panel opens with its switch:** a feature's master switch stands first, then what it governs, then the read-outs (Redactor, Guard, Classifier, Decision Making, Logging, Cache).
- **Inbox keys:** the list's single-key commands act only when focus is on a list row or nothing is focused, never while a field or another control holds focus; the key legend under the list stands only while there is a row for the keys to move through.

### Dialog
A column capped at 84vh, 8vh from the top, card radius, edge border, floating shadow, over the scrim. Header 16px semibold with a hairline under it; the body is the one scrollport (20px sides, 16px vertical); the footer right-aligns its actions on `surface-2/40` above a hairline. One primary in the footer. A dialog about one named thing may carry that thing's mark before its title (`lead`, 20px, on the title's first line): a connector's account dialog wears its connector's. The mark is decoration; the title still says what the dialog is.

### Tile
A choice read at a glance (`ui/Tile.tsx`): preview at the card radius, name and blurb below. Selected wears the accent border with `ring-2 ring-accent/40` and a `text` check beside the name; resting has the edge border. The Appearance accent and font tiles match this ring (pinned by `scenarios/pet.test.mjs`). The preview is a picture of the choice and hidden from assistive technology, so the caption is the tile's name — not every word of the window in miniature inside it. A tile takes no native `title`: what it has to say is under it, as a pet's tile says *Shows next* when no pet shows and it is the one the switch brings.

### Empty State
Open, never boxed (`ui/EmptyState.tsx`): a 36px soft tile in `surface-2/70` holding the concept's glyph, a 14px semibold title, a 13px `text-dim` hint up to `max-w-sm`, and its action below. The `action` prop is required; `null` is a stated decision. The door is never a ghost: a ghost button is an action that lives inside a row, and alone under a sentence it read as more sentence, so the empty state draws any ghost it is handed raised, as the default button (`Button` says its variant as `data-variant`). `cleared` (driven by `useCleared`, used by the Inbox when its list empties while watched in the same filter) pops the tile once and rests it in `ok-soft` with `ok` ink: the work is done.

### Workflow canvas: the live run map
The designer's canvas (`ui/FlowCanvas.tsx`, `views/_workflow/Designer.tsx`, `theme/flow.css`) shows where a run stands, not only where it has been.
- **Edges:** a taken flow is `text` at 72%, 2 wide (the record of the path); a skipped one is `text-dim` at 45%, dashed 4/4; an on-fail flow is dashed `danger`; a boundary divert is dashed `warn`; a loop is dotted. A selected edge is full `text` at 3.5, so a selection never reads as the route.
- **The live flow** (`.is-live`, the `live` edge prop): the flow the run came along to the step it stands on, in the accent, 2.5 wide, round caps, dashed 7/5 and moving toward that step (900ms linear). It is the only moving thing and the only accent flow on the canvas.
- **Step rings:** each `.step-card` carries an accent `::after` ring whose distance is the registered `@property --ring`, so it grows concentric with the card's own radius (`--step-radius` for an event's pill), never by scale. A running step breathes: a one-way ripple from 2px to 7px that fades and rests (2.6s, repeating). A step waiting on the person (`data-yours`, drawn on the accent tone) calls: the same ripple to 10px, twice, then rests on its static accent ring. Card ring state changes morph over `motion-slow`.
- **Selection:** a selected node is a 2px `text` ring at 60%, never the accent. A picked node stays in view when the canvas's room changes — a side pane opening on the pick, the window resizing — brought to the centre at the person's zoom, the way a step just added is; with nothing picked the viewport is the person's and nothing moves.
- **Reduced motion:** the live flow turns solid and the rings stop; colour and ring still say all three states.
- **Keyboard:** a focused node draws the kit's one ring on the card itself (2px accent, 2px off, following the card's radius; `theme/flow.css`); a focused flow — every edge is a tab stop — is drawn the way a selected one is, full ink at 3.5 with its arrowhead, since an `<svg>` group takes no outline. The canvas carries an aria-label, xyflow's own controls speak the app's language through `ariaLabelConfig`, and edge labels read at `--text-2xs`. Fit lives once, in the designer's toolbar, not in xyflow's controls. Escape is the canvas's while something is picked — it clears the pick and stops there, on a read-only canvas too, where it is the one key the canvas answers — and the shell's once nothing is, which closes the side pane; one Escape never does both.
- **Where it opens** (`ui/flowFitModel.mjs`): a canvas opens where its steps can be read. The whole picture, when that leaves a step at three quarters of its size or more — never magnified past its own size; otherwise at a readable scale, the short side fitted between three quarters and one, on *Start* — on a run, on the step it stands on or failed at (`runView.openingStep`) — held a margin inside the picture's edges, and the long side scrolls. A place the person left is opened as it was left. *Fit*, and *Tidy* after it lays the steps out, show the whole picture at whatever scale that takes: that view is asked for, never opened on.
- **Inspector** (`views/_workflow/Inspector.tsx`, over `inspectorModel.mjs`): one pane for both hosts — the designer's Properties and the goal's Details pane's **Properties** tab (`views/_work/GoalInspector.tsx`, offered while the Workflow tab shows — last, so the four never shift — and filled by that tab through a nested slot, `views/_goal/propertiesSlot.ts` and `PropertiesPortal`: one right pane on the goal screen, no column and no stored width of the tab's own, its width the pane's `bisa.aux.width`; a pick on the canvas shows Properties, opening the pane if it was closed, by the designer's `paneForSelection` rule, the address replaced rather than pushed so Back leaves the goal, and the pick remembered at mount is no new pick; Escape on the canvas clears the pick first and closes the pane second). The Properties body is the slot alone: no pane gutter and no frozen hint laid over it; the Inspector lays its own gutter and says its own read-only reason in its `Note`. No workflow and nothing being drawn, the page is one neutral `Note` on that gutter: on a manual goal *Nothing to inspect yet: the goal has no workflow* with the door *Draw the steps* under the sentence (no door on a closed goal); on an auto or guided goal, that the Workflow Agent is designing, with no door; skeleton rows while the workflow is still being read. The pane's title is its only 14px semibold heading; every group under it is a `SectionHeader` (`flush`: 12px semibold `text-dim`, with a quiet count where there is one). Pages sit on the pane gutter (`px-4 py-3`) with `gap-5` between groups, `gap-2` between a header and its fields, `gap-3` among the workflow page's Identity fields. Nothing picked: a title row (the workflow glyph, *Workflow*, the name dim), then **Identity**, **Runs**, **Inputs**, **Problems**. A step: a ghost *Workflow* door back, the title row (family glyph, name, a `danger` problems count, the kind as a quiet chip), the read-only `Note` with its door (and a plain `Note` when the step has already run), then **This run** (the state chip trailing the header; holder, time and duration; the record's error, answer and output under a remembered fold; the verbs it admits) when a run is shown, **Identity**, the kind's own form under the kind's name, **Flow and failure** folded (`workflow:inspector:flow`, closed at first, as the person left it from step to step), **Problems** — the step's own, under its forms, never between the title and the first field —, and a danger footer *Remove step* with *Undo brings it back* (undoable, so it asks nothing). A flow: *Flow* with its word as a chip, its two steps as doors, its branch to rename, *Remove flow*. Several: a count and a door to each. Forms go two columns from `@sm`; the identity pair (step id, name — two short fields) from `@xs`, which both hosts clear at the pane's default width (380px) and lose at its floor (300px), the Properties body adding no padding of its own; dense rows keep `@xs`. The "Then" field (`forms/ThenField.tsx`) draws a step's flows without a pointer through the canvas's own connect rules.
- **Problems list** (`views/_workflow/ProblemsList.tsx`): one list on the `danger-soft` wash with the plain `border` edge and rows parted by `hairline` — never a stack of red boxes, and never a status colour with alpha for an edge; each row is the step's id in mono (or *Workflow*), the problem's kind in `danger`, the node's sentence in `text-dim`, and a door to the step where there is one. No problems is one `ok` line, not an empty state. When the node could not read the current design, one line above the list says so on the same ground.
- **Row chips in the gateway forms** (*Rule n*, *Case n*, *Option n*, *Condition n*; `forms/DecideStepForm.tsx`, `SwitchStepForm.tsx`, `JudgeStepForm.tsx`, `ConditionEditor.tsx`): the neutral chip tone, sentence case, naming a row's place in its list. They are labels, never a state or a summons.
- **This step is yours** (`views/_workflow/StepActions.tsx`): the step's verbs wear the accent wash (`accent-soft` at half) and the line *This step is yours* in `accent-ink` only while `runView.yours` says the step waits on the person; an agent's step with an item to open is a plain row with no ground of its own. The block has no edge: it sits inside the step's bordered card.

### Drawing canvas
The Draw canvas is Excalidraw, and its selected state is answered from the roles (`theme/draw.css`, held by `theme/drawTheme.test.mjs`): a selected tool, a pressed button and an open tab wear the app's selection — nine parts of `text` in a hundred, mixed into the library's own island so the ground stays opaque — in `text` ink, never the library's violet. The islands stay the library's: they float over the drawing and must be opaque, and a glass family's surface is not.

### Activity lines
A Pulse row under its subject's heading never says the subject again, by its id or by its name: under the goal's title it reads *goal captured*, *run queued, revision 2*, *an event started a run*; under the agent's name *replied*; under the project's *attached to a goal* (`activityModel.pulseLine`). The subject is a column of its own at the row's leading edge (a quarter of the row, 112 to 224px, `views/_pulse/PulseRow.tsx`): bold on a run's first row, and on every twelfth row after it in a long run (`pulseModel.HEADING_EVERY`), so a window scrolled into the middle of a run still names its subject; blank on the rows that continue the run, where a screen reader still hears it; *A deleted goal* in dim for a thing the node no longer holds. Every sentence under a subject therefore starts on one edge. What a sentence mentions is said by its name in quotes where the workspace lists it (*project “Storefront” attached*, `pulseModel.thingNames`, the one hook `useThingNames` for the Pulse and an Inbox row's notices), and a run's and a work item's ids are the opened detail's, where bare ids stand last; a step's name is quoted (*step “build” started*), because it may be a word. A row is led by a name only when that person or agent did it: the platform writes a run's and a step's facts itself under the owner's signature, so they name nobody, a person's own answer or decision excepted, and the Workflow Agent's standing names the agent in its own sentence (`doerOf`). The live line, which has no heading and no names, keeps every id. The engine's words are a person's: *work on the item failed: …* with the reason whole (the row cuts to its width, the detail carries it uncut), *a signal event arrived and was kept: nothing listens for it yet*. A paused engine and a model switch read in `warn`, the tone of the chrome's own chip: the accent is for what waits on a person. A note or drawing changed reads as what changed and what it is about (*a workspace note changed*, *a note about the goal “…” changed*), never the fact's own type name. Setting keys keep their own spelling, the words Settings shows beside their copy glyph. A row's time is the time of day under its day's divider (a duration inside the last hour, `format.feedTime`), and the whole moment is the first field of its opened detail. The fold leads the row, named with the row's sentence. One note above the feed says a read that failed or a node that is away, over what was last read; the tail says a page is being read, could not be (with *Retry*), or that the Pulse begins there; *New above this line* marks where the last visit to a tab ended.

### Errors
People read sentence-case catalog messages that point to the diagnostic log ("…could not be read. The diagnostic log has the detail."), never a raw `String(e)`. A failed act goes through the kit's one door (`ui/failure.ts`): `sayFailure(target, what, e)` leads with the catalog sentence naming what failed, follows it with the node's own sentence when the error is an `ApiError`, and otherwise points to the log and writes the detail there. A node that cannot be reached says so in the catalog's words (`apiModel.failureOf`, *node unreachable*): the transport's own text (*Failed to fetch*, *Load failed*) is its `detail`, logged, never the sentence a note shows. `failureReason` is the same for a `{ $reason }` slot in a sentence that already names what failed, and `failureText` is the one sentence a shared door hands on where nothing names the act (`attempt`, a read): the node's words, or *Something unexpected stopped it. The diagnostic log has the detail.* What a person typed and the app could not parse — a JSON definition, a pattern, a payload — keeps its parser's words: that is feedback on their own text, not an exception. `ErrorNote` (`ui/Card.tsx`) is `danger-soft` behind `danger` words with `role="alert"` and an optional Retry; a failed read shows it with Retry instead of an empty state (Goals, Pulse, Channels, Direct messages, the Projects rail and the IDE landing, each reading the load's verdict through `listUnread`), because a list that could not be read is unknown, not empty; a list not yet read shows its skeleton, never *No channels yet*, and the sidebar offers no create door for either.

### Focus and the browser's own surfaces
One visible ring everywhere: 2px accent outline, 2px offset, 4px radius (`styles.css`); kit rings for compact controls use `ring-1 ring-accent` (`ui/rings.ts`). A tab of a strip draws the same ring inset (`outline-offset: -2px`, `[data-strip-tab]`): the strip clips what stands outside it, and a ring cut on three sides is no ring. An addon window's grip, close and corner draw it inset for the same reason (`[data-addon-chrome]`): the window clips at its rounded edge. A floating panel (Notes, Drawings) is drawn last in the document, so it carries its own focus (`shell/floatingPanelFocus.ts`, rules in `floatingPanelModel.mjs`): opened by a person it takes the focus — on what it marks `data-panel-focus` (the list's search box, a note's text), else on itself, with the ring inset on its own corners (`[data-float-panel]`) — it keeps the focus when its content changes under the person, and gives it back on close to what held it, else to its dock; restored open at launch, or changed by an agent, it takes nothing. Its dock says `aria-expanded` and names the panel it controls. Escape there is one step back: a maximized panel restores, a list closes, and inside a note or a drawing the key is the editor's. The focus keeps its place through every layer: a dialog that leaves gives it back to what held it as it opened, unless an act or the person has put it elsewhere since (`ui/useFocusReturn.ts` over `focusReturnModel.mjs` — the kit's dialogs are opened by state, and Radix returns the focus only to a trigger), and a menu's trigger has it back before the chosen action runs (`ui/useChosenOnClose.ts`), so the action's own field or dialog takes it from there. A list that takes the focus as one element (a tree, the commit graph, a patch's lines) shows it on its cursor row, and only while the list holds the focus: `text` at 25% after a click, the accent ring when the keyboard brought the focus in (`CURSOR_RING`). Containers Radix focuses programmatically show no ring for pointer users. Text selection is the accent at 26%; the caret is the accent; scrollbars are thin, `text-dim` at 40%. Find matches wear the warn role's wash at a quarter, the current match at half and underlined, with the text's own ink kept — in a rendered document (`::highlight(bisa-find)`) and in the terminal (`findDecorations`) alike.

### Page annotation overlay
The inspector drawn into a page to annotate it (`ui/artifact/pageInspector.mjs`, dressed by `inspectorTheme.mjs` from the app's roles, the same core in a rendered file's frame and a browser tab) must never hide what it points at. The hover outline is a 2px accent edge with **no fill** and a 1px surface ring outside it, so the element stays readable under it. The tag label rides outside the element — above its edge, else under it, inside its top edge only when the element is the whole height of the view — and never past the right edge. The note box stands above the element, else below, else beside it (right, then left), and in the view's farthest corner only when the element is the size of the view. Every part that only marks (outline, tag, badges) is `pointer-events:none`, restated after `all:initial`.

The note box speaks the kit's popover language inside a page that has none of the app's CSS: the floating surface (card radius, edge, floating shadow) on a **solid** ground — the theme's `surface` with its alpha taken off (`inspectorTheme.opaque`), since nothing frosts behind a box drawn in a page; one line of where the element sits (its three nearest parents as quiet mono crumbs that re-pick, a parent's crumb giving way to an ellipsis before the element's, the element itself a neutral chip in full ink, never the accent); a ghost close drawn as two strokes in the text's colour, never a glyph from a font; the element's text as one dim line; the kit's field; and a foot with how the keys answer (*Enter adds it · Esc closes*) beside the one primary button (*Add*, *Change* when the element has a note). The page's reset takes the engine's focus outline with it, so the box draws the app's own: the ring (2px accent, 2px off) on Close and on the button, the compact 1px ring inside a crumb's edge — its row clips what stands outside — each only for a focus the keyboard gave, and over the hover wash. Its words are catalog messages baked into the page's script with its dress (`inspectorWords`).

**Annotating is the Project IDE's alone** (`useBrowserAnnotation`'s `offered`): a tab in the IDE's centre, or in the Details pane while it stands beside the IDE, has the wand, the note box and the tray that sends to an agent; beside any other screen the Browser pane only shows the page — no wand — and a wand left on, or badges left drawn, are taken back from the page.

### Marks
A mark is a thing's own glyph, not a concept's (`docs/contributing/terminology.md`). The harness marks (`ui/harnessMarks.tsx`), the platform's (`ui/PlatformMark.tsx`) and the **Git mark** (`ui/GitMark.tsx`: the official Git logo redrawn as an outline in the kit's lucide stroke — 24-unit grid, a stroke of 2, round caps — so it stands among the glyphs it sits beside; `currentColor`; credited in `NOTICES.md`). The Git mark stands wherever git is the *tool* — the Project IDE's Git tab, Settings › Git & code hosts › Identity, initialising a repository, a remote repository line, a commit or a failed push in the activity feed. A git *concept* keeps its kit glyph: branch, merge, commit, pull request, stash, tag, compare. Icon slots that may hold one are typed `LucideIcon | Mark`.

**Connector marks** (`ui/ConnectorMark.tsx` over `ui/connectorMarkModel.mjs`; the glyphs in `ui/connectorMarkPaths.mjs`). A connector wears its platform's glyph wherever it is *named*: its card in Settings › Connectors and in Library › Connectors, the title of its account dialog, a connector picker (`ConnectorSelect`, at the select's left), and a connector step wherever a step is drawn with its name — the canvas card, the Properties header, a door to another step, a row of a run's progress and of a goal's plan (`views/_workflow/StepGlyph.tsx`, asked through one `ConnectorIndexProvider` per page). The plug stays the glyph of the connector *kind*: the palette, a settings tab, an empty state, and a connector step whose connector is not chosen yet or not installed here. A glyph belongs to the catalog's own definition, found by the slug its origin names and never by an id, which is a person's to choose. A built-in the icon set does not carry, and every connector a person writes, wears a **lettered tile** instead: the picture chip's box (the small radius, a hairline edge, `surface-2` behind), its letters in `text` at 600 — two from 18px up (the first letters of the name's first two words, or the first two of its only word, so *Slack* is `SL` and *SendGrid* `SG`), the first alone under that, where two would be too small to read. The letter's size is set by the tile's side and never by how many it holds (`connectorMarkModel.tileOf`), so tiles of one size read as one set; like an avatar's initials the letters are drawn, not read — they stand under The Twelve Floor Rule's sizes, at 8px and up, and the connector's name is always beside the tile or on it. Both stand in the same square, so a column of them lines up: 12px in a door to a step, 14px in a canvas card, the Properties header, a row and an install plan's line, 16px in a picker, 18px on a card, 20px in a dialog's title. The mark is decoration beside a connector's name; where the name is not beside it (a step) it carries the name, for a screen reader and on hover. Its ink is The Brand Ink Rule's. The glyphs are Simple Icons' (CC0), single paths, inline, credited in `NOTICES.md`.

### Motion
Tokens in `theme/tokens.css`: `motion-fast` 120ms, `motion-base` 160ms, `motion-slow` 240ms, easing `cubic-bezier(0.2, 0, 0, 1)`. Overlays fade (`motion-overlay`), dialogs arrive from 4px above at 98.5% scale (`motion-panel`), popovers grow from the side they are anchored to (`motion-pop`). `.anim` transitions colour, border, opacity and transform only, never `all`. Arrival motion marks a change of state, not a render: `useArrivals` replays a one-shot only when a count rises, and `useCleared` fires only when a watched list empties in the same scope (`ui/useArrival.ts`). Under `prefers-reduced-motion` the durations become 1ms (so Radix's exit still fires), and the repeating motions (pulse, spin, breathe, nudge, pop, shake, lift) stop, as do the canvas's live flow and step rings (`theme/flow.css`); the motion library is told the same at the root (`MotionConfig reducedMotion="user"`, `App.tsx`), beside `useMotionTiming`'s zero durations, so a `motion` prop written without the hook still stands still. A gallery of sprites stands still too: a pet's tile plays only while it is the chosen one or the pointer or the focus is on it (`petModel.tileMoves`).

## Do's and Don'ts

### Do:
- **Do** ask for roles (`surface`, `text-dim`, `accent-ink`, `danger-soft`), never a colour; a new theme is a data change.
- **Do** spend the accent only on a summons: primary buttons, waiting-on-you and the needs-you count, "new" markers, an on Switch or checked Checkbox, live and running, decision banners, focus, drop targets, links in prose. Unread counts are neutral; find matches wear the warn wash.
- **Do** ask before anything that cannot be taken back, in a danger `ConfirmDialog` that names what will go (The Irreversible Asks Rule).
- **Do** give a disabled button its reason with `disabledReason`, and a refused value its reason with `Field`'s `error`.
- **Do** draw where-you-are with `selected` and full ink, and indicator bars in `text` (70% on rails).
- **Do** keep one `primary` per region: a dialog's confirm, a form's submit, a screen's main create action, an empty state's door. Per-row and per-card actions are `default` or `ghost`.
- **Do** use `border` for the edge of a thing and `hairline` for dividers inside it.
- **Do** build lists on `row-sm` / `row` / `row-lg` so Compact keeps working.
- **Do** use `shadow-sm` for raised and `shadow-lg` for floating, and mark floating panes `data-pane`.
- **Do** keep 12px (`text-2xs`) as the reading floor and sentence case everywhere.
- **Do** take durations from `--motion-*`, so reduced motion is honoured for free.
- **Do** give every empty state an action, and let the content make room for a floating dock rather than moving the dock.
- **Do** colour a step's kind only through `familyInk` / `familyFrame` / `familyColor`, on its glyph, beside its shape.
- **Do** hold running text to `max-w-measure`, and use one content-heading tier (14px semibold `text`).
- **Do** lay out by container (`@container` with `@xs` to `@2xl`) so a component reads the same in a dialog, a pane or a screen.
- **Do** publish a floating overlay's box with `useBrowserClear` so a browser tab is cut around it, and keep the page live (The Live Page Rule).
- **Do** wear the Git mark where git is the tool, and a kit glyph for a git concept.

### Don't:
- **Don't** put the accent on a selected row, an active tab, a pressed toggle, an identity or kind chip, or an informational banner that asks nothing; those use `selected`, neutral chips, or `surface-2/70` with an edge.
- **Don't** use `warn` for "waiting on you"; warn is caution, and the summons is the accent.
- **Don't** give text, the accent or status colours alpha on a glass family.
- **Don't** name a shadow, a glow or a pixel radius in a component (`rounded-[12px]` is test-forbidden).
- **Don't** nest a bordered card inside a bordered card, or box an empty state in a dashed frame.
- **Don't** add `uppercase` or wide tracking to labels, or eyebrows and section numbers above headings.
- **Don't** stand a unicode glyph in for an icon in markup; use the kit's `ICON.*`.
- **Don't** add coloured side stripes thicker than 1px to cards, rows or callouts.
- **Don't** let `danger` sit beside an accent fill as a bare fill; it arrives as `danger-soft` behind `danger` text.
- **Don't** put a step-family ink on a card's ground, edge or words, or let it stand in for a state; goal step chips keep the state colour.
- **Don't** move anything else on a run's canvas: the live flow is the one moving thing and the one accent flow.
- **Don't** show a person a raw error string, or an empty state for a list that failed to read; use a catalog sentence and `ErrorNote` with Retry.
- **Don't** wrap a group of controls or a copy button in `Field`; use `Labelled`.
- **Don't** let a flex or grid item hold its column at its content's width: an item that carries a one-line name (`truncate`, `whitespace-nowrap`, a picker's rows) is `min-w-0`, since its automatic minimum is its min-content and a `minmax(0, 1fr)` track does not clamp it — the New agent dialog's Skills box ran a hundred pixels past the dialog at 1024 and was clipped.
- **Don't** write `visible`, `invisible`, `contents` or `container` as classes: xterm, Monaco and Excalidraw wear those names, so Tailwind never makes them (`styles.css`). Write `[visibility:hidden]` to hide in place and `[display:contents]` to drop a box (`theme/widgetClasses.test.mjs`).
