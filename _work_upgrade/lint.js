const fs = require('fs');
for (const f of process.argv.slice(2)) {
  const raw = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
  const noF = raw.split(/(```[\s\S]*?```)/g).map((p, i) => (i % 2 ? '' : p)).join('');
  const re = /(`+)[\s\S]*?\1|\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)/g; let m, n = 0;
  while ((m = re.exec(noF))) { if (m[1]) continue; const t = m[2] ?? m[3] ?? m[4]; if (/\n\s*>/.test(t)) { n++; console.log('MATH-IN-CALLOUT-SPANS-LINES:', t.slice(0, 70).replace(/\n/g, '\\n')); } if (m[4] != null && /\n/.test(t)) { n++; console.log('INLINE-MULTILINE:', t.slice(0, 70)); } }
  // unicode inside math
  re.lastIndex = 0;
  while ((m = re.exec(noF))) { if (m[1]) continue; const t = m[2] ?? m[3] ?? m[4]; if (/[^\x00-\x7F]/.test(t)) console.log('UNICODE-IN-MATH:', t.slice(0, 70)); }
  // plain-text math leftovers outside code: unicode math symbols
  const lines = noF.split('\n').map((l) => l.replace(/(`+)[^`]*?\1/g, '').replace(/\\\(.*?\\\)/g, '').replace(/\$\$.*?\$\$/g, ''));
  lines.forEach((l, i) => { if (/[ΣΠ∂∇θσμλη≈≠≤≥∈∫√‖ŷᵀ⁻²³∝¬×·]/.test(l) && !/^\s*[{"]/.test(l) && !/"(label|note|caption|title|sub|why)"/.test(l)) console.log('PLAIN-MATH?', l.slice(0, 110)); });
  console.log(f, 'lint done', n);
}
