/* NIGHTSHIFT — offline study app. No build step. */
(() => {
  'use strict';
  const D = window.NS_DATA;
  const TRACK = Object.fromEntries(D.TRACKS.map((t) => [t.id, t]));

  /* ---------- utils ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseYmd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
  const diffDays = (a, b) => Math.round((parseYmd(b) - parseYmd(a)) / 864e5);
  const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const fmtDate = (s, long) => { const d = parseYmd(s); return `${long ? ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d.getDay()] : DOW[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`; };
  const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const fmtMins = (m) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ' ' + (m % 60) + 'm' : ''}` : `${m}m`);
  const qs = new URLSearchParams(location.search);
  // The study day rolls over at 04:00, so 00:30 still counts as "tonight".
  const today = () => qs.get('today') || ymd(new Date(Date.now() - 4 * 3600e3));

  /* ---------- state ---------- */
  const KEY = 'nightshift.v1';
  const SYNC = 'nightshift.sync';
  const COLLS = ['lessons', 'problems', 'tasks', 'cards', 'notes', 'highlights', 'wish', 'mine'];
  const blank = () => ({ v: 1, lessons: {}, problems: {}, tasks: {}, cards: {}, notes: {}, highlights: {}, wish: {}, mine: {}, interview: null, prefs: { t: 0, newPerDay: 30 } });
  let S;
  try { S = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { S = blank(); }
  let syncCfg;
  try { syncCfg = JSON.parse(localStorage.getItem(SYNC) || '{}'); } catch { syncCfg = {}; }

  const saveLocal = () => localStorage.setItem(KEY, JSON.stringify(S));
  function put(coll, key, val) {
    if (val === null) S[coll][key] = { t: Date.now(), x: 1 };
    else S[coll][key] = Object.assign({}, val, { t: Date.now() });
    saveLocal();
    queueSync();
  }
  const live = (coll, key) => { const r = S[coll][key]; return r && !r.x ? r : null; };

  function merge(a, b) {
    const out = blank();
    for (const c of COLLS) {
      const A = a[c] || {}; const B = b[c] || {};
      for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) {
        const x = A[k]; const y = B[k];
        out[c][k] = !x ? y : !y ? x : (y.t || 0) > (x.t || 0) ? y : x;
      }
    }
    for (const k of ['interview', 'prefs']) {
      const x = a[k]; const y = b[k];
      out[k] = !x ? y : !y ? x : (y.t || 0) > (x.t || 0) ? y : x;
    }
    if (!out.prefs) out.prefs = blank().prefs;
    return out;
  }

  /* ---------- gist sync ---------- */
  const GIST_FILE = 'nightshift-progress.json';
  let syncTimer = null;
  let syncState = { status: 'idle', msg: '' };
  const gh = (path, opts = {}) => fetch(`https://api.github.com${path}`, Object.assign({}, opts, {
    headers: Object.assign({ Accept: 'application/vnd.github+json', Authorization: `Bearer ${syncCfg.token}` }, opts.headers || {}),
  }));
  function queueSync() {
    if (!syncCfg.token) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => syncNow(), 4000);
  }
  function setSync(status, msg) {
    syncState = { status, msg };
    document.querySelectorAll('[data-sync-status]').forEach((el) => { el.textContent = syncLabel(); el.dataset.state = status; });
  }
  function syncLabel() {
    if (!syncCfg.token) return 'Not connected';
    if (syncState.status === 'syncing') return 'Syncing…';
    if (syncState.status === 'error') return syncState.msg || 'Sync failed';
    if (syncCfg.last) { const m = Math.round((Date.now() - syncCfg.last) / 60000); return m < 1 ? 'Synced just now' : m < 60 ? `Synced ${m} min ago` : `Synced ${new Date(syncCfg.last).toLocaleString()}`; }
    return 'Connected';
  }
  async function readGist(id) {
    const r = await gh(`/gists/${id}`);
    if (r.status === 404) return { missing: true };
    if (!r.ok) throw new Error(r.status === 401 ? 'Token rejected (401). Check the token and its gist scope.' : `GitHub error ${r.status}`);
    const j = await r.json();
    const f = j.files[GIST_FILE];
    if (!f) return { missing: true };
    const content = f.truncated ? await (await fetch(f.raw_url)).text() : f.content;
    return { data: JSON.parse(content) };
  }
  async function syncNow() {
    if (!syncCfg.token || !navigator.onLine) return;
    setSync('syncing');
    try {
      let remote = null;
      if (syncCfg.gistId) {
        const g = await readGist(syncCfg.gistId);
        if (g.missing) syncCfg.gistId = null; else remote = g.data;
      }
      if (!syncCfg.gistId) {
        const r = await gh('/gists?per_page=100');
        if (!r.ok) throw new Error(r.status === 401 ? 'Token rejected (401). Check the token and its gist scope.' : `GitHub error ${r.status}`);
        const found = (await r.json()).find((g) => g.files && g.files[GIST_FILE]);
        if (found) { syncCfg.gistId = found.id; remote = (await readGist(found.id)).data || null; }
      }
      if (remote) S = merge(S, remote);
      saveLocal();
      const body = JSON.stringify({ description: 'NIGHTSHIFT study progress', files: { [GIST_FILE]: { content: JSON.stringify(S) } } });
      const r = syncCfg.gistId
        ? await gh(`/gists/${syncCfg.gistId}`, { method: 'PATCH', body })
        : await gh('/gists', { method: 'POST', body: JSON.stringify(Object.assign(JSON.parse(body), { public: false })) });
      if (!r.ok) throw new Error(`Could not save to GitHub (${r.status}).`);
      syncCfg.gistId = (await r.json()).id;
      syncCfg.last = Date.now();
      localStorage.setItem(SYNC, JSON.stringify(syncCfg));
      setSync('ok');
      if (remote) { loadMine(); rerender(true); }
    } catch (e) {
      setSync('error', e.message || 'Sync failed. You are probably offline; it will retry.');
    }
  }

  /* ---------- content ---------- */
  const LESSONS = {}; // trackId -> [lesson]
  const BY_ID = {};
  function parseTrack(md, tid) {
    const lines = md.replace(/\r\n/g, '\n').split('\n');
    let inFence = false; let cur = null; const raw = [];
    for (const line of lines) {
      if (/^\s*```/.test(line)) inFence = !inFence;
      if (!inFence && /^# /.test(line)) { cur = { title: line.slice(2).trim(), lines: [] }; raw.push(cur); } else if (cur) cur.lines.push(line);
    }
    return raw.map((l, idx) => {
      let text = l.lines.join('\n');
      let mins = 0;
      const meta = text.match(/^\s*<!--([\s\S]*?)-->/);
      if (meta) { const m = meta[1].match(/mins:\s*(\d+)/); if (m) mins = +m[1]; text = text.slice(meta[0].length); }
      const ci = text.indexOf('\n### Check yourself');
      const fi = text.indexOf('\n### Flashcards');
      const cut = [ci, fi].filter((x) => x >= 0);
      const body = cut.length ? text.slice(0, Math.min(...cut)) : text;
      const items = (start) => {
        if (start < 0) return [];
        const out = [];
        for (const ln of text.slice(start).split('\n').slice(2)) {
          if (/^#{1,3} /.test(ln)) break;
          const m = ln.match(/^\s*-\s+(.*)$/);
          if (m) { const parts = m[1].split(' :: '); if (parts.length >= 2) out.push([parts[0].trim(), parts.slice(1).join(' :: ').trim()]); }
        }
        return out;
      };
      const words = body.split(/\s+/).length;
      const para = body.split(/\n\s*\n/).map((p) => p.trim()).find((p) => p && !/^(#|```|\||>|-|\*|\d+\.|<)/.test(p)) || '';
      const summary = para.replace(/[`*_[\]]/g, '').replace(/\(https?:[^)]+\)/g, '').replace(/\s+/g, ' ').slice(0, 160);
      const short = l.title.replace(/^(?:[A-Za-z+]+\s)?\d+[.:]\s*/, '');
      return { id: `${tid}/${slugify(l.title)}`, tid, idx, title: l.title, short, body, check: items(ci), cards: items(fi), mins: mins || Math.max(3, Math.round(words / 190)), summary };
    });
  }
  async function loadContent() {
    await Promise.all(D.TRACKS.map(async (t) => {
      try {
        const r = await fetch(`content/${t.id}.md`);
        LESSONS[t.id] = r.ok ? parseTrack(await r.text(), t.id) : [];
      } catch { LESSONS[t.id] = []; }
      for (const l of LESSONS[t.id]) BY_ID[l.id] = l;
    }));
    loadMine();
  }
  // "My lessons": lessons the learner pasted in (e.g. from an AI tutor). Stored in S.mine so they sync.
  const MINE = { id: 'mine', title: 'My lessons', group: 'Mine', bg: '#171b23', fg: '#c9d1dc', motif: 'code' };
  TRACK.mine = MINE;
  function loadMine() {
    for (const l of LESSONS.mine || []) delete BY_ID[l.id];
    const entries = Object.entries(S.mine || {}).filter(([, r]) => !r.x).sort((a, b) => (a[1].d || '').localeCompare(b[1].d || '') || a[0].localeCompare(b[0]));
    LESSONS.mine = entries.flatMap(([key, r]) => parseTrack(r.md, 'mine').map((l) => Object.assign(l, { mineKey: key })));
    LESSONS.mine.forEach((l, i) => { l.idx = i; BY_ID[l.id] = l; });
    const has = D.TRACKS.includes(MINE);
    if (LESSONS.mine.length && !has) D.TRACKS.unshift(MINE);
    if (!LESSONS.mine.length && has) D.TRACKS.splice(D.TRACKS.indexOf(MINE), 1);
    FIND_INDEX = null; GLOSS = null;
  }
  function findLesson(ref) {
    const list = LESSONS[ref.t] || [];
    for (const q of ref.q) {
      const hit = list.find((l) => l.title.toLowerCase().includes(q.toLowerCase()));
      if (hit) return hit;
    }
    return null;
  }

  /* ---------- progress helpers ---------- */
  const isLearned = (id) => !!live('lessons', id);
  const isSolved = (slug) => !!live('problems', slug);
  const taskDone = (key) => !!live('tasks', key);
  function learnLesson(id, conf) {
    const l = BY_ID[id]; if (!l) return;
    put('lessons', id, { d: today(), c: conf });
    l.cards.forEach((_, i) => {
      const cid = `${id}#${i}`;
      if (!S.cards[cid] || S.cards[cid].x) put('cards', cid, { n: 1, e: 2.5, i: 0, r: 0, l: 0, due: today() });
    });
  }
  function unlearnLesson(id) { put('lessons', id, null); }
  const P_INTERVALS = { 1: [1, 3, 7, 14], 2: [3, 7, 14, 30], 3: [7, 21, 45, 90] };
  function solveProblem(slug, c) {
    const prev = live('problems', slug);
    const k = prev ? (prev.k || 1) + (prev.d === today() ? 0 : 1) : 1;
    const iv = P_INTERVALS[c][Math.min(k - 1, 3)];
    put('problems', slug, { d: prev ? prev.d : today(), last: today(), c, k, due: addDays(today(), iv) });
  }

  /* ---------- cards / SRS ---------- */
  function cardFromId(cid) {
    if (cid.startsWith('g:')) {
      const g = glossEntry(cid.slice(2)); if (!g) return null;
      return { cid, lesson: g.l, front: `Define: **${g.term}**`, back: g.text.replace(/\n/g, '  \n'), custom: true };
    }
    if (cid.startsWith('h:')) {
      const h = live('highlights', cid.slice(2)); const l = h && BY_ID[h.lid];
      if (!h || !l || !h.q) return null;
      return { cid, lesson: l, front: h.q, back: `“${h.text}”${h.note ? `\n\n${h.note}` : ''}`, custom: true };
    }
    const [lid, i] = cid.split('#');
    const l = BY_ID[lid]; if (!l || !l.cards[+i]) return null;
    return { cid, lesson: l, front: l.cards[+i][0], back: l.cards[+i][1] };
  }
  function cardStats() {
    const T = today(); let due = 0; let fresh = 0; let newToday = 0; let mature = 0; let total = 0;
    for (const [cid, c] of Object.entries(S.cards)) {
      if (c.x || !cardFromId(cid)) continue;
      total++;
      if (c.first === T) newToday++;
      if (c.n) fresh++; else if (c.due <= T) due++;
      if (!c.n && c.i >= 21) mature++;
    }
    const newAllowed = Math.max(0, (S.prefs.newPerDay || 30) - newToday);
    return { due, fresh, newAllowed, dueTotal: due + Math.min(fresh, newAllowed), mature, total };
  }
  function buildSession(trackFilter) {
    const T = today(); const due = []; const fresh = [];
    for (const [cid, c] of Object.entries(S.cards)) {
      if (c.x) continue;
      const card = cardFromId(cid); if (!card) continue;
      if (trackFilter && card.lesson.tid !== trackFilter) continue;
      if (c.n) fresh.push(card); else if (c.due <= T) due.push(card);
    }
    const r = rng(hash(T));
    const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    // Interleave tracks (proven to beat blocked practice for discrimination between similar ideas).
    return shuffle(due).concat(fresh.slice(0, cardStats().newAllowed));
  }
  function previewInterval(c, g) {
    if (g === 1) return 'again today';
    const i = c.r === 0 ? (g === 4 ? 3 : 1) : c.r === 1 ? (g === 2 ? 2 : g === 3 ? 3 : 6) : Math.round(c.i * (g === 2 ? 1.2 : g === 3 ? c.e : c.e * 1.3));
    return i === 1 ? '1 day' : `${i} days`;
  }
  function gradeCard(cid, g) {
    const c = Object.assign({}, S.cards[cid]); const T = today();
    if (c.n) { c.n = 0; c.first = T; }
    if (g === 1) { c.l = (c.l || 0) + 1; c.r = 0; c.i = 0; c.e = Math.max(1.3, c.e - 0.2); c.due = T; } else {
      c.i = c.r === 0 ? (g === 4 ? 3 : 1) : c.r === 1 ? (g === 2 ? 2 : g === 3 ? 3 : 6) : Math.round(c.i * (g === 2 ? 1.2 : g === 3 ? c.e : c.e * 1.3));
      c.e = Math.max(1.3, c.e + (g === 2 ? -0.15 : g === 4 ? 0.15 : 0));
      c.r++; c.due = addDays(T, c.i);
    }
    c.seen = T;
    put('cards', cid, c);
  }

  /* ---------- plan projection ---------- */
  const phaseOf = (d) => D.PLAN.phases.find((p) => d >= p.from && d <= p.to) || null;
  const isAway = (d) => d >= D.PLAN.away.from && d <= D.PLAN.away.to;
  const queueLessons = (qid) => D.QUEUES[qid].tracks.flatMap((t) => LESSONS[t] || []);
  let PROJ = null;
  function project() {
    const T = today();
    const qs2 = {};
    for (const qid of Object.keys(D.QUEUES)) {
      const all = queueLessons(qid);
      const byDate = {};
      all.filter((l) => isLearned(l.id)).sort((a, b) => S.lessons[a.id].t - S.lessons[b.id].t).forEach((l) => { (byDate[S.lessons[l.id].d] = byDate[S.lessons[l.id].d] || []).push(l.id); });
      qs2[qid] = { byDate, unread: all.filter((l) => !isLearned(l.id)).map((l) => l.id), ptr: 0 };
    }
    const pool = { byDate: {}, unread: D.MAINTENANCE_POOL.filter((s) => !isSolved(s)), ptr: 0 };
    D.MAINTENANCE_POOL.filter(isSolved).forEach((s) => { const d = S.problems[s].d; (pool.byDate[d] = pool.byDate[d] || []).push(s); });

    const days = {};
    const last = T > D.PLAN.end ? T : D.PLAN.end;
    for (let d = D.PLAN.start; d <= last; d = addDays(d, 1)) {
      if (isAway(d)) { days[d] = { date: d, away: true, blocks: [] }; continue; }
      const ph = phaseOf(d); const phase = ph ? ph.id : 3;
      if (d > D.PLAN.end && d !== T) continue;
      const dow = parseYmd(d).getDay();
      let blocks = D.blocksFor(d, dow, phase).map((b) => Object.assign({ items: [] }, b));
      const phone = D.PHONE.map((b) => Object.assign({ items: [], phone: true }, b));
      const ms = D.MILESTONES[d];
      if (ms && ms.kind === 'beh') {
        blocks = blocks.map((b) => (b.id === 'cs' ? Object.assign(b, { kind: 'beh', label: 'Behavioral', q: 'beh', n: 2 }) : b));
      }
      // allocate queue lessons: phone first (morning), then blocks in time order
      const ordered = [...phone, ...blocks];
      const groups = {};
      ordered.forEach((b) => { if (b.q) (groups[b.q] = groups[b.q] || []).push(b); });
      for (const [qid, bs] of Object.entries(groups)) {
        const Q = qs2[qid];
        const done = d <= T ? (Q.byDate[d] || []) : [];
        let di = 0;
        bs.forEach((b, bi) => {
          const take = bi === bs.length - 1 ? done.length - di : Math.min(b.n, done.length - di);
          for (let k = 0; k < take; k++) b.items.push({ type: 'lesson', id: done[di++] });
          if (d >= T) while (b.items.length < b.n && Q.ptr < Q.unread.length) b.items.push({ type: 'lesson', id: Q.unread[Q.ptr++] });
        });
      }
      for (const b of blocks) {
        if (b.pq) {
          const done = d <= T ? (pool.byDate[d] || []) : [];
          done.forEach((s) => b.items.push({ type: 'problem', slug: s }));
          if (d >= T) while (b.items.length < b.pq && pool.ptr < pool.unread.length) b.items.push({ type: 'problem', slug: pool.unread[pool.ptr++] });
        }
        if (b.kind === 'dsa' && D.DSA[d]) {
          const sy = D.DSA[d];
          b.topic = sy.topic;
          const lessons = sy.lessons.map(findLesson).filter(Boolean).map((l) => ({ type: 'lesson', id: l.id }));
          const probs = sy.problems.map((s) => ({ type: 'problem', slug: s }));
          const res = (sy.resolve || []).map((s) => ({ type: 'resolve', slug: s, key: `${d}|rs|${s}` }));
          const all = [...lessons, ...probs, ...res];
          if (dow === 6 && blocks.some((x) => x.id === 'dsa2')) {
            const half = lessons.length + Math.ceil(probs.length / 2);
            if (b.id === 'dsa') b.items.push(...all.slice(0, half)); else b.items.push(...all.slice(half));
          } else if (b.id === 'dsa') b.items.push(...all);
          if (sy.mock && b.id === 'dsa') b.mock = true;
        }
        if (['side', 'recap', 'review'].includes(b.kind) || (b.id === 'dsa2' && !b.items.length) || (b.id === 'mlb')) {
          b.items.push({ type: 'task', key: `${d}|${b.id}`, label: b.label });
        }
        if (b.id === 'dsa2' && b.items.length && b.items[0].type !== 'task') b.items.push({ type: 'task', key: `${d}|dsa2`, label: 'Re-solve 2 problems from this week without looking' });
      }
      if (ms) {
        const target = blocks.find((b) => (ms.kind === 'ml' ? b.kind === 'ml' : ms.kind === 'beh' ? b.kind === 'beh' : b.kind === 'dsa')) || blocks[0];
        target.items.unshift({ type: 'task', key: `${d}|ms`, label: ms.label, milestone: true });
      }
      if (d === D.PLAN.ready) blocks[0].items.unshift({ type: 'task', key: `${d}|ready`, label: 'Readiness check: 3 random mediums in 2h, one system design in 45 min, explain 10 random flashcards. Note every gap.', milestone: true });
      phone[0].items.push({ type: 'cards' });
      days[d] = { date: d, phase, dow, blocks, phone };
    }
    PROJ = days;
    return days;
  }
  function itemDone(it) {
    if (it.type === 'lesson') return isLearned(it.id);
    if (it.type === 'problem') return isSolved(it.slug);
    if (it.type === 'resolve' || it.type === 'task') return taskDone(it.key);
    if (it.type === 'cards') { const cs = cardStats(); return cs.total > 0 && cs.dueTotal === 0; }
    return false;
  }
  const blockDone = (b) => b.items.length > 0 && b.items.every(itemDone);
  function carryOver() {
    const T = today(); const out = []; const seen = new Set();
    for (const day of Object.values(PROJ)) {
      if (day.date >= T || day.away) continue;
      for (const b of day.blocks) for (const it of b.items) {
        if (!(it.type === 'problem' || it.type === 'resolve' || (it.type === 'lesson' && b.kind === 'dsa') || it.milestone)) continue;
        const k = it.id || it.slug || it.key;
        if (seen.has(k) || itemDone(it)) continue;
        seen.add(k); out.push(Object.assign({ from: day.date }, it));
      }
    }
    return out;
  }
  function resolveDue() {
    const T = today();
    return Object.entries(S.problems).filter(([, p]) => !p.x && p.due && p.due <= T && p.last !== T).map(([slug]) => slug);
  }

  /* ---------- posters (authored SVG per track) ---------- */
  function poster(tid, n, seedExtra = '', par = 'xMidYMin slice') {
    const t = TRACK[tid] || TRACK['start-here'];
    const r = rng(hash(tid + ':' + n + seedExtra));
    const fg = t.fg; const W = 200; const H = 300; const parts = [];
    const op = (a) => `fill-opacity="${a}"`;
    const line = (x1, y1, x2, y2, w = 2, a = 0.55) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${fg}" stroke-width="${w}" stroke-opacity="${a}"/>`;
    const circ = (x, y, rr, a = 1, stroke) => (stroke ? `<circle cx="${x}" cy="${y}" r="${rr}" fill="none" stroke="${fg}" stroke-width="${stroke}" stroke-opacity="${a}"/>` : `<circle cx="${x}" cy="${y}" r="${rr}" fill="${fg}" ${op(a)}/>`);
    const rect = (x, y, w, h, a = 1, stroke) => (stroke ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${fg}" stroke-width="${stroke}" stroke-opacity="${a}"/>` : `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fg}" ${op(a)}/>`);
    // Variant index: consecutive lessons get different compositions, not just jitter.
    const v = Number.isFinite(+n) ? Math.abs(+n) % 4 : hash(String(n)) % 4;
    switch (t.motif) {
      case 'moon': {
        for (let i = 0; i < 26; i++) parts.push(circ(r() * W, r() * 160, r() * 1.6 + 0.4, 0.3 + r() * 0.6));
        if (v === 1) {
          // full moon with craters
          const cx = 80 + r() * 40; const cy = 90; const rr = 46;
          parts.push(circ(cx, cy, rr, 0.85));
          for (let i = 0; i < 5; i++) parts.push(`<circle cx="${cx - 26 + r() * 52}" cy="${cy - 26 + r() * 52}" r="${4 + r() * 8}" fill="${t.bg}" fill-opacity=".35"/>`);
        } else if (v === 2) {
          // moon setting behind a horizon
          const cx = 60 + r() * 80;
          parts.push(`<circle cx="${cx}" cy="140" r="52" fill="${fg}" fill-opacity=".9"/>`, `<rect x="0" y="140" width="${W}" height="${H - 140}" fill="${t.bg}"/>`);
          for (let i = 0; i < 4; i++) parts.push(rect(10 + i * 8, 148 + i * 9, 180 - i * 16, 2, 0.5 - i * 0.1));
        } else if (v === 3) {
          // thin crescent tied to a constellation
          const cx = 140; const cy = 70; const rr = 30;
          parts.push(`<circle cx="${cx}" cy="${cy}" r="${rr}" fill="${fg}" fill-opacity=".9"/><circle cx="${cx + rr * 0.3}" cy="${cy - rr * 0.18}" r="${rr * 0.95}" fill="${t.bg}"/>`);
          const pts = Array.from({ length: 5 }, (_, i) => [24 + i * 22 + r() * 10, 90 + r() * 60]);
          parts.push(`<path d="M${pts.map((p) => p.join(' ')).join(' L')}" fill="none" stroke="${fg}" stroke-width="1.2" stroke-opacity=".45"/>`, ...pts.map(([x, y]) => circ(x, y, 3, 0.95)));
        } else {
          const cx = 70 + r() * 70; const cy = 60 + r() * 40; const rr = 34 + r() * 22; const off = 0.35 + r() * 0.35;
          parts.push(`<circle cx="${cx}" cy="${cy}" r="${rr}" fill="${fg}" fill-opacity=".9"/><circle cx="${cx + rr * off}" cy="${cy - rr * 0.3}" r="${rr * 0.92}" fill="${t.bg}"/>`);
        }
        break;
      }
      case 'array': {
        const cells = 7; const hi = 1 + Math.floor(r() * (cells - 1)); const lo = Math.floor(r() * hi);
        for (let i = 0; i < cells; i++) parts.push(rect(14 + i * 25, 62, 22, 22, i >= lo && i <= hi ? 0.95 : 0.22));
        parts.push(`<path d="M${25 + lo * 25} 92 l-7 12 h14z M${25 + hi * 25} 92 l-7 12 h14z" fill="${fg}"/>`);
        for (let i = 0; i < cells; i++) { const h = 10 + r() * 36; parts.push(rect(14 + i * 25, 158 - h, 22, h, 0.18)); }
        break;
      }
      case 'tree': {
        const lv = [[100, 36]]; let prev = lv; const all = [[100, 36]];
        for (let d = 1; d < 4; d++) {
          const next = [];
          prev.forEach(([x, y]) => { const sp = 76 / d; [x - sp / 1.6, x + sp / 1.6].forEach((nx) => { if (r() > 0.22 || d < 2) { parts.push(line(x, y, nx, y + 38, 2, 0.5)); next.push([nx, y + 38]); } }); });
          all.push(...next); prev = next;
        }
        const path = new Set([0, 1 + Math.floor(r() * 2)]);
        all.forEach(([x, y], i) => parts.push(circ(x, y, 8, path.has(i) || r() > 0.7 ? 0.95 : 0.32)));
        break;
      }
      case 'boxes': {
        const k = 2 + Math.floor(r() * 3);
        parts.push(rect(70, 22, 60, 22, 0.9));
        for (let i = 0; i < k; i++) { const x = 24 + i * (152 / k) + (152 / k - 30) / 2; parts.push(line(100, 44, x + 15, 74), rect(x, 74, 30, 22, 0.42), line(x + 15, 96, 100, 124, 1.5, 0.35)); }
        parts.push(`<ellipse cx="100" cy="128" rx="30" ry="8" fill="${fg}" fill-opacity=".85"/><rect x="70" y="128" width="60" height="24" fill="${fg}" fill-opacity=".35"/>`);
        break;
      }
      case 'fanout': {
        const cx = 34 + r() * 30; const cy = 50 + r() * 60; const n = 9 + Math.floor(r() * 6);
        for (let i = 0; i < n; i++) { const y = 18 + i * (140 / (n - 1)); parts.push(line(cx, cy, 184, y, 1.5, 0.25 + r() * 0.5), circ(184, y, 3.5, 0.8)); }
        parts.push(circ(cx, cy, 15, 0.95));
        break;
      }
      case 'pages': {
        // CPU scheduling Gantt: process lanes over time, one slice highlighted
        const lanes = 4; const hiLane = Math.floor(r() * lanes);
        for (let l = 0; l < lanes; l++) {
          const y = 66 + l * 25; parts.push(line(12, y + 10, 190, y + 10, 1, 0.18));
          let x = 12 + r() * 20;
          while (x < 180) { const w = 14 + r() * 34; if (r() > 0.45) parts.push(rect(x, y, Math.min(w, 190 - x), 20, l === hiLane ? 0.92 : 0.38)); x += w + 6; }
        }
        parts.push(line(12 + r() * 170, 50, 12 + r() * 170, 160, 1.5, 0.7));
        break;
      }
      case 'btree': {
        const key = (x, y, w, a) => { parts.push(rect(x, y, w, 18, a)); for (let i = 1; i < 3; i++) parts.push(line(x + (w / 3) * i, y, x + (w / 3) * i, y + 18, 1.5, 0.6)); };
        key(64, 26, 72, 0.9);
        const hot = Math.floor(r() * 3);
        [10, 72, 134].forEach((x, i) => { parts.push(line(64 + 24 * i + 12, 44, x + 28, 82, 1.5, 0.5)); key(x, 82, 56, i === hot ? 0.85 : 0.35); });
        for (let i = 0; i < 6; i++) parts.push(rect(10 + i * 31, 134, 26, 14, i === hot * 2 ? 0.9 : 0.2 + r() * 0.3));
        break;
      }
      case 'arcs': {
        for (let i = 1; i < 6; i++) parts.push(`<path d="M0 160 A ${i * 30} ${i * 30} 0 0 1 ${i * 30} ${160 - i * 30}" fill="none" stroke="${fg}" stroke-width="2" stroke-opacity="${0.15 + i * 0.12}"/>`);
        for (let i = 0; i < 5; i++) { const a = r() * Math.PI / 2; const rr = 30 * (1 + Math.floor(r() * 5)); parts.push(rect(Math.sin(a) * rr - 4, 160 - Math.cos(a) * rr - 4, 8, 8, 0.95)); }
        break;
      }
      case 'classes': {
        const box = (x, y, a) => { parts.push(rect(x, y, 70, 54, a, 2), rect(x, y, 70, 14, a)); for (let i = 0; i < 3; i++) parts.push(rect(x + 8, y + 21 + i * 10, 24 + r() * 30, 4, 0.5)); };
        box(64, 18, 0.9); box(16, 104, r() > 0.5 ? 0.85 : 0.45); box(114, 104, 0.45);
        parts.push(line(51, 104, 90, 84), line(149, 104, 110, 84), `<path d="M100 72 l-7 12 h14z" fill="none" stroke="${fg}" stroke-width="2"/>`);
        break;
      }
      case 'braces': {
        parts.push(`<text x="${10 + r() * 30}" y="132" font-family="Bebas Neue" font-size="112" fill="${fg}" fill-opacity=".85">{ }</text>`);
        for (let i = 0; i < 3; i++) parts.push(rect(64, 66 + i * 12, 24 + r() * 44, 4, 0.55));
        break;
      }
      case 'snake': {
        // a NumPy ndarray: bracketed matrix with a broadcast row highlighted
        const rows = 4; const cols = 5; const hr = Math.floor(r() * rows);
        parts.push(`<path d="M22 62 h-8 v${rows * 25 + 4} h8 M178 62 h8 v${rows * 25 + 4} h-8" fill="none" stroke="${fg}" stroke-width="3" stroke-opacity=".8"/>`);
        for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) parts.push(rect(26 + j * 30, 66 + i * 25, 24, 19, i === hr ? 0.95 : 0.12 + r() * 0.4));
        break;
      }
      case 'contour': {
        const cx = 110 + r() * 30; const cy = 86;
        for (let i = 1; i < 7; i++) parts.push(`<ellipse cx="${cx}" cy="${cy}" rx="${i * 14}" ry="${i * 8}" fill="none" stroke="${fg}" stroke-width="1.6" stroke-opacity="${0.15 + i * 0.08}" transform="rotate(-24 ${cx} ${cy})"/>`);
        let x = 14 + r() * 20; let y = 20 + r() * 40; for (let i = 0; i < 7; i++) { const nx = x + (cx - x) * 0.45; const ny = y + (cy - y) * 0.45; parts.push(line(x, y, nx, ny, 2, 0.9), circ(nx, ny, 3, 1)); x = nx; y = ny; }
        break;
      }
      case 'scatter': {
        const m = 0.35 + r() * 0.35;
        for (let i = 0; i < 30; i++) { const x = 10 + r() * 180; const y = 150 - x * m - (r() - 0.5) * 46; parts.push(circ(x, y, 3.2, 0.35 + r() * 0.5)); }
        parts.push(line(0, 150, 200, 150 - 200 * m, 3, 0.95));
        break;
      }
      case 'neurons': {
        const L = [3, 4 + Math.floor(r() * 2), 3 + Math.floor(r() * 2), 2]; const pos = L.map((n, li) => Array.from({ length: n }, (_, i) => [24 + li * 50, 88 - (n - 1) * 15 + i * 30]));
        for (let li = 0; li < pos.length - 1; li++) pos[li].forEach(([x, y]) => pos[li + 1].forEach(([x2, y2]) => parts.push(line(x, y, x2, y2, 1, 0.08 + r() * 0.45))));
        pos.flat().forEach(([x, y]) => parts.push(circ(x, y, 7, 0.85)));
        break;
      }
      case 'attention': {
        const N = 8; const s = 17; const q = Math.floor(r() * N);
        for (let i = 0; i < N; i++) for (let j = 0; j <= i; j++) parts.push(rect(30 + j * s, 18 + i * s, s - 2, s - 2, j === i ? 0.95 : i === q ? 0.5 + r() * 0.45 : 0.06 + r() * 0.4));
        break;
      }
      case 'rays': {
        const cx = 110 + r() * 60; const cy = 50 + r() * 30;
        for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; parts.push(line(cx, cy, cx + Math.cos(a) * 200, cy + Math.sin(a) * 200, 1.2, 0.1 + r() * 0.25)); }
        parts.push(circ(cx, cy, 16, 0.95), `<ellipse cx="${cx}" cy="${cy}" rx="64" ry="20" fill="none" stroke="${fg}" stroke-width="2" stroke-opacity=".7" transform="rotate(-18 ${cx} ${cy})"/>`);
        break;
      }
      case 'quotes': {
        const x = 70 + r() * 50;
        parts.push(`<text x="${x}" y="150" font-family="Bebas Neue" font-size="150" fill="${fg}" fill-opacity=".85">“</text>`);
        for (let i = 0; i < 4; i++) parts.push(rect(18, 70 + i * 12, 30 + r() * 40, 5, 0.35));
        break;
      }
      case 'code': {
        if (v === 1) {
          // terminal: prompt lines and a block cursor
          for (let i = 0; i < 6; i++) { parts.push(`<path d="M24 ${66 + i * 16} l6 4 -6 4" fill="none" stroke="${fg}" stroke-width="2" stroke-opacity=".7"/>`, rect(38, 67 + i * 16, 20 + r() * 90, 5, i === 5 ? 0.95 : 0.35)); }
          parts.push(rect(38 + 20 + r() * 60, 146, 9, 14, 0.95));
        } else if (v === 2) {
          // braces around a block
          parts.push(`<text x="22" y="128" font-family="JetBrains Mono, monospace" font-size="76" fill="${fg}" fill-opacity=".85">{</text><text x="132" y="128" font-family="JetBrains Mono, monospace" font-size="76" fill="${fg}" fill-opacity=".85">}</text>`);
          for (let i = 0; i < 4; i++) parts.push(rect(68, 70 + i * 13, 20 + r() * 40, 5, 0.3 + r() * 0.5));
        } else if (v === 3) {
          // diff: removed and added lines
          for (let i = 0; i < 8; i++) { const add = r() < 0.5; const a = i === 3 || i === 5; parts.push(rect(14, 60 + i * 13, 172, 11, a ? (add ? 0.22 : 0.1) : 0.04), rect(20, 63 + i * 13, 5, 5, a ? 0.95 : 0.2), rect(32, 63 + i * 13, 30 + r() * 110, 5, a ? 0.9 : 0.3)); }
        } else {
          const lines = 8 + Math.floor(r() * 3); let d = 0; const hot = Math.floor(r() * lines);
          for (let i = 0; i < lines; i++) { d = Math.max(0, Math.min(3, d + (r() < 0.35 ? 1 : r() < 0.5 ? -1 : 0))); const w = 30 + r() * 80; parts.push(rect(24 + d * 16, 62 + i * 11, w, 5, i === hot ? 0.95 : 0.35)); }
        }
        break;
      }
      case 'loop': {
        if (v === 1) {
          // grid world: a path from start to goal
          const N = 5; const s = 26; const x0 = 35; const y0 = 50; let cx = 0; let cy = N - 1; const path = [[cx, cy]];
          while (cx < N - 1 || cy > 0) { if (cx < N - 1 && (cy === 0 || r() < 0.5)) cx++; else cy--; path.push([cx, cy]); }
          for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) parts.push(rect(x0 + j * s, y0 + i * s, s - 3, s - 3, 0.1));
          path.forEach(([px, py], k) => parts.push(rect(x0 + px * s, y0 + py * s, s - 3, s - 3, 0.25 + 0.6 * (k / path.length))));
          parts.push(circ(x0 + (N - 1) * s + s / 2 - 1.5, y0 + s / 2 - 1.5, 6, 1));
        } else if (v === 2) {
          // reward curve climbing over episodes
          let d = ''; let y = 160;
          for (let x = 14; x <= 190; x += 8) { y = Math.max(64, 160 - 92 * (1 - Math.exp(-(x - 14) / 60)) + (r() - 0.5) * 22); d += `${x > 14 ? 'L' : 'M'}${x} ${y.toFixed(1)} `; parts.push(circ(x, y, 1.6, 0.45)); }
          parts.push(`<path d="${d}" fill="none" stroke="${fg}" stroke-width="2.6" stroke-opacity=".95"/>`, line(14, 166, 190, 166, 1.2, 0.35));
        } else if (v === 3) {
          // action tree from one state
          const root = [100, 62]; const kids = [[44, 112], [100, 112], [156, 112]]; const best = Math.floor(r() * 3);
          kids.forEach(([x, y], i) => { parts.push(line(root[0], root[1], x, y, i === best ? 3 : 1.6, i === best ? 0.95 : 0.35), circ(x, y, 9, i === best ? 0.95 : 0.35)); [-14, 14].forEach((o) => parts.push(line(x, y, x + o, 156, 1.2, 0.3), circ(x + o, 156, 5, 0.3))); });
          parts.push(circ(root[0], root[1], 11, 0.95));
        } else {
          // agent ⇄ environment; positions vary per lesson
          const ax = 20 + r() * 20; const ay = 66 + r() * 20; const ex = 104 + r() * 20; const ey = 112 + r() * 16;
          parts.push(rect(ax, ay, 62, 40, 0.85), rect(ex, ey, 62, 40, 0.35, 2));
          parts.push(`<path d="M${ax + 62} ${ay + 16} C ${ex + 30} ${ay - 4}, ${ex + 50} ${ay + 16}, ${ex + 38} ${ey}" fill="none" stroke="${fg}" stroke-width="2.5" stroke-opacity=".8"/><path d="M${ex} ${ey + 22} C ${ax + 30} ${ey + 42}, ${ax + 14} ${ey + 22}, ${ax + 26} ${ay + 40}" fill="none" stroke="${fg}" stroke-width="2.5" stroke-opacity=".5"/>`);
          parts.push(circ(ex + 38, ey, 4, 1), circ(ax + 26, ay + 40, 4, 1));
        }
        break;
      }
      case 'bell': {
        for (let k = 0; k < 3; k++) {
          const mu = 50 + r() * 100; const sg = 14 + r() * 22; let d = '';
          for (let x = 0; x <= 200; x += 4) { const y = 160 - 90 * Math.exp(-((x - mu) ** 2) / (2 * sg * sg)); d += `${x ? 'L' : 'M'}${x} ${y.toFixed(1)} `; }
          parts.push(`<path d="${d}" fill="none" stroke="${fg}" stroke-width="${k ? 1.6 : 3}" stroke-opacity="${k ? 0.4 : 0.95}"/>`);
        }
        break;
      }
      case 'bound': {
        const k1 = 40 + r() * 40; const k2 = 60 + r() * 60; const a = 50 + r() * 40;
        let up = ''; let lo = ''; let mid = '';
        for (let x = 10; x <= 190; x += 6) { const base = 150 - a * Math.exp(-(x - 10) / k1); const gap = 34 * Math.exp(-(x - 10) / k2) + 4; mid += `${x > 10 ? 'L' : 'M'}${x} ${(220 - base).toFixed(1)} `; up += `${x > 10 ? 'L' : 'M'}${x} ${(220 - base - gap).toFixed(1)} `; lo += `${x > 10 ? 'L' : 'M'}${x} ${(220 - base + gap).toFixed(1)} `; }
        parts.push(`<path d="${up}" fill="none" stroke="${fg}" stroke-width="1.5" stroke-opacity=".4" stroke-dasharray="4 4"/><path d="${lo}" fill="none" stroke="${fg}" stroke-width="1.5" stroke-opacity=".4" stroke-dasharray="4 4"/><path d="${mid}" fill="none" stroke="${fg}" stroke-width="3" stroke-opacity=".95"/>`);
        break;
      }
      case 'eye': {
        for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) parts.push(rect(30 + j * 20, 60 + i * 14, 18, 12, 0.08 + r() * 0.35));
        const bx = 50 + r() * 50; const by = 70 + r() * 30;
        parts.push(rect(bx, by, 70, 50, 0.95, 2.5));
        break;
      }
      case 'noise': {
        for (let i = 0; i < 60; i++) {
          const t = i / 60; const a = t * Math.PI * 2;
          const tx = 100 + 50 * Math.cos(a); const ty = 110 + 50 * Math.sin(a);
          const k = r(); const x = tx + (r() - 0.5) * 120 * k; const y = ty + (r() - 0.5) * 100 * k;
          parts.push(circ(x, y, 2.4, 0.25 + 0.7 * (1 - k)));
        }
        break;
      }
      case 'loss': {
        let d = ''; let y = 70;
        for (let x = 14; x <= 190; x += 4) { y = 70 + 80 * (1 - Math.exp(-(x - 14) / 50)) + (r() - 0.5) * 8; d += `${x > 14 ? 'L' : 'M'}${x} ${y.toFixed(1)} `; }
        const sx = 60 + r() * 80;
        parts.push(`<path d="${d}" fill="none" stroke="${fg}" stroke-width="2.4" stroke-opacity=".95"/>`, line(sx, 60, sx, 160, 1.2, 0.35));
        break;
      }
      case 'gpu': {
        const hot = Math.floor(r() * 16);
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) parts.push(rect(40 + j * 32, 60 + i * 25, 26, 20, i * 4 + j === hot ? 0.95 : 0.3));
        parts.push(rect(30, 162 - 2, 140, 6, 0.6));
        break;
      }
      case 'funnel': {
        [[20, 180], [44, 132], [68, 84], [88, 44]].forEach(([x, w], i) => parts.push(rect(x, 60 + i * 26, w, 18, 0.25 + i * 0.22)));
        for (let i = 0; i < 12; i++) parts.push(circ(30 + r() * 150, 52 - r() * 10, 2.2, 0.6));
        break;
      }
      case 'lens': {
        const cx = 90 + r() * 30; const cy = 100;
        for (let i = 0; i < 18; i++) parts.push(line(20 + i * 9, 70 + r() * 10, 20 + i * 9, 150 - r() * 10, 2, 0.15 + r() * 0.2));
        parts.push(circ(cx, cy, 30, 0.95, 3), line(cx + 21, cy + 21, cx + 46, cy + 46, 5, 0.95));
        for (let i = 0; i < 3; i++) parts.push(line(cx - 14 + i * 14, cy - 16, cx - 14 + i * 14, cy + 16, 2.5, 0.9));
        break;
      }
      case 'target': {
        if (v === 1) {
          // staircase: levels climbed toward an offer
          const steps = 5; const top = Math.floor(r() * 2) + 3;
          for (let i = 0; i < steps; i++) parts.push(rect(20 + i * 32, 160 - (i + 1) * 20, 30, (i + 1) * 20, i <= top ? 0.25 + i * 0.12 : 0.1));
          parts.push(circ(35 + top * 32, 160 - (top + 1) * 20 - 10, 7, 1));
        } else if (v === 2) {
          // offer letter with a check
          const x = 44 + r() * 20; const y = 58;
          parts.push(rect(x, y, 100, 116, 0.14), rect(x, y, 100, 116, 0.6, 2));
          for (let i = 0; i < 5; i++) parts.push(rect(x + 12, y + 16 + i * 12, 40 + r() * 36, 4, 0.4));
          parts.push(`<path d="M${x + 58} ${y + 94} l10 10 20 -24" fill="none" stroke="${fg}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`);
        } else if (v === 3) {
          // summit with a flag
          const px = 90 + r() * 30;
          parts.push(`<path d="M10 170 L${px} 72 L190 170 Z" fill="${fg}" fill-opacity=".22"/><path d="M50 170 L${px - 40} 120 L${px} 170 Z" fill="${fg}" fill-opacity=".14"/>`, line(px, 72, px, 40, 2.5, 0.95), `<path d="M${px} 40 h26 l-6 8 6 8 h-26z" fill="${fg}" fill-opacity=".95"/>`);
        } else {
          const cx = 100 + r() * 40; const cy = 96 + r() * 28;
          for (let i = 4; i >= 1; i--) parts.push(circ(cx, cy, i * 13, i % 2 ? 0.25 : 0.12));
          parts.push(circ(cx, cy, 6, 1), line(30 + r() * 20, 60, cx - 3, cy - 3, 2.5, 0.95));
        }
        break;
      }
      default: break;
    }
    return `<svg class="poster" viewBox="0 0 ${W} ${H}" preserveAspectRatio="${par}" aria-hidden="true"><rect width="${W}" height="${H}" fill="${t.bg}"/>${parts.join('')}</svg>`;
  }

  /* ---------- icons (authored, 24px grid, 1.75 stroke) ---------- */
  const IC = {
    today: '<path d="M4 5h16v14H4z"/><path d="M10 9.5v5l4.5-2.5z" fill="currentColor"/>',
    learn: '<rect x="3.5" y="4.5" width="5" height="7" rx="1"/><rect x="10" y="4.5" width="5" height="7" rx="1"/><rect x="16.5" y="4.5" width="4" height="7" rx="1"/><path d="M3.5 15.5h17M3.5 19h11"/>',
    review: '<rect x="6.5" y="3.5" width="12" height="15" rx="1.5"/><path d="M4 7v12.5A1.5 1.5 0 0 0 5.5 21H15"/><path d="M10 11h5"/>',
    plan: '<rect x="3.5" y="5" width="17" height="15" rx="1.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4M7.5 13h3M13.5 13h3M7.5 16.5h3"/>',
    problems: '<path d="M8.5 7 4 12l4.5 5M15.5 7 20 12l-4.5 5M13.5 4.5l-3 15"/>',
    resources: '<path d="M6 3.5h12v17l-6-4.5-6 4.5z"/>',
    stats: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    settings: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
    more: '<circle cx="5" cy="12" r="1.5" fill="currentColor"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><circle cx="19" cy="12" r="1.5" fill="currentColor"/>',
    sync: '<path d="M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3"/><path d="M18 3v4h-4M6 21v-4h4"/>',
    play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    left: '<path d="M15 5l-7 7 7 7"/>',
    right: '<path d="M9 5l7 7-7 7"/>',
    ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    phone: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>',
    moon: '<path d="M19 14.5A8 8 0 0 1 9.5 5a8 8 0 1 0 9.5 9.5z"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15" rx="1.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/><rect x="7" y="12.5" width="3" height="3" rx=".5" fill="currentColor"/>',
    highlights: '<path d="M14.5 4.5l5 5L10 19H5v-5z"/><path d="M12 7l5 5M4 21h16"/>',
    playbook: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20 20"/>',
    glossary: '<path d="M5 4.5h11a3 3 0 0 1 3 3v12H8a3 3 0 0 1-3-3z"/><path d="M5 16.5a3 3 0 0 1 3-3h11"/><path d="M9.5 10.5l2-5 2 5M10.2 8.8h2.6"/>',
    deep: '<path d="M12 3.5l8.5 4.5-8.5 4.5L3.5 8z"/><path d="M3.5 12l8.5 4.5 8.5-4.5M3.5 16l8.5 4.5 8.5-4.5"/>',
    wishlist: '<path d="M6 3.5h12v17l-6-4.5-6 4.5z"/><path d="M12 7.5v6M9 10.5h6"/>',
    mine: '<path d="M6 3.5h8l4 4v13H6z"/><path d="M14 3.5v4h4M9 13h6M9 16.5h4"/>',
    copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="1.5"/><path d="M15.5 8.5v-3a1 1 0 0 0-1-1h-9a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h3"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
  };
  const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;

  /* ---------- markdown (+ KaTeX math, diagrams, callouts) ---------- */
  // Math is lifted out before markdown runs so underscores/asterisks inside TeX survive.
  function protectMath(src, store) {
    return src.split(/(```[\s\S]*?```)/g).map((part, i) => (i % 2 ? part : part.replace(/(`+)[\s\S]*?\1|\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)/g, (m, tick, d1, d2, inl) => {
      if (tick) return m;
      store.push({ tex: d1 ?? d2 ?? inl, display: inl == null });
      return `MATHTOKEN${store.length - 1}X`;
    }))).join('');
  }
  function restoreMath(html, store) {
    return html.replace(/MATHTOKEN(\d+)X/g, (m, i) => {
      const it = store[+i];
      try { return window.katex.renderToString(it.tex, { displayMode: it.display, throwOnError: false, output: 'html' }); } catch { return esc(it.tex); }
    });
  }
  const md = (s) => { const st = []; return restoreMath(window.marked.parse(protectMath(s, st), { gfm: true, breaks: false }), st); };
  const mdi = (s) => { const st = []; return restoreMath(window.marked.parseInline(protectMath(s, st), { gfm: true }), st); };
  const CALLOUT = { TLDR: 'In 30 seconds', DEF: 'Definition', KEY: 'Key idea', ANALOGY: 'Analogy', EXAMPLE: 'Worked example', PITFALL: 'Common mistake', REMEMBER: 'Remember', DEEP: 'Go deeper', MATH: 'The math', INTERVIEW: 'Interview angle', TRY: 'Try it', CODE: 'Read the code', WHY: 'Why it matters' };
  function enhance(root) {
    root.querySelectorAll('pre code.language-diagram').forEach((el) => {
      const pre = el.closest('pre');
      try { pre.outerHTML = window.NSDiagram.render(JSON.parse(el.textContent)); } catch (e) { pre.outerHTML = `<p class="dg-error">Diagram could not be drawn: ${esc(e.message)}</p>`; }
    });
    root.querySelectorAll('pre code').forEach((el) => { try { window.hljs.highlightElement(el); } catch { /* unknown language */ } });
    root.querySelectorAll('blockquote').forEach((bq) => {
      const p = bq.firstElementChild;
      const m = p && p.tagName === 'P' && p.innerHTML.match(/^\s*\[!([A-Z]+)\][ \t]*([^\n<]*)(?:\n|<br>)?/);
      if (!m || !CALLOUT[m[1]]) return;
      const type = m[1]; const title = m[2].trim();
      p.innerHTML = p.innerHTML.slice(m[0].length);
      if (!p.innerHTML.trim()) p.remove();
      if (type === 'DEF') {
        // Definitions render as dictionary entries; consecutive DEFs share one panel.
        const defRow = `<div class="def" data-term="${esc(title.replace(/<[^>]+>/g, ''))}"><dt>${title}</dt><dd>${bq.innerHTML.replace(/\s*<em>(Example:?)<\/em>/g, '</p><p><em>$1</em>')}</dd></div>`;
        const prevDefs = bq.previousElementSibling;
        if (prevDefs && prevDefs.classList.contains('defs')) { prevDefs.querySelector('dl').insertAdjacentHTML('beforeend', defRow); bq.remove(); } else { const box = document.createElement('div'); box.className = 'defs'; box.innerHTML = `<dl>${defRow}</dl>`; bq.replaceWith(box); }
        return;
      }
      const isDeep = type === 'DEEP';
      const el = document.createElement(isDeep ? 'details' : 'aside');
      el.className = `callout c-${type.toLowerCase()}`;
      if (isDeep && S.prefs.deep) el.open = true;
      // Drop the type label when the heading right above already says it (e.g. "## Try it" + TRY callout).
      const prev = bq.previousElementSibling;
      const dup = prev && /^H[2-4]$/.test(prev.tagName) && prev.textContent.trim().toLowerCase() === CALLOUT[type].toLowerCase();
      const head = `${dup && title ? '' : `<span class="c-kind">${CALLOUT[type]}</span>`}${title ? `<span class="c-title">${title}</span>` : ''}`;
      el.innerHTML = `${isDeep ? `<summary class="c-head"><span>${head}</span></summary>` : (head ? `<div class="c-head">${head}</div>` : '')}<div class="c-body">${bq.innerHTML}</div>`;
      bq.replaceWith(el);
    });
    root.querySelectorAll('table').forEach((tb) => { if (!tb.parentElement.classList.contains('table-wrap')) { const w = document.createElement('div'); w.className = 'table-wrap'; tb.replaceWith(w); w.appendChild(tb); } });
    root.querySelectorAll('a[href^="http"]').forEach((a) => { a.target = '_blank'; a.rel = 'noopener'; });
  }
  function stepDiagram(fig, i) {
    const n = +fig.dataset.n; i = Math.max(0, Math.min(n - 1, i)); fig.dataset.i = i;
    fig.querySelectorAll('.dg-frame').forEach((g) => { g.style.display = +g.dataset.f === i ? '' : 'none'; });
    fig.querySelectorAll('.dg-note').forEach((p) => { p.hidden = +p.dataset.f !== i; });
    const r = fig.querySelector('[data-act="dg-range"]'); if (r) r.value = i;
    const c = fig.querySelector('.dg-count b'); if (c) c.textContent = i + 1;
    if (lightFig === fig) syncLightbox();
  }
  // Phone: full-screen diagram viewer. Opens fit-to-width (pinch to zoom); "Actual size" shows it 1:1 with panning.
  let lightFig = null; let lightbox = null;
  function syncLightbox() {
    const fig = lightFig; if (!fig || !lightbox) return;
    lightbox.querySelector('.dg-lightbox-body').innerHTML = fig.querySelector('.dg-svg').outerHTML;
    const notes = fig.querySelector('.dg-notes'); const steps = fig.querySelector('.dg-steps'); const cap = fig.querySelector('.dg-cap');
    const foot = lightbox.querySelector('.dg-lightbox-foot');
    foot.innerHTML = `${cap ? cap.outerHTML.replace('<figcaption', '<p').replace('</figcaption>', '</p>') : ''}${notes ? notes.outerHTML : ''}${steps ? `<div class="dg-steps"><button type="button" class="dg-btn" data-act="dg-lstep" data-d="-1">Prev</button><span class="dg-count"><b>${+fig.dataset.i + 1}</b> / ${fig.dataset.n}</span><button type="button" class="dg-btn" data-act="dg-lstep" data-d="1">Next</button></div>` : ''}`;
    foot.hidden = !foot.textContent.trim() && !steps;
  }
  function openDiagram(fig) {
    if (!lightbox) {
      lightbox = document.createElement('div'); lightbox.className = 'dg-lightbox'; lightbox.hidden = true;
      lightbox.innerHTML = '<div class="dg-lightbox-bar"><b></b><span class="bar-actions"><button type="button" class="btn sm" data-act="dg-actual">Actual size</button><button type="button" class="btn sm" data-act="dg-close">Close</button></span></div><div class="dg-lightbox-body"></div><div class="dg-lightbox-foot"></div>';
      lightbox.addEventListener('click', (e) => {
        const b = e.target.closest('[data-act="dg-lstep"]'); if (b) stepDiagram(lightFig, +lightFig.dataset.i + +b.dataset.d);
        const a = e.target.closest('[data-act="dg-actual"]'); if (a) { const on = lightbox.classList.toggle('actual'); a.textContent = on ? 'Fit to screen' : 'Actual size'; }
      });
      document.body.appendChild(lightbox);
    }
    lightFig = fig; lightbox.classList.remove('actual'); lightbox.querySelector('[data-act="dg-actual"]').textContent = 'Actual size';
    const t = fig.querySelector('.dg-title'); lightbox.querySelector('b').textContent = t ? t.textContent : 'Diagram';
    lightbox.style.setProperty('--track', getComputedStyle(fig).getPropertyValue('--track'));
    syncLightbox(); lightbox.hidden = false; document.body.style.overflow = 'hidden';
  }
  function closeDiagram() { if (lightbox) lightbox.hidden = true; lightFig = null; document.body.style.overflow = ''; }

  /* ---------- shared fragments ---------- */
  const DIFF = { E: 'Easy', M: 'Medium', H: 'Hard' };
  const CONF = { 1: 'Shaky', 2: 'Okay', 3: 'Solid' };
  const kindTrack = { dsa: 'dsa-patterns', sd: 'sd-fundamentals', cs: 'os', ml: 'ml-foundations', side: 'start-here', recap: 'start-here', review: 'start-here', beh: 'behavioral', mock: 'dsa-foundations' };

  function lessonTile(id, opts = {}) {
    const l = BY_ID[id]; if (!l) return '';
    const t = TRACK[l.tid]; const done = isLearned(id);
    return `<a class="tile lesson-tile ${done ? 'is-done' : ''}" href="#/lesson/${l.tid}/${l.idx}" data-key="${esc(id)}" style="background:${t.bg}">
      ${poster(l.tid, l.idx, '', 'xMinYMin meet')}
      <span class="tile-num">${pad(l.idx + 1)}</span>
      <span class="tile-body">
        <span class="tile-title">${esc(l.short)}</span>
        <span class="tile-meta"><span class="chip">${esc(t.title)}</span><span><span class="num">${l.mins}</span> min</span>${done ? `<span class="chip ok">${icon('check')}Learned</span>` : ''}${opts.from ? `<span class="chip">from ${fmtDate(opts.from)}</span>` : ''}</span>
        <span class="tile-more">${esc(l.summary)}</span>
      </span>
    </a>`;
  }
  // Problem tiles are posters too; rating controls reveal on focus/hover (desktop) or tap (phone).
  function problemTile(slug, opts = {}) {
    const p = D.P[slug] || [slug, 'M']; const st = live('problems', slug);
    const isRes = opts.resolveKey; const done = isRes ? taskDone(opts.resolveKey) : !!st;
    const hasNote = live('notes', 'p:' + slug);
    return `<div class="tile prob-tile ${done ? 'is-done' : ''}" data-key="${esc(slug)}" tabindex="0"     data-act="open-tile" style="background:${TRACK['dsa-patterns'].bg}">
          ${poster('dsa-patterns', hash(slug) % 97, slug, 'xMinYMin meet')}
      <span class="tile-num diff-mark d-${p[1]}">${p[1]}</span>
      <span class="tile-body">
        <span class="tile-title">${isRes ? 'Re-solve · ' : ''}${esc(p[0])}</span>
        <span class="tile-meta"><span class="diff d-${p[1]}">${DIFF[p[1]]}</span>${st ? `<span class="chip">${CONF[st.c]}${st.k > 1 ? ` · ×<span class="num">${st.k}</span>` : ''}</span>` : ''}${opts.from ? `<span class="chip">from ${fmtDate(opts.from)}</span>` : ''}${hasNote ? '<span class="chip">in error log</span>' : ''}</span>
        <span class="prob-actions">
          <a class="link" href="https://leetcode.com/problems/${slug}/" target="_blank" rel="noopener">Open on LeetCode ${icon('ext', 'sm')}</a>
          ${isRes
            ? `<button class="btn sm ${done ? 'on' : ''}" data-act="task" data-key="${esc(opts.resolveKey)}">${done ? icon('check') + 'Re-solved' : 'Mark re-solved'}</button>`
            : `<span class="seg">${[1, 2, 3].map((c) => `<button class="${st && st.c === c ? 'on' : ''}" data-act="solve" data-slug="${slug}" data-c="${c}" aria-label="Solved, felt ${CONF[c]}">${CONF[c]}</button>`).join('')}</span>
               ${st ? `<button class="link" data-act="unsolve" data-slug="${slug}">Undo solved</button>` : ''}`}
          <button class="link" data-act="pnote" data-slug="${slug}">${hasNote ? 'Edit error log' : 'Add to error log'}</button>
        </span>
      </span>
    </div>`;
  }
  function taskTile(it, kind) {
    const done = taskDone(it.key);
    return `<div class="tile task-tile ${done ? 'is-done' : ''} ${it.milestone ? 'milestone' : ''}" data-key="${esc(it.key)}">
      ${poster(kindTrack[kind] || 'start-here', hash(it.key) % 40, it.key)}
      <span class="tile-body">
        <span class="tile-title">${mdi(esc(it.label))}</span>
        <button class="btn sm ${done ? 'on' : ''}" data-act="task" data-key="${esc(it.key)}">${done ? icon('check') + 'Done' : 'Mark done'}</button>
      </span>
    </div>`;
  }
  function blockTile(b, next) {
    const doneN = b.items.filter(itemDone).length; const done = blockDone(b);
    const label = b.topic ? `${b.label.split(' —')[0]} · ${b.topic}` : b.label.split(' —')[0];
    return `<button class="tile block-tile ${done ? 'is-done' : ''} ${next ? 'is-next' : ''}" data-act="goto" data-target="${esc(b.id)}" style="background:${(TRACK[kindTrack[b.kind]] || TRACK['start-here']).bg}">
      <span class="tile-art">${poster(kindTrack[b.kind] || 'start-here', hash(b.id) % 50, b.id)}</span>
      <span class="tile-num num">${b.time}</span>
      <span class="tile-body">
        <span class="tile-title">${esc(label)}</span>
        <span class="tile-meta"><span><span class="num">${fmtMins(b.mins)}</span></span>${b.items.length ? `<span><span class="num">${doneN}/${b.items.length}</span> done</span>` : ''}${next ? '<span class="chip">Up next</span>' : ''}</span>
      </span>
    </button>`;
  }
  function cardsTile() {
    const cs = cardStats();
    return `<a class="tile task-tile cards-tile ${cs.total && cs.dueTotal === 0 ? 'is-done' : ''}" href="#/review">
      ${poster('start-here', 3, 'cards')}
      <span class="tile-body">
        <span class="tile-title"><span class="big">${cs.dueTotal}</span> cards due</span>
        <span class="tile-meta">${cs.total ? `<span>≈ <span class="num">${Math.max(1, Math.round(cs.dueTotal * 0.2))}</span> min · <span class="num">${cs.total}</span> in your deck</span>` : 'Cards join your deck as you learn lessons'}</span>
      </span>
    </a>`;
  }
  function itemTile(it, b) {
    if (it.type === 'lesson') return lessonTile(it.id, it);
    if (it.type === 'problem') return problemTile(it.slug, it);
    if (it.type === 'resolve') return problemTile(it.slug, Object.assign({ resolveKey: it.key }, it));
    if (it.type === 'task') return taskTile(it, b ? b.kind : 'recap');
    if (it.type === 'cards') return cardsTile();
    return '';
  }
  function row(key, heading, sub, tiles, extraCls = '', id = '') {
    return `<section class="row ${extraCls}" data-row="${esc(key)}"${id ? ` id="${esc(id)}"` : ''}>
      <header class="row-head"><h2>${heading}</h2>${sub ? `<span class="row-sub">${sub}</span>` : ''}
        <span class="row-nav"><button class="icon-btn" data-act="scroll" data-dir="-1" aria-label="Scroll left">${icon('left')}</button><button class="icon-btn" data-act="scroll" data-dir="1" aria-label="Scroll right">${icon('right')}</button></span>
      </header>
      <div class="row-track">${tiles || '<p class="empty">Nothing here.</p>'}</div>
    </section>`;
  }
  function blockRow(b, date) {
    const doneN = b.items.filter(itemDone).length;
    const prog = b.items.length ? `<span class="num">${doneN}/${b.items.length}</span>` : '';
    const head = `<span class="num time">${b.time || ''}</span> ${esc(b.topic ? `${b.label.split(' —')[0]} · ${b.topic}` : b.label)}`;
    const sub = `${b.mins ? fmtMins(b.mins) : ''}${b.mock ? ' · timed, interview conditions' : ''} ${prog}${blockDone(b) ? ` <span class="chip ok">${icon('check')}Done</span>` : ''}`;
    const tiles = b.items.map((it) => itemTile(it, b)).join('') || (b.q ? '<p class="empty">Queue finished — pick anything from Learn.</p>' : '');
    return row(`${date}-${b.id}`, head, sub, tiles, blockDone(b) ? 'is-done' : '', `blk-${b.id}`);
  }

  /* ---------- views ---------- */
  const V = {};

  V.today = (dateArg) => {
    const T = today(); const d = dateArg || T; const isToday = d === T;
    project();
    const day = PROJ[d];
    const cs = cardStats();
    const iv = S.interview && !S.interview.x && S.interview.date >= T ? S.interview : null;
    let html = '';
    const dayNo = diffDays(D.PLAN.start, d) + 1;
    const totalDays = diffDays(D.PLAN.start, D.PLAN.end) + 1;
    const readyIn = diffDays(T, D.PLAN.ready);
    const carry = isToday ? carryOver() : [];
    const due = isToday ? resolveDue() : [];

    if (isToday && iv) {
      const left = diffDays(T, iv.date);
      html += `<section class="billboard interview">
        <h1>${left === 0 ? 'Interview today' : `Interview in ${left} day${left > 1 ? 's' : ''}`}</h1>
        <p class="bill-sub">${esc(iv.company || 'Company')} · ${esc(iv.role || 'Role')} · ${fmtDate(iv.date, true)}. The regular plan is paused below; everything here is for this interview.</p>
        <div class="bill-actions"><a class="btn primary lg" href="#/review">${icon('play')}Review ${cs.dueTotal} cards</a><a class="btn lg" href="#/settings">Edit interview</a></div>
      </section>`;
      const groups = D.INTERVIEW_CHECKLIST.filter((g) => left <= g.from && left >= g.to);
      const tiles = groups.flatMap((g) => g.items).map((label) => taskTile({ key: `iv|${iv.date}|${hash(label)}`, label }, 'mock')).join('');
      html += row('iv', 'Interview sprint', `T-${left}`, tiles);
      if (due.length) html += row('resolve', 'Re-solve today', 'Spaced re-solving of problems you rated shaky', due.map((s) => problemTile(s)).join(''));
    }

    if (!day && d > D.PLAN.end) {
      html += `<section class="billboard"><h1>Plan complete. Keep going.</h1><p class="bill-sub">Lessons, cards and problems keep flowing from the queues.</p></section>`;
    } else if (!day) {
      html += `<section class="billboard"><h1>Plan starts ${fmtDate(D.PLAN.start, true)}</h1><p class="bill-sub">Read the Start Here track while you wait.</p><div class="bill-actions"><a class="btn primary lg" href="#/learn/start-here">${icon('play')}Start Here</a></div></section>`;
    } else if (day.away) {
      html += `<section class="billboard away"><h1>Away · back ${fmtDate(addDays(D.PLAN.away.to, 1), true)}</h1><p class="bill-sub">${esc(D.PLAN.away.label)}</p><div class="bill-actions"><a class="btn lg" href="#/review">Review ${cs.dueTotal} cards</a></div></section>`;
    } else {
      const ph = phaseOf(d);
      const dsaB = day.blocks.find((b) => b.topic);
      const mlB = day.blocks.find((b) => b.kind === 'ml' && b.items.length && b.items[0].type === 'lesson');
      const headline = dsaB ? dsaB.topic : mlB ? BY_ID[mlB.items[0].id].short : 'Deep work';
      const totalMins = day.blocks.reduce((a, b) => a + (b.mins || 0), 0);
      const allItems = day.blocks.flatMap((b) => b.items);
      const next = allItems.find((it) => !itemDone(it) && it.type === 'lesson');
      const doneBlocks = day.blocks.filter(blockDone).length;
      const artTrack = dsaB ? 'dsa-patterns' : mlB ? BY_ID[mlB.items[0].id].tid : 'start-here';
      if (!(isToday && iv)) {
        html += `<section class="billboard has-art">
          <div class="bill-art">${[...new Set([artTrack, ...day.blocks.map((b) => kindTrack[b.kind] || 'start-here')])].slice(0, 4).map((tk, i) => poster(tk, dayNo * 7 + i, `bill${i}`)).join('')}</div>
          <h1><span class="bill-day">Day&nbsp;<span class="num">${pad(dayNo)}</span></span> —&nbsp;${esc(headline)}</h1>
          <p class="bill-sub">${fmtDate(d, true)} · ${ph ? `Phase ${ph.id}: ${esc(ph.title)}` : 'Beyond the plan'} · ${fmtMins(totalMins)} planned${next ? `<br>Next up: ${esc(BY_ID[next.id].short)} · <span class="num">${BY_ID[next.id].mins}</span> min` : ''}</p>
          <div class="bill-meta">
            <span><span class="num">${doneBlocks}/${day.blocks.length}</span> blocks done</span>
            <span><span class="num">${cs.dueTotal}</span> cards due</span>
            ${carry.length ? `<span><span class="num">${carry.length}</span> carried over</span>` : ''}
            ${readyIn > 0 ? `<span>Interview-ready in <span class="num">${readyIn}</span> days</span>` : ''}
            <span class="muted">Day <span class="num">${dayNo}</span> of <span class="num">${totalDays}</span></span>
          </div>
          <div class="bill-actions">
            ${next ? `<a class="btn primary lg" href="#/lesson/${BY_ID[next.id].tid}/${BY_ID[next.id].idx}">${icon('play')}Start next lesson</a>` : `<a class="btn primary lg" href="#/review">${icon('play')}Review cards</a>`}
            ${isToday ? '' : `<a class="btn lg" href="#/today">Back to today</a>`}
          </div>
        </section>`;
      }
      const planRows = [];
      const nextBlock = day.blocks.find((b) => !blockDone(b));
      planRows.push(row(`${d}-tonight`, isToday ? 'Tonight' : 'The plan', `<span class="num">${fmtMins(totalMins)}</span> · tap a block to jump to it`, day.blocks.map((b) => blockTile(b, b === nextBlock)).join(''), 'tonight'));
      if (isToday && due.length && !iv) planRows.push(row('resolve', 'Re-solve today', 'Problems coming back on schedule', due.map((s) => problemTile(s)).join('')));
      planRows.splice(1, 0, row(`${d}-phone`, `${icon('phone', 'inline')} On your phone`, 'Commute, lunch, queues', day.phone.flatMap((b) => b.items.map((it) => itemTile(it, b))).join('')));
      day.blocks.forEach((b) => planRows.push(blockRow(b, d)));
      if (isToday && carry.length) planRows.push(row('carry', 'Carried over', 'Nothing is lost. Finish these whenever there is room.', carry.map((it) => itemTile(it)).join(''), 'carry'));
      if (isToday && iv) html += `<details class="paused"><summary>Regular plan (paused for the interview)</summary>${planRows.join('')}</details>`;
      else html += planRows.join('');
    }
    return html;
  };
  V.day = (d) => V.today(d);

  let LEARN_GROUP = '';
  V.learn = () => {
    const groups = [...new Set(D.TRACKS.map((t) => t.group))];
    const wishN = Object.values(S.wish || {}).filter((w) => !w.x).length;
    let html = `<section class="page-head"><h1>Learn</h1><p class="bill-sub">Every track, every lesson. Search any topic, term or flashcard; finished lessons stay on the wall.</p>
      <div class="find-bar"><label class="search">${icon('search')}<input id="learn-q" type="search" value="${esc(LEARN_Q)}" placeholder="Search lessons, terms, flashcards" autocomplete="off" spellcheck="false" enterkeyhint="search" aria-label="Search lessons"><kbd>/</kbd></label>
        <span class="find-links"><a class="btn" href="#/glossary">${icon('glossary')}Glossary</a><a class="btn" href="#/deep">${icon('deep')}Deep dives</a>${wishN ? `<a class="btn" href="#/wishlist">${icon('wishlist')}Wishlist <span class="num">${wishN}</span></a>` : ''}<a class="btn" href="#/import">${icon('mine')}Add a lesson</a></span></div>
      <div class="chips learn-hide" role="toolbar" aria-label="Filter tracks">${['', ...groups].map((g) => `<button class="chipbtn ${LEARN_GROUP === g ? 'on' : ''}" data-act="lfilter" data-g="${esc(g)}">${esc(g || 'All')}</button>`).join('')}</div></section>
      <div id="find-out" hidden></div>`;
    const cont = Object.keys(D.QUEUES).map((q) => queueLessons(q).find((l) => !isLearned(l.id))).filter(Boolean);
    html += `<div class="wall learn-hide">`;
    if (!LEARN_GROUP) html += row('continue', 'Continue', 'Next lesson in each queue', cont.map((l) => lessonTile(l.id)).join(''));
    for (const t of D.TRACKS) {
      if (LEARN_GROUP && t.group !== LEARN_GROUP) continue;
      const ls = LESSONS[t.id] || [];
      const done = ls.filter((l) => isLearned(l.id)).length;
      // Rows are filled lazily (see fillLazyRows) so the wall of ~600 posters doesn't block the first paint.
      html += row(t.id, `<a href="#/learn/${t.id}">${esc(t.title)}</a>`, `<span class="num">${done}/${ls.length}</span> · ${esc(t.group)}`, ls.length ? `<div class="row-lazy" data-tid="${t.id}" style="--n:${ls.length}"></div>` : '<p class="empty">This track is still being written. Check back after the next update.</p>');
    }
    html += `</div>`;
    return html;
  };

  V.track = (tid) => {
    const t = TRACK[tid]; if (!t) return V.learn();
    const ls = LESSONS[tid] || [];
    const done = ls.filter((l) => isLearned(l.id)).length;
    const total = ls.reduce((a, l) => a + l.mins, 0);
    return `<section class="page-head"><a class="back" href="#/learn">${icon('left')}Learn</a><h1>${esc(t.title)}</h1>
      <p class="bill-sub"><span class="num">${done}/${ls.length}</span> learned · about ${fmtMins(total)} of reading · ${ls.reduce((a, l) => a + l.cards.length, 0)} flashcards</p>
      <div class="bill-actions">${ls.find((l) => !isLearned(l.id)) ? `<a class="btn primary lg" href="#/lesson/${tid}/${ls.find((l) => !isLearned(l.id)).idx}">${icon('play')}Continue</a>` : ''}<a class="btn lg" href="#/review/${tid}">Review this track's cards</a></div></section>
      <ol class="lesson-list">${ls.map((l) => `<li class="${isLearned(l.id) ? 'is-done' : ''}"><a href="#/lesson/${tid}/${l.idx}"><span class="num">${pad(l.idx + 1)}</span><span class="ll-title">${esc(l.short)}</span><span class="muted"><span class="num">${l.mins}</span> min</span>${isLearned(l.id) ? `<span class="chip ok">${icon('check')}${CONF[S.lessons[l.id].c] || 'Learned'}</span>` : ''}</a></li>`).join('')}</ol>`;
  };

  V.lesson = (tid, idx) => {
    const ls = LESSONS[tid] || []; const l = ls[+idx];
    if (!l) return `<section class="page-head"><h1>Lesson not found</h1><a class="btn" href="#/learn">Back to Learn</a></section>`;
    const st = live('lessons', l.id); const t = TRACK[tid];
    const note = live('notes', l.id);
    const prev = ls[+idx - 1]; const next = ls[+idx + 1];
    return `<article class="reader" style="--track:${t.fg}" data-lid="${esc(l.id)}">
      <header class="reader-head">
        <a class="back" href="#/learn/${tid}">${icon('left')}${esc(t.title)}</a>
        <h1>${esc(l.short)}</h1>
        <p class="bill-sub">Lesson <span class="num">${l.idx + 1}</span> of <span class="num">${ls.length}</span> · <span class="num">${l.mins}</span> min · ${l.cards.length} flashcards${st ? ` · <span class="ok-t">Learned ${fmtDate(st.d)}</span>` : ''}</p>
        <div class="reader-tools"><button class="chipbtn ${S.prefs.deep ? 'on' : ''}" data-act="deep" aria-pressed="${S.prefs.deep ? 'true' : 'false'}">Deep mode ${S.prefs.deep ? 'on' : 'off'}</button><span class="hint">Select text to highlight it. Tap an underlined term for its definition.</span>${tid === 'mine' ? `<button class="link danger" data-act="mine-del" data-k="${esc(l.mineKey)}">Delete this lesson</button>` : ''}</div>
      </header>
      <div class="prose">${tid === 'mine' ? cleanHtml(md(l.body)) : md(l.body)}</div>
      ${l.check.length ? `<section class="recall"><h2>Check yourself</h2><p class="hint">Answer each one out loud or on paper first. Retrieval is where the learning happens; re-reading is not.</p>
        <ol>${l.check.map(([q, a], i) => `<li><div class="q">${tid === 'mine' ? cleanHtml(mdi(q)) : mdi(q)}</div><button class="btn sm" data-act="reveal" data-i="${i}">Reveal answer</button><div class="a" hidden>${tid === 'mine' ? cleanHtml(mdi(a)) : mdi(a)}</div></li>`).join('')}</ol></section>` : ''}
      <section class="recall"><h2>Explain it back</h2><p class="hint">Feynman technique: explain this lesson in plain words as if to a friend. Where you get stuck is what you don't know yet.</p>
        <textarea class="explain" data-act="note" data-key="${esc(l.id)}" rows="5" placeholder="In my own words…">${esc(note ? note.x : '')}</textarea></section>
      <section class="learn-bar">
        <p>${st ? 'Change how well you know it:' : `Mark it learned. ${l.cards.length} cards will join your spaced-repetition deck.`}</p>
        <div class="seg lg">${[1, 2, 3].map((c) => `<button class="${st && st.c === c ? 'on' : ''}" data-act="learn" data-id="${esc(l.id)}" data-c="${c}">${CONF[c]}</button>`).join('')}</div>
        ${st ? `<button class="link" data-act="unlearn" data-id="${esc(l.id)}">Mark as not learned</button>` : ''}
      </section>
      <nav class="pager">${prev ? `<a class="btn" href="#/lesson/${tid}/${prev.idx}">${icon('left')}${esc(prev.short)}</a>` : '<span></span>'}${next ? `<a class="btn primary" href="#/lesson/${tid}/${next.idx}">${esc(next.short)}${icon('right')}</a>` : ''}</nav>
    </article>`;
  };

  let SESSION = null;
  V.review = (tid) => {
    const key = tid || '';
    if (!SESSION || SESSION.key !== key) SESSION = { key, list: buildSession(tid), i: 0, shown: false, done: 0 };
    const cs = cardStats();
    const cur = SESSION.list[SESSION.i];
    const head = `<section class="page-head"><h1>Review${tid ? ` · ${esc(TRACK[tid].title)}` : ''}</h1>
      <p class="bill-sub"><span class="num">${cs.due}</span> due · <span class="num">${Math.min(cs.fresh, cs.newAllowed)}</span> new today (of ${cs.fresh} waiting) · <span class="num">${cs.mature}</span> mature · <span class="num">${cs.total}</span> total</p></section>`;
    if (!cur) {
      const res = resolveDue();
      return `${head}<section class="done-state"><h2>${SESSION.done ? `Session done: ${SESSION.done} cards.` : cs.total ? 'Nothing due. Come back tomorrow.' : 'Your deck is empty.'}</h2>
        <p>${cs.total ? 'Spacing is the point: cards return just before you would forget them.' : 'Cards are added when you mark a lesson learned. Start with a lesson.'}</p>
        <div class="bill-actions">${cs.total ? '' : `<a class="btn primary lg" href="#/learn/start-here">${icon('play')}Start Here</a>`}${SESSION.done ? `<button class="btn lg" data-act="newsession">Check again</button>` : ''}</div></section>
        ${res.length ? row('resolve', 'Re-solve today', 'Problems on their spaced schedule', res.map((s) => problemTile(s)).join('')) : ''}`;
    }
    const c = S.cards[cur.cid]; const t = TRACK[cur.lesson.tid];
    return `${head}<section class="flash" style="--track:${t.fg}">
      <div class="flash-meta"><span class="chip">${esc(t.title)}</span><a href="#/lesson/${cur.lesson.tid}/${cur.lesson.idx}" class="muted">${esc(cur.lesson.title)}</a><span class="num muted">${SESSION.i + 1}/${SESSION.list.length}</span></div>
      <div class="flash-front">${cur.lesson.tid === 'mine' ? cleanHtml(mdi(cur.front)) : mdi(cur.front)}</div>
      ${SESSION.shown ? `<div class="flash-back">${cur.lesson.tid === 'mine' ? cleanHtml(mdi(cur.back)) : mdi(cur.back)}</div>
        <div class="grades">${[[1, 'Again'], [2, 'Hard'], [3, 'Good'], [4, 'Easy']].map(([g, n]) => `<button class="grade g${g}" data-act="grade" data-g="${g}"><b>${n}</b><span class="num">${previewInterval(c, g)}</span></button>`).join('')}</div>
        <p class="hint center">Keys: 1–4</p>`
        : `<button class="btn primary lg reveal-btn" data-act="show">Show answer</button><p class="hint center">Answer in your head first. Space to reveal.</p>`}
    </section>`;
  };

  V.plan = () => {
    project();
    const T = today();
    let html = `<section class="page-head"><h1>Timetable</h1>
      <p class="bill-sub">${fmtDate(D.PLAN.start, true)} → ${fmtDate(D.PLAN.end, true)}. Interview-ready target: ${fmtDate(D.PLAN.ready, true)}. Lessons re-project forward automatically when you fall behind.</p></section>
      <section class="templates">
        <div><h2>Weeknight (phases 1–2)</h2><table><tbody>
          <tr><td class="num">Morning</td><td>Flashcards on the phone, 10–15 min</td></tr>
          <tr><td class="num">Commute</td><td>CS lessons on the phone</td></tr>
          <tr><td class="num">21:00</td><td>DSA — 2h</td></tr>
          <tr><td class="num">23:15</td><td>System design (Mon/Wed/Fri) · CS with notes (Tue/Thu) — 1h</td></tr>
          <tr><td class="num">00:15</td><td>ML / GenAI — 45m (Wed: side project)</td></tr>
          <tr><td class="num">01:00</td><td>Recap from memory — 15m, lights out by 02:00</td></tr></tbody></table></div>
        <div><h2>Weekend (phases 1–2)</h2><table><tbody>
          <tr><td class="num">11:00</td><td>DSA — 2h</td></tr>
          <tr><td class="num">14:00</td><td>System design case study — 2h</td></tr>
          <tr><td class="num">16:15</td><td>Side project — 1h 30m</td></tr>
          <tr><td class="num">18:00</td><td>CS fundamentals / LLD — 1h</td></tr>
          <tr><td class="num">21:00</td><td>ML / GenAI with Colab — 2h</td></tr>
          <tr><td class="num">23:15</td><td>Sat: finish DSA set · Sun: weekly review — 1h 30m</td></tr></tbody></table></div>
        <div><h2>Phase 3 (from 18 Jan)</h2><table><tbody>
          <tr><td class="num">21:00</td><td>DSA maintenance — 2 mixed problems, 1h</td></tr>
          <tr><td class="num">22:00</td><td>ML / GenAI deep block — 2h</td></tr>
          <tr><td class="num">00:15</td><td>Case study (Mon/Thu) · CS (Tue/Fri) · side project (Wed)</td></tr>
          <tr><td class="num">Weekend</td><td>DSA 1.5h · ML 4h · side project 1.5h · design 1.5h · build/review</td></tr></tbody></table></div>
      </section>`;
    for (const ph of D.PLAN.phases) {
      html += `<section class="phase"><h2>Phase ${ph.id} · ${esc(ph.title)}</h2><p class="row-sub">${fmtDate(ph.from)} → ${fmtDate(ph.to)} · ${esc(ph.note)}</p><ol class="days">`;
      for (let d = ph.from; d <= ph.to; d = addDays(d, 1)) {
        const day = PROJ[d]; if (!day) continue;
        const dsa = day.blocks.find((b) => b.topic);
        const done = day.blocks.filter(blockDone).length;
        const ms = D.MILESTONES[d];
        const lessonsN = day.blocks.concat(day.phone).flatMap((b) => b.items).filter((i) => i.type === 'lesson').length;
        html += `<li class="${d === T ? 'is-today' : ''} ${d < T ? 'is-past' : ''} ${done === day.blocks.length ? 'is-done' : ''}"><a href="#/day/${d}">
          <span class="num dd">${fmtDate(d)}</span>
          <span class="dt">${esc(dsa ? dsa.topic : day.blocks.find((b) => b.pq) ? 'DSA maintenance + deep AI' : day.blocks[0].label)}${ms ? `<span class="ms">${esc(ms.label.split(':')[0])}</span>` : ''}${d === D.PLAN.ready ? '<span class="ms gold">Interview-ready</span>' : ''}</span>
          <span class="muted"><span class="num">${lessonsN}</span> lesson${lessonsN === 1 ? '' : 's'}</span>
          <span class="num ${done === day.blocks.length ? 'ok-t' : 'muted'}">${done}/${day.blocks.length}</span></a></li>`;
        if (ph.id === 1 && d === ph.to) {
          html += `<li class="away-row"><span class="num dd">23–30 Dec</span><span class="dt">Away. No plan, no guilt.</span></li>`;
        }
      }
      html += `</ol></section>`;
    }
    return html;
  };

  V.problems = () => {
    project();
    const groups = [];
    const seen = new Set();
    for (const [d, sy] of Object.entries(D.DSA)) {
      const ps = sy.problems.filter((s) => !seen.has(s)); ps.forEach((s) => seen.add(s));
      if (ps.length) groups.push([sy.topic, fmtDate(d), ps]);
    }
    groups.push(['Maintenance pool (phase 3)', 'mixed', D.MAINTENANCE_POOL.filter((s) => !seen.has(s))]);
    const all = [...seen, ...D.MAINTENANCE_POOL];
    const solved = all.filter(isSolved);
    const byD = (k) => solved.filter((s) => (D.P[s] || [])[1] === k).length;
    const totD = (k) => all.filter((s) => (D.P[s] || [])[1] === k).length;
    const log = Object.entries(S.notes).filter(([k, v]) => k.startsWith('p:') && !v.x && v.x !== '');
    let html = `<section class="page-head"><h1>Problems</h1>
      <p class="bill-sub"><span class="num">${solved.length}/${all.length}</span> solved · Easy <span class="num">${byD('E')}/${totD('E')}</span> · Medium <span class="num">${byD('M')}/${totD('M')}</span> · Hard <span class="num">${byD('H')}/${totD('H')}</span></p>
      <p class="hint">Struggle 20–30 minutes before looking at a solution. If you looked, rate it Shaky: it comes back in 1, 3, then 7 days to re-solve from scratch.</p></section>`;
    if (log.length) html += `<section class="errlog"><h2>Error log</h2><ul>${log.map(([k, v]) => { const s = k.slice(2); return `<li><a href="https://leetcode.com/problems/${s}/" target="_blank" rel="noopener">${esc((D.P[s] || [s])[0])}</a><span>${esc(v.x)}</span><button class="link" data-act="pnote" data-slug="${s}">Edit</button></li>`; }).join('')}</ul></section>`;
    for (const [topic, when, ps] of groups) html += row(`pg-${slugify(topic)}`, esc(topic), `<span class="num">${ps.filter(isSolved).length}/${ps.length}</span> · ${when}`, ps.map((s) => problemTile(s)).join(''));
    return html;
  };

  V.resources = () => {
    let html = `<section class="page-head"><h1>Resources</h1><p class="bill-sub">Curated, not exhaustive. One primary source per topic beats ten bookmarks. The lessons in this app are your spine; these go deeper.</p></section>`;
    for (const g of D.RESOURCES) {
      html += row(`res-${slugify(g.cat)}`, esc(g.cat), `${g.items.length} picks`, g.items.map(([name, by, type, url, why]) => `<a class="tile res-tile" href="${esc(url)}" target="_blank" rel="noopener">
        <span class="tile-title">${esc(name)}</span><span class="res-by">${esc(by)} · <span class="res-type">${esc(type)}</span></span><span class="res-why">${esc(why)}</span><span class="res-link">${icon('ext', 'sm')} ${esc(new URL(url).hostname.replace('www.', ''))}</span></a>`).join(''));
    }
    return html;
  };

  V.stats = () => {
    project();
    const T = today(); const cs = cardStats();
    const active = new Set();
    for (const c of ['lessons', 'problems']) for (const r of Object.values(S[c])) if (!r.x && r.d) active.add(r.d);
    for (const [k, r] of Object.entries(S.tasks)) if (!r.x) active.add(k.split('|')[0]);
    for (const r of Object.values(S.cards)) if (!r.x && r.seen) active.add(r.seen);
    let streak = 0; for (let d = T; active.has(d) || isAway(d); d = addDays(d, -1)) { if (!isAway(d)) streak++; if (d < D.PLAN.start) break; }
    const strip = [];
    for (let d = D.PLAN.start; d <= D.PLAN.end; d = addDays(d, 1)) strip.push(`<span class="sq ${isAway(d) ? 'away' : active.has(d) ? 'on' : ''} ${d === T ? 'now' : ''} ${d === D.PLAN.ready ? 'ready' : ''}" title="${fmtDate(d)}"></span>`);
    const ym = T.slice(0, 7);
    return `<section class="page-head"><h1>Progress</h1>
      <p class="bill-sub"><span class="num">${streak}</span>-day streak (away days don't break it) · <span class="num">${Object.values(S.lessons).filter((r) => !r.x).length}</span> lessons learned · <span class="num">${cs.mature}</span> mature cards · <span class="num">${Object.values(S.highlights).filter((h) => !h.x).length}</span> highlights</p></section>
      <section class="strip-wrap"><div class="cal-nav"><h2>${monthName(ym)}</h2><a class="btn sm" href="#/calendar">Open calendar</a></div>${calendarGrid(ym, true)}</section>
      <section class="bars"><h2>Tracks</h2>${D.TRACKS.map((t) => { const ls = LESSONS[t.id] || []; const n = ls.filter((l) => isLearned(l.id)).length; const pct = ls.length ? Math.round((n / ls.length) * 100) : 0; return `<a class="bar" href="#/learn/${t.id}" style="--c:${t.fg}"><span>${esc(t.title)}</span><span class="track"><span style="width:${pct}%"></span></span><span class="num">${n}/${ls.length}</span></a>`; }).join('')}</section>`;
  };

  V.settings = () => {
    const iv = S.interview && !S.interview.x ? S.interview : {};
    return `<section class="page-head"><h1>Settings</h1></section>
      <section class="form-card"><h2>Interview mode</h2><p class="hint">When an interview is scheduled, Today switches to a countdown checklist for it and the regular plan pauses. Clear the date to return to the plan.</p>
        <div class="fields"><label>Company<input id="iv-company" value="${esc(iv.company || '')}" placeholder="e.g. Google"></label><label>Role<input id="iv-role" value="${esc(iv.role || '')}" placeholder="SDE-1"></label><label>Date<input id="iv-date" type="date" value="${esc(iv.date || '')}"></label></div>
        <div class="bill-actions"><button class="btn primary" data-act="iv-save">Save interview</button>${iv.date ? '<button class="btn" data-act="iv-clear">Clear</button>' : ''}</div></section>
      <section class="form-card"><h2>Sync across devices</h2>
        <p class="hint">Progress lives on this device. To share it between laptop and phone, create a GitHub token with only the <b>gist</b> scope (github.com → Settings → Developer settings → Personal access tokens → Tokens (classic) → Generate, tick "gist"). Paste it here on both devices. The token stays on this device; progress is stored in a private gist.</p>
        <div class="fields"><label>GitHub token<input id="sync-token" type="password" autocomplete="off" value="${esc(syncCfg.token || '')}" placeholder="ghp_…"></label></div>
        <p class="num" data-sync-status data-state="${syncState.status}">${esc(syncLabel())}</p>
        <div class="bill-actions"><button class="btn primary" data-act="sync-save">${icon('sync')}Save & sync now</button>${syncCfg.token ? '<button class="btn" data-act="sync-off">Disconnect</button>' : ''}</div></section>
      <section class="form-card"><h2>Deep mode</h2><p class="hint">Expert sections ("Go deeper") are folded away by default so first reads stay light. Deep mode opens them everywhere, for when you want the full derivations and research context.</p>
        <div class="bill-actions"><button class="btn ${S.prefs.deep ? 'on' : ''}" data-act="deep">${S.prefs.deep ? `${icon('check')}Deep mode is on` : 'Turn on Deep mode'}</button></div></section>
      <section class="form-card"><h2>Flashcards</h2><div class="fields"><label>New cards per day<input id="new-per-day" type="number" min="5" max="200" value="${S.prefs.newPerDay || 30}"></label></div><div class="bill-actions"><button class="btn" data-act="prefs-save">Save</button></div></section>
      <section class="form-card"><h2>Backup</h2><p class="hint">Export a JSON backup any time. Import merges it with what is here (newest change wins).</p>
        <div class="bill-actions"><button class="btn" data-act="export">Export JSON</button><label class="btn">Import JSON<input type="file" id="import-file" accept="application/json" hidden></label><button class="btn danger" data-act="reset">Erase all progress on this device</button></div></section>
      <section class="form-card"><h2>Install on your phone</h2><p class="hint">Open this site on the phone. Android Chrome: menu → Install app. iPhone Safari: Share → Add to Home Screen. It then opens full screen and works offline.</p></section>`;
  };

  /* ---------- calendar ---------- */
  function calendarGrid(ym, compact, sel) {
    project();
    const T = today();
    const [y, m] = ym.split('-').map(Number);
    const first = new Date(y, m - 1, 1); const lead = (first.getDay() + 6) % 7; const dim = new Date(y, m, 0).getDate();
    const ivDate = S.interview && !S.interview.x ? S.interview.date : null;
    let cells = '';
    for (let i = 0; i < lead; i++) cells += '<div class="cal-cell pad" aria-hidden="true"></div>';
    for (let dd = 1; dd <= dim; dd++) {
      const d = `${y}-${pad(m)}-${pad(dd)}`; const day = PROJ[d];
      const away = isAway(d);
      const total = day && day.blocks ? day.blocks.length : 0;
      const done = day && day.blocks ? day.blocks.filter(blockDone).length : 0;
      const dsa = day && day.blocks ? day.blocks.find((b) => b.topic) : null;
      const label = away ? 'Away' : dsa ? dsa.topic : day && day.phase === 3 ? 'Deep AI + DSA upkeep' : '';
      const ms = D.MILESTONES[d];
      const cls = ['cal-cell', away && 'away', d === T && 'today', d < T && 'past', total && done === total && 'full', d === D.PLAN.ready && 'ready', !day && !away && 'off', d === sel && 'sel'].filter(Boolean).join(' ');
      cells += `<a class="${cls}" href="${compact ? `#/day/${d}` : `#/calendar/${ym}/${pad(dd)}`}" aria-label="${fmtDate(d, true)}${label ? `: ${esc(label)}` : ''}"${d === sel ? ' aria-current="date"' : ''}>
        <span class="cal-d num">${dd}</span>
        ${compact ? '' : `<span class="cal-l">${esc(label)}</span>`}
        <span class="cal-tags">${d === ivDate ? '<span class="cal-tag iv">Interview</span>' : ''}${d === D.PLAN.ready ? '<span class="cal-tag">Ready</span>' : ''}${ms && !compact ? `<span class="cal-tag">${esc(ms.label.split(':')[0])}</span>` : ''}</span>
        ${total ? `<span class="cal-bar"><span style="width:${Math.round((done / total) * 100)}%"></span></span>` : ''}
      </a>`;
    }
    return `<div class="cal ${compact ? 'compact' : ''}"><div class="cal-head">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((w) => `<span>${w}</span>`).join('')}</div><div class="cal-grid">${cells}</div></div>`;
  }
  const monthName = (ym) => { const [y, m] = ym.split('-').map(Number); return `${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1]} ${y}`; };
  const shiftMonth = (ym, k) => { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 1 + k, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
  V.calendar = (ym, dd) => {
    ym = /^\d{4}-\d{2}$/.test(ym || '') ? ym : today().slice(0, 7);
    const T = today();
    const sel = dd && /^\d{2}$/.test(dd) ? `${ym}-${dd}` : (T.startsWith(ym) ? T : (PROJ && Object.keys(PROJ).find((d) => d.startsWith(ym))) || `${ym}-01`);
    const grid = calendarGrid(ym, false, sel);
    const day = PROJ[sel]; const away = isAway(sel);
    const ms = D.MILESTONES[sel];
    const blocks = day && day.blocks ? day.blocks : [];
    const dsa = blocks.find((b) => b.topic);
    const panel = `<section class="cal-day" aria-live="polite"><h3>${fmtDate(sel, true)}</h3>
      <p class="hint">${away ? esc(D.PLAN.away.label) : !day ? 'Outside the plan.' : `${dsa ? `DSA: ${esc(dsa.topic)} · ` : ''}${fmtMins(blocks.reduce((a, b) => a + (b.mins || 0), 0))} planned${ms ? ` · ${esc(ms.label.split(':')[0])}` : ''}`}</p>
      ${blocks.length ? `<ul>${blocks.map((b) => `<li class="${blockDone(b) ? 'done' : ''}"><span class="num">${b.time}</span><span>${esc(b.topic ? `${b.label.split(' —')[0]} · ${b.topic}` : b.label.split(' —')[0])}</span><span class="num">${b.items.filter(itemDone).length}/${b.items.length}</span></li>`).join('')}</ul>` : ''}
      ${day && !away ? `<a class="btn sm primary" href="#/day/${sel}">Open this day</a>` : ''}</section>`;
    return `<section class="page-head"><h1>Calendar</h1>
      <p class="bill-sub">Every day of the plan. The bar under a date fills as you finish its blocks. Tap a day to see its plan.</p>
      <div class="cal-nav"><a class="icon-btn" href="#/calendar/${shiftMonth(ym, -1)}" aria-label="Previous month">${icon('left')}</a><h2>${monthName(ym)}</h2><a class="icon-btn" href="#/calendar/${shiftMonth(ym, 1)}" aria-label="Next month">${icon('right')}</a><a class="btn sm" href="#/calendar">Today</a></div></section>
      <section class="cal-wrap">${grid}
      <p class="hint cal-legend"><span class="item"><span class="lg today"></span>Today</span><span class="item"><span class="lg full"></span>All blocks done</span><span class="item"><span class="lg away"></span>Away</span><span class="item"><span class="lg ready"></span>Interview-ready target</span></p>
      ${panel}</section>`;
  };

  /* ---------- highlights ---------- */
  V.highlights = () => {
    const hs = Object.entries(S.highlights).filter(([, h]) => !h.x && BY_ID[h.lid]);
    let html = `<section class="page-head"><h1>Highlights</h1><p class="bill-sub"><span class="num">${hs.length}</span> highlight${hs.length === 1 ? '' : 's'}. Select text in any lesson and press Highlight. Turn the ones you must never forget into flashcards.</p></section>`;
    if (!hs.length) return `${html}<section class="done-state"><h2>Nothing highlighted yet.</h2><p>Open a lesson, select a sentence that matters, and press <b>Highlight</b> in the bar that appears.</p><div class="bill-actions"><a class="btn primary lg" href="#/learn">${icon('play')}Go to Learn</a></div></section>`;
    const order = Object.fromEntries(D.TRACKS.map((t, i) => [t.id, i]));
    hs.sort(([, a], [, b]) => (order[BY_ID[a.lid].tid] - order[BY_ID[b.lid].tid]) || (BY_ID[a.lid].idx - BY_ID[b.lid].idx) || (a.t - b.t));
    let curT = ''; let curL = '';
    html += '<section class="hl-list">';
    for (const [id, h] of hs) {
      const l = BY_ID[h.lid]; const t = TRACK[l.tid];
      if (l.tid !== curT) { if (curT) html += '</div>'; curT = l.tid; curL = ''; html += `<div class="hl-track" style="--track:${t.fg}"><h2>${esc(t.title)}</h2>`; }
      if (h.lid !== curL) { curL = h.lid; html += `<a class="hl-lesson" href="#/lesson/${l.tid}/${l.idx}">${esc(l.short)} ${icon('right', 'sm')}</a>`; }
      html += `<article class="hl-item"><blockquote><mark class="hlt">${esc(h.text)}</mark></blockquote>${h.note ? `<p class="hl-note">${esc(h.note)}</p>` : ''}${h.q ? `<p class="hl-q"><span class="chip">Flashcard</span> ${esc(h.q)}</p>` : ''}
        <div class="hl-actions"><button class="link" data-act="hl-note" data-h="${id}">${h.note ? 'Edit note' : 'Add note'}</button><button class="link" data-act="hl-card" data-h="${id}">${h.q ? 'Edit flashcard' : 'Make flashcard'}</button><button class="link" data-act="hl-del" data-h="${id}">Remove</button></div></article>`;
    }
    html += '</div></section>';
    return html;
  };
  V.playbook = () => {
    const ls = LESSONS.playbook || []; const next = ls.find((l) => !isLearned(l.id)) || ls[0];
    const bill = `<section class="billboard has-art playbook-bill" style="--track:${TRACK.playbook.fg}"><div class="bill-art">${[0, 1, 2].map((i) => poster('playbook', 40 + i, `pb${i}`)).join('')}</div>
      <h1>Land the job</h1><p class="bill-sub">How people actually get offers at Google, Meta, Microsoft, NVIDIA, OpenAI and Anthropic, what to fix in your own approach, and a dated plan. Researched and sourced.</p>
      ${next ? `<div class="bill-actions"><a class="btn primary lg" href="#/lesson/playbook/${next.idx}">${icon('play')}${isLearned(next.id) ? 'Start over' : `<span class="pb-long">Read: ${esc(next.short)}</span><span class="pb-short">Read chapter ${String(next.idx + 1).padStart(2, '0')}</span>`}</a></div>` : ''}</section>`;
    return bill + row('pb', 'All chapters', `<span class="num">${ls.filter((l) => isLearned(l.id)).length}/${ls.length}</span> read`, ls.map((l) => lessonTile(l.id)).join(''));
  };

  V.more = () => `<section class="page-head"><h1>More</h1></section><nav class="more-list">${[['playbook', 'Playbook: how to land the job'], ['glossary', 'Glossary'], ['deep', 'Deep dives (optional depth)'], ['wishlist', 'Wishlist'], ['calendar', 'Calendar'], ['highlights', 'Highlights'], ['problems', 'Problems & error log'], ['resources', 'Resources'], ['stats', 'Progress'], ['settings', 'Settings & sync']].map(([r, n]) => `<a href="#/${r}">${icon(r)}<span>${n}</span>${icon('right')}</a>`).join('')}</nav>`;

  /* ---------- find: search index, glossary, deep dives ---------- */
  let FIND_INDEX = null;
  const STOP = new Set(['a', 'an', 'the', 'of', 'in', 'on', 'for', 'to', 'and', 'or', 'is', 'are', 'what', 'how', 'vs', 'with', 'does', 'do', 'why', 'when', 'between']);
  const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const DEF_RE = /^>\s*\[!DEF\][ \t]*(.*)\n((?:>.*(?:\n|$))*)/gm;
  // TeX inside snippets reads as noise; turn the common commands into the symbols they draw.
  const TEX_SYM = { cdot: '·', times: '×', le: '≤', leq: '≤', ge: '≥', geq: '≥', approx: '≈', neq: '≠', sum: 'Σ', prod: 'Π', alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', Delta: 'Δ', theta: 'θ', sigma: 'σ', lambda: 'λ', mu: 'μ', epsilon: 'ε', varepsilon: 'ε', eta: 'η', pi: 'π', phi: 'φ', psi: 'ψ', omega: 'ω', nabla: '∇', partial: '∂', infty: '∞', in: '∈', to: '→', rightarrow: '→', leftarrow: '←', sqrt: '√', top: 'ᵀ', log: 'log', exp: 'exp', max: 'max', min: 'min', mid: '|' };
  const texText = (t) => t.replace(/\\(?:text|mathrm|mathbf|mathcal|operatorname|mathbb|boldsymbol)\{([^}]*)\}/g, '$1').replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '($1)/($2)').replace(/\\([A-Za-z]+)/g, (m, c) => TEX_SYM[c] ?? '').replace(/\\[,;!: ]/g, ' ').replace(/[{}]/g, '').replace(/\s+/g, ' ').trim();
  // Plain text for searching: drop diagram JSON, markup and TeX delimiters but keep code (people search identifiers).
  const plainMd = (src) => String(src)
    .replace(/```diagram[\s\S]*?```/g, ' ')
    .replace(/```[\w+-]*/g, ' ')
    .replace(/\\\(([\s\S]+?)\\\)|\$\$([\s\S]+?)\$\$/g, (m, a, b) => ` ${texText(a ?? b)} `)
    .replace(/^>\s*\[![A-Z]+\][ \t]*/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/\\\(|\\\)|\$\$/g, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*`#|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const termBase = (t) => t.replace(/\s*\([^)]*\)/g, '').trim();
  const squash = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '');
  function getIndex() {
    if (FIND_INDEX) return FIND_INDEX;
    const docs = []; const deeps = [];
    for (const t of D.TRACKS) {
      for (const l of LESSONS[t.id] || []) {
        const terms = [...l.body.matchAll(DEF_RE)].map((m) => m[1].trim()).filter(Boolean);
        let n = 0;
        for (const m of l.body.matchAll(/^>\s*\[!DEEP\][ \t]*(.*)$/gm)) deeps.push({ title: m[1].trim() || 'Go deeper', l, n: n++ });
        const raw = plainMd(l.body);
        docs.push({ l, title: l.title.toLowerCase(), heads: (l.body.match(/^#{2,4} .*$/gm) || []).join(' | ').toLowerCase(), defs: terms.join(' | ').toLowerCase(), cards: l.cards.map((c) => c[0]).join(' | ').toLowerCase(), raw, text: raw.toLowerCase() });
      }
    }
    FIND_INDEX = { docs, glossary: getGlossary(), deeps };
    return FIND_INDEX;
  }
  // The glossary is cheap (one regex per lesson), so review can resolve term cards without the full search index.
  let GLOSS = null; let GLOSS_BY = null;
  const CODE_TRACKS = new Set(['python-for-ml', 'ml-coding', 'cpp']);
  function getGlossary() {
    if (GLOSS) return GLOSS;
    const byKey = new Map();
    let order = 0;
    for (const t of D.TRACKS) {
      for (const l of LESSONS[t.id] || []) {
        const firstH2 = l.body.search(/^## /m);
        for (const m of l.body.matchAll(DEF_RE)) {
          const term = m[1].trim(); if (!term) continue;
          const text = m[2].split('\n').map((s) => s.replace(/^>\s?/, '')).join('\n').trim();
          const k = termBase(term).toLowerCase() || term.toLowerCase();
          // "Taught in" should be the lesson that is ABOUT the term: named in its title, defined in its opening block,
          // and not a code-reading or drill track that only uses it.
          const ab = squash((term.match(/\(([^)]+)\)/) || [])[1] || '');
          const tl = squash(l.title);
          const rank = (tl.includes(squash(k)) || (ab.length > 1 && tl.includes(ab)) ? 4 : 0) + (firstH2 < 0 || m.index < firstH2 ? 2 : 0) - (CODE_TRACKS.has(l.tid) ? 5 : 0);
          const cand = { term, text, l, rank, order: order++ };
          if (!byKey.has(k)) byKey.set(k, []);
          byKey.get(k).push(cand);
        }
      }
    }
    GLOSS = [...byKey.entries()].map(([k, cs]) => {
      const best = cs.reduce((a, b) => (b.rank > a.rank ? b : a));
      const also = [...new Set(cs.filter((c) => c !== best && c.l !== best.l).map((c) => c.l))];
      return { k, term: best.term, t: best.term.toLowerCase(), sq: squash(best.term), text: best.text, l: best.l, also };
    }).sort((a, b) => a.k.replace(/^[^a-z0-9]+/, '').localeCompare(b.k.replace(/^[^a-z0-9]+/, '')));
    GLOSS.forEach((g, i) => { g.i = i; });
    GLOSS_BY = new Map(GLOSS.map((g) => [g.k, g])); TERM_RE = null;
    return GLOSS;
  }
  const glossEntry = (k) => { getGlossary(); return GLOSS_BY.get(k) || null; };
  // Short words (rag, kv, sgd) must match as whole words; longer ones match anywhere.
  function matcher(w) {
    if (w.length > 3) return { has: (h) => h.includes(w), count: (h, cap) => { let c = 0; let i = h.indexOf(w); while (i >= 0 && c < cap) { c++; i = h.indexOf(w, i + w.length); } return c; }, at: (h) => h.indexOf(w) };
    const re = new RegExp(`(?<![a-z0-9])${reEsc(w)}s?(?![a-z0-9])`, 'g');
    return { has: (h) => { re.lastIndex = 0; return re.test(h); }, count: (h, cap) => { re.lastIndex = 0; let c = 0; while (c < cap && re.exec(h)) c++; return c; }, at: (h) => { re.lastIndex = 0; const m = re.exec(h); return m ? m.index : -1; } };
  }
  function search(qRaw) {
    const q = qRaw.toLowerCase().replace(/\s+/g, ' ').trim();
    if (!q) return null;
    const idx = getIndex();
    let words = q.split(' ').filter((w) => w && !STOP.has(w));
    if (!words.length) words = [q];
    const P = matcher(q); const W = words.map(matcher);
    const hits = [];
    for (const d of idx.docs) {
      let s = 0;
      if (P.has(d.title)) s += 40;
      if (P.has(d.defs)) s += 30;
      if (P.has(d.heads)) s += 12;
      if (P.has(d.cards)) s += 6;
      const pc = P.count(d.text, 6); if (pc) s += 8 + pc * 2;
      let all = true;
      for (const m of W) {
        const inT = m.has(d.title); const inD = m.has(d.defs); const inH = m.has(d.heads); const c = m.count(d.text, 5);
        if (!inT && !inD && !inH && !c && !m.has(d.cards)) { all = false; break; }
        s += (inT ? 10 : 0) + (inD ? 6 : 0) + (inH ? 3 : 0) + c;
      }
      if (all && s) hits.push({ d, s });
    }
    hits.sort((a, b) => b.s - a.s);
    const defs = idx.glossary
      .filter((g) => P.has(g.t) || W.every((m) => m.has(g.t)) || (squash(q).length > 3 && g.sq.includes(squash(q))))
      .sort((a, b) => (b.k.startsWith(q) - a.k.startsWith(q)) || a.k.length - b.k.length)
      .slice(0, 6);
    return { q, words, W, P, hits, defs };
  }
  function snippet(d, r) {
    let at = r.P.at(d.text); let len = r.q.length;
    if (at < 0) { for (let i = 0; i < r.W.length; i++) { const a = r.W[i].at(d.text); if (a >= 0) { at = a; len = r.words[i].length; break; } } }
    if (at < 0) return esc(d.raw.slice(0, 180));
    let a = Math.max(0, at - 70); let b = Math.min(d.raw.length, at + len + 130);
    if (a > 0) a = d.raw.indexOf(' ', a) + 1 || a;
    if (b < d.raw.length) b = d.raw.lastIndexOf(' ', b) > at + len ? d.raw.lastIndexOf(' ', b) : b;
    const part = d.raw.slice(a, b);
    const lower = part.toLowerCase(); const marks = [];
    for (const w of [r.q, ...r.words]) { let i = lower.indexOf(w); while (i >= 0 && w.length > 1) { marks.push([i, i + w.length]); i = lower.indexOf(w, i + w.length); } }
    marks.sort((x, y) => x[0] - y[0]);
    let out = ''; let pos = 0;
    for (const [s, e] of marks) { if (s < pos) continue; out += esc(part.slice(pos, s)) + `<mark class="find">${esc(part.slice(s, e))}</mark>`; pos = e; }
    out += esc(part.slice(pos));
    return `${a > 0 ? '…' : ''}${out}${b < d.raw.length ? '…' : ''}`;
  }
  // "Did you mean": trigram similarity against lesson titles, headings and glossary terms.
  const grams = (s) => { const t = `  ${s.toLowerCase()} `; const g = new Set(); for (let i = 0; i < t.length - 2; i++) g.add(t.slice(i, i + 3)); return g; };
  const dice = (A, B) => { let n = 0; for (const x of A) if (B.has(x)) n++; return (2 * n) / (A.size + B.size || 1); };
  function suggest(q) {
    const idx = getIndex(); const Q = grams(q); const seen = new Set(); const out = [];
    const cand = [...idx.glossary.map((g) => termBase(g.term)), ...idx.docs.map((d) => d.l.short)];
    for (const c of cand) {
      const k = c.toLowerCase(); if (seen.has(k) || !k) continue; seen.add(k);
      let s = dice(Q, grams(k));
      for (const w of k.split(/[\s,:;()/-]+/)) if (w.length > 3) s = Math.max(s, dice(Q, grams(w)) * 0.92);
      if (s >= 0.34) out.push([s, c]);
    }
    return out.sort((a, b) => b[0] - a[0]).slice(0, 6);
  }
  const defHtml = (text) => text.split(/\n(?=\*Example)/).map((p) => `<p>${mdi(p.replace(/\n/g, ' '))}</p>`).join('');
  const gcardBtn = (g) => (live('cards', `g:${g.k}`) ? `<span class="def-card on">${icon('check')}In your deck</span>` : `<button class="def-card" data-act="gcard" data-k="${esc(g.k)}">${icon('review')}Add to my deck</button>`);
  const lessonHref = (l, extra = '') => `#/lesson/${l.tid}/${l.idx}${extra}`;
  const srcLabel = (l) => `${esc(TRACK[l.tid].title)} · ${esc(l.short)}`;

  /* ---------- search UI (lives in the Learn page) ---------- */
  let LEARN_Q = '';
  let FOCUS_SEARCH = false;
  function tutorPrompt(topic) {
    return `You are my teacher. Write ONE lesson that teaches "${topic}" from scratch to a solid, interview-ready level.

About me: software engineer with about a year of experience, strong in C++, learning ML and GenAI from zero, preparing for SDE and ML interviews. I want real understanding, not memorisation.

Output ONLY markdown, in exactly this format (it is imported into my study app):

# <Lesson title>
<!-- mins: <reading minutes> -->
> [!TLDR]
> Two or three sentences: what it is and why it matters.

> [!DEF] <Term>
> A 1-3 sentence plain-words definition: what kind of thing it is, then what makes it different. Never circular.
> *Example:* one concrete instance.

(1-4 DEF blocks like that for the core terms, each separated by a blank line)

## The problem
## The intuition
## How it works
## Worked example
## In code
## Common mistakes

> [!REMEMBER]
> - three bullets I must keep forever

### Check yourself
- question :: answer on one line
(4-5 items)
### Flashcards
- front :: back on one line
(6-8 items)

Rules:
- Define every new term with a > [!DEF] block before you use it.
- Math: inline \\( ... \\) and display $$ ... $$ on their own lines; never single $. Explain every symbol in words.
- Optional callouts, each separated by a blank line: > [!KEY] Title, > [!ANALOGY], > [!PITFALL], > [!INTERVIEW], > [!DEEP] Title (expert depth, optional reading).
- Code: Python (NumPy/PyTorch) for ML, C++17 for DSA; comments explain why.
- Optionally one diagram as a fenced block whose language is "diagram", containing strict JSON like:
  {"type":"flow","title":"How X works","nodes":[{"id":"a","label":"Input","col":0,"row":0},{"id":"b","label":"Step","col":1,"row":0,"hl":true}],"edges":[{"from":"a","to":"b"}],"caption":"One sentence."}
- Short paragraphs (at most 4 lines). Be accurate; if something is uncertain or recent, say so and name the source.
- Use " :: " exactly once on every Check yourself and Flashcards line.`;
  }
  const wishKey = (q) => slugify(q) || 'topic';
  const onWish = (q) => !!live('wish', wishKey(q));
  function helpWays(q, compact) {
    const enc = encodeURIComponent(q); const tp = encodeURIComponent(tutorPrompt(q));
    const wished = onWish(q);
    return `<div class="ways${compact ? ' compact' : ''}">
      <div class="way"><h3>${icon('mine')}Learn it now with an AI tutor</h3>
        <p>Copy a prompt that has ChatGPT or Claude write a full lesson in this app's format: definitions first, then intuition, a worked example, common mistakes, recall questions and flashcards. Paste the answer back and it becomes a lesson here, with its cards in your review deck.</p>
        <div class="bill-actions"><button class="btn primary" data-act="tutor-copy" data-q="${esc(q)}">${icon('copy')}Copy tutor prompt</button><a class="btn" href="https://chatgpt.com/?q=${tp}" target="_blank" rel="noopener">Open in ChatGPT${icon('ext')}</a><a class="btn" href="https://claude.ai/new?q=${tp}" target="_blank" rel="noopener">Open in Claude${icon('ext')}</a><a class="btn" href="#/import/${enc}">Paste a lesson</a></div></div>
      <div class="way"><h3>${icon('wishlist')}Save it for a proper lesson</h3>
        <p>Your wishlist keeps every topic you could not find. When you ask for new lessons, copy the list and hand it over, and they get written into the tracks with diagrams and flashcards.</p>
        <div class="bill-actions">${wished ? `<a class="btn on" href="#/wishlist">${icon('check')}On your wishlist</a>` : `<button class="btn" data-act="wish-add" data-q="${esc(q)}">${icon('wishlist')}Add to wishlist</button>`}</div></div>
      <div class="way"><h3>${icon('search')}Look it up</h3>
        <p>Good first reads while you wait: an encyclopedia overview, a video walkthrough, or the original papers.</p>
        <div class="bill-actions"><a class="btn" href="https://en.wikipedia.org/w/index.php?search=${enc}" target="_blank" rel="noopener">Wikipedia${icon('ext')}</a><a class="btn" href="https://www.youtube.com/results?search_query=${enc}+explained" target="_blank" rel="noopener">YouTube${icon('ext')}</a><a class="btn" href="https://arxiv.org/search/?query=${enc}&amp;searchtype=all" target="_blank" rel="noopener">arXiv${icon('ext')}</a></div></div>
    </div>`;
  }
  function findResults(qRaw) {
    const r = search(qRaw); if (!r) return '';
    const qd = esc(qRaw.trim());
    if (!r.hits.length && !r.defs.length) {
      const sg = suggest(r.q);
      const chips = `<div class="sugg">${sg.map(([, s]) => `<button class="chipbtn" data-act="q-set" data-q="${esc(s)}">${esc(s)}</button>`).join('')}</div>`;
      // A confident near-match of similar length is almost always a typo: lead with it and fold the other routes away.
      // ("quantum annealing" vs "Annealing" shares a word but is a different, missing topic.)
      const typo = sg.some(([s, c]) => s >= 0.55 && Math.abs(c.length - r.q.length) <= Math.max(3, 0.3 * r.q.length));
      if (typo) {
        return `<section class="find-miss"><h2>No exact match for “${qd}”</h2><p class="find-sub">Did you mean:</p>${chips}
          <details class="find-more"><summary>Still not it? Learn it another way</summary>${helpWays(qRaw.trim(), true)}</details></section>`;
      }
      return `<section class="find-miss"><h2>Nothing on “${qd}” yet</h2>
        ${sg.length ? `<p class="find-sub">Closest things your lessons do cover:</p>${chips}` : '<p class="find-sub">No lesson or definition mentions it. Three ways forward:</p>'}
        ${helpWays(qRaw.trim())}</section>`;
    }
    const top = r.hits.slice(0, 40);
    return `<section class="find-res">
      <p class="find-sub"><span class="num">${r.hits.length}</span> ${r.hits.length === 1 ? 'lesson' : 'lessons'}${r.defs.length ? ` and <span class="num">${r.defs.length}</span> ${r.defs.length === 1 ? 'definition' : 'definitions'}` : ''} for “${qd}”${r.hits.length > 40 ? '. Showing the best 40; add a word to narrow it.' : ''}</p>
      ${r.defs.length ? `<div class="defs find-defs"><dl>${r.defs.map((g) => `<div class="def" style="--track:${TRACK[g.l.tid].fg}"><dt>${mdi(g.term)}</dt><dd>${defHtml(g.text)}<a class="def-src" href="${lessonHref(g.l, `/f=${encodeURIComponent(termBase(g.term))}`)}">${srcLabel(g.l)}${icon('right')}</a></dd></div>`).join('')}</dl></div>` : ''}
      <ol class="find-list">${top.map(({ d }) => `<li style="--track:${TRACK[d.l.tid].fg}"><a href="${lessonHref(d.l, `/f=${encodeURIComponent(r.q)}`)}"><span class="fr-art">${poster(d.l.tid, d.l.idx, '', 'xMidYMin slice')}</span><span class="fr-title">${esc(d.l.short)}</span><span class="fr-snip">${snippet(d, r)}</span><span class="fr-meta"><span class="fr-track">${esc(TRACK[d.l.tid].title)}</span> · <span class="num">${d.l.mins}</span> min</span></a></li>`).join('')}</ol>
      <details class="find-more"><summary>Not what you needed?</summary>${helpWays(qRaw.trim(), true)}</details>
    </section>`;
  }
  let findTimer;
  function showFind() {
    const out = $('#find-out'); if (!out) return;
    const on = !!LEARN_Q.trim();
    out.hidden = !on; out.innerHTML = on ? findResults(LEARN_Q) : '';
    view.querySelectorAll('.learn-hide').forEach((el) => { el.hidden = on; });
    if (!on) fillLazyRows();
  }

  /* ---------- in-lesson: jump to a search hit, open a deep dive, define terms on tap ---------- */
  const proseWalker = (root, skip) => document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement.closest(skip) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
  function revealIn(el) { for (let p = el.parentElement; p; p = p.parentElement) if (p.tagName === 'DETAILS') p.open = true; }
  function findInLesson(q) {
    const prose = view.querySelector('.reader .prose'); if (!prose || !q) return;
    const lq = q.toLowerCase();
    const tries = [lq, ...lq.split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w))];
    for (const w of tries) {
      const m = matcher(w); const wk = proseWalker(prose, 'svg, .katex, script, style');
      while (wk.nextNode()) {
        const n = wk.currentNode; const i = m.at(n.data.toLowerCase());
        if (i < 0) continue;
        const len = Math.min(n.data.length - i, w.length);
        const mid = n.splitText(i); mid.splitText(len);
        const mk = document.createElement('mark'); mk.className = 'find-hit'; mid.replaceWith(mk); mk.appendChild(mid);
        revealIn(mk);
        requestAnimationFrame(() => mk.scrollIntoView({ block: 'center' }));
        return;
      }
    }
  }
  function openDeep(n) {
    const d = view.querySelectorAll('.reader details.c-deep')[n]; if (!d) return;
    d.open = true; d.classList.add('flash');
    requestAnimationFrame(() => d.scrollIntoView({ block: 'start' }));
  }
  let TERM_RE = null;
  const TERM_SKIP = new Set(['training', 'function', 'variance', 'learning', 'parameter', 'parameters', 'database', 'algorithm', 'computer', 'network', 'probability', 'distribution', 'interface', 'response', 'question', 'pointer', 'process', 'program', 'pattern', 'problem', 'example', 'feature', 'features', 'gradient', 'samples', 'element']);
  function termMatchers() {
    if (TERM_RE) return TERM_RE;
    const idx = getIndex(); const ci = new Map(); const cs = new Map();
    for (const g of idx.glossary) {
      const base = termBase(g.term); const ab = (g.term.match(/\(([^)]+)\)/) || [])[1];
      if (/\\\(|\$|`/.test(g.term)) continue;
      if (/^[A-Z][A-Z0-9-]{1,8}s?$/.test(base)) cs.set(base, g);
      else if (base.length >= 4 && (/[\s-]/.test(base) || (base.length >= 7 && !TERM_SKIP.has(base.toLowerCase())))) ci.set(base.toLowerCase(), g);
      if (ab && /^[A-Z][A-Za-z0-9-]{1,9}$/.test(ab) && (ab.match(/[A-Z]/g) || []).length >= 2) cs.set(ab, g);
    }
    const alt = (keys) => keys.sort((a, b) => b.length - a.length).map(reEsc).join('|');
    TERM_RE = {
      ci, cs,
      reCi: ci.size ? new RegExp(`(?<![\\w-])(${alt([...ci.keys()])})(?:s|es)?(?![\\w-])`, 'gi') : null,
      reCs: cs.size ? new RegExp(`(?<![\\w-])(${alt([...cs.keys()])})s?(?![\\w-])`, 'g') : null,
    };
    return TERM_RE;
  }
  function linkTerms() {
    const art = view.querySelector('.reader'); if (!art) return;
    const prose = art.querySelector('.prose'); const lid = art.dataset.lid;
    const T = termMatchers(); if (!T.reCi && !T.reCs) return;
    const used = new Set();
    // Terms this lesson defines itself are already on screen.
    prose.querySelectorAll('.def[data-term]').forEach((d) => used.add(termBase(d.dataset.term).toLowerCase()));
    const nodes = []; const wk = proseWalker(prose, 'pre, code, .katex, svg, h1, h2, h3, h4, a, button, .defs, .c-head, summary, figure, mark.find-hit, th');
    while (wk.nextNode()) nodes.push(wk.currentNode);
    let budget = 40;
    for (const n of nodes) {
      if (budget <= 0) break;
      const found = [];
      for (const [re, map, lower] of [[T.reCs, T.cs, false], [T.reCi, T.ci, true]]) {
        if (!re) continue; re.lastIndex = 0; let m;
        while ((m = re.exec(n.data))) { const g = map.get(lower ? m[1].toLowerCase() : m[1]); if (g) found.push([m.index, m[0].length, g]); }
      }
      found.sort((a, b) => a[0] - b[0]);
      let pos = 0; const pick = [];
      for (const f of found) {
        const key = termBase(f[2].term).toLowerCase();
        if (f[0] < pos || used.has(key) || f[2].l.id === lid) continue;
        used.add(key); pick.push(f); pos = f[0] + f[1];
        if (--budget <= 0) break;
      }
      for (let i = pick.length - 1; i >= 0; i--) {
        const [at, len, g] = pick[i];
        const mid = n.splitText(at); mid.splitText(len);
        const b = document.createElement('button'); b.type = 'button'; b.className = 'term'; b.dataset.act = 'term'; b.dataset.g = g.i;
        mid.replaceWith(b); b.appendChild(mid);
      }
    }
  }
  let termPop = null;
  function closeTermPop() { if (termPop) { termPop.remove(); termPop = null; } }
  function openTermPop(btn) {
    const g = getIndex().glossary[+btn.dataset.g]; if (!g) return;
    closeTermPop();
    termPop = document.createElement('div'); termPop.className = 'term-pop'; termPop.setAttribute('role', 'dialog'); termPop.setAttribute('aria-label', termBase(g.term));
    termPop.style.setProperty('--track', TRACK[g.l.tid].fg);
    termPop.innerHTML = `<div class="tp-head"><p class="tp-term">${mdi(g.term)}</p><button class="icon-btn" data-act="term-close" aria-label="Close">${icon('close')}</button></div><div class="tp-def">${defHtml(g.text)}</div><div class="def-foot"><a class="def-src" href="${lessonHref(g.l, `/f=${encodeURIComponent(termBase(g.term))}`)}">Taught in ${srcLabel(g.l)}${icon('right')}</a>${gcardBtn(g)}</div>`;
    document.body.appendChild(termPop);
    const r = btn.getBoundingClientRect();
    if (window.innerWidth > 900) {
      const w = termPop.offsetWidth; const h = termPop.offsetHeight;
      // Stay inside the main column; never spill over the rail.
      const minL = view.getBoundingClientRect().left + 16;
      termPop.style.left = `${Math.min(window.innerWidth - w - 16, Math.max(minL, r.left + r.width / 2 - w / 2))}px`;
      termPop.style.top = `${r.bottom + 10 + h > window.innerHeight ? Math.max(12, r.top - h - 10) : r.bottom + 10}px`;
    } else termPop.classList.add('sheet');
    termPop.querySelector('[data-act="term-close"]').focus({ preventScroll: true });
  }
  function cleanHtml(html) {
    const t = document.createElement('template'); t.innerHTML = html;
    t.content.querySelectorAll('script, iframe, object, embed, style, link, meta, form, input, textarea, select, base').forEach((x) => x.remove());
    t.content.querySelectorAll('*').forEach((el) => { for (const a of [...el.attributes]) if (/^on/i.test(a.name) || (/^(href|src|xlink:href)$/i.test(a.name) && /^\s*(javascript|data):/i.test(a.value))) el.removeAttribute(a.name); });
    return t.innerHTML;
  }

  /* ---------- glossary, deep dives, wishlist, import ---------- */
  const glossLetter = (g) => { const c = g.k.replace(/^[^a-z0-9]+/, '')[0] || '#'; return /[a-z]/.test(c) ? c.toUpperCase() : '#'; };
  const glossRow = (g) => `<div class="def" style="--track:${TRACK[g.l.tid].fg}"><dt>${mdi(g.term)}</dt><dd>${defHtml(g.text)}<div class="def-foot"><a class="def-src" href="${lessonHref(g.l, `/f=${encodeURIComponent(termBase(g.term))}`)}">${srcLabel(g.l)}${icon('right')}</a>${gcardBtn(g)}</div>${g.also.length ? `<span class="def-also">Also in ${g.also.slice(0, 3).map((l) => `<a href="${lessonHref(l)}">${esc(l.short)}</a>`).join(', ')}${g.also.length > 3 ? ` and ${g.also.length - 3} more` : ''}</span>` : ''}</dd></div>`;
  // ~2,500 entries with math are too slow to render at once on a phone: letters fill in as they near the viewport.
  let glossObs = null;
  function fillGloss(sec) {
    const box = sec.querySelector('.gl-lazy'); if (!box) return;
    const L = sec.dataset.l;
    box.outerHTML = `<div class="defs"><dl>${getGlossary().filter((g) => glossLetter(g) === L).map(glossRow).join('')}</dl></div>`;
  }
  function watchGloss() {
    if (glossObs) glossObs.disconnect();
    const secs = view.querySelectorAll('.gl-sec'); if (!secs.length) return;
    if (!('IntersectionObserver' in window)) { secs.forEach(fillGloss); return; }
    glossObs = new IntersectionObserver((ents) => ents.forEach((e) => { if (e.isIntersecting) { glossObs.unobserve(e.target); fillGloss(e.target); } }), { rootMargin: '900px 0px' });
    secs.forEach((s) => glossObs.observe(s));
  }
  function filterGloss(qRaw) {
    const q = qRaw.trim().toLowerCase(); const res = $('#gl-res'); const all = view.querySelector('.gloss');
    if (!res || !all) return;
    if (!q) { res.hidden = true; res.innerHTML = ''; all.hidden = false; return; }
    const gl = getGlossary();
    const sq = squash(q);
    const byTerm = gl.filter((g) => g.t.includes(q) || (sq.length > 2 && g.sq.includes(sq))).sort((a, b) => (b.k.startsWith(q) - a.k.startsWith(q)) || a.k.length - b.k.length);
    const inTerm = new Set(byTerm);
    const byText = byTerm.length < 60 ? gl.filter((g) => !inTerm.has(g) && g.text.toLowerCase().includes(q)) : [];
    const list = [...byTerm, ...byText].slice(0, 120);
    all.hidden = true; res.hidden = false;
    res.innerHTML = list.length
      ? `<p class="find-sub"><span class="num">${byTerm.length + byText.length}</span> ${byTerm.length + byText.length === 1 ? 'term' : 'terms'}${byText.length ? ` (${byText.length} mention it in the definition)` : ''}${byTerm.length + byText.length > 120 ? '; showing 120' : ''}</p><div class="defs"><dl>${list.map(glossRow).join('')}</dl></div>`
      : `<p class="empty">No term matches “${esc(qRaw.trim())}”. Try the full search on the <a href="#/learn">Learn</a> page.</p>`;
  }
  V.glossary = () => {
    const gl = getGlossary();
    const counts = new Map(); for (const g of gl) { const L = glossLetter(g); counts.set(L, (counts.get(L) || 0) + 1); }
    return `<section class="page-head"><a class="back" href="#/learn">${icon('left')}Learn</a><h1>Glossary</h1>
      <p class="bill-sub"><span class="num">${gl.length}</span> terms, each defined in the lesson that teaches it. Inside lessons, underlined terms open their definition on tap.</p>
      <label class="search">${icon('search')}<input id="gl-q" type="search" placeholder="Filter terms" autocomplete="off" spellcheck="false" aria-label="Filter glossary terms"></label>
      <nav class="az" aria-label="Jump to letter">${[...counts.keys()].map((L) => `<button data-act="gl-jump" data-l="${L}">${L}</button>`).join('')}</nav></section>
      ${gl.length ? '' : '<p class="empty gut">Definitions are being added to the lessons. They will appear here as each track is updated.</p>'}
      <div id="gl-res" class="gloss" hidden></div>
      <div class="gloss">${[...counts.entries()].map(([L, n]) => `<section class="gl-sec" id="gl-${L}" data-l="${L}"><h2>${L}</h2><div class="gl-lazy" style="min-height:${n * 120}px"></div></section>`).join('')}</div>`;
  };
  let DEEP_SCOPE = 'ml';
  V.deep = () => {
    const ds = getIndex().deeps.filter((d) => DEEP_SCOPE === 'all' || /^AI/.test(TRACK[d.l.tid].group || ''));
    const byT = new Map(); for (const d of ds) { if (!byT.has(d.l.tid)) byT.set(d.l.tid, []); byT.get(d.l.tid).push(d); }
    return `<section class="page-head"><a class="back" href="#/learn">${icon('left')}Learn</a><h1>Deep dives</h1>
      <p class="bill-sub">Optional depth: derivations, edge cases and what experts know, gathered from every lesson. None of it is needed to pass an interview. Read one when a topic hooks you; inside lessons they stay folded unless Deep mode is on.</p>
      <div class="chips" role="toolbar" aria-label="Scope"><button class="chipbtn ${DEEP_SCOPE === 'ml' ? 'on' : ''}" data-act="deep-scope" data-s="ml">ML &amp; AI</button><button class="chipbtn ${DEEP_SCOPE === 'all' ? 'on' : ''}" data-act="deep-scope" data-s="all">Every track</button></div></section>
      ${[...byT.entries()].map(([tid, list]) => `<section class="deep-track" style="--track:${TRACK[tid].fg}"><h2><a href="#/learn/${tid}">${esc(TRACK[tid].title)}</a> <span class="num muted">${list.length}</span></h2>
        <ol class="lesson-list">${list.map((d) => `<li><a href="${lessonHref(d.l, `/d=${d.n}`)}"><span class="num">${pad(d.l.idx + 1)}</span><span class="ll-title">${mdi(d.title)}<span class="ll-sub">${esc(d.l.short)}</span></span><span></span>${isLearned(d.l.id) ? `<span class="chip ok">${icon('check')}Lesson learned</span>` : ''}</a></li>`).join('')}</ol></section>`).join('') || '<p class="empty gut">No deep dives in this scope yet.</p>'}`;
  };
  V.wishlist = () => {
    const ws = Object.entries(S.wish || {}).filter(([, w]) => !w.x).sort((a, b) => (b[1].d || '').localeCompare(a[1].d || ''));
    return `<section class="page-head"><a class="back" href="#/learn">${icon('left')}Learn</a><h1>Wishlist</h1>
      <p class="bill-sub">Topics you searched for and did not find. Copy the list when you ask for new lessons, or learn one right now with the AI tutor prompt.</p>
      ${ws.length ? `<div class="bill-actions"><button class="btn primary" data-act="wish-copy">${icon('copy')}Copy the list</button></div>` : ''}</section>
      ${ws.length ? `<ol class="wish-list">${ws.map(([k, w]) => `<li><div class="wl-row"><span class="ll-title">${esc(w.q)}<span class="ll-sub">Added ${fmtDate(w.d)}</span></span><span class="wl-acts"><button class="btn sm" data-act="q-go" data-q="${esc(w.q)}">Search again</button><button class="btn sm" data-act="tutor-copy" data-q="${esc(w.q)}">Tutor prompt</button><a class="btn sm" href="#/import/${encodeURIComponent(w.q)}">Paste lesson</a><button class="btn sm danger" data-act="wish-del" data-k="${esc(k)}">Remove</button></span></div></li>`).join('')}</ol>`
        : '<p class="empty gut">Nothing here yet. When a search finds nothing, add the topic from the results page.</p>'}`;
  };
  V.import = (qEnc) => {
    const q = qEnc ? decodeURIComponent(qEnc) : '';
    return `<section class="page-head"><a class="back" href="#/learn">${icon('left')}Learn</a><h1>Add a lesson</h1>
      <p class="bill-sub">Paste a lesson in NIGHTSHIFT markdown; the tutor prompt asks for exactly this. It lands in My lessons, syncs with your other devices, and its flashcards join your deck when you mark it learned.</p></section>
      <section class="import gut">
        <label class="field"><span>Title, used if the pasted text has no "# Title" line</span><input id="imp-title" type="text" value="${esc(q)}" placeholder="e.g. Mixture of experts" autocomplete="off"></label>
        <label class="field"><span>Lesson markdown</span><textarea id="imp-md" rows="16" spellcheck="false" placeholder="# Mixture of experts&#10;> [!TLDR]&#10;> …"></textarea></label>
        <div class="bill-actions"><button class="btn primary" data-act="imp-save">Save lesson</button><button class="btn" data-act="tutor-copy" data-q="${esc(q)}" ${q ? '' : 'data-from="imp-title"'}>${icon('copy')}Copy tutor prompt</button></div>
        <p class="hint">Saved on this device. A lesson you no longer want can be deleted from its page.</p>
      </section>`;
  };
  function saveImported() {
    let text = ($('#imp-md').value || '').replace(/\r\n/g, '\n').trim();
    const title = ($('#imp-title').value || '').trim();
    if (!text) { alert('Paste the lesson text first.'); return; }
    // Some chat apps wrap the whole answer in a ```markdown fence.
    text = text.replace(/^```(?:markdown|md)?\n([\s\S]*?)\n```$/i, '$1').trim();
    if (!/^# /m.test(text)) { if (!title) { alert('Add a title, or start the lesson with a "# Title" line.'); return; } text = `# ${title}\n${text}`; }
    // Keep lesson ids unique inside My lessons.
    const taken = new Set((LESSONS.mine || []).map((l) => l.id));
    text = text.replace(/^# (.+)$/gm, (m, t) => { let tt = t.trim(); let n = 2; while (taken.has(`mine/${slugify(tt)}`)) tt = `${t.trim()} (${n++})`; taken.add(`mine/${slugify(tt)}`); return `# ${tt}`; });
    const key = `${slugify(text.match(/^# (.+)$/m)[1]).slice(0, 40)}-${Date.now().toString(36)}`;
    put('mine', key, { md: text, d: today() });
    if (title && live('wish', wishKey(title))) put('wish', wishKey(title), null);
    loadMine();
    const first = (LESSONS.mine || []).find((l) => l.mineKey === key);
    location.hash = first ? `#/lesson/mine/${first.idx}` : '#/learn/mine';
  }
  async function copyText(s) {
    try { await navigator.clipboard.writeText(s); return true; } catch {
      const ta = document.createElement('textarea'); ta.value = s; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch { ok = false; }
      ta.remove(); return ok;
    }
  }
  let toastTimer;
  function toast(msg) {
    let t = $('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 2600);
  }

  /* ---------- router ---------- */
  const view = $('#view');
  let current = '';
  function render(keepScroll) {
    const h = location.hash.replace(/^#\/?/, '') || 'today';
    const [name, ...args] = h.split('/');
    const fn = { today: () => V.today(), day: () => V.day(args[0]), learn: () => (args[0] ? V.track(args[0]) : V.learn()), lesson: () => V.lesson(args[0], args[1]), review: () => V.review(args[0]), plan: V.plan, problems: V.problems, resources: V.resources, stats: V.stats, settings: V.settings, more: V.more, calendar: () => V.calendar(args[0], args[1]), highlights: V.highlights, playbook: V.playbook, glossary: V.glossary, deep: V.deep, wishlist: V.wishlist, import: () => V.import(args[0]) }[name] || (() => V.today());
    const scrolls = {};
    if (keepScroll) view.querySelectorAll('.row').forEach((r) => { scrolls[r.dataset.row] = r.querySelector('.row-track').scrollLeft; });
    const y = window.scrollY;
    const ae = document.activeElement; const refocus = ae && ae.id === 'learn-q' ? [ae.selectionStart, ae.selectionEnd] : null;
    closeTermPop();
    view.innerHTML = fn();
    enhance(view);
    if (name === 'lesson') {
      applyAllHighlights();
      linkTerms();
      const extra = args[2] || '';
      if (!keepScroll && extra.startsWith('f=')) findInLesson(decodeURIComponent(extra.slice(2)));
      if (!keepScroll && extra.startsWith('d=')) openDeep(+extra.slice(2));
    }
    if (name === 'learn' && !args[0]) {
      showFind();
      // Build the search index while the reader looks at the wall, so the first keystroke is instant.
      if (!FIND_INDEX) (window.requestIdleCallback || ((f) => setTimeout(f, 600)))(() => getIndex(), { timeout: 3000 });
    }
    if (name === 'glossary') watchGloss();
    fillLazyRows();
    markOverflow();
    if (keepScroll) {
      view.querySelectorAll('.row').forEach((r) => { if (scrolls[r.dataset.row]) r.querySelector('.row-track').scrollLeft = scrolls[r.dataset.row]; });
      window.scrollTo(0, y);
    } else if (current !== h && !(name === 'lesson' && /^[fd]=/.test(args[2] || ''))) window.scrollTo(0, 0);
    current = h;
    const q = $('#learn-q');
    if (q && (refocus || FOCUS_SEARCH)) { q.focus({ preventScroll: true }); if (refocus) q.setSelectionRange(refocus[0], refocus[1]); FOCUS_SEARCH = false; }
    const top = name === 'day' ? 'plan' : ['lesson', 'glossary', 'deep', 'wishlist', 'import'].includes(name) ? 'learn' : (name === 'learn' && args[0] === 'playbook') ? 'playbook' : name;
    document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('on', a.dataset.nav === top || (a.dataset.nav === 'more' && ['problems', 'resources', 'stats', 'settings', 'more', 'calendar', 'highlights', 'playbook'].includes(top))));
    hideHlBar();
    closeDiagram();
    renderStatus();
    document.title = `NIGHTSHIFT · ${top[0].toUpperCase() + top.slice(1)}`;
  }
  const rerender = (keep = true) => render(keep);
  let lazyObs = null;
  function fillLazyRows() {
    if (lazyObs) lazyObs.disconnect();
    const fill = (el) => { const tid = el.dataset.tid; const tr = el.parentElement; el.remove(); tr.insertAdjacentHTML('beforeend', (LESSONS[tid] || []).map((l) => lessonTile(l.id)).join('')); const r = tr.closest('.row'); r.classList.toggle('no-overflow', tr.scrollWidth <= tr.clientWidth + 4); };
    const els = view.querySelectorAll('.row-lazy'); if (!els.length) return;
    if (!('IntersectionObserver' in window)) { els.forEach(fill); return; }
    lazyObs = new IntersectionObserver((ents) => ents.forEach((e) => { if (e.isIntersecting) { lazyObs.unobserve(e.target); fill(e.target); } }), { rootMargin: '600px 0px' });
    els.forEach((el) => lazyObs.observe(el));
  }
  function markOverflow() {
    view.querySelectorAll('.row').forEach((r) => { const tr = r.querySelector('.row-track'); r.classList.toggle('no-overflow', tr.scrollWidth <= tr.clientWidth + 4); });
  }
  window.addEventListener('resize', () => markOverflow());
  function renderStatus() {
    const el = $('#status'); if (!el) return;
    const T = today();
    const cs = cardStats();
    const learned = Object.values(S.lessons).filter((r) => !r.x).length;
    const shaky = Object.values(S.lessons).filter((r) => !r.x && r.c === 1).length + Object.values(S.problems).filter((r) => !r.x && r.c === 1).length;
    const solved = Object.values(S.problems).filter((r) => !r.x).length;
    el.innerHTML = `<li><a href="#/review">${icon('review', 'sm')}<span>Cards due</span><b class="num">${cs.dueTotal}</b></a></li>
      <li><a href="#/problems">${icon('problems', 'sm')}<span>Solved</span><b class="num">${solved}</b></a></li>
      <li><a href="#/stats">${icon('check', 'sm')}<span>Learned</span><b class="num">${learned}</b></a></li>
      <li><a href="#/problems">${icon('moon', 'sm')}<span>Shaky</span><b class="num">${shaky}</b></a></li>`;
    document.querySelectorAll('[data-sync-status]').forEach((s) => { s.textContent = syncLabel(); s.dataset.state = syncState.status; });
    void T;
  }

  /* ---------- highlight engine ---------- */
  // Highlights are stored as text + a little preceding context, matched with whitespace removed,
  // so they survive re-renders and minor content edits.
  function proseTextIndex(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement.closest('svg, .katex, .dg-steps, .dg-notes, button') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
    const nodes = []; let squeezed = ''; const map = [];
    while (walker.nextNode()) {
      const n = walker.currentNode; const ni = nodes.length; nodes.push(n);
      for (let i = 0; i < n.data.length; i++) if (!/\s/.test(n.data[i])) { squeezed += n.data[i]; map.push([ni, i]); }
    }
    return { nodes, squeezed, map };
  }
  const squeeze = (s) => String(s).replace(/\s+/g, '');
  function wrapRange(nodes, map, a, b, id) {
    // a..b are indexes into the squeezed string (inclusive a, exclusive b)
    const [n0, o0] = map[a]; const [n1, o1] = map[b - 1];
    for (let ni = n1; ni >= n0; ni--) {
      const node = nodes[ni];
      if (node.parentElement.closest('mark.hlt')) continue;
      const s = ni === n0 ? o0 : 0; const e = ni === n1 ? o1 + 1 : node.data.length;
      if (e <= s || !node.data.slice(s, e).trim()) continue;
      const mid = node.splitText(s); mid.splitText(e - s);
      const mk = document.createElement('mark'); mk.className = 'hlt'; mk.dataset.h = id; mk.dataset.act = 'hl-open';
      mid.replaceWith(mk); mk.appendChild(mid);
    }
  }
  function applyAllHighlights() {
    const art = view.querySelector('.reader'); if (!art) return;
    const root = art.querySelector('.prose'); const lid = art.dataset.lid;
    for (const [id, h] of Object.entries(S.highlights)) {
      if (h.x || h.lid !== lid) continue;
      const { nodes, squeezed, map } = proseTextIndex(root);
      const t = squeeze(h.text); if (!t) continue;
      let i = h.pre ? squeezed.indexOf(h.pre + t) : -1;
      i = i >= 0 ? i + h.pre.length : squeezed.indexOf(t);
      if (i >= 0) wrapRange(nodes, map, i, i + t.length, id);
    }
  }
  let hlBar = null; let hlPending = null;
  function ensureHlBar() {
    if (hlBar) return hlBar;
    hlBar = document.createElement('div'); hlBar.className = 'hl-bar'; hlBar.hidden = true; hlBar.setAttribute('role', 'toolbar');
    document.body.appendChild(hlBar);
    return hlBar;
  }
  function hideHlBar() { if (hlBar) hlBar.hidden = true; hlPending = null; }
  function showHlBar(html, rect) {
    const bar = ensureHlBar(); bar.innerHTML = html; bar.hidden = false;
    if (rect && window.innerWidth > 900) {
      bar.classList.add('float');
      const x = Math.min(window.innerWidth - bar.offsetWidth - 12, Math.max(12, rect.left + rect.width / 2 - bar.offsetWidth / 2));
      bar.style.left = `${x}px`; bar.style.top = `${Math.max(8, rect.top - bar.offsetHeight - 10)}px`;
    } else { bar.classList.remove('float'); bar.style.left = ''; bar.style.top = ''; }
  }
  let selTimer;
  document.addEventListener('selectionchange', () => {
    clearTimeout(selTimer);
    selTimer = setTimeout(() => {
      const sel = window.getSelection();
      const art = view.querySelector('.reader');
      if (!art || !sel || sel.isCollapsed || !sel.rangeCount) { if (hlPending && hlPending.kind === 'new') hideHlBar(); return; }
      const range = sel.getRangeAt(0); const prose = art.querySelector('.prose');
      if (!prose.contains(range.commonAncestorContainer)) return;
      const text = sel.toString().replace(/\s+/g, ' ').trim();
      if (text.length < 3) return;
      const before = document.createRange(); before.setStart(prose, 0); before.setEnd(range.startContainer, range.startOffset);
      hlPending = { kind: 'new', lid: art.dataset.lid, text: text.slice(0, 2000), pre: squeeze(before.toString()).slice(-40) };
      showHlBar(`<button class="btn sm primary" data-act="hl-add">Highlight</button><button class="btn sm" data-act="hl-add-note">Highlight + note</button>`, range.getBoundingClientRect());
    }, 250);
  });
  function newHighlight(withNote) {
    if (!hlPending || hlPending.kind !== 'new') return;
    const note = withNote ? prompt('Note for this highlight (why it matters, in your words):', '') : '';
    if (withNote && note === null) return;
    const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    put('highlights', id, { lid: hlPending.lid, text: hlPending.text, pre: hlPending.pre, note: (note || '').trim() });
    window.getSelection().removeAllRanges(); hideHlBar(); rerender(true);
  }
  function makeCardFromHighlight(id) {
    const h = live('highlights', id); if (!h) return;
    const q = prompt('Flashcard question (the highlight becomes the answer):', h.q || `Explain: ${h.text.slice(0, 70)}${h.text.length > 70 ? '…' : ''}`);
    if (q === null) return;
    if (!q.trim()) { put('highlights', id, Object.assign({}, h, { q: '' })); put('cards', `h:${id}`, null); rerender(); return; }
    put('highlights', id, Object.assign({}, h, { q: q.trim() }));
    if (!live('cards', `h:${id}`)) put('cards', `h:${id}`, { n: 1, e: 2.5, i: 0, r: 0, l: 0, due: today() });
    rerender();
  }

  /* ---------- events ---------- */
  document.addEventListener('click', (e) => {
    if (termPop && !e.target.closest('.term-pop, .term')) closeTermPop();
    if (hlPending && hlPending.kind === 'mark' && !e.target.closest('.hl-bar, mark.hlt')) hideHlBar();
    // In the Android app, hand external links to the system browser.
    const ext = window.Capacitor && e.target.closest('a[href^="http"]');
    if (ext && !ext.href.startsWith(location.origin)) { e.preventDefault(); window.location.href = ext.href; return; }
    const el = e.target.closest('[data-act]'); if (!el) return;
    const a = el.dataset.act;
    if (a === 'scroll') { const tr = el.closest('.row').querySelector('.row-track'); tr.scrollBy({ left: tr.clientWidth * 0.8 * +el.dataset.dir, behavior: 'smooth' }); return; }
    if (a === 'dg-step') { const fig = el.closest('figure.dg'); stepDiagram(fig, +fig.dataset.i + +el.dataset.d); return; }
    if (a === 'dg-zoom') { openDiagram(el.closest('figure.dg')); return; }
    if (a === 'dg-close') { closeDiagram(); return; }
    if (a === 'hl-add') { newHighlight(false); return; }
    if (a === 'hl-add-note') { newHighlight(true); return; }
    if (a === 'hl-open') {
      if (!window.getSelection().isCollapsed) return;
      const id = el.dataset.h; const h = live('highlights', id); if (!h) return;
      hlPending = { kind: 'mark', id };
      showHlBar(`<button class="btn sm" data-act="hl-note" data-h="${id}">${h.note ? 'Edit note' : 'Add note'}</button><button class="btn sm" data-act="hl-card" data-h="${id}">${h.q ? 'Edit card' : 'Make flashcard'}</button><button class="btn sm danger" data-act="hl-del" data-h="${id}">Remove</button>`, el.getBoundingClientRect());
      return;
    }
    if (a === 'hl-note') { const h = live('highlights', el.dataset.h); if (!h) return; const n = prompt('Note for this highlight:', h.note || ''); if (n !== null) { put('highlights', el.dataset.h, Object.assign({}, h, { note: n.trim() })); hideHlBar(); rerender(); } return; }
    if (a === 'hl-card') { hideHlBar(); makeCardFromHighlight(el.dataset.h); return; }
    if (a === 'hl-del') { put('highlights', el.dataset.h, null); put('cards', `h:${el.dataset.h}`, null); hideHlBar(); rerender(); return; }
    if (a === 'deep') { S.prefs = Object.assign({}, S.prefs, { deep: !S.prefs.deep, t: Date.now() }); saveLocal(); queueSync(); rerender(); return; }
    if (a === 'lfilter') { LEARN_GROUP = el.dataset.g; rerender(false); return; }
    if (a === 'term') { e.preventDefault(); if (termPop && termPop.dataset.for === el.dataset.g) { closeTermPop(); return; } openTermPop(el); termPop.dataset.for = el.dataset.g; return; }
    if (a === 'term-close') { closeTermPop(); return; }
    if (a === 'gcard') {
      const k = el.dataset.k; put('cards', `g:${k}`, { n: 1, e: 2.5, i: 0, r: 0, l: 0, due: today() });
      el.outerHTML = `<span class="def-card on">${icon('check')}In your deck</span>`;
      toast('Added to your review deck. It comes up with today’s new cards.'); renderStatus(); return;
    }
    if (a === 'q-set' || a === 'q-go') { LEARN_Q = el.dataset.q; if (location.hash === '#/learn') { const q = $('#learn-q'); if (q) q.value = LEARN_Q; showFind(); } else location.hash = '#/learn'; return; }
    if (a === 'tutor-copy') {
      const q = el.dataset.from ? ($(`#${el.dataset.from}`).value || '').trim() : el.dataset.q;
      if (!q) { alert('Type the topic in the title box first.'); return; }
      copyText(tutorPrompt(q)).then((ok) => toast(ok ? 'Tutor prompt copied. Paste it into ChatGPT or Claude.' : 'Could not copy. Your browser blocked the clipboard.'));
      return;
    }
    if (a === 'wish-add') { const q = el.dataset.q.trim(); put('wish', wishKey(q), { q, d: today() }); toast(`“${q}” is on your wishlist.`); rerender(true); return; }
    if (a === 'wish-del') { put('wish', el.dataset.k, null); rerender(true); return; }
    if (a === 'wish-copy') { const ws = Object.values(S.wish || {}).filter((w) => !w.x).map((w) => `- ${w.q}`); copyText(`Topics I need lessons on (NIGHTSHIFT wishlist):\n${ws.join('\n')}`).then((ok) => toast(ok ? `Copied ${ws.length} ${ws.length === 1 ? 'topic' : 'topics'}.` : 'Could not copy. Your browser blocked the clipboard.')); return; }
    if (a === 'imp-save') { saveImported(); return; }
    if (a === 'mine-del') { if (confirm('Delete this lesson from My lessons? Lessons pasted in together are deleted together. Its flashcards stop appearing in reviews.')) { put('mine', el.dataset.k, null); loadMine(); location.hash = LESSONS.mine.length ? '#/learn/mine' : '#/learn'; } return; }
    if (a === 'gl-jump') {
      const s = document.getElementById(`gl-${el.dataset.l}`); if (!s) return;
      // Fill the target and its neighbour first so the jump lands on real content, not placeholder height.
      fillGloss(s); if (s.previousElementSibling) fillGloss(s.previousElementSibling);
      s.scrollIntoView({ block: 'start' }); return;
    }
    if (a === 'deep-scope') { DEEP_SCOPE = el.dataset.s; rerender(false); return; }
    if (a === 'goto') { const tgt = document.getElementById('blk-' + el.dataset.target); if (tgt) tgt.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (a === 'open-tile') { document.querySelectorAll('.prob-tile.open').forEach((x) => { if (x !== el) x.classList.remove('open'); }); el.classList.toggle('open'); return; }
    if (a === 'task') { e.preventDefault(); const k = el.dataset.key; put('tasks', k, taskDone(k) ? null : { v: 1 }); rerender(); return; }
    if (a === 'solve') { e.preventDefault(); solveProblem(el.dataset.slug, +el.dataset.c); rerender(); return; }
    if (a === 'unsolve') { put('problems', el.dataset.slug, null); rerender(); return; }
    if (a === 'pnote') { const k = 'p:' + el.dataset.slug; const cur = live('notes', k); const x = prompt(`Error log — ${(D.P[el.dataset.slug] || [el.dataset.slug])[0]}\nWhat tripped you up? What is the key insight?`, cur ? cur.x : ''); if (x !== null) { put('notes', k, x.trim() ? { x: x.trim() } : null); rerender(); } return; }
    if (a === 'reveal') { const li = el.closest('li'); li.querySelector('.a').hidden = false; el.remove(); return; }
    if (a === 'learn') { learnLesson(el.dataset.id, +el.dataset.c); rerender(); return; }
    if (a === 'unlearn') { unlearnLesson(el.dataset.id); rerender(); return; }
    if (a === 'show') { SESSION.shown = true; rerender(false); return; }
    if (a === 'grade') { doGrade(+el.dataset.g); return; }
    if (a === 'newsession') { SESSION = null; rerender(false); return; }
    if (a === 'iv-save') {
      const date = $('#iv-date').value;
      if (!date) { alert('Pick the interview date first.'); return; }
      S.interview = { company: $('#iv-company').value.trim(), role: $('#iv-role').value.trim(), date, t: Date.now() }; saveLocal(); queueSync(); location.hash = '#/today'; return;
    }
    if (a === 'iv-clear') { S.interview = { x: 1, t: Date.now() }; saveLocal(); queueSync(); rerender(); return; }
    if (a === 'sync-save') { syncCfg.token = $('#sync-token').value.trim(); localStorage.setItem(SYNC, JSON.stringify(syncCfg)); syncNow(); rerender(); return; }
    if (a === 'sync-off') { syncCfg = {}; localStorage.setItem(SYNC, '{}'); setSync('idle'); rerender(); return; }
    if (a === 'prefs-save') { S.prefs = Object.assign({}, S.prefs, { newPerDay: Math.max(5, +$('#new-per-day').value || 30), t: Date.now() }); saveLocal(); queueSync(); SESSION = null; rerender(); return; }
    if (a === 'export') { const b = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' }); const u = URL.createObjectURL(b); const x = document.createElement('a'); x.href = u; x.download = `nightshift-backup-${today()}.json`; x.click(); URL.revokeObjectURL(u); return; }
    if (a === 'reset') { if (confirm('Erase all progress stored on this device? Your gist copy (if any) is not touched.')) { S = blank(); saveLocal(); SESSION = null; loadMine(); rerender(); } }
  });
  document.addEventListener('change', async (e) => {
    if (e.target.id === 'import-file' && e.target.files[0]) {
      try { S = merge(S, JSON.parse(await e.target.files[0].text())); saveLocal(); queueSync(); loadMine(); rerender(); alert('Imported and merged.'); } catch { alert('That file is not a NIGHTSHIFT backup.'); }
    }
  });
  let noteTimer;
  document.addEventListener('input', (e) => {
    if (e.target.id === 'learn-q') { LEARN_Q = e.target.value; clearTimeout(findTimer); findTimer = setTimeout(showFind, LEARN_Q.length < 3 ? 220 : 120); return; }
    if (e.target.id === 'gl-q') { clearTimeout(findTimer); const v = e.target.value; findTimer = setTimeout(() => filterGloss(v), 140); return; }
    if (e.target.dataset.act === 'dg-range') { stepDiagram(e.target.closest('figure.dg'), +e.target.value); return; }
    if (e.target.dataset.act === 'note') {
      const k = e.target.dataset.key; const x = e.target.value;
      clearTimeout(noteTimer); noteTimer = setTimeout(() => put('notes', k, x.trim() ? { x } : null), 500);
    }
  });
  function doGrade(g) {
    const cur = SESSION.list[SESSION.i]; if (!cur) return;
    gradeCard(cur.cid, g);
    if (g === 1) SESSION.list.push(cur);
    SESSION.i++; SESSION.done++; SESSION.shown = false;
    rerender(false);
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && termPop) { closeTermPop(); return; }
    const typing = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable;
    if ((e.key === '/' && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
      e.preventDefault();
      const q = $('#learn-q');
      if (q) q.focus(); else { FOCUS_SEARCH = true; location.hash = '#/learn'; }
      return;
    }
    if (e.target.id === 'learn-q') {
      if (e.key === 'Enter') { const first = view.querySelector('.find-list a, .find-defs .def-src'); if (first) location.hash = first.getAttribute('href'); }
      else if (e.key === 'Escape') { e.target.value = ''; LEARN_Q = ''; showFind(); }
    }
  });
  document.addEventListener('keydown', (e) => {
    if (!location.hash.startsWith('#/review') || !SESSION || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.code === 'Space' && !SESSION.shown && SESSION.list[SESSION.i]) { e.preventDefault(); SESSION.shown = true; rerender(false); }
    else if (SESSION.shown && /^[1-4]$/.test(e.key)) doGrade(+e.key);
  });
  window.addEventListener('hashchange', () => render(false));
  window.addEventListener('scroll', () => { if (termPop && !termPop.classList.contains('sheet')) closeTermPop(); }, { passive: true });
  window.addEventListener('online', () => syncNow());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncNow(); });

  /* ---------- boot ---------- */
  (async () => {
    await loadContent();
    render(false);
    $('#app').classList.remove('loading');
    syncNow();
    if ('serviceWorker' in navigator && location.protocol !== 'file:' && !window.Capacitor) navigator.serviceWorker.register('sw.js').catch(() => {});
  })();
})();
