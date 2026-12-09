# What behavioral rounds actually test
<!-- mins: 5 | tags: behavioral -->

Behavioral rounds ("tell me about a time…") decide more offers than candidates expect. At many companies a strong coding round with a weak behavioral round is a no-hire; Amazon weights its Leadership Principles as heavily as code.

## What the interviewer is scoring

They are collecting evidence for a handful of signals:

| Signal | What they want to hear |
|---|---|
| Ownership | You took responsibility beyond your ticket and followed through |
| Impact | Your work changed something measurable |
| Collaboration | You work well with others, including when they disagree |
| Handling conflict | You disagree respectfully, with data, and commit once decided |
| Dealing with ambiguity | You make progress without perfect information |
| Growth | You seek feedback, learn from failure, and change behaviour |
| Communication | You're clear and structured, not rambling |

Each answer is a data point. Vague answers give them nothing to write down.

## The level calibration

With about 1 year of experience, nobody expects you to have led a team. They expect **scope-appropriate ownership**: owning a feature end to end, debugging a production issue, improving a process on your team, mentoring an intern, pushing back on a bad requirement politely.

Internship and side-project stories are fine. What matters is *your* actions and *your* reasoning.

## The biggest mistakes

- **"We" everywhere.** They're hiring you. Say "I" for your actions.
- **No result.** End with what changed, ideally with a number.
- **Too long.** Two minutes per story, then let them ask follow-ups.
- **Blaming others** in conflict or failure stories.
- **Fake failures** ("I work too hard"). Interviewers see through them.

### Check yourself
- Name four signals behavioral interviewers score. :: Ownership, impact, collaboration, conflict handling, ambiguity, growth, communication (any four).
- What scope of ownership is expected at about 1 year of experience? :: Owning a feature or fix end to end, small process improvements, helping teammates; not leading teams.
- Why avoid "we" in answers? :: The interviewer needs evidence of your actions; "we" hides your contribution.

### Flashcards
- Behavioral: the four most common failures? :: Saying "we", no measurable result, rambling, blaming others.
- Behavioral: ideal story length? :: About 2 minutes, then let follow-ups drive.
- Behavioral: what is a "signal"? :: A trait (ownership, impact, conflict handling…) the interviewer must find evidence for.

# The STAR method, done properly
<!-- mins: 5 | tags: behavioral -->

STAR is a structure that keeps stories short and evidence-dense: **Situation, Task, Action, Result**. Add **L** for Learning.

| Part | Share of time | Content |
|---|---|---|
| Situation | about 10% | Context in one or two sentences |
| Task | about 10% | Your responsibility or the goal |
| Action | about 60% | What **you** did, step by step, and **why** |
| Result | about 15% | Outcome, quantified if possible |
| Learning | about 5% | What you'd repeat or change |

## Worked example

**Question:** "Tell me about a time you solved a difficult technical problem."

> **S:** In my first month, our order-sync job started timing out every night, delaying reports for the ops team.
>
> **T:** I was asked to find the cause and fix it without a schema change, because a release freeze was on.
>
> **A:** I first added timing logs per stage and found 80% of the time in one query. Running `EXPLAIN` showed a full table scan: the filter used a function on an indexed column, so the index couldn't be used. I rewrote the predicate as a range on the raw column so the existing index applied. Because it was a hot path, I benchmarked on a production snapshot first, then added an alert on job duration so a regression would be caught next time.
>
> **R:** The job went from 47 minutes to 6, reports were on time for the rest of the quarter, and the alert caught a similar regression two months later.
>
> **L:** I now check query plans before assuming the database is "slow".

Notice: the Action is the longest part, it includes reasoning ("because…"), and the result has numbers.

## No numbers? Use proxies

Time saved, errors reduced, people unblocked, tickets closed, a manager's feedback, adoption by another team. Estimate honestly ("roughly a day a week for the QA team").

### Check yourself
- Which STAR section should take the most time, and why? :: Action (about 60%): it contains the evidence of your skills and reasoning.
- How do you show impact without exact metrics? :: Use honest proxies: time saved, errors reduced, people unblocked, adoption, feedback received.

### Flashcards
- STAR: what does each letter stand for? :: Situation, Task, Action, Result (plus Learning).
- STAR: what must every Action include? :: What you did and why you chose it.
- STAR: the share of time for Situation + Task combined? :: About 20%; keep context short.

# Building your story bank
<!-- mins: 6 | tags: behavioral -->

You don't need a different story for every question. You need **6–8 rich stories** you know cold, each of which can answer several questions.

## Step 1: mine your experience

List everything from the internship, the current job, and side projects:

- Features you built end to end
- Bugs or incidents you debugged
- Times you disagreed with someone
- Something that failed or a mistake you made
- Something you learned fast under pressure
- Times you helped a teammate or improved a process
- A time requirements were unclear

## Step 2: build the matrix

Rows are stories, columns are themes. Tick where a story fits:

```text
                 Conflict  Failure  Ambiguity  Impact  Learning  Teamwork  Deadline
Order-sync fix                        x          x        x                 x
Spec pushback       x                 x                             x
Missed edge case             x                            x
Side project AI                        x          x        x
Onboarding docs                                   x                 x
```

Aim for every column to have at least two stories.

## Step 3: write each in STAR, then speak it

Write bullets, not a script. Rehearse out loud until each takes about 2 minutes. Record yourself once: you'll spot filler words and missing results instantly.

## Step 4: prepare the follow-ups

Interviewers dig: "What would you do differently?", "What did your manager think?", "What was the hardest part?", "How did you measure that?". Have an answer for each per story.

### Check yourself
- How many stories should a story bank hold? :: About 6–8 strong stories, each mapped to several themes.
- What does the story matrix help you check? :: That every common theme (conflict, failure, ambiguity, impact…) has at least two stories.
- Why record yourself once? :: You immediately hear filler words, rambling, and missing results.

### Flashcards
- Story bank: the seven common themes? :: Conflict, failure, ambiguity, impact, learning, teamwork, tight deadline.
- Story bank: rehearse format? :: Bullet points (not a script), spoken aloud to about 2 minutes.
- Story bank: four common follow-ups? :: What would you do differently? Hardest part? How did you measure it? What did others think?

# Tell me about yourself, why us, why leave
<!-- mins: 5 | tags: behavioral -->

These three come up in almost every loop and set the tone for the rest.

## Tell me about yourself (60–90 seconds)

Present → past → future, always pointed at this role:

1. **Present:** "I'm a software engineer at X, working on Y, mostly in C++ and [stack]."
2. **Past highlights (two):** one technical win with impact, one thing that shows breadth or ownership.
3. **Future:** "I'm looking for [what this role offers], which is why I'm excited about this team."

Mention your ML/GenAI learning if relevant: "Outside work I've been building with LLMs; recently a RAG app over my own notes." It's a memorable hook and invites a good conversation.

## Why this company?

Be specific. Reference the product, the engineering blog, the scale, a technical problem they talk about publicly. "You're a great company" scores zero. Spend 30 minutes researching before every interview.

## Why are you leaving after a year?

Keep it positive and forward-looking: growth, scale, the kind of problems you want. Never criticise your current employer. "I've learned a lot shipping X; I want to work on systems at larger scale and with more depth in Y, which this role offers."

### Check yourself
- What structure should "Tell me about yourself" follow? :: Present → two past highlights → future, all pointed at this role, in 60–90 seconds.
- How do you answer "Why are you leaving?" safely? :: Positive and forward-looking (growth, scale, problems you want), never criticising the current employer.

### Flashcards
- Intro answer: structure and length? :: Present → past (2 highlights) → future (why this role); 60–90 seconds.
- "Why us": what makes it score? :: Specifics: product, engineering blog posts, scale, a technical challenge they've discussed.
- "Why leave": the rule? :: Pull toward the new role, never push away from the old one.

# Common questions and how to approach them
<!-- mins: 6 | tags: behavioral -->

| Question | Story type | What they want |
|---|---|---|
| Conflict with a teammate | Disagreement resolved | Respect, data over opinion, commit after decision |
| A time you failed | Real mistake | Ownership, no excuses, concrete learning applied later |
| Tight deadline | Prioritisation | Trade-offs made explicitly, communication with stakeholders |
| Disagreed with your manager | Pushback | Courage plus tact; you raised it with evidence, then committed |
| Received critical feedback | Growth | You listened, changed behaviour, and can show the change |
| Most challenging project | Depth | Technical detail and your specific decisions |
| Learned something quickly | Ambiguity | Your learning strategy and how fast you became useful |
| Went beyond your role | Ownership | You noticed a gap no one owned and fixed it |
| Unclear requirements | Ambiguity | You asked the right questions and made reasonable assumptions |

## The failure question, done right

Pick a **real** failure with moderate stakes. Structure: what happened, your part in it (own it), what you did to fix it, what you changed afterwards, and evidence that the change stuck.

## The conflict question, done right

Show that you (1) sought to understand the other side, (2) brought data, (3) proposed options, (4) escalated only if needed, and (5) committed fully once a decision was made, even if it wasn't yours ("disagree and commit").

### Check yourself
- What five steps make a strong conflict story? :: Understand their view, bring data, propose options, escalate only if needed, commit once decided.
- What makes a failure story credible? :: A real mistake with moderate stakes, clear ownership, the fix, the change made, and evidence the change stuck.

### Flashcards
- Behavioral: "disagree and commit" means? :: Argue your case with evidence, then fully support the final decision even if it went the other way.
- Behavioral: tight-deadline story must show? :: Explicit trade-offs and proactive communication with stakeholders.
- Behavioral: "beyond your role" story must show? :: You noticed an unowned gap and fixed it on your own initiative.

# Talking about your projects in depth
<!-- mins: 5 | tags: behavioral, projects -->

Many loops include a "project deep dive": walk me through something you built. It's half behavioral, half system design. It's also where your side projects become an advantage.

## Prepare one page per project

- **Problem:** who had it, why it mattered.
- **Architecture:** a diagram you can draw in 2 minutes.
- **Your part:** exactly what you built.
- **Key decisions and trade-offs:** at least two. "I chose Postgres over Mongo because… the cost was…"
- **Numbers:** users, requests per second, latency, data size, time saved.
- **Hardest bug** and how you found it.
- **What you'd change** with hindsight or 10× the scale.

## Expect these follow-ups

"How would this scale to 100× users?", "What happens if this component fails?", "How did you test it?", "Why not use X instead?". Your system design study answers most of them, so connect the two.

## AI projects

If you build the phase 3 milestones (micrograd, GPT, RAG app), prepare them the same way. For the RAG app be ready on chunking strategy, embedding model choice, retrieval evaluation, hallucination handling, and cost per query. This is exactly what "AI engineer" interviews ask in 2026.

### Check yourself
- What seven items belong on a project one-pager? :: Problem, architecture, your part, key trade-offs, numbers, hardest bug, what you'd change.
- Name three follow-ups for a project deep dive. :: Scale to 100×, failure of a component, testing, why not technology X.

### Flashcards
- Project deep dive: minimum number of trade-offs to prepare? :: At least two, each with the cost you accepted.
- Project deep dive: what to say about a RAG project? :: Chunking, embedding choice, retrieval evaluation, hallucination handling, cost per query.

# Questions to ask, closing, and negotiation basics
<!-- mins: 5 | tags: behavioral, offers -->

## Questions to ask them

Always have three. Good ones show you're thinking about doing the job well:

- "What does success look like for this role in the first six months?"
- "What's the hardest technical problem the team is facing right now?"
- "How does the team handle on-call and production incidents?"
- "How do engineers here grow from this level to the next?"

Avoid asking things the website answers, and save compensation for the recruiter.

## Negotiation basics

- **Don't give the first number** if you can avoid it. "I'd like to understand the full scope first; I'm sure we can find a number that works."
- **Research the band** on levels.fyi for the company, level, and location.
- **Negotiate the total**: base, joining bonus, stock, relocation, level.
- **Competing offers are leverage.** Time your interviews so offers land close together.
- **Be polite and specific.** "Given my competing offer of X, is there flexibility on the base or joining bonus?"
- **Get it in writing** before resigning.

### Check yourself
- Give two strong questions to ask an interviewer. :: "What does success look like in six months?" and "What's the hardest problem the team faces now?" (or on-call / growth questions).
- What are the components of compensation you can negotiate? :: Base, joining bonus, stock/RSUs, relocation, and level.

### Flashcards
- Negotiation: rule about the first number? :: Avoid giving it; research the band and let them anchor.
- Negotiation: strongest leverage? :: A competing offer, ideally timed to land close together.
- Negotiation: where to research bands? :: levels.fyi for company, level, and location.
