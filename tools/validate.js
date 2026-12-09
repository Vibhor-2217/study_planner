// Validates content/*.md against content/FORMAT.md.
// Usage: node tools/validate.js [--strict] [file...]
//   --strict also requires a > [!TLDR] callout, at least one > [!DEF] definition and at least one ```diagram per lesson
//   (lessons whose title contains "rapid-fire", "rapid fire" or "drill" are exempt from the diagram rule).
const fs = require('fs');
const path = require('path');
const NSDiagram = require('../js/diagrams.js');
let katex = null;
try { katex = require('../vendor/katex/katex.min.js'); } catch { /* math not checked */ }

const args = process.argv.slice(2);
const strict = args.includes('--strict');
const fileArgs = args.filter((a) => a !== '--strict');
const dir = path.join(__dirname, '..', 'content');
const files = fileArgs.length
  ? fileArgs.map((f) => path.resolve(f))
  : fs.readdirSync(dir).filter((f) => f.endsWith('.md') && f !== 'FORMAT.md').map((f) => path.join(dir, f));

const CALLOUTS = new Set(['TLDR', 'DEF', 'KEY', 'WHY', 'ANALOGY', 'EXAMPLE', 'PITFALL', 'REMEMBER', 'DEEP', 'MATH', 'INTERVIEW', 'TRY', 'CODE']);
let errors = 0;
let totals = { lessons: 0, cards: 0, diagrams: 0, math: 0 };

for (const file of files) {
  const raw = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const lines = raw.split('\n');
  const name = path.basename(file);
  const fail = (msg) => { errors++; console.log(`  ERROR ${name}: ${msg}`); };
  const lessons = [];
  let inFence = false; let fenceLang = ''; let fenceStart = 0; let fenceBuf = []; let cur = null;
  const diagrams = [];
  lines.forEach((line, i) => {
    const fm = line.match(/^\s*```\s*([\w-]*)/);
    if (fm) {
      if (!inFence) { inFence = true; fenceLang = fm[1]; fenceStart = i + 1; fenceBuf = []; } else {
        if (fenceLang === 'diagram') diagrams.push({ line: fenceStart, src: fenceBuf.join('\n'), lesson: cur });
        inFence = false;
      }
      if (cur) cur.body.push(line);
      return;
    }
    if (inFence) { fenceBuf.push(line); if (cur) cur.body.push(line); return; }
    if (/^# /.test(line)) { cur = { title: line.slice(2).trim(), line: i + 1, body: [], diagrams: 0 }; lessons.push(cur); } else if (cur) cur.body.push(line);
  });
  if (inFence) fail(`unclosed code fence opened at line ${fenceStart}`);
  if (!lessons.length) fail('no lessons (no "# " headings)');

  for (const d of diagrams) {
    if (d.lesson) d.lesson.diagrams++;
    let spec;
    try { spec = JSON.parse(d.src); } catch (e) { fail(`line ${d.line}: diagram is not valid JSON (${e.message})`); continue; }
    try { NSDiagram.render(spec); totals.diagrams++; } catch (e) { fail(`line ${d.line}: diagram error: ${e.message}`); }
  }

  // math outside code
  if (katex) {
    const noFences = raw.split(/(```[\s\S]*?```)/g).map((p, i) => (i % 2 ? '' : p)).join('');
    const re = /(`+)[\s\S]*?\1|\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)/g;
    let m;
    while ((m = re.exec(noFences))) {
      if (m[1]) continue;
      const tex = m[2] ?? m[3] ?? m[4];
      try { katex.renderToString(tex, { displayMode: m[4] == null, throwOnError: true }); totals.math++; } catch (e) { fail(`math error in "${tex.slice(0, 60)}": ${e.message.split('\n')[0]}`); }
    }
  }

  const seen = new Set();
  let cards = 0;
  for (const l of lessons) {
    if (seen.has(l.title)) fail(`duplicate lesson title "${l.title}"`);
    seen.add(l.title);
    const text = l.body.join('\n');
    const ci = text.indexOf('\n### Check yourself');
    const fi = text.indexOf('\n### Flashcards');
    if (ci < 0) fail(`"${l.title}" (line ${l.line}) missing "### Check yourself"`);
    if (fi < 0) fail(`"${l.title}" (line ${l.line}) missing "### Flashcards"`);
    if (ci >= 0 && fi >= 0 && fi < ci) fail(`"${l.title}" Flashcards must come after Check yourself`);
    for (const m of text.matchAll(/^>\s*\[!([A-Za-z]+)\]/gm)) if (!CALLOUTS.has(m[1])) fail(`"${l.title}" unknown callout [!${m[1]}]`);
    // DEF: "> [!DEF] Term" then 1–4 body lines; the term is what the glossary and search index.
    let defs = 0;
    for (const m of text.matchAll(/^>\s*\[!DEF\][ \t]*(.*)\n((?:>.*\n?)*)/gm)) {
      defs++;
      const term = m[1].trim(); const body = m[2].split('\n').map((s) => s.replace(/^>\s?/, '')).join(' ').trim();
      if (!term) fail(`"${l.title}" DEF needs a term on its first line: > [!DEF] Term`);
      else if (term.length > 70) fail(`"${l.title}" DEF term too long (${term.length} chars): ${term.slice(0, 60)}`);
      if (!body) fail(`"${l.title}" DEF "${term}" has no definition text`);
      else if (/\[![A-Z]+\]/.test(body)) fail(`"${l.title}" DEF "${term}" runs into another callout; put a blank line between callouts`);
      else if (body.length > 700) fail(`"${l.title}" DEF "${term}" is ${body.length} chars; keep definitions under 700`);
    }
    totals.defs = (totals.defs || 0) + defs;
    if (strict) {
      if (!/^>\s*\[!TLDR\]/m.test(text)) fail(`"${l.title}" (line ${l.line}) has no > [!TLDR] callout`);
      if (!defs) fail(`"${l.title}" (line ${l.line}) has no > [!DEF] definition`);
      if (!l.diagrams && !/rapid.?fire|drill/i.test(l.title)) fail(`"${l.title}" (line ${l.line}) has no diagram`);
    }
    const section = (start) => {
      const out = [];
      for (const ln of text.slice(start).split('\n').slice(2)) {
        if (/^#{1,3} /.test(ln)) break;
        if (/^\s*-\s/.test(ln)) out.push(ln);
      }
      return out;
    };
    for (const [label, idx] of [['Check yourself', ci], ['Flashcards', fi]]) {
      if (idx < 0) continue;
      const items = section(idx);
      if (items.length < 2) fail(`"${l.title}" ${label} has ${items.length} items (min 2)`);
      for (const it of items) if (it.split(' :: ').length !== 2) fail(`"${l.title}" ${label} item needs exactly one " :: " -> ${it.slice(0, 80)}`);
      if (label === 'Flashcards') cards += items.length;
    }
  }
  totals.lessons += lessons.length; totals.cards += cards;
  console.log(`${name}: ${lessons.length} lessons, ${cards} flashcards, ${diagrams.length} diagrams`);
}
console.log(`\nTotal: ${totals.lessons} lessons, ${totals.cards} flashcards, ${totals.defs || 0} definitions, ${totals.diagrams} diagrams, ${totals.math} formulas, ${errors} errors`);
process.exit(errors ? 1 : 0);
