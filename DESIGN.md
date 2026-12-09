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
---

# Design System: NIGHTSHIFT

## Overview

**Creative North Star: "The Late Show Catalogue"**

The study plan is a streaming service you open at 21:00. Every track is a horizontal shelf of poster tiles; tonight is the featured title in a billboard whose right side is a feathered collage of tonight's posters, with the Tonight row of block tiles directly beneath it. The room is dark, the posters carry all the colour, and a single marquee gold marks what you are touching, what to press next and where you are. Nothing looks like a tracker: progress is told through finished titles, carried-over shelves and a tick on the poster, not rings or dashboards.

Density is catalogue-dense on the wall (rows of 168 × 252 posters, 12px apart, scrolling sideways) and generous in the reader, where Inter at 16.5px on a 72ch measure takes over. Condensed caps (Bebas Neue) are the voice of every title; Inter carries everything you read or operate; JetBrains Mono carries every figure so counts and times line up.

Each poster is authored, not sourced: an SVG duotone drawn on the track's own ground with a subject motif (B-tree keys, a CPU Gantt, packet arcs, an attention heatmap, a NumPy bracket), seeded per lesson so a shelf reads as a series with variation. Motifs sit in the poster's upper zone, below the number corner, leaving the lower half to the title. The tile behind each poster takes the same track ground, so a widened tile reads as one continuous poster. Depth comes from the poster art, one shared scrim and the hover lift, never from shadowed cards at rest.

**Key Characteristics:**
- Near-black blue ground with three stepped surfaces; posters are the only saturated colour.
- One gold accent (#ffc857 via `acc`) for focus and hover edges, the primary action, the active nav item and "you are here" markers; never on headlines, tags or grades.
- Condensed caps for titles, Inter for reading and controls, tabular mono for every number.
- Horizontal poster shelves with snap scrolling; billboard + rows on every catalogue view.
- Signature interaction: the focused tile widens to reveal its synopsis and actions, its row lifts, the rest of the wall dims.

## Colors

A cold, blue-black projection room where per-track duotone posters supply the colour and gold is a single, rationed signal.

### Primary
- **Marquee Gold** (`acc`): keyboard focus ring (2px outline, 2px offset); the hovered, focused or open tile's border and under-glow (60% on any hovered tile, full on an expanded one); the primary button's outline and label; the active rail/tab item; the selected segment; the hover colour of text links, the back link and shelf-name links; and "you are here" markers (today's row in the timetable, the up-next block's 55% edge, today's and the ready-date square in the streak strip). Also `::selection`. It is not used for headlines (including the interview billboard), milestone tags, difficulty or grade words, the brand subtitle, or prose link text.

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
- **Button Edge** (`btn-edge`): the resting outline of secondary buttons.

### Status
- **Solved Green** (`ok`): learned/done ticks on posters, done buttons, Easy difficulty, "Good" recall grade, synced state, filled streak squares.
- **Medium Amber** (`mid`): Medium difficulty, "Hard" recall grade, warnings.
- **Hard Coral** (`bad`): Hard difficulty, "Again" recall grade, danger buttons, sync errors.
- **Easy Blue** (`easy-blue`): the "Easy" recall grade word only, so the top grade reads as distinct from Good without borrowing gold. Same hue as the AI Frontier motif.

### Track duotones
Each track owns a dark ground and a light motif colour, defined in `js/data.js` (`TRACKS[].bg` / `.fg`) and used only inside posters and the matching syntax hues. Start Here `#191428`/`#b6a6ff` · DSA Foundations `#0f3b3a`/`#6fd6c3` · DSA Patterns `#0c2f2a`/`#9be89a` · SD Fundamentals `#2e1838`/`#c78be6` · SD Case Studies `#3a1830`/`#f08ac0` · OS `#3a1418`/`#e0785c` · DBMS `#1b1e4a`/`#8c9bff` · Networks `#0e2f44`/`#59b7e8` · OOP & LLD `#17321f`/`#7bd389` · C++ `#1d2633`/`#9fb6d1` · Python for ML `#2e3214`/`#d3d36a` · Math for ML `#3b220f`/`#f0a35e` · ML `#12333a`/`#5fd0e0` · Deep Learning `#301a12`/`#ff8f5a` · GenAI `#2a0f2e`/`#ff6fb1` · AI Frontier `#0d1b33`/`#7fb2ff` · Behavioral `#33220f`/`#e8c07d`. The highlight.js theme reuses these motif hues (keywords `#c78be6`, strings `#9be89a`, functions `#59b7e8`, types `#6fd6c3`, meta `#e0785c`).

### Named Rules
**The Rationed Gold Rule.** Gold means "you are touching this, press this, or you are here." It appears on focus and hover edges (with the tile glow), the primary action, the active nav item, the selected segment and position markers; it never colours a headline, tag, grade, brand line or link text, never fills a surface larger than a segmented button, and a screen at rest shows it on at most the primary action, the active nav item and one position marker.

**The Posters Carry Colour Rule.** Chrome stays in the blue-black neutrals. Saturated colour belongs to track duotones inside posters, the poster tile's own ground (which takes the poster's track `bg` so the art sits seamless), the thin per-track progress bars on Progress, and the status hues on small marks; never tint a card, row or page background with a track colour.

## Typography

**Display Font:** Bebas Neue (with Oswald, sans-serif)
**Body Font:** Inter (with system-ui, -apple-system, Segoe UI, Roboto)
**Label/Mono Font:** JetBrains Mono (with ui-monospace, Cascadia Mono, Consolas) for figures

**Character:** Marquee caps over a neutral, highly legible grotesk; the condensed face sells "title card", Inter keeps reading and controls calm, and mono figures make times and counts scan like a programme guide. All three are self-hosted woff2 with `font-display: swap`.

### Hierarchy
- **Display** (400, clamp(46px, 6.4vw, 96px), 0.9): the billboard headline, a single display line "Day NN — Topic" with the "Day NN" span in Dim Ink and the topic in Screen White; max 16ch, balanced wrap. Page heads step down to `display-page`; lesson titles to clamp(40px, 5vw, 68px). Phone billboard: clamp(40px, 12vw, 58px).
- **Headline** (400, clamp(26px, 2.6vw, 34px), 1, 0.03em): shelf names above each row; card and panel headings at 26px.
- **Title** (400, 21px, 1.02, 0.03em, white): poster tile titles, clamped to 4 lines; grows to 26px (problem) or 28px (lesson) when the tile expands. 18px on phone. Block tiles 20px, task tiles 23px, resource tiles 25px.
- **Tile number** (400, 44px): the big episode number or difficulty letter on a poster, white at 88% with a soft text shadow. 36px on phone.
- **Body** (400, 15px, 1.5): app text. Hints cap at 70ch.
- **Prose** (400, 16.5px, 1.72, `prose-ink`): lesson reading at a 72ch measure; prose headings switch to Inter 700 (23px / 18px / 16px), not the display face.
- **Label** (600, 11–13px, 0.1–0.16em, uppercase): buttons, rail nav, row subtitles, field labels, tab bar. The brand subtitle under the NIGHTSHIFT wordmark is the widest-tracked use (11px, 0.42em, Dim Ink).
- **Figure** (JetBrains Mono, 0.92em, tabular): every count, time, day number and fraction, inline with the surrounding text.

### Named Rules
**The Titles Are Caps Rule.** Anything that names a thing on the wall (billboard, shelf, poster, panel) is set in the condensed display face; anything you read for longer than a line is Inter.

**The Figures Line Up Rule.** Numbers are wrapped in the mono figure style wherever they appear, including inside display headlines (where the day number inherits the display face but keeps its own span).

## Layout

Desktop is a fixed 236px left rail (brand lockup, eight nav items, study-status counts, sync card pinned to the bottom) and a scrolling main column. Below 900px the rail disappears and a five-item bottom tab bar (62px tall, safe-area padded) takes over; tiles shrink to 142 × 213.

Every catalogue view is a billboard followed by shelves. The billboard pads 56px top and uses the page gutter (clamp(18px, 3vw, 40px)) on both sides. On Today its right side (min(52%, 820px)) carries a feathered collage of up to four full-height 2:3 posters drawn from tonight's tracks: each overlaps the previous by 56px and fades at both edges, the whole panel fades in from transparent at the left and out across the bottom 30%, at 90% opacity (80% wide at 45% on phone). Shelves are full-bleed horizontal tracks: 12px gap, gutter-aligned scroll padding, proximity snap, hidden scrollbars, and round scroll buttons in the row head that hide when the row doesn't overflow (and on phone). Today orders shelves as Tonight (block tiles, directly under the billboard), On your phone, Re-solve today when problems are due, then one shelf per block, then Carried over.

Reading surfaces leave the wall: the reader is a single column capped at 72ch plus gutters; timetable, stats and settings are bordered lists and cards capped at 760–1000px. Spacing runs on a 4px base with recurring steps of 8, 12, 14, 18, 24 and 28px.

## Elevation & Depth

Flat by default. Surfaces separate by tonal step (`bg` → `s1` → `s2`) and 1px hairlines; nothing casts a shadow at rest. Depth appears only as a response to attention: the focused tile gets a gold under-glow plus a dark drop, its row rises 3px, every other row drops to 38% opacity, and the expanded tile's own poster recedes (to 40% on a lesson, 30% on a problem) so the revealed synopsis or controls read cleanly. Every poster tile carries one tile-level scrim between the poster and the text: Night Ground at 72% at the top edge clearing by 22% (behind the number corner), clear through 46%, then rising to 93% at the bottom (behind the title block). Resource tiles, which have no poster, drop it.

### Shadow Vocabulary
- **Tile focus glow** (`box-shadow: 0 18px 40px -14px rgba(255, 200, 87, .28), 0 10px 24px -10px rgba(0, 0, 0, .8)`): the hovered or keyboard-focused lesson or problem tile only.
- **Poster numeral lift** (`text-shadow: 0 2px 12px rgba(0, 0, 0, .5)`): the big tile number over poster art.

### Named Rules
**The Spotlight Rule.** Only one thing is lifted at a time: the tile you are on and its row. Everything else dims rather than competing.

**The One Scrim Rule.** Legibility over poster art comes from the tile's single top-and-bottom scrim, never from shade baked into the poster SVG or a second overlay.

## Shapes

Gently rounded, never pill-shaped except where a control is genuinely circular. Tiles, posters, cards, code blocks and flash panels use 8px; buttons, nav items, inputs and segmented controls 6px; chips, milestone tags, inline code and streak squares 4px; the settings form card and learn bar 10px; the review flash card 12px; scroll arrows and the done tick are circles. Borders are 1px everywhere; focus is a 2px outline. Away days use a 135° hairline stripe (`rgba(255,255,255,.025)` every 8px) instead of a colour.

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

### Navigation
Rail items are uppercase 13px/600 with 0.14em tracking and a 20px authored icon; resting `tx2`, hover `tx` on `s1`, active gold text with a 1px gold outline and a 6% gold wash. The phone tab bar is 96% `bg` with a hairline top, 10.5px uppercase labels in `tx3`, active in gold. Icons are authored on a 24px grid with a 1.75 stroke, round caps and joins.

### Links
Inline links keep their text colour (Screen White in prose) and carry a 3px-offset underline in gold at 50–60%; hover turns utility links gold. Collapsible summaries in lessons are white 600 with a `tx3` underline.

### Poster Tile (signature)
The unit of the wall. A 168 × 252 (2:3) tile whose ground is the track's `bg`, with an authored SVG poster on it: track ground, seeded motif in the track's light colour, placed in the upper zone below the number corner. Lesson and problem posters are anchored top-left at their natural 2:3 size (`xMinYMin meet`), so when the tile widens the extra width is the same track ground and the poster never crops or stretches. The tile's single scrim sits over the poster. Top-left carries the episode number (or the E/M/H difficulty letter at 40px in its status colour for problems); bottom carries the caps title, a meta row of chips and mono figures, and a hidden synopsis or action strip. Done tiles show a 22px green disc with a dark check at top-right.
- **Focus/hover (pointer devices):** lesson and problem tiles widen to 380px, border and glow turn gold, the title grows, the poster recedes to 40% (lesson) or 30% (problem), and the synopsis (lesson) or controls (problem) fade in; its row lifts 3px while other rows dim to 38%. Any other hovered tile takes a 60% gold edge.
- **Problem tiles:** poster tiles on the DSA Patterns ground, seeded by slug. Controls (Shaky/Okay/Solid segment on an 85% Night Ground backing, Open on LeetCode, error-log link) reveal on hover or focus-within; on touch a tap toggles `open`, widening to 300px (250 × 300 on phone) with a gold edge and the poster at 30%.
- **Variants:** task tiles (260 wide, 220 on phone; poster cropped to fill at 45%; small Mark done button; milestones `tx3`-edged); resource tiles (288 × 230, no poster, no scrim, type and source line).

### Block Tile
The Tonight row's unit: a 270 × 170 landscape tile (230 × 150 on phone) on its block's track ground. Text holds the left side (mono time top-left, 20px caps title, meta with mono duration and done fraction, an "Up next" chip); the right 46% is an art panel with the cropped poster fading in from transparent over its first 40%. The next undone block has a 55% gold edge; hover takes the full gold edge. Tapping jumps to that block's shelf.

### Billboard
The featured-title header: one display line "Day NN — Topic" (day in Dim Ink, mono-span number in the display face), a `tx2` subline with date, phase, planned hours and the next lesson, a dot-separated meta row of mono counts, then a large primary button and optional secondary, with the feathered poster collage on the right. Away and interview states reuse it without art (away dims the headline to `tx2`; interview stays white).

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
- **Do** keep reading surfaces in Inter at 16.5px / 1.72 on a 72ch measure, with Inter bold for in-lesson headings.

### Don't:
- **Don't** turn the plan into a white-card tracker with progress rings; progress is told by finished posters, done ticks, mono fractions and thin bars.
- **Don't** fill large surfaces with gold or use it on headlines, tags, grade words, the brand line or link text.
- **Don't** tint chrome (cards, rows, page) with track colours or add gradients outside posters, the tile scrim, the billboard masks and the away-day stripe.
- **Don't** bake shade rects into poster SVGs; one CSS scrim per tile does that job.
- **Don't** put shadows on tiles or cards at rest.
- **Don't** use stock photography, emoji or icon-font glyphs; icons are authored SVG on the 24px / 1.75-stroke grid.
- **Don't** add small uppercase kicker lines above headlines; headlines stand alone, and the day number belongs inside the billboard headline.
