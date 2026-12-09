const path = require('path');
const fs = require('fs');
const NS = require(path.join(__dirname, '..', 'js', 'diagrams.js'));
for (const f of process.argv.slice(2)) {
  const raw = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
  const lines = raw.split('\n'); let inF = false, buf = [], start = 0, lang = '', lesson = '';
  lines.forEach((ln, i) => {
    const m = ln.match(/^\s*```\s*([\w-]*)/);
    if (m) { if (!inF) { inF = true; lang = m[1]; buf = []; start = i + 1; } else { inF = false; if (lang === 'diagram') { try { const html = NS.render(JSON.parse(buf.join('\n'))); const w = +(html.match(/width="(\d+(?:\.\d+)?)"/) || [])[1]; if (w > 570) console.log(`WIDE ${Math.round(w)}px line ${start} (${lesson})`); } catch (e) { console.log('ERR line', start, e.message); } } } return; }
    if (inF) buf.push(ln); else if (/^# /.test(ln)) lesson = ln.slice(2);
  });
}
