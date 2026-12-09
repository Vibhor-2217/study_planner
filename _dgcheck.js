// scratch: print diagram sizes per file (delete after use)
const fs = require('fs');
const NS = require('./js/diagrams.js');
for (const f of process.argv.slice(2)) {
  const lines = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n').split('\n');
  let inD = false, buf = [], start = 0, lesson = '';
  lines.forEach((l, i) => {
    if (!inD && /^# /.test(l)) lesson = l.slice(2, 40);
    if (!inD && /^```diagram/.test(l)) { inD = true; buf = []; start = i + 1; return; }
    if (inD && /^```/.test(l)) {
      inD = false;
      try {
        const spec = JSON.parse(buf.join('\n'));
        const html = NS.render(spec);
        const m = html.match(/viewBox="0 0 (\d+) (\d+)"/);
        const w = m ? +m[1] : 0;
        console.log(`${w > 580 ? 'WIDE ' : '     '}${f.split(/[\\/]/).pop()}:${start} ${spec.type} ${m ? m[1] + 'x' + m[2] : 'html'}  [${lesson}]`);
      } catch (e) { console.log(`ERR  ${start}: ${e.message}`); }
      return;
    }
    if (inD) buf.push(l);
  });
}
