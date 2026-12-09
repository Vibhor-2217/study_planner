# Map of the applied ML and ML system design track
<!-- mins: 8 | tags: overview, ml-system-design, roadmap -->

> [!TLDR]
> Real-world ML is a **system**: data pipelines, features, a model, a serving path, experiments and monitoring, all wrapped around a business goal. This track teaches the recurring designs (recommenders, ranking, ads, search, forecasting, fraud, LLM features) and the plumbing (feature stores, serving, A/B tests, drift, MLOps), then rehearses full interview answers on four classic prompts.

## Why this track exists

You already know how models learn. What separates a strong ML engineer in an interview, or in a design review, is knowing what happens **around** the model: where labels come from, why offline gains vanish online, how a recommender serves a billion users in 200 ms, and how you would prove a change made money.

Sculley et al., "Hidden Technical Debt in Machine Learning Systems" (NeurIPS 2015), drew the famous picture: the ML code is a small box in the middle of a large diagram of configuration, data collection, feature extraction, verification, serving and monitoring. Most failures happen in the large boxes.

```diagram
{"type":"stack","title":"Layers of a production ML system","layers":[
 {"label":"Business goal and product surface","sub":"why","tag":"top"},
 {"label":"Experiments: A/B tests, causal","sub":"proof"},
 {"label":"Monitoring: drift, skew, retraining","sub":"health"},
 {"label":"Serving: batch / online, caching","sub":"speed"},
 {"label":"Model: retrieval, ranking","sub":"small box","hl":true},
 {"label":"Features: store, point-in-time","sub":"signal"},
 {"label":"Data: logging, labels, sampling","sub":"truth","tag":"base"}],
 "side":[{"label":"MLOps spans all","from":1,"to":6}],
 "caption":"The model is one layer of seven; interviews and outages live mostly in the other six."}
```

## The map

```diagram
{"type":"mindmap","width":520,"center":"Applied ML","branches":[
 {"label":"Method","items":["Interview framework","Problem framing","Data and labels","Features, skew"],"hl":true},
 {"label":"Ranking family","items":["CF, matrix factorization","Two-tower, ANN funnel","Learning to rank","Ads CTR","Search"]},
 {"label":"Measurement","items":["A/B statistics","CUPED, peeking","Causal inference","Uplift, diff-in-diff"]},
 {"label":"Other problem types","items":["Forecasting","Fraud, anomalies","LLM features"]},
 {"label":"Production","items":["Serving","Monitoring, drift","MLOps platforms"]},
 {"label":"Case studies","items":["Video recs","Harmful content","ETA","Enterprise RAG"]}]}
```

## Lesson order and why

1. **Method first.** The interview framework and problem framing are the skeleton every later lesson hangs on. Data and features come next because they decide quality more than model choice does.
2. **The ranking family.** Recommenders, learning to rank, ads and search share one architecture: cheap retrieval of candidates, expensive ranking of a few hundred, then business-aware re-ranking. Learn it once, reuse it five times.
3. **Measurement.** A/B testing and causal inference are how industry decides what ships. Weak statistics is the most common reason a strong modeller loses an interview.
4. **Other problem shapes.** Forecasting (time is the enemy of random splits), fraud (adversaries and extreme imbalance) and LLM features (cost and latency per token).
5. **Production.** Serving, monitoring and platforms: how models stay fast, correct and retrainable.
6. **Case studies.** Four full answers that use every earlier lesson, then a rapid-fire round.

> [!KEY] One loop rules applied ML
> Log what you showed and what happened, turn that into labels and features, train, evaluate offline, test online, ship, monitor, and log again. Every design question is a variation of this loop with different data, latency and risk.

> [!ANALOGY]
> A model is an engine. An ML system is the whole car: fuel line (data), gearbox (features), dashboard (monitoring), crash tests (experiments) and a service schedule (retraining). Interviewers are hiring someone to build cars, not engines.

## The sources this track draws on

| Source | Why it matters |
|---|---|
| Chip Huyen, *Designing Machine Learning Systems* (O'Reilly, 2022) | Best single book on data, features, drift, continual learning |
| Chip Huyen, *AI Engineering* (O'Reilly, 2025) | Building products on foundation models: evals, RAG, cost |
| Ali Aminian and Alex Xu, *Machine Learning System Design Interview* (ByteByteGo, 2023) | The interview format and ten worked designs |
| Covington et al., "Deep Neural Networks for YouTube Recommendations" (RecSys 2016) | The two-stage recommender blueprint |
| Cheng et al., "Wide & Deep Learning for Recommender Systems" (Google, 2016) | Memorisation plus generalisation in one model |
| Naumov et al., "DLRM" (Meta, 2019) | The industrial ads / recs architecture |
| He et al., "Practical Lessons from Predicting Clicks on Ads at Facebook" (2014) | Calibration, normalised entropy, freshness |
| Uber, "Meet Michelangelo" (2017) and Eugene Yan's blog | What an ML platform is; practical patterns for recs, search and LLM products |
| Kohavi, Tang and Xu, *Trustworthy Online Controlled Experiments* (2020) | The A/B testing bible |

> [!INTERVIEW] What the interviewer is scoring
> Meta, Google and similar loops score roughly five things: **problem framing**, **data and features**, **modelling choices with trade-offs**, **evaluation (offline and online)**, and **production concerns** (serving, monitoring, iteration). Senior candidates are also expected to drive the conversation and prioritise.

> [!DEEP] How the companies differ
> **Meta** ML design rounds are usually product-shaped ("design Instagram Explore ranking", "design harmful-content detection") and reward crisp metrics, a multi-stage funnel and multi-task ranking. **Google** leans similar but probes evaluation rigour and scale (YouTube, Search, Ads). **OpenAI and Anthropic-style** applied roles increasingly ask LLM-product designs: RAG, evals, safety classifiers, cost-latency trade-offs, and data flywheels from user feedback. **NVIDIA** applied roles mix design with performance: GPU utilisation, batching, TensorRT, quantisation and throughput maths. The framework in the next lesson works for all four; you change which box you spend the most time in.
>
> A useful self-test: for any product you use daily (YouTube, Uber, Gmail spam, Amazon search), can you name the label, the objective, the two or three stages of the model stack, the online metric, and one way it can fail silently? By the end of this track you should be able to do that in under two minutes for each.

> [!REMEMBER]
> - The model is one layer; data, features, serving, experiments and monitoring are where systems succeed or fail.
> - Recommenders, ranking, ads and search are one architecture: retrieve, rank, re-rank.
> - Offline metrics gate a model; online experiments decide whether it ships.

### Check yourself
- Name the seven layers of a production ML system from bottom to top. :: Data, features, model, serving, monitoring, experimentation, business goal (with MLOps spanning them).
- What did Sculley et al. (2015) argue? :: The ML code is a small part of a real ML system; most technical debt hides in data, configuration, serving and monitoring.
- Why are recommenders, ads, search and learning to rank taught together? :: They share the retrieve, rank, re-rank funnel and the same metrics and pitfalls.
- What are the five things ML design interviews typically score? :: Problem framing, data and features, modelling trade-offs, offline and online evaluation, production concerns.

### Flashcards
- Hidden technical debt in ML (Sculley 2015) :: ML code is a tiny box; data, config, serving and monitoring dominate cost and failures.
- The applied-ML loop :: Log, label, featurise, train, evaluate offline, A/B test, ship, monitor, log again.
- The ranking-family architecture :: Candidate retrieval (cheap, recall) then ranking (expensive, precision) then re-ranking (business rules, diversity).
- Offline vs online role :: Offline metrics gate a model; online A/B tests decide shipping.

# The ML system design interview framework
<!-- mins: 14 | tags: ml-system-design, interview, framework -->

> [!TLDR]
> Answer every ML design question with the same eight steps: **clarify and frame → metrics (offline and online) → data and labels → features → model → serving → evaluation and A/B testing → monitoring and iteration**. The framework keeps you from skipping the boxes interviewers care about and lets you spend your depth where the problem is hardest.

## The problem

An open prompt like "design a feed ranker" has a hundred possible answers. Without structure, candidates jump straight to "I'd use a transformer", forget to define success, and run out of time before serving or monitoring. Interviewers read that as a junior signal.

## The intuition

Think of the framework as a checklist a pilot runs before take-off. The steps are always the same; the plane changes. Running it out loud also shows the interviewer your thinking, which is what they are grading.

```diagram
{"type":"flow",
 "title":"The eight-step framework",
 "gap":[172,92],
 "nodes":[
 {"id":"a","label":"1. Clarify, frame","sub":"goal, scale, ML task","col":0,"row":0},
 {"id":"b","label":"2. Metrics","sub":"offline + online","col":1,"row":0},
 {"id":"c","label":"3. Data, labels","sub":"sources, sampling","col":2,"row":0},
 {"id":"d","label":"4. Features","sub":"user, item, context","col":2,"row":1},
 {"id":"e","label":"5. Model","sub":"baseline → stronger","col":1,"row":1,"hl":true},
 {"id":"f","label":"6. Serving","sub":"latency, funnel","col":0,"row":1},
 {"id":"g","label":"7. Evaluate, A/B","sub":"offline → online","col":0,"row":2},
 {"id":"h","label":"8. Monitor, iterate","sub":"drift, retrain","col":1,"row":2}],
 "edges":[
 {"from":"a","to":"b"},
 {"from":"b","to":"c"},
 {"from":"c","to":"d"},
 {"from":"d","to":"e"},
 {"from":"e","to":"f"},
 {"from":"f","to":"g"},
 {"from":"g","to":"h"}],
 "steps":[
  {"nodes":[{"id":"a","label":"1. Clarify, frame","sub":"goal, scale, ML task","col":0,"row":0,"hl":true},{"id":"b","label":"2. Metrics","sub":"offline + online","col":1,"row":0},{"id":"c","label":"3. Data, labels","sub":"sources, sampling","col":2,"row":0},{"id":"d","label":"4. Features","sub":"user, item, context","col":2,"row":1},{"id":"e","label":"5. Model","sub":"baseline → stronger","col":1,"row":1},{"id":"f","label":"6. Serving","sub":"latency, funnel","col":0,"row":1},{"id":"g","label":"7. Evaluate, A/B","sub":"offline → online","col":0,"row":2},{"id":"h","label":"8. Monitor, iterate","sub":"drift, retrain","col":1,"row":2}],"note":"Start by clarifying: who is the user, what is the business goal, what scale, what latency? Then state the ML task."},
  {"nodes":[{"id":"a","label":"1. Clarify, frame","sub":"goal, scale, ML task","col":0,"row":0},{"id":"b","label":"2. Metrics","sub":"offline + online","col":1,"row":0,"hl":true},{"id":"c","label":"3. Data, labels","sub":"sources, sampling","col":2,"row":0},{"id":"d","label":"4. Features","sub":"user, item, context","col":2,"row":1},{"id":"e","label":"5. Model","sub":"baseline → stronger","col":1,"row":1},{"id":"f","label":"6. Serving","sub":"latency, funnel","col":0,"row":1},{"id":"g","label":"7. Evaluate, A/B","sub":"offline → online","col":0,"row":2},{"id":"h","label":"8. Monitor, iterate","sub":"drift, retrain","col":1,"row":2}],"note":"Define success before modelling: an offline metric you can compute today and an online metric that reflects the business."},
  {"nodes":[{"id":"a","label":"1. Clarify, frame","sub":"goal, scale, ML task","col":0,"row":0},{"id":"b","label":"2. Metrics","sub":"offline + online","col":1,"row":0},{"id":"c","label":"3. Data, labels","sub":"sources, sampling","col":2,"row":0,"hl":true},{"id":"d","label":"4. Features","sub":"user, item, context","col":2,"row":1},{"id":"e","label":"5. Model","sub":"baseline → stronger","col":1,"row":1},{"id":"f","label":"6. Serving","sub":"latency, funnel","col":0,"row":1},{"id":"g","label":"7. Evaluate, A/B","sub":"offline → online","col":0,"row":2},{"id":"h","label":"8. Monitor, iterate","sub":"drift, retrain","col":1,"row":2}],"note":"Where do labels come from, how delayed and noisy are they, and how will you sample negatives and handle imbalance?"},
  {"nodes":[{"id":"a","label":"1. Clarify, frame","sub":"goal, scale, ML task","col":0,"row":0},{"id":"b","label":"2. Metrics","sub":"offline + online","col":1,"row":0},{"id":"c","label":"3. Data, labels","sub":"sources, sampling","col":2,"row":0},{"id":"d","label":"4. Features","sub":"user, item, context","col":2,"row":1,"hl":true},{"id":"e","label":"5. Model","sub":"baseline → stronger","col":1,"row":1},{"id":"f","label":"6. Serving","sub":"latency, funnel","col":0,"row":1},{"id":"g","label":"7. Evaluate, A/B","sub":"offline → online","col":0,"row":2},{"id":"h","label":"8. Monitor, iterate","sub":"drift, retrain","col":1,"row":2}],"note":"Group features by entity: user, item, user-item interaction, context. Say which are batch, streaming or request-time."},
  {"nodes":[{"id":"a","label":"1. Clarify, frame","sub":"goal, scale, ML task","col":0,"row":0},{"id":"b","label":"2. Metrics","sub":"offline + online","col":1,"row":0},{"id":"c","label":"3. Data, labels","sub":"sources, sampling","col":2,"row":0},{"id":"d","label":"4. Features","sub":"user, item, context","col":2,"row":1},{"id":"e","label":"5. Model","sub":"baseline → stronger","col":1,"row":1,"hl":true},{"id":"f","label":"6. Serving","sub":"latency, funnel","col":0,"row":1},{"id":"g","label":"7. Evaluate, A/B","sub":"offline → online","col":0,"row":2},{"id":"h","label":"8. Monitor, iterate","sub":"drift, retrain","col":1,"row":2}],"note":"Propose a simple baseline, then the model you would actually ship, with its loss. Multi-stage if the corpus is large."},
  {"nodes":[{"id":"a","label":"1. Clarify, frame","sub":"goal, scale, ML task","col":0,"row":0},{"id":"b","label":"2. Metrics","sub":"offline + online","col":1,"row":0},{"id":"c","label":"3. Data, labels","sub":"sources, sampling","col":2,"row":0},{"id":"d","label":"4. Features","sub":"user, item, context","col":2,"row":1},{"id":"e","label":"5. Model","sub":"baseline → stronger","col":1,"row":1},{"id":"f","label":"6. Serving","sub":"latency, funnel","col":0,"row":1,"hl":true},{"id":"g","label":"7. Evaluate, A/B","sub":"offline → online","col":0,"row":2},{"id":"h","label":"8. Monitor, iterate","sub":"drift, retrain","col":1,"row":2}],"note":"How predictions reach users: batch precompute vs online, latency budget, caching, fallbacks."},
  {"nodes":[{"id":"a","label":"1. Clarify, frame","sub":"goal, scale, ML task","col":0,"row":0},{"id":"b","label":"2. Metrics","sub":"offline + online","col":1,"row":0},{"id":"c","label":"3. Data, labels","sub":"sources, sampling","col":2,"row":0},{"id":"d","label":"4. Features","sub":"user, item, context","col":2,"row":1},{"id":"e","label":"5. Model","sub":"baseline → stronger","col":1,"row":1},{"id":"f","label":"6. Serving","sub":"latency, funnel","col":0,"row":1},{"id":"g","label":"7. Evaluate, A/B","sub":"offline → online","col":0,"row":2,"hl":true},{"id":"h","label":"8. Monitor, iterate","sub":"drift, retrain","col":1,"row":2}],"note":"Offline evaluation on a time-based split, then shadow, canary and an A/B test with guardrails."},
  {"nodes":[{"id":"a","label":"1. Clarify, frame","sub":"goal, scale, ML task","col":0,"row":0},{"id":"b","label":"2. Metrics","sub":"offline + online","col":1,"row":0},{"id":"c","label":"3. Data, labels","sub":"sources, sampling","col":2,"row":0},{"id":"d","label":"4. Features","sub":"user, item, context","col":2,"row":1},{"id":"e","label":"5. Model","sub":"baseline → stronger","col":1,"row":1},{"id":"f","label":"6. Serving","sub":"latency, funnel","col":0,"row":1},{"id":"g","label":"7. Evaluate, A/B","sub":"offline → online","col":0,"row":2},{"id":"h","label":"8. Monitor, iterate","sub":"drift, retrain","col":1,"row":2,"hl":true}],"note":"Monitor data, predictions and business metrics; retrain on a schedule or on drift. The loop closes: new logs become new training data."}]}
```

## How it works: each step in detail

### 1. Clarify and frame (5 minutes)

Ask questions that change the design, not trivia. Good ones:

- **Business goal**: grow engagement, revenue, safety, retention? What is the product surface?
- **Scale**: users (DAU), items in the corpus, QPS, how fast new items arrive.
- **Latency and freshness**: is this on the request path (under 100–300 ms) or offline?
- **Constraints**: privacy, cold start, regions, languages, explainability.

Then state the ML task in one sentence: "Given a user and context, rank candidate videos by predicted value, where value combines P(watch > 30 s), expected watch time and P(like)."

### 2. Metrics (3–5 minutes)

| Layer | Examples |
|---|---|
| Offline, model quality | log loss, AUC, PR-AUC, NDCG@k, recall@k, MAE, calibration |
| Online, product | CTR, watch time per DAU, conversions, revenue, retention, reports |
| Guardrails | latency p99, crash rate, unsubscribes, diversity, creator fairness |

Say explicitly why the offline metric is a reasonable proxy and how it can mislead.

### 3. Data and labels

Sources (logs, user actions, human review), label definition (what counts as positive, and in what window), delays, noise, biases (position bias, selection bias, feedback loops), sampling (negatives, downsampling), and train/validation/test split **by time**.

### 4. Features

Organise by entity. For a recommender: user (demographics, history embeddings), item (content embedding, age, popularity), user-item (past interactions with this creator), context (time, device, location). Mention freshness: batch daily vs streaming minutes vs computed at request time.

### 5. Model

Always start with a baseline (popularity, logistic regression, GBDT) then the production model and why. Name the loss. For large corpora, say "multi-stage: retrieval then ranking" before anyone asks.

### 6. Serving

Batch vs online inference, the latency budget per stage, ANN indexes, caching, model size and hardware, and what happens when the model times out.

### 7. Evaluation and experiments

Offline replay on a later time window, then shadow traffic, canary, and an A/B test with a primary metric, guardrails, a pre-computed sample size and a fixed duration.

### 8. Monitoring and iteration

Data quality, feature drift, prediction distribution, delayed-label performance, business KPI. Retraining cadence and triggers. Then: "next iterations would be..." (this is where you show seniority).

> [!KEY] Spend depth where the problem is hard
> Every prompt has one or two hard boxes. Recommenders: retrieval at scale and the objective. Fraud: labels, delays, adversaries. ETA: loss and segment errors. Harmful content: labels, precision at the action threshold, multimodality. Name the hard box early and go deep there.

## The production loop behind the framework

```diagram
{"type":"cycle","title":"The ML product loop","center":"data flywheel","items":["Serve predictions","Log impressions + features",{"label":"Join delayed labels","hl":true},"Train + validate","A/B test","Ship + monitor"]}
```

The framework is the interview narrative; the cycle is the system you are describing. The join step is highlighted because most silent bugs (leakage, skew, missing labels) happen there.

## Worked example: back-of-envelope for a feed ranker

Prompt: rank posts for 500M daily active users who open the feed 10 times a day.

- Requests: \( 500\text{M} \times 10 / 86{,}400 \approx 58{,}000 \) feed loads per second on average; plan for about 3× at peak, so roughly 175k QPS.
- If ranking scores 500 candidates per request, the ranker does \( 175{,}000 \times 500 \approx 8.7 \times 10^{7} \) scorings per second. That number is why heavy models only see a few hundred items and why retrieval must be cheap.
- Latency budget of 300 ms end to end might split as: 30 ms feature fetch, 50 ms retrieval, 120 ms ranking, 30 ms re-ranking, the rest network and rendering.
- Logs: 500M users × 10 sessions × 30 impressions ≈ 150 billion impression rows per day. You will downsample negatives for training.

> [!EXAMPLE] A 45-minute time plan
> 0–5 clarify and frame. 5–10 metrics. 10–18 data and features. 18–30 model (the deep part). 30–37 serving. 37–42 evaluation and A/B. 42–45 monitoring and next steps. Adjust: if the interviewer pulls you into one box, follow them.

```diagram
{"type":"timeline","title":"Spending 45 minutes","lanes":["Interview"],"width":430,"unit":"min","max":45,"tick":5,"spans":[
 {"lane":"Interview","start":0,"end":5,"label":"Frame"},
 {"lane":"Interview","start":5,"end":10,"label":"Metrics"},
 {"lane":"Interview","start":10,"end":18,"label":"Data+feat"},
 {"lane":"Interview","start":18,"end":30,"label":"Model","hl":true},
 {"lane":"Interview","start":30,"end":37,"label":"Serving"},
 {"lane":"Interview","start":37,"end":42,"label":"A/B"},
 {"lane":"Interview","start":42,"end":45,"label":"Mon"}],
 "caption":"About a quarter of the time on the model; the rest is what separates seniors from juniors."}
```

## Pitfalls

> [!PITFALL] Model-first answers
> Opening with "I'd use a transformer" before defining the label and metric. The interviewer cannot judge a model choice without knowing what it optimises.

> [!PITFALL] Random splits for time-dependent data
> Shuffled splits leak the future into training (a user's later behaviour helps predict their earlier clicks). Always split by time for anything deployed into the future.

> [!PITFALL] One metric only
> Optimising CTR alone rewards clickbait. Always pair a primary metric with guardrails and say how they could conflict.

> [!DEEP] What separates levels
> **Mid-level (E4/L4)**: covers all eight boxes correctly with a standard design. **Senior (E5/L5)**: identifies the hard box unprompted, quantifies trade-offs (latency, cost, sample size), discusses biases in the data (position bias, selection bias, feedback loops) and proposes concrete mitigations, and has an iteration plan. **Staff (E6+)**: frames the problem in terms of the business (what the metric should be, long-term vs short-term value, ecosystem effects on creators or advertisers), anticipates org and platform concerns (shared feature store, reusable embeddings, experimentation platform), and knows where the published industry designs differ and why.
>
> Two habits signal seniority cheaply. First, **always quantify**: QPS, candidate counts, storage, sample sizes. Second, **always name the failure mode** of each choice: "two-tower retrieval cannot model fine-grained user-item interactions, which is why a cross-feature ranker follows it."
>
> Aminian and Xu (2023) use a seven-step version (clarify, frame as ML, data preparation, model development, evaluation, deployment and serving, monitoring). Chip Huyen (2022) frames the same loop as iterative: scoping, data engineering, model development, deployment, monitoring and continual learning, business analysis. The order matters less than covering every box and showing iteration.

> [!INTERVIEW] Phrases that help
> "Before modelling, let me make sure I optimise the right thing." "This is the hardest part of the problem, so I'll go deeper here." "The baseline I'd ship in week one is ..." "This would fail if ..., so I'd monitor ..."

> [!REMEMBER]
> - Eight steps: frame, metrics, data, features, model, serving, evaluate and A/B, monitor.
> - Quantify scale early; it justifies multi-stage designs and model size.
> - Identify the hard box and spend your depth there.

### Check yourself
- List the eight steps of the framework in order. :: Clarify and frame, metrics, data and labels, features, model, serving, evaluation and A/B, monitoring and iteration.
- 500M DAU each opening the feed 10 times a day gives about how many average QPS? :: About 58,000 per second (500M × 10 / 86,400), so plan roughly 3× at peak.
- Why must data for most production models be split by time? :: Random splits leak future information into training and overstate offline quality.
- Give one primary metric and two guardrails for a video recommender. :: Primary: watch time per DAU; guardrails: p99 latency and dislike or report rate.
- What signals seniority in an ML design round? :: Identifying the hard box, quantifying trade-offs, naming data biases with mitigations, and an iteration plan.

### Flashcards
- ML design framework (8 steps) :: Frame, metrics, data and labels, features, model, serving, evaluation and A/B, monitoring.
- Guardrail metric :: A metric that must not get worse (latency, reports, unsubscribes) while you optimise the primary metric.
- Why multi-stage ranking? :: Scoring millions of items with a heavy model per request is impossible; cheap retrieval narrows to hundreds first.
- Time-based split :: Train on the past, validate on a later window, test on the latest; mirrors deployment.
- Most common bug location in the ML loop :: The join between logged features and delayed labels (leakage, skew, missing labels).
- Feed QPS back-of-envelope :: DAU × sessions per day / 86,400, then × about 3 for peak.

# Framing business problems as ML problems
<!-- mins: 14 | tags: problem-framing, objectives, metrics, feedback-loops -->

> [!TLDR]
> Framing turns a business wish ("more engagement", "less fraud") into a precise ML task: **the prediction target, the label source, the objective, the decision rule, and the metrics** that prove it worked. Most failed ML projects optimise a proxy that drifts away from the goal, or create a feedback loop that poisons their own training data.

## The problem

"Increase user engagement" is not an ML problem. A model needs an input, a target, and a loss. The choices you make here decide everything downstream, and they are where Goodhart's law bites: **when a measure becomes a target, it ceases to be a good measure**.

YouTube optimised clicks before 2012 and got clickbait thumbnails; it switched toward watch time, then later added satisfaction surveys and "valued watch time" because pure watch time also rewarded content people regretted.

## The intuition

Framing is a chain. Each link must hold:

```diagram
{"type":"flow","title":"From business goal to ML task","gap":[172,90],"nodes":[
 {"id":"g","label":"Business goal","sub":"retention, revenue","kind":"actor","col":0,"row":0},
 {"id":"n","label":"North-star metric","sub":"weekly active days; too slow to train on","col":1,"row":0},
 {"id":"p","label":"Proxy you can predict","sub":"P(watch > 30 s)","col":2,"row":0,"hl":true},
 {"id":"l","label":"Label source","sub":"logs, reviewers","kind":"store","col":2,"row":1},
 {"id":"m","label":"Model + loss","sub":"BCE, ranking loss","col":1,"row":1},
 {"id":"d","label":"Decision rule","sub":"rank, threshold","col":0,"row":1}],
 "edges":[{"from":"g","to":"n"},{"from":"n","to":"p"},{"from":"p","to":"l"},{"from":"l","to":"m"},{"from":"m","to":"d"},{"from":"d","to":"g","label":"A/B test closes the loop","style":"dashed"}],
 "caption":"The proxy is the weakest link: it must be fast, frequent and causally tied to the north star."}
```

## How it works

### Step 1: is ML even needed?

ML makes sense when the pattern is complex, examples are plentiful, the pattern is repetitive, mistakes are cheap enough, and the problem is at scale (Chip Huyen's checklist, 2022). If a few rules get 90% of the value, ship rules first and use them as the baseline.

### Step 2: choose the ML task type

| Business question | ML task | Typical loss |
|---|---|---|
| Will this user click? | Binary classification | Binary cross-entropy |
| Which of 50 categories? | Multiclass | Softmax cross-entropy |
| How long until arrival? | Regression | MAE / Huber / quantile |
| Which items first? | Ranking | Pairwise / listwise, or pointwise BCE |
| Will treatment change behaviour? | Uplift (causal) | Meta-learners |
| How many units next week? | Forecasting | Quantile (pinball) |

A recurring framing trick: **turn ranking into pointwise classification** (predict P(engage) per item, sort by it). It is simple, calibrated scores are reusable across surfaces, and it is what most industrial rankers actually do, with listwise tweaks.

### Step 3: choose the objective, usually multi-objective

Real products care about several outcomes. A common pattern (used in Meta feed ranking and many others) is a **value model**: predict several probabilities with one multi-task network, then combine them with business weights.

$$
\text{score}(u, i) = \sum_{k} w_k \, \hat{p}_k(u, i)
$$

Here \( u \) is the user, \( i \) the item, \( \hat{p}_k \) the predicted probability of event \( k \) (like, comment, share, hide), and \( w_k \) a weight chosen by the product team (negative for bad events such as "hide"). The weights are tuned by A/B tests, not by gradient descent.

### Step 4: label sources

- **Explicit feedback**: ratings, likes, reports. Clear but sparse and biased toward extreme opinions.
- **Implicit feedback**: clicks, dwell time, purchases, completions. Plentiful but noisy (a click is not satisfaction).
- **Human annotation**: policy reviewers, relevance raters. Expensive, slow, high quality if guidelines are good.
- **Derived / natural labels**: arrival time for ETA, chargeback for fraud. Free but often **delayed**.

Always state the **label window**: "a conversion counts if it happens within 7 days of the click." Shorter windows give fresher training data but miss late positives.

### Step 5: the decision rule

Many models produce a probability, but the business needs an action. With costs, the optimal threshold for a calibrated probability \( p \) is:

$$
\text{act if } p \cdot C_{FN} > (1-p) \cdot C_{FP} \iff p > t^{*} = \frac{C_{FP}}{C_{FP} + C_{FN}}
$$

\( C_{FN} \) is the cost of missing a positive (fraud let through) and \( C_{FP} \) the cost of a false alarm (a good customer blocked). The rule says: act when the expected cost of not acting exceeds the expected cost of acting.

### Step 6: feedback loops

When the model's outputs decide what data you collect, you get a **feedback loop**:

- A recommender only gets labels on items it chose to show, so unseen items never get a chance (**exposure / selection bias**, rich-get-richer popularity).
- A fraud model's blocked transactions never get a true label (**selective labels**).
- A loan model never learns whether rejected applicants would have repaid.

Mitigations: reserve a small **exploration** slice (random or bandit-chosen items, about 1–5% of traffic), log the **propensity** (probability the item was shown) to reweight later, and keep a **holdout** that the model does not act on.

## Worked example

### A value model

A post has predicted \( \hat{p}_{\text{like}} = 0.10 \), \( \hat{p}_{\text{comment}} = 0.02 \), \( \hat{p}_{\text{share}} = 0.01 \), \( \hat{p}_{\text{hide}} = 0.005 \). Weights: like 1, comment 5, share 10, hide −50.

Score \( = 0.10 + 5(0.02) + 10(0.01) - 50(0.005) = 0.10 + 0.10 + 0.10 - 0.25 = 0.05 \).

A second post has \( 0.08, 0.01, 0.005, 0.0005 \): score \( = 0.08 + 0.05 + 0.05 - 0.025 = 0.155 \). The second ranks higher despite fewer likes because people rarely hide it.

### A cost-based threshold

Fraud: blocking a good transaction costs about \$5 (lost margin, angry customer); missing a fraud costs \$200 (chargeback plus fees). Then \( t^{*} = 5 / 205 \approx 0.024 \). Block anything with calibrated fraud probability above 2.4%, far below the naive 0.5.

> [!TRY] Verify the optimal threshold by simulation
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> n = 200_000
> p = rng.beta(0.3, 15, n)                   # calibrated fraud probabilities, mean ~2%
> y = rng.random(n) < p                      # outcomes drawn from those probabilities
> C_FP, C_FN = 5.0, 200.0                    # $ per wrongly blocked good txn / per missed fraud
> def cost(t):
>     block = p >= t
>     return C_FP * np.sum(block & ~y) + C_FN * np.sum(~block & y)
> ts = np.linspace(0.005, 0.5, 100)
> costs = [cost(t) for t in ts]
> print(f"fraud rate {y.mean():.3%}")
> print(f"theory t* = {C_FP / (C_FP + C_FN):.3f}, empirical best t = {ts[np.argmin(costs)]:.3f}")
> print(f"cost at t=0.5: ${cost(0.5):,.0f}   cost at best t: ${min(costs):,.0f}")
> # theory 0.024, empirical ~0.025; the 0.5 threshold costs about twice as much
> ```

## Pitfalls

> [!PITFALL] Optimising an easy proxy
> Clicks are easy to predict and abundant, so teams optimise them and get clickbait. Ask: if the model maximised this metric perfectly, would the business be happy? If not, add counter-objectives (hides, dwell, surveys) or guardrails.

> [!PITFALL] Using the 0.5 threshold
> 0.5 is optimal only when false positives and false negatives cost the same and the model is calibrated. Real costs are almost never symmetric.

> [!PITFALL] Ignoring who generated the data
> Training on logs from the old model teaches the new model to imitate the old one's exposure decisions. Without exploration or propensity correction, it cannot discover better items.

> [!ANALOGY]
> A proxy metric is like judging a restaurant by how many people walk in. It works until the restaurant puts a flashing sign outside and serves bad food. Walk-ins go up; repeat visits go down.

> [!DEEP] Framing choices experts argue about
> **Short-term vs long-term objectives.** Immediate engagement is easy to measure but can hurt retention. Industry uses (a) **surrogate metrics** validated to predict long-term outcomes (Athey et al., "The Surrogate Index", 2019), (b) **long-term holdouts** that keep a small group on the old system for months, and (c) survey-based labels: YouTube trains a model to predict survey responses ("was this video worth your time?") and uses it as one objective, since most users never answer surveys.
>
> **Regression vs classification for continuous targets.** Predicting watch time directly with MSE is dominated by long videos. Covington et al. (2016) used **weighted logistic regression**: positive impressions weighted by watch time, negatives weight 1, so the learned odds approximate expected watch time. Many systems bucket continuous targets into classes for stability.
>
> **Multi-task vs separate models.** One shared-bottom or MMoE network (Zhao et al., "Recommending What Video to Watch Next", RecSys 2019) shares representation learning across tasks, helps sparse tasks (shares) with dense ones (clicks), and is cheaper to serve. Watch for negative transfer between conflicting tasks; MMoE and PLE (Tencent, 2020) add task-specific gating to reduce it.
>
> **Exploration is a framing decision.** Contextual bandits (LinUCB, Thompson sampling) formalise the explore/exploit trade-off. Even a tiny epsilon-greedy slice produces unbiased data that later enables off-policy evaluation with inverse propensity scoring: \( \hat{V} = \frac{1}{n}\sum_i \frac{\pi_{\text{new}}(a_i \mid x_i)}{\pi_{\text{log}}(a_i \mid x_i)} r_i \), the average reward re-weighted by how much more (or less) the new policy would have chosen the logged action.

> [!INTERVIEW]
> Say the chain aloud: "The business goal is X; the north star is Y, which is too slow to train on, so my proxy label is Z, defined as ... within a window of ...; my decision rule is ...; and I'll watch for the feedback loop where ..."

> [!REMEMBER]
> - Frame as a chain: goal, north star, proxy label, model and loss, decision rule, A/B test.
> - Multi-objective value models combine predicted probabilities with business weights tuned online.
> - With calibrated scores, the cost-optimal threshold is \( C_{FP}/(C_{FP}+C_{FN}) \), rarely 0.5.

### Check yourself
- State Goodhart's law and an ML example. :: When a measure becomes a target it stops being a good measure; optimising clicks produced clickbait.
- What is a value model? :: A weighted sum of predicted event probabilities (like, share, hide) with weights set by the product team and tuned by A/B tests.
- Derive the cost-optimal threshold for a calibrated probability. :: Act when \( p\,C_{FN} > (1-p)\,C_{FP} \), so \( t^{*} = C_{FP}/(C_{FP}+C_{FN}) \).
- Give two examples of feedback loops and one mitigation. :: Recommenders only see labels on shown items; fraud blocks hide labels. Mitigate with a small exploration or holdout slice and logged propensities.
- Why did Covington et al. use weighted logistic regression for watch time? :: Weighting positives by watch time makes the learned odds approximate expected watch time, avoiding unstable regression on heavy-tailed targets.

### Flashcards
- Goodhart's law :: When a measure becomes a target, it ceases to be a good measure.
- Proxy metric requirements :: Fast, frequent, predictable, and causally tied to the north-star metric.
- Cost-optimal threshold :: \( t^{*} = C_{FP} / (C_{FP} + C_{FN}) \) for calibrated probabilities.
- Selective labels :: Outcomes are only observed for cases the system allowed (approved loans, unblocked payments).
- Value model :: score = sum of business weights × predicted probabilities of events; negative weights for hides and reports.
- Label window :: The time span after an event in which an outcome counts as a positive label; trades freshness for completeness.
- Exploration slice :: A small fraction of traffic served randomly or by a bandit to collect unbiased data and break feedback loops.

# Data for ML systems: logging, labeling, sampling and imbalance
<!-- mins: 16 | tags: data, labeling, weak-supervision, sampling, class-imbalance -->

> [!TLDR]
> Data decides model quality more than architecture does. Production training data comes from **logs joined with delayed labels**, from **human or weak labels**, and is shaped by **sampling** (negative downsampling, stratification) and **imbalance handling** (reweighting, resampling, threshold moving). Every shortcut here must be corrected later, for example re-calibrating after downsampling.

## The problem

Your model can only learn what the data shows it. Three things routinely go wrong: the features in training differ from those at serving (logging bugs), labels are noisy, delayed or missing, and the class you care about is 0.1% of examples so the model learns to ignore it.

## The intuition

Think of a training row as a photograph of the moment a prediction was made, with the outcome written on the back later. If you take the photo afterwards, it includes things that had not happened yet (leakage). If you forget to write the outcome, the row is useless.

```diagram
{"type":"flow","title":"Log-and-join: building training data","gap":[172,92],"nodes":[
 {"id":"req","label":"Request","sub":"user, context","kind":"actor","col":0,"row":0},
 {"id":"srv","label":"Model server","sub":"scores items","col":1,"row":0},
 {"id":"log","label":"Impression log","sub":"request_id, features, score, position","kind":"queue","col":2,"row":0,"hl":true},
 {"id":"ev","label":"Outcome events","sub":"click, watch, purchase","kind":"queue","col":2,"row":1},
 {"id":"join","label":"Label join","sub":"by request_id + window","col":1,"row":1},
 {"id":"tr","label":"Training table","sub":"sampled, versioned","kind":"store","col":0,"row":1}],
 "edges":[{"from":"req","to":"srv"},{"from":"srv","to":"log","label":"log"},{"from":"log","to":"join"},{"from":"ev","to":"join","label":"later"},{"from":"join","to":"tr"}],
 "caption":"Logging the exact features used at serving time is the simplest cure for training-serving skew."}
```

## How it works

### Logging

- Log every **impression** (what was shown, where, with which model version and score), not only clicks; negatives are the items shown but not engaged.
- Give each request a **request_id** and log the **feature vector actually used**. Training on these logs ("log and wait") removes a whole class of skew bugs.
- Log **position** and **propensity** (the probability that item was shown) so you can correct position bias and run off-policy evaluation later.
- Define the **label window** and wait for it to close before treating a row as negative.

### Labeling

| Method | How | When |
|---|---|---|
| Natural labels | Outcome observed by the system (click, arrival time, chargeback) | Most recs, ads, ETA, fraud |
| Human annotation | Raters follow guidelines; measure agreement | Policy, relevance, medical |
| Weak supervision | Many noisy heuristics combined into probabilistic labels | Bootstrapping a classifier fast |
| Semi-supervised / self-training | Model labels confident unlabelled examples | Lots of unlabelled data |
| Active learning | Send the most informative examples (uncertain, diverse) to humans | Label budget is tight |
| LLM labeling | Prompted LLM labels, audited against humans | Text tasks, 2023 onward |

**Inter-annotator agreement** tells you whether the task is well defined. Cohen's kappa corrects raw agreement for chance:

$$
\kappa = \frac{p_o - p_e}{1 - p_e}
$$

\( p_o \) is the observed fraction of items both raters agree on; \( p_e \) is the agreement expected by chance from each rater's label frequencies. \( \kappa = 1 \) is perfect, 0 is chance; above about 0.6 is usually considered substantial.

**Weak supervision** (Ratner et al., Snorkel, VLDB 2018): write labeling functions such as "contains a URL from a known spam domain → spam", "sender in contacts → not spam". Each is noisy and covers few examples. A **label model** estimates each function's accuracy from their agreements and disagreements and outputs a probabilistic label, which then trains a normal discriminative model that generalises beyond the rules.

### Sampling

- **Negative downsampling**: keep all positives and a fraction \( w \) of negatives. Training is much cheaper and the model sees more positives per batch. It shifts the predicted probabilities, so you must correct them (below).
- **Stratified sampling**: preserve proportions of important groups (countries, rare classes) in each split.
- **Reservoir sampling**: keep a uniform sample of size \( k \) from an unbounded stream: keep item \( n \) with probability \( k/n \), replacing a random slot.
- **Importance sampling**: draw from a convenient distribution and reweight each example by \( p(x)/q(x) \).

### Correcting downsampled probabilities

If the model is trained with negatives kept at rate \( w \), its prediction \( q \) relates to the true probability \( p \) by \( q = \frac{p}{p + (1-p)\,w} \). Inverting gives the correction used in He et al. (Facebook, 2014):

$$
p = \frac{q}{q + (1 - q)/w}
$$

### Class imbalance

1. **Use the right metric**: PR-AUC, recall at fixed precision, or cost, not accuracy (99.9% accuracy by predicting "not fraud").
2. **Reweight the loss**: give the rare class a higher weight (inverse frequency, or tuned).
3. **Resample**: oversample positives, undersample negatives. SMOTE creates synthetic positives by interpolation; it helps less than people hope with strong models like GBDT.
4. **Focal loss** (Lin et al., 2017): \( FL = -(1-p_t)^{\gamma}\log p_t \) down-weights easy examples so training focuses on hard ones.
5. **Move the threshold** using costs (previous lesson) instead of changing the data.

> [!KEY] Resampling changes calibration, not ranking
> Downsampling and class weights barely change the **order** of scores (AUC is similar) but shift the **probabilities**. If anything downstream uses the probability itself (ads auctions, value models, thresholds), re-calibrate.

## Worked example

### Downsampling correction

True CTR is 1%. You keep \( w = 5\% \) of negatives. Among 10,000 impressions: 100 positives, 9,900 negatives, of which 495 are kept. The training set's positive rate is \( 100/595 \approx 16.8\% \), and a good model will predict around 0.168 for an average item.

Correct it: \( p = 0.168 / (0.168 + 0.832/0.05) = 0.168 / (0.168 + 16.64) \approx 0.0100 \). Back to 1%.

### Cohen's kappa

Two raters label 100 posts. Both say "violating" on 40, both "fine" on 45, and they disagree on 15. So \( p_o = 0.85 \). Rater A says violating 50 times, rater B 45 times, so \( p_e = 0.50 \times 0.45 + 0.50 \times 0.55 = 0.225 + 0.275 = 0.50 \). Then \( \kappa = (0.85 - 0.50)/(1 - 0.50) = 0.70 \): substantial, but the 15% disagreement is your label-noise floor.

> [!TRY] Downsampling correction and kappa
> ```python
> import numpy as np
> rng = np.random.default_rng(1)
> n = 1_000_000
> p_true = 1 / (1 + np.exp(-rng.normal(-5, 1.5, n)))   # true click probabilities, mean ~1.8%
> y = rng.random(n) < p_true
> w = 0.05                                             # keep 5% of negatives
> keep = y | (rng.random(n) < w)
> print(f"base rate {y.mean():.4f} -> after downsampling {y[keep].mean():.4f}")
> q = p_true / (p_true + (1 - p_true) * w)             # what a perfect model on sampled data predicts
> p_back = q / (q + (1 - q) / w)                       # the correction
> print("max error after correction:", float(np.max(np.abs(p_back - p_true))))
>
> def cohen_kappa(a, b):
>     a, b = np.asarray(a), np.asarray(b)
>     po = np.mean(a == b)                             # observed agreement
>     pe = sum(np.mean(a == k) * np.mean(b == k) for k in np.union1d(a, b))  # chance agreement
>     return (po - pe) / (1 - pe)
> a = [1]*40 + [1]*10 + [0]*5 + [0]*45
> b = [1]*40 + [0]*10 + [1]*5 + [0]*45
> print(f"kappa = {cohen_kappa(a, b):.3f}")            # 0.700
> ```

## Pitfalls

> [!PITFALL] Treating "no click yet" as negative
> If you build labels before the window closes, late positives become false negatives. This is the **delayed feedback** problem in ads conversions (lesson on CTR prediction).

> [!PITFALL] Sampling before splitting
> Oversampling positives and then splitting puts copies of the same example in train and test. Split by time first, then resample only the training set.

> [!PITFALL] Survivorship in logs
> Logs only contain what the current system did. Users who churned, items never shown, and blocked transactions are missing, so offline evaluation is biased toward the old policy.

> [!ANALOGY]
> Weak supervision is like polling ten unreliable witnesses. None is trustworthy alone, but by noticing who agrees with whom, you can estimate each witness's reliability and reconstruct the most likely story.

> [!DEEP] Expert notes on data
> **Label noise has structure.** Noise is rarely uniform: raters confuse specific classes, and implicit feedback is biased by position. Confident learning (Northcutt et al., "Confident Learning", JAIR 2021; the cleanlab library) estimates the joint distribution of noisy and true labels from out-of-sample predicted probabilities and flags likely mislabeled rows. Auditing the top 1% of flagged examples is often the highest-return data work you can do.
>
> **Hard negatives and easy negatives.** In retrieval, random negatives are too easy; the model learns little. Mixing in **hard negatives** (items the current model ranks high but the user ignored) sharpens decision boundaries, but too many hard negatives include false negatives (items the user would like but never saw). Typical recipes mix in-batch random negatives with a small share of mined hard negatives.
>
> **Data freshness beats data volume past a point.** He et al. (2014) found that training on more recent data noticeably improved click prediction; a model one week stale lost measurable normalised entropy. This motivates daily or online retraining in ads and recs.
>
> **LLM labeling** is now standard for text tasks: prompt a strong model with the annotation guideline, measure its agreement with humans on a gold set (aim for agreement comparable to human-human kappa), and route low-confidence or disagreement cases to humans. Distil the result into a small model for serving (see the LLM features lesson).
>
> **Privacy is a data design constraint.** Logging raw content and identifiers may be restricted (GDPR, data retention limits). Designs use pseudonymous IDs, retention windows, aggregation, and sometimes on-device learning or differential privacy; mention it when the product handles personal data.

> [!INTERVIEW]
> When asked "how do you get labels?", give the primary source, its delay and noise, how you would audit it (agreement, spot checks), and the fallback (weak supervision or active learning) if labels are scarce.

> [!REMEMBER]
> - Log impressions with request_id, features used, position and model version; join labels after the window closes.
> - Downsampling negatives is fine for training cost but requires \( p = q/(q + (1-q)/w) \) correction.
> - Imbalance: right metric first, then reweighting or resampling, then threshold moving.

### Check yourself
- Why log the feature vector at serving time? :: Training on exactly what the model saw at prediction time eliminates most training-serving skew and leakage.
- A model trained with 10% of negatives predicts 0.2. What is the corrected probability? :: \( 0.2/(0.2 + 0.8/0.1) = 0.2/8.2 \approx 0.024 \).
- What does Cohen's kappa correct for? :: Agreement expected by chance given each rater's label frequencies.
- How does weak supervision produce labels? :: Many noisy labeling functions are combined by a label model that estimates their accuracies, producing probabilistic labels for training a discriminative model.
- Why split before oversampling? :: Otherwise copies of the same positive land in both train and test, inflating metrics.

### Flashcards
- Log and wait :: Log features at serving time and wait for labels, so training uses exactly what serving saw.
- Downsampling correction :: \( p = q/(q + (1-q)/w) \) where \( w \) is the kept fraction of negatives.
- Cohen's kappa :: \( (p_o - p_e)/(1 - p_e) \): agreement beyond chance; above ~0.6 is substantial.
- Snorkel / weak supervision :: Labeling functions plus a label model that learns their accuracies to make probabilistic labels.
- Reservoir sampling :: Keep the n-th stream item with probability k/n, replacing a random slot; uniform sample of size k.
- Focal loss :: \( -(1-p_t)^{\gamma}\log p_t \): down-weights easy examples for imbalanced problems.
- Active learning :: Spend the labeling budget on the examples the model is most uncertain about or that are most diverse.

# Features at scale: feature stores and training-serving skew
<!-- mins: 16 | tags: features, feature-store, skew, point-in-time, embeddings -->

> [!TLDR]
> Production features come in three freshness tiers (**batch**, **streaming**, **request-time**) and must be computed **identically** for training and serving. A **feature store** gives one definition per feature, an offline store with **point-in-time correct** history for training, and an online store with millisecond lookups for serving. Most silent quality losses in production are **training-serving skew**.

## The problem

A model trained on features computed one way and served features computed another way is effectively a different model in production. Typical story: the data scientist computes "orders in the last 30 days" in SQL over a warehouse; an engineer reimplements it in Java for the online service with a timezone bug. Offline AUC 0.80, online it behaves like 0.72, and nobody notices for months.

A second problem is **time travel**: when building training rows, using a feature's current value instead of its value **at the moment of the prediction** leaks the future.

## The intuition

A feature store is a shared kitchen with one recipe book. The training team and the serving team cook from the same recipe, and the pantry keeps dated jars so you can always ask "what did this ingredient look like on 3 March at 10:00?".

```diagram
{"type":"flow",
 "title":"Feature store architecture",
 "gap":[172,96],
 "nodes":[
 {"id":"ev","label":"Event stream","sub":"Kafka: clicks, orders","kind":"queue","col":0,"row":0},
 {"id":"wh","label":"Warehouse","sub":"tables, logs","kind":"store","col":0,"row":1},
 {"id":"st","label":"Stream jobs","sub":"Flink: 5-min counts","col":1,"row":0},
 {"id":"bt","label":"Batch jobs","sub":"Spark: 30-day aggs","col":1,"row":1},
 {"id":"on","label":"Online store","sub":"Redis / DynamoDB, ms reads","kind":"cache","col":2,"row":0,"hl":true},
 {"id":"off","label":"Offline store","sub":"timestamped history","kind":"store","col":2,"row":1,"hl":true},
 {"id":"srv","label":"Model serving","sub":"lookup by entity id","kind":"actor","col":2,"row":2},
 {"id":"tr","label":"Training","sub":"point-in-time join","kind":"actor","col":1,"row":2}],
 "edges":[
 {"from":"ev","to":"st"},
 {"from":"wh","to":"bt"},
 {"from":"st","to":"on"},
 {"from":"st","to":"off","style":"dashed"},
 {"from":"bt","to":"off"},
 {"from":"bt","to":"on","label":"materialize"},
 {"from":"on","to":"srv","bend":-40},
 {"from":"off","to":"tr"}],
 "steps":[
  {"nodes":[{"id":"ev","label":"Event stream","sub":"Kafka: clicks, orders","kind":"queue","col":0,"row":0,"hl":true},{"id":"wh","label":"Warehouse","sub":"tables, logs","kind":"store","col":0,"row":1,"hl":true},{"id":"st","label":"Stream jobs","sub":"Flink: 5-min counts","col":1,"row":0},{"id":"bt","label":"Batch jobs","sub":"Spark: 30-day aggs","col":1,"row":1},{"id":"on","label":"Online store","sub":"Redis / DynamoDB, ms reads","kind":"cache","col":2,"row":0},{"id":"off","label":"Offline store","sub":"timestamped history","kind":"store","col":2,"row":1},{"id":"srv","label":"Model serving","sub":"lookup by entity id","kind":"actor","col":2,"row":2},{"id":"tr","label":"Training","sub":"point-in-time join","kind":"actor","col":1,"row":2}],"note":"Raw data: a stream of events and a warehouse of historical tables."},
  {"nodes":[{"id":"ev","label":"Event stream","sub":"Kafka: clicks, orders","kind":"queue","col":0,"row":0},{"id":"wh","label":"Warehouse","sub":"tables, logs","kind":"store","col":0,"row":1},{"id":"st","label":"Stream jobs","sub":"Flink: 5-min counts","col":1,"row":0,"hl":true},{"id":"bt","label":"Batch jobs","sub":"Spark: 30-day aggs","col":1,"row":1,"hl":true},{"id":"on","label":"Online store","sub":"Redis / DynamoDB, ms reads","kind":"cache","col":2,"row":0},{"id":"off","label":"Offline store","sub":"timestamped history","kind":"store","col":2,"row":1},{"id":"srv","label":"Model serving","sub":"lookup by entity id","kind":"actor","col":2,"row":2},{"id":"tr","label":"Training","sub":"point-in-time join","kind":"actor","col":1,"row":2}],"note":"One feature definition, executed by batch jobs (daily aggregates) and stream jobs (minute-level counts)."},
  {"nodes":[{"id":"ev","label":"Event stream","sub":"Kafka: clicks, orders","kind":"queue","col":0,"row":0},{"id":"wh","label":"Warehouse","sub":"tables, logs","kind":"store","col":0,"row":1},{"id":"st","label":"Stream jobs","sub":"Flink: 5-min counts","col":1,"row":0},{"id":"bt","label":"Batch jobs","sub":"Spark: 30-day aggs","col":1,"row":1},{"id":"on","label":"Online store","sub":"Redis / DynamoDB, ms reads","kind":"cache","col":2,"row":0},{"id":"off","label":"Offline store","sub":"timestamped history","kind":"store","col":2,"row":1,"hl":true},{"id":"srv","label":"Model serving","sub":"lookup by entity id","kind":"actor","col":2,"row":2},{"id":"tr","label":"Training","sub":"point-in-time join","kind":"actor","col":1,"row":2}],"note":"The offline store keeps every value with its timestamp, so training can reconstruct the past."},
  {"nodes":[{"id":"ev","label":"Event stream","sub":"Kafka: clicks, orders","kind":"queue","col":0,"row":0},{"id":"wh","label":"Warehouse","sub":"tables, logs","kind":"store","col":0,"row":1},{"id":"st","label":"Stream jobs","sub":"Flink: 5-min counts","col":1,"row":0},{"id":"bt","label":"Batch jobs","sub":"Spark: 30-day aggs","col":1,"row":1},{"id":"on","label":"Online store","sub":"Redis / DynamoDB, ms reads","kind":"cache","col":2,"row":0,"hl":true},{"id":"off","label":"Offline store","sub":"timestamped history","kind":"store","col":2,"row":1},{"id":"srv","label":"Model serving","sub":"lookup by entity id","kind":"actor","col":2,"row":2},{"id":"tr","label":"Training","sub":"point-in-time join","kind":"actor","col":1,"row":2}],"note":"The online store keeps only the latest value per entity for low-latency lookups."},
  {"nodes":[{"id":"ev","label":"Event stream","sub":"Kafka: clicks, orders","kind":"queue","col":0,"row":0},{"id":"wh","label":"Warehouse","sub":"tables, logs","kind":"store","col":0,"row":1},{"id":"st","label":"Stream jobs","sub":"Flink: 5-min counts","col":1,"row":0},{"id":"bt","label":"Batch jobs","sub":"Spark: 30-day aggs","col":1,"row":1},{"id":"on","label":"Online store","sub":"Redis / DynamoDB, ms reads","kind":"cache","col":2,"row":0},{"id":"off","label":"Offline store","sub":"timestamped history","kind":"store","col":2,"row":1},{"id":"srv","label":"Model serving","sub":"lookup by entity id","kind":"actor","col":2,"row":2,"hl":true},{"id":"tr","label":"Training","sub":"point-in-time join","kind":"actor","col":1,"row":2,"hl":true}],"note":"Training reads history with point-in-time joins; serving reads the latest values. Same definitions, so no skew."}]}
```

## How it works

### Feature freshness tiers

| Tier | Example | Computed | Latency to use |
|---|---|---|---|
| Batch | user's 30-day order count, item popularity yesterday | Daily Spark job | Hours stale |
| Streaming (near real-time) | clicks in last 5 minutes, trip demand in this zone | Flink / Spark Streaming over Kafka | Seconds to minutes |
| Request-time (on-demand) | query text, time of day, distance from user to restaurant | In the serving path | Fresh, but adds latency |

Fresher features usually help (recent intent matters most in recs, fraud and ETA) but cost more to build and operate.

### Feature engineering patterns at scale

- **Counts and rates over windows**: clicks in 1 h / 1 d / 7 d / 30 d; CTR with smoothing \( \frac{\text{clicks} + \alpha}{\text{impressions} + \alpha + \beta} \) so a 1-for-1 item does not get CTR 1.0.
- **High-cardinality categoricals** (user ID, item ID, query): learned **embeddings**, or the **hashing trick** (hash into \( m \) buckets, accept collisions). Uber's DeepETA (2022) used multiple independent hashes per location cell to undo collisions.
- **Crosses**: country × device, user segment × item category. Manual crosses for linear models; deep models learn them (DCN, DLRM).
- **Bucketisation**: quantile buckets of continuous values, then embed. DeepETA reported that bucketising and embedding every continuous feature beat feeding raw values.
- **Sequence features**: last N item IDs the user engaged with, consumed by attention (DIN, Alibaba 2018; transformers over behaviour sequences).
- **Pretrained embeddings**: text, image and graph embeddings computed once per item and stored as features.

### Point-in-time correctness

Each training row has a timestamp \( t \) (when the prediction would have been made). Every feature must be taken **as of** \( t \): the last value with timestamp \( \le t \) (minus any pipeline delay). This is an **as-of join**.

```diagram
{"type":"timeline","title":"As-of join for user u1","lanes":["orders_30d","labels"],"width":420,"unit":"day of March","max":8,"tick":1,"spans":[
 {"lane":"orders_30d","start":0,"end":2,"label":"= 3"},
 {"lane":"orders_30d","start":2,"end":6,"label":"= 4"},
 {"lane":"orders_30d","start":6,"end":8,"label":"= 9","hl":true},
 {"lane":"labels","start":1.3,"end":1.6,"kind":"comm"},
 {"lane":"labels","start":5.3,"end":5.6,"kind":"comm"}],
 "markers":[{"at":1.4,"label":"row A"},{"at":5.4,"label":"row B"}],
 "caption":"Row A must use 3 and row B must use 4. Using today's value (9) for both is time travel."}
```

### Training-serving skew: causes and cures

| Cause | Cure |
|---|---|
| Two implementations of the same feature (SQL vs Java) | One definition in a feature store, or log-and-wait |
| Time travel in training rows | Point-in-time joins; simulate pipeline delay |
| Different preprocessing (vocab, scaler, defaults for missing) | Ship preprocessing inside the model graph or artifact |
| Freshness differs (training used end-of-day, serving sees mid-day) | Train with the same staleness serving will see |
| Upstream schema or unit change | Data validation (TFX Data Validation, Great Expectations) |
| Feedback: the model changes the data distribution | Monitor, explore, retrain |

> [!KEY] The strongest cure is log-and-wait
> Log the exact feature vector used at serving time with the request id. Training on those logs means training data is, by construction, what serving saw. The cost: a new feature needs weeks of logging before you can train on it, so teams combine logging with point-in-time backfills.

## Worked example

User u1 has daily snapshots of `orders_30d`: 3 on 28 Feb, 4 on 2 Mar, 9 on 6 Mar. Labels: a click on 1 Mar 10:00 and a non-click on 5 Mar 09:00.

- Naive join on "latest value" gives both rows 9. The model learns "users with 9 orders..." from rows where the user actually had 3 or 4 orders. Offline metrics look great because 9 was caused partly by later behaviour; online, the feature value means something else.
- As-of join gives row A = 3 (latest at or before 1 Mar) and row B = 4 (latest at or before 5 Mar). Correct.

> [!TRY] Point-in-time join with pandas
> ```python
> import pandas as pd
> labels = pd.DataFrame({"user": ["u1", "u1", "u2"],
>     "ts": pd.to_datetime(["2026-03-01 10:00", "2026-03-05 09:00", "2026-03-03 12:00"]),
>     "clicked": [1, 0, 1]})
> features = pd.DataFrame({"user": ["u1", "u1", "u1", "u2", "u2"],      # daily snapshots
>     "ts": pd.to_datetime(["2026-02-28", "2026-03-02", "2026-03-06", "2026-03-01", "2026-03-04"]),
>     "orders_30d": [3, 4, 9, 1, 2]})
> # WRONG: the latest value per user leaks the future into older rows
> latest = features.sort_values("ts").groupby("user").tail(1)[["user", "orders_30d"]]
> print(labels.merge(latest, on="user"))                                # u1 gets 9 twice
> # RIGHT: as-of join = last value known at or before each label timestamp
> pit = pd.merge_asof(labels.sort_values("ts"), features.sort_values("ts"),
>                     on="ts", by="user", direction="backward")
> print(pit)                                                            # u1 -> 3 then 4, u2 -> 1
> ```

## Pitfalls

> [!PITFALL] Features that encode the label
> "Number of support tickets" as a feature for churn, computed over a window that includes the churn date. Or "item is in user's library" for a purchase model. Ask of every feature: could I have known this value at prediction time?

> [!PITFALL] Default values that differ
> Training fills missing with the median; serving fills with 0 because the cache missed. Missing-value handling must be part of the shared definition, and cache misses should be logged and monitored.

> [!PITFALL] Freshness mismatch
> Training on features computed at end of day, while serving reads features up to 24 hours stale. The model over-trusts the feature. Train with the staleness you will actually serve.

> [!ANALOGY]
> Training-serving skew is studying for an exam with a textbook whose chapters are in a different order from the one used in the exam room. Everything you learned is technically there, but your reflexes point to the wrong page.

> [!DEEP] Feature platforms in industry
> **Uber Michelangelo** (2017) introduced a shared feature store ("Palette") where teams publish features computed by batch (Hive/Spark) and near-real-time (Kafka/Flink) pipelines; models reference features by name in a small DSL that also handles transformations at serving time, which is how they avoid skew. **Airbnb Zipline** (2018) focused on point-in-time correct backfills. **Feast** (open source, Gojek and Google Cloud, 2019) and **Tecton** (founded by Michelangelo engineers) popularised the offline/online store split; Databricks, Vertex AI and SageMaker ship managed equivalents.
>
> **Embedding features are a special case.** When an upstream embedding model is retrained, its vectors live in a new space; mixing old item embeddings with a new user tower silently breaks retrieval. Version embeddings with their model, backfill atomically, and treat an embedding refresh as a coordinated deployment.
>
> **Online store sizing.** 500M users × 200 features × 4 bytes ≈ 400 GB before replication and overhead, which is why online stores are sharded key-value systems and why teams prune unused features. Feature fetch is often the largest slice of the ranking latency budget; batching lookups (one multi-get per request) and co-locating the store with the model servers matter.
>
> **Real-time features need backfill too.** A streaming feature like "clicks in the last 5 minutes" must be reproducible historically for training. Either log it at serving time or replay the event stream through the same streaming code (the "kappa" approach). Two separate implementations, one batch and one streaming, reintroduce skew.

> [!INTERVIEW]
> Group features by entity and tier: "User features: batch 30-day aggregates, streaming session features, request context. Item features: content embeddings, popularity counts. I'd serve them from an online store, build training data with point-in-time joins or logged features, and monitor feature distributions between training and serving to catch skew."

> [!REMEMBER]
> - Three tiers: batch, streaming, request-time; fresher is better but costlier.
> - Point-in-time (as-of) joins prevent time travel in training data.
> - One feature definition for training and serving, or log-and-wait, prevents skew.

### Check yourself
- What two stores does a feature store contain and what is each for? :: Offline store with timestamped history for point-in-time training data; online store with latest values for millisecond serving lookups.
- What is an as-of join? :: Joining each label row to the latest feature value with timestamp at or before the row's prediction time.
- Give three causes of training-serving skew. :: Duplicate feature implementations, different preprocessing or missing-value defaults, time travel or freshness mismatch.
- Why smooth CTR features? :: Items with few impressions get extreme raw CTRs (1/1 = 100%); smoothing with priors shrinks them toward a base rate.
- What is the downside of log-and-wait? :: New features need weeks of logging before they can be trained on.

### Flashcards
- Training-serving skew :: The model sees different feature values or definitions at serving than in training.
- Point-in-time correctness :: Every training feature is taken as of the prediction timestamp; no future data.
- Feature store :: One feature definition, offline history for training, online store for serving, plus a registry.
- Feature freshness tiers :: Batch (hours), streaming (seconds to minutes), request-time (computed in the serving path).
- Hashing trick :: Map high-cardinality IDs into m buckets with a hash; trades collisions for bounded memory.
- Smoothed CTR :: (clicks + α) / (impressions + α + β): shrinks low-count items toward a prior.

# Recommender systems 1: collaborative filtering and matrix factorization
<!-- mins: 18 | tags: recsys, collaborative-filtering, matrix-factorization, implicit-feedback, ALS -->

> [!TLDR]
> Collaborative filtering recommends what **similar users liked**, using only the interaction matrix. Matrix factorization learns a short vector for every user and every item so that their **dot product predicts the interaction**. For implicit feedback (clicks, views) you treat every cell as a weighted preference with confidence growing with engagement, solved with **ALS**. This dot-product idea is the ancestor of modern two-tower retrieval.

## The problem

You have 100M users and 10M items, and each user has touched maybe 200 items. The user-item matrix is 99.9998% empty. You must guess the missing cells: which unseen items would each user like?

Content-based methods use item attributes (genre, text). They are good for cold start but miss surprising, taste-based patterns. **Collaborative filtering (CF)** uses only behaviour: people who watched A and B also watched C.

## The intuition

Imagine each movie has hidden dials: how much action, how much romance, how serious. Each user has matching preferences for those dials. A user's rating is roughly how well the dials line up. Matrix factorization learns the dials from data alone, without anyone naming them.

```diagram
{"type":"matrix","title":"R ≈ P Qᵀ (4 users, 4 items, k = 2)","items":[
 {"label":"R (ratings, blank = unseen)","values":[[5,4,null,1],[4,null,null,1],[1,1,null,5],[null,1,5,4]],"hl":[[1,1],[1,2]]},
 {"label":"P users","values":[["u0₁","u0₂"],["u1₁","u1₂"],["u2₁","u2₂"],["u3₁","u3₂"]],"hl":[[1,0],[1,1]]},
 {"label":"Qᵀ items","values":[["i0₁","i1₁","i2₁","i3₁"],["i0₂","i1₂","i2₂","i3₂"]],"hl":[[0,2],[1,2]]}],
 "ops":["≈","×"],
 "caption":"Each predicted cell is a user row of P dotted with an item column of Qᵀ; blanks get filled from the learned dials."}
```

## How it works

### Neighbourhood CF

- **User-based**: find users with similar rating vectors (cosine or Pearson similarity), recommend what they liked.
- **Item-based** (Amazon, Linden, Smith and York, "Amazon.com Recommendations: Item-to-Item Collaborative Filtering", IEEE Internet Computing 2003): precompute item-item similarity from co-occurrence; recommend items similar to what the user engaged with. Item similarities are stable and cacheable, which is why item-based CF scaled first.

Cosine similarity between item columns \( a \) and \( b \): \( \cos(a,b) = \frac{a \cdot b}{\lVert a \rVert \lVert b \rVert} \).

### Matrix factorization (explicit ratings)

Predict a rating as a global mean plus biases plus an interaction term:

$$
\hat{r}_{ui} = \mu + b_u + b_i + \mathbf{p}_u^\top \mathbf{q}_i
$$

\( \mu \) is the global average rating, \( b_u \) how much user \( u \) rates above average, \( b_i \) how much item \( i \) is rated above average, and \( \mathbf{p}_u, \mathbf{q}_i \in \mathbb{R}^k \) are the latent vectors (typically \( k \) = 32 to 256).

Train by minimising squared error **on observed cells only**, with L2 regularisation:

$$
\min_{P,Q,b} \sum_{(u,i) \in \mathcal{O}} \left(r_{ui} - \hat{r}_{ui}\right)^2 + \lambda\left(\lVert \mathbf{p}_u \rVert^2 + \lVert \mathbf{q}_i \rVert^2 + b_u^2 + b_i^2\right)
$$

\( \mathcal{O} \) is the set of observed (user, item) pairs and \( \lambda \) the regularisation strength. SGD update per observed rating, with error \( e = r_{ui} - \hat{r}_{ui} \) and learning rate \( \eta \):

$$
\mathbf{p}_u \leftarrow \mathbf{p}_u + \eta\,(e\,\mathbf{q}_i - \lambda \mathbf{p}_u), \qquad \mathbf{q}_i \leftarrow \mathbf{q}_i + \eta\,(e\,\mathbf{p}_u - \lambda \mathbf{q}_i)
$$

This is the method popularised by Koren, Bell and Volinsky, "Matrix Factorization Techniques for Recommender Systems" (IEEE Computer, 2009), after the Netflix Prize.

### Alternating least squares (ALS)

Fix \( Q \): each user's vector is then a small ridge regression with a closed-form solution. Fix \( P \): same for items. Alternate. Each step is embarrassingly parallel across users or items, which is why ALS runs well on Spark (MLlib) for billions of interactions.

### Implicit feedback

Most real data is implicit: views, clicks, purchases, play counts. There are no negatives, only "not observed", which might mean "did not like" or "never saw". Hu, Koren and Volinsky, "Collaborative Filtering for Implicit Feedback Datasets" (ICDM 2008), proposed:

$$
p_{ui} = \begin{cases} 1 & r_{ui} > 0 \\ 0 & r_{ui} = 0 \end{cases} \qquad c_{ui} = 1 + \alpha\, r_{ui}
$$

$$
\min_{P,Q} \sum_{u,i} c_{ui}\left(p_{ui} - \mathbf{p}_u^\top \mathbf{q}_i\right)^2 + \lambda\left(\sum_u \lVert \mathbf{p}_u \rVert^2 + \sum_i \lVert \mathbf{q}_i \rVert^2\right)
$$

\( r_{ui} \) is the raw engagement (play count, minutes), \( p_{ui} \) the binary preference, \( c_{ui} \) the confidence (the paper used \( \alpha \approx 40 \)). The sum runs over **all** cells, including zeros, but each zero has low confidence 1. A clever algebraic trick makes ALS cost proportional to the non-zeros, not the full matrix.

The alternative family is **sampled negatives**: treat a few random unobserved items per positive as negatives and optimise a ranking loss such as **BPR** (Rendle et al., "BPR: Bayesian Personalized Ranking from Implicit Feedback", UAI 2009): \( -\ln \sigma(\hat{x}_{ui} - \hat{x}_{uj}) \) for an observed item \( i \) and unobserved item \( j \).

## Worked example

Using the 4×4 ratings above (0 = unseen), train with \( k = 2 \), \( \lambda = 0.1 \). User 1 rated item 0 = 4 and item 3 = 1, like user 0 (5 and 1). User 0 also loved item 1 (4), so the model predicts user 1 → item 1 ≈ 3.1 and item 2 ≈ 2.7. User 2 hated items 0 and 1 but loved item 3, like user 3, who loved item 2, so user 2 → item 2 ≈ 5.0.

That is collaborative filtering in one line: taste similarity transfers ratings across users without knowing anything about the items.

> [!TRY] Matrix factorization with SGD in NumPy
> ```python
> import numpy as np
> R = np.array([[5, 4, 0, 1],
>               [4, 0, 0, 1],
>               [1, 1, 0, 5],
>               [0, 1, 5, 4]], dtype=float)          # 0 = unobserved
> mask = R > 0
> rng = np.random.default_rng(0)
> k, lr, lam = 2, 0.02, 0.1                          # latent dim, step size, L2 strength
> P = 0.1 * rng.standard_normal((4, k))              # user factors (n_users, k)
> Q = 0.1 * rng.standard_normal((4, k))              # item factors (n_items, k)
> mu = R[mask].mean()                                # global mean rating
> bu, bi = np.zeros(4), np.zeros(4)                  # user and item biases
> obs = np.argwhere(mask)
> for epoch in range(1000):
>     rng.shuffle(obs)
>     for u, i in obs:
>         e = R[u, i] - (mu + bu[u] + bi[i] + P[u] @ Q[i])      # prediction error
>         bu[u] += lr * (e - lam * bu[u])
>         bi[i] += lr * (e - lam * bi[i])
>         P[u], Q[i] = P[u] + lr * (e * Q[i] - lam * P[u]), Q[i] + lr * (e * P[u] - lam * Q[i])
> pred = np.clip(mu + bu[:, None] + bi[None, :] + P @ Q.T, 1, 5)
> print("train RMSE:", np.sqrt(np.mean((pred - R)[mask] ** 2)).round(3))   # ~0.11
> print(np.round(pred, 1))   # user 1 -> item 1 ~3.1; user 2 -> item 2 ~5.0
> ```

## Pitfalls

> [!PITFALL] Cold start
> A new user or item has no row or column, so pure CF cannot score it. Fix with content features (genre, text embeddings), onboarding questions, popularity fallbacks, or hybrid models that put side features into the towers (the next lesson).

> [!PITFALL] Treating missing as negative with full weight
> In implicit data most zeros are "never saw it". Weighting them like true dislikes teaches the model to recommend only what was already popular. Use low confidence for zeros or sampled negatives.

> [!PITFALL] Evaluating with RMSE
> Netflix Prize optimised RMSE on ratings, but products show a top-10 list. Evaluate with ranking metrics (recall@k, NDCG@k) on a time-based split.

> [!ANALOGY]
> Matrix factorization is a dating app that never reads profiles. It only watches who swiped right on whom, and infers that you and a stranger share hidden tastes because you keep liking the same people.

> [!DEEP] What experts know about CF
> **The Netflix Prize (2006–2009).** A $1M prize for 10% RMSE improvement over Cinematch, won by BellKor's Pragmatic Chaos with an ensemble of over 100 models. Netflix adopted two components (SVD-style MF and RBMs) but not the full ensemble: the extra accuracy did not justify the engineering cost, and the product had moved to streaming where implicit signals mattered more (Netflix tech blog, 2012). Lesson: offline metric gains must justify system complexity.
>
> **Dot products are hard to beat.** Rendle et al., "Neural Collaborative Filtering vs. Matrix Factorization Revisited" (RecSys 2020), showed a well-tuned dot product beats the MLP-based NCF, and that an MLP struggles to learn a dot product. Rendle et al. (2021) similarly showed well-tuned iALS is competitive with newer methods. Strong baselines, properly tuned, matter more than novelty.
>
> **Folding in.** A new user with a few interactions can get a vector without retraining: with \( Q \) fixed, solve the user's ridge regression in closed form, \( \mathbf{p}_u = (Q_u^\top C_u Q_u + \lambda I)^{-1} Q_u^\top C_u \mathbf{p}(u) \). This is how ALS systems give near-instant personalisation.
>
> **Popularity bias and debiasing.** MF absorbs popularity into item biases and vector norms, so long-tail items are under-recommended. Remedies include inverse-propensity weighting of observed interactions, norm regularisation, and re-ranking for coverage. Measure **catalogue coverage** and **novelty** alongside accuracy.
>
> **Item2vec and co-occurrence.** Treating user sessions as sentences and items as words (word2vec on sessions, Barkan and Koenigstein 2016; Airbnb listing embeddings, Grbovic and Cheng, KDD 2018) gives strong item-item similarity for "more like this" carousels and is cheap to train.

> [!INTERVIEW]
> If asked for a recommender baseline, say: "Popularity per segment, then item-based CF or MF on implicit feedback with ALS, evaluated by recall@k on the next week's interactions. MF is also my first retrieval model: user and item vectors in an ANN index."

> [!REMEMBER]
> - CF uses behaviour only; MF predicts \( \mu + b_u + b_i + \mathbf{p}_u^\top \mathbf{q}_i \).
> - Implicit feedback: binary preference with confidence \( 1 + \alpha r \), solved with ALS, or sampled negatives with BPR.
> - Cold start needs content features or fallbacks; evaluate with ranking metrics on a time split.

### Check yourself
- Write the biased MF prediction and name each term. :: \( \hat{r}_{ui} = \mu + b_u + b_i + \mathbf{p}_u^\top \mathbf{q}_i \): global mean, user bias, item bias, latent interaction.
- Why does ALS parallelise well? :: With one side fixed, each user's (or item's) vector is an independent ridge regression with a closed-form solution.
- How does implicit-feedback MF treat unobserved cells? :: As preference 0 with low confidence 1, while observed cells get preference 1 and confidence \( 1 + \alpha r \).
- What is the BPR loss? :: \( -\ln \sigma(\hat{x}_{ui} - \hat{x}_{uj}) \): observed item i should score above unobserved item j.
- Why did Netflix not deploy the full Prize-winning ensemble? :: The marginal accuracy gain did not justify the engineering cost, and the product had shifted to streaming with implicit signals.

### Flashcards
- Collaborative filtering :: Recommend from the interaction matrix alone: users similar in behaviour like similar items.
- Item-based CF (Amazon 2003) :: Precompute item-item similarity from co-occurrence; recommend neighbours of items the user engaged with.
- Biased MF :: \( \hat{r}_{ui} = \mu + b_u + b_i + \mathbf{p}_u^\top \mathbf{q}_i \), trained on observed cells with L2.
- Implicit ALS (Hu, Koren, Volinsky 2008) :: Binary preference with confidence \( c = 1 + \alpha r \) over all cells, solved by alternating least squares.
- BPR :: Pairwise loss \( -\ln\sigma(\hat{x}_{ui} - \hat{x}_{uj}) \) on observed vs sampled unobserved items.
- Folding in :: Compute a new user's vector by solving one ridge regression against fixed item vectors.
- NCF vs MF (Rendle 2020) :: A tuned dot-product MF beats MLP-based neural CF; MLPs learn dot products poorly.

# Recommender systems 2: two-tower retrieval, ANN and the multi-stage funnel
<!-- mins: 20 | tags: recsys, two-tower, ANN, retrieval, ranking, funnel -->

> [!TLDR]
> Large recommenders are a **funnel**: several cheap **candidate generators** pull a few thousand items from billions, a heavier **ranker** scores a few hundred with rich features, and a **re-ranker** applies diversity, freshness and business rules. The workhorse retriever is the **two-tower model**: a user tower and an item tower produce embeddings whose dot product approximates relevance, so item vectors can be pre-indexed in an **approximate nearest neighbour (ANN)** index.

## The problem

YouTube has billions of videos. Scoring each one with a deep model for every request (hundreds of thousands per second) is impossible: \( 10^9 \) items × 1 µs = 1,000 seconds per request. Yet the best recommendations need expensive features that cross user and item ("has this user watched this creator before?").

## The intuition

Hiring works the same way. A recruiter skims 10,000 CVs with keyword filters (cheap, high recall), a hiring manager reads 100 (moderate), a panel interviews 5 (expensive, high precision), and the final offer considers team balance (re-ranking).

```diagram
{"type":"flow",
 "title":"The multi-stage recommendation funnel",
 "gap":[172,92],
 "nodes":[
 {"id":"c","label":"Corpus","sub":"~1B items","kind":"store","col":0,"row":0},
 {"id":"g1","label":"Two-tower ANN","sub":"~1,000","col":1,"row":0},
 {"id":"g2","label":"Co-visitation / graph","sub":"~500","col":1,"row":1},
 {"id":"g3","label":"Fresh + trending + follows","sub":"~500","col":1,"row":2},
 {"id":"r1","label":"Light ranker","sub":"2k → 500","col":2,"row":0},
 {"id":"r2","label":"Heavy ranker","sub":"multi-task DNN, 500 → 100","col":2,"row":1,"hl":true},
 {"id":"rr","label":"Re-ranker","sub":"diversity, rules → 20","col":2,"row":2},
 {"id":"u","label":"User feed","kind":"actor","col":2,"row":3}],
 "edges":[
 {"from":"c","to":"g1"},
 {"from":"c","to":"g2"},
 {"from":"c","to":"g3"},
 {"from":"g1","to":"r1"},
 {"from":"g2","to":"r1"},
 {"from":"g3","to":"r1"},
 {"from":"r1","to":"r2"},
 {"from":"r2","to":"rr"},
 {"from":"rr","to":"u"}],
 "steps":[
  {"nodes":[{"id":"c","label":"Corpus","sub":"~1B items","kind":"store","col":0,"row":0,"hl":true},{"id":"g1","label":"Two-tower ANN","sub":"~1,000","col":1,"row":0},{"id":"g2","label":"Co-visitation / graph","sub":"~500","col":1,"row":1},{"id":"g3","label":"Fresh + trending + follows","sub":"~500","col":1,"row":2},{"id":"r1","label":"Light ranker","sub":"2k → 500","col":2,"row":0},{"id":"r2","label":"Heavy ranker","sub":"multi-task DNN, 500 → 100","col":2,"row":1},{"id":"rr","label":"Re-ranker","sub":"diversity, rules → 20","col":2,"row":2},{"id":"u","label":"User feed","kind":"actor","col":2,"row":3}],"note":"Start from the whole corpus: far too many items to score with a heavy model."},
  {"nodes":[{"id":"c","label":"Corpus","sub":"~1B items","kind":"store","col":0,"row":0},{"id":"g1","label":"Two-tower ANN","sub":"~1,000","col":1,"row":0,"hl":true},{"id":"g2","label":"Co-visitation / graph","sub":"~500","col":1,"row":1,"hl":true},{"id":"g3","label":"Fresh + trending + follows","sub":"~500","col":1,"row":2,"hl":true},{"id":"r1","label":"Light ranker","sub":"2k → 500","col":2,"row":0},{"id":"r2","label":"Heavy ranker","sub":"multi-task DNN, 500 → 100","col":2,"row":1},{"id":"rr","label":"Re-ranker","sub":"diversity, rules → 20","col":2,"row":2},{"id":"u","label":"User feed","kind":"actor","col":2,"row":3}],"note":"Several candidate generators run in parallel, each optimised for recall from a different angle."},
  {"nodes":[{"id":"c","label":"Corpus","sub":"~1B items","kind":"store","col":0,"row":0},{"id":"g1","label":"Two-tower ANN","sub":"~1,000","col":1,"row":0},{"id":"g2","label":"Co-visitation / graph","sub":"~500","col":1,"row":1},{"id":"g3","label":"Fresh + trending + follows","sub":"~500","col":1,"row":2},{"id":"r1","label":"Light ranker","sub":"2k → 500","col":2,"row":0,"hl":true},{"id":"r2","label":"Heavy ranker","sub":"multi-task DNN, 500 → 100","col":2,"row":1},{"id":"rr","label":"Re-ranker","sub":"diversity, rules → 20","col":2,"row":2},{"id":"u","label":"User feed","kind":"actor","col":2,"row":3}],"note":"A light ranker (small model, few features) trims the merged ~2,000 candidates to a few hundred."},
  {"nodes":[{"id":"c","label":"Corpus","sub":"~1B items","kind":"store","col":0,"row":0},{"id":"g1","label":"Two-tower ANN","sub":"~1,000","col":1,"row":0},{"id":"g2","label":"Co-visitation / graph","sub":"~500","col":1,"row":1},{"id":"g3","label":"Fresh + trending + follows","sub":"~500","col":1,"row":2},{"id":"r1","label":"Light ranker","sub":"2k → 500","col":2,"row":0},{"id":"r2","label":"Heavy ranker","sub":"multi-task DNN, 500 → 100","col":2,"row":1,"hl":true},{"id":"rr","label":"Re-ranker","sub":"diversity, rules → 20","col":2,"row":2},{"id":"u","label":"User feed","kind":"actor","col":2,"row":3}],"note":"The heavy ranker uses rich user-item cross features and predicts several engagement probabilities."},
  {"nodes":[{"id":"c","label":"Corpus","sub":"~1B items","kind":"store","col":0,"row":0},{"id":"g1","label":"Two-tower ANN","sub":"~1,000","col":1,"row":0},{"id":"g2","label":"Co-visitation / graph","sub":"~500","col":1,"row":1},{"id":"g3","label":"Fresh + trending + follows","sub":"~500","col":1,"row":2},{"id":"r1","label":"Light ranker","sub":"2k → 500","col":2,"row":0},{"id":"r2","label":"Heavy ranker","sub":"multi-task DNN, 500 → 100","col":2,"row":1},{"id":"rr","label":"Re-ranker","sub":"diversity, rules → 20","col":2,"row":2,"hl":true},{"id":"u","label":"User feed","kind":"actor","col":2,"row":3}],"note":"Re-ranking applies diversity, freshness, dedup, policy and business rules to the final list."},
  {"nodes":[{"id":"c","label":"Corpus","sub":"~1B items","kind":"store","col":0,"row":0},{"id":"g1","label":"Two-tower ANN","sub":"~1,000","col":1,"row":0},{"id":"g2","label":"Co-visitation / graph","sub":"~500","col":1,"row":1},{"id":"g3","label":"Fresh + trending + follows","sub":"~500","col":1,"row":2},{"id":"r1","label":"Light ranker","sub":"2k → 500","col":2,"row":0},{"id":"r2","label":"Heavy ranker","sub":"multi-task DNN, 500 → 100","col":2,"row":1},{"id":"rr","label":"Re-ranker","sub":"diversity, rules → 20","col":2,"row":2},{"id":"u","label":"User feed","kind":"actor","col":2,"row":3,"hl":true}],"note":"About 20 items are shown. Their impressions and outcomes are logged and become tomorrow's training data."}]}
```

## How it works

### Two-tower retrieval

Two separate networks: the **user (query) tower** \( f(x_u) \) embeds user features (ID embedding, watch history, demographics, context); the **item tower** \( g(x_i) \) embeds item features (ID, content embedding, creator, age). Relevance is a dot product (or cosine):

$$
s(u, i) = \langle f(x_u),\, g(x_i) \rangle
$$

Because the two towers never see each other's inputs until the final dot product, every item embedding can be **computed offline** and placed in an ANN index; at request time you run only the user tower and search.

```diagram
{"type":"flow","title":"Two-tower model","gap":[150,86],"nodes":[
 {"id":"uf","label":"User features","sub":"history, context","kind":"tensor","col":0,"row":0},
 {"id":"if","label":"Item features","sub":"ID, content, creator","kind":"tensor","col":2,"row":0},
 {"id":"ut","label":"User tower","sub":"MLP / transformer","col":0,"row":1},
 {"id":"it","label":"Item tower","sub":"MLP","col":2,"row":1},
 {"id":"dot","label":"·","kind":"op","col":1,"row":2,"hl":true},
 {"id":"s","label":"score s(u,i)","kind":"tensor","col":1,"row":3}],
 "edges":[{"from":"uf","to":"ut"},{"from":"if","to":"it"},{"from":"ut","to":"dot","label":"u ∈ R^d"},{"from":"it","to":"dot","label":"v ∈ R^d"},{"from":"dot","to":"s"}],
 "caption":"No interaction before the dot product: item vectors can be precomputed and indexed."}
```

### Training with in-batch softmax

Treat retrieval as extreme classification: given user \( u \), which item did they engage with? For a batch of \( B \) (user, positive item) pairs, use the other items in the batch as negatives:

$$
\mathcal{L} = -\frac{1}{B}\sum_{b=1}^{B} \log \frac{\exp\!\big(s(u_b, i_b)/\tau\big)}{\sum_{j=1}^{B} \exp\!\big(s(u_b, i_j)/\tau\big)}
$$

\( \tau \) is a temperature. In-batch negatives are free, but popular items appear as negatives far more often than uniformly random items, so the model over-penalises popular items. Yi et al., "Sampling-Bias-Corrected Neural Modeling for Large Corpus Item Recommendations" (Google, RecSys 2019), fixed this with the **logQ correction**: subtract \( \log q_j \) from each logit, where \( q_j \) is the probability item \( j \) appears in a batch (estimated by streaming frequency counts). At serving time you use the uncorrected score.

### ANN indexes

Exact top-k over 1B vectors of dimension 128 is 128B multiply-adds per request. ANN trades a little recall for 100–1000× speed:

| Index | Idea | Notes |
|---|---|---|
| **HNSW** (Malkov and Yashunin, 2016/2018) | Multi-layer proximity graph, greedy search from coarse to fine | High recall, fast, memory hungry |
| **IVF** | k-means into \( n_{list} \) clusters; search only the nearest \( n_{probe} \) clusters | Tunable speed/recall |
| **PQ** (product quantisation) | Split vectors into sub-vectors, each quantised to a codebook id; 128 floats → ~16 bytes | Big memory savings, approximate distances |
| **ScaNN** (Google, 2020) | Anisotropic quantisation tuned for inner product | Strong on maximum inner product search |

Libraries: FAISS (Meta, 2017), ScaNN, hnswlib; vector databases wrap these with filtering and updates. Measure **recall@k against exact search** and latency at your QPS.

### Multiple candidate sources

No single retriever covers everything. Typical sources: two-tower personalised, item-to-item co-visitation ("watched next"), social or follow graph, fresh uploads (cannot have collaborative signal yet), trending in region, and re-engagement (creators the user follows). Each contributes a quota; a merge step dedupes.

### Ranking and re-ranking

The ranker can afford **cross features** (user × item history, creator affinity) and large multi-task networks (next lesson and the ads lesson). The re-ranker enforces list-level properties that pointwise scores cannot: no three videos from the same creator in a row, a minimum share of fresh content, policy filters, and diversity via **maximal marginal relevance (MMR)**:

$$
\text{MMR}(i) = \lambda\, \text{rel}(i) - (1-\lambda)\max_{j \in S} \text{sim}(i, j)
$$

Here \( S \) is the list selected so far and \( \lambda \) trades relevance against redundancy; greedily add the item with the highest MMR.

## Worked example

Batch of 3 users and their positive items, \( \tau = 0.5 \): user vectors \( (1,0), (0,1), (0.7,0.7) \); item vectors \( (0.9,0.1), (0.2,0.8), (0.6,0.6) \).

Logits \( UV^\top/\tau \):

```diagram
{"type":"matrix","title":"In-batch logits (rows = users, cols = items)","rows":["u0","u1","u2"],"cols":["i0","i1","i2"],"scale":"heat","digits":2,
 "values":[[1.8,0.4,1.2],[0.2,1.6,1.2],[1.4,1.4,1.68]],"hl":[[0,0],[1,1],[2,2]],
 "caption":"The diagonal holds positives; every other cell in a row is a free negative."}
```

Row 0: softmax of \( (1.8, 0.4, 1.2) \) gives the positive probability \( e^{1.8}/(e^{1.8}+e^{0.4}+e^{1.2}) \approx 6.05/(6.05+1.49+3.32) \approx 0.557 \), loss \( -\ln 0.557 \approx 0.585 \). Averaged over the three rows the loss is about 0.72. User 2's row is the hardest: items 0 and 1 score almost as high as its positive, which is exactly the signal training uses.

> [!TRY] In-batch softmax, logQ correction and top-k retrieval
> ```python
> import numpy as np
> U = np.array([[1.0, 0.0], [0.0, 1.0], [0.7, 0.7]])     # user embeddings (B, d)
> V = np.array([[0.9, 0.1], [0.2, 0.8], [0.6, 0.6]])     # positive item embeddings (B, d)
> tau = 0.5
> logits = U @ V.T / tau                                 # (B, B); diagonal = positives
> def inbatch_ce(z):
>     z = z - z.max(1, keepdims=True)                    # numerical stability
>     logp = z - np.log(np.exp(z).sum(1, keepdims=True))
>     return -np.mean(np.diag(logp))
> print("loss:", round(inbatch_ce(logits), 3))           # ~0.719
> q = np.array([0.5, 0.05, 0.01])                        # sampling prob of each item in a batch
> print("logQ-corrected loss:", round(inbatch_ce(logits - np.log(q)[None, :]), 3))
>
> # serving: precompute item vectors, exact top-k by inner product (ANN approximates this)
> rng = np.random.default_rng(0)
> items = rng.standard_normal((100_000, 32)).astype(np.float32)   # (N, d)
> user = rng.standard_normal(32).astype(np.float32)               # (d,)
> scores = items @ user                                            # (N,)
> top = np.argpartition(-scores, 10)[:10]                          # O(N) partial sort
> print("top-10 ids:", top[np.argsort(-scores[top])])
> ```

## Pitfalls

> [!PITFALL] Expecting the two-tower model to capture interactions
> The dot product of two independently computed vectors cannot express "this user likes this creator only in the evening". That is the ranker's job. Retrieval optimises recall; ranking optimises precision.

> [!PITFALL] Stale item embeddings
> New items are not in the index until the next rebuild. Add a fresh-items candidate source and incremental index updates; HNSW supports inserts, IVF needs periodic re-clustering.

> [!PITFALL] Evaluating retrieval with the ranker's metric
> Retrieval should be judged by recall@k (did the item the user later engaged with appear in the top 1,000?), not by precision or AUC.

> [!ANALOGY]
> The two-tower model is a library catalogue with a coordinate for every book. Your query gets a coordinate too, and the librarian fetches the books nearest to it, without reading any of them. The ranker is the friend who then actually reads the blurbs.

> [!DEEP] Industrial details that come up in interviews
> **YouTube (Covington et al., RecSys 2016).** Candidate generation was framed as extreme multiclass classification over millions of videos with sampled softmax; the user vector was an average of watched-video embeddings and searched-token embeddings plus demographics and an **example age** feature (time since the training example) so the model could learn freshness preferences. They predicted the **next** watch rather than a random held-out watch, since viewing is sequential, and capped examples per user so heavy users did not dominate. Serving used nearest-neighbour search on the learned vectors.
>
> **Pinterest PinSage (Ying et al., KDD 2018)** computed item embeddings with a graph convolutional network over a 3-billion-node pin-board graph using random-walk neighbourhoods; **PinnerFormer** (2022) moved the user side to a transformer over long action sequences trained to predict engagement over the next days, enabling daily batch user embeddings instead of real-time.
>
> **TikTok's Monolith (ByteDance, 2022)** stresses real-time training: collisionless embedding tables using cuckoo hashing, filtering out low-frequency IDs and expiring stale ones, and syncing parameters from training to serving within minutes so new user interests show up almost immediately.
>
> **Hard negatives and mixed negative sampling.** In-batch negatives skew popular; uniform random negatives are too easy. Yang et al. (Google, 2020) proposed **mixed negative sampling**: in-batch plus a pool of uniformly sampled items. Hard-negative mining from the current model's top results helps but risks false negatives.
>
> **Generative retrieval** (2023 onward): models like Google's TIGER represent items as **semantic IDs** (codes from residual quantisation of content embeddings) and decode them autoregressively from a user's history. Meta's HSTU ("Actions Speak Louder than Words", 2024) scaled a sequential transducer for both retrieval and ranking and reported scaling-law-like gains. These are active research directions you can mention as the frontier; most production stacks still use two-tower plus ANN.

> [!INTERVIEW]
> Draw the funnel with numbers at each stage and latency per stage. Say why each stage exists (cost), what each optimises (recall vs precision vs list quality), and which features each can afford. Interviewers love "multiple candidate generators with quotas" and "logQ correction for in-batch negatives".

> [!REMEMBER]
> - Funnel: retrieve thousands (cheap, recall) → rank hundreds (rich features) → re-rank tens (diversity, rules).
> - Two-tower: independent towers, dot product, so items can be pre-indexed for ANN.
> - In-batch negatives need logQ correction; judge retrieval by recall@k.

### Check yourself
- Why can a two-tower model use ANN but a cross-feature ranker cannot? :: Two-tower item vectors do not depend on the user, so they can be precomputed and indexed; rankers combine user and item features before scoring.
- What problem does logQ correction fix? :: In-batch negatives oversample popular items, so the model over-penalises them; subtracting \( \log q_j \) from logits corrects the sampling bias.
- Name three candidate sources besides two-tower retrieval. :: Item-to-item co-visitation, follow or social graph, fresh uploads, trending in region.
- What does MMR trade off? :: Relevance of a candidate against its maximum similarity to items already selected.
- What does IVF do in an ANN index? :: Clusters vectors with k-means and searches only the nearest few clusters (nprobe) to the query.

### Flashcards
- Multi-stage funnel :: Candidate generation (recall) → ranking (precision, rich features) → re-ranking (list-level rules).
- Two-tower model :: User tower and item tower embed independently; score = dot product; items pre-indexed in ANN.
- In-batch negatives :: Other positives in the batch act as negatives for each user; free but popularity-biased.
- logQ correction (Yi et al. 2019) :: Subtract log of item sampling probability from logits during training to undo popularity bias.
- HNSW :: Hierarchical navigable small-world graph for ANN: greedy search through coarse-to-fine layers.
- Product quantisation :: Compress vectors by quantising sub-vectors to codebook IDs; approximate distances with lookups.
- Example age feature (YouTube 2016) :: Time since the training example was logged, letting the model learn freshness effects.
- MMR :: \( \lambda\,\text{rel}(i) - (1-\lambda)\max_{j\in S}\text{sim}(i,j) \), greedy diversity re-ranking.

# Ranking and learning to rank: pointwise, pairwise, listwise, NDCG and MRR
<!-- mins: 18 | tags: ranking, learning-to-rank, NDCG, MRR, LambdaMART, position-bias -->

> [!TLDR]
> Learning to rank (LTR) trains a scoring function so that **sorting by score** puts the best items first. **Pointwise** methods predict each item's relevance alone, **pairwise** methods learn which of two items should rank higher (RankNet), and **listwise** methods optimise the whole list's quality (LambdaMART, ListNet). Ranking quality is measured with position-aware metrics: **NDCG**, **MRR**, **MAP**, recall@k.

## The problem

Accuracy and AUC do not care **where** in the list a mistake happens. A user sees the top 3 results; a relevant item at position 50 is almost worthless. We need losses and metrics that reward getting the **top** of the list right.

## The intuition

A ranking is a podium, not a pass/fail exam. Swapping first and second place matters much more than swapping 41st and 42nd. NDCG is a points system where the podium is worth most; LambdaMART is a training trick that pushes hardest on the swaps that change those points.

```diagram
{"type":"plot","title":"Position discount 1 / log2(1 + rank)","x":[1,20],"y":[0,1.05],"xlabel":"rank","ylabel":"weight","series":[
 {"label":"DCG discount","fn":"1/log2(1+x)"},{"label":"MRR (first hit) 1/rank","fn":"1/x","style":"dashed"}],
 "marks":[{"x":10,"label":"cut-off @10"}],
 "caption":"Rank 1 counts 1.0, rank 3 counts 0.5, rank 10 about 0.29; MRR decays even faster."}
```

## How it works

### Metrics

Let \( rel_i \) be the graded relevance of the item at rank \( i \) (e.g. 0 to 3).

**DCG and NDCG**:

$$
\text{DCG@}k = \sum_{i=1}^{k} \frac{2^{rel_i} - 1}{\log_2(i + 1)}, \qquad \text{NDCG@}k = \frac{\text{DCG@}k}{\text{IDCG@}k}
$$

The numerator is the **gain** (exponential so highly relevant items dominate), the denominator the **position discount**. IDCG is the DCG of the ideal ordering, so NDCG lies in [0, 1] and is comparable across queries.

**MRR** (mean reciprocal rank): for each query, \( 1/\text{rank of the first relevant item} \), averaged over queries. Use it when one good answer is enough (navigational search, question answering).

**MAP** (mean average precision): average of precision@k at each rank where a relevant item appears, then mean over queries. Binary relevance only.

**Recall@k**: fraction of all relevant items that appear in the top \( k \). The retrieval-stage metric.

### Three families of losses

| Family | Loss | Examples | Pros / cons |
|---|---|---|---|
| Pointwise | Regression or classification per item | Logistic regression on clicks, GBDT on grades | Simple, calibrated scores reusable downstream; ignores relative order |
| Pairwise | Penalise misordered pairs | RankNet, RankSVM, BPR | Matches "A better than B" feedback; treats all pairs equally |
| Listwise | Optimise a list metric or list distribution | LambdaRank / LambdaMART, ListNet, softmax CE | Best on NDCG; harder to calibrate |

**RankNet** (Burges et al., 2005) models the probability that item \( i \) should rank above \( j \) as \( P_{ij} = \sigma(s_i - s_j) \) and minimises cross-entropy, i.e. \( -\log \sigma(s_i - s_j) \) when \( i \) is truly better.

**LambdaRank / LambdaMART** (Burges, "From RankNet to LambdaRank to LambdaMART: An Overview", Microsoft Research 2010): NDCG is not differentiable, but you only need **gradients**. Scale each pair's RankNet gradient by how much NDCG would change if the pair were swapped:

$$
\lambda_{ij} = \frac{-\gamma}{1 + e^{\gamma (s_i - s_j)}}\;\big|\Delta \text{NDCG}_{ij}\big|
$$

\( \gamma \) is a shape constant (Burges calls it \( \sigma \)), the fraction is exactly the RankNet gradient for the pair, and \( |\Delta \text{NDCG}_{ij}| \) the metric change from swapping \( i \) and \( j \). Pairs that matter for the top of the list get large pushes. **LambdaMART** fits these lambdas with gradient-boosted trees; it won the Yahoo! Learning to Rank Challenge (2010) and is still the default in LightGBM (`lambdarank`) and XGBoost (`rank:ndcg`).

**Softmax (listwise) cross-entropy**: treat the list as a classification over items, \( -\sum_i y_i \log \frac{e^{s_i}}{\sum_j e^{s_j}} \). Simple, strong, used widely in neural rankers and in two-tower training.

### Position bias and unbiased LTR

Click logs are biased: users click higher positions more often regardless of relevance. Training naively on clicks learns "whatever was ranked high is good". The **examination hypothesis**: \( P(\text{click}) = P(\text{examined} \mid \text{pos}) \times P(\text{relevant}) \). Fixes:

- **Inverse propensity weighting** (Joachims, Swaminathan and Schnabel, "Unbiased Learning-to-Rank with Biased Feedback", WSDM 2017): weight each click by \( 1/P(\text{examined} \mid \text{pos}) \), with propensities estimated by small randomisation experiments (swap results between positions).
- **Position as a feature in training, fixed at serving** (e.g. set to position 1 for everyone), or a separate shallow position tower whose output is added to the logit in training and dropped at serving (Zhao et al., YouTube, RecSys 2019).

## Worked example

Ranked list with graded relevance \( [3, 2, 0, 1, 2] \):

```diagram
{"type":"matrix","title":"Computing DCG@5","rows":["rank 1","rank 2","rank 3","rank 4","rank 5"],"cols":["rel","gain 2^rel − 1","log2(rank+1)","gain / disc"],"digits":3,
 "values":[[3,7,1,7],[2,3,1.585,1.893],[0,0,2,0],[1,1,2.322,0.431],[2,3,2.585,1.161]],"hl":[[4,3]],
 "caption":"DCG = 10.484. The relevant item stuck at rank 5 earns only 1.16 instead of 1.5 at rank 3."}
```

The ideal order is \( [3, 2, 2, 1, 0] \): IDCG \( = 7 + 1.893 + 3/2 + 1/2.322 + 0 = 10.823 \). So NDCG@5 \( = 10.484 / 10.823 \approx 0.969 \).

**MRR**: four queries whose first relevant results are at ranks 2, 1, none, 3: \( (1/2 + 1 + 0 + 1/3)/4 \approx 0.458 \).

> [!TRY] NDCG and MRR
> ```python
> import numpy as np
> def dcg(rels, k):
>     rels = np.asarray(rels, float)[:k]
>     return np.sum((2 ** rels - 1) / np.log2(np.arange(2, len(rels) + 2)))   # ranks 1..k -> log2(2..k+1)
> def ndcg(rels, k):
>     ideal = dcg(sorted(rels, reverse=True), k)
>     return dcg(rels, k) / ideal if ideal > 0 else 0.0
> print(round(ndcg([3, 2, 0, 1, 2], 5), 3))           # 0.969
> def mrr(lists):
>     rr = []
>     for rel in lists:
>         hits = np.flatnonzero(np.asarray(rel) > 0)
>         rr.append(1 / (hits[0] + 1) if len(hits) else 0.0)
>     return np.mean(rr)
> print(round(mrr([[0, 1, 0], [1, 0, 0], [0, 0, 0], [0, 0, 1]]), 3))   # 0.458
> ```

## Pitfalls

> [!PITFALL] Normalising per query incorrectly
> NDCG is computed per query then averaged. Queries with no relevant items have IDCG = 0; decide explicitly whether to skip them or count them as 0, and report it.

> [!PITFALL] Training on clicks without position debiasing
> The model learns to reproduce the old ranking. Use propensity weighting, randomisation data or a position tower.

> [!PITFALL] Pairwise loss without query grouping
> Pairs must come from the same query or request. Comparing an item from one user's feed with another user's is meaningless.

> [!ANALOGY]
> Pointwise is grading each essay alone. Pairwise is judging essays two at a time. Listwise is picking the prize winners for the whole competition, caring most about who gets gold.

> [!DEEP] What experts know about LTR
> **Pointwise is more common than textbooks suggest.** Feeds and ads rank by calibrated pointwise probabilities because the scores feed auctions and value models across surfaces, and multi-task pointwise heads are easy to combine. Listwise losses dominate in web search and wherever graded relevance judgments exist.
>
> **Offline metrics from logs are biased.** Computing NDCG on logged clicks evaluates how well you reproduce the old system's exposure. **Counterfactual evaluation** with propensity-weighted estimators, or **interleaving** online, is more trustworthy. Netflix (tech blog 2017) reported that interleaving detected ranking preferences with far fewer users than A/B tests: they merge two rankers' results into one list (team-draft interleaving) and credit clicks to the ranker that contributed the item.
>
> **Neural LTR.** TF-Ranking (Google, 2019) provides listwise losses for neural rankers; for text relevance, cross-encoders (BERT-based rankers such as monoBERT, Nogueira and Cho 2019) score query-document pairs jointly and dominate quality, at high cost per pair, so they re-rank only the top 100 or so.
>
> **Metric choice is a product decision.** NDCG with exponential gain rewards putting the single best item first; with linear gain (\( rel_i \) instead of \( 2^{rel_i} - 1 \)) it is gentler. Expected reciprocal rank (ERR, Chapelle et al. 2009) models a user who stops after being satisfied, so a highly relevant result early reduces the value of later ones, closer to real browsing.

> [!INTERVIEW]
> When you name a ranking metric, justify it: "Recall@500 for retrieval, NDCG@10 offline for the ranker because positions matter and we have graded engagement, then online watch time per session. Clicks are position-biased, so I'd train with a position feature fixed at serving or IPS weights."

> [!REMEMBER]
> - NDCG = DCG / ideal DCG with gain \( 2^{rel}-1 \) and discount \( \log_2(i+1) \); MRR = mean of 1 / first relevant rank.
> - Pointwise (per item), pairwise (RankNet), listwise (LambdaMART: RankNet gradients × |ΔNDCG|).
> - Click data is position-biased: use IPS, randomisation or a position tower.

### Check yourself
- Compute NDCG@5 for relevances [3, 2, 0, 1, 2]. :: DCG = 10.484, IDCG = 10.823, NDCG ≈ 0.969.
- When is MRR the right metric? :: When only the first relevant result matters, such as navigational search or question answering.
- How does LambdaRank optimise a non-differentiable metric? :: It scales pairwise RankNet gradients by the change in NDCG from swapping the pair, defining gradients directly.
- What is the examination hypothesis? :: P(click) = P(examined given position) × P(relevant); clicks confound relevance with position.
- Why do feed and ads rankers often stay pointwise? :: Calibrated per-item probabilities are reusable in auctions and value models and easy to combine across tasks.

### Flashcards
- DCG@k :: \( \sum_{i=1}^{k} (2^{rel_i}-1)/\log_2(i+1) \).
- NDCG :: DCG divided by the DCG of the ideal ordering; in [0, 1].
- MRR :: Mean over queries of 1 / rank of the first relevant result.
- RankNet :: Pairwise: \( P_{ij} = \sigma(s_i - s_j) \) trained with cross-entropy.
- LambdaMART :: Gradient-boosted trees fitting lambda gradients = RankNet gradient × |ΔNDCG| of swapping the pair.
- Unbiased LTR (Joachims 2017) :: Weight clicks by inverse examination propensity per position.
- Interleaving :: Merge two rankers' results into one list and credit clicks to the source; very sensitive online comparison.

# Ads click-through prediction: from logistic regression to DLRM
<!-- mins: 20 | tags: ads, CTR, calibration, DLRM, DCN, delayed-feedback -->

> [!TLDR]
> Ads ranking orders candidates by **expected value**, roughly bid × predicted CTR (× predicted conversion rate), so the model's **probabilities themselves**, not just their order, decide who wins and what they pay. The model lineage went logistic regression with hashed crosses → GBDT + LR → factorization machines → Wide & Deep / DeepFM / DCN → **DLRM**-style networks with huge embedding tables. The hard parts are **calibration**, **freshness**, **scale** and **delayed conversion labels**.

## The problem

An ad platform runs an auction on every page view. If the model says ad A has 2% CTR when the truth is 1%, A wins auctions it should lose, the platform earns less, advertisers overpay for poor clicks, and users see worse ads. Ranking quality (AUC) is necessary but not enough: the numbers must be **right**.

Scale is extreme: billions of impressions a day, CTRs around 0.1–2%, billions of sparse feature values (user IDs, ad IDs, query terms), and a latency budget of tens of milliseconds for scoring hundreds of ads.

## The intuition

Think of an auction house where the auctioneer must estimate how much each lot is truly worth to buyers. Bidders state a price per click; the auctioneer multiplies by the **chance of a click** to compare apples with apples. A biased estimate of that chance is a crooked scale.

```diagram
{"type":"flow","title":"An ad request","gap":[172,92],"nodes":[
 {"id":"u","label":"User request","sub":"page, query, context","kind":"actor","col":0,"row":0},
 {"id":"t","label":"Targeting + retrieval","sub":"eligible ads ~10k → 500","col":1,"row":0},
 {"id":"m","label":"CTR / CVR model","sub":"pCTR, pCVR per ad","col":2,"row":0,"hl":true},
 {"id":"cal","label":"Calibration","sub":"isotonic / Platt per segment","col":2,"row":1},
 {"id":"auc","label":"Auction","sub":"rank by bid × pCTR (+ quality)","col":1,"row":1},
 {"id":"log","label":"Logs","sub":"impressions, clicks, conversions","kind":"store","col":0,"row":1}],
 "edges":[{"from":"u","to":"t"},{"from":"t","to":"m"},{"from":"m","to":"cal"},{"from":"cal","to":"auc"},{"from":"auc","to":"log","label":"winners shown"},{"from":"log","to":"m","label":"retrain hourly","style":"dashed","bend":-30}],
 "caption":"Calibration sits between the model and the auction because money depends on the absolute probability."}
```

## How it works

### Expected value ranking

For cost-per-click bids, the platform ranks by **eCPM** (expected revenue per thousand impressions):

$$
\text{eCPM} = 1000 \times \text{bid}_{\text{CPC}} \times \hat{p}_{\text{click}}
$$

For conversion-optimised campaigns, multiply by \( \hat{p}(\text{conversion} \mid \text{click}) \) as well. Real systems add quality or user-experience terms and charge with a second-price style rule (the winner pays roughly what it needed to beat the runner-up).

### The model lineage

| Era | Model | Key idea |
|---|---|---|
| ~2010–2013 | **Logistic regression** on hashed sparse features and manual crosses, trained online with **FTRL-Proximal** (McMahan et al., Google, KDD 2013) | Billions of sparse weights, L1 for sparsity, per-coordinate learning rates |
| 2014 | **GBDT + LR** (He et al., Facebook 2014) | Boosted trees transform features; each tree's leaf index becomes a one-hot feature for LR |
| 2010–2016 | **Factorization machines** (Rendle 2010), **FFM** (Criteo, 2016) | Learn a vector per feature; pairwise interaction = dot product, so unseen crosses generalise |
| 2016 | **Wide & Deep** (Cheng et al., Google Play) | Wide linear part memorises crosses; deep MLP over embeddings generalises |
| 2017 | **DeepFM** (Huawei), **DCN** (Wang et al., Google) | Replace manual crosses: FM layer or explicit cross layers |
| 2018 | **DIN** (Alibaba) | Attention over the user's behaviour sequence, weighted by relevance to the candidate ad |
| 2019 | **DLRM** (Naumov et al., Meta) | Embedding tables for sparse features, MLP for dense, dot-product interactions, top MLP |
| 2021 | **DCN-V2** (Google) | Full-rank / low-rank cross matrices, production at Google scale |
| 2023+ | Sequence transformers, scaling (Meta Wukong 2024, HSTU 2024) | Recommendation models with scaling laws, long user histories |

**Factorization machine** prediction for feature vector \( \mathbf{x} \):

$$
\hat{y}(\mathbf{x}) = w_0 + \sum_{i} w_i x_i + \sum_{i<j} \langle \mathbf{v}_i, \mathbf{v}_j \rangle x_i x_j
$$

\( w_i \) are linear weights, \( \mathbf{v}_i \in \mathbb{R}^k \) a latent vector per feature. A cross like (user in Mumbai) × (ad for cricket bats) gets a weight even if that exact pair never co-occurred, because each side's vector was learned from other pairs. The pairwise sum can be computed in \( O(kn) \) instead of \( O(kn^2) \).

**DCN cross layer** builds explicit feature crosses of growing degree:

$$
\mathbf{x}_{l+1} = \mathbf{x}_0 \odot (W_l\,\mathbf{x}_l + \mathbf{b}_l) + \mathbf{x}_l
$$

\( \mathbf{x}_0 \) is the input embedding concatenation, \( \odot \) elementwise product, and the residual \( + \mathbf{x}_l \) keeps lower-order terms. Each layer raises the polynomial degree of crosses by one (this is the DCN-V2 form; the original used a rank-1 weight vector).

```diagram
{"type":"stack","title":"DLRM (Meta, 2019)","layers":[
 {"label":"sigmoid → pCTR","tag":"out"},
 {"label":"Top MLP","sub":"over interactions + dense"},
 {"label":"Pairwise dot products","sub":"interaction","hl":true},
 {"label":"Bottom MLP | embeddings","sub":"dense | sparse"},
 {"label":"Counts, age | user, ad IDs","sub":"raw inputs","tag":"in"}],
 "side":[{"label":"Tables up to TBs, sharded","from":3,"to":4}],
 "caption":"Most parameters live in embedding tables; compute lives in the MLPs."}
```

### Metrics for CTR models

- **Log loss** and **normalised entropy (NE)** (He et al., 2014): log loss divided by the log loss of always predicting the background CTR \( \bar{p} \):

$$
\text{NE} = \frac{-\frac{1}{N}\sum_{i}\left[y_i \log \hat{p}_i + (1-y_i)\log(1-\hat{p}_i)\right]}{-\left[\bar{p}\log \bar{p} + (1-\bar{p})\log(1-\bar{p})\right]}
$$

Lower is better; NE = 1 means no better than the base rate. Gains of 0.1–0.5% in NE are considered significant at this scale.

- **AUC**: ranking quality only; insensitive to calibration.
- **Calibration ratio**: \( \sum \hat{p}_i / \sum y_i \), ideally 1.0 overall **and per segment** (per advertiser, placement, country). Reliability diagrams show it per score bucket.

### Calibration methods

- **Platt scaling**: fit \( \sigma(a z + b) \) on held-out logits \( z \).
- **Isotonic regression**: monotone piecewise-constant mapping; flexible, needs more data.
- **Downsampling correction** \( p = q/(q + (1-q)/w) \) from the data lesson, applied first.
- Per-segment calibration layers or bias terms (like DeepETA's segment bias adjustment), because a model can be calibrated overall and badly miscalibrated for small advertisers.

### Delayed feedback

Clicks arrive in seconds; **conversions** (purchases, installs) arrive hours to weeks later. If you train on fresh data, recent clicks that will convert look like negatives.

- **Wait a fixed window** (e.g. 7 days): correct but stale.
- **Model the delay** (Chapelle, "Modeling Delayed Feedback in Display Advertising", KDD 2014): jointly learn \( P(\text{convert}) \) and a delay distribution (exponential) so a not-yet-converted example counts as "negative so far", with probability of later conversion.
- **Fake negatives then corrections** (Ktena et al., Twitter, RecSys 2019): ingest every example immediately as a negative, add a positive copy when the conversion arrives, and fix the resulting bias with importance weighting.

### Freshness

He et al. (2014) showed prediction quality degrades measurably when the model is even a day stale, because ads, users and campaigns change constantly. Production systems retrain incrementally (hourly or continuously) from the latest weights rather than from scratch.

## Worked example

Two ads compete. Ad A bids \$2.00 per click with \( \hat{p} = 1.0\% \): eCPM \( = 1000 \times 2 \times 0.01 = \$20 \). Ad B bids \$1.00 with \( \hat{p} = 1.5\% \): eCPM \$15. A wins.

Now suppose the model is overconfident on A's campaign type and the true CTR is 0.5%. True eCPM for A is \$10, below B's \$15. Every such auction loses about \$5 per thousand impressions in expected revenue, shows a less relevant ad, and makes A pay for clicks that convert less. That is why ads teams monitor calibration per segment, not just AUC.

**Normalised entropy check**: on simulated data with mean true CTR around 4.5%, a perfectly calibrated model has NE ≈ 0.890; the same ranking with predictions about 2× too high has NE ≈ 0.958 and calibration ratio 1.86. AUC would be identical for both. Platt scaling restores NE 0.890 and ratio 1.00.

> [!TRY] Normalised entropy, calibration ratio and Platt scaling
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> n = 200_000
> logit = rng.normal(-3.5, 1.0, n)
> p_true = 1 / (1 + np.exp(-logit))                     # true CTR per impression (~4.5% mean)
> y = (rng.random(n) < p_true).astype(float)
> def logloss(y, p):
>     p = np.clip(p, 1e-7, 1 - 1e-7)
>     return -np.mean(y * np.log(p) + (1 - y) * np.log(1 - p))
> def ne(y, p):                                         # normalised entropy (lower is better)
>     return logloss(y, p) / logloss(y, np.full_like(p, y.mean()))
> z = logit + 0.7                                       # same ranking, ~2x overconfident
> p_bad = 1 / (1 + np.exp(-z))
> for name, p in [("calibrated", p_true), ("2x too high", p_bad)]:
>     print(f"{name:12s} NE={ne(y, p):.3f} ratio={p.sum() / y.sum():.2f}")
> a, b = 1.0, 0.0                                       # Platt scaling by Newton's method
> for _ in range(25):
>     p = 1 / (1 + np.exp(-(a * z + b)))
>     g = np.array([np.sum((p - y) * z), np.sum(p - y)])          # gradient of log loss
>     w = p * (1 - p)
>     H = np.array([[np.sum(w * z * z), np.sum(w * z)], [np.sum(w * z), np.sum(w)]])
>     a, b = np.array([a, b]) - np.linalg.solve(H, g)
> p_fix = 1 / (1 + np.exp(-(a * z + b)))
> print(f"Platt a={a:.2f} b={b:.2f} NE={ne(y, p_fix):.3f} ratio={p_fix.sum() / y.sum():.2f}")
> ```

## Pitfalls

> [!PITFALL] Celebrating AUC alone
> AUC is invariant to any monotone transform of scores. A model can gain AUC and lose money if calibration breaks. Report NE (or log loss) and calibration ratio per segment.

> [!PITFALL] Forgetting the downsampling correction
> Training with 5% of negatives inflates predicted CTR by roughly 10–20×. Correct before calibration and before the auction.

> [!PITFALL] Labels from the auction you run
> You only observe clicks on ads that won. Ads that lose never get labels, so the model is blind where it underestimates. Exploration slices and logging propensities help.

> [!ANALOGY]
> Wide & Deep is a student with a notebook of memorised facts (wide: "people who searched 'flights' click airline ads") plus general intuition (deep: embeddings that say "travel-ish things go together"). The notebook handles the specific; intuition handles the unseen.

> [!DEEP] What ads engineers know
> **Why GBDT + LR worked (Facebook 2014).** Trees discover useful non-linear feature conjunctions offline; LR on leaf indicators trains fast online and stays fresh. The paper also reported that the most important features were historical (counts and CTRs of the ad and user), that a day of staleness hurt, and that negative downsampling to a few percent barely affected quality while saving compute, given correction.
>
> **Embedding tables dominate.** DLRM-scale models have tens of billions to trillions of embedding parameters; training is memory- and communication-bound, not FLOP-bound. Techniques: model-parallel sharding of tables with data-parallel MLPs (TorchRec), mixed-dimension embeddings by frequency, hashing tricks (the "quotient-remainder" trick, Shi et al., Meta 2020), and row-wise caching of hot IDs on GPU with cold IDs on CPU or SSD.
>
> **Multi-task ads models.** Predict click, conversion and dwell jointly; ESMM (Alibaba, SIGIR 2018) models \( P(\text{click and convert}) = P(\text{click}) \times P(\text{convert} \mid \text{click}) \) over **all impressions**, which fixes the sample selection bias of training CVR only on clicked impressions.
>
> **Auction mechanics change incentives.** In second-price-style auctions truthful bidding is (approximately) optimal for advertisers, but only if predictions are unbiased. Platforms also apply **reserve prices**, **budget pacing** (throttle or shade bids so budgets last the day), and **ad load** policies that trade revenue against user experience; these are measured with long-term holdouts because ad fatigue appears over weeks.
>
> **Privacy shifts.** Apple's App Tracking Transparency (2021) and cookie deprecation efforts reduced cross-site identifiers, pushing ads models toward first-party, contextual and aggregated signals and toward on-device or privacy-preserving measurement. Expect interviewers at ads companies to appreciate this context.

> [!INTERVIEW]
> For "design ad click prediction": frame as calibrated binary classification feeding an auction; label = click within a short window (conversions with delayed-feedback handling); features = user, ad, advertiser, context, historical CTRs and cross features; model = DLRM / DCN-style with embedding tables, trained continuously with negative downsampling plus correction; metrics = NE, AUC, calibration per segment offline, revenue and advertiser ROI with user-experience guardrails online.

> [!REMEMBER]
> - Ads rank by bid × pCTR (× pCVR): absolute probabilities matter, so calibrate per segment.
> - Lineage: LR + FTRL → GBDT + LR → FM → Wide & Deep / DCN → DLRM with huge embedding tables.
> - Conversions are delayed: model the delay or use fake-negative correction; retrain frequently.

### Check yourself
- Why does calibration matter more in ads than in a feed ranker? :: The auction multiplies bids by predicted probabilities, so biased probabilities change who wins and what they pay.
- What is normalised entropy? :: Log loss divided by the log loss of predicting the background CTR for everyone; below 1 is better than baseline.
- How does a factorization machine generalise to unseen feature crosses? :: Each feature has a latent vector learned from other pairs, and a cross's weight is the dot product of the two vectors.
- Write the DCN-V2 cross layer. :: \( \mathbf{x}_{l+1} = \mathbf{x}_0 \odot (W_l \mathbf{x}_l + \mathbf{b}_l) + \mathbf{x}_l \).
- What is the delayed feedback problem? :: Conversions arrive long after clicks, so recent examples are wrongly labelled negative if you train on fresh data without correction.

### Flashcards
- eCPM :: 1000 × bid per click × predicted CTR: expected revenue per thousand impressions.
- Normalised entropy (Facebook 2014) :: Log loss / entropy of background CTR; lower is better.
- GBDT + LR :: Tree leaf indices as one-hot features into an online logistic regression.
- Factorization machine :: \( w_0 + \sum w_i x_i + \sum_{i<j}\langle v_i, v_j\rangle x_i x_j \): latent vectors per feature for crosses.
- Wide & Deep (2016) :: Linear wide part memorises crosses; deep embedding MLP generalises.
- DLRM (2019) :: Embedding tables + bottom MLP, pairwise dot-product interactions, top MLP.
- ESMM :: Model P(click and convert) = pCTR × pCVR over all impressions to avoid CVR selection bias.
- Delayed feedback fixes :: Fixed waiting window, delay modelling (Chapelle 2014), or fake negatives with importance weighting.

# Search systems: query understanding, retrieval and ranking
<!-- mins: 18 | tags: search, BM25, dense-retrieval, hybrid, RRF, query-understanding -->

> [!TLDR]
> A search engine turns a short, ambiguous query into a ranked list in about 100–300 ms. It **understands the query** (spelling, intent, entities, rewrites), **retrieves** candidates from an inverted index with **BM25** and from a vector index with **dense embeddings**, **fuses** them (for example with reciprocal rank fusion), **ranks** with a learning-to-rank model over hundreds of features, and **re-ranks** the top with expensive models such as cross-encoders.

## The problem

Queries are short (2–3 words), misspelled, ambiguous ("jaguar"), and follow a long tail: a large share of queries on big engines are rare or never seen before. Keyword matching misses synonyms ("cheap" vs "budget"), embedding matching misses exact identifiers ("iPhone 15 Pro Max 256GB", error codes, SKUs). Users judge you on the first three results.

## The intuition

A good librarian first figures out what you mean ("by 'jaguar' do you mean the car?"), then grabs books two ways: from the card catalogue by exact words, and from memory of books "about this kind of thing". Then she sorts the pile, putting the most useful ones on top.

```diagram
{"type":"flow",
 "title":"Search pipeline",
 "gap":[172,92],
 "nodes":[
 {"id":"q","label":"Query","sub":"\"cheap flihgts paris\"","kind":"actor","col":0,"row":0},
 {"id":"qu","label":"Query understanding","sub":"spell, intent, entities, rewrite","col":1,"row":0},
 {"id":"lex","label":"Lexical retrieval","sub":"inverted index, BM25","kind":"store","col":2,"row":0},
 {"id":"den","label":"Dense retrieval","sub":"bi-encoder + ANN","kind":"store","col":2,"row":1},
 {"id":"fu","label":"Fusion","sub":"RRF, ~1,000 docs","col":1,"row":1},
 {"id":"rk","label":"LTR ranker","sub":"GBDT / DNN, 1,000 → 100","col":0,"row":1,"hl":true},
 {"id":"rr","label":"Re-rank","sub":"cross-encoder, diversity","col":0,"row":2},
 {"id":"res","label":"Results","sub":"top 10 + snippets","kind":"actor","col":1,"row":2}],
 "edges":[
 {"from":"q","to":"qu"},
 {"from":"qu","to":"lex"},
 {"from":"qu","to":"den"},
 {"from":"lex","to":"fu"},
 {"from":"den","to":"fu"},
 {"from":"fu","to":"rk"},
 {"from":"rk","to":"rr"},
 {"from":"rr","to":"res"}],
 "steps":[
  {"nodes":[{"id":"q","label":"Query","sub":"\"cheap flihgts paris\"","kind":"actor","col":0,"row":0,"hl":true},{"id":"qu","label":"Query understanding","sub":"spell, intent, entities, rewrite","col":1,"row":0},{"id":"lex","label":"Lexical retrieval","sub":"inverted index, BM25","kind":"store","col":2,"row":0},{"id":"den","label":"Dense retrieval","sub":"bi-encoder + ANN","kind":"store","col":2,"row":1},{"id":"fu","label":"Fusion","sub":"RRF, ~1,000 docs","col":1,"row":1},{"id":"rk","label":"LTR ranker","sub":"GBDT / DNN, 1,000 → 100","col":0,"row":1},{"id":"rr","label":"Re-rank","sub":"cross-encoder, diversity","col":0,"row":2},{"id":"res","label":"Results","sub":"top 10 + snippets","kind":"actor","col":1,"row":2}],"note":"A short, misspelled, ambiguous query arrives."},
  {"nodes":[{"id":"q","label":"Query","sub":"\"cheap flihgts paris\"","kind":"actor","col":0,"row":0},{"id":"qu","label":"Query understanding","sub":"spell, intent, entities, rewrite","col":1,"row":0,"hl":true},{"id":"lex","label":"Lexical retrieval","sub":"inverted index, BM25","kind":"store","col":2,"row":0},{"id":"den","label":"Dense retrieval","sub":"bi-encoder + ANN","kind":"store","col":2,"row":1},{"id":"fu","label":"Fusion","sub":"RRF, ~1,000 docs","col":1,"row":1},{"id":"rk","label":"LTR ranker","sub":"GBDT / DNN, 1,000 → 100","col":0,"row":1},{"id":"rr","label":"Re-rank","sub":"cross-encoder, diversity","col":0,"row":2},{"id":"res","label":"Results","sub":"top 10 + snippets","kind":"actor","col":1,"row":2}],"note":"Fix spelling, detect intent (navigational, informational, transactional), tag entities (city = Paris), maybe rewrite or expand."},
  {"nodes":[{"id":"q","label":"Query","sub":"\"cheap flihgts paris\"","kind":"actor","col":0,"row":0},{"id":"qu","label":"Query understanding","sub":"spell, intent, entities, rewrite","col":1,"row":0},{"id":"lex","label":"Lexical retrieval","sub":"inverted index, BM25","kind":"store","col":2,"row":0,"hl":true},{"id":"den","label":"Dense retrieval","sub":"bi-encoder + ANN","kind":"store","col":2,"row":1,"hl":true},{"id":"fu","label":"Fusion","sub":"RRF, ~1,000 docs","col":1,"row":1},{"id":"rk","label":"LTR ranker","sub":"GBDT / DNN, 1,000 → 100","col":0,"row":1},{"id":"rr","label":"Re-rank","sub":"cross-encoder, diversity","col":0,"row":2},{"id":"res","label":"Results","sub":"top 10 + snippets","kind":"actor","col":1,"row":2}],"note":"Retrieve in parallel: exact-term matching via BM25 and semantic matching via embeddings."},
  {"nodes":[{"id":"q","label":"Query","sub":"\"cheap flihgts paris\"","kind":"actor","col":0,"row":0},{"id":"qu","label":"Query understanding","sub":"spell, intent, entities, rewrite","col":1,"row":0},{"id":"lex","label":"Lexical retrieval","sub":"inverted index, BM25","kind":"store","col":2,"row":0},{"id":"den","label":"Dense retrieval","sub":"bi-encoder + ANN","kind":"store","col":2,"row":1},{"id":"fu","label":"Fusion","sub":"RRF, ~1,000 docs","col":1,"row":1,"hl":true},{"id":"rk","label":"LTR ranker","sub":"GBDT / DNN, 1,000 → 100","col":0,"row":1},{"id":"rr","label":"Re-rank","sub":"cross-encoder, diversity","col":0,"row":2},{"id":"res","label":"Results","sub":"top 10 + snippets","kind":"actor","col":1,"row":2}],"note":"Merge the two candidate lists; reciprocal rank fusion needs no score calibration."},
  {"nodes":[{"id":"q","label":"Query","sub":"\"cheap flihgts paris\"","kind":"actor","col":0,"row":0},{"id":"qu","label":"Query understanding","sub":"spell, intent, entities, rewrite","col":1,"row":0},{"id":"lex","label":"Lexical retrieval","sub":"inverted index, BM25","kind":"store","col":2,"row":0},{"id":"den","label":"Dense retrieval","sub":"bi-encoder + ANN","kind":"store","col":2,"row":1},{"id":"fu","label":"Fusion","sub":"RRF, ~1,000 docs","col":1,"row":1},{"id":"rk","label":"LTR ranker","sub":"GBDT / DNN, 1,000 → 100","col":0,"row":1,"hl":true},{"id":"rr","label":"Re-rank","sub":"cross-encoder, diversity","col":0,"row":2},{"id":"res","label":"Results","sub":"top 10 + snippets","kind":"actor","col":1,"row":2}],"note":"A learning-to-rank model scores ~1,000 candidates with hundreds of features."},
  {"nodes":[{"id":"q","label":"Query","sub":"\"cheap flihgts paris\"","kind":"actor","col":0,"row":0},{"id":"qu","label":"Query understanding","sub":"spell, intent, entities, rewrite","col":1,"row":0},{"id":"lex","label":"Lexical retrieval","sub":"inverted index, BM25","kind":"store","col":2,"row":0},{"id":"den","label":"Dense retrieval","sub":"bi-encoder + ANN","kind":"store","col":2,"row":1},{"id":"fu","label":"Fusion","sub":"RRF, ~1,000 docs","col":1,"row":1},{"id":"rk","label":"LTR ranker","sub":"GBDT / DNN, 1,000 → 100","col":0,"row":1},{"id":"rr","label":"Re-rank","sub":"cross-encoder, diversity","col":0,"row":2,"hl":true},{"id":"res","label":"Results","sub":"top 10 + snippets","kind":"actor","col":1,"row":2}],"note":"Expensive models (cross-encoders) and business rules polish the top ~50."},
  {"nodes":[{"id":"q","label":"Query","sub":"\"cheap flihgts paris\"","kind":"actor","col":0,"row":0},{"id":"qu","label":"Query understanding","sub":"spell, intent, entities, rewrite","col":1,"row":0},{"id":"lex","label":"Lexical retrieval","sub":"inverted index, BM25","kind":"store","col":2,"row":0},{"id":"den","label":"Dense retrieval","sub":"bi-encoder + ANN","kind":"store","col":2,"row":1},{"id":"fu","label":"Fusion","sub":"RRF, ~1,000 docs","col":1,"row":1},{"id":"rk","label":"LTR ranker","sub":"GBDT / DNN, 1,000 → 100","col":0,"row":1},{"id":"rr","label":"Re-rank","sub":"cross-encoder, diversity","col":0,"row":2},{"id":"res","label":"Results","sub":"top 10 + snippets","kind":"actor","col":1,"row":2,"hl":true}],"note":"Show the top 10 with snippets. Clicks, dwell and reformulations are logged for training."}]}
```

## How it works

### Query understanding

- **Normalisation and tokenisation**: case, accents, units, language detection.
- **Spelling correction**: a noisy-channel model picks the correction \( c \) maximising \( P(c)\,P(q \mid c) \): how common the intended query is, times how likely the typo is. Query logs ("users who typed X then typed Y") are the best training data.
- **Intent classification**: navigational ("facebook login"), informational ("how do vaccines work"), transactional ("buy running shoes"); and vertical routing (news, shopping, maps).
- **Entity recognition and attribute extraction**: "red nike shoes size 10" → colour, brand, category, size filters.
- **Query rewriting and expansion**: synonyms, stemming, abbreviations; increasingly done by LLMs offline for head queries and cached.

### Lexical retrieval: BM25

An **inverted index** maps each term to the list of documents containing it. BM25 (Robertson and colleagues, Okapi, 1990s) scores a document \( D \) for query terms \( q_1, \dots, q_n \):

$$
\text{BM25}(D, Q) = \sum_{i=1}^{n} \text{IDF}(q_i)\, \frac{f(q_i, D)\,(k_1 + 1)}{f(q_i, D) + k_1\left(1 - b + b\,\frac{|D|}{\text{avgdl}}\right)}
$$

$$
\text{IDF}(q_i) = \ln\!\left(1 + \frac{N - n(q_i) + 0.5}{n(q_i) + 0.5}\right)
$$

\( f(q_i, D) \) is the term frequency in the document, \( |D| \) its length, avgdl the average length, \( N \) the number of documents and \( n(q_i) \) how many contain the term. \( k_1 \) (about 1.2–2.0) controls **term-frequency saturation**: the tenth occurrence adds little. \( b \) (about 0.75) controls **length normalisation**: long documents are penalised for matching by chance.

### Dense retrieval

A **bi-encoder** embeds query and document separately (two-tower, as in recommenders) and retrieves by ANN; DPR (Karpukhin et al., 2020) showed this beats BM25 on open-domain QA. **Cross-encoders** feed query and document together into a transformer and output a relevance score: much more accurate, much slower, so they only re-rank the top 50–200. **ColBERT** (Khattab and Zaharia, 2020) keeps per-token vectors and scores by late interaction (MaxSim), a middle ground. **SPLADE** (2021) learns sparse term weights that work in an inverted index.

### Hybrid retrieval and fusion

BM25 wins on exact identifiers and rare terms; dense wins on paraphrase and semantics. Use both. **Reciprocal rank fusion** (Cormack, Clarke and Büttcher, SIGIR 2009):

$$
\text{RRF}(d) = \sum_{r \in \text{rankers}} \frac{1}{k + \text{rank}_r(d)}
$$

with \( k \approx 60 \). It uses ranks only, so you need not calibrate BM25 scores against cosine similarities.

### Ranking

A LambdaMART or neural ranker over features such as: BM25 per field (title, body, anchor text), dense similarity, cross-encoder score, document quality (PageRank-like authority, spam score), freshness, popularity and historical CTR for this query-document pair, personalisation (location, language, past behaviour), and for e-commerce price, availability, conversion rate and margin.

### Evaluation

- **Offline**: NDCG@10 and MRR on human relevance judgments (graded by raters following written guidelines; Google publishes its Search Quality Rater Guidelines) and on click-derived labels with position debiasing.
- **Online**: click-through rate on top results, **abandonment** (with care: an answer shown on the results page is a "good abandonment"), **reformulation rate**, time to first satisfied click, and for shopping, conversion and revenue per search. Interleaving for sensitive ranker comparisons.

## Worked example

Five tiny documents; query "cheap flights paris"; \( N = 5 \), avgdl = 3.8, \( k_1 = 1.2 \), \( b = 0.75 \).

- "cheap" appears in 3 docs: IDF \( = \ln(1 + 2.5/3.5) = 0.539 \). "flights" also 0.539. "paris" in 2 docs: IDF \( = \ln(1 + 3.5/2.5) = 0.875 \). The rarer term counts more.
- Doc "cheap flights to paris" (length 4): length factor \( 1 - 0.75 + 0.75 \times 4/3.8 = 1.039 \), so each matched term's TF part \( = 2.2 / (1 + 1.2 \times 1.039) = 0.979 \). Score \( = 0.979 \times (0.539 + 0.539 + 0.875) = 1.912 \).
- Doc "cheap cheap cheap hotels": "cheap" three times gives TF part \( 6.6 / (3 + 1.247) = 1.554 \), only 1.6× the single-occurrence value, not 3×. Score \( 0.838 \). Saturation stops keyword stuffing.

```diagram
{"type":"bars","title":"BM25 scores for \"cheap flights paris\"","items":[
 {"label":"cheap flights to paris","value":1.912,"hl":true},
 {"label":"cheap flights to rome","value":1.055},
 {"label":"paris hotel deals","value":0.958},
 {"label":"cheap cheap cheap hotels","value":0.838},
 {"label":"flights delayed at airport","value":0.528}],
 "caption":"Matching all three terms wins; repeating one term saturates."}
```

> [!TRY] BM25 and reciprocal rank fusion from scratch
> ```python
> import math
> import numpy as np
> docs = ["cheap flights to paris", "paris hotel deals", "cheap flights to rome",
>         "flights delayed at airport", "cheap cheap cheap hotels"]
> tok = [d.split() for d in docs]
> N, avgdl = len(tok), sum(map(len, tok)) / len(tok)
> df = {}
> for t in tok:
>     for w in set(t):
>         df[w] = df.get(w, 0) + 1                      # document frequency
> def idf(w):
>     n = df.get(w, 0)
>     return math.log(1 + (N - n + 0.5) / (n + 0.5))
> def bm25(query, d, k1=1.2, b=0.75):
>     s = 0.0
>     for w in query.split():
>         f = d.count(w)                                # term frequency in this doc
>         s += idf(w) * f * (k1 + 1) / (f + k1 * (1 - b + b * len(d) / avgdl))
>     return s
> scores = np.array([bm25("cheap flights paris", d) for d in tok])
> bm_rank = list(np.argsort(-scores))
> print([(docs[i], round(scores[i], 3)) for i in bm_rank])
> dense_rank = [1, 0, 2, 4, 3]                          # pretend a dense retriever's order
> def rrf(rankings, k=60):
>     fused = {}
>     for r in rankings:
>         for pos, d in enumerate(r):
>             fused[int(d)] = fused.get(int(d), 0) + 1 / (k + pos + 1)
>     return sorted(fused.items(), key=lambda kv: -kv[1])
> print(rrf([bm_rank, dense_rank]))                     # doc 0 first, doc 1 a close second
> ```

## Pitfalls

> [!PITFALL] Dense-only retrieval
> Embeddings blur exact tokens: product codes, names, error messages, numbers. Production search is almost always hybrid.

> [!PITFALL] Training rankers on clicks without debiasing
> Top positions get clicks regardless of quality, and snippets that look good get clicks even if the page is bad. Use dwell time, position debiasing and human judgments.

> [!PITFALL] Ignoring the tail
> Head queries are easy and can be cached; quality is decided on the long tail, where click data is sparse. Evaluate tail and head separately.

> [!ANALOGY]
> BM25 is a strict proofreader who only trusts exact words; dense retrieval is a well-read friend who understands paraphrases but forgets serial numbers. You want both on the case.

> [!DEEP] Inside large search systems
> **Index architecture.** Web-scale indexes are **document-partitioned** (each shard holds a subset of documents with its own inverted index; a query fans out to all shards and results are merged) and **tiered** (a small high-quality tier is searched first; deeper tiers only if needed). Posting lists are compressed (variable-byte, PForDelta) and traversed with dynamic pruning algorithms such as WAND and Block-Max WAND that skip documents that cannot enter the top-k.
>
> **E-commerce search** differs from web search: structured attributes, strong commercial intent and conversion as the label. Amazon's "Semantic Product Search" (Nigam et al., KDD 2019) trained a two-tower model on purchase logs with a hinge loss distinguishing purchased, impressed-not-purchased and random products. Airbnb's "Applying Deep Learning to Airbnb Search" (Haldar et al., KDD 2019) is a candid account of moving from GBDT to neural ranking, including failed ideas, and a good read before any search interview.
>
> **LLMs in search (2023 onward).** LLMs rewrite queries, generate synthetic training queries for documents (doc2query, InPars), act as relevance labelers to scale judgments, and generate answers over retrieved results (the RAG case study). Cost forces them off the hot path for most queries: cache rewrites for head queries, distil labeler judgments into small cross-encoders.
>
> **Personalisation vs consistency.** Personalising search improves relevance for ambiguous queries but makes results hard to debug and can create filter bubbles; many engines personalise lightly (location, language) and keep core ranking global.

> [!INTERVIEW]
> For "design product search": cover query understanding (spelling, attribute extraction, category classification), hybrid retrieval, LTR with relevance plus business features, evaluation with human judgments and online conversion, and the latency budget split across stages. Mention the head/tail split and caching for head queries.

> [!REMEMBER]
> - Pipeline: understand query → hybrid retrieval (BM25 + dense) → fuse (RRF) → LTR rank → re-rank (cross-encoder, rules).
> - BM25 = IDF × saturating term frequency with length normalisation (\( k_1 \approx 1.2 \), \( b \approx 0.75 \)).
> - Evaluate offline with human judgments (NDCG, MRR) and online with CTR, reformulations and conversions.

### Check yourself
- What do \( k_1 \) and \( b \) control in BM25? :: \( k_1 \) controls term-frequency saturation; \( b \) controls document length normalisation.
- Why is hybrid retrieval standard? :: BM25 handles exact and rare tokens; dense retrieval handles synonyms and paraphrase; each covers the other's misses.
- What is reciprocal rank fusion and why is it convenient? :: Sum over rankers of 1/(k + rank); it needs only ranks, so heterogeneous scores need no calibration.
- Bi-encoder vs cross-encoder? :: Bi-encoders embed query and document separately (fast, indexable); cross-encoders read them together (accurate, slow, used for re-ranking).
- Name two online search metrics besides CTR. :: Reformulation rate, abandonment (distinguishing good abandonment), time to first satisfied click, conversion per search.

### Flashcards
- BM25 :: IDF-weighted, saturating term frequency with length normalisation; the lexical retrieval baseline.
- IDF in BM25 :: \( \ln(1 + (N - n + 0.5)/(n + 0.5)) \): rarer terms weigh more.
- RRF :: \( \sum_r 1/(k + \text{rank}_r(d)) \), k ≈ 60; fuses rankings without score calibration.
- Bi-encoder :: Separate query and document embeddings, retrieved with ANN.
- Cross-encoder :: Query and document jointly encoded; accurate re-ranker for the top ~100.
- ColBERT :: Late interaction: per-token embeddings scored with MaxSim; between bi- and cross-encoders.
- Noisy-channel spelling correction :: Choose c maximising P(c) × P(typed query given c).
- Good abandonment :: The user leaves without clicking because the results page already answered the query.

# Experimentation: A/B testing statistics
<!-- mins: 22 | tags: ab-testing, statistics, power, CUPED, peeking, multiple-testing -->

> [!TLDR]
> An A/B test randomly splits users into control and treatment and asks whether the metric difference is larger than noise. You must fix the **primary metric, minimum detectable effect, significance level and power** before starting, which gives the **sample size**. Then avoid the classic traps: **peeking**, **multiple comparisons**, **sample ratio mismatch**, **novelty effects**, **interference**, and wrong variance for ratio metrics. **CUPED** cuts variance using pre-experiment data.

## The problem

Offline metrics cannot tell you whether users are better off. Online, metrics bounce around by several percent day to day, while the improvements you ship are often 0.1–2%. Without statistics you will ship noise and kill real wins. Kohavi, Tang and Xu (2020) report that at large companies a minority of carefully designed ideas actually improve the key metric, so a trustworthy test is the filter for most of your work.

## The intuition

Flip two coins 100 times each and one will show more heads, even if both are fair. A test asks: if there were truly no difference, how surprising is the gap we saw? Power asks the reverse: if there is a real difference of size \( \delta \), how likely are we to notice it?

```diagram
{"type":"plot","title":"Null vs alternative: alpha and power","x":[-4,6],"y":[0,0.45],"xlabel":"z statistic","series":[
 {"label":"H0: no effect","fn":"exp(-(x^2)/2)/sqrt(2*PI)"},
 {"label":"H1: true effect (power 80%)","fn":"exp(-((x-2.8)^2)/2)/sqrt(2*PI)","style":"dashed"}],
 "marks":[{"x":1.96,"label":"reject if z > 1.96"}],
 "caption":"Area of H0 beyond 1.96 (both tails) is alpha = 5%; area of H1 beyond 1.96 is power = 80% when the effect sits 2.8 standard errors away."}
```

## How it works

### The test

For a conversion-type metric with rates \( \hat{p}_A, \hat{p}_B \) on \( n_A, n_B \) users:

$$
z = \frac{\hat{p}_B - \hat{p}_A}{\sqrt{\hat{p}(1-\hat{p})\left(\frac{1}{n_A} + \frac{1}{n_B}\right)}}
$$

\( \hat{p} \) is the pooled rate. The **p-value** is the probability, assuming no true difference, of a statistic at least this extreme: \( 2(1 - \Phi(|z|)) \), where \( \Phi \) is the standard normal CDF. A 95% **confidence interval** for the difference is \( (\hat{p}_B - \hat{p}_A) \pm 1.96 \cdot SE \). For means (watch time, revenue) use the same form with sample variances (Welch's t-test; with large \( n \) it is a z-test).

### Sample size and power

Fix: significance \( \alpha \) (false-positive rate, usually 0.05), power \( 1 - \beta \) (usually 0.8), metric variance \( \sigma^2 \), and the **minimum detectable effect** \( \delta \) (smallest change worth detecting). Users per arm:

$$
n = \frac{(z_{1-\alpha/2} + z_{1-\beta})^2 \cdot 2\sigma^2}{\delta^2} \approx \frac{16\,\sigma^2}{\delta^2}
$$

\( z_{1-\alpha/2} = 1.96 \), \( z_{0.8} = 0.84 \), \( (1.96 + 0.84)^2 \times 2 \approx 15.7 \), hence the rule of thumb **16σ²/δ²** (Lehr's rule). For a rate \( p \), \( \sigma^2 = p(1-p) \). Halving the MDE quadruples the sample.

### Pitfalls with names

- **Peeking**: checking the p-value daily and stopping at the first p < 0.05 inflates false positives far above 5% (simulation below: about 23% with 20 looks). Fixes: fixed horizon, or **sequential tests** with always-valid p-values (mSPRT; Johari et al., "Peeking at A/B Tests", KDD 2017) or alpha-spending boundaries (O'Brien-Fleming).
- **Multiple testing**: 20 metrics at \( \alpha = 0.05 \) produce about one false win by chance. Pre-register one primary metric; correct the rest with **Bonferroni** (\( \alpha/m \), conservative) or **Benjamini-Hochberg** (controls false discovery rate). Same for many variants or slicing by many segments.
- **Sample ratio mismatch (SRM)**: you designed 50/50 but got 50.6/49.4 with millions of users. A chi-square test flags it; it means a bug in assignment or logging (e.g. treatment crashes more and loses events). Results with SRM are untrustworthy.
- **Novelty and primacy effects**: users click a new UI because it is new (novelty) or resist it because it is different (primacy). Plot the effect over time and run at least one or two full weeks; use only users new to the experiment to check.
- **Interference / network effects**: in marketplaces and social products, treatment users affect control users (shared drivers, shared inventory, messages). Use **cluster randomisation** (by city, social cluster) or **switchback tests** (alternate treatment over time windows in a region), as used by ride-hailing and delivery companies.
- **Unit of randomisation vs analysis**: randomise by user, but CTR is clicks / impressions, a **ratio metric** whose impressions are correlated within a user. Naive variance is too small; use the **delta method** or bootstrap by user.
- **Twyman's law**: any figure that looks interesting or different is usually wrong. A +20% result on a mature product means check for a bug first.

### CUPED: variance reduction with pre-experiment data

Deng, Xu, Kohavi and Walker, "Improving the Sensitivity of Online Controlled Experiments by Utilizing Pre-Experiment Data" (Microsoft, WSDM 2013):

$$
Y^{\text{cv}} = Y - \theta\,(X - \bar{X}), \qquad \theta = \frac{\operatorname{cov}(X, Y)}{\operatorname{var}(X)}
$$

\( Y \) is the in-experiment metric per user, \( X \) the same metric for that user before the experiment, \( \bar{X} \) its mean. Because \( X \) is unaffected by treatment, the adjusted metric has the same expected difference but variance multiplied by \( (1 - \rho^2) \), where \( \rho \) is the correlation between \( X \) and \( Y \). With \( \rho = 0.8 \), variance drops 64%, equivalent to running the test 2.8× longer.

## Worked example

**Sample size**: baseline conversion \( p = 5\% \), want to detect a 2% relative lift (\( \delta = 0.001 \)), \( \alpha = 0.05 \), power 0.8: \( n = 7.85 \times 2 \times 0.05 \times 0.95 / 0.001^2 \approx 745{,}600 \) users per arm. For a 5% relative lift: about 119,000. For 10%: about 30,000.

**Reading a result**: control 20,000 conversions of 400,000 (5.00%); treatment 20,600 of 400,000 (5.15%). Pooled \( \hat{p} = 0.05075 \), \( SE = \sqrt{0.05075 \times 0.94925 \times 2/400{,}000} \approx 0.00049 \), \( z \approx 3.06 \), p ≈ 0.002, 95% CI for the difference ≈ [0.05, 0.25] percentage points. Ship, if guardrails are fine and the test ran its planned duration.

> [!TRY] Sample size, the cost of peeking, and CUPED
> ```python
> import math
> import numpy as np
> from statistics import NormalDist
> z = NormalDist().inv_cdf
> def n_per_arm(p, rel_mde, alpha=0.05, power=0.8):
>     delta = p * rel_mde
>     return math.ceil((z(1 - alpha / 2) + z(power)) ** 2 * 2 * p * (1 - p) / delta ** 2)
> print([n_per_arm(0.05, m) for m in (0.02, 0.05, 0.10)])   # [745644, 119303, 29826]
>
> rng = np.random.default_rng(0)                            # A/A tests: no true effect
> sims, n, looks = 2000, 10_000, 20
> fp_fixed = fp_peek = 0
> for _ in range(sims):
>     a, b = rng.random(n) < 0.05, rng.random(n) < 0.05
>     for k in range(1, looks + 1):                         # peek 20 times, stop at first "win"
>         m = n * k // looks
>         pa, pb = a[:m].mean(), b[:m].mean(); p = (pa + pb) / 2
>         if abs(pb - pa) / math.sqrt(2 * p * (1 - p) / m) > 1.96:
>             fp_peek += 1; break
>     pa, pb = a.mean(), b.mean(); p = (pa + pb) / 2
>     fp_fixed += abs(pb - pa) / math.sqrt(2 * p * (1 - p) / n) > 1.96
> print(f"false positives: fixed {fp_fixed / sims:.3f}, peeking {fp_peek / sims:.3f}")  # ~0.04 vs ~0.23
>
> rng = np.random.default_rng(1)                            # CUPED
> n = 20_000
> pre = rng.gamma(2.0, 5.0, 2 * n)                          # pre-period minutes per user
> post = 0.8 * pre + rng.normal(0, 4, 2 * n)                # in-experiment minutes
> treat = np.r_[np.zeros(n), np.ones(n)].astype(bool)
> post[treat] += 0.3                                        # true effect: +0.3 minutes
> theta = np.cov(pre, post)[0, 1] / np.var(pre, ddof=1)
> adj = post - theta * (pre - pre.mean())
> for name, yv in [("raw", post), ("CUPED", adj)]:
>     d = yv[treat].mean() - yv[~treat].mean()
>     se = math.sqrt(yv[treat].var(ddof=1) / n + yv[~treat].var(ddof=1) / n)
>     print(f"{name:6s} effect={d:.3f} se={se:.3f}")        # se drops ~0.069 -> ~0.040
> ```

## Pitfalls

> [!PITFALL] "p = 0.03 means a 97% chance the treatment works"
> No. The p-value is P(data this extreme given no effect), not P(no effect given the data). With many low-prior ideas, a large share of "significant" results are false positives.

> [!PITFALL] Underpowered tests
> A test too small to detect realistic effects mostly returns "not significant", and the few significant results exaggerate the true effect (the winner's curse). Compute power first.

> [!PITFALL] Changing the plan mid-test
> Switching the primary metric, extending the test because it is "almost significant", or dropping a segment after looking all inflate false positives. Pre-register.

> [!ANALOGY]
> Peeking is like flipping a coin repeatedly and stopping the moment you get a streak that looks lucky. With enough looks, you will always find one.

> [!DEEP] What experimentation teams know
> **Delta method for ratio metrics.** For a metric \( R = \bar{Y}/\bar{X} \) (clicks per impression with user-level randomisation), \( \operatorname{Var}(R) \approx \frac{1}{n\,\mu_X^2}\left(\sigma_Y^2 - 2R\,\sigma_{XY} + R^2 \sigma_X^2\right) \), using user-level sums. Treating impressions as independent understates variance and produces false wins.
>
> **Long-term effects.** Short tests measure short-term behaviour. Companies keep **long-term holdouts** (a small percentage without a feature for months), use **surrogate indices**, and measure ad-load or notification effects that only appear as fatigue weeks later. Google's "Focusing on the Long-term" (Hohnhold, O'Brien and Tang, KDD 2015) found that showing more ads raised short-term revenue but trained users to ignore ads.
>
> **Variance reduction beyond CUPED.** Stratification, regression adjustment with many covariates (CUPAC, DoorDash 2020, uses ML predictions as the covariate), trimming or capping heavy-tailed metrics (revenue), and choosing more sensitive proxy metrics.
>
> **Ranking-specific tests.** **Interleaving** compares two rankers within one user's result list and is far more sensitive than A/B for ranking changes (Netflix 2017; Chapelle et al. 2012 on web search). Use it for fast screening, then confirm with an A/B test on business metrics.
>
> **Bayesian testing and bandits.** Bayesian analysis reports P(treatment better) and expected loss, which product teams find intuitive, but does not remove the need for pre-set decision rules. **Multi-armed bandits** shift traffic to winners during the test, minimising regret; good for short-lived choices (headlines), worse for learning precise effects.
>
> **Experimentation platforms** (Microsoft ExP, Google, Meta, Netflix, Uber XP, Airbnb ERF) automate assignment via hashing user IDs with an experiment salt, layering so many experiments run in parallel on orthogonal layers, SRM checks, metric computation with correct variance, and guardrail alerts.

> [!INTERVIEW]
> When you say "A/B test it", add: unit of randomisation, primary metric and guardrails, MDE and the resulting sample size and duration, how you will avoid peeking (fixed horizon or sequential), SRM check, novelty check over time, and interference handling if it is a marketplace or social product.

> [!REMEMBER]
> - Users per arm ≈ \( 16\sigma^2/\delta^2 \); halving the MDE quadruples the sample.
> - Do not peek without sequential methods; correct for multiple metrics; check SRM first.
> - CUPED: \( Y - \theta(X - \bar{X}) \) with pre-period \( X \) cuts variance by \( \rho^2 \).

### Check yourself
- Baseline 10% conversion, MDE 1 percentage point, alpha 0.05, power 0.8: users per arm? :: About \( 16 \times 0.09 / 0.01^2 = 14{,}400 \) (exact formula gives about 14,100).
- Why does peeking inflate false positives? :: Each look is another chance to cross the threshold by noise; stopping at the first crossing makes the overall error rate much higher than alpha.
- What does sample ratio mismatch indicate? :: A bug in assignment or logging; the groups are no longer comparable, so results are untrustworthy.
- How does CUPED reduce variance without bias? :: It subtracts the part of the metric predictable from pre-experiment data, which is independent of treatment; variance shrinks by a factor \( 1-\rho^2 \).
- When do you need cluster or switchback randomisation? :: When units interfere, such as marketplaces with shared supply or social networks, so control users are affected by treatment.

### Flashcards
- p-value :: P(result at least this extreme assuming no true effect); not P(no effect).
- Power :: P(detecting an effect of size δ if it is real); usually 80%.
- Sample size rule of thumb :: n per arm ≈ 16σ²/δ² for alpha 0.05 and power 0.8.
- Peeking :: Repeatedly checking and stopping at significance; inflates false positives. Use fixed horizon or sequential tests.
- Bonferroni vs Benjamini-Hochberg :: Bonferroni controls family-wise error (alpha/m); BH controls false discovery rate (less conservative).
- SRM :: Sample ratio mismatch; chi-square test on group sizes; signals a broken experiment.
- CUPED :: \( Y - \theta(X - \bar{X}) \), \( \theta = \text{cov}(X,Y)/\text{var}(X) \): variance × \( (1-\rho^2) \).
- Delta method :: Correct variance for ratio metrics like CTR when randomising by user.

# Causal inference in industry: uplift modeling and difference-in-differences
<!-- mins: 18 | tags: causal-inference, uplift, diff-in-diff, propensity, synthetic-control -->

> [!TLDR]
> Prediction asks "who will buy?"; causal questions ask "who will buy **because** of what we did?". When you can randomise, A/B tests answer average effects and **uplift models** estimate **who** responds (heterogeneous treatment effects) so you can target treatments. When you cannot randomise, quasi-experiments such as **difference-in-differences**, **synthetic control** and **propensity weighting** estimate effects under explicit assumptions.

## The problem

A marketing team sends coupons to users a model predicts are most likely to purchase. Purchases among recipients are high, and the campaign looks great. But those users would have bought anyway: the coupon only gave away margin. The model predicted the outcome, not the **effect** of the coupon.

Many business decisions cannot be A/B tested: a city-wide price change, a policy launched everywhere, a feature already shipped. You still need an effect estimate.

## The intuition

Every user has two potential futures: one with the coupon and one without. You only ever see one. Causal inference is the craft of building a credible stand-in for the future you did not see.

```diagram
{"type":"matrix","title":"The four uplift segments","rows":["treated: buys","treated: no buy"],"cols":["untreated: buys","untreated: no buy"],
 "values":[["Sure things","Persuadables"],["Sleeping dogs","Lost causes"]],"hl":[[0,1]],
 "caption":"Response models target sure things and persuadables alike; uplift models find persuadables and avoid sleeping dogs."}
```

## How it works

### Potential outcomes

For unit \( i \): \( Y_i(1) \) outcome if treated, \( Y_i(0) \) if not. The individual effect \( Y_i(1) - Y_i(0) \) is never observed. We estimate averages:

$$
\text{ATE} = \mathbb{E}[Y(1) - Y(0)], \qquad \tau(x) = \text{CATE}(x) = \mathbb{E}[Y(1) - Y(0) \mid X = x]
$$

ATE is the average treatment effect over everyone; CATE is the conditional average treatment effect for users with features \( x \). Randomisation makes treatment independent of potential outcomes, so a simple difference of means estimates ATE.

### Uplift modelling (heterogeneous effects from randomised data)

Run a randomised campaign on a sample, then learn \( \tau(x) \):

- **S-learner**: one model \( \hat{\mu}(x, t) \) with treatment as a feature; \( \hat{\tau}(x) = \hat{\mu}(x,1) - \hat{\mu}(x,0) \). Simple, but regularisation can shrink the treatment effect to zero.
- **T-learner**: separate models on treated and control: \( \hat{\tau}(x) = \hat{\mu}_1(x) - \hat{\mu}_0(x) \). Noisy when groups are imbalanced.
- **X-learner** (Künzel et al., PNAS 2019): imputes individual effects using the other group's model, then fits models to those, weighting by propensity. Good with imbalanced groups.
- **Causal forests** (Wager and Athey, JASA 2018) and uplift trees split to maximise effect heterogeneity; **double ML** (Chernozhukov et al., 2018) handles many confounders with ML nuisance models.
- Libraries: CausalML (Uber, 2019), EconML (Microsoft).

**Evaluation**: you cannot compute per-user error, so sort users by predicted uplift and plot the cumulative incremental gain on randomised hold-out data: the **uplift (Qini) curve**. A good model gets most of the incremental conversions from the top deciles.

### Difference-in-differences (no randomisation)

A treated group and a control group, measured before and after a change:

$$
\widehat{\text{DiD}} = \left(\bar{Y}_{T,\text{post}} - \bar{Y}_{T,\text{pre}}\right) - \left(\bar{Y}_{C,\text{post}} - \bar{Y}_{C,\text{pre}}\right)
$$

The control group's change estimates what would have happened to the treated group anyway (seasonality, macro trends). The key assumption is **parallel trends**: absent treatment, both groups would have moved in parallel. Check it on several pre-periods. In regression form: \( Y = \beta_0 + \beta_1 T + \beta_2 \text{Post} + \beta_3 (T \times \text{Post}) + \varepsilon \), and \( \beta_3 \) is the DiD estimate.

### Other quasi-experimental tools

- **Synthetic control** (Abadie and colleagues, 2003/2010): build a weighted combination of untreated units (cities) whose pre-period trajectory matches the treated unit; its post-period path is the counterfactual. Common for city-level launches.
- **Propensity score methods**: estimate \( e(x) = P(T = 1 \mid x) \) and weight units by \( 1/e(x) \) (treated) or \( 1/(1 - e(x)) \) (control), so the reweighted groups look alike. Only adjusts for **observed** confounders.
- **Regression discontinuity**: treatment assigned by a threshold (credit score above 700); compare units just above and below.
- **Instrumental variables**: a variable that shifts treatment but affects the outcome only through treatment (random encouragement, server-side rollout timing).
- **Geo experiments** (Vaver and Koehler, Google 2011): randomise ad spend across geographic regions when user-level randomisation is impossible.

## Worked example

**DiD**: a delivery app launches a new fee structure in city T. Weekly orders (thousands): city T 100 before, 130 after; comparable city C 90 before, 105 after. Naive before-after says +30. DiD says \( (130 - 100) - (105 - 90) = 30 - 15 = 15 \): half of the "lift" was a seasonal trend visible in C too.

```diagram
{"type":"plot","title":"Difference-in-differences","x":[-0.2,1.6],"y":[80,140],"xlabel":"pre (0) → post (1)","ylabel":"orders (k/week)","series":[
 {"label":"Treated city","points":[[0,100],[1,130]],"kind":"line"},
 {"label":"Control city","points":[[0,90],[1,105]],"kind":"line"},
 {"label":"Treated counterfactual (parallel trend)","points":[[0,100],[1,115]],"kind":"line","style":"dashed"}],
 "marks":[{"at":[1,130],"label":"effect = 15"}],
 "caption":"The dashed line borrows the control's trend; the gap at 'post' is the estimated effect."}
```

**Uplift**: in a simulation where only price-sensitive users respond to a coupon, a T-learner's predicted uplift correlates about 0.97 with the true effect, and targeting its top 30% yields an average true uplift of 4.8 points versus 2.0 for random targeting: more than double the incremental purchases per coupon.

> [!TRY] DiD and a T-learner on a randomised campaign
> ```python
> import numpy as np
> print("DiD:", (130 - 100) - (105 - 90))               # 15
>
> rng = np.random.default_rng(2)
> n = 40_000
> x = rng.uniform(0, 1, (n, 2))                         # x0 = engagement, x1 = price sensitivity
> t = rng.random(n) < 0.5                               # randomised coupon assignment
> base = 0.05 + 0.10 * x[:, 0]                          # purchase prob without coupon
> true_tau = 0.08 * x[:, 1] - 0.02                      # coupon helps sensitive users, hurts others a bit
> y = rng.random(n) < base + t * true_tau
> X = np.c_[np.ones(n), x, x[:, 0] * x[:, 1]]           # (n, 4) simple design matrix
> fit = lambda X, y: np.linalg.lstsq(X, y.astype(float), rcond=None)[0]
> w1, w0 = fit(X[t], y[t]), fit(X[~t], y[~t])           # T-learner: one model per arm
> tau_hat = X @ w1 - X @ w0
> print("corr(pred, true uplift):", round(np.corrcoef(tau_hat, true_tau)[0, 1], 3))
> top = tau_hat >= np.quantile(tau_hat, 0.7)
> print("true uplift top 30%:", round(true_tau[top].mean(), 4), " everyone:", round(true_tau.mean(), 4))
> ```

## Pitfalls

> [!PITFALL] Targeting by response probability
> High P(buy) users are often sure things. Target by predicted **uplift**, and measure incremental conversions with a randomised holdout.

> [!PITFALL] Assuming parallel trends without checking
> If the treated city was already growing faster, DiD attributes that growth to the treatment. Plot several pre-periods; use synthetic control if no single control matches.

> [!PITFALL] Propensity weighting fixes everything
> It only balances confounders you measured. An unobserved driver of both treatment and outcome (motivated users opt in to a feature) still biases the estimate.

> [!ANALOGY]
> DiD is judging a diet by comparing your weight change to your twin's over the same holiday season. If you both gained, the holidays did it; only the difference between you belongs to the diet.

> [!DEEP] Causal inference practice in tech
> **Where it is used.** Marketing and promotions (uplift-targeted coupons at Uber, Booking, Starbucks-style offers), pricing changes (city-level synthetic control), product launches that cannot be held back (DiD with staggered rollouts), measuring the effect of recommendations on total consumption (does the carousel create new consumption or cannibalise search?), and ad incrementality ("ghost ads", Johnson, Lewis and Nubbemeyer 2017, log the ad that would have been shown in control to measure true lift).
>
> **Staggered adoption.** When units adopt a treatment at different times, the classic two-way fixed-effects DiD regression can be badly biased with heterogeneous effects (Goodman-Bacon 2021; Callaway and Sant'Anna 2021). Modern estimators compare each cohort only with not-yet-treated units.
>
> **Off-policy evaluation** for recommenders is causal inference too: inverse propensity scoring and doubly robust estimators estimate how a new policy would perform on logs collected by an old policy. Variance explodes when the new policy picks actions the old one rarely chose, which is why logging policies need exploration.
>
> **Uplift evaluation details.** The Qini coefficient is the area between the model's cumulative uplift curve and the random-targeting line. Because uplift is a difference of two noisy rates, uplift models need far more data than response models, and simple T-learners with strong base learners (GBDT) are hard to beat in practice.
>
> **Causal graphs.** Pearl's DAG framework clarifies which variables to adjust for: adjust for confounders (common causes), never for colliders (common effects) or mediators if you want the total effect. A classic mistake is conditioning on a post-treatment variable, such as "users who opened the email", which reintroduces selection bias.

> [!INTERVIEW]
> If asked "how would you measure the impact of X?", first ask if you can randomise. If yes: A/B test, plus uplift modelling for targeting. If not: DiD or synthetic control with a parallel-trends check, or propensity methods with a list of possible unobserved confounders and a sensitivity analysis.

> [!REMEMBER]
> - Target by uplift (CATE), not by response probability; the four segments are sure things, persuadables, lost causes, sleeping dogs.
> - DiD = treated change − control change; it assumes parallel trends.
> - Propensity methods only handle observed confounders; randomisation handles all.

### Check yourself
- Why can a high-accuracy purchase model make a bad coupon targeter? :: It finds users likely to buy anyway (sure things) rather than users whose purchase is caused by the coupon (persuadables).
- Compute DiD: treated 50 → 70, control 40 → 52. :: (70 − 50) − (52 − 40) = 20 − 12 = 8.
- What is the T-learner? :: Fit separate outcome models on treated and control data; predicted uplift is their difference.
- What assumption does DiD rely on and how do you check it? :: Parallel trends; check that the groups moved in parallel over several pre-treatment periods.
- When would you use synthetic control? :: When one unit (a city or country) is treated and no single control matches it, so you build a weighted combination of untreated units.

### Flashcards
- ATE vs CATE :: ATE = average effect over everyone; CATE = average effect for units with features x.
- Uplift model :: Predicts the treatment effect per user (CATE) to target persuadables.
- Sleeping dogs :: Users who would buy without treatment but not with it; treatment hurts them.
- Difference-in-differences :: (Treated post − pre) − (control post − pre), assuming parallel trends.
- Synthetic control :: Weighted combination of untreated units matching the treated unit's pre-period path.
- Inverse propensity weighting :: Weight treated by 1/e(x) and control by 1/(1 − e(x)) to balance observed confounders.
- Qini curve :: Cumulative incremental gain when targeting users in order of predicted uplift.
