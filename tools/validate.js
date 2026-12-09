// Validates content/*.md against content/FORMAT.md. Usage: node tools/validate.js [file...]
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'content');
const files = process.argv.slice(2).length
  ? process.argv.slice(2).map((f) => path.resolve(f))
  : fs.readdirSync(dir).filter((f) => f.endsWith('.md') && f !== 'FORMAT.md').map((f) => path.join(dir, f));

let errors = 0;
let totalLessons = 0;
let totalCards = 0;

for (const file of files) {
  const lines = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n').split('\n');
  const lessons = [];
  let inFence = false;
  let fenceLine = 0;
  let cur = null;
  lines.forEach((line, i) => {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      fenceLine = i + 1;
    }
    if (!inFence && /^# /.test(line)) {
      cur = { title: line.slice(2).trim(), line: i + 1, body: [] };
      lessons.push(cur);
    } else if (cur) {
      cur.body.push(line);
    }
  });
  const name = path.basename(file);
  const fail = (msg) => {
    errors++;
    console.log(`  ERROR ${name}: ${msg}`);
  };
  if (inFence) fail(`unclosed code fence opened at line ${fenceLine}`);
  if (!lessons.length) fail('no lessons (no "# " headings)');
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
    const section = (start) => {
      const out = [];
      const rest = text.slice(start).split('\n').slice(2);
      for (const ln of rest) {
        if (/^#{1,3} /.test(ln)) break;
        if (/^\s*-\s/.test(ln)) out.push(ln);
      }
      return out;
    };
    for (const [label, idx, min] of [['Check yourself', ci, 2], ['Flashcards', fi, 2]]) {
      if (idx < 0) continue;
      const items = section(idx);
      if (items.length < min) fail(`"${l.title}" ${label} has ${items.length} items (min ${min})`);
      for (const it of items) {
        if (it.split(' :: ').length !== 2) fail(`"${l.title}" ${label} item needs exactly one " :: " -> ${it.slice(0, 80)}`);
      }
      if (label === 'Flashcards') cards += items.length;
    }
  }
  totalLessons += lessons.length;
  totalCards += cards;
  console.log(`${name}: ${lessons.length} lessons, ${cards} flashcards`);
}
console.log(`\nTotal: ${totalLessons} lessons, ${totalCards} flashcards, ${errors} errors`);
process.exit(errors ? 1 : 0);
