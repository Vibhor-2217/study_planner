# 1. The honest assessment: what you are doing right and wrong
<!-- mins: 12 | tags: playbook, strategy -->

> [!TLDR]
> Your study system is better than most people's: patterns, spaced re-solves, design fundamentals and a dated plan. What is missing is everything *outside* studying that actually produces offers: an application pipeline, early mocks, behavioural stories, a resume that positions one year of experience, and a sensible order of companies. Fix those this week, and trim ML breadth until February.

> [!DEF] Application pipeline
> The set of job applications you have in progress at once, each moving through stages (applied, recruiter call, screen, final interviews, offer). Keeping several in flight means interview practice and offers arrive steadily instead of one at a time.

> [!DEF] Referral
> A recommendation submitted by someone who already works at a company, flagging you to its recruiters; referred applications are much more likely to be read and reach an interview than cold ones.

> [!DEF] Levelling
> The company's decision about which seniority level to hire you at (for example entry level versus mid level), which sets your title, pay band and the difficulty of the interview bar.

> [!DEF] Frontier lab
> One of the handful of AI companies training the most capable general-purpose models, such as OpenAI, Anthropic and Google DeepMind.

This lesson is written for you specifically: about 1 year of experience (6-month internship plus 6 months full-time), C++ for DSA, restarting DSA and system design, learning ML from zero, about 40 hours a week, away 23–30 December, aiming for "somewhat ready" by mid-January and, eventually, a top AI or tech company.

## What you are doing right

```diagram
{"type":"compare","title":"Where you stand on 9 December","cols":[
 {"title":"Doing right","points":["Patterns + spaced re-solves, not grinding","A dated plan with a definition of 'ready'","C++ fluency (an asset for NVIDIA)","Side projects already exist","Learning ML while employed"],"verdict":"Strong study system"},
 {"title":"At risk","points":["No application pipeline yet","No mocks until mid-January","Too many tracks at once","Behavioural left for later","No referrals; resume not positioned"],"verdict":"Weak conversion system","hl":true}]}
```

- **Patterns with re-solves, not volume.** interviewing.io's 2024 analysis of almost 700 users found the number of LeetCode problems solved correlated only modestly with interview performance (about 0.27), with clearly diminishing returns past about 500 problems, and harder problems worth more per problem ([interviewing.io, 2024](https://interviewing.io/blog/how-well-do-leetcode-ratings-predict-interview-performance)). Your 175 curated problems with re-solves is the right shape.
- **A concrete definition of "ready".** The roadmap's 17 January checkpoint (mediums in about 30 minutes out loud, a 45-minute design, core CS, 6 stories) is testable, which is rare.
- **C++.** NVIDIA's core engineering loops lean hard on C++ depth (see the NVIDIA lesson), and Meta's AI-assisted round supported C++ in 2026 candidate reports. Keep C++ for DSA.
- **Side projects.** Anthropic's careers page literally says: if you have done independent research, written a thoughtful blog post or contributed to open source, "put that at the top of your resume" ([Anthropic careers, accessed 9 Dec 2026](https://www.anthropic.com/careers)).

## What is going wrong, in priority order

> [!DEF] Onsite (interview loop)
> The final round of interviews, usually four to six back-to-back sessions of coding, design and behavioural questions, held in person or by video; still called "onsite" even when remote. A full set of these rounds is the "loop".

> [!KEY] Studying is not the bottleneck
> Offers come from a pipeline of real interviews, and each stage takes about a week or more to schedule. If you start applying on 17 January, your first real loop is in February at the earliest. The single biggest fix is to start the pipeline now, in parallel with study.

1. **No application pipeline.** OpenAI says each stage typically takes about a week to hear back ([OpenAI interview guide](https://openai.com/interview-guide/)); Google DeepMind says its process takes 4–10 weeks ([Interviewing at Google DeepMind, PDF](https://storage.googleapis.com/deepmind-media/DeepMind.com/Assets/Docs/interviewing-at-google-deepmind.pdf)). **Fix:** resume v1 by 14 Dec, a target list of 30 companies by 15 Dec, 5 warm referral asks by 20 Dec.
2. **No mocks until mid-January.** Interview performance is noisy: in interviewing.io's data only about 20% of people performed consistently from interview to interview ([interviewing.io](https://interviewing.io/blog/after-a-lot-more-data-technical-interview-performance-really-is-kind-of-arbitrary)). Reps reduce the noise. **Fix:** a timed solo mock on 13–14 Dec, the first human mock by 4 Jan, then weekly.
3. **Spreading too thin.** The app has 25 tracks. Five weeks cannot hold DSA, design, CS and five ML tracks. **Fix:** until 17 Jan, ML means Python for ML, the GenAI primer and one small project. Everything else waits.
4. **Behavioural left for January.** Candidate-report guides describe Anthropic's standalone values interview as the round where many technically strong people fail (secondary, [Final Round AI, 2026](https://www.finalroundai.com/blog/anthropic-interview-process)). **Fix:** draft 6 STAR stories by 22 Dec.
5. **Positioning one year of experience.** You will be levelled as early-career everywhere. Frontier labs hire few people at that level, and their India offices mostly advertise applied, customer-facing roles that ask for production experience. **Fix:** aim for "top company now, frontier lab in 12–24 months" (lessons 8 and 18).
6. **Timeline.** About 4.5 effective weeks at about 40 hours is roughly 180 hours before 17 January. That is enough for "somewhat ready" as defined, not for a Google onsite. **Fix:** practice companies in January, stronger targets in February, dream targets late February to March.
7. **Resume and referrals.** You probably list technologies, not outcomes, and have no referrals lined up. **Fix:** lesson 14.
8. **Burning scarce applications.** Google lets you apply to at most three jobs in a rolling 30 days and says technical reapplicants do best after 12–18 more months of experience ([Google Careers Help](https://support.google.com/googlecareers/answer/6095391?hl=en)). **Fix:** do not apply to Google before your mocks pass.

> [!PITFALL] Treating the plan as the goal
> Finishing every lesson by 10 February is not the goal; offers are. A plan that drops DSA to "maintenance" on 18 January while your real onsites are in February and March would cut practice exactly when it matters. Keep interview prep at full strength until your last loop is done.

## Revised weekly allocation (until your last onsite)

```diagram
{"type":"bars","title":"40 hours a week, revised","unit":"h","items":[
 {"label":"DSA (new + re-solves)","value":14},
 {"label":"ML / GenAI + one project","value":8},
 {"label":"System design","value":6},
 {"label":"CS on the phone","value":4},
 {"label":"Mocks (timed / human)","value":3},
 {"label":"Career ops (resume, outreach)","value":3,"hl":true},
 {"label":"Behavioural stories","value":2}],
 "caption":"The new lines are career ops, mocks and behavioural: 8 hours a week that turn study into interviews."}
```

| Day | Split |
|---|---|
| Mon, Wed, Fri (4 h) | DSA 2 h · system design 1 h · career ops 30 min · CS on phone 30 min |
| Tue, Thu (4 h) | DSA 2 h · ML 1 h · behavioural 30 min · CS on phone 30 min |
| Saturday (10 h) | DSA 2 h + timed mock 1.5 h · design case study 2 h · ML project 3 h · career ops 1 h · CS 30 min |
| Sunday (10 h) | DSA re-solves 2 h · design 1 h · ML 3 h · behavioural 1 h · human/peer mock 1.5 h · career ops 30 min · CS 1 h |

> [!INTERVIEW] "Why are you looking to move after a year?"
> Every recruiter will ask. A good answer is forward-looking and specific: "I've shipped X and learned Y; I want to work on Z at your scale, and this team does exactly that." Never criticise your current employer.

> [!DEEP] Why the honest timeline still works
> Hiring is a funnel with noise at every stage, so outcomes depend on the number of good-quality attempts as much as on peak skill. Starting the pipeline early does two things at once: it gives you real interview reps (which interviewing.io's survey associates with higher pass rates) and it means offers can arrive together, which is what gives you negotiating power in March.

> [!REMEMBER]
> - Start the pipeline now; study and applications run in parallel.
> - Mocks from this weekend, behavioural stories before the break.
> - Keep DSA at full strength until your last onsite, not until a calendar date.

### Check yourself
- What is the single biggest gap in the current plan? :: There is no application pipeline: interviews take weeks to schedule, so applying only after 17 January delays real loops to February or later.
- Why not apply to Google straight away? :: Google limits you to three applications per rolling 30 days and says technical reapplicants do best after 12–18 more months, so a premature failed loop is expensive.
- What should ML study look like until 17 January? :: Python for ML, a GenAI primer and one small project; the other ML tracks wait until February.
- Which three activities are new in the revised weekly allocation? :: Career ops (resume, referrals, outreach), weekly mocks, and behavioural story work.
- Why keep DSA at full strength after 18 January? :: Real onsites will happen in February and March; practice must stay high until the last loop.

### Flashcards
- Playbook: the biggest gap in the plan? :: No application pipeline; start applying in parallel with study, now.
- Playbook: when is the first mock? :: A timed solo mock on 13–14 Dec; the first human mock by 4 Jan; then weekly.
- Playbook: Google application limit? :: Three jobs per rolling 30 days; reapply for technical roles ideally after 12–18 more months.
- Playbook: revised weekly hours? :: DSA 14, ML 8, design 6, CS 4, mocks 3, career ops 3, behavioural 2 (total 40).
- Playbook: realistic target for 1 YOE? :: A top company now (early-career level), a frontier lab in 12–24 months via public work.
- Playbook: when does DSA drop to maintenance? :: After your last onsite, not on a fixed calendar date.

# 2. How top companies interview in 2026
<!-- mins: 10 | tags: playbook, interviews -->

> [!TLDR]
> Every top company still tests coding, but the mix has split in two: **classic loops** (Google, Meta, Microsoft) with LeetCode-style rounds and, increasingly, one AI-assisted or code-comprehension round; and **practical loops** (OpenAI, Anthropic, NVIDIA's team loops) that ask you to build, debug or go deep in a domain. Across all of them the rubric is the same four things: problem solving, code, verification and communication.

> [!DEF] Online assessment (OA)
> An automated, timed coding test taken on a platform such as HackerRank or CodeSignal early in the process; your code is scored by hidden test cases, with no live interviewer.

> [!DEF] Phone screen
> A short live technical interview, usually 45 to 60 minutes over video with a shared editor, used to decide whether you advance to the final loop.

> [!DEF] Hiring committee
> A group of experienced employees, usually not your interviewers, who read the written feedback from all your rounds and make or recommend the hire decision and level.

> [!DEF] Team matching
> A stage after passing the interviews, used by Google and some others, where you talk with managers of teams that have open roles until one of you picks the other; the offer is finalised only after a match.

## The problem

> [!DEF] AI-assisted interview
> A coding interview in which the candidate may use an AI coding assistant during the round, and is graded partly on how well they direct it, read and test its output, and take responsibility for the final code.

"How does company X interview?" has no single answer: it changes by team, level and year. In 2025–26 the biggest change was AI. [Meta](https://www.404media.co/meta-is-going-to-let-job-candidates-use-ai-during-coding-tests/) and [Google](https://africa.businessinsider.com/careers/internal-docs-reveal-how-google-is-shaking-up-its-interview-process-with-ai/rym5b8q) began letting candidates use an AI assistant in some coding rounds, while others (Anthropic's live interviews, unless stated) ban it.

## The picture

> [!DEF] Research engineer (RE)
> An engineering role at an AI lab that builds and runs the code behind research experiments (training pipelines, evaluation, scaling), sitting between a software engineer and a research scientist; interviews add ML fundamentals to coding.

```diagram
{"type":"matrix","title":"What each loop emphasises (early-career SWE / RE)","rows":["Google L3","DeepMind RE","Meta E3/E4","Microsoft","NVIDIA","OpenAI","Anthropic"],"cols":["LeetCode","Build / debug","AI allowed","Design","Values round"],
 "values":[["High","Pilot","Pilot","Rare","G&L"],["High","Code runs","?","ML design","Final"],["High","AI round","1 round","E4+","Yes"],["High","Run + test","?","SDE-II+","AA / fit"],["Med","Team task","?","Mid+","HM"],["Low","High","Varies","Reported","Mission"],["Low","High","No*","Reported","Yes"]],
 "hl":[[6,4]],"caption":"Rough emphasis from official guides plus candidate reports; ? = not documented. *Anthropic: no AI in live interviews unless stated."}
```

Sources for the matrix (each company has its own lesson with details): [Google Careers Help](https://support.google.com/googlecareers/answer/6095391?hl=en) and [Business Insider, Oct 2026](https://africa.businessinsider.com/careers/internal-docs-reveal-how-google-is-shaking-up-its-interview-process-with-ai/rym5b8q); [DeepMind's interview PDF](https://storage.googleapis.com/deepmind-media/DeepMind.com/Assets/Docs/interviewing-at-google-deepmind.pdf); Meta's *Full Loop Interview Guide* and [404 Media, Jul 2025](https://www.404media.co/meta-is-going-to-let-job-candidates-use-ai-during-coding-tests/); [Microsoft hiring tips](https://careers.microsoft.com/v2/global/en/hiring-tips/technical-interviewing.html); [OpenAI interview guide](https://openai.com/interview-guide/); [Anthropic careers](https://www.anthropic.com/careers) and [AI guidance](https://www.anthropic.com/candidate-ai-guidance). NVIDIA, design-at-junior and values cells lean on candidate-report summaries, so treat them as tendencies.

## How a loop works

```diagram
{"type":"flow","title":"The generic loop","gap":[180,90],"nodes":[
 {"id":"a","label":"Application","sub":"resume, referral","col":0,"row":0},
 {"id":"b","label":"Recruiter call","sub":"fit, level, timing","col":1,"row":0},
 {"id":"c","label":"Screen","sub":"OA or 1-2 live","col":2,"row":0},
 {"id":"d","label":"Onsite / final","sub":"4-6 interviews","col":2,"row":1,"hl":true},
 {"id":"e","label":"Debrief / committee","sub":"level decided","col":1,"row":1},
 {"id":"f","label":"Team match + offer","col":0,"row":1}],
 "edges":[{"from":"a","to":"b"},{"from":"b","to":"c"},{"from":"c","to":"d"},{"from":"d","to":"e"},{"from":"e","to":"f"}],
 "caption":"Most of your prep targets the onsite, but the level you get is decided in the debrief, from all rounds together."}
```

## The common rubric

> [!DEF] Rubric
> The written scoring guide interviewers use to rate a candidate: the criteria being judged and what weak, acceptable and strong performance looks like for each.

Meta's candidate guide spells out what most companies grade in coding ([Meta Full Loop Interview Guide, PDF copy](https://d3no4ktch0fdq4.cloudfront.net/public/course/files/Meta_SWE_full_loop_guide.pdf)):

- **Problem solving:** reasoning, comparing approaches, choosing data structures, complexity.
- **Coding:** turning the idea into organised, working code.
- **Verification:** test cases, catching your own bugs.
- **Communication:** explaining as you go and using hints.

OpenAI says the same in its own words: "well-designed solutions to the challenge, high-quality code, optimal performance, and good test coverage" ([OpenAI interview guide](https://openai.com/interview-guide/)). Microsoft asks you to code in your strongest language, not pseudocode, and to test your solution ([Microsoft hiring tips](https://careers.microsoft.com/v2/global/en/hiring-tips/technical-interviewing.html)).

```diagram
{"type":"compare","title":"Two families of loop","cols":[
 {"title":"Classic (Google, Meta, Microsoft)","points":["2-4 LeetCode-style rounds","Pattern recognition under time","Design from mid-level","One behavioural round","Now 1 AI or code-reading round"],"verdict":"Patterns + speed + talk"},
 {"title":"Practical (OpenAI, Anthropic, NVIDIA)","points":["Build a small system in stages","Debug or refactor real code","Domain depth (C++, CUDA, ML)","Project deep dive","Mission / values round"],"verdict":"Working code + depth","hl":true}]}
```

> [!KEY] One preparation serves both
> Patterns give you the speed and vocabulary for classic rounds; weekly "build a small system with tests" practice gives you practical-round stamina. You need both, which is why lesson 10 adds a practical session to the pattern method.

> [!PITFALL] Preparing for last year's interview
> Prep sites lag reality by months. Your recruiter's prep email is the most current source you will get: ask what each round is, whether AI tools are allowed, which language and which environment (CoderPad, CodeSignal, Colab), and practise in that environment.

> [!INTERVIEW] Ask the recruiter these five questions
> How many rounds and of what type? Is any round AI-assisted, and which models? Which coding environment? Is there a system design round at my level? How is the level decided?

> [!REMEMBER]
> - Two families: classic (patterns + speed) and practical (build, debug, depth).
> - The rubric is near-universal: problem solving, code, verification, communication.
> - The recruiter's prep material beats any website; ask the five questions.

### Check yourself
- What are the two families of loops in 2026? :: Classic loops with LeetCode-style rounds (Google, Meta, Microsoft) and practical loops that build, debug or test domain depth (OpenAI, Anthropic, NVIDIA team loops).
- Name the four criteria in Meta's coding rubric. :: Problem solving, coding, verification and communication.
- What does OpenAI say it looks for in engineering interviews? :: Well-designed solutions, high-quality code, optimal performance and good test coverage.
- Where is your level decided? :: In the debrief or hiring committee, from all rounds together.

### Flashcards
- Playbook: the universal coding rubric? :: Problem solving, code quality, verification (tests), communication.
- Playbook: classic vs practical loops? :: Classic = LeetCode-style + speed (Google, Meta, Microsoft); practical = build/debug/depth (OpenAI, Anthropic, NVIDIA).
- Playbook: best source on a company's current format? :: The recruiter's prep material; ask about rounds, AI use, environment, design, levelling.
- Playbook: AI in interviews, 2026? :: Meta and Google allow it in some rounds; Anthropic forbids it in live interviews unless stated; OpenAI varies by round.


# 3. Google and Google DeepMind
<!-- mins: 11 | tags: playbook, google, deepmind -->

> [!TLDR]
> Google's early-career loop is still mostly coding plus one Googleyness and Leadership round, judged as a packet by a hiring committee, followed by team matching. In 2025–26 Google added in-person rounds for many roles and began piloting AI-assisted "code comprehension" interviews. Google DeepMind runs a separate four-stage process; its research-engineer loops add ML fundamentals and maths to coding where the code must actually run.

> [!DEF] Googleyness and Leadership (G&L)
> Google's behavioural interview round, which looks for comfort with ambiguity, humility, collaboration, doing the right thing and leading without a formal title, assessed through stories from your past work.

> [!DEF] Interview packet
> The bundle a hiring committee reviews: your resume, every interviewer's written notes and scores, and any referral or recruiter comments. At Google the committee decides from this packet alone.

> [!DEF] Google level (L3)
> Google's numbered seniority ladder for engineers; L3 is the entry level for new graduates and early-career engineers (titled Software Engineer II), L4 is the next step up, and L5 is senior.

## Google: the loop

```diagram
{"type":"flow","title":"Google SWE loop (early career)","gap":[180,92],"nodes":[
 {"id":"r","label":"Recruiter","sub":"level, location","col":0,"row":0},
 {"id":"s","label":"Phone screen(s)","sub":"45 min coding","col":1,"row":0},
 {"id":"o","label":"Onsite","sub":"3-4 coding + G&L","col":2,"row":0,"hl":true},
 {"id":"h","label":"Hiring committee","sub":"reads the packet","col":2,"row":1},
 {"id":"t","label":"Team match","col":1,"row":1},
 {"id":"x","label":"Offer","col":0,"row":1}],
 "edges":[{"from":"r","to":"s"},{"from":"s","to":"o"},{"from":"o","to":"h"},{"from":"h","to":"t"},{"from":"t","to":"x"}],
 "caption":"The people who decide (the committee) never met you: your interviewers' written notes are your whole case."}
```

- **Shape at L3 (early career).** Candidate-report summaries describe one or two phone screens, then an onsite of three or four coding rounds plus one Googleyness and Leadership (G&L) round; system design usually starts at L5 ([TechScreen, Sep 2026, secondary](https://techscreen.app/articles/google-technical-interview-process-2026)).
- **What is graded.** Google has long described four attributes: general cognitive ability, role-related knowledge, leadership (influence without a title) and "Googleyness" (comfort with ambiguity, humility, doing the right thing) ([summary, IGotAnOffer](https://igotanoffer.com/blogs/tech/google-rrk-interview)).
- **In-person rounds.** After Sundar Pichai's 2025 comments about AI-assisted cheating, many loops include at least one in-person round (reported by [TechScreen](https://techscreen.app/articles/google-technical-interview-process-2026); secondary).
- **AI fluency.** Internal documents reported by Business Insider (October 2026) describe piloted changes including a "code comprehension" interview where candidates can use Gemini and are assessed on AI fluency; a Google spokesperson said AI fluency is now a requirement for all software engineering jobs ([Business Insider, Oct 2026](https://africa.businessinsider.com/careers/internal-docs-reveal-how-google-is-shaking-up-its-interview-process-with-ai/rym5b8q)). Treat the exact format as a pilot that varies by org.

> [!KEY] Write for the committee
> Because a committee decides from written feedback, the things that get written down matter: your stated approach, complexity, tests you ran, and how you used hints. Narrate those explicitly so your interviewer can quote them.

## Google: rules that shape your calendar

- You can apply to **up to three jobs in a rolling 30-day window**, and Google says candidates reapplying for technical roles are most successful after **12–18 months** more experience ([Google Careers Help](https://support.google.com/googlecareers/answer/6095391?hl=en)).
- So: one well-chosen application (L3 / "Software Engineer II", Bengaluru or Hyderabad), ideally with a referral, in late January or February, once your mocks pass.

> [!PITFALL] Applying to Google as a warm-up
> Google is the one company where a premature attempt costs you a year. Use practice companies for warm-ups (lesson 15) and apply to Google when timed mediums feel routine.

## Google DeepMind

DeepMind publishes four stages: initial interviews → skills interviews → final interviews → decision and offer, taking **4–10 weeks**. It recommends STAR answers and assesses against "clearly defined criteria" ([Interviewing at Google DeepMind, PDF](https://storage.googleapis.com/deepmind-media/DeepMind.com/Assets/Docs/interviewing-at-google-deepmind.pdf)).

```diagram
{"type":"stack","title":"Research engineer loop (candidate reports)","layers":[
 {"label":"Final: team leads and leadership","sub":"mission, values","tag":"4"},
 {"label":"ML depth: fundamentals, maths, probability","sub":"ML design too","tag":"3","hl":true},
 {"label":"Coding: medium-hard, code must run","sub":"2 rounds","tag":"2"},
 {"label":"Recruiter (30 min) + maybe hiring manager","tag":"1"}],
 "side":[{"label":"Skills interviews","from":1,"to":2}]}
```

Candidate-report guides describe research-engineer skills rounds as coding where the code must run, plus ML fundamentals, maths and probability, and ML design; older reports (2021–22) mention a quiz-style round that may no longer run ([IGotAnOffer, Jun 2026](https://igotanoffer.com/en/advice/google-deepmind-research-engineer-interview); [DataInterview, Oct 2026](https://www.datainterview.com/blog/google-deepmind-research-engineer-interview)). Reported questions include L1 vs L2 regularisation, convexity, and implementing metrics such as pass@k.

## Google DeepMind in India

> [!DEF] Pre-doctoral researcher
> A fixed-term research job, typically one to two years, for bachelor's or master's graduates who want research experience before applying to a PhD or a research career; the person works on real projects under senior researchers.

Google DeepMind has a team in Bengaluru ("GDM India"). Its **Pre-Doctoral Researcher** role is a 24-month fixed-term role for bachelor's graduates with some research experience (open source, lab work, internships or publications); a "2026 Starts" posting appeared in late 2025 ([posting mirror, cake.me](https://www.cake.me/companies/Google/jobs/142798918797664966-pre-doctoral-researcher-university-graduate-2026-20173d6bed83559a4d05a853437963)). Whether a 2027-start round opens, and whether working engineers are favoured, is **not verified**: check Google Careers for "Pre-Doctoral Researcher" in January. Google's Student Researcher programme requires current enrolment, so it is not for you.

> [!INTERVIEW] Googleyness and Leadership
> Expect "tell me about a time you disagreed with a decision", "a time you had incomplete information", "a time you helped a teammate". With one year of experience, emergent leadership (owning a fix nobody asked you to own, onboarding the next intern) is exactly the right scale.

> [!DEEP] What a strong Google coding round sounds like
> Clarify inputs and edge cases; give a brute force with complexity; name the pattern and why it fits; code cleanly with helper functions; trace a test by hand; state final complexity; offer a follow-up (streaming input, memory limit). Each of those is a sentence your interviewer can write down, and the committee reads those sentences.

> [!REMEMBER]
> - Google: coding-heavy at L3, one G&L round, committee decides, then team match.
> - Three applications per 30 days; a failed technical loop costs about a year: apply when ready.
> - DeepMind REs: code that runs plus ML fundamentals and maths; India pre-doc route exists but verify the 2027 cycle.

### Check yourself
- Who makes the hire decision at Google, and from what? :: A hiring committee, reading the written feedback packet from your interviewers.
- What two Google rules should shape when you apply? :: Three applications per rolling 30 days, and reapplying for technical roles works best after 12–18 more months.
- What are DeepMind's four published stages? :: Initial interviews, skills interviews, final interviews, decision and offer (4–10 weeks).
- How do DeepMind research-engineer coding rounds differ from standard Google ones, per candidate reports? :: The code is expected to run, and there are extra ML fundamentals, maths and ML design rounds.

### Flashcards
- Playbook: Google L3 loop shape? :: 1-2 phone screens, then 3-4 coding rounds + Googleyness & Leadership; committee; team match.
- Playbook: Google's four hiring attributes? :: General cognitive ability, role-related knowledge, leadership, Googleyness.
- Playbook: Google AI-era change (2026)? :: Piloted code-comprehension rounds with Gemini; AI fluency required for SWE roles (BI, Oct 2026).
- Playbook: DeepMind process length? :: About 4-10 weeks across four stages.
- Playbook: GDM India route for graduates? :: Pre-Doctoral Researcher, 24 months, Bengaluru; verify a 2027-start posting.

# 4. Meta
<!-- mins: 9 | tags: playbook, meta -->

> [!TLDR]
> Meta's loop is fast coding (about two problems in about 40 minutes), a behavioural round, and system design from E4. Since October 2025 one of the two onsite coding rounds is **AI-enabled**: 60 minutes in a multi-file CoderPad project with an AI assistant, graded on how you direct and verify the AI. From India, Meta engineering roles exist but are far fewer than Google's or Microsoft's.

> [!DEF] Meta level (E3, E4)
> Meta's engineering seniority ladder: E3 is the new-graduate level, E4 is the next (early-career engineer with some industry experience), and E5 is senior. System design rounds are added from E4.

> [!DEF] CoderPad
> A browser-based shared coding environment used in live interviews, where the candidate and interviewer see the same editor and, depending on settings, can run code.

> [!DEF] Verification (coding interview)
> The rubric criterion for checking your own work: choosing test cases, tracing code by hand or running it, and finding and fixing your own bugs before the interviewer points them out.

## The loop

Meta's own *Full Loop Interview Guide* says coding interviews expect you to solve "about two problems in the course of about 40 minutes", that the interviewer will not compile your code, and that finding your own bugs is a positive sign. It grades problem solving, coding, verification and communication, and describes a 45-minute behavioural interview on themes such as embracing ambiguity, conflict and growth ([Meta guide, PDF copy](https://d3no4ktch0fdq4.cloudfront.net/public/course/files/Meta_SWE_full_loop_guide.pdf)).

> [!KEY] Speed is the Meta-specific skill
> Two problems in 40 minutes leaves about 20 minutes each, including talking. Meta rewards having common patterns at your fingertips more than any other loop does; timed re-solves are your best preparation.

## The AI-enabled round

In July 2025 Meta told employees it was "developing a new type of coding interview in which candidates have access to an AI assistant", calling it more representative of the real environment and a way to make LLM-based cheating less effective ([404 Media, 29 Jul 2025](https://www.404media.co/meta-is-going-to-let-job-candidates-use-ai-during-coding-tests/)). Prep-site summaries describe the rolled-out format ([AlgoMonster, Dec 2026](https://algo.monster/ai-coding-interview/meta); [DSA Handbook](https://dsa.handbook.academy/curriculum/interview-framework/meta-ai-round-format/)):

```diagram
{"type":"stack","title":"Meta AI-enabled round (60 min, reported)","layers":[
 {"label":"3. Optimise for large inputs","sub":"patterns matter here","hl":true},
 {"label":"2. Implement the core feature","sub":"in an existing codebase"},
 {"label":"1. Find and fix a bug","sub":"read before you prompt"},
 {"label":"CoderPad: files | editor | AI chat","sub":"AI cannot edit files","tag":"env"}],
 "side":[{"label":"Graded: solving, code quality, verification, communication","from":0,"to":2}]}
```

- It replaces **one** of the two onsite coding rounds; the other coding round and the phone screen stay AI-free.
- Candidates pick from a menu of models; supported languages reported in 2026 include C++, Java, Python and others.
- Weak use: "solve this" and re-prompting. Strong use: you choose the approach, ask the AI for well-scoped pieces, read every line, and run tests often.

> [!PITFALL] Skipping patterns because "AI is allowed"
> The optimisation phase still needs you to see that, say, a heap or a sliding window fixes the complexity, and the other coding round has no AI at all. Patterns first, then AI-assisted practice.

## Practising the AI round

Once a week, open an unfamiliar small repo (a few files), plant or find a bug, and fix it with an AI assistant while narrating: what you asked, why, and how you checked the answer. Read the code before prompting. This is also exactly the skill Google's code-comprehension pilot assesses.

## Levels and India

Meta's early-career levels are E3 (new grad) and E4; system design appears from E4. With about 1.3 years of experience by spring 2027 you would most likely be considered for E3 or E4 depending on the team. Meta does post Bengaluru engineering roles (for example WhatsApp roles and university-grad listings seen in 2025–26), but in far smaller numbers than Google or Microsoft India; filter metacareers.com by India before planning around it.

> [!INTERVIEW] Behavioural themes from Meta's guide
> Prepare one story each for: ambiguity, conflict, growing from feedback, driving results, and a failure. Meta's guide asks, for example, how you reacted when you had to pivot quickly away from a project because priorities changed.

> [!REMEMBER]
> - About two problems in about 40 minutes: speed through timed pattern re-solves.
> - One onsite coding round is AI-enabled: bug fix → feature → optimise, graded on verification.
> - Few Meta engineering roles in India; check before investing.

### Check yourself
- How many problems does Meta's guide expect in a coding interview? :: About two problems in about 40 minutes.
- What does the AI-enabled round replace and how long is it? :: One of the two onsite coding rounds; 60 minutes.
- What three phases do candidates report in the AI round? :: Fix a bug, implement a core feature, then optimise for large inputs.
- What distinguishes strong from weak AI use in that round? :: Strong candidates choose the approach, request scoped pieces, read every line and test often; weak ones ask the AI to solve it and paste unverified code.

### Flashcards
- Playbook: Meta coding pace? :: About 2 problems in about 40 minutes.
- Playbook: Meta AI-enabled round? :: 60 min CoderPad, multi-file, AI chat; bug fix → feature → optimise; replaces 1 of 2 onsite coding rounds.
- Playbook: Meta AI round grading? :: Problem solving, code quality, verification of AI output, communication.
- Playbook: when does Meta add system design? :: From E4.

# 5. Microsoft
<!-- mins: 9 | tags: playbook, microsoft -->

> [!TLDR]
> Microsoft's process is the most openly documented of the big companies: code in your strongest language in a tool that compiles and runs, test what you write, know your sorting and big-O, and show a growth mindset in STAR stories. Microsoft has very large engineering centres in India, and Microsoft Research India's Research Fellows programme is a genuine research route for recent graduates.

> [!DEF] Growth mindset
> The belief, popularised by psychologist Carol Dweck, that abilities grow through effort, feedback and learning from mistakes rather than being fixed; Microsoft uses it as a core cultural value and probes for it in interviews.

> [!DEF] As-appropriate interview (AA)
> Microsoft's final interview in a loop, held with a senior engineer or manager only if earlier rounds went well, and reported to weigh heavily in the decision; it mixes technical and judgement questions.

> [!DEF] Letter of recommendation (LoR)
> A written statement from someone who has supervised or taught you, such as a manager or professor, describing your abilities and work with specific examples; research programmes often weigh it more than a referral.

## What Microsoft says it wants

> [!DEF] CAP theorem
> A result about distributed data stores: when a network failure splits the machines into groups that cannot talk (a partition), the system must choose between consistency (every read sees the latest write) and availability (every request gets an answer).

From Microsoft's official hiring tips ([technical interviewing](https://careers.microsoft.com/v2/global/en/hiring-tips/technical-interviewing.html); [interview tips](https://careers.microsoft.com/v2/global/en/hiring-tips/interview-tips.html)):

- Code "only in the language you're strong in. Don't use pseudocode." You use a third-party tool where you can **run and compile**.
- Expect to **test**: "How can you stress this code?"
- Know at least one O(n log n) sort in detail, preferably two (for example quicksort and merge sort), and explain big-O.
- For design: distributed systems, n-tier architecture, resiliency, availability, replication, CAP, partitioning.
- Culture: **growth mindset**; answer with STAR; ask clarifying questions and state assumptions; when stuck, show integrity and resourcefulness.

```diagram
{"type":"flow","title":"Microsoft loop (typical, per candidate reports)","gap":[180,92],"nodes":[
 {"id":"a","label":"Recruiter / OA","col":0,"row":0},
 {"id":"b","label":"Phone screen","sub":"coding","col":1,"row":0},
 {"id":"c","label":"Loop: 3-4 rounds","sub":"coding, design at SDE-II+","col":2,"row":0},
 {"id":"d","label":"'As appropriate'","sub":"senior final round","col":2,"row":1,"hl":true},
 {"id":"e","label":"Offer","col":1,"row":1}],
 "edges":[{"from":"a","to":"b"},{"from":"b","to":"c"},{"from":"c","to":"d","label":"if going well"},{"from":"d","to":"e"}],
 "caption":"The 'as appropriate' (AA) round with a senior leader is reported to carry great weight; treat it as both technical and behavioural."}
```

Candidate-report guides describe 4–5 rounds, a dedicated design round from SDE-II, and the final "as appropriate" (AA) round with a senior engineer or manager ([Rehearsal, Jan 2026, secondary](https://tryrehearsal.ai/blog/microsoft-india-interview-complete-guide-2026)). At about one year of experience, expect SDE (entry) or the SDE/SDE-II boundary; a light design discussion is still possible, so know caching, databases and APIs.

> [!KEY] Microsoft rewards visible testing
> Because you can run code, interviewers expect you to write tests and stress cases unprompted. Make "let me test the empty input, one element, duplicates, and the largest n" a reflex.

## Microsoft Research India: Research Fellows

A real, long-running route into research for recent graduates ([MSR India Research Fellows](https://www.microsoft.com/en-us/research/academic-program/research-fellows-program-at-microsoft-research-india/), accessed 9 Dec 2026):

- **What:** 1–2 years at MSR India (Lavelle Road, Bengaluru), on research spanning theory, AI, systems and deployment. Alumni went to top PhD programmes, founded companies, or joined Microsoft engineering.
- **Who:** BS/BE/BTech or MS/MTech graduates. "Designed for people graduated within the past 3 years, [but] anyone is eligible." No PhDs.
- **How:** referrals are **not** checked for this role; a **letter of recommendation** (for example from your current manager or a professor) is what matters.
- **When (2026 cycle):** applications opened 7 Jan 2026, closed 15 Feb 2026, interviews March–May, start July. A 2027 cycle has **not** been announced as of 9 Dec 2026; if it follows the same pattern it would open in early January.

```diagram
{"type":"timeline","title":"MSR India RF: the 2026 cycle (for planning)","width":420,"lanes":["RF cycle"],"unit":"months of 2026","max":7,"tick":1,"spans":[
 {"lane":"RF cycle","start":0.2,"end":1.5,"label":"Apply","hl":true},
 {"lane":"RF cycle","start":2,"end":5,"label":"Interviews"},
 {"lane":"RF cycle","start":3,"end":6,"label":"Offers","kind":"comm"},
 {"lane":"RF cycle","start":6,"end":7,"label":"Start"}],
 "caption":"7 Jan to 15 Feb applications, March-May interviews, July start; check in early January 2027 whether the cycle repeats."}
```

> [!PITFALL] Treating the fellowship as a fallback application
> It selects on "aptitude for research and software development". A generic SWE resume will not stand out. Lead with one project that asks a question and measures an answer (lesson 14's project 2), and get a recommendation letter from someone who saw your work.

> [!INTERVIEW] Growth mindset, concretely
> "Tell me about a time you were wrong." Pick a real technical misjudgement, what evidence changed your mind, and what you now do differently. Microsoft's guide explicitly asks how you have applied feedback.

> [!REMEMBER]
> - Code in your strongest language in a runnable tool; test unprompted; know two O(n log n) sorts.
> - Growth mindset + STAR; the AA round is part technical, part judgement.
> - MSR India Research Fellows: 1–2 years, recent graduates, letter of recommendation; 2026 cycle ran 7 Jan to 15 Feb.

### Check yourself
- Name three things Microsoft's official tips tell you to do in a coding round. :: Use the language you're strongest in (no pseudocode), test and stress your code, and explain complexity (know one or two O(n log n) sorts).
- What cultural trait does Microsoft emphasise? :: Growth mindset: learning from feedback and mistakes, shown through STAR stories.
- What matters for the MSR India Research Fellows application instead of a referral? :: A letter of recommendation from someone who can vouch for your work; referrals are not checked.
- When did the 2026 Research Fellows application window run? :: 7 January to 15 February 2026.

### Flashcards
- Playbook: Microsoft coding environment? :: A third-party tool where you can compile and run; strongest language, no pseudocode.
- Playbook: Microsoft AA round? :: "As appropriate": a final senior round, reported to carry great weight.
- Playbook: MSR India Research Fellows? :: 1-2 years at MSR Bengaluru for recent BTech/MTech grads; LoR matters; 2026 window 7 Jan-15 Feb.
- Playbook: design at Microsoft for 1 YOE? :: Dedicated round mainly from SDE-II; know caching, DBs, APIs anyway.

# 6. NVIDIA
<!-- mins: 9 | tags: playbook, nvidia, cpp -->

> [!TLDR]
> NVIDIA hires team by team, so the loop is built around the team's actual work: C++ depth, concurrency and memory, Linux, GPU and CUDA on compute teams, ML systems on infrastructure teams, plus one or two general coding rounds. Your C++ is a real edge here, and NVIDIA has large engineering sites in India. One small, measured CUDA project would make your resume legible to these teams.

> [!DEF] CUDA kernel
> A function written in CUDA C++ that runs on an NVIDIA GPU, executed in parallel by thousands of lightweight threads, each typically handling one or a few elements of the data.
> *Example:* a vector-add kernel where thread i computes `c[i] = a[i] + b[i]`.

> [!DEF] False sharing
> A multithreading slowdown in which threads on different cores write to different variables that happen to share one cache line (the 64-byte block the CPU caches move as a unit), forcing that line to bounce between the cores' caches.

> [!DEF] Job description (JD)
> The posting that describes a role's responsibilities and required and preferred skills; for team-built loops it doubles as a close guide to the interview topics.

> [!DEF] Hiring manager (HM)
> The manager of the team you would join, who owns the open role, usually interviews you, and has a large say in the final decision.

## How the loop works

NVIDIA does not publish a company-wide process. Candidate-report summaries describe a recruiter screen, a hiring-manager call, a technical screen and three to five interviews built around the team ([TechScreen, Sep 2026](https://techscreen.app/articles/nvidia-technical-interview-process-2026); [Interview Query, Dec 2026](https://www.interviewquery.com/guides/nvidia-software-engineer); both secondary):

- **C++ depth:** move semantics, smart pointers, virtual dispatch, templates, memory layout, undefined behaviour.
- **Concurrency and systems:** threads, locks, atomics, false sharing, caches; Linux and Bash on some teams.
- **GPU / CUDA** on compute-stack teams: memory hierarchy, reductions, tiled matrix multiply.
- **ML systems** on infrastructure teams; Python is accepted there.
- One or two LeetCode-medium-style rounds, and a manager conversation.

```diagram
{"type":"mindmap","center":"NVIDIA prep","branches":[
 {"label":"C++","items":["Move semantics","RAII, smart pointers","vtables, layout","UB"],"hl":true},
 {"label":"OS + concurrency","items":["Threads, atomics","False sharing","Caches, NUMA"]},
 {"label":"GPU / CUDA","items":["Memory hierarchy","Reduction","Tiled matmul","Profiling"]},
 {"label":"DSA","items":["Mediums","Arrays, graphs","Bit tricks"]},
 {"label":"ML systems","items":["KV cache","Batching","Quantization"]},
 {"label":"Behavioural","items":["Deep project dive","Why this team"]}]}
```

> [!KEY] Read the job description like a syllabus
> Because each loop is built by the team, the JD's "requirements" list is close to the interview topic list. If it says C++17, CUDA and Linux, expect direct questions on each.

## Mapping to this app

- **C++ track** (`cpp`): move semantics, RAII, the memory model, templates.
- **OS track** (`os`): threads, synchronisation, caches, virtual memory. Concurrency questions reward this more than any other company's loop.
- **GenAI track**, "Inference 2: KV cache, batching and serving" and "Quantization, distillation and running models locally": the ML-systems vocabulary infrastructure teams use.
- **AI frontier**, "The inference efficiency frontier".

## India

NVIDIA's careers site lists many India roles in Bengaluru, Hyderabad and Pune ([NVIDIA careers, India filter](https://jobs.nvidia.com/careers?location=india)). Many are hardware (ASIC design, verification); for you, search for "System Software Engineer", "Deep Learning", "CUDA", "MLOps" and "Compiler" titles, and read the level carefully.

> [!PITFALL] Applying to hardware-flavoured roles by keyword
> A "Verification Engineer" role is a chip-design job. Filter for software roles whose JD matches your C++ and systems strengths, or you will burn your story on a mismatched team.

## A project that speaks NVIDIA

> [!DEF] Memory-bound and compute-bound
> Two ways a program can hit its speed limit: memory-bound code spends most of its time waiting for data to be moved to or from memory, while compute-bound code is limited by how fast the processor can do arithmetic. Optimising each needs different fixes.

> [!DEF] Memory coalescing
> On a GPU, the merging of memory accesses from neighbouring threads into a few wide transactions when those threads read or write consecutive addresses; uncoalesced, scattered accesses waste bandwidth.

Write three CUDA kernels in C++ (a reduction, a matrix transpose, a tiled matrix multiply), benchmark each against a naive version and against a library call, and write up what the profiler showed (memory-bound vs compute-bound, occupancy, coalescing). A free cloud GPU or Colab is enough. This is lesson 14's project 3.

> [!INTERVIEW] "What is false sharing?"
> Two threads write different variables that sit on the same cache line, so the line ping-pongs between cores even though no data is shared. Fix: pad or align per-thread data to the cache-line size (often 64 bytes). Being able to explain and measure this is exactly the systems depth NVIDIA screens for.

> [!REMEMBER]
> - Team-specific loops: the JD is the syllabus.
> - C++ depth + concurrency + (for compute teams) CUDA; ML systems for infra teams.
> - Large India presence: filter for software roles; build one measured CUDA project.

### Check yourself
- Why does NVIDIA's loop vary so much? :: Each team builds its own loop around its work (CUDA, compilers, drivers, ML infrastructure), on top of general coding.
- Which C++ topics come up most in candidate reports? :: Move semantics, smart pointers, virtual dispatch, templates, memory layout and undefined behaviour.
- What CUDA exercises make a good portfolio piece? :: A reduction, a transpose and a tiled matrix multiply, each benchmarked and profiled with a write-up.
- How should you search NVIDIA's India listings? :: Filter for software titles (system software, deep learning, CUDA, MLOps, compiler) and skip hardware roles like verification.

### Flashcards
- Playbook: NVIDIA loop structure? :: Recruiter, hiring manager, tech screen, then 3-5 team-specific interviews.
- Playbook: NVIDIA's most-tested language? :: C++ (move semantics, RAII, vtables, memory layout, UB); Python on ML-infra teams.
- Playbook: false sharing? :: Threads writing different data on one cache line; fix by padding/aligning to the line size.
- Playbook: NVIDIA India sites? :: Bengaluru, Hyderabad, Pune (check the careers India filter).


# 7. OpenAI
<!-- mins: 10 | tags: playbook, openai, ai-labs -->

> [!TLDR]
> OpenAI publishes its process: résumé review, intro calls, a team-specific skills assessment (pair coding, take-home or technical test), then 4–6 hours of final interviews with 4–6 people, with decisions usually within a week at each step. Coding is practical and multi-part, graded on design, code quality, performance and tests. It explicitly hires for "high potential": people who ramp up fast in a new domain and produce results. At one year of experience, the realistic route is public work plus experience elsewhere first.

> [!DEF] Skills assessment
> The team-specific technical stage between the first calls and the final interviews, testing the actual skills of the role through a format such as pair coding, a take-home project or a technical test.

> [!DEF] Take-home assignment
> A coding or analysis task you complete on your own time, usually within a few hours to a few days, and submit for review; it is often discussed in a later interview.

> [!DEF] Pair-coding interview
> A live interview in which you and an engineer work on a problem together in a shared editor, as on a real team, with the interviewer giving context and feedback while watching how you build, test and communicate.

> [!DEF] AI residency
> A fixed-term, paid programme (typically six months to a year) that trains people from other fields, such as software engineering, to do AI research by working on real projects with mentors, often leading to a full-time offer.

## The published process

From OpenAI's [interview guide](https://openai.com/interview-guide/) (accessed 9 Dec 2026):

```diagram
{"type":"sequence","title":"OpenAI process (official guide)","actors":["You","Recruiting","Team"],"reveal":true,"messages":[
 {"from":"You","to":"Recruiting","label":"Application + résumé","why":"Review typically takes about a week."},
 {"from":"Recruiting","to":"You","label":"Intro call (recruiter or HM)","why":"Be ready to discuss your work, motivations and goals, and OpenAI's recent work related to the team."},
 {"from":"Team","to":"You","label":"Skills assessment","why":"Pair coding, take-home or technical test; sometimes more than one. About a week to hear back."},
 {"from":"Team","to":"You","label":"Final: 4-6 h, 4-6 people, 1-2 days","hl":true,"why":"Virtual by default; focused on your area of expertise and designed to stretch you."},
 {"from":"Recruiting","to":"You","label":"Decision within ~1 week","why":"References may be requested at this stage."}]}
```

What the guide says they look for:

- **"High potential":** "people who have demonstrated the ability to ramp up quickly in a new domain and produce results", alongside experts.
- **Engineering:** "well-designed solutions to the challenge, high-quality code, optimal performance, and good test coverage."
- **Collaboration and communication**, openness to feedback, and alignment with the [Charter](https://openai.com/charter/).
- **AI tools:** some formats allow them, others assess you without; the prep materials say which, and you should ask if unsure.

> [!KEY] "Ramp up quickly and produce results" is a resume instruction
> The most persuasive evidence for a one-year engineer is a visible before-and-after: "knew no ML in December; by March shipped X with measured result Y." Your ML-from-zero journey is a story OpenAI's own guide says it values, but only if it ends in an artefact.

## What the coding looks like (candidate reports)

Prep-site summaries of candidate reports describe practical, multi-part problems rather than puzzles: build a snapshot array or key-value store with serialization, a spreadsheet with formula evaluation, an iterator with pause/resume, refactor a messy codebase, or debug broken code; in at least one report the rubric required finishing all parts ([Interview Query, Nov 2026](https://www.interviewquery.com/guides/openai-software-engineer); [IGotAnOffer, Sep 2026](https://igotanoffer.com/en/advice/openai-coding-interview); secondary).

> [!PITFALL] Perfecting part 1
> Multi-part problems punish over-engineering the first part. Get a correct, clean, tested part 1 quickly, then extend. Write the class interface first so later parts slot in.

## The Residency: not a current route

The OpenAI Residency was a six-month, full-time, San Francisco programme for people transitioning into AI research, with full-time offers for strong residents. Its page stated that applications for the 2026 Residency were closed, and as of 9 Dec 2026 the residency URL redirects to OpenAI's research page ([openai.com/residency](https://openai.com/residency/)). No 2027 cycle is visible. Do not plan around it; check again in 2027.

## OpenAI in India

> [!DEF] Applied AI engineer
> An engineer who builds products on top of existing AI models rather than training new ones, often working with customers to take language-model systems from prototype to reliable, measured, cost-controlled production.

OpenAI lists New Delhi roles such as [Applied AI Engineer](https://openai.com/careers/applied-ai-engineer-delhi-india/) and Applied AI Architect: customer-facing roles that ask for a track record of taking AI systems from prototype to production in enterprises. That is a 2–4 year target, not a 1-year one, but it tells you precisely what to build: production LLM systems with evaluation, reliability and cost discipline.

```diagram
{"type":"compare","title":"Realistic OpenAI routes for you","cols":[
 {"title":"Now (1 YOE)","points":["Apply only to roles whose JD you meet","Build public, measured AI work","Read the Charter, recent research"],"verdict":"Low odds; worth one shot if matched"},
 {"title":"In 2-3 years","points":["Ship production LLM systems at your next job","Own evals, latency, cost","Then Applied AI roles (incl. India)"],"verdict":"Realistic path","hl":true}]}
```

> [!INTERVIEW] "Why OpenAI?"
> Name specific recent work related to the team (the guide asks you to read their latest updates), connect it to something you built, and say what you would want to work on. Generic "AGI is exciting" answers give no signal.

> [!REMEMBER]
> - Official flow: résumé → intro → skills assessment → 4–6 h finals → decision, about a week per step.
> - Practical multi-part coding; finish all parts with tests.
> - Residency not open as of Dec 2026; India roles want production AI experience: build toward it.

### Check yourself
- What does OpenAI mean by "high potential"? :: People who have shown they can ramp up quickly in a new domain and produce results.
- What four things does OpenAI look for in engineering interviews? :: Well-designed solutions, high-quality code, optimal performance and good test coverage.
- How long are OpenAI's final interviews? :: Typically 4–6 hours with 4–6 people over 1–2 days, virtual by default.
- What is the status of the OpenAI Residency as of 9 December 2026? :: 2026 applications closed, and the residency URL now redirects to the research page; no 2027 cycle is visible.

### Flashcards
- Playbook: OpenAI skills assessment formats? :: Pair coding, take-home projects, technical tests; varies by team.
- Playbook: OpenAI coding style (reports)? :: Practical multi-part builds (KV store, spreadsheet, iterators), refactoring and debugging.
- Playbook: OpenAI on AI tools in interviews? :: Some formats allow them, some don't; prep materials say which; ask the recruiter.
- Playbook: OpenAI India roles? :: Applied AI Engineer / Architect in Delhi; need enterprise production AI experience.
- Playbook: OpenAI prep reading (official)? :: Charter, research and blog posts; Deep Learning Book; Spinning Up in Deep RL.

# 8. Anthropic
<!-- mins: 11 | tags: playbook, anthropic, ai-labs -->

> [!TLDR]
> Anthropic says it cares "about what you can do, not where you learned to do it": about half its technical staff had no prior ML experience, and it asks you to put independent research, blog posts and open source at the top of your resume. Interviews run on Google Meet with live coding in Colab or CodeSignal; candidates describe practical, progressively harder build tasks and a standalone values interview. The Fellows programme needs US, UK or Canadian work authorisation, so from India the realistic routes are the Bengaluru office's roles or building a public track record.

> [!DEF] Values interview
> A dedicated interview round that tests whether your past behaviour and judgement match a company's stated principles, for example honesty, low ego or putting the mission first, through probing questions about real situations.

> [!DEF] AI safety
> The field of research and engineering aimed at making AI systems reliably do what their developers and users intend and at preventing harmful behaviour, including as systems become more capable.

> [!DEF] Anthropic Fellows Program
> A funded programme in which engineers and researchers, not necessarily with a PhD or ML background, work on AI safety research projects with Anthropic mentors for several months.

> [!DEF] Work authorisation
> The legal right to be employed in a particular country, such as citizenship, permanent residency or a work visa; some roles require you to hold it already because the employer will not sponsor a visa.

## What Anthropic says (primary)

From [anthropic.com/careers](https://www.anthropic.com/careers) and its [AI guidance for candidates](https://www.anthropic.com/candidate-ai-guidance) (updated 10 Jul 2025), accessed 9 Dec 2026:

- "About half our technical staff had no prior ML experience; about half have PhDs, but plenty of brilliant colleagues never went to college."
- "If you've done interesting independent research, written a thoughtful blog post, or contributed to open source, put that at the top of your resume."
- "If you have an engineering background, apply as an engineer." Engineers author papers, often as first author.
- Interviews on Google Meet; technical roles use **Colab and CodeSignal**; "You can look things up—just be comfortable with basic syntax and standard libraries."
- **AI use:** draft your resume yourself, then refine with Claude; no AI in take-homes or live interviews unless they say so.
- No internships; you can reapply after **12 months** (sooner if something material changes); they cannot give interview feedback.

```diagram
{"type":"mindmap","center":"Anthropic principles","branches":[
 {"label":"Mission","items":["Put the mission first","Act for the global good"]},
 {"label":"Safety","items":["Race to the top on safety","Hold light and shade"]},
 {"label":"Craft","items":["Do the simple thing that works","Empirical, iterate"],"hl":true},
 {"label":"People","items":["Helpful, honest, harmless","High-trust, low-ego","Be good to users"]}]}
```

The principles above are quoted from the careers page; the values interview probes whether your stories actually show them.

## What candidates report

Summaries of candidate reports describe ([Interview Query, Nov 2026](https://www.interviewquery.com/guides/anthropic-software-engineer); [Final Round AI, Nov 2026](https://www.finalroundai.com/blog/anthropic-interview-process); secondary):

- A **~90-minute CodeSignal assessment** with progressively harder levels, building something like an in-memory database or a banking system in Python; many rejections happen here, so speed and clean, complete code matter.
- **Live rounds** that feel like real work: a (concurrent, rate-limited) web crawler, async Python, turning profiler samples into events.
- **System design** with an LLM flavour, for example batching inference requests on a GPU ([Penn Career Services, Jun 2026](https://careerservices.upenn.edu/blog/2026/06/25/45-ai-engineer-interview-questions-answers-2026-guide/)).
- A **standalone values interview**, described as a frequent point of rejection.

> [!KEY] Anthropic's coding is Python and practical
> Your DSA is in C++, which is fine for classic loops. For Anthropic (and OpenAI) build Python fluency: classes, dataclasses, dict/heap/deque idioms, `asyncio`, writing tests fast. The Python-for-ML track plus one "build a small system" session a week covers it.

> [!DEF] Calibrated uncertainty
> Stating how confident you are in a belief so that your confidence matches how often you turn out to be right, and saying plainly where you do not know.

> [!PITFALL] Performing a safety opinion
> The values round is not a quiz on the "right" view of AI risk. Interviewers listen for honesty, calibrated uncertainty, changing your mind on evidence, and ego-free disagreement. Read their published views, form your own, and say where you are unsure.

## Routes in from India, verified

```diagram
{"type":"compare","title":"Anthropic routes for an India-based engineer","cols":[
 {"title":"Fellows programme","points":["Funded safety research with mentors","No PhD or ML experience needed","Needs US/UK/Canada work authorisation","No visa sponsorship for fellows"],"verdict":"Not open to you now"},
 {"title":"Bengaluru office","points":["Opened 16 Feb 2026","Hiring local talent","Focus: applied AI for enterprises"],"verdict":"Watch roles; match JD"},
 {"title":"Public track record","points":["Open source in LLM or eval tooling","Write-ups of real experiments","Reapply rules: 12 months"],"verdict":"Best long-run route","hl":true}]}
```

- **Fellows:** the programme funds engineers and researchers to work on safety research with Anthropic mentors; "You don't need a PhD, prior ML experience, or published papers" ([Anthropic alignment blog](https://alignment.anthropic.com/2025/anthropic-fellows-program-2026/)). But the 2026 application page states fellows need full-time work authorisation in the UK, US or Canada and that Anthropic cannot sponsor visas for fellows. Re-check if that changes.
- **Bengaluru:** Anthropic opened its first India office on 16 Feb 2026, led by MD Irina Ghose, hiring locally and focused on applied AI for enterprise customers ([Gadgets 360](https://www.gadgets360.com/ai/news/anthropic-first-indian-office-bengaluru-open-hiring-local-talent-11010763); [Deccan Herald](https://www.deccanherald.com/business/companies/anthropic-opens-office-in-bengaluru-to-hire-local-talent-3901037)). Check which engineering roles are listed and their experience bar.
- **Public work:** the careers page's own advice. The Fellows posting's "preferred" list also mentions open-source contributions in LLM- or security-adjacent repositories.

> [!INTERVIEW] A values question to rehearse
> "Tell me about a time you changed your mind because of evidence." Give the belief, the evidence, what you did next, and what it cost you. Then one sentence on what you learned about your own judgement.

> [!REMEMBER]
> - "What you can do, not where you learned": put independent work at the top of the resume.
> - Python, practical, progressively harder builds; a standalone values round.
> - Fellows needs US/UK/Canada work authorisation; from India: Bengaluru roles or public work, reapply after 12 months.

### Check yourself
- What does Anthropic's careers page say about prior ML experience? :: About half its technical staff had no prior ML experience.
- What should go at the top of your resume, per Anthropic? :: Independent research, thoughtful blog posts or open-source contributions, if you have them.
- What is Anthropic's rule on AI use during live interviews? :: No AI assistance unless they explicitly say it is allowed.
- Why is the Fellows programme not a route for you right now? :: Fellows need full-time work authorisation in the UK, US or Canada, and Anthropic does not sponsor visas for fellows.
- What does the values interview listen for? :: Honest, calibrated, evidence-driven judgement and low-ego disagreement, not a rehearsed opinion.

### Flashcards
- Playbook: Anthropic coding tools? :: Colab and CodeSignal over Google Meet; looking things up is allowed.
- Playbook: Anthropic OA (reports)? :: ~90 min CodeSignal, progressive levels building a small system in Python.
- Playbook: Anthropic reapply window? :: 12 months, or sooner if your experience materially changes.
- Playbook: Anthropic India office? :: Bengaluru, opened 16 Feb 2026, applied-AI focus, hiring locally.
- Playbook: "Do the simple thing that works"? :: An Anthropic principle: empirical, simplest solution first, iterate.

# 9. Other strong targets in India
<!-- mins: 9 | tags: playbook, india, targets -->

> [!TLDR]
> Your best first move is a strong engineering role at a company with real scale or real AI work in India, then a lab in 12–24 months. Five buckets: big tech with large India engineering, AI labs' India offices, research programmes, strong product companies, and AI-native startups. Pick by AI exposure and learning, not only by brand, and verify every opening on the company's own careers page.

> [!DEF] Total compensation (TC)
> The full yearly value of a job offer: base salary plus bonuses and the yearly value of stock grants, rather than base salary alone; salary sites such as levels.fyi compare companies on it.

> [!DEF] Machine-coding round
> An interview, common at Indian product companies, in which you build a small working application (such as a parking-lot system) in about 90 minutes, graded on working code, clean structure and extensibility.

> [!DEF] Low-level design (LLD)
> Designing the classes, interfaces and their relationships inside one component or program, as opposed to high-level design of how separate services and databases fit together.

> [!DEF] AI-native startup
> A young company whose core product is built on AI models from day one, for example a model developer or an LLM-based application, rather than one adding AI to an existing product.

## The landscape

```diagram
{"type":"matrix","title":"Buckets, judged for a 1-YOE engineer","rows":["Big tech India","Lab India office","Research programme","Product company","AI-native startup"],"cols":["Pay","AI exposure","1-YOE odds","Lab later"],
 "values":[["High","Med","Med","High"],["High","High","Low","High"],["Mod","High","Low","High"],["Med-High","Varies","Med-High","Med"],["Varies","High","Med","Med-High"]],
 "hl":[[0,3]],"caption":"My qualitative judgement, not data: big tech India is the strongest default; labs are the stretch."}
```

1. **Big tech with large India engineering.** Google (Bengaluru, Hyderabad), Microsoft (Hyderabad, Bengaluru, Noida), NVIDIA (Bengaluru, Hyderabad, Pune), and others with large India centres such as Amazon, Atlassian, LinkedIn, Uber, Adobe, Salesforce and Databricks. Levels.fyi's Greater Bengaluru software-engineer page (self-reported; the company table appears to cover all levels, not just entry) currently lists Broadcom, Airbnb, Rippling, LinkedIn and Atlassian as the top-paying companies by median total compensation ([levels.fyi, 9 Dec 2026](https://www.levels.fyi/t/software-engineer/levels/entry-level/locations/greater-bengaluru)).
2. **AI labs' India offices.** Google DeepMind India (Bengaluru), Anthropic (Bengaluru, from Feb 2026), OpenAI (New Delhi). Mostly research or applied/customer-facing roles with experience bars; read each JD.
3. **Research programmes.** MSR India Research Fellows (lesson 5); Google DeepMind India Pre-Doctoral Researcher (lesson 3). Both verified to have run 2026 cycles; 2027 cycles not yet confirmed.
4. **Strong Indian product companies.** Fast loops, often with a machine-coding or low-level-design round (verify per company); excellent practice and real offers.
5. **AI-native startups** building models or LLM products in India. High AI exposure, variable pay and stability; ask about runway and who you would learn from.

> [!KEY] Choose the job that makes the next job easy
> A frontier lab hire in two years is most likely if your next role puts LLMs, inference, evals or GPU work on your resume, at scale. Weigh "what will I have shipped in 18 months?" above a small pay difference.

## A target list in 30 minutes

```diagram
{"type":"flow","title":"Building the list","gap":[180,92],"nodes":[
 {"id":"a","label":"Long list (60)","sub":"5 buckets","col":0,"row":0},
 {"id":"b","label":"Filter","sub":"open roles at your level","col":1,"row":0},
 {"id":"c","label":"Tier them","sub":"practice / strong / dream","col":2,"row":0,"hl":true},
 {"id":"d","label":"Find a person","sub":"alumni, ex-colleagues","col":2,"row":1},
 {"id":"e","label":"Track in a sheet","sub":"stage, date, next step","col":1,"row":1}],
 "edges":[{"from":"a","to":"b"},{"from":"b","to":"c"},{"from":"c","to":"d"},{"from":"d","to":"e"}],
 "caption":"Thirty companies in three tiers, each with a named person to ask, is a pipeline; a list of logos is not."}
```

- **Practice tier (10):** companies you would genuinely join, with fast loops. Apply first.
- **Strong tier (12):** big tech India teams and top product companies.
- **Dream tier (8):** Google, NVIDIA's AI teams, Microsoft AI teams, DeepMind India, lab India offices; only roles whose JD you meet.

> [!PITFALL] Applying to companies you would not join
> "Practice" interviews only work if the stakes feel real and you would accept the offer. Fake practice applications waste recruiters' time and yours, and an offer you would never take gives you no leverage.

> [!INTERVIEW] "Why our company?"
> Tie three things together: what they build, what you have built that is adjacent, and what you want to learn there. For India offices of global companies, also know which product lines the India site owns.

> [!REMEMBER]
> - Five buckets; big tech India is the strongest default, labs are the stretch.
> - Choose the role that puts LLM, inference, eval or GPU work on your resume.
> - Thirty companies in three tiers, each with a named person.

### Check yourself
- What are the five buckets of targets in India? :: Big tech with large India engineering, AI labs' India offices, research programmes, strong Indian product companies, and AI-native startups.
- What criterion should dominate the choice of your next job? :: What it will let you ship in 18 months that makes a lab hire likely (LLMs, inference, evals, GPU work at scale).
- Why apply only to practice companies you would actually join? :: Real stakes make the practice real, and only a genuine offer gives negotiation leverage.
- How many companies per tier does the list use? :: About 10 practice, 12 strong and 8 dream.

### Flashcards
- Playbook: strongest default target for 1 YOE in India? :: A big-tech India engineering team with AI or systems exposure.
- Playbook: the three tiers? :: Practice (real but fast loops), strong (big tech/top product), dream (labs, top AI teams).
- Playbook: India research programmes? :: MSR India Research Fellows; GDM India Pre-Doctoral Researcher (verify 2027 cycles).
- Playbook: next-job selection rule? :: Pick the job that makes the lab job easy: LLM/inference/eval/GPU work on your resume.


# 10. The pattern method for DSA, done right
<!-- mins: 11 | tags: playbook, dsa, method -->

> [!TLDR]
> Learning about 30 patterns through about 175 curated problems is the right core, and the evidence agrees: quality and difficulty beat volume. But patterns alone fail in three places: problems that combine patterns, the new practical and AI-assisted rounds, and performing under a clock while talking. Add timed re-solves, a weekly mixed drill, a weekly "build a small system" session, and mocks.

> [!DEF] Problem-solving pattern
> A reusable algorithmic technique, such as two pointers, sliding window or topological sort, that solves a whole family of interview problems sharing the same underlying structure.

> [!DEF] Correlation coefficient
> A number from −1 to 1 measuring how closely two quantities move together in a straight-line way: 0 means no linear relationship and 1 a perfect one. Its square is roughly the share of one quantity's variation the other explains.
> *Example:* a correlation of 0.27 explains only about 7% (0.27²) of the variation.

> [!DEF] Mixed drill
> A practice session of problems from many different patterns in random order, with no chapter title to hint at the method, so you practise recognising which pattern each problem needs (interleaved practice).

> [!DEF] Spaced re-solve
> Solving a problem again from a blank editor after growing gaps (for example 1, 3 and 7 days), which turns having seen a solution into being able to produce it.

## The evidence for a few patterns

- interviewing.io (2024, almost 700 users matched with interview data): problems solved correlated about **0.27** with interview performance; most top performers stopped around **500** problems with marginal gains beyond; and harder problems helped more per problem (in their model about 233 mediums matched the benefit of 100 hards) ([interviewing.io](https://interviewing.io/blog/how-well-do-leetcode-ratings-predict-interview-performance)).
- Curated lists exist because coverage beats count: [Grind 75](https://www.techinterviewhandbook.org/grind75) (Yangshun Tay, author of the Tech Interview Handbook) and similar lists pick fewer than 200 problems on purpose.
- The app's "How to practise DSA" lesson covers the learning science: experts sort problems by deep structure, and spaced re-solves turn "seen it" into "can produce it".

> [!KEY] A modest correlation is a warning, not a licence
> A correlation of about 0.27 means problem count explains little of who passes. What you do *with* each problem (struggle, name the pattern, re-solve, explain out loud) matters more than how many you touch.

## The method, as a loop

> [!DEF] Loop invariant
> A condition about an algorithm's variables that holds before a loop starts and after every iteration; stating it explains why the algorithm is correct and makes variants easy to adapt.
> *Example:* in a sliding window for "longest substring without repeats", the window never contains a repeated character.

```diagram
{"type":"cycle","title":"One pattern, start to finish","center":"per pattern","items":["Learn the template + invariant","3-5 problems, struggle first",{"label":"Re-solve day 1, 3, 7","hl":true},"Mixed drill (interleaved)","Timed, out loud","Mock"],"caption":"The highlighted step is where most people cut corners and where most of the retention comes from."}
```

## Mapped to this app's DSA Patterns track

| When | DSA Patterns lessons | Notes |
|---|---|---|
| 9–22 Dec | 1–18: crack-unseen method, two pointers, sliding window (both), prefix sums, hashing, binary search (both), monotonic stack/deque, intervals, heaps, fast/slow, linked lists, cyclic sort, tree DFS/BFS, BST | Highest-frequency patterns first |
| 23–30 Dec | none | Away. Ten minutes of cards if you like |
| 31 Dec – 17 Jan | 19–31: graph BFS/DFS, topological sort, union-find, shortest paths and MST, backtracking, greedy, DP 1–4, tries, design-type DSA | Heaviest patterns; keep re-solves of 1–18 running |
| Weekly from Jan | 33: Pattern recognition drill | Interleaved practice: name the pattern before coding |
| Optional | 32: Segment and Fenwick trees | Rare at early-career level; skip unless ahead |

## Where patterns alone break

```diagram
{"type":"compare","title":"Patterns alone vs patterns done right","cols":[
 {"title":"Patterns alone","points":["Recognise, then freeze on combos","Solve silently, untimed","Only LeetCode-shaped inputs","Never read others' code","No idea how you do under pressure"],"verdict":"Familiarity"},
 {"title":"Done right","points":["Mixed drills for combined patterns","Timed and narrated weekly","Weekly practical build with tests","Debug and extend unfamiliar code","Mocks from week 1"],"verdict":"Interview performance","hl":true}]}
```

1. **Combined patterns.** Real mediums often chain two ideas (binary search on the answer plus a greedy check; BFS plus a heap). Mixed drills (lesson 33) train recognition without the chapter title as a hint.
2. **Practical and AI-era rounds.** OpenAI and Anthropic ask you to build small systems in stages; Meta's AI round and Google's code-comprehension pilot start from existing code. None is a pattern problem.
3. **Performance under a clock.** Meta expects about two problems in about 40 minutes. Speed only comes from timed practice.
4. **Shallow matching.** Recognising "sliding window" without the invariant ("the window always satisfies X") leads to wrong code on variants. Write the invariant in your error log.

## The weekly practical session (90 minutes, Python)

> [!DEF] Time to live (TTL)
> A lifetime attached to a stored item, after which it expires and is treated as deleted; caches and key-value stores use it to drop stale data automatically.

> [!DEF] Token bucket
> A rate-limiting algorithm in which a bucket refills with tokens at a fixed rate up to a maximum; each request spends one token and is rejected or delayed when the bucket is empty, allowing short bursts but a capped average rate.

Pick one per week, write it with tests, in stages:

- An in-memory key-value store; then add TTL; then transactions (begin, commit, rollback).
- A rate limiter class (token bucket), then per-user limits, then a sliding-window variant (see the system design "Rate limiting algorithms" lesson).
- An LRU cache, then with expiry (DSA Patterns lesson 31).
- A log parser that turns raw lines into start/end events, then handles out-of-order input.
- A crawler with bounded concurrency using `asyncio`, then retries and politeness.

> [!PITFALL] Counting problems instead of re-solves
> If your re-solve queue is growing, stop adding new problems. A problem you cannot re-solve from a blank editor on day 7 is not yet a skill.

> [!INTERVIEW] Name the pattern out loud
> "The constraint n ≤ 10⁵ rules out O(n²); the contiguous-subarray shape suggests a sliding window, and the invariant is that the window never contains a repeated character." That one sentence earns most of the problem-solving signal before you write code.

> [!DEEP] Why hard problems pay more
> Hard problems usually combine patterns or require proving an invariant, which is exactly the transfer skill interviews probe. Once mediums in a pattern flow, do one hard from that pattern with a 45-minute limit. Do not start with hards: without the base patterns they become solution-reading, which builds little.

> [!REMEMBER]
> - Patterns + struggle + day 1/3/7 re-solves + interleaved drills + timed + mocks.
> - Patterns don't cover combos, practical builds, code reading or the clock: train each explicitly.
> - One 90-minute Python practical build a week, with tests, in stages.

### Check yourself
- What did interviewing.io find about problem count and interview performance? :: A modest correlation (about 0.27), diminishing returns past about 500 problems, and harder problems worth more per problem.
- Name three places where the pattern method alone breaks. :: Problems combining patterns, practical/AI-assisted rounds that start from code or require building, and performance under time pressure while talking.
- Which DSA Patterns lessons belong to 31 Dec – 17 Jan? :: Lessons 19–31: graphs, topological sort, union-find, shortest paths, backtracking, greedy, DP 1–4, tries and design-type DSA.
- What is the weekly practical session? :: A 90-minute Python build of a small system (KV store, rate limiter, LRU with TTL, crawler) with tests, extended in stages.

### Flashcards
- Playbook: interviewing.io problem-count finding? :: Correlation ~0.27 with performance; diminishing returns past ~500; hards worth more.
- Playbook: the pattern loop? :: Template + invariant → 3-5 problems → re-solve day 1/3/7 → mixed drill → timed → mock.
- Playbook: why mixed drills? :: Real problems don't come labelled; interleaving trains pattern recognition and combinations.
- Playbook: weekly practical build examples? :: KV store with TTL and transactions, rate limiter, LRU with expiry, log-to-events parser, asyncio crawler.
- Playbook: when to add hard problems? :: After mediums in that pattern flow; one hard per pattern, 45-minute limit.

# 11. System design at 1–2 years of experience
<!-- mins: 9 | tags: playbook, system-design -->

> [!TLDR]
> At your level, many loops have no dedicated design round (Google L3, Microsoft entry level), some have one from the next level up (Meta E4, Microsoft SDE-II), and AI labs report design rounds with an LLM flavour. The bar is breadth, not depth: drive requirements, API, data model and a complete simple design, then respond well when the interviewer steers. Six standard case studies plus two AI ones, timed and out loud, is enough.

> [!DEF] System design interview
> An open-ended interview, usually 45 to 60 minutes, in which you design a large software system from vague requirements and are graded on clarifying needs, choosing components and explaining trade-offs.

> [!DEF] High-level design
> The big-picture architecture of a system: its main services, databases, caches and queues and how requests and data flow between them, without the internal code structure of each part.

> [!DEF] Deep dive (design interview)
> The later part of a design interview where you zoom into one or two components, such as the database schema or the cache, and discuss details, scaling limits and failure cases.

> [!DEF] Case study (system design)
> A standard design problem, such as a URL shortener or chat app, practised end to end as a full mock interview and then compared with a reference solution.

## Who tests what at your level

| Company | Design at early career | Source |
|---|---|---|
| Google | Usually from L5; L3 is coding-heavy | [TechScreen, secondary](https://techscreen.app/articles/google-technical-interview-process-2026) |
| Meta | From E4 | Meta loop guide; candidate reports |
| Microsoft | Dedicated round mainly SDE-II and up | [secondary](https://tryrehearsal.ai/blog/microsoft-india-interview-complete-guide-2026) |
| NVIDIA | Mid/senior, team-dependent | [TechScreen, secondary](https://techscreen.app/articles/nvidia-technical-interview-process-2026) |
| OpenAI, Anthropic | Reported in loops, often LLM-flavoured | candidate-report guides (lessons 7–8) |
| Indian product companies | Often LLD / machine coding | verify per company |

> [!KEY] Design can decide your level
> Even when a design round is optional at your level, doing well in one can support a higher level (Meta E4 rather than E3, Microsoft SDE-II rather than SDE). That is reported by candidates rather than documented, but it is a reason not to skip design.

## What "good" looks like at mid-level

Hello Interview's level guide says mid-level candidates should show **breadth**, with "limited" expected depth; they should drive the early parts (requirements, API, schema, high-level design) while the interviewer often steers the later deep dives ([Hello Interview](https://www.hellointerview.com/blog/the-system-design-interview-what-is-expected-at-each-level), 2023).

```diagram
{"type":"compare","title":"The bar by level","cols":[
 {"title":"Mid-level (your target)","points":["Drive reqs, API, schema, high-level","Complete but simple design","One or two trade-offs, said clearly","Respond well to hints"],"verdict":"Breadth","hl":true},
 {"title":"Senior","points":["Find the hard parts unprompted","Deep dives with numbers","Failure modes, scaling paths","Lead the whole conversation"],"verdict":"Depth + leadership"}]}
```

## The minimum set (from this app)

```diagram
{"type":"mindmap","center":"Design prep to mid-Jan","branches":[
 {"label":"Fundamentals","items":["Estimation","Caching 1-2","SQL vs NoSQL","Replication, sharding","Queues"]},
 {"label":"Classic cases","items":["URL shortener","Rate limiter","Notifications","News feed","Chat"],"hl":true},
 {"label":"AI cases","items":["LLM chat service","RAG document Q&A"]},
 {"label":"APIs","items":["REST, pagination","Idempotency"]},
 {"label":"LLD (India)","items":["Machine-coding approach","Parking lot","LRU cache"]}]}
```

- **Fundamentals** (`sd-fundamentals`): estimation, caching, databases, replication, sharding, queues, API design, rate limiting.
- **Six classic cases** (`sd-case-studies`): URL shortener, rate limiter, notification system, news feed, chat, plus one of typeahead or ticket booking.
- **Two AI cases**: "LLM chat service at scale (ChatGPT-like)" and "RAG document Q&A system". These double as ML-interview prep and are where your AI interest shows.
- **LLD** (`oop-lld`): "How to approach an LLD or machine-coding interview" plus two case studies, for Indian product companies.

> [!PITFALL] Reading case studies instead of attempting them
> Reading a reference design feels like progress but builds recognition, not production. Use the start-here routine: 35-minute attempt out loud, then compare.

> [!DEF] Idempotent operation
> An operation that has the same effect whether it runs once or several times, so retries and duplicate messages cause no extra harm.
> *Example:* "mark order 42 as paid" is idempotent; "add ₹100 to the balance" is not.

> [!DEF] At-least-once delivery
> A messaging guarantee that every message will be delivered, but possibly more than once (for example after a retry), so consumers must tolerate duplicates.

> [!INTERVIEW] The sentence that earns design points
> "I'll use X because requirement Y, and the cost is Z." For example: "I'll put a queue between upload and processing because uploads spike; the cost is at-least-once delivery, so the worker must be idempotent."

> [!REMEMBER]
> - At 1 YOE: breadth, a complete simple design, one or two trade-offs, good use of hints.
> - Six classic + two AI case studies, timed and out loud.
> - LLD for Indian product companies; design performance can lift your level.

### Check yourself
- At which levels do Meta and Microsoft typically add a dedicated design round? :: Meta from E4; Microsoft mainly from SDE-II.
- What does Hello Interview say mid-level candidates should drive? :: The early parts: requirements, API, schema and the high-level design; the interviewer often steers deep dives.
- Which two AI case studies in the app should you do? :: LLM chat service at scale and RAG document Q&A.
- Why not skip design at 1 YOE? :: Some loops include it, labs report LLM-flavoured design rounds, and doing well can support a higher level.

### Flashcards
- Playbook: mid-level design bar? :: Breadth; complete simple design; 1-2 clear trade-offs; respond well to hints.
- Playbook: minimum case studies? :: URL shortener, rate limiter, notifications, news feed, chat (+1), plus LLM chat and RAG Q&A.
- Playbook: design decision formula? :: Choice + because (requirement) + cost.
- Playbook: Indian product-company design round? :: Often LLD / machine coding; verify per company.

# 12. ML and AI-engineer interviews
<!-- mins: 12 | tags: playbook, ml, genai -->

> [!TLDR]
> "ML interview" means at least five round types: ML coding from scratch, ML fundamentals, ML system design, LLM application design, and research or paper discussions, with inference/serving design for infrastructure roles. At one year of experience and starting ML from zero, the most reachable ML-flavoured role is **AI engineer** (LLM applications, RAG, evals) built on your SWE strengths; research-engineer loops need ML fundamentals and maths you will build through 2027.

> [!DEF] Machine learning engineer (MLE)
> An engineer who builds and runs systems that train, deploy and monitor machine-learning models in production, covering data pipelines, features, training, evaluation and serving.

> [!DEF] ML system design interview
> A design interview about an end-to-end machine-learning product, such as a feed ranker or fraud detector: framing the problem, data and features, model choice, offline and online evaluation, serving and monitoring.

> [!DEF] Retrieval-augmented generation (RAG)
> A way of building an LLM application in which a search step first retrieves relevant passages from your own documents and passes them to the language model, so answers are grounded in those sources.

> [!DEF] Evals (LLM evaluation)
> Systematic tests of an AI system's quality: a fixed set of inputs with expected answers or grading rules, run after every change and scored automatically or by reviewers, instead of judging by a few hand-picked examples.

## Four role families

```diagram
{"type":"matrix","title":"Which rounds each role tends to have","rows":["AI engineer","ML engineer","Research eng.","ML infra / GPU"],"cols":["DSA","ML coding","ML theory","ML sys design","LLM app design","Serving"],
 "values":[["Yes","Some","Light","Some","Core","Some"],["Yes","Yes","Yes","Core","Some","Some"],["Yes","Core","Core","Some","Some","Light"],["Yes","Some","Light","Light","Light","Core"]],
 "hl":[[0,4]],"caption":"Tendencies synthesised from company guides and candidate reports; the highlighted cell is your most reachable entry point."}
```

- **AI engineer / applied AI:** builds LLM products: retrieval, tools, agents, evaluation, latency and cost. Prep guides note that at most companies this is a SWE or ML loop with retrieval, serving and agent questions added ([Penn Career Services, Jun 2026](https://careerservices.upenn.edu/blog/2026/06/25/45-ai-engineer-interview-questions-answers-2026-guide/)).
- **ML engineer:** classic ML plus pipelines: features, training, offline/online evaluation, monitoring.
- **Research engineer:** implements and scales research. DeepMind RE reports: coding that runs, ML fundamentals, maths and probability, ML design (lesson 3).
- **ML infrastructure / GPU:** serving, batching, kernels, distributed training (NVIDIA, lab infra teams).

## The round types and where the app covers them

| Round | What it looks like | Track / lesson |
|---|---|---|
| ML coding | Implement logistic regression, softmax + cross-entropy, k-means, an MLP's backward pass, attention, in NumPy or PyTorch, in 45 minutes | `ml-coding` drills; `genai-llms` "Self-attention step by step" |
| ML fundamentals | Bias–variance, regularisation, metrics, leakage, calibration | `ml-foundations` and its rapid-fire lesson |
| ML system design | Frame the problem, data, features, model, offline/online evaluation, serving, monitoring | `applied-ml` "The ML system design interview framework" |
| LLM app design | RAG, tools/agents, evals, guardrails, latency and cost | `genai-llms` RAG 1–2, "Evaluating LLMs"; `sd-case-studies` RAG Q&A |
| Serving / inference | Batching, KV cache, quantization, GPU utilisation | `genai-llms` "Inference 2"; `ai-frontier` inference frontier |
| Research discussion | Walk through a paper or your own experiment: question, method, what failed, next step | `ai-frontier` papers lessons; your project write-up |

> [!DEF] Golden set
> A hand-checked collection of test questions with known correct answers (or source passages), used as a fixed benchmark for an AI system.

> [!DEF] Recall@k
> A retrieval metric: the fraction of test questions for which a correct passage appears among the top k results the search returns.
> *Example:* recall@5 = 0.8 means the right passage was in the top 5 for 80 of 100 questions.

> [!DEF] Faithfulness
> In LLM evaluation, the degree to which a generated answer is supported by the retrieved sources it was given, with no added unsupported claims.

> [!KEY] Evals are the AI-engineer differentiator
> Anyone can wire a retriever to an LLM. Interviewers listen for how you would know it works: a labelled question set, retrieval metrics (recall@k), answer-level checks (faithfulness, correctness), an error analysis loop, and tracking latency and cost per query. Retrieval and generation fail independently, so measure them separately.

## An LLM application design answer, layer by layer

```diagram
{"type":"stack","title":"Answer skeleton: design a RAG assistant","layers":[
 {"label":"Monitoring: quality drift, cost, latency, abuse","tag":"7"},
 {"label":"Evaluation: golden set, recall@k, faithfulness, A/B","tag":"6","hl":true},
 {"label":"Guardrails: injection, PII, refusals, citations","tag":"5"},
 {"label":"Generation: prompt, model choice, streaming","tag":"4"},
 {"label":"Retrieval: chunking, hybrid search, reranking","tag":"3"},
 {"label":"Data: sources, freshness, permissions","tag":"2"},
 {"label":"Requirements: users, scale, latency, cost budget","tag":"1"}],
 "side":[{"label":"Where seniority shows","from":0,"to":2}]}
```

## Being honest about level

You are starting ML from zero in December. By mid-January you can credibly discuss LLM basics, RAG and evaluation, and implement simple models from scratch. You will not pass a research-engineer ML-depth round by then, and that is fine: in 2027 apply for SWE roles on AI teams and AI-engineer roles, and let your projects carry the ML signal while depth grows.

> [!PITFALL] Listing ML courses as experience
> Courses and certificates carry little weight. One project with a measured result, a clear write-up and code someone can run says more than ten certificates. See lesson 14 for three projects mapped to this app's tracks.

> [!INTERVIEW] "Walk me through a project"
> Question → baseline → what you changed → how you measured it → what surprised you → what you would do next. If you cannot name your baseline and your metric, the interviewer will assume there were none.

> [!DEEP] ML coding rounds reward numerical hygiene
> Stable softmax (subtract the row max), log-sum-exp for cross-entropy, gradient checks by central differences, correct shapes with broadcasting, and a sanity check such as "initial loss ≈ ln(C)" are what separate a pass from a hire in from-scratch rounds. The `ml-coding` drills practise exactly these.

> [!REMEMBER]
> - Five round types (+ serving): ML coding, fundamentals, ML system design, LLM app design, research discussion.
> - Your entry point: AI engineer / SWE on an AI team, with evals as the differentiator.
> - Projects with baselines and metrics carry the ML signal while depth grows.

### Check yourself
- Name the main ML/AI round types. :: ML coding from scratch, ML fundamentals, ML system design, LLM application design, research/paper discussion, and serving/inference design for infra roles.
- Which ML-flavoured role is most reachable for you in 2027 and why? :: AI engineer (or SWE on an AI team): it builds on SWE strengths, and LLM apps plus evals can be learned and demonstrated through projects quickly.
- What do interviewers listen for in an LLM app design? :: How you would know it works: golden sets, retrieval metrics, answer checks, error analysis, and latency/cost tracking, plus guardrails.
- What structure should a project walkthrough follow? :: Question, baseline, change, measurement, surprise, next step.

### Flashcards
- Playbook: four ML role families? :: AI engineer, ML engineer, research engineer, ML infra/GPU.
- Playbook: AI-engineer differentiator? :: Evaluation: golden set, recall@k, faithfulness, error analysis, cost and latency.
- Playbook: RAG design layers? :: Requirements, data, retrieval, generation, guardrails, evaluation, monitoring.
- Playbook: ML coding hygiene? :: Stable softmax, log-sum-exp, gradient check, shape discipline, initial loss ≈ ln(C).
- Playbook: project walkthrough order? :: Question → baseline → change → metric → surprise → next step.

# 13. Behavioural and values rounds at AI labs
<!-- mins: 10 | tags: playbook, behavioral, values -->

> [!TLDR]
> Every company has a behavioural round, and AI labs add a values or mission round that can veto a strong technical performance. They listen for the same things in different words: ownership, honesty about failure, changing your mind on evidence, disagreeing without ego, and a real (not performed) understanding of the mission. Build a bank of 6–8 stories now, each mapped to several themes.

> [!DEF] STAR method
> A four-part structure for telling a true work story in a behavioural interview: Situation (brief context), Task (your responsibility), Action (what you did and why) and Result (the outcome, measured if possible).

> [!DEF] Story bank
> A prepared set of about 6 to 8 true, rehearsed work stories, each mapped to several common question themes so that together they cover most behavioural questions.

> [!DEF] Emergent leadership
> Leading without a formal title: stepping up to coordinate, unblock or improve something when the situation needs it, then stepping back. Google looks for it in early-career candidates.

> [!DEF] Mission (company)
> An organisation's stated long-term purpose, such as an AI lab's goal for how advanced AI should be built and deployed; mission questions test whether you understand it and have an honest view of it.

## Same round, different names

| Company | Round | What it says it values |
|---|---|---|
| Google | Googleyness and Leadership | Emergent leadership, comfort with ambiguity, humility |
| Google DeepMind | Competency-based, STAR recommended; finals on mission and values | [DeepMind PDF](https://storage.googleapis.com/deepmind-media/DeepMind.com/Assets/Docs/interviewing-at-google-deepmind.pdf) |
| Meta | 45-minute behavioural | Ambiguity, conflict, growth, results (Meta guide) |
| Microsoft | Throughout + AA round | Growth mindset, STAR ([Microsoft](https://careers.microsoft.com/v2/global/en/hiring-tips/interview-tips.html)) |
| OpenAI | Woven through calls and finals | Collaboration, communication, openness to feedback, mission ([guide](https://openai.com/interview-guide/)) |
| Anthropic | Standalone values interview (reported) | Principles on the [careers page](https://www.anthropic.com/careers) |

## The story bank

```diagram
{"type":"matrix","title":"6 stories x 6 themes: aim for 2+ ticks per theme","rows":["S1 Prod bug I owned","S2 Disagreed with lead","S3 Intern project","S4 Learned ML fast","S5 Missed a deadline","S6 Helped a teammate"],"cols":["Ownership","Conflict","Failure","Ambiguity","Learning","Impact"],
 "values":[["✓","","","✓","","✓"],["","✓","","✓","",""],["✓","","","✓","✓","✓"],["","","","✓","✓",""],["✓","","✓","","✓",""],["","✓","","","","✓"]],
 "hl":[[4,2]],"caption":"Placeholder stories: replace with yours. 'Failure' usually has the fewest ticks; that is the gap to fill first."}
```

- **Source material at 1 YOE:** the internship, six months full-time, side projects, college team work. Small scope is fine; interviewers grade the reasoning, not the size.
- **Each story:** situation (two sentences), your specific actions (most of the time), a measurable result, what you learned. The app's `behavioral` track covers STAR and the story bank in detail.
- **Two minutes each**, then let them dig. Know the follow-ups: "what would you do differently?", "what did your manager think?"

> [!KEY] Values rounds test judgement under uncertainty
> The strongest stories show a decision with incomplete information, the trade-off you weighed, and how you updated afterwards. That maps directly onto Anthropic's "do the simple thing that works" and "hold light and shade", OpenAI's "openness to feedback", and Google's "comfort with ambiguity".

## The mission question

AI labs will ask why you want to work on AI at *this* lab. Prepare from primary sources: the [OpenAI Charter](https://openai.com/charter/), Anthropic's [principles](https://www.anthropic.com/careers), DeepMind's stated mission. Then form a view you can defend and say where you are uncertain.

```diagram
{"type":"compare","title":"Mission answers","cols":[
 {"title":"Weak","points":["\"AI is the future\"","Repeats the website","No view on risks","Could be said to any lab"],"verdict":"No signal"},
 {"title":"Strong","points":["A specific piece of their work you used or studied","What you built because of it","An honest view on a risk or trade-off","What you want to work on there"],"verdict":"Specific + honest","hl":true}]}
```

> [!PITFALL] Fabricating or inflating
> Anthropic's AI guidance explicitly forbids using AI to "create experiences" you have not had, and every lab digs into follow-ups. An inflated story collapses at the second question. A small true story told precisely beats a big vague one.

> [!INTERVIEW] "Tell me about a failure"
> Choose a real one with consequences (a bug that reached users, a missed estimate). Own it in the first sentence, explain the root cause, the fix, and the process change you made so it could not recur. Never pick a disguised strength.

> [!REMEMBER]
> - 6–8 stories, each covering 2–3 themes; fill the "failure" and "conflict" gaps first.
> - Values rounds test judgement under uncertainty and honest updating.
> - Mission answers: specific work, what you built, an honest risk view, what you want to do there.

### Check yourself
- What do behavioural and values rounds across these companies have in common? :: Ownership, honesty about failure, updating on evidence, low-ego disagreement and genuine mission understanding.
- How should a story bank be checked for coverage? :: Map each story to themes in a grid and make sure every theme has at least two stories; fill gaps (often failure and conflict) first.
- What makes a strong mission answer? :: Specific work from that lab, something you built because of it, an honest view on risks or trade-offs, and what you want to work on there.
- Why is inflating a story especially risky at AI labs? :: Interviewers dig with follow-ups, and Anthropic's guidance explicitly forbids AI-created experiences; inflated stories collapse quickly.

### Flashcards
- Playbook: story bank size and rule? :: 6-8 stories; every theme covered by at least two.
- Playbook: themes to cover? :: Ownership, conflict, failure, ambiguity, learning, impact.
- Playbook: Google's behavioural round? :: Googleyness and Leadership (emergent leadership, ambiguity, humility).
- Playbook: Microsoft's cultural focus? :: Growth mindset, answered with STAR.
- Playbook: failure-story structure? :: Own it in sentence one → root cause → fix → process change.


# 14. Getting the interview: resume, referrals, outreach and projects
<!-- mins: 14 | tags: playbook, resume, referrals, projects -->

> [!TLDR]
> Referrals and direct notes to hiring managers beat cold applications per attempt, though cold applications still produce many hires through sheer volume. Build a one-page resume whose top third says "engineer who ships and measures", ask warm contacts for referrals with a paste-ready blurb, email hiring managers with common ground, proof and a small ask, and build three public projects mapped to this app's ML tracks.

> [!DEF] Warm referral
> A referral from someone who actually knows you or your work and can vouch for you; a cold referral, from a stranger who has never discussed your work, carries much less weight.

> [!DEF] Cold outreach
> Contacting someone you have no prior connection with, such as a hiring manager, by email or message to ask for a conversation or consideration.

> [!DEF] Inbound application
> An application submitted directly through a company's careers site or job board without a referral or recruiter contact.

> [!DEF] Portfolio project
> A self-directed, public piece of work (code, results and a write-up) built to show specific skills to employers, ideally with a measured outcome others can reproduce.

## What the data says about channels

```diagram
{"type":"compare","title":"Channels, per interviewing.io's survey (~500 engineers)","cols":[
 {"title":"Net effective","points":["1. Warm referrals","2. In-house recruiters reach out","3. Apply online","4. Cold email to hiring managers"],"verdict":"Use all four","hl":true},
 {"title":"Net ineffective","points":["Cold outreach to recruiters","Cold referrals from strangers","Agency recruiters"],"verdict":"Skip"}]}
```

- interviewing.io surveyed about 500 users (mostly 4+ years of experience) on what worked; for juniors their advice is to "take your destiny into your own hands" by reaching out directly to hiring managers ([part 1](https://interviewing.io/blog/how-to-get-in-the-door-at-top-companies-part-1); [part 2](https://interviewing.io/blog/how-to-get-in-the-door-at-top-companies-cold-out-reach-to-hiring-managers-part-2)).
- Ashby's data (applications from 2021 to Q1 2024): **40%** of referred candidates went from application to interview; inbound applications fell to about **2 offers per 1,000** as volume tripled; yet inbound remained the largest source of hires by volume ([Ashby](https://www.ashbyhq.com/talent-trends-report/reports/referrals)).
- So: referrals for your top 10, direct notes for the next 10, and targeted online applications for the rest.

> [!KEY] A referral is a vouch, not a form
> A warm referral works because someone who knows you stakes a little reputation. A stranger clicking "refer" for a resume they have never discussed adds little, which is why cold referrals scored net negative.

## The resume for one year of experience

- **One page**, plain layout, PDF with selectable text ([Tech Interview Handbook resume guide](https://www.techinterviewhandbook.org/resume/)).
- **Top third does the work:** name, GitHub, blog; then your current role with your two strongest bullets. interviewing.io describes one user getting 8 times more interviews after moving his strongest signals to the top and the "buzzword soup" to the bottom (one case, not a study).
- **Bullets as outcomes:** Laszlo Bock's (Google's former SVP of People Operations) formula: *accomplished [X] as measured by [Y], by doing [Z]*.
- **Projects section:** three projects, each with a one-line result and a link. Anthropic asks for independent work at the top; put your best project near the top if it is stronger than your job bullets.
- **Draft it yourself, then refine with AI**: that is literally Anthropic's published guidance.

> [!DEF] p95 latency
> The 95th-percentile response time: 95% of requests finish faster than this value, so it captures the slow experiences that an average hides.

| Before | After (fill in your real numbers) |
|---|---|
| Worked on backend services using Java and Spring Boot | Cut p95 latency of the order-lookup API from [A] ms to [B] ms by adding a read-through cache and batching DB calls ([N] requests/day) |
| Wrote unit tests | Raised test coverage of the payments module from [A]% to [B]%, catching [N] regressions before release |
| Built a chatbot using LLMs | Built a RAG assistant over [corpus]; on a 100-question golden set, recall@5 rose from [A] to [B] with hybrid search + reranking ([link]) |

> [!PITFALL] Inventing numbers
> Use real measurements or describe scale honestly ("used by the 12-person support team daily"). Interviewers ask "how did you measure that?", and a made-up number ends the conversation.

## Scripts you can send this week

**Warm referral ask** (ex-colleague, college senior, friend of a friend you have actually spoken to):

> [!EXAMPLE] Referral ask
> Hi [Name], hope [something specific to them] is going well. I'm applying for [role, job ID/link] at [Company]. In the last year I [one-line proof: shipped X / built Y with result Z]. Would you be comfortable referring me? Here's a 3-line summary you can paste, plus my resume. Completely fine if not, and thanks either way.
>
> *Summary to paste:* [Your name], SWE with ~1 year at [Company] working on [area]. Shipped [X, result]. Built [project, result, link]. Strong in C++ and DSA, learning ML/LLM systems.

**Hiring-manager email** (interviewing.io's structure: common ground, proof, a clear ask; short; first name; a link, not an attachment; do not open with how you found them):

> [!EXAMPLE] Hiring-manager note
> Subject: [Their talk/blog/repo] + [your strongest proof in 6 words]
>
> Hi [First name], your [post/talk/repo on topic] was useful when I [what you did with it]. I'm a SWE with a year at [Company]; recently I [proof with a number] ([link]). Your team's [role] looks like a close match. Would you be open to a 15-minute chat, or could you point me to the right person?

Send one polite follow-up after about a week; then stop.

## Three portfolio projects, mapped to this app

> [!DEF] Ablation
> An experiment that removes or changes one component of a system while keeping everything else fixed, to measure how much that component contributes.
> *Example:* running the same RAG evaluation with the reranker on and off.

```diagram
{"type":"matrix","title":"Who each project speaks to","rows":["P1 Eval-first RAG","P2 GPT + experiment","P3 C++/CUDA inference"],"cols":["AI-eng roles","Lab RE","NVIDIA","Big tech SWE"],
 "values":[["High","Med","Low","Med"],["Med","High","Med","Med"],["Med","Med","High","Med"]],
 "hl":[[0,0]],"caption":"Build P1 first (fastest to signal, fits the GenAI primer); P2 and P3 follow through Q1."}
```

1. **P1: Eval-first RAG over a corpus you know** (by about 31 Jan). Tracks: `genai-llms` "Embeddings and semantic search", "RAG 1", "RAG 2", "Evaluating LLMs"; `sd-case-studies` "RAG document Q&A system". Deliver: a 100-question golden set, recall@k and faithfulness numbers, one ablation (chunk size, hybrid vs dense, reranker on/off), latency and cost per query, a README and a write-up.
2. **P2: GPT from scratch plus one controlled experiment** (February–March). Tracks: `genai-llms` "Build a GPT from scratch", `ml-coding` drills, `llm-training` compute maths. Deliver: a small model trained end to end and one question answered with multiple seeds (for example learned positions vs RoPE, or AdamW vs another optimiser at a fixed token budget), with plots and an honest discussion.
3. **P3: A C++/CUDA inference piece** (March–April). Tracks: `cpp`, `genai-llms` "Inference 2: KV cache, batching and serving", `ai-frontier` "The inference efficiency frontier". Deliver: benchmarked CUDA kernels (reduction, transpose, tiled matmul, fused softmax) or a C++ continuous-batching simulator with KV-cache memory accounting.

Each: public repo, tests, a results table in the README, an 800–1,500-word write-up, a two-minute demo. Small, real open-source contributions (a reproducible bug report, a test, a docs fix) to a library you actually used in P1–P3 add credibility.

> [!INTERVIEW] The project question you will get
> "What was the hardest bug?" Have one per project: the symptom, the wrong hypotheses, the measurement that found it, the fix. This is the "debugging" signal OpenAI and Anthropic loops look for.

> [!REMEMBER]
> - Warm referrals and hiring-manager notes per attempt; targeted online applications for volume.
> - One page; outcomes in the top third; X measured by Y by doing Z; real numbers only.
> - P1 eval-first RAG by end of January; P2 GPT + experiment; P3 C++/CUDA inference.

### Check yourself
- Which channels did interviewing.io's survey find net effective and net ineffective? :: Effective: warm referrals, in-house recruiters reaching out, applying online, cold email to hiring managers. Ineffective: cold outreach to recruiters, cold referrals, agency recruiters.
- What did Ashby's data show about referrals? :: About 40% of referred candidates reached interview, while inbound offer rates fell to about 2 per 1,000; inbound still produced most hires by volume.
- What are the three parts of a good hiring-manager email? :: Common ground, proof you are worth their time, and a clear small ask.
- What is Bock's resume formula? :: Accomplished X as measured by Y, by doing Z.
- Which project comes first and why? :: The eval-first RAG project: fastest to build alongside the GenAI primer, and it signals the evaluation skill AI-engineer roles look for.

### Flashcards
- Playbook: best channels per attempt? :: Warm referrals and direct notes to hiring managers.
- Playbook: why cold referrals fail? :: The referrer can't vouch for you; it adds little signal.
- Playbook: resume top third? :: Name, GitHub/blog, current role and your two strongest outcome bullets.
- Playbook: hiring-manager email rules? :: Short, first name, common ground + proof + small ask, link not attachment, don't open with how you found them.
- Playbook: P1? :: Eval-first RAG: golden set, recall@k, faithfulness, ablation, latency/cost, write-up.
- Playbook: P2? :: GPT from scratch + one controlled experiment with multiple seeds.
- Playbook: P3? :: C++/CUDA kernels or a batching simulator with KV-cache accounting, benchmarked.

# 15. The application calendar through Q1 2027
<!-- mins: 9 | tags: playbook, calendar, planning -->

> [!TLDR]
> Sequence companies from practice to strong to dream so that real interview reps come before the interviews that matter most, and so that offers land within a couple of weeks of each other. Apply to the practice tier before the break, strong-tier with referrals around the 17 January checkpoint, and dream-tier in late January to early February for loops in late February and March.

> [!DEF] Application wave
> A batch of job applications sent together to one tier of companies, timed so that its interviews happen in a planned window relative to the other batches.

> [!DEF] Company tier
> A grouping of target companies by how much an offer matters to you: practice tier (companies you would join, with fast loops, used for early real reps), strong tier, and dream tier (the hardest, most wanted roles).

> [!DEF] Offer deadline
> The date by which a company asks you to accept or decline its offer; aligning deadlines across companies is what lets you compare offers side by side.

> [!DEF] Post-mortem
> A short, blame-free written review after something goes wrong, such as a failed interview, recording what happened, why, and what you will change next time.

## The calendar

```diagram
{"type":"timeline","title":"Pipeline, 9 Dec 2026 to 31 Mar 2027 (day 0 = 9 Dec)","width":520,"lanes":["Prep","Practice tier","Strong tier","Dream tier","Programmes","Offers"],"unit":"days from 9 Dec","max":112,"tick":14,"spans":[
 {"lane":"Prep","start":0,"end":14,"label":"Phase 1"},
 {"lane":"Prep","start":14,"end":22,"label":"Away","kind":"idle"},
 {"lane":"Prep","start":22,"end":39,"label":"Sprint"},
 {"lane":"Prep","start":39,"end":112,"label":"DSA + mocks stay high"},
 {"lane":"Practice tier","start":5,"end":13,"label":"Apply","kind":"comm"},
 {"lane":"Practice tier","start":26,"end":56,"label":"Screens + loops"},
 {"lane":"Strong tier","start":5,"end":14,"label":"Asks","kind":"comm"},
 {"lane":"Strong tier","start":32,"end":46,"label":"Apply","kind":"comm"},
 {"lane":"Strong tier","start":50,"end":88,"label":"Loops"},
 {"lane":"Dream tier","start":50,"end":64,"label":"Apply","kind":"comm"},
 {"lane":"Dream tier","start":70,"end":105,"label":"Loops","hl":true},
 {"lane":"Programmes","start":29,"end":68,"label":"MSR RF? verify","kind":"bubble"},
 {"lane":"Offers","start":85,"end":112,"label":"Compare + negotiate"}],
 "markers":[{"at":39,"label":"17 Jan"},{"at":60,"label":"7 Feb"},{"at":90,"label":"9 Mar"}],
 "caption":"Applications go out in waves so that reps come first and offers overlap; prep never drops while loops are live."}
```

| Dates | Pipeline actions |
|---|---|
| 9–15 Dec | Resume v1 (14 Dec). Target list of 30 in three tiers with a named person each (15 Dec) |
| 14–22 Dec | Apply to ~10 practice-tier roles. Send 5 warm referral asks for strong-tier roles. First solo timed mock |
| 23–30 Dec | Away. Nothing scheduled |
| 31 Dec – 17 Jan | Practice screens begin. First human mock by 4 Jan. Strong-tier applications with referrals from ~10 Jan. Check whether MSR India Research Fellows opened (2026 window: 7 Jan–15 Feb) |
| 18 Jan – 7 Feb | Practice loops; strong-tier screens. P1 (RAG) public by ~31 Jan. Dream-tier applications late Jan to early Feb, after mocks pass |
| 8 Feb – 9 Mar | Strong-tier and dream-tier loops. Two mocks a week, one of them design or behavioural |
| 10–31 Mar | Offers, team matching, negotiation (lesson 17). Post-mortems on rejections |

> [!KEY] Make offers overlap
> Negotiation power comes from having alternatives at the same time. Ask recruiters about their timelines early, schedule onsites so final rounds cluster within about two weeks, and tell a slower company politely when you have an offer deadline. OpenAI says it decides within about a week of finals; Anthropic's FAQ says to take your time on an offer.

## Rules for the waves

- **Practice tier first, but only companies you would join.** The first real loops teach you more than any mock.
- **Strong tier when your timed mediums are routine.** Use referrals here.
- **Dream tier when your mocks pass.** Especially Google (three applications per 30 days; a failed loop means waiting).
- **Recruiters are slow in late December** in practice: applications sent mid-December usually get answers in early January, which is when you are back.
- **Track everything** in a sheet: company, role, channel, date, stage, next action, outcome. A rule of thumb: if about 15 targeted applications produce no screens, fix the resume before sending more.

> [!PITFALL] Waiting to feel ready
> "Ready" never arrives as a feeling. The 17 January checkpoint is a test, not a gate for the pipeline: practice-tier applications go out in December regardless, because scheduling takes weeks.

> [!INTERVIEW] "Are you interviewing elsewhere?"
> Yes, and say so plainly: "I'm in process with a few companies and expect to finish loops by [date]." It signals demand and lets the recruiter plan your timeline. Never invent offers.

> [!REMEMBER]
> - Waves: practice (apply mid-Dec) → strong (mid-Jan, referrals) → dream (late Jan–early Feb).
> - Cluster finals within about two weeks so offers overlap.
> - Prep stays high while loops are live; track the pipeline in a sheet.

### Check yourself
- Why apply to practice-tier companies before the break? :: Responses and scheduling take weeks, so mid-December applications produce early-January screens, giving real reps before strong and dream loops.
- When should dream-tier applications go out? :: Late January to early February, after timed mocks pass, for loops in late February and March.
- How do you make offers overlap? :: Ask timelines early, cluster final rounds within about two weeks, and tell slower companies about deadlines.
- What should the 17 January checkpoint not do? :: Gate the pipeline: applications start in December regardless.

### Flashcards
- Playbook: wave order? :: Practice (mid-Dec) → strong (mid-Jan, referrals) → dream (late Jan-early Feb).
- Playbook: resume-fix trigger (rule of thumb)? :: ~15 targeted applications with no screens.
- Playbook: why cluster finals? :: Overlapping offers create negotiation leverage.
- Playbook: MSR India RF 2026 window? :: 7 Jan-15 Feb 2026; check in early Jan 2027 whether it repeats.
- Playbook: pipeline sheet columns? :: Company, role, channel, date, stage, next action, outcome.

# 16. Mocks and feedback loops
<!-- mins: 9 | tags: playbook, mocks, practice -->

> [!TLDR]
> Interview outcomes are noisy even for strong candidates, and experience with real interviews is associated with passing more. Mocks are how you buy that experience cheaply: score each one against a fixed rubric, log the specific failure, drill it, and re-test. Start this weekend with a solo timed mock; add human mocks from early January.

> [!DEF] Mock interview
> A practice interview run under real conditions: timed, spoken aloud, ideally with another person as interviewer, and scored afterwards against a rubric so you get feedback.

> [!DEF] Peer mock
> A mock interview swapped with a friend or colleague, where each takes a turn as interviewer, reading a prepared problem, giving limited hints and scoring the other.

> [!DEF] Interview noise
> The random variation in interview outcomes that is not explained by skill, such as the particular question, the interviewer or how you felt that day; it means one result says little, while a pattern across many says a lot.

> [!DEF] Self-selection bias
> A distortion in survey or study results that arises because the people who chose to take part differ systematically from everyone else, so the findings may not apply to the wider group.
> *Example:* candidates who answer an interview-prep survey may be unusually motivated.

## What the evidence says

- **Noise:** in interviewing.io's data, only about 20% of people performed consistently across interviews; even people with a strong average (about 3 out of 4) failed an individual interview about 22% of the time in their earlier analysis ([2016](https://interviewing.io/blog/technical-interview-performance-is-kind-of-arbitrary-heres-the-data); [follow-up](https://interviewing.io/blog/after-a-lot-more-data-technical-interview-performance-really-is-kind-of-arbitrary)).
- **Reps:** a 2020 interviewing.io survey found that, for a typical respondent, five or more prior real technical interviews were associated with higher predicted phone-screen pass rates (Amazon about 65% → 81%; Facebook about 40% → 71%), and for Google the number of mock interviews completed had the clearest association ([interviewing.io, 2020](https://interviewing.io/blog/how-know-ready-interview-faang)). It is a self-selected survey, so read it as association, not proof.

> [!KEY] Treat each interview as one noisy sample
> One bad round says little about you; a pattern across five rounds says a lot. That is why you need many mocks and several real loops, and why one rejection should change your practice, not your plans.

## The loop

```diagram
{"type":"cycle","title":"The feedback loop","center":"weekly","items":["Mock under real conditions","Score with the rubric",{"label":"Log the one biggest failure","hl":true},"Targeted drill (3-5 sessions)","Re-test in the next mock"],"caption":"Each week fixes one specific failure; the log stops you repeating the same mistake for a month."}
```

## The rubric (score 1–4 each)

| Criterion | 1 | 4 |
|---|---|---|
| Problem solving | Jumped to code, wrong approach | Brute force → pattern → optimal, with complexity |
| Coding | Messy, many fixes | Clean, organised, correct first time or nearly |
| Verification | No tests | Hand-traced, edge cases, found own bug |
| Communication | Silent stretches | Narrated, used hints well, clear trade-offs |

This mirrors Meta's published criteria; add "time to working solution" in minutes.

## Kinds of mock, and when

```diagram
{"type":"compare","title":"Mock types","cols":[
 {"title":"Solo timed","points":["2 problems, 40 min each","Record yourself talking","Free, any time"],"verdict":"From 13 Dec, weekly"},
 {"title":"Peer","points":["Swap with a friend or colleague","Interviewer reads a prepared problem","Both score with the rubric"],"verdict":"From 4 Jan, weekly","hl":true},
 {"title":"Expert / formal","points":["Paid platforms with FAANG interviewers","Most calibrated feedback","Use before dream-tier loops"],"verdict":"2-3 in Feb"}]}
```

- **Format practice:** practise in the company's environment when you know it: Meta sends a CoderPad practice link for its AI round; Anthropic and others use CodeSignal or Colab.
- **Design mocks:** 45 minutes, a friend plays interviewer with a list of probing questions ("what if this region fails?").
- **Behavioural mocks:** record two-minute stories; cut anything that is not your action or the result.
- **AI as interviewer:** useful for rehearsing explanations and generating follow-ups, not for calibrated scoring.

## Running a peer mock (60 minutes)

1. 5 min: interviewer gives the problem verbally; candidate clarifies.
2. 35 min: candidate solves and narrates; interviewer gives at most two hints.
3. 10 min: candidate tests; interviewer asks one follow-up.
4. 10 min: both score the rubric; agree the single biggest failure; log it.

> [!PITFALL] Mocking only what you are good at
> It is tempting to mock arrays and skip graphs or design. Choose the mock topic from your error log, not from your comfort.

> [!INTERVIEW] Recovering when stuck
> Say what you know: "Brute force is O(n²); I'm looking for repeated work... the window idea fails because values can be negative, so prefix sums with a hash map." Interviewers grade visible reasoning even when you have not found the answer yet.

> [!REMEMBER]
> - Outcomes are noisy; reps reduce the noise: mock weekly from now.
> - Rubric: problem solving, coding, verification, communication (+ minutes).
> - Log one failure per mock, drill it, re-test it.

### Check yourself
- What share of people performed consistently across interviews in interviewing.io's data? :: About 20%.
- What association did interviewing.io's 2020 survey find? :: Five or more prior real technical interviews were associated with higher phone-screen pass rates; for Google, the number of mocks had the clearest association.
- What are the steps of the feedback loop? :: Mock under real conditions, score with the rubric, log the biggest failure, drill it, re-test.
- How should you choose the next mock's topic? :: From your error log, not from your comfort zone.

### Flashcards
- Playbook: interview noise statistic? :: Only ~20% performed consistently; strong candidates still fail ~22% of single interviews (interviewing.io).
- Playbook: mock rubric? :: Problem solving, coding, verification, communication, scored 1-4, plus minutes.
- Playbook: peer mock timing? :: 5 clarify, 35 solve, 10 test + follow-up, 10 score and log.
- Playbook: mock cadence? :: Solo timed weekly from 13 Dec; human weekly from 4 Jan; 2/week in Feb-Mar.


# 17. Offers and negotiation in India
<!-- mins: 11 | tags: playbook, offers, negotiation, india -->

> [!TLDR]
> Compare offers on monthly in-hand pay, guaranteed first-year cash and four-year value including stock, not on headline CTC. Get the level right first, because one level outweighs most haggling. Negotiate the flexible parts (joining bonus, stock, level, notice-period buyout) with real competing offers, in writing, and politely. India's labour codes (in force since 21 November 2025) changed how CTC splits into take-home, PF and gratuity.

> [!DEF] Cost to company (CTC)
> The headline yearly figure on an Indian offer letter: everything the employer expects to spend on you, including fixed pay, target bonuses, employer retirement contributions, gratuity and sometimes stock, so it is always higher than what you actually receive each month.

> [!DEF] In-hand salary
> The money that actually reaches your bank account each month after income tax, your provident-fund contribution and other deductions.

> [!DEF] Restricted stock unit (RSU)
> A promise of company shares that become yours in instalments as you stay employed; their value rises or falls with the share price.

> [!DEF] Vesting schedule
> The timetable on which granted stock or other deferred pay becomes yours, for example 25% each year over four years, sometimes with a one-year "cliff" before the first portion vests.

## What a CTC actually contains

> [!DEF] Provident fund (PF)
> India's mandatory retirement savings scheme (run by the EPFO), into which both employee and employer pay a share of the employee's basic wages every month; the money is withdrawable mainly at retirement or under specific conditions.

> [!DEF] Gratuity
> A lump sum an Indian employer must pay an employee on leaving after a qualifying period of service (normally five years, one year for fixed-term employees under the 2025 labour codes), calculated from last-drawn wages and years served.

```diagram
{"type":"stack","title":"Reading an Indian offer letter","layers":[
 {"label":"RSUs / stock: grant value, vesting schedule","sub":"4-year value","tag":"long"},
 {"label":"Joining bonus (one-time; ask about clawback)","sub":"year 1 only"},
 {"label":"Variable / performance bonus (target %)","sub":"not guaranteed"},
 {"label":"Employer PF + gratuity (statutory)","sub":"not in your hand monthly"},
 {"label":"HRA + allowances","sub":"in-hand"},
 {"label":"Basic (wages)","sub":"in-hand","tag":"fixed","hl":true}],
 "side":[{"label":"Guaranteed monthly","from":4,"to":5},{"label":"Contingent or deferred","from":0,"to":3}]}
```

- **Labour codes:** since 21 Nov 2025, "wages" (basic + dearness allowance + retaining allowance) must be at least 50% of total pay; if excluded allowances exceed half, the excess is counted back as wages for PF, gratuity and bonus. Result: PF and gratuity rise, monthly take-home falls slightly for many people, and fixed-term employees earn gratuity after one year instead of five ([Economic Times, Dec 2025](https://economictimes.indiatimes.com/wealth/legal/will/new-labour-law-2025-salary-calculator-for-ctc-7l-10l-15l-see-your-revised-pay-structure/whats-changing-in-your-salary-structure/slideshow/125761758.cms)). Ask every company for the full breakup and your monthly in-hand.
- **Stock:** ask the grant value, the vesting schedule and refresh policy; for US-listed companies the value moves with the share price and the exchange rate.
- **Joining bonus:** ask whether you must repay it if you leave within a period.

## Know the market

> [!DEF] Lakh per annum (LPA)
> The usual Indian unit for quoting yearly pay; one lakh is 100,000 rupees.
> *Example:* ₹18.7 LPA is ₹18,70,000 (1.87 million rupees) a year.

Levels.fyi's Greater Bengaluru page shows a median entry-level software-engineer total compensation of **₹18.7 LPA** (25th percentile ₹11.1 L, 75th ₹28.1 L, 90th ₹34.0 L), from 951 self-reported salaries, updated 9 Dec 2026 ([levels.fyi](https://www.levels.fyi/t/software-engineer/levels/entry-level/locations/greater-bengaluru)). Big tech and top-paying companies sit well above the median; before any call, look up the specific company and level on levels.fyi.

> [!KEY] Level before number
> The level sets the band for base, bonus and stock, and your starting point for the next promotion. If a company offers SDE when you interviewed well and another offered the equivalent of SDE-II, ask the first to re-check the level before you discuss money.

## The negotiation, step by step

```diagram
{"type":"sequence","title":"A calm negotiation","actors":["You","Recruiter"],"reveal":true,"messages":[
 {"from":"Recruiter","to":"You","label":"What are your expectations?","why":"Early in the process. Deflect to the level and market rather than naming a number first."},
 {"from":"Recruiter","to":"You","label":"Verbal offer","why":"Thank them, ask for the written breakup, the level, and the deadline. Do not accept on the call."},
 {"from":"You","to":"Recruiter","label":"Ask with a reason","hl":true,"why":"One specific ask tied to a real fact: a competing offer, a forfeited bonus, a notice buyout."},
 {"from":"Recruiter","to":"You","label":"Revised offer","why":"Base is often banded; joining bonus, stock and level move more easily."},
 {"from":"You","to":"Recruiter","label":"Decide and confirm in writing","why":"Accept once the final letter matches what was agreed."}]}
```

**Scripts.**

> [!EXAMPLE] When asked for expectations early
> "I'd like to understand the level and the full package first. I'm confident that if the role is the right fit we'll land on something fair for the market."

> [!EXAMPLE] When you have a competing offer
> "Thank you, I'm excited about this team. I have an offer from [Company] at [level] with total first-year compensation of about [₹X], and a deadline of [date]. You're my first choice; is there flexibility on the joining bonus or the stock grant to close the gap?"

> [!EXAMPLE] Notice period
> "My notice period is [N] days and I'd forfeit [variable/bonus]. Could a joining bonus cover a buyout, or could we agree a start date of [date]?"

- **Current CTC:** Indian recruiters often ask for it, and some ask for payslips. Answer truthfully if asked, then anchor on the level, market data and competing offers rather than on your current salary.
- **Notice periods** of 30–90 days are common in India and contract-specific; know yours exactly, and whether your employer allows buyout or early release.
- **Never invent an offer.** Recruiters talk, ask for letters, and the industry in Bengaluru is small.

> [!PITFALL] Optimising the wrong number
> A ₹2 L higher CTC at a job with no AI exposure can cost far more over three years than it gains, if your goal is a frontier lab. Decide your criteria (learning, AI work, team, level, pay) before offers arrive, so you are not swayed by the biggest headline figure.

> [!INTERVIEW] Questions to ask before accepting
> What would I ship in my first six months? Who would I learn from? How is performance assessed and when is the first review? How many people at my level were promoted last cycle? The `behavioral` track's lesson on questions to ask and closing has more.

> [!REMEMBER]
> - Compare in-hand monthly, guaranteed year-one cash and four-year value; demand the breakup.
> - Level first; then joining bonus, stock and notice buyout; base is usually banded.
> - Real competing offers, one reasoned ask, everything in writing.

### Check yourself
- What changed in salary structures under India's labour codes? :: Wages (basic + DA + retaining allowance) must be at least 50% of total pay, so PF and gratuity rise and monthly take-home can fall slightly.
- What three numbers should you compare across offers? :: Monthly in-hand, guaranteed first-year cash, and four-year value including stock.
- Why negotiate level before money? :: The level sets the whole band and your next promotion point; one level outweighs most haggling.
- What is the median entry-level SWE total compensation in Greater Bengaluru on levels.fyi (9 Dec 2026)? :: About ₹18.7 LPA, from 951 self-reported salaries.
- Which parts of an offer are usually most flexible? :: Joining bonus, stock grant, level, and help with notice-period buyout.

### Flashcards
- Playbook: labour codes wage rule? :: Basic + DA + retaining allowance ≥ 50% of total pay (in force 21 Nov 2025).
- Playbook: offer comparison numbers? :: Monthly in-hand, guaranteed year-one cash, 4-year value with stock.
- Playbook: first negotiation question? :: "What level is this offer?"
- Playbook: Bengaluru entry-level SWE median TC (levels.fyi, Dec 2026)? :: About ₹18.7 LPA.
- Playbook: notice period tactic? :: Ask for a joining bonus to cover the buyout or agree a later start date.
- Playbook: golden rule of competing offers? :: Only real ones, stated plainly, with a deadline.

# 18. What successful candidates did
<!-- mins: 10 | tags: playbook, stories, anecdotes -->

> [!TLDR]
> The visible stories of people who broke into frontier labs without the usual credentials share a pattern: sustained after-hours work in one narrow area, public proof others could check, and being noticed by a specific person rather than a portal. These are anecdotes with heavy survivorship bias, so use them for tactics, not for odds. The company statements behind them are more reliable: labs explicitly hire for fast ramp-up and independent work.

> [!DEF] Survivorship bias
> The error of drawing conclusions only from cases that succeeded and so became visible, while the many similar cases that failed go unseen, which makes a strategy look more reliable than it is.

> [!DEF] Tensor processing unit (TPU)
> Google's custom chip designed specifically for the matrix arithmetic of neural networks, used through Google Cloud as an alternative to GPUs.

> [!DEF] Interpretability (AI)
> The research field that tries to understand what is happening inside a trained neural network, such as which internal features represent which concepts and how they combine to produce an output.

## Company statements (primary, not anecdotes)

- OpenAI hires "people who are not yet specialized but show high potential... the ability to ramp up quickly in a new domain and produce results" ([OpenAI interview guide](https://openai.com/interview-guide/)).
- Anthropic: "About half our technical staff had no prior ML experience" and independent research, blog posts and open source belong at the top of your resume ([Anthropic careers](https://www.anthropic.com/careers)).

## Anecdote 1: the 10pm-to-2am researcher (Sholto Douglas)

*Anecdote, in his own words on the [Dwarkesh Podcast, 28 Mar 2024](https://www.dwarkesh.com/p/sholto-douglas-trenton-bricken).* He studied robotics, then worked at McKinsey. "Every night from 10pm to 2am, I would do my own research. And every weekend, for at least 6-8 hours each day." He got compute through Google's TPU Research Cloud programme and asked questions online about scaling large models. James Bradbury, then at Google, saw his questions and his blog, asked "Who on earth are you?", and reached out. He says he was hired "as an experiment in trying to take someone with extremely high enthusiasm and agency and pairing them with some of the best engineers."

> [!KEY] The schedule is yours already
> You work full-time and study until 2am, exactly the shape of this story. The difference that mattered was not the hours: it was that the work was public (questions, blog) and specific enough (scaling multimodal models on TPUs) that an expert recognised it.

## Anecdote 2: the blog post (Keller Jordan)

> [!DEF] Optimizer (training)
> The update rule that adjusts a neural network's weights after each batch using the gradients (the slopes of the error with respect to each weight); AdamW is the common default and Muon is a newer alternative.

*Anecdote, public record plus press.* Keller Jordan ran "NanoGPT speedrunning", training a small GPT to a target loss as fast as possible, and published the Muon optimizer as a blog post; swapping AdamW for Muon set a new speed record on 15 Oct 2024 ([Keller Jordan's Muon post](https://kellerjordan.github.io/posts/muon/)). He joined OpenAI in December 2024, which was widely reported in June 2025 as a hire earned through a blog post ([Tencent News, Jun 2025, citing a post by Yuchen Jin on X](https://news.qq.com/rain/a/20250616A08VOA00)).

## Anecdote 3: speed of iteration (Trenton Bricken)

*Anecdote, same podcast.* Trenton Bricken came from computational neuroscience (his grad-school paper related attention to the brain) and joined Anthropic's interpretability team "when we were five people". He credits "quick feedback loops" and "careful experimentation"; Sholto adds "ruthless prioritization" as what separates quality research.

## Anecdote 4: the resume reorder

*Single case reported by interviewing.io.* An engineer whose strongest signals (time at a top company, an ML title) were buried got 8 times more interviews after moving them to the top of his resume ([interviewing.io](https://interviewing.io/blog/how-to-get-in-the-door-at-top-companies-part-1)).

## The repeated patterns

```diagram
{"type":"mindmap","center":"What they had in common","branches":[
 {"label":"Public proof","items":["Blog posts","Benchmarks","Code others ran"],"hl":true},
 {"label":"Narrow niche","items":["Scaling on TPUs","Optimizers","Interpretability"]},
 {"label":"Noticed by a person","items":["Expert saw the work","Not a careers portal"]},
 {"label":"Sustained effort","items":["Nights + weekends","Months, not weeks"]},
 {"label":"Fast iteration","items":["Quick feedback loops","Ruthless priorities"]}]}
```

## Applying it to you

```diagram
{"type":"flow","title":"Your version of the pattern","gap":[180,92],"nodes":[
 {"id":"a","label":"Pick one niche","sub":"e.g. inference / evals","col":0,"row":0},
 {"id":"b","label":"Ship a measured project","sub":"P1, then P3","col":1,"row":0},
 {"id":"c","label":"Write it up publicly","sub":"blog + repo","col":2,"row":0,"hl":true},
 {"id":"d","label":"Engage where experts are","sub":"issues, forums, replies","col":2,"row":1},
 {"id":"e","label":"Repeat every 6-8 weeks","col":1,"row":1}],
 "edges":[{"from":"a","to":"b"},{"from":"b","to":"c"},{"from":"c","to":"d"},{"from":"d","to":"e"},{"from":"e","to":"b","style":"dashed"}],
 "caption":"Each loop adds one public, checkable artefact in the same niche; depth compounds."}
```

> [!PITFALL] Survivorship bias
> You hear about the blog post that got someone hired, not the thousands that did not. These stories show what *can* work and what labs reward; they do not give you odds. Keep the standard pipeline (lessons 14–15) running at the same time.

> [!INTERVIEW] Turning your journey into a story
> "I started ML from zero in December while working full-time; by March I had shipped a RAG system with a 100-question eval set and a from-scratch GPT with a controlled experiment; here's what I learned." That is OpenAI's "ramp up quickly and produce results", told with evidence.

> [!REMEMBER]
> - Labs say it themselves: fast ramp-up and independent work count.
> - The pattern: one niche, public measured work, noticed by a person, sustained for months.
> - Anecdotes give tactics, not odds; keep the normal pipeline running.

### Check yourself
- What did Sholto Douglas's hiring story hinge on? :: Sustained after-hours work in a specific area made public through online questions and a blog, which an expert at Google noticed and reached out about.
- What public artefact preceded Keller Jordan joining OpenAI? :: The NanoGPT speedrun records and his blog post on the Muon optimizer.
- What five patterns recur in these stories? :: Public proof, a narrow niche, being noticed by a specific person, sustained effort, and fast iteration.
- Why should these stories not set your expectations? :: Survivorship bias: you only hear the successes, so they show tactics, not probabilities.

### Flashcards
- Playbook: Sholto Douglas's schedule? :: Full-time at McKinsey; own research 10pm-2am nightly and 6-8 h each weekend day.
- Playbook: Keller Jordan's route? :: NanoGPT speedrun + Muon blog post → joined OpenAI Dec 2024 (reported).
- Playbook: Trenton Bricken's emphasis? :: Quick feedback loops and careful experimentation (joined Anthropic interp at ~5 people).
- Playbook: Anthropic staff ML background? :: About half had no prior ML experience (careers page).
- Playbook: the success pattern? :: One niche → measured public work → noticed by a person → repeat for months.

# 19. Your 30-60-90 day plan
<!-- mins: 10 | tags: playbook, plan, timeline -->

> [!TLDR]
> Days 0–30 (to 8 Jan): rebuild the core patterns and fundamentals, launch the pipeline, draft stories, start mocks. Days 31–60 (to 7 Feb): finish the heavy patterns, pass the 17 January checkpoint, ship the RAG project, and take real screens. Days 61–90 (to 9 Mar): run strong and dream-tier loops with prep still high, start the second project, and compare offers or write a post-mortem. Each checkpoint has measurable targets.

> [!DEF] 30-60-90 day plan
> A plan split into three consecutive 30-day phases, each with concrete goals and measurable targets checked at the end of the phase, so progress is reviewed and the plan corrected at fixed points.

> [!DEF] Readiness checkpoint
> A dated self-test with pass criteria, here mediums in about 30 minutes out loud, a 45-minute design, core CS answers and 6 polished stories, used to decide what to apply for next based on results rather than feelings.

> [!DEF] Input metric
> A measure of actions fully under your control, such as applications sent, mocks scored or problems re-solved, as opposed to outcome metrics like offers that depend on others; reviewing inputs weekly keeps a long plan on track.

## The plan on one page

```diagram
{"type":"timeline","title":"30-60-90 (day 0 = 9 Dec 2026)","width":520,"lanes":["DSA","Design","ML / projects","Pipeline","Mocks","Behavioural"],"unit":"days from 9 Dec","max":90,"tick":10,"spans":[
 {"lane":"DSA","start":0,"end":14,"label":"Patterns 1-18"},
 {"lane":"DSA","start":14,"end":22,"label":"Away","kind":"idle"},
 {"lane":"DSA","start":22,"end":39,"label":"Patterns 19-31"},
 {"lane":"DSA","start":39,"end":90,"label":"Mixed + timed, 10-14 h/wk"},
 {"lane":"Design","start":0,"end":14,"label":"Fundamentals"},
 {"lane":"Design","start":22,"end":39,"label":"6 classic cases"},
 {"lane":"Design","start":39,"end":90,"label":"AI cases + design mocks"},
 {"lane":"ML / projects","start":0,"end":14,"label":"Python for ML"},
 {"lane":"ML / projects","start":22,"end":39,"label":"GenAI primer"},
 {"lane":"ML / projects","start":39,"end":53,"label":"P1 RAG","hl":true},
 {"lane":"ML / projects","start":53,"end":90,"label":"P2 GPT + experiment"},
 {"lane":"Pipeline","start":0,"end":6,"label":"Resume + list"},
 {"lane":"Pipeline","start":6,"end":14,"label":"Apply + asks","kind":"comm"},
 {"lane":"Pipeline","start":22,"end":60,"label":"Screens; strong + dream apps","kind":"comm"},
 {"lane":"Pipeline","start":60,"end":90,"label":"Loops + offers"},
 {"lane":"Mocks","start":4,"end":14,"label":"Solo"},
 {"lane":"Mocks","start":26,"end":60,"label":"Weekly human"},
 {"lane":"Mocks","start":60,"end":90,"label":"2 a week"},
 {"lane":"Behavioural","start":0,"end":14,"label":"6 stories"},
 {"lane":"Behavioural","start":22,"end":39,"label":"Polish + mission"}],
 "markers":[{"at":30,"label":"Day 30"},{"at":39,"label":"17 Jan"},{"at":60,"label":"Day 60"},{"at":90,"label":"Day 90"}],
 "caption":"Prep and pipeline run in parallel from day 0; nothing drops to maintenance while loops are live."}
```

## Days 0–30 (9 Dec – 8 Jan): base + launch

- **DSA:** Patterns lessons 1–18 with day 1/3/7 re-solves; begin 19–31 after the break.
- **Design:** fundamentals (estimation, caching, databases, replication, sharding, queues, APIs, rate limiting).
- **ML:** Python for ML; first GenAI primer lessons after the break.
- **Pipeline:** resume v1 by 14 Dec; 30-company list by 15 Dec; ~10 practice-tier applications and 5 referral asks before 22 Dec.
- **Mocks and stories:** solo timed mock on 13–14 Dec and again before the break; first human mock by 4 Jan; 6 STAR drafts by 22 Dec.

**Day-30 targets:** resume live and reviewed by one senior engineer; at least 10 applications and 5 referral asks sent; patterns 1–18 done with re-solves current; 2 solo mocks + 1 human mock scored; 6 stories drafted; one 90-minute Python practical build finished.

## Days 31–60 (9 Jan – 7 Feb): sprint + real screens

- **DSA:** finish 19–31; weekly pattern-recognition drill; one hard per mastered pattern.
- **Design:** six classic cases timed; then LLM chat and RAG cases.
- **ML:** GenAI primer; ship **P1 (eval-first RAG)** by about 31 Jan.
- **Pipeline:** practice-tier screens and loops; strong-tier applications with referrals from about 10 Jan; dream-tier from late January once mocks pass; MSR India Research Fellows application if the 2027 cycle opens.
- **17 Jan checkpoint:** run the four tests (mediums in about 30 minutes out loud, a 45-minute design, core CS, 6 stories) and log the gaps.

**Day-60 targets:** all 31 core patterns touched; median timed medium under about 30 minutes in mocks; at least 4 human mocks; at least 3 real screens done; P1 public with a write-up; strong-tier applications out; dream-tier applications going out.

## Days 61–90 (8 Feb – 9 Mar): loops + decisions

- **DSA and design stay high** (10–14 h/week, two mocks a week) until your last onsite.
- **ML:** P2 (GPT from scratch + one controlled experiment) under way; ML fundamentals in parallel.
- **Pipeline:** strong-tier and dream-tier loops; cluster finals; negotiation (lesson 17).

**Day-90 targets:** at least 2 full loops completed; dream-tier loops in progress or done; offers compared, or a written post-mortem for each rejection; P2 with first results.

> [!KEY] Measure the inputs you control
> You cannot control offers by day 90; you can control applications sent, referrals asked, mocks scored, projects shipped and re-solves kept current. Review those numbers every Sunday in 30 minutes and pick next week's three priorities.

> [!PITFALL] Abandoning the plan after one rejection
> Interview outcomes are noisy (lesson 16). A rejection is one sample: write a three-line post-mortem (what was asked, where you lost signal, what you will drill), adjust practice, and keep the waves going. Note the reapply windows: Google advises 12–18 months for technical roles; Anthropic allows 12 months.

> [!INTERVIEW] The day-90 story
> Whatever happens, by March you will be able to say: "In three months I rebuilt DSA and design from scratch, went from zero to shipping an evaluated RAG system and a from-scratch GPT, and ran a structured job search." That story is itself evidence of the ramp-up speed AI labs say they hire for.

> [!REMEMBER]
> - Day 30: base + pipeline launched + mocks started. Day 60: checkpoint passed, P1 shipped, real screens. Day 90: loops done, offers or post-mortems.
> - Prep stays high until the last onsite.
> - Review controllable inputs every Sunday; rejections are data, not verdicts.

### Check yourself
- What are the day-30 targets? :: Resume live and reviewed, 10+ applications and 5 referral asks, patterns 1–18 with re-solves current, 2 solo + 1 human mock, 6 stories, one practical build.
- What must be true by day 60? :: All core patterns touched, timed mediums around 30 minutes, 4+ human mocks, 3+ real screens, P1 public, strong and dream applications out.
- What should you do after a rejection? :: Write a three-line post-mortem (what was asked, where signal was lost, what to drill), adjust practice, and keep applying.
- What do you review every Sunday? :: Controllable inputs: applications, referral asks, mock scores, projects shipped, re-solve queue; then choose three priorities.

### Flashcards
- Playbook: day 30 date and theme? :: 8 Jan: base rebuilt, pipeline launched, mocks started.
- Playbook: day 60 date and theme? :: 7 Feb: checkpoint passed, P1 RAG shipped, real screens done.
- Playbook: day 90 date and theme? :: 9 Mar: loops completed, offers compared or post-mortems written.
- Playbook: weekly review? :: Sunday, 30 min: pipeline numbers, mock scores, error-log top 3, three priorities.
- Playbook: post-mortem format? :: What was asked, where signal was lost, what to drill next.

