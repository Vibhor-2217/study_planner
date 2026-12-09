---
name: NIGHTSHIFT
description: A personal study plan run as a late-night streaming catalogue wall.
world: "pop-culture-shelf-streaming-title-card-wall"
colors:
  bg: "#0b0e13"
  s1: "#151922"
  s2: "#1f2430"
  s3: "#2a3040"
  line: "#262c38"
  tx: "#e6e6e8"
  tx2: "#a4a9b3"
  tx3: "#8a909c"
  acc: "#ffc857"
  ok: "#6fd08c"
  mid: "#f2a65a"
  bad: "#ff6b6b"
  easy-blue: "#7fb2ff"
  prose-ink: "#d9dadd"
  code-well: "#10141b"
  btn-edge: "#3a4150"
  diagram-well: "#0f131a"
  diagram-stroke: "#3d4554"
  diagram-edge: "#6b7385"
  diagram-guide: "#2e3544"
  away-stripe: "#12161e"
typography:
  display:
    fontFamily: "Bebas Neue, Oswald, sans-serif"
    fontSize: "clamp(46px, 6.4vw, 96px)"
    fontWeight: 400
    lineHeight: 0.9
    letterSpacing: "0.01em"
  display-page:
    fontFamily: "Bebas Neue, Oswald, sans-serif"
    fontSize: "clamp(44px, 5vw, 72px)"
    fontWeight: 400
    lineHeight: 0.9
    letterSpacing: "0.01em"
  headline:
    fontFamily: "Bebas Neue, Oswald, sans-serif"
    fontSize: "clamp(26px, 2.6vw, 34px)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "0.03em"
  title:
    fontFamily: "Bebas Neue, Oswald, sans-serif"
    fontSize: "21px"
    fontWeight: 400
    lineHeight: 1.02
    letterSpacing: "0.03em"
  tile-number:
    fontFamily: "Bebas Neue, Oswald, sans-serif"
    fontSize: "44px"
    fontWeight: 400
    lineHeight: 1
  diagram-title:
    fontFamily: "Bebas Neue, Oswald, sans-serif"
    fontSize: "20px"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "0.03em"
  body:
    fontFamily: "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  prose:
    fontFamily: "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "16.5px"
    fontWeight: 400
    lineHeight: 1.72
  prose-heading:
    fontFamily: "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "23px"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  label:
    fontFamily: "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    letterSpacing: "0.14em"
  figure:
    fontFamily: "JetBrains Mono, ui-monospace, Cascadia Mono, Consolas, monospace"
    fontSize: "0.92em"
    fontWeight: 400
    fontFeature: "tnum"
rounded:
  xs: "3px"
  sm: "4px"
  md: "6px"
  lg: "8px"
  xl: "10px"
  2xl: "12px"
  full: "50%"
spacing:
  gutter: "clamp(18px, 3vw, 40px)"
  rail: "236px"
  tile-gap: "12px"
  tile-pad: "12px"
  card-pad: "16px"
  billboard-top: "56px"
  reader: "1000px"
  measure: "72ch"
components:
  button-primary:
    backgroundColor: "transparent"
    textColor: "{colors.acc}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "40px"
  button-primary-lg:
    textColor: "{colors.acc}"
    rounded: "{rounded.md}"
    padding: "0 22px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "rgba(255, 200, 87, .1)"
    textColor: "{colors.acc}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.tx}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "40px"
  button-done:
    backgroundColor: "rgba(111, 208, 140, .08)"
    textColor: "{colors.ok}"
    rounded: "{rounded.md}"
  chip:
    backgroundColor: "rgba(31, 36, 48, .9)"
    textColor: "{colors.tx2}"
    rounded: "{rounded.sm}"
    padding: "2px 7px"
  segmented-on:
    backgroundColor: "{colors.acc}"
    textColor: "{colors.bg}"
    rounded: "{rounded.md}"
    padding: "7px 11px"
  nav-item:
    backgroundColor: "transparent"
    textColor: "{colors.tx2}"
    rounded: "{rounded.md}"
    padding: "11px 12px"
  nav-item-active:
    backgroundColor: "rgba(255, 200, 87, .06)"
    textColor: "{colors.acc}"
    rounded: "{rounded.md}"
  poster-tile:
    textColor: "{colors.tx}"
    rounded: "{rounded.lg}"
    padding: "{spacing.tile-pad}"
    width: "168px"
    height: "252px"
  poster-tile-expanded:
    textColor: "{colors.tx}"
    rounded: "{rounded.lg}"
    width: "380px"
    height: "252px"
  problem-tile-open:
    rounded: "{rounded.lg}"
    width: "300px"
    height: "252px"
  block-tile:
    rounded: "{rounded.lg}"
    textColor: "{colors.tx}"
    width: "270px"
    height: "170px"
  grade-easy:
    backgroundColor: "transparent"
    textColor: "{colors.easy-blue}"
    rounded: "{rounded.lg}"
    padding: "12px 6px"
  input:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.tx}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "44px"
  flash-card:
    backgroundColor: "{colors.s1}"
    textColor: "{colors.tx}"
    rounded: "{rounded.2xl}"
    padding: "28px"
  filter-chip:
    backgroundColor: "transparent"
    textColor: "{colors.tx2}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "34px"
  filter-chip-active:
    backgroundColor: "rgba(255, 200, 87, .06)"
    textColor: "{colors.acc}"
    rounded: "{rounded.md}"
  tab-bar:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.tx3}"
    height: "62px"
  callout:
    backgroundColor: "{colors.s1}"
    textColor: "{colors.prose-ink}"
    rounded: "{rounded.xl}"
    padding: "14px 18px"
    width: "{spacing.measure}"
  callout-tldr:
    backgroundColor: "color-mix(in srgb, var(--track, #7fb2ff) 8%, #151922)"
    rounded: "{rounded.xl}"
  callout-deep:
    backgroundColor: "color-mix(in srgb, var(--track, #a4a9b3) 5%, #151922)"
    rounded: "{rounded.xl}"
  callout-pitfall:
    backgroundColor: "rgba(255, 107, 107, .05)"
    rounded: "{rounded.xl}"
  callout-remember:
    backgroundColor: "rgba(111, 208, 140, .05)"
    rounded: "{rounded.xl}"
  diagram-well:
    backgroundColor: "{colors.diagram-well}"
    rounded: "{rounded.xl}"
    padding: "4px 0 6px"
  diagram-expand:
    backgroundColor: "rgba(11, 14, 19, .85)"
    textColor: "{colors.tx2}"
    rounded: "999px"
    padding: "0 10px"
    height: "30px"
  diagram-step-button:
    backgroundColor: "transparent"
    textColor: "{colors.tx}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "34px"
  diagram-lightbox:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.tx}"
  calendar-cell:
    backgroundColor: "{colors.s1}"
    textColor: "{colors.tx}"
    rounded: "{rounded.lg}"
    padding: "8px"
    height: "104px"
  calendar-cell-full:
    backgroundColor: "color-mix(in srgb, #6fd08c 10%, #151922)"
    rounded: "{rounded.lg}"
  calendar-day-panel:
    backgroundColor: "{colors.s1}"
    textColor: "{colors.tx}"
    rounded: "{rounded.xl}"
    padding: "16px"
  highlight-mark:
    backgroundColor: "color-mix(in srgb, var(--track, #ffc857) 30%, transparent)"
    rounded: "{rounded.xs}"
    padding: "0 1px"
  highlight-item:
    backgroundColor: "{colors.s1}"
    rounded: "{rounded.xl}"
    padding: "12px 16px"
  highlight-bar:
    backgroundColor: "rgba(21, 25, 34, .97)"
    rounded: "{rounded.xl}"
    padding: "8px"
  search-field:
    backgroundColor: "{colors.s1}"
    textColor: "{colors.tx}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "46px"
    width: "560px"
  kbd-hint:
    backgroundColor: "transparent"
    textColor: "{colors.tx3}"
    rounded: "{rounded.sm}"
    padding: "2px 6px"
  find-row:
    textColor: "{colors.tx}"
    padding: "14px 6px"
  find-thumb:
    rounded: "{rounded.sm}"
    width: "48px"
    height: "72px"
  find-mark:
    backgroundColor: "color-mix(in srgb, var(--track, #ffc857) 30%, transparent)"
    textColor: "{colors.tx}"
    rounded: "{rounded.xs}"
    padding: "0 1px"
  find-hit:
    backgroundColor: "color-mix(in srgb, var(--track, #ffc857) 34%, transparent)"
    textColor: "#fff"
    rounded: "{rounded.xs}"
    padding: "0 2px"
  suggestion-chip:
    backgroundColor: "transparent"
    textColor: "{colors.tx}"
    rounded: "{rounded.md}"
    padding: "7px 12px"
  definition-panel:
    backgroundColor: "color-mix(in srgb, var(--track, #a4a9b3) 5%, #151922)"
    textColor: "{colors.tx}"
    rounded: "{rounded.xl}"
  definition-entry:
    padding: "13px 18px 14px"
  term-popover:
    backgroundColor: "{colors.s1}"
    textColor: "{colors.tx}"
    rounded: "{rounded.xl}"
    padding: "14px 16px"
    width: "380px"
  term-sheet:
    backgroundColor: "{colors.s1}"
    textColor: "{colors.tx}"
    padding: "14px 16px 18px"
  az-button:
    backgroundColor: "transparent"
    textColor: "{colors.tx2}"
    rounded: "{rounded.md}"
    width: "32px"
    height: "32px"
  field-input:
    backgroundColor: "{colors.s1}"
    textColor: "{colors.tx}"
    rounded: "{rounded.lg}"
    padding: "0 12px"
    height: "46px"
  field-textarea:
    backgroundColor: "{colors.s1}"
    textColor: "{colors.tx}"
    rounded: "{rounded.lg}"
    padding: "12px 14px"
    height: "280px"
  toast:
    backgroundColor: "{colors.s2}"
    textColor: "{colors.tx}"
    rounded: "{rounded.lg}"
    padding: "11px 16px"
---

# Design System: NIGHTSHIFT

## Overview

**Creative North Star: "The Late Show Catalogue"**

The study plan is a streaming service you open at 21:00. Every track is a horizontal shelf of poster tiles; tonight is the featured title in a billboard whose right side is a feathered collage of tonight's posters, with the Tonight row of block tiles directly beneath it. The room is dark, the posters carry all the colour, and a single marquee gold marks what you are touching, what to press next and where you are. Nothing looks like a tracker: progress is told through finished titles, carried-over shelves and a tick on the poster, not rings or dashboards.

Density is catalogue-dense on the wall (rows of 168 × 252 posters, 12px apart, scrolling sideways) and generous in the reader, where Inter at 16.5px on a 72ch measure takes over inside a 1000px column that lets diagrams, code and tables run full width. Condensed caps (Bebas Neue) are the voice of every title; Inter carries everything you read or operate; JetBrains Mono carries every figure so counts and times line up.

Each poster is authored, not sourced: an SVG duotone drawn on the track's own ground with a subject motif (B-tree keys, a CPU Gantt, packet arcs, an attention heatmap, a NumPy bracket), seeded per lesson so a shelf reads as a series with variation; four motifs (Start Here's moon, ML Coding's code, RL's loop, Playbook's target) rotate through four distinct compositions so neighbouring posters never repeat. Motifs sit in the poster's upper zone, below the number corner, leaving the lower half to the title. The tile behind each poster takes the same track ground, so a widened tile reads as one continuous poster. Inside a lesson the track's motif hue follows you as a quiet thread (callout labels, definition terms, dotted term underlines, diagram highlights, highlight marks), always on the neutral ground. Depth comes from the poster art, one shared scrim and the hover lift, never from shadowed cards at rest.

**Key Characteristics:**
- Near-black blue ground with three stepped surfaces; posters are the only saturated colour on the wall.
- One gold accent (#ffc857 via `acc`) for focus and hover edges, the primary action, the active nav item and filter, and "you are here" markers; never on headlines, tags or grades.
- Condensed caps for titles, Inter for reading and controls, tabular mono for every number.
- Horizontal poster shelves with snap scrolling; billboard + rows on every catalogue view.
- Signature interaction: the focused tile widens to reveal its synopsis and actions, its row lifts, the rest of the wall dims.
- In the reader, the lesson's track hue becomes a duotone thread through callouts and diagrams drawn on the same dark ground.

## Colors

A cold, blue-black projection room where per-track duotone posters supply the colour and gold is a single, rationed signal.

### Primary
- **Marquee Gold** (`acc`): keyboard focus ring (2px outline, 2px offset); the hovered, focused or open tile's border and under-glow (60% on any hovered tile, full on an expanded one); the primary button's outline and label; the active rail/tab item; the active filter chip and the Deep-mode toggle when on (outline, label and 6% wash, same as the active rail item); the selected segment; the hover colour of text links, the back link, shelf-name links, highlight lesson links, search result titles, deep-dive track headings, glossary letter buttons, "Taught in" source links and Add to my deck; the search field's and lesson form's focus edge and text caret; and "you are here" markers (today's row in the timetable, today's calendar cell, the up-next block's 55% edge, today's and the ready-date square in the streak strip). Also `::selection`. It is not used for headlines (including the interview billboard), milestone tags, difficulty or grade words, the brand subtitle, or prose link text.

### Neutral
- **Night Ground** (`bg`): the page, the rail, input wells, and the ink on gold fills.
- **Booth Surface** (`s1`): resource tiles and the default tile ground, cards, answer wells, nav hover.
- **Raised Surface** (`s2`): inline code, segmented hover, empty streak squares, progress tracks.
- **High Surface** (`s3`): borders on controls (icon buttons, segmented, inputs, grade buttons), scrollbar thumb.
- **Hairline** (`line`): every 1px divider and resting tile/card border.
- **Screen White** (`tx`): primary text and headings.
- **Dim Ink** (`tx2`): secondary text, meta lines, row subtitles, resting nav and links.
- **Faint Ink** (`tx3`): least-important figures, empty states, away rows, inactive tab labels.
- **Reading Ink** (`prose-ink`): body copy in the lesson reader and flashcard backs; slightly softer than `tx` for long reading.
- **Code Well** (`code-well`): code block ground in lessons.
- **Button Edge** (`btn-edge`): the resting outline of secondary buttons and diagram step buttons.
- **Diagram Well** (`diagram-well`): the ground of every diagram frame, the lightbox's SVG panel and the backing behind edge labels; one step lighter than Night Ground so a figure reads as a lit screen inside the page.
- **Diagram Stroke** (`diagram-stroke`): resting node, cell, bar and wire outlines in diagrams.
- **Diagram Edge** (`diagram-edge`): resting connector lines and arrowheads.
- **Diagram Guide** (`diagram-guide`): dashed group frames, sequence lifelines, note boxes and branch outlines.
- **Away Stripe** (`away-stripe`): the darker band in the calendar's away-day hatching and its legend swatch.

### Status
- **Solved Green** (`ok`): learned/done ticks on posters, done buttons, Easy difficulty, "Good" recall grade, synced state, filled streak squares, the fill and edge of fully done calendar days and their progress bar, the "Remember" callout, "correct" nodes and cells in diagrams, and the "In your deck" state of a definition.
- **Medium Amber** (`mid`): Medium difficulty, "Hard" recall grade, warnings, communication spans and the fourth series in diagrams.
- **Hard Coral** (`bad`): Hard difficulty, "Again" recall grade, danger buttons and danger text links (Remove), sync errors, the "Common mistake" (pitfall) callout, "wrong" nodes and cells in diagrams, and diagram render errors.
- **Easy Blue** (`easy-blue`): the "Easy" recall grade word, so the top grade reads as distinct from Good without borrowing gold; also the fallback `--track` hue for diagrams and callouts rendered outside a track. Same hue as the AI Frontier motif.

### Track duotones
Each track owns a dark ground and a light motif colour, defined in `js/data.js` (`TRACKS[].bg` / `.fg`). The ground is used only inside posters and poster tiles; the motif colour is used in posters, the matching syntax hues, and (as `--track`) inside the reader, flashcards and highlight groups. Start Here `#191428`/`#b6a6ff` · DSA Foundations `#0f3b3a`/`#6fd6c3` · DSA Patterns `#0c2f2a`/`#9be89a` · SD Fundamentals `#2e1838`/`#c78be6` · SD Case Studies `#3a1830`/`#f08ac0` · OS `#3a1418`/`#e0785c` · DBMS `#1b1e4a`/`#8c9bff` · Networks `#0e2f44`/`#59b7e8` · OOP & LLD `#17321f`/`#7bd389` · C++ `#1d2633`/`#9fb6d1` · Python for ML `#2e3214`/`#d3d36a` · Math for ML `#3b220f`/`#f0a35e` · ML `#12333a`/`#5fd0e0` · Deep Learning `#301a12`/`#ff8f5a` · GenAI `#2a0f2e`/`#ff6fb1` · AI Frontier `#0d1b33`/`#7fb2ff` · ML Coding Drills `#132530`/`#8fdcff` · Reinforcement Learning `#0f2a22`/`#5fe0a8` · Probabilistic ML `#1a2440`/`#9ab8ff` · Learning Theory `#26203a`/`#c3a6ff` · Vision `#102a33`/`#66d9ef` · Generative Models `#2c1430`/`#f59bd6` · Training LLMs `#2d1a10`/`#ffad6b` · GPUs & LLM Systems `#14261a`/`#8ee06f` · Applied ML `#2a2410`/`#e6d36a` · Interpretability & Evals `#1a1a33`/`#a6a6ff` · Playbook `#33190f`/`#ff9a6b` · Behavioral `#33220f`/`#e8c07d`. The highlight.js theme reuses these motif hues (keywords `#c78be6`, strings `#9be89a`, functions `#59b7e8`, types `#6fd6c3`, meta `#e0785c`).

### Named Rules
**The Rationed Gold Rule.** Gold means "you are touching this, press this, or you are here." It appears on focus and hover edges (with the tile glow), the primary action, the active nav item and active filter chip, the selected segment and position markers; it never colours a headline, tag, grade, brand line or link text, never fills a surface larger than a segmented button, and a screen at rest shows it on at most the primary action, the active nav item, one active filter and one position marker.

**The Posters Carry Colour Rule.** Chrome stays in the blue-black neutrals. On the wall, saturated colour belongs to track duotones inside posters, the poster tile's own ground (which takes the poster's track `bg` so the art sits seamless), the thin per-track progress bars on Progress, and the status hues on small marks. Inside a track-scoped item (a lesson, flashcard or highlight group, or a single search result, definition or deep-dive group) the track's motif hue may thread through as `--track`: callout labels and edges, definition panels and terms, dotted term underlines, diagram highlights, highlight and search marks, the track name in a result's meta line, and the highlight and deep-dive group headings. Text set in the hue is lifted toward white (70–80% hue) for contrast, and panel tints stay faint (5–8% fill, 32–55% edge mix). Where a list mixes tracks (glossary, search definitions) the panel stays neutral and only each term carries its own hue. Never tint a page, rail, row or shelf card with a track colour, and never use a track's dark `bg` outside a poster or its tile.

## Typography

**Display Font:** Bebas Neue (with Oswald, sans-serif)
**Body Font:** Inter (with system-ui, -apple-system, Segoe UI, Roboto)
**Label/Mono Font:** JetBrains Mono (with ui-monospace, Cascadia Mono, Consolas) for figures

**Character:** Marquee caps over a neutral, highly legible grotesk; the condensed face sells "title card", Inter keeps reading and controls calm, and mono figures make times and counts scan like a programme guide. All three are self-hosted woff2 with `font-display: swap`.

### Hierarchy
- **Display** (400, clamp(46px, 6.4vw, 96px), 0.9): the billboard headline, a single display line "Day NN — Topic" with the "Day NN" span in Dim Ink and the topic in Screen White; max 16ch, balanced wrap. Page heads step down to `display-page`; lesson titles to clamp(40px, 5vw, 68px). Phone billboard: clamp(40px, 12vw, 58px).
- **Headline** (400, clamp(26px, 2.6vw, 34px), 1, 0.03em): shelf names above each row; card and panel headings at 26px (including the calendar day panel); the calendar month at 30px; highlight group headings at 28px in the track hue; deep-dive track headings at 28px in the lifted track hue; glossary letter headings at 34px (0.04em) in Dim Ink. The missing-topic heading on Learn steps up to clamp(32px, 4vw, 44px) at 0.02em with balanced wrap.
- **Title** (400, 21px, 1.02, 0.03em, white): poster tile titles, clamped to 4 lines; grows to 26px (problem) or 28px (lesson) when the tile expands. 18px on phone. Block tiles 20px, task tiles 23px, resource tiles 25px.
- **Diagram title** (400, 20px, 1.1, 0.03em): the caps title above every diagram, compare-column headings and the lightbox bar title.
- **Tile number** (400, 44px): the big episode number or difficulty letter on a poster, white at 88% with a soft text shadow. 36px on phone.
- **Body** (400, 15px, 1.5): app text. Hints cap at 70ch.
- **Prose** (400, 16.5px, 1.72, `prose-ink`): lesson reading at a 72ch measure (16px on phone); prose headings switch to Inter 700 (23px / 18px / 16px), not the display face. Callout heads are Inter 700 at the prose size; diagram captions 13.5px `tx2`, step notes 14.5px `tx`. Definition panels in a lesson read at about 16px / 1.62 with the term in Inter 700 at 1.02em; search result titles are Inter 600 at 16.5px over 14px / 1.55 `tx2` snippets; missing-topic route titles are Inter 600 at 18px (16px when folded); the term popover reads at 14.5px / 1.55 with a 16px bold term.
- **Label** (600–700, 10–13px, 0.08–0.16em, uppercase): buttons, rail nav, row subtitles, field labels, tab bar, filter chips (11px, 0.12em), calendar weekday heads and day tags, the diagram Expand pill (11px, 0.08em), the Show/Hide affordance on "Go deeper", and the definition footer links and Add-a-lesson field labels (11.5px, 600, 0.1em). The glossary's letter buttons are the one label set in the display face (Bebas 17px, 0.04em). The brand subtitle under the NIGHTSHIFT wordmark is the widest-tracked use (11px, 0.42em, Dim Ink).
- **Figure** (JetBrains Mono, 0.92em, tabular): every count, time, day number and fraction, inline with the surrounding text. Inside diagrams, mono carries every value: array and matrix cells, tensor shapes and tags, indices, axis ticks, pointer labels and the step counter; other diagram labels are Inter 500–700 at 10–13px. Mono also sets the `/` keyboard hint in the search field (11px) and the lesson-markdown textarea on Add a lesson (13.5px / 1.55).

### Named Rules
**The Titles Are Caps Rule.** Anything that names a thing on the wall (billboard, shelf, poster, panel, diagram) is set in the condensed display face; anything you read for longer than a line is Inter.

**The Figures Line Up Rule.** Numbers are wrapped in the mono figure style wherever they appear, including inside display headlines (where the day number inherits the display face but keeps its own span).

## Layout

Desktop is a fixed 236px left rail (brand lockup, eleven nav items, study-status counts, sync card pinned to the bottom) and a scrolling main column. Below 900px the rail disappears and a five-item bottom tab bar (Today, Learn, Review, Plan, More; 62px tall, safe-area padded) takes over; tiles shrink to 142 × 213.

Every catalogue view is a billboard followed by shelves. The billboard pads 56px top and uses the page gutter (clamp(18px, 3vw, 40px)) on both sides. On Today its right side (min(52%, 820px)) carries a feathered collage of up to four full-height 2:3 posters drawn from tonight's tracks: each overlaps the previous by 56px and fades at both edges, the whole panel fades in from transparent at the left and out across the bottom 30%, at 90% opacity (80% wide at 45% on phone). Shelves are full-bleed horizontal tracks: 12px gap, gutter-aligned scroll padding, proximity snap, hidden scrollbars, and round scroll buttons in the row head that hide when the row doesn't overflow (and on phone). Today orders shelves as Tonight (block tiles, directly under the billboard), On your phone, Re-solve today when problems are due, then one shelf per block, then Carried over. Learn puts a wrapping row of filter chips (8px gap) under its page head, above a Continue shelf and one shelf per track.

Reading surfaces leave the wall. The lesson reader is a 1000px column (plus gutters) in which every prose child is held to 72ch while diagrams, code blocks, tables, compare grids and callouts that contain code, figures or tables take the full 1000px; the reader head, recall questions, learn bar and pager stay at 72ch. Timetable, stats and settings are bordered lists and cards capped at 760–1000px; the highlights list caps at 820px and the calendar at 1100px. Spacing runs on a 4px base with recurring steps of 8, 12, 14, 16, 18, 24 and 28px.

The calendar is a seven-column month grid with 6px gaps (3px on phone) under a row of uppercase weekday heads, a month navigator (round prev/next icon buttons around the 30px caps month, then a small Today button), a legend, and a day panel that opens beneath the grid for the selected date. On phone cells shrink to 62px tall and drop their lesson line and every tag except the interview tag.

On Android (Capacitor) and installed iOS the page runs edge to edge under the system bars (`viewport-fit=cover`). A fixed status scrim the height of the top safe-area inset, in opaque Night Ground, sits above everything but the lightbox (z 35, over the tab bar's 30), so poster shelves never scroll visibly under the clock; the status and navigation bars use light icons (`windowLightStatusBar` and `windowLightNavigationBar` false), theme-color and the native background are Night Ground, and the tab bar is opaque Night Ground with a hairline top. Billboard and page heads add the top inset to 28px of top padding on phone, the reader head to 24px.

Breakpoints: 900px (rail → tab bar, phone tiles, Expand button appears, compare grids stack, term popover becomes a sheet, search field takes the full row, toast rises above the tab bar), 700px (wishlist actions drop under the topic), 600px (Playbook CTA swaps to its short label; Learn's link buttons squeeze into one sideways-scrolling row without icons), `(hover: none)` (the `/` hint hides), and `(hover: hover) and (pointer: fine)` for the focus-expand signature.

Learn's page head carries a find bar under its subline: the search field (up to 560px) beside a row of outlined link buttons (Glossary, Deep dives, Wishlist with a mono count when it has entries, Add a lesson), then the filter chips. Typing a query hides the chips and the whole wall and shows results in a 900px column beneath; clearing it brings the wall back. Glossary, Deep dives, Wishlist and Add a lesson are page-head pages with a back link to Learn; the glossary column caps at 860px, the others at 900px.

## Elevation & Depth

Flat by default. Surfaces separate by tonal step (`bg` → `s1` → `s2`) and 1px hairlines; nothing casts a shadow at rest. Depth appears only as a response to attention: the focused tile gets a gold under-glow plus a dark drop, its row rises 3px, every other row drops to 38% opacity, and the expanded tile's own poster recedes (to 40% on a lesson, 30% on a problem) so the revealed synopsis or controls read cleanly. Every poster tile carries one tile-level scrim between the poster and the text: Night Ground at 72% at the top edge clearing by 22% (behind the number corner), clear through 46%, then rising to 93% at the bottom (behind the title block). Resource tiles, which have no poster, drop it.

### Shadow Vocabulary
- **Tile focus glow** (`box-shadow: 0 18px 40px -14px rgba(255, 200, 87, .28), 0 10px 24px -10px rgba(0, 0, 0, .8)`): the hovered or keyboard-focused lesson or problem tile only.
- **Floating toolbar** (`box-shadow: 0 14px 30px -10px rgba(0, 0, 0, .8)`): the highlight action bar, which appears only while text is selected or a mark is tapped and floats over the reader (bottom-centre above the tab bar on phone, 24px from the bottom on desktop, or beside the selection); the toast uses the same shadow.
- **Popover** (`box-shadow: 0 18px 40px -12px rgba(0, 0, 0, .85), 0 4px 12px -4px rgba(0, 0, 0, .5)`): the term definition popover anchored under (or above) a tapped term on desktop (z 70).
- **Sheet** (`box-shadow: 0 -18px 40px -12px rgba(0, 0, 0, .85)`): the same popover on phone, docked flush on top of the tab bar and casting upward.
- **Deep-dive flash** (`box-shadow: 0 0 0 3px` track at 25%, with a track-hued border): a 2.4s ring that fades off a Go deeper panel opened from the Deep dives index; disabled under reduced motion.
- **Poster numeral lift** (`text-shadow: 0 2px 12px rgba(0, 0, 0, .5)`): the big tile number over poster art.
- **Inset rings** (`box-shadow: inset 0 0 0 1px` gold on today's calendar cell, `inset 0 0 0 2px` Dim Ink on the interview-ready date): state rings drawn inside the cell edge, not elevation.

The diagram lightbox is not a layer over the page but a full-screen takeover in opaque Night Ground (z 80) with hairline-ruled bar and footer; nothing behind it shows through. The toast shares that top layer (z 80) so confirmations stay visible over it.

### Named Rules
**The Spotlight Rule.** Only one thing is lifted at a time: the tile you are on and its row. Everything else dims rather than competing.

**The One Scrim Rule.** Legibility over poster art comes from the tile's single top-and-bottom scrim, never from shade baked into the poster SVG or a second overlay.

## Shapes

Gently rounded, never pill-shaped except where a control is genuinely circular, with one exception: the diagram Expand button floating over a figure is a full pill (999px). Tiles, posters, cards, code blocks, calendar cells, flash panels, the toast and the Add-a-lesson input and textarea use 8px; reader panels use 10px (callouts, definition panels, the term popover, diagram frames and compare columns, the lightbox SVG panel, highlight cards and the highlight bar, the calendar day panel, the learn bar and the settings form card); buttons, nav items, filter and suggestion chips, the search field, glossary letter buttons, settings inputs, segmented controls and lesson `details` use 6px; chips, milestone and calendar tags, the `/` key hint, search result thumbnails, inline code and streak squares 4px; highlight and search marks and calendar legend swatches 3px; the review flash card 12px, and the phone term sheet 12px on its top corners only (square at the bottom where it meets the tab bar); scroll arrows, icon buttons and the done tick are circles. Inside diagrams, group frames round at 12px, branch cards at 10px, array cells and spans at 4px, matrix cells and bars at 3px. Borders are 1px everywhere; focus is a 2px outline. Away days use a 135° stripe instead of a colour: a white hairline at 2.5% every 8px in timetable rows, 3px Raised Surface / Night Ground bands in streak squares, and 8px Booth Surface / Away Stripe bands in calendar cells.

## Components

### Buttons
Outlined, uppercase, quiet until they matter.
- **Shape:** gently rounded (6px), 1px outline, 40px tall (48px large, 32px small).
- **Primary:** transparent with a gold outline and gold label; leads with a filled play icon when it starts something. Hover adds a 10% gold wash.
- **Secondary:** transparent with a `btn-edge` outline and white label; hover brightens the outline to `tx2`.
- **Done state:** green outline at 50%, green label, 8% green wash, with a check icon.
- **Danger:** coral outline at 50%, coral label.
- **Text link button:** underlined `tx2` at 12px, gold on hover. Pager buttons drop the uppercase for lesson titles.
- **Icon button:** 34px circle, `s3` outline, `tx2` icon at 16px.

### Chips
- **Style:** 4px corners, `s2` at 90% behind `tx2` text, 11px/600, nowrap; optional 12px icon.
- **State:** green or amber text for learned/warning. Milestone tags are the outlined variant (`s3` border, uppercase 10.5px, `tx2`); the emphasised milestone steps up to `tx` text on a `tx2` border, not gold. Milestone task tiles take a `tx3` edge.

### Filter chips
Square-cornered uppercase tabs, not pills: 34px tall, 6px corners, 1px `s3` outline, transparent, `tx2` label at 11px/600 with 0.12em tracking. Hover brightens the label to `tx` and the outline to `tx3`; the active chip takes the active-nav treatment (gold label, gold outline, 6% gold wash). Learn uses them as a single-select track-group filter (All, Method, DSA, System Design, CS Core, AI, AI · Expert, Career, Interview); the reader reuses the same chip as the Deep-mode toggle (`aria-pressed`), beside a `tx2` hint at 12.5px.

### Segmented control
Joined 6px group with `s3` dividers; options in `tx2`, hover on `s2`, selected option filled gold with `bg` ink. Used for confidence ratings (Shaky / Okay / Solid) on problem tiles and, in a large uppercase variant (12px 20px padding), in the lesson reader's learn bar.

### Cards / Containers
- **Corner Style:** 8–12px.
- **Background:** `s1` on the `bg` ground.
- **Shadow Strategy:** none (see Elevation).
- **Border:** 1px `line`.
- **Internal Padding:** 16px (template cards), 20–22px (learn bar, settings form), 28px (flash card; 20px on phone).

### Inputs / Fields
- **Style:** 44px tall, 6px corners, `s3` outline, `bg` well, Inter 15px. Labels above in the uppercase label style.
- **Focus:** border turns gold; the explain-it-back textarea uses the same treatment on `s1`.
- **Search field:** a label-wrapped field 46px tall, 6px corners, `btn-edge` outline on Booth Surface, a leading 18px search icon in `tx2`, Inter 16px input with a gold caret and `tx3` placeholder, the native clear button removed, and a trailing `/` key hint (mono 11px, `tx3`, 4px `s3`-outlined box) that hides on touch-only devices. The whole field's edge turns gold while the input has focus. `/` or Ctrl/⌘-K focuses it. The glossary reuses it as a "Filter terms" field without the hint.
- **Add-a-lesson fields:** stacked label-over-input fields with 11.5px uppercase `tx2` labels; inputs 46px, textarea at least 280px in mono 13.5px / 1.55; both 8px corners, `s3` outline on Booth Surface, gold caret, gold edge on focus.

### Navigation
Rail items are uppercase 13px/600 with 0.14em tracking and a 20px authored icon; resting `tx2`, hover `tx` on `s1`, active gold text with a 1px gold outline and a 6% gold wash. The rail carries eleven destinations (Today, Learn, Review, Timetable, Playbook, Calendar, Highlights, Problems, Resources, Progress, Settings). The phone tab bar is opaque Night Ground with a hairline top, five items with 10.5px uppercase labels in `tx3`, active in gold; More opens a bordered list of the remaining destinations (Playbook first). Icons are authored on a 24px grid with a 1.75 stroke, round caps and joins.

### Links
Inline links keep their text colour (Screen White in prose) and carry a 3px-offset underline in gold at 50–60%; hover turns utility links gold. Collapsible summaries in lessons are white 600 with a `tx3` underline.

### Poster Tile (signature)
The unit of the wall. A 168 × 252 (2:3) tile whose ground is the track's `bg`, with an authored SVG poster on it: track ground, seeded motif in the track's light colour, placed in the upper zone below the number corner. Lesson and problem posters are anchored top-left at their natural 2:3 size (`xMinYMin meet`), so when the tile widens the extra width is the same track ground and the poster never crops or stretches. The tile's single scrim sits over the poster. Top-left carries the episode number (or the E/M/H difficulty letter at 40px in its status colour for problems); bottom carries the caps title, a meta row of chips and mono figures, and a hidden synopsis or action strip. Done tiles show a 22px green disc with a dark check at top-right.
- **Focus/hover (pointer devices):** lesson and problem tiles widen to 380px, border and glow turn gold, the title grows, the poster recedes to 40% (lesson) or 30% (problem), and the synopsis (lesson) or controls (problem) fade in; its row lifts 3px while other rows dim to 38%. Any other hovered tile takes a 60% gold edge.
- **Problem tiles:** poster tiles on the DSA Patterns ground, seeded by slug. Controls (Shaky/Okay/Solid segment on an 85% Night Ground backing, Open on LeetCode, error-log link) reveal on hover or focus-within; on touch a tap toggles `open`, widening to 300px (250 × 300 on phone) with a gold edge and the poster at 30%.
- **Variants:** task tiles (260 wide, 220 on phone; poster cropped to fill at 45%; small Mark done button; milestones `tx3`-edged); resource tiles (288 × 230, no poster, no scrim, type and source line).
- **Motif variants:** each track has one motif (moon, array, tree, boxes, fanout, CPU Gantt, B-tree, packet arcs, class boxes, braces, NumPy bracket, contour descent, scatter fit, neurons, attention triangle, rays, code, RL loop, bell curves, generalisation bound, image patches, diffusion noise, loss curve, GPU grid, funnel, interpretability lens, target, quotes) drawn from a per-item seed. Four motifs also pick one of four compositions by `v = n % 4` (lesson index; hashed for non-numeric keys): moon (crescent, cratered full moon, moon setting behind a horizon, crescent with a constellation), code (indented lines, terminal prompt with cursor, braces around a block, diff), loop (agent ⇄ environment, grid-world path, reward curve, action tree) and target (rings with a dart, staircase, offer letter with a check, summit with a flag). Every variant keeps the 200 × 300 viewBox, the track ground and the upper-zone placement.

### Block Tile
The Tonight row's unit: a 270 × 170 landscape tile (230 × 150 on phone) on its block's track ground. Text holds the left side (mono time top-left, 20px caps title, meta with mono duration and done fraction, an "Up next" chip); the right 46% is an art panel with the cropped poster fading in from transparent over its first 40%. The next undone block has a 55% gold edge; hover takes the full gold edge. Tapping jumps to that block's shelf.

### Billboard
The featured-title header: one display line "Day NN — Topic" (day in Dim Ink, mono-span number in the display face), a `tx2` subline with date, phase, planned hours and the next lesson, a dot-separated meta row of mono counts, then a large primary button and optional secondary, with the feathered poster collage on the right. Away and interview states reuse it without art (away dims the headline to `tx2`; interview stays white).
- **Playbook billboard:** the same billboard with "Land the job" as its headline, a `tx2` subline, and a collage of three Playbook posters showing the first three target compositions (rings, staircase, offer letter); 36px bottom padding before the All chapters shelf. Its single large primary button reads "Read: <next chapter>" and swaps to "Read chapter NN" at 600px and below. The chapter shelf below is ordinary lesson tiles whose posters cycle the four target compositions.

### Callouts
Lesson asides authored as `> [!KIND] Title` blockquotes and rendered as bordered panels: 10px corners, 14px 18px padding, Booth Surface with a hairline edge, held to 72ch. The head is one inline line in Inter 700, "Kind: Title": the kind label in its hue, a `tx3` colon, the title in Screen White; when the heading just above already says the kind, the label drops and only the title shows. Kinds are In 30 seconds, Key idea, Analogy, Worked example, Common mistake, Remember, Go deeper, The math, Interview angle, Try it, Read the code and Why it matters.
- **Track-hued:** In 30 seconds (track-mixed edge at 55%, 8% track fill, track label, 1.02em text), Key idea (40% track edge, track label), Analogy and Why it matters (track label on a neutral panel), Go deeper (35% track edge, 5% track fill, track label).
- **Neutral:** Worked example, The math, Interview angle, Try it, Read the code (Dim Ink label, neutral panel).
- **Status:** Common mistake (coral edge at 45%, 5% coral fill, coral label); Remember (green edge at 45%, 5% green fill, green label).
- **Go deeper:** a collapsible `details`; the title is underlined in `tx3`, and a right-aligned "OPTIONAL · SHOW" / "HIDE" affordance (11px, 700, 0.12em, uppercase, track hue) replaces the disclosure marker. Deep mode opens every one by default. Opened from the Deep dives index, the panel scrolls to the top of the view and flashes (see Elevation).
- **Width:** a callout that contains a code block, diagram or table widens to the full reader width like a bare code block, while its prose children stay at 72ch.

### Diagrams
Lesson figures are authored as JSON in a `diagram` code fence and drawn by `js/diagrams.js` into inline SVG, in 13 SVG types (flow, sequence, stack, array, tree, graph, matrix, plot, bars, timeline, cycle, mindmap, nn) plus an HTML compare grid. The palette is a track-hue duotone on Diagram Well: neutral nodes and cells on Booth Surface with Diagram Stroke outlines, Diagram Edge connectors, dashed Diagram Guide groups and lifelines; anything highlighted takes the lesson's `--track` hue (2–2.2px stroke, 14% track fill on nodes, 22% on cells, solid on bars and spans, with Night Ground text on filled spans and dense heat cells), correct and wrong states borrow green and coral at 14–18%, and dimmed elements drop to 32%. Heatmaps fill matrix cells with the track hue at data-driven opacity; plot series run track, Dim Ink, Easy Blue, Amber, Green in that order.
- **Frame:** a Bebas 20px title row (`dg-head`) above a horizontally scrollable well (1px hairline, 10px corners); the SVG renders at its natural width, centred, and shrinks to fit. Captions follow in 13.5px `tx2` at 72ch.
- **Steppers:** multi-frame diagrams get a step row: outlined Prev/Next buttons (34px, 6px, Button Edge, 12px uppercase), a range slider tinted with the track hue, and a mono "n / N" counter; a 14.5px `tx` note under the figure narrates each step.
- **Compare:** equal columns of Booth Surface cards (10px corners, Bebas 20px heads, 14.5px bullet lists), the highlighted column edged in the track hue, an optional `tx2` verdict line closing each column; one column on phone.

### Diagram viewer
On phone only, each diagram's title row carries an Expand pill (30px tall, `s3` outline, Night Ground at 85%, 11px/600 uppercase `tx2`). It opens a full-screen lightbox in opaque Night Ground: a top bar with the diagram title in Bebas 20px and two small outlined buttons, "Actual size" (toggling to "Fit to screen") and "Close"; a body that opens fit-to-width with pinch-zoom and panning, the SVG on its Diagram Well panel; and a hairline-topped footer with the caption, the step note and Prev / n / N / Next when the diagram steps. "Actual size" renders the SVG at its natural pixel width for panning. Bar and footer pad for the safe-area insets.

### Highlights
Selected lesson text can be marked: a highlight is a `mark` in the lesson's track hue at 30% (45% on hover; pink on GenAI, cyan on ML), 3px corners, cloned across line breaks, with the text colour unchanged. Selecting text or tapping a mark raises the floating highlight bar (Booth Surface at 97%, `s3` outline, 10px corners, 8px padding, the floating-toolbar shadow). The Highlights page lists marks grouped by track (Bebas 28px heading in the track hue) and lesson (600-weight link with a chevron, gold on hover); each mark sits in a Booth Surface card (10px corners, 12px 16px padding) as a 15.5px quotation, with an optional `tx2` note, an optional flashcard line led by a Flashcard chip, and underlined `tx2` text actions (Add note, Make flashcard, Remove) 16px apart.

### Calendar
Every plan day as a month grid of Booth Surface cells (min 104px tall, 8px padding, 8px corners, hairline edge; hover lifts the edge to `tx3`). Each cell stacks the date (13px/600; Dim Ink once past and not complete), up to three lines of the day's topic in 12.5px `tx2`, small outlined uppercase tags (10px/700, `s3` edge; the interview tag inverted to Night Ground on Screen White), and a 4px green progress bar on Raised Surface that fills as blocks finish. States: today gets a gold edge and a 1px inset gold ring; a fully done day takes a 10% green fill and 45% green edge; away days hatch in 8px Booth Surface / Away Stripe bands with `tx3` text; the interview-ready date gets a 2px inset Dim Ink ring; days outside the plan fade to 45%; the selected day takes a Dim Ink edge. A legend of 14px swatches (3px corners) names Today, All blocks done, Away and Interview-ready target. Tapping a day opens the day panel below the grid: a Booth Surface card (10px corners, 16px padding) with the date in Bebas 26px, a `tx2` hint line, hairline-ruled rows of mono time, block title and mono done fraction (done blocks dim to `tx2`), and a small primary "Open this day" button. A compact variant (54px cells, no topic lines or milestone tags) links each date straight to its day.

### Learn search
Search replaces the wall with an index of everything, without leaving Learn.
- **Count line:** 14px `tx2` with mono numbers ("47 lessons and 1 definition for …"), capped at the best 40 lessons.
- **Definitions first:** up to six matching definitions in one definition panel at 15px / 1.6, each with its "Track · Lesson" source link, before any lesson row.
- **Result rows:** hairline-topped rows (14px 6px padding) in a 48px + fluid grid: a 48 × 72 poster thumbnail (the lesson's poster, 4px corners, hairline edge), then the lesson title (Inter 600, 16.5px), a two-line `tx2` snippet at 14px / 1.55 around the match, and a 12.5px `tx2` meta line with the track name in its lifted hue (600) and mono minutes. Matches in the snippet are marks in the track hue at 30% with Screen White text and 3px corners. Hover lays Booth Surface under the row and turns the title gold.
- **Landing:** opening a result jumps into the lesson at the first match, opens any folded parent, and marks it with a find-hit: the track hue held at 45% for the first 55% of 5 seconds, then easing to 16%, with white text (static under reduced motion).
- **Fallback:** results end with a folded "Not what you needed?" disclosure (14px `tx2`, `tx3` underline, gold on hover) holding the compact missing-topic routes.

### Missing topic
When nothing matches, the results column becomes a page of its own: a display heading ("Nothing on “…” yet"), a 14px `tx2` lead-in, a wrap of suggestion chips (the filter chip in sentence case: 13.5px / 500 Screen White, 7px 12px padding, wrapping to two lines when long), then three routes separated by hairlines (20px 0 22px). Each route is an Inter 600 18px title led by a 20px `tx2` icon, a 14.5px / 1.6 `tx2` paragraph held to 68ch, and a row of outlined buttons; across the three routes only "Copy tutor prompt" is primary, the rest are secondary with external-link icons. When a suggestion is a confident near-match (a typo), the heading reads "No exact match for “…”", the chips lead under "Did you mean:", and the routes fold into a "Still not it? Learn it another way" disclosure in their compact size (14px 0 16px, 16px titles).

### Definitions
Lesson terms are authored as `> [!DEF] Term` blocks and render as dictionary entries; consecutive blocks share one panel. In lessons the panel is written right after the TL;DR.
- **Panel:** 10px corners, a 5% track-tinted Booth Surface fill and a 32% track-mixed edge (neutral Dim Ink mix outside a track); entries are 13px 18px 14px with hairlines between.
- **Entry:** the term in Inter 700 at 1.02em, lifted track hue (70% hue toward white); the definition in Screen White; an "Example:" line beneath in `tx2` at 0.94em with the label upright and 600.
- **Footer:** "Track · Lesson ›" source link and "Add to my deck" (a review-card icon) in the 11.5px uppercase label style, `tx2`, gold on hover; once added it becomes a green "In your deck" with a check. An optional 12.5px `tx3` "Also in …" line lists other lessons that define the term.
- **Terms in prose:** up to 40 first mentions per lesson of terms defined elsewhere become inline buttons with no chrome: a 1.5px dotted underline in the track hue at 75%, 3px offset, help cursor, text lifting to the track hue on hover. Terms the lesson defines itself, code, math, headings, links and callout heads are skipped.
- **Term popover:** tapping a term opens a Booth Surface card (min(380px, 100vw − 24px), 14px 16px padding, `s3` edge, 10px corners, popover shadow) with the term in 16px bold lifted hue, a circular close button, the definition at 14.5px / 1.55 and the footer reading "Taught in Track · Lesson". On desktop it anchors 10px under the term (above it when there is no room) and stays inside the main column; at 900px and below it docks as a full-width sheet flush on top of the tab bar.

### Glossary
Every definition in one A–Z page: a page head with back link, a mono term count, the search field as a "Filter terms" box, and a wrapping row of 32px square letter buttons (6px, `s3` edge, Bebas 17px `tx2`, gold text and edge on hover) that jump to their section. Each letter section opens with a 34px Dim Ink Bebas letter over one neutral definition panel whose entries each carry their own track hue; sections fill in only as they near the viewport, holding their height until then. Filtering swaps the sections for a count line and a single panel of matches (terms first, then definitions that mention the query, up to 120).

### Deep dives index
Every Go deeper aside gathered by track: a page head with ML & AI / Every track scope chips, then per-track groups with a 28px Bebas heading link in the lifted track hue (gold on hover) and a muted 14px mono count, over the standard hairline lesson list (mono number, the aside's title with its lesson in a 12.5px `tx2` sub-line, and a green "Lesson learned" chip when done).

### Wishlist and Add a lesson
The wishlist is a hairline-ruled list of topics: each row is the topic (500) over a 12.5px `tx2` added date, with small outlined actions on the right (Search again, Tutor prompt, Paste lesson, and a coral danger Remove) that drop below the topic under 700px; the page's one primary is "Copy the list". Add a lesson is a two-field form (title input, mono markdown textarea) with "Save lesson" as the primary and "Copy tutor prompt" beside it.

### Toast
A one-line confirmation: Raised Surface, `s3` edge, 8px corners, 11px 16px padding, 14px Screen White, the floating-toolbar shadow, centred 28px from the bottom (80px plus the safe inset on phone). It rises 12px and fades in (0.25s opacity, 0.35s transform on the house ease), holds 2.6 seconds and fades out; it is a status region, never interactive.

### Recall grades
A four-across grid (two-across on phone) of outlined 8px buttons; the uppercase grade word carries its hue (Again coral, Hard amber, Good green, Easy blue), the interval sits below in faint mono.

## Do's and Don'ts

### Do:
- **Do** build every new catalogue surface as a billboard plus horizontal poster shelves, with 168 × 252 tiles, a 12px gap and gutter-aligned snap scrolling.
- **Do** draw new poster art as an authored SVG duotone from the track's `bg`/`fg` pair with a subject motif in the upper zone below the number corner, seeded per item; leave legibility to the tile's CSS scrim.
- **Do** set a poster tile's ground to its track `bg` and anchor lesson and problem posters top-left (`xMinYMin meet`) so an expanded tile stays seamless.
- **Do** keep gold to focus and hover edges with the tile glow, the primary action, the active nav item, the selected segment and "you are here" markers.
- **Do** set every count, time and day number in the tabular mono figure style.
- **Do** express depth only on attention: the tile focus glow, the 3px row lift and the 38% dim, all on the `cubic-bezier(.16, 1, .3, 1)` ease and disabled under reduced motion.
- **Do** keep reading surfaces in Inter at 16.5px / 1.72 on a 72ch measure, with Inter bold for in-lesson headings, inside the 1000px reader where diagrams, code, tables and code-bearing callouts take the full width.
- **Do** draw lesson figures through the JSON diagram engine: neutral structure on Diagram Well, the lesson's track hue only on what the reader should look at, mono for every value, a Bebas title row and a `tx2` caption.
- **Do** write asides as typed callouts with the inline "Kind: Title" head; keep track hue for teaching kinds, coral for Common mistake, green for Remember, and put optional depth behind Go deeper.
- **Do** keep the phone shell opaque at both edges: the Night Ground status scrim above, the opaque tab bar below, light system-bar icons.
- **Do** define a term before a lesson leans on it, with a `[!DEF]` dictionary entry (term in the lifted track hue, an Example line in `tx2`), and let other lessons reach it through dotted term buttons and the popover rather than repeating it.
- **Do** keep a page to one gold primary even when it offers many routes: the missing-topic page has three routes and one primary, "Copy tutor prompt".

### Don't:
- **Don't** turn the plan into a white-card tracker with progress rings; progress is told by finished posters, done ticks, mono fractions and thin bars.
- **Don't** fill large surfaces with gold or use it on headlines, tags, grade words, the brand line or link text.
- **Don't** tint chrome (pages, rail, rows, shelf cards) with track colours, let track tints on reader panels exceed a faint wash, or add gradients outside posters, the tile scrim, the billboard and block-art masks and the away-day stripes.
- **Don't** bake shade rects into poster SVGs; one CSS scrim per tile does that job.
- **Don't** put shadows on tiles or cards at rest; the only other shadows belong to transient floating layers (the highlight bar, the term popover or sheet, the toast) and the fading deep-dive flash.
- **Don't** use stock photography, emoji or icon-font glyphs; icons are authored SVG on the 24px / 1.75-stroke grid.
- **Don't** add small uppercase kicker lines above headlines; headlines stand alone, and the day number belongs inside the billboard headline.
