Content format v2 (read by the app's parser and renderers; keep to it exactly)

Each track is ONE markdown file in this folder. The app splits the file into lessons.
Validate everything with: `node tools/validate.js content/<file>.md` (0 errors required).

====================================================================
1. LESSON SKELETON
====================================================================
- Every lesson starts with a level-1 heading at the start of a line: `# Lesson title`.
  Never use `# ` for anything else outside code fences. Use `##` / `###` inside lessons.
- Optional meta line directly under the title: `<!-- mins: 8 | tags: attention, transformers -->`
- Recommended order inside a lesson (this layout is designed for understanding + retention):

  # Title
  <!-- mins: N -->
  > [!TLDR]
  > Two or three sentences: what this is and why it matters. A reader who stops here still learned something.

  > [!DEF] Core term
  > Plain-words definition of the lesson's main concept (see 3a). 1–4 DEF callouts here, each
  > separated by a blank line, BEFORE the first `##` section: define before you explain.

  ## The problem            (why this exists; what breaks without it)
  ## The intuition          (analogy or picture FIRST; a diagram almost always belongs here)
  ## How it works           (precise mechanism, math, step-by-step; a stepper diagram for processes)
  ## Worked example         (concrete numbers / small input traced fully)
  ## In code                (when relevant; commented, runnable)
  ## Pitfalls               (or use > [!PITFALL] callouts inline)
  > [!DEEP] ...             (expert-level material, collapsed by default; see 3)
  > [!REMEMBER]
  > - three bullets a reader must keep forever

  ### Interview angle       (optional)
  ### Check yourself        (REQUIRED, 3–5 items)
  - Question answered from memory :: Answer on ONE line
  ### Flashcards            (REQUIRED, 3–8 items)
  - Front :: Back on ONE line

- `### Check yourself` and `### Flashcards` MUST be the last two sections, in that order. Items are list lines
  `- front :: back` with the separator ` :: ` (space, two colons, space) appearing exactly once.
- Phone-readable: short paragraphs (≤ 4 lines), one idea per paragraph. Prefer a diagram, table or
  stepper over a long paragraph whenever structure, flow, change over time, or comparison is involved.
- Code: DSA in C++17; ML in Python (NumPy / PyTorch), comments explain the WHY, shapes annotated as
  `# (B, T, C)` on tensor lines.

====================================================================
2. MATH (rendered with KaTeX)
====================================================================
- Inline math: `\( ... \)`      e.g.  the loss \( L = -\log p_\theta(y \mid x) \)
- Display math: `$$ ... $$` on its own lines, e.g.

  $$
  \text{Attention}(Q,K,V) = \operatorname{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}}\right)V
  $$

- Do NOT use single `$...$` for math. A bare `$` is just a dollar sign.
- Math inside `code` or code fences is not rendered (use that for code, not math).
- Always explain every symbol in words right after a formula the first time it appears.
- Flashcards / check items may use inline `\( ... \)` math too.

====================================================================
3. CALLOUTS (blockquotes with a tag on the first line)
====================================================================
  > [!KEY] Optional short title
  > Body text, can be several lines, lists, code, math.

Tags: TLDR, DEF, KEY, WHY, ANALOGY, EXAMPLE, PITFALL, REMEMBER, DEEP, MATH, INTERVIEW, TRY, CODE.
- TLDR: first thing in every lesson.  REMEMBER: last thing before Check yourself.
- KEY: the one idea of a section.  ANALOGY: everyday picture.  PITFALL: common mistake / misconception.
- DEEP: expert-level depth (derivations, edge cases, research nuance, "what experts know"). Collapsed
  unless the reader turns on Deep mode. Use generously in ML/GenAI lessons; content must be correct and
  self-contained, not a teaser.
- TRY: a runnable exercise.  MATH: a derivation block.  CODE: annotated reading of a code snippet.
- Do not nest callouts. Keep each callout focused (≤ ~12 lines; DEEP may be longer).
- Separate consecutive callouts with a blank line, otherwise markdown merges them into one.

3a. DEFINITIONS (> [!DEF] Term)
  > [!DEF] Overfitting
  > When a model fits the noise in its training data as well as the signal, so its training error is
  > low but its error on new data is high.
  > *Example:* a degree-15 polynomial that passes through all 10 training points but swings wildly between them.

- The first line names the TERM exactly as a reader would search for it (singular, normal case; add the
  abbreviation in parentheses when one is common: `> [!DEF] Key-value cache (KV cache)`).
- The body is 1–3 sentences, under 700 characters: say what KIND of thing it is (a loss, a data structure,
  a protocol, a training method…), then what distinguishes it. Plain words first; precise enough that an
  expert would not object. Never use the term to define itself. Any jargon in the definition must be a
  word a beginner already knows or a term defined earlier in the track.
- An optional `*Example:*` line with one concrete instance makes definitions stick; use it when it helps.
- Math is allowed (`\( \)`), but the words must carry the meaning on their own.
- Placement: a block of 1–4 DEFs right after the TLDR for the concepts the lesson is ABOUT. When a new
  technical term first appears later in the lesson, put one DEF directly before the paragraph that first
  uses it (at most 3 inline DEFs per lesson). Do not re-define a term already defined in an earlier
  lesson of the same track.
- The app builds the Glossary and Learn search from DEFs, and underlines defined terms inside lessons so a
  tap shows the definition.

====================================================================
4. DIAGRAMS (```diagram fenced blocks containing STRICT JSON)
====================================================================
Strict JSON: double quotes, no comments, no trailing commas. Every diagram may have
"title" (short, shown above) and "caption" (one sentence below: what to notice).
Keep diagrams ≤ ~560 px wide so they read on a phone: flow ≤ 3 columns (4 max), sequence ≤ 3 actors
(4 max), arrays ≤ 10 cells, matrices ≤ 8×8. Highlight ("hl": true) the ONE thing the reader should look at.
Any diagram can be a STEPPER: add "steps": [ {...partial spec...}, ... ]. Each step is merged over the
base spec (shallow) and may carry a "note" (one sentence shown under the diagram). Use steppers for
algorithm traces, protocol handshakes, forward/backward passes, scheduling, anything that changes over time.

TYPES AND EXAMPLES

(a) flow: boxes and arrows on a grid. col/row are grid positions (can be fractional, e.g. 0.5).
    node kinds: box (default), actor, store (cylinder), queue, cache, external (dashed), note, op (small
    circle for math ops like +, ×, σ), tensor (monospace, for shapes). "sub" = small second line.
    edge: "label", "style": "dashed", "dir": "one" | "both" | "none", "bend": px curvature, "hl": true.
    groups: dashed boxes around nodes. "gap": [colWidth, rowHeight] (default [190, 96]).

```diagram
{"type":"flow","title":"Request path","nodes":[
 {"id":"u","label":"Client","kind":"actor","col":0,"row":0},
 {"id":"lb","label":"Load balancer","col":1,"row":0},
 {"id":"a","label":"App server","sub":"stateless","col":2,"row":0,"hl":true},
 {"id":"c","label":"Redis","kind":"cache","col":2,"row":1},
 {"id":"db","label":"Postgres","kind":"store","col":1,"row":1}],
 "edges":[{"from":"u","to":"lb","label":"HTTPS"},{"from":"lb","to":"a"},
 {"from":"a","to":"c","label":"1. get"},{"from":"a","to":"db","label":"2. on miss","style":"dashed"}],
 "groups":[{"label":"Data tier","nodes":["c","db"]}],
 "caption":"Reads hit the cache first; only misses reach the database."}
```

(b) sequence: actors (vertical lifelines) and "messages" in order: {"from","to","label","style","hl","why"},
    {"note": "...", "over": ["A","B"]} or {"divider": "label"}. Self-message: from == to.
    "reveal": true turns it into a stepper that adds one message at a time, showing each message's "why".

```diagram
{"type":"sequence","title":"TCP three-way handshake","actors":["Client","Server"],"reveal":true,"messages":[
 {"from":"Client","to":"Server","label":"SYN  seq=x","why":"Client picks a random initial sequence number x."},
 {"from":"Server","to":"Client","label":"SYN-ACK  seq=y, ack=x+1","why":"Server acknowledges x and sends its own number y."},
 {"from":"Client","to":"Server","label":"ACK  ack=y+1","hl":true,"why":"Client acknowledges y. Both sides now know both sequence numbers."},
 {"note":"Connection ESTABLISHED on both sides","over":["Client","Server"],"why":"Data can flow in both directions."}]}
```

(c) stack: layers top-to-bottom. layer: "label", "sub" (right-aligned), "tag" (left margin), "hl", "h".
    "side": brackets [{"label","from","to"}] spanning layer indexes.

```diagram
{"type":"stack","title":"Transformer block (pre-norm)","layers":[
 {"label":"x + MLP(LayerNorm(x))","sub":"residual","tag":"out"},
 {"label":"MLP: Linear → GELU → Linear","sub":"4× width"},
 {"label":"LayerNorm"},
 {"label":"x + Attention(LayerNorm(x))","sub":"residual","hl":true},
 {"label":"Multi-head self-attention","sub":"h heads"},
 {"label":"LayerNorm","tag":"in"}],
 "side":[{"label":"Feed-forward sublayer","from":0,"to":2},{"label":"Attention sublayer","from":3,"to":5}]}
```

(d) array: rows of cells with highlights, pointers, a window. row: "label", "cells", "hl"/"ok"/"bad"/"dim"
    (index lists), "marks" ({"index": "text above cell"}), "indices": false to hide indexes.
    "pointers": [{"row":0,"at":2,"label":"L"}], "window": {"row":0,"from":1,"to":3,"label":"sum=9"}.

```diagram
{"type":"array","title":"Two pointers on a sorted array (target 9)","rows":[{"label":"nums","cells":[1,2,4,7,11,15]}],
 "pointers":[{"at":0,"label":"L"},{"at":5,"label":"R"}],"note":"1 + 15 = 16 > 9, so move R left.",
 "steps":[
  {"pointers":[{"at":0,"label":"L"},{"at":5,"label":"R"}],"note":"1 + 15 = 16 > 9, so move R left."},
  {"pointers":[{"at":0,"label":"L"},{"at":4,"label":"R"}],"note":"1 + 11 = 12 > 9, move R left again."},
  {"pointers":[{"at":0,"label":"L"},{"at":3,"label":"R"}],"note":"1 + 7 = 8 < 9, so move L right."},
  {"rows":[{"label":"nums","cells":[1,2,4,7,11,15],"ok":[1,3]}],"pointers":[{"at":1,"label":"L"},{"at":3,"label":"R"}],"note":"2 + 7 = 9. Found in O(n) without extra memory."}]}
```

(e) tree: nested {"label", "children": [...], "id", "sub", "edge" (label on the edge from its parent),
    "hl", "dim"}. Use null for a missing child in binary trees. Frames can set "hl": [ids or labels],
    "ok": [...], "dim": [...], "labels": {"id": "new label"}.

```diagram
{"type":"tree","title":"BST search for 6","root":{"label":"8","children":[
  {"label":"3","children":[{"label":"1"},{"label":"6","children":[{"label":"4"},{"label":"7"}]}]},
  {"label":"10","children":[null,{"label":"14"}]}]},
 "steps":[{"hl":["8"],"note":"6 < 8: go left."},{"hl":["8","3"],"note":"6 > 3: go right."},{"hl":["8","3","6"],"ok":["6"],"note":"Found in 3 comparisons = height of the path."}]}
```

(f) graph: nodes {"id","label","x","y"} (x,y in grid units, ~0–5; omit all x/y for a circle layout),
    edges {"from","to","w" (weight label),"directed","hl","dim","bend","style"}. Frames: "hl", "done",
    "dim" (node ids), "hlEdges": [["A","B"]], "notes": {"A": "d=0"}.

```diagram
{"type":"graph","title":"Dijkstra from A","nodes":[{"id":"A","x":0,"y":1},{"id":"B","x":1.5,"y":0},{"id":"C","x":1.5,"y":2},{"id":"D","x":3,"y":1}],
 "edges":[{"from":"A","to":"B","w":4},{"from":"A","to":"C","w":1},{"from":"C","to":"B","w":2},{"from":"B","to":"D","w":1},{"from":"C","to":"D","w":5}],
 "steps":[{"hl":["A"],"notes":{"A":"0"},"note":"Start: dist(A)=0."},
  {"done":["A"],"hl":["C"],"hlEdges":[["A","C"]],"notes":{"A":"0","B":"4","C":"1"},"note":"Pop A, relax its edges. C is closest (1)."},
  {"done":["A","C"],"hl":["B"],"hlEdges":[["A","C"],["C","B"]],"notes":{"A":"0","B":"3","C":"1","D":"6"},"note":"Via C, B improves 4 → 3."},
  {"done":["A","C","B","D"],"hlEdges":[["A","C"],["C","B"],["B","D"]],"notes":{"A":"0","B":"3","C":"1","D":"4"},"note":"Final shortest distances."}]}
```

(g) matrix: "values" 2-D (numbers, strings, or null for empty), optional "rows"/"cols" header labels,
    "scale": "heat" (shades by value), "digits": decimals, "hl": [[r,c],...], "label" (title above block).
    Several blocks side by side: {"type":"matrix","items":[{...},{...}],"ops":["×","="]}.

```diagram
{"type":"matrix","title":"Causal attention weights (after softmax)","rows":["The","cat","sat"],"cols":["The","cat","sat"],"scale":"heat","digits":2,
 "values":[[1,null,null],[0.3,0.7,null],[0.1,0.6,0.3]],"hl":[[2,1]],"caption":"Row = the query token. 'sat' attends most to 'cat'; future tokens are masked."}
```

```diagram
{"type":"matrix","title":"Matrix multiply (2×3)(3×2) → (2×2)","items":[
 {"label":"A","values":[[1,2,3],[4,5,6]],"hl":[[0,0],[0,1],[0,2]]},
 {"label":"B","values":[[1,0],[0,1],[1,1]],"hl":[[0,0],[1,0],[2,0]]},
 {"label":"C","values":[[4,5],[10,11]],"hl":[[0,0]]}],"ops":["×","="],
 "caption":"C[0][0] = 1·1 + 2·0 + 3·1 = 4: row 0 of A dotted with column 0 of B."}
```

(h) plot: "x": [min,max], optional "y": [min,max], "series": [{"label","fn"}] where fn is a JavaScript
    expression in x (Math functions available: exp, log, sqrt, sin, cos, tanh, abs, max, min, pow, PI;
    helpers: sigmoid(z), relu(z), softplus(z), gelu(z); use ^ or ** for powers) or
    {"label","points": [[x,y],...], "kind": "scatter"|"line"}. "marks": [{"x":0,"label":"..."},
    {"y":0.5}, {"at":[x,y],"label":"..."}], "xlabel", "ylabel", "style": "dashed" per series.

```diagram
{"type":"plot","title":"Activation functions","x":[-4,4],"y":[-1.2,4],"xlabel":"z","series":[
 {"label":"ReLU","fn":"relu(x)"},{"label":"sigmoid","fn":"sigmoid(x)"},{"label":"tanh","fn":"tanh(x)"},{"label":"GELU","fn":"gelu(x)","style":"dashed"}],
 "marks":[{"y":0}]}
```

(i) bars: horizontal bars. "items": [{"label","value","note","hl"}], "unit", "log": true for log scale.

```diagram
{"type":"bars","title":"Latency numbers (log scale)","unit":"ns","log":true,"items":[
 {"label":"L1 cache","value":1},{"label":"Main memory","value":100},{"label":"SSD random read","value":16000},
 {"label":"Same-DC round trip","value":500000,"hl":true},{"label":"US ↔ Europe","value":150000000}]}
```

(j) timeline: Gantt lanes. "lanes": [...], "spans": [{"lane","start","end","label","hl","kind":
    "work"|"idle"|"bubble"|"comm"}], "max", "tick", "unit", "markers": [{"at","label"}].

```diagram
{"type":"timeline","title":"Round robin, quantum = 2","lanes":["CPU"],"unit":"ms","spans":[
 {"lane":"CPU","start":0,"end":2,"label":"P1"},{"lane":"CPU","start":2,"end":4,"label":"P2"},
 {"lane":"CPU","start":4,"end":6,"label":"P1"},{"lane":"CPU","start":6,"end":7,"label":"P3","hl":true}],"max":7,"tick":1}
```

(k) cycle: a loop of stages. "items": ["Forward", {"label":"Loss","hl":true}, ...], "center": "text".

```diagram
{"type":"cycle","title":"The training loop","center":"one step","items":["Forward pass","Compute loss",{"label":"Backward (gradients)","hl":true},"Optimizer step"]}
```

(l) mindmap: a topic and its branches; ideal for "map of this track" and lesson summaries.
    "center", "branches": [{"label","items":[...], "hl"}] (≤ 6 branches, ≤ 5 short items each).

```diagram
{"type":"mindmap","center":"Caching","branches":[
 {"label":"Where","items":["Browser","CDN","App memory","Redis"]},
 {"label":"Write policy","items":["Cache-aside","Write-through","Write-back"],"hl":true},
 {"label":"Eviction","items":["LRU","LFU","TTL"]},
 {"label":"Failure modes","items":["Stampede","Hot keys","Stale reads"]}]}
```

(m) nn: neural-network layer picture. "layers": [3, {"n":4,"label":"hidden","hl":true}, {"n":2,"label":"output"}].
    Layers with > 6 units are drawn with an ellipsis.

```diagram
{"type":"nn","title":"A 2-layer MLP","layers":[{"n":3,"label":"input x"},{"n":5,"label":"hidden h = ReLU(W1 x + b1)","hl":true},{"n":2,"label":"logits"}]}
```

(n) compare: side-by-side cards (HTML, not SVG). "cols": [{"title","points":[...],"verdict","hl"}].

```diagram
{"type":"compare","title":"Process vs thread","cols":[
 {"title":"Process","points":["Own address space","Crash is isolated","Expensive context switch"],"verdict":"Isolation"},
 {"title":"Thread","points":["Shares heap with siblings","A bug can corrupt others","Cheap to create and switch"],"verdict":"Sharing","hl":true}]}
```

====================================================================
5. TEACHING STYLE
====================================================================
- Audience: a smart engineer (~1 year experience). Assume zero prior knowledge of THIS topic, then take
  them all the way to expert depth (DEEP callouts and the expert tracks).
- Order: problem → intuition (picture/analogy) → precise mechanism → worked example → code →
  pitfalls → expert depth → remember. Every lesson must contain at least one diagram unless it is
  purely a list of questions; process/algorithm lessons should contain a stepper.
- Correct, specific, current. Name sources (paper, lab, year) for research claims. No fluff, no emojis.
