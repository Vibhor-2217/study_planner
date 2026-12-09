# How this app works
<!-- mins: 5 | tags: method -->

> [!TLDR]
> NIGHTSHIFT runs one loop every day: **due cards in the morning, one lesson on the go, focused blocks at night, a recall at 01:00**. Lessons feed flashcards, honest ratings decide when things come back, and the plan re-flows when you miss a day, so you never "fall behind".

> [!DEF] Spaced repetition
> A study method in which each item is reviewed at gradually lengthening intervals (for example 1 day, 3 days, a week, a month), timed for just before you would forget it; a scheduler sets each next date from how well you recalled the item last time.

> [!DEF] Retrieval practice
> Learning by pulling information out of memory, such as answering a question with the page hidden, rather than putting it in again by re-reading. Each successful recall makes the memory stronger and slower to fade.
> *Example:* answering a flashcard before flipping it, or re-solving a problem from a blank editor.

NIGHTSHIFT is one place for four things: **the timetable** (what to do tonight), **the lessons** (what to learn), **the review deck** (so you don't forget it), and **your progress** (so you can see it working).

## The daily loop

```diagram
{"type":"cycle","title":"The daily loop","center":"one day","items":[{"label":"Morning: due cards","hl":true},"Commute: one lesson","Night: timetable blocks","01:00: recap from memory"],"caption":"Two of the four stages are pure retrieval (cards and recap); that is deliberate, because retrieval is what makes learning stick."}
```

1. **Morning, phone, 10–15 min:** open Review and clear the cards that are due. This is the highest-value 15 minutes of your day.
2. **Commute / lunch, phone:** Today shows three CS lessons under "On your phone". Read one, answer its "Check yourself" questions out loud in your head, mark it learned.
3. **Night, laptop:** Today lists tonight's blocks as rows. Each row is a block of time (DSA, system design, ML…). Work through the tiles left to right.
4. **01:00, recap:** write three things you learned today *from memory* in the recap tile, then check them against the lessons.

> [!KEY] Cards first, always
> If you only have 15 minutes on a bad day, spend them on due cards. They are spaced retrieval at the moment you are about to forget, which is the cheapest way to keep everything else you have already learned.

## What the tiles mean

- **Lesson tiles** open a lesson. When you finish, rate it **Shaky / Okay / Solid**. Its flashcards join your deck.
- **Problem tiles** link to LeetCode. When you solve one, rate how it felt. *Shaky* problems come back to be re-solved in 1, 3 and 7 days. Use **Add to error log** to note what tripped you up.
- **Task tiles** (side project, recap, weekly review, milestones) are simple done/not-done.

```diagram
{"type":"timeline","title":"A Shaky problem comes back","width":420,"lanes":["Problem"],"unit":"days after first attempt","max":8,"tick":1,"spans":[
 {"lane":"Problem","start":0,"end":1,"label":"solve","kind":"work"},
 {"lane":"Problem","start":1,"end":2,"label":"re-solve","kind":"work"},
 {"lane":"Problem","start":3,"end":4,"label":"re-solve","kind":"work"},
 {"lane":"Problem","start":7,"end":8,"label":"re-solve","kind":"work","hl":true}],
 "caption":"Each re-solve starts from a blank editor. If day 7 flows, the problem has moved from 'seen it' to 'can produce it'."}
```

> [!PITFALL] Rating generously
> Marking a lesson Solid or a problem Okay when you needed the solution feels good tonight and costs you later: it schedules the review too far out, after the memory has gone. When in doubt, choose the lower rating.

## Falling behind is built in

You will miss days. The plan expects it.

- Lesson blocks pull **the next unread lessons** from a queue. If you skip a night, nothing is lost: tomorrow shows the same lessons, and the whole timetable re-projects forward.
- DSA problems and milestones you didn't finish appear in **Carried over** on Today until you do them.
- **23–30 December** is marked Away: no plan, no streak penalty.

> [!ANALOGY] A queue, not a calendar
> The plan works like a playlist on pause, not a train timetable. Miss a day and the next song is still waiting; nothing is skipped and nothing has to be "caught up".

## Interview mode

When an interview is scheduled, open **Settings → Interview mode** and enter the company and date. Today switches to a countdown checklist for that interview; the regular plan pauses underneath. Clear the date afterwards and the plan resumes where you left off.

> [!DEF] STAR method
> A structure for answering behavioural interview questions with a true story in four parts: Situation (the context), Task (what you were responsible for), Action (what you personally did) and Result (the outcome, ideally measured).

> [!INTERVIEW] The week before a real interview
> Turn on Interview mode as soon as a date is confirmed. Keep doing the morning cards during the countdown: they keep CS fundamentals and STAR stories warm while the checklist focuses your evenings on that company.

## Sync

Your progress is stored on the device. To use the same progress on laptop and phone, connect a GitHub token in **Settings → Sync** on both devices. Progress is merged record by record, so studying offline on both is fine.

> [!REMEMBER]
> - The loop: cards (morning) → one lesson (commute) → blocks (night) → recall (01:00).
> - Rate honestly; low ratings bring things back sooner, which is the point.
> - Missed a day? Nothing is lost: the queue re-flows, so never double up.

### Check yourself
- What should you do in the first 15 minutes of the day, and why? :: Clear the due flashcards on your phone: spaced retrieval is the highest-value, lowest-effort study you can do.
- What happens to lessons you didn't get to yesterday? :: Nothing is lost: lesson blocks always pull the next unread lessons, so the timetable re-projects forward.
- When should you rate a problem "Shaky"? :: When you needed hints or the solution, or couldn't explain why it works. It then returns for re-solving in 1, 3, then 7 days.

### Flashcards
- NIGHTSHIFT: what are the four parts of the daily loop? :: Morning cards (phone) → commute CS lessons (phone) → night blocks (laptop) → 01:00 recap from memory.
- NIGHTSHIFT: where do unfinished DSA problems go? :: Into "Carried over" on Today until solved.
- NIGHTSHIFT: what does Interview mode do? :: Replaces Today with a countdown checklist for that interview and pauses the regular plan.


# How lessons are laid out (and how to use them)
<!-- mins: 6 | tags: method -->

> [!TLDR]
> Every lesson moves from **problem → picture → mechanism → worked example → code → pitfalls → expert depth → recall**. Diagrams and steppers carry the structure; callouts tell you what kind of paragraph you are reading. Turn on **Deep mode** in Settings to expand the expert sections everywhere.

> [!DEF] Dual coding
> Storing an idea in memory in two forms at once, words and a picture, so there are two separate routes for recalling it later (from Allan Paivio's dual-coding theory).
> *Example:* reading how a hash map works while looking at a diagram of keys landing in buckets.

> [!DEF] Stepper
> In this app, a diagram you advance one frame at a time with Next and Back, used to show a process changing over time, such as an algorithm trace or a network handshake. Predict each frame before revealing it.

## Why lessons look like this

Your memory keeps pictures, stories and structure far better than walls of text (dual coding). So each idea gets a diagram, each process gets a **stepper** you can play forward and backward, and each lesson ends with retrieval, not re-reading.

> [!KEY] Read the coloured labels
> **In 30 seconds** is the gist. **Key idea** is the one thing a section teaches. **Common mistake** is where people slip. **Remember** is what to keep forever. **Go deeper** is expert material, folded away until you want it.

## Steppers: press Next and predict first

Before each step, guess what happens next. Then press **Next**. Prediction followed by feedback is one of the strongest ways to learn a procedure.

```diagram
{"type":"array","title":"Two pointers on a sorted array (target 9)","rows":[{"label":"nums","cells":[1,2,4,7,11,15]}],
 "pointers":[{"at":0,"label":"L"},{"at":5,"label":"R"}],"note":"1 + 15 = 16 > 9, so move R left.",
 "steps":[
  {"pointers":[{"at":0,"label":"L"},{"at":5,"label":"R"}],"note":"1 + 15 = 16 > 9, so move R left."},
  {"pointers":[{"at":0,"label":"L"},{"at":4,"label":"R"}],"note":"1 + 11 = 12 > 9, move R left again."},
  {"pointers":[{"at":0,"label":"L"},{"at":3,"label":"R"}],"note":"1 + 7 = 8 < 9, so move L right."},
  {"rows":[{"label":"nums","cells":[1,2,4,7,11,15],"ok":[1,3]}],"pointers":[{"at":1,"label":"L"},{"at":3,"label":"R"}],"note":"2 + 7 = 9. Found in O(n) without extra memory."}]}
```

```diagram
{"type":"sequence","title":"TCP three-way handshake","actors":["Client","Server"],"reveal":true,"messages":[
 {"from":"Client","to":"Server","label":"SYN  seq=x","why":"Client picks a random initial sequence number x."},
 {"from":"Server","to":"Client","label":"SYN-ACK  seq=y, ack=x+1","why":"Server acknowledges x and sends its own number y."},
 {"from":"Client","to":"Server","label":"ACK  ack=y+1","hl":true,"why":"Client acknowledges y. Both sides now know both sequence numbers."},
 {"note":"Connection ESTABLISHED on both sides","over":["Client","Server"],"why":"Data can flow in both directions."}]}
```

## Architectures, data and maths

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

```diagram
{"type":"matrix","title":"Causal attention weights (after softmax)","rows":["The","cat","sat"],"cols":["The","cat","sat"],"scale":"heat","digits":2,
 "values":[[1,null,null],[0.3,0.7,null],[0.1,0.6,0.3]],"hl":[[2,1]],"caption":"Illustrative weights. Row = the query token. 'sat' attends most to 'cat'; future tokens are masked."}
```

$$
\text{Attention}(Q,K,V) = \operatorname{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}}\right)V
$$

Here \( Q \) holds the queries, \( K \) the keys, \( V \) the values, and \( d_k \) is the key dimension; dividing by \( \sqrt{d_k} \) keeps the dot products from growing with dimension.

```diagram
{"type":"plot","title":"Activation functions","x":[-4,4],"y":[-1.2,4],"xlabel":"z","series":[
 {"label":"ReLU","fn":"relu(x)"},{"label":"sigmoid","fn":"sigmoid(x)"},{"label":"tanh","fn":"tanh(x)"},{"label":"GELU","fn":"gelu(x)","style":"dashed"}],
 "marks":[{"y":0}]}
```

```diagram
{"type":"mindmap","center":"Caching","branches":[
 {"label":"Where","items":["Browser","CDN","App memory","Redis"]},
 {"label":"Write policy","items":["Cache-aside","Write-through","Write-back"],"hl":true},
 {"label":"Eviction","items":["LRU","LFU","TTL"]},
 {"label":"Failure modes","items":["Stampede","Hot keys","Stale reads"]}]}
```

> [!ANALOGY]
> A lesson is a trailer, the film, and the quiz afterwards. The trailer (TL;DR) tells you what to watch for; the quiz (Check yourself) is what makes it stick.

> [!DEEP] What "expert depth" means here
> Deep sections hold derivations, failure modes, numbers practitioners use, and research context. They are written to be correct on their own, so you can skip them on the first pass and come back.

## Highlights

Select any text in a lesson and press **Highlight**. Everything you highlight is collected on the **Highlights** page, grouped by track, and any highlight can become a flashcard.

> [!REMEMBER]
> - Predict before you press Next on a stepper.
> - Answer Check yourself out loud before revealing.
> - Turn the sentences you would forget into highlights, then into cards.

### Check yourself
- What is the order of sections in a lesson? :: Problem, picture, mechanism, worked example, code, pitfalls, expert depth, remember, then recall.
- What should you do before pressing Next on a stepper? :: Predict the next state, then check.
- Where do highlights go? :: To the Highlights page, grouped by track, where they can become flashcards.

### Flashcards
- NIGHTSHIFT: what does Deep mode do? :: Expands every "Go deeper" expert section by default.
- Learning: why use diagrams and steppers instead of text? :: Dual coding: words plus pictures give memory two retrieval routes; steppers add prediction and feedback.
- NIGHTSHIFT: how do you turn something important into a flashcard? :: Highlight it, then use "Make card" on the Highlights page.

# The science of learning that sticks
<!-- mins: 9 | tags: method, learning-science -->

> [!TLDR]
> Memory fades fast unless you **pull it back out** at spaced intervals. Retrieval, spacing, interleaving, explaining in your own words, pictures, and sleep are the six levers that decades of research agree on. Re-reading feels productive but barely moves retention.

> [!DEF] Forgetting curve
> The pattern, first measured by Hermann Ebbinghaus in 1885, in which memory of newly learned material drops steeply in the first hours and days and then levels off; each well-timed review makes the following decline slower.

> [!DEF] Spacing effect
> The finding that the same total study time produces longer-lasting memory when it is spread over separate sessions with gaps between them than when it is crammed into one session.

> [!DEF] Interleaving
> Mixing different kinds of problems or topics within one practice session instead of finishing all problems of one kind before moving on (blocking). It feels harder but trains you to recognise which method a new problem needs.
> *Example:* a set that alternates a graph problem, a DP problem and a sliding-window problem.

> [!DEF] Desirable difficulty
> A study condition that makes learning feel slower or harder in the moment but improves long-term memory, a term coined by psychologist Robert Bjork.
> *Example:* recalling from memory, spacing reviews, interleaving topics, attempting a problem before seeing the solution.

You asked for understanding that lasts, not cramming. Here is what decades of cognitive-science research say actually works. Every feature in this app maps to one of these.

## 1. The forgetting curve

Ebbinghaus (1885) measured that we forget most of what we learn within days, fast at first and then slowly. Re-reading barely changes this. **Retrieving** the memory, at the moment it is starting to fade, flattens the curve each time.

```diagram
{"type":"plot","title":"Forgetting curve, with and without spaced reviews","x":[0,30],"y":[0,1.3],"xlabel":"days after learning","ylabel":"chance you recall it",
 "series":[{"label":"no review","fn":"exp(-x/1.5)"}],
 "marks":[{"y":0.5}],
 "steps":[
  {"series":[{"label":"no review","fn":"exp(-x/1.5)"}],"note":"Without review, recall drops below 50% within about a day and keeps sliding."},
  {"series":[{"label":"no review","fn":"exp(-x/1.5)"},{"label":"reviews on days 1, 3, 7, 16","fn":"x<1 ? exp(-x/1.5) : x<3 ? exp(-(x-1)/4) : x<7 ? exp(-(x-3)/9) : x<16 ? exp(-(x-7)/20) : exp(-(x-16)/45)"}],"marks":[{"y":0.5},{"x":1,"label":"R1"},{"x":3,"label":"R2"},{"x":7,"label":"R3"},{"x":16,"label":"R4"}],"note":"Each successful retrieval resets recall and makes the next decline slower, so reviews can be spaced further apart."}],
 "caption":"Illustrative shape, not a dataset: every review lifts recall back up, and each decline after a review is slower than the last."}
```

> [!KEY] Retrieval at the edge of forgetting
> The best moment to review is just before you would forget. A slightly effortful recall strengthens memory more than an easy one, which is exactly what a spaced-repetition scheduler aims for.

## 2. Retrieval practice (the testing effect)

Pulling information *out* of your head strengthens it far more than putting it *in* again. In Roediger and Karpicke (2006), students who studied a passage once and then practised recalling it three times remembered about 61% a week later; students who studied it four times remembered about 40%, even though the re-readers *felt* more confident.

**In the app:** every lesson ends with "Check yourself". Answer before revealing. Flashcards ask, they don't tell.

## 3. Spacing

The same amount of practice spread over days beats the same amount massed in one session (the spacing effect; Cepeda et al., 2006, reviewed hundreds of studies). Each review should happen just before you'd forget.

**In the app:** the Review deck uses a spaced-repetition algorithm (SM-2 family). Grade honestly: *Again* if you couldn't recall it, *Hard* if it was a struggle, *Good* if it came, *Easy* if it was instant. Intervals grow: 1 day, 3 days, about a week, a few weeks, months.

> [!ANALOGY] A path through a field
> Each retrieval is a walk along a path in long grass. One walk leaves a faint trail that grows back in a day. Walks spaced over weeks wear a path that stays visible for months.

## 4. Interleaving

Mixing different types of problems (graphs, DP, sliding window) in one session feels harder than doing ten of the same kind, but it trains the skill that interviews test: **recognising which approach a new problem needs** (Rohrer and Taylor, 2007, found large gains for interleaved maths practice).

**In the app:** review sessions mix all tracks; re-solve problems come back mixed; the DSA "pattern recognition drill" lesson trains discrimination directly.

## 5. Elaboration and the Feynman technique

> [!DEF] Feynman technique
> A self-test for understanding, named after physicist Richard Feynman: explain a concept in plain words as if teaching a beginner, note where you get stuck or fall back on jargon, then return to the material to fill exactly those gaps.

Explaining *why* and *how* things connect builds a web of memory hooks. Richard Feynman's method: explain the idea in plain words to an imaginary beginner; where you get stuck or reach for jargon is exactly what you don't understand yet.

**In the app:** every lesson has an "Explain it back" box. Use it, especially for lessons you rated Shaky.

## 6. Concrete examples and dual coding

Abstract ideas stick when tied to specific examples and pictures: words plus a picture give a memory two routes back (Paivio's dual-coding theory). Lessons use worked examples, traces, diagrams and steppers. When you study system design, **draw** the design before reading it.

## 7. Desirable difficulty

Things that make learning feel harder in the moment (retrieval, spacing, interleaving, struggling with a problem before seeing the solution) are what make it last (Robert Bjork's "desirable difficulties", 1994). If studying feels smooth and easy, you are probably not learning much. Feeling of fluency is not knowledge.

> [!DEF] Illusion of fluency
> The mistaken sense of knowing something that comes from material feeling familiar or easy to read. It reflects recognition (knowing it when you see it), which is much easier than recall (producing it from memory with no cues).

> [!PITFALL] Mistaking fluency for mastery
> A lesson that reads smoothly feels learned. That feeling comes from recognition ("I've seen this"), which is far easier than recall ("I can produce this"). Only a closed-book test tells you which one you have.

## 8. Sleep consolidates memory

> [!DEF] Memory consolidation
> The process by which a fresh, fragile memory is stabilised and integrated into long-term storage over the hours after learning, much of it during sleep.

Memory is consolidated during sleep, especially deep sleep and REM. Cutting sleep to study more is a bad trade. Your 2am bedtime is fine; keep it **consistent** and protect 7+ hours.

## Anti-patterns to drop

- Re-reading and passive highlighting: feels productive, does little. (In this app, highlight only to turn a sentence into a flashcard.)
- Watching solution videos before trying: you learn to follow, not to produce.
- Marathon sessions on one topic the night before.
- Collecting resources instead of using one.

> [!INTERVIEW] Why this matters on interview day
> Interviews are a closed-book recall test under stress. Practising recall (cards, blank-editor re-solves, explaining designs out loud) is practising the exact task you will be graded on; re-reading practises a task you will never be asked to do.

> [!DEEP] How an SM-2 scheduler sets the next interval
> SM-2 (Wozniak, 1987) keeps an "ease factor" \( EF \) per card, starting at 2.5. After the first two successful reviews (1 day, then 6 days in the original), each new interval is the previous one times the ease:
>
> $$ I_n = I_{n-1} \times EF $$
>
> After each review graded \( q \) from 0 to 5, the ease is updated and never drops below 1.3:
>
> $$ EF' = EF + 0.1 - (5-q)\,\big(0.08 + 0.02\,(5-q)\big) $$
>
> A perfect recall (\( q = 5 \)) raises ease by 0.1; a hard but correct recall (\( q = 3 \)) lowers it by 0.14; a failure resets the interval to the start. That is why honest grading matters: the ease factor compounds. This app's buttons map onto an SM-2-family scheduler; exact constants may differ. Newer schedulers such as FSRS fit a model of your personal forgetting curve instead of fixed constants.

> [!REMEMBER]
> - Recall beats re-reading: test yourself before you feel ready.
> - Space it out: review just before you would forget, with growing gaps.
> - Fluency is not knowledge; mix problem types and protect sleep.

### Check yourself
- Why is re-reading a weak study method? :: It builds familiarity (feeling of fluency) without practising retrieval, so memory decays almost as fast.
- What is interleaving and why does it matter for DSA interviews? :: Mixing problem types in a session. It trains recognising which approach fits a new problem, which is exactly what interviews test.
- What should you do when an idea feels clear while reading? :: Test it: close the lesson and explain it or answer the recall questions. Fluency while reading is not proof of understanding.
- What is the Feynman technique? :: Explain the concept simply as if to a beginner; the gaps where you get stuck show what you don't understand yet; go back and fill them.

### Flashcards
- Learning science: what is the testing effect? :: Retrieving information from memory strengthens it more than re-studying it.
- Learning science: spacing effect in one line? :: Practice spread over time beats the same practice massed together.
- Learning science: what is a "desirable difficulty"? :: A condition that makes learning harder in the moment but improves long-term retention (retrieval, spacing, interleaving, generation).
- Learning science: how should you grade a flashcard you recalled after a long struggle? :: Hard. Be honest; inflated grades schedule the card too far out.
- Learning science: why protect sleep during prep? :: Sleep consolidates memories; cutting it erodes what you studied that day.
- Learning science: what is dual coding? :: Combining words with visuals (diagrams, sketches) so memories have two retrieval routes.

# How to study a lesson
<!-- mins: 5 | tags: method -->

> [!TLDR]
> Read a lesson in three moves: **prime** (read the recall questions first), **read for the why** (and predict each worked step), then **retrieve and rate** with the page hidden. The same seven minutes either build durable memory or evaporate, depending on this order.

> [!DEF] Pretesting effect
> The finding that attempting questions on material before studying it improves later memory of that material, even when the first attempts are wrong, because the questions direct attention to what matters.

> [!DEF] Recognition and recall
> Two ways of retrieving a memory: recognition is knowing an answer when it is shown to you, while recall is producing it yourself with no cues. Interviews test recall, which is much harder.

A 7-minute lesson can be worth 7 minutes or worth nothing. The difference is how you read it.

```diagram
{"type":"flow","title":"Reading one lesson","gap":[170,90],"nodes":[
 {"id":"p","label":"Prime","sub":"read Check yourself first","col":0,"row":0},
 {"id":"w","label":"Read for the why","sub":"what problem does it solve?","col":1,"row":0},
 {"id":"x","label":"Predict","sub":"next step, next stepper frame","col":2,"row":0},
 {"id":"r","label":"Retrieve","sub":"answer out loud, page hidden","col":2,"row":1,"hl":true},
 {"id":"f","label":"Fix gaps","sub":"skim only what you missed","col":1,"row":1},
 {"id":"t","label":"Rate honestly","sub":"Shaky / Okay / Solid","col":0,"row":1}],
 "edges":[{"from":"p","to":"w"},{"from":"w","to":"x"},{"from":"x","to":"r"},{"from":"r","to":"f","label":"missed some"},{"from":"f","to":"t"}],
 "caption":"Retrieval is the step that turns reading into memory; everything before it sets it up."}
```

## Before: 10 seconds of priming

Read the title and the "Check yourself" questions at the bottom **first**. Now you know what to look for. Pre-questions measurably improve what you remember, even if you can't answer them yet (the "pretesting effect"; Richland, Kornell and Kao, 2009).

## During: read for the "why"

Every lesson starts with the problem the idea solves. Hold onto that: if you know *why* something exists, you can reconstruct the *what* in an interview even when the details fade.

When you hit a worked example, predict the next step before reading it.

> [!KEY] The "why" is the compression key
> Details are many and fragile; the reason an idea exists is one sentence and durable. Remember "B-trees exist because disk reads are slow and come in pages" and most of the design follows.

> [!ANALOGY] A detective, not a tourist
> A tourist looks at everything and remembers little. A detective arrives with questions (the Check yourself items) and notices exactly the clues that answer them.

## After: retrieve, then rate

1. Answer each **Check yourself** question out loud (or whisper it on the metro). Then reveal.
2. If you got fewer than most right, skim the relevant section once, then try again.
3. Optional but powerful: 3–4 sentences in **Explain it back**.
4. Rate the lesson honestly. **Shaky** is not failure; it's a note to yourself.

> [!PITFALL] Revealing too early
> Peeking after two seconds of "hmm" turns a recall test into recognition. Give each question a real attempt (say a partial answer out loud) before revealing, even if you are unsure.

## On the phone

Phone lessons are for CS fundamentals because they are explanation-heavy and code-light. Do one lesson per sitting rather than skimming three. Depth beats coverage.

> [!INTERVIEW] Practise the answer, not the reading
> Answer Check yourself items as if an interviewer asked them: one clear sentence, then one supporting detail. That is the shape of a good spoken answer, and you get daily practice for free.

> [!REMEMBER]
> - Read the recall questions first; they tell you what matters.
> - Hold onto the problem each idea solves; predict worked steps.
> - Retrieve with the page hidden, then rate honestly.

### Check yourself
- Why read the Check yourself questions before the lesson? :: Pre-questions prime attention to what matters and improve retention even when you can't answer them yet.
- What is the one thing to hold on to in every lesson? :: The problem the idea solves (the "why"), because it lets you reconstruct details later.
- Why should you attempt an answer before revealing it? :: Revealing early turns recall into recognition, which feels like knowing but does not strengthen memory.

### Flashcards
- Study a lesson: the three phases? :: Prime (read the questions first) → read for the why, predict worked steps → retrieve, then rate honestly.
- Study a lesson: what to do if you miss most recall questions? :: Skim the relevant section once, then retry the questions from memory.
- Learning science: what is the pretesting effect? :: Attempting questions before studying improves later memory of the answers, even when the first attempt fails.

# How to practise DSA so it transfers to new problems
<!-- mins: 8 | tags: method, dsa -->

> [!TLDR]
> Interviews test whether you can crack an **unseen** problem, so practise recognising patterns, not memorising solutions. Use a fixed routine per problem (constraints → brute force → pattern → struggle → one hint), log what you missed, and re-solve Shaky problems from a blank editor after 1, 3 and 7 days.

> [!DEF] Problem-solving pattern
> A reusable algorithmic technique that solves a whole family of interview problems sharing the same underlying structure, recognised by cues in the problem statement.
> *Example:* "longest contiguous subarray with a property" usually signals the sliding-window pattern.

> [!DEF] Deliberate practice
> Practice aimed at a specific weakness, done at the edge of your current ability with immediate feedback and correction, as opposed to repeating what you can already do comfortably.

> [!DEF] Error log
> A running list, one line per problem, recording the specific insight or mistake that stopped you, so later review targets your actual weak points rather than problems in general.
> *Example:* "Missed that the window can shrink from the left."

The goal is not to have seen every problem. It is to look at an unseen problem and know which tools apply. That skill comes from **patterns + deliberate practice + spaced re-solving**.

## The per-problem routine

```diagram
{"type":"flow","title":"The per-problem routine","gap":[170,92],"nodes":[
 {"id":"a","label":"1. Restate","sub":"inputs, outputs, constraints","col":0,"row":0},
 {"id":"b","label":"2. Examples","sub":"small case + edge case","col":1,"row":0},
 {"id":"c","label":"3. Brute force","sub":"say it + its complexity","col":2,"row":0},
 {"id":"d","label":"4. Pattern hunt","sub":"what shape is this?","col":2,"row":1},
 {"id":"e","label":"5. Struggle","sub":"20-30 min, honestly","col":1,"row":1,"hl":true},
 {"id":"f","label":"6. One hint","sub":"only if stuck","col":0,"row":1},
 {"id":"g","label":"7. Rewrite from scratch","sub":"solution closed","col":0,"row":2},
 {"id":"h","label":"8. Error log","sub":"one line: what I missed","col":1,"row":2}],
 "edges":[{"from":"a","to":"b"},{"from":"b","to":"c"},{"from":"c","to":"d"},{"from":"d","to":"e"},{"from":"e","to":"f","label":"stuck","style":"dashed"},{"from":"f","to":"g"},{"from":"g","to":"h"}],
 "caption":"The struggle step is where the learning happens; hints and solutions only help after it."}
```

1. **Read and restate.** Inputs, outputs, constraints. Constraints tell you the target complexity (n ≤ 10⁵ → you need about O(n log n)).
2. **Examples by hand.** Work a small case on paper. Find an edge case.
3. **Brute force first.** Say it, state its complexity. It is your safety net and often reveals the repeated work to optimise.
4. **Pattern hunt.** Ask: what does the problem shape remind me of? (Contiguous subarray → sliding window or prefix sums; sorted → two pointers or binary search; "all combinations" → backtracking.)
5. **Struggle 20–30 minutes.** Productive struggle is where the learning happens.
6. **If stuck, take one hint**, not the full solution. NeetCode's video up to the key insight, then pause.
7. **After reading a solution**, close it and write the code from scratch. Then rate the problem **Shaky**.
8. **Error log:** one line on what you missed: "didn't see that the window can shrink", "forgot the visited set".

## Constraints tell you the algorithm

A typical judge runs roughly 10⁸ simple operations per second, so the input size bounds the complexity you can afford:

| Largest n | Affordable complexity | Typical techniques |
|---|---|---|
| ≤ 10–12 | O(n!) or O(n · 2ⁿ) | permutations, backtracking |
| ≤ 20–25 | O(2ⁿ) | subsets, bitmask DP |
| ≤ 500 | O(n³) | interval DP, Floyd–Warshall |
| ≤ 5,000 | O(n²) | 2-D DP, all pairs |
| ≤ 10⁵–10⁶ | O(n log n) or O(n) | sorting, heaps, two pointers, sliding window |
| ≥ 10⁹ (value range) | O(log n) | binary search on the answer, maths |

> [!KEY] Name the pattern in one sentence
> For every problem you solve, say: *"This is X pattern because Y, and the key insight is Z."* If you cannot say it, you have solved one problem; if you can, you have learned a tool for fifty.

## Re-solving is the multiplier

Problems you rated Shaky come back after 1, 3, 7 days. Re-solve **from a blank editor**. If it flows, rate higher and it goes further out. This is spaced retrieval applied to problem solving.

> [!ANALOGY] Learning chess openings
> Reading a grandmaster's game is entertaining; replaying it from memory a few days later is what makes the moves yours. Re-solving is replaying the game.

## Quality over count

Fifty problems understood, re-solved, and explained beat two hundred skimmed. For each problem you should be able to say in one sentence: *"This is X pattern because Y, and the key insight is Z."*

> [!PITFALL] Grinding by count
> Solving 10 new problems a night and never revisiting them builds familiarity, not skill. If your re-solve queue is growing, do re-solves before new problems.

## Mock conditions

Once a week, solve two problems timed (40 minutes each), talking out loud, without running code until you've traced it by hand. Interviews reward communication as much as correctness.

> [!INTERVIEW] What the interviewer hears
> Narrate the routine: restate the problem, give an example, state the brute force and its cost, then say "the constraint n ≤ 10⁵ suggests O(n log n), and the contiguous-subarray shape suggests a sliding window". Even before you code, that earns most of the problem-solving signal.

> [!DEF] Loop invariant
> A statement about the program's variables that is true before a loop starts and stays true after every iteration; it captures why the algorithm is correct.
> *Example:* in binary search, "if the target exists, it lies between `lo` and `hi`."

> [!DEEP] Why patterns transfer (and when they don't)
> Research on expertise (e.g. Chase and Simon's chess studies, 1973, and the physics study by Chi, Feltovich and Glaser, 1981) shows experts classify problems by **deep structure** (the principle that solves them) while novices classify by surface features (the story: "it's about trains"). Interleaved practice plus the one-sentence summary forces deep-structure labelling. Transfer fails when you memorise a solution's code without its invariant (what stays true each loop iteration); write the invariant in your error log entry and re-solves become derivations instead of recall.

> [!REMEMBER]
> - Constraints first: they tell you the target complexity.
> - Struggle 20–30 minutes, then one hint; after a solution, rewrite from scratch.
> - Re-solve Shaky problems from a blank editor after 1, 3 and 7 days.

### Check yourself
- What should you do right after reading a solution you couldn't find? :: Close it, rewrite the code from scratch, rate the problem Shaky, and add one line to the error log.
- How long should you struggle before taking a hint? :: About 20–30 minutes of genuine effort, then take one hint, not the full solution.
- What one-sentence summary should you be able to give for each solved problem? :: "This is pattern X because Y, and the key insight is Z."

### Flashcards
- DSA practice: first thing to extract from a problem? :: The constraints, because they imply the target time complexity.
- DSA practice: why state brute force first? :: It's a safety net, shows understanding, and exposes the repeated work to optimise.
- DSA practice: what is the error log for? :: Recording the specific insight you missed, so re-solves and revision target your actual weaknesses.
- DSA practice: what makes re-solving effective? :: It is spaced retrieval: re-deriving the solution from a blank editor days later.
- DSA practice: n ≤ 20 suggests which complexity? :: About O(2ⁿ): subsets, bitmask DP or backtracking.
- DSA practice: n up to about 10⁵ suggests which complexity? :: O(n log n) or better: sorting, heaps, two pointers, sliding window, binary search.

# How to learn system design
<!-- mins: 6 | tags: method, system-design -->

> [!TLDR]
> System design interviews grade **reasoning about trade-offs under ambiguity**, not memorised architectures. Learn each building block by what it solves, what it costs and when not to use it; practise case studies by attempting them on a timer *before* reading the reference; and say every decision as "choice, because, cost".

> [!DEF] System design interview
> An open-ended interview, usually 45 to 60 minutes, in which you design a large software system (such as a chat app or URL shortener) from vague requirements, and are graded on how you clarify needs, choose components and justify trade-offs.

> [!DEF] Trade-off
> A design choice in which gaining one property means giving up some of another, so the right option depends on which requirement matters most.
> *Example:* caching makes reads faster but means some users may briefly see stale data.

> [!DEF] Capacity estimation
> Quick, rough arithmetic (often called back-of-the-envelope maths) to size a system: requests per second, storage per year, bandwidth, so component choices fit the real scale.
> *Example:* 10 million daily users × 10 requests each ÷ 86,400 seconds ≈ 1,200 requests per second on average.

System design interviews don't test whether you've memorised Twitter's architecture. They test whether you can **reason about trade-offs** under ambiguity and communicate a clear design.

## Build the vocabulary first

Fundamentals (caching, sharding, queues, consistency) are the building blocks. Learn each by asking three questions: *what problem does it solve, what does it cost, when would I not use it?* Every fundamentals lesson is structured around these.

> [!ANALOGY] Ingredients before recipes
> Case studies are recipes; fundamentals are ingredients. A cook who knows what salt, acid and heat do can improvise any dish. Someone who memorised ten recipes is stuck on the eleventh.

## Case studies: draw first, read second

For each case study (weekends):

1. Set a 35-minute timer. On paper or excalidraw.com, do requirements → estimates → API → data model → diagram → two deep dives. Say it out loud.
2. Then read the case study lesson and compare. What did you miss? Which trade-off did you not consider?
3. Note the delta in Explain it back.

Comparing your attempt with a reference is far more effective than reading the reference cold.

```diagram
{"type":"timeline","title":"Spending a 45-minute design interview","width":420,"lanes":["Interview"],"unit":"minutes","max":45,"tick":5,"spans":[
 {"lane":"Interview","start":0,"end":5,"label":"Reqs"},
 {"lane":"Interview","start":5,"end":9,"label":"Est."},
 {"lane":"Interview","start":9,"end":16,"label":"API + data"},
 {"lane":"Interview","start":16,"end":26,"label":"High-level"},
 {"lane":"Interview","start":26,"end":40,"label":"Deep dives","hl":true},
 {"lane":"Interview","start":40,"end":45,"label":"Wrap"}],
 "caption":"Requirements, estimates, API and data model, high-level diagram, then most of the time on one or two deep dives; leave a few minutes for bottlenecks and wrap-up."}
```

## The trade-off habit

> [!DEF] Eventual consistency
> A guarantee in a replicated data store that, once writes stop, all copies will converge to the same value, though reads made in the meantime may return slightly out-of-date data.

> [!DEF] Idempotent operation
> An operation that has the same effect whether it is performed once or several times, so a retried or duplicated request does no extra harm.
> *Example:* "set order 42 to paid" is idempotent; "add ₹100 to the balance" is not.

Every decision you say out loud should come with its cost: "I'll use Cassandra for the message store **because** writes dominate and we can accept eventual consistency; **the cost is** no cross-partition transactions, which we don't need here."

```diagram
{"type":"compare","title":"Same decision, two answers","cols":[
 {"title":"Weak","points":["\"I'll use Kafka.\"","No requirement named","No cost mentioned","Sounds like a buzzword"],"verdict":"No signal"},
 {"title":"Strong","points":["\"I'll put a queue between upload and transcoding\"","because uploads spike and transcoding is slow","cost: extra component, at-least-once delivery, so jobs must be idempotent"],"verdict":"Choice + because + cost","hl":true}]}
```

> [!KEY] Choice, because, cost
> A design decision without a requirement behind it and a cost in front of it gives the interviewer nothing to grade. Three clauses, every time.

> [!PITFALL] Jumping to boxes
> Drawing load balancers in minute two, before agreeing what the system must do and at what scale, is the most common way to fail. Requirements and rough numbers decide every later choice.

## Level expectations

> [!DEF] SDE level (SDE-1, SDE-2)
> The seniority bands many tech companies use for software development engineers: SDE-1 is entry level (roughly 0 to 2 years), SDE-2 is mid level (roughly 2 to 5 years) and expected to own features with little guidance. Interview bars rise with the level.

For SDE-1/SDE-2, interviewers want a working end-to-end design, sensible component choices, basic capacity estimation, and depth on one or two areas when prompted. You don't need to design a consensus algorithm, but you should know when you'd need one.

> [!INTERVIEW] Drive, then follow
> Lead the structure (requirements, estimates, API, design) so the interviewer never has to pull you along, but when they steer ("what if this region goes down?"), follow immediately. They are pointing at the deep dive they want to grade.

> [!REMEMBER]
> - For every building block: what it solves, what it costs, when not to use it.
> - Attempt case studies on a timer first, then compare with the reference.
> - State decisions as choice + because + cost.

### Check yourself
- What three questions should you ask about every system design building block? :: What problem does it solve, what does it cost, and when would I not use it?
- Why attempt a case study before reading the reference design? :: Comparing your own attempt with the reference shows exactly what you missed and builds design skill, not recall of diagrams.
- Where should most of a 45-minute design interview go? :: Deep dives on one or two components (about a third of the time), after quick requirements, estimates, API/data model and a high-level diagram.

### Flashcards
- System design study: the case-study routine? :: 35-minute timed attempt out loud → read the reference → note the differences.
- System design study: how to state a decision? :: Choice + because (requirement it serves) + the cost you accept.
- System design: what do SDE-1/2 interviews expect? :: A working end-to-end design, sensible components, basic estimates, and depth on one or two areas when asked.

# How to learn ML and GenAI from zero while working
<!-- mins: 7 | tags: method, ml -->

> [!TLDR]
> Learn ML **code-first with just-in-time maths**: Python → maths → classic ML → deep learning → LLMs → the frontier, typing every snippet and annotating tensor shapes. Build one small project per phase, and learn to review AI-written ML code for the classic bugs (leakage, wrong eval mode, shape errors).

> [!DEF] Just-in-time learning
> Learning a piece of theory at the moment a concrete task needs it, rather than studying all the theory up front; the task supplies the context that makes it stick.
> *Example:* learning the chain rule while writing backpropagation code.

> [!DEF] Tensor
> A multi-dimensional array of numbers of one type, the basic data object in PyTorch and other deep-learning libraries; its shape lists the size of each dimension.
> *Example:* a batch of 32 colour images of 224×224 pixels is a tensor of shape (32, 3, 224, 224).

> [!DEF] Data leakage
> When information that will not be available at prediction time, usually from the evaluation data, slips into training or preprocessing, making scores look better than real-world performance will be.
> *Example:* fitting a feature scaler on the whole dataset before splitting it into training and test sets.

> [!DEF] Large language model (LLM)
> A neural network with billions of learned numbers (parameters), trained on huge amounts of text to predict the next word-piece, which can then answer questions, write code and follow instructions.
> *Example:* GPT-4, Claude and Llama are LLMs.

You want to read, write, and judge ML code, not only use APIs. The fastest path for an engineer is **code-first with just-in-time math**.

## The order and why

```diagram
{"type":"stack","title":"The ML and GenAI ladder","layers":[
 {"label":"6. The frontier","sub":"reasoning, agents"},
 {"label":"5. GenAI and LLMs","sub":"attention, GPT, RAG","hl":true},
 {"label":"4. Deep learning","sub":"backprop, PyTorch, micrograd"},
 {"label":"3. Classic ML","sub":"data, model, loss, optimiser"},
 {"label":"2. Math for ML","sub":"vectors, chain rule, probability"},
 {"label":"1. Python for ML","sub":"NumPy shapes"}],
 "side":[{"label":"Phase 3: deep","from":0,"to":2},{"label":"Phases 1-2: credible","from":3,"to":5}]}
```

1. **Python for ML**: you know C++; Python is quick. NumPy's shape thinking is the real new skill.
2. **Math for ML**: only what you need: vectors, matrices, derivatives, the chain rule, probability. Intuition over proofs.
3. **Classic ML**: the universal recipe (data → model → loss → optimiser → evaluation) is easiest to see with linear and logistic regression.
4. **Deep learning**: backprop, PyTorch, training loops. Build micrograd by hand.
5. **GenAI and LLMs**: attention, transformers, pretraining, fine-tuning, RAG, agents. Build a GPT.
6. **The frontier**: reasoning models, agents, efficiency, and how to keep up.

Roadmap phases 1–2 (Python, maths, classic ML plus a GenAI primer) get you to "can talk about ML and GenAI credibly in interviews". Phase 3 (deep learning onward, building micrograd and a GPT) makes you genuinely deep.

> [!KEY] Just-in-time maths
> Learn each piece of maths at the moment it explains code you are running: the chain rule when you write backprop, softmax when you build attention. Maths with a purpose sticks; maths in the abstract fades before you use it.

## Rules that make it stick

- **Type the code, never paste.** Run every "Try it" snippet in Google Colab (free GPU, nothing to install).
- **Track tensor shapes** on every line when reading model code. Write them as comments. Shape errors are the number-one source of confusion.
- **Build, don't just watch.** For each Karpathy video, pause, predict, code along. Then rebuild a piece from memory the next day.
- **One project per phase**, from the milestones in your timetable. A small thing you built and can explain beats any certificate.

> [!ANALOGY] Learning to drive, not reading the manual
> You learn to drive by driving with an instructor beside you, looking up the rule when a situation needs it. Reading the whole Highway Code first would delay driving by months and you would forget most of it.

## Reading AI-generated code

When an assistant writes ML code for you, read it like a reviewer: Where is the data split? Where is the loss? Is `model.eval()` and `torch.no_grad()` used during evaluation? Are shapes what you expect? Is there data leakage? The lessons end with exactly these checks.

## In code: the evaluation loop a reviewer expects

> [!DEF] Dropout
> A training technique for neural networks that randomly switches off a fraction of units on each training step so the network cannot rely on any single one; it must be turned off (with `model.eval()`) when evaluating.

```python
import torch

@torch.no_grad()                      # no autograd graph: saves memory, and eval must not train
def evaluate(model, loader, loss_fn):
    model.eval()                      # dropout off, batch-norm uses running stats
    total, correct, n = 0.0, 0, 0
    for x, y in loader:               # x: (B, C, H, W), y: (B,)
        logits = model(x)             # (B, num_classes)
        total += loss_fn(logits, y).item() * y.size(0)   # loss_fn averages over the batch; undo it
        correct += (logits.argmax(dim=1) == y).sum().item()
        n += y.size(0)
    model.train()                     # restore training mode for the caller
    return total / n, correct / n     # mean loss, accuracy
```

> [!PITFALL] The three silent bugs
> Forgetting `model.eval()` (dropout still active, so validation scores are noisy and pessimistic), fitting a scaler or vocabulary on the full dataset before splitting (leakage, so scores are optimistic), and a mis-shaped target that broadcasts instead of erroring. None of these crash; all of them lie.

> [!INTERVIEW] "Walk me through how you'd review this training script"
> Go in order: data split and leakage, model and loss match the task, optimiser and learning rate, train loop (zero_grad, backward, step), eval mode and no_grad, metrics on the right split, shapes at each step. A structured checklist beats spotting one bug at random.

> [!REMEMBER]
> - Code first; learn each piece of maths when it explains running code.
> - Type every snippet and annotate tensor shapes.
> - Review ML code for split/leakage, eval mode + no_grad, and shapes.

### Check yourself
- Why learn the math "just in time"? :: You learn it when it explains code you're running, so it has context and sticks; you avoid months of theory before building anything.
- What is the most useful habit when reading model code? :: Annotating tensor shapes line by line.
- Name three things to check when reviewing AI-generated training code. :: Train/val/test split and leakage; the loss and optimiser; eval mode and no_grad during evaluation; tensor shapes.

### Flashcards
- ML roadmap: the six stages in order? :: Python → math → classic ML → deep learning → GenAI/LLMs → frontier.
- ML practice: why type code instead of pasting? :: Typing forces you to process every line; pasting skips the learning.
- ML practice: where to run code for free with a GPU? :: Google Colab.

# Energy, sleep and a 2am schedule
<!-- mins: 5 | tags: method, wellbeing -->

> [!TLDR]
> With a full-time job, the limit is **energy, not hours**. Put the hardest work (DSA) first, work in 50/10 blocks, stop screens at 01:15, and keep the same sleep schedule every day, because sleep is when the night's learning is consolidated. Missed a day? Ten minutes of cards and carry on.

> [!DEF] Energy management
> Planning work around when your attention and willpower are highest, rather than only around how many hours are free, so the most demanding tasks get your freshest time.

> [!DEF] Focus block
> A fixed stretch of single-task work with distractions removed, followed by a short real break; this app uses 50 minutes on and 10 minutes off, a longer cousin of the 25/5 Pomodoro technique.

> [!DEF] Weekly review
> A short, scheduled look back at the past week: what worked, what was skipped and why, and what to change, so the plan adapts instead of being abandoned.

You're working full-time, prepping for interviews, learning ML, and running side projects. The constraint is not time; it's energy. Manage it like a resource.

## Structure the night

- **Hardest work first.** DSA starts at 21:00 when you're freshest after dinner. ML reading and recap go later.
- **Work in 50/10 blocks.** 50 minutes focused, 10 minutes away from screens. Phone in another room during DSA.
- **Hard stop at 01:15.** Write the recap, close the laptop. Screens until 2am wreck sleep quality.

```diagram
{"type":"timeline","title":"One weeknight (0 = 21:00)","lanes":["Focus","Rest"],"unit":"hours after 21:00","max":5,"tick":1,"spans":[
 {"lane":"Focus","start":0,"end":0.83,"label":"DSA","hl":true},
 {"lane":"Rest","start":0.83,"end":1,"kind":"idle"},
 {"lane":"Focus","start":1,"end":1.83,"label":"Sys design"},
 {"lane":"Rest","start":1.83,"end":2,"kind":"idle"},
 {"lane":"Focus","start":2,"end":2.83,"label":"ML"},
 {"lane":"Rest","start":2.83,"end":3,"kind":"idle"},
 {"lane":"Focus","start":3,"end":3.83,"label":"Reading"},
 {"lane":"Rest","start":3.83,"end":4,"kind":"idle"},
 {"lane":"Focus","start":4,"end":4.25,"label":"Recap"},
 {"lane":"Rest","start":4.25,"end":5,"label":"wind down","kind":"idle"}],
 "markers":[{"at":4.25,"label":"01:15"},{"at":5,"label":"02:00"}],
 "caption":"Hardest work while you are freshest, ten-minute breaks away from screens, screens off at 01:15, asleep around 02:00."}
```

> [!KEY] Energy is the budget
> One focused 50-minute block on DSA at 21:00 is worth more than two distracted blocks at midnight. Schedule by energy: demanding work early, light review late.

## Protect the sleep

- Same bedtime and wake time daily (weekends too, within an hour). Consistency matters more than the exact hour.
- No caffeine after about 4pm.
- Sleep is when today's learning consolidates. A short night erases part of the night's work.

> [!ANALOGY] Saving your work
> Studying writes to a buffer; sleep is the save. Skip the save and part of tonight's work is lost, however hard you worked.

## The weekly review (Sunday)

30 minutes: What went well? What did I skip and why? Re-solve three problems from the error log. Adjust next week. This single habit separates plans that survive from plans that die in week two.

## When life happens

> [!DEF] Burnout
> A state of chronic exhaustion, cynicism and falling effectiveness caused by prolonged overload without enough recovery; once it sets in, output drops far more than the extra hours added.

Missed a day? Do 10 minutes of cards and move on. The plan reflows. Never try to "catch up" by doubling the next day; that's how burnout starts.

> [!PITFALL] The catch-up spiral
> Doubling up after a missed day makes the next day exhausting, which makes the following day more likely to be missed. Ten minutes of cards keeps the streak of *contact* alive, and the plan handles the rest.

> [!INTERVIEW] Interview-day energy
> Schedule interviews for your best hours where you can, sleep normally the night before (no all-night cramming), and eat beforehand. A rested brain retrieves patterns you already know; a tired one cannot, however much you studied.

> [!REMEMBER]
> - Hardest work first; 50/10 blocks; phone out of the room.
> - Same sleep schedule every day; screens off by 01:15.
> - After a missed day: 10 minutes of cards, never double up.

### Check yourself
- Why does DSA come first in the night? :: It's the most demanding work, so it gets your freshest attention.
- What should you do after missing a day? :: Do 10 minutes of cards and continue; don't double up the next day. The plan reflows.
- Why does a consistent sleep schedule matter for studying? :: Sleep consolidates the day's learning; consistency protects sleep quality more than the exact bedtime does.

### Flashcards
- Energy: the focus block length? :: 50 minutes on, 10 off, phone in another room.
- Energy: the weekly review contents? :: What worked, what was skipped and why, re-solve 3 from the error log, adjust next week.
- Energy: rule after a missed day? :: 10 minutes of cards, no doubling up; the plan reflows.

# The roadmap: why this order
<!-- mins: 6 | tags: method, roadmap -->

> [!TLDR]
> Three phases from 9 December: **rebuild the base** (core DSA patterns, design fundamentals, CS, Python and maths), a short break, an **interview sprint** to the 17 January readiness checkpoint, then **go deep on AI** while DSA and design drop to maintenance. DSA runs every day because pattern recognition decays fastest and takes longest to build.

> [!DEF] Mock interview
> A practice interview run under real conditions: timed, spoken aloud, often with another person playing the interviewer, and followed by feedback.

> [!DEF] Interview loop
> The final round of a hiring process: a set of back-to-back interviews, typically four to six, covering coding, system design and behavioural questions, held on one day or across a few days.

> [!DEF] Maintenance practice
> A low, steady dose of practice that keeps an already-built skill from decaying, such as a few re-solves and one mixed problem a day, while most study time goes elsewhere.

```diagram
{"type":"timeline","title":"The roadmap (0 = 9 Dec)","width":420,"lanes":["DSA","Sys design","CS (phone)","ML / AI","Behavioral"],"unit":"days from 9 Dec","max":64,"tick":7,"spans":[
 {"lane":"DSA","start":0,"end":14,"label":"Core patterns"},
 {"lane":"DSA","start":14,"end":22,"label":"Away","kind":"idle"},
 {"lane":"DSA","start":22,"end":40,"label":"Graphs, DP, mocks"},
 {"lane":"DSA","start":40,"end":64,"label":"Maintenance","kind":"bubble"},
 {"lane":"Sys design","start":0,"end":14,"label":"Fundamentals"},
 {"lane":"Sys design","start":22,"end":40,"label":"Case studies"},
 {"lane":"Sys design","start":40,"end":64,"label":"Maintenance","kind":"bubble"},
 {"lane":"CS (phone)","start":0,"end":14,"label":"OS, DBMS, nets"},
 {"lane":"CS (phone)","start":22,"end":40,"label":"Queue continues"},
 {"lane":"ML / AI","start":0,"end":14,"label":"Python + maths"},
 {"lane":"ML / AI","start":22,"end":40,"label":"Classic ML + GenAI"},
 {"lane":"ML / AI","start":40,"end":64,"label":"DL, GPT, RAG, agents","hl":true},
 {"lane":"Behavioral","start":22,"end":40,"label":"Story bank"}],
 "markers":[{"at":39,"label":"17 Jan check"}],
 "caption":"Phase 1 (9-22 Dec), break (23-30 Dec), phase 2 (31 Dec-17 Jan), phase 3 (18 Jan-10 Feb and beyond); the AI block grows as interview prep moves to maintenance."}
```

## Phase 1 · Rebuild the base (9–22 Dec)

DSA from scratch, pattern by pattern: hashing, two pointers, sliding window, prefix sums, binary search, linked lists, stacks, trees, heaps, intervals. System design fundamentals on weeknights, first case studies on weekends. CS fundamentals (OS → DBMS → networks → OOP/LLD → C++) on the phone daily. Python and math for ML at night.

## Break · 23–30 Dec

Away. If you want, 10 minutes of cards. Nothing else.

## Phase 2 · Interview sprint (31 Dec – 17 Jan)

The heavier DSA patterns: backtracking, graphs, topological sort, union-find, shortest paths, greedy, the four DP families, tries, design problems. Two timed mocks and a full mock loop. More case studies. Behavioral story bank. Classic ML plus a GenAI primer so you can talk about LLMs in any interview.

**17 Jan: readiness checkpoint.** "Interview-ready" means: you can solve most mediums in about 30 minutes while explaining your thinking, design a standard system end-to-end in 45 minutes with trade-offs, answer core CS questions, and tell 6 polished STAR stories.

> [!KEY] A concrete definition of "ready"
> "Ready" is not a feeling; it is four tests you can run: mediums in about 30 minutes out loud, a 45-minute end-to-end design, core CS answers, and 6 polished stories. Run them on 17 January and let the results, not nerves, decide.

## Phase 3 · Go deep on AI (18 Jan – 10 Feb, then continuing)

DSA and system design drop to maintenance (re-solves, mixed problems, one case study twice a week). The big block becomes deep learning, building micrograd and a GPT, RAG, agents and the frontier. After 10 Feb, Today keeps generating days from the queues.

## Why DSA every day?

Pattern recognition decays fast without use, and it has the longest lead time. System design and CS fundamentals build on vocabulary, which spaced flashcards keep alive cheaply.

> [!ANALOGY] Training for a race
> Runners train daily on the skill that takes longest to build (aerobic base) and add speed work close to race day. DSA is your aerobic base; mocks are the speed work; AI depth is the long-term sport you are switching into.

> [!PITFALL] Starting with the fun part
> Jumping to LLM projects before the interview base is solid feels productive but leaves you unable to pass the rounds that gate the AI roles. The order is deliberate: get through the door first, then go deep.

> [!INTERVIEW] "How have you been preparing?"
> A structured answer impresses: "Pattern-by-pattern DSA with spaced re-solves, system design fundamentals then timed case studies, and in parallel I've been building up from ML basics to LLMs and agents." It shows the same planning skill they want on the job.

> [!REMEMBER]
> - Phase 1 base (9–22 Dec) → break → phase 2 sprint to the 17 Jan checkpoint → phase 3 AI depth.
> - "Ready" = mediums in ~30 min, 45-min design, core CS, 6 STAR stories.
> - DSA every day: it decays fastest and takes longest to build.

### Check yourself
- What does "interview-ready" mean concretely by 17 January? :: Most mediums in about 30 minutes while explaining; a standard system design end-to-end in 45 minutes; core CS answers; 6 polished STAR stories.
- What changes in phase 3? :: DSA and system design go to maintenance; most time moves to deep learning, LLMs, and building projects.
- Why does DSA run every day while system design is spread out? :: Pattern recognition decays fastest and has the longest lead time; design and CS vocabulary is kept alive cheaply by spaced flashcards.

### Flashcards
- Roadmap: phase 1 dates and focus? :: 9–22 Dec: core DSA patterns, SD fundamentals, CS on phone, Python + math.
- Roadmap: phase 2 dates and focus? :: 31 Dec – 17 Jan: graphs, DP, mocks, case studies, behavioral, classic ML + GenAI primer.
- Roadmap: phase 3 focus? :: Deep learning, LLMs from scratch, frontier AI; DSA/SD maintenance.
