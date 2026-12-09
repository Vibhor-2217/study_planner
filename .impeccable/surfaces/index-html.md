---
version: 1
slug: "index-html"
primary_target: "index.html"
related_targets: []
---

# Surface: NIGHTSHIFT app shell (index.html)

Mode: operate (Today, Plan, Review, Problems, Settings) with a read-mode lesson reader inside it.
Audience/job: one engineer studying 21:00-02:00 on a laptop and in spare minutes on a phone; job = know tonight's plan, do it, learn lessons, review cards, track progress, survive missed days.
Constraints: offline PWA, static, no build step; gist sync; content from content/*.md.

## Direction contract
THESIS: The study plan as a streaming catalogue wall: every track is a row of lesson tiles, tonight is the featured title. Refuses the white-card tracker with progress rings.
OWN-WORLD: Near-black ground #0B0E13, surfaces #151922/#1F2430, text #E6E6E8/#A4A9B3, single gold accent #FFC857 on focus and the primary action only. Poster tiles drawn per track as authored SVG duotones with a subject motif (B-tree, packet arcs, attention heatmap). Condensed caps display, Inter body, tabular mono figures.
STORY: Visitor sees tonight's billboard, presses Start, works through blocks, opens lessons from rows, recalls, rates, reviews cards; missed work carries forward without guilt.
FIRST VIEWPORT: Desktop: left rail nav with study-status counts and sync card; billboard headline "DAY NN - <DSA topic>" at display scale, meta line (hours, blocks, cards due), gold-outlined Start; below, "Tonight" row of block tiles. Phone: billboard compressed, Tonight row, bottom tab bar.
FORM: challenger adopted by user (pop-culture-shelf-streaming-title-card-wall), seed:fe7924592e7cfe8e. Signature interaction: focused tile expands to reveal title, minutes, status and a line, its row lifts, the rest of the wall dims.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
