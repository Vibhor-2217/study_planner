# Map of the system design track
<!-- mins: 6 | tags: system-design, overview -->

> [!TLDR]
> System design is choosing positions on a handful of trade-off axes (consistency vs availability, latency vs throughput, read cost vs write cost) and justifying each with a requirement or a number. About 25 building blocks recur everywhere; learn their trade-offs once and every case study becomes a recombination.

> [!DEF] System design
> The work of deciding which components a software system is built from (servers, databases, caches, queues), how they connect, and how data flows between them, so that it meets its targets for scale, speed, reliability and cost.
> *Example:* deciding that a photo app stores images in object storage, metadata in a sharded database, and serves popular images through a CDN.

> [!DEF] Trade-off
> A design choice where improving one property necessarily makes another one worse, so the right option depends on which property the requirements value more.
> *Example:* caching makes reads faster but means some reads return slightly stale data.

> [!DEF] Latency
> The time one operation takes from the moment it is requested until the response arrives, usually measured in milliseconds.
> *Example:* a page that takes 180 ms to load has 180 ms latency.

> [!DEF] Throughput
> The amount of work a system completes per unit of time, such as requests per second or megabytes per second. It is distinct from latency: batching can raise throughput while making each individual request wait longer.

System design interviews test whether you can turn a vague product idea ("design Instagram") into a working architecture and defend every choice. There is no single right answer. There are only trade-offs you either understand or don't.

This track is built so that you learn the trade-offs once and then reuse them everywhere. Almost every design is assembled from the same 25 or so building blocks. Case studies are just those blocks combined under different constraints.

> [!ANALOGY]
> Building blocks are like LEGO bricks. A castle and a spaceship use the same bricks; what differs is the constraints (size, weight, budget). Instagram and WhatsApp both use load balancers, caches, queues and sharded stores, just arranged for different read/write shapes.

## How the track is organised

```diagram
{"type":"mindmap","center":"System design","width":560,"branches":[
 {"label":"Foundations","items":["Interview framework","Estimation","Scaling basics"]},
 {"label":"Building blocks","items":["LB, caches, CDNs","Databases, indexes","Queues, async workers","APIs, rate limits, IDs","Blob storage, search"],"hl":true},
 {"label":"Distributed hard parts","items":["Replication, sharding","Consistent hashing","CAP / PACELC / quorums","Distributed transactions","Consensus, locks"]},
 {"label":"Operating it","items":["Microservices","Resilience","Observability","Security"]},
 {"label":"Specialised","items":["Geospatial","Real-time fan-out","Probabilistic structures","Batch vs stream"]},
 {"label":"Case studies (next track)","items":["URL shortener, feed","Chat, video","Ride hailing, payments","LLM apps"]}],
 "caption":"Building blocks appear in nearly every case study; master them before the hard parts."}
```

## How to study each lesson

Each lesson follows the same order: the problem that forced the idea to exist, an intuition, the precise mechanism, a worked example, and pitfalls. Read the problem section carefully. If you know why something exists, you can rederive the rest under pressure.

When you read about a technique, always ask three questions:

| Question | Why it matters |
|---|---|
| What does it make cheaper or faster? | That is the reason to use it |
| What does it make worse? | That is the trade-off the interviewer probes |
| When would I NOT use it? | Shows judgement, the main senior signal |

## The core tensions you will see repeatedly

Most design decisions are a position on one of a handful of axes:

| Axis | One end | Other end |
|---|---|---|
| Consistency vs availability | Every read sees latest write | Always answer, maybe stale |
| Latency vs throughput | Respond to each request fast | Batch work to do more per second |
| Read cost vs write cost | Precompute on write (fan-out, denormalise) | Compute on read (joins, fan-in) |
| Simplicity vs scalability | One box, one DB | Shards, queues, many services |
| Cost vs headroom | Run hot, cheap | Overprovision, survive spikes |
| Sync vs async | Caller waits, simple errors | Decoupled, but eventual and harder to debug |

> [!KEY]
> If you can name which axis a question is really about, you are halfway to a good answer.

```diagram
{"type":"compare","title":"Two ends of the most common axes","cols":[
 {"title":"Do work early (on write)","points":["Precompute timelines, denormalise","Cache aggressively","Async pipelines, eventual consistency","Reads cheap and fast"],"verdict":"Pay at write time"},
 {"title":"Do work late (on read)","points":["Join and aggregate per request","Always-fresh results","Synchronous, simple to reason about","Writes cheap, reads costly"],"verdict":"Pay at read time","hl":true}],
 "caption":"Most read-heavy products (feeds, catalogues) push work to the write side; most write-heavy ones (logging, metrics) push it to the read side."}
```

## What "good" looks like in an interview

> [!INTERVIEW]
> A good candidate drives the conversation. They clarify scope, put numbers on the problem, draw a simple design that works, then improve it where the numbers say it will break. They say "this costs X, I accept it because Y."

> [!PITFALL]
> A weak candidate draws a big diagram of every technology they know (Kafka, Redis, Cassandra, Kubernetes) without saying why each box exists. Every box you draw must be justified by a requirement or a number.

## Suggested order

Do the foundations first (framework, estimation, scaling). Then caching, databases, replication, sharding, and queues, because these appear in nearly every case study. After that, do one case study per two or three fundamentals lessons so concepts get applied quickly.

> [!DEEP] The four laws underneath almost every design
> - **Little's law**: \( L = \lambda W \). Items in a system = arrival rate × time each spends there. 1,000 req/s at 200 ms each means 200 requests in flight, so you need ~200 concurrent workers or connections. It holds for any stable system regardless of distribution.
> - **Utilisation and queueing**: for a simple single-server queue (M/M/1) the mean time in system is \( W = \frac{S}{1-\rho} \), with \( S \) the service time and \( \rho \) utilisation. At 50% busy, latency is 2× service time; at 90%, 10×; at 99%, 100×. This is why capacity plans target 60–70% peak utilisation.
> - **Amdahl's law**: if a fraction \( s \) of work is serial, speed-up with \( N \) machines is at most \( \frac{1}{s + (1-s)/N} \). A single global lock or single primary database caps the whole system.
> - **Universal Scalability Law** (Neil Gunther): adds a coherence term, so throughput can actually *fall* as you add nodes that must coordinate (cache invalidations, distributed locks, cross-shard transactions).
> - **Tail at scale** (Dean and Barroso, 2013): if a request fans out to 100 servers each with a 1% chance of being slow, \( 1 - 0.99^{100} \approx 63\% \) of requests hit at least one slow server. p99 of a component becomes the median of the system.

> [!REMEMBER]
> - Every design decision is a position on a trade-off axis; name the axis out loud.
> - Every box must be justified by a requirement or a number.
> - Ask of every technique: what gets cheaper, what gets worse, when would I not use it.

### Check yourself
- What three questions should you ask about every technique? :: What does it make cheaper/faster, what does it make worse, and when would I not use it.
- Name four recurring trade-off axes in system design. :: Consistency vs availability, latency vs throughput, read cost vs write cost, sync vs async (also simplicity vs scalability, cost vs headroom).
- What is the most common mistake weak candidates make? :: Drawing many technologies without justifying each box by a requirement or a number.

### Flashcards
- Precompute on write vs compute on read :: The read-cost vs write-cost axis; e.g. fan-out on write makes reads cheap but writes expensive.
- Every box in a design diagram must be justified by :: A functional requirement, a non-functional requirement, or an estimated number.
- Strongest judgement signal in design interviews :: Saying when you would NOT use a technique and what you give up by choosing it.

# The system design interview and a 45-minute framework
<!-- mins: 9 | tags: system-design, interview, framework -->

> [!TLDR]
> A design interview is graded on process as much as on the final picture. Use a fixed seven-step framework (requirements, estimates, API, data model, high-level design, deep dives, bottlenecks) with a time budget, so you always reach the hard part and always justify choices with numbers.

> [!DEF] Functional requirement
> A statement of a behaviour the system must provide to its users, i.e. what it does.
> *Example:* "a user can follow another user" or "a user sees a home timeline of followed accounts' posts".

> [!DEF] Non-functional requirement (NFR)
> A target for how well the system must work rather than what it does: its scale, latency, availability, consistency, durability, security or cost.
> *Example:* "the timeline loads in under 200 ms for 99% of requests, for 100 million daily users".

> [!DEF] Availability
> The fraction of time (or of requests) for which a system responds correctly, often written as a number of "nines".
> *Example:* 99.9% ("three nines") allows about 8.8 hours of downtime per year.

> [!DEF] Durability
> The guarantee that data a system has acknowledged as saved will not be lost, even if machines, disks or whole data centres fail. It differs from availability: data can be temporarily unreachable yet still safe.

## Why you need a framework

A design interview is 45 to 60 minutes of open-ended conversation. Without structure, candidates either freeze or jump straight to drawing databases and run out of time before addressing the hard part. Interviewers grade the process as much as the result.

A framework is a checklist that guarantees you cover what the rubric looks for: requirements, scale, interfaces, data, architecture, and trade-offs.

> [!ANALOGY]
> A framework is a pilot's pre-flight checklist. Pilots are experts, yet they still use it, because under pressure experts skip obvious steps. The checklist frees your head for the genuinely hard part.

## The framework with time budget

```diagram
{"type":"stack","title":"45 minutes, top to bottom","layers":[
 {"label":"1. Requirements","sub":"5 min","tag":"scope"},
 {"label":"2. Capacity estimates","sub":"3-5 min"},
 {"label":"3. API","sub":"3-5 min"},
 {"label":"4. Data model","sub":"3-5 min"},
 {"label":"5. High-level design","sub":"8-10 min"},
 {"label":"6. Deep dives","sub":"10-15 min","hl":true,"h":46},
 {"label":"7. Bottlenecks and trade-offs","sub":"3-5 min","tag":"wrap"}],
 "side":[{"label":"Frame the problem","from":0,"to":3},{"label":"Solve and defend","from":4,"to":6}],
 "caption":"The deep dives get the biggest slice; everything above exists to make them well-founded."}
```

| Step | Minutes | Output |
|---|---|---|
| 1. Requirements | 5 | Functional list (3-5 core features), non-functional list (scale, latency, availability, consistency) |
| 2. Capacity estimates | 3-5 | QPS (avg and peak), storage per year, bandwidth, read:write ratio |
| 3. API | 3-5 | 3-6 endpoints with key params and responses |
| 4. Data model | 3-5 | Entities, keys, access patterns, choice of store |
| 5. High-level design | 8-10 | Boxes and arrows that satisfy every functional requirement |
| 6. Deep dives | 10-15 | 2-3 hardest problems solved properly |
| 7. Bottlenecks and trade-offs | 3-5 | Failure modes, scaling limits, what you would change |

## Step 1: requirements

Functional requirements are what the system does: "users can post a tweet", "users see a home timeline". Pick the 3 to 5 that matter and say explicitly what is out of scope ("no ads, no search").

> [!DEF] Percentile latency (p99)
> A way of describing response times by the value that a given share of requests stays under: p99 is the latency that 99% of requests beat, so only the slowest 1% take longer. p50 is the median.
> *Example:* "p99 = 200 ms" means 1 request in 100 takes more than 200 ms.

Non-functional requirements are how well it does it. Ask about:

- Scale: daily active users (DAU), data size, growth.
- Latency: e.g. timeline loads in under 200 ms at p99.
- Availability: 99.9% (8.8 hours down per year) vs 99.99% (53 minutes per year).
- Consistency: is stale data acceptable? For a like count, yes. For a bank balance, no.
- Durability: can we ever lose data?

> [!KEY]
> The non-functional requirements decide the architecture. A system with 1,000 users needs one server; with 100 million it needs sharding. Always get numbers.

```diagram
{"type":"bars","title":"Allowed downtime per year","unit":"min","log":true,"items":[
 {"label":"99% (two nines)","value":5256,"note":"≈ 3.65 days"},
 {"label":"99.9%","value":526,"note":"≈ 8.8 h"},
 {"label":"99.99%","value":52.6,"note":"≈ 53 min","hl":true},
 {"label":"99.999%","value":5.26,"note":"≈ 5 min"}],
 "caption":"Each extra nine cuts allowed downtime by 10x and usually multiplies cost and operational effort."}
```

## Step 2: estimates

Turn DAU into QPS, bytes, and bandwidth (the next lesson covers how). The goal is to find which resource is the bottleneck, not to be exact. Say the conclusion out loud: "about 100K reads/sec, so a single DB won't serve this; we need caching and replicas."

## Step 3: API

Write signatures, not prose:

```text
POST /v1/tweets            {text, media_ids}        -> {tweet_id}
GET  /v1/timeline?cursor=  -> {tweets[], next_cursor}
POST /v1/users/{id}/follow -> 204
```

This forces precision about what data flows where and exposes pagination, idempotency, and auth early.

## Step 4: data model

List entities and, more importantly, access patterns: "fetch the 20 most recent tweets of user X" tells you the key is (user_id, created_at). Then pick the store that serves those patterns. Choose based on access pattern and scale, not fashion.

## Step 5: high-level design

Draw the simplest design that works end to end:

```diagram
{"type":"flow","title":"A typical first high-level design","gap":[170,92],"nodes":[
 {"id":"c","label":"Client","kind":"actor","col":0,"row":0},
 {"id":"lb","label":"Load balancer","col":1,"row":0},
 {"id":"api","label":"API servers","sub":"stateless","col":2,"row":0,"hl":true},
 {"id":"cache","label":"Cache","kind":"cache","col":2,"row":1},
 {"id":"db","label":"Database","kind":"store","col":2,"row":2},
 {"id":"q","label":"Queue","kind":"queue","col":1,"row":1},
 {"id":"w","label":"Workers","col":0,"row":1},
 {"id":"obj","label":"Object storage","kind":"store","col":0,"row":2}],
 "edges":[{"from":"c","to":"lb"},{"from":"lb","to":"api"},{"from":"api","to":"cache","label":"read"},
 {"from":"cache","to":"db","label":"miss","style":"dashed"},{"from":"api","to":"q","label":"enqueue","style":"dashed"},
 {"from":"q","to":"w","style":"dashed"},{"from":"w","to":"obj"}],
 "groups":[{"label":"Async path","nodes":["q","w","obj"]}],
 "caption":"Synchronous path along the top and right; slow work goes through the queue (dashed = async)."}
```

> [!KEY]
> Walk one request through it ("user posts a tweet: LB routes to API server, which writes to DB, enqueues fan-out job..."). Walking a request catches missing boxes.

## Step 6: deep dives

Pick the 2 or 3 problems that are actually hard for this system. For a news feed, that is fan-out and celebrities. For chat, it is connection management and delivery guarantees. Often the interviewer will steer you; follow them.

> [!KEY]
> For each deep dive: state the problem, give 2 options, compare them, pick one and say why.

## Step 7: bottlenecks and trade-offs

> [!DEF] Single point of failure (SPOF)
> A component with no redundant backup, so that if it fails, the whole system (or a whole feature) stops working.
> *Example:* one database server with no replica behind a fleet of ten app servers.

Look for single points of failure, hot shards, and the component that breaks first at 10x scale. Mention monitoring and what alert you would add. End with "if I had more time I would..."

## What SDE-1/2 vs senior candidates must show

| Level | Expected |
|---|---|
| SDE-1 | Clean requirements, a working high-level design, knows basic blocks (LB, cache, DB, queue), can reason about one deep dive with guidance |
| SDE-2 | Drives the whole framework, reasonable estimates, picks data stores with justification, handles 2 deep dives with trade-offs, identifies bottlenecks |
| Senior+ | Proactively finds the hardest problems, quantifies trade-offs, discusses failure modes, operations, cost, evolution over time, multi-region |

At SDE-1/2 level, interviewers mostly check that you are structured, that your design works, and that you can explain why. Depth on every topic is not expected; honest reasoning is.

## Pitfalls

> [!PITFALL]
> - Spending 15 minutes on requirements. Keep it tight.
> - Skipping numbers, then being unable to justify sharding or caching.
> - Over-engineering at step 5. Start simple, then evolve.
> - Monologuing. Check in: "Does this level of detail work, or should I go deeper on storage?"

> [!INTERVIEW]
> Interviewers often interrupt with "what happens if this server dies?" or "what if traffic is 10x?". Treat these as invitations to deep dive, not attacks. Answer with the failure mode, the mitigation, and its cost.

> [!DEEP] Composing availability: series, parallel, and error budgets
> Components a request must pass through are in **series**: overall availability is the product, \( A = \prod_i A_i \). Three dependencies at 99.9% each give \( 0.999^3 \approx 99.7\% \), about 26 hours of downtime a year. Adding a hard dependency can only lower availability.
>
> Redundant replicas are in **parallel**: the system is down only if all are down, \( A = 1 - \prod_i (1 - A_i) \). Two independent 99% replicas give 99.99%. The catch is the word *independent*: replicas sharing a rack, a region, a config push or a bug fail together, so real gains are far smaller.
>
> Google SRE practice turns the target into an **error budget**: a 99.9% SLO allows 0.1% failed requests (about 43 minutes a month). While budget remains, ship fast; when it is spent, freeze risky launches. In an interview, saying "99.99% means we need multi-AZ with automatic failover, because a manual failover alone eats the yearly budget" shows senior judgement.

> [!REMEMBER]
> - Seven steps: requirements, estimates, API, data model, high-level design, deep dives, bottlenecks.
> - Non-functional requirements (scale, latency, availability, consistency) choose the architecture.
> - Deep dive = problem, two options, trade-offs, decision with a reason.

### Check yourself
- List the seven steps of the framework in order. :: Requirements, capacity estimates, API, data model, high-level design, deep dives, bottlenecks/trade-offs.
- Why are non-functional requirements more important to the architecture than functional ones? :: Scale, latency, availability, and consistency targets determine whether you need caching, sharding, replication, or async processing.
- How much downtime per year does 99.99% availability allow? :: About 52.6 minutes per year.
- What should each deep dive contain? :: Problem statement, at least two options, comparison of trade-offs, a choice with justification.

### Flashcards
- 99.9% availability downtime per year :: About 8.8 hours (43.8 minutes per month).
- 99.99% availability downtime per year :: About 52.6 minutes.
- Why walk a single request through your diagram? :: It exposes missing components and incorrect data flow before the interviewer does.
- Data model step should start from :: Access patterns (which queries, by which key, how often), then choose the store.
- SDE-2 vs SDE-1 design expectation :: SDE-2 drives the whole framework unprompted, justifies store choices, and handles two deep dives with trade-offs.
- How to end a design interview :: Name bottlenecks, failure modes, monitoring, and what you would improve with more time.

# Back-of-the-envelope estimation
<!-- mins: 10 | tags: system-design, estimation, latency -->

> [!TLDR]
> Back-of-the-envelope estimation converts users into QPS, storage, bandwidth and cache size, so you can see which resource breaks first. Order of magnitude is enough; the output that matters is the design consequence ("150K reads/sec, so we need a cache and a CDN").

> [!DEF] Back-of-the-envelope estimation
> Quick, deliberately rough arithmetic that turns assumptions about users and usage into load figures (requests per second, storage, bandwidth, memory), accurate only to within a factor of a few, to find which resource will become the bottleneck.

> [!DEF] Queries per second (QPS)
> The number of requests a system or component receives each second; the standard unit of load. Usually quoted as an average and as a peak.
> *Example:* 1 million requests spread over a day is about 12 QPS on average.

> [!DEF] Daily active users (DAU)
> The number of distinct users who use a product at least once on a given day; the usual starting input for capacity estimates.

## Why estimate

Estimates tell you which part of the system will break. 50 QPS fits on a laptop; 500,000 QPS needs a fleet and caching. Without numbers, you cannot justify any scaling decision. Interviewers want order-of-magnitude reasoning, not precise arithmetic.

> [!ANALOGY]
> Estimation is a structural engineer checking load before drawing a bridge. They do not need the weight to the gram, only whether it is a footbridge or a motorway bridge.

## Latency numbers every programmer should know

These are approximate (originally popularised by Jeff Dean; modern hardware is faster in places) but the ratios are what matter.

| Operation | Approx time |
|---|---|
| L1 cache reference | 0.5 ns |
| Branch mispredict | 5 ns |
| L2 cache reference | 7 ns |
| Mutex lock/unlock | 25 ns |
| Main memory reference | 100 ns |
| Compress 1 KB (fast codec) | 2-3 us |
| Send 1 KB over 1 Gbps network | 10 us |
| Random 4 KB read from SSD | ~100 us |
| Read 1 MB sequentially from memory | ~250 us |
| Round trip within a datacenter | ~500 us |
| Read 1 MB sequentially from SSD | ~1 ms |
| HDD disk seek | ~10 ms |
| Read 1 MB sequentially from HDD | ~20 ms |
| Round trip US to Europe and back | ~150 ms |

```diagram
{"type":"bars","title":"Latency numbers (log scale)","unit":"ns","log":true,"items":[
 {"label":"L1 cache","value":0.5},{"label":"Main memory","value":100},
 {"label":"SSD random 4 KB","value":100000},{"label":"Same-DC round trip","value":500000,"hl":true},
 {"label":"SSD 1 MB sequential","value":1000000},{"label":"HDD seek","value":10000000},
 {"label":"US-Europe round trip","value":150000000}],
 "caption":"Each step down the list is roughly 10x to 1000x slower; designs are shaped by avoiding the bottom rows."}
```

> [!KEY] Lessons from the table
> - Memory is about 1,000x faster than SSD random reads and 100,000x faster than disk seeks. This is why caches exist.
> - A network hop inside a datacenter (~0.5 ms) is cheap compared with a cross-continent round trip (~150 ms). This is why CDNs and multi-region deployments exist.
> - Sequential reads are far faster than random reads, especially on HDD. This is why logs, LSM trees, and Kafka append sequentially.
> - A request that makes 10 sequential DB calls at 1 ms each already costs 10 ms. Fan-out and round trips add up.

## Powers of two and units

| Power | Exact | Approx | Unit |
|---|---|---|---|
| 2^10 | 1,024 | 1 thousand | KB |
| 2^20 | 1,048,576 | 1 million | MB |
| 2^30 | | 1 billion | GB |
| 2^40 | | 1 trillion | TB |
| 2^50 | | 1 quadrillion | PB |

Useful sizes: a char is 1 byte (ASCII) and up to 4 bytes in UTF-8, an int64 or timestamp is 8 bytes, a UUID is 16 bytes, a typical DB row of metadata is 100 bytes to 1 KB, a compressed photo is 200 KB to 2 MB, a minute of 1080p video is roughly 50-100 MB at upload quality.

## Time conversions

- Seconds per day: 86,400. Round to 10^5 for mental math.
- 1 million requests per day is about 12 per second.
- 1 billion requests per day is about 12,000 per second.
- Peak is typically 2x to 10x average. Use 2x-3x unless told the traffic is spiky (ticket sales, sports events).

## The estimation recipe

1. Users: DAU and actions per user per day.
2. QPS = DAU x actions / 86,400. Compute reads and writes separately. Multiply for peak.
3. Storage = writes per day x bytes per write x retention days x replication factor.
4. Bandwidth = QPS x bytes per request (ingress for writes, egress for reads).
5. Memory for cache = fraction of daily read data that is hot (often 20%, the 80/20 rule).
6. Conclusion: which resource is the bottleneck, and what does that imply?

In symbols, with \( N \) daily active users each doing \( a \) actions a day:

$$
\text{QPS}_{\text{avg}} = \frac{N \cdot a}{86{,}400} \approx \frac{N \cdot a}{10^5}, \qquad \text{QPS}_{\text{peak}} = k \cdot \text{QPS}_{\text{avg}}
$$

Here \( k \) is the peak factor (2 to 3 for normal products, 10 or more for spiky events) and 86,400 is the number of seconds in a day.

> [!KEY]
> An estimate is only finished when it ends in a design consequence. "5 TB/day" is a number; "5 TB/day, so photos go to object storage and metadata to a sharded DB" is an answer.

## Worked example: a photo-sharing app

Assume 100 million DAU. Each user uploads 0.1 photos/day and views 50 photos/day. Average photo 500 KB, metadata 1 KB.

```diagram
{"type":"matrix","title":"Photo app: estimate sheet","rows":["Writes","Reads","Photos","Metadata","Egress","Hot cache"],"cols":["Average","Peak / total","So..."],
 "values":[["100 /s","~300 /s","1 primary OK"],["50K /s","~150K /s","Cache + replicas"],["5 TB/day","~1.8 PB/yr","Object store"],["10 GB/day","~3.6 TB/yr","Sharded DB"],["25 GB/s","200 Gbps","CDN"],["1 TB","20 × 64 GB","Cache cluster"]],
 "hl":[[4,2]],"caption":"Read:write is 500:1, so the design is dominated by the read and egress rows."}
```

Writes: 100M x 0.1 = 10M uploads/day. 10M / 10^5 = about 100 uploads/sec average, about 300/sec peak.

> [!DEF] Read:write ratio
> The number of read requests a system serves for every write it accepts. A high ratio (a "read-heavy" system) points to caching and replicas; a low one points to write-optimised storage.
> *Example:* 50,000 views/sec against 100 uploads/sec is a 500:1 ratio.

Reads: 100M x 50 = 5B views/day, about 50,000 views/sec average, about 150,000/sec peak. Read:write is 500:1, so this is a read-heavy system. Caching and CDNs are mandatory.

Storage per day: 10M x 500 KB = 5 TB of photos. Per year: about 1.8 PB, times 3 replicas about 5.5 PB (object stores like S3 handle replication internally, often with erasure coding at lower overhead). Metadata: 10M x 1 KB = 10 GB/day, 3.6 TB/year. Metadata fits in a sharded database; photos must go to object storage.

Egress bandwidth: 50,000 views/sec x 500 KB = 25 GB/s = 200 Gbps average. No single server can do that, so photos must be served from a CDN.

Cache: if 20% of daily viewed metadata is hot: 5B x 1 KB x 0.2 = 1 TB. That is a cluster of caches (for example 20 nodes with 64 GB each), not one box.

## Server capacity rules of thumb

| Component | Rough capacity per node |
|---|---|
| Stateless web/API server | 1K-10K simple requests/sec (depends on work per request) |
| Relational DB (well indexed, single primary) | 5K-20K simple queries/sec; writes lower |
| Redis / Memcached | 100K+ ops/sec |
| Kafka broker | hundreds of MB/s throughput |

Treat these as starting points to say "we need about 20 API servers", not as facts to defend.

## Pitfalls

> [!PITFALL]
> - False precision: writing 11,574.07 QPS. Say "about 12K".
> - Forgetting peak, replication, or indexes in storage.
> - Doing arithmetic silently. Narrate, and round aggressively.
> - Estimating things that don't influence the design. If storage is clearly tiny, say so and move on.

> [!INTERVIEW]
> Interviewers ask "how many servers do we need?" or "will it fit in memory?". Always end the estimate with a design consequence: "150K reads/sec at peak, so we need a cache in front of the DB and a CDN for images."

> [!DEEP] Sizing with Little's law, utilisation, and modern hardware
> **Concurrency from Little's law.** In-flight work \( L = \lambda W \): 150K reads/s that each hold a DB connection for 2 ms need \( 150{,}000 \times 0.002 = 300 \) connections busy at once. That is why connection pools and proxies (PgBouncer) appear at scale.
>
> **Headroom from queueing.** Latency explodes as utilisation \( \rho \to 1 \) (for an M/M/1 queue, waiting grows as \( \rho / (1-\rho) \)). So size fleets for 50–70% utilisation at peak: if one API node does 5K req/s, 150K peak needs \( 150{,}000 / (5{,}000 \times 0.6) = 50 \) nodes, plus N+1 or N+2 for failures and deploys.
>
> **Modern numbers.** NVMe SSDs do 10–100 µs random reads and millions of IOPS per drive; datacenter NICs are 25–100 Gbps; a single server can hold 1–4 TB of RAM. Many "needs a cluster" conclusions from 2010-era numbers now fit on one big machine, which is a legitimate (and often cheaper) answer if you also cover failover.
>
> **Percentiles, not averages.** Capacity is about averages; user experience is about p99. A service with 10 ms mean and 300 ms p99 will feel slow to the 1% of requests that matter most, and fan-out makes those tails common.

> [!REMEMBER]
> - \( 10^6 \)/day ≈ 12/s; \( 10^9 \)/day ≈ 12K/s; peak = 2–3x average.
> - Memory ~100 ns, same-DC round trip ~0.5 ms, cross-continent ~150 ms.
> - Storage = writes/day × size × retention × replication; always finish with a consequence.

### Check yourself
- Convert 1 billion requests per day into average QPS. :: 10^9 / ~10^5 seconds = about 10,000-12,000 QPS.
- How much faster is main memory than a random SSD read, roughly? :: About 1,000x (100 ns vs ~100 us).
- What is the storage formula? :: Writes per day x bytes per write x retention days x replication factor (plus index overhead).
- In the photo example, why must images be served from a CDN? :: Egress is about 25 GB/s (200 Gbps), far beyond any single server or region link.
- Typical peak-to-average ratio to assume? :: 2x-3x for normal products; up to 10x or more for spiky events.

### Flashcards
- Seconds in a day (rounded) :: 86,400, round to 10^5.
- 1 million requests/day in QPS :: About 12 QPS.
- Main memory reference :: About 100 ns.
- Round trip within a datacenter :: About 0.5 ms.
- Cross-continent round trip :: About 150 ms.
- Random 4 KB SSD read :: About 100 us (0.1 ms).
- HDD seek :: About 10 ms.
- 2^30 and 2^40 :: About 1 billion (GB) and 1 trillion (TB).

# Client-server, scaling, and stateless services
<!-- mins: 8 | tags: system-design, scaling, stateless -->

> [!TLDR]
> Start with one server, then scale up (bigger box) or out (more boxes behind a load balancer). Scaling out the app tier is easy only if servers are stateless: session and files live in shared stores, so any instance can serve any request and can die without losing anything.

> [!DEF] Client-server model
> An architecture in which clients (browsers, mobile apps, other services) send requests over a network to a server, which does the work, holds the shared data, and sends back responses.

> [!DEF] Vertical scaling (scale up)
> Increasing capacity by moving to a more powerful single machine (more CPU cores, RAM, faster disks) without changing how many machines there are.

> [!DEF] Horizontal scaling (scale out)
> Increasing capacity by adding more machines that share the load, usually behind a load balancer, so the total capacity grows with the number of machines.

> [!DEF] Stateless service
> A service whose instances keep no client-specific data in their own memory or disk between requests, so any instance can handle any request and can be replaced without losing anything.
> *Example:* an API server that reads the user's session from Redis on every request instead of keeping it in a local hash map.

## The starting point

> [!DEF] Domain Name System (DNS)
> The internet's distributed directory service that translates human-readable domain names into the IP addresses of the machines that serve them.
> *Example:* a browser asks DNS for `shop.example.com` and gets back an address such as `203.0.113.7`.

Every web system begins as one server running the application and the database. Clients (browsers, mobile apps) send HTTP requests; DNS turns the domain into the server's IP. This is fine for thousands of users and is what you should draw first.

```diagram
{"type":"flow","title":"Day one: everything on one box","gap":[180,90],"nodes":[
 {"id":"c","label":"Client","kind":"actor","col":0,"row":0},
 {"id":"dns","label":"DNS","kind":"external","sub":"name → IP","col":1,"row":0},
 {"id":"s","label":"App + DB","sub":"one server","col":1,"row":1,"hl":true}],
 "edges":[{"from":"c","to":"dns","label":"1. lookup"},{"from":"c","to":"s","label":"2. HTTP"}],
 "caption":"Simple and strongly consistent, but CPU, RAM and the machine itself are single points of failure."}
```

Problems appear as load grows: CPU saturates, memory fills, the DB and app fight for resources, and the single machine is a single point of failure (SPOF).

## Step one: separate the database

Moving the database to its own machine lets each tier scale independently and be tuned separately (DB needs RAM and fast disks; app needs CPU).

## Vertical scaling (scale up)

Buy a bigger machine: more CPU, RAM, faster disks.

| Pros | Cons |
|---|---|
| Zero code changes | Hard ceiling (largest instance available) |
| No distributed-systems complexity | Cost grows super-linearly at the top end |
| Strong consistency is trivial | Still a single point of failure |
| | Upgrades often need downtime |

> [!KEY]
> Vertical scaling is underrated. A single modern server with 64+ cores and 1+ TB RAM can handle a lot. Stack Overflow famously ran on a small number of powerful SQL Server machines for years. For databases, scaling up first is often the right call.

## Horizontal scaling (scale out)

Add more machines and spread load across them behind a load balancer.

| Pros | Cons |
|---|---|
| Near-unlimited capacity | Requires load balancing |
| Fault tolerance: one node dying is fine | State must be externalised |
| Commodity hardware, incremental cost | Distributed-systems problems (consistency, partial failure) |

```diagram
{"type":"compare","title":"Scale up vs scale out","cols":[
 {"title":"Vertical (up)","points":["Bigger CPU, RAM, disk","No code change","Hard ceiling, super-linear cost","Still one SPOF"],"verdict":"First move for databases"},
 {"title":"Horizontal (out)","points":["More machines behind an LB","Near-unlimited, fault tolerant","Needs stateless design","Partial failures, consistency"],"verdict":"Default for app tier","hl":true}]}
```

Horizontal scaling of the application tier is easy only if the servers are stateless.

## Stateless services

> [!KEY]
> A service is stateless if any instance can handle any request, because no instance keeps client-specific data in its memory or local disk between requests.

Bad (stateful): user session stored in server A's memory. If the load balancer sends the next request to server B, the user appears logged out. If server A dies, sessions are lost.

> [!DEF] JSON Web Token (JWT)
> A compact, signed token that carries claims about a user (such as user ID and expiry time); a server can verify the signature with a key and trust the claims without looking anything up in a database.

Good (stateless): session data stored in a shared store (Redis) or in a signed token (JWT) the client sends with every request.

> [!ANALOGY]
> A stateless server is a bank teller who looks up your account in the central system every time. Any teller can serve you, and if one goes home nothing is lost. A stateful server is a teller who keeps your balance in their head.

```diagram
{"type":"flow","title":"Stateless app tier","gap":[150,80],"nodes":[
 {"id":"c","label":"Client","kind":"actor","col":0,"row":1},
 {"id":"lb","label":"LB","col":0.85,"row":1},
 {"id":"a1","label":"App 1","col":1.75,"row":0},
 {"id":"a2","label":"App 2","col":1.75,"row":1,"hl":true},
 {"id":"a3","label":"App 3","col":1.75,"row":2},
 {"id":"r","label":"Redis","sub":"sessions","kind":"cache","col":2.65,"row":0.5},
 {"id":"db","label":"Database","kind":"store","col":2.65,"row":1.7}],
 "edges":[{"from":"c","to":"lb"},{"from":"lb","to":"a1"},{"from":"lb","to":"a2"},{"from":"lb","to":"a3"},
 {"from":"a1","to":"r"},{"from":"a2","to":"r"},{"from":"a2","to":"db"},{"from":"a3","to":"db"}],
 "groups":[{"label":"Disposable","nodes":["a1","a2","a3"]},{"label":"State","nodes":["r","db"]}],
 "caption":"App instances hold nothing; state lives in Redis and the database, so any instance can serve any request."}
```

Benefits of statelessness:

- Autoscaling: add or remove instances freely (Kubernetes, AWS Auto Scaling).
- Fault tolerance: a dead instance loses nothing.
- Simple deployments: rolling restarts without draining sessions.
- Any load-balancing algorithm works; no sticky sessions needed.

> [!KEY]
> The state does not disappear; it moves to systems built to manage it (databases, caches, object stores). Those become the hard part to scale, which is what most of this track is about.

## The classic scaling progression

```diagram
{"type":"stack","title":"The classic scaling progression (read bottom-up)","layers":[
 {"label":"9. Multiple regions","tag":"global"},
 {"label":"8. Shard the database","hl":true},
 {"label":"7. Queue + async workers"},
 {"label":"6. CDN for static assets"},
 {"label":"5. DB read replicas"},
 {"label":"4. Cache (Redis) in front of DB"},
 {"label":"3. LB + stateless app servers"},
 {"label":"2. Separate DB server"},
 {"label":"1. Single server","tag":"start"}],
 "side":[{"label":"Scale the data","from":0,"to":1},{"label":"Offload reads and work","from":2,"to":5},{"label":"Scale the app","from":6,"to":8}],
 "caption":"Each step is added only when a measured bottleneck demands it; sharding comes late because it is the most expensive."}
```

Each step is triggered by a measured bottleneck, not done up front. In interviews, describe this progression to show you know why each piece arrives.

## Worked example

An API server handles 2,000 req/s at 70% CPU. Expected peak is 30,000 req/s. With stateless servers: 30,000 / 2,000 = 15 servers at the same utilisation; add N+2 redundancy for failures and deploys, so about 17. With stateful sessions you would also need sticky routing and would lose users whenever a node dies.

## Pitfalls

> [!PITFALL]
> - Storing uploaded files on the app server's local disk. They vanish when that instance is replaced. Use object storage.
> - In-memory caches per instance cause inconsistency between instances. Fine for immutable data, risky for mutable data.
> - Assuming horizontal is always better. For a write-heavy relational DB, vertical scaling plus replicas often beats premature sharding.

> [!INTERVIEW]
> Draw the single server first, then evolve it step by step, naming the bottleneck that triggers each step ("CPU is at 80% at 2K req/s, so I add a load balancer and stateless app servers"). That narrative is worth more than a big final diagram.

> [!DEEP] Statelessness is a spectrum, and cells are the next step
> - **Sessions: store vs token.** A Redis session store gives instant revocation but adds a network hop and a dependency on every request. A JWT removes the lookup but cannot be revoked before expiry; production systems pair short-lived access tokens (5–15 min) with revocable refresh tokens, or keep a small deny-list.
> - **Soft state is fine.** Instances may keep caches, connection pools and JIT-warmed code. The rule is that losing them must cost only performance, never correctness. Cold-start after a deploy is the visible price, so roll deployments gradually.
> - **Shared state is a scaling ceiling.** Making the app tier stateless pushes all coordination into the database. That is why the DB is almost always the first real bottleneck.
> - **Cell-based architecture.** Large services (AWS, Slack) split users into independent *cells*, each a full copy of the stack serving a slice of customers. A bad deploy or poison request takes out one cell, not everyone. This bounds the *blast radius*, which horizontal scaling alone does not.

> [!REMEMBER]
> - Scale up first when it is enough; scale out when you need capacity or fault tolerance.
> - Stateless = any instance can serve any request; state lives in Redis, DBs, object storage.
> - Add each scaling step only when a measured bottleneck demands it.

### Check yourself
- What makes a service stateless? :: No client-specific data is kept in instance memory/disk between requests; any instance can serve any request.
- Where does session state go in a stateless design? :: In a shared store like Redis or in a signed client token (JWT).
- Two drawbacks of vertical scaling? :: Hard upper limit on machine size and it remains a single point of failure (also super-linear cost).
- Why is horizontal scaling of the app tier easier than of the DB tier? :: App servers can be made stateless; the DB holds state that must be partitioned and kept consistent.

### Flashcards
- Vertical scaling :: Bigger machine; simple, but capped and still a single point of failure.
- Horizontal scaling :: More machines behind a load balancer; scalable and fault tolerant but needs stateless design and distributed coordination.
- Stateless service benefit :: Any instance can serve any request, enabling autoscaling, easy deploys, and failure tolerance.
- JWT for sessions :: Signed token carrying user claims; server verifies signature without a session lookup, but revocation is hard.
- Single point of failure (SPOF) :: Component whose failure takes down the whole system; remove via redundancy.
- Files on app server local disk :: Anti-pattern; use object storage so instances stay disposable.

# Load balancing
<!-- mins: 9 | tags: system-design, load-balancer, networking -->

> [!TLDR]
> A load balancer gives clients one stable address, spreads requests across healthy servers, and removes dead ones. Choose L4 (fast, connection-level) or L7 (HTTP-aware routing, TLS termination), pick an algorithm that matches request shape (least connections or power-of-two for variable work, consistent hashing for stateful backends), and make the LB itself redundant.

> [!DEF] Load balancer (LB)
> A network component that sits in front of a group of servers, gives clients one stable address, and forwards each incoming connection or request to one of the healthy servers so the work is spread out.

> [!DEF] Layer 4 load balancer (L4 LB)
> A load balancer that works at the transport layer (layer 4 of the OSI network model): it sees only IP addresses, ports and TCP/UDP connections, and forwards whole connections to backends without reading what is inside them.
> *Example:* AWS Network Load Balancer.

> [!DEF] Layer 7 load balancer (L7 LB)
> A load balancer that works at the application layer: it decodes each HTTP request and can route by path, host or header. It usually also performs TLS termination, meaning it decrypts HTTPS itself so backends receive plain requests.
> *Example:* NGINX sending `/api/*` to API servers and `/images/*` to an image service.

> [!DEF] Health check
> A periodic probe (or observation of real traffic) that a load balancer uses to decide whether a backend is able to serve requests; failing backends are taken out of rotation until they recover.
> *Example:* calling `GET /health` every 5 seconds and removing a server after 3 failures in a row.

## The problem

Once you have several stateless app servers, something must decide which server gets each request, stop sending traffic to dead servers, and present one stable address to clients. That is a load balancer (LB).

> [!ANALOGY]
> Intuition: a restaurant host seating guests across tables so no single waiter is overwhelmed, and skipping waiters who went home.

## Where load balancers sit

```diagram
{"type":"flow","title":"Edge and internal load balancers","gap":[170,84],"nodes":[
 {"id":"c","label":"Clients","kind":"actor","col":1,"row":0},
 {"id":"dns","label":"DNS","sub":"geo / several IPs","kind":"external","col":0,"row":0},
 {"id":"lb","label":"L4/L7 LB pair","sub":"active-passive or anycast","col":1,"row":1,"hl":true},
 {"id":"a1","label":"App 1","col":0,"row":2},
 {"id":"a2","label":"App 2","col":1,"row":2},
 {"id":"a3","label":"App 3","col":2,"row":2},
 {"id":"ilb","label":"Internal LB","col":1,"row":3},
 {"id":"b","label":"Service B","sub":"instances","col":2,"row":3}],
 "edges":[{"from":"c","to":"dns","label":"resolve","style":"dashed"},{"from":"c","to":"lb"},{"from":"lb","to":"a1"},{"from":"lb","to":"a2"},{"from":"lb","to":"a3"},
 {"from":"a1","to":"ilb"},{"from":"a2","to":"ilb"},{"from":"a3","to":"ilb"},{"from":"ilb","to":"b"}],
 "groups":[{"label":"Web tier","nodes":["a1","a2","a3"]}],
 "caption":"One LB at the edge (internet to web tier) and another between services; both must be redundant."}
```

LBs appear at the edge (internet to web tier) and internally (service to service). The LB itself must be redundant, typically a pair with a floating IP or a managed service (AWS ELB/ALB/NLB, Google Cloud Load Balancing) that is internally distributed.

## L4 vs L7

| | L4 (transport) | L7 (application) |
|---|---|---|
| Sees | IP, port, TCP/UDP | HTTP method, path, headers, cookies |
| Routing | By connection | By request (path, host, header) |
| Speed | Very fast, low CPU | Slower, parses HTTP, may terminate TLS |
| Features | Simple balancing | Path routing (/api vs /images), auth, rate limits, retries, compression, caching |
| Examples | AWS NLB, LVS, Maglev | AWS ALB, NGINX, HAProxy (both modes), Envoy |

> [!KEY]
> L7 LBs usually terminate TLS, which offloads crypto from app servers and lets them inspect requests. Use L4 for raw TCP protocols or extreme throughput; L7 for HTTP microservices.

## Balancing algorithms

| Algorithm | How | Good for | Weakness |
|---|---|---|---|
| Round robin | Next server in order | Identical servers, uniform requests | Ignores current load |
| Weighted round robin | Bigger servers get more turns | Mixed instance sizes | Static weights |
| Least connections | Server with fewest open connections | Long-lived or variable-duration requests | Needs connection tracking |
| Least response time | Lowest latency x connections | Heterogeneous backends | More state, noisy |
| IP hash | hash(client IP) mod N | Crude stickiness | Rebalances badly when N changes; NAT skews |
| Consistent hashing | hash(key) on a ring | Routing to caches/shards so the same key hits same node | Uneven without virtual nodes |
| Power of two random choices | Pick 2 random servers, use less loaded | Large fleets, distributed LBs | Slight imbalance |

> [!DEF] Power of two random choices
> A load-balancing rule that picks two backends at random and sends the request to whichever currently has less load; it balances almost as well as always picking the least-loaded server, without needing a global view of all servers.

Power of two choices is worth knowing: it gets close to least-connections quality without global state, which is why it is used in Envoy, NGINX, and many service meshes.

The stepper below sends four new requests to three servers. Server 3 is stuck serving slow report exports. Watch how round robin keeps feeding it while least connections routes around it.

```diagram
{"type":"array","title":"Round robin vs least connections (open connections per server)","rows":[
 {"label":"Round robin","cells":["S1: 1","S2: 1","S3: 4"],"indices":false},{"label":"Least conn","cells":["S1: 1","S2: 1","S3: 4"],"indices":false}],
 "steps":[
  {"rows":[{"label":"Round robin","cells":["S1: 1","S2: 1","S3: 4"],"indices":false},{"label":"Least conn","cells":["S1: 1","S2: 1","S3: 4"],"hl":[0,1],"indices":false}],"pointers":[{"row":0,"at":2,"label":"next"}],"note":"S3 holds four slow exports. Round robin's turn pointer happens to be on S3; least connections sees S1 and S2 are nearly idle."},
  {"rows":[{"label":"Round robin","cells":["S1: 1","S2: 1","S3: 5"],"bad":[2],"indices":false},{"label":"Least conn","cells":["S1: 2","S2: 1","S3: 4"],"ok":[0],"indices":false}],"pointers":[{"row":0,"at":0,"label":"next"}],"note":"Request 1: round robin blindly sends it to S3 (now 5). Least connections picks S1 (fewest open)."},
  {"rows":[{"label":"Round robin","cells":["S1: 2","S2: 1","S3: 5"],"indices":false},{"label":"Least conn","cells":["S1: 2","S2: 2","S3: 4"],"ok":[1],"indices":false}],"pointers":[{"row":0,"at":1,"label":"next"}],"note":"Request 2: round robin to S1; least connections to S2."},
  {"rows":[{"label":"Round robin","cells":["S1: 2","S2: 2","S3: 5"],"indices":false},{"label":"Least conn","cells":["S1: 3","S2: 2","S3: 4"],"ok":[0],"indices":false}],"pointers":[{"row":0,"at":2,"label":"next"}],"note":"Request 3: round robin to S2; least connections breaks the S1/S2 tie and picks S1."},
  {"rows":[{"label":"Round robin","cells":["S1: 2","S2: 2","S3: 6"],"bad":[2],"indices":false},{"label":"Least conn","cells":["S1: 3","S2: 3","S3: 4"],"ok":[1],"indices":false}],"pointers":[{"row":0,"at":0,"label":"next"}],"note":"Request 4: round robin piles a 6th request on the overloaded S3. Least connections has evened out at 3, 3, 4."},
  {"rows":[{"label":"Round robin","cells":["S1: 2","S2: 2","S3: 6"],"indices":false},{"label":"Power of 2","cells":["S1: 4","S2: 3","S3: 4"],"hl":[2],"ok":[0],"indices":false}],"pointers":[],"note":"Request 5 with power of two choices: sample two servers at random (S1 had 3, S3 had 4) and send to the less loaded, S1. Nearly as good, with no global view."}]}
```

Consistent hashing matters when the backend holds state for the key, for example a cache node. Sending user 42 to the same cache node every time maximises hit rate. It is covered in depth in its own lesson.

## Health checks

The LB must detect failed servers.

- Active checks: the LB polls GET /health every few seconds. After N consecutive failures, the server is removed; after M successes, re-added.
- Passive checks: the LB watches real traffic for errors and timeouts (outlier detection in Envoy).

> [!PITFALL]
> A good health endpoint checks the process can serve traffic (and maybe critical dependencies), but be careful: if /health fails whenever the DB is slow, all servers can be marked unhealthy at once, turning a slowdown into a full outage. Separate liveness (process alive) from readiness (ready for traffic).

## Sticky sessions

> [!DEF] Sticky session (session affinity)
> A load-balancer setting that sends every request from the same client to the same backend server, usually by setting a cookie that identifies the server.

Sticky sessions (session affinity) pin a client to one server, usually via a cookie set by the LB.

| Pros | Cons |
|---|---|
| Works with legacy stateful apps | Uneven load (heavy users stuck on one node) |
| Better local cache hit rate | Server death logs users out |
| | Harder scale-in and deploys |

Prefer stateless servers with external session storage. Use stickiness only where state is inherent, such as WebSocket connections (which are naturally sticky for their lifetime).

## Global load balancing

> [!DEF] Anycast
> A routing technique in which the same IP address is announced from many locations at once, so the internet's routing protocol (BGP) delivers each user's packets to the nearest location announcing it.

Across regions, DNS-based routing (Route 53 latency or geo routing) or anycast (one IP advertised from many locations; BGP routes users to the nearest) sends users to the closest healthy region. Cloudflare and Google front ends use anycast.

## Worked example

You have 10 app servers. Requests are mostly 20 ms, but report exports take 30 s. Round robin would pile several 30 s exports on one server while others idle. Least connections (or moving exports to an async job queue) fixes this. Better still: make exports async, because a 30 s synchronous HTTP request is fragile regardless of balancing.

## Pitfalls

> [!PITFALL]
> - Forgetting the LB is itself a SPOF unless redundant.
> - Health checks that depend on shared dependencies causing cascading removal.
> - Using modulo hashing (hash mod N) for stateful routing: changing N remaps nearly all keys.
> - Long-lived connections (WebSockets, gRPC HTTP/2) defeat per-request balancing; a new server receives no traffic until clients reconnect. Rebalance by periodically closing connections or using L7 per-request balancing for gRPC.

> [!INTERVIEW]
> You rarely need more than "L7 load balancer, least connections, health checks, redundant pair". Go deeper only if asked: L4 vs L7, why consistent hashing for caches, or how long-lived connections affect balancing.

> [!DEEP] Why two random choices work, and what big LBs actually do
> - **Balls into bins** (Azar et al. 1994; Mitzenmacher 2001): placing \( n \) requests on \( n \) servers uniformly at random gives a maximum load of about \( \frac{\ln n}{\ln \ln n} \). Picking the less loaded of **two** random servers drops it to about \( \frac{\ln \ln n}{\ln 2} \), an exponential improvement. A third choice helps only a little more.
> - **Herding**: if many LB instances all pick "the global least loaded server" from slightly stale data, they stampede onto the same server. Randomness in power-of-two is a feature: it de-correlates decisions made by independent LBs.
> - **Slow start**: a freshly added server has zero connections, so least-connections floods it while its caches and JIT are cold. Envoy and HAProxy ramp new hosts' weight up over a window.
> - **Maglev** (Google, NSDI 2016): a software L4 LB using ECMP to spread packets over LB machines, plus a consistent-hashing lookup table so every LB machine sends a given connection to the same backend, even with no shared state.
> - **Latency-aware balancing**: "least outstanding requests" plus peak-EWMA latency (Finagle, Linkerd) reacts to a slow backend before its connection count grows, which helps tail latency.

> [!REMEMBER]
> - L4 balances connections fast; L7 balances HTTP requests with routing, TLS and retries.
> - Least connections or power-of-two for variable work; consistent hashing when the backend holds state for a key.
> - The LB must be redundant, and health checks must not cascade on shared dependencies.

### Check yourself
- When do you choose least connections over round robin? :: When request durations vary widely or connections are long-lived, so connection count reflects load.
- What can L7 do that L4 cannot? :: Route by path/host/headers, terminate TLS, apply auth/rate limits, retries, and caching per HTTP request.
- Why separate liveness and readiness checks? :: So a slow shared dependency does not mark every instance dead; readiness can drain traffic while liveness avoids needless restarts.
- Why do gRPC/HTTP2 connections cause imbalance? :: Many requests multiplex over one long-lived connection, so connection-level balancing pins traffic to whichever server got the connection.

### Flashcards
- L4 load balancer :: Routes TCP/UDP connections by IP/port; fast, protocol-agnostic, no HTTP awareness.
- L7 load balancer :: Parses HTTP; routes by path/header, terminates TLS, can retry, rate limit, and cache.
- Power of two random choices :: Pick two random backends and send to the less loaded; near-optimal balance without global state.
- Sticky sessions trade-off :: Simple for stateful apps, but uneven load and lost sessions when a server dies.
- Anycast :: Same IP announced from many locations; BGP sends each user to the nearest one.
- Why not hash mod N for cache routing :: Changing N remaps almost every key; use consistent hashing.

# Caching 1: where to cache and caching patterns
<!-- mins: 10 | tags: system-design, caching -->

> [!TLDR]
> A cache keeps hot data in a faster layer so most reads never reach the slow source. Know the layers (client, CDN, proxy, in-process, Redis, DB buffer pool) and the patterns: cache-aside (default), read-through, write-through, write-back, write-around. Every cache trades freshness for speed, so always state key, TTL and invalidation.

> [!DEF] Cache
> A smaller, faster storage layer that keeps copies of data whose authoritative home (the "source of truth") is somewhere slower, so repeated reads can be answered without going to the slow source.
> *Example:* Redis holding user profiles that live in PostgreSQL.

> [!DEF] Cache hit ratio
> The fraction of lookups that the cache answers itself (hits) out of all lookups (hits plus misses); the misses are what still reach the slower source.
> *Example:* 950 hits out of 1,000 lookups is a 95% hit ratio, so the database sees 5% of reads.

> [!DEF] Time to live (TTL)
> An expiry period attached to a cached item; once it passes, the item is treated as missing and is reloaded from the source, which puts an upper bound on how stale it can get.

> [!DEF] Cache-aside (lazy loading)
> A caching pattern in which application code checks the cache first, loads from the database itself on a miss and stores the result in the cache, and on writes updates the database and then deletes the cached copy.

## The problem

Databases are slow relative to memory (about 1-10 ms per query vs about 0.1-1 ms for a networked in-memory cache, and nanoseconds for local memory). Read-heavy systems repeatedly fetch the same data: a celebrity profile, a product page, a config. A cache keeps a copy of hot data in a faster layer so most reads never reach the slow source.

> [!ANALOGY]
> Intuition: keeping your most-used books on your desk instead of walking to the library each time. The desk is small, so you must decide what stays and you must notice when a library book was revised.

## Where to cache

```diagram
{"type":"stack","title":"Cache layers, user at the top","layers":[
 {"label":"Browser / app cache","sub":"Cache-Control, ETag","tag":"user"},
 {"label":"CDN edge","sub":"static + some API"},
 {"label":"Reverse proxy cache","sub":"Varnish, NGINX"},
 {"label":"App in-process cache","sub":"Caffeine, hashmap"},
 {"label":"Distributed cache","sub":"Redis, Memcached","hl":true},
 {"label":"DB buffer pool","sub":"automatic"},
 {"label":"Disk","tag":"source"}],
 "side":[{"label":"Fast, hard to invalidate","from":0,"to":2},{"label":"You control it","from":3,"to":5}],
 "caption":"Each layer closer to the user is faster and cheaper per hit but harder to invalidate."}
```

| Layer | What it caches | Example | Notes |
|---|---|---|---|
| Client | Static assets, API responses | HTTP Cache-Control, ETag, mobile local DB | Free, but you can't invalidate it remotely |
| CDN | Images, video, JS/CSS, some API responses | Cloudflare, Akamai, CloudFront | Near users, offloads origin |
| Reverse proxy | Whole HTTP responses | Varnish, NGINX | Good for anonymous pages |
| App in-process | Hot small objects, config | Guava/Caffeine, a hashmap | Fastest; inconsistent across instances |
| Distributed cache | DB query results, sessions, computed objects | Redis, Memcached | Shared by all instances |
| Database | Pages and query plans | Buffer pool, materialised views | Automatic |

Each layer closer to the user is faster and cheaper per hit but harder to invalidate.

## Key metrics

- Hit ratio = hits / (hits + misses). A 90% hit ratio means the DB sees 10% of reads. Going from 90% to 99% cuts DB load by 10x.
- Effective latency = hit_ratio x cache_latency + miss_ratio x (cache_latency + db_latency).

With hit ratio \( h \), cache latency \( t_c \) and database latency \( t_d \):

$$
t_{\text{eff}} = h \, t_c + (1-h)(t_c + t_d) = t_c + (1-h)\, t_d
$$

So the database only ever sees the miss fraction \( 1-h \) of reads, and each miss pays both latencies.

```diagram
{"type":"plot","title":"DB load vs cache hit ratio (100K reads/s)","x":[0.5,1],"y":[0,50],"xlabel":"hit ratio h","ylabel":"DB reads/s (thousands)","series":[{"label":"(1 - h) × 100K","fn":"(1-x)*100"}],
 "marks":[{"at":[0.9,10],"label":"90%: 10K/s"},{"at":[0.99,1],"label":"99%: 1K/s"}],
 "caption":"The last few percent of hit ratio matter most: 90% to 99% cuts DB load 10x."}
```

## Caching patterns

### Cache-aside (lazy loading)

The application manages the cache explicitly. Most common pattern; used with Redis/Memcached everywhere (Facebook's memcache deployment is the classic example).

```text
 read(key):
   v = cache.get(key)
   if v is null:
       v = db.query(key)
       cache.set(key, v, ttl)
   return v

 write(key, v):
   db.update(key, v)
   cache.delete(key)      # invalidate, don't update
```

Why delete instead of set on write? If two writers race, setting can leave the older value in the cache. Deleting means the next read reloads the current value. A small race still exists (a reader loads an old value just before the delete and writes it after), which TTLs bound.

```diagram
{"type":"sequence","title":"Cache-aside: read miss, then a write","actors":["App","Cache","DB"],"gap":170,"reveal":true,"messages":[
 {"from":"App","to":"Cache","label":"GET user:42","why":"Always try the cache first."},
 {"from":"Cache","to":"App","label":"miss (null)","style":"dashed","why":"Not cached yet (or expired/evicted)."},
 {"from":"App","to":"DB","label":"SELECT user 42","why":"The app, not the cache, loads from the source of truth."},
 {"from":"DB","to":"App","label":"row","style":"dashed","why":"Database returns the current value."},
 {"from":"App","to":"Cache","label":"SET user:42 TTL 1h","hl":true,"why":"Populate so the next reads are hits; the TTL bounds staleness if an invalidation is ever missed."},
 {"divider":"later: profile update"},
 {"from":"App","to":"DB","label":"UPDATE user 42","why":"Write the source of truth first."},
 {"from":"App","to":"Cache","label":"DEL user:42","hl":true,"why":"Invalidate rather than overwrite; the next read reloads the fresh value."}]}
```

Pros: only requested data is cached; cache failure degrades to DB reads. Cons: first read is a miss; app code handles both stores.

> [!PITFALL] The cache-aside race
> Reader R misses and reads the old row. Writer W updates the DB and deletes the key. R, delayed, now SETs the old value, which stays until TTL. This is rare (R must be slower than W's whole write) but real. TTLs bound it; Facebook's memcache uses **leases** to prevent it (see Deep).

### Read-through

> [!DEF] Read-through cache
> A caching pattern in which the cache layer itself loads missing items from the database, so application code only ever talks to the cache.

The cache library itself loads from the DB on a miss. The app only talks to the cache. Same behaviour as cache-aside but logic is centralised (e.g. a caching library or DAX for DynamoDB).

### Write-through

> [!DEF] Write-through cache
> A caching pattern in which every write goes to the cache and is synchronously written to the database before the write is acknowledged, so cached copies of written keys are always fresh.

Writes go to the cache, which synchronously writes to the DB before acknowledging.

Pros: cache always fresh for written keys. Cons: write latency includes both; cache fills with data that may never be read.

### Write-back (write-behind)

> [!DEF] Write-back cache (write-behind)
> A caching pattern in which writes are stored in the cache and acknowledged immediately, and the cache copies them to the database later, often in batches; fast, but unflushed writes are lost if the cache fails.

Writes go to the cache and are acknowledged immediately; the cache flushes to the DB asynchronously in batches.

Pros: very fast writes, absorbs write bursts, coalesces repeated writes (a counter incremented 1,000 times becomes one DB write). Cons: data loss if the cache node dies before flushing; complex. Used for counters, metrics, and in CPU caches and disk controllers.

```diagram
{"type":"sequence","title":"Write-through vs write-back","actors":["App","Cache","DB"],"gap":170,"reveal":true,"messages":[
 {"divider":"write-through"},
 {"from":"App","to":"Cache","label":"SET k = v","why":"The write enters through the cache layer."},
 {"from":"Cache","to":"DB","label":"write k = v (sync)","why":"The cache writes to the DB before acknowledging."},
 {"from":"DB","to":"Cache","label":"ok","style":"dashed","why":"Durable in the DB."},
 {"from":"Cache","to":"App","label":"ack","style":"dashed","why":"Caller waited for both writes: fresh cache, slower writes."},
 {"divider":"write-back"},
 {"from":"App","to":"Cache","label":"INCR views x1000","why":"A burst of writes lands in memory only."},
 {"from":"Cache","to":"App","label":"ack (fast)","style":"dashed","why":"Acknowledged before the DB knows anything: fast, but at risk."},
 {"from":"Cache","to":"DB","label":"flush views += 1000","hl":true,"why":"Later, one batched write replaces 1,000. If the cache node dies before this, the increments are lost."}]}
```

### Write-around

Writes go directly to the DB, bypassing the cache; the cache only fills on reads. Good when written data is rarely re-read soon (logs, bulk imports), avoiding cache pollution.

## Comparison

| Pattern | Read miss path | Write path | Consistency | Best for |
|---|---|---|---|---|
| Cache-aside | App loads DB, fills cache | DB then delete cache | Eventual, small race | General read-heavy |
| Read-through | Cache loads DB | (combined with others) | Same as cache-aside | Simpler app code |
| Write-through | Rare | Cache + DB synchronously | Strong for cached keys | Read-after-write important |
| Write-back | Rare | Cache only, async DB | Risk of loss | Write-heavy counters |
| Write-around | App loads DB | DB only | Fresh on next miss | Write-once, read-rarely |

## Worked example

A product catalogue gets 50K reads/sec and 50 writes/sec. Cache-aside with Redis, TTL of 10 minutes, delete on update. With a 95% hit ratio, the DB sees 2,500 reads/sec, which 2 or 3 read replicas handle. The rare stale read (during the race window) is acceptable for product descriptions; for price at checkout, read from the DB directly.

## What not to cache

> [!PITFALL]
> - Highly personalised data with low reuse (hit ratio too low to justify).
> - Data requiring strict consistency (account balance at payment time).
> - Rapidly changing data where invalidation cost exceeds benefit.

> [!INTERVIEW]
> Say which pattern, what the key is, the TTL, and how you invalidate. "Cache-aside in Redis, key user:{id}, TTL 1 hour, delete on profile update." Then expect: "What if the cache goes down?" (DB must survive the miss storm; see next lesson).

> [!DEEP] Why small caches work, and how Facebook closed the race
> - **Skew makes caches effective.** Real access follows a Zipf-like law: the \( k \)-th most popular item gets traffic \( \propto 1/k^{s} \) with \( s \approx 1 \). Then a cache holding the top 1% of items can serve well over half of requests. Measure your key distribution before sizing; uniform access (e.g. random IDs in a scan) makes caching nearly useless.
> - **Leases** (Nishtala et al., "Scaling Memcache at Facebook", NSDI 2013): on a miss the cache hands the reader a lease token; a later DELETE invalidates the token, so the delayed reader's SET is rejected. This closes the cache-aside race. Leases also rate-limit refills (one token per key per ~10 s), which doubles as stampede protection.
> - **Delete after commit**: invalidate only after the DB transaction commits; deleting before commit lets a reader re-cache the old value. Some teams also do a delayed second delete ("double delete") as a cheap extra guard.
> - **Cross-region**: Facebook invalidates remote-region caches by tailing the MySQL replication stream (mcsqueal), so invalidations arrive after the replica has the new data, never before.
> - **Admission policies**: modern caches like Caffeine use W-TinyLFU, which only admits a new item if its estimated frequency (from a count-min sketch) beats the eviction victim, protecting against one-hit wonders.

> [!REMEMBER]
> - Cache-aside is the default: read cache, on miss load DB and SET with TTL; on write update DB then DELETE.
> - Write-through = fresh but slower writes; write-back = fast but can lose data; write-around = avoid pollution.
> - DB load = (1 - hit ratio) × reads, so going from 90% to 99% cuts DB load 10x.

### Check yourself
- Describe cache-aside read and write paths. :: Read: check cache, on miss read DB and populate cache. Write: update DB, then delete the cache key.
- Why delete rather than update the cache on write? :: Concurrent updates can leave an older value in cache; deleting forces a fresh load on next read.
- What is the main risk of write-back? :: Data loss if the cache fails before asynchronously flushing to the DB.
- When is write-around a good choice? :: When written data is unlikely to be read soon, to avoid polluting the cache.
- How does improving hit ratio from 90% to 99% affect DB load? :: DB read load drops 10x (10% of reads to 1%).

### Flashcards
- Cache-aside :: App reads cache, on miss loads DB and fills cache; on write updates DB and deletes key.
- Read-through :: Cache itself loads from DB on miss; app only talks to cache.
- Write-through :: Write synchronously to cache and DB; fresh cache, slower writes.
- Write-back (write-behind) :: Write to cache, flush to DB later; fast but can lose data.
- Write-around :: Write only to DB; cache fills on read; avoids pollution.
- Cache hit ratio :: hits / (hits + misses); small increases near 100% cause large DB load reductions.
- In-process cache drawback :: Each instance has its own copy, so instances can disagree after updates.

# Caching 2: eviction, invalidation, stampedes, and Redis
<!-- mins: 11 | tags: system-design, caching, redis -->

> [!TLDR]
> Once a cache exists, four problems follow: what to evict when full (LRU/LFU + TTL), how to invalidate when the source changes (TTL, delete on write, CDC events, versioned keys), how to stop stampedes when hot keys expire (single flight, stale-while-revalidate, jitter), and how to survive hot keys. Redis is the default cache because its data structures double as counters, locks, leaderboards and rate limiters.

> [!DEF] Eviction policy
> The rule a full cache uses to choose which item to throw out to make room for a new one. It deals with limited memory, unlike a TTL, which deals with staleness.

> [!DEF] Least recently used (LRU)
> An eviction policy that removes the item that has gone the longest without being read or written, betting that recently used data will be used again soon.

> [!DEF] Cache invalidation
> Removing or marking as outdated a cached copy when the source data changes, so later reads fetch the new value instead of the stale one.

> [!DEF] Cache stampede (thundering herd)
> A failure in which a popular cached item expires or disappears and many concurrent requests miss at the same moment, all recomputing the same value from the database at once and overloading it.

## Eviction: what to drop when memory is full

| Policy | Drops | Good for | Weakness |
|---|---|---|---|
| LRU (least recently used) | Item untouched longest | General workloads with recency | One large scan can flush hot items |
| LFU (least frequently used) | Item with fewest accesses | Stable popularity (top products) | Slow to adapt; old popular items linger without decay |
| FIFO | Oldest inserted | Simple | Ignores usage |
| TTL expiry | Items past their time to live | Bounding staleness | Not a capacity policy by itself |
| Random | Random item | Very cheap | Less precise |

LRU is implemented exactly with a hashmap plus doubly linked list (O(1) get and put). Redis uses approximated LRU/LFU by sampling a few keys, which is cheaper. Redis policies include allkeys-lru, allkeys-lfu, volatile-lru (only keys with TTL), volatile-ttl, and noeviction.

```diagram
{"type":"array","title":"LRU cache, capacity 3 (left = most recent)","rows":[{"label":"recency","cells":["A","B","C"]}],
 "steps":[
  {"rows":[{"label":"recency","cells":["C","B","A"]}],"note":"Inserted A, then B, then C. A is least recently used (rightmost)."},
  {"rows":[{"label":"recency","cells":["A","C","B"],"hl":[0]}],"note":"GET A: a hit moves A to the front. B is now the LRU victim."},
  {"rows":[{"label":"recency","cells":["D","A","C"],"ok":[0]}],"note":"PUT D: cache is full, so evict B (least recent) and insert D at the front."},
  {"rows":[{"label":"recency","cells":["B","D","A"],"bad":[0]}],"note":"GET B: miss (it was evicted). Load from DB, insert at front, evict C."}]}
```

> [!KEY]
> TTL and eviction are different: TTL bounds how stale data can get; eviction handles memory pressure. Use both.

## Invalidation: the hard part

"There are only two hard things in computer science: cache invalidation and naming things." The cache is a copy; when the source changes, the copy is wrong until fixed.

> [!DEF] Change data capture (CDC)
> A technique that reads a database's own log of committed changes and publishes each insert, update and delete as an event, so other systems (caches, search indexes, analytics) can react to every change without the writing code having to notify them.
> *Example:* Debezium tailing the MySQL binlog and emitting "row users/42 updated".

Strategies:

1. TTL only: accept staleness up to TTL. Simplest. Good for feeds, counts, recommendations.
2. Explicit delete on write: app deletes key after DB write. Requires every write path to remember.
3. Event-driven invalidation: consume DB change events (CDC via Debezium, or the binlog) and delete keys. Catches all writers, including ones that bypass app code. Facebook's memcache invalidation uses a daemon (mcsqueal) tailing the MySQL commit log.
4. Versioned keys: include a version in the key (product:42:v7). Bumping the version makes old entries unreachable; they age out.

```diagram
{"type":"flow","title":"Event-driven invalidation with CDC","gap":[175,90],"nodes":[
 {"id":"w","label":"Any writer","sub":"app, admin tool, batch job","col":0,"row":0},
 {"id":"db","label":"Database","sub":"commit log / binlog","kind":"store","col":1,"row":0},
 {"id":"cdc","label":"CDC tailer","sub":"Debezium, mcsqueal","col":2,"row":0,"hl":true},
 {"id":"c","label":"Cache","kind":"cache","col":2,"row":1},
 {"id":"r","label":"Readers","kind":"actor","col":1,"row":1}],
 "edges":[{"from":"w","to":"db","label":"UPDATE"},{"from":"db","to":"cdc","label":"change event","style":"dashed"},
 {"from":"cdc","to":"c","label":"DEL key","style":"dashed","hl":true},{"from":"r","to":"c","label":"GET"},{"from":"r","to":"db","label":"on miss","style":"dashed"}],
 "caption":"Invalidation follows the commit log, so even writers that bypass app code trigger it."}
```

> [!KEY]
> Combine explicit or event invalidation with a TTL safety net, so a missed invalidation cannot keep data stale forever.

## Thundering herd / cache stampede

When a hot key expires (or the cache restarts), thousands of concurrent requests miss simultaneously and all hit the DB to recompute the same value. The DB can collapse, and the cache never refills because recomputations time out.

> [!ANALOGY]
> A shop's only coffee machine breaks and every customer walks to the café next door at once. The café is overwhelmed, nobody gets coffee, and nobody fixes the machine. One person fetching coffee for everyone (single flight) solves it.

```diagram
{"type":"timeline","title":"Hot key expires at t = 4 s","width":420,"lanes":["Cache key","Req A","Req B","Req C","DB"],"unit":"s","max":12,"tick":1,
 "markers":[{"at":4,"label":"TTL expires"}],
 "spans":[{"lane":"Cache key","start":0,"end":4,"label":"valid"},{"lane":"Cache key","start":4,"end":10,"label":"missing","kind":"idle"},
  {"lane":"Req A","start":4,"end":10,"label":"recompute","hl":true},{"lane":"Req B","start":4.3,"end":10,"label":"recompute","hl":true},{"lane":"Req C","start":4.6,"end":10,"label":"recompute","hl":true},
  {"lane":"DB","start":4,"end":10,"label":"overloaded: N x same query","kind":"bubble"}],
 "steps":[
  {"note":"No protection: every concurrent miss recomputes the same value. The DB slows under N identical queries, so each recompute takes longer and more requests pile up."},
  {"spans":[{"lane":"Cache key","start":0,"end":4,"label":"valid"},{"lane":"Cache key","start":4,"end":6,"label":"miss","kind":"idle"},{"lane":"Cache key","start":6,"end":12,"label":"valid again"},
   {"lane":"Req A","start":4,"end":6,"label":"recompute","hl":true},{"lane":"Req B","start":4.3,"end":6,"label":"wait","kind":"idle"},{"lane":"Req C","start":4.6,"end":6,"label":"wait","kind":"idle"},
   {"lane":"DB","start":4,"end":6,"label":"1 query"}],"note":"Single flight: A takes the lock (SET lock NX) and recomputes; B and C wait for A's result. The DB sees one query."},
  {"spans":[{"lane":"Cache key","start":0,"end":12,"label":"always served (stale for 4-6 s)"},
   {"lane":"Req A","start":4,"end":4.5,"label":"hit"},{"lane":"Req B","start":4.3,"end":4.8,"label":"hit"},{"lane":"Req C","start":4.6,"end":5.1,"label":"hit"},
   {"lane":"DB","start":4,"end":6,"label":"1 background refresh","hl":true}],"note":"Stale-while-revalidate: readers get the old value instantly while one background job refreshes it. No one waits."}]}
```

Mitigations:

| Technique | How |
|---|---|
| Request coalescing (single flight) | Only one request per key recomputes; others wait for its result. Per-process lock or a distributed lock: SET lock:key NX PX 5000 |
| Stale-while-revalidate | Serve the expired value while one worker refreshes in the background |
| Probabilistic early expiration | Each read refreshes early with a probability that rises as expiry approaches, spreading recomputes |
| TTL jitter | TTL = base + random(0, 10%), so keys written together don't expire together |
| Warm-up | Pre-populate cache before sending traffic after deploy or failover |

> [!PITFALL]
> Cold-start variant: if the whole cache cluster restarts, the DB sees 100% of reads. Protect the DB with rate limiting or gradual traffic ramp, and keep cache replicas so a single failure doesn't empty everything.

## Hot keys

> [!DEF] Hot key
> A single key that receives a disproportionate share of all traffic, so the one cache or database shard that owns it is overloaded while others sit idle.
> *Example:* the cache entry for a viral post.

One key receiving enormous traffic (a celebrity's profile, a viral tweet) overwhelms the single cache shard holding it, no matter how many shards exist.

```diagram
{"type":"flow","title":"Absorbing a hot key","gap":[170,90],"nodes":[
 {"id":"api","label":"200 API servers","sub":"local cache, TTL 2 s","col":0,"row":0,"hl":true},
 {"id":"r1","label":"Shard 1","sub":"post:987#1","kind":"cache","col":1,"row":0},
 {"id":"r2","label":"Shard 2","sub":"post:987#2","kind":"cache","col":1,"row":1},
 {"id":"r3","label":"Shard 3","sub":"post:987#3","kind":"cache","col":2,"row":0.5},
 {"id":"db","label":"DB","kind":"store","col":0,"row":1}],
 "edges":[{"from":"api","to":"r1","label":"random copy"},{"from":"api","to":"r2"},{"from":"api","to":"r3"},{"from":"api","to":"db","label":"rare miss","style":"dashed"}],
 "caption":"A short local cache absorbs most reads; key replicas spread the rest across shards."}
```

Mitigations:

- Local in-process cache for the hottest keys (seconds-long TTL) in front of Redis.
- Replicate the key: store key#1..key#N on different shards, read a random copy, write all copies.
- Read from Redis replicas for that shard.
- Detect hot keys dynamically (sampling or count-min sketch) and apply the above automatically.

## Cache penetration

> [!PITFALL]
> Requests for keys that do not exist (often malicious) always miss the cache and hit the DB. Fixes: cache negative results ("not found" with short TTL) or put a Bloom filter of existing keys in front.

## Redis vs Memcached

> [!DEF] Redis
> An open-source, in-memory key-value data store whose values can be rich data structures (strings, hashes, lists, sets, sorted sets, streams and more) with atomic operations on them; widely used as a cache, counter store, lock service and lightweight message broker.

| | Redis | Memcached |
|---|---|---|
| Data types | Strings, hashes, lists, sets, sorted sets, bitmaps, HyperLogLog, streams, geo | Strings (blobs) only |
| Threading | Commands executed on a single thread (I/O threads optional) | Multi-threaded |
| Persistence | Optional RDB snapshots and AOF log | None |
| Replication / HA | Replicas, Sentinel, Redis Cluster (16,384 hash slots) | Client-side sharding, no built-in replication |
| Atomic ops / scripting | INCR, transactions, Lua scripts | CAS, incr/decr |
| Use when | You need data structures, atomic counters, rate limiters, leaderboards, queues, pub/sub | Simple, very large, multi-threaded key-value caching |

In interviews, Redis is the default answer unless there is a reason otherwise.

## Redis data structures and design uses

| Structure | Example commands | System design use |
|---|---|---|
| String | GET, SET EX, INCR | Cache values, counters, distributed lock (SET NX PX) |
| Hash | HSET, HGETALL | Object fields (user profile) |
| List | LPUSH, LRANGE, BRPOP | Recent items, simple queue, timeline of IDs |
| Set | SADD, SISMEMBER, SINTER | Unique visitors, mutual friends |
| Sorted set | ZADD, ZINCRBY, ZREVRANGE, ZRANGEBYSCORE | Leaderboards, sliding-window rate limit, delayed jobs |
| Bitmap | SETBIT, BITCOUNT | Daily active flags per user ID |
| HyperLogLog | PFADD, PFCOUNT | Approximate unique counts in 12 KB |
| Stream | XADD, XREADGROUP | Lightweight log with consumer groups |
| Geo | GEOADD, GEOSEARCH | Nearby drivers/stores |
| Pub/Sub | PUBLISH, SUBSCRIBE | Fire-and-forget fan-out between servers |

## Worked example

A celebrity posts; 2 million clients request post:987 within a minute. The key lives on one Redis shard (about 100K ops/s capacity). Add a 2-second in-process cache on each of 200 API servers: Redis now sees at most 200 servers x 1 request per 2 s = 100 req/s for that key. Staleness of 2 s for a post body is acceptable.

> [!INTERVIEW]
> After you add a cache, expect: "How do you keep it consistent?", "What happens when it goes down?", and "What about hot keys?". Have one sentence ready for each: invalidation strategy + TTL, stampede protection + DB protection, local cache or key replication.

> [!DEEP] Optimal probabilistic early expiration, and Redis internals that matter
> **XFetch** (Vattani, Chierichetti, Lowenstein, VLDB 2015) recomputes a key early with a probability that rises near expiry. Store the value with its recompute time \( \Delta \) and expiry; on each read, refresh if
>
> $$ t_{\text{now}} - \Delta \cdot \beta \cdot \ln(U) \ \ge\ t_{\text{expiry}} $$
>
> where \( U \) is uniform in \( (0,1] \) (so \( -\ln U \) is a positive random number) and \( \beta \ge 1 \) tunes eagerness (1 is the default). Expensive keys (large \( \Delta \)) start refreshing earlier. The paper proves this is optimal for avoiding stampedes with no coordination.
>
> **Redis facts worth knowing**: commands run on one thread, so one slow command (KEYS *, a huge ZRANGE, a big Lua script) blocks everyone; use SCAN. Redis Cluster maps keys to 16,384 hash slots via CRC16; multi-key operations require keys in the same slot, forced with hash tags like `{user42}:cart`. Replication is asynchronous, so a failover can lose recently acknowledged writes; WAIT reduces but does not eliminate this. That is why Redis is a cache or a soft-state store, and why Redlock-style locks are controversial (see the consensus lesson).

> [!REMEMBER]
> - Evict with LRU/LFU for memory; expire with TTL for staleness; use both.
> - Invalidate on write or via CDC, always with a TTL safety net.
> - Stampedes: single flight, stale-while-revalidate, TTL jitter; hot keys: local cache or key replicas.

### Check yourself
- What is a cache stampede and two ways to prevent it? :: Many concurrent misses on an expired hot key overload the DB; use request coalescing/locks, stale-while-revalidate, TTL jitter, or early probabilistic refresh.
- Why combine event-based invalidation with TTL? :: TTL is a safety net so a missed invalidation cannot leave data stale forever.
- How do you handle a hot key? :: Local in-process cache with short TTL, replicate the key across shards, or read from replicas.
- When choose Memcached over Redis? :: Simple string caching at large scale where multi-threaded performance matters and no data structures or persistence are needed.
- What is cache penetration and its fix? :: Repeated lookups for non-existent keys bypass the cache; cache negative results or use a Bloom filter.

### Flashcards
- LRU implementation :: Hashmap + doubly linked list for O(1) get/put; Redis approximates by sampling.
- LFU weakness :: Slow to adapt when popularity shifts unless counts decay.
- TTL jitter :: Randomise TTLs so keys created together don't expire together.
- Request coalescing (single flight) :: Only one caller recomputes a missing key; others wait for its result.
- Stale-while-revalidate :: Serve expired value while refreshing asynchronously.
- Redis sorted set uses :: Leaderboards, sliding-window rate limits, delayed job queues (score = time).
- Redis Cluster hash slots :: 16,384 slots; key slot = CRC16(key) mod 16384; slots assigned to nodes.
- Versioned cache keys :: Embed a version in the key; bump it to invalidate everything for that entity.

# Content delivery networks
<!-- mins: 7 | tags: system-design, cdn, caching -->

> [!TLDR]
> A CDN is a worldwide fleet of caches (PoPs) that serves content from near the user, cutting latency and offloading origin bandwidth. Use pull CDNs by default, versioned URLs so you can cache forever, an origin shield to collapse misses, and signed URLs for private content.

> [!DEF] Content delivery network (CDN)
> A third-party network of caching servers spread across many cities that stores copies of a site's content close to its users, so requests are answered nearby instead of by the site's own servers.
> *Example:* Cloudflare serving a site's images from a Mumbai data centre to users in India.

> [!DEF] Point of presence (PoP)
> One physical location of a CDN or network provider, typically a set of servers in a data centre in a particular city, where user traffic is received and served.

> [!DEF] Origin server (origin)
> The system that holds the authoritative copy of content behind a CDN; edges fetch from it only when they do not have a valid cached copy.

> [!DEF] Origin shield
> An intermediate cache layer between a CDN's edges and the origin: misses from many edges go to the shield first, so the origin receives at most one request per object instead of one per edge.

## The problem

> [!DEF] Round-trip time (RTT)
> The time for a message to travel from one machine to another and for the reply to come back; it is set mostly by physical distance and is paid again for every back-and-forth exchange, including connection handshakes.

Light in fibre covers about 200 km per millisecond. A user in Mumbai fetching an image from a server in Virginia pays roughly 200+ ms of round-trip time per request, multiplied by TCP and TLS handshakes. Meanwhile the origin must push every byte of every image to every user, which is expensive and limited.

A CDN is a globally distributed network of caching servers (points of presence, PoPs) that store copies of content near users.

> [!ANALOGY]
> A CDN is a chain of local convenience stores stocked from one central warehouse. Most shoppers find what they need around the corner; only rare items require a trip (or a delivery) from the warehouse.

## How a request flows

```diagram
{"type":"flow","title":"CDN request path (pull CDN with shield)","gap":[175,92],"nodes":[
 {"id":"u","label":"User","sub":"Mumbai","kind":"actor","col":0,"row":0},
 {"id":"dns","label":"DNS","sub":"CNAME → nearest PoP","kind":"external","col":0,"row":1},
 {"id":"e","label":"Edge PoP","sub":"Mumbai, ~10-20 ms","kind":"cache","col":1,"row":0,"hl":true},
 {"id":"s","label":"Origin shield","sub":"Singapore","kind":"cache","col":2,"row":0},
 {"id":"o","label":"Origin","sub":"S3 / web, us-east-1","kind":"store","col":2,"row":1}],
 "edges":[{"from":"u","to":"dns","label":"1. resolve","style":"dashed"},{"from":"u","to":"e","label":"2. GET"},
 {"from":"e","to":"s","label":"3. on miss"},{"from":"s","to":"o","label":"4. on miss"}],
 "groups":[{"label":"CDN","nodes":["e","s"]}],
 "caption":"Most requests stop at the edge; the shield collapses misses from many edges into one origin request."}
```

> [!KEY]
> The mid-tier "origin shield" collapses misses from many edges into one origin request, protecting the origin.

## Pull vs push CDN

| | Pull (origin pull) | Push |
|---|---|---|
| How | Edge fetches from origin on first request, caches per TTL | You upload content to CDN storage ahead of time |
| Setup | Easy: point CDN at origin | You manage uploads and invalidation |
| First request | Slow (miss) | Fast |
| Best for | Most websites, long-tail content, user uploads | Large, predictable content: video libraries, software releases, game patches |

Most products use pull. Netflix's Open Connect is effectively push: it pre-positions popular titles onto appliances inside ISPs during off-peak hours based on predicted demand.

## Controlling caching

> [!DEF] Cache-Control header
> An HTTP response header with which the server tells browsers, CDNs and proxies whether a response may be cached, by whom, and for how long.
> *Example:* `Cache-Control: public, max-age=31536000` allows any cache to keep the response for a year.

- Cache-Control headers: max-age (browser), s-maxage (shared caches like CDN), public/private, no-store.
- Versioned URLs: app.3f9a2c.js or /img/123?v=7. Since the URL changes when content changes, you can cache "forever" (max-age one year) and never purge. This is the standard practice for static assets.
- Purge/invalidation APIs: remove an object from all edges. Slower and sometimes rate limited; use for mistakes, not routine updates.
- Signed URLs/cookies: time-limited access to private content (paid video, private photos).

> [!KEY]
> Never invalidate what you can rename. Content-hashed URLs turn the hardest cache problem (invalidation across hundreds of PoPs) into a non-problem.

## What CDNs do beyond caching

> [!DEF] Distributed denial of service (DDoS)
> An attack that floods a service with traffic from many machines at once, often a botnet, to exhaust its bandwidth, connections or compute so legitimate users cannot be served.

- TLS termination close to users (faster handshakes).
- DDoS absorption and web application firewall (Cloudflare, Akamai).
- Edge compute (Cloudflare Workers, Lambda@Edge) for auth checks, redirects, A/B routing.
- Image optimisation (resize, WebP/AVIF conversion) on the fly.
- Dynamic acceleration: even uncacheable API calls benefit from persistent, optimised connections from edge to origin.

## Trade-offs

| Benefit | Cost |
|---|---|
| Lower latency for users | Money (priced per GB egress and requests) |
| Offloads origin bandwidth and compute | Stale content until TTL or purge |
| DDoS protection | Another vendor dependency, potential outage blast radius |
| Higher availability (serve stale if origin is down) | Harder debugging (which edge served what?) |

## Worked example

Photo app egress: 25 GB/s average. With a 95% CDN hit rate, origin egress drops to 1.25 GB/s. User-uploaded photos are immutable, so use content-hash URLs with long TTLs. Profile pictures that can change use a new URL on each change rather than purging.

## Pitfalls

> [!PITFALL]
> - Caching personalised responses publicly (leaking one user's page to another). Mark them private or include the user in the cache key carefully.
> - Long TTLs on non-versioned URLs, then needing urgent changes.
> - Forgetting cold-cache behaviour for new content that suddenly goes viral: the shield tier and request collapsing at the edge matter.

> [!INTERVIEW]
> Whenever estimates show large egress (images, video, JS bundles), say "serve from a CDN with content-hashed URLs and long TTLs", then quantify the origin offload: "95% hit rate cuts origin egress from 25 GB/s to 1.25 GB/s."

> [!DEEP] Why handshakes dominate, and how edges cut them
> A cold HTTPS fetch over TCP + TLS 1.3 costs about 2 round trips before the first byte (1 for TCP, 1 for TLS), plus 1 for the request itself; TLS 1.2 adds one more. At 200 ms RTT that is 600–800 ms before any content. Terminating TCP and TLS at an edge 10 ms away cuts the handshake cost to ~30 ms, and the edge keeps warm, long-lived, already-tuned connections to the origin (connection reuse, large congestion windows). This is why CDNs speed up even *uncacheable* API calls ("dynamic acceleration"). HTTP/3 over QUIC merges transport and TLS handshakes into 1 RTT (0-RTT on resumption) and avoids TCP head-of-line blocking on lossy mobile links.
>
> **Request collapsing** at the edge is the CDN form of single flight: 10,000 simultaneous misses for the same URL become one origin fetch. **Tiered caching** (edge → regional → shield) multiplies hit rate for long-tail content, because each layer aggregates more users' demand. **Stale-if-error** (RFC 5861) lets edges keep serving expired objects when the origin is down, turning an origin outage into a freshness problem.

> [!REMEMBER]
> - CDN = caches near users; cuts latency and origin egress.
> - Pull CDN by default; push for big predictable catalogues (Netflix Open Connect).
> - Versioned URLs + long TTL instead of purging; signed URLs for private content.

### Check yourself
- Pull vs push CDN: when would you choose push? :: For large, predictable content you can pre-position, such as video catalogues or software releases.
- Why use versioned asset URLs? :: Content changes produce new URLs, so you can cache with very long TTLs and never purge.
- What is an origin shield? :: A mid-tier cache that consolidates misses from many edge PoPs into a single request to the origin.
- Name two things CDNs provide besides caching. :: DDoS protection/WAF, TLS termination near users, edge compute, image optimisation.

### Flashcards
- CDN PoP :: Point of presence; edge location with caching servers near users.
- Pull CDN :: Edge fetches from origin on first miss and caches per TTL.
- Push CDN :: Content uploaded to CDN in advance; good for big predictable catalogues.
- s-maxage :: Cache-Control directive for shared caches (CDN/proxies), overriding max-age there.
- Netflix Open Connect :: Netflix's own CDN appliances placed inside ISPs, filled with popular titles off-peak.
- Signed URL :: Time-limited, cryptographically signed link granting access to private content.

# Choosing a database: SQL vs NoSQL in design
<!-- mins: 10 | tags: system-design, databases, sql, nosql -->

> [!TLDR]
> Pick a database from data shape, access patterns, consistency needs and scale, never from fashion. Relational gives transactions, joins and constraints; NoSQL families (key-value, wide-column, document, graph, time-series, search) each trade query flexibility for one kind of scale. Most real systems are polyglot: Postgres for core entities, Cassandra/DynamoDB for one huge keyed dataset, Redis, S3, Elasticsearch.

> [!DEF] Relational database (SQL database)
> A database that stores data as tables of rows and columns with a fixed schema, links tables through keys, and is queried with SQL, which supports joins, constraints and multi-row transactions.
> *Example:* PostgreSQL or MySQL.

> [!DEF] NoSQL database
> An umbrella term for non-relational databases (key-value, wide-column, document, graph and others) that give up some of SQL's flexibility, such as joins or multi-row transactions, usually in exchange for simpler horizontal scaling or a data model suited to one access pattern.

> [!DEF] ACID transaction
> A group of reads and writes the database treats as one unit with four guarantees: Atomicity (all of it happens or none of it does), Consistency (constraints still hold afterwards), Isolation (concurrent transactions do not see each other's half-done work) and Durability (once committed, it survives a crash).
> *Example:* moving \$10 between two accounts debits one and credits the other, or does neither.

> [!DEF] Polyglot persistence
> The practice of using several different kinds of data store in one system, each for the data whose access pattern it suits best.
> *Example:* Postgres for accounts, Cassandra for messages, Redis for caching, S3 for photos.

## The problem

"Which database?" is asked in every design interview. A bad answer is "NoSQL because it scales." A good answer starts from data shape, access patterns, consistency needs, and scale.

```diagram
{"type":"compare","title":"Relational vs NoSQL at a glance","cols":[
 {"title":"Relational (SQL)","points":["ACID across rows and tables","Joins, ad-hoc queries, constraints","Scales up easily; out needs sharding","Schema enforced by the DB"],"verdict":"Default for core entities, money, inventory","hl":true},
 {"title":"NoSQL","points":["Access mainly by key (plus range)","No joins: denormalise per query","Built-in partitioning and replication","Schema lives in application code"],"verdict":"For one huge, simple, keyed dataset"}]}
```

## Relational (SQL) databases

PostgreSQL, MySQL, Oracle, SQL Server, and distributed SQL like Google Spanner, CockroachDB, YugabyteDB, Amazon Aurora.

Strengths:

- ACID transactions across rows and tables.
- Flexible queries: joins, aggregations, secondary indexes, ad-hoc analysis.
- Schema enforces integrity (foreign keys, constraints).
- Mature tooling; a single node handles a lot (tens of thousands of QPS).

Weaknesses: horizontal write scaling requires sharding (manual or via a distributed SQL product), schema migrations on huge tables need care, joins across shards are expensive.

## NoSQL families

| Type | Model | Examples | Good at | Used by |
|---|---|---|---|---|
| Key-value | key -> blob | Redis, DynamoDB, Riak | Simple lookups at massive scale, low latency | Sessions, carts (Amazon's Dynamo paper) |
| Wide-column | partition key -> sorted rows of columns | Cassandra, HBase, Bigtable, ScyllaDB | High write throughput, time-series, large scale | Discord messages, Netflix viewing history, Facebook Messenger (HBase) |
| Document | key -> JSON document | MongoDB, Couchbase, Firestore | Flexible nested schema, object-like data | Product catalogues, CMS, user profiles |
| Graph | nodes and edges | Neo4j, Amazon Neptune, Facebook TAO (graph API over MySQL) | Multi-hop relationship queries | Social graphs, fraud rings, recommendations |
| Time-series | time-indexed metrics | InfluxDB, TimescaleDB, Prometheus | Append-heavy metrics, downsampling | Monitoring, IoT |
| Search | inverted index | Elasticsearch, OpenSearch | Full-text and faceted search | Product search, log search |

## Decision guide

| If you need | Lean towards |
|---|---|
| Multi-row transactions, money, inventory, strong invariants | SQL |
| Complex queries, joins, reporting | SQL |
| Very high write throughput, simple access by key, time-ordered data | Wide-column (Cassandra) or key-value (DynamoDB) |
| Flexible, nested, evolving schema read as a whole | Document store |
| Many-hop relationship traversal | Graph DB |
| Full-text search | Search engine (as secondary index, not source of truth) |
| Large files | Object storage (S3), never the DB |

> [!INTERVIEW]
> A useful default for interviews: "Start with PostgreSQL/MySQL for core entities. Use Cassandra/DynamoDB for the one high-volume, key-access dataset (messages, events). Use Redis for cache, S3 for blobs, Elasticsearch for search." That is polyglot persistence, and it is how most large companies actually work.

## Modelling for NoSQL: query-first design

> [!KEY]
> In SQL you normalise, then write queries. In Cassandra/DynamoDB you design tables per query, because there are no joins and you can only efficiently query by the partition key (plus a range on the sort key).

> [!DEF] Partition key
> The field (or fields) of a record whose hash decides which partition, and therefore which node, stores it; queries in key-based stores are efficient only when they supply it. Rows sharing a partition key are stored together, sorted by a clustering (sort) key.

Example: "get the latest 50 messages in a chat".

```text
 Cassandra table messages_by_channel
   PRIMARY KEY ((channel_id, bucket), message_id)
   CLUSTERING ORDER BY (message_id DESC)

 partition key = (channel_id, bucket)  -> which node
 clustering key = message_id           -> sort order within partition
```

The bucket (for example a 10-day time window) prevents one busy channel from becoming a single unbounded partition. Discord used exactly this pattern.

```diagram
{"type":"matrix","title":"messages_by_channel: one partition = (channel, bucket)","rows":["(c7, b12)","(c7, b12)","(c7, b12)","(c7, b11)","(c9, b12)"],"cols":["message_id ↓","author","text"],
 "values":[["9031","ana","see you"],["9017","raj","ok!"],["8990","ana","lunch?"],["8702","raj","hi"],["9025","lee","deploy done"]],
 "hl":[[0,0],[1,0],[2,0]],"caption":"Rows of one partition sit together on one node, sorted newest first, so 'latest 50 in channel 7' is one sequential read."}
```

If you also need "all messages by user X", you create a second table keyed by user_id and write to both (denormalisation).

## Storage engines: B-tree vs LSM tree

> [!DEF] B-tree
> A balanced, sorted tree data structure whose nodes are disk-sized pages with many children each, so any key is found in a few page reads; databases update its pages in place.

> [!DEF] Log-structured merge tree (LSM tree)
> A storage structure that turns writes into fast sequential appends: writes go to a log and a sorted in-memory table, which is periodically flushed to disk as immutable sorted files that a background process (compaction) merges.

| | B-tree (Postgres, MySQL InnoDB) | LSM tree (Cassandra, RocksDB, HBase, Bigtable) |
|---|---|---|
| Writes | In-place page updates, random I/O | Append to log + memtable, flush sorted files sequentially |
| Reads | Fast, one tree lookup | May check memtable and several SSTables; Bloom filters help |
| Write amplification | Moderate | Compaction rewrites data |
| Best for | Read-heavy, transactional | Write-heavy, high ingest |

This is the mechanical reason wide-column stores win on write throughput.

```diagram
{"type":"flow","title":"LSM tree write and read path","gap":[175,92],"nodes":[
 {"id":"w","label":"Write","kind":"actor","col":0,"row":0},
 {"id":"log","label":"Commit log","sub":"sequential append","kind":"store","col":1,"row":0},
 {"id":"mem","label":"Memtable","sub":"sorted, in RAM","kind":"cache","col":2,"row":0,"hl":true},
 {"id":"sst","label":"SSTables","sub":"immutable sorted files","kind":"store","col":1,"row":1},
 {"id":"comp","label":"Compaction","sub":"merge + drop old","col":2,"row":1},
 {"id":"r","label":"Read","kind":"actor","col":0,"row":1}],
 "edges":[{"from":"w","to":"log","label":"1"},{"from":"log","to":"mem","label":"2"},{"from":"mem","to":"sst","label":"flush","style":"dashed"},
 {"from":"sst","to":"comp","dir":"both","style":"dashed"},{"from":"r","to":"mem","label":"check first"},{"from":"r","to":"sst","label":"then files"}],
 "caption":"Writes never seek: they append and sort in memory. Reads pay instead, checking several files."}
```

## Pitfalls and misconceptions

> [!PITFALL]
> - "SQL doesn't scale." Many huge systems run on sharded MySQL (Facebook, YouTube via Vitess, Shopify). It scales with effort.
> - "NoSQL has no schema." The schema moves into application code; you still need to manage it.
> - Choosing MongoDB for data that is relational with many-to-many relationships leads to painful application-side joins.
> - Using a search engine or cache as the source of truth. They are derived stores.

> [!INTERVIEW]
> State the access patterns first, then the store: "Messages are written at 200K/s and read by channel in time order, with no cross-message transactions, so I'll use Cassandra partitioned by channel and time bucket. User accounts and billing stay in Postgres for transactions."

> [!DEEP] The RUM conjecture and what "distributed SQL" really costs
> **RUM conjecture** (Athanassoulis et al., EDBT 2016): an access method can optimise at most two of **R**ead overhead, **U**pdate overhead and **M**emory/space overhead. B-trees favour reads; LSM trees favour updates and pay read amplification (several SSTables per lookup) and space amplification (old versions until compaction). LSM write amplification is often 10–30x with leveled compaction (each byte rewritten once per level); size-tiered compaction lowers write amplification but raises space and read amplification. RocksDB exposes these as tuning knobs.
>
> **Distributed SQL** (Spanner, CockroachDB, YugabyteDB) shards automatically into ranges, replicates each range with Paxos/Raft, and runs cross-shard transactions with 2PC over those consensus groups. You get SQL and serializable transactions at scale, but a cross-region write waits for a consensus round trip (tens to hundreds of ms). Spanner uses TrueTime (GPS + atomic clocks with bounded uncertainty, typically under ~7 ms) and "commit wait" to give external consistency; CockroachDB uses hybrid logical clocks and retries transactions on uncertainty instead.
>
> **DynamoDB single-table design**: store several entity types in one table with overloaded partition/sort keys (PK = USER#42, SK = ORDER#2024-…) so that each access pattern is one query. It is query-first modelling taken to its extreme.

> [!REMEMBER]
> - Start from access patterns and consistency needs, then choose the store.
> - SQL for transactions and flexible queries; wide-column/key-value for huge keyed write volumes; documents for self-contained records.
> - B-tree = read-optimised in-place updates; LSM = write-optimised appends plus compaction.

### Check yourself
- Give three reasons to choose a relational DB. :: ACID multi-row transactions, flexible queries with joins/aggregations, enforced integrity constraints.
- Why do wide-column stores handle high write throughput well? :: They use LSM trees: writes are sequential appends to a commit log and in-memory memtable, flushed as sorted files.
- What does query-first modelling mean? :: Designing one table per access pattern keyed by what you query, denormalising data instead of joining.
- Why add a time bucket to a chat partition key? :: To keep partitions bounded in size and avoid one busy channel creating a huge hot partition.

### Flashcards
- Polyglot persistence :: Using different stores for different data: SQL for core entities, NoSQL for high-volume data, Redis cache, S3 blobs, search index.
- Cassandra partition key vs clustering key :: Partition key picks the node; clustering key sorts rows within the partition.
- LSM tree :: Write to memtable + commit log, flush immutable sorted SSTables, merge via compaction; write-optimised.
- B-tree storage :: In-place updates of sorted pages; read-optimised, used by Postgres and InnoDB.
- Document DB fit :: Self-contained, nested, schema-flexible records read and written as a whole.
- Graph DB fit :: Queries traversing many relationship hops, like friends-of-friends.
- Distributed SQL examples :: Spanner, CockroachDB, YugabyteDB: SQL + ACID with automatic sharding and consensus replication.

# Replication
<!-- mins: 10 | tags: system-design, databases, replication -->

> [!TLDR]
> Replication keeps copies of the same data on several machines for availability, read scaling and locality. Single-leader is the default; sync vs async replication trades write latency for durability; async lag causes stale reads (read-your-writes, monotonic reads); failover risks lost writes and split brain. Multi-leader and leaderless designs scale writes but must resolve conflicts.

> [!DEF] Replication
> Keeping copies of the same data on several machines (replicas) and propagating every change to all of them, for fault tolerance, extra read capacity and proximity to users.

> [!DEF] Leader-follower replication (primary-replica)
> A replication scheme in which one node, the leader, accepts all writes and streams its log of changes to the other nodes, the followers, which apply the changes in the same order and can serve reads.

> [!DEF] Asynchronous replication
> Replication in which the leader confirms a write to the client as soon as it is stored locally and sends it to followers afterwards; fast, but writes not yet copied are lost if the leader dies. In synchronous replication the leader waits for followers first.

> [!DEF] Replication lag
> The delay between a write being applied on the leader and the same write being applied on a follower, during which reads from that follower return stale data.
> *Example:* a user changes their bio, refreshes, and a follower 500 ms behind still shows the old bio.

## The problem

One database server is a single point of failure, has limited read capacity, and is far from users in other regions. Replication keeps copies of the same data on multiple machines to gain availability, read scalability, and locality.

> [!KEY]
> The hard part is keeping copies in sync while data changes.

## Leader-follower (primary-replica)

```diagram
{"type":"flow","title":"Leader-follower replication","gap":[175,90],"nodes":[
 {"id":"app","label":"App","kind":"actor","col":0,"row":0.5},
 {"id":"l","label":"Leader","sub":"WAL / binlog","kind":"store","col":1,"row":0,"hl":true},
 {"id":"f1","label":"Follower 1","kind":"store","col":2,"row":0},
 {"id":"f2","label":"Follower 2","kind":"store","col":2,"row":1}],
 "edges":[{"from":"app","to":"l","label":"writes","hl":true},{"from":"l","to":"f1","label":"log stream","style":"dashed"},{"from":"l","to":"f2","label":"log stream","style":"dashed"},
 {"from":"app","to":"f2","label":"reads"}],
 "caption":"One writer, many readers. Dashed = asynchronous by default, which is where replication lag comes from."}
```

All writes go to the leader. The leader writes to its log (MySQL binlog, Postgres WAL) and followers replay that log. Reads can go to any replica. Used by MySQL, PostgreSQL, MongoDB replica sets, Redis.

## Synchronous vs asynchronous replication

| | Synchronous | Asynchronous | Semi-synchronous |
|---|---|---|---|
| Leader acknowledges write after | All (or chosen) followers confirm | Writing locally only | At least one follower confirms |
| Durability on leader failure | No data loss | Recent writes can be lost | No loss if that follower survives |
| Write latency | Higher (slowest follower) | Lowest | Moderate |
| Availability | Write blocks if follower is down | Unaffected | Moderate |

Most production systems use async or semi-sync. Consensus-replicated systems (Spanner, CockroachDB, etcd) commit once a majority acknowledges.

## Replication lag and its anomalies

With async replication, followers are behind by milliseconds to seconds (or minutes under load). This causes visible bugs:

```diagram
{"type":"sequence","title":"Read-your-writes violation","actors":["User","Leader","Follower"],"gap":170,"reveal":true,"messages":[
 {"from":"User","to":"Leader","label":"UPDATE bio = 'new'","why":"Writes always go to the leader."},
 {"from":"Leader","to":"User","label":"OK","style":"dashed","why":"With async replication the leader acknowledges after writing locally."},
 {"from":"User","to":"Follower","label":"GET profile","hl":true,"why":"The refresh is load-balanced to a follower..."},
 {"from":"Follower","to":"User","label":"bio = 'old'","style":"dashed","hl":true,"why":"...which has not yet applied the change. The user thinks the save failed."},
 {"from":"Leader","to":"Follower","label":"replicate bio = 'new'","style":"dashed","why":"The change arrives a moment later: replication lag."},
 {"note":"Fix: read own recent writes from the leader, or from a replica at least at the write's log position","over":["User","Follower"],"why":"Track the write's LSN/GTID in the session and only read from replicas that have caught up to it."}]}
```

| Anomaly | Example | Fix |
|---|---|---|
| Read-your-own-writes violation | User updates profile, refreshes, sees old one | Read own recently-modified data from leader for N seconds; or track the write's log position and read from a replica that has caught up |
| Monotonic reads violation | User sees a comment, refreshes, it disappears (hit a more-lagged replica) | Pin each user to one replica (hash user ID) |
| Consistent prefix violation | Reply visible before the question | Keep causally related writes in the same partition |

## Failover

> [!DEF] Failover
> The process of detecting that a leader (or primary) node has failed and promoting a standby or follower to take over its role, then redirecting traffic to it.

When the leader dies:

1. Detect failure (heartbeats time out, typically after seconds).
2. Choose a new leader (the most up-to-date follower; via consensus or an orchestrator like Orchestrator for MySQL, Patroni for Postgres, or managed RDS/Aurora).
3. Reconfigure clients and other followers to use the new leader.

> [!DEF] Split brain
> A failure state in which two nodes in a cluster both believe they are the leader and both accept writes, so the data diverges; typically caused by a network partition or a slow node during failover.

Dangers:

> [!PITFALL]
> - Lost writes: with async replication, writes not yet replicated vanish. GitHub had a 2012 incident where a promoted, lagging MySQL replica reused auto-increment IDs that conflicted with Redis data.
> - Split brain: the old leader comes back believing it is still leader; two nodes accept writes. Fixed with fencing (STONITH, epoch numbers).
> - False positives: a slow network triggers unnecessary failover. Timeouts trade detection speed against false alarms.

## Multi-leader replication

> [!DEF] Conflict-free replicated data type (CRDT)
> A data structure designed so that replicas can each accept updates independently and still always end up in the same state once they have exchanged updates, in any order, without coordinating.
> *Example:* a counter where each replica counts its own increments and the total is the sum across replicas.

Several nodes accept writes (typically one per region) and replicate to each other. Good for multi-region write latency and offline-capable clients (each device is a "leader": calendars, collaborative editing). The cost is write conflicts: two regions edit the same row concurrently. Resolution: last-write-wins (loses data), application merge logic, or CRDTs (conflict-free replicated data types).

## Leaderless replication

Any replica accepts writes (Amazon Dynamo, Cassandra, Riak). Client writes to N replicas and considers success after W acknowledgements; reads query R replicas and take the newest version. If R + W > N, read and write sets overlap. Stale replicas are repaired via read repair and anti-entropy (Merkle trees). Covered more in the CAP/quorum lesson.

```diagram
{"type":"compare","title":"Three replication topologies","cols":[
 {"title":"Single leader","points":["All writes to one node","No write conflicts","Failover needed"],"verdict":"Default","hl":true},
 {"title":"Multi-leader","points":["One leader per region","Local write latency","Conflicts must be merged"],"verdict":"Multi-region writes"},
 {"title":"Leaderless","points":["Write to W of N, read R of N","No failover step","Versioning, read repair"],"verdict":"High availability"}]}
```

## Comparison

| | Single leader | Multi-leader | Leaderless |
|---|---|---|---|
| Write scaling | No (one node) | Per region | Yes |
| Conflicts | None | Yes, must resolve | Yes, versioning needed |
| Consistency | Strong on leader | Eventual | Tunable via quorums |
| Examples | Postgres, MySQL | Multi-region MySQL setups, CouchDB | Cassandra, DynamoDB-style |

## Worked example

A social app has 20K reads/s and 1K writes/s. One Postgres leader handles writes; four read replicas each serve 5K reads/s. After a user edits their bio, the app sets a cookie "recent_write_until = now + 5 s"; reads for that user's own profile go to the leader during that window. Everyone else tolerates about 1 s of lag.

> [!INTERVIEW]
> When you add read replicas, immediately mention replication lag and read-your-writes. When asked about failover, mention data loss with async replication and split brain. These two sentences show depth.

> [!DEEP] CRDTs: conflicts that resolve themselves
> A **CRDT** (conflict-free replicated data type; Shapiro et al., 2011) is a data structure whose replicas can accept writes independently and always converge to the same state once they have seen the same updates, in any order, with no coordination. The trick: the merge function is commutative, associative and idempotent (a join on a semilattice), so duplicates and reordering do not matter.
> - **G-Counter**: each replica keeps its own count in a vector; value = sum; merge = element-wise max. Replica A {A:3, B:1} merged with B {A:2, B:4} gives {A:3, B:4} = 7.
> - **PN-Counter**: two G-Counters (increments and decrements); likes and stock reservations.
> - **OR-Set** (observed-remove set): each add gets a unique tag; remove deletes only the tags it has seen, so a concurrent add wins. Used for shopping carts and presence.
> - **LWW-Register**: last-writer-wins by timestamp; simple but silently drops concurrent writes and depends on clock quality.
> - **Sequence CRDTs** (RGA, Yjs, Automerge) power collaborative editors and local-first apps.
>
> Riak and Redis Enterprise (Active-Active) ship CRDTs; Figma uses CRDT-inspired, server-ordered merging. Limits: CRDTs cannot enforce global invariants like "balance ≥ 0" or "username unique"; those need coordination (a leader or consensus). Metadata (tombstones, vectors) also grows and must be garbage-collected.

> [!REMEMBER]
> - Single leader by default; async replication is fast but loses recent writes on failover.
> - Replica lag breaks read-your-writes and monotonic reads; route recent writers to the leader or pin users to replicas.
> - Failover dangers: lost writes, split brain (fence with epochs), false-positive detection.

### Check yourself
- What trade-off separates sync from async replication? :: Sync gives no data loss on failover but higher write latency and reduced availability; async is fast but can lose recent writes.
- How do you provide read-your-own-writes with lagging replicas? :: Route a user's reads of data they just modified to the leader for a window, or read from a replica that has applied the write's log position.
- What is split brain? :: Two nodes both believe they are leader and accept conflicting writes, usually after a failover with the old leader returning.
- When is multi-leader replication worthwhile? :: Multi-region low-latency writes or offline clients, accepting the need for conflict resolution.

### Flashcards
- Leader-follower replication :: All writes to leader; followers replay its log and serve reads.
- Replication lag :: Delay before a follower reflects a leader write; causes stale reads.
- Monotonic reads fix :: Pin each user to the same replica so they never go backwards in time.
- Semi-synchronous replication :: Leader waits for at least one follower ack before confirming the write.
- Failover steps :: Detect failure, elect most up-to-date follower, redirect clients and followers.
- Leaderless replication :: Clients write to and read from multiple replicas with quorums (Dynamo, Cassandra).
- Last-write-wins :: Conflict resolution keeping the highest timestamp; simple but silently drops concurrent writes.

# Sharding and partitioning
<!-- mins: 11 | tags: system-design, databases, sharding -->

> [!TLDR]
> Sharding splits rows of one dataset across machines by a shard key so writes and storage scale beyond one node. The shard key decides everything: it must have high cardinality, spread load evenly, and keep data queried together on one shard. Sharding costs you cross-shard queries, joins and transactions, plus painful resharding, so do it late and choose a scheme (logical shards, consistent hashing, range splits) that makes growth cheap.

> [!DEF] Sharding (horizontal partitioning)
> Splitting the rows of one dataset across several machines so each machine (a shard) stores and serves only its subset, letting storage and write capacity grow with the number of machines.
> *Example:* users with IDs hashing to 0-3 on four different database servers.

> [!DEF] Shard key
> The field whose value decides which shard a row belongs to; queries that include it go to one shard, queries that don't must ask every shard.
> *Example:* `user_id` for a user's orders.

> [!DEF] Hotspot (hot shard)
> A shard that receives far more traffic than the others because of the key distribution or one very popular key, so it saturates while the rest of the cluster is underused.

> [!DEF] Resharding
> Changing how data is divided among shards, for example adding machines or splitting an overloaded shard, which requires moving data while the system keeps serving traffic.

## The problem

Replication copies the same data; it scales reads, not writes or storage. When the dataset exceeds one machine's disk or the write rate exceeds one leader, you must split the data so each machine holds a subset. Each subset is a shard (partition).

> [!ANALOGY]
> Intuition: a library too big for one building splits into branches by author surname: A-F here, G-M there. Each branch handles its own books, and you need a directory to know which branch to visit.

```diagram
{"type":"flow","title":"A sharded database","gap":[175,92],"nodes":[
 {"id":"app","label":"App servers","col":0,"row":1},
 {"id":"r","label":"Shard router","sub":"key → shard map","col":1,"row":1,"hl":true},
 {"id":"cfg","label":"Config service","sub":"ZooKeeper / etcd","kind":"external","col":1,"row":0},
 {"id":"s1","label":"Shard 1","sub":"users A-F","kind":"store","col":2,"row":0},
 {"id":"s2","label":"Shard 2","sub":"users G-M","kind":"store","col":2,"row":1},
 {"id":"s3","label":"Shard 3","sub":"users N-Z","kind":"store","col":2,"row":2}],
 "edges":[{"from":"app","to":"r","label":"query(user_id)"},{"from":"cfg","to":"r","label":"shard map","style":"dashed"},
 {"from":"r","to":"s1"},{"from":"r","to":"s2","hl":true},{"from":"r","to":"s3"}],
 "groups":[{"label":"Each shard is also replicated","nodes":["s1","s2","s3"]}],
 "caption":"Queries that include the shard key go to one shard; queries without it must scatter to all."}
```

## Vertical vs horizontal partitioning

- Vertical partitioning: split by columns or tables. Put users in one DB, orders in another, or move large blob columns out. Often the first step (functional partitioning by service).
- Horizontal partitioning (sharding): split rows of the same table across machines by a shard key.

## Sharding strategies

| Strategy | How | Pros | Cons |
|---|---|---|---|
| Range-based | Key ranges per shard (user_id 1-1M on shard 1) | Efficient range scans | Hotspots on sequential keys (new IDs, timestamps all hit last shard) |
| Hash-based | shard = hash(key) mod N | Even distribution | Range queries scatter; changing N moves almost all data |
| Consistent hashing | Hash ring with virtual nodes | Even, and adding a node moves ~1/N of data | Range queries still scatter |
| Directory / lookup | A lookup service maps key -> shard | Flexible, can move individual tenants | Lookup service is critical path and must be highly available |
| Geo / entity-based | Shard by region or tenant | Data locality, compliance | Uneven sizes |

Real systems: HBase and Bigtable use range partitioning with automatic splitting; Cassandra and DynamoDB use hash partitioning on the partition key; Vitess (YouTube, Slack) uses keyspace IDs mapped to shards; many SaaS products shard by tenant ID.

## Choosing a shard key

> [!KEY] A good shard key
> 1. Has high cardinality (many distinct values).
> 2. Spreads load evenly (reads and writes).
> 3. Keeps data that is queried together on the same shard.

Examples:

- Chat messages: channel_id (all messages of a conversation together).
- E-commerce orders: customer_id (a customer's order history is one shard), not order_date (all today's writes on one shard).
- Multi-tenant SaaS: tenant_id, but large tenants may need their own shards.

## Hotspots

Even with a good key, a single key can be hot: Justin Bieber's user_id, a viral product. Mitigations:

- Add a random suffix to hot keys (key_0..key_9) to spread writes over 10 shards; reads must gather all 10.
- Isolate known heavy tenants on dedicated shards.
- Cache hot reads aggressively.

## Problems sharding introduces

> [!DEF] Scatter-gather
> A query pattern in which a request is sent to every shard (scatter) and the partial results are merged (gather); needed whenever the query does not specify the shard key, and only as fast as the slowest shard.

| Problem | Why | Mitigation |
|---|---|---|
| Cross-shard queries | Query not filtered by shard key must hit all shards (scatter-gather) | Denormalise, secondary index tables, search index |
| Cross-shard joins | Rows live on different machines | Denormalise, join in application, co-locate related data |
| Cross-shard transactions | Need 2PC or sagas | Design so transactions stay within one shard |
| Global unique IDs | Auto-increment per shard collides | Snowflake-style IDs |
| Resharding | Data growth or hot shards | Consistent hashing, pre-splitting, online migration |
| Operational complexity | Backups, schema changes x N | Tooling (Vitess, Citus) or managed DBs |

## Resharding

Hash mod N with N going from 4 to 5 moves about 80% of keys.

```diagram
{"type":"array","title":"hash mod N: going from 4 to 5 shards","rows":[
 {"label":"hash(key)","cells":[20,7,13,41,6,18,25,33,9,44]},
 {"label":"mod 4","cells":[0,3,1,1,2,2,1,1,1,0],"indices":false}],
 "steps":[
  {"note":"Ten keys spread over 4 shards with shard = hash mod 4."},
  {"rows":[{"label":"hash(key)","cells":[20,7,13,41,6,18,25,33,9,44]},{"label":"mod 4","cells":[0,3,1,1,2,2,1,1,1,0],"indices":false},
   {"label":"mod 5","cells":[0,2,3,1,1,3,0,3,4,4],"bad":[1,2,4,5,6,7,8,9],"ok":[0,3],"indices":false}],
   "note":"Add a 5th shard: 8 of 10 keys now map to a different shard. In general a key stays only if h mod 20 < 4, so about 80% move."}]}
```

> [!DEF] Logical shard
> A fixed partition of the key space that is smaller than a machine; many logical shards are mapped onto fewer physical servers, so scaling out moves whole logical shards instead of rehashing individual keys.

Approaches:

1. Many logical shards, few physical: create 1,024 logical shards upfront and map them to 4 machines. To scale, move whole logical shards to new machines. Instagram used thousands of logical shards mapped to fewer Postgres servers.
2. Consistent hashing: adding a node moves only the keys from its neighbours.
3. Automatic splitting (range-based): when a range grows too big, split it in two and move one half (Bigtable tablets, DynamoDB partitions, CockroachDB ranges).

> [!PITFALL]
> Online migration process: double-write to old and new locations, backfill historical data, verify, switch reads, stop old writes. This takes care and is why you choose a sharding scheme that minimises it.

## Worked example

A messaging DB stores 2 PB and takes 300K writes/s. One node holds about 4 TB and handles about 10K writes/s comfortably. Storage needs 2 PB x 3 replicas / 4 TB = 1,500 nodes; writes need 300K x 3 / 10K = 90 nodes. Storage is the bottleneck, so plan about 1,500 nodes. Shard key (channel_id, time_bucket) keeps conversations together while bounding partition size.

> [!INTERVIEW]
> Say the shard key and why, then pre-empt hotspots and cross-shard queries. "Shard by user_id via consistent hashing. Queries by user hit one shard. The feed by hashtag would scatter, so we maintain a separate hashtag-to-post index table."

> [!DEEP] Secondary indexes on sharded data, and why scatter-gather hurts the tail
> **Local (document-partitioned) index**: each shard indexes only its own rows. Writes stay on one shard, but a query by the indexed field must ask every shard (scatter-gather). MongoDB, Cassandra secondary indexes and Elasticsearch work this way.
>
> **Global (term-partitioned) index**: the index itself is sharded by the indexed value (all posts tagged #sunset in one index shard). Reads hit one index shard, but each write may update several index shards on other machines, usually asynchronously, so the index lags. DynamoDB global secondary indexes are eventually consistent for exactly this reason.
>
> **Scatter-gather and the tail**: a query fanned out to \( S \) shards is as slow as the slowest. If each shard has a 1% chance of a 100 ms hiccup, a 50-shard query hits one with probability \( 1 - 0.99^{50} \approx 39\% \). Fixes: avoid fan-out via a global index, hedge slow shard requests, or return partial results with a deadline.
>
> **Hot partitions**: DynamoDB splits and re-weights hot partitions automatically ("adaptive capacity"), but a single hot *item* still caps at one partition's throughput (on the order of 1,000 writes/s and 3,000 reads/s). Write sharding with suffixes is still the answer for celebrity counters.

> [!REMEMBER]
> - Replication scales reads; sharding scales writes and storage.
> - Shard key: high cardinality, even load, co-locate data queried together.
> - hash mod N moves ~all keys on resize; use logical shards, consistent hashing or range splits.

### Check yourself
- What three properties make a good shard key? :: High cardinality, even distribution of reads/writes, and co-location of data queried together.
- Why is range sharding on a timestamp a bad idea for writes? :: All new writes go to the latest range, creating a hot shard.
- How do logical shards make resharding easier? :: Many logical shards are mapped to fewer machines; scaling moves whole logical shards without rehashing keys.
- What is scatter-gather and when does it happen? :: Querying all shards and merging results, when a query does not include the shard key.
- How do you relieve a single hot key on writes? :: Salt it with a suffix to spread across shards, and aggregate on read.

### Flashcards
- Sharding :: Horizontal partitioning of rows across machines by a shard key; scales writes and storage.
- Range sharding :: Contiguous key ranges per shard; good range scans, risk of sequential-key hotspots.
- Hash sharding :: hash(key) picks the shard; even spread, but range queries scatter.
- Directory-based sharding :: Lookup service maps keys to shards; flexible but must be highly available.
- Hash mod N resharding cost :: Going from N to N+1 moves about N/(N+1) of keys.
- Logical shards :: Many fixed virtual shards mapped onto fewer physical nodes, moved as units.
- Vitess :: Sharding middleware for MySQL built at YouTube, used by Slack and others.

# Consistent hashing in depth
<!-- mins: 9 | tags: system-design, consistent-hashing, sharding -->

> [!TLDR]
> Consistent hashing places nodes and keys on the same hash ring; each key belongs to the first node clockwise. Adding or removing a node moves only about 1/N of keys instead of nearly all of them. Virtual nodes (many ring positions per machine) even out load and spread a failed node's keys across many survivors.

> [!DEF] Consistent hashing
> A way of assigning keys to nodes in which both are hashed onto the same circular number range and each key belongs to the next node found by moving clockwise, so adding or removing one of \( N \) nodes reassigns only about \( 1/N \) of the keys.

> [!DEF] Hash ring
> The circular space of hash values used by consistent hashing, where the largest value wraps around to zero; node and key positions on it decide ownership.
> *Example:* the range 0 to \( 2^{32}-1 \) drawn as a circle.

> [!DEF] Virtual node (vnode)
> One of many positions a single physical machine occupies on a hash ring; giving each machine hundreds of small arcs instead of one big one evens out load and spreads a failed machine's keys over many survivors.

## The problem

You route keys to N cache or storage nodes with node = hash(key) mod N. When a node is added or fails, N changes and almost every key maps to a different node. For a cache, that means a near-total miss storm; for a datastore, moving nearly all data.

> [!KEY]
> Consistent hashing makes adding or removing a node move only about 1/N of the keys.

> [!ANALOGY]
> Picture houses around a circular road, each served by the next fire station clockwise. Build a new station and only the houses between it and the previous station switch; everyone else keeps their station.

## The ring

1. Hash space is a circle, for example 0 to 2^32 - 1.
2. Each node is placed on the ring at hash(node_id).
3. Each key is placed at hash(key) and belongs to the first node clockwise from it.

```diagram
{"type":"graph","title":"Hash ring 0-99 (clockwise from the top)","unit":88,"nodes":[
 {"id":"A","x":3.97,"y":0.48},{"id":"k1","x":5,"y":2.5},{"id":"B","x":3.97,"y":4.52},{"id":"k4","x":3.27,"y":4.88},{"id":"E","x":2.5,"y":5},
 {"id":"k2","x":1.03,"y":4.52},{"id":"C","x":0.12,"y":3.27},{"id":"D","x":1.03,"y":0.48},{"id":"k3","x":1.73,"y":0.12}],
 "edges":[{"from":"A","to":"k1","bend":-48,"dim":true},{"from":"k1","to":"B","bend":-48,"dim":true},{"from":"B","to":"k4","bend":-5,"dim":true},{"from":"k4","to":"k2","bend":-48,"dim":true},
  {"from":"k2","to":"C","bend":-22,"dim":true},{"from":"C","to":"D","bend":-84,"dim":true},{"from":"D","to":"k3","bend":-5,"dim":true},{"from":"k3","to":"A","bend":-48,"dim":true}],
 "dim":["E"],"notes":{"A":"10","k1":"25","B":"40","k4":"45","k2":"60","C":"70","D":"90","k3":"95","E":""},
 "steps":[
  {"hl":["A","B","C","D"],"note":"Nodes A, B, C, D are hashed onto the ring at 10, 40, 70, 90. Keys k1..k4 are hashed onto the same ring."},
  {"hl":["k1","B"],"edges":[{"from":"A","to":"k1","bend":-48,"dim":true},{"from":"k1","to":"B","bend":-48,"hl":true,"directed":true},{"from":"B","to":"k4","bend":-5,"dim":true},{"from":"k4","to":"k2","bend":-48,"dim":true},{"from":"k2","to":"C","bend":-22,"dim":true},{"from":"C","to":"D","bend":-84,"dim":true},{"from":"D","to":"k3","bend":-5,"dim":true},{"from":"k3","to":"A","bend":-48,"dim":true}],
   "note":"Ownership rule: walk clockwise from the key to the first node. k1 (25) belongs to B (40)."},
  {"hl":["k4","k2","C","k3","A"],"edges":[{"from":"A","to":"k1","bend":-48,"dim":true},{"from":"k1","to":"B","bend":-48,"dim":true},{"from":"B","to":"k4","bend":-5,"dim":true},{"from":"k4","to":"k2","bend":-48,"hl":true,"directed":true},{"from":"k2","to":"C","bend":-22,"hl":true,"directed":true},{"from":"C","to":"D","bend":-84,"dim":true},{"from":"D","to":"k3","bend":-5,"dim":true},{"from":"k3","to":"A","bend":-48,"hl":true,"directed":true}],
   "note":"k4 (45) and k2 (60) both belong to C (70). k3 (95) wraps past 99 to A (10)."},
  {"dim":[],"hl":["E","k4"],"notes":{"A":"10","k1":"25","B":"40","k4":"45","E":"50 new","k2":"60","C":"70","D":"90","k3":"95"},
   "edges":[{"from":"A","to":"k1","bend":-48,"dim":true},{"from":"k1","to":"B","bend":-48,"dim":true},{"from":"B","to":"k4","bend":-5,"dim":true},{"from":"k4","to":"E","bend":-5,"hl":true,"directed":true},{"from":"E","to":"k2","bend":-22,"dim":true},{"from":"k2","to":"C","bend":-22,"dim":true},{"from":"C","to":"D","bend":-84,"dim":true},{"from":"D","to":"k3","bend":-5,"dim":true},{"from":"k3","to":"A","bend":-48,"dim":true}],
   "note":"Add node E at 50. Only keys in (40, 50] move, here just k4, from C to E. k1, k2, k3 do not move at all."}]}
```

Adding node E at 50: only keys in (40, 50], previously owned by C, move to E. Everything else stays. Removing B: only B's keys (10, 40] move, to C.

## Virtual nodes

With few nodes, random positions leave uneven arcs; one node might own 40% of the ring. And when a node leaves, its entire load dumps onto one neighbour.

Fix: each physical node gets many positions (virtual nodes or tokens), e.g. hash("A#1"), hash("A#2"), ... hash("A#200").

Effects:

- Load evens out statistically (more samples means arcs average out).
- When a node fails, its many small arcs are spread across many other nodes, not one neighbour.
- Heterogeneous hardware: a node with 2x capacity gets 2x the vnodes.

## Worked example

Four nodes, each with 3 vnodes, ring 0-99 for readability:

| Vnode positions | Owner |
|---|---|
| 5, 42, 77 | A |
| 18, 55, 91 | B |
| 27, 63, 84 | C |
| 12, 35, 70 | D |

Sorted ring: 5A 12D 18B 27C 35D 42A 55B 63C 70D 77A 84C 91B.

Key hash 30 goes to next position 35, owned by D. Key hash 93 wraps to 5, owned by A.

Now remove C (27, 63, 84). Keys in (18, 27] go to D (35); keys in (55, 63] go to D (70); keys in (77, 84] go to B (91). C's load is shared by D and B, not dumped on one node. Other keys don't move.

```diagram
{"type":"bars","title":"Share of the ring owned (vnode example)","unit":"%","items":[
 {"label":"A","value":28},{"label":"B","value":26},{"label":"C","value":24},{"label":"D","value":22}],
 "steps":[
  {"note":"With 3 vnodes each, arcs add up to 28 / 26 / 24 / 22%: uneven but bounded. More vnodes per node shrink the spread."},
  {"items":[{"label":"A","value":28},{"label":"B","value":33,"hl":true,"note":"+7"},{"label":"C","value":0,"note":"removed"},{"label":"D","value":39,"hl":true,"note":"+9 +8"}],
   "note":"Remove C: its three small arcs go to the next vnode clockwise, D, D and B. A keeps all its keys."}]}
```

Lookup implementation: keep vnode positions in a sorted array; find the owner with binary search (upper bound) in O(log V).

## Replication on the ring

> [!DEF] Replication factor
> The number of copies of each piece of data a distributed store keeps on different machines.
> *Example:* replication factor 3 means each key lives on three nodes, so two can fail without losing it.

For replication factor 3, a key is stored on the first 3 distinct physical nodes clockwise (skipping vnodes of a node already chosen). This is how Dynamo and Cassandra place replicas; the list is the key's preference list.

## Who uses it

- Amazon Dynamo (2007 paper) and DynamoDB's lineage.
- Apache Cassandra (token ring, vnodes via num_tokens).
- Memcached client libraries (ketama) for distributing keys over cache servers.
- Discord for routing guilds to session servers; many load balancers for sticky routing (Envoy ring hash, Maglev hashing at Google).

> [!DEF] Rendezvous hashing (highest random weight hashing)
> A key-to-node assignment method that, for each key, computes a score hash(key, node) for every node and picks the node with the highest score; removing a node only moves the keys that node owned, with no ring needed.

Alternatives: rendezvous (highest random weight) hashing, which scores every node per key and picks the max (simple, no ring, O(N) per lookup); jump consistent hash (Google), fast and memory-free but only supports adding/removing at the end. Redis Cluster uses fixed hash slots (16,384) assigned to nodes, a directory-like approach rather than a ring.

## Pitfalls

> [!PITFALL]
> - Too few vnodes leads to imbalance; too many increases metadata and rebalancing work. Hundreds per node is typical in caches; Cassandra 4.0 defaults to 16 tokens with a smarter allocation algorithm.
> - Consistent hashing balances keys, not load: a hot key still lands on one node.
> - Membership must be agreed upon by all clients (via gossip, a config service like ZooKeeper, or a coordinator), otherwise clients route the same key to different nodes.

> [!INTERVIEW]
> Expect "how do you distribute keys across cache nodes so adding a node is cheap?". Draw the ring, explain clockwise ownership, then virtual nodes. Quantify: "adding the 11th node moves about 1/11 of keys instead of about 90%."

> [!DEEP] How even is "even"? Variance, bounded loads, and the alternatives
> With one random position per node, arc lengths are very uneven: the largest of \( N \) arcs is about \( \frac{\ln N}{N} \) of the ring, i.e. roughly \( \ln N \) times the fair share. With \( V \) virtual nodes per machine, each machine's share is a sum of \( V \) arcs, so its relative standard deviation shrinks roughly as \( 1/\sqrt{V} \): 100 vnodes gives about ±10%, 1,000 about ±3%.
>
> **Consistent hashing with bounded loads** (Mirrokni, Thorup, Zadimoghaddam, 2018): cap every node at \( (1+\varepsilon) \) times the average load; a key whose node is full overflows to the next node clockwise. It keeps movement small while bounding hot spots; Vimeo used it for video caching and HAProxy implements it ("hash-balance-factor").
>
> **Jump consistent hash** (Lamping and Veach, Google, 2014) needs no ring or memory, runs in \( O(\ln N) \), and gives near-perfect balance, but nodes must be numbered 0..N-1 and can only be added or removed at the end, so it suits sharded storage with planned growth rather than caches with random failures. **Rendezvous hashing** handles arbitrary removal and needs no vnodes, at \( O(N) \) per lookup (fine for tens of nodes). **Maglev hashing** builds a fixed lookup table for O(1) lookups with near-perfect balance and slightly more movement.

> [!REMEMBER]
> - Key → first node clockwise; adding or removing a node moves only ~1/N of keys.
> - Virtual nodes even out load, spread failures, and allow weighting by capacity.
> - It balances keys, not hot keys; all clients must agree on ring membership.

### Check yourself
- Why does hash mod N fail when nodes change? :: Changing N changes the result for almost every key, so nearly all keys move.
- How is a key's owner found on the ring? :: Hash the key and walk clockwise to the first node position (binary search over sorted positions).
- Two benefits of virtual nodes? :: More even load distribution, and a failed node's load spreads across many nodes; also supports weighting by capacity.
- How are replicas placed with consistent hashing? :: On the next R distinct physical nodes clockwise from the key.
- Does consistent hashing solve hot keys? :: No, it balances key counts; a single hot key still maps to one node.

### Flashcards
- Consistent hashing key movement :: Adding/removing a node moves about K/N keys instead of nearly all.
- Ring ownership rule :: A key belongs to the first node clockwise from hash(key).
- Virtual nodes :: Many ring positions per physical node to even out load and spread failover.
- Preference list :: The ordered set of N distinct nodes clockwise from a key that store its replicas.
- Rendezvous hashing :: For each key, pick the node with highest hash(key, node); minimal movement, O(N) lookup.
- Redis Cluster distribution :: 16,384 fixed hash slots assigned to nodes, not a ring.

# CAP, PACELC, consistency models, and quorums
<!-- mins: 11 | tags: system-design, cap, consistency, quorum -->

> [!TLDR]
> When replicas cannot talk (a partition), a system must either refuse some requests (CP) or answer with possibly stale data (AP); that is CAP. PACELC adds that even without partitions, stronger consistency costs latency. Pick a consistency model per data type (linearizable for usernames and money, eventual for likes), and use quorums (R + W > N) to tune leaderless stores.

> [!DEF] Network partition
> A network failure that splits a cluster into groups of nodes that cannot communicate with each other, although each group may still be running and reachable by some clients.

> [!DEF] CAP theorem
> A result about replicated data stating that, while a network partition is happening, a system cannot be both consistent (every read sees the latest write) and available (every working node answers); it must give up one of the two until the partition heals.

> [!DEF] PACELC theorem
> An extension of CAP: if there is a Partition, choose Availability or Consistency; Else, in normal operation, choose lower Latency or stronger Consistency, because keeping replicas in agreement requires waiting for them.

> [!DEF] Quorum
> The minimum number of replicas that must acknowledge an operation for it to count as successful. With \( N \) replicas, write quorum \( W \) and read quorum \( R \), choosing \( R + W > N \) guarantees every read contacts at least one replica that has the latest acknowledged write.
> *Example:* \( N=3, W=2, R=2 \).

## The problem

Once data lives on several machines connected by a network, the network can fail. When replicas can't talk to each other, a system must choose: refuse some requests to stay correct, or answer and risk returning stale or conflicting data. CAP formalises this choice; PACELC extends it to normal operation.

## CAP theorem

> [!DEF] Linearizability (strong consistency)
> A consistency guarantee that a replicated system behaves as if there were a single copy of the data: once a write has completed, every read that starts afterwards returns that value or a newer one.

- Consistency (C): every read sees the most recent write (linearizability), as if there were one copy.
- Availability (A): every request to a non-failed node gets a non-error response.
- Partition tolerance (P): the system keeps working despite lost or delayed messages between nodes.

> [!KEY]
> Network partitions are not optional in distributed systems; they happen. So the real choice is: during a partition, choose C or A.

```diagram
{"type":"flow","title":"A partition between two regions","gap":[180,92],"nodes":[
 {"id":"c1","label":"Client 1","sub":"writes x = 2","kind":"actor","col":0,"row":0},
 {"id":"a","label":"Replica A","sub":"x = 2","kind":"store","col":0,"row":1},
 {"id":"b","label":"Replica B","sub":"x = 1 (stale)","kind":"store","col":2,"row":1,"hl":true},
 {"id":"c2","label":"Client 2","sub":"reads x","kind":"actor","col":2,"row":0},
 {"id":"x","label":"link down","kind":"note","col":1,"row":1}],
 "edges":[{"from":"c1","to":"a"},{"from":"c2","to":"b"},{"from":"a","to":"x","style":"dashed","dir":"none"},{"from":"x","to":"b","style":"dashed","dir":"none"}],
 "groups":[{"label":"Region 1","nodes":["c1","a"]},{"label":"Region 2","nodes":["c2","b"]}],
 "steps":[
  {"note":"Client 1 writes x = 2 in Region 1, but the link is down, so Replica B still has x = 1. Client 2 now asks B for x."},
  {"nodes":[{"id":"c1","label":"Client 1","sub":"writes x = 2","kind":"actor","col":0,"row":0},{"id":"a","label":"Replica A","sub":"x = 2","kind":"store","col":0,"row":1},{"id":"b","label":"Replica B","sub":"refuses / blocks","kind":"store","col":2,"row":1,"bad":true},{"id":"c2","label":"Client 2","sub":"gets an error","kind":"actor","col":2,"row":0},{"id":"x","label":"link down","kind":"note","col":1,"row":1}],
   "note":"CP choice: B refuses (or blocks) the read. Correct, but unavailable on the minority side."},
  {"nodes":[{"id":"c1","label":"Client 1","sub":"writes x = 2","kind":"actor","col":0,"row":0},{"id":"a","label":"Replica A","sub":"x = 2","kind":"store","col":0,"row":1},{"id":"b","label":"Replica B","sub":"answers x = 1","kind":"store","col":2,"row":1,"hl":true},{"id":"c2","label":"Client 2","sub":"gets stale x = 1","kind":"actor","col":2,"row":0},{"id":"x","label":"link down","kind":"note","col":1,"row":1}],
   "note":"AP choice: B returns x = 1. Available, but inconsistent until the partition heals and replicas reconcile."}]}
```

| Choice | Behaviour in partition | Examples | Good for |
|---|---|---|---|
| CP | Minority side rejects requests | ZooKeeper, etcd, HBase, Spanner, MongoDB (majority writes) | Locks, leader election, money, inventory |
| AP | All sides answer, reconcile later | Cassandra, DynamoDB (default eventual reads), Riak, CouchDB, DNS | Shopping carts, likes, feeds, presence |

> [!PITFALL]
> Common misconception: "CA systems" exist. A single-node DB is CA only because it has no partitions to tolerate; once distributed, you cannot opt out of P.

## PACELC

CAP only describes partitions, which are rare. PACELC says: if Partition, choose Availability or Consistency; Else (normal operation), choose Latency or Consistency.

Even with a healthy network, strong consistency costs latency because writes must reach multiple replicas (possibly across regions) before acknowledgement.

```diagram
{"type":"compare","title":"PACELC: the two everyday profiles","cols":[
 {"title":"PA / EL","points":["Partition: keep answering","Normal: answer from nearest replica","Conflicts reconciled later","Cassandra, DynamoDB defaults"],"verdict":"Fast and available, eventually consistent"},
 {"title":"PC / EC","points":["Partition: minority refuses","Normal: wait for majority/consensus","Reads see latest write","Spanner, CockroachDB, etcd"],"verdict":"Always correct, pays latency","hl":true}]}
```

| System | PACELC | Meaning |
|---|---|---|
| Cassandra, DynamoDB (defaults) | PA/EL | Available in partitions, low latency normally |
| Spanner, CockroachDB | PC/EC | Consistent always, pays latency |
| MongoDB (typical config) | PC/EC-ish | Majority writes, primary reads |
| PNUTS (Yahoo) | PC/EL | Per-record master gives order; reads from local replicas may be stale for low latency |

PACELC is more useful than CAP in interviews because it covers the everyday latency cost.

## Consistency models (strongest to weakest)

> [!DEF] Consistency model
> A contract between a data store and its users that states which values a read is allowed to return when data is replicated and accessed concurrently; stronger models allow fewer surprising results but cost more latency or availability.

> [!DEF] Eventual consistency
> A weak consistency model that only promises that if writes stop, all replicas will eventually converge to the same value; until then, reads may return stale data.
> *Example:* a like count that shows 1,203 on one refresh and 1,201 on the next.

| Model | Guarantee | Example need |
|---|---|---|
| Linearizable (strong) | Operations appear instantaneous in real-time order; read sees latest write | Leader election, unique username claim, balances |
| Sequential | All nodes see operations in the same order (not necessarily real-time) | Replicated state machines, total-order broadcast |
| Causal | Causally related operations seen in order (reply after question); concurrent ones may differ | Comments, chat |
| Read-your-writes | A user always sees their own writes | Profile edits |
| Monotonic reads | A user never sees older data after newer | Timelines |
| Eventual | If writes stop, replicas converge eventually | Like counts, view counts, DNS |

> [!KEY]
> You can mix: strong consistency for the payment ledger, eventual for the like counter. Saying "this data needs X because Y" per data type is a strong interview signal.

## Quorums

In leaderless (Dynamo-style) systems with N replicas:

- A write succeeds after W replicas acknowledge.
- A read queries R replicas and returns the value with the newest version.
- If R + W > N, every read set overlaps every write set in at least one replica, so the read sees the latest acknowledged write (with caveats: sloppy quorums, concurrent writes, and clock-based versioning can still produce anomalies).

```diagram
{"type":"array","title":"N = 3, W = 2, R = 2","rows":[{"label":"replicas","cells":["v1","v1","v1"]}],
 "steps":[
  {"rows":[{"label":"replicas","cells":["v1","v1","v1"]}],"note":"Three replicas all hold version 1 of the key."},
  {"rows":[{"label":"replicas","cells":["v2","v2","v1"],"hl":[0,1],"dim":[2]}],"note":"Write v2 with W = 2: replicas 0 and 1 acknowledge, so the write succeeds. Replica 2 is slow and still has v1."},
  {"rows":[{"label":"replicas","cells":["v2","v2","v1"],"ok":[1],"bad":[2]}],"window":{"row":0,"from":1,"to":2,"label":"read set R = 2"},"note":"Read with R = 2 from replicas 1 and 2. Because R + W = 4 > 3, at least one of them (replica 1) has v2. Return the newest version."},
  {"rows":[{"label":"replicas","cells":["v2","v2","v2"],"ok":[2]}],"note":"Read repair: the reader noticed replica 2 was stale and wrote v2 back to it."}]}
```

| N, W, R | Behaviour |
|---|---|
| 3, 2, 2 | Balanced; tolerates 1 node down for reads and writes. Common default |
| 3, 3, 1 | Fast reads; writes fail if any replica is down |
| 3, 1, 3 | Fast writes; reads need all |
| 3, 1, 1 | Fastest, eventual consistency only |

Cassandra exposes this per query as consistency levels: ONE, QUORUM, ALL, LOCAL_QUORUM (quorum within the local datacenter, avoiding cross-region latency).

## Repairing divergence

- Read repair: when a read sees a stale replica, write the newest value back to it.
- Hinted handoff: if a target replica is down, another node stores the write with a hint and forwards it later (sloppy quorum).
- Anti-entropy: background comparison of replicas using Merkle trees to find and sync differing ranges efficiently.
- Conflict resolution: last-write-wins by timestamp (simple, can lose writes), vector clocks (detect concurrent versions, let app merge, as in the Dynamo paper's shopping cart), or CRDTs.

## Worked example

A global shopping cart: Amazon chose AP because rejecting "add to cart" loses revenue. Concurrent edits are merged (union of items), occasionally resurrecting a deleted item, which was an accepted cost. Contrast with seat booking: selling one seat twice is unacceptable, so booking uses a CP store or a single-leader DB with transactions.

> [!INTERVIEW]
> Don't recite CAP. Apply it per feature: "Messages: AP with eventual consistency, since availability matters more and ordering is per-channel. Username registration: needs linearizability, so it goes through the single-leader SQL DB with a unique constraint." Mention PACELC when discussing multi-region latency.

> [!DEEP] Linearizability vs serializability, and clocks you can trust
> These two words sound alike and are constantly confused:
> - **Linearizability** is about *single objects* and *real time*: once a write completes, every later read (in wall-clock order) sees it. It is a recency guarantee, the C in CAP.
> - **Serializability** is about *transactions over many objects*: the outcome equals *some* serial order of the transactions, which need not match real time. A serializable DB may legally let a read-only transaction see a slightly old snapshot.
> - **Strict serializability** (external consistency) is both: a serial order that respects real time. Spanner provides it; that is what TrueTime's commit wait buys.
>
> **Why "newest version" is hard**: physical clocks drift (NTP keeps error to roughly milliseconds, worse under load), so last-write-wins by timestamp can drop a write that truly came later. **Lamport clocks** give a total order consistent with causality but lose wall-clock meaning. **Vector clocks** detect concurrency exactly but grow with the number of writers. **Hybrid logical clocks** (Kulkarni et al., 2014) combine a physical timestamp with a logical counter: they stay within the clock-skew bound of real time, fit in 64 bits, and never go backwards across causally related events. CockroachDB and YugabyteDB use HLCs for MVCC timestamps.
>
> **Quorum caveats**: R + W > N is not linearizable by itself. With concurrent reads during a write, one reader can see the new value and a later reader the old one, unless readers perform read repair synchronously before returning (as in the ABD algorithm). Sloppy quorums (hinted handoff) also break the overlap guarantee during failures.

> [!REMEMBER]
> - During a partition: refuse (CP) or answer stale (AP); without one: latency vs consistency (PACELC).
> - Choose the consistency model per data type and say why.
> - R + W > N makes read and write sets overlap; repair with read repair, hinted handoff, Merkle trees.

### Check yourself
- Why is "choose 2 of 3" a misleading reading of CAP? :: Partitions are unavoidable in distributed systems, so the real choice is C vs A during a partition.
- What does PACELC add? :: Even without partitions, there is a trade-off between latency and consistency.
- With N=3, which R and W give strong overlap and tolerate one node failure? :: W=2, R=2 (R+W=4 > 3).
- Name three mechanisms that repair replica divergence. :: Read repair, hinted handoff, anti-entropy with Merkle trees.
- Give one feature needing linearizability and one fine with eventual consistency. :: Unique username claim or seat booking vs like counts or view counts.

### Flashcards
- CAP in practice :: During a network partition choose consistency (reject some requests) or availability (serve possibly stale data).
- PACELC :: If Partition: A or C; Else: Latency or Consistency.
- Quorum condition :: R + W > N guarantees read and write sets overlap.
- Cassandra LOCAL_QUORUM :: Quorum within the local datacenter to avoid cross-region latency.
- Linearizability :: Every operation appears to take effect atomically at a point between its start and end; reads see latest write.
- Causal consistency :: Causally related writes are seen in order by everyone; concurrent writes may be seen in different orders.
- Hinted handoff :: A stand-in node holds writes for a down replica and delivers them when it recovers.
- Merkle tree anti-entropy :: Compare hash trees of key ranges to find and sync only differing data.

# Indexes and denormalization for read-heavy systems
<!-- mins: 9 | tags: system-design, databases, indexes, denormalization -->

> [!TLDR]
> Indexes turn full scans into O(log n) lookups at the cost of slower writes and more storage; design them from access patterns (equality columns first, then range/sort). When even indexed joins are too slow, denormalise: store data in the shape reads need and keep copies in sync with transactions, events or CDC. CQRS is that idea as an architecture.

> [!DEF] Database index
> A separate data structure, usually a B-tree kept sorted by one or more columns, that maps column values to the rows containing them, so the database can find matching rows without scanning the whole table.
> *Example:* an index on `email` makes `WHERE email = 'kim@x.com'` a few page reads instead of a full scan.

> [!DEF] Composite index
> An index on several columns in a fixed order, sorted by the first column, then by the second within equal first values, and so on; it can serve queries that filter on a leading prefix of those columns.
> *Example:* an index on (user_id, created_at) serves "user 42's posts, newest first".

> [!DEF] Normalization
> Organising relational data so each fact is stored in exactly one place, splitting it into separate tables linked by keys, which makes updates simple but requires joins to read related data together.

> [!DEF] Denormalization
> Deliberately storing duplicate or precomputed copies of data in the shape a read needs, so reads avoid joins or aggregation, at the cost of updating every copy on writes.
> *Example:* storing `author_name` on every post row.

## The problem

Most products read far more than they write (often 10:1 to 1000:1). A query that scans 100 million rows takes seconds; the same query via an index takes milliseconds. When even indexed queries are too slow because they need joins across tables or shards, you precompute and store data in the shape reads need: denormalisation.

> [!ANALOGY]
> An index is the index at the back of a textbook: a sorted list of terms with page numbers. Denormalisation is a cheat sheet: the same facts copied into exactly the layout you need for the exam, which you must rewrite whenever the textbook changes.

## Indexes: the mechanism

An index is a separate sorted data structure mapping column values to row locations. Most relational databases use B+ trees: a balanced tree with high fan-out (hundreds of keys per node), so even a billion rows need only 3 to 5 levels, each one page read.

```diagram
{"type":"tree","title":"B+ tree lookup: email = 'kim@…'","root":{"id":"r","label":"[ m ]","children":[
 {"id":"l1","label":"[ d | h ]","children":[{"id":"a","label":"a..d"},{"id":"c","label":"d..h"},{"id":"k","label":"h..m"}]},
 {"id":"l2","label":"[ r | v ]","children":[{"id":"n","label":"m..r"},{"id":"t","label":"r..v"},{"id":"x","label":"v..z"}]}]},
 "steps":[
  {"hl":["r"],"note":"Root page: 'kim' < m, so follow the left pointer."},
  {"hl":["r","l1"],"note":"Internal page: 'kim' ≥ h, so follow the rightmost pointer."},
  {"hl":["r","l1","k"],"ok":["k"],"note":"Leaf page h..m holds 'kim' and the row's primary key. Three page reads; with fan-out ~500, four levels cover 500^4 ≈ 6 × 10^10 keys."}]}
```

> [!DEF] Covering index
> An index that contains every column a particular query needs, so the database can answer the query from the index alone without reading the table rows.

| Index type | What | Example |
|---|---|---|
| Primary / clustered | Table rows stored in key order (InnoDB) | id |
| Secondary | Separate tree pointing to primary key or row | email |
| Composite | Index on (a, b, c); usable for prefixes a, (a,b), (a,b,c) | (user_id, created_at) |
| Covering | Index includes all queried columns, so no table lookup | INCLUDE columns in Postgres |
| Unique | Enforces no duplicates | username |
| Hash | Equality only | memory engines |
| Inverted / GIN | Element to rows, for arrays, JSON, full-text | tags, search |
| Geospatial (R-tree, GiST) | Spatial ranges | locations |

## Composite index order matters

Query: "latest 20 posts by user 42".

```sql
SELECT * FROM posts
WHERE user_id = 42
ORDER BY created_at DESC
LIMIT 20;
```

An index on (user_id, created_at) jumps to user 42's section, already sorted by time, and reads 20 entries. An index on (created_at, user_id) cannot do that efficiently. Rule: equality columns first, then range/sort columns.

```diagram
{"type":"matrix","title":"Leaf entries of index (user_id, created_at)","cols":["user_id","created_at","row"],
 "values":[[41,"2024-09-30","r88"],[42,"2024-10-02","r17"],[42,"2024-10-05","r93"],[42,"2024-10-09","r12"],[43,"2024-09-01","r55"],[43,"2024-10-07","r40"]],
 "hl":[[1,0],[1,1],[2,0],[2,1],[3,0],[3,1]],"caption":"All of user 42's entries are contiguous and already time-ordered: seek once, read backwards 20 entries, done."}
```

## The cost of indexes

> [!DEF] Write amplification
> The ratio of the data a storage system actually writes to the data the application asked it to write, caused by extra work such as updating indexes, logging, or rewriting files during compaction.
> *Example:* one insert into a table with 6 indexes updates 7 B-trees.

| Benefit | Cost |
|---|---|
| Reads go from O(n) scan to O(log n) | Every insert/update must update every index (write amplification) |
| Enforces uniqueness | Extra storage, sometimes as large as the table |
| Enables sorted reads, covering queries | More indexes means slower writes and more memory pressure |

> [!KEY]
> For write-heavy tables, keep indexes minimal. For read-heavy, index every frequent access pattern.

## Denormalization

Normalisation stores each fact once (no duplication, easy updates, needs joins). Denormalisation duplicates data so reads avoid joins.

Examples:

- Store author_name on each post row so feed rendering doesn't join users.
- Store like_count on the post instead of COUNT(*) over likes on each read.
- Precomputed timelines: a list of post IDs per user (fan-out on write).
- Materialised views: the DB stores a query result and refreshes it.

| Normalised | Denormalised |
|---|---|
| One source of truth | Several copies to keep in sync |
| Writes simple and cheap | Writes update multiple places |
| Reads need joins | Reads are single lookups |
| Good for OLTP with complex updates | Good for read-heavy, sharded, NoSQL |

## Keeping denormalised data in sync

- Update copies in the same transaction (only if on the same DB/shard).
- Asynchronously via events or CDC: write the source, publish a change event, consumers update derived copies. Eventually consistent.
- Accept staleness for cosmetic data (an author's old display name on old posts may be acceptable, or not, depending on product).

## Counters at scale

like_count with UPDATE posts SET likes = likes + 1 on a viral post causes row lock contention. Options: buffer increments in Redis (INCR) and flush periodically; shard the counter into N sub-counters summed on read; accept approximate counts.

## CQRS

> [!DEF] Command Query Responsibility Segregation (CQRS)
> An architecture pattern that uses one model and store for writes (commands) and one or more separate, read-optimised models for queries, kept up to date from the write side through change events.

Command Query Responsibility Segregation: separate write model (normalised, transactional) from read models (denormalised, possibly in different stores like Elasticsearch or Redis), connected by events. This is denormalisation as an architecture. It adds eventual consistency and complexity, so use it when read and write shapes differ greatly.

```diagram
{"type":"flow","title":"CQRS: one write model, many read models","gap":[175,90],"nodes":[
 {"id":"cmd","label":"Commands","sub":"place order, edit","kind":"actor","col":0,"row":0},
 {"id":"w","label":"Write DB","sub":"normalised, ACID","kind":"store","col":1,"row":0,"hl":true},
 {"id":"bus","label":"Change events","sub":"CDC / outbox","kind":"queue","col":2,"row":0},
 {"id":"es","label":"Search index","kind":"store","col":2,"row":1},
 {"id":"rd","label":"Redis views","kind":"cache","col":1,"row":1},
 {"id":"q","label":"Queries","kind":"actor","col":0,"row":1}],
 "edges":[{"from":"cmd","to":"w"},{"from":"w","to":"bus","style":"dashed"},{"from":"bus","to":"es","style":"dashed"},{"from":"bus","to":"rd","style":"dashed"},
 {"from":"q","to":"rd"},{"from":"q","to":"es","bend":30}],
 "caption":"Writes stay simple and transactional; each read model is shaped for one query and lags by the event delay."}
```

## Worked example

An e-commerce product page needs product details, seller name, average rating, and review count. Normalised: 4 joins plus an aggregate per page view at 30K views/s. Denormalised: a product_view document holding all of it, updated by events when reviews or seller data change, cached in Redis. Page view becomes one key lookup; rating may lag by seconds, which is acceptable.

> [!INTERVIEW]
> When you name a table, also name its index from the access pattern. When the interviewer says "reads are 100x writes", reach for denormalisation, precomputation, and caches, and explain how copies stay in sync.

> [!DEEP] What the query planner actually does with your index
> - **Selectivity decides**: if a predicate matches more than a few percent of rows, a sequential scan beats random index lookups, and the planner (using table statistics) will ignore your index. Indexes on low-cardinality columns (status, boolean) rarely help unless *partial*: `CREATE INDEX ... WHERE status = 'pending'` indexes only the rare rows you query.
> - **Index-only scans**: a covering index answers the query without touching the table. In Postgres this also needs the visibility map to say pages are all-visible (MVCC), which is why vacuuming affects read speed.
> - **Secondary index cost in InnoDB**: secondary leaves store the *primary key*, not a row pointer, so a secondary lookup is two B-tree descents. A long primary key (e.g. a UUID string) bloats every secondary index; random UUIDv4 keys also scatter inserts across the clustered index, causing page splits. Time-ordered IDs (UUIDv7, Snowflake) fix this.
> - **Write amplification math**: a table with 6 indexes does 7 B-tree updates per insert. At 10K inserts/s that is 70K page modifications/s, often the real reason write-heavy tables fall over.
> - **Materialised view maintenance**: Postgres `REFRESH MATERIALIZED VIEW` recomputes the whole view; incremental view maintenance (Materialize, RisingWave, Oracle fast refresh) updates it from deltas, which is CQRS done by the database.

> [!REMEMBER]
> - Index from access patterns: equality columns first, then range/sort; covering indexes skip the table.
> - Every index speeds reads and slows every write.
> - Denormalise for read-heavy paths and own the sync story: same transaction, events/CDC, or accepted staleness.

### Check yourself
- Why is (user_id, created_at) the right index for a user's latest posts? :: Equality on user_id narrows to one contiguous section already sorted by created_at, so LIMIT reads only the needed rows.
- What is the main cost of adding indexes? :: Slower writes and extra storage, since every write updates every index.
- How do you keep denormalised copies consistent across services? :: Publish change events or use CDC; consumers update copies asynchronously (eventual consistency).
- How do you avoid contention on a hot counter row? :: Buffer increments in Redis and flush, or shard the counter into sub-counters summed on read.

### Flashcards
- B+ tree index depth :: High fan-out keeps even billions of rows within 3-5 levels.
- Composite index rule :: Equality columns first, then range/sort columns; usable by leftmost prefixes.
- Covering index :: Index containing all columns the query needs, avoiding table lookups.
- Denormalization :: Duplicating data in read-shaped form to avoid joins, at the cost of write complexity.
- Materialized view :: Stored precomputed query result refreshed by the database.
- CQRS :: Separate write model and denormalised read models kept in sync via events.
- Sharded counter :: Split a hot counter into N rows/keys incremented randomly and summed on read.

# Message queues, pub/sub, and Kafka
<!-- mins: 13 | tags: system-design, queues, kafka, messaging -->

> [!TLDR]
> A message queue lets producers record "this happened" and return immediately while consumers work at their own pace: decoupling, buffering, retries and fan-out, at the cost of eventual consistency and duplicates. Kafka is a partitioned, replicated, replayable log: order holds only within a partition, parallelism per consumer group is capped by partition count, and delivery is at-least-once, so consumers must be idempotent.

> [!DEF] Message queue
> A durable buffer between services: producers append messages to it and return immediately, and consumers take messages off and process them at their own pace, with each message normally handled by one consumer.
> *Example:* an upload service enqueues "transcode video 81" and a pool of transcoders picks it up.

> [!DEF] Publish-subscribe (pub/sub)
> A messaging pattern in which a producer publishes an event to a named topic and every subscriber to that topic receives its own copy, so one event can trigger many independent services.

> [!DEF] Apache Kafka
> An open-source distributed event-streaming platform that stores messages in partitioned, replicated, append-only logs on disk and keeps them for a retention period, so many consumer groups can read the same stream independently and replay it.

> [!DEF] At-least-once delivery
> A delivery guarantee under which every message is processed one or more times: it is never silently lost, but a crash between doing the work and acknowledging it causes redelivery, so duplicates are possible.

## Why asynchronous messaging

When a user uploads a video, you must store it, transcode it, generate thumbnails, notify followers, and update search. Doing all of this inside the HTTP request makes it slow and fragile: if the notification service is down, the upload fails.

A message queue lets the producer record "this happened" and return immediately. Consumers process the work independently.

> [!ANALOGY]
> A restaurant ticket rail. The waiter clips an order and goes back to customers; cooks take tickets when free. A lunch rush makes the rail longer, not the waiter slower, and a sick cook does not stop orders being taken.

Benefits:

- Decoupling: producers don't know or wait for consumers.
- Buffering: absorbs traffic spikes; consumers process at their own rate.
- Reliability: messages persist until processed; a crashed consumer retries.
- Scaling: add consumers to increase throughput.
- Fan-out: one event consumed by many independent services.

> [!PITFALL]
> Cost: eventual consistency, harder debugging, ordering and duplicate handling.

## Queue vs pub/sub

```diagram
{"type":"flow","title":"Point-to-point queue vs publish-subscribe","gap":[175,86],"nodes":[
 {"id":"p1","label":"Producer","kind":"actor","col":0,"row":0.5},
 {"id":"q","label":"Queue","sub":"m1 m2 m3","kind":"queue","col":1,"row":0.5},
 {"id":"wa","label":"Worker A","col":2,"row":0},
 {"id":"wb","label":"Worker B","col":2,"row":1},
 {"id":"p2","label":"Producer","kind":"actor","col":0,"row":3},
 {"id":"t","label":"Topic","sub":"order_placed","kind":"queue","col":1,"row":3,"hl":true},
 {"id":"em","label":"Email","col":2,"row":2},
 {"id":"inv","label":"Inventory","col":2,"row":3},
 {"id":"an","label":"Analytics","col":2,"row":4}],
 "edges":[{"from":"p1","to":"q"},{"from":"q","to":"wa","label":"m1, m3"},{"from":"q","to":"wb","label":"m2"},
 {"from":"p2","to":"t"},{"from":"t","to":"em","label":"all"},{"from":"t","to":"inv","label":"all"},{"from":"t","to":"an","label":"all"}],
 "groups":[{"label":"Work distribution: each message to ONE worker","nodes":["p1","q","wa","wb"]},{"label":"Broadcast: every subscriber gets EVERY event","nodes":["p2","t","em","inv","an"]}]}
```

## Kafka architecture

Kafka is a distributed, append-only, replicated log. Created at LinkedIn; used by Uber, Netflix, and most large companies for event streaming.

```diagram
{"type":"flow","title":"Topic \"orders\": 3 partitions, 2 consumer groups","gap":[170,92],"nodes":[
 {"id":"pr","label":"Producer","sub":"hash(order_id) mod 3","kind":"actor","col":1,"row":0},
 {"id":"p0","label":"P0","sub":"offsets 0-5, leader b1","kind":"queue","col":0,"row":1},
 {"id":"p1","label":"P1","sub":"offsets 0-3, leader b2","kind":"queue","col":1,"row":1,"hl":true},
 {"id":"p2","label":"P2","sub":"offsets 0-4, leader b3","kind":"queue","col":2,"row":1},
 {"id":"c1","label":"C1","sub":"reads P0, P1","col":0,"row":2},
 {"id":"c2","label":"C2","sub":"reads P2","col":2,"row":2},
 {"id":"c3","label":"C3","sub":"reads P0, P1, P2","col":1,"row":3}],
 "edges":[{"from":"pr","to":"p0"},{"from":"pr","to":"p1"},{"from":"pr","to":"p2"},
 {"from":"p0","to":"c1"},{"from":"p1","to":"c1"},{"from":"p2","to":"c2"},
 {"from":"p0","to":"c3","style":"dashed"},{"from":"p1","to":"c3","style":"dashed"},{"from":"p2","to":"c3","style":"dashed"}],
 "groups":[{"label":"Topic orders (RF 3)","nodes":["p0","p1","p2"]},{"label":"Group billing","nodes":["c1","c2"]},{"label":"Group analytics","nodes":["c3"]}],
 "caption":"Within a group each partition has exactly one consumer; each group keeps its own offsets and sees every message."}
```

Key concepts:

- Topic: named stream of events.
- Partition: ordered, immutable log; the unit of parallelism and ordering. Each message has an offset (its position).
- Broker: server storing partitions. Each partition has one leader and follower replicas; the in-sync replica set (ISR) tracks followers that are caught up.
- Producer: chooses partition by key hash (or round robin). acks=all waits for all in-sync replicas, giving durability.
- Consumer group: a set of consumers sharing the work. Each partition is assigned to exactly one consumer in a group, so max useful parallelism = number of partitions. Different groups each get all messages.
- Offsets: consumers commit the offset they have processed. On restart they resume from it. Messages are not deleted on consumption; they're kept for a retention period (e.g. 7 days) or compacted by key. This allows replay.
- Ordering: guaranteed only within a partition. Use a key (user_id, order_id) so all events for that entity go to one partition in order.

> [!KEY]
> The partition is the unit of everything in Kafka: ordering, parallelism, replication and retention. Choose the key for ordering, and the partition count for peak consumer parallelism, up front.

Why Kafka is fast: sequential disk appends, OS page cache, zero-copy transfer to sockets, batching and compression.

## RabbitMQ and SQS comparison

| | Kafka | RabbitMQ | Amazon SQS |
|---|---|---|---|
| Model | Partitioned log, consumers pull | Broker with exchanges routing to queues, push to consumers | Managed queue, consumers poll |
| Retention | Time/size based; replayable | Deleted on ack | Deleted on delete; up to 14 days |
| Ordering | Per partition | Per queue (with one consumer) | Standard: best effort; FIFO queues: per message group |
| Throughput | Very high (millions/s per cluster) | High (tens of thousands/s per node) | Standard: effectively unlimited; FIFO: limited per group |
| Routing | By topic/partition | Rich (direct, topic, fanout, headers exchanges) | Simple; use SNS for fan-out |
| Best for | Event streaming, logs, CDC, multiple consumers, replay | Task queues with complex routing, per-message ack | Simple managed work queues, serverless |

Rule of thumb: Kafka when many consumers need the same event stream or you need replay and high throughput; SQS/RabbitMQ for job queues where each task is processed once and deleted.

## Delivery semantics

| Semantics | How it happens | Risk |
|---|---|---|
| At-most-once | Commit offset/ack before processing | Message lost if consumer crashes mid-processing |
| At-least-once | Process, then commit/ack | Duplicates if crash after processing but before ack |
| Exactly-once | At-least-once + deduplication, or transactional commit of output and offset | Complexity; holds only within a boundary |

> [!DEF] Idempotent operation
> An operation that leaves the system in the same state whether it is performed once or several times with the same input, which makes it safe to retry.
> *Example:* "set status to shipped" is idempotent; "add 10 to balance" is not.

At-least-once is the default in practice. Kafka offers exactly-once semantics within Kafka (idempotent producer plus transactions for read-process-write between topics). Once you call an external system (send an email, charge a card), you need idempotency at that system.

```diagram
{"type":"sequence","title":"Where duplicates and losses come from","actors":["Broker","Consumer","DB"],"gap":170,"reveal":true,"messages":[
 {"divider":"at-least-once: process, then commit"},
 {"from":"Broker","to":"Consumer","label":"m5 (offset 5)","why":"The consumer polls and receives message 5."},
 {"from":"Consumer","to":"DB","label":"apply m5","why":"Side effect happens first."},
 {"from":"Consumer","to":"Consumer","label":"crash before commit","hl":true,"why":"The offset commit never reached the broker."},
 {"from":"Broker","to":"Consumer","label":"m5 again (offset 5)","why":"After restart or rebalance, consumption resumes from the last committed offset, 5."},
 {"from":"Consumer","to":"DB","label":"apply m5: duplicate!","hl":true,"why":"Without an idempotency check the effect happens twice. Fix: record processed message IDs in the same DB transaction."},
 {"divider":"at-most-once: commit, then process"},
 {"from":"Consumer","to":"Broker","label":"commit offset 7","why":"The consumer commits before doing the work for m6."},
 {"from":"Consumer","to":"Consumer","label":"crash before processing m6","hl":true,"why":"On restart it resumes at 7. Message 6 is never processed: lost."}]}
```

## Idempotency

> [!KEY]
> An operation is idempotent if doing it twice has the same effect as once. Make consumers idempotent so duplicates are harmless:

- Keep a processed-message table keyed by message ID; skip if present (insert in same transaction as the effect).
- Use natural idempotency: SET status = 'shipped' is idempotent; balance = balance + 10 is not.
- Use upserts with version checks: apply only if event version > stored version.

## Dead letter queue (DLQ)

> [!DEF] Dead letter queue (DLQ)
> A separate queue where messages are moved after failing processing a set number of times, so they stop blocking or looping in the main queue and can be inspected and replayed later.

A poison message (malformed, triggers a bug) fails every retry and blocks or loops forever. After N failed attempts, move it to a dead letter queue for inspection and later replay. Alert on DLQ depth.

## Backpressure

> [!DEF] Backpressure
> A flow-control mechanism by which a component that cannot keep up signals upstream to slow down (or rejects work), instead of letting an unbounded backlog build up.
> *Example:* an API returning 429 to producers while consumers are far behind.

If producers outpace consumers, the queue grows. Kafka can buffer days of data on disk, but latency grows. Monitor consumer lag (latest offset minus committed offset). Responses: autoscale consumers (up to partition count), slow or reject producers (return 429), shed low-priority work, or add partitions (which changes key-to-partition mapping, so plan partitions upfront).

## Worked example

Order service publishes OrderPlaced (key = order_id) to Kafka topic orders with 48 partitions. Consumer groups: payment (12 consumers), inventory (6), email (4), analytics (Flink job). Each group processes at its own pace. The email consumer is idempotent via an emails_sent table keyed by (order_id, template). Failed messages after 5 retries go to orders.dlq.

> [!INTERVIEW]
> When you add a queue, say what goes in it, the key/partitioning, the delivery semantics, and how consumers handle duplicates. Common follow-ups: "How do you preserve order?" (partition by entity key) and "What if a consumer is slow?" (lag monitoring, scaling, DLQ, backpressure).

> [!DEEP] Kafka durability internals and sizing partitions
> **Replication**: each partition has a leader and followers; the **ISR** (in-sync replicas) are followers within `replica.lag.time.max.ms`. The **high watermark** is the highest offset copied to all ISR members; consumers only see messages below it, so they never read data that a leader failover could erase. With `acks=all` plus `min.insync.replicas=2` on RF 3, an acknowledged write survives any single broker loss; if the ISR shrinks below 2, producers get errors instead of silently weakening durability (a CP choice). `unclean.leader.election.enable=false` (the default) refuses to elect an out-of-sync replica, trading availability for no data loss.
>
> **Exactly-once inside Kafka**: the idempotent producer attaches a producer ID and per-partition sequence numbers, so the broker drops retried duplicates. Transactions atomically write output records *and* the consumer's offsets to an internal topic; downstream readers with `isolation.level=read_committed` skip aborted data.
>
> **Sizing partitions**: partitions ≥ max(target throughput / per-partition producer throughput, target throughput / per-consumer throughput). If one consumer handles 5 MB/s and peak is 200 MB/s, you need at least 40 partitions; round up for growth (adding later remaps keys). Too many partitions cost leader elections, open files and end-to-end latency.
>
> **Lag as queueing**: by Little's law, lag in messages ÷ consumption rate = time a new message waits. 600K messages of lag at 10K msg/s means 60 s of staleness; alert on that time, not the raw count.

> [!REMEMBER]
> - Ordering only within a partition: key by the entity whose events must stay ordered.
> - Group parallelism ≤ partition count; each group gets every message with its own offsets.
> - Delivery is at-least-once in practice: make consumers idempotent and add a DLQ.

### Check yourself
- In Kafka, what limits the parallelism of one consumer group? :: The number of partitions; each partition goes to at most one consumer in the group.
- How do you guarantee ordering of all events for one order? :: Use order_id as the message key so all its events land in the same partition.
- How does at-least-once delivery arise and what must consumers do? :: Processing happens before offset commit, so a crash causes redelivery; consumers must be idempotent.
- What is the key difference between Kafka and SQS retention? :: Kafka retains messages for a period regardless of consumption (replayable); SQS deletes messages once processed and deleted.
- What is a DLQ for? :: Holding messages that repeatedly fail so they don't block processing, for later inspection and replay.

### Flashcards
- Kafka partition :: Ordered, append-only log; unit of parallelism, ordering, and replication.
- Kafka consumer group :: Consumers splitting a topic's partitions; each group independently receives all messages.
- Kafka offset :: Position of a message in a partition; consumers commit offsets to resume.
- Consumer lag :: Latest offset minus committed offset; key backpressure metric.
- acks=all :: Producer waits for all in-sync replicas, maximising durability.
- At-least-once + idempotency :: The practical way to get effectively-once processing.
- RabbitMQ strength :: Flexible routing via exchanges and per-message acknowledgements for task queues.
- Exactly-once in Kafka :: Idempotent producer + transactions; holds only for read-process-write within Kafka.

# Async processing, worker pools, job queues, and schedulers
<!-- mins: 9 | tags: system-design, async, workers, scheduling -->

> [!TLDR]
> Slow, bursty or flaky work leaves the request path: the API persists a job, enqueues it, returns 202 with a job ID, and a worker pool processes it with leases (visibility timeouts), retries with backoff, a DLQ, and idempotent handlers. Scale workers on queue age, separate queues by priority, and run cron through a single leader with a unique run record.

> [!DEF] Asynchronous processing
> Handling work outside the request that triggered it: the request records the work and returns immediately, and the work is done later by a separate process, with the result delivered by polling or notification.

> [!DEF] Job queue
> A message queue specialised for background tasks: each message describes one unit of work (a job), is delivered to exactly one worker at a time, and is retried or dead-lettered if it fails.

> [!DEF] Worker pool
> A group of identical background processes that each repeatedly take a job from a queue, run it and acknowledge it; capacity is adjusted by changing the number of workers.

> [!DEF] Visibility timeout (lease)
> The period during which a message handed to one worker is hidden from all other workers; if the worker does not acknowledge it before the period ends, the message becomes visible again and another worker can take it.

## The problem

Some work is too slow, too bursty, or too unreliable to do inside a user request: sending emails, resizing images, generating reports, calling flaky third-party APIs, ML inference batches. Users should get a fast response while that work completes in the background.

> [!ANALOGY]
> A dry cleaner gives you a ticket (job ID) and says "ready Thursday". You do not stand at the counter while they clean; you come back with the ticket or they text you.

## The pattern

```diagram
{"type":"sequence","title":"Async job with 202 Accepted","actors":["Client","API","Worker"],"gap":170,"reveal":true,"messages":[
 {"from":"Client","to":"API","label":"POST /reports","why":"The user asks for slow work (a 2-minute export)."},
 {"from":"API","to":"API","label":"job 77 = PENDING","why":"The API persists a job row with status PENDING (ideally with an outbox row in the same transaction)."},
 {"from":"API","to":"Worker","label":"enqueue job 77","style":"dashed","why":"A message carrying only the job ID goes onto the queue (SQS, RabbitMQ, Redis)."},
 {"from":"API","to":"Client","label":"202 {job_id: 77}","style":"dashed","hl":true,"why":"Respond in milliseconds: the request was accepted, not completed."},
 {"from":"Worker","to":"Worker","label":"lease 5 min, do work","why":"A worker receives the job; it is invisible to other workers for the visibility timeout while the file is generated and uploaded to S3."},
 {"from":"Worker","to":"API","label":"status = DONE, ack","style":"dashed","why":"The worker updates the job row and deletes (acks) the message only after success."},
 {"from":"Client","to":"API","label":"GET /jobs/77","why":"The client polls, or is notified by webhook, WebSocket or push."},
 {"from":"API","to":"Client","label":"DONE + download URL","style":"dashed","why":"The result is fetched separately, e.g. via a presigned URL."}]}
```

1. The API validates the request, persists a job record (status = PENDING), enqueues a message with the job ID, and returns 202 Accepted with a job ID.
2. Workers pull messages, do the work, update status to DONE or FAILED.
3. The client polls, or gets notified via webhook, WebSocket, or push notification.

## Worker pool design

- Concurrency: number of workers per machine depends on work type. CPU-bound (image resize): about one per core. I/O-bound (calling APIs): many more, or async I/O.
- Autoscaling: scale on queue depth or age of oldest message, not CPU.
- Visibility timeout / lease: when a worker takes a message, it becomes invisible for T seconds. If the worker doesn't ack (delete) in time, the message reappears for another worker. Set T longer than the max processing time, or extend the lease periodically (heartbeat).
- Graceful shutdown: on deploy, stop pulling new jobs, finish in-flight ones, then exit.

```diagram
{"type":"timeline","title":"Visibility timeout too short (T = 30 s, job takes 45 s)","width":420,"lanes":["Message","Worker 1","Worker 2"],"unit":"s","max":80,"tick":10,
 "markers":[{"at":30,"label":"lease expires"}],
 "spans":[{"lane":"Message","start":0,"end":30,"label":"invisible","kind":"idle"},{"lane":"Message","start":30,"end":32,"label":"","kind":"comm"},{"lane":"Message","start":32,"end":62,"label":"invisible","kind":"idle"},
  {"lane":"Worker 1","start":0,"end":45,"label":"processing job"},{"lane":"Worker 2","start":32,"end":77,"label":"same job again","hl":true}],
 "caption":"From 32 s to 45 s two workers run the same job. Extend the lease with heartbeats, or set T above the worst-case run time, and keep the job idempotent."}
```

## Retries

> [!DEF] Exponential backoff with jitter
> A retry schedule in which the wait before each retry grows multiplicatively (for example 1 s, 2 s, 4 s, 8 s) and a random amount is added or the wait is drawn at random up to that bound, so many failed clients do not all retry at the same instant.

- Retry transient failures with exponential backoff and jitter.
- Cap attempts; then send to a DLQ.
- Distinguish retryable (timeouts, 503) from permanent errors (validation failed); don't retry permanent ones.
- Make the job idempotent, since at-least-once delivery means it may run twice.

## Priorities and fairness

- Separate queues per priority (password reset emails must not wait behind a million marketing emails).
- Per-tenant fairness: one customer's bulk import shouldn't starve others. Use per-tenant queues or rate limits per tenant.

## Job queue options

| Option | Notes |
|---|---|
| SQS + Lambda/ECS workers | Managed, simple, at-least-once |
| RabbitMQ / Celery (Python) | Rich routing, priorities, acks |
| Redis-based (Sidekiq, BullMQ, RQ) | Fast, simple; durability depends on Redis config |
| Kafka | For high-volume event processing, not ideal for per-task delays/priorities |
| DB table as queue | SELECT ... FOR UPDATE SKIP LOCKED in Postgres; fine at moderate scale, transactional with your data |
| Workflow engines (Temporal, AWS Step Functions, Airflow for batch) | Multi-step jobs with state, retries, timers, human steps |

## Delayed jobs and cron/schedulers

Delayed job: "send a reminder in 24 hours". Options: queue with delay support (SQS up to 15 min delay, so longer delays need a scheduler), Redis sorted set with score = run_at timestamp (workers poll ZRANGEBYSCORE for due items), or a DB table indexed on run_at.

> [!DEF] Cron job
> A task scheduled to run automatically on a recurring time pattern, named after the Unix `cron` scheduler.
> *Example:* "every night at 02:00, generate invoices".

Cron: recurring jobs ("every night at 2 AM, compute invoices"). Single-machine cron is a SPOF and runs twice if you naively run it on two machines. Distributed options:

- Kubernetes CronJob.
- A scheduler service with leader election: only the leader triggers jobs; it enqueues them for workers.
- Managed: AWS EventBridge Scheduler, Google Cloud Scheduler.
- Workflow orchestrators: Airflow for batch pipelines with dependencies (DAGs).

> [!KEY]
> Make scheduled jobs idempotent and record runs (job_name, scheduled_time) with a unique constraint so a duplicate trigger is a no-op.

## Worked example

Report export: user clicks Export (may take 2 minutes). API inserts reports row (PENDING), pushes job to SQS, returns 202 with report_id. A worker with visibility timeout of 5 minutes generates the CSV, uploads to S3, sets status = DONE with S3 key, and sends a push notification. The client fetches a presigned download URL. If the worker crashes, the message reappears after 5 minutes and another worker regenerates the same report idempotently (same S3 key overwritten).

## Pitfalls

> [!PITFALL]
> - Visibility timeout shorter than processing time: two workers process the same job concurrently.
> - No DLQ: a poison message retries forever.
> - Unbounded queue growth hiding a dead consumer; alert on oldest-message age.
> - Losing jobs by enqueueing before the DB transaction commits (or committing but failing to enqueue). Use the transactional outbox pattern (see distributed transactions lesson).

> [!INTERVIEW]
> Any time a step takes more than ~1 s or depends on a flaky third party, say "I'll make this async: 202 with a job ID, queue, idempotent workers, retries with backoff, DLQ, and status polling or a webhook."

> [!DEEP] Sizing a worker pool with queueing theory
> Let jobs arrive at rate \( \lambda \) and take mean time \( S \) each. The offered load is \( \lambda S \) "busy workers"; with \( c \) workers, utilisation is \( \rho = \frac{\lambda S}{c} \). By Little's law the pool needs at least \( \lambda S \) workers just to keep up; 50 jobs/s × 2 s = 100 busy workers.
>
> Waiting time is the part people miss. In a multi-server queue (M/M/c), waiting stays tiny until \( \rho \) nears 1, then explodes; pooling helps: one queue feeding 100 workers waits far less than 100 separate queues at the same utilisation, because an idle worker can always take the next job. That is the argument for one shared queue per job type rather than per-worker queues, and for autoscaling on *age of oldest message* (which directly measures wait) rather than CPU.
>
> **Heavy tails**: if a few jobs take 100x longer (huge exports), they block workers and inflate everyone's wait (head-of-line blocking). Separate queues by expected size ("small" vs "large" lanes), or cap job size and split large jobs into chunks. **Retry storms**: retries add load exactly when the system is failing, so the effective arrival rate becomes \( \lambda(1 + r) \) for retry fraction \( r \); cap retries and use backoff with jitter.

> [!REMEMBER]
> - 202 Accepted + job ID; persist the job, enqueue, process in workers, poll or notify.
> - Leases (visibility timeouts) longer than the job, retries with backoff, a DLQ, idempotent handlers.
> - Autoscale on queue age; separate queues by priority and size; one leader for cron.

### Check yourself
- What should an API return when it accepts a long-running job? :: 202 Accepted with a job ID the client can poll or be notified about.
- What happens if a worker exceeds the visibility timeout? :: The message becomes visible again and another worker may process it concurrently; extend the lease or raise the timeout.
- What metric should drive worker autoscaling? :: Queue depth or age of oldest message.
- How do you prevent a cron job running twice when deployed on several machines? :: Leader election or a single scheduler, plus idempotency via a unique (job, scheduled_time) record.

### Flashcards
- 202 Accepted :: HTTP status meaning request accepted for async processing, not yet completed.
- Visibility timeout :: Period a received message is hidden; it reappears if not deleted in time.
- SKIP LOCKED :: Postgres clause letting many workers claim different rows from a jobs table without blocking.
- Delayed job via Redis :: Sorted set with score = run_at; workers fetch due items with ZRANGEBYSCORE.
- Separate priority queues :: Prevent critical jobs from waiting behind bulk low-priority work.
- Temporal / Step Functions :: Workflow engines for durable multi-step jobs with retries and timers.

# API design: REST, pagination, idempotency, gRPC, GraphQL
<!-- mins: 11 | tags: system-design, api, rest, grpc, graphql -->

> [!TLDR]
> The API is the contract that forces precise thinking about data flow. Model REST resources with correct verbs and status codes, paginate large lists with cursors (not offsets), make every create or money operation safe to retry with idempotency keys, version additively, and pick the protocol per audience: REST for public, gRPC between services, GraphQL as an aggregation layer for diverse clients.

> [!DEF] Application programming interface (API)
> The defined set of operations a software component exposes to other programs, including how to call each one, what inputs it accepts and what it returns; in system design, usually the network endpoints a service offers.

> [!DEF] REST (Representational State Transfer)
> An API style for HTTP in which the system is modelled as resources identified by URLs, manipulated with standard HTTP methods (GET, POST, PUT, PATCH, DELETE), with each request carrying everything the server needs.
> *Example:* `GET /v1/users/42` reads user 42.

> [!DEF] Cursor pagination (keyset pagination)
> A way of returning a long list in pages where each response includes an opaque cursor pointing at the last item returned, and the next request asks for items after that position instead of skipping a count of rows.

> [!DEF] Idempotency key
> A unique ID the client generates for one logical operation and sends with every attempt of it; the server remembers keys it has processed and returns the stored result for a repeat instead of performing the operation again.

## Why API design matters in interviews

The API is the contract between clients and your system. Writing it early forces you to decide what data flows, who calls what, and how errors, retries, and large result sets work. Interviewers check that your endpoints map cleanly to functional requirements.

## REST resource modelling

REST models the system as resources (nouns) manipulated with HTTP methods (verbs).

| Method | Meaning | Idempotent? | Example |
|---|---|---|---|
| GET | Read | Yes | GET /v1/users/42 |
| POST | Create / action | No | POST /v1/orders |
| PUT | Replace whole resource | Yes | PUT /v1/users/42/settings |
| PATCH | Partial update | Not necessarily | PATCH /v1/users/42 |
| DELETE | Remove | Yes | DELETE /v1/posts/9 |

Guidelines:

- Plural nouns, hierarchy for ownership: /v1/users/42/orders.
- Actions that don't fit CRUD become sub-resources or verbs: POST /v1/payments/77/refunds or POST /v1/rides/5/cancel.
- Use status codes correctly: 200 OK, 201 Created, 202 Accepted, 204 No Content, 400 Bad Request, 401 Unauthorized (meaning not authenticated), 403 Forbidden, 404 Not Found, 409 Conflict, 429 Too Many Requests, 500/503 server errors.
- Never put user identity in the URL for "me" endpoints when it comes from auth: GET /v1/me/feed, with user from the token.

## Pagination: offset vs cursor

Offset: GET /posts?limit=20&offset=40.

```sql
SELECT * FROM posts ORDER BY created_at DESC LIMIT 20 OFFSET 40;
```

Problems: the DB still reads and discards the first 40 rows, so deep pages (offset 1,000,000) are slow. And if new items are inserted while paging, items shift and users see duplicates or miss items.

Cursor (keyset): GET /posts?limit=20&cursor=eyJ0cyI6...

```sql
SELECT * FROM posts
WHERE (created_at, id) < (:last_created_at, :last_id)
ORDER BY created_at DESC, id DESC
LIMIT 20;
```

The cursor is an opaque, encoded pointer to the last item seen (often base64 of the sort key plus a unique tiebreaker). The index seeks directly to it.

```diagram
{"type":"array","title":"Why offsets break when new posts arrive (page size 3)","rows":[{"label":"feed","cells":["p9","p8","p7","p6","p5","p4"]}],
 "steps":[
  {"rows":[{"label":"feed","cells":["p9","p8","p7","p6","p5","p4"]}],"window":{"row":0,"from":0,"to":2,"label":"page 1"},"note":"Page 1 (offset 0) shows p9, p8, p7. The cursor would be 'after p7'."},
  {"rows":[{"label":"feed","cells":["p11","p10","p9","p8","p7","p6","p5","p4"],"hl":[0,1]}],"note":"Two new posts arrive at the top while the user reads page 1."},
  {"rows":[{"label":"feed","cells":["p11","p10","p9","p8","p7","p6","p5","p4"],"bad":[3,4]}],"window":{"row":0,"from":3,"to":5,"label":"offset 3"},"note":"Offset pagination: page 2 = rows 3-5 = p8, p7, p6. The user sees p8 and p7 twice."},
  {"rows":[{"label":"feed","cells":["p11","p10","p9","p8","p7","p6","p5","p4"],"ok":[5,6,7]}],"window":{"row":0,"from":5,"to":7,"label":"after p7"},"note":"Cursor pagination: WHERE id < p7 gives p6, p5, p4. Stable under inserts, and the index seeks straight there."}]}
```

| | Offset | Cursor |
|---|---|---|
| Jump to page 57 | Yes | No (only next/prev) |
| Deep page performance | Degrades linearly | Constant |
| Stable under inserts | No | Yes |
| Use for | Admin tables, small datasets | Feeds, infinite scroll, large lists, public APIs |

Twitter, Facebook Graph API, Slack, and Stripe use cursors.

## Idempotency keys

Networks fail after a request is processed but before the response arrives. The client retries. For POST /payments, a retry must not charge twice.

Mechanism (popularised by Stripe):

1. Client generates a unique Idempotency-Key header (UUID) per logical operation and reuses it on retries.
2. Server stores (key, request hash, response, status) with a TTL (e.g. 24 hours).
3. On a repeated key: if completed, return the stored response; if in progress, return 409 or wait; if the request body differs, reject.
4. Insert the key atomically (unique constraint) before doing the work, so concurrent duplicates are caught.

```diagram
{"type":"sequence","title":"Idempotency key: the retry that does not double-charge","actors":["Client","API","Key store"],"gap":170,"reveal":true,"messages":[
 {"from":"Client","to":"API","label":"POST /payments  Key: abc","why":"The client generates key abc once per logical payment and reuses it on every retry."},
 {"from":"API","to":"Key store","label":"INSERT abc (IN_PROGRESS)","why":"Unique constraint: if two copies race, only one insert succeeds."},
 {"from":"API","to":"API","label":"charge card","why":"Do the work exactly once."},
 {"from":"API","to":"Key store","label":"abc = DONE + response","why":"Store the response (status and body) with a TTL, e.g. 24 h."},
 {"from":"API","to":"Client","label":"201 (lost in network)","style":"dashed","hl":true,"why":"The response never arrives. The client cannot know whether the charge happened."},
 {"from":"Client","to":"API","label":"retry POST  Key: abc","why":"Safe to retry because the key is the same."},
 {"from":"API","to":"Key store","label":"lookup abc","why":"Key exists and is DONE (if IN_PROGRESS: return 409 or wait; if the body hash differs: reject)."},
 {"from":"API","to":"Client","label":"201 (stored response)","style":"dashed","hl":true,"why":"Replay the saved response. The card was charged once."}]}
```

## Versioning

- URL versioning: /v1/, /v2/. Explicit, cache-friendly, most common (Twitter, Stripe; Stripe additionally pins date-based versions through a request header).
- Header versioning: Accept: application/vnd.example.v2+json or a custom version header.
- Rules: additive changes (new optional fields) don't need a new version; removing/renaming fields or changing semantics does. Support old versions for a deprecation period.

## Rate-limit headers

When limiting clients, tell them their budget:

```text
HTTP/1.1 429 Too Many Requests
Retry-After: 30
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 1735689600
```

An IETF draft standardises RateLimit-Limit/Remaining/Reset style headers; many APIs still use the X- prefixed forms.

## gRPC for internal services

> [!DEF] Protocol Buffers (protobuf)
> Google's language-neutral format for structured data: you declare message types in a `.proto` schema, and generated code serialises them into a compact binary encoding in which fields are identified by number.

> [!DEF] gRPC
> An open-source remote procedure call framework in which a client calls methods on a remote service as if they were local functions, with requests and responses encoded as Protocol Buffers and sent over HTTP/2, including streaming in both directions.

gRPC uses Protocol Buffers (compact binary schema) over HTTP/2.

| | REST/JSON | gRPC |
|---|---|---|
| Payload | Text JSON, larger | Binary protobuf, smaller, faster to parse |
| Contract | OpenAPI optional | .proto required; generated clients in many languages |
| Streaming | Limited (SSE, chunked) | Client, server, and bidirectional streaming |
| Browser support | Native | Needs gRPC-Web proxy |
| Debuggability | curl-able | Needs tooling |
| Best for | Public APIs | Internal service-to-service, low latency, polyglot microservices |

Google, Netflix, Uber, and others use gRPC internally. A common design: REST or GraphQL at the edge, gRPC between services.

## GraphQL

> [!DEF] GraphQL
> A query language and runtime for APIs in which the server publishes a typed schema and each client sends a query naming exactly the fields and nested objects it wants, receiving them in one response from a single endpoint.

The client sends a query describing exactly the fields it needs; one endpoint resolves them, possibly from many services. Created at Facebook for mobile clients.

Pros: no over-fetching or under-fetching, one round trip for nested data, strongly typed schema, great for diverse clients. Cons: HTTP caching is harder (usually POST to one URL), expensive queries need depth/complexity limits, N+1 resolver problem (solved with batching like DataLoader), more server complexity.

Use GraphQL as a backend-for-frontend aggregation layer when many clients need different shapes of data. Use REST for simple public APIs and gRPC internally.

```diagram
{"type":"compare","title":"Choosing an API style","cols":[
 {"title":"REST / JSON","points":["Resources + HTTP verbs","HTTP caching, curl-able","Over/under-fetching"],"verdict":"Public APIs"},
 {"title":"gRPC","points":["Protobuf over HTTP/2","Generated clients, streaming","Needs proxy for browsers"],"verdict":"Service to service","hl":true},
 {"title":"GraphQL","points":["Client picks fields","One round trip for nested data","Caching, cost limits, N+1"],"verdict":"Aggregation for many clients"}]}
```

## Worked example: API for a ride-hailing app

```text
POST /v1/rides            Idempotency-Key: <uuid>
     {pickup:{lat,lng}, dropoff:{lat,lng}, product:"standard"}
     -> 201 {ride_id, status:"MATCHING", eta_s}
GET  /v1/rides/{ride_id}  -> {status, driver, vehicle, eta_s}
POST /v1/rides/{ride_id}/cancel -> 200
GET  /v1/me/rides?cursor=&limit=20 -> {rides[], next_cursor}
PUT  /v1/drivers/me/location {lat,lng,heading,ts} -> 204  (or over WebSocket/gRPC stream)
```

> [!INTERVIEW]
> Keep the API to 3-6 endpoints covering the core functional requirements. Mention cursor pagination for lists and idempotency keys for any money or creation operation. Interviewers often ask "what happens if the client retries?"

> [!PITFALL]
> PATCH and POST are not automatically safe to retry, and "idempotent" in HTTP means the *server state* after N identical requests equals the state after one, not that responses are identical (a second DELETE may return 404). Design retries around state, not status codes.

> [!DEEP] Idempotency done properly, and evolving contracts safely
> **Key scope and storage**: scope keys per client/account (key + API key), store a hash of the request body to reject key reuse with different parameters, and keep records at least as long as clients may retry (Stripe: 24 h). Store the key record in the *same database transaction* as the business effect when possible; otherwise a crash between "charge" and "mark DONE" leaves IN_PROGRESS forever, so add recovery that re-checks the downstream (e.g. query the payment provider by your key).
>
> **End-to-end**: an idempotent API is useless if the API itself calls a non-idempotent downstream on retry. Propagate the key (or a derived one) to the payment processor; most processors accept one for exactly this reason.
>
> **Schema evolution**: Protobuf identifies fields by number, so renaming is safe but reusing or changing a field number breaks old clients; mark removed numbers `reserved`. JSON APIs follow the tolerant-reader rule: clients ignore unknown fields, servers never make a new field required. **Hyrum's law** warns that with enough users, every observable behaviour (field order, error text, timing) becomes something someone depends on, which is why large APIs use date-pinned versions (Stripe) and long deprecation windows.
>
> **Pagination consistency**: cursors are stable under inserts but can still miss rows that are *updated* to move across the cursor (e.g. a bumped sort key). Feeds that need a frozen view issue a snapshot or "as of" token with the first page.

> [!REMEMBER]
> - Cursor (keyset) pagination for feeds and large lists; offsets only for small admin tables.
> - Idempotency key per logical operation, inserted atomically, response stored and replayed.
> - REST at the edge, gRPC inside, GraphQL as an aggregation layer; evolve contracts additively.

### Check yourself
- Two problems with offset pagination? :: Deep offsets are slow because skipped rows are still read, and inserts during paging cause duplicates or missed items.
- How does an idempotency key prevent double charges? :: The server records the key with the result; retries with the same key return the stored result instead of re-executing.
- When choose gRPC over REST? :: Internal service-to-service calls needing low latency, strong contracts, streaming, and polyglot generated clients.
- Name two downsides of GraphQL. :: Harder HTTP caching and risk of expensive queries (needs complexity limits); also N+1 resolvers.
- Which HTTP methods are idempotent? :: GET, PUT, DELETE (and HEAD, OPTIONS); POST is not.

### Flashcards
- Cursor pagination :: Encodes the last item's sort key; query uses WHERE key < cursor, constant cost and stable under inserts.
- Offset pagination use case :: Small datasets or admin UIs needing jump-to-page.
- Idempotency-Key header :: Client-generated unique key reused on retries so the server executes the operation once.
- HTTP 429 :: Too Many Requests; pair with Retry-After.
- HTTP 409 :: Conflict; e.g. version mismatch or duplicate in-progress request.
- gRPC :: Protobuf over HTTP/2 with generated clients and streaming; typical for internal services.
- GraphQL N+1 fix :: Batch and cache resolver lookups (DataLoader).
- Non-breaking API change :: Adding optional fields; removing/renaming fields needs a new version.

# Rate limiting algorithms
<!-- mins: 12 | tags: system-design, rate-limiting, redis -->

> [!TLDR]
> Rate limiters cap how many requests a key (user, API key, IP) may make, protecting services and enforcing tiers. Token bucket (burst B, rate r) is the default; fixed windows are cheap but allow 2x bursts at boundaries; sliding logs are exact but memory heavy; sliding window counters approximate cheaply. In a fleet, counters live in Redis and updates must be atomic (INCR or Lua), with a deliberate fail-open or fail-closed choice.

> [!DEF] Rate limiting
> Restricting how many requests a given client identity (user, API key or IP address) may make within a time period, and rejecting or delaying the excess, to protect a service and share capacity fairly.
> *Example:* "100 requests per minute per API key", answered with HTTP 429 beyond that.

> [!DEF] Token bucket
> A rate-limiting algorithm in which each key has a bucket holding up to \( B \) tokens that refills at \( r \) tokens per second; each request spends one token and is rejected when the bucket is empty, allowing bursts up to \( B \) while capping the long-run rate at \( r \).

> [!DEF] Fixed window counter
> A rate-limiting algorithm that counts each key's requests in consecutive, non-overlapping time windows (such as each calendar minute) and rejects requests once the count passes the limit, resetting the count when a new window starts.

> [!DEF] Sliding window counter
> A rate-limiting algorithm that estimates the requests in the last full window length by adding the current window's count to the previous window's count weighted by how much of the previous window still overlaps; cheap, and it avoids most boundary bursts.

## Why rate limit

- Protect services from overload (accidental retry storms, buggy clients, scraping, DDoS).
- Enforce fairness and business tiers (free: 100 req/min; paid: 10K).
- Control cost of expensive downstream calls (SMS, LLM tokens).

> [!DEF] API gateway
> A server that sits at the entry point of a system and receives all client API requests, applying shared concerns such as authentication, rate limiting and routing before forwarding each request to the right backend service.

Rate limiters typically sit in the API gateway or a middleware, keyed by user ID, API key, or IP, and return 429 when exceeded.

## The five algorithms

### 1. Token bucket

A bucket holds up to B tokens and refills at rate r tokens/second. Each request takes one token; if empty, reject.

> [!ANALOGY]
> An arcade token jar that a machine refills with one token per second, up to five. Arrive after a break and you can play five games back to back; keep playing and you are held to one game per second.

The refill rule, applied lazily whenever a request arrives (\( \Delta t \) is the time since the last refill):

$$
\text{tokens} \leftarrow \min\big(B,\ \text{tokens} + r\,\Delta t\big)
$$

```diagram
{"type":"plot","title":"Token bucket, B = 5, r = 1 token/s","x":[0,12],"y":[0,6],"xlabel":"time (s)","ylabel":"tokens","series":[
 {"label":"tokens","kind":"line","points":[[0,5],[2,5],[2,0],[3,1],[4,2],[4,1],[5,2],[5,1],[6,2],[6,1],[7,2],[8,3],[9,4],[10,5],[12,5]]}],
 "marks":[{"at":[2,0],"label":"burst of 5 allowed"},{"at":[2.5,0.5],"label":"next request rejected"},{"at":[5,1],"label":"1 req/s sustained"},{"y":5,"label":"capacity B"}],
 "caption":"An idle client accumulates up to B tokens (burst); under sustained load it is held to the refill rate r."}
```

Allows bursts up to B, average rate r. Only two numbers stored per key (tokens, last_refill_time). Used by AWS API Gateway and Stripe; the most common answer.

### 2. Leaky bucket

> [!DEF] Leaky bucket
> A rate-limiting algorithm that places requests in a fixed-size first-in-first-out queue drained at a constant rate, rejecting requests when the queue is full, so the downstream sees a smooth, steady flow.

Requests enter a FIFO queue of fixed size; they leave (are processed) at a constant rate. Overflow is rejected. Smooths traffic into a steady output rate; no bursts reach the backend. Good when the downstream needs a constant rate. Shopify's REST Admin API describes its limits as a leaky bucket. Downside: bursts get queued delay, and old requests can block new ones.

### 3. Fixed window counter

Count requests per key in the current window (e.g. per minute: key user:42:202501011230). Reject when count > limit.

Simple and cheap (one INCR with expiry). Flaw: boundary bursts. With 100/min, a client can send 100 at 12:30:59 and 100 at 12:31:00: 200 in 2 seconds.

```diagram
{"type":"timeline","title":"Fixed window boundary burst (limit 100/min)","width":420,"lanes":["Window","Requests"],"unit":"s","max":120,"tick":15,
 "markers":[{"at":60,"label":"12:31:00"}],
 "spans":[{"lane":"Window","start":0,"end":60,"label":"12:30 count ≤ 100"},{"lane":"Window","start":60,"end":120,"label":"12:31 count ≤ 100"},
  {"lane":"Requests","start":50,"end":60,"label":"100","hl":true},{"lane":"Requests","start":60,"end":70,"label":"100","hl":true}],
 "caption":"Each window is within its limit, yet 200 requests land in about 20 seconds around the boundary."}
```

### 4. Sliding window log

Store the timestamp of every request (Redis sorted set). On each request, remove timestamps older than now - window, count the rest, allow if below the limit.

Exact, no boundary problem. Costly in memory: stores every request (a 1,000/hour limit means up to 1,000 timestamps per user).

### 5. Sliding window counter

Hybrid: keep counts for the current and previous fixed windows and weight the previous by its overlap.

$$
\text{estimate} = c_{\text{curr}} + c_{\text{prev}} \cdot \left(1 - \frac{t_{\text{elapsed}}}{W}\right)
$$

Here \( c_{\text{curr}} \) and \( c_{\text{prev}} \) are the two window counts, \( W \) is the window length and \( t_{\text{elapsed}} \) is how far we are into the current window.

```text
 estimate = current_count + previous_count * (1 - elapsed_in_current / window)

 Limit 100/min. Previous minute: 80. Current minute: 30, and we are 25% in.
 estimate = 30 + 80 * 0.75 = 90  -> allowed (90 < 100)
```

```diagram
{"type":"timeline","title":"Sliding window counter at 25% into the minute","width":420,"lanes":["Fixed windows","Sliding window"],"unit":"s","max":120,"tick":15,
 "markers":[{"at":75,"label":"now"}],
 "spans":[{"lane":"Fixed windows","start":0,"end":60,"label":"prev: 80"},{"lane":"Fixed windows","start":60,"end":120,"label":"curr: 30 so far","kind":"idle"},
  {"lane":"Sliding window","start":15,"end":60,"label":"75% of prev = 60","hl":true},{"lane":"Sliding window","start":60,"end":75,"label":"30"}],
 "caption":"The last 60 s overlaps 75% of the previous window, so the estimate is 30 + 0.75 × 80 = 90."}
```

Two counters per key, smooths the boundary problem, slightly approximate (assumes the previous window's requests were evenly spread). Cloudflare described using this approach at scale.

## Comparison

| Algorithm | Memory per key | Bursts | Accuracy | Notes |
|---|---|---|---|---|
| Token bucket | 2 values | Allows up to B | Good | Default choice; tunable burst vs rate |
| Leaky bucket | Queue | Smoothed | Good | Constant outflow |
| Fixed window | 1 counter | 2x at boundary | Weak at edges | Simplest |
| Sliding log | All timestamps | None | Exact | Memory heavy |
| Sliding window counter | 2 counters | Mostly smoothed | Approximate | Good balance |

## Distributed rate limiting with Redis

With 50 API servers, each needs the same view of a user's count. Local per-server counters would allow 50x the limit (or require dividing limits, which fails under uneven load balancing). Use a shared Redis.

Race condition: two servers read count = 99, both allow, both write 100. Fix with atomic operations:

- Fixed window: INCR is atomic; if result == 1, set EXPIRE. If result > limit, reject.
- Token bucket or sliding window: run the whole read-compute-write as a Lua script, which Redis executes atomically.

```lua
-- token bucket in Redis Lua (KEYS[1]=bucket key; ARGV: capacity, rate, now_ms)
local b = redis.call('HMGET', KEYS[1], 'tokens', 'ts')
local cap, rate, now = tonumber(ARGV[1]), tonumber(ARGV[2]), tonumber(ARGV[3])
local tokens = tonumber(b[1]) or cap
local ts = tonumber(b[2]) or now
tokens = math.min(cap, tokens + (now - ts) / 1000 * rate)
local allowed = 0
if tokens >= 1 then tokens = tokens - 1; allowed = 1 end
redis.call('HSET', KEYS[1], 'tokens', tokens, 'ts', now)
redis.call('PEXPIRE', KEYS[1], math.ceil(cap / rate * 1000))
return allowed
```

> [!DEF] Fail open vs fail closed
> The two choices for a protective component (rate limiter, auth check) when it cannot do its job: failing open lets requests through unchecked, favouring availability; failing closed rejects them, favouring safety.

Scaling concerns:

- Latency: each request adds a Redis round trip (sub-millisecond in-region). Shard Redis by key (Redis Cluster).
- Redis failure: fail open (allow traffic, risk overload) or fail closed (reject, risk outage). Most choose fail open for general APIs, closed for abuse-sensitive endpoints like login.
- Very high scale: local token buckets that periodically sync with the global store, accepting small over-admission.
- Multi-region: per-region limits or async global sync; strict global limits add cross-region latency.

## Worked example

Limit: 10 requests/second per API key with bursts of 20. Token bucket with B = 20, r = 10/s. A client idle for 5 seconds has 20 tokens and can burst 20 requests instantly; sustained traffic is capped at 10/s. Return 429 with Retry-After = ceil((1 - tokens) / r) seconds and X-RateLimit-Remaining.

> [!INTERVIEW]
> Pick token bucket unless asked otherwise, explain the two parameters, then the distributed race and Lua/atomic fix, then fail-open vs fail-closed. The full distributed rate limiter is also a case study.

> [!PITFALL]
> Keying only by IP punishes everyone behind a shared NAT (offices, mobile carriers) and is trivially dodged by botnets. Key by authenticated identity or API key where possible, and use IP limits only as a coarse outer layer.

> [!DEEP] GCRA, concurrency limits, and adaptive limiting
> **GCRA** (generic cell rate algorithm, from ATM networks) is a token bucket stored as a single timestamp: the *theoretical arrival time* (TAT). With emission interval \( T = 1/r \) and burst tolerance \( \tau = (B-1)\,T \), a request at time \( t \) is allowed if \( t \ge \text{TAT} - \tau \); then \( \text{TAT} \leftarrow \max(\text{TAT}, t) + T \). One number per key, no refill loop, and exact; redis-cell and several gateways use it.
>
> **Rate is not the only resource.** Stripe described four limiters in production: a per-user request *rate* limiter, a per-user *concurrent requests* limiter (caps in-flight expensive calls), a fleet-wide load shedder that reserves capacity for critical traffic, and a worker-utilisation shedder. By Little's law, capping concurrency \( L \) at a given latency \( W \) caps throughput \( \lambda = L/W \), and it reacts automatically when latency rises.
>
> **Adaptive concurrency limits** (Netflix's concurrency-limits library) borrow from TCP congestion control: measure latency, raise the in-flight limit while latency stays near its minimum, cut it when latency grows (gradient or AIMD). The service finds its own capacity instead of relying on a hand-tuned static number, which is stale after every deploy.

> [!REMEMBER]
> - Token bucket: capacity B = burst, refill r = sustained rate; two numbers per key.
> - Fixed windows allow 2x at boundaries; sliding counters fix it cheaply; sliding logs are exact but heavy.
> - Distributed: shared Redis, atomic INCR or Lua, and an explicit fail-open or fail-closed decision.

### Check yourself
- What flaw does the fixed window counter have? :: Bursts at window boundaries can allow up to 2x the limit within a short interval.
- What two parameters define a token bucket and what do they control? :: Capacity B (maximum burst) and refill rate r (sustained average rate).
- Compute the sliding window counter estimate: previous 50, current 20, 40% into the window. :: 20 + 50 x 0.6 = 50.
- Why do distributed rate limiters need atomic operations? :: Concurrent read-modify-write from multiple servers can both admit requests past the limit.
- What is fail open vs fail closed? :: If the limiter store is down, fail open allows all requests; fail closed rejects them.

### Flashcards
- Token bucket :: Tokens refill at rate r up to capacity B; each request spends a token; allows bursts.
- Leaky bucket :: Queue drained at constant rate; smooths output, overflow rejected.
- Fixed window counter :: Count per time window; cheap but allows boundary bursts.
- Sliding window log :: Store each request timestamp; exact but memory-heavy.
- Sliding window counter :: current + previous x overlap fraction; approximate, cheap, smooth.
- Redis atomic rate limiting :: INCR + EXPIRE for fixed windows; Lua script for token bucket/sliding window.
- Retry-After header :: Tells a rate-limited client how long to wait before retrying.

# Unique ID generation
<!-- mins: 9 | tags: system-design, ids, snowflake -->

> [!TLDR]
> Sharded systems need IDs that are globally unique without a central bottleneck, ideally 64-bit and roughly time-sorted. UUIDv4 needs no coordination but is 128-bit and random (bad for B-trees); UUIDv7 fixes ordering; ticket servers are simple but central; Snowflake packs 41 bits of time, 10 bits of machine and 12 bits of sequence into 64 bits, needing only unique machine IDs and careful clock handling.

> [!DEF] Universally unique identifier (UUID)
> A standard 128-bit identifier that can be generated independently on any machine with a negligible chance of collision. Version 4 is almost entirely random; version 7 starts with a millisecond timestamp, so its IDs sort by creation time.
> *Example:* `3f2b8c1e-9a4d-4c6b-8e21-7d5a0f9b1c42`.

> [!DEF] Snowflake ID
> A 64-bit ID scheme from Twitter in which each generator builds IDs locally from a millisecond timestamp, its own unique machine number and a per-millisecond counter, so IDs are unique without coordination and roughly sorted by time.

> [!DEF] K-sorted ID
> An ID that is approximately, not exactly, ordered by creation time: IDs from different generators may be out of order by up to the clock difference between machines.

## The problem

A single database hands out auto-increment IDs easily. Once data is sharded across many databases, or IDs must be created by many services without a round trip to a central DB, you need a way to generate globally unique IDs at high rate. Often you also want them roughly sortable by time (for feeds, pagination, and B-tree friendly inserts) and to fit in 64 bits.

> [!KEY]
> Start from requirements: size (64 or 128 bits), time-sortability, throughput, and how much coordination you can afford. Each option below sits at a different point on those four axes.

## Options

### UUID (v4)

128-bit random value generated locally. Collision probability is negligible.

Pros: no coordination, generate anywhere (even on clients). Cons: 128 bits (twice a bigint), not time-ordered, so random inserts into B-tree primary keys fragment indexes and hurt write performance. UUIDv7 (newer standard) puts a millisecond timestamp in the high bits, making them time-sortable, which fixes the index locality issue.

### Database auto-increment

Simple, compact, ordered. But a single DB is a bottleneck and SPOF. Multi-master trick: server 1 issues odd IDs, server 2 even (auto_increment_increment = 2). Hard to add servers later, and IDs aren't time-ordered across servers.

### Ticket server

> [!DEF] Ticket server
> A dedicated, central service, often a small database, whose only job is to hand out unique increasing numbers to other services on request.

A dedicated DB whose only job is handing out IDs (Flickr's ticket servers used MySQL REPLACE INTO on a single-row table to get LAST_INSERT_ID). Two ticket servers with odd/even IDs for availability. Simple and gives numeric IDs, but still a central dependency. Clients can fetch ranges (blocks of 1,000 IDs) to reduce load, at the cost of gaps and weaker ordering.

### Snowflake (Twitter)

64-bit ID composed locally by each generator:

```diagram
{"type":"array","title":"Snowflake ID: 64 bits","rows":[{"label":"field","cells":["sign","timestamp","machine","sequence"],"indices":false},{"label":"bits","cells":["1","41","10","12"],"indices":false}],
 "steps":[
  {"rows":[{"label":"field","cells":["sign","timestamp","machine","sequence"],"hl":[1],"indices":false},{"label":"bits","cells":["1","41","10","12"],"indices":false}],"note":"High bits are milliseconds since a custom epoch, so IDs sort by creation time. 2^41 ms ≈ 69.7 years."},
  {"rows":[{"label":"field","cells":["sign","timestamp","machine","sequence"],"hl":[2],"indices":false},{"label":"bits","cells":["1","41","10","12"],"indices":false}],"note":"10 bits identify the generator (often 5 datacenter + 5 worker): up to 1,024 generators, no coordination per ID."},
  {"rows":[{"label":"field","cells":["sign","timestamp","machine","sequence"],"hl":[3],"indices":false},{"label":"bits","cells":["1","41","10","12"],"indices":false}],"note":"12 bits count IDs within the same millisecond on one machine: 4,096 per ms ≈ 4 million per second per node."},
  {"rows":[{"label":"field","cells":["sign","timestamp","machine","sequence"],"indices":false},{"label":"example","cells":["0","1,000,000,000","5","7"],"ok":[1,2,3],"indices":false}],"note":"Example: id = (10^9 << 22) | (5 << 12) | 7 = 4194304000020487. Decode with id >> 22, (id >> 12) & 0x3FF, id & 0xFFF."}]}
```

- Timestamp: milliseconds since a custom epoch (e.g. 2020-01-01). 2^41 ms is about 69.7 years.
- Machine ID: 10 bits, often 5 bits datacenter + 5 bits worker.
- Sequence: increments for IDs within the same millisecond; resets each ms. 4,096 IDs per ms per machine is about 4 million per second per machine.

Properties: 64-bit, roughly time-sorted (k-sorted: ordered across machines up to clock skew), no coordination per ID. Used by Twitter, Discord (their message IDs), and many variants (Instagram's: 41 bits time + 13 bits logical shard ID + 10 bits per-shard sequence, generated inside Postgres; Sonyflake with 10 ms units).

## Snowflake gotchas

> [!PITFALL]
> - Machine ID assignment: must be unique. Assign via config, ZooKeeper/etcd ephemeral nodes, or a DB lease at startup.
> - Clock going backwards (NTP adjustment): could produce duplicates. Generator must detect now < last_timestamp and wait or refuse. Use monotonic clock sources and slew-only NTP.
> - Sequence exhaustion: if 4,096 IDs are used within a ms, wait for the next ms.
> - IDs leak information: creation time and approximate volume. If that matters (e.g. public order IDs), expose a separate opaque ID.

## Comparison

| Method | Size | Sorted by time | Coordination | Throughput | Notes |
|---|---|---|---|---|---|
| UUIDv4 | 128 bits | No | None | Unlimited | Index fragmentation |
| UUIDv7 | 128 bits | Yes (ms) | None | Unlimited | Good modern default if 128 bits is fine |
| Auto-increment | 64 bits | Yes | Single DB | DB-limited | Doesn't survive sharding |
| Ticket server | 64 bits | Roughly | Central service | Moderate, higher with ranges | SPOF unless duplicated |
| Snowflake | 64 bits | Roughly (k-sorted) | Machine ID only | ~4M/s per node | Clock handling required |

## Worked example

Decode a Snowflake-style ID with custom epoch E: timestamp = id >> 22; machine = (id >> 12) & 0x3FF; sequence = id & 0xFFF. Creation time = E + timestamp ms. This is why Discord can show when a message was created from its ID alone.

> [!INTERVIEW]
> Interviewers want you to name the requirements (64-bit? sortable? throughput?) and choose. "Snowflake: 41-bit time, 10-bit machine, 12-bit sequence; machine IDs leased from etcd; on clock rollback we wait." This is also a standalone case study.

> [!DEEP] How unlikely is a random collision, and why random keys hurt B-trees
> **Birthday bound**: with \( b \) random bits and \( n \) IDs, the collision probability is about
>
> $$ p \approx \frac{n^2}{2^{\,b+1}} $$
>
> UUIDv4 has 122 random bits. Even \( n = 10^{12} \) IDs gives \( p \approx 10^{24} / 2^{123} \approx 10^{-13} \). The practical risk is not maths but bad randomness (VM snapshots cloning RNG state, weak PRNGs), so use the OS CSPRNG. A 64-bit random ID, by contrast, reaches a 1% collision chance after only about 600 million IDs, which is why random 64-bit IDs are risky at scale.
>
> **Index locality**: B-tree inserts with increasing keys always touch the rightmost leaf, which stays hot in memory and fills pages to ~100%. Random keys touch a random leaf each time, so the working set is the *whole* index, pages split and sit ~70% full, and write I/O multiplies once the index exceeds RAM. UUIDv7 (RFC 9562, 2024) and ULID put a 48-bit millisecond timestamp first to restore locality while keeping 74+ random bits.
>
> **Clock discipline**: Snowflake's ordering is only "k-sorted": two machines with 5 ms skew can emit IDs out of real-time order by 5 ms. If you need strict causal order across machines, IDs alone cannot provide it; use a single sequencer per ordering domain (e.g. per Kafka partition or per chat channel).

> [!REMEMBER]
> - Pick from requirements: 64 vs 128 bits, sortable or not, throughput, coordination.
> - Snowflake = 1 sign + 41 ms time + 10 machine + 12 sequence; unique machine IDs and clock-rollback handling required.
> - Random UUIDv4 keys fragment B-trees; time-ordered UUIDv7/ULID fix it.

### Check yourself
- Why can random UUIDv4 primary keys hurt write performance? :: Random values insert all over the B-tree, causing page splits and poor cache locality.
- What are the three main fields of a Snowflake ID and their sizes? :: 41-bit timestamp, 10-bit machine ID, 12-bit sequence (plus 1 sign bit).
- How many IDs per second can one Snowflake node generate? :: 4,096 per ms, about 4 million per second.
- What happens if the clock moves backwards and how do you handle it? :: Possible duplicate IDs; detect it and wait until the clock passes the last timestamp (or fail).

### Flashcards
- Snowflake layout :: 1 sign + 41 time (ms) + 10 machine + 12 sequence = 64 bits.
- Snowflake time range :: 2^41 ms is about 69 years from the custom epoch.
- UUIDv7 :: Time-ordered UUID with millisecond timestamp in the high bits; index-friendly.
- Ticket server :: Central DB issuing auto-increment IDs (Flickr); simple but a central dependency.
- k-sorted IDs :: Approximately ordered by time, within clock skew between generators.
- Instagram ID scheme :: 41-bit time + 13-bit logical shard + 10-bit sequence, generated in Postgres.

# Blob storage, presigned uploads, and chunking
<!-- mins: 9 | tags: system-design, storage, s3, uploads -->

> [!TLDR]
> Large immutable files belong in object storage (S3), with metadata in your database and delivery through a CDN. Clients upload and download directly with presigned URLs so app servers never carry bytes; large files use multipart upload for parallelism and resumability; an event-driven pipeline validates and processes each upload.

> [!DEF] Binary large object (blob)
> A piece of data stored and moved as an opaque sequence of bytes, usually large and rarely modified, whose contents the storage system does not interpret.
> *Example:* a photo, a video file, a PDF or a database backup.

> [!DEF] Object storage
> A storage service that keeps blobs as immutable objects in a flat namespace of buckets and keys, each with metadata, read and written whole over HTTP, and replicated by the provider for very high durability.
> *Example:* Amazon S3 storing `photos/user42/9f1c.jpg`.

> [!DEF] Presigned URL
> A URL that carries a cryptographic signature made with the server's credentials, granting whoever holds it permission for one specific operation (such as upload or download) on one object until an expiry time.

> [!DEF] Multipart upload
> An upload method that splits a large object into numbered parts uploaded independently, possibly in parallel, then asks the storage service to assemble them; a failed part is retried on its own instead of restarting the whole file.

## The problem

Images, videos, documents, backups, and logs are large (KB to GB), immutable or rarely modified, and accessed by key. Putting them in a relational DB bloats it, slows backups, and wastes expensive IOPS. Storing them on app server disks ties data to disposable machines.

> [!KEY]
> Object (blob) storage solves this: a flat namespace of buckets and keys, each holding an immutable object plus metadata, accessed over HTTP.

## Object storage properties

Amazon S3 is the reference; Google Cloud Storage, Azure Blob Storage, and on-prem MinIO/Ceph are similar.

- Durability: S3 is designed for 11 nines (99.999999999%) of durability by storing data redundantly across multiple facilities (replication and erasure coding).
- Scale: effectively unlimited objects; single objects up to 5 TB.
- Consistency: S3 provides strong read-after-write consistency for PUTs and DELETEs (since December 2020).
- Cost tiers: Standard, Infrequent Access, Glacier (archival, minutes to hours retrieval). Lifecycle rules move objects between tiers automatically.
- Not a filesystem: no in-place edits or appends, no rename (copy + delete), listing is slow for huge prefixes.

Pattern: metadata (owner, filename, size, status, S3 key) in your DB; bytes in object storage; delivery through a CDN.

## Upload via presigned URLs

Naive: client uploads the file to your API server, which forwards it to S3. Your servers now carry all upload bandwidth and hold connections open for minutes.

Better: the client uploads directly to S3 using a presigned URL.

> [!ANALOGY]
> A presigned URL is a valet ticket: the hotel (your API) checks who you are and hands you a ticket that opens exactly one parking space until midnight. You park the car yourself; the front desk never touches it.

```diagram
{"type":"sequence","title":"Direct upload with a presigned URL","actors":["Client","API","S3"],"gap":170,"reveal":true,"messages":[
 {"from":"Client","to":"API","label":"POST /uploads {name, size, type}","why":"Ask permission to upload; the API authorises the user and validates size and type."},
 {"from":"API","to":"API","label":"row PENDING, presign PUT","why":"Create the metadata row, choose the key, and sign a PUT for that key only (expires in 15 min, size/type constraints)."},
 {"from":"API","to":"Client","label":"{upload_id, presigned_url}","style":"dashed","why":"A small JSON response; no file bytes have touched the API."},
 {"from":"Client","to":"S3","label":"PUT bytes (direct)","hl":true,"why":"The heavy transfer goes straight to S3, which scales ingest for you."},
 {"from":"S3","to":"API","label":"event: object created","style":"dashed","why":"S3 event notification to a queue (or the client calls POST /uploads/{id}/complete)."},
 {"from":"API","to":"API","label":"verify, status UPLOADED","why":"Check the object exists with the expected size/hash, then trigger thumbnails, virus scan, transcoding."}]}
```

> [!KEY]
> A presigned URL embeds a signature computed with your credentials, granting one specific operation on one key until expiry. App servers never touch the bytes.

Same idea for downloads: presigned GET URLs or CDN signed URLs for private content.

## Chunking and multipart upload

Uploading a 5 GB file in one request is fragile: a network blip at 99% restarts everything, and single-stream throughput is limited.

Multipart upload (S3):

1. Initiate: get an upload ID.
2. Upload parts (5 MB to 5 GB each, up to 10,000 parts) in parallel, each with its own presigned URL. Each part returns an ETag.
3. Complete: send the list of part numbers and ETags; S3 assembles the object.
4. Retry only failed parts; resume after app restarts by listing uploaded parts.

```diagram
{"type":"array","title":"Multipart upload of a 5 GB file (100 MB parts, showing 8)","rows":[{"label":"parts","cells":["1","2","3","4","5","6","7","8"]}],
 "steps":[
  {"rows":[{"label":"parts","cells":["1","2","3","4","5","6","7","8"],"hl":[0,1,2,3],"indices":false}],"note":"Initiate to get an upload ID, then upload 4 parts in parallel, each with its own presigned URL."},
  {"rows":[{"label":"parts","cells":["1","2","3","4","5","6","7","8"],"ok":[0,1,3],"bad":[2],"hl":[4,5],"indices":false}],"note":"Parts 1, 2, 4 return ETags. Part 3 fails on a network blip; only that part is retried, not the whole file."},
  {"rows":[{"label":"parts","cells":["1","2","3","4","5","6","7","8"],"ok":[0,1,2,3,4,5,6,7],"indices":false}],"note":"All parts done. Complete with the list of (part number, ETag); S3 assembles the object atomically."}]}
```

Benefits: parallelism (faster), resumability, and memory efficiency. Set a lifecycle rule to abort incomplete multipart uploads after N days, or orphaned parts cost money.

Chunking also enables deduplication when chunks are content-addressed (keyed by hash), which Dropbox-style sync uses (see the file sync case study).

## Processing pipeline after upload

- Validate: size, type (check magic bytes, not just the extension), malware scan.
- Derive: thumbnails, multiple resolutions, transcodes, text extraction.
- Store derivatives under predictable keys; update metadata status; invalidate or populate CDN.

Event-driven: S3 event to SQS/SNS/Lambda, or your own queue.

## Worked example

Photo app: 100 uploads/s at 3 MB average = 300 MB/s ingress. Through API servers at about 100 MB/s each, that needs a fleet just for proxying bytes. With presigned URLs, API servers only issue small JSON responses (100 req/s, trivial), and S3 absorbs the 300 MB/s. A worker pool generates 3 thumbnail sizes per photo.

## Pitfalls

> [!PITFALL]
> - Trusting the client's "upload complete" without verifying the object exists and matches expected size/hash.
> - Public buckets by accident; default to private and serve via signed URLs or CDN with origin access control.
> - Sequential key prefixes used to matter for S3 performance; S3 now scales automatically per prefix (thousands of requests/s per prefix), but extremely hot prefixes still benefit from spreading.

> [!INTERVIEW]
> Whenever a design stores photos, videos or documents, say: "bytes in S3 via presigned PUT, metadata row in the DB, processing triggered by the S3 event, delivery via CDN with signed URLs for private content." Then quantify the bandwidth your API servers no longer carry.

> [!DEEP] How 11 nines is achieved: erasure coding
> Storing 3 full copies costs 3x space and survives the loss of 2 copies. **Erasure coding** (Reed-Solomon) splits an object into \( k \) data fragments and computes \( m \) parity fragments; *any* \( k \) of the \( k+m \) fragments rebuild the object. A 10+4 scheme costs 1.4x space and survives any 4 simultaneous fragment losses, spread across devices, racks and availability zones. That is why object stores are both cheaper and more durable than naive replication.
>
> The cost is repair and read work: rebuilding one lost fragment reads \( k \) others (repair traffic), and small objects carry fixed overhead, so systems often replicate small or hot objects and erasure-code large or cold ones (Facebook's f4 warm-BLOB store, 2014, moved older photos from 3.6x to 2.1x effective replication this way). Durability "nines" come from modelling independent failure rates against repair time: the faster you detect and re-replicate, the smaller the window in which further failures can lose data. Correlated failures (a bad firmware batch, a region-wide bug) are what actually threaten durability, which is why cross-region replication and object versioning still matter for important data.

> [!REMEMBER]
> - Metadata in the DB, bytes in object storage, delivery via CDN.
> - Presigned URLs let clients PUT/GET directly; app servers never carry the bytes.
> - Multipart for big files: parallel parts, retry only failures, abort incomplete uploads with lifecycle rules.

### Check yourself
- Why upload directly to S3 via presigned URLs? :: App servers avoid carrying upload bandwidth and long connections; S3 scales the ingest.
- What does a presigned URL grant? :: Time-limited permission for one specific operation (PUT or GET) on one object key, signed with server credentials.
- Three benefits of multipart upload? :: Parallel transfer, resuming by retrying only failed parts, and bounded memory.
- Where do metadata and bytes live in a typical design? :: Metadata in a database; bytes in object storage; delivered via CDN.

### Flashcards
- Object storage :: Flat bucket/key store of immutable objects over HTTP; cheap, durable, massively scalable.
- S3 durability design target :: 11 nines (99.999999999%).
- Presigned URL :: Signed, expiring URL letting a client upload or download one object directly.
- Multipart upload :: Split a large object into parts uploaded in parallel and assembled on completion.
- S3 lifecycle rules :: Automatically transition objects to cheaper tiers or delete them (including incomplete uploads).
- Validate uploads by :: Checking object existence, size, magic bytes/type, and malware scan server-side.

# Search: inverted indexes, Elasticsearch, and typeahead
<!-- mins: 10 | tags: system-design, search, elasticsearch, trie -->

> [!TLDR]
> Full-text search uses an inverted index: term → sorted list of documents (and positions), built by an analysis pipeline (tokenise, lowercase, stem) that runs identically on queries. BM25 plus business signals ranks the matches. Elasticsearch shards Lucene indexes and is a derived index fed from the primary DB via CDC, never the source of truth. Typeahead uses a trie with precomputed top-k completions per node.

> [!DEF] Full-text search
> Finding documents whose free text matches the words of a query, including variations of those words, and ranking them by relevance, rather than requiring an exact match on a whole field.

> [!DEF] Inverted index
> A data structure that maps each term to the sorted list of documents containing it (its postings list), often with the positions where it occurs, so a query looks up its terms instead of scanning every document.
> *Example:* "wireless" → {doc 1, doc 3}.

> [!DEF] Elasticsearch
> An open-source distributed search engine built on the Apache Lucene library that stores JSON documents in sharded, replicated inverted indexes and serves full-text queries, filters and aggregations over HTTP.

> [!DEF] Trie (prefix tree)
> A tree that stores strings one character per edge, so all strings sharing a prefix share the same path from the root and all completions of a prefix sit in one subtree.
> *Example:* "car", "cart" and "cat" share the path c → a.

## The problem

"Find all products whose description contains 'wireless noise cancelling'." In SQL this is WHERE description LIKE '%wireless%', which scans every row and can't rank by relevance, handle typos, or match "cancel" to "cancelling". Search needs a different data structure.

## The inverted index

A forward index maps document to words. An inverted index maps each term to the list of documents containing it (a postings list), like the index at the back of a book.

Docs: 1 "wireless headphones noise cancelling", 2 "wired headphones", 3 "wireless mouse".

```diagram
{"type":"matrix","title":"Inverted index (cell = word position in the doc)","rows":["wireless","headphones","noise","cancel","wired","mouse"],"cols":["doc 1","doc 2","doc 3"],
 "values":[[0,null,0],[1,1,null],[2,null,null],[3,null,null],[null,0,null],[null,null,1]],
 "steps":[
  {"note":"Each row is a postings list: the docs containing that term, with positions. 'cancel' is the stemmed form of 'cancelling'."},
  {"hl":[[0,0],[0,2],[1,0],[1,1]],"note":"Query 'wireless headphones': postings {1, 3} and {1, 2}. Intersect sorted lists by merging."},
  {"hl":[[0,0],[1,0]],"note":"Result {1}. Positions 0 and 1 are adjacent, so doc 1 also matches the phrase \"wireless headphones\"."}]}
```

> [!DEF] Stemming
> Reducing each word to a common root form by stripping endings, applied to both documents and queries so that different forms of a word match each other.
> *Example:* "cancelling", "cancelled" and "cancels" all become "cancel".

> [!KEY]
> Building it (analysis pipeline): tokenise, lowercase, remove stop words, stem or lemmatise ("cancelling" to "cancel"), optionally add synonyms. The same analysis runs on queries.

Positions allow phrase queries ("noise cancelling" adjacent). Postings lists are sorted by doc ID so intersection is a fast merge.

## Ranking

> [!DEF] BM25 (Best Matching 25)
> A standard relevance-scoring formula for text search that ranks a document higher when it contains the query's terms more often (with diminishing returns), when those terms are rare across all documents, and when the document is shorter.

Matching gives a set; ranking orders it. Classic scoring is BM25 (successor of TF-IDF):

- Term frequency: more occurrences in a doc means more relevant, with diminishing returns.
- Inverse document frequency: rare terms ("noise") matter more than common ones ("the").
- Document length normalisation: a match in a short title beats one in a long essay.

Production search combines text relevance with business signals (popularity, recency, personalisation) and often a learned ranking model, plus vector (semantic) search in hybrid systems.

## Elasticsearch basics

Elasticsearch (and the OpenSearch fork) is a distributed search engine built on Apache Lucene.

- Index: collection of documents (like a table), with a mapping (schema).
- Shards: an index is split into primary shards (each a Lucene index); each has replica shards for availability and read throughput.
- Near-real-time: new documents become searchable after a refresh (default 1 second), not instantly.
- Query flow: the coordinating node scatters the query to one copy of each shard, each returns its top-k, the coordinator merges (scatter-gather).
- Beyond text: aggregations (facets like "brand: Sony (120)"), geo queries, log analytics (ELK stack).

## Search as a secondary index

Elasticsearch is not your source of truth (weaker durability and transactional guarantees, and mappings change). Pattern:

```diagram
{"type":"flow","title":"Search as a derived, secondary index","gap":[175,92],"nodes":[
 {"id":"app","label":"App writes","kind":"actor","col":0,"row":0},
 {"id":"db","label":"Primary DB","sub":"source of truth","kind":"store","col":1,"row":0},
 {"id":"k","label":"CDC / Kafka","kind":"queue","col":2,"row":0},
 {"id":"ix","label":"Indexer","col":2,"row":1},
 {"id":"es","label":"Elasticsearch","sub":"shards + replicas","kind":"store","col":1,"row":1,"hl":true},
 {"id":"s","label":"Search API","col":0,"row":1}],
 "edges":[{"from":"app","to":"db"},{"from":"db","to":"k","style":"dashed"},{"from":"k","to":"ix","style":"dashed"},{"from":"ix","to":"es","style":"dashed"},
 {"from":"s","to":"es","label":"query → IDs"},{"from":"s","to":"db","label":"hydrate details","style":"dashed"}],
 "caption":"The index lags the DB by seconds and can be rebuilt from it at any time."}
```

Writes go to the DB; a change stream (Debezium CDC or app events via Kafka) updates the index asynchronously. Search lags by seconds, which is normally acceptable. You can rebuild the index from the DB at any time.

## Typeahead (autocomplete) with a trie

Autocomplete must return suggestions within about 100 ms per keystroke. A trie (prefix tree) stores strings by character, so all completions of a prefix live in one subtree.

```diagram
{"type":"tree","title":"Trie with top-k cached at each node","root":{"id":"root","label":"·","children":[
 {"id":"c","label":"c","children":[{"id":"ca","label":"a","sub":"top: car, cat, cart","children":[
   {"id":"car","label":"r","sub":"car 9000","children":[{"id":"cart","label":"t","sub":"cart 3000"}]},
   {"id":"cat","label":"t","sub":"cat 7000"}]}]},
 {"id":"t","label":"t","children":[{"id":"tr","label":"r","children":[{"id":"tre","label":"e","children":[{"id":"tree","label":"e","sub":"tree 4000"}]}]}]}]},
 "steps":[
  {"hl":["root","c"],"note":"User types 'c': walk one edge."},
  {"hl":["root","c","ca"],"ok":["ca"],"note":"User types 'ca': the node already stores its top-3 completions, so return them without visiting the subtree."},
  {"hl":["root","c","ca","car","cart"],"dim":["t","tr","tre","tree"],"note":"Without caching, 'ca' would need a traversal of the whole subtree; for a prefix like 'a' that is millions of nodes."}]}
```

Naive lookup walks to the prefix node then traverses the whole subtree to find the most popular completions: too slow for short prefixes like "a". Optimisation: store the precomputed top-k suggestions at every node. Lookup becomes O(length of prefix) and returns a ready list.

Trade-offs: storing top-k at every node multiplies memory, and updating counts means updating all ancestors. So tries are usually rebuilt offline (hourly/daily) from aggregated query logs, then loaded into memory on serving nodes, rather than updated per search. Full design is in the typeahead case study.

Alternatives: Elasticsearch completion suggester (FST-based), edge n-gram indexing, or a simple prefix-to-suggestions key-value table (prefixes up to length N precomputed) cached in Redis.

## Pitfalls

> [!PITFALL]
> - Using SQL LIKE '%term%' at scale.
> - Making search the source of truth.
> - Too many shards (overhead per shard) or too few (can't scale); shard count is hard to change without reindexing.
> - Deep pagination in Elasticsearch (from + size of 10,000+) is expensive; use search_after cursors.

> [!INTERVIEW]
> When search appears in requirements, say: "Inverted index in Elasticsearch, fed asynchronously from the primary DB via CDC/Kafka; search returns IDs, we hydrate from cache." Then mention ranking signals and refresh lag.

> [!DEEP] BM25 exactly, Lucene segments, and hybrid search
> For a query with terms \( q_i \) and document \( D \) of length \( |D| \):
>
> $$ \text{score}(D) = \sum_i \text{IDF}(q_i) \cdot \frac{f(q_i, D)\,(k_1 + 1)}{f(q_i, D) + k_1\left(1 - b + b\,\frac{|D|}{\text{avgdl}}\right)} $$
>
> \( f \) is the term's frequency in \( D \); \( k_1 \approx 1.2 \) controls saturation (the 10th occurrence adds little); \( b \approx 0.75 \) controls length normalisation against the average document length avgdl; \( \text{IDF} = \ln\!\left(1 + \frac{N - n + 0.5}{n + 0.5}\right) \) rewards terms that appear in few of the \( N \) documents.
>
> **Lucene is an LSM design**: new documents go to an in-memory buffer; a *refresh* writes an immutable segment that becomes searchable (hence near-real-time); background merges combine segments and purge deleted docs. Updates are delete + re-insert. Postings are compressed (delta + bit-packing) and intersected with skip lists, so AND queries jump over non-matching blocks.
>
> **Hybrid retrieval**: modern systems run BM25 and a vector (embedding) search side by side, the latter with an approximate nearest-neighbour index such as HNSW, then fuse results, commonly with reciprocal rank fusion \( \sum 1/(k + \text{rank}) \) with \( k \approx 60 \), and finally re-rank the top few hundred with a learned model. Lexical search catches exact names and codes; vectors catch paraphrases.

> [!REMEMBER]
> - Inverted index: term → sorted postings (doc IDs + positions); same analyser for docs and queries.
> - Elasticsearch is a derived index fed by CDC; search returns IDs, hydrate from DB/cache.
> - Typeahead: trie with top-k at each node, rebuilt offline from query logs.

### Check yourself
- What is an inverted index? :: A map from each term to the sorted list of documents (and positions) containing it.
- Why must the same analysis run on queries and documents? :: So tokens match: "Cancelling" in a query must stem/lowercase to the same "cancel" as indexed text.
- Why not use Elasticsearch as the source of truth? :: Weaker durability/transactions and reindexing needs; it's a derived index rebuilt from the primary DB.
- How do you make trie lookups fast for short prefixes? :: Precompute and store the top-k completions at each node.
- What does BM25 reward? :: Term frequency (with saturation), rare terms (IDF), and shorter documents (length normalisation).

### Flashcards
- Postings list :: Sorted list of doc IDs (and positions) for a term in an inverted index.
- Stemming :: Reducing words to a root form ("cancelling" to "cancel") so variants match.
- BM25 :: Standard relevance score using term frequency, inverse document frequency, and length normalisation.
- Elasticsearch refresh interval :: Documents become searchable after refresh (default 1 s): near-real-time.
- Elasticsearch query execution :: Scatter to each shard, each returns top-k, coordinator merges.
- Trie top-k caching :: Store best completions at each node so lookup is O(prefix length).
- Keep search index in sync via :: CDC or events through a queue into an indexer.

# Microservices, service discovery, API gateways, and service mesh
<!-- mins: 10 | tags: system-design, microservices, architecture -->

> [!TLDR]
> Microservices split a system into independently deployable services that each own one business capability and its data. You gain team autonomy, per-service scaling and failure isolation; you pay with network calls, no cross-service joins or transactions, and heavy operations (discovery, gateways, tracing, meshes). Start with a modular monolith and extract services when a real team, scaling or reliability need appears.

> [!DEF] Monolith
> An application built and deployed as a single unit, with all features running in one process and usually sharing one database; a modular monolith keeps strict internal module boundaries while still deploying as one unit.

> [!DEF] Microservices
> An architecture in which a system is split into many small services, each owning one business capability and its own data, deployed independently and communicating only over the network through APIs or events.

> [!DEF] Service discovery
> The mechanism by which a service finds the current network addresses of healthy instances of another service, typically through a registry that instances register with and that tracks their health.

> [!DEF] Service mesh
> An infrastructure layer of proxies placed next to every service instance, configured centrally, that handles service-to-service traffic concerns (load balancing, retries, timeouts, encryption, telemetry) outside the application code.

## The problem

A monolith is one deployable application containing all features. It is simple at first. As the company grows to hundreds of engineers, everyone deploys the same artifact, a bug in one feature takes down all features, and one hot component (search) forces scaling the whole app.

Microservices split the system into independently deployable services, each owning one business capability and its data.

> [!ANALOGY]
> A monolith is one big restaurant kitchen: easy to coordinate, but one grease fire closes everything. Microservices are a food court: each stall runs independently and a broken fryer closes one stall, but now you need signage, a shared seating plan and someone to handle orders that span stalls.

## Monolith vs microservices

| | Monolith | Microservices |
|---|---|---|
| Deployment | One unit; simple | Many units; independent releases |
| Scaling | Whole app | Per service |
| Team autonomy | Low at large scale | High: team owns service end to end |
| Calls between modules | In-process function calls (ns) | Network calls (ms), can fail |
| Data | One shared DB, easy joins and transactions | DB per service; no cross-service joins/transactions |
| Debugging | Single stack trace | Distributed tracing required |
| Operational overhead | Low | High: CI/CD, monitoring, discovery per service |
| Failure isolation | Poor | Good, if designed with resilience patterns |

Amazon and Netflix are classic microservice examples; Shopify and Stack Overflow run large, successful (modular) monoliths. Several companies have publicly moved some services back to monoliths when overhead outweighed benefits.

> [!KEY]
> Advice: start with a modular monolith (clear internal module boundaries), extract services when a specific team, scaling, or reliability need appears. In interviews, it is fine to draw services, but justify boundaries by domain (users, orders, payments) and scaling needs.

## Service boundaries

> [!DEF] Bounded context
> A part of a business domain within which terms and data models have one consistent meaning, owned by one team; a term from domain-driven design that is a natural boundary for a service.
> *Example:* "order" in the Orders context vs "shipment" in the Shipping context.

- Split by business capability (bounded context): Orders, Payments, Catalog, Notifications.
- Each service owns its data; others access it only via its API or events. Shared databases recreate monolith coupling.
- Avoid chatty boundaries: if two services call each other on every request, they probably belong together.

## Service discovery

Instances come and go (autoscaling, deploys). How does Orders find a healthy Payments instance?

| Approach | How | Examples |
|---|---|---|
| Client-side discovery | Client queries a registry, picks an instance, balances itself | Netflix Eureka + Ribbon |
| Server-side discovery | Client calls a load balancer/VIP that knows instances | AWS ALB, Kubernetes Service (kube-proxy) |
| DNS-based | Service name resolves to instance IPs | Kubernetes DNS, Consul DNS |

The registry (Consul, etcd, ZooKeeper, Eureka, or Kubernetes API) tracks instances via registration and health checks/heartbeats.

## API gateway

A single entry point in front of internal services for external clients.

```diagram
{"type":"flow","title":"API gateway in front of services","gap":[170,92],"nodes":[
 {"id":"m","label":"Mobile","kind":"actor","col":0.5,"row":0},
 {"id":"w","label":"Web","kind":"actor","col":1.5,"row":0},
 {"id":"g","label":"API gateway","sub":"auth, TLS, rate limits, routing","col":1,"row":1,"hl":true,"wide":true},
 {"id":"u","label":"Users","col":0,"row":2},
 {"id":"o","label":"Orders","col":1,"row":2},
 {"id":"c","label":"Catalog","col":2,"row":2},
 {"id":"reg","label":"Service registry","sub":"Consul / k8s","kind":"external","col":2,"row":1}],
 "edges":[{"from":"m","to":"g"},{"from":"w","to":"g"},{"from":"g","to":"u"},{"from":"g","to":"o"},{"from":"g","to":"c"},{"from":"reg","to":"g","label":"instances","style":"dashed"}],
 "groups":[{"label":"Internal services (own their data)","nodes":["u","o","c"]}],
 "caption":"Cross-cutting concerns live in the gateway; business logic stays in the services."}
```

The gateway handles auth, TLS, rate limiting, routing, request aggregation, versioning, logging and response caching.

Examples: Kong, AWS API Gateway, Apigee, Envoy-based gateways, NGINX. A backend-for-frontend (BFF) is a gateway tailored per client type (mobile vs web), sometimes implemented with GraphQL.

> [!PITFALL]
> Risk: the gateway becomes a bottleneck or a dumping ground for business logic. Keep it to cross-cutting concerns.

## Service mesh (brief)

> [!DEF] Sidecar proxy
> A proxy process deployed alongside each instance of a service (on the same host or pod) through which all of that instance's network traffic passes, so networking features can be added without changing the service.
> *Example:* an Envoy container in every Kubernetes pod.

> [!DEF] Mutual TLS (mTLS)
> A form of TLS encryption in which both sides of a connection present certificates and verify each other's identity, rather than only the client verifying the server.

As services multiply, every one needs retries, timeouts, mTLS, metrics, and traffic shifting. Instead of reimplementing in every language, a service mesh runs a sidecar proxy (usually Envoy) next to each service instance; all traffic flows through it.

```diagram
{"type":"flow","title":"Service mesh: sidecars + control plane","gap":[170,92],"nodes":[
 {"id":"a","label":"Orders","sub":"app code","col":0,"row":1},
 {"id":"pa","label":"Envoy sidecar","col":1,"row":1,"hl":true},
 {"id":"pb","label":"Envoy sidecar","col":2,"row":1,"hl":true},
 {"id":"b","label":"Payments","sub":"app code","col":2,"row":2},
 {"id":"cp","label":"Control plane","sub":"Istio / Linkerd","col":1.5,"row":0}],
 "edges":[{"from":"a","to":"pa","label":"localhost"},{"from":"pa","to":"pb","label":"mTLS, retries"},{"from":"pb","to":"b","label":"localhost"},
 {"from":"cp","to":"pa","label":"config","style":"dashed"},{"from":"cp","to":"pb","style":"dashed"}],
 "groups":[{"label":"Data plane","nodes":["pa","pb"]}],
 "caption":"The app only talks to localhost; the sidecars do discovery, load balancing, encryption and telemetry."}
```

- Data plane: the sidecar proxies doing load balancing, retries, mTLS, telemetry.
- Control plane: configures all proxies (Istio, Linkerd).

Gains: uniform security and observability, canary routing without code changes. Costs: extra hop latency (sub-millisecond to few ms), resource overhead, operational complexity.

## Communication styles

- Synchronous (REST/gRPC): simple request/response; creates temporal coupling (if Payments is down, Orders fails).
- Asynchronous (events via Kafka): services react to events; better isolation, eventual consistency.

Prefer async for workflows that don't need an immediate answer, sync where the user is waiting for a result.

## Worked example

An e-commerce checkout: client calls gateway; gateway authenticates and routes to Checkout service. Checkout calls Inventory (gRPC, sync, to reserve stock) and Payments (sync, to authorise card), then publishes OrderPlaced. Email, Analytics, and Shipping consume asynchronously. If Email is down, checkout still succeeds.

> [!INTERVIEW]
> Interviewers may ask "monolith or microservices?". Answer with context: team size, scaling differences between components, deployment independence, and the cost (network failures, distributed data). Don't default to 30 microservices for a 3-feature system.

> [!DEEP] Conway's law, the distributed monolith, and the availability tax
> **Conway's law** (1968): systems mirror the communication structure of the organisations that build them. The "inverse Conway manoeuvre" designs team boundaries first so the architecture follows. Service boundaries that cut across teams produce constant cross-team coordination, which defeats the point.
>
> **Distributed monolith**: services that must be deployed together, share a database, or call each other synchronously in long chains have all the costs of microservices and none of the benefits. Symptoms: lock-step releases, cascading failures, and every feature touching five repos.
>
> **The availability tax**: a request that synchronously traverses \( k \) services each at 99.9% has at best \( 0.999^k \) availability: 10 hops gives 99.0%, about 3.6 days of failure a year. Latency adds similarly, and tail latency compounds with fan-out. Mitigations: keep the synchronous path short (aggregate data via events into the service that needs it), cache, set deadlines that propagate (gRPC deadlines), and degrade gracefully when non-critical calls fail.
>
> **Data across services**: without shared transactions you use sagas for workflows, the outbox pattern for reliable events, and replicated read models (each service keeps a local copy of the data it needs). Uber's "domain-oriented microservice architecture" (2020) is a public account of regrouping ~2,200 services into domains with gateways to control this complexity.

> [!REMEMBER]
> - Split by business capability; each service owns its data; no shared database.
> - Discovery (registry + health checks), a gateway for cross-cutting concerns, a mesh for uniform retries/mTLS/telemetry.
> - Start with a modular monolith; every sync hop costs availability and latency.

### Check yourself
- Two major costs of microservices compared with a monolith? :: Network calls that can fail/add latency, and loss of cross-service joins/transactions (plus operational overhead).
- Why should each service own its database? :: To keep services independently deployable and avoid coupling through shared schemas.
- Client-side vs server-side discovery? :: Client-side: client queries registry and balances itself; server-side: client calls an LB that knows the instances.
- What does a service mesh sidecar provide? :: Retries, timeouts, mTLS, load balancing, and telemetry without changing application code.

### Flashcards
- Modular monolith :: Single deployable with strict internal module boundaries; common recommended starting point.
- Bounded context :: Domain area with its own model and language; a natural microservice boundary.
- API gateway :: Single external entry point handling auth, routing, rate limits, TLS, aggregation.
- Backend for frontend (BFF) :: A gateway/API layer tailored to one client type.
- Service registry :: Tracks live service instances via registration and health checks (Consul, etcd, Eureka).
- Service mesh :: Sidecar proxies (data plane) configured by a control plane (Istio, Linkerd).
- Temporal coupling :: Sync call chains fail if any downstream service is unavailable.

# Resilience: timeouts, retries, circuit breakers, bulkheads, load shedding
<!-- mins: 11 | tags: system-design, resilience, reliability -->

> [!TLDR]
> In distributed systems something is always failing; resilience is about stopping one failure from spreading. Put a timeout on every call, retry only idempotent operations with exponential backoff and jitter at one layer, trip a circuit breaker to fail fast, isolate resources with bulkheads, degrade gracefully, and shed load when overloaded so the requests you keep still succeed.

> [!DEF] Timeout
> A limit on how long a caller will wait for a response before giving up and treating the call as failed, so a hung dependency cannot hold the caller's threads and connections indefinitely.

> [!DEF] Circuit breaker
> A wrapper around calls to a dependency that tracks failures and, once they pass a threshold, "opens" to reject calls immediately for a cool-down period, then lets a few trial calls through to check whether the dependency has recovered.

> [!DEF] Bulkhead
> A resilience pattern that gives each dependency or workload its own limited pool of resources (threads, connections, servers), so one misbehaving part can exhaust only its own pool and not everyone's.

> [!DEF] Load shedding
> Deliberately rejecting some incoming requests, usually the lowest-priority or oldest ones, when a system is beyond its capacity, so that the requests it does accept still complete in time.

## The problem

In a distributed system, something is always failing: a slow disk, a GC pause, a network blip, an overloaded dependency. The danger is not the single failure but its spread. A slow service makes callers wait, their threads fill up, they become slow, and the failure cascades upward until the whole site is down.

```diagram
{"type":"flow","title":"How a slow dependency cascades","gap":[175,90],"nodes":[
 {"id":"u","label":"Users","kind":"actor","col":0,"row":0},
 {"id":"web","label":"Web tier","sub":"threads all waiting","col":1,"row":0},
 {"id":"ord","label":"Orders","sub":"pool exhausted","col":2,"row":0},
 {"id":"rec","label":"Recommendations","sub":"GC pause: 10 s","col":2,"row":1,"bad":true},
 {"id":"pay","label":"Payments","sub":"healthy, unreachable","col":1,"row":1}],
 "edges":[{"from":"u","to":"web","label":"timeouts"},{"from":"web","to":"ord"},{"from":"ord","to":"rec","label":"no timeout","hl":true},{"from":"web","to":"pay","style":"dashed"}],
 "steps":[
  {"note":"Recommendations stalls. Orders calls it with no timeout, so each Orders thread blocks."},
  {"nodes":[{"id":"u","label":"Users","kind":"actor","col":0,"row":0},{"id":"web","label":"Web tier","sub":"threads all waiting","col":1,"row":0,"bad":true},{"id":"ord","label":"Orders","sub":"pool exhausted","col":2,"row":0,"bad":true},{"id":"rec","label":"Recommendations","sub":"GC pause: 10 s","col":2,"row":1,"bad":true},{"id":"pay","label":"Payments","sub":"healthy, unreachable","col":1,"row":1}],
   "note":"Orders' thread pool fills, so the web tier's calls to Orders block too. Now checkout fails even though Payments is perfectly healthy."}],
 "caption":"Timeouts, bulkheads and circuit breakers each cut this chain at a different point."}
```

> [!KEY]
> Resilience patterns contain failures.

## Timeouts

Every network call needs a timeout. Without one, a hung dependency holds threads and connections forever.

- Set timeouts from the dependency's latency distribution, e.g. slightly above its p99.9.
- Use deadlines that propagate: if the user request has 2 s total, a downstream call made at 1.5 s gets at most 0.5 s (gRPC supports deadline propagation).
- Separate connect timeout (short) from read timeout.

## Retries with exponential backoff and jitter

> [!DEF] Retry storm
> A surge of load created when many clients retry failed requests at once, often at several layers, hitting a struggling service with a multiple of its normal traffic exactly when it can least handle it.

Retries fix transient failures but can multiply load. If 1,000 clients retry instantly and in sync, they hammer a recovering service (retry storm).

Exponential backoff: wait base x 2^attempt (100 ms, 200 ms, 400 ms, ...) up to a cap. Jitter: randomise the wait so clients spread out. AWS's recommended "full jitter": sleep = random(0, min(cap, base x 2^attempt)).

$$
\text{sleep}_n = \text{random}\big(0,\ \min(\text{cap},\ \text{base} \cdot 2^{n})\big)
$$

Here \( n \) is the attempt number, base is the first delay and cap bounds the wait.

```diagram
{"type":"timeline","title":"Three clients retrying (base 1 s)","width":420,"lanes":["Client A","Client B","Client C","Server"],"unit":"s","max":10,"tick":1,
 "spans":[{"lane":"Client A","start":0,"end":0.4},{"lane":"Client A","start":1,"end":1.4},{"lane":"Client A","start":3,"end":3.4},{"lane":"Client A","start":7,"end":7.4},
  {"lane":"Client B","start":0,"end":0.4},{"lane":"Client B","start":1,"end":1.4},{"lane":"Client B","start":3,"end":3.4},{"lane":"Client B","start":7,"end":7.4},
  {"lane":"Client C","start":0,"end":0.4},{"lane":"Client C","start":1,"end":1.4},{"lane":"Client C","start":3,"end":3.4},{"lane":"Client C","start":7,"end":7.4},
  {"lane":"Server","start":0,"end":0.6,"label":"3","hl":true},{"lane":"Server","start":1,"end":1.6,"label":"3","hl":true},{"lane":"Server","start":3,"end":3.6,"label":"3","hl":true},{"lane":"Server","start":7,"end":7.6,"label":"3","hl":true}],
 "steps":[
  {"note":"Backoff without jitter: waits of 1, 2, 4 s. Every client retries at exactly the same moments, so the recovering server sees synchronised spikes."},
  {"spans":[{"lane":"Client A","start":0,"end":0.4},{"lane":"Client A","start":0.6,"end":1.0},{"lane":"Client A","start":2.1,"end":2.5},{"lane":"Client A","start":4.9,"end":5.3},
   {"lane":"Client B","start":0,"end":0.4},{"lane":"Client B","start":0.2,"end":0.6},{"lane":"Client B","start":1.7,"end":2.1},{"lane":"Client B","start":5.8,"end":6.2},
   {"lane":"Client C","start":0,"end":0.4},{"lane":"Client C","start":0.9,"end":1.3},{"lane":"Client C","start":2.6,"end":3.0},{"lane":"Client C","start":3.9,"end":4.3},
   {"lane":"Server","start":0,"end":0.6,"label":"3","hl":true},{"lane":"Server","start":0.6,"end":1.3,"label":"1"},{"lane":"Server","start":1.7,"end":2.5,"label":"1"},{"lane":"Server","start":2.6,"end":3.2,"label":"1"},{"lane":"Server","start":3.9,"end":4.5,"label":"1"},{"lane":"Server","start":4.9,"end":5.5,"label":"1"},{"lane":"Server","start":5.8,"end":6.4,"label":"1"}],
   "note":"Full jitter: each wait is random in [0, base × 2^n]. Retries spread out, the server sees a trickle instead of waves, and total work is lower."}]}
```

Rules:

- Retry only idempotent operations, or use idempotency keys.
- Retry only retryable errors (timeouts, 503, connection reset), not 400s.
- Cap attempts (e.g. 3) and use a retry budget: allow retries to add at most 10% extra load.
- Retry at one layer only. If each of 4 layers makes up to 3 attempts, one failure produces 3^4 = 81 attempts at the bottom.

> [!PITFALL]
> Retries are the most common cause of outages *getting worse*. Each layer adding "just 3 retries" multiplies load at the bottom exactly when the bottom is struggling. Retry at one layer, with a budget.

## Circuit breaker

If a dependency is failing, stop calling it for a while. Fail fast instead of waiting for timeouts, and give it room to recover.

> [!ANALOGY]
> The electrical breaker in your house: when a circuit overloads, it trips so the wiring doesn't burn, and you try resetting it after a while. If it trips again immediately, you leave it off.

```diagram
{"type":"flow","title":"Circuit breaker state machine","gap":[175,110],"nodes":[
 {"id":"c","label":"CLOSED","sub":"calls pass through","col":0,"row":0},
 {"id":"o","label":"OPEN","sub":"fail fast + fallback","col":2,"row":0},
 {"id":"h","label":"HALF-OPEN","sub":"a few trial calls","col":1,"row":1}],
 "edges":[{"from":"c","to":"o","label":"failures > threshold"},{"from":"o","to":"h","label":"after cool-down"},
 {"from":"h","to":"c","label":"probes succeed"},{"from":"h","to":"o","label":"probe fails","bend":-40,"style":"dashed"}],
 "steps":[
  {"nodes":[{"id":"c","label":"CLOSED","sub":"calls pass through","col":0,"row":0,"hl":true},{"id":"o","label":"OPEN","sub":"fail fast + fallback","col":2,"row":0},{"id":"h","label":"HALF-OPEN","sub":"a few trial calls","col":1,"row":1}],"note":"Normal operation: every call goes to the dependency; the breaker counts failures in a rolling window."},
  {"nodes":[{"id":"c","label":"CLOSED","sub":"calls pass through","col":0,"row":0},{"id":"o","label":"OPEN","sub":"fail fast + fallback","col":2,"row":0,"bad":true},{"id":"h","label":"HALF-OPEN","sub":"a few trial calls","col":1,"row":1}],"note":"Error rate crosses the threshold (e.g. 50% of the last 20 calls): trip to OPEN. Calls fail immediately with a fallback, freeing threads."},
  {"nodes":[{"id":"c","label":"CLOSED","sub":"calls pass through","col":0,"row":0},{"id":"o","label":"OPEN","sub":"fail fast + fallback","col":2,"row":0},{"id":"h","label":"HALF-OPEN","sub":"a few trial calls","col":1,"row":1,"hl":true}],"note":"After the cool-down (e.g. 30 s), let a few probe calls through to test recovery."},
  {"nodes":[{"id":"c","label":"CLOSED","sub":"calls pass through","col":0,"row":0,"ok":true},{"id":"o","label":"OPEN","sub":"fail fast + fallback","col":2,"row":0},{"id":"h","label":"HALF-OPEN","sub":"a few trial calls","col":1,"row":1}],"note":"Probes succeed: close the breaker and resume traffic. If a probe fails, go straight back to OPEN for another cool-down."}]}
```

Popularised by Netflix Hystrix; now in Resilience4j, Polly (.NET), Envoy outlier detection. When open, return a fallback: cached data, a default, or a degraded response.

## Bulkhead

Named after ship compartments that keep one leak from sinking the ship. Isolate resources per dependency or per workload so one cannot exhaust everything.

- Separate thread pools or connection pools per downstream service: if Recommendations hangs, only its 20 threads block; checkout threads remain free.
- Separate clusters for critical vs non-critical traffic, or per large tenant.

## Graceful degradation

> [!DEF] Graceful degradation
> Designing a system so that when a component fails it keeps working with reduced functionality (cached, default or partial results) instead of failing completely.
> *Example:* showing popular titles when personalised recommendations are down.

Serve a reduced experience instead of an error.

- Netflix: if personalised recommendations fail, show popular titles.
- E-commerce: if reviews service is down, render the product page without reviews.
- Feature flags to turn off expensive features under load.

Design every page with "what if this dependency is down?" in mind; classify dependencies as critical or optional.

## Load shedding and admission control

> [!DEF] Goodput
> The rate of requests a system completes successfully and in time to be useful, as opposed to throughput, which also counts work that ends in errors or arrives after the client has given up.

When overloaded, processing everything makes every request slow and eventually all time out (goodput collapses). Better to reject some requests quickly so the rest succeed.

```diagram
{"type":"plot","title":"Goodput under overload (capacity = 100 req/s)","x":[0,200],"y":[0,120],"xlabel":"offered load (req/s)","ylabel":"successful req/s","series":[
 {"label":"no shedding","fn":"x < 100 ? x : max(0, 100 - 1.5*(x-100))"},
 {"label":"with load shedding","fn":"min(x, 100)","style":"dashed"}],
 "marks":[{"x":100,"label":"capacity"}],
 "caption":"Without shedding, queues grow, everything times out and useful work collapses; with shedding, goodput stays at capacity."}
```

- Reject when queue depth or concurrency exceeds a limit (return 503 or 429).
- Prioritise: drop low-priority traffic (prefetch, analytics, batch) before user-facing checkout.
- Drop requests that have already waited longer than the client timeout; the client has given up.
- Adaptive concurrency limits (like TCP congestion control) adjust limits from observed latency.

## Other patterns

- Rate limiting (protect from callers).
- Idempotency (make retries safe).
- Health checks and automatic instance replacement.
- Redundancy across availability zones and regions.
- Chaos engineering: deliberately inject failures (Netflix Chaos Monkey) to verify resilience.

## Worked example

Product page calls Catalog (critical), Pricing (critical), Reviews (optional), Recommendations (optional). Settings: 300 ms timeout each, calls in parallel; 2 retries with full jitter only for Catalog and Pricing GETs; circuit breaker per dependency opening at 50% errors over 20 requests, 30 s cool-down; separate connection pools per dependency (bulkheads). If Reviews' breaker is open, render without reviews. If Pricing fails after retries, show "price unavailable" and disable Buy rather than showing a stale price.

> [!INTERVIEW]
> When asked "what if service X is slow or down?", answer in layers: timeout, retry with backoff and jitter if idempotent, circuit breaker with fallback, bulkhead so it doesn't affect other features, and degraded UX. Mention retry storms to show depth.

> [!DEEP] Tail latency, hedged requests, and metastable failures
> **Tail at scale** (Dean and Barroso, CACM 2013): with fan-out, a rare slow server becomes a common slow request. Their fix is **hedged requests**: send the request to one replica; if no reply within roughly the p95 latency, send a second copy to another replica and use whichever answers first. Waiting until the p95 bounds the extra load to about 5% yet sharply cuts the tail: in the paper's Bigtable benchmark (1,000 keys read from 100 servers), hedging after 10 ms cut 99.9th-percentile latency from 1,800 ms to 74 ms while sending only 2% more requests. **Tied requests** go further: send both at once, and whichever server starts first tells the other to cancel. Only hedge idempotent reads.
>
> **Metastable failures** (Bronson et al., HotOS 2021; Huang et al., OSDI 2022): a system can enter a bad state that persists after the trigger is gone, sustained by its own feedback loop. Example: a brief spike causes timeouts, clients retry, retries keep load above capacity, so timeouts continue forever even though the original spike ended. Cache-cold restarts work similarly (misses overload the DB, which slows cache refills). The cure is breaking the loop: retry budgets, load shedding, circuit breakers, and serving stale data.
>
> **Shedding the right requests**: under overload, a FIFO queue serves requests whose clients already gave up. Better: drop requests older than their deadline, use adaptive LIFO (newest first) during overload as Facebook described, or CoDel-style queues that shed when queueing delay stays above a target (e.g. 5 ms) for an interval.

> [!REMEMBER]
> - Every call gets a timeout (propagate deadlines); retry only idempotent operations, with backoff + jitter, at one layer, within a budget.
> - Circuit breaker: CLOSED → OPEN on failures → HALF-OPEN after cool-down → CLOSED on success.
> - Bulkheads isolate pools; degrade gracefully; shed load to protect goodput.

### Check yourself
- Why add jitter to exponential backoff? :: To desynchronise clients so their retries don't arrive in waves that overload a recovering service.
- Describe the three circuit breaker states. :: Closed (normal), Open (fail fast after threshold), Half-open (allow trial calls; close on success, reopen on failure).
- What does a bulkhead prevent? :: One failing dependency or workload exhausting shared resources (threads, connections) needed by others.
- Why retry at only one layer? :: Retries multiply across layers (3 attempts at each of 4 layers = 81 attempts at the bottom), amplifying overload.
- Why is load shedding better than accepting all requests when overloaded? :: Rejecting some quickly keeps latency acceptable for the rest; accepting all makes all of them time out.

### Flashcards
- Exponential backoff with full jitter :: sleep = random(0, min(cap, base x 2^attempt)).
- Retry budget :: Limit retries to a fraction (e.g. 10%) of normal traffic to avoid retry storms.
- Circuit breaker :: Stops calls to a failing dependency for a cool-down, failing fast with a fallback.
- Bulkhead :: Isolated resource pools per dependency/workload to contain failures.
- Graceful degradation :: Serving reduced functionality (cached, default, partial) instead of an error.
- Load shedding :: Deliberately rejecting excess or low-priority requests to protect goodput.
- Deadline propagation :: Passing remaining time budget to downstream calls so they don't work past the caller's timeout.

# Observability: logs, metrics, traces, SLOs
<!-- mins: 9 | tags: system-design, observability, sre -->

> [!TLDR]
> Observability lets you understand a running system from its outputs: metrics (cheap aggregates for dashboards and alerts), logs (detailed events), and traces (one request's path across services), tied together by a propagated trace ID. Measure percentiles not averages, define SLIs and SLOs with an error budget, and alert on user-facing symptoms via burn rate.

> [!DEF] Observability
> The degree to which engineers can work out what is happening inside a running system, including problems nobody anticipated, from the data it emits: mainly metrics, logs and traces.

> [!DEF] Metric
> A named numeric measurement recorded at regular intervals and aggregated over time (a time series), such as requests per second or 99th-percentile latency; cheap to store and suited to dashboards and alerts.

> [!DEF] Log
> A timestamped record of a discrete event emitted by a program, such as an error or a handled request; structured logs use key-value fields (often JSON) so they can be searched and filtered.

> [!DEF] Distributed trace
> A record of one request's journey through all the services it touches, made of timed steps called spans arranged as a tree and linked by a trace ID that every service passes along.

## The problem

In a system of 50 services, a user reports "checkout is slow". Without observability, you can't tell which service, which dependency, or which users are affected. Observability is the ability to understand the system's internal state from its outputs.

> [!ANALOGY]
> Metrics are a car's dashboard gauges, logs are the mechanic's notes, and a trace is a dashcam recording of one journey. The gauge tells you something is wrong; the recording shows where.

## The three pillars

| Pillar | What | Good for | Tools |
|---|---|---|---|
| Metrics | Numeric time series (counters, gauges, histograms) aggregated over time | Dashboards, alerting, trends; cheap to store | Prometheus, Datadog, CloudWatch, Grafana |
| Logs | Timestamped event records, ideally structured (JSON) | Debugging specific requests and errors | ELK/OpenSearch, Splunk, Loki |
| Traces | The path of one request across services as a tree of spans with timings | Finding which hop is slow in a distributed call | Jaeger, Zipkin, Tempo, OpenTelemetry |

They connect via a trace ID: generated at the edge, propagated in headers (W3C traceparent) to every service, included in every log line. From an alert (metric) you jump to slow traces, then to logs of the failing span.

```diagram
{"type":"timeline","title":"One checkout trace (spans)","width":400,"lanes":["gateway","checkout","inventory","inv: DB query","payments"],"unit":"ms","max":2600,"tick":500,
 "spans":[{"lane":"gateway","start":0,"end":2500,"label":"GET /checkout"},{"lane":"checkout","start":20,"end":2480,"label":"checkout"},
  {"lane":"inventory","start":40,"end":2080,"label":"reserve"},{"lane":"inv: DB query","start":60,"end":2050,"label":"SELECT … (no index)","hl":true},
  {"lane":"payments","start":2100,"end":2450,"label":"authorise"}],
 "caption":"The trace shows at a glance that 2 s of the 2.5 s is one inventory query; logs for that span carry the same trace ID."}
```

> [!KEY]
> OpenTelemetry is the vendor-neutral standard for emitting all three.

## What to measure

- RED method for services: Rate (requests/s), Errors (failed/s), Duration (latency distribution).
- USE method for resources: Utilisation, Saturation (queue length), Errors (CPU, disk, network).
- Golden signals (Google SRE book): latency, traffic, errors, saturation.
- Business metrics: orders/min, signups, messages delivered. Often the first sign of trouble.

## Percentiles: p50, p99

Averages hide pain. If 99 requests take 10 ms and 1 takes 5 s, the mean is 60 ms, which describes nobody.

```diagram
{"type":"bars","title":"Same service, different summaries","unit":"ms","items":[
 {"label":"p50","value":10},{"label":"mean","value":60,"note":"describes nobody"},{"label":"p99","value":10},{"label":"p99.9 / max","value":5000,"hl":true}],
 "caption":"99 requests at 10 ms and one at 5 s: only the tail reveals the user who waited 5 seconds."}
```

- p50 (median): typical experience.
- p99: 1 in 100 requests is slower than this. For a page making 100 backend calls, most page loads hit at least one p99 call (1 - 0.99^100 = 63%). Tail latency dominates user experience at scale.
- Compute percentiles from histograms; you cannot average percentiles across servers.

## SLI, SLO, SLA

> [!DEF] Service level indicator (SLI)
> A carefully chosen measurement of how well a service is serving users, usually expressed as the fraction of good events out of all events.
> *Example:* the share of requests that succeed in under 300 ms.

> [!DEF] Service level objective (SLO)
> An internal target value for an SLI over a time window, which the team commits to meeting.
> *Example:* 99.9% of requests succeed in under 300 ms over 30 days.

| Term | Meaning | Example |
|---|---|---|
| SLI (indicator) | A measured quantity | Fraction of requests completing successfully under 300 ms |
| SLO (objective) | Internal target for an SLI over a window | 99.9% of requests meet the SLI over 30 days |
| SLA (agreement) | External contract with penalties | 99.5% monthly availability or service credits |

> [!KEY]
> SLA is looser than SLO so you breach your internal target before your contract.

> [!DEF] Error budget
> The amount of failure an SLO permits over its window, equal to 1 minus the SLO; teams spend it on risky changes and slow down releases when it runs out.
> *Example:* a 99.9% SLO over 30 days allows about 43 minutes of failure.

Error budget = 1 - SLO. A 99.9% SLO over 30 days allows about 43 minutes of failure. If the budget is spent, slow down risky launches and prioritise reliability; if unspent, ship faster.

$$
\text{burn rate} = \frac{\text{observed error rate}}{1 - \text{SLO}}
$$

A burn rate of 1 spends the budget exactly over the SLO window; 14.4 spends a 30-day budget in about 2 days (2% of it in one hour).

## Alerting

- Alert on symptoms users feel (SLO burn rate, error rate, latency), not on every cause (CPU 80%).
- Burn-rate alerts: page if the error budget is being consumed fast (e.g. 14x the sustainable rate over 1 hour), ticket if slowly.
- Every page must be actionable, with a runbook. Alert fatigue makes people ignore real incidents.

## Logging practice

- Structured logs with request ID, trace ID, user/tenant ID, service, version.
- Log levels; sample high-volume debug logs.
- Never log secrets or sensitive personal data.
- Cost: logs are the most expensive pillar at scale; retain hot for days, archive to object storage.

## Worked example

Checkout p99 alert fires: p99 rose from 400 ms to 2.5 s. Dashboard shows error rate normal, traffic normal. Traces of slow requests show the Inventory span taking 2 s. Inventory's USE metrics show DB connection pool saturation. Logs reveal a new query without an index deployed 20 minutes earlier. Rollback fixes it. Without traces, you would have checked 10 services blindly.

> [!INTERVIEW]
> In the bottlenecks step, say what you'd monitor: "SLO of 99.9% of feed loads under 300 ms; dashboards with RED metrics per service; consumer lag on Kafka; cache hit ratio; alert on SLO burn rate." It costs one minute and signals production maturity.

> [!PITFALL]
> Never average percentiles across hosts (the mean of ten p99s is not the fleet p99), and beware high-cardinality labels (user ID, request ID) on metrics: each unique label value creates a new time series and can blow up Prometheus memory. Put high-cardinality data in logs and traces.

> [!DEEP] Histograms, multi-window burn alerts, and sampling traces
> **Mergeable percentiles**: store latency as histograms with fixed buckets (Prometheus), or as sketches that merge across hosts with bounded error: t-digest, HDR Histogram, or DDSketch (relative-error guarantee, e.g. 1%). Then fleet-wide p99 is computed from merged distributions, not averaged.
>
> **Multi-window, multi-burn-rate alerts** (Google SRE Workbook): page when the burn rate exceeds 14.4 over both the last 1 hour *and* the last 5 minutes (fast burn, already 2% of a 30-day budget gone, and still happening), ticket when it exceeds ~1 over 3 days (slow burn). The short window makes alerts reset quickly after recovery; the long window filters blips.
>
> **Trace sampling**: tracing every request is expensive. *Head-based* sampling decides at the edge (e.g. 1%), which is cheap but usually misses the rare slow or failing requests you care about. *Tail-based* sampling buffers all spans briefly in a collector and keeps traces that were slow, errored, or touched a flagged path, at the cost of a stateful collection tier.
>
> **Coordinated omission** (Gil Tene): load generators that wait for each response before sending the next silently stop measuring during stalls, under-reporting tail latency by orders of magnitude. Measure from the intended send time.

> [!REMEMBER]
> - Metrics alert, traces locate, logs explain; join them with a propagated trace ID.
> - Use percentiles (p50, p99) from histograms; averages hide the tail.
> - SLI = measurement, SLO = target, SLA = contract; error budget = 1 - SLO; alert on burn rate.

### Check yourself
- What are the three pillars and what is each best for? :: Metrics (cheap aggregates, alerting), logs (detailed events for debugging), traces (per-request path and latency across services).
- Why is p99 more important than the average? :: Averages hide tail latency; at scale many user requests hit the tail, especially with fan-out.
- Distinguish SLI, SLO, and SLA. :: SLI is the measurement, SLO the internal target, SLA the external contract with penalties.
- What is an error budget? :: 1 - SLO; the allowed amount of unreliability, used to balance velocity and reliability.
- Why alert on symptoms rather than causes? :: Symptoms reflect user impact and reduce noisy, non-actionable alerts.

### Flashcards
- RED method :: Rate, Errors, Duration for request-driven services.
- USE method :: Utilisation, Saturation, Errors for resources.
- Four golden signals :: Latency, traffic, errors, saturation.
- Trace ID propagation :: Pass a request ID in headers (W3C traceparent) and log it everywhere to correlate.
- Tail latency amplification :: With 100 parallel calls, about 63% of requests see at least one p99-slow call.
- Error budget for 99.9% over 30 days :: About 43 minutes.
- OpenTelemetry :: Vendor-neutral standard and SDKs for metrics, logs, and traces.

# Distributed transactions: 2PC, sagas, outbox, CDC
<!-- mins: 12 | tags: system-design, transactions, saga, outbox -->

> [!TLDR]
> When one business action spans several services or databases, there is no single transaction to make it all-or-nothing. Two-phase commit gives true atomicity but blocks and is rarely usable across services; sagas chain local transactions with compensating undos; the transactional outbox (often relayed by CDC) makes "update my DB and publish an event" atomic. Everything must be idempotent.

> [!DEF] Distributed transaction
> A transaction whose reads and writes span several databases or services but must still take effect all-or-nothing, which requires a protocol to coordinate the participants.

> [!DEF] Two-phase commit (2PC)
> A protocol for atomic distributed transactions in which a coordinator first asks every participant to prepare and vote (phase 1), then tells all of them to commit only if every vote was yes, and to abort otherwise (phase 2).

> [!DEF] Saga
> A way of carrying out a multi-service business operation as a sequence of local transactions, one per service, where a failure part-way is handled by running compensating transactions (semantic undos such as a refund) for the steps already completed.

> [!DEF] Transactional outbox
> A pattern in which a service writes an outgoing event into an outbox table in the same local database transaction as its business change, and a separate relay later publishes those rows to the message broker, so the change and the event cannot diverge.

## The problem

Placing an order must: create the order, reserve inventory, charge payment. In one database, a transaction makes this all-or-nothing. With separate services and databases, there is no shared transaction. If payment succeeds but inventory fails, you have charged a customer for nothing.

> [!DEF] Dual-write problem
> The inconsistency risk that arises when one operation must update two independent systems (for example a database and a message broker) with two separate writes: a crash between them leaves one updated and the other not.

A related, everyday problem: you write to your DB and must also publish an event to Kafka. If you commit then crash before publishing, the event is lost. If you publish then the commit fails, consumers act on something that never happened. This is the dual-write problem.

```diagram
{"type":"flow","title":"The dual-write problem","gap":[180,96],"nodes":[
 {"id":"s","label":"Order service","col":0,"row":0},
 {"id":"db","label":"Orders DB","sub":"COMMIT ok","kind":"store","col":1,"row":0},
 {"id":"k","label":"Kafka","sub":"OrderCreated","kind":"queue","col":2,"row":0},
 {"id":"c","label":"Email, analytics, search","kind":"actor","col":2,"row":1}],
 "edges":[{"from":"s","to":"db","label":"1. write"},{"from":"s","to":"k","label":"2. publish","bend":-50,"style":"dashed"},{"from":"k","to":"c","style":"dashed"}],
 "steps":[
  {"note":"Happy path: commit the row, then publish the event. Two separate systems, two separate writes."},
  {"nodes":[{"id":"s","label":"Order service","sub":"crashes here","col":0,"row":0,"bad":true},{"id":"db","label":"Orders DB","sub":"COMMIT ok","kind":"store","col":1,"row":0},{"id":"k","label":"Kafka","sub":"no event","kind":"queue","col":2,"row":0,"bad":true},{"id":"c","label":"Email, analytics, search","kind":"actor","col":2,"row":1}],
   "note":"Crash between step 1 and step 2: the order exists but nobody downstream ever hears about it. Reversing the order just creates the opposite bug."}],
 "caption":"No ordering of two independent writes is safe; you need one atomic write (the outbox) or a coordinated protocol."}
```

> [!ANALOGY]
> Booking a trip by phone: you call the airline, then the hotel. If the hotel is full after the flight is booked, nobody "rolls back" the airline for you; you must phone them and cancel. That phone call is a compensating transaction, and the whole trip is a saga.

## Two-phase commit (2PC)

A coordinator asks all participants to prepare, then commit.

- Phase 1 (prepare): the coordinator asks every participant "can you commit?". Each participant writes its changes durably, holds its locks, and votes YES or NO.
- Phase 2 (commit): if all voted YES, the coordinator durably logs COMMIT and tells everyone to commit; otherwise it tells everyone to abort.

```diagram
{"type":"sequence","title":"Two-phase commit","actors":["Coordinator","Inventory DB","Payment DB"],"gap":170,"reveal":true,"messages":[
 {"from":"Coordinator","to":"Inventory DB","label":"PREPARE","why":"Phase 1 begins: ask each participant whether it can commit."},
 {"from":"Coordinator","to":"Payment DB","label":"PREPARE","why":"Prepares go to all participants, usually in parallel."},
 {"from":"Inventory DB","to":"Inventory DB","label":"log + hold locks","why":"A YES vote is a promise: the participant must be able to commit even after a crash, so it writes changes durably and keeps its locks."},
 {"from":"Inventory DB","to":"Coordinator","label":"YES","why":"Once it votes YES, the participant can no longer decide alone; it is 'in doubt' until told the outcome."},
 {"from":"Payment DB","to":"Coordinator","label":"YES","why":"All votes are in. A single NO (or a timeout) would mean abort."},
 {"divider":"commit point: coordinator logs COMMIT","why":"The transaction is decided the instant the coordinator's decision is durable, not when participants hear it."},
 {"from":"Coordinator","to":"Inventory DB","label":"COMMIT","hl":true,"why":"Phase 2: broadcast the decision. Participants commit and release locks."},
 {"from":"Coordinator","to":"Payment DB","label":"COMMIT","hl":true,"why":"If the coordinator crashed just before this, both participants would sit in doubt holding locks: that is why 2PC is called blocking."},
 {"from":"Payment DB","to":"Coordinator","label":"ACK","style":"dashed","why":"Acks let the coordinator forget the transaction."}]}
```

> [!KEY]
> 2PC gives real atomicity, but a YES vote surrenders autonomy: a prepared participant must wait for the coordinator, however long that takes.

Pros: atomicity across resources; strong consistency. Used inside distributed databases (Spanner uses 2PC over Paxos groups; XA transactions across databases).

Cons:

- Blocking: if the coordinator dies after participants vote YES, they hold locks and cannot decide alone until it recovers.
- Latency: two round trips with locks held throughout.
- Availability: any participant down means no commits.
- Rarely supported across heterogeneous services (you can't 2PC with Stripe's API).

So 2PC is used within a database system, rarely across microservices.

> [!PITFALL]
> "Just use 2PC across our services" fails in practice: third-party APIs (Stripe, airlines) don't speak it, locks are held across network round trips, and one slow participant stalls everyone. Reach for 2PC only inside a database that implements it for you.

## Saga

A saga is a sequence of local transactions, each in one service. If a step fails, previously completed steps are undone by compensating transactions, in reverse order.

```diagram
{"type":"flow","title":"Order saga with compensation","gap":[130,100],"nodes":[
 {"id":"t1","label":"T1 Create","sub":"order PENDING","col":0,"row":0},
 {"id":"t2","label":"T2 Reserve","sub":"stock","col":1,"row":0},
 {"id":"t3","label":"T3 Charge","sub":"card","col":2,"row":0},
 {"id":"t4","label":"T4 Confirm","col":3,"row":0},
 {"id":"c2","label":"C2 Release","sub":"stock","col":1,"row":1},
 {"id":"c1","label":"C1 Cancel","sub":"order CANCELLED","col":0,"row":1}],
 "edges":[{"from":"t1","to":"t2"},{"from":"t2","to":"t3"},{"from":"t3","to":"t4"},
  {"from":"t3","to":"c2","label":"if T3 fails","style":"dashed"},{"from":"c2","to":"c1","style":"dashed"}],
 "steps":[
  {"nodes":[{"id":"t1","label":"T1 Create","sub":"order PENDING","col":0,"row":0,"ok":true},{"id":"t2","label":"T2 Reserve","sub":"stock","col":1,"row":0,"ok":true},{"id":"t3","label":"T3 Charge","sub":"card","col":2,"row":0,"ok":true},{"id":"t4","label":"T4 Confirm","col":3,"row":0,"ok":true},{"id":"c2","label":"C2 Release","sub":"stock","col":1,"row":1,"dim":true},{"id":"c1","label":"C1 Cancel","sub":"order CANCELLED","col":0,"row":1,"dim":true}],
   "note":"Happy path: four local transactions, each committed in its own service's database."},
  {"nodes":[{"id":"t1","label":"T1 Create","sub":"order PENDING","col":0,"row":0,"ok":true},{"id":"t2","label":"T2 Reserve","sub":"stock","col":1,"row":0,"ok":true},{"id":"t3","label":"T3 Charge","sub":"card declined","col":2,"row":0,"bad":true},{"id":"t4","label":"T4 Confirm","col":3,"row":0,"dim":true},{"id":"c2","label":"C2 Release","sub":"stock","col":1,"row":1},{"id":"c1","label":"C1 Cancel","sub":"order CANCELLED","col":0,"row":1}],
   "note":"T3 fails. T1 and T2 already committed and were visible, so they can't be rolled back."},
  {"nodes":[{"id":"t1","label":"T1 Create","sub":"order PENDING","col":0,"row":0,"dim":true},{"id":"t2","label":"T2 Reserve","sub":"stock","col":1,"row":0,"dim":true},{"id":"t3","label":"T3 Charge","sub":"card declined","col":2,"row":0,"bad":true},{"id":"t4","label":"T4 Confirm","col":3,"row":0,"dim":true},{"id":"c2","label":"C2 Release","sub":"stock","col":1,"row":1,"hl":true},{"id":"c1","label":"C1 Cancel","sub":"order CANCELLED","col":0,"row":1,"hl":true}],
   "note":"Run compensations in reverse order: release the stock, then cancel the order. The end state is consistent, but other requests saw the intermediate PENDING state."}],
 "caption":"Each forward step has a semantic undo; a saga trades isolation for availability."}
```

Compensations are semantic undos (refund, release, cancel), not rollbacks; the intermediate states were visible. Sagas give eventual consistency, not isolation: another request may see the order as PENDING. Handle with explicit states and, where needed, semantic locks (e.g. an inventory reservation with expiry).

> [!KEY]
> A saga is "ACD without the I": atomic in the end (all steps or all compensations), but intermediate states are visible to everyone.

### Orchestration vs choreography

> [!DEF] Saga orchestration
> A way of coordinating a saga in which one central component, the orchestrator, sends each service its command, records progress, and triggers compensations on failure.

> [!DEF] Saga choreography
> A way of coordinating a saga with no central controller: each service listens for events from the others and, after doing its local step, publishes the event that triggers the next step.

| | Orchestration | Choreography |
|---|---|---|
| How | A central orchestrator tells each service what to do and tracks state | Each service listens for events and emits the next event |
| Visibility | Workflow in one place, easy to see status | Logic spread across services |
| Coupling | Orchestrator knows all steps | Services only know events |
| Complexity growth | Manageable for long flows | Hard to follow beyond a few steps; risk of cyclic dependencies |
| Tools | Temporal, Cadence (Uber), AWS Step Functions, Camunda | Kafka events |

```diagram
{"type":"sequence","title":"Orchestration: the failed-payment path","actors":["Orchestrator","Inventory","Payment","Order"],"gap":120,"reveal":true,"messages":[
 {"from":"Orchestrator","to":"Inventory","label":"reserve","why":"The orchestrator (e.g. a Temporal workflow) owns the saga state and issues each command."},
 {"from":"Inventory","to":"Orchestrator","label":"reserved","style":"dashed","why":"Step 1 done; the orchestrator records progress durably before moving on."},
 {"from":"Orchestrator","to":"Payment","label":"charge","why":"Step 2."},
 {"from":"Payment","to":"Orchestrator","label":"failed","style":"dashed","hl":true,"why":"Payment declined: the orchestrator switches to compensation mode."},
 {"from":"Orchestrator","to":"Inventory","label":"release","why":"Undo step 1. Commands carry idempotency keys so a retry after an orchestrator crash is harmless."},
 {"from":"Orchestrator","to":"Order","label":"cancel","why":"The order moves to CANCELLED. The whole workflow is visible in one place."}]}
```

```diagram
{"type":"flow","title":"Choreography: services react to events","gap":[175,110],"nodes":[
 {"id":"o","label":"Order service","col":0,"row":0},
 {"id":"i","label":"Inventory service","col":2,"row":0},
 {"id":"p","label":"Payment service","col":1,"row":1}],
 "edges":[{"from":"o","to":"i","label":"OrderCreated","style":"dashed"},
  {"from":"i","to":"p","label":"InventoryReserved","style":"dashed"},
  {"from":"p","to":"o","label":"PaymentCompleted / Failed","style":"dashed","hl":true},
  {"from":"p","to":"i","label":"PaymentFailed","style":"dashed","bend":-40}],
 "caption":"No one owns the workflow: each service subscribes to events (e.g. on Kafka) and emits the next one. Easy for three steps, hard to follow at ten."}
```

Guideline: choreography for simple, 2-3 step flows; orchestration for complex business workflows.

Every saga step and compensation must be idempotent and retryable, since messages may be redelivered.

> [!PITFALL]
> Compensations can fail too, and some actions can't be undone (an email was sent, a parcel shipped). Order steps so irreversible ones come last ("pivot" step), retry compensations until they succeed, and alert a human if they never do.

## Transactional outbox

Solves the dual-write problem. Instead of writing to the DB and publishing to Kafka separately, write the event into an outbox table in the same local transaction as the business change.

```sql
BEGIN;
  INSERT INTO orders (...) VALUES (...);
  INSERT INTO outbox (id, aggregate_id, type, payload) VALUES (...);
COMMIT;

-- Relay process: reads new outbox rows -> publishes to Kafka -> marks sent
--   (or CDC tails the DB log and publishes outbox inserts)
```

```diagram
{"type":"flow","title":"Outbox + CDC relay","gap":[180,96],"nodes":[
 {"id":"s","label":"Order service","col":0,"row":0},
 {"id":"o","label":"orders","kind":"store","col":1,"row":0},
 {"id":"ob","label":"outbox","sub":"event rows","kind":"store","col":1,"row":1,"hl":true},
 {"id":"r","label":"Relay / Debezium","sub":"tails the WAL","col":2,"row":1},
 {"id":"k","label":"Kafka","kind":"queue","col":2,"row":2},
 {"id":"c","label":"Consumers","sub":"dedupe by event id","kind":"actor","col":1,"row":2}],
 "edges":[{"from":"s","to":"o","label":"INSERT"},{"from":"s","to":"ob","label":"same txn"},
  {"from":"ob","to":"r","label":"read log"},{"from":"r","to":"k","label":"publish","style":"dashed"},{"from":"k","to":"c","label":"at least once","style":"dashed"}],
 "groups":[{"label":"One DB, one transaction","nodes":["o","ob"]}],
 "steps":[
  {"note":"The business row and the event row commit together, or not at all. This is the only atomic step, and it is local."},
  {"nodes":[{"id":"s","label":"Order service","sub":"crashed","col":0,"row":0,"bad":true},{"id":"o","label":"orders","kind":"store","col":1,"row":0},{"id":"ob","label":"outbox","sub":"event rows","kind":"store","col":1,"row":1,"hl":true},{"id":"r","label":"Relay / Debezium","sub":"tails the WAL","col":2,"row":1,"hl":true},{"id":"k","label":"Kafka","kind":"queue","col":2,"row":2},{"id":"c","label":"Consumers","sub":"dedupe by event id","kind":"actor","col":1,"row":2}],
   "note":"Even if the service crashes right after COMMIT, the event row is durable; the relay finds it and publishes it later."},
  {"nodes":[{"id":"s","label":"Order service","col":0,"row":0},{"id":"o","label":"orders","kind":"store","col":1,"row":0},{"id":"ob","label":"outbox","sub":"event rows","kind":"store","col":1,"row":1},{"id":"r","label":"Relay / Debezium","sub":"tails the WAL","col":2,"row":1},{"id":"k","label":"Kafka","kind":"queue","col":2,"row":2},{"id":"c","label":"Consumers","sub":"dedupe by event id","kind":"actor","col":1,"row":2,"hl":true}],
   "note":"The relay may crash after publishing but before recording progress, so it re-publishes: consumers must be idempotent."}],
 "caption":"Atomicity comes from one local transaction; delivery is at-least-once, so duplicates are handled at the consumer."}
```

Atomicity comes from the single local transaction: either both rows exist or neither. The relay delivers at least once, so consumers must be idempotent (use the outbox row ID as the message ID).

## Change data capture (CDC)

CDC reads the database's replication log (MySQL binlog, Postgres WAL logical decoding) and emits each committed change as an event. Debezium is the common open-source tool, often feeding Kafka.

Uses:

- Outbox relay without polling.
- Keeping caches, search indexes, and data warehouses in sync with the source DB.
- Migrating data between systems.

Advantages: captures every committed change, including from code paths you forgot; no dual writes; ordered per row/table. Cost: coupling consumers to your table schema (mitigate by publishing outbox/domain events rather than raw table changes), plus operating the CDC pipeline.

> [!KEY]
> Outbox makes the event part of your transaction; CDC turns your database's own log into the event stream. Together: one write, reliable publication, no polling.

## Comparison

| Approach | Consistency | Availability | Use when |
|---|---|---|---|
| Single DB transaction | Strong | High | Whenever you can keep data in one DB |
| 2PC | Strong (atomic) | Lower, blocking | Inside a distributed DB, homogeneous resources |
| Saga | Eventual, with compensation | High | Multi-service business workflows |
| Outbox + CDC | Atomic DB write and event | High | Reliably publishing events from a service |

## Worked example

Travel booking: book flight, hotel, car via three external providers. 2PC is impossible (external APIs). Orchestrated saga in Temporal: reserve flight, reserve hotel, reserve car, then confirm all. If the car fails, cancel hotel and flight (compensations). Each call includes an idempotency key so retries after orchestrator crashes don't double-book. Order state machine: PENDING, CONFIRMED, CANCELLED, visible to the user.

> [!INTERVIEW]
> Interviewers ask "how do you keep order and payment consistent across services?" Answer: avoid distributed transactions if possible (same DB); otherwise saga with compensations; publish events with an outbox; make everything idempotent. Mention why not 2PC.

> [!DEEP] Isolation, ordering, and how real databases do distributed commit
> **Serializability vs linearizability.** Serializability is about *transactions*: the result equals some serial order of them (any order, even one that contradicts real time). Linearizability is about *single objects*: each operation appears to take effect at one instant between its start and end, so a read after a completed write sees it. **Strict serializability** is both at once, and is what Spanner calls external consistency. A saga provides neither across services.
>
> **Saga anomalies** (Garcia-Molina and Salem introduced sagas at SIGMOD 1987): lost updates (a saga overwrites a change another saga made), dirty reads (reading a PENDING order that will be cancelled), and non-repeatable reads. Countermeasures catalogued by Chris Richardson: *semantic locks* (a PENDING flag others must respect), *commutative updates* (debit/credit rather than set-balance), *pessimistic view* (reorder steps so risky ones come last), *reread value* (optimistic check before overwriting), and *version files* (record operations so they can be reordered).
>
> **Making 2PC non-blocking.** Three-phase commit (Skeen, 1981) is non-blocking only under bounded network delay, so practice took another path: make the coordinator itself fault tolerant. Spanner (Corbett et al., OSDI 2012) runs 2PC where every participant and the coordinator is a Paxos group, so a "crash" just elects a new leader with the decision intact. Percolator (Peng and Dabek, OSDI 2010) and its descendant TiDB store the commit decision in a *primary lock* row; any reader that finds an orphaned lock checks the primary to roll forward or back. CockroachDB's *parallel commits* reduce commit to roughly one consensus round trip.
>
> **Ordering without synchronized clocks.** Many of these systems stamp transactions with **hybrid logical clocks** (Kulkarni et al., 2014): a timestamp is (physical time, logical counter). On every send or receive, a node takes the max of its clock and the incoming timestamp and bumps the counter on ties. HLC stays within the clock-skew bound of real time yet still respects causality (if A happened before B, then HLC(A) < HLC(B)). CockroachDB uses HLC; Spanner instead waits out TrueTime's uncertainty (a few milliseconds) before acknowledging a commit.

> [!REMEMBER]
> - Avoid distributed transactions by keeping data that must change together in one database.
> - 2PC: atomic but blocking; sagas: local steps plus compensations, eventually consistent, no isolation.
> - Outbox (plus CDC relay) fixes dual writes; delivery is at-least-once, so every consumer and step is idempotent.

### Check yourself
- Why is 2PC called blocking? :: If the coordinator fails after participants vote yes, they must hold locks and wait; they can't decide alone.
- What is a compensating transaction? :: A semantic undo of a completed saga step, such as a refund or releasing a reservation.
- What problem does the transactional outbox solve? :: The dual write: atomically recording a state change and the event to publish, using one local transaction.
- When prefer orchestration over choreography? :: For complex multi-step workflows where visibility, central state, and error handling matter.
- What does CDC read from? :: The database's replication/transaction log (binlog, WAL).

### Flashcards
- Dual-write problem :: Writing to a DB and a message broker separately can leave them inconsistent on failure.
- 2PC phases :: Prepare (participants vote and hold locks), then commit or abort by coordinator.
- Saga :: Sequence of local transactions with compensating actions on failure; eventual consistency.
- Saga orchestration :: Central coordinator drives steps and compensations (Temporal, Step Functions).
- Saga choreography :: Services react to each other's events with no central coordinator.
- Transactional outbox :: Write business row and event row in one transaction; a relay publishes events.
- Debezium :: Open-source CDC tool streaming DB log changes, typically into Kafka.
- Strict serializability :: Serializable transactions whose order also respects real time (serializability + linearizability); Spanner's external consistency.

# Consensus and coordination: leader election, Raft, ZooKeeper, locks
<!-- mins: 11 | tags: system-design, consensus, raft, locks -->

> [!TLDR]
> Consensus lets a group of machines agree on one value or one ordered log despite crashes and delays, by requiring a majority for every decision. Raft does it with a leader, terms, and majority-replicated logs; etcd and ZooKeeper package it as a small, strongly consistent store for leader election, config and locks. Any lock with a lease needs fencing tokens, because a paused holder can wake up after its lease expired.

> [!DEF] Consensus
> The problem of getting a group of machines to agree on a single value, or a single ordered sequence of values, such that the decision is never contradicted later even if some machines crash or messages are delayed.

> [!DEF] Leader election
> The process by which the nodes of a cluster choose exactly one of them to act as leader (coordinating writes or tasks) and choose a replacement when the leader fails.

> [!DEF] Raft
> A consensus algorithm, designed to be easy to understand, in which an elected leader appends client commands to a log and copies it to followers; an entry counts as committed once a majority of nodes have stored it.

> [!DEF] Fencing token
> A number that increases with every grant of a lock or leadership and must accompany each write; the protected resource rejects writes carrying a lower number than one it has already seen, so an outdated holder cannot do damage.

## The problem

Many systems need several machines to agree on one thing: who is the leader, what the current config is, whether a lock is held, what the next log entry is. Machines crash, messages are delayed, and clocks drift. Getting agreement that survives these failures is consensus.

> [!ANALOGY]
> Intuition: a committee that only makes decisions when a majority is present and records every decision in a numbered minute book. Any later majority must include at least one person who saw the previous decision.

## Why majorities

With 2f + 1 nodes, a majority is f + 1. Any two majorities overlap in at least one node, so a new majority always contains someone who knows the latest decision. A 3-node cluster tolerates 1 failure; 5 nodes tolerate 2. Even sizes add no fault tolerance (4 nodes still tolerate only 1).

$$
\text{quorum} = \left\lfloor \frac{n}{2} \right\rfloor + 1, \qquad f_{\max} = \left\lfloor \frac{n-1}{2} \right\rfloor
$$

Here \( n \) is the number of nodes, the quorum is the smallest majority, and \( f_{\max} \) is how many nodes can fail while a majority remains.

```diagram
{"type":"bars","title":"Failures tolerated by cluster size","items":[
 {"label":"3 nodes","value":1},{"label":"4 nodes","value":1,"note":"no gain, more votes needed","hl":true},{"label":"5 nodes","value":2},{"label":"6 nodes","value":2,"note":"no gain"},{"label":"7 nodes","value":3}],
 "caption":"Going from odd to even adds a node that must vote but buys no extra fault tolerance."}
```

> [!KEY]
> Two majorities of the same group always share a member. Every safety argument in Paxos, Raft and quorum systems rests on that overlap.

## Raft at intuition level

Raft (2014) was designed to be understandable; it's used in etcd, Consul, CockroachDB, TiKV, and Kafka's KRaft mode.

Roles: leader, follower, candidate. Time is divided into terms (monotonically increasing numbers).

1. Leader election: followers expect heartbeats from the leader. If a follower hears nothing for a randomised election timeout (e.g. 150-300 ms), it becomes a candidate, increments the term, votes for itself, and requests votes. A node votes for at most one candidate per term, and only for one whose log is at least as up to date. Majority of votes makes it leader. Randomised timeouts make split votes rare.
2. Log replication: clients send commands to the leader. The leader appends to its log and sends entries to followers. Once a majority has stored an entry, it is committed; the leader applies it to its state machine and replies. Followers apply committed entries in the same order, so all replicas reach the same state.
3. Safety: a stale leader (from an old term) is rejected by nodes that have seen a higher term, so it steps down.

```diagram
{"type":"sequence","title":"Raft leader election (3 nodes)","actors":["S1","S2","S3"],"gap":170,"reveal":true,"messages":[
 {"note":"S1 is leader of term 4, then crashes","over":["S1"],"why":"Heartbeats (empty AppendEntries) from S1 stop arriving."},
 {"from":"S2","to":"S2","label":"timeout: term 5, vote self","why":"S2's randomised election timeout (say 210 ms) fires before S3's (say 280 ms), so S2 becomes a candidate first."},
 {"from":"S2","to":"S3","label":"RequestVote(term 5)","why":"The candidate sends its term and how up to date its log is (last entry: index 3, from term 4)."},
 {"from":"S3","to":"S2","label":"vote granted","hl":true,"why":"S3 has not voted in term 5 and S2's log is at least as up to date. S2 now has 2 of 3 votes: a majority."},
 {"from":"S2","to":"S3","label":"heartbeat (term 5)","why":"The new leader asserts itself immediately so others reset their election timers."},
 {"from":"S1","to":"S3","label":"AppendEntries (term 4)","style":"dashed","why":"S1 recovers, still believing it leads term 4."},
 {"from":"S3","to":"S1","label":"reject: current term is 5","why":"Any message with an old term is refused; S1 learns the new term and steps down to follower."}]}
```

```diagram
{"type":"array","title":"Log replication: when is entry 3 committed?","rows":[
 {"label":"Leader (t5)","cells":["1: x=1","2: y=2","3: x=3"],"hl":[2]},
 {"label":"Follower A","cells":["1: x=1","2: y=2","-"],"dim":[2],"indices":false},
 {"label":"Follower B","cells":["1: x=1","2: y=2","-"],"dim":[2],"indices":false}],
 "pointers":[{"row":0,"at":1,"label":"commit"}],
 "steps":[
  {"note":"Client sends x=3. The leader appends it as entry 3 but it is not committed yet: only 1 of 3 nodes has it."},
  {"rows":[{"label":"Leader (t5)","cells":["1: x=1","2: y=2","3: x=3"],"ok":[0,1,2]},{"label":"Follower A","cells":["1: x=1","2: y=2","3: x=3"],"ok":[0,1,2],"indices":false},{"label":"Follower B","cells":["1: x=1","2: y=2","-"],"dim":[2],"indices":false}],
   "pointers":[{"row":0,"at":2,"label":"commit"}],
   "note":"Follower A stores entry 3 and acks. Leader + A = 2 of 3, a majority: entry 3 is committed, applied, and the client gets its reply."},
  {"rows":[{"label":"Leader (t5)","cells":["1: x=1","2: y=2","3: x=3"],"ok":[0,1,2]},{"label":"Follower A","cells":["1: x=1","2: y=2","3: x=3"],"ok":[0,1,2],"indices":false},{"label":"Follower B","cells":["1: x=1","2: y=2","3: x=3"],"ok":[0,1,2],"indices":false}],
   "pointers":[{"row":0,"at":2,"label":"commit"}],
   "note":"B was slow, not wrong: the leader keeps retrying AppendEntries and B catches up. Commit never waited for it."}],
 "caption":"Committed = stored on a majority. A slow minority never blocks progress, and every future leader must hold every committed entry."}
```

Paxos solves the same problem (Google's Chubby, Spanner use Paxos variants); ZooKeeper uses ZAB, a similar atomic broadcast protocol.

Cost: every write needs a majority round trip, so consensus systems are for small, critical data (metadata, config, locks), not bulk data. Across regions, a write costs a cross-region round trip.

## ZooKeeper and etcd

> [!DEF] Coordination service
> A small, strongly consistent, replicated data store built on consensus and offering primitives such as watches, leases and compare-and-swap, used by other systems for leader election, configuration, membership and locks.
> *Example:* ZooKeeper or etcd.

> [!DEF] Lease
> A right (to a lock, a leadership role or a resource) granted for a fixed duration that expires automatically unless the holder renews it, so a crashed holder cannot keep it forever.

Coordination services that expose consensus as a simple API:

| | ZooKeeper | etcd |
|---|---|---|
| Data model | Hierarchical znodes (like a filesystem) | Flat key-value with ranges |
| Protocol | ZAB | Raft |
| Key features | Ephemeral nodes (deleted when session ends), sequential nodes, watches | Leases (TTL), watches, transactions (compare-and-swap), revisions |
| Used by | Older Kafka, HBase, Hadoop | Kubernetes (all cluster state), many Go systems |

Common recipes:

- Leader election: each candidate creates an ephemeral sequential node; the lowest sequence number is leader; others watch the node just before theirs. If the leader dies, its session expires, the node disappears, and the next takes over. In etcd: campaign with a lease.
- Service discovery and config: store and watch keys.
- Membership: ephemeral nodes per live worker.

## Distributed locks and fencing tokens

> [!DEF] Distributed lock
> A mutual-exclusion lock shared by processes on different machines, held in a common service, so that at most one of them performs a given action at a time.

A distributed lock ensures only one worker does something (process a file, run a cron job). Implementations: ZooKeeper/etcd (lease-based, consensus-backed), a DB row with SELECT FOR UPDATE, or Redis SET key value NX PX 30000.

The fundamental problem: a lock holder can pause (GC, VM migration) longer than its lease. The lease expires, another client acquires the lock, then the first wakes up believing it still holds the lock. Both write.

```diagram
{"type":"sequence","title":"Fencing tokens stop a zombie lock holder","actors":["Client 1","Lock service","Client 2","Storage"],"gap":120,"reveal":true,"messages":[
 {"from":"Client 1","to":"Lock service","label":"acquire","why":"Client 1 asks for the lock with a 10 s lease."},
 {"from":"Lock service","to":"Client 1","label":"ok, token 33","style":"dashed","why":"Every grant carries a number that only ever increases (etcd revision, ZooKeeper zxid)."},
 {"from":"Client 1","to":"Client 1","label":"GC pause","why":"A long stop-the-world pause. Client 1 cannot notice that its lease is running out."},
 {"from":"Client 2","to":"Lock service","label":"acquire","why":"The lease expired, so the lock is free again."},
 {"from":"Lock service","to":"Client 2","label":"ok, token 34","style":"dashed","why":"The new holder gets a higher token."},
 {"from":"Client 2","to":"Storage","label":"write (34)","why":"Storage accepts it and remembers 34 as the highest token seen."},
 {"from":"Client 1","to":"Storage","label":"write (33): REJECTED","hl":true,"why":"Client 1 wakes up still believing it holds the lock. Storage refuses any token lower than 34, so safety no longer depends on timing."}]}
```

Fix: fencing tokens. The lock service returns a monotonically increasing number with each grant (etcd revision, ZooKeeper zxid). The protected resource rejects any write with a token lower than the highest it has seen. Safety then doesn't depend on timing.

Redis-based locks (including the multi-node Redlock algorithm) don't provide fencing tokens and depend on timing assumptions; Martin Kleppmann's critique argues they're fine for efficiency (avoiding duplicate work) but not for correctness. For correctness-critical locks, use a consensus system with fencing, or design operations to be idempotent and conditional (compare-and-swap) so a lock isn't needed.

> [!PITFALL]
> "The lease is 30 s and my job takes 5 s, so it's safe" is the classic bug. GC pauses, VM live migration, a swapped-out process or a stalled disk can freeze a process for longer than any lease. Without a fencing check at the resource, a distributed lock is only a hint.

## Worked example

A cron scheduler runs 3 instances for availability. They use etcd leader election with a 10 s lease. Only the leader triggers jobs, writing each trigger with its leadership revision as a fencing token to the jobs table via a conditional insert. If a paused old leader wakes and tries to trigger, its stale revision is rejected.

> [!INTERVIEW]
> You'll rarely be asked to explain Raft in detail at SDE-1/2. You should say: "Use etcd/ZooKeeper for leader election and config; they use Raft/ZAB consensus with majority quorums." Mention fencing tokens if you use locks; it's a strong signal.

> [!DEEP] Raft safety, FLP, and linearizable reads
> **Why Raft never loses a committed entry** (Ongaro and Ousterhout, USENIX ATC 2014). *Election restriction*: a voter refuses any candidate whose log is less up to date (compare last entry's term, then log length). A committed entry sits on a majority; a winning candidate needs a majority of votes; the two majorities overlap, and the overlapping voter only votes for a log at least as complete. Hence *Leader Completeness*: every leader holds all previously committed entries. *Log Matching*: AppendEntries carries the index and term of the preceding entry, and a follower rejects it on mismatch, so if two logs agree at one (index, term) they agree on everything before it.
>
> **The subtle rule (the paper's Figure 8).** A leader may only commit entries *from its own current term* by counting replicas. An entry from an older term can be on a majority and still be overwritten by a later leader. Old entries become committed indirectly, once an entry from the current term after them commits. This is why a new leader immediately appends a no-op entry.
>
> **FLP impossibility** (Fischer, Lynch and Paterson, 1985): in a fully asynchronous network, no deterministic protocol can guarantee consensus terminates if even one node may crash. Raft and Paxos stay *safe* always and rely on timeouts (partial synchrony) only for *liveness*: during bad network periods they may fail to elect a leader, but they never disagree.
>
> **Reads are not free.** A leader that has been partitioned away may not know it was replaced. Linearizable reads therefore either go through the log, use *ReadIndex* (confirm leadership with a heartbeat round to a majority, then serve once applied up to the commit index), or use *leader leases* that rely on bounded clock drift. etcd's default reads are linearizable; serializable reads are cheaper but may be stale. **Pre-vote** (from Ongaro's thesis) stops a node rejoining after a partition from bumping the term and disrupting a healthy leader.

> [!REMEMBER]
> - 2f + 1 nodes tolerate f failures because any two majorities overlap; use 3 or 5 nodes.
> - Raft: randomised timeouts elect one leader per term; an entry is committed once a majority stores it.
> - Leases expire while you are paused: protect resources with fencing tokens or conditional writes.

### Check yourself
- Why do consensus clusters use an odd number of nodes? :: Fault tolerance is f for 2f+1 nodes; adding one more (even) node adds no tolerance.
- When is a Raft log entry committed? :: When the leader has replicated it to a majority of nodes.
- Why are Raft election timeouts randomised? :: To make it unlikely that multiple followers become candidates simultaneously and split the vote.
- What problem do fencing tokens solve? :: A paused client whose lock lease expired still writing; storage rejects its stale (lower) token.
- Why not put bulk data in etcd/ZooKeeper? :: Every write needs a majority round trip and they're designed for small, critical metadata.

### Flashcards
- Majority quorum tolerance :: 2f+1 nodes tolerate f failures (3 tolerate 1, 5 tolerate 2).
- Raft roles :: Leader, follower, candidate; leadership changes per term.
- Raft commit rule :: Entry is committed once stored on a majority.
- ZooKeeper ephemeral node :: Deleted when the creating session ends; basis for liveness and leader election.
- etcd :: Raft-based key-value store with leases and watches; holds Kubernetes cluster state.
- Fencing token :: Monotonic number issued with a lock; resource rejects writes with older tokens.
- Redis lock caveat :: No fencing and timing-dependent; fine for efficiency, risky for correctness.

# Batch vs stream processing
<!-- mins: 10 | tags: system-design, batch, streaming, kafka, spark -->

> [!TLDR]
> Batch processing runs periodically over a bounded dataset (yesterday's logs) for high throughput and easy recomputation; stream processing runs forever over unbounded events for second-level freshness, at the cost of handling state, late data and ordering. Streams are aggregated in event-time windows closed by watermarks. Modern stacks lean on one engine (Flink, Beam, Spark) and a replayable log (Kappa) instead of two codebases (Lambda).

> [!DEF] Batch processing
> Computing over a bounded, already-complete dataset in one run that starts, processes everything and finishes, trading freshness (minutes to hours) for high throughput and easy re-runs.
> *Example:* a nightly job computing yesterday's revenue from logs in S3.

> [!DEF] Stream processing
> Computing continuously over an unbounded sequence of events as they arrive, keeping results up to date within milliseconds to seconds, which requires managing state, ordering and late events.

> [!DEF] Event time
> The time at which an event actually happened, recorded in the event itself, as opposed to processing time, when the system happens to handle it; they differ because of network delays and offline devices.

> [!DEF] Watermark
> A stream processor's running estimate that all events with event time up to T have probably arrived, used to decide when a time window is complete and its result can be emitted.

## The problem

Services generate huge volumes of events: clicks, views, payments, logs. Turning them into results (daily revenue reports, recommendation models, fraud alerts, trending topics) needs computation over terabytes. Two styles exist: process large bounded datasets periodically (batch), or process unbounded event streams continuously (stream).

> [!ANALOGY]
> Batch is the bank posting your statement once a month: complete, carefully reconciled, but late. Streaming is the push notification the moment your card is used: instant, but it must cope with a transaction that shows up out of order or a day late.

## Batch processing

Input is a bounded dataset (yesterday's logs in S3/HDFS). The job runs, produces output, finishes. Latency: minutes to hours. Throughput: very high.

### MapReduce (the idea)

> [!DEF] MapReduce
> A programming model for batch processing on many machines: a map function turns each input record into key-value pairs, the framework groups all pairs by key across machines (the shuffle), and a reduce function combines each key's values into the output.

Input splits go to Map tasks (emit key, value), the Shuffle groups pairs by key across machines, and Reduce tasks aggregate per key to produce the output.

```diagram
{"type":"flow","title":"MapReduce word count","gap":[180,100],"nodes":[
 {"id":"s1","label":"Split 1","sub":"the cat sat","kind":"store","col":0,"row":0},
 {"id":"s2","label":"Split 2","sub":"the cat the","kind":"store","col":0,"row":1},
 {"id":"m1","label":"Map 1","sub":"(the,1) (cat,1) (sat,1)","col":1,"row":0},
 {"id":"m2","label":"Map 2","sub":"(the,1) (cat,1) (the,1)","col":1,"row":1},
 {"id":"r1","label":"Reduce: cat, sat","sub":"cat:[1,1]→2  sat:[1]→1","col":2,"row":0},
 {"id":"r2","label":"Reduce: the","sub":"the:[1,1,1]→3","col":2,"row":1}],
 "edges":[{"from":"s1","to":"m1"},{"from":"s2","to":"m2"},{"from":"m1","to":"r1"},{"from":"m1","to":"r2","label":"shuffle"},{"from":"m2","to":"r1"},{"from":"m2","to":"r2"}],
 "steps":[
  {"nodes":[{"id":"s1","label":"Split 1","sub":"the cat sat","kind":"store","col":0,"row":0},{"id":"s2","label":"Split 2","sub":"the cat the","kind":"store","col":0,"row":1},{"id":"m1","label":"Map 1","sub":"(the,1) (cat,1) (sat,1)","col":1,"row":0,"hl":true},{"id":"m2","label":"Map 2","sub":"(the,1) (cat,1) (the,1)","col":1,"row":1,"hl":true},{"id":"r1","label":"Reduce: cat, sat","sub":"waiting","col":2,"row":0,"dim":true},{"id":"r2","label":"Reduce: the","sub":"waiting","col":2,"row":1,"dim":true}],
   "note":"Map runs where the data lives, one task per split, emitting (word, 1) for every word. No coordination needed."},
  {"nodes":[{"id":"s1","label":"Split 1","sub":"the cat sat","kind":"store","col":0,"row":0,"dim":true},{"id":"s2","label":"Split 2","sub":"the cat the","kind":"store","col":0,"row":1,"dim":true},{"id":"m1","label":"Map 1","sub":"(the,1) (cat,1) (sat,1)","col":1,"row":0},{"id":"m2","label":"Map 2","sub":"(the,1) (cat,1) (the,1)","col":1,"row":1},{"id":"r1","label":"Reduce: cat, sat","sub":"cat:[1,1]  sat:[1]","col":2,"row":0,"hl":true},{"id":"r2","label":"Reduce: the","sub":"the:[1,1,1]","col":2,"row":1,"hl":true}],
   "note":"Shuffle: every pair is routed by hash(key) to one reducer, so all counts for 'the' meet in one place. This all-to-all network step is usually the most expensive part."},
  {"note":"Reduce sums each key's list: (the,3) (cat,2) (sat,1). A failed task is simply re-run on another machine."}],
 "caption":"Map is embarrassingly parallel; the shuffle is what makes grouping by key possible across machines."}
```

Google's MapReduce (2004) and Hadoop made it possible to process petabytes on commodity machines, with fault tolerance by re-running failed tasks. Its weakness was writing intermediate results to disk between every stage.

### Spark

Apache Spark keeps intermediate data in memory where possible and represents jobs as a DAG of transformations, making iterative and multi-stage jobs much faster than Hadoop MapReduce. Interfaces: DataFrames, Spark SQL. Used for ETL, data warehousing, ML feature generation. Lost partitions are recomputed from lineage.

## Stream processing

Input is unbounded: events keep arriving (usually from Kafka). The job runs forever, updating results continuously. Latency: milliseconds to seconds.

Engines: Apache Flink, Kafka Streams (a library inside your service), Spark Structured Streaming (micro-batches), Google Dataflow (Apache Beam).

Key concepts:

- Event time vs processing time: an event that happened at 12:00:59 may arrive at 12:01:05. Aggregations should use event time.
- Windows: tumbling (fixed, non-overlapping, e.g. per minute), sliding (overlapping, e.g. 5 min every 1 min), session windows (activity separated by gaps).
- Watermarks: the engine's estimate that "all events up to time T have probably arrived", which lets it close windows; late events are handled by allowed lateness or side outputs.
- State: counts, joins, and windows are stored in local state (RocksDB in Flink) with periodic checkpoints for fault tolerance.
- Exactly-once state: Flink checkpoints state and source offsets consistently, so after failure it rewinds and recomputes without double counting (end-to-end exactly-once needs transactional or idempotent sinks).

```diagram
{"type":"timeline","title":"Three window types over the same events","width":400,"lanes":["events","tumbling 2 min","sliding (offset)","session, gap 1 min"],"unit":"min","max":6.5,"tick":1,
 "spans":[{"lane":"events","start":0.25,"end":0.35},{"lane":"events","start":0.55,"end":0.65},{"lane":"events","start":1.35,"end":1.45},{"lane":"events","start":2.15,"end":2.25},{"lane":"events","start":2.45,"end":2.55},{"lane":"events","start":4.55,"end":4.65},{"lane":"events","start":5.05,"end":5.15},
  {"lane":"tumbling 2 min","start":0,"end":2,"label":"3"},{"lane":"tumbling 2 min","start":2,"end":4,"label":"2"},{"lane":"tumbling 2 min","start":4,"end":6,"label":"2"},
  {"lane":"sliding (offset)","start":1,"end":3,"label":"3","kind":"comm"},{"lane":"sliding (offset)","start":3,"end":5,"label":"1","kind":"comm"},
  {"lane":"session, gap 1 min","start":0.3,"end":3.5,"label":"5 events","hl":true},{"lane":"session, gap 1 min","start":4.6,"end":6.1,"label":"2"}],
 "caption":"Tumbling windows tile time; a 2-minute window sliding every minute adds the offset windows, so each event counts twice; session windows close after 1 minute of silence."}
```

```diagram
{"type":"plot","title":"Event time vs processing time, with a watermark","x":[0,60],"y":[0,60],"xlabel":"processing time (s)","ylabel":"event time (s)","series":[
 {"label":"events","points":[[5,4],[12,10],[20,19],[26,18],[33,31],[40,38],[47,30],[55,53]],"kind":"scatter"},
 {"label":"ideal (no delay)","fn":"x","style":"dashed"},
 {"label":"watermark","fn":"max(0, x - 10)"}],
 "marks":[{"at":[47,30],"label":"too late"}],
 "caption":"Events above the watermark are on time even if delayed (the one at 26 s); the one at 47 s carries event time 30 s, already behind the watermark, so its window has closed."}
```

> [!KEY]
> Aggregate by **event time**, and let the **watermark** decide when a window is complete. The watermark is a trade-off dial: wait longer for fewer late events, or close sooner for fresher results.

> [!PITFALL]
> Windowing on processing time is easy and wrong: a phone that was offline for ten minutes uploads its clicks in one burst, and they land in the wrong minute. Replays and backfills also give completely different answers, because processing time changes on every run.

## Comparison

| | Batch | Stream |
|---|---|---|
| Input | Bounded | Unbounded |
| Latency | Minutes to hours | Milliseconds to seconds |
| Complexity | Simpler, easy to rerun | Harder: late data, state, ordering |
| Correctness | Easy to recompute fully | Needs careful windowing/watermarks |
| Examples | Daily billing, ML training data, reports | Fraud detection, live dashboards, trending, alerting |
| Tools | Spark, Hadoop, BigQuery/Snowflake SQL | Flink, Kafka Streams, Spark Streaming |

## Lambda vs Kappa architecture

> [!DEF] Lambda architecture
> A data-processing architecture that runs a batch layer (accurate, slow, over all data) and a speed layer (stream processing over recent data) side by side and merges their results in a serving layer.

> [!DEF] Kappa architecture
> A data-processing architecture that uses only stream processing over a long-retained event log; to recompute results, it replays the log through a new version of the stream job instead of running a separate batch system.

Lambda architecture (Nathan Marz): run both. Events feed a batch layer (Spark over all data: accurate, slow) and a speed layer (stream: approximate, recent), and a serving layer merges the two.

```diagram
{"type":"flow","title":"Lambda vs Kappa","gap":[180,96],"nodes":[
 {"id":"e","label":"Event log","sub":"Kafka","kind":"queue","col":0,"row":0.5},
 {"id":"b","label":"Batch layer","sub":"Spark over all data","col":1,"row":0},
 {"id":"s","label":"Speed layer","sub":"stream, recent only","col":1,"row":1},
 {"id":"v","label":"Serving layer","sub":"merge views","kind":"store","col":2,"row":0.5}],
 "edges":[{"from":"e","to":"b"},{"from":"e","to":"s"},{"from":"b","to":"v","label":"accurate, hours late"},{"from":"s","to":"v","label":"fresh, approximate","style":"dashed"}],
 "steps":[
  {"note":"Lambda: the same logic is written twice, once per layer, and the batch result periodically overwrites the approximate stream result."},
  {"nodes":[{"id":"e","label":"Event log","sub":"long retention","kind":"queue","col":0,"row":0.5,"hl":true},{"id":"b","label":"Stream job v2","sub":"replaying from offset 0","col":1,"row":0},{"id":"s","label":"Stream job v1","sub":"live","col":1,"row":1},{"id":"v","label":"Serving layer","sub":"switch to v2 when caught up","kind":"store","col":2,"row":0.5}],
   "edges":[{"from":"e","to":"b","label":"replay","style":"dashed","hl":true},{"from":"e","to":"s"},{"from":"b","to":"v","style":"dashed"},{"from":"s","to":"v"}],
   "note":"Kappa: one stream codebase. To fix a bug or change logic, run a new version from the start of the retained log, then cut over."}],
 "caption":"Kappa removes the duplicate codebase by treating 'batch' as replaying the stream."}
```

Pros: accurate batch results eventually replace approximate real-time ones. Cons: two codebases implementing the same logic, which drift apart.

Kappa architecture (Jay Kreps): stream only. Keep the full event log in Kafka (long retention or tiered storage). To recompute, start a new version of the stream job from offset 0, let it catch up, then switch. One codebase.

Modern practice leans Kappa or unified engines (Flink, Beam, Spark Structured Streaming that run the same code in batch and stream mode), with a data lake/warehouse for historical analytics.

## Worked example

Trending hashtags in the last 15 minutes: Kafka topic of posts, Flink job extracts hashtags, counts per hashtag in 15-minute sliding windows advancing every minute (keyed by hashtag, event time, 30 s watermark), keeps top 50 per window, writes to Redis. Daily, a Spark batch job computes accurate per-country trends for analytics from S3.

> [!INTERVIEW]
> When a requirement says "real-time" or "within seconds", reach for Kafka + Flink/Kafka Streams; for reports, analytics, and ML training, batch with Spark over a data lake. Mention event time and late data if you go deep.

> [!DEEP] Little's law, consumer lag, and how Flink snapshots without stopping
> **Little's law** (Little, 1961) holds for any stable queueing system: \( L = \lambda W \), where \( L \) is the average number of items in the system, \( \lambda \) the arrival rate, and \( W \) the average time each spends inside. For a stream job it sizes everything. Events arrive at 50,000/s and each takes 4 ms of processing: you need \( L = 50{,}000 \times 0.004 = 200 \) events in flight, i.e. at least 200 parallel slots, plus headroom. It also converts lag into delay: a consumer group 3 million messages behind, draining at a net 20,000/s above the arrival rate, needs 150 s to catch up. Lag in *time* (age of the oldest unprocessed event) is the metric to alert on, not lag in messages.
>
> **Backpressure.** If a stage is slower than its input, either buffers grow without bound (then crash) or the slowdown propagates upstream. Flink uses credit-based flow control so a slow operator throttles its senders, and ultimately the Kafka consumer simply reads more slowly: lag grows in Kafka, where it is durable and cheap, instead of in memory.
>
> **Consistent snapshots.** Flink's checkpoints (Carbone et al., 2015, "asynchronous barrier snapshotting") adapt the Chandy-Lamport algorithm (1985): sources inject numbered *barriers* into the stream; each operator snapshots its state when a barrier has arrived on all inputs, then forwards it. The checkpoint = all operator states + the source offsets at the barrier, taken without pausing the pipeline. Recovery restores state and rewinds Kafka to those offsets, giving exactly-once *state*; exactly-once *output* also needs a transactional sink (two-phase commit tied to the checkpoint) or idempotent writes.
>
> **The Dataflow model** (Akidau et al., VLDB 2015, Google) frames every pipeline as four questions: *what* is computed (aggregation), *where* in event time (windows), *when* in processing time results are emitted (watermarks and triggers, including early and late firings), and *how* refinements relate (discard, accumulate, or retract). Apache Beam implements it, and it is why batch is now treated as a special case of streaming over a bounded input.

> [!REMEMBER]
> - Batch: bounded input, high throughput, easy to rerun; stream: unbounded input, low latency, state + windows + late data.
> - Window by event time; watermarks decide when a window is done; late events go to allowed lateness or a side output.
> - Lambda = two codebases; Kappa = one stream job plus replay of a retained log.

### Check yourself
- What are the three phases of MapReduce? :: Map (emit key-value pairs), shuffle (group by key), reduce (aggregate per key).
- Why is Spark faster than Hadoop MapReduce for multi-stage jobs? :: It keeps intermediate data in memory and plans a DAG instead of writing to disk between every stage.
- Event time vs processing time? :: Event time is when the event happened; processing time is when the system sees it. Aggregations should use event time.
- What is a watermark? :: The stream engine's progress marker asserting events up to time T have arrived, used to close windows.
- Lambda vs Kappa? :: Lambda runs separate batch and speed layers; Kappa uses only stream processing and replays the log to recompute.

### Flashcards
- Batch processing :: Bounded input processed periodically; high throughput, high latency.
- Stream processing :: Continuous processing of unbounded events; low latency, needs state and windowing.
- Tumbling window :: Fixed-size, non-overlapping time window.
- Sliding window :: Fixed-size window advancing by a smaller step, so windows overlap.
- Session window :: Groups events separated by gaps of inactivity.
- Flink exactly-once :: Consistent checkpoints of state + source offsets; replay after failure.
- Lambda architecture cost :: Two codebases (batch and stream) computing the same logic.
- Kappa architecture :: Single stream pipeline; recompute by replaying the retained log.

# Geospatial indexing: geohash, quadtree, S2
<!-- mins: 10 | tags: system-design, geospatial, geohash, quadtree -->

> [!TLDR]
> Proximity search needs an index where points near each other on the map are near each other in the index. Geohash turns (lat, lng) into a string whose shared prefix means a shared cell: query your cell plus its 8 neighbours, then filter by exact distance. Quadtrees adapt cell size to density; S2 and H3 give hierarchical cells on the sphere for global scale.

> [!DEF] Geospatial index
> An index over locations that keeps points that are close on the map close together in the index, so "what is near here?" queries read a small region instead of scanning everything.

> [!DEF] Geohash
> An encoding of a latitude-longitude point as a short base-32 string, built by repeatedly halving the longitude and latitude ranges and interleaving the resulting bits; each extra character names a smaller cell, and points sharing a prefix lie in the same cell.
> *Example:* Bengaluru (12.97, 77.59) is `tdr1v9` at length 6.

> [!DEF] Quadtree
> A tree in which each node covers a rectangle of space and splits into four equal child rectangles when it contains more than a set number of points, so cells are small where points are dense and large where they are sparse.

> [!DEF] Space-filling curve
> A path that visits every cell of a 2D grid exactly once, giving each cell a single number, so 2D locations can be stored and range-scanned with an ordinary 1D sorted index; good curves keep nearby cells close in that order.
> *Example:* the Z-order curve behind geohash, or the Hilbert curve behind S2.

## The problem

"Find drivers within 2 km of me" or "restaurants near this point". Latitude and longitude are two separate dimensions. A B-tree index on lat and another on lng can't efficiently answer "points within a circle": filtering by latitude range still leaves a huge band around the whole Earth to filter by longitude.

Geospatial indexes map 2D space into structures where nearby points are near each other in the index.

> [!ANALOGY]
> Postal codes: you don't search every house in the country for "near me"; you look in your postcode and the ones next to it. A longer code names a smaller area, just like a longer geohash.

## Geohash

Recursively split the world into a grid and encode the cell as a string.

1. Longitude range [-180, 180]: is the point in the left half (0) or right half (1)? Split, repeat.
2. Same for latitude [-90, 90].
3. Interleave bits (lng, lat, lng, lat, ...) and encode every 5 bits as a base32 character.

```diagram
{"type":"array","title":"First geohash character for Bengaluru (12.97, 77.59)","rows":[{"label":"bits","cells":["?","?","?","?","?"],"marks":{"0":"lng","1":"lat","2":"lng","3":"lat","4":"lng"}}],
 "steps":[
  {"rows":[{"label":"bits","cells":["1","?","?","?","?"],"hl":[0],"marks":{"0":"lng","1":"lat","2":"lng","3":"lat","4":"lng"}}],"note":"Longitude range [-180, 180], midpoint 0. 77.59 ≥ 0, so bit 1; the range becomes [0, 180]."},
  {"rows":[{"label":"bits","cells":["1","1","?","?","?"],"hl":[1],"marks":{"0":"lng","1":"lat","2":"lng","3":"lat","4":"lng"}}],"note":"Latitude range [-90, 90], midpoint 0. 12.97 ≥ 0, so bit 1; the range becomes [0, 90]."},
  {"rows":[{"label":"bits","cells":["1","1","0","?","?"],"hl":[2],"marks":{"0":"lng","1":"lat","2":"lng","3":"lat","4":"lng"}}],"note":"Longitude [0, 180], midpoint 90. 77.59 < 90, so bit 0; the range becomes [0, 90]."},
  {"rows":[{"label":"bits","cells":["1","1","0","0","?"],"hl":[3],"marks":{"0":"lng","1":"lat","2":"lng","3":"lat","4":"lng"}}],"note":"Latitude [0, 90], midpoint 45. 12.97 < 45, so bit 0; the range becomes [0, 45]."},
  {"rows":[{"label":"bits","cells":["1","1","0","0","1"],"ok":[0,1,2,3,4],"marks":{"0":"lng","1":"lat","2":"lng","3":"lat","4":"lng"}}],"note":"Longitude [0, 90], midpoint 45. 77.59 ≥ 45, so bit 1. Bits 11001 = 25, and base32 character 25 is 't'. Continuing gives tdr1v9."}],
 "caption":"Each bit halves one dimension; five bits make one base32 character."}
```

Longer string means smaller cell, and points sharing a prefix are in the same larger cell.

| Length | Approx cell size |
|---|---|
| 4 | 39 km x 19.5 km |
| 5 | 4.9 km x 4.9 km |
| 6 | 1.2 km x 0.6 km |
| 7 | 153 m x 153 m |
| 8 | 38 m x 19 m |

Query "nearby within 1 km": compute the user's geohash at precision 6, fetch points in that cell and its 8 neighbours, then filter by exact distance.

```diagram
{"type":"matrix","title":"Query the 3×3 block around the user's cell","rows":["N","","S"],"cols":["W","","E"],
 "values":[["tdr1v6","tdr1vd","tdr1vf"],["tdr1v3","tdr1v9","tdr1vc"],["tdr1v2","tdr1v8","tdr1vb"]],"hl":[[1,1]],
 "caption":"User in Bengaluru at tdr1v9 (about 1.2 km × 0.6 km). Neighbour hashes come from a library function, not string arithmetic: the last characters jump around (3, 9, c) because of the bit interleaving."}
```

Why neighbours: a user near a cell edge is close to points in the adjacent cell, which may share no prefix at all (cells either side of the equator or prime meridian have completely different geohashes).

> [!PITFALL]
> "Same prefix = nearby" is true; "nearby = same prefix" is false. Two points 111 m apart on either side of the equator (latitude +0.0005 and -0.0005 at longitude 10) hash to s0p058 and kpzpgx: not even the first character matches. A prefix-only query would miss the closer one.

Pros: simple strings, works with any key-value store or B-tree index (prefix queries), easy sharding by prefix. Redis GEO commands use a 52-bit geohash stored as a sorted-set score. Cons: fixed grid ignores density (a Manhattan cell may have 10,000 drivers, a desert cell zero).

## Quadtree

A tree where each node covers a rectangle; if it holds more than K points (e.g. 100), split into 4 children (NW, NE, SW, SE).

```diagram
{"type":"tree","title":"Quadtree splitting where points are dense (K = 100)","root":{"id":"w","label":"World","sub":"998 pts","children":[
  {"id":"nw","label":"NW","sub":"40"},
  {"id":"ne","label":"NE","sub":"900 (city)","children":[
    {"id":"a","label":"NW","sub":"60"},{"id":"b","label":"NE","sub":"700"},{"id":"c","label":"SW","sub":"70"},{"id":"d","label":"SE","sub":"70"}]},
  {"id":"sw","label":"SW","sub":"3 (desert)"},
  {"id":"se","label":"SE","sub":"55"}]},
 "steps":[
  {"hl":["w"],"dim":["a","b","c","d"],"note":"The root holds 998 points, more than K = 100, so it splits into four quadrants."},
  {"hl":["ne"],"ok":["nw","sw","se"],"note":"Three quadrants are under K and stay leaves (even the huge, nearly empty desert). NE contains a city with 900 points, so it splits again."},
  {"hl":["b"],"ok":["nw","sw","se","a","c","d"],"note":"Downtown (700 points) is still over K, so it would split again, and so on, until every leaf holds at most K points."},
  {"hl":["w","ne","b"],"ok":["nw","sw","se","a","c","d"],"note":"Query from downtown: descend root to leaf (a few levels), then add neighbouring leaves until there are enough candidates."}]}
```

Leaves end up small downtown and large in the countryside.

Adapts to density: dense areas get deep, small cells. Query: descend to the leaf containing the user, then expand to neighbouring leaves until enough results. Usually built in memory on each server (a few GB for hundreds of millions of points). Updating frequently moving points requires removing and reinserting, and possibly splitting/merging nodes, which makes quadtrees better for slow-changing data (businesses, POIs) than for drivers updating every few seconds unless updates are batched.

## S2 and H3 (brief)

> [!DEF] S2 (S2 Geometry)
> Google's library and cell system that projects the Earth's sphere onto the six faces of a cube and numbers the cells of each face along a Hilbert curve, giving hierarchical cells with 64-bit IDs at 31 levels of detail.

> [!DEF] H3
> Uber's open-source system for dividing the Earth into hierarchical hexagonal cells at 16 resolutions; every hexagon's six neighbours are at about the same distance from its centre.

- Google S2: projects the sphere onto the 6 faces of a cube, then orders cells along a Hilbert space-filling curve, which preserves locality better than geohash's Z-order. 64-bit cell IDs at 31 levels; a region can be covered by a set of cells. Used in Google Maps, MongoDB geo indexes, Foursquare.
- Uber H3: hierarchical hexagonal grid. Hexagons have uniform neighbour distances (all 6 neighbours are equidistant), useful for surge pricing and supply/demand analysis.

## Comparison

| | Geohash | Quadtree | S2 / H3 |
|---|---|---|---|
| Structure | Fixed grid, string prefix | Adaptive tree | Hierarchical cells on sphere (squares via Hilbert curve / hexagons) |
| Density adaptation | No | Yes | Choose level; covers use multiple levels |
| Storage | Any KV/B-tree | Usually in-memory | 64-bit IDs in any store |
| Updates | Cheap (recompute string) | Costlier | Cheap |
| Good for | Simple proximity, Redis GEO | Static POIs with uneven density (Yelp) | Global scale, precise coverings, analytics |

Databases: PostGIS (R-tree via GiST) for rich spatial queries, Elasticsearch geo queries, MongoDB 2dsphere, Redis GEO.

## The final filter: exact distance

> [!DEF] Haversine formula
> A formula that computes the great-circle distance between two points on a sphere (the shortest path along its surface) from their latitudes and longitudes.

Every cell-based query returns candidates; the last step computes true great-circle distance with the haversine formula:

$$
d = 2R \arcsin\!\sqrt{\sin^2\!\frac{\Delta\varphi}{2} + \cos\varphi_1 \cos\varphi_2 \sin^2\!\frac{\Delta\lambda}{2}}
$$

Here \( \varphi_1, \varphi_2 \) are the two latitudes and \( \Delta\varphi, \Delta\lambda \) the differences in latitude and longitude (all in radians), and \( R \approx 6{,}371 \) km is Earth's mean radius. For a few kilometres, an equirectangular approximation (scale longitude differences by \( \cos\varphi \)) is accurate enough and cheaper.

> [!KEY]
> Every geo index is a coarse filter: cells (or tree leaves) cheaply shrink millions of points to a few hundred candidates, and an exact distance check finishes the job.

## Worked example

Ride hailing: 1M active drivers updating every 4 s = 250K updates/s. Store current driver location in Redis keyed by geohash-6 cell: a set per cell of driver IDs, plus driver to cell mapping. On update, if the cell changed, move the driver between sets. For a pickup query, read the 9 cells around the rider (each about 1.2 km x 0.6 km), filter by distance and availability, and rank by ETA. Shard Redis by city/region.

> [!INTERVIEW]
> Expect "how do you find nearby X?" in Yelp, Uber, and delivery designs. Explain geohash with neighbours first (simplest), then quadtree for uneven density, and name S2/H3. Discuss update rate: frequent updates favour geohash/cell-based approaches over rebuilding trees.

> [!DEEP] Space-filling curves, distortion, and coverings
> **Z-order vs Hilbert.** Geohash is a Z-order (Morton) curve: interleaving bits visits cells in a repeated "Z". It is cheap to compute, but the curve makes long jumps, so two adjacent cells can be far apart in key order, and a range scan over one prefix misses neighbours. The Hilbert curve that S2 uses is continuous: consecutive cell IDs are always adjacent on the ground, so a region maps to fewer, longer key ranges and nearby points cluster better on disk and across shards.
>
> **Cells are not squares.** Geohash cells are fixed in degrees, and a degree of longitude shrinks with latitude (about 111 km × \( \cos\varphi \)). A precision-6 cell is roughly 1.2 km × 0.6 km at the equator but only about 0.6 km wide at 60° N, and degenerate near the poles. S2 reduces this by projecting the sphere onto a cube and applying a non-linear transform, keeping cell areas within a small factor of each other at every level.
>
> **Coverings.** S2's RegionCoverer approximates any shape (a circle, a city boundary, a delivery zone) by a handful of cells at mixed levels, for example at most 8 cells. A radius query becomes "scan these 8 key ranges", which works on any sorted key-value store: Bigtable, DynamoDB, or a B-tree.
>
> **H3 details** (Uber, open-sourced 2018): 16 resolutions; each cell has about 7 children (aperture 7), but the children only approximately tile the parent, so H3 is not a strict hierarchy. Each resolution also contains exactly 12 pentagons (a sphere can't be tiled by hexagons alone). Hexagons are ideal for smoothing and neighbour analysis (surge pricing, demand heatmaps); for exact containment queries, S2's strict quadtree hierarchy is easier.
>
> **R-trees** (Guttman, 1984), used by PostGIS via GiST, index bounding rectangles of arbitrary shapes (roads, polygons), not just points, which is why GIS databases prefer them for rich spatial joins.

> [!REMEMBER]
> - Geohash: interleave lng/lat bisection bits, base32-encode; shared prefix = shared cell; length 6 ≈ 1.2 km × 0.6 km.
> - Always search the cell plus its 8 neighbours, then filter by exact distance.
> - Quadtree adapts to density (good for static POIs); S2 (Hilbert) and H3 (hexagons) for global scale.

### Check yourself
- Why can't two separate B-tree indexes on lat and lng answer proximity efficiently? :: Each range filter alone selects a huge band; intersecting them is expensive, and the index doesn't keep 2D-near points together.
- Why query the 8 neighbouring geohash cells? :: Nearby points across a cell boundary can be in adjacent cells with different prefixes.
- What advantage does a quadtree have over geohash? :: It adapts cell size to point density.
- Why is a quadtree less ideal for drivers updating every few seconds? :: Frequent removal/reinsertion and splits/merges are costly compared with recomputing a geohash cell.
- What curve does S2 use and why? :: A Hilbert curve, which preserves spatial locality better than geohash's Z-order.

### Flashcards
- Geohash :: Interleaved lat/lng bisection bits encoded in base32; shared prefix means same larger cell.
- Geohash precision 6 :: Cell about 1.2 km x 0.6 km.
- Geohash edge problem :: Close points can have different prefixes; always search neighbouring cells.
- Quadtree :: Recursively split a region into 4 when it holds more than K points; adapts to density.
- Google S2 :: Sphere-to-cube projection with Hilbert curve cell IDs (64-bit, 31 levels).
- Uber H3 :: Hierarchical hexagonal grid with equidistant neighbours.
- Redis GEO :: Stores 52-bit geohash as sorted-set score; GEOSEARCH for radius queries.

# Real-time systems: WebSockets, presence, and fan-out
<!-- mins: 11 | tags: system-design, websockets, real-time, presence -->

> [!TLDR]
> To push data the instant it happens, keep a connection open: SSE for one-way streams, WebSockets for two-way. At scale, stateful gateway servers hold the sockets, a connection registry maps each user to a gateway, and messages are routed there by RPC or pub/sub. Presence is heartbeats plus TTL, and the socket is only a delivery optimisation: the durable store is the source of truth.

> [!DEF] WebSocket
> A protocol that upgrades an HTTP connection into a persistent, full-duplex connection over which client and server can each send messages at any time without new requests.

> [!DEF] Server-Sent Events (SSE)
> A standard in which the server keeps one HTTP response open and streams text events down it to the browser, which reconnects automatically; communication is one-way, server to client.

> [!DEF] Long polling
> A technique in which the client sends an HTTP request that the server holds open until it has new data (or a timeout passes), after which the client immediately sends the next request.

> [!DEF] Presence
> The feature that tracks and shows whether each user is currently online, and when they were last seen, typically maintained from periodic heartbeats.

## The problem

HTTP is request-response: the client asks, the server answers. Chat messages, live scores, collaborative cursors, ride locations, and notifications need the server to push data to the client the moment it happens.

> [!ANALOGY]
> Polling is a child asking "are we there yet?" every minute. Long polling is asking once and waiting for the answer. A WebSocket is an open phone line: either side can speak whenever it has something to say.

## Options for server push

| Technique | How | Pros | Cons |
|---|---|---|---|
| Short polling | Client asks every N seconds | Trivial | Wasteful; latency up to N |
| Long polling | Client asks; server holds request open until data or timeout, client immediately re-asks | Works everywhere over plain HTTP | Reconnect overhead per message; awkward |
| Server-Sent Events (SSE) | One long HTTP response streaming text events server to client | Simple, auto-reconnect, works with HTTP/2, proxies | One-way only; text only |
| WebSocket | HTTP Upgrade to a persistent full-duplex TCP connection | Bidirectional, low overhead per message | Stateful connections, harder load balancing and scaling |

Rules of thumb: chat, games, collaboration need WebSockets. Server-to-client only streams (notifications, LLM token streaming, live feeds) are often simpler with SSE. Mobile apps in background rely on push notifications (APNs, FCM) because the OS kills idle connections.

```diagram
{"type":"sequence","title":"WebSocket opening handshake (RFC 6455)","actors":["Client","Server"],"reveal":true,"messages":[
 {"from":"Client","to":"Server","label":"GET /chat  Upgrade: websocket","why":"An ordinary HTTP/1.1 request with Upgrade and a random Sec-WebSocket-Key; carry the auth token here too."},
 {"from":"Server","to":"Client","label":"101 Switching Protocols","hl":true,"why":"Sec-WebSocket-Accept = base64(SHA-1(key + fixed GUID)) proves the server really speaks WebSocket. From now on the TCP connection carries frames, not HTTP."},
 {"from":"Server","to":"Client","label":"frame: new message","why":"The server pushes whenever it wants; no request needed."},
 {"from":"Client","to":"Server","label":"frame: typing…","why":"Full duplex: the client sends on the same connection at the same time."},
 {"from":"Server","to":"Client","label":"ping","style":"dashed","why":"Heartbeats detect dead peers and keep NATs and proxies from closing an idle connection."},
 {"from":"Client","to":"Server","label":"pong","style":"dashed","why":"No pong within a timeout: treat the connection as dead and clean up."}]}
```

## WebSockets at scale: the architecture

> [!DEF] Connection gateway
> A server whose main job is to hold many long-lived client connections (such as WebSockets) and relay messages between them and stateless backend services, keeping little business logic of its own.

Clients connect over wss through an L4/L7 load balancer to gateway (connection) servers G1, G2, G3, ...; each gateway registers user → gateway in a connection registry. To deliver to user U, a service looks up U's gateway and sends to it (direct RPC or the gateway's pub/sub channel), and the gateway pushes on the socket.

```diagram
{"type":"flow","title":"Delivering Alice's message to Bob","gap":[180,96],"nodes":[
 {"id":"a","label":"Alice","kind":"actor","col":0,"row":0},
 {"id":"b","label":"Bob","kind":"actor","col":0,"row":2},
 {"id":"g1","label":"Gateway G1","sub":"holds Alice's socket","col":1,"row":0},
 {"id":"g2","label":"Gateway G2","sub":"holds Bob's socket","col":1,"row":2},
 {"id":"st","label":"Message store","kind":"store","col":1,"row":1},
 {"id":"cs","label":"Chat service","sub":"stateless","col":2,"row":1},
 {"id":"reg","label":"Registry","sub":"user → gateway (Redis)","kind":"cache","col":2,"row":0},
 {"id":"ps","label":"Pub/sub","sub":"channel per gateway","kind":"queue","col":2,"row":2}],
 "edges":[{"from":"a","to":"g1","label":"wss","dir":"both"},{"from":"b","to":"g2","label":"wss","dir":"both"},
  {"from":"g1","to":"cs","label":"send"},{"from":"cs","to":"st","label":"1. persist"},{"from":"cs","to":"reg","label":"2. lookup"},
  {"from":"cs","to":"ps","label":"3. publish","style":"dashed"},{"from":"ps","to":"g2","style":"dashed"},{"from":"g2","to":"b","style":"dashed","label":"push"}],
 "steps":[
  {"edges":[{"from":"a","to":"g1","label":"wss","dir":"both","hl":true},{"from":"b","to":"g2","label":"wss","dir":"both"},{"from":"g1","to":"cs","label":"send","hl":true},{"from":"cs","to":"st","label":"1. persist","hl":true}],
   "note":"Alice's frame reaches G1, which forwards it to the stateless chat service. The message is stored durably before anything else: that is what makes it 'sent'."},
  {"edges":[{"from":"a","to":"g1","label":"wss","dir":"both"},{"from":"b","to":"g2","label":"wss","dir":"both"},{"from":"g1","to":"cs","label":"send"},{"from":"cs","to":"st","label":"1. persist"},{"from":"cs","to":"reg","label":"2. lookup","hl":true}],
   "note":"Which gateway holds Bob? The registry answers G2 (one entry per device, refreshed by heartbeats). No entry means offline: send a push notification instead."},
  {"edges":[{"from":"a","to":"g1","label":"wss","dir":"both"},{"from":"b","to":"g2","label":"wss","dir":"both"},{"from":"g1","to":"cs","label":"send"},{"from":"cs","to":"st","label":"1. persist"},{"from":"cs","to":"reg","label":"2. lookup"},{"from":"cs","to":"ps","label":"3. publish","style":"dashed","hl":true},{"from":"ps","to":"g2","style":"dashed","hl":true},{"from":"g2","to":"b","style":"dashed","label":"push","hl":true}],
   "note":"Publish to G2's channel (or RPC to G2 directly); G2 pushes the frame down Bob's socket. If that fails, Bob still gets it from the store when he reconnects."}],
 "caption":"Gateways only hold sockets; logic lives in stateless services, so deploying logic never drops connections."}
```

> [!DEF] Heartbeat
> A small message one component sends to another at a fixed interval purely to show it is still alive; if heartbeats stop arriving for longer than a timeout, the receiver treats the sender as failed or disconnected.

Key ideas:

- Separate stateful gateway servers (hold sockets, little logic) from stateless business services. Deploying business logic then doesn't drop connections.
- Connection registry maps user to gateway (and device). Entries expire with heartbeats.
- Routing messages to the right gateway: lookup + direct RPC, or a pub/sub bus where each gateway subscribes to its own channel (Redis pub/sub, Kafka, NATS).

Scale numbers: a well-tuned server can hold hundreds of thousands to millions of mostly idle connections (WhatsApp reported about 2 million connections per server on Erlang/FreeBSD in 2012). The limits are memory per connection, file descriptors, and message throughput, not CPU for idle sockets.

## Operational challenges

- Load balancing: connections are long-lived; balance by connection count; a new server gets no load until clients reconnect.
- Deploys: draining gateways forces mass reconnects; do it gradually and have clients reconnect with jittered backoff to avoid a thundering herd.
- Heartbeats: ping/pong every 20-60 s to detect dead connections (NATs and mobile networks silently drop them) and keep middleboxes from timing out idle connections.
- Reconnect and resume: clients track the last received message ID/sequence and request missed messages after reconnecting. The socket is a delivery optimisation; the durable store is the source of truth.
- Auth: authenticate during the handshake (token), re-validate on expiry.

## Presence (online/offline/last seen)

Naive: write "online" on connect, "offline" on disconnect. But disconnects aren't always observed (phone loses signal), and flapping networks cause storms of updates.

Heartbeat-based presence:

- Client sends a heartbeat every 30 s; server sets presence:user = online with TTL 60 s (Redis SETEX) and last_seen.
- If heartbeats stop, the key expires: user is offline; last_seen is the last heartbeat time.
- Debounce: only broadcast a status change if it persists for some seconds.

```diagram
{"type":"timeline","title":"Presence with heartbeats every 30 s and a 60 s TTL","width":400,"lanes":["heartbeats","presence key","friends see"],"unit":"s","max":180,"tick":30,
 "spans":[{"lane":"heartbeats","start":0,"end":3},{"lane":"heartbeats","start":30,"end":33},{"lane":"heartbeats","start":60,"end":63},{"lane":"heartbeats","start":90,"end":93,"hl":true},
  {"lane":"presence key","start":0,"end":150,"label":"online (TTL refreshed)"},
  {"lane":"friends see","start":0,"end":150,"label":"online"},{"lane":"friends see","start":150,"end":180,"label":"offline","kind":"idle"}],
 "markers":[{"at":90,"label":"phone loses signal"},{"at":150,"label":"key expires"}],
 "caption":"No disconnect event is needed: when heartbeats stop, the key simply expires 60 s after the last one, and last_seen = 90 s."}
```

Fan-out of presence is expensive: a user with 500 friends going online triggers 500 notifications. Mitigations: only send presence to friends who are currently online and viewing relevant screens (subscribe on demand), batch updates, or fetch presence lazily when opening a chat. Large group chats often don't show per-member presence for this reason.

## Fan-out patterns for real-time

> [!DEF] Fan-out
> Delivering one incoming event or message to many recipients by making a copy (or a send) for each of them; its cost grows with the number of recipients.
> *Example:* one group message sent to 100 members' devices.

- 1:1 message: look up recipient's gateways (all devices), push to each.
- Group message (100 members): the service fans out to each member's gateway; batch by gateway so one gateway gets one message with 30 recipients.
- Huge broadcast (live stream with 1M viewers, sports scores): use pub/sub topics; gateways subscribe to topics their clients joined; one publish reaches each gateway once, which fans out locally. Or SSE via CDN-like edge servers.

> [!KEY]
> Fan out in two tiers: the backend sends one copy per *gateway*, and each gateway copies to its local sockets. A 1M-viewer broadcast across 200 gateways is 200 sends from the core, not 1 million.

> [!PITFALL]
> Deploying or losing a gateway disconnects hundreds of thousands of clients at once. If they all reconnect immediately, the thundering herd overwhelms auth, the registry and the message store. Reconnect with jittered exponential backoff, drain gateways gradually, and make resync incremental (from the last sequence number), not "reload everything".

## Worked example

Chat app with 50M concurrent connections. At 500K connections per gateway: 100 gateways (plus headroom, say 150). Heartbeats every 30 s: 50M / 30 = about 1.7M heartbeats/s, handled at the gateways; presence TTL refresh in Redis is batched or only done every few heartbeats to reduce writes. Registry: 50M entries x about 100 bytes = 5 GB in Redis, sharded.

> [!INTERVIEW]
> Expect follow-ups: "How does server A deliver to a user connected to server B?" (registry + pub/sub/RPC), "What if the user is offline?" (store and push notification), "How do you scale presence?" (heartbeats with TTL, lazy subscription).

> [!DEEP] Ordering, resync, and collaborative editing (OT and CRDTs)
> **Concurrent connections from Little's law.** \( L = \lambda W \): if 2 million users open the app per hour and each stays connected 45 minutes on average, \( L = (2{,}000{,}000 / 3600) \times 2700 \approx 1.5 \) million concurrent sockets. Size gateways for that L plus failover headroom (losing one gateway's clients must fit on the rest).
>
> **Per-conversation sequence numbers.** Assign each message a monotonically increasing sequence within its conversation at the store (one writer per conversation, or a per-conversation counter). Clients render by sequence, detect gaps ("I have 41, got 43"), and on reconnect ask "everything after 41". This makes delivery over the socket idempotent and order-preserving even with retries and multiple devices.
>
> **Collaborative editing.** When two users type into the same document, their edits are concurrent and must converge. *Operational transformation* (OT, Ellis and Gibbs 1989; used by Google Docs with a central server) rewrites each incoming operation against operations it hasn't seen, e.g. shifting an insert position right by one because another insert landed earlier. It works well with a central server ordering operations. *CRDTs* (Shapiro, Preguiça, Baquero and Zawirski, 2011) are data types whose merge is commutative, associative and idempotent, so replicas that have seen the same set of updates reach the same state in any order, with no central coordinator: grow-only counters (per-replica counts, merge by max), last-writer-wins registers, OR-sets, and sequence CRDTs for text (Yjs, Automerge). The cost is metadata (unique IDs per character, tombstones for deletions) that must be compacted.
>
> **Why not Redis pub/sub alone?** It is fire-and-forget: a gateway that is restarting misses messages forever. That is acceptable only because the durable store plus client resync is the real delivery guarantee; the pub/sub path just makes the common case fast.

> [!REMEMBER]
> - SSE for server-to-client streams; WebSockets for bidirectional; push notifications when the app is in the background.
> - Gateways hold sockets, a registry maps user → gateway, routing uses RPC or per-gateway pub/sub; persist before pushing.
> - Presence = heartbeat + TTL; reconnect with jittered backoff and resync from the last sequence number.

### Check yourself
- When is SSE preferable to WebSockets? :: When data flows only from server to client (notifications, token streaming) and you want simplicity, HTTP compatibility, and auto-reconnect.
- Why separate gateway servers from business logic services? :: Gateways hold stateful connections; separating them lets you deploy/scale logic without dropping sockets.
- How does a message reach a user connected to another server? :: Look up the user's gateway in a connection registry and route via RPC or that gateway's pub/sub channel.
- How do you detect offline users reliably? :: Heartbeats refresh a presence key with TTL; when heartbeats stop, the key expires.
- How should clients reconnect after a gateway deploy? :: With jittered exponential backoff, then resync missed messages using the last seen sequence ID.

### Flashcards
- Long polling :: Server holds the request open until data arrives or timeout; client immediately re-requests.
- Server-Sent Events :: One-way server-to-client text event stream over HTTP with auto-reconnect.
- WebSocket :: Full-duplex persistent connection established via HTTP Upgrade.
- Connection registry :: Map of user/device to the gateway server holding its socket, usually in Redis with TTL.
- Presence via TTL :: Heartbeat refreshes an expiring key; expiry means offline.
- WhatsApp connection scale :: About 2 million connections per server reported in 2012 (Erlang).
- Socket as optimisation :: The durable message store is the source of truth; clients resync after reconnect.

# Probabilistic data structures: Bloom filter, HyperLogLog, count-min sketch
<!-- mins: 10 | tags: system-design, bloom-filter, hyperloglog, sketches -->

> [!TLDR]
> When exact answers over billions of items cost too much memory, trade a small, known error for tiny fixed memory. A Bloom filter answers "have I seen x?" with false positives but never false negatives; HyperLogLog counts distinct items in 12 KB at about 0.8% error; a count-min sketch estimates frequencies and only ever overestimates. All three are mergeable, which makes them ideal for distributed systems.

> [!DEF] Probabilistic data structure
> A compact data structure that answers questions about a huge set or stream (membership, distinct count, frequency) approximately, using hashing and a small fixed amount of memory, with an error whose size and direction are known in advance.

> [!DEF] Bloom filter
> A probabilistic set made of a bit array and several hash functions: adding an item sets the bits it hashes to, and a query that finds any of its bits unset proves the item was never added, while all bits set means "probably added".

> [!DEF] HyperLogLog (HLL)
> A probabilistic data structure that estimates how many distinct items a stream contains by hashing each item and recording, per bucket, the longest run of leading zero bits seen; it uses kilobytes of memory regardless of the count.

> [!DEF] Count-min sketch
> A probabilistic data structure that estimates how often each item occurs in a stream using a small table of counters with one hash function per row; an item's estimate is the minimum of its counters, which can overcount but never undercount.

## The problem

Some questions over billions of items are too expensive to answer exactly:

- Has this URL been crawled before? (membership over 10 billion URLs)
- How many unique visitors today? (distinct count)
- How many times was this hashtag used? (frequency of many items in a stream)

Exact answers need memory proportional to the data. Probabilistic structures answer with small, bounded error using tiny, fixed memory.

> [!ANALOGY]
> A Bloom filter is a nightclub bouncer who remembers only a few features of every guest (tall, red jacket, glasses). If you lack any of those features, you were definitely never inside. If you match all of them, you were probably inside, though a stranger could match by coincidence.

## Bloom filter: set membership

A bit array of m bits and k independent hash functions.

- Add(x): set bits h1(x), ..., hk(x) to 1.
- Query(x): if any of those bits is 0, x is definitely not in the set. If all are 1, x is probably in the set.

```diagram
{"type":"array","title":"Bloom filter, m = 16 bits, k = 3","rows":[
 {"label":"bits 0-7","cells":[0,0,0,0,0,0,0,0],"indices":false,"marks":{"0":"0","1":"1","2":"2","3":"3","4":"4","5":"5","6":"6","7":"7"}},
 {"label":"bits 8-15","cells":[0,0,0,0,0,0,0,0],"indices":false,"marks":{"0":"8","1":"9","2":"10","3":"11","4":"12","5":"13","6":"14","7":"15"}}],
 "steps":[
  {"note":"Start: all 16 bits are 0. The empty set."},
  {"rows":[{"label":"bits 0-7","cells":[0,0,1,0,0,0,0,1],"hl":[2,7],"indices":false,"marks":{"0":"0","1":"1","2":"2","3":"3","4":"4","5":"5","6":"6","7":"7"}},{"label":"bits 8-15","cells":[0,0,0,1,0,0,0,0],"hl":[3],"indices":false,"marks":{"0":"8","1":"9","2":"10","3":"11","4":"12","5":"13","6":"14","7":"15"}}],
   "note":"add \"cat\": its three hashes are 2, 7, 11, so set those bits."},
  {"rows":[{"label":"bits 0-7","cells":[0,0,1,0,1,0,0,1],"hl":[4,7],"indices":false,"marks":{"0":"0","1":"1","2":"2","3":"3","4":"4","5":"5","6":"6","7":"7"}},{"label":"bits 8-15","cells":[0,0,0,1,0,0,1,0],"hl":[6],"indices":false,"marks":{"0":"8","1":"9","2":"10","3":"11","4":"12","5":"13","6":"14","7":"15"}}],
   "note":"add \"dog\": hashes 4, 7, 14. Bit 7 was already 1; bits are shared between items."},
  {"rows":[{"label":"bits 0-7","cells":[0,0,1,0,1,0,0,1],"ok":[2,4],"indices":false,"marks":{"0":"0","1":"1","2":"2","3":"3","4":"4","5":"5","6":"6","7":"7"}},{"label":"bits 8-15","cells":[0,0,0,1,0,0,1,0],"bad":[1],"indices":false,"marks":{"0":"8","1":"9","2":"10","3":"11","4":"12","5":"13","6":"14","7":"15"}}],
   "note":"query \"cow\": hashes 2, 4, 9. Bit 9 is 0, so \"cow\" is definitely absent. One zero is proof."},
  {"rows":[{"label":"bits 0-7","cells":[0,0,1,0,1,0,0,1],"hl":[2],"indices":false,"marks":{"0":"0","1":"1","2":"2","3":"3","4":"4","5":"5","6":"6","7":"7"}},{"label":"bits 8-15","cells":[0,0,0,1,0,0,1,0],"hl":[3,6],"indices":false,"marks":{"0":"8","1":"9","2":"10","3":"11","4":"12","5":"13","6":"14","7":"15"}}],
   "note":"query \"emu\": hashes 2, 11, 14, all 1, set by cat and dog. The filter says 'probably present', but emu was never added: a false positive."}],
 "caption":"Bits only ever go from 0 to 1, so a filter can't forget: no false negatives, and no deletion."}
```

> [!DEF] False positive
> An error in which a test reports "yes" (present, matched, detected) when the true answer is "no"; a false negative is the opposite, reporting "no" when the truth is "yes".

Properties:

- No false negatives, possible false positives.
- False positive rate approx (1 - e^(-kn/m))^k for n items. Optimal k = (m/n) ln 2. About 10 bits per item with k = 7 gives about 1% false positives; about 14.4 bits per item gives 0.1%.
- Cannot delete (clearing a bit may remove other items). Counting Bloom filters use small counters instead of bits to allow deletion at more memory.

$$
p \approx \left(1 - e^{-kn/m}\right)^{k}, \qquad k_{\text{opt}} = \frac{m}{n}\ln 2
$$

Here \( p \) is the false positive probability, \( m \) the number of bits, \( n \) the number of items added, and \( k \) the number of hash functions. With the optimal \( k \), \( p \approx 0.6185^{\,m/n} \).

```diagram
{"type":"plot","title":"False positive rate vs bits per item (optimal k)","x":[2,16],"y":[0,0.25],"xlabel":"bits per item (m/n)","ylabel":"false positive rate","series":[
 {"label":"optimal k","fn":"pow(0.6185, x)"},{"label":"fixed k = 3","fn":"pow(1 - exp(-3/x), 3)","style":"dashed"}],
 "marks":[{"at":[9.6,0.01],"label":"1% at ~9.6 bits"}],
 "caption":"Each extra ~4.8 bits per item cuts the false positive rate by 10×, whether you store 1,000 items or a billion."}
```

Uses: Cassandra, HBase, RocksDB check a Bloom filter per SSTable to skip disk reads for absent keys; web crawlers avoid revisiting URLs; CDNs (Akamai) avoid caching one-hit-wonder objects by caching only on the second request; checking weak passwords against a breached list; preventing cache penetration.

Example sizing: 1 billion URLs at 1% false positives needs about 1.2 GB (10 bits each), versus about 100 GB to store the URLs themselves.

## HyperLogLog: count distinct

Intuition: if you hash items to random bit strings, seeing a hash that starts with 20 leading zeros is a 1-in-a-million event, suggesting roughly a million distinct items have been seen. One observation is noisy, so HLL splits items into many buckets (by the first bits of the hash), tracks the max leading-zero run per bucket, and combines them with a harmonic mean plus corrections.

```diagram
{"type":"array","title":"HyperLogLog with 8 registers (first 3 hash bits pick the register)","rows":[{"label":"registers","cells":[0,0,0,0,0,0,0,0]}],
 "steps":[
  {"note":"Each register stores the largest ρ seen in its bucket, where ρ = position of the first 1-bit in the rest of the hash."},
  {"rows":[{"label":"registers","cells":[0,0,4,0,0,0,0,0],"hl":[2]}],"note":"\"alice\" hashes to 010 | 0001 1010…: bucket 2, three leading zeros so ρ = 4. Register 2 = max(0, 4) = 4."},
  {"rows":[{"label":"registers","cells":[0,0,4,0,0,0,0,1],"hl":[7]}],"note":"\"bob\" hashes to 111 | 1011…: bucket 7, ρ = 1."},
  {"rows":[{"label":"registers","cells":[0,0,4,0,0,0,0,1],"ok":[2]}],"note":"\"carol\" hashes to 010 | 1…: bucket 2, ρ = 1 < 4, no change."},
  {"rows":[{"label":"registers","cells":[0,0,4,0,0,0,0,1],"ok":[2,7]}],"note":"\"alice\" again: identical hash, identical update. Duplicates can never raise a register, which is why HLL counts distinct items."},
  {"rows":[{"label":"registers","cells":[3,2,4,1,2,5,3,2],"hl":[5]}],"note":"After many items, every register holds a small number. The estimate combines them with a harmonic mean, so one lucky long run (5) can't dominate."}],
 "caption":"Memory is one small register per bucket, no matter how many items stream through."}
```

$$
E = \alpha_m\, m^2 \left( \sum_{j=1}^{m} 2^{-M[j]} \right)^{-1}, \qquad \text{std. error} \approx \frac{1.04}{\sqrt{m}}
$$

Here \( m \) is the number of registers, \( M[j] \) the value in register \( j \), and \( \alpha_m \approx 0.7213/(1 + 1.079/m) \) a bias-correction constant. Redis uses \( m = 16{,}384 \) registers of 6 bits (12 KB), giving \( 1.04/128 \approx 0.81\% \).

Properties:

- Fixed memory: Redis HLL uses 12 KB per counter with a standard error of 0.81%, whether counting thousands or billions.
- Mergeable: union of two HLLs is the bucket-wise max. So you can count daily uniques per server and merge, or merge daily HLLs to get weekly uniques (which plain counts cannot do because users overlap).
- Cannot list items or count intersections precisely.

Uses: unique visitors, distinct search queries, distinct IPs per endpoint; Redis PFADD/PFCOUNT/PFMERGE; BigQuery and Presto APPROX_COUNT_DISTINCT.

## Count-min sketch: frequency estimation

A 2D array of d rows x w counters, with one hash function per row.

- Add(x): for each row i, increment counter[i][hi(x)].
- Estimate(x): min over rows of counter[i][hi(x)].

Collisions only add counts, so estimates never underestimate; taking the min picks the least-collided row. With w = ceil(e / epsilon) and d = ceil(ln(1/delta)), the overestimate is at most epsilon x N (N = total count) with probability 1 - delta.

```diagram
{"type":"matrix","title":"Count-min sketch, d = 3 rows × w = 6 counters","rows":["h1","h2","h3"],"cols":["0","1","2","3","4","5"],
 "values":[[0,0,0,0,0,0],[0,0,0,0,0,0],[0,0,0,0,0,0]],
 "steps":[
  {"note":"Three hash functions, one per row. Stream: #ai ×3, #cat ×2, #dog ×1."},
  {"values":[[0,3,0,0,0,0],[0,0,0,0,3,0],[0,0,3,0,0,0]],"hl":[[0,1],[1,4],[2,2]],"note":"add #ai three times: h1 → 1, h2 → 4, h3 → 2. Each of those counters goes up by 3."},
  {"values":[[0,5,0,0,0,0],[2,0,0,0,3,0],[0,0,3,0,0,2]],"hl":[[0,1],[1,0],[2,5]],"note":"add #cat twice: h1 → 1 collides with #ai (now 5), h2 → 0, h3 → 5."},
  {"values":[[0,5,0,1,0,0],[2,0,0,0,4,0],[0,0,3,0,0,3]],"hl":[[0,3],[1,4],[2,5]],"note":"add #dog once: h1 → 3, h2 → 4 collides with #ai (now 4), h3 → 5 collides with #cat (now 3)."},
  {"values":[[0,5,0,1,0,0],[2,0,0,0,4,0],[0,0,3,0,0,3]],"hl":[[0,1],[1,4],[2,2]],"note":"estimate #ai = min(5, 4, 3) = 3. Every row was inflated except one, and the min finds it: exact."},
  {"values":[[0,5,0,1,0,0],[2,0,0,0,4,0],[0,0,3,0,0,3]],"hl":[[0,1],[1,4],[2,5]],"note":"estimate #fox (never added; hashes 1, 4, 5) = min(5, 4, 3) = 3. True count 0: when every row collides, you overestimate. Never underestimate."}],
 "caption":"Wider rows mean fewer collisions (smaller error); more rows mean a lower chance that all rows collide at once."}
```

Example: epsilon = 0.001, delta = 0.01 gives w = 2,719, d = 5: about 13,600 counters (about 54 KB with 4-byte counters) to estimate frequencies in a stream of billions.

> [!DEF] Heavy hitters (top-K)
> The items that appear most often in a data stream, usually the K most frequent or those above a frequency threshold; finding them exactly would require counting every distinct item.
> *Example:* the 50 most-used hashtags in the last hour.

Uses: heavy hitters/top-K (combine with a min-heap of current top candidates), hot key detection in caches, network traffic monitoring, rate limiting approximations.

## Comparison

| Structure | Answers | Error type | Memory | Mergeable |
|---|---|---|---|---|
| Bloom filter | Is x in the set? | False positives only | ~10 bits/item for 1% | Yes (bitwise OR, same params) |
| HyperLogLog | How many distinct? | ~0.8% relative (Redis) | 12 KB fixed (Redis) | Yes (max) |
| Count-min sketch | How often x? | Overestimates only | w x d counters | Yes (add) |

## When not to use them

When exactness is required (billing, payments, inventory), or the data is small enough for an exact hash set. Always state the error and why it's acceptable.

> [!KEY]
> Each sketch has a one-sided or bounded error you can state in advance: Bloom only says "yes" wrongly, count-min only overcounts, HLL is within about 1% either way. Naming the direction of the error is what makes using them defensible.

> [!PITFALL]
> A Bloom filter must be sized for its final item count. Insert twice the planned n and the false positive rate does not double; it explodes (10 bits/item at 1% becomes 5 bits/item, about 14% with k = 7). Track the count and rebuild into a bigger filter, or use a scalable Bloom filter that adds layers.

> [!INTERVIEW]
> These appear as optimisations inside cases: Bloom filter in a web crawler's URL-seen test or KV store reads, HyperLogLog for unique counts in analytics, count-min sketch for top-K/trending. Naming them with their error characteristics is a strong signal.

> [!DEEP] Where the formulas come from, and the modern variants
> **Bloom derivation** (Bloom, 1970). After inserting \( n \) items with \( k \) hashes into \( m \) bits, a given bit is still 0 with probability \( (1 - 1/m)^{kn} \approx e^{-kn/m} \). A false positive needs all \( k \) probed bits to be 1: \( p \approx (1 - e^{-kn/m})^k \). Minimising over \( k \) gives \( k = (m/n)\ln 2 \), at which exactly half the bits are set and \( p = 2^{-k} \). Solving for memory: \( m/n = -\ln p / (\ln 2)^2 \approx 1.44 \log_2(1/p) \) bits per item, i.e. 9.6 bits for 1%, 14.4 for 0.1%. An exact set of 64-bit hashes would need 64 bits per item.
>
> **Cuckoo filters** (Fan, Andersen, Kaminsky and Mitzenmacher, CoNEXT 2014) store short fingerprints in a cuckoo hash table. They support deletion, have better locality (one or two cache lines per lookup), and use less space than Bloom filters below about 3% false positives. RocksDB has since added *ribbon filters*, which save around 30% memory over Bloom at the same error for a little more CPU.
>
> **HyperLogLog** (Flajolet, Fusy, Gandouet and Meunier, 2007) has large bias at small cardinalities, so implementations switch to *linear counting* (estimate from the number of empty registers) when many registers are 0. Google's **HyperLogLog++** (Heule, Nunkesser and Hall, EDBT 2013) uses 64-bit hashes, empirical bias correction, and a *sparse representation* for small sets; Redis similarly stores small HLLs sparsely and converts to the dense 12 KB form as they grow.
>
> **Count-min** (Cormode and Muthukrishnan, 2005). Each row's error is the sum of colliding counts, with expected value \( N/w \); Markov's inequality makes it exceed \( eN/w = \varepsilon N \) with probability at most \( 1/e \), and requiring all \( d \) independent rows to fail gives \( e^{-d} = \delta \). **Conservative update** (Estan and Varghese, 2002) increments only the counters currently equal to the row minimum, sharply reducing overestimation for heavy-tailed streams. For pure top-K, the deterministic **Space-Saving** algorithm (Metwally et al., 2005) is often more accurate per byte.

> [!REMEMBER]
> - Bloom filter: k hashes into m bits; "no" is certain, "yes" is probable; ~10 bits/item for 1%.
> - HyperLogLog: distinct count from max leading-zero runs; 12 KB, ~0.81% error, merge by register-wise max.
> - Count-min sketch: d × w counters, estimate = min over rows; only overestimates; pair with a heap for top-K.

### Check yourself
- What errors can a Bloom filter make? :: False positives only; never false negatives.
- Approximately how many bits per item for a 1% false positive Bloom filter? :: About 10 bits per item (k about 7).
- Why can HyperLogLogs be merged but distinct counts can't be summed? :: Users overlap across sets; HLL union takes bucket-wise max, correctly deduplicating.
- Why does count-min sketch take the minimum across rows? :: Collisions only inflate counters, so the smallest is the least overestimated.
- Name one real system that uses Bloom filters internally. :: Cassandra/HBase/RocksDB to skip SSTables that don't contain a key.

### Flashcards
- Bloom filter :: Bit array + k hashes; "definitely not" or "probably yes" membership.
- Bloom filter optimal k :: (m/n) ln 2.
- Counting Bloom filter :: Uses small counters instead of bits so items can be deleted.
- HyperLogLog :: Estimates distinct count from max leading-zero runs across hash buckets.
- Redis HyperLogLog size and error :: 12 KB per key, about 0.81% standard error.
- Count-min sketch :: d x w counters; estimate = min across rows; only overestimates.
- Heavy hitters approach :: Count-min sketch for frequencies + min-heap of top-K candidates.

# Security in system design
<!-- mins: 10 | tags: system-design, security, auth, encryption -->

> [!TLDR]
> Security in a design is a handful of precise decisions: authenticate users (sessions or short-lived JWTs, OIDC for federated login) and services (mTLS); authorise every request at the object level; encrypt in transit (TLS) and at rest (envelope encryption with a KMS); keep secrets out of code; and protect the edge with a CDN/WAF and rate limits. Least privilege everywhere.

> [!DEF] Authentication (authN)
> Verifying the identity of whoever is making a request, a user or a service, for example by password, token or certificate.

> [!DEF] Authorization (authZ)
> Deciding whether an already-identified caller is allowed to perform a specific action on a specific resource.
> *Example:* user 42 may read order 123 only if they own it.

> [!DEF] Transport Layer Security (TLS)
> The standard protocol for encrypting network connections and proving the server's identity with a certificate; HTTPS is HTTP sent over TLS.

> [!DEF] Envelope encryption
> Encrypting data with a randomly generated data key and then encrypting (wrapping) that data key with a master key held in a key management service, storing the wrapped key next to the data.

## Why it matters in a design interview

You won't be asked to implement crypto, but a design that ignores who can access what, or sends data in plaintext, is incomplete. A few precise sentences on authentication, authorisation, encryption, secrets, and abuse protection show maturity.

> [!ANALOGY]
> A hotel: the front desk checks your passport (authentication), your key card opens only your room and the gym (authorisation), the safe in the room protects valuables even if someone gets in (encryption at rest), and the doorman turns away a crowd trying to rush the lobby (rate limiting and DDoS protection).

```diagram
{"type":"stack","title":"Defence in depth along one request","layers":[
 {"label":"CDN / WAF / DDoS scrubbing","sub":"absorb floods, block bad patterns","tag":"edge"},
 {"label":"TLS + rate limiting","sub":"per IP, user, API key"},
 {"label":"API gateway: authenticate","sub":"validate JWT / session"},
 {"label":"Service: authorise every object","sub":"owner? shared? role?","hl":true},
 {"label":"mTLS between services","sub":"zero trust inside"},
 {"label":"Data encrypted at rest (KMS)","sub":"plus audit log","tag":"data"}],
 "caption":"Each layer assumes the one above it can fail; object-level authorisation is the one most often missing."}
```

## Authentication (authN): who are you?

> [!DEF] OpenID Connect (OIDC)
> An identity layer built on OAuth 2.0, the standard protocol for letting an app obtain limited, scoped access to a user's resources on another service; OIDC adds a signed ID token that tells the app who the user is, enabling "Sign in with Google"-style login.

- Passwords: store only salted, slow hashes (bcrypt, scrypt, Argon2), never plaintext or fast hashes (SHA-256 alone). Rate limit login attempts; support MFA.
- Sessions: server-side session ID in a secure cookie (HttpOnly, Secure, SameSite), session data in Redis. Easy revocation.
- Tokens (JWT): signed token containing user ID, scopes, expiry. Services verify the signature locally without a DB lookup. Hard to revoke before expiry, so use short-lived access tokens (5-15 min) plus long-lived refresh tokens that are checked against a store.
- OAuth 2.0 / OpenID Connect: delegated authorisation and federated login ("Sign in with Google"). OAuth grants an app scoped access to a user's resources; OIDC adds an identity token on top. Use the authorization code flow with PKCE for mobile/SPA apps.
- Service-to-service: mutual TLS (mTLS) certificates, often via a service mesh, or signed service tokens.

```diagram
{"type":"sequence","title":"OAuth 2.0 authorization code flow with PKCE","actors":["App","Auth server","API"],"gap":170,"reveal":true,"messages":[
 {"from":"App","to":"App","label":"make verifier + challenge","why":"The app invents a random secret (code_verifier) and keeps it; only its hash travels in the first request."},
 {"from":"App","to":"Auth server","label":"/authorize + challenge","why":"The browser is redirected to the auth server, where the user logs in (with MFA) and consents to the requested scopes."},
 {"from":"Auth server","to":"App","label":"redirect with code","style":"dashed","why":"A short-lived, single-use authorization code comes back via the redirect URI. On a phone, another app could intercept it."},
 {"from":"App","to":"Auth server","label":"/token: code + verifier","hl":true,"why":"PKCE's point: the code is useless without the verifier, which never left the app. The server checks SHA256(verifier) == challenge."},
 {"from":"Auth server","to":"App","label":"access + refresh + ID token","style":"dashed","why":"Access token (JWT, ~10 min), refresh token (long-lived, revocable), and with OIDC an ID token describing who logged in."},
 {"from":"App","to":"API","label":"Authorization: Bearer JWT","why":"Every API call carries the access token."},
 {"from":"API","to":"API","label":"verify JWT, then authZ","why":"The API verifies signature, expiry and scopes locally with the issuer's public key, then still checks object-level permission for the specific resource."}]}
```

> [!KEY]
> Authentication answers "who is calling?" once per request; authorisation answers "may *this* caller touch *this* object?" on every request. A valid token is not permission.

## Authorisation (authZ): what may you do?

- RBAC (role-based): users have roles (admin, editor, viewer); roles have permissions.
- ABAC (attribute-based): rules over attributes (user.department == doc.department and time within business hours).
- ReBAC (relationship-based): permissions derived from relationships ("can view if member of a group that owns the folder"). Google Zanzibar is the reference system (Drive, YouTube sharing); open-source implementations include SpiceDB and OpenFGA.

> [!DEF] Insecure direct object reference (IDOR)
> A vulnerability in which a server returns or modifies an object identified by an ID in the request without checking that the caller is allowed to access that particular object, so changing the ID exposes other users' data.

Enforce authorisation on the server for every request, including object-level checks: GET /orders/123 must verify order 123 belongs to the caller. Missing object-level checks (IDOR, broken object level authorisation) is among the most common API vulnerabilities.

> [!PITFALL]
> Checking "is the user logged in?" but not "does this order belong to them?" is the classic IDOR bug: change /orders/123 to /orders/124 and read a stranger's order. It tops the OWASP API Security Top 10 as Broken Object Level Authorization. Unguessable IDs help, but the fix is an ownership check in every handler (or in a shared authorisation layer).

## Encryption in transit

- TLS (HTTPS) for all external traffic; HSTS to prevent downgrade.
- Internal traffic: mTLS between services (zero-trust networking: don't trust the network perimeter).
- TLS terminates at the load balancer or CDN; re-encrypt to backends if the network isn't trusted.

## Encryption at rest

> [!DEF] Key management service (KMS)
> A managed service, often backed by tamper-resistant hardware, that creates and stores master encryption keys and performs encrypt and decrypt operations with them on request, so the keys themselves never leave it and every use is permission-checked and logged.

- Disk/volume encryption and database/storage encryption (S3 SSE, RDS encryption) protect against stolen disks and snapshots.
- Envelope encryption: data is encrypted with a data key; the data key is encrypted by a master key held in a KMS (AWS KMS, Google Cloud KMS, HSMs). Rotating the master key doesn't require re-encrypting all data.

```diagram
{"type":"sequence","title":"Envelope encryption with a KMS","actors":["Service","KMS","Storage"],"gap":170,"reveal":true,"messages":[
 {"from":"Service","to":"KMS","label":"GenerateDataKey","why":"The request names a master key id; the master key never leaves the KMS (often backed by an HSM). Calls are authorised by IAM and logged."},
 {"from":"KMS","to":"Service","label":"plaintext DK + encrypted DK","style":"dashed","why":"The data key comes back twice: in the clear for immediate use, and wrapped (encrypted) under the master key."},
 {"from":"Service","to":"Service","label":"encrypt locally, wipe DK","hl":true,"why":"Bulk encryption (e.g. AES-256-GCM) happens locally and fast; the plaintext data key is discarded from memory afterwards."},
 {"from":"Service","to":"Storage","label":"ciphertext + encrypted DK","why":"Store the wrapped key next to the data. A stolen disk or backup yields only ciphertext and a key nobody can unwrap without KMS access."},
 {"divider":"later: read"},
 {"from":"Service","to":"KMS","label":"Decrypt(encrypted DK)","why":"To read, unwrap the data key via KMS (permission checked and audited), then decrypt locally. Rotating the master key only re-wraps small data keys."}]}
```
- Application-level (field-level) encryption for highly sensitive fields (card numbers, national IDs) so even DB admins see ciphertext. Payment systems also use tokenisation: replace the card number with a token; only a PCI-scoped vault maps it back.

## Secrets management

- Never commit secrets to code or bake them into images.
- Use a secrets manager (HashiCorp Vault, AWS Secrets Manager, GCP Secret Manager) or Kubernetes secrets backed by KMS; inject at runtime.
- Prefer short-lived, automatically rotated credentials (IAM roles, Vault dynamic DB credentials) over long-lived keys.
- Least privilege: each service gets only the permissions it needs.

## Abuse and DDoS protection

| Layer | Attack | Defence |
|---|---|---|
| L3/L4 | SYN floods, UDP reflection/amplification | Anycast CDN/scrubbing networks (Cloudflare, AWS Shield), SYN cookies |
| L7 | HTTP floods, credential stuffing, scraping | WAF rules, rate limiting per IP/user/API key, bot detection, CAPTCHAs, request cost limits |
| Application | Expensive queries, huge uploads | Pagination limits, payload size limits, query complexity limits (GraphQL), timeouts |

Design so the origin isn't directly reachable (only via the CDN/WAF).

## Other common items

- Input validation and parameterised queries (SQL injection), output encoding (XSS), CSRF protection for cookie-based auth.
- Audit logs for sensitive actions (who accessed what, when), immutable and retained.
- Data minimisation and privacy regulations (GDPR right to erasure: design deletion pipelines across stores and backups; data residency may force region-specific storage).
- Webhooks: sign payloads (HMAC) so receivers can verify origin; include timestamps to prevent replay.

## Worked example

File sharing service: users log in via OIDC; API gateway validates a 10-minute JWT access token. Authorisation uses a ReBAC service: can_view(user, file) checks ownership, shares, and folder membership. Files live in S3 with SSE-KMS; downloads use 5-minute presigned URLs issued only after the authZ check. Share links are random 128-bit tokens, rate limited against enumeration. All service traffic uses mTLS via mesh. Admin access is logged to an append-only audit log.

> [!INTERVIEW]
> Add a security sentence in the API and high-level steps: "Gateway validates JWT; every endpoint does object-level authZ; TLS everywhere, mTLS internally; data encrypted at rest with KMS; rate limiting and WAF at the edge." Go deeper only when asked.

> [!DEEP] JWT traps, password hashing cost, and Zanzibar's consistency trick
> **JWT pitfalls.** Never trust the token's own `alg` header: historic libraries accepted `alg: none` (no signature) or let an attacker switch RS256 to HS256 and sign with the server's *public* key as the HMAC secret. Pin the expected algorithm, validate `iss`, `aud`, `exp` and `nbf`, and fetch signing keys from the issuer's JWKS endpoint by `kid` so keys can rotate. A JWT is signed, not encrypted: anyone can base64-decode its claims, so never put secrets in it.
>
> **Password hashing is deliberately slow.** A GPU computes billions of SHA-256 hashes per second, so a leaked table of fast hashes falls to brute force. OWASP's current baseline is **Argon2id** with at least 19 MiB of memory, 2 iterations and parallelism 1 (or bcrypt with cost ≥ 10 where Argon2id isn't available). Memory-hardness is the point: it makes each guess expensive on GPUs and ASICs, not just slow on CPUs. A unique salt per user defeats precomputed rainbow tables; an optional *pepper* (a secret key held outside the DB, e.g. in a KMS) protects hashes if only the database leaks. Compare hashes and HMACs with constant-time functions to avoid timing leaks.
>
> **Zanzibar** (Pang et al., USENIX ATC 2019) is Google's authorisation system behind Drive, YouTube and Calendar sharing, serving over 10 million checks per second. Permissions are relation tuples such as `doc:readme#viewer@group:eng#member`, and a check walks this graph. Its subtle problem is the *new enemy* problem: you remove Bob from a folder, then add a secret file; a stale replica might still let Bob see it. Zanzibar solves it with **zookies**, opaque tokens carrying a Spanner commit timestamp: content writes store the zookie of the ACL state they were checked against, and later checks must evaluate at a snapshot at least that fresh. SpiceDB and OpenFGA implement the model.
>
> **Zero trust** (Google BeyondCorp, 2014): no request is trusted because of where it comes from. Every call is authenticated (mTLS workload identity such as SPIFFE IDs), authorised, and encrypted, even inside the data centre.

> [!REMEMBER]
> - AuthN proves identity (sessions, short-lived JWT + refresh tokens, OIDC, mTLS); authZ checks every object on every request.
> - TLS in transit, mTLS internally; at rest use envelope encryption with keys in a KMS; secrets in a secrets manager, rotated.
> - Hash passwords with Argon2id/bcrypt; protect the edge with CDN/WAF and rate limits; least privilege everywhere.

### Check yourself
- Why are short-lived JWT access tokens paired with refresh tokens? :: JWTs are hard to revoke, so short expiry limits damage; refresh tokens are checked against a store and can be revoked.
- What is an IDOR / broken object level authorisation bug? :: Accessing another user's object by changing an ID because the server doesn't check ownership per object.
- What is envelope encryption? :: Data encrypted with a data key, which is itself encrypted by a KMS master key.
- How should passwords be stored? :: As salted, slow, memory-hard hashes (bcrypt, scrypt, Argon2).
- Name two DDoS defences at different layers. :: Anycast scrubbing/CDN for L3/L4 floods; WAF and rate limiting for L7 floods.

### Flashcards
- AuthN vs AuthZ :: Authentication verifies identity; authorisation decides what that identity may do.
- OIDC :: Identity layer on OAuth 2.0 providing an ID token for federated login.
- PKCE :: OAuth extension protecting the authorization code flow for public clients (mobile/SPA).
- mTLS :: Both client and server present certificates; standard for service-to-service authentication.
- Google Zanzibar :: Relationship-based global authorization system; inspired SpiceDB and OpenFGA.
- Tokenisation (payments) :: Replace card numbers with tokens; only a secured vault maps back.
- Webhook security :: HMAC-sign payload with a timestamp; receiver verifies signature and freshness.
- Least privilege :: Grant each user/service only the permissions it needs.

# System design rapid-fire
<!-- mins: 12 | tags: system-design, review, rapid-fire -->

> [!TLDR]
> A one-page review of the decisions that recur in every design: how to scale reads and writes, which store and consistency level, when to go async, how to stay up when dependencies fail, and which specialised tool fits (geo, real-time, sketches). Cover each answer, say it out loud, then check the reasoning.

> [!DEF] Read-your-writes consistency
> A guarantee that after a user makes a change, that same user's later reads always reflect it, even if other users may still briefly see the old value.
> *Example:* after editing your bio, your own profile page never shows the old bio.

> [!DEF] Base62 encoding
> Writing a number using 62 symbols (digits 0-9, lowercase a-z and uppercase A-Z), which gives short, URL-safe strings; 7 characters can represent \( 62^7 \approx 3.5 \) trillion values.
> *Example:* short-link codes such as `aZ3k9Qp`.

A fast review of the decisions that come up most often. For each, the one-line answer you should be able to give and the reasoning behind it.

```diagram
{"type":"mindmap","center":"Decisions","width":560,"branches":[
 {"label":"Scale","items":["Stateless + LB","Cache + replicas","Queue + shard writes"]},
 {"label":"Data","items":["SQL vs NoSQL","Shard key","Consistent hashing"]},
 {"label":"Consistency","items":["CAP / quorums","Outbox","Sagas"],"hl":true},
 {"label":"Async","items":["Queues + workers","Idempotency","DLQ"]},
 {"label":"Reliability","items":["Timeouts","Backoff + jitter","Breakers, shedding"]},
 {"label":"Specialised","items":["Geohash","WebSockets","Bloom / HLL"]}],
 "caption":"Six families of questions; most interview follow-ups are one of these in disguise."}
```

> [!KEY]
> Every answer below is a trade-off, not a fact. Say the choice, the reason, and what you give up ("cache-aside: fast reads, but stale for up to the TTL").

## Scaling and traffic

| Question | Answer |
|---|---|
| First step when one server is overloaded? | Separate DB from app, then add LB + stateless app servers |
| Read-heavy and DB is the bottleneck? | Cache (cache-aside, Redis) + read replicas + CDN for static content |
| Write-heavy and DB is the bottleneck? | Batch/buffer writes, queue them, use write-optimised store (LSM), then shard |
| Traffic spike from flash sale? | Queue/waiting room, autoscaling, load shedding, pre-warmed caches |
| Single server holds user sessions? | Move sessions to Redis or tokens; make app stateless |

## Data

| Question | Answer |
|---|---|
| SQL or NoSQL? | SQL for transactions/relations; wide-column/KV for huge, simple key access at high write rates |
| How to pick a shard key? | High cardinality, even load, keeps co-queried data together |
| Adding nodes without moving all data? | Consistent hashing with virtual nodes, or many logical shards |
| User doesn't see their own update? | Replication lag; read-your-writes via leader reads for recent writers |
| Need unique, sortable 64-bit IDs? | Snowflake (time + machine + sequence) |
| Big files? | Object storage via presigned URLs, metadata in DB, CDN for delivery |
| Full-text search? | Elasticsearch fed by CDC; DB stays source of truth |
| Expensive joins on every read? | Denormalise / precompute, keep in sync via events |

## Consistency

| Question | Answer |
|---|---|
| CAP in one line? | During a partition choose consistency or availability |
| Strong consistency needed for? | Money, inventory/seats, unique usernames, locks |
| Eventual is fine for? | Likes, views, feeds, presence, recommendations |
| Quorum rule? | R + W > N |
| Atomic DB write + event publish? | Transactional outbox (+ CDC relay) |
| Multi-service workflow? | Saga with compensations; orchestration for complex flows |
| Only one worker should do X? | Leader election via etcd/ZooKeeper; fencing tokens; or idempotent CAS |

## Async and messaging

| Question | Answer |
|---|---|
| Slow task in request path? | Queue + workers, return 202 + job ID |
| Same event to many consumers? | Pub/sub (Kafka topic, multiple consumer groups) |
| Ordering per entity? | Partition by entity key; ordering holds within a partition |
| Duplicates? | At-least-once + idempotent consumers (dedupe table / idempotency keys) |
| Poison messages? | Retry with backoff, then DLQ + alert |
| Consumers falling behind? | Monitor lag, scale consumers up to partition count, backpressure |

## Reliability

| Question | Answer |
|---|---|
| Dependency is slow? | Timeouts, circuit breaker, fallback, bulkhead |
| Retry safely? | Idempotent ops, exponential backoff + jitter, retry budget, one layer only |
| Overload? | Load shedding by priority, rate limiting, autoscaling |
| Cache expired and DB swamped? | Stampede protection: single flight, stale-while-revalidate, TTL jitter |
| Hot key? | Local cache, key replication/salting |
| What to monitor? | RED metrics, SLO burn rate alerts, queue lag, cache hit ratio, traces |

## Specialised

| Question | Answer |
|---|---|
| Nearby search? | Geohash + neighbours (or quadtree / S2 / H3) |
| Real-time push? | WebSockets (bi-directional) or SSE (server to client) + connection registry |
| Is X in a huge set? | Bloom filter (false positives only) |
| Unique count at scale? | HyperLogLog (~0.8% error, 12 KB in Redis) |
| Top-K / trending? | Count-min sketch + heap, or windowed stream aggregation (Flink) |
| Rate limiting? | Token bucket in Redis with Lua for atomicity |
| Real-time analytics vs reports? | Stream (Flink/Kafka Streams) vs batch (Spark) |

## Numbers to remember

| Item | Value |
|---|---|
| Seconds/day | ~10^5 |
| 1M/day | ~12/s |
| Memory ref / SSD random read / DC round trip / cross-continent | 100 ns / 100 us / 0.5 ms / 150 ms |
| 99.9% / 99.99% yearly downtime | 8.8 h / 53 min |
| Redis node | 100K+ ops/s |
| Snowflake per node | 4,096 IDs/ms |
| Base62, 7 chars | ~3.5 trillion combinations |

## A checklist before finishing any design

1. Every functional requirement is served by a path in the diagram.
2. No single point of failure (LB pair, replicas, multi-AZ).
3. Hot paths are cached; write paths are durable.
4. Data store choice justified by access pattern.
5. Hot keys/hot shards addressed.
6. Async where the user doesn't need to wait.
7. Idempotency for retries.
8. Monitoring and the first thing that breaks at 10x.

> [!PITFALL]
> Reciting the toolkit without numbers. "Add a cache" is weak; "the hot set is ~20 GB, so one Redis primary with a replica serves 50K reads/s at a 95% hit rate, leaving 2.5K/s for the DB" shows you know why it works.

> [!INTERVIEW]
> Use this checklist in the last five minutes: walk one read and one write through your diagram, name the single points of failure and how you removed them, then volunteer "what breaks first at 10x" before the interviewer asks.

> [!DEEP] Three formulas that settle most capacity arguments
> **Availability composes.** Components in series (all needed) multiply: three services at 99.9% each give \( 0.999^3 \approx 99.7\% \), about 26 hours of downtime a year instead of 8.8. Redundant copies in parallel (any one suffices) fail only together: two independent 99% replicas give \( 1 - 0.01^2 = 99.99\% \). Real failures are correlated (same AZ, same bad deploy), so the parallel figure is an upper bound.
>
> **Little's law**, \( L = \lambda W \): concurrency equals throughput times latency. 2,000 req/s at 150 ms each means about 300 requests in flight; with 50 concurrent requests per instance you need at least 6 instances, more for headroom. If latency doubles in an incident, required concurrency doubles too, which is how slow dependencies exhaust thread pools.
>
> **Tail at scale**: if one backend call exceeds its p99 with probability 0.01, a request that fans out to \( n \) backends is slow with probability \( 1 - 0.99^{n} \): 63% for \( n = 100 \). Fan-out turns rare tail latency into the common case, which is why hedged requests, tighter per-call timeouts, and reducing fan-out matter at scale.

> [!REMEMBER]
> - Reads: cache, replicas, CDN, denormalise. Writes: queue, batch, LSM, shard.
> - Strong consistency for money, inventory, uniqueness and locks; eventual for likes, feeds and presence.
> - Every retry needs idempotency, backoff with jitter, and a budget; every call needs a timeout.

### Check yourself
- Your read-heavy service's DB is at 90% CPU. What three things do you add? :: A cache (cache-aside Redis), read replicas, and a CDN for static/media content.
- How do you guarantee per-user event ordering in Kafka? :: Use user_id as the partition key.
- How do you make a payment API safe to retry? :: Idempotency keys stored with the result, returning the stored result on repeat.
- How many combinations do 7 base62 characters give? :: 62^7, about 3.5 trillion.
- What is the first check for single points of failure? :: Redundant LBs, replicated databases with failover, and multiple instances across availability zones.

### Flashcards
- Read-heavy bottleneck toolkit :: Cache, read replicas, CDN, denormalisation.
- Write-heavy bottleneck toolkit :: Queue/buffer, batch, LSM store, sharding.
- Strong consistency candidates :: Money, inventory/seat counts, unique names, locks.
- Eventual consistency candidates :: Likes, views, feeds, presence, recommendations.
- Slow task in request path :: Queue + worker, return 202 with job ID.
- Safe retries recipe :: Idempotency + exponential backoff with jitter + retry budget.
- Base62 7-char space :: About 3.5 trillion IDs.
