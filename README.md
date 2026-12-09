# NIGHTSHIFT — your study channel

A personal, offline-first study app for interview prep (DSA, system design, CS fundamentals, behavioral) and learning ML / GenAI from zero. It runs on your laptop and installs on your phone like an app.

- **Today**: tonight's plan as rows of lessons, problems and tasks, plus "On your phone" lessons for spare minutes.
- **Learn**: 17 tracks, about 350 lessons written for you, each ending with recall questions and flashcards.
- **Review**: spaced-repetition flashcards (SM-2), interleaved across tracks.
- **Timetable**: every day from 9 Dec 2026 to 10 Feb 2027; 23–30 Dec marked away; interview-ready target 17 Jan.
- **Problems**: about 190 curated LeetCode problems by pattern, with confidence ratings, spaced re-solving, and an error log.
- **Resources**: curated courses, books, videos and newsletters per topic.
- **Interview mode**: enter a company and date; Today switches to a countdown checklist for it.
- **Sync**: laptop ↔ phone through a private GitHub Gist.

## Open it on your laptop (right now)

From this folder:

```bash
python -m http.server 8765
```

Then open <http://localhost:8765>. (Opening `index.html` directly from disk won't work, because browsers block `fetch` of the lesson files on `file://`.)

## Put it online so your phone can use it (free, once)

Pick one:

**A. Netlify Drop (2 minutes, no git):** go to <https://app.netlify.com/drop>, drag this whole folder onto the page, sign in to keep the site. You get a `https://….netlify.app` URL.

**B. GitHub Pages:**

```bash
git init && git add . && git commit -m "NIGHTSHIFT"
git branch -M main
git remote add origin https://github.com/<you>/nightshift.git
git push -u origin main
```

Then on GitHub: **Settings → Pages → Deploy from a branch → main / root**. Your app lives at `https://<you>.github.io/nightshift/`.

Before deploying publicly, delete the `.impeccable/` folder (design working files) if you like; the app doesn't use it.

### Install on the phone

Open the URL on the phone. **Android (Chrome):** menu → *Install app*. **iPhone (Safari):** Share → *Add to Home Screen*. It opens full-screen and works offline after the first load.

### Sync laptop ↔ phone

1. On GitHub: **Settings → Developer settings → Personal access tokens → Tokens (classic) → Generate new token**, tick only **gist**, generate, copy.
2. In the app on **both** devices: **Settings → Sync across devices**, paste the token, press *Save & sync now*.

Progress is merged record by record (newest change wins), so studying offline on both devices is fine. The token is stored only on that device.

## The plan at a glance

| Phase | Dates | Focus |
|---|---|---|
| 1 · Rebuild the base | 9–22 Dec | DSA core patterns · SD fundamentals · CS core on phone · Python + math for ML |
| Away | 23–30 Dec | Nothing. Optional 10 min of cards. |
| 2 · Interview sprint | 31 Dec – 17 Jan | Graphs, DP, mocks · SD case studies · behavioral · classic ML + GenAI primer |
| 3 · Go deep on AI | 18 Jan – 10 Feb → | DL, LLMs from scratch, RAG, agents, frontier · DSA/SD maintenance |

**Weeknight (about 4h):** 21:00 DSA (2h) · 23:15 system design or CS (1h) · 00:15 ML/GenAI (45m; Wednesday = side project) · 01:00 recap (15m) · lights out 02:00.
**Weekend (about 10h):** DSA 2h · case study 2h · side project 1.5h · CS/LLD 1h · ML 2h · DSA set or weekly review 1.5h.
**Phone:** flashcards every morning; CS lessons on the commute.

Missed a day? Lesson blocks pull "the next unread lessons", so the whole timetable re-projects forward. Unfinished problems and milestones show under *Carried over*.

## How the app makes things stick

Retrieval practice (Check yourself, flashcards), spacing (SM-2 scheduling, spaced problem re-solves), interleaving (mixed review sessions, pattern-recognition drill), elaboration (the Feynman "Explain it back" box), and concrete worked examples. The *Start Here* track explains each, with the research behind it.

## Editing

- Timetable, problems, resources: `js/data.js`.
- Lessons: `content/*.md` (format in `content/FORMAT.md`). Validate with `node tools/validate.js`.
- After changing files on a deployed site, bump `VERSION` in `sw.js` so phones fetch the update.
