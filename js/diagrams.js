/* NIGHTSHIFT diagram renderer: JSON spec -> SVG/HTML string. Pure (no DOM), so Node can validate specs.
   Spec reference: content/FORMAT.md ("Diagrams"). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.NSDiagram = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tw = (s, size = 13, mono = false) => {
    if (mono) return String(s ?? '').length * 0.61 * size;
    let w = 0;
    for (const ch of String(s ?? '')) w += /[A-Z0-9MW@#%]/.test(ch) ? 0.66 : /[ilj.,:;'|!()[\]{} ]/.test(ch) ? 0.32 : 0.56;
    return w * size;
  };
  const wrap = (text, maxW, size, mono = false) => {
    // Keep bracketed groups like "(B, T, 3C)" together so shape tuples never break mid-way.
    const words = [];
    let depth = 0;
    for (const w of String(text ?? '').split(/\s+/).filter(Boolean)) {
      const last = words[words.length - 1];
      if (depth > 0 && last && tw(`${last} ${w}`, size, mono) <= maxW * 1.5) words[words.length - 1] = `${last} ${w}`; else words.push(w);
      for (const ch of w) { if ('([{'.includes(ch)) depth++; else if (')]}'.includes(ch)) depth = Math.max(0, depth - 1); }
    }
    if (!words.length) return [''];
    const lines = []; let cur = '';
    for (const w of words) {
      const t = cur ? `${cur} ${w}` : w;
      if (cur && tw(t, size, mono) > maxW) { lines.push(cur); cur = w; } else cur = t;
    }
    lines.push(cur);
    return lines;
  };
  const hashStr = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  const fmtNum = (v, d) => (typeof v === 'number' ? (d == null ? (Number.isInteger(v) ? String(v) : String(+v.toFixed(3))) : v.toFixed(d)) : String(v ?? ''));
  const need = (cond, msg) => { if (!cond) throw new Error(msg); };
  const P = 20;

  // centred multi-line text block; y is the vertical centre of the block
  function textLines(x, y, lines, cls, size, lh, anchor = 'middle') {
    const top = y - ((lines.length - 1) * lh) / 2;
    return `<text class="${cls}" x="${x}" y="${top}" text-anchor="${anchor}" dominant-baseline="central" font-size="${size}">${lines.map((l, i) => `<tspan x="${x}" dy="${i ? lh : 0}">${esc(l)}</tspan>`).join('')}</text>`;
  }
  function label(x, y, text, cls = 'dg-elabel', size = 11) {
    const w = tw(text, size) + 10;
    return `<rect class="dg-elabel-bg" x="${x - w / 2}" y="${y - 9}" width="${w}" height="18" rx="4"/><text class="${cls}" x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-size="${size}">${esc(text)}</text>`;
  }
  const cls = (base, o) => [base, o.hl && 'hl', o.dim && 'dim', o.ok && 'ok', o.bad && 'bad'].filter(Boolean).join(' ');

  /* ---------------- flow: boxes and arrows on a grid ---------------- */
  function flow(s, u) {
    need(Array.isArray(s.nodes) && s.nodes.length, 'flow: "nodes" must be a non-empty array');
    const rowH = (s.gap && s.gap[1]) || 96;
    const sized = s.nodes.map((n) => {
      need(n.id != null && n.label != null, 'flow: every node needs "id" and "label"');
      need(typeof n.col === 'number' && typeof n.row === 'number', `flow: node "${n.id}" needs numeric "col" and "row"`);
      const kind = n.kind || 'box';
      const mono = kind === 'tensor';
      const maxW = kind === 'op' ? 60 : (n.wide ? 300 : 150);
      const lines = wrap(n.label, maxW, 13, mono); const sub = n.sub ? wrap(n.sub, maxW, 11, mono) : [];
      // A box fits its longest line; an unbreakable token may exceed maxW, so never clamp below it.
      let w = Math.max(...lines.map((l) => tw(l, 13, mono)), ...sub.map((l) => tw(l, 11, mono))) + 28;
      w = Math.max(kind === 'op' ? 38 : 92, w);
      let h = 18 * lines.length + 15 * sub.length + 20;
      if (kind === 'store') h += 12;
      if (kind === 'op') { w = Math.max(40, w); h = w; }
      return Object.assign({}, n, { kind, lines, sub, w, h });
    });
    // Columns are at least as wide as the widest non-spanning node plus room for arrows.
    const colW = Math.max((s.gap && s.gap[0]) || 190, ...sized.filter((n) => !n.wide).map((n) => n.w + 36));
    // Each row is tall enough for its tallest box plus a visible arrow run (>= 40px) to the next row.
    const maxRow = Math.max(0, ...sized.map((n) => Math.floor(n.row)));
    const rowHs = Array.from({ length: maxRow + 1 }, (_, r) => Math.max(rowH, ...sized.filter((n) => Math.floor(n.row) === r).map((n) => n.h + 40)));
    const rowOff = rowHs.reduce((a, h, i) => (a.push(a[i] + h), a), [0]);
    const rowCy = (row) => { const r = Math.floor(row); const h = rowHs[r] ?? rowH; return P + (rowOff[r] ?? r * rowH) + (row - r) * h + h / 2; };
    const nodes = sized.map((n) => Object.assign(n, { cx: P + n.col * colW + colW / 2, cy: rowCy(n.row) }));
    const by = Object.fromEntries(nodes.map((n) => [n.id, n]));
    const maxX = Math.max(...nodes.map((n) => n.cx + n.w / 2)); const maxY = Math.max(...nodes.map((n) => n.cy + n.h / 2));
    let out = '';
    for (const g of s.groups || []) {
      const ms = (g.nodes || []).map((id) => by[id]).filter(Boolean);
      need(ms.length, 'flow: group needs "nodes" that exist');
      const x0 = Math.min(...ms.map((n) => n.cx - n.w / 2)) - 14; const x1 = Math.max(...ms.map((n) => n.cx + n.w / 2)) + 14;
      const y0 = Math.min(...ms.map((n) => n.cy - n.h / 2)) - 28; const y1 = Math.max(...ms.map((n) => n.cy + n.h / 2)) + 14;
      out += `<rect class="${cls('dg-group', g)}" x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" rx="12"/><text class="dg-glabel" x="${x0 + 12}" y="${y0 + 14}" dominant-baseline="central" font-size="10.5">${esc(String(g.label || '').toUpperCase())}</text>`;
    }
    const clip = (n, dx, dy) => {
      const len = Math.hypot(dx, dy) || 1;
      if (n.kind === 'op') { const r = n.w / 2 + 3; return [n.cx + (dx / len) * r, n.cy + (dy / len) * r]; }
      const hw = n.w / 2 + 3; const hh = n.h / 2 + 3;
      const t = Math.min(dx ? hw / Math.abs(dx) : Infinity, dy ? hh / Math.abs(dy) : Infinity);
      return [n.cx + dx * t, n.cy + dy * t];
    };
    for (const e of s.edges || []) {
      const a = by[e.from]; const b = by[e.to];
      need(a && b, `flow: edge ${e.from} -> ${e.to} refers to a missing node`);
      const bend = e.bend || 0;
      const mx = (a.cx + b.cx) / 2; const my = (a.cy + b.cy) / 2;
      const dx = b.cx - a.cx; const dy = b.cy - a.cy; const len = Math.hypot(dx, dy) || 1;
      const qx = mx + (-dy / len) * bend; const qy = my + (dx / len) * bend;
      const [x1, y1] = clip(a, qx - a.cx, qy - a.cy); const [x2, y2] = clip(b, qx - b.cx, qy - b.cy);
      const mk = e.hl ? `ah-${u}` : `a-${u}`;
      const dir = e.dir || 'one';
      const markers = `${dir !== 'none' ? `marker-end="url(#${mk})"` : ''} ${dir === 'both' ? `marker-start="url(#${mk})"` : ''}`;
      const d = bend ? `M${x1} ${y1} Q${qx} ${qy} ${x2} ${y2}` : `M${x1} ${y1} L${x2} ${y2}`;
      out += `<path class="${cls('dg-edge', e)}${e.style === 'dashed' ? ' dashed' : ''}" d="${d}" ${markers}/>`;
      if (e.label) {
        const lx = bend ? 0.25 * x1 + 0.5 * qx + 0.25 * x2 : (x1 + x2) / 2; const ly = bend ? 0.25 * y1 + 0.5 * qy + 0.25 * y2 : (y1 + y2) / 2;
        out += label(lx, ly, e.label);
      }
    }
    for (const n of nodes) {
      const x = n.cx - n.w / 2; const y = n.cy - n.h / 2; const c = cls(`dg-node k-${n.kind}`, n);
      let shape;
      if (n.kind === 'op') shape = `<circle cx="${n.cx}" cy="${n.cy}" r="${n.w / 2}"/>`;
      else if (n.kind === 'store') shape = `<path d="M${x} ${y + 6} a${n.w / 2} 6 0 0 1 ${n.w} 0 v${n.h - 12} a${n.w / 2} 6 0 0 1 ${-n.w} 0 z"/><path class="dg-line" d="M${x} ${y + 6} a${n.w / 2} 6 0 0 0 ${n.w} 0"/>`;
      else if (n.kind === 'queue') shape = `<rect x="${x}" y="${y}" width="${n.w}" height="${n.h}" rx="4"/>${[10, 17, 24].map((o) => `<path class="dg-line" d="M${x + n.w - o} ${y + 4} v${n.h - 8}"/>`).join('')}`;
      else if (n.kind === 'actor') shape = `<rect x="${x}" y="${y}" width="${n.w}" height="${n.h}" rx="${n.h / 2}"/>`;
      else if (n.kind === 'cache') shape = `<rect x="${x}" y="${y}" width="${n.w}" height="${n.h}" rx="8"/><path class="dg-line" d="M${x + 6} ${y + 6} h${n.w - 12}"/>`;
      else shape = `<rect x="${x}" y="${y}" width="${n.w}" height="${n.h}" rx="${n.kind === 'tensor' ? 2 : 8}"/>`;
      const total = n.lines.length * 18 + n.sub.length * 15;
      const ty = n.cy - total / 2 + (n.kind === 'store' ? 4 : 0);
      const mono = n.kind === 'tensor' ? ' mono' : '';
      out += `<g class="${c}">${shape}${textLines(n.cx, ty + (n.lines.length * 18) / 2, n.lines, `dg-t${mono}`, 13, 18)}${n.sub.length ? textLines(n.cx, ty + n.lines.length * 18 + (n.sub.length * 15) / 2, n.sub, `dg-sub${mono}`, 11, 15) : ''}</g>`;
    }
    return { w: maxX + P, h: maxY + P, body: out };
  }

  /* ---------------- sequence: actors and messages over time ---------------- */
  function sequence(s, u) {
    need(Array.isArray(s.actors) && s.actors.length >= 1, 'sequence: "actors" must list at least one actor');
    need(Array.isArray(s.messages) && s.messages.length, 'sequence: "messages" must be a non-empty array');
    const gap = s.gap || 190; const n = s.actors.length;
    const X = (name) => { const i = s.actors.indexOf(name); need(i >= 0, `sequence: unknown actor "${name}"`); return P + 90 + i * gap; };
    const y0 = P + 36; const rowH = 46;
    let out = '';
    const total = s.total || s.messages.length; const yEnd = y0 + 26 + total * rowH;
    s.actors.forEach((a, i) => {
      const x = P + 90 + i * gap; const w = Math.max(96, tw(a, 13) + 26);
      out += `<path class="dg-life" d="M${x} ${y0} V${yEnd}"/><g class="dg-node k-actor"><rect x="${x - w / 2}" y="${P}" width="${w}" height="34" rx="17"/>${textLines(x, P + 17, [a], 'dg-t', 13, 18)}</g>`;
    });
    s.messages.forEach((st, i) => {
      const y = y0 + 30 + i * rowH;
      if (st.divider) {
        const x1 = P + 20; const x2 = P + 160 + (n - 1) * gap;
        out += `<path class="dg-life" d="M${x1} ${y} H${x2}"/>${label((x1 + x2) / 2, y, st.divider, 'dg-elabel strong', 11)}`;
        return;
      }
      if (st.note) {
        const over = [].concat(st.over || s.actors[0]); const xs = over.map(X);
        const x1 = Math.min(...xs) - 70; const x2 = Math.max(...xs) + 70;
        const lines = wrap(st.note, x2 - x1 - 16, 12);
        out += `<g class="${cls('dg-notebox', st)}"><rect x="${x1}" y="${y - 15}" width="${x2 - x1}" height="${Math.max(30, lines.length * 15 + 12)}" rx="6"/>${textLines((x1 + x2) / 2, y, lines, 'dg-sub', 12, 15)}</g>`;
        return;
      }
      need(st.from && st.to, `sequence: message ${i + 1} needs "from" and "to" (or "note" / "divider")`);
      const xa = X(st.from); const xb = X(st.to); const mk = st.hl ? `ah-${u}` : `a-${u}`;
      const c = `${cls('dg-edge', st)}${st.style === 'dashed' ? ' dashed' : ''}`;
      if (xa === xb) {
        out += `<path class="${c}" d="M${xa} ${y - 8} h44 v18 h-40" marker-end="url(#${mk})"/>`;
        if (st.label) out += `<text class="dg-elabel" x="${xa + 52}" y="${y + 1}" dominant-baseline="central" font-size="11">${esc(st.label)}</text>`;
      } else {
        const dirn = xb > xa ? 1 : -1;
        out += `<path class="${c}" d="M${xa + dirn * 4} ${y} H${xb - dirn * 6}" marker-end="url(#${mk})"/>`;
        if (st.label) out += label((xa + xb) / 2, y - 12, st.label, `dg-elabel${st.hl ? ' strong' : ''}`, 11);
      }
    });
    return { w: P * 2 + 180 + (n - 1) * gap, h: yEnd + P, body: out };
  }

  /* ---------------- stack: layered boxes (OSI, memory layout, model blocks) ---------------- */
  function stack(s) {
    need(Array.isArray(s.layers) && s.layers.length, 'stack: "layers" must be a non-empty array');
    const tagW = s.layers.some((l) => l.tag) ? Math.max(...s.layers.map((l) => tw(l.tag || '', 11))) + 18 : 0;
    const W = Math.max(s.width || 0, 300, ...s.layers.map((l) => tw(l.label, 13) + tw(l.sub || '', 11) + 60));
    const x0 = P + tagW; let y = P; let out = '';
    const ys = [];
    s.layers.forEach((l) => {
      const h = l.h || 40;
      ys.push([y, y + h]);
      out += `<g class="${cls('dg-node k-layer', l)}"><rect x="${x0}" y="${y}" width="${W}" height="${h}" rx="6"/>`;
      out += `<text class="dg-t" x="${x0 + 14}" y="${y + h / 2}" dominant-baseline="central" font-size="13">${esc(l.label)}</text>`;
      if (l.sub) out += `<text class="dg-sub" x="${x0 + W - 14}" y="${y + h / 2}" text-anchor="end" dominant-baseline="central" font-size="11">${esc(l.sub)}</text>`;
      out += '</g>';
      if (l.tag) out += `<text class="dg-sub mono" x="${x0 - 10}" y="${y + h / 2}" text-anchor="end" dominant-baseline="central" font-size="11">${esc(l.tag)}</text>`;
      y += h + 4;
    });
    let extraW = 0;
    for (const b of s.side || []) {
      need(Number.isInteger(b.from) && Number.isInteger(b.to) && ys[b.from] && ys[b.to], 'stack: side bracket needs valid integer "from"/"to" layer indexes');
      const bx = x0 + W + 12; const t = ys[b.from][0] + 2; const bt = ys[b.to][1] - 2;
      out += `<path class="${cls('dg-bracket', b)}" d="M${bx} ${t} h8 V${bt} h-8"/>`;
      const lines = wrap(b.label, 130, 12);
      out += textLines(bx + 16, (t + bt) / 2, lines, 'dg-sub strong', 12, 15, 'start');
      extraW = Math.max(extraW, 30 + Math.max(...lines.map((l) => tw(l, 12))));
    }
    return { w: x0 + W + extraW + P, h: y - 4 + P, body: out };
  }

  /* ---------------- array: cells, pointers, windows (DSA traces) ---------------- */
  function array(s) {
    need(Array.isArray(s.rows) && s.rows.length, 'array: "rows" must be a non-empty array');
    const labW = s.rows.some((r) => r.label) ? Math.max(...s.rows.map((r) => tw(r.label || '', 12))) + 16 : 0;
    let y = P; let out = ''; let maxX = 0;
    s.rows.forEach((r, ri) => {
      need(Array.isArray(r.cells), `array: row ${ri} needs "cells"`);
      const cw = Math.max(40, ...r.cells.map((c) => tw(fmtNum(c), 13) + 16));
      const x0 = P + labW; const ch = 38;
      if (r.label) out += `<text class="dg-sub" x="${x0 - 10}" y="${y + ch / 2}" text-anchor="end" dominant-baseline="central" font-size="12">${esc(r.label)}</text>`;
      const has = (k, i) => (r[k] || []).includes(i);
      if (s.window && (s.window.row || 0) === ri) {
        const wx = x0 + s.window.from * cw - 3; const ww = (s.window.to - s.window.from + 1) * cw + 6;
        out += `<rect class="dg-window" x="${wx}" y="${y - 4}" width="${ww}" height="${ch + 8}" rx="7"/>`;
        if (s.window.label) out += `<text class="dg-sub strong" x="${wx + ww / 2}" y="${y - 12}" text-anchor="middle" font-size="11">${esc(s.window.label)}</text>`;
      }
      r.cells.forEach((c, i) => {
        const x = x0 + i * cw;
        out += `<g class="${cls('dg-cell', { hl: has('hl', i), dim: has('dim', i), ok: has('ok', i), bad: has('bad', i) })}"><rect x="${x + 1}" y="${y}" width="${cw - 2}" height="${ch}" rx="4"/><text class="dg-t mono" x="${x + cw / 2}" y="${y + ch / 2}" text-anchor="middle" dominant-baseline="central" font-size="13">${esc(fmtNum(c))}</text></g>`;
        if (r.marks && r.marks[i] != null) out += `<text class="dg-sub strong" x="${x + cw / 2}" y="${y - 7}" text-anchor="middle" font-size="11">${esc(r.marks[i])}</text>`;
      });
      maxX = Math.max(maxX, x0 + r.cells.length * cw);
      y += ch;
      if (r.indices !== false && (ri === 0 || r.indices)) {
        r.cells.forEach((_, i) => { out += `<text class="dg-idx mono" x="${x0 + i * cw + cw / 2}" y="${y + 11}" text-anchor="middle" font-size="10">${i}</text>`; });
        y += 16;
      }
      const ptrs = (s.pointers || []).filter((p) => (p.row || 0) === ri);
      if (ptrs.length) {
        const at = {};
        ptrs.forEach((p) => { (at[p.at] = at[p.at] || []).push(p.label); });
        for (const [i, labs] of Object.entries(at)) {
          const x = x0 + +i * cw + cw / 2;
          out += `<path class="dg-ptr" d="M${x} ${y + 2} l-6 9 h12 z"/><text class="dg-ptr-t" x="${x}" y="${y + 22}" text-anchor="middle" font-size="12">${esc(labs.join(', '))}</text>`;
        }
        y += 30;
      }
      y += 16;
    });
    return { w: maxX + P, h: y - 16 + P, body: out };
  }

  /* ---------------- tree: hierarchical layout (BST, recursion, decision trees) ---------------- */
  function tree(s) {
    need(s.root && s.root.label != null, 'tree: "root" with a "label" is required');
    let next = 0; const placed = []; const edges = [];
    const hlSet = new Set(s.hl || []); const dimSet = new Set(s.dim || []); const okSet = new Set(s.ok || []);
    const labels = s.labels || {};
    const walk = (n, depth, parent) => {
      if (n === null) { next += 1; return null; }
      const id = n.id != null ? String(n.id) : String(n.label);
      const kids = (n.children || []).map((c) => walk(c, depth + 1, null));
      const real = kids.filter(Boolean);
      const x = real.length ? (real[0].x + real[real.length - 1].x) / 2 : next++;
      const node = { id, label: labels[id] != null ? labels[id] : n.label, sub: n.sub, x, depth, hl: n.hl || hlSet.has(id), dim: n.dim || dimSet.has(id), ok: okSet.has(id) };
      placed.push(node);
      real.forEach((k, i) => { const src = (n.children || []).filter(Boolean)[i]; edges.push({ a: node, b: k, label: src && src.edge }); });
      void parent;
      return node;
    };
    walk(s.root, 0, null);
    const maxLab = Math.max(...placed.map((n) => tw(n.label, 13)));
    const unit = Math.max(50, Math.min(150, maxLab + 22));
    const lvl = s.levelGap || 68;
    const pos = (n) => [P + 20 + n.x * unit + unit / 2, P + 22 + n.depth * lvl];
    let out = '';
    for (const e of edges) {
      const [x1, y1] = pos(e.a); const [x2, y2] = pos(e.b);
      out += `<path class="${cls('dg-edge', { hl: e.a.hl && e.b.hl })}" d="M${x1} ${y1 + 18} L${x2} ${y2 - 18}"/>`;
      if (e.label) out += label((x1 + x2) / 2, (y1 + y2) / 2, e.label);
    }
    for (const n of placed) {
      const [x, y] = pos(n); const lab = String(n.label);
      const short = lab.length <= 3;
      const w = short ? 36 : tw(lab, 13) + 20;
      const shape = short ? `<circle cx="${x}" cy="${y}" r="18"/>` : `<rect x="${x - w / 2}" y="${y - 16}" width="${w}" height="32" rx="8"/>`;
      out += `<g class="${cls('dg-node', n)}">${shape}${textLines(x, y, [lab], 'dg-t', 13, 18)}</g>`;
      if (n.sub) out += `<text class="dg-sub" x="${x}" y="${y + 30}" text-anchor="middle" font-size="10.5">${esc(n.sub)}</text>`;
    }
    const maxXi = Math.max(...placed.map((n) => n.x)); const maxD = Math.max(...placed.map((n) => n.depth));
    return { w: P * 2 + 40 + (maxXi + 1) * unit, h: P + 22 + maxD * lvl + 40 + P, body: out };
  }

  /* ---------------- graph: nodes and (weighted / directed) edges ---------------- */
  function graph(s, u) {
    need(Array.isArray(s.nodes) && s.nodes.length, 'graph: "nodes" must be a non-empty array');
    const unit = s.unit || 90; const r = 20;
    const n = s.nodes.length;
    const pts = s.nodes.map((nd, i) => {
      need(nd.id != null, 'graph: every node needs an "id"');
      const hasXY = typeof nd.x === 'number' && typeof nd.y === 'number';
      const R = Math.max(1.2, n / 3.2);
      const x = hasXY ? nd.x : R + R * Math.cos((2 * Math.PI * i) / n - Math.PI / 2);
      const y = hasXY ? nd.y : R + R * Math.sin((2 * Math.PI * i) / n - Math.PI / 2);
      return Object.assign({}, nd, { px: P + 30 + x * unit, py: P + 30 + y * unit });
    });
    const by = Object.fromEntries(pts.map((p) => [String(p.id), p]));
    const hl = new Set((s.hl || []).map(String)); const ok = new Set((s.done || s.ok || []).map(String)); const dim = new Set((s.dim || []).map(String));
    const hlE = new Set((s.hlEdges || []).map(([a, b]) => `${a}>${b}`));
    let out = '';
    for (const e of s.edges || []) {
      const a = by[String(e.from)]; const b = by[String(e.to)];
      need(a && b, `graph: edge ${e.from} -> ${e.to} refers to a missing node`);
      const dx = b.px - a.px; const dy = b.py - a.py; const len = Math.hypot(dx, dy) || 1;
      const bend = e.bend || 0;
      const qx = (a.px + b.px) / 2 + (-dy / len) * bend; const qy = (a.py + b.py) / 2 + (dx / len) * bend;
      const ux1 = qx - a.px; const uy1 = qy - a.py; const l1 = Math.hypot(ux1, uy1) || 1;
      const ux2 = qx - b.px; const uy2 = qy - b.py; const l2 = Math.hypot(ux2, uy2) || 1;
      const x1 = a.px + (ux1 / l1) * (r + 2); const y1 = a.py + (uy1 / l1) * (r + 2);
      const x2 = b.px + (ux2 / l2) * (r + 4); const y2 = b.py + (uy2 / l2) * (r + 4);
      const isHl = e.hl || hlE.has(`${e.from}>${e.to}`) || (!e.directed && hlE.has(`${e.to}>${e.from}`));
      out += `<path class="${cls('dg-edge', { hl: isHl, dim: e.dim })}${e.style === 'dashed' ? ' dashed' : ''}" d="M${x1} ${y1} Q${qx} ${qy} ${x2} ${y2}" ${e.directed ? `marker-end="url(#${isHl ? 'ah' : 'a'}-${u})"` : ''}/>`;
      if (e.w != null) out += label(0.25 * x1 + 0.5 * qx + 0.25 * x2, 0.25 * y1 + 0.5 * qy + 0.25 * y2, String(e.w));
    }
    const notes = s.notes || {};
    for (const p of pts) {
      const id = String(p.id);
      out += `<g class="${cls('dg-node', { hl: p.hl || hl.has(id), ok: ok.has(id), dim: p.dim || dim.has(id) })}"><circle cx="${p.px}" cy="${p.py}" r="${r}"/>${textLines(p.px, p.py, [p.label != null ? p.label : id], 'dg-t', 13, 18)}</g>`;
      const note = notes[id] != null ? notes[id] : p.note;
      if (note != null) out += `<text class="dg-sub strong" x="${p.px}" y="${p.py + r + 13}" text-anchor="middle" font-size="11">${esc(note)}</text>`;
    }
    const maxX = Math.max(...pts.map((p) => p.px)); const maxY = Math.max(...pts.map((p) => p.py));
    return { w: maxX + r + 30 + P, h: maxY + r + 26 + P, body: out };
  }

  /* ---------------- matrix: tables of numbers, heatmaps, DP tables, matmul ---------------- */
  function matrixBlock(m, x0, y0) {
    need(Array.isArray(m.values) && m.values.length && Array.isArray(m.values[0]), 'matrix: "values" must be a 2-D array');
    const vals = m.values; const R = vals.length; const C = Math.max(...vals.map((r) => r.length));
    const d = m.digits;
    const cw = Math.max(40, ...vals.flat().map((v) => tw(fmtNum(v, d), 12) + 14));
    const ch = 32;
    const rl = m.rows ? Math.max(...m.rows.map((t) => tw(t, 12))) + 12 : 0;
    const ct = m.cols ? 22 : 0;
    const titleH = m.label ? 20 : 0;
    const nums = vals.flat().filter((v) => typeof v === 'number');
    const lo = nums.length ? Math.min(...nums) : 0; const hi = nums.length ? Math.max(...nums) : 1;
    const hlSet = new Set((m.hl || []).map(([a, b]) => `${a},${b}`));
    let out = '';
    const gx = x0 + rl; const gy = y0 + titleH + ct;
    if (m.label) out += `<text class="dg-sub strong" x="${gx + (C * cw) / 2}" y="${y0 + 8}" text-anchor="middle" dominant-baseline="central" font-size="12">${esc(m.label)}</text>`;
    (m.cols || []).forEach((t, j) => { out += `<text class="dg-sub" x="${gx + j * cw + cw / 2}" y="${gy - 10}" text-anchor="middle" font-size="11">${esc(t)}</text>`; });
    (m.rows || []).forEach((t, i) => { out += `<text class="dg-sub" x="${gx - 8}" y="${gy + i * ch + ch / 2}" text-anchor="end" dominant-baseline="central" font-size="11">${esc(t)}</text>`; });
    for (let i = 0; i < R; i++) {
      for (let j = 0; j < C; j++) {
        const v = vals[i][j]; if (v === undefined) continue;
        let op = 0;
        if (m.scale === 'heat' && typeof v === 'number') op = hi === lo ? 0.5 : 0.06 + ((v - lo) / (hi - lo)) * 0.84;
        const strong = op > 0.6;
        const isHl = hlSet.has(`${i},${j}`);
        out += `<g class="dg-mcell${isHl ? ' hl' : ''}${v === null ? ' empty' : ''}"><rect x="${gx + j * cw + 1}" y="${gy + i * ch + 1}" width="${cw - 2}" height="${ch - 2}" rx="3"/>${op ? `<rect class="dg-heat" x="${gx + j * cw + 1}" y="${gy + i * ch + 1}" width="${cw - 2}" height="${ch - 2}" rx="3" fill-opacity="${op.toFixed(2)}"/>` : ''}<text class="dg-t mono${strong ? ' on-heat' : ''}" x="${gx + j * cw + cw / 2}" y="${gy + i * ch + ch / 2}" text-anchor="middle" dominant-baseline="central" font-size="12">${v === null ? '' : esc(fmtNum(v, d))}</text></g>`;
      }
    }
    return { w: rl + C * cw, h: titleH + ct + R * ch, body: out };
  }
  function matrix(s) {
    const items = s.items || [s];
    let x = P; let out = ''; let H = 0;
    const blocks = items.map((m) => { const b = matrixBlock(m, 0, 0); H = Math.max(H, b.h); return b; });
    items.forEach((m, k) => {
      const b = matrixBlock(m, x, P + (H - blocks[k].h));
      out += b.body; x += b.w;
      if (s.ops && s.ops[k]) { out += `<text class="dg-op" x="${x + 22}" y="${P + H - 40}" text-anchor="middle" dominant-baseline="central" font-size="22">${esc(s.ops[k])}</text>`; x += 44; } else if (k < items.length - 1) x += 30;
    });
    return { w: x + P, h: H + P * 2, body: out };
  }

  /* ---------------- plot: functions and points on axes ---------------- */
  const FN_PRELUDE = 'const {abs,exp,log,log2,log10,sqrt,sin,cos,tan,tanh,sinh,cosh,atan,asin,acos,max,min,pow,floor,ceil,round,sign,PI,E}=Math;const sigmoid=(z)=>1/(1+exp(-z));const relu=(z)=>max(0,z);const softplus=(z)=>log(1+exp(z));const gelu=(z)=>0.5*z*(1+tanh(0.7978845608*(z+0.044715*z*z*z)));';
  function compile(expr) {
    need(typeof expr === 'string' && /^[\sa-z0-9_.+\-*/(),^<>=?:&|!%]*$/i.test(expr), `plot: unsupported characters in fn "${expr}"`);
    // eslint-disable-next-line no-new-func
    return new Function('x', `${FN_PRELUDE}return (${expr.replace(/\^/g, '**')});`);
  }
  function niceTicks(a, b, n = 5) {
    const span = b - a; const step0 = span / n; const mag = Math.pow(10, Math.floor(Math.log10(step0)));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((st) => span / st <= n + 0.5) || mag * 10;
    const out = []; for (let v = Math.ceil(a / step) * step; v <= b + 1e-9; v += step) out.push(+v.toFixed(10));
    return out;
  }
  function plot(s) {
    need(Array.isArray(s.series) && s.series.length, 'plot: "series" must be a non-empty array');
    const W = s.width || 520; const H = s.height || 300; const L = 48; const R = 16; const T = 18; const B = 40;
    const data = s.series.map((se) => {
      if (se.fn) {
        const f = compile(se.fn); const [a, b] = s.x || [-5, 5]; const pts = [];
        for (let i = 0; i <= 240; i++) { const x = a + ((b - a) * i) / 240; let y; try { y = f(x); } catch (e) { throw new Error(`plot: fn "${se.fn}" failed: ${e.message}`); } pts.push([x, y]); }
        return Object.assign({}, se, { pts, kind: se.kind || 'line' });
      }
      need(Array.isArray(se.points), 'plot: each series needs "fn" or "points"');
      return Object.assign({}, se, { pts: se.points, kind: se.kind || 'scatter' });
    });
    const finite = data.flatMap((d) => d.pts).filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));
    need(finite.length, 'plot: no finite points to draw');
    const [x0, x1] = s.x || [Math.min(...finite.map((p) => p[0])), Math.max(...finite.map((p) => p[0]))];
    let [y0, y1] = s.y || [Math.min(...finite.map((p) => p[1])), Math.max(...finite.map((p) => p[1]))];
    if (!s.y) { const pad = (y1 - y0) * 0.08 || 1; y0 -= pad; y1 += pad; }
    const sx = (x) => P + L + ((x - x0) / (x1 - x0)) * (W - L - R); const sy = (y) => P + T + (1 - (y - y0) / (y1 - y0)) * (H - T - B);
    let out = '';
    for (const t of niceTicks(x0, x1)) out += `<path class="dg-grid" d="M${sx(t)} ${P + T} V${P + H - B}"/><text class="dg-idx mono" x="${sx(t)}" y="${P + H - B + 14}" text-anchor="middle" font-size="10">${fmtNum(t)}</text>`;
    for (const t of niceTicks(y0, y1)) out += `<path class="dg-grid" d="M${P + L} ${sy(t)} H${P + W - R}"/><text class="dg-idx mono" x="${P + L - 6}" y="${sy(t)}" text-anchor="end" dominant-baseline="central" font-size="10">${fmtNum(t)}</text>`;
    if (y0 < 0 && y1 > 0) out += `<path class="dg-axis" d="M${P + L} ${sy(0)} H${P + W - R}"/>`;
    if (x0 < 0 && x1 > 0) out += `<path class="dg-axis" d="M${sx(0)} ${P + T} V${P + H - B}"/>`;
    out += `<path class="dg-axis" d="M${P + L} ${P + T} V${P + H - B} H${P + W - R}"/>`;
    if (s.xlabel) out += `<text class="dg-sub" x="${P + (L + W - R) / 2}" y="${P + H - 6}" text-anchor="middle" font-size="11">${esc(s.xlabel)}</text>`;
    if (s.ylabel) out += `<text class="dg-sub" transform="translate(${P + 12} ${P + (T + H - B) / 2}) rotate(-90)" text-anchor="middle" font-size="11">${esc(s.ylabel)}</text>`;
    const clipId = `c${Math.random().toString(36).slice(2, 7)}`;
    out += `<clipPath id="${clipId}"><rect x="${P + L}" y="${P + T}" width="${W - L - R}" height="${H - T - B}"/></clipPath>`;
    data.forEach((d, k) => {
      const c = `s${k % 5}`;
      if (d.kind === 'scatter') {
        out += `<g class="dg-series ${c}">${d.pts.filter(([x, y]) => Number.isFinite(y)).map(([x, y]) => `<circle cx="${sx(x)}" cy="${sy(y)}" r="3.6"/>`).join('')}</g>`;
      } else {
        let dd = ''; let pen = false;
        for (const [x, y] of d.pts) {
          if (!Number.isFinite(y) || Math.abs(y) > 1e9) { pen = false; continue; }
          dd += `${pen ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(y).toFixed(1)} `; pen = true;
        }
        out += `<path class="dg-series line ${c}${d.style === 'dashed' ? ' dashed' : ''}" clip-path="url(#${clipId})" d="${dd}"/>`;
      }
    });
    for (const m of s.marks || []) {
      if (m.x != null) out += `<path class="dg-mark" d="M${sx(m.x)} ${P + T} V${P + H - B}"/>${m.label ? `<text class="dg-sub strong" x="${sx(m.x) + 5}" y="${P + T + 10}" font-size="11">${esc(m.label)}</text>` : ''}`;
      if (m.y != null) out += `<path class="dg-mark" d="M${P + L} ${sy(m.y)} H${P + W - R}"/>${m.label ? `<text class="dg-sub strong" x="${P + W - R - 4}" y="${sy(m.y) - 6}" text-anchor="end" font-size="11">${esc(m.label)}</text>` : ''}`;
      if (m.at) out += `<circle class="dg-dot" cx="${sx(m.at[0])}" cy="${sy(m.at[1])}" r="4.5"/>${m.label ? `<text class="dg-sub strong" x="${sx(m.at[0]) + 8}" y="${sy(m.at[1]) - 8}" font-size="11">${esc(m.label)}</text>` : ''}`;
    }
    const named = data.filter((d) => d.label);
    named.forEach((d, i) => {
      const k = data.indexOf(d) % 5; const lx = P + L + 10; const ly = P + T + 10 + i * 17;
      out += `<g class="dg-series s${k}"><path class="line" d="M${lx} ${ly} h16"/></g><text class="dg-sub" x="${lx + 22}" y="${ly}" dominant-baseline="central" font-size="11">${esc(d.label)}</text>`;
    });
    return { w: W + P * 2, h: H + P * 2, body: out };
  }

  /* ---------------- bars: horizontal bar chart (linear or log) ---------------- */
  function bars(s) {
    need(Array.isArray(s.items) && s.items.length, 'bars: "items" must be a non-empty array');
    const labW = Math.max(...s.items.map((i) => tw(i.label, 12))) + 14;
    const BW = s.width || 300; const rowH = 30;
    const vals = s.items.map((i) => i.value); need(vals.every((v) => typeof v === 'number' && (!s.log || v > 0)), 'bars: values must be numbers (> 0 for log)');
    const lo = s.log ? Math.log10(Math.min(...vals)) - 0.3 : 0; const hi = s.log ? Math.log10(Math.max(...vals)) : Math.max(...vals);
    const len = (v) => Math.max(3, ((s.log ? Math.log10(v) - lo : v) / ((hi - lo) || 1)) * BW);
    let out = ''; let maxR = 0;
    s.items.forEach((it, i) => {
      const y = P + i * rowH; const x0 = P + labW; const L = len(it.value);
      const txt = `${fmtNum(it.value)}${s.unit ? ` ${s.unit}` : ''}${it.note ? `  ${it.note}` : ''}`;
      out += `<text class="dg-sub" x="${x0 - 10}" y="${y + 11}" text-anchor="end" dominant-baseline="central" font-size="12">${esc(it.label)}</text><g class="${cls('dg-bar', it)}"><rect x="${x0}" y="${y + 2}" width="${L}" height="18" rx="3"/></g><text class="dg-t mono" x="${x0 + L + 8}" y="${y + 11}" dominant-baseline="central" font-size="11">${esc(txt)}</text>`;
      maxR = Math.max(maxR, x0 + L + 8 + tw(txt, 11));
    });
    if (s.log) out += `<text class="dg-idx" x="${P + labW}" y="${P + s.items.length * rowH + 8}" font-size="10">log scale</text>`;
    return { w: Math.max(maxR, P + labW + BW) + P, h: P * 2 + s.items.length * rowH + (s.log ? 10 : 0), body: out };
  }

  /* ---------------- timeline: lanes and spans (Gantt, pipelines, scheduling) ---------------- */
  function timeline(s) {
    need(Array.isArray(s.lanes) && s.lanes.length, 'timeline: "lanes" must be a non-empty array');
    need(Array.isArray(s.spans), 'timeline: "spans" must be an array');
    const max = s.max || Math.max(1, ...s.spans.map((sp) => sp.end));
    const labW = Math.max(...s.lanes.map((l) => tw(l, 12))) + 14;
    const TW = s.width || 460; const unit = TW / max; const laneH = 34;
    const x0 = P + labW; let out = '';
    const lanes = s.lanes;
    lanes.forEach((l, i) => {
      out += `<text class="dg-sub" x="${x0 - 10}" y="${P + i * laneH + laneH / 2}" text-anchor="end" dominant-baseline="central" font-size="12">${esc(l)}</text><path class="dg-grid" d="M${x0} ${P + (i + 1) * laneH} H${x0 + TW}"/>`;
    });
    for (const sp of s.spans) {
      const li = lanes.indexOf(sp.lane); need(li >= 0, `timeline: span lane "${sp.lane}" is not in "lanes"`);
      const x = x0 + sp.start * unit; const w = (sp.end - sp.start) * unit;
      out += `<g class="${cls(`dg-span k-${sp.kind || 'work'}`, sp)}"><rect x="${x + 1}" y="${P + li * laneH + 5}" width="${Math.max(2, w - 2)}" height="${laneH - 10}" rx="4"/>${sp.label && w > tw(sp.label, 11) + 6 ? `<text class="dg-t" x="${x + w / 2}" y="${P + li * laneH + laneH / 2}" text-anchor="middle" dominant-baseline="central" font-size="11">${esc(sp.label)}</text>` : ''}</g>`;
    }
    const step = s.tick || niceTicks(0, max, 8)[1] || 1;
    const by = P + lanes.length * laneH;
    for (let t = 0; t <= max + 1e-9; t += step) out += `<text class="dg-idx mono" x="${x0 + t * unit}" y="${by + 14}" text-anchor="middle" font-size="10">${fmtNum(+t.toFixed(6))}</text>`;
    for (const m of s.markers || []) out += `<path class="dg-mark" d="M${x0 + m.at * unit} ${P - 4} V${by}"/><text class="dg-sub strong" x="${x0 + m.at * unit + 4}" y="${P - 8}" font-size="11">${esc(m.label || '')}</text>`;
    if (s.unit) out += `<text class="dg-idx" x="${x0 + TW}" y="${by + 28}" text-anchor="end" font-size="10">${esc(s.unit)}</text>`;
    return { w: x0 + TW + P + 10, h: by + 34 + P, body: out };
  }

  /* ---------------- cycle: a loop of stages ---------------- */
  function cycle(s, u) {
    need(Array.isArray(s.items) && s.items.length >= 2, 'cycle: "items" needs at least 2 stages');
    const n = s.items.length; const R = s.radius || (n <= 4 ? 110 : 140); const cx = P + R + 90; const cy = P + R + 30;
    const boxes = s.items.map((it, i) => {
      const lab = typeof it === 'string' ? it : it.label; const lines = wrap(lab, 120, 12.5);
      const w = Math.max(80, Math.max(...lines.map((l) => tw(l, 12.5))) + 22); const h = lines.length * 16 + 16;
      const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
      return { lab, lines, w, h, x: cx + R * Math.cos(a), y: cy + R * Math.sin(a), hl: typeof it === 'object' && it.hl, a };
    });
    let out = '';
    if (s.center) out += textLines(cx, cy, wrap(s.center, 110, 13), 'dg-t strong', 13, 17);
    boxes.forEach((b, i) => {
      const a1 = b.a + 0.32 * (2 * Math.PI / n) * (n <= 3 ? 0.9 : 1); const a2 = b.a + (2 * Math.PI) / n - 0.32 * (2 * Math.PI / n);
      const p1 = [cx + R * Math.cos(a1), cy + R * Math.sin(a1)]; const p2 = [cx + R * Math.cos(a2), cy + R * Math.sin(a2)];
      out += `<path class="dg-edge" d="M${p1[0]} ${p1[1]} A${R} ${R} 0 0 1 ${p2[0]} ${p2[1]}" marker-end="url(#a-${u})"/>`;
      void i;
    });
    boxes.forEach((b) => { out += `<g class="${cls('dg-node', b)}"><rect x="${b.x - b.w / 2}" y="${b.y - b.h / 2}" width="${b.w}" height="${b.h}" rx="8"/>${textLines(b.x, b.y, b.lines, 'dg-t', 12.5, 16)}</g>`; });
    return { w: cx + R + 90 + P, h: cy + R + 30 + P, body: out };
  }

  /* ---------------- mindmap: a topic and its branches ---------------- */
  function mindmap(s) {
    need(s.center && Array.isArray(s.branches) && s.branches.length, 'mindmap: needs "center" and non-empty "branches"');
    const colW = 210; const W = s.width || 700; const left = []; const right = [];
    s.branches.forEach((b, i) => (i % 2 ? left : right).push(b));
    const blockH = (b) => 30 + (b.items || []).length * 17 + 14;
    const colH = (bs) => bs.reduce((a, b) => a + blockH(b), 0) + Math.max(0, bs.length - 1) * 12;
    const H = Math.max(colH(left), colH(right), 120);
    const cx = P + W / 2; const cy = P + H / 2;
    const cLines = wrap(s.center, 130, 15); const cw = Math.max(...cLines.map((l) => tw(l, 15))) + 34; const chh = cLines.length * 20 + 22;
    let out = '';
    const place = (bs, side) => {
      let y = P + (H - colH(bs)) / 2;
      bs.forEach((b) => {
        const h = blockH(b); const x = side === 'L' ? P : P + W - colW;
        const hx = side === 'L' ? x + colW : x; const hy = y + 15;
        const sx = side === 'L' ? cx - cw / 2 : cx + cw / 2;
        out += `<path class="dg-edge soft" d="M${sx} ${cy} C${(sx + hx) / 2} ${cy}, ${(sx + hx) / 2} ${hy}, ${hx} ${hy}"/>`;
        out += `<g class="${cls('dg-branch', b)}"><rect x="${x}" y="${y}" width="${colW}" height="${h}" rx="10"/><text class="dg-t" x="${x + 14}" y="${y + 16}" dominant-baseline="central" font-size="13">${esc(b.label)}</text>`;
        (b.items || []).forEach((it, k) => { out += `<text class="dg-sub" x="${x + 14}" y="${y + 38 + k * 17}" dominant-baseline="central" font-size="11.5">${esc(tw(it, 11.5) > colW - 24 ? `${String(it).slice(0, Math.floor((colW - 30) / 6.2))}…` : it)}</text>`; });
        out += '</g>';
        y += h + 12;
      });
    };
    place(left, 'L'); place(right, 'R');
    out += `<g class="dg-node hl center"><rect x="${cx - cw / 2}" y="${cy - chh / 2}" width="${cw}" height="${chh}" rx="${chh / 2}"/>${textLines(cx, cy, cLines, 'dg-t strong', 15, 20)}</g>`;
    return { w: W + P * 2, h: H + P * 2, body: out };
  }

  /* ---------------- nn: layers of neurons ---------------- */
  function nn(s) {
    need(Array.isArray(s.layers) && s.layers.length >= 2, 'nn: "layers" needs at least 2 layers');
    const L = s.layers.map((l) => (typeof l === 'number' ? { n: l } : l));
    const gap = 130; const vg = 40; const maxShow = 6;
    const H = Math.max(...L.map((l) => Math.min(l.n, maxShow))) * vg;
    const cols = L.map((l, i) => {
      const show = Math.min(l.n, maxShow); const x = P + 40 + i * gap;
      const ys = Array.from({ length: show }, (_, k) => P + 10 + (H - show * vg) / 2 + k * vg + vg / 2);
      return { l, x, ys, show };
    });
    let out = '';
    for (let i = 0; i < cols.length - 1; i++) for (const y1 of cols[i].ys) for (const y2 of cols[i + 1].ys) out += `<path class="dg-wire${cols[i + 1].l.hl || cols[i].l.hl ? ' hl' : ''}" d="M${cols[i].x + 13} ${y1} L${cols[i + 1].x - 13} ${y2}"/>`;
    cols.forEach(({ l, x, ys, show }) => {
      ys.forEach((y, k) => {
        if (l.n > maxShow && k === show - 2) out += `<text class="dg-sub" x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-size="16">⋮</text>`;
        else out += `<g class="${cls('dg-node', l)}"><circle cx="${x}" cy="${y}" r="13"/></g>`;
      });
      out += `<text class="dg-sub strong" x="${x}" y="${P + H + 30}" text-anchor="middle" font-size="11.5">${esc(l.label || '')}</text><text class="dg-idx mono" x="${x}" y="${P + H + 45}" text-anchor="middle" font-size="10">${l.n}</text>`;
    });
    return { w: P * 2 + 80 + (cols.length - 1) * gap, h: P + H + 56 + P, body: out };
  }

  const SVG_TYPES = { flow, sequence, stack, array, tree, graph, matrix, plot, bars, timeline, cycle, mindmap, nn };

  function compare(s) {
    need(Array.isArray(s.cols) && s.cols.length >= 2, 'compare: "cols" needs at least 2 columns');
    return `<div class="dg-compare" style="--n:${s.cols.length}">${s.cols.map((c) => {
      need(c.title && Array.isArray(c.points), 'compare: each column needs "title" and "points"');
      return `<div class="dg-col${c.hl ? ' hl' : ''}"><h4>${esc(c.title)}</h4><ul>${c.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>${c.verdict ? `<p class="dg-verdict">${esc(c.verdict)}</p>` : ''}</div>`;
    }).join('')}</div>`;
  }

  function render(spec) {
    need(spec && typeof spec === 'object', 'diagram: spec must be a JSON object');
    const type = spec.type;
    need(type === 'compare' || SVG_TYPES[type], `diagram: unknown type "${type}". Use one of: ${Object.keys(SVG_TYPES).join(', ')}, compare`);
    const u = hashStr(JSON.stringify(spec));
    const head = spec.title ? `<figcaption class="dg-title">${esc(spec.title)}</figcaption>` : '';
    const cap = spec.caption ? `<figcaption class="dg-cap">${esc(spec.caption)}</figcaption>` : '';
    if (type === 'compare') return `<figure class="dg dg-compare-wrap">${head}${compare(spec)}${cap}</figure>`;
    const base = Object.assign({}, spec); delete base.steps;
    let frames = Array.isArray(spec.steps) && spec.steps.length ? spec.steps.map((st) => Object.assign({}, base, st)) : [base];
    if (type === 'sequence' && spec.reveal && Array.isArray(spec.messages)) frames = spec.messages.map((m, k) => Object.assign({}, base, { messages: spec.messages.slice(0, k + 1), total: spec.messages.length, note: m.why || '' }));
    const rendered = frames.map((f, i) => {
      try { return SVG_TYPES[type](f, u); } catch (e) { throw new Error(frames.length > 1 ? `${e.message} (step ${i + 1})` : e.message); }
    });
    const W = Math.ceil(Math.max(...rendered.map((r) => r.w))); const H = Math.ceil(Math.max(...rendered.map((r) => r.h)));
    const defs = `<defs><marker id="a-${u}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="dg-arrow" d="M0 0 L10 5 L0 10 z"/></marker><marker id="ah-${u}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="dg-arrow hl" d="M0 0 L10 5 L0 10 z"/></marker></defs>`;
    const svg = `<svg class="dg-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="--w:${W}px" role="img" aria-label="${esc(spec.title || spec.caption || `${type} diagram`)}">${defs}${rendered.map((r, i) => `<g class="dg-frame" data-f="${i}"${i ? ' style="display:none"' : ''}>${r.body}</g>`).join('')}</svg>`;
    const n = frames.length;
    const notes = n > 1 || frames[0].note ? `<div class="dg-notes">${frames.map((f, i) => `<p class="dg-note" data-f="${i}"${i ? ' hidden' : ''}>${esc(f.note || '')}</p>`).join('')}</div>` : '';
    const controls = n > 1 ? `<div class="dg-steps"><button type="button" class="dg-btn" data-act="dg-step" data-d="-1" aria-label="Previous step">Prev</button><input type="range" min="0" max="${n - 1}" value="0" data-act="dg-range" aria-label="Step"><span class="dg-count"><b>1</b> / ${n}</span><button type="button" class="dg-btn" data-act="dg-step" data-d="1" aria-label="Next step">Next</button></div>` : '';
    return `<figure class="dg dg-${type}" data-n="${n}" data-i="0"><div class="dg-head">${head}<button type="button" class="dg-zoom" data-act="dg-zoom" aria-label="Expand diagram">Expand</button></div><div class="dg-scroll">${svg}</div>${notes}${controls}${cap}</figure>`;
  }

  return { render, types: Object.keys(SVG_TYPES).concat('compare') };
});
