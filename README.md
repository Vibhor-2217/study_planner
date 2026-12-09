# NIGHTSHIFT — your study channel

A personal, offline-first study app for interview prep (DSA, system design, CS fundamentals, behavioral) and learning ML / GenAI from zero. It runs on your laptop and installs on your phone like an app.

- **Today**: tonight's plan as rows of lessons, problems and tasks, plus "On your phone" lessons for spare minutes.
- **Learn**: 28 tracks, from CS fundamentals to expert ML/GenAI (RL, probabilistic ML, learning theory, vision, generative models, training LLMs, GPUs & LLM systems, interpretability). Every lesson has a 30-second summary, diagrams and step-through animations, rendered math, colour-coded callouts, recall questions and flashcards.
- **Deep mode**: expert "Go deeper" sections are optional and folded away until you turn Deep mode on (lesson header or Settings). **Deep dives** (Learn → Deep dives) lists every one of them, ML & AI first, so you can browse depth as its own section.
- **Search**: the box at the top of Learn searches every lesson, heading, definition and flashcard (press `/` or Ctrl+K anywhere). Opening a result jumps to the matching passage and marks it.
- **When a topic isn't there**: typos get "Did you mean". For a real gap you get three routes: copy an **AI tutor prompt** that makes ChatGPT/Claude write a lesson in this app's format and paste it back (**Add a lesson** → it lands in *My lessons* with flashcards, synced); add it to your **Wishlist** (copy the list when you ask for new lessons); or open Wikipedia / YouTube / arXiv.
- **Definitions first**: every lesson opens with plain-words definitions of what it teaches. The **Glossary** collects all of them A–Z; inside lessons, underlined terms show their definition on tap, and "Add to my deck" turns a term you looked up into a flashcard.
- **Highlights**: select any text in a lesson to highlight it, add a note, or turn it into a flashcard. The Highlights page collects them by track.
- **Calendar**: month view of the whole plan; each day shows its topic and how many blocks you finished.
- **Playbook**: researched guide to how people land jobs at top tech and AI companies, and what to fix in your own approach.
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

## Android app (APK)

You have Android Studio, so you can build a real installable app that works fully offline:

```powershell
powershell -ExecutionPolicy Bypass -File tools\build-android.ps1
```

The APK lands in `dist/NIGHTSHIFT.apk`. Copy it to the phone (USB, Google Drive, or email), open it, and allow "install unknown apps" once. Re-run the script after content updates and install the new APK over the old one; your progress stays on the phone (and in the gist if sync is on). The script needs a JDK 21 (it uses one at `%LOCALAPPDATA%\nightshift-jdk21` or Android Studio's if it is 21).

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

Then on GitHub: **Settings → Pages → Deploy from a branch → main / root**. Your app lives at `https://vibhor-2217.github.io/study_planner/` (Pages on a private repo needs a paid plan).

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
- Diagrams, callouts and math syntax: see `content/FORMAT.md`. `node tools/validate.js --strict` also renders every diagram and formula.
- After changing any file, run `node tools/build-sw.js` so the offline cache picks up the change (it versions itself by content hash).
