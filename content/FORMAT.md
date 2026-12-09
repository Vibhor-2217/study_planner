Content format (read by the app's parser — keep to it exactly)

Each track is ONE markdown file in this folder. The app splits the file into lessons.

Rules
1. Every lesson starts with a level-1 heading at the start of a line: `# Lesson title`.
   Never use a level-1 heading for anything else. Use `##` / `###` inside lessons.
   (Lines starting with `# ` inside ``` code fences are ignored by the parser, so Python comments are fine.)
2. Optional meta line directly under the title:
   `<!-- mins: 6 | tags: os, scheduling -->`
3. Body: GitHub-flavoured markdown. Tables, blockquotes, inline code, and code fences with a
   language (cpp, python, sql, bash, text, json). Draw diagrams as ASCII inside ```text fences.
   Every code fence must be closed.
4. Every lesson MUST end with these two sections, in this order:

   ### Check yourself
   - Question the learner should answer from memory :: The answer, on ONE line (inline markdown allowed)

   ### Flashcards
   - Front of card :: Back of card, on ONE line

   Items are list lines of the form `- front :: back`. 3–5 check items, 3–8 flashcards per lesson.
   The ` :: ` separator (space, two colons, space) must appear exactly once per item.
   These sections are rendered as tap-to-reveal recall prompts and feed the spaced-repetition deck.
5. Optional section `### Interview angle` before "Check yourself": how this is actually asked,
   follow-ups, and traps.

Teaching style
- Audience: a smart engineer (~1 year experience) who may know nothing about this topic.
- Order inside a lesson: why it exists (the problem) → intuition/analogy → precise mechanism →
  concrete worked example → common pitfalls/misconceptions → interview angle → recall.
- Phone-readable: short paragraphs (≤ 4 lines), one idea per paragraph, 400–1200 words per lesson.
- Precise and correct. No fluff, no motivational filler, no emojis.
- DSA code is C++17. ML code is Python (NumPy / PyTorch) with line-by-line comments where new.

Validate with: `node tools/validate.js`
