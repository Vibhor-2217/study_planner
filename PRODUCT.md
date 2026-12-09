# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Plain static HTML/CSS/JS, no build step, installable PWA (service worker + manifest) so it installs to the phone home screen like a native app and works offline. Hosted on a static host (GitHub Pages preferred). Progress syncs across devices through a private GitHub Gist using a personal access token stored only on the device.

## Users

One person: a software engineer with ~1 year of experience (6-month internship + 6 months full-time) preparing for SDE-1/SDE-2 interviews while working full-time and running side projects. Uses it on a laptop for deep sessions (up to ~4h weekdays, ~10h weekends, sleeps ~2am) and on a phone in spare minutes (commute, queues, breaks) to learn instead of idling.

## Product Purpose

A single place to (1) follow a dated timetable through mid-January, (2) track progress, and (3) actually learn: CS fundamentals, DSA patterns, system design, and ML/GenAI from zero, with curated external resources. Success means understanding that lasts — concepts recalled weeks later — and becoming interview-ready by mid-January, then continuing into deep ML/GenAI.

## Positioning

Built around proven learning science rather than content dumping: spaced repetition flashcards, active recall prompts before answers, interleaving, Feynman-style "explain it back", and short phone-sized lessons that fit dead time.

## Operating Context

- Unavailable 23–30 December; the plan must skip those dates.
- Interviews preempt the plan: an "interview mode" refocuses on the scheduled interview.
- DSA practice language: C++.
- Hours fluctuate; the plan must tolerate missed days without collapsing.

## Capabilities and Constraints

- Timetable view with per-day tasks and checkboxes.
- Lessons: CS fundamentals (OS, DBMS, CN, OOP, etc.), DSA patterns, system design, ML/GenAI.
- Flashcards with spaced repetition scheduling.
- Resource library with links.
- Progress stats, streaks.
- Gist sync + JSON export/import fallback.
- Offline-first; no backend.

## Product Principles

1. Understanding over cramming — every lesson ends with recall, not just reading.
2. Phone-first lesson length: one concept per screen, readable in 3–7 minutes.
3. Never punish a missed day; reflow, don't guilt.
4. Code literacy: every ML/DSA concept connects to code the user can read and write.
