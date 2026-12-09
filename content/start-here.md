# How this app works
<!-- mins: 5 | tags: method -->

NIGHTSHIFT is one place for four things: **the timetable** (what to do tonight), **the lessons** (what to learn), **the review deck** (so you don't forget it), and **your progress** (so you can see it working).

## The daily loop

1. **Morning, phone, 10–15 min:** open Review and clear the cards that are due. This is the highest-value 15 minutes of your day.
2. **Commute / lunch, phone:** Today shows three CS lessons under "On your phone". Read one, answer its "Check yourself" questions out loud in your head, mark it learned.
3. **Night, laptop:** Today lists tonight's blocks as rows. Each row is a block of time (DSA, system design, ML…). Work through the tiles left to right.
4. **01:00, recap:** write three things you learned today *from memory* in the recap tile, then check them against the lessons.

## What the tiles mean

- **Lesson tiles** open a lesson. When you finish, rate it **Shaky / Okay / Solid**. Its flashcards join your deck.
- **Problem tiles** link to LeetCode. When you solve one, rate how it felt. *Shaky* problems come back to be re-solved in 1, 3 and 7 days. Use **Add to error log** to note what tripped you up.
- **Task tiles** (side project, recap, weekly review, milestones) are simple done/not-done.

## Falling behind is built in

You will miss days. The plan expects it.

- Lesson blocks pull **the next unread lessons** from a queue. If you skip a night, nothing is lost: tomorrow shows the same lessons, and the whole timetable re-projects forward.
- DSA problems and milestones you didn't finish appear in **Carried over** on Today until you do them.
- **23–30 December** is marked Away: no plan, no streak penalty.

## Interview mode

When an interview is scheduled, open **Settings → Interview mode** and enter the company and date. Today switches to a countdown checklist for that interview; the regular plan pauses underneath. Clear the date afterwards and the plan resumes where you left off.

## Sync

Your progress is stored on the device. To use the same progress on laptop and phone, connect a GitHub token in **Settings → Sync** on both devices. Progress is merged record by record, so studying offline on both is fine.

### Check yourself
- What should you do in the first 15 minutes of the day, and why? :: Clear the due flashcards on your phone: spaced retrieval is the highest-value, lowest-effort study you can do.
- What happens to lessons you didn't get to yesterday? :: Nothing is lost: lesson blocks always pull the next unread lessons, so the timetable re-projects forward.
- When should you rate a problem "Shaky"? :: When you needed hints or the solution, or couldn't explain why it works. It then returns for re-solving in 1, 3, then 7 days.

### Flashcards
- NIGHTSHIFT: what are the four parts of the daily loop? :: Morning cards (phone) → commute CS lessons (phone) → night blocks (laptop) → 01:00 recap from memory.
- NIGHTSHIFT: where do unfinished DSA problems go? :: Into "Carried over" on Today until solved.
- NIGHTSHIFT: what does Interview mode do? :: Replaces Today with a countdown checklist for that interview and pauses the regular plan.

# The science of learning that sticks
<!-- mins: 8 | tags: method, learning-science -->

You asked for understanding that lasts, not cramming. Here is what decades of cognitive-science research say actually works. Every feature in this app maps to one of these.

## 1. The forgetting curve

Ebbinghaus (1885) measured that we forget most of what we learn within days, fast at first and then slowly. Re-reading barely changes this. **Retrieving** the memory, at the moment it is starting to fade, flattens the curve each time.

## 2. Retrieval practice (the testing effect)

Pulling information *out* of your head strengthens it far more than putting it *in* again. In studies, students who read once and then tested themselves remembered much more a week later than students who re-read four times, even though the re-readers *felt* more confident.

**In the app:** every lesson ends with "Check yourself". Answer before revealing. Flashcards ask, they don't tell.

## 3. Spacing

The same amount of practice spread over days beats the same amount massed in one session. Each review should happen just before you'd forget.

**In the app:** the Review deck uses a spaced-repetition algorithm (SM-2 family). Grade honestly: *Again* if you couldn't recall it, *Hard* if it was a struggle, *Good* if it came, *Easy* if it was instant. Intervals grow: 1 day, 3 days, about a week, a few weeks, months.

## 4. Interleaving

Mixing different types of problems (graphs, DP, sliding window) in one session feels harder than doing ten of the same kind, but it trains the skill that interviews test: **recognising which approach a new problem needs**.

**In the app:** review sessions mix all tracks; re-solve problems come back mixed; the DSA "pattern recognition drill" lesson trains discrimination directly.

## 5. Elaboration and the Feynman technique

Explaining *why* and *how* things connect builds a web of memory hooks. Richard Feynman's method: explain the idea in plain words to an imaginary beginner; where you get stuck or reach for jargon is exactly what you don't understand yet.

**In the app:** every lesson has an "Explain it back" box. Use it, especially for lessons you rated Shaky.

## 6. Concrete examples and dual coding

Abstract ideas stick when tied to specific examples and pictures. Lessons use worked examples, traces, and ASCII diagrams. When you study system design, **draw** the design before reading it.

## 7. Desirable difficulty

Things that make learning feel harder in the moment (retrieval, spacing, interleaving, struggling with a problem before seeing the solution) are what make it last. If studying feels smooth and easy, you are probably not learning much. Feeling of fluency is not knowledge.

## 8. Sleep consolidates memory

Memory is consolidated during sleep, especially deep sleep and REM. Cutting sleep to study more is a bad trade. Your 2am bedtime is fine; keep it **consistent** and protect 7+ hours.

## Anti-patterns to drop

- Re-reading and highlighting: feels productive, does little.
- Watching solution videos before trying: you learn to follow, not to produce.
- Marathon sessions on one topic the night before.
- Collecting resources instead of using one.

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
<!-- mins: 4 | tags: method -->

A 7-minute lesson can be worth 7 minutes or worth nothing. The difference is how you read it.

## Before: 10 seconds of priming

Read the title and the "Check yourself" questions at the bottom **first**. Now you know what to look for. Pre-questions measurably improve what you remember, even if you can't answer them yet.

## During: read for the "why"

Every lesson starts with the problem the idea solves. Hold onto that: if you know *why* something exists, you can reconstruct the *what* in an interview even when the details fade.

When you hit a worked example, predict the next step before reading it.

## After: retrieve, then rate

1. Answer each **Check yourself** question out loud (or whisper it on the metro). Then reveal.
2. If you got fewer than most right, skim the relevant section once, then try again.
3. Optional but powerful: 3–4 sentences in **Explain it back**.
4. Rate the lesson honestly. **Shaky** is not failure; it's a note to yourself.

## On the phone

Phone lessons are for CS fundamentals because they are explanation-heavy and code-light. Do one lesson per sitting rather than skimming three. Depth beats coverage.

### Check yourself
- Why read the Check yourself questions before the lesson? :: Pre-questions prime attention to what matters and improve retention even when you can't answer them yet.
- What is the one thing to hold on to in every lesson? :: The problem the idea solves (the "why"), because it lets you reconstruct details later.

### Flashcards
- Study a lesson: the three phases? :: Prime (read the questions first) → read for the why, predict worked steps → retrieve, then rate honestly.
- Study a lesson: what to do if you miss most recall questions? :: Skim the relevant section once, then retry the questions from memory.

# How to practise DSA so it transfers to new problems
<!-- mins: 7 | tags: method, dsa -->

The goal is not to have seen every problem. It is to look at an unseen problem and know which tools apply. That skill comes from **patterns + deliberate practice + spaced re-solving**.

## The per-problem routine

1. **Read and restate.** Inputs, outputs, constraints. Constraints tell you the target complexity (n ≤ 10⁵ → you need about O(n log n)).
2. **Examples by hand.** Work a small case on paper. Find an edge case.
3. **Brute force first.** Say it, state its complexity. It is your safety net and often reveals the repeated work to optimise.
4. **Pattern hunt.** Ask: what does the problem shape remind me of? (Contiguous subarray → sliding window or prefix sums; sorted → two pointers or binary search; "all combinations" → backtracking.)
5. **Struggle 20–30 minutes.** Productive struggle is where the learning happens.
6. **If stuck, take one hint**, not the full solution. NeetCode's video up to the key insight, then pause.
7. **After reading a solution**, close it and write the code from scratch. Then rate the problem **Shaky**.
8. **Error log:** one line on what you missed: "didn't see that the window can shrink", "forgot the visited set".

## Re-solving is the multiplier

Problems you rated Shaky come back after 1, 3, 7 days. Re-solve **from a blank editor**. If it flows, rate higher and it goes further out. This is spaced retrieval applied to problem solving.

## Quality over count

Fifty problems understood, re-solved, and explained beat two hundred skimmed. For each problem you should be able to say in one sentence: *"This is X pattern because Y, and the key insight is Z."*

## Mock conditions

Once a week, solve two problems timed (40 minutes each), talking out loud, without running code until you've traced it by hand. Interviews reward communication as much as correctness.

### Check yourself
- What should you do right after reading a solution you couldn't find? :: Close it, rewrite the code from scratch, rate the problem Shaky, and add one line to the error log.
- How long should you struggle before taking a hint? :: About 20–30 minutes of genuine effort, then take one hint, not the full solution.
- What one-sentence summary should you be able to give for each solved problem? :: "This is pattern X because Y, and the key insight is Z."

### Flashcards
- DSA practice: first thing to extract from a problem? :: The constraints, because they imply the target time complexity.
- DSA practice: why state brute force first? :: It's a safety net, shows understanding, and exposes the repeated work to optimise.
- DSA practice: what is the error log for? :: Recording the specific insight you missed, so re-solves and revision target your actual weaknesses.
- DSA practice: what makes re-solving effective? :: It is spaced retrieval: re-deriving the solution from a blank editor days later.

# How to learn system design
<!-- mins: 5 | tags: method, system-design -->

System design interviews don't test whether you've memorised Twitter's architecture. They test whether you can **reason about trade-offs** under ambiguity and communicate a clear design.

## Build the vocabulary first

Fundamentals (caching, sharding, queues, consistency) are the building blocks. Learn each by asking three questions: *what problem does it solve, what does it cost, when would I not use it?* Every fundamentals lesson is structured around these.

## Case studies: draw first, read second

For each case study (weekends):

1. Set a 35-minute timer. On paper or excalidraw.com, do requirements → estimates → API → data model → diagram → two deep dives. Say it out loud.
2. Then read the case study lesson and compare. What did you miss? Which trade-off did you not consider?
3. Note the delta in Explain it back.

Comparing your attempt with a reference is far more effective than reading the reference cold.

## The trade-off habit

Every decision you say out loud should come with its cost: "I'll use Cassandra for the message store **because** writes dominate and we can accept eventual consistency; **the cost is** no cross-partition transactions, which we don't need here."

## Level expectations

For SDE-1/SDE-2, interviewers want a working end-to-end design, sensible component choices, basic capacity estimation, and depth on one or two areas when prompted. You don't need to design a consensus algorithm, but you should know when you'd need one.

### Check yourself
- What three questions should you ask about every system design building block? :: What problem does it solve, what does it cost, and when would I not use it?
- Why attempt a case study before reading the reference design? :: Comparing your own attempt with the reference shows exactly what you missed and builds design skill, not recall of diagrams.

### Flashcards
- System design study: the case-study routine? :: 35-minute timed attempt out loud → read the reference → note the differences.
- System design study: how to state a decision? :: Choice + because (requirement it serves) + the cost you accept.
- System design: what do SDE-1/2 interviews expect? :: A working end-to-end design, sensible components, basic estimates, and depth on one or two areas when asked.

# How to learn ML and GenAI from zero while working
<!-- mins: 6 | tags: method, ml -->

You want to read, write, and judge ML code, not only use APIs. The fastest path for an engineer is **code-first with just-in-time math**.

## The order and why

1. **Python for ML**: you know C++; Python is quick. NumPy's shape thinking is the real new skill.
2. **Math for ML**: only what you need: vectors, matrices, derivatives, the chain rule, probability. Intuition over proofs.
3. **Classic ML**: the universal recipe (data → model → loss → optimiser → evaluation) is easiest to see with linear and logistic regression.
4. **Deep learning**: backprop, PyTorch, training loops. Build micrograd by hand.
5. **GenAI and LLMs**: attention, transformers, pretraining, fine-tuning, RAG, agents. Build a GPT.
6. **The frontier**: reasoning models, agents, efficiency, and how to keep up.

Phases 1–2 get you to "can talk about ML and GenAI credibly in interviews". Phase 3 makes you genuinely deep.

## Rules that make it stick

- **Type the code, never paste.** Run every "Try it" snippet in Google Colab (free GPU, nothing to install).
- **Track tensor shapes** on every line when reading model code. Write them as comments. Shape errors are the number-one source of confusion.
- **Build, don't just watch.** For each Karpathy video, pause, predict, code along. Then rebuild a piece from memory the next day.
- **One project per phase**, from the milestones in your timetable. A small thing you built and can explain beats any certificate.

## Reading AI-generated code

When an assistant writes ML code for you, read it like a reviewer: Where is the data split? Where is the loss? Is `model.eval()` and `torch.no_grad()` used during evaluation? Are shapes what you expect? Is there data leakage? The lessons end with exactly these checks.

### Check yourself
- Why learn the math "just in time"? :: You learn it when it explains code you're running, so it has context and sticks; you avoid months of theory before building anything.
- What is the most useful habit when reading model code? :: Annotating tensor shapes line by line.
- Name three things to check when reviewing AI-generated training code. :: Train/val/test split and leakage; the loss and optimiser; eval mode and no_grad during evaluation; tensor shapes.

### Flashcards
- ML roadmap: the six stages in order? :: Python → math → classic ML → deep learning → GenAI/LLMs → frontier.
- ML practice: why type code instead of pasting? :: Typing forces you to process every line; pasting skips the learning.
- ML practice: where to run code for free with a GPU? :: Google Colab.

# Energy, sleep and a 2am schedule
<!-- mins: 4 | tags: method, wellbeing -->

You're working full-time, prepping for interviews, learning ML, and running side projects. The constraint is not time; it's energy. Manage it like a resource.

## Structure the night

- **Hardest work first.** DSA starts at 21:00 when you're freshest after dinner. ML reading and recap go later.
- **Work in 50/10 blocks.** 50 minutes focused, 10 minutes away from screens. Phone in another room during DSA.
- **Hard stop at 01:15.** Write the recap, close the laptop. Screens until 2am wreck sleep quality.

## Protect the sleep

- Same bedtime and wake time daily (weekends too, within an hour). Consistency matters more than the exact hour.
- No caffeine after about 4pm.
- Sleep is when today's learning consolidates. A short night erases part of the night's work.

## The weekly review (Sunday)

30 minutes: What went well? What did I skip and why? Re-solve three problems from the error log. Adjust next week. This single habit separates plans that survive from plans that die in week two.

## When life happens

Missed a day? Do 10 minutes of cards and move on. The plan reflows. Never try to "catch up" by doubling the next day; that's how burnout starts.

### Check yourself
- Why does DSA come first in the night? :: It's the most demanding work, so it gets your freshest attention.
- What should you do after missing a day? :: Do 10 minutes of cards and continue; don't double up the next day. The plan reflows.

### Flashcards
- Energy: the focus block length? :: 50 minutes on, 10 off, phone in another room.
- Energy: the weekly review contents? :: What worked, what was skipped and why, re-solve 3 from the error log, adjust next week.
- Energy: rule after a missed day? :: 10 minutes of cards, no doubling up; the plan reflows.

# The roadmap: why this order
<!-- mins: 5 | tags: method, roadmap -->

## Phase 1 · Rebuild the base (9–22 Dec)

DSA from scratch, pattern by pattern: hashing, two pointers, sliding window, prefix sums, binary search, linked lists, stacks, trees, heaps, intervals. System design fundamentals on weeknights, first case studies on weekends. CS fundamentals (OS → DBMS → networks → OOP/LLD → C++) on the phone daily. Python and math for ML at night.

## Break · 23–30 Dec

Away. If you want, 10 minutes of cards. Nothing else.

## Phase 2 · Interview sprint (31 Dec – 17 Jan)

The heavier DSA patterns: backtracking, graphs, topological sort, union-find, shortest paths, greedy, the four DP families, tries, design problems. Two timed mocks and a full mock loop. More case studies. Behavioral story bank. Classic ML plus a GenAI primer so you can talk about LLMs in any interview.

**17 Jan: readiness checkpoint.** "Interview-ready" means: you can solve most mediums in about 30 minutes while explaining your thinking, design a standard system end-to-end in 45 minutes with trade-offs, answer core CS questions, and tell 6 polished STAR stories.

## Phase 3 · Go deep on AI (18 Jan – 10 Feb, then continuing)

DSA and system design drop to maintenance (re-solves, mixed problems, one case study twice a week). The big block becomes deep learning, building micrograd and a GPT, RAG, agents and the frontier. After 10 Feb, Today keeps generating days from the queues.

## Why DSA every day?

Pattern recognition decays fast without use, and it has the longest lead time. System design and CS fundamentals build on vocabulary, which spaced flashcards keep alive cheaply.

### Check yourself
- What does "interview-ready" mean concretely by 17 January? :: Most mediums in about 30 minutes while explaining; a standard system design end-to-end in 45 minutes; core CS answers; 6 polished STAR stories.
- What changes in phase 3? :: DSA and system design go to maintenance; most time moves to deep learning, LLMs, and building projects.

### Flashcards
- Roadmap: phase 1 dates and focus? :: 9–22 Dec: core DSA patterns, SD fundamentals, CS on phone, Python + math.
- Roadmap: phase 2 dates and focus? :: 31 Dec – 17 Jan: graphs, DP, mocks, case studies, behavioral, classic ML + GenAI primer.
- Roadmap: phase 3 focus? :: Deep learning, LLMs from scratch, frontier AI; DSA/SD maintenance.
