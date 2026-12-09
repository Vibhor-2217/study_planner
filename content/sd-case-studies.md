# Case study: URL shortener (TinyURL / bit.ly)
<!-- mins: 14 | tags: case-study, url-shortener, hashing, caching -->

> [!TLDR]
> A URL shortener is a giant read-heavy key-value lookup: `code -> long_url`. Writes lease blocks of IDs from a counter, scramble them, and base62-encode them into 7-character codes (no collisions, no per-write coordination). Redirects go through a Redis cache in front of a horizontally sharded key-value store, and click analytics flow asynchronously through Kafka so they never slow a redirect.

> [!DEF] URL shortener
> A web service that maps a long URL to a short code and, when someone visits the short link, answers with an HTTP redirect to the original long URL.
> *Example:* bit.ly/3xYz12a redirecting to a 200-character product page URL.

> [!DEF] Base62 encoding
> A way to write an integer using 62 symbols (a-z, A-Z, 0-9) instead of 10 digits, so a large number becomes a short, URL-safe string.
> *Example:* 125 = 2 x 62 + 1, so its base62 digits are (2, 1), two characters; seven base62 characters can represent about 3.5 trillion values.

> [!DEF] HTTP redirect (301 / 302)
> A server response whose status code tells the browser "the thing you asked for is at another address", given in the Location header; the browser then requests that address. 301 means permanent (browsers may cache it), 302 means temporary (browsers ask again each time).

> [!DEF] Range-based ID allocation
> A scheme for unique IDs where each server leases a whole block of counter values (say 1 million) from a coordinator, then hands them out locally, one by one, without asking anyone again until the block runs out.

A classic warm-up. The system is simple, so the interviewer looks for crisp estimates, a good key generation scheme, and a read-optimised path.

## Requirements

- **Functional:** shorten a long URL to a short one (e.g. sho.rt/aZ3kP9q); visiting the short URL redirects to the long URL; optional custom aliases, expiry time, basic click analytics.
- **Out of scope:** user accounts management UI, link previews.
- **Fast, available reads:** redirects p99 under about 50 ms server-side, very high availability.
- **Unique, non-enumerable codes:** never collide; ideally not guessable in sequence.
- **Durable:** a created link should work for years.
- **Read-heavy:** roughly 100:1 reads to writes.

## Estimates

- Writes: 100M new URLs/day, about 1,200/s average, about 3K/s peak.
- Reads: 100:1, so 10B redirects/day, about 120K/s average, about 300K/s peak.
- Storage: each record about 500 bytes (long URL up to 2 KB but average smaller, code, timestamps, owner). 100M/day x 365 x 10 years = 365B records x 500 B = about 180 TB over 10 years.
- Code length: base62 (a-z, A-Z, 0-9). 62^6 = 56.8 billion, 62^7 = 3.5 trillion. We need 365B over 10 years, so 7 characters.
- Cache: 20% of daily-read URLs are hot. If 1B distinct URLs read per day, 20% x 1B x 500 B = 100 GB, a small Redis cluster.

```diagram
{"type":"matrix","title":"Back-of-envelope numbers","rows":["Writes","Reads","Storage (10 y)","Code length","Hot cache"],"cols":["Value","How"],
 "values":[["1.2K/s avg, 3K/s peak","100M/day ÷ 86,400"],["120K/s avg, 300K/s peak","100 × writes"],["≈ 180 TB","365B rows × 500 B"],["7 chars base62","62^7 ≈ 3.5T > 365B"],["≈ 100 GB","20% × 1B × 500 B"]],
 "hl":[[1,0]],"caption":"Reads outnumber writes 100 to 1, so the cache, not the database, carries the system."}
```

Conclusion: reads dominate; caching is the main lever. Storage is large but simple key-value.

## API

```text
POST /v1/urls  {long_url, custom_alias?, expires_at?}   -> 201 {short_url, code}
GET  /{code}                                             -> 301/302 Location: long_url
GET  /v1/urls/{code}/stats                               -> {clicks, by_day[]}
DELETE /v1/urls/{code}                                   -> 204
```

## Data model

```text
 urls:  code (PK, 7 chars) | long_url | user_id | created_at | expires_at
```

Access pattern is pure key lookup by code: a key-value store like DynamoDB or Cassandra fits perfectly and scales horizontally. A sharded Postgres/MySQL keyed by code also works. Optional secondary index on long_url if you want the same long URL to return the same code (dedup), at extra cost.

Clicks go to a separate analytics pipeline, not the urls table.

## High-level design

```diagram
{"type":"flow","title":"URL shortener: write path and read path","gap":[170,104],"nodes":[
 {"id":"c","label":"Client","kind":"actor","col":0,"row":0},
 {"id":"w","label":"Write API","sub":"stateless","col":0,"row":1},
 {"id":"k","label":"Range allocator","sub":"ZooKeeper / DB","col":0,"row":2.2},
 {"id":"a","label":"ClickHouse","sub":"analytics","kind":"store","col":1,"row":0},
 {"id":"q","label":"Kafka","sub":"clicks","kind":"queue","col":1,"row":1},
 {"id":"db","label":"URL store","sub":"KV by code","kind":"store","col":1,"row":2.2},
 {"id":"b","label":"Browser","kind":"actor","col":2,"row":0},
 {"id":"r","label":"Redirect svc","sub":"stateless","col":2,"row":1,"hl":true},
 {"id":"rc","label":"Redis","sub":"code → URL","kind":"cache","col":2,"row":2.2}],
 "edges":[{"from":"c","to":"w","label":"POST"},{"from":"w","to":"k","label":"lease range"},
 {"from":"w","to":"db","label":"put"},
 {"from":"b","to":"r","label":"GET /code"},{"from":"r","to":"rc","label":"1. get"},
 {"from":"r","to":"db","label":"2. miss"},{"from":"r","to":"q","style":"dashed"},
 {"from":"q","to":"a","label":"stream","style":"dashed"}],
 "groups":[{"label":"Write path","nodes":["c","w","k"]},{"label":"Read path","nodes":["b","r","rc"]}],
 "caption":"The redirect service is the hot path: 300K/s peak, answered mostly from Redis; click events leave asynchronously (dashed)."}
```

Read path: redirect service checks Redis for code; on a miss reads the store and fills the cache; responds with a redirect; asynchronously emits a click event.

```diagram
{"type":"sequence","title":"Shorten, then redirect","actors":["Client","Service","Redis","DB"],"gap":112,"reveal":true,"messages":[
 {"from":"Client","to":"Service","label":"POST /v1/urls","why":"The client sends the long URL (and optionally a custom alias or expiry)."},
 {"from":"Service","to":"Service","label":"next id from range","why":"The server takes the next integer from its leased block: no network call, no lock."},
 {"note":"code = base62(scramble(id))","over":["Service"],"why":"A reversible scramble makes consecutive IDs look random, then base62 turns it into 7 characters."},
 {"from":"Service","to":"DB","label":"put if absent","why":"Conditional put; it can only fail for a custom alias that is already taken."},
 {"from":"Service","to":"Client","label":"201 sho.rt/aZ3kP9q","why":"The write is done. Total cost: one DB write."},
 {"divider":"later: someone clicks"},
 {"from":"Client","to":"Service","label":"GET /aZ3kP9q","why":"Redirect traffic is 100x the write traffic."},
 {"from":"Service","to":"Redis","label":"GET code","why":"Popularity is skewed, so most lookups hit the cache."},
 {"from":"Redis","to":"Service","label":"miss","style":"dashed","why":"On a miss (a cold link) we fall back to the store."},
 {"from":"Service","to":"DB","label":"get code","why":"A single-key read on the shard that owns the code."},
 {"from":"Service","to":"Redis","label":"SET code, TTL","why":"Cache-aside fill so the next click is a hit."},
 {"from":"Service","to":"Client","label":"302 Location: long_url","hl":true,"why":"302 means the browser comes back every time, so we can count clicks and expire links."},
 {"note":"async: click event to Kafka","over":["Service"],"why":"Analytics never block the redirect."}]}
```

## Key decisions

> [!KEY] Codes from leased ID ranges, not hashes
> **Choice:** each write server leases a block of counter values and encodes them locally. **Why:** zero collisions and zero coordination per write. **Cost:** a crashed server wastes the rest of its block (harmless with 3.5T codes), and IDs need scrambling to avoid enumeration.

> [!KEY] Key-value store sharded by code
> **Choice:** DynamoDB/Cassandra (or sharded MySQL) with `code` as the partition key. **Why:** the only access pattern is a point lookup, which scales linearly with shards. **Cost:** no cheap secondary queries (e.g. "all links by user" needs its own index).

> [!KEY] Cache-aside Redis in front of the store
> **Choice:** check Redis first, fill on miss, LRU eviction. **Why:** 300K/s peak reads with heavy skew means a ~100 GB cache absorbs most traffic. **Cost:** stale entries after delete/expiry unless you invalidate or use short TTLs.

> [!KEY] 302 by default, analytics async
> **Choice:** 302 redirects plus click events to Kafka. **Why:** every click is observable and links can be revoked. **Cost:** more load than 301, which browsers would cache.

## Deep dives

### 1. Generating short codes

| Option | How | Pros | Cons |
|---|---|---|---|
| Hash + truncate | base62(MD5(long_url))[:7] | Stateless, same URL gives same code | Collisions: must check DB and re-hash with salt; extra read per write |
| Counter + base62 | Global counter, encode integer | No collisions, compact | Central counter is a bottleneck/SPOF; sequential codes are guessable |
| Range allocation | Each server leases a block of 1M IDs from a coordinator (ZooKeeper/DB), encodes locally | No per-write coordination, no collisions | Lost ranges on crash (fine); still sequential within a range |
| Pre-generated key service (KGS) | Offline generate random unique codes into a table; servers fetch batches | Random-looking, no collision checks at write time | Extra service and storage; must mark keys used atomically |

> [!DEF] Format-preserving encryption (FPE)
> Encryption whose output has the same format and range as its input, so it acts as a secret, reversible shuffle of a fixed set of values; often built from a Feistel network (a few rounds of "split in two, mix one half with a keyed function of the other, swap").
> *Example:* encrypting ID 1 gives another number below \( 62^7 \), which base62-encodes to a random-looking code such as aZ3kP9q; decrypting gives back 1.

Choice: range allocation with a bijective scramble. Each write server leases a range of counter values; before base62-encoding, apply a reversible permutation of the space \( [0, 62^7) \) so consecutive IDs produce non-sequential codes. Two simple options: multiply by a constant \( a \) that is coprime to \( 62^7 \) (odd and not divisible by 31, otherwise two IDs map to the same code) modulo \( 62^7 \), or better, a small keyed Feistel network (format-preserving encryption), which is much harder to reverse-engineer. No collisions, no DB check, not trivially enumerable. Custom aliases are inserted with a conditional put (fail if exists).

```diagram
{"type":"array","title":"Range allocation over time","rows":[{"label":"blocks","cells":["0-1M","1M-2M","2M-3M","3M-4M","4M-5M"],"indices":false}],
 "steps":[
  {"rows":[{"label":"blocks","cells":["0-1M","1M-2M","2M-3M","3M-4M","4M-5M"],"indices":false,"hl":[0]}],"pointers":[{"at":0,"label":"S1"}],"note":"S1 leases [0, 1M): one coordinator write, then a million local allocations."},
  {"rows":[{"label":"blocks","cells":["0-1M","1M-2M","2M-3M","3M-4M","4M-5M"],"indices":false,"hl":[0,1]}],"pointers":[{"at":0,"label":"S1"},{"at":1,"label":"S2"}],"note":"S2 leases [1M, 2M). The two servers never talk to each other, yet can never collide."},
  {"rows":[{"label":"blocks","cells":["0-1M","1M-2M","2M-3M","3M-4M","4M-5M"],"indices":false,"hl":[0],"bad":[1]}],"pointers":[{"at":0,"label":"S1"},{"at":1,"label":"S2 dies"}],"note":"S2 crashes halfway. The unused half of its block is simply skipped: we lose IDs, never correctness."},
  {"rows":[{"label":"blocks","cells":["0-1M","1M-2M","2M-3M","3M-4M","4M-5M"],"indices":false,"ok":[0],"hl":[2,3],"bad":[1]}],"pointers":[{"at":2,"label":"S1"},{"at":3,"label":"S3"}],"note":"S1 exhausts its block and leases the next free one; a new server S3 takes another. The coordinator is touched once per million writes."}]}
```

### 2. 301 vs 302 redirect

- 301 (permanent): browsers cache the redirect; later clicks never reach us. Lower load, but we lose click analytics and can't change/expire the link reliably.
- 302 (temporary) or 307: every click hits our service; accurate analytics, link can be disabled.

Choice: 302 if analytics or expiry matter (bit.ly-style); 301 if only cost matters. Say the trade-off explicitly.

### 3. Scaling reads

> [!DEF] Bloom filter
> A compact probabilistic set that answers "definitely not present" or "probably present" using a bit array and several hash functions; it can give false positives but never false negatives.

- Redis cache-aside with LRU; 300K/s peak spread over a cluster (each node 100K+ ops/s).
- Hit ratio is high because popularity is skewed (a few links get most clicks).
- Viral link = hot key: add a short-lived in-process cache on redirect servers.
- Cache negative lookups (non-existent codes) briefly to blunt enumeration and penetration; optionally a Bloom filter of valid codes.
- Multi-region: replicate the store globally (DynamoDB global tables / Cassandra multi-DC); redirects served from the nearest region.

### 4. Analytics without slowing redirects

Emit click events (code, timestamp, referrer, country, user agent) to Kafka asynchronously. A stream job aggregates counts per code per minute into an OLAP store (ClickHouse, Druid). Redirect latency is unaffected even if analytics is down.

## Pitfalls

> [!PITFALL] Hash-and-truncate without a collision plan
> Truncating MD5 to 7 characters means collisions are a certainty at billions of rows (birthday bound: about 40% chance already at \( \sqrt{62^7} \approx 1.9 \)M random codes). If you propose hashing, you must say "check, then re-hash with a salt".

> [!PITFALL] Picking 301 without mentioning analytics
> A 301 is cached by browsers, so repeat clicks never reach you. Saying "301 because it is permanent" without the analytics and revocation trade-off is a classic miss.

> [!PITFALL] Putting analytics writes on the redirect path
> Incrementing a counter row in the URL table on every click turns a read-only hot path into a hot-key write storm. Emit an event and aggregate elsewhere.

> [!DEEP] How real shorteners do it
> - **Bitly** has served `301 Moved Permanently` with a short `Cache-Control: private, max-age=90` header. That gets the SEO meaning of "permanent" while still forcing browsers back after 90 seconds, so clicks remain countable: a neat third option beyond "301 vs 302".
> - **Twitter's t.co** wraps every link in a tweet so it can check URLs against malware lists at click time and measure engagement; this is why abuse scanning belongs on both the create and the redirect path.
> - **Format-preserving encryption:** a 3-4 round Feistel network over the 41-42 bits needed for \( 62^7 \) (with cycle-walking to stay inside the range) gives a keyed bijection. Libraries like Hashids/Sqids do a lighter version of the same idea for public IDs.
> - **Birthday maths:** with \( N \) possible codes and \( k \) issued random codes, the collision probability is about \( 1 - e^{-k^2/2N} \). For \( N = 62^7 \) it passes 50% near \( k \approx 1.2\sqrt{N} \approx 2.2 \)M, which is why random codes need an existence check and counters do not.
> - **Multi-region writes:** give each region a disjoint ID range (or a region prefix bit) so regions never need to coordinate on creation.

## Bottlenecks & follow-ups

- "What if the key generator coordinator dies?" Servers hold leased ranges; coordinator (ZooKeeper/DB with replicas) only needed when a range is exhausted.
- "Expired links?" Store expires_at; check on read; lazy delete plus a background cleanup job; TTL feature in DynamoDB/Cassandra.
- "Abuse (phishing/malware links)?" Scan long URLs against safe-browsing lists on creation and asynchronously; rate limit creation per user/IP.
- "Same long URL twice?" Either return a new code (simpler) or look up an index on hash(long_url) (dedup at the cost of an extra index).
- "Hot partition in the store?" Codes are scrambled, so writes spread evenly; reads absorbed by cache.

> [!INTERVIEW] Likely follow-ups
> - "Make codes 6 characters." 62^6 = 57B covers about 1.5 years at 100M/day; discuss recycling expired codes or a longer alphabet.
> - "Design the analytics dashboard." Kafka to a stream aggregator (Flink) to ClickHouse, keyed by (code, minute); approximate uniques with HyperLogLog.
> - "One link gets 1M clicks/s." In-process cache on every redirect server plus CDN-level redirect caching with a short TTL.

> [!REMEMBER]
> - Shortener = read-heavy KV lookup; 100:1 reads to writes means cache first, then a sharded KV store.
> - Leased ID ranges + reversible scramble + base62 gives unique, non-sequential 7-character codes with no per-write coordination.
> - 302 (or 301 with a short max-age) keeps clicks observable; analytics go async via Kafka.

### Check yourself
- Why 7 base62 characters for 365B URLs? :: 62^6 is about 57 billion (too few); 62^7 is about 3.5 trillion (enough headroom).
- What is the trade-off between 301 and 302? :: 301 is cached by browsers (less load, no analytics, hard to change); 302 hits the server each time (analytics, revocable).
- Why is hash-and-truncate code generation awkward? :: Truncated hashes collide, so every write needs a DB existence check and retry with a salt.
- How do you prevent sequential, guessable codes with a counter? :: Apply a reversible permutation/scramble to the integer before base62 encoding (or use a pre-generated random key pool).
- Why keep click analytics off the redirect path? :: To keep redirects fast and available; analytics is processed asynchronously via Kafka.
- Why must a multiplicative scramble use a constant coprime to 62^7? :: Otherwise the map is not a bijection and two IDs can produce the same code.

### Flashcards
- URL shortener read:write ratio assumption :: About 100:1, so caching dominates the design.
- Base62 alphabet :: a-z, A-Z, 0-9 (62 characters).
- Range-based ID allocation :: Servers lease blocks of counter values, then generate locally without coordination.
- Key generation service (KGS) :: Pre-generates unique random codes and hands them out in batches.
- 302 redirect benefit :: Every click reaches the service, enabling analytics and expiry.
- URL store access pattern :: Pure key lookup by code: key-value store sharded by code.
- Birthday bound for random 7-char base62 codes :: About 50% collision chance after roughly 2 million codes, so random codes need an existence check.

# Case study: distributed rate limiter
<!-- mins: 14 | tags: case-study, rate-limiting, redis -->

> [!TLDR]
> A distributed rate limiter is middleware in the API gateway that, for every request, atomically runs a token bucket for `(rule, client)` stored in a sharded Redis cluster (one Lua script = refill + check + decrement). Rules live in a config store pushed to gateways; denied requests get 429 with Retry-After. The design hinges on atomicity across hundreds of gateways, sub-2 ms overhead, and a deliberate fail-open vs fail-closed choice when Redis is unavailable.

> [!DEF] Rate limiter
> A component that counts requests per client (API key, user or IP) and rejects those beyond an allowed rate, usually with HTTP status 429 Too Many Requests, to protect a service from overload and abuse.
> *Example:* "at most 100 searches per minute per user".

> [!DEF] Token bucket
> A rate-limiting algorithm: each client has a bucket holding up to C tokens that refills at a steady rate r; a request spends one token and is rejected if the bucket is empty. It allows short bursts of up to C requests while capping the long-run rate at r.

> [!DEF] API gateway
> A server that sits in front of all backend services as the single entry point for client requests, handling shared concerns such as authentication, routing and rate limiting before forwarding each request.

> [!DEF] Fail open vs fail closed
> The two choices for what a safety check does when it cannot run (for example, its datastore is down): fail open lets requests through, keeping the service available; fail closed rejects them, keeping protection strict.

## Requirements

- **Functional:** limit requests per client identity (API key, user ID, or IP) per rule, e.g. 100 req/min per user on /search, 10 req/s per API key overall.
- **Functional:** return 429 with Retry-After and rate-limit headers when exceeded; rules configurable without redeploying (per endpoint, per tier).
- **Low overhead:** under about 1-2 ms added per request.
- **Highly available:** limiter failure must not take down the API (decide fail-open vs fail-closed).
- **Accurate enough:** small over-admission is acceptable; large is not.
- **Scale:** 1M requests/s across 500 API gateway instances; 50M distinct client keys.

## Estimates

- 1M checks/s, each a Redis operation (or script). A Redis node handles roughly 100K simple ops/s; Lua scripts are heavier, say 50K/s. So about 20-40 Redis primaries, plus replicas.
- Memory: token bucket = 2 numbers + key, about 100 bytes per key per rule. 50M keys x 2 rules x 100 B = 10 GB. Small.
- Network: 1M/s x ~200 bytes = 200 MB/s to the Redis cluster; fine within a datacenter.

```diagram
{"type":"matrix","title":"Rate limiter sizing","rows":["Checks","Redis primaries","Memory","Network","Added latency"],"cols":["Value","How"],
 "values":[["1M/s","every request is checked"],["20-40 + replicas","1M ÷ 25-50K scripts/s"],["≈ 10 GB","50M × 2 rules × 100 B"],["≈ 200 MB/s","1M/s × 200 B"],["≤ 1-2 ms","one in-DC round trip"]],
 "hl":[[1,0]],"caption":"Memory is trivial; throughput (scripts per second per shard) decides the cluster size."}
```

## API

Internal interface used by the gateway middleware:

```text
check(rule_id, client_key, cost=1) -> {allowed: bool, remaining, reset_at, retry_after_ms}

Response headers to clients:
  X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset, Retry-After (on 429)

Admin:
  PUT /v1/rules/{rule_id} {match: {path, method, tier}, algorithm: "token_bucket",
                           capacity: 100, refill_per_sec: 1.67, key_by: "user_id"}
```

## Data model

```text
 Rules (config store, e.g. Postgres/etcd, cached in gateways, pushed on change):
   rule_id | match criteria | algorithm | capacity | refill_rate | key_by | fail_mode

 Counters (Redis, sharded by key):
   rl:{rule_id}:{client_key} -> hash {tokens, ts}   TTL = time to refill fully
```

## High-level design

```diagram
{"type":"flow","title":"Rate limiting in the gateway","gap":[170,104],"nodes":[
 {"id":"c","label":"Client","kind":"actor","col":1,"row":0},
 {"id":"cfg","label":"Rules store","sub":"etcd / Postgres","kind":"store","col":2,"row":0},
 {"id":"g","label":"API gateway","sub":"limiter middleware","col":1,"row":1.25,"hl":true},
 {"id":"s","label":"Services","col":0,"row":2.45},
 {"id":"r","label":"Redis Cluster","sub":"Lua token bucket","kind":"cache","col":1,"row":2.45},
 {"id":"d","label":"429 + Retry-After","kind":"note","col":2,"row":2.45}],
 "edges":[{"from":"c","to":"g","label":"request"},{"from":"cfg","to":"g","label":"push rules","style":"dashed"},
 {"from":"g","to":"r","label":"EVALSHA"},{"from":"g","to":"s","label":"allowed"},{"from":"g","to":"d","label":"denied"}],
 "groups":[{"label":"Hot path","nodes":["g","r"]}],
 "caption":"The check is one in-datacenter round trip to the Redis shard that owns the key; rules are cached in every gateway."}
```

The limiter runs as middleware inside the gateway (no extra network hop to a separate service), calling Redis directly. A separate rate-limit service (like Envoy's global rate limit service) is an alternative when many proxies in different languages need it.

```diagram
{"type":"sequence","title":"Allowed, then throttled","actors":["Client","Gateway","Redis"],"gap":170,"reveal":true,"messages":[
 {"from":"Client","to":"Gateway","label":"GET /search","why":"The gateway derives the key: rule 'search' + user_id."},
 {"from":"Gateway","to":"Redis","label":"EVALSHA bucket(key, now, cost=1)","why":"One script call; Redis runs it atomically, so 500 gateways cannot race."},
 {"from":"Redis","to":"Redis","label":"refill, check, decrement","why":"tokens = min(cap, tokens + elapsed × rate); allow if tokens ≥ cost."},
 {"from":"Redis","to":"Gateway","label":"allowed, remaining=41","style":"dashed","why":"Returns the decision plus data for the response headers."},
 {"from":"Gateway","to":"Client","label":"200 + X-RateLimit-*","why":"Clients see their remaining budget on every response."},
 {"divider":"a burst empties the bucket"},
 {"from":"Client","to":"Gateway","label":"GET /search","why":"Same key, bucket now empty."},
 {"from":"Gateway","to":"Redis","label":"EVALSHA bucket(...)","why":"Same atomic script."},
 {"from":"Redis","to":"Gateway","label":"denied, retry 600 ms","style":"dashed","why":"Retry time = (cost - tokens) / rate."},
 {"from":"Gateway","to":"Gateway","label":"cache deny until T","why":"Further requests from this key are rejected locally without touching Redis."},
 {"from":"Gateway","to":"Client","label":"429 Retry-After: 1","hl":true,"why":"Retry-After is in whole seconds, so round up."}]}
```

## Key decisions

> [!DEF] Sliding window counter
> A rate-limiting algorithm that keeps a count for the current and the previous fixed time window and estimates the rate over the last full window as current count + previous count x (fraction of the previous window still inside the sliding window).
> *Example:* 15 s into a minute, with 40 requests last minute and 10 so far, the estimate is 10 + 40 x 0.75 = 40.

> [!KEY] Token bucket
> **Choice:** token bucket per (rule, client). **Why:** two numbers per key, allows controlled bursts, maps cleanly to tiers. **Cost:** bursts up to capacity are allowed by design; if you need smooth per-window counts, use a sliding window counter.

> [!KEY] Atomic Lua script in Redis
> **Choice:** refill + check + decrement in one script on the shard that owns the key. **Why:** removes read-modify-write races across 500 gateways with no distributed locks. **Cost:** scripts are slower than plain commands (fewer ops/s per shard) and block the shard while running, so keep them tiny.

> [!KEY] Limiter inside the gateway
> **Choice:** middleware in the gateway calling Redis directly. **Why:** no extra network hop; uniform enforcement for every service. **Cost:** every gateway language/runtime needs the client logic; a separate rate-limit service (Envoy-style) trades one hop for reuse.

> [!KEY] Fail open by default, closed for sensitive endpoints
> **Choice:** on Redis timeout (about 5 ms), allow with a coarse local limit; deny for login/OTP/payments. **Why:** a limiter outage must not become an API outage. **Cost:** during an outage, abusers get more traffic through on general endpoints.

## Deep dives

### 1. Algorithm choice

Token bucket: two values per key, allows controlled bursts, easy to express tiers ("100/min with burst 20"). Sliding window counter is an alternative when you want smooth per-window limits with two counters. Fixed window is too bursty at boundaries; sliding log too memory-hungry at 50M keys. Choice: token bucket.

```diagram
{"type":"array","title":"Token bucket: capacity 5, refill 1 token/s","rows":[{"label":"bucket","cells":["T","T","T","T","T"],"indices":false}],
 "steps":[
  {"rows":[{"label":"bucket","cells":["T","T","T","T","T"],"indices":false,"ok":[0,1,2,3,4]}],"note":"t = 0 s: a new key starts full with 5 tokens."},
  {"rows":[{"label":"bucket","cells":["T","T","·","·","·"],"indices":false,"ok":[0,1],"dim":[2,3,4]}],"note":"t = 0 s: a burst of 3 requests is allowed instantly; 2 tokens remain. Bursts are a feature."},
  {"rows":[{"label":"bucket","cells":["T","T","T","T","·"],"indices":false,"ok":[0,1,2,3],"dim":[4]}],"note":"t = 2 s: lazy refill on the next request adds elapsed × rate = 2 tokens. No timer runs per key."},
  {"rows":[{"label":"bucket","cells":["·","·","·","·","X"],"indices":false,"dim":[0,1,2,3],"bad":[4]}],"note":"t = 2 s: 5 requests arrive. 4 are allowed, the 5th gets 429 with Retry-After = (1 - 0) / 1 = 1 s."},
  {"rows":[{"label":"bucket","cells":["T","T","T","T","T"],"indices":false,"ok":[0,1,2,3,4]}],"note":"Idle for 5 s, the bucket is full again, which is exactly when the key's TTL lets it expire from Redis."}]}
```

```lua
-- KEYS[1] = rl:{rule}:{client}   ARGV = capacity, refill_per_sec, now_ms, cost
local cap, rate = tonumber(ARGV[1]), tonumber(ARGV[2])
local now, cost = tonumber(ARGV[3]), tonumber(ARGV[4])
local s = redis.call('HMGET', KEYS[1], 'tokens', 'ts')
local tokens = tonumber(s[1]) or cap          -- unseen key starts full
local ts = tonumber(s[2]) or now
tokens = math.min(cap, tokens + math.max(0, now - ts) / 1000 * rate)  -- lazy refill; ignore clock going backwards
local allowed = tokens >= cost
if allowed then tokens = tokens - cost end
redis.call('HSET', KEYS[1], 'tokens', tokens, 'ts', now)
redis.call('PEXPIRE', KEYS[1], math.ceil(cap / rate * 1000))  -- a full bucket needs no state
local retry_ms = allowed and 0 or math.ceil((cost - tokens) / rate * 1000)
return {allowed and 1 or 0, math.floor(tokens), retry_ms}
```

### 2. Atomicity across 500 gateway instances

Concurrent requests for the same key from different gateways race on read-modify-write. Run the token bucket logic as a Lua script in Redis: Redis executes scripts atomically, so refill + check + decrement is one step. All of a key's state lives on one Redis shard (one key), so no cross-shard coordination is needed. Use Redis server time (or pass the gateway's time and tolerate small skew).

### 3. Latency and scale optimisations

- Pipelining/batching: a gateway can batch checks for multiple requests to the same shard.
- Local pre-check: for very high-traffic keys, keep a local token bucket per gateway that holds a small allotment leased from Redis (e.g. take 50 tokens at a time). Reduces Redis calls by about 50x, at the cost of slight over/under-admission across gateways.
- Hot keys (one abusive client sending 100K req/s): once denied, cache the "denied until T" decision locally in the gateway so further requests don't hit Redis.

### 4. Failure handling

If Redis is unreachable or slow (beyond a 5 ms timeout):

- Fail open (allow) for general traffic: an outage of the limiter shouldn't become an API outage. Fallback to a coarse local limiter per gateway (limit / number of gateways) to retain some protection.
- Fail closed for sensitive endpoints (login, OTP send, payments) where abuse is costly.

Redis replicas with automatic failover; losing a few seconds of counters on failover is acceptable.

```diagram
{"type":"compare","title":"When Redis is down","cols":[
 {"title":"Fail open","points":["Allow, with a coarse per-gateway local limit","Limiter outage is invisible to users","Abusers briefly get through"],"verdict":"General APIs","hl":true},
 {"title":"Fail closed","points":["Deny (429/503) when the check cannot run","Limiter outage becomes an outage","No abuse window"],"verdict":"Login, OTP, payments"}]}
```

### 5. Multi-region

Strict global limits need cross-region coordination (adds 100+ ms). Usually: enforce per region with limit split by expected traffic share, or sync counters asynchronously between regions and accept temporary over-admission.

## Pitfalls

> [!PITFALL] GET then SET from the gateway
> Reading the counter, deciding in the gateway, then writing it back is a race: 500 gateways can all read "1 token left" and all allow. Make the whole step atomic (Lua script, or `INCR` + `EXPIRE` for fixed windows).

> [!PITFALL] Fixed windows without the boundary problem
> A 100/min fixed window allows 200 requests in two seconds around the minute boundary. If you choose it, say so and say why that is acceptable.

> [!PITFALL] Forgetting the failure mode
> "Redis is the limiter" without saying what happens when Redis times out is incomplete. Always state fail-open vs fail-closed, per endpoint class.

> [!DEEP] How Stripe, Cloudflare and GitHub do it
> - **Stripe** ("Scaling your API with rate limiters", 2017) runs four limiters: a request-rate token bucket per user, a concurrent-requests limiter (caps in-flight requests, great for slow expensive endpoints), a fleet-wide load shedder that reserves capacity for critical traffic, and a worker-utilisation shedder that drops low-priority traffic first. All backed by Redis.
> - **Cloudflare** ("How we built rate limiting capable of scaling to millions of domains", 2017) uses the sliding window counter: estimate = current window count + previous window count × overlap fraction. On 400M requests they measured only 0.003% of requests wrongly allowed or limited, using two counters per key.
> - **GCRA** (generic cell rate algorithm, from ATM networks) is a token bucket stored as a single timestamp, the "theoretical arrival time": allow if `now ≥ TAT - burst_tolerance`, then `TAT = max(TAT, now) + interval`. One number per key; used by the redis-cell module and many libraries.
> - **GitHub** (engineering blog, 2021) moved API rate limits to a sharded, replicated Redis setup with Lua scripts, and made the script return the reset time so all replicas agree on headers.
> - **Clock skew:** if gateways pass `now`, a gateway with a fast clock refills buckets early. Either use Redis `TIME` inside the script (safe with effect replication, the default since Redis 5) or clamp negative elapsed time as the script above does.

## Bottlenecks & follow-ups

- "Where should the limiter live: client, gateway, or service?" Gateway for uniform enforcement; services may add their own limits for expensive operations. Client-side limits can't be trusted.
- "How do clients know their limits?" Headers on every response; 429 with Retry-After.
- "How do you limit by cost, not count?" Pass cost (e.g. tokens for LLM calls, rows exported) and deduct that many tokens.
- "How do you change rules live?" Rules stored centrally, pushed to gateways via watch (etcd) or polled every few seconds.
- "Distributed denial of service?" Rate limiting alone isn't enough against large DDoS; combine with CDN/WAF at the edge.

> [!INTERVIEW] Likely follow-ups
> - "Limit concurrent requests, not rate." Use a counter incremented on start and decremented on finish, with a TTL-based lease per request so crashed requests do not leak slots (Stripe's concurrent limiter).
> - "Exact global limit across 3 regions." Either one home region per key (extra latency for remote users) or split the budget per region and rebalance periodically.
> - "Per-tenant fairness under overload." Load shedding by priority class, not just per-key limits.

> [!REMEMBER]
> - Token bucket in Redis via one atomic Lua script per (rule, client) key; TTL equals time to refill.
> - The limiter lives in the gateway; deny decisions can be cached locally; local leased allotments cut Redis load.
> - Decide failure behaviour explicitly: fail open for general traffic, fail closed for abuse-sensitive endpoints.

### Check yourself
- Why is a Lua script used for the token bucket in Redis? :: To make refill, check, and decrement one atomic operation across concurrent gateways.
- What does fail open mean and when do you choose it? :: Allow requests when the limiter store is down; for general APIs where availability matters more than strict limits.
- How do local leased allotments reduce Redis load? :: Each gateway takes a batch of tokens at once and serves requests locally until exhausted.
- Why do strict global multi-region limits hurt? :: Every check needs cross-region coordination, adding large latency.
- How do you implement cost-based limits? :: Deduct a variable number of tokens per request based on its cost.

### Flashcards
- Rate limiter placement :: Middleware in the API gateway calling a shared Redis cluster.
- Rate limit counter key :: rl:{rule_id}:{client_key} with TTL equal to full refill time.
- Hot abusive client optimisation :: Cache the deny decision locally until reset time.
- Fail closed endpoints :: Login, OTP/SMS sending, payments: abuse-sensitive operations.
- Rules distribution :: Central config store with watches or polling, cached in gateways.
- Rate limiter memory estimate :: About 100 bytes per key per rule; 50M keys is roughly 5-10 GB.
- GCRA :: Token bucket stored as one timestamp (theoretical arrival time) per key; allow if now is at least TAT minus burst tolerance.

# Case study: distributed key-value store / cache
<!-- mins: 16 | tags: case-study, key-value, dynamo, consistent-hashing -->

> [!TLDR]
> A Dynamo-style key-value store hashes keys onto a consistent-hashing ring of virtual nodes, stores each key on N = 3 replicas in different racks, and lets any node coordinate a request using tunable quorums (W = 2, R = 2). Each node is an LSM tree (commit log, memtable, SSTables). Availability comes from sloppy quorums and hinted handoff; convergence comes from read repair, Merkle-tree anti-entropy and gossip.

> [!DEF] Key-value store
> A database whose only data model is a map from a unique key to an opaque value, read and written by exact key (get, put, delete), with no joins or ad-hoc queries; this simplicity is what lets it scale across many machines.

> [!DEF] Consistent hashing
> A way to spread keys over servers by hashing both keys and servers onto the same circular number range (the ring) and giving each key to the next server clockwise, so adding or removing a server moves only about 1/N of the keys. Each server usually gets many ring positions, called virtual nodes, to even out the load.

> [!DEF] Quorum (N, R, W)
> A replication rule where each key is stored on N replicas, a write succeeds once W of them acknowledge, and a read waits for R replies. If R + W > N, every read set overlaps every write set in at least one replica.
> *Example:* N = 3, W = 2, R = 2 tolerates one replica being down for both reads and writes.

> [!DEF] Log-structured merge tree (LSM tree)
> A storage-engine design that turns all writes into sequential appends: writes go to a log and a sorted in-memory table (memtable), which is periodically flushed to immutable sorted files on disk (SSTables) that background compaction merges.

Design something like Amazon Dynamo, Cassandra, or a distributed cache. This case tests whether you can combine partitioning, replication, quorums, and storage engines into one coherent system.

## Requirements

- **Functional:** put(key, value), get(key), delete(key); values up to about 1 MB, keys up to a few hundred bytes; optional TTL per key.
- **Scale:** 100 TB of data, 1M ops/s (read:write about 1:1 to 10:1).
- **Latency:** p99 under 10 ms.
- **Availability:** always writable (AP); tolerate node and rack failures.
- **Tunable consistency** per request; **horizontal scalability:** add nodes without downtime.

## Estimates

- 100 TB x replication factor 3 = 300 TB. At about 4 TB usable per node, about 75 nodes for storage; plan 100 for headroom and compaction space.
- 1M ops/s / 100 nodes = 10K ops/s per node: comfortable for SSD-backed LSM stores.
- Average value 10 KB: at 1M ops/s, about 10 GB/s cluster-wide, so about 100 MB/s of client traffic per node. RF = 3 replication, repair and streaming multiply internal traffic several times, so 10 Gbps NICs suffice and 25 Gbps gives headroom for rebalancing.

```diagram
{"type":"matrix","title":"Cluster sizing","rows":["Logical data","Stored (RF=3)","Nodes","Ops per node","Network"],"cols":["Value","How"],
 "values":[["100 TB","requirement"],["300 TB","100 TB × 3"],["≈ 75, plan 100","300 TB ÷ 4 TB + headroom"],["10K ops/s","1M ÷ 100 nodes"],["≈ 10 GB/s","1M ops/s × 10 KB"]],
 "hl":[[2,0]],"caption":"Storage decides the node count; per-node throughput is then comfortable."}
```

## API

```text
get(key, consistency=QUORUM) -> {value, version/context} | NOT_FOUND
put(key, value, context?, ttl?, consistency=QUORUM) -> ok
delete(key) -> ok (writes a tombstone)
```

The version context returned by get is passed back on put so the system can detect concurrent writes.

## Data model

Opaque bytes per key. Internally each stored version carries metadata: (key, value, version vector or timestamp, tombstone flag, expiry).

## High-level design

```diagram
{"type":"flow","title":"Leaderless replication on a hash ring","gap":[170,104],"nodes":[
 {"id":"c","label":"Client","sub":"or smart client","kind":"actor","col":1,"row":0},
 {"id":"co","label":"Coordinator","sub":"any node","col":1,"row":1.1,"hl":true},
 {"id":"n1","label":"N1","sub":"rack A","kind":"store","col":0,"row":2.4},
 {"id":"n2","label":"N2","sub":"rack B","kind":"store","col":1,"row":2.4},
 {"id":"n3","label":"N3","sub":"rack C","kind":"store","col":2,"row":2.4},
 {"id":"h","label":"N4 (hint)","sub":"if N3 is down","kind":"store","col":2,"row":1.1},
 {"id":"note","label":"wait for W acks or R replies","kind":"note","col":0,"row":1.1}],
 "edges":[{"from":"c","to":"co","label":"put / get"},{"from":"co","to":"n1"},{"from":"co","to":"n2","label":"hash → ring"},{"from":"co","to":"n3"},
 {"from":"co","to":"h","style":"dashed"},{"from":"h","to":"n3","label":"handoff","style":"dashed"},
 {"from":"n1","to":"n2","dir":"both","style":"dashed"},{"from":"n2","to":"n3","dir":"both","style":"dashed"}],
 "groups":[{"label":"N = 3","nodes":["n1","n2","n3"]}],
 "caption":"Any node coordinates: it sends to all N replicas of k and answers after W (or R) respond. If N3 is down, N4 keeps a hinted copy. Dashed links are gossip, repair and handoff."}
```

Each node runs the same storage engine:

```diagram
{"type":"stack","title":"Inside one node: LSM tree","layers":[
 {"label":"Commit log","sub":"append-only","tag":"write"},
 {"label":"Memtable (sorted, RAM)","sub":"then ack","hl":true},
 {"label":"SSTables L0","sub":"recent flushes"},
 {"label":"SSTables L1..Ln","sub":"Bloom + index"},
 {"label":"Block cache","sub":"hot reads","tag":"read"}],
 "side":[{"label":"Writes: sequential I/O","from":0,"to":1},{"label":"Reads: newest first","from":1,"to":3}]}
```

> [!DEF] Gossip protocol
> A decentralised way for cluster nodes to share state: every second or so, each node swaps what it knows (membership, heartbeats) with a few randomly chosen peers, so news reaches every node in about log N rounds without any central server.

> [!DEF] Merkle tree
> A tree of hashes in which each leaf is the hash of a chunk of data and each parent is the hash of its children, so two replicas can find exactly which chunks differ by comparing hashes top-down instead of comparing all the data.

Cluster membership and failure detection use a gossip protocol; anti-entropy uses Merkle trees per token range.

```diagram
{"type":"sequence","title":"Quorum write, then read with read repair (N=3, W=2, R=2)","actors":["Client","Coord","N1","N3"],"gap":112,"reveal":true,"messages":[
 {"from":"Client","to":"Coord","label":"put(k, v2, ctx)","why":"Any node can coordinate; smart clients pick a replica directly to save a hop."},
 {"from":"Coord","to":"N1","label":"write v2","why":"The coordinator sends the write to all N = 3 replicas in parallel (N2 not drawn)."},
 {"from":"Coord","to":"N3","label":"write v2","why":"N3 is slow or partitioned this time."},
 {"from":"N1","to":"Coord","label":"ack","style":"dashed","why":"First ack."},
 {"note":"N2 acks too: W = 2 reached","over":["Coord","N1"],"why":"The coordinator does not wait for N3."},
 {"from":"Coord","to":"Client","label":"ok","why":"Latency is the 2nd-fastest replica, not the slowest."},
 {"divider":"later: a read"},
 {"from":"Client","to":"Coord","label":"get(k)","why":"Read at QUORUM."},
 {"from":"Coord","to":"N1","label":"read k","why":"Ask replicas (often a full read from one and digests from others)."},
 {"from":"Coord","to":"N3","label":"read k","why":"N3 never got v2."},
 {"from":"N3","to":"Coord","label":"v1 (stale)","style":"dashed","why":"R = 2 replies are in: v2 from N1, v1 from N3."},
 {"from":"Coord","to":"Client","label":"v2","why":"R + W > N guarantees at least one reply has the newest acknowledged write; pick it by version."},
 {"from":"Coord","to":"N3","label":"read repair: v2","hl":true,"why":"The coordinator fixes the stale replica in the background."}]}
```

## Key decisions

> [!DEF] Sloppy quorum and hinted handoff
> A technique for staying writable during failures: when one of a key's usual replicas is down, the write goes to another healthy node together with a "hint" naming the intended owner, and that node forwards the data once the owner recovers.

> [!KEY] Consistent hashing with virtual nodes
> **Choice:** many tokens per physical node on a hash ring. **Why:** adding or removing a node moves only about 1/N of keys, spread across many peers; bigger machines get more tokens. **Cost:** ring metadata to gossip, and range scans across keys are impossible (hashing destroys order).

> [!KEY] Leaderless replication with tunable quorums
> **Choice:** N = 3 across racks/AZs, W = 2, R = 2 by default, per-request override. **Why:** no leader election on the write path, tolerates one replica down, R + W > N gives overlap. **Cost:** concurrent writes create conflicts that need resolution; no linearizability.

> [!KEY] LSM-tree storage engine
> **Choice:** commit log + memtable + SSTables with compaction. **Why:** writes are sequential I/O, so write throughput is very high. **Cost:** read amplification (several SSTables per read) and write amplification from compaction; Bloom filters and caches mitigate it.

> [!KEY] Sloppy quorum + hinted handoff
> **Choice:** if a preferred replica is down, write to the next healthy node with a hint. **Why:** the system stays writable during failures (AP). **Cost:** during failures R + W > N no longer guarantees overlap with the true replicas.

## Deep dives

### 1. Partitioning: consistent hashing with virtual nodes

Keys are hashed onto a ring; each physical node owns many virtual node tokens. Adding a node takes small slices from many nodes (only about 1/N of data moves), and a failed node's load spreads evenly. Heterogeneous machines get proportionally more tokens.

```diagram
{"type":"graph","title":"Ring with virtual nodes (A, B, C own 2 tokens each)","unit":80,"nodes":[
 {"id":"A1","x":2.5,"y":0},{"id":"k","x":3.79,"y":0.47},{"id":"D1","x":4.47,"y":1.65},{"id":"B1","x":4.23,"y":3.0},{"id":"C1","x":3.18,"y":3.88},
 {"id":"A2","x":1.82,"y":3.88},{"id":"D2","x":0.77,"y":3.0},{"id":"B2","x":0.53,"y":1.65},{"id":"C2","x":1.21,"y":0.47}],
 "edges":[{"from":"A1","to":"k"},{"from":"k","to":"B1","directed":true},{"from":"B1","to":"C1"},{"from":"C1","to":"A2"},{"from":"A2","to":"B2"},{"from":"B2","to":"C2"},{"from":"C2","to":"A1"}],
 "steps":[
  {"dim":["D1","D2"],"hl":["k"],"notes":{"k":"hash(k)"},"note":"Keys and node tokens hash onto the same ring. D is not in the cluster yet (dimmed)."},
  {"dim":["D1","D2"],"hl":["B1","C1","A2"],"hlEdges":[["k","B1"],["B1","C1"],["C1","A2"]],"notes":{"B1":"1st","C1":"2nd","A2":"3rd"},"note":"Walk clockwise from k and take the first N = 3 distinct physical nodes: B, C, A."},
  {"edges":[{"from":"A1","to":"k"},{"from":"k","to":"D1","directed":true},{"from":"D1","to":"B1"},{"from":"B1","to":"C1"},{"from":"C1","to":"A2"},{"from":"A2","to":"D2"},{"from":"D2","to":"B2"},{"from":"B2","to":"C2"},{"from":"C2","to":"A1"}],
   "hl":["D1","B1","C1"],"hlEdges":[["k","D1"],["D1","B1"],["B1","C1"]],"notes":{"D1":"1st","B1":"2nd","C1":"3rd"},"note":"D joins with tokens D1, D2. Only keys between A1 and D1 (and between A2 and D2) move to D; A drops off k's list."},
  {"edges":[{"from":"A1","to":"k"},{"from":"k","to":"D1","directed":true},{"from":"D1","to":"B1"},{"from":"B1","to":"C1"},{"from":"C1","to":"A2"},{"from":"A2","to":"D2"},{"from":"D2","to":"B2"},{"from":"B2","to":"C2"},{"from":"C2","to":"A1"}],
   "dim":["B1","B2"],"hl":["D1","C1","A2"],"notes":{"D1":"1st","C1":"2nd","A2":"3rd (hint)"},"note":"B fails: k's next distinct healthy node, A, takes B's writes with a hint until B returns. B's load spreads over several peers, not one."}]}
```

### 2. Replication and quorums

Each key is stored on the next N = 3 distinct physical nodes clockwise (placed in different racks/AZs). Defaults W = 2, R = 2 (R + W > N) give read-your-latest-acknowledged-write in normal operation while tolerating one node down. Clients can choose ONE for latency (eventual) or ALL for strongest guarantees.

Sloppy quorum and hinted handoff: if a replica is down, the coordinator writes to the next healthy node with a hint; when the original recovers, the hint is delivered. This keeps writes available (AP) at the cost of weaker consistency during failures.

### 3. Conflict resolution

Concurrent writes to the same key on different replicas create siblings.

| Option | How | Trade-off |
|---|---|---|
| Last-write-wins (LWW) | Highest timestamp wins | Simple (Cassandra); silently drops concurrent updates; clock skew matters |
| Vector clocks | Each version carries (node, counter) pairs; detect concurrency; return siblings to client to merge | Correct, but client complexity (Dynamo paper's cart) |
| CRDTs | Data types with merge rules (counters, sets) | Automatic merge; limited types |

Choice: LWW by default for simplicity, with CRDT counters/sets for specific types if needed. State the data-loss risk.

### 4. Storage engine: LSM tree

Writes: append to commit log (durability), insert into memtable (sorted, in memory), acknowledge. When the memtable is full, flush it as an immutable SSTable. Reads: check memtable, then SSTables newest to oldest; Bloom filters skip SSTables that can't contain the key; a block cache keeps hot data in memory. Compaction merges SSTables, dropping overwritten values and expired tombstones. This gives high write throughput (sequential I/O) with acceptable reads.

Deletes write tombstones (not immediate removal) so replicas that missed the delete don't resurrect the value; tombstones are purged after a grace period longer than the maximum repair interval.

### 5. Failure detection and repair

- Gossip: every second each node exchanges membership/heartbeat state with a few random peers; information spreads in O(log N) rounds without a central coordinator. Phi-accrual failure detectors turn heartbeat delays into suspicion levels.
- Read repair: coordinator notices a stale replica during a read and updates it.
- Anti-entropy: periodically compare Merkle trees of each token range between replicas; only differing subtrees are synced.

## Distributed cache variant

If asked for a distributed cache (like Memcached/Redis cluster) instead of a durable store: same consistent hashing, but no commit log or SSTables (in-memory only, eviction by LRU/LFU), usually RF = 1 or a replica for hot shards, and clients tolerate misses. Focus deep dives on eviction, hot keys, and avoiding stampedes on node loss.

## Pitfalls

> [!PITFALL] "Consistent hashing fixes hot keys"
> It spreads many keys evenly; it does nothing for one key that gets 1M reads/s. That key still lives on N nodes. Use client-side caching, read from any replica, or split the key.

> [!PITFALL] Treating R + W > N as strong consistency
> Quorum overlap breaks under sloppy quorums, and even strict quorums are not linearizable (a read concurrent with a write can see the new value, then a later read the old one). Say "read-your-latest-acknowledged-write in normal operation", not "strongly consistent".

> [!PITFALL] Deleting by removing the row
> Without tombstones, a replica that missed the delete repairs the value back to life. Tombstones must outlive the maximum repair interval.

> [!DEEP] Dynamo, Cassandra, DynamoDB and Facebook's memcache
> - **Amazon Dynamo** (DeCandia et al., SOSP 2007) introduced this exact recipe for the shopping cart: consistent hashing with virtual nodes, (N, R, W) typically (3, 2, 2), sloppy quorum + hinted handoff, vector clocks with client-side merge, Merkle-tree anti-entropy and gossip membership. A known consequence: deleted cart items could reappear after a merge.
> - **Cassandra** (Lakshman and Malik, Facebook, 2009) combined Dynamo's ring and replication with Bigtable's column-family model and LSM storage, but chose last-write-wins timestamps instead of vector clocks. Tombstones survive `gc_grace_seconds` (default 10 days), so a node down longer than that must be rebuilt, not repaired. Its failure detector is phi-accrual (Hayashibara et al., 2004).
> - **Amazon DynamoDB** is not Dynamo: its 2022 USENIX ATC paper describes leader-based Multi-Paxos replication per partition across three AZs, giving strongly consistent reads on request. The industry moved toward consensus per partition once operational simplicity mattered more than always-writable.
> - **Facebook memcache** (Nishtala et al., NSDI 2013) is the cache variant at scale: leases stop stale sets and thundering herds, a small "gutter" pool absorbs traffic for failed servers instead of rehashing, and invalidations are driven from the MySQL commit log (mcsqueal) so caches never invalidate before the database commits.
> - **Quorum latency:** with W = 2 of 3, write latency is the 2nd-fastest replica, which cuts tail latency compared to waiting for all three.

## Bottlenecks & follow-ups

- "How do you add a node?" It picks tokens, streams the corresponding ranges from current owners, then starts serving; gossip propagates the new ring.
- "Hot key?" Consistent hashing won't help; use client-side caching, replicate reads to all N replicas (R = 1 with random replica), or split the key.
- "Large values?" Store large blobs in object storage and keep a pointer.
- "Strong consistency option?" Use consensus (Raft) per partition, like TiKV/CockroachDB, trading latency and availability during partitions for linearizability.
- "Multi-datacenter?" Replicate per DC (e.g. 3 replicas per DC), LOCAL_QUORUM for low latency, asynchronous cross-DC replication.

> [!INTERVIEW] Likely follow-ups
> - "Why not just use Raft everywhere?" Consensus gives linearizability but needs a leader per partition; during a partition the minority side cannot write. Dynamo chose availability for carts.
> - "How do you bootstrap a new node quickly?" Stream SSTable files for its token ranges (zero-copy streaming) rather than replaying writes.
> - "How do you pick R and W for a read-heavy workload?" W = N, R = 1 (fast reads, slow and fragile writes) or W = 2, R = 2 balanced; justify with the ratio.

> [!REMEMBER]
> - Ring + virtual nodes for partitioning; N = 3 replicas across racks; quorums with R + W > N.
> - Sloppy quorum + hinted handoff keep writes available; read repair, Merkle trees and gossip bring replicas back in sync.
> - Each node is an LSM tree; deletes are tombstones purged after the repair grace period.

### Check yourself
- Why are W=2 and R=2 a good default for N=3? :: R+W > N gives overlap for latest acknowledged writes, and each operation tolerates one replica down.
- What is hinted handoff? :: When a replica is down, another node stores the write with a hint and forwards it after recovery, keeping writes available.
- Why use tombstones instead of deleting immediately? :: So replicas that missed the delete don't resurrect old values during repair; tombstones are purged after a grace period.
- How does gossip help? :: Decentralised membership and failure detection; state spreads to all nodes in O(log N) rounds.
- What is the downside of last-write-wins? :: Concurrent writes are silently lost, and clock skew can choose the wrong winner.

### Flashcards
- Dynamo-style KV components :: Consistent hashing, replication N, quorums R/W, hinted handoff, vector clocks/LWW, Merkle anti-entropy, gossip.
- Coordinator node :: The node handling a client request and contacting the key's replicas.
- LSM write path :: Commit log append, memtable insert, later flush to immutable SSTable.
- Bloom filter in LSM reads :: Skips SSTables that definitely don't contain the key.
- Compaction :: Merging SSTables to remove overwritten data and tombstones.
- Phi-accrual failure detector :: Outputs a suspicion level from heartbeat inter-arrival statistics.
- Vector clock :: Per-node counters attached to versions to detect concurrent updates.

# Case study: unique ID generator
<!-- mins: 12 | tags: case-study, ids, snowflake -->

> [!TLDR]
> Generate 64-bit, roughly time-sorted, never-duplicated IDs at 1M/s with sub-millisecond latency by doing it locally: a Snowflake layout packs a 41-bit millisecond timestamp, a 10-bit worker ID and a 12-bit per-millisecond sequence. The only coordination is leasing a unique worker ID (etcd/ZooKeeper) at startup; the dangerous edge cases are clocks moving backwards and duplicate worker IDs.

> [!DEF] Snowflake ID
> A 64-bit unique ID format (from Twitter) built by packing three fields side by side: a millisecond timestamp, the number of the machine (worker) that made it, and a per-millisecond counter (sequence). Any machine can mint IDs alone, and they sort roughly by creation time.

> [!DEF] Universally unique identifier (UUID)
> A standard 128-bit ID that machines generate independently with negligible chance of collision; version 4 is almost entirely random, version 7 starts with a millisecond timestamp so values sort by creation time.

> [!DEF] K-sorted
> Describes a sequence that is in order except that items may be out of place by at most a small bound; Snowflake IDs from different machines are ordered by time except within the clock difference between those machines.

> [!DEF] Lease
> A lock that expires automatically unless its holder keeps renewing it, so a crashed or cut-off holder cannot keep the resource forever.
> *Example:* a generator holds "worker 7" in etcd with a 30-second TTL and renews it every 10 seconds.

## Requirements

- **Functional:** generate unique IDs on demand for many services (tweets, orders, messages); numeric, fit in 64 bits; roughly sortable by creation time.
- **Scale:** 1M IDs/s across the company at peak; any single service instance up to 10K/s.
- **Latency:** under 1 ms (ideally in-process).
- **Availability:** ID generation must never be the reason a write fails.
- **Uniqueness:** no duplicates, ever, including across datacenters and after restarts.

## Estimates

- 1M IDs/s. A Snowflake generator produces 4,096 IDs per ms = about 4M/s per node, so throughput is not an issue; availability and uniqueness are.
- 41-bit millisecond timestamp covers about 69 years from a custom epoch.
- 10 bits of machine ID = 1,024 concurrent generators. If you have more instances, reduce sequence bits or use a dedicated generator service.

```diagram
{"type":"matrix","title":"What 64 bits buy you","rows":["Peak demand","Per generator","Lifetime","Generators","Latency"],"cols":["Value","How"],
 "values":[["1M IDs/s","requirement"],["≈ 4M IDs/s","2^12 per ms × 1,000"],["≈ 69 years","2^41 ms"],["1,024","2^10 worker IDs"],["< 1 µs","in-process, no I/O"]],
 "hl":[[3,0]],"caption":"Throughput is free; the scarce resource is worker IDs (and keeping them unique)."}
```

## API

```text
In-process library:   long nextId()
Or service:           GET /v1/ids?count=100  -> {ids: [...]}   (batching amortises RPC)
Utility:              parse(id) -> {timestamp, datacenter, worker, sequence}
```

## Data model

No data per ID. Only small coordination state: machine ID leases.

```text
 etcd/ZooKeeper: /idgen/workers/{worker_id} -> {host, lease}   (ephemeral, with TTL)
```

## High-level design

```diagram
{"type":"flow","title":"Local generation, central worker-ID leases","gap":[170,104],"nodes":[
 {"id":"o","label":"Order service","sub":"+ Snowflake lib","col":0,"row":0,"hl":true},
 {"id":"e","label":"etcd","sub":"worker_id leases","kind":"store","col":1,"row":1.2},
 {"id":"l","label":"Legacy app","sub":"no library","col":2,"row":0},
 {"id":"s","label":"ID service","sub":"owns worker IDs","col":2,"row":1.2},
 {"id":"db","label":"Orders DB","sub":"PK = id","kind":"store","col":0,"row":2.4}],
 "edges":[{"from":"o","to":"e","label":"lease at boot","style":"dashed"},{"from":"s","to":"e","style":"dashed"},
 {"from":"o","to":"db","label":"insert(id, ...)"},{"from":"l","to":"s","label":"GET /ids?count=100"}],
 "groups":[{"label":"In-process (preferred)","nodes":["o","db"]},{"label":"Service variant","nodes":["l","s"]}],
 "caption":"No request ever waits on etcd: it is touched only to claim or renew a worker ID (dashed)."}
```

The library logic per call:

```text
 at startup: acquire worker_id lease from etcd (renew periodically)
 per call:   ts = now_ms - epoch
             if ts < last_ts: clock moved back -> wait or error
             if ts == last_ts: seq = (seq + 1) & 4095
                 if seq == 0: spin until next ms
             else seq = 0
             last_ts = ts
 id = (ts << 22) | (datacenter << 17) | (worker << 12) | seq
```

Alternative deployment: a small stateless ID service fleet that each own a worker ID, for languages/services that can't embed the library.

> [!DEF] Network Time Protocol (NTP)
> The standard protocol computers use to synchronise their clocks with time servers over the network. It corrects a clock either by stepping (jumping it instantly, possibly backwards) or by slewing (running it slightly fast or slow until it catches up, so time never goes backwards).

```diagram
{"type":"sequence","title":"A generator's life: lease, burst, clock step","actors":["App","Snowflake lib","etcd"],"gap":170,"reveal":true,"messages":[
 {"from":"Snowflake lib","to":"etcd","label":"claim lowest free worker_id","why":"At boot the library creates an ephemeral key, e.g. /idgen/workers/7, with a TTL lease."},
 {"from":"etcd","to":"Snowflake lib","label":"ok: worker 7, TTL 30 s","style":"dashed","why":"Creation is atomic, so no other live process can hold worker 7."},
 {"from":"App","to":"Snowflake lib","label":"nextId()","why":"Every call is a pure in-memory operation."},
 {"from":"Snowflake lib","to":"App","label":"(ts=1000, w=7, seq=0)","style":"dashed","why":"The first ID in millisecond 1000."},
 {"from":"App","to":"Snowflake lib","label":"nextId() × 4,096","why":"A burst within the same millisecond."},
 {"from":"Snowflake lib","to":"Snowflake lib","label":"seq wraps: spin to 1001","why":"The 12-bit sequence is exhausted, so wait for the next millisecond instead of reusing a sequence."},
 {"divider":"NTP steps the clock back 5 ms"},
 {"from":"App","to":"Snowflake lib","label":"nextId()","why":"Now now_ms < last_ts."},
 {"from":"Snowflake lib","to":"Snowflake lib","label":"now < last_ts: wait","hl":true,"why":"Generating now could repeat an old (ts, seq) pair. Wait out small steps; alert and fail on large ones."},
 {"from":"Snowflake lib","to":"etcd","label":"renew lease","why":"Renewal runs in the background, well before the TTL."},
 {"note":"lease lost (partition): stop generating","over":["Snowflake lib","etcd"],"why":"Another process may now own worker 7; continuing could duplicate IDs."}]}
```

## Key decisions

> [!KEY] Snowflake layout, generated locally
> **Choice:** 41-bit ms timestamp + 10-bit worker + 12-bit sequence in an in-process library. **Why:** 64 bits, time-sortable, no network call per ID, millions per second per node. **Cost:** only k-sorted across machines (clock skew), and the ID reveals creation time.

> [!KEY] Worker IDs leased from etcd/ZooKeeper
> **Choice:** ephemeral, TTL-bound claims; stop generating if the lease is lost. **Why:** uniqueness of worker IDs is the whole uniqueness argument, and autoscaling makes static config unsafe. **Cost:** a dependency at startup; an etcd outage blocks new instances (not running ones).

> [!KEY] Refuse to go back in time
> **Choice:** if the clock moves backwards, wait (small) or fail loudly (large); run NTP in slew mode. **Why:** reusing a past timestamp with the same worker can repeat an ID. **Cost:** brief stalls of ID generation during clock corrections.

## Deep dives

### 1. Comparing approaches

| Approach | Verdict for these requirements |
|---|---|
| UUIDv4 | 128 bits, unsorted: violates 64-bit and sortable requirements |
| UUIDv7 | Sortable but 128 bits; good if the 64-bit constraint is relaxed |
| DB auto-increment | Single point of failure/bottleneck; multi-master odd/even schemes don't scale out easily |
| Ticket server with ranges | Works (Flickr), but adds a dependency; ordering coarse across servers |
| Snowflake | Meets all: 64 bits, k-sorted, local generation, no per-ID coordination |

Choice: Snowflake-style, with variants if needed (e.g. Instagram's in-DB generation using shard ID bits so IDs encode their shard).

### 2. Assigning unique worker IDs

Duplicated worker IDs mean duplicate IDs. Options:

- Static config per host: simple, error-prone with autoscaling.
- Lease from etcd/ZooKeeper: at startup claim the lowest free worker ID as an ephemeral key; if the lease is lost (network partition), stop generating until re-acquired. This is the safe choice.
- Derive from IP/pod ordinal (Kubernetes StatefulSet ordinals): convenient, but must guarantee uniqueness across clusters.

### 3. Clock issues

- Clock moving backwards (NTP step, VM migration): if now < last_ts, refuse to generate until the clock catches up (for small drifts, just wait a few ms; for large, alert and fail). Configure NTP/chrony to slew instead of step.
- Clock skew between machines: IDs are ordered only approximately across machines (k-sorted). If strict global ordering is needed, IDs are the wrong tool; use a sequencer or consensus log.
- On restart, persist or wait past the last used timestamp to avoid reuse if the clock is behind.

### 4. Bit layout trade-offs

| Want | Adjust |
|---|---|
| More machines | More worker bits, fewer sequence bits |
| Longer lifetime | Coarser time unit (Sonyflake uses 10 ms units, 39 bits, about 174 years) |
| Encode shard for routing | Put shard ID in worker bits (Instagram) |
| Hide volume/time | Don't expose raw IDs publicly; map to opaque IDs |

```diagram
{"type":"matrix","title":"Real-world 64-bit layouts (bits)","rows":["Twitter","Instagram","Discord","Sonyflake"],"cols":["sign","time","machine","sequence"],
 "values":[["1","41 (1 ms)","10","12"],["-","41 (1 ms)","13 shard","10"],["-","42 (1 ms)","10","12"],["1","39 (10 ms)","16","8"]],
 "hl":[[1,2]],"caption":"Same idea, different splits. Twitter splits its 10 machine bits into datacenter + worker, Discord into worker + process; Instagram spends 13 bits on a logical shard so the ID tells you where the row lives."}
```

## Pitfalls

> [!PITFALL] 64-bit IDs in JavaScript
> JSON numbers above \( 2^{53} \) lose precision in JavaScript, so a Snowflake ID can silently change in a browser. Twitter's API returns both `id` and `id_str` for exactly this reason; send IDs to clients as strings.

> [!PITFALL] "Timestamp + random" as an ID
> A millisecond timestamp plus a few random bits collides under load (birthday problem within each millisecond). Uniqueness must come from structure (worker ID + sequence), not luck.

> [!PITFALL] Assuming global order
> Snowflake IDs from different machines are ordered only up to clock skew (milliseconds). Do not use them to decide "which write happened first" across machines.

> [!DEEP] How Twitter, Instagram, Flickr and Discord did it
> - **Twitter Snowflake** (2010) was a Thrift service built when Twitter left MySQL auto-increment for Cassandra; layout 1 sign + 41 ms timestamp + 5 datacenter + 5 worker + 12 sequence, ZooKeeper for worker IDs.
> - **Instagram** ("Sharding & IDs at Instagram", 2012) generates IDs inside Postgres: each of thousands of logical shards is a schema with a PL/pgSQL function combining 41 bits of ms since a custom epoch, the 13-bit logical shard ID and a 10-bit per-shard sequence (`nextval mod 1024`). No extra service, and the ID routes itself to its shard.
> - **Flickr ticket servers** (2010) used MySQL: `REPLACE INTO Tickets64 (stub) VALUES ('a'); SELECT LAST_INSERT_ID();` on two servers configured with `auto_increment_increment = 2` and offsets 1 and 2 (odd and even IDs), so either could fail.
> - **Discord** uses Snowflakes with a custom epoch of the first second of 2015 and 42 timestamp bits, and sends them to clients as strings.
> - **UUIDv7** (RFC 9562, 2024): 48-bit Unix ms timestamp + random bits in 128 bits. Time-ordered keys keep B-tree inserts at the right edge of the index; random UUIDv4 keys scatter inserts and cause page splits and cache misses. Choose v7 when 128 bits is acceptable and you want zero coordination.

## Bottlenecks & follow-ups

- "What if etcd is down?" Existing generators keep running with their current lease until it expires; new instances can't start generating. Use long leases and alert.
- "Can IDs be used for pagination?" Yes: they're time-ordered within skew, so WHERE id < cursor works well.
- "Do IDs leak business info?" They reveal creation time and hint at volume; use opaque public IDs if sensitive.
- "Need strictly monotonic IDs per entity?" Use per-entity sequence numbers (e.g. message sequence per chat) assigned by the entity's owner shard.

> [!INTERVIEW] Likely follow-ups
> - "We have 5,000 pods." Lease worker IDs from a larger pool by shrinking sequence bits (e.g. 13 worker + 9 sequence still gives 512K IDs/s per pod), or put generation behind a small ID service.
> - "Make IDs unguessable." Keep Snowflakes internally and expose an encrypted or random public ID.
> - "Multi-region?" Reserve datacenter bits so regions never coordinate.

> [!REMEMBER]
> - Snowflake = 41-bit ms time + 10-bit worker + 12-bit sequence: 64-bit, k-sorted, generated locally.
> - Uniqueness rests on unique worker IDs (leased, TTL-bound) and never reusing a timestamp (wait if the clock goes back).
> - IDs reveal creation time and exceed JavaScript's \( 2^{53} \): send them as strings, hide them if sensitive.

### Check yourself
- Why is Snowflake preferred over UUIDv4 here? :: It fits 64 bits and is roughly time-sorted, while UUIDv4 is 128-bit and random.
- How should a generator react when the clock moves backwards? :: Refuse to generate (wait) until the clock passes the last timestamp; alert on large jumps.
- Why lease worker IDs from etcd/ZooKeeper? :: To guarantee no two live generators share a worker ID, even with autoscaling.
- What does k-sorted mean for Snowflake IDs? :: IDs are ordered by time only up to clock skew between generators.
- Why do APIs return 64-bit IDs as strings? :: JavaScript numbers lose precision above 2^53, so the ID could silently change.

### Flashcards
- Snowflake ID formula :: (timestamp << 22) | (datacenter << 17) | (worker << 12) | sequence.
- Sequence overflow in one ms :: Spin-wait until the next millisecond.
- Sonyflake layout idea :: 10 ms time units to extend lifetime to about 174 years.
- ID service batching :: Return many IDs per call to amortise network cost.
- Worker ID lease lost :: Stop generating until re-acquired to avoid duplicates.
- Instagram ID layout :: 41 bits ms time, 13 bits logical shard, 10 bits per-shard sequence, generated in Postgres.
- UUIDv7 :: 128-bit ID with a 48-bit Unix ms timestamp prefix (RFC 9562), time-ordered for index locality.

# Case study: notification system
<!-- mins: 14 | tags: case-study, notifications, queues -->

> [!TLDR]
> A notification system is a queue-driven pipeline: an API validates and de-duplicates requests (idempotency keys), Kafka buffers them by priority, router workers apply preferences, templates, quiet hours and frequency caps, and per-channel queues feed rate-limited senders for APNs/FCM, SMS and email providers. The hard parts are isolation (an OTP must never wait behind a 50M campaign), at-least-once delivery without visible duplicates, and provider limits, cost and failover.

> [!DEF] Push notification
> A message delivered to a phone or browser through the platform's own push service (Apple Push Notification service, APNs, for iOS; Firebase Cloud Messaging, FCM, for Android), so it appears even when the app is not open. The app registers a device token that senders use as the address.

> [!DEF] Message queue
> A buffer service that stores messages from producers until consumers process them, so the two sides run at their own pace and survive each other's slowdowns or failures; Kafka, Amazon SQS and RabbitMQ are common examples.

> [!DEF] At-least-once delivery
> A delivery guarantee where every message is processed one or more times: the system retries until it is sure of success, so nothing is lost, but the same message may occasionally arrive twice.

> [!DEF] Idempotency key
> A unique ID that a client attaches to a request so the server can recognise retries of the same request and return the original result instead of doing the work again.
> *Example:* retrying "send OTP, key=otp-42" after a timeout does not send a second OTP.

## Requirements

- **Channels:** push (iOS APNs, Android FCM), SMS, and email.
- **Triggers:** internal services (order shipped, new message) and scheduled campaigns (marketing to millions).
- **Respect users:** preferences (opt-outs per channel and category) and quiet hours; templates with personalisation; track delivery status (sent, delivered, opened).
- **Scale:** 10M push, 1M SMS, 5M email per day; campaigns can enqueue 50M in an hour.
- **Latency:** transactional (OTP, security alerts) within seconds; marketing can take minutes to hours.
- **Reliability:** at-least-once delivery, but avoid user-visible duplicates; no single provider outage stops all notifications.

## Estimates

- Normal load: 16M/day, about 200/s average. Campaign bursts: 50M/hour, about 14K/s. Design for bursts via queues.
- Notification log: 16M/day x 500 bytes = 8 GB/day, about 3 TB/year. Fits a wide-column store or partitioned SQL with TTL/archival.
- Third-party limits matter more than our compute: SMS providers and APNs/FCM have rate limits and per-message cost (SMS costs real money per message).

```diagram
{"type":"matrix","title":"Notification load","rows":["Daily volume","Average rate","Campaign burst","Log storage","Real limit"],"cols":["Value","How"],
 "values":[["16M/day","10M push + 1M SMS + 5M email"],["≈ 200/s","16M ÷ 86,400"],["≈ 14K/s","50M ÷ 3,600"],["8 GB/day, 3 TB/yr","16M × 500 B"],["provider quotas, cost","SMS is paid per message"]],
 "hl":[[2,0]],"caption":"Bursts are 70x the average, so queues absorb them; providers, not our servers, set the ceiling."}
```

## API

```text
POST /v1/notifications
  { idempotency_key, user_id | user_ids[], category: "order_update",
    template_id, params: {...}, channels?: ["push","email"], priority: "high"|"low",
    send_at? }
  -> 202 {notification_id}

GET  /v1/notifications/{id}             -> status per channel
PUT  /v1/users/{id}/preferences         {category: {push: true, sms: false, email: true}, quiet_hours}
POST /v1/devices {user_id, platform, device_token}   (register push tokens)
```

## Data model

```text
 users_contact:   user_id | email | phone | locale | timezone          (SQL)
 devices:         user_id | device_id | platform | token | last_seen    (SQL)
 preferences:     user_id | category | channel | enabled                (SQL, cached in Redis)
 templates:       template_id | channel | locale | body | version       (SQL, cached)
 notification_log: (user_id, notification_id) | channel | status | timestamps  (Cassandra, TTL 90 days)
 dedupe:          idempotency_key -> notification_id   (Redis/DB with TTL)
```

## High-level design

```diagram
{"type":"flow","title":"Notification pipeline","gap":[170,100],"nodes":[
 {"id":"s","label":"Services","sub":"order, auth, chat","kind":"actor","col":0,"row":0},
 {"id":"cs","label":"Campaign svc","sub":"batches of 1,000","kind":"actor","col":2,"row":0},
 {"id":"api","label":"Notification API","sub":"validate, dedupe","col":1,"row":1},
 {"id":"log","label":"Notification log","sub":"status per channel","kind":"store","col":0,"row":2.2},
 {"id":"k","label":"Kafka","sub":"high / low topics","kind":"queue","col":1,"row":2.2},
 {"id":"r","label":"Router workers","sub":"prefs, template, caps","col":1,"row":3.4,"hl":true},
 {"id":"p","label":"Prefs cache","sub":"Redis","kind":"cache","col":2,"row":2.8},
 {"id":"pq","label":"Push queue","kind":"queue","col":0,"row":4.6},
 {"id":"sq","label":"SMS queue","kind":"queue","col":1,"row":4.6},
 {"id":"eq","label":"Email queue","kind":"queue","col":2,"row":4.6},
 {"id":"apns","label":"APNs / FCM","kind":"external","col":0,"row":5.8},
 {"id":"tw","label":"SMS vendors","sub":"Twilio, SNS","kind":"external","col":1,"row":5.8},
 {"id":"ses","label":"Email vendors","sub":"SES, SendGrid","kind":"external","col":2,"row":5.8}],
 "edges":[{"from":"s","to":"api","label":"POST"},{"from":"cs","to":"api","label":"POST"},{"from":"api","to":"log","label":"PENDING"},
 {"from":"api","to":"k","label":"enqueue"},{"from":"k","to":"r"},{"from":"r","to":"p"},
 {"from":"r","to":"pq"},{"from":"r","to":"sq"},{"from":"r","to":"eq"},
 {"from":"pq","to":"apns","label":"rate-limited"},{"from":"sq","to":"tw","label":"failover"},{"from":"eq","to":"ses"}],
 "groups":[{"label":"Per-channel delivery","nodes":["pq","sq","eq","apns","tw","ses"]}],
 "caption":"Every hop is a queue, so bursts wait instead of failing; per-channel queues isolate a broken provider."}
```

> [!DEF] Webhook
> An HTTP request that an external service sends to a URL you registered, to tell you an event happened (a reverse API call), instead of you polling it.
> *Example:* Twilio POSTs "message delivered" to your /sms-status endpoint.

> [!DEF] Dead-letter queue (DLQ)
> A separate queue where messages go after failing processing a set number of times, so they stop blocking or looping in the main queue and can be inspected or replayed later.

Provider callbacks (webhooks) update the notification log and analytics; failures are retried with backoff and land in a dead-letter queue (DLQ) after N attempts.

```diagram
{"type":"sequence","title":"OTP push with idempotency and status","actors":["Caller","API","Worker","APNs"],"gap":112,"reveal":true,"messages":[
 {"from":"Caller","to":"API","label":"POST key=otp-42","why":"The auth service sends an idempotency key, template 'otp', priority high."},
 {"from":"API","to":"API","label":"new key: log PENDING","why":"Store key -> notification_id with a TTL, and write the log row."},
 {"from":"API","to":"Caller","label":"202 {id}","why":"Accepted, not sent: the caller never waits for a provider."},
 {"from":"API","to":"Worker","label":"high-priority topic","style":"dashed","why":"OTP goes to the high topic with its own consumers."},
 {"from":"Worker","to":"Worker","label":"prefs, render, CAS","why":"Security messages bypass quiet hours; conditional update PENDING -> SENDING claims the send."},
 {"from":"Worker","to":"APNs","label":"send(token, payload)","why":"HTTP/2 request with apns-collapse-id so a resend replaces, not duplicates, on the device."},
 {"from":"APNs","to":"Worker","label":"200 OK","style":"dashed","why":"A 410 Unregistered here would mean: deactivate the token, never retry."},
 {"from":"Worker","to":"Worker","label":"mark SENT","why":"A redelivered queue message now sees SENT and skips the send."},
 {"divider":"caller times out and retries"},
 {"from":"Caller","to":"API","label":"POST key=otp-42","why":"Same key, e.g. after a network timeout on the first response."},
 {"from":"API","to":"Caller","label":"202 {same id}","hl":true,"why":"Dedupe hit: no second OTP is sent."}]}
```

## Key decisions

> [!KEY] Queues between every stage
> **Choice:** Kafka after the API, then per-channel queues before senders. **Why:** absorbs 14K/s campaign bursts, decouples callers from providers, enables retries. **Cost:** end-to-end latency and more moving parts to monitor (lag per topic).

> [!KEY] Separate topics by priority and channel
> **Choice:** high/low topics and push/SMS/email queues, each with its own worker pool. **Why:** an OTP never waits behind a campaign; an SMS vendor outage does not block push. **Cost:** more pools to size; idle capacity reserved for the high lane.

> [!KEY] Idempotency key + conditional status transitions
> **Choice:** dedupe at the API, CAS PENDING -> SENDING -> SENT per (notification, channel). **Why:** at-least-once queues redeliver; this turns most redeliveries into no-ops. **Cost:** a crash after the provider accepted but before SENT can still duplicate (rare, acceptable unless the provider takes an idempotency key).

> [!KEY] Multiple providers per channel
> **Choice:** health-based routing across SMS/email vendors, by country for cost. **Why:** no single vendor outage stops delivery. **Cost:** integration work, per-vendor templates and status mapping.

## Deep dives

### 1. Reliability and duplicates

> [!DEF] Exponential backoff with jitter
> A retry policy where the wait before each retry roughly doubles (for example 1 s, 2 s, 4 s) and a random amount is added or the wait is randomised, so many failing clients do not all retry at the same instant and overload the recovering service.

- API: idempotency key per logical notification; a repeated request returns the existing notification_id.
- Workers process at-least-once; before sending, check/update a per-(notification_id, channel) status with a conditional update (PENDING to SENDING). A redelivered message seeing SENT skips the send.
- Retry transient provider errors (5xx, timeouts) with exponential backoff and jitter; permanent errors (invalid token, unsubscribed email) are not retried and update data (remove dead device tokens).
- DLQ after N attempts, with alerting.

Note the inherent gap: if a worker crashes after the provider accepted the message but before recording SENT, a retry duplicates it. Providers that accept an idempotency key help; otherwise accept rare duplicates.

### 2. Priority and isolation

Separate topics/queues per priority and per channel. An OTP must not wait behind a 50M-message campaign. Campaign workers have their own pool and lower concurrency. Per-channel queues isolate failures: an SMS provider outage doesn't block push.

```diagram
{"type":"timeline","title":"Why priority lanes matter","lanes":["one queue","high lane","low lane"],"unit":"minutes","max":62,"tick":10,"width":400,"spans":[
 {"lane":"one queue","start":0,"end":60,"label":"campaign 50M","kind":"work"},
 {"lane":"one queue","start":60,"end":62,"label":"OTP","hl":true},
 {"lane":"high lane","start":0,"end":2,"label":"OTP","hl":true},
 {"lane":"low lane","start":0,"end":60,"label":"campaign 50M","kind":"work"}],
 "markers":[{"at":0,"label":"OTP requested"}],
 "caption":"In one shared FIFO the OTP arrives an hour late (useless); with its own lane it leaves in seconds while the campaign drains in parallel."}
```

### 3. Rate limits, cost, and provider failover

- Respect provider throughput limits with token buckets per provider/account.
- Per-user frequency caps (e.g. max 3 marketing pushes per day) to avoid annoying users.
- Multiple SMS/email providers with health-based routing: failover when one degrades; route by country for cost.

### 4. Campaign fan-out

A campaign to 50M users isn't one API call per user. The campaign service paginates the audience segment (from a data warehouse or user DB) in batches of 1,000, enqueues batch jobs, and workers expand them. Throttle to a target rate and spread across time zones (send at 10 AM local time).

## Pitfalls

> [!PITFALL] Sending synchronously from the API
> Calling APNs or Twilio inside the request handler couples your latency and availability to theirs and makes campaign bursts impossible. Accept (202), enqueue, deliver asynchronously.

> [!PITFALL] Retrying everything
> Retrying an invalid token or an unsubscribed address wastes quota, costs money (SMS) and hurts sender reputation (email). Classify errors: transient (retry with backoff + jitter) vs permanent (update data, stop).

> [!PITFALL] Forgetting the user
> No preferences, quiet hours or frequency caps means users disable notifications entirely, which is the real failure. Mention them early.

> [!DEEP] How Netflix, LinkedIn and Uber run notifications
> - **Netflix RENO** (Rapid Event Notification System, tech blog 2022) is event-driven with priority-based queues (separate SQS queues per priority) and a hybrid push + pull model: a push over persistent connections tells devices to pull fresh state, so a lost push only delays, never corrupts.
> - **LinkedIn Air Traffic Controller** (engineering blog) centralises the decision of whether, when and on which channel to notify a member: it aggregates related notifications, enforces volume caps and picks the best channel, because notification fatigue was costing engagement.
> - **Uber RAMEN** (Realtime Asynchronous MEssaging Network, engineering blog 2020) keeps long-lived streaming connections (moved to gRPC bidirectional streams) to rider and driver apps for in-app real-time pushes, with APNs/FCM as the fallback when the app is backgrounded.
> - **Provider details worth knowing:** APNs is HTTP/2 with token (JWT) auth, `apns-collapse-id`, and returns 410 for unregistered tokens; FCM HTTP v1 returns `UNREGISTERED`. Since February 2024 Gmail and Yahoo require bulk senders to authenticate (SPF, DKIM, DMARC), support one-click unsubscribe (RFC 8058) and keep spam complaint rates below 0.3%.

## Bottlenecks & follow-ups

- "How do you track opens/delivery?" Push: client SDK reports receipt/open; email: tracking pixel and link redirects; SMS: provider delivery receipts via webhooks.
- "User has 3 devices?" Send push to all active tokens; collapse keys so later notifications replace earlier ones on device.
- "Scheduled notifications?" Store with send_at; a scheduler (delayed queue or time-bucketed table) enqueues when due.
- "Template changes?" Version templates; notifications reference a version.
- "In-app notifications?" Store in a per-user inbox table; deliver live via WebSocket if connected.

> [!INTERVIEW] Likely follow-ups
> - "Guarantee exactly-once?" Not end to end; at-least-once + idempotent processing + collapse keys on the device is the honest answer.
> - "Send at 9 AM in every timezone." Bucket the audience by timezone and schedule 24 waves through a delayed queue.
> - "Measure success?" Delivery rate, open rate, opt-out rate per category; opt-outs are the guardrail metric.

> [!REMEMBER]
> - API (validate, dedupe) -> Kafka by priority -> router (prefs, templates, caps) -> per-channel queues -> rate-limited senders -> provider callbacks.
> - Isolation by priority and channel keeps OTPs fast and provider outages contained.
> - At-least-once + idempotency keys + conditional status updates; retry transient errors only.

### Check yourself
- Why separate queues by channel and priority? :: To isolate provider failures and ensure urgent messages (OTP) don't wait behind bulk campaigns.
- How do you avoid duplicate sends with at-least-once workers? :: Idempotency keys at the API plus conditional status transitions per (notification, channel) before sending.
- What should happen on an invalid device token error? :: Don't retry; remove or deactivate the token.
- How do you send a campaign to 50M users without overwhelming providers? :: Batch audience expansion, throttle with rate limiters, spread over time zones.
- Why should the notification API return 202 instead of 200 after sending? :: It only accepts and enqueues; delivery happens asynchronously so callers never depend on provider latency.

### Flashcards
- Push providers :: APNs for iOS, FCM for Android (and web push).
- Notification pipeline stages :: API (validate/dedupe) -> queue -> router (preferences, template) -> channel queues -> senders -> status callbacks.
- Permanent vs transient provider errors :: Retry transient (5xx/timeouts) with backoff; never retry permanent (invalid recipient).
- Frequency cap :: Per-user limit on notifications per category per time window.
- Provider failover :: Multiple SMS/email vendors with health-based routing.
- Collapse key :: Push option so newer notifications replace older ones on the device.
- APNs 410 Unregistered :: The device token is dead: deactivate it and never retry.

# Case study: news feed (Twitter / Instagram)
<!-- mins: 17 | tags: case-study, news-feed, fan-out, caching -->

> [!TLDR]
> A home feed is precomputed: when someone posts, fan-out workers push the post ID into each follower's capped timeline in Redis (fan-out on write), so a feed load is one list read plus hydration from post and user caches. Celebrities break this (100M writes per post), so their posts are pulled and merged at read time: the hybrid model. Estimates (posts/s × average followers) justify the design; IDs-not-objects, cursors and skipping inactive users keep it efficient.

> [!DEF] News feed (home timeline)
> A per-user, personalised list of recent posts from the accounts that user follows, newest first or ordered by a ranking model, loaded page by page as they scroll.

> [!DEF] Fan-out on write (push model)
> A feed strategy that does the work when someone posts: the new post's ID is copied into a precomputed timeline for every follower, so reading a feed is a single list lookup.

> [!DEF] Fan-out on read (pull model)
> A feed strategy that does the work when someone reads: at feed-load time it fetches recent posts from every account the reader follows and merges them, so posting is cheap but reading is slower.

> [!DEF] Hydration
> The step that turns a list of IDs into full objects for display by fetching each object (post text, author name, avatar) from a cache or database, usually in one batched multi-get.

## Requirements

- **Functional:** users post (text, media); users follow others; home feed of recent posts from followed accounts, newest first (optionally ranked); paginated infinite scroll.
- **Scale:** 300M DAU, 500M total users; read-heavy.
- **Latency:** feed load p99 under 200-300 ms.
- **Availability over consistency:** a post may appear in followers' feeds a few seconds late.

## Estimates

- Feed reads: 300M DAU x 10 feed loads/day = 3B/day, about 35K/s average, about 100K/s peak.
- Posts: 300M x 0.5/day = 150M posts/day, about 1.7K/s average, about 5K/s peak.
- Average followers per user: 200. Fan-out on write: 1.7K posts/s x 200 = 340K timeline inserts/s average, about 1M/s peak.
- Post storage: 150M/day x 1 KB metadata = 150 GB/day, about 55 TB/year. Media separately in object storage (much larger).
- Timeline cache: store last 800 post IDs per active user x 8 bytes = 6.4 KB; for 300M users about 2 TB of Redis (with overhead, more; can keep only for active users).

```diagram
{"type":"matrix","title":"Feed numbers","rows":["Feed reads","Posts","Fan-out writes","Post metadata","Timeline cache"],"cols":["Value","How"],
 "values":[["35K/s avg, 100K/s peak","300M × 10 ÷ 86,400"],["1.7K/s avg, 5K/s peak","300M × 0.5 ÷ 86,400"],["340K/s avg, 1M/s peak","posts/s × 200 followers"],["150 GB/day","150M × 1 KB"],["≈ 2 TB Redis","300M × 800 × 8 B"]],
 "hl":[[2,0]],"caption":"Fan-out turns 1.7K posts/s into 340K timeline writes/s: that multiplication is the whole design problem."}
```

## API

```text
POST /v1/posts {text, media_ids[]}                    -> 201 {post_id}
GET  /v1/feed?cursor=&limit=20                        -> {posts[], next_cursor}
POST /v1/users/{id}/follow / DELETE ...               -> 204
GET  /v1/users/{id}/posts?cursor=                      -> user timeline
```

## Data model

```text
 posts:       post_id (Snowflake) | author_id | text | media_refs | created_at
              (sharded by post_id; also "posts_by_author" keyed (author_id, post_id DESC))
 follows:     (follower_id, followee_id) and reverse index (followee_id, follower_id)
              (sharded; reverse index needed for fan-out: "who follows X?")
 users:       user_id | name | avatar | follower_count | is_celebrity
 timelines:   Redis list/sorted set per user: home:{user_id} -> [post_id ...] (capped ~800)
```

> [!DEF] Cursor-based pagination
> A way to page through a list where each response returns a cursor (a marker of the last item seen, such as its ID) and the next request asks for items after that marker; unlike page numbers or offsets, pages do not shift when new items are added at the top.

Snowflake post IDs make "newest first" a sort by ID and give natural cursors.

## High-level design

```diagram
{"type":"flow","title":"Hybrid fan-out feed","gap":[170,104],"nodes":[
 {"id":"a","label":"Author","kind":"actor","col":0,"row":0},
 {"id":"ps","label":"Post service","col":0,"row":1},
 {"id":"k","label":"Kafka","sub":"post_created","kind":"queue","col":0,"row":2.2},
 {"id":"fo","label":"Fan-out workers","sub":"skip celebs, inactive","col":0,"row":3.4,"hl":true},
 {"id":"db","label":"Posts DB","sub":"posts, by_author","kind":"store","col":1,"row":1},
 {"id":"tl","label":"Timeline cache","sub":"home:{u} → 800 IDs","kind":"cache","col":1,"row":2.2},
 {"id":"fg","label":"Follow graph","sub":"followee → followers","kind":"store","col":1,"row":3.4},
 {"id":"r","label":"Reader","kind":"actor","col":2,"row":0},
 {"id":"fs","label":"Feed service","sub":"merge, rank","col":2,"row":1},
 {"id":"pc","label":"Post + user cache","sub":"celeb posts too","kind":"cache","col":2,"row":2.2}],
 "edges":[{"from":"a","to":"ps","label":"POST"},{"from":"ps","to":"db"},{"from":"ps","to":"k","label":"event","style":"dashed"},
 {"from":"k","to":"fo","style":"dashed"},{"from":"fo","to":"fg"},{"from":"fo","to":"tl","label":"ZADD"},
 {"from":"r","to":"fs","label":"GET /feed"},{"from":"fs","to":"tl","label":"1. IDs"},{"from":"fs","to":"pc","label":"2. hydrate"}],
 "groups":[{"label":"Write path","nodes":["a","ps","k","fo"]},{"label":"Read path","nodes":["r","fs","pc"]}],
 "caption":"Writes do the expensive work once (fan-out); reads become a list lookup plus a multi-get. Celebrity posts skip fan-out and are merged in the feed service; cache misses fall back to the Posts DB."}
```

```diagram
{"type":"sequence","title":"Post, fan-out, then read the feed","actors":["Client","Services","Fan-out","Redis"],"gap":112,"reveal":true,"messages":[
 {"from":"Client","to":"Services","label":"POST /posts","why":"The post service stores the post with a Snowflake ID (time-ordered)."},
 {"from":"Services","to":"Client","label":"201 {post_id}","why":"The author is answered immediately; fan-out is not on their path."},
 {"from":"Services","to":"Fan-out","label":"post_created","style":"dashed","why":"Kafka event, partitioned by author."},
 {"from":"Fan-out","to":"Fan-out","label":"200 followers: push","why":"Normal author: look up followers in the reverse follow index, skip inactive users."},
 {"from":"Fan-out","to":"Redis","label":"ZADD home:{f} × 200","why":"Pipelined writes of an 8-byte ID into each follower's sorted set."},
 {"from":"Fan-out","to":"Redis","label":"trim to 800","why":"ZREMRANGEBYRANK keeps every timeline bounded."},
 {"divider":"a follower opens the app"},
 {"from":"Client","to":"Services","label":"GET /feed","why":"Feed service handles the read."},
 {"from":"Services","to":"Redis","label":"ZREVRANGE home:{u}","why":"One read returns the newest precomputed IDs."},
 {"from":"Services","to":"Services","label":"merge celeb posts","hl":true,"why":"Pull recent posts of the few celebrities this user follows and merge by ID (time)."},
 {"from":"Services","to":"Services","label":"hydrate + rank","why":"Multi-get post and user objects from caches; optionally score with a model."},
 {"from":"Services","to":"Client","label":"20 posts + cursor","why":"Cursor = last post ID, so new posts do not shift pages."}]}
```

## Key decisions

> [!KEY] Hybrid fan-out
> **Choice:** push post IDs to followers' timelines for normal authors; pull celebrity posts at read time. **Why:** reads are 20x more frequent than posts and must be fast; pure push breaks on 100M-follower accounts. **Cost:** two code paths and a merge step on every read.

> [!KEY] Timelines hold IDs, not posts
> **Choice:** capped Redis sorted sets of 8-byte post IDs; hydrate from post/user caches. **Why:** compact (≈ 2 TB for 300M users) and edits/deletes are fixed in one place. **Cost:** an extra multi-get on every feed load.

> [!PITFALL] Don't use a 64-bit ID as a sorted-set score
> Redis sorted-set scores are IEEE-754 doubles, which hold integers exactly only up to \( 2^{53} \). A 64-bit Snowflake ID used as the score gets rounded, so neighbouring posts can tie or swap order. Store the post ID as the **member** and use its millisecond timestamp (the Snowflake's 41-bit time part, which fits a double exactly) as the **score**; equal scores fall back to ordering by member. Alternatively use a Redis list with `LPUSH` + `LTRIM`, since fan-out already arrives in roughly time order.

> [!KEY] Asynchronous fan-out through Kafka
> **Choice:** the post write returns immediately; workers fan out from a queue. **Why:** authors are never blocked by follower counts; Kafka buffers peaks. **Cost:** followers see posts seconds late (acceptable by requirement).

> [!KEY] Timelines are a cache, not the source of truth
> **Choice:** rebuild a missing timeline from followees' `posts_by_author`. **Why:** Redis loss or inactive users need no special recovery. **Cost:** a slow first load after eviction.

## Deep dives

### 1. Fan-out on write vs fan-out on read

| | Fan-out on write (push) | Fan-out on read (pull) |
|---|---|---|
| On post | Insert post ID into every follower's timeline | Nothing extra |
| On feed load | Read one precomputed list | Query recent posts of every followee and merge |
| Read latency | Very fast | Slow for users following many accounts |
| Write cost | Proportional to followers; huge for celebrities | Constant |
| Wasted work | Fills timelines of inactive users | None |
| Freshness | Delay during fan-out | Always fresh |

Hybrid (what Twitter described publicly): push for normal users, pull for celebrities. A celebrity with 100M followers would require 100M writes per post; instead, their posts are fetched at read time and merged with the precomputed timeline. Only followed celebrities (typically a few) need merging, so reads stay fast.

Also skip fan-out to inactive users (not logged in for 30 days); rebuild their timeline on next login via pull.

```diagram
{"type":"compare","title":"Three fan-out strategies","cols":[
 {"title":"Push (on write)","points":["Post ID written to every follower's timeline","Feed read = one list lookup","Celebrity post = millions of writes"],"verdict":"Fast reads"},
 {"title":"Pull (on read)","points":["Nothing extra on post","Feed read merges every followee's recent posts","Slow for users following 1,000 accounts"],"verdict":"Cheap writes"},
 {"title":"Hybrid","points":["Push for normal authors","Pull for the few celebrities you follow","Skip inactive followers entirely"],"verdict":"What Twitter did","hl":true}]}
```

```diagram
{"type":"bars","title":"Timeline writes caused by one post (celebrities → pull)","unit":"writes","log":true,"width":240,"items":[
 {"label":"Typical user","value":200},{"label":"Popular creator","value":100000},
 {"label":"Celebrity","value":100000000,"hl":true}]}
```

### 2. Timeline storage and hydration

Timelines store only post IDs (8 bytes), not post content. Hydration fetches post objects by ID from a post cache (Redis/Memcached, multi-get), then author info from a user cache. Benefits: an edited or deleted post is fixed in one place; timelines are compact.

Deletion: remove from post store; hydration skips missing posts. Optionally async-remove IDs from timelines.

### 3. Ranking

Chronological is simplest. Ranked feeds (Instagram, Facebook) fetch a larger candidate set (e.g. 500 IDs from timeline + celebrity posts), compute features (author affinity, engagement, recency, media type), score with an ML model, and return the top 20. Cache the ranked page for the session to keep pagination stable.

### 4. Pagination

Cursor = last post ID seen (or ranked-session token). For chronological: ZREVRANGEBYSCORE home:{u} (cursor -inf LIMIT 0 20. New posts arriving don't shift pages.

## Pitfalls

> [!PITFALL] Storing full posts in every timeline
> Copying post bodies into 200 timelines multiplies storage by the follower count and makes edits/deletes a fan-out of their own. Store IDs; hydrate.

> [!PITFALL] Offset pagination
> `LIMIT 20 OFFSET 40` on a feed that grows at the top shows duplicates and skips posts as new items arrive. Use a cursor (last post ID).

> [!PITFALL] Ignoring the celebrity case
> Proposing pure fan-out on write without discussing 100M-follower accounts is the most common miss in this question. Bring it up yourself, with the numbers.

> [!DEEP] How Twitter and Facebook actually built feeds
> - **Twitter** ("Timelines at Scale", Raffi Krikorian, QCon 2012) described fan-out on write into Redis: each home timeline held about 800 tweet IDs, replicated 3x across Redis machines, serving about 300K timeline reads/s while ingesting about 5K tweets/s on average. Delivering one Lady Gaga tweet to roughly 31M followers could take minutes, which is why very large accounts were merged at read time instead.
> - **Facebook** went the other way: News Feed is largely fan-out on read. Multifeed keeps each user's recent actions in in-memory "leaf" servers; at read time an aggregator queries the leaves for all of a viewer's friends and pages, then ranks thousands of candidates with ML models. Ranking needs the full candidate set anyway, so precomputing a chronological list buys less.
> - **Ranked feeds change the trade-off:** once a model reorders candidates, the timeline becomes a candidate source (recall), and a separate ranking stage (precision) dominates latency. Instagram moved from chronological to ranked in 2016.
> - **Fan-out cost is about active followers:** skipping users inactive for 30 days often cuts fan-out writes by more than half, which matters more than any micro-optimisation.

## Bottlenecks & follow-ups

- "Celebrity posts?" Hybrid pull. Define celebrity by follower threshold (e.g. > 100K).
- "Fan-out lag at peak?" Kafka buffers; scale fan-out workers; prioritise active users' timelines.
- "Redis failure?" Timelines are a cache; rebuild from posts_by_author of followees (pull) on miss; replicas for faster recovery.
- "Media?" Uploaded via presigned URLs to S3, served via CDN; posts store references.
- "Like counts?" Separate counters service with Redis aggregation, eventually consistent.
- "Unfollow?" Remove that author's posts from the timeline lazily (filter at read using follow set) or via background job.

> [!INTERVIEW] Likely follow-ups
> - "Where exactly is the celebrity threshold?" Make it dynamic: if follower count × post rate exceeds a fan-out budget, switch the account to pull.
> - "A user follows 5,000 accounts." Pull merging gets expensive; cap the merged set or precompute for heavy followers.
> - "How do you show 'new posts available'?" Poll the head of the timeline or push a lightweight signal over a persistent connection.

> [!REMEMBER]
> - Feed cost = posts/s × average followers; that number decides push vs pull.
> - Hybrid: push IDs into capped Redis timelines for normal authors, pull and merge celebrity posts at read time; skip inactive users.
> - Store IDs, hydrate via multi-get; paginate with a cursor (last post ID).

### Check yourself
- Why not use pure fan-out on write? :: Celebrity posts would require millions of timeline writes each, causing huge write spikes and delay.
- How does the hybrid model serve a user's feed? :: Read the precomputed timeline (pushed posts) and merge recent posts from followed celebrities at read time.
- Why store post IDs rather than full posts in timelines? :: Compact memory, and edits/deletes happen in one place; content is hydrated from the post cache.
- What estimate drives the fan-out design? :: Posts/s x average followers = timeline inserts/s (about 340K/s average here).
- How do you avoid wasted fan-out? :: Skip inactive users and rebuild their timelines on login.

### Flashcards
- Fan-out on write :: Push post IDs into followers' timelines at post time; fast reads, expensive writes.
- Fan-out on read :: Pull and merge followees' posts at read time; cheap writes, slow reads.
- Hybrid feed :: Push for normal authors, pull for celebrities, merge at read.
- Timeline cache entry :: Redis sorted set/list of post IDs per user, capped (e.g. 800).
- Hydration :: Converting post IDs to full objects via multi-get from post and user caches.
- Reverse follow index :: followee_id -> followers, needed to fan out a post.
- Feed cursor :: Last seen post ID (Snowflake, time-ordered).

# Case study: chat system (WhatsApp / Messenger)
<!-- mins: 18 | tags: case-study, chat, websockets, presence -->

> [!TLDR]
> Clients hold persistent WebSocket connections to stateless-ish gateways. A chat service assigns each message a per-conversation sequence number, persists it to a wide-column store (the source of truth), acks the sender (one tick), then looks up the recipient's gateway in a connection registry and pushes it (two ticks on device ack, blue on read). Offline users get a push notification and sync "after my last seq" on reconnect, so pushes are an optimisation and the store guarantees no loss and per-conversation order.

> [!DEF] WebSocket
> A protocol that upgrades an ordinary HTTP connection into a long-lived, two-way channel over one TCP connection, so the server can push data to the client at any moment without the client asking first.

> [!DEF] Sequence number (per conversation)
> An integer counter assigned by a single owner to each new message in one conversation (1, 2, 3, ...), giving every message a fixed position that defines its order regardless of device clocks.

> [!DEF] Wide-column store
> A distributed database (such as Cassandra, ScyllaDB or HBase) that stores rows grouped by a partition key and sorted within the partition by a clustering key, making huge volumes of appends and "read a range of rows in order for one key" queries cheap.

> [!DEF] Presence
> The online/offline status and "last seen" time of a user, usually derived from periodic heartbeats: a user is online while heartbeats keep arriving and offline once they stop for longer than a timeout.

## Requirements

- **Messaging:** 1:1 chat and group chat (up to about 500 members); real-time delivery when online, stored and delivered when the recipient comes online.
- **Receipts:** sent (server got it), delivered (device got it), read.
- **Presence:** online / last seen.
- **Devices and media:** multiple devices per user with history sync; media (images, video) via attachments.
- **Non-functional:** under about 200 ms end-to-end within a region; no message loss; per-conversation ordering; high availability; 500M DAU.

## Estimates

- Messages: 500M DAU x 40 messages/day = 20B/day, about 230K/s average, about 700K/s peak.
- Storage: 20B x 200 bytes (text + metadata) = 4 TB/day, about 1.5 PB/year before replication. (WhatsApp historically deleted messages from servers after delivery; many products keep history.)
- Concurrent connections: maybe 30% of DAU online at peak = 150M connections. At 500K per gateway server: 300 gateways, plus headroom.
- Presence heartbeats: 150M / 30 s = 5M/s, so heartbeats must stay at the gateway layer and be batched.

```diagram
{"type":"matrix","title":"Chat at 500M DAU","rows":["Messages","Storage","Connections","Gateways","Heartbeats"],"cols":["Value","How"],
 "values":[["230K/s avg, 700K/s peak","500M × 40 ÷ 86,400"],["4 TB/day, 1.5 PB/yr","20B × 200 B"],["150M concurrent","30% of DAU online"],["≈ 300 + headroom","150M ÷ 500K per box"],["5M/s","150M ÷ 30 s"]],
 "hl":[[4,0]],"caption":"Heartbeats outnumber messages 20 to 1: presence must be handled at the gateway, never in the database."}
```

## API

Client-server over a persistent WebSocket (or MQTT, which Facebook Messenger used), with REST for non-realtime operations.

```text
WebSocket frames (client -> server):
  send    {client_msg_id, conversation_id, body | media_ref}
  ack     {message_id}                  (device received)
  read    {conversation_id, up_to_seq}
  sync    {conversation_id, after_seq}  (after reconnect)
Server -> client:
  message {message_id, conversation_id, seq, sender, body, ts}
  receipt {conversation_id, message_id, status: delivered|read, by_user}
  ack     {client_msg_id, message_id, seq}   (server accepted = single tick)

REST:
  POST /v1/conversations {member_ids}       GET /v1/conversations?cursor=
  POST /v1/media/uploads -> presigned URL   GET /v1/conversations/{id}/messages?before_seq=
```

## Data model

```text
 messages (Cassandra/ScyllaDB/HBase):
   PRIMARY KEY ((conversation_id, bucket), seq)   -- seq per conversation
   columns: message_id, sender_id, body/media_ref, created_at

 conversations:   conversation_id | type (1:1/group) | created_at
 members:         (conversation_id, user_id) | role | last_read_seq | last_delivered_seq
 user_inbox:      (user_id) -> conversation_id ordered by last_activity   (for chat list)
 connection registry (Redis): user_id -> [(device_id, gateway_id)]   TTL via heartbeat
 presence (Redis): presence:{user_id} -> last_seen, TTL
```

The per-conversation sequence number gives ordering and makes sync simple ("give me messages after seq 1042").

## High-level design

```diagram
{"type":"flow","title":"Chat: persist, then route to the recipient's gateway","gap":[170,104],"nodes":[
 {"id":"a","label":"Alice's phone","kind":"actor","col":0,"row":0},
 {"id":"g1","label":"Gateway G1","sub":"WebSocket","col":0,"row":1},
 {"id":"k","label":"Kafka","sub":"indexing","kind":"queue","col":0,"row":2.2},
 {"id":"cs","label":"Chat service","sub":"seq, persist, route","col":1,"row":2.2,"hl":true},
 {"id":"b","label":"Bob's phone","kind":"actor","col":2,"row":0},
 {"id":"g7","label":"Gateway G7","sub":"WebSocket","col":2,"row":1},
 {"id":"ms","label":"Message store","sub":"(conv, bucket), seq","kind":"store","col":0,"row":3.5},
 {"id":"reg","label":"Connection registry","sub":"Redis: user → gateway","kind":"cache","col":1,"row":3.5},
 {"id":"push","label":"APNs / FCM","sub":"if offline","kind":"external","col":2,"row":3.5}],
 "edges":[{"from":"a","to":"g1","label":"wss"},{"from":"g1","to":"cs","label":"send"},{"from":"cs","to":"ms","label":"1. persist"},
 {"from":"cs","to":"reg","label":"2. lookup"},{"from":"cs","to":"g7","label":"3. route"},{"from":"g7","to":"b","label":"push"},
 {"from":"cs","to":"push","label":"offline","style":"dashed"},{"from":"cs","to":"k","style":"dashed"}],
 "groups":[{"label":"Sender side","nodes":["a","g1"]},{"label":"Recipient side","nodes":["b","g7"]}],
 "caption":"Persist first (the store is the truth), then deliver: live via the recipient's gateway, or a push notification plus sync later."}
```

> [!DEF] Presigned URL
> A time-limited URL, signed by the server with its storage credentials, that lets a client upload or download one specific object directly to or from object storage (such as S3) without the bytes passing through the application servers.

Media: the client uploads to object storage (S3) via a presigned URL, sends `media_ref` in the message, and recipients fetch it via the CDN.

```diagram
{"type":"sequence","title":"Send a message with delivery and read receipts","actors":["Alice","Server","Bob"],"gap":170,"reveal":true,"messages":[
 {"from":"Alice","to":"Server","label":"send {client_msg_id, body}","why":"The client generates client_msg_id so retries can be de-duplicated."},
 {"from":"Server","to":"Server","label":"dedupe, seq=1043, persist","why":"One owner assigns the next per-conversation seq and writes the message durably."},
 {"from":"Server","to":"Alice","label":"ack seq=1043  (✓ sent)","why":"Single tick = persisted on the server. Alice stops retrying."},
 {"from":"Server","to":"Bob","label":"message seq=1043","why":"The registry says Bob is on gateway G7; the message is pushed over his socket."},
 {"from":"Bob","to":"Server","label":"ack 1043","why":"Bob's device confirms; server sets last_delivered_seq = 1043."},
 {"from":"Server","to":"Alice","label":"delivered  (✓✓)","why":"Double tick = reached the recipient's device."},
 {"divider":"Bob opens the chat"},
 {"from":"Bob","to":"Server","label":"read up_to_seq=1043","why":"One frame marks everything up to 1043 as read: cheap even after 100 messages."},
 {"from":"Server","to":"Alice","label":"read  (blue ✓✓)","hl":true,"why":"Read receipt; privacy settings can suppress it."},
 {"divider":"if Bob had been offline"},
 {"from":"Bob","to":"Server","label":"sync after_seq=1040","why":"On reconnect the client asks for everything after its last seq per conversation."},
 {"from":"Server","to":"Bob","label":"messages 1041..1043","why":"Missed pushes are harmless: sync from the store closes every gap."}]}
```

## Key decisions

> [!DEF] End-to-end encryption (E2E encryption)
> Encryption where only the sender's and recipients' devices hold the keys, so every server in between, including the chat provider's own, stores and forwards only unreadable ciphertext.

> [!KEY] Persistent connections through a gateway tier
> **Choice:** WebSocket (or MQTT) to gateways that hold about 500K connections each; a Redis registry maps user/device to gateway. **Why:** server-initiated delivery in milliseconds without polling. **Cost:** stateful connections make deploys and gateway crashes cause reconnect storms (use jittered backoff).

> [!KEY] Per-conversation sequence numbers
> **Choice:** one owner (shard by conversation_id) assigns a monotonically increasing seq. **Why:** total order within a chat independent of device clocks, and trivial sync ("after seq N"). **Cost:** a single serialisation point per conversation (fine; one chat is never 10K msg/s).

> [!KEY] Store first, push second
> **Choice:** persist before acking or delivering; treat pushes as best effort. **Why:** no message loss even if sockets drop; recovery is the same code path as reconnect. **Cost:** a durable write on the latency path (a few ms in a wide-column store).

> [!KEY] Wide-column message store
> **Choice:** Cassandra/ScyllaDB/HBase keyed by (conversation_id, bucket), clustered by seq. **Why:** 230K writes/s, append-only, range reads by conversation. **Cost:** no ad-hoc queries; search needs a separate index (impossible server-side with E2E encryption).

## Deep dives

### 1. Message flow and delivery guarantees

1. Sender's client generates client_msg_id (for dedupe) and sends over WebSocket.
2. Chat service assigns seq (per-conversation counter: e.g. atomic increment in Redis or a per-conversation owner shard), persists the message, then acks the sender with seq. Single tick = persisted on server.
3. Service looks up recipient devices and pushes to their gateways.
4. Recipient device acks; server updates last_delivered_seq and sends a "delivered" receipt to the sender (double tick).
5. When the recipient opens the chat, client sends read up_to_seq; server updates last_read_seq and notifies sender (read receipt).

Reliability: the sender retries until acked; the client_msg_id makes retries idempotent (server dedupes). The recipient may miss pushes (socket dropped), so on reconnect it syncs: "for each conversation, messages after my last seq". The durable store is the source of truth; pushes are an optimisation.

```diagram
{"type":"array","title":"Bob's view of one conversation (by seq)","rows":[{"label":"seq","cells":[1040,1041,1042,1043,1044,1045],"indices":false}],
 "steps":[
  {"rows":[{"label":"seq","cells":[1040,1041,1042,1043,1044,1045],"indices":false,"ok":[0],"dim":[1,2,3,4,5]}],"pointers":[{"at":0,"label":"delivered, read"}],"note":"Bob's phone has everything up to 1040, then loses its connection."},
  {"rows":[{"label":"seq","cells":[1040,1041,1042,1043,1044,1045],"indices":false,"ok":[0],"bad":[1,2,3],"dim":[4,5]}],"pointers":[{"at":0,"label":"delivered"}],"note":"1041-1043 are persisted on the server, but the pushes to Bob fail (socket dead). Nothing is lost: the store has them."},
  {"rows":[{"label":"seq","cells":[1040,1041,1042,1043,1044,1045],"indices":false,"ok":[0,1,2,3],"dim":[4,5]}],"pointers":[{"at":3,"label":"delivered"},{"at":0,"label":"read"}],"note":"Bob reconnects and sends sync after_seq=1040; he receives 1041-1043 and acks, so delivered moves to 1043."},
  {"rows":[{"label":"seq","cells":[1040,1041,1042,1043,1044,1045],"indices":false,"ok":[0,1,2,3,4,5],"hl":[4,5]}],"pointers":[{"at":5,"label":"delivered, read"}],"note":"New messages arrive live; Bob opens the chat and one read up_to_seq=1045 frame updates both pointers."}]}
```

### 2. Ordering

Global ordering is unnecessary; per-conversation ordering is required. A single sequence per conversation, assigned at one place, provides total order within the conversation. Route all writes for a conversation to the same partition (e.g. Kafka partition or service shard by conversation_id) to make seq assignment simple and consistent. Clients display by seq, not by device timestamps (device clocks are wrong).

### 3. Group chat fan-out

For a group of 200: persist the message once (keyed by conversation), then fan out delivery to members' online devices, grouping recipients by gateway. Offline members get push notifications (possibly collapsed) and sync later. Per-member read receipts in big groups are expensive: aggregate ("read by 37") and update lazily.

Very large groups/channels (100K+ members) switch to a pull model, like a feed: members fetch on open; only notifications are pushed.

### 4. Presence

Heartbeats every 30 s refresh a TTL key; expiry means offline and last_seen = last heartbeat. Presence changes are only sent to contacts who are online and have that chat open (subscribe on demand), and debounced to avoid flapping. Privacy settings control who sees last seen.

### 5. Storage choice

Write-heavy (230K/s), append-only, read by conversation in seq order: wide-column store with partition key (conversation_id, bucket) and clustering by seq. Discord stores trillions of messages this way (moved from Cassandra to ScyllaDB); Facebook Messenger used HBase. Bucketing (e.g. by seq range or time) bounds partition size for long-lived conversations.

## Pitfalls

> [!PITFALL] Ordering by timestamps
> Device clocks are wrong and server clocks across shards skew. Sorting by `created_at` shows replies before questions. Order by the per-conversation seq.

> [!PITFALL] Treating the push as the delivery guarantee
> If your only path to the recipient is "push over the socket", a dropped connection loses messages. The guarantee must come from durable storage + sync on reconnect.

> [!PITFALL] Presence in the database
> 5M heartbeats/s written to a database is a self-inflicted outage. Keep presence in gateway memory/Redis with TTLs, and only publish changes to interested, online contacts.

> [!DEEP] How WhatsApp, Discord and Messenger built it
> - **WhatsApp** ran Erlang on FreeBSD and publicly reported about 2 million concurrent TCP connections on a single server (2012). End-to-end encryption uses the Signal protocol (rolled out to all users in 2016). For multi-device (2021) every device has its own identity key, and the sender's client encrypts each message separately for every device of every recipient (client-side fan-out), so the server still sees only ciphertext.
> - **Discord** ("How Discord stores billions of messages", 2017) used Cassandra with partition key `(channel_id, bucket)`, where a bucket is a fixed 10-day time window, clustered by Snowflake message ID. In 2022-2023 ("How Discord stores trillions of messages") they moved to ScyllaDB and added Rust "data services" that coalesce concurrent reads of the same hot channel into one database query; p99 read latency fell from 40-125 ms to about 15 ms.
> - **Facebook Messenger** used MQTT for efficient mobile connections, and its 2014 redesign ("Iris") gave each user a totally ordered queue of updates with a sequence number per device position, so clients sync by asking for "everything after my position": the same idea as per-conversation seq, at the user level.
> - **Slack** routes each channel to a stateful "channel server" chosen by consistent hashing, with gateway servers holding client WebSockets and subscribing to the channels their users are in.

## Bottlenecks & follow-ups

- "End-to-end encryption?" With the Signal protocol (WhatsApp), the server stores only ciphertext; keys live on devices. Server can't search or index content; multi-device needs per-device encryption (sender encrypts for each device).
- "User has phone and laptop?" Registry stores all devices; deliver to each; each device syncs by seq independently.
- "Gateway server crashes?" Clients reconnect (jittered backoff) to another gateway, re-register, and sync missed messages.
- "Hot group?" Partition by conversation still concentrates load; acceptable up to group limits; big broadcast channels use the pull model.
- "Message search?" Index into Elasticsearch asynchronously from Kafka (not possible with E2E encryption, where search is on-device).

> [!INTERVIEW] Likely follow-ups
> - "Exactly-once display?" At-least-once delivery + client dedupe by message_id/seq gives effectively-once on screen.
> - "Deploy gateways without dropping 150M sockets?" Drain gradually: stop accepting new connections, ask clients to reconnect elsewhere with jitter, then shut down.
> - "Typing indicators?" Ephemeral, never persisted, sent only to open-chat subscribers, throttled to one every few seconds.

> [!REMEMBER]
> - Persist with a per-conversation seq, ack the sender, then route via the connection registry; offline means push notification + sync later.
> - Receipts are pointers: last_delivered_seq and last_read_seq per member.
> - Store first, push second: reconnect sync ("after my seq") is what guarantees no loss.

### Check yourself
- What do single tick, double tick, and read receipts mean in terms of the system? :: Persisted on server (sender acked), delivered to recipient device (device ack), read (client reported last_read_seq).
- How does a client recover messages missed while disconnected? :: On reconnect, it syncs each conversation from its last received seq; the store is the source of truth.
- Why use per-conversation sequence numbers rather than timestamps? :: They give a single total order within the conversation independent of device clock skew and simplify sync.
- Why is a wide-column store a good fit for messages? :: High write throughput, append-only data, and reads by conversation in order via partition + clustering keys.
- How are sender retries made idempotent? :: Client generates a client_msg_id; the server dedupes on it.

### Flashcards
- Chat delivery model :: Persist first, then push via WebSocket if online, else push notification; clients sync by seq.
- Connection registry :: user_id -> devices and gateway IDs, in Redis with TTL.
- Chat message partition key :: (conversation_id, bucket) with clustering by seq.
- Group chat write :: Store message once per conversation; fan out delivery to members' devices.
- Large broadcast channel model :: Pull on open (like a feed) plus notifications, not per-member push.
- E2E encryption impact :: Server stores ciphertext only; no server-side search; per-device key handling.
- client_msg_id :: Client-generated ID for deduplicating retried sends.

# Case study: video streaming (YouTube / Netflix)
<!-- mins: 17 | tags: case-study, video, transcoding, cdn -->

> [!TLDR]
> Uploads go straight to object storage via presigned multipart URLs, then an orchestrator splits each video at keyframes and transcodes chunks × renditions in parallel into HLS/DASH segments plus manifests. Playback is plain HTTP: the player fetches a manifest and then picks a bitrate per 2-10 s segment (adaptive bitrate), and a CDN with an origin shield serves about 10 Tbps of egress. Storage and egress dominate cost, so encoding effort scales with popularity.

> [!DEF] Transcoding
> Converting a video from its uploaded format into other encodings (different codecs, resolutions and bitrates) by decoding it and re-compressing it, so it can play efficiently on many devices and network speeds. Each output version is called a rendition.

> [!DEF] Adaptive bitrate streaming (ABR)
> A playback method where the video is stored as short segments at several quality levels and the player chooses, segment by segment, the highest quality its current bandwidth and buffer can sustain, dropping quality rather than pausing to rebuffer.

> [!DEF] HLS and DASH
> The two main standards for adaptive streaming over plain HTTP: HTTP Live Streaming (HLS, from Apple, .m3u8 playlists) and MPEG-DASH (.mpd manifests). Both describe each rendition as a list of segment URLs in a text manifest that the player reads first.

> [!DEF] Content delivery network (CDN)
> A network of cache servers placed in many locations close to users that store copies of content (video segments, images, files) and serve them from nearby, so requests rarely travel back to the origin servers.

## Requirements

- **Upload:** creators upload videos (up to several GB); processing can take minutes (eventual availability is fine).
- **Playback:** stream on many devices and network conditions, with seeking; fast start (under 2 s), minimal rebuffering, adapting to bandwidth.
- **Metadata:** title, description, thumbnails; view counts.
- **Out of scope:** comments, recommendations (mention briefly), live streaming.
- **Non-functional:** massive read scale; highly available streaming; cost efficiency (storage and egress dominate).

## Estimates

- Uploads: 500K videos/day, average 10 minutes, raw 1 GB each = 500 TB/day raw. YouTube publicly cited hundreds of hours uploaded per minute, so this order is realistic.
- Transcoded renditions: about 6 resolutions x multiple codecs; total often comparable to or larger than the source. Assume 1.5x raw: 750 TB/day stored, about 270 PB/year (before replication). Storage tiering matters.
- Views: 1B views/day, average 5 minutes watched at about 3 Mbps = 1B x 300 s x 3 Mb = 9 x 10^17 bits/day, about 10 Tbps average egress. Only a global CDN can serve this.
- Metadata: 500K/day x 5 KB, tiny by comparison.

```diagram
{"type":"matrix","title":"Video platform numbers","rows":["Raw uploads","Renditions","Per year","Egress","Metadata"],"cols":["Value","How"],
 "values":[["500 TB/day","500K × 1 GB"],["750 TB/day","1.5 × raw"],["≈ 270 PB","750 TB × 365"],["≈ 10 Tbps avg","1B × 300 s × 3 Mbps"],["2.5 GB/day","500K × 5 KB"]],
 "hl":[[3,0]],"caption":"Egress is the number that forces a CDN; storage is the number that forces tiering."}
```

## API

```text
POST /v1/videos {title, description, size, content_type} -> {video_id, upload_id, part_urls[]}
POST /v1/videos/{id}/upload-complete {parts[]}           -> 202 (processing)
GET  /v1/videos/{id}                                      -> {metadata, status, manifest_url, thumbnails}
GET  {cdn}/videos/{id}/master.m3u8                        -> HLS master playlist
GET  {cdn}/videos/{id}/720p/seg_00042.m4s                 -> media segment
POST /v1/videos/{id}/views {position, watch_time}         -> 204 (analytics, batched)
```

## Data model

```text
 videos (SQL, sharded by video_id): video_id | owner_id | title | description | status
                                    (UPLOADING/PROCESSING/READY/FAILED) | duration | created_at
 renditions: video_id | resolution | codec | bitrate | manifest_path | storage_tier
 view_counts: counter service (Redis + periodic flush), eventually consistent
 Object storage: raw/{video_id}/source ; processed/{video_id}/{rendition}/seg_N.m4s ; manifests
```

## High-level design

```diagram
{"type":"flow","title":"Upload pipeline and playback path","gap":[170,104],"nodes":[
 {"id":"c","label":"Creator","kind":"actor","col":0,"row":0},
 {"id":"u","label":"Upload API","sub":"presigned parts","col":0,"row":1},
 {"id":"raw","label":"Raw bucket","sub":"object storage","kind":"store","col":0,"row":2.2},
 {"id":"k","label":"Kafka","sub":"uploaded","kind":"queue","col":1,"row":2.2},
 {"id":"t","label":"Transcode DAG","sub":"chunk × rendition","col":1,"row":3.4},
 {"id":"v","label":"Viewer","kind":"actor","col":2,"row":0},
 {"id":"e","label":"CDN edge","sub":"segments, manifests","kind":"cache","col":2,"row":1,"hl":true},
 {"id":"s","label":"Origin shield","sub":"regional cache","kind":"cache","col":2,"row":2.2},
 {"id":"p","label":"Processed bucket","sub":"HLS / DASH","kind":"store","col":2,"row":3.4}],
 "edges":[{"from":"c","to":"u","label":"multipart"},{"from":"u","to":"raw","label":"parts"},{"from":"u","to":"k","label":"complete","style":"dashed"},
 {"from":"k","to":"t","style":"dashed"},{"from":"t","to":"raw","label":"read"},{"from":"t","to":"p"},
 {"from":"v","to":"e","label":"GET segment"},{"from":"e","to":"s","label":"miss"},{"from":"s","to":"p","label":"miss"}],
 "groups":[{"label":"Upload path","nodes":["c","u","raw"]},{"label":"Playback path","nodes":["v","e","s"]}],
 "caption":"Bytes never pass through app servers: uploads go to object storage, plays come from the CDN, and only misses reach the origin."}
```

> [!DEF] Keyframe and group of pictures (GOP)
> A keyframe is a video frame stored as a complete image; the frames after it are stored only as changes from earlier frames. A GOP is one keyframe plus its dependent frames, so a video can be cut and decoded independently only at keyframe boundaries.

> [!DEF] Origin shield
> A middle caching layer between a CDN's many edge servers and the origin: edge misses go to the shield first, so the origin sees at most one request per object instead of one per edge.

The transcoding orchestrator splits the source into chunks (e.g. 10 s, GOP-aligned), transcodes each chunk × rendition on a CPU/GPU fleet in parallel, packages HLS/DASH segments + manifests, generates thumbnails, runs content moderation and copyright fingerprinting, writes to the processed bucket, sets status = READY and notifies the creator. For playback, the app gets metadata, the manifest URL and a signed CDN token from the API; the player then picks a bitrate per segment (ABR) based on throughput and buffer.

```diagram
{"type":"sequence","title":"Playback with adaptive bitrate","actors":["Player","API","CDN"],"gap":170,"reveal":true,"messages":[
 {"from":"Player","to":"API","label":"GET /videos/{id}","why":"Metadata, status and the manifest URL."},
 {"from":"API","to":"Player","label":"manifest URL + signed token","style":"dashed","why":"The token lets the CDN enforce access without calling back to us."},
 {"from":"Player","to":"CDN","label":"GET master.m3u8","why":"The master playlist lists every rendition and its bitrate."},
 {"from":"CDN","to":"Player","label":"240p ... 1080p ladder","style":"dashed","why":"Usually an edge cache hit."},
 {"from":"Player","to":"CDN","label":"GET 480p/seg_0","why":"Start conservatively so the first frame appears in under 2 s."},
 {"from":"Player","to":"Player","label":"8 Mbps, buffer 12 s","why":"Measure download throughput and how many seconds are buffered."},
 {"from":"Player","to":"CDN","label":"GET 1080p/seg_3","why":"Plenty of headroom: ramp up."},
 {"divider":"network drops to 2 Mbps"},
 {"from":"Player","to":"Player","label":"buffer draining","why":"1080p (6 Mbps) now downloads slower than real time."},
 {"from":"Player","to":"CDN","label":"GET 480p/seg_7","hl":true,"why":"Step down before the buffer empties: lower quality instead of a stall."},
 {"from":"Player","to":"API","label":"POST views (batched)","style":"dashed","why":"Watch-time events are batched and sent asynchronously."}]}
```

## Key decisions

> [!KEY] Direct-to-object-storage uploads
> **Choice:** presigned multipart URLs; the API only creates the record and receives "complete". **Why:** gigabytes never touch app servers; parts retry independently on flaky networks. **Cost:** you must clean up abandoned multipart uploads and validate files after the fact.

> [!KEY] Chunked, parallel transcoding as a DAG
> **Choice:** split at keyframes, fan out chunk × rendition tasks, stitch and package. **Why:** a 1-hour 4K encode drops from hours to minutes; failed chunks retry alone. **Cost:** an orchestrator to run, and chunk boundaries need care for quality and audio sync.

> [!KEY] Segmented HTTP streaming (HLS/DASH) with ABR
> **Choice:** 2-10 s segments per rendition, manifest-driven, player-side bitrate choice. **Why:** works through any CDN and adapts per segment. **Cost:** many small objects; segment length trades startup/seek speed against request overhead.

> [!KEY] CDN with an origin shield
> **Choice:** edges → regional shield → object storage origin. **Why:** 10 Tbps can only come from the edge; the shield collapses many edge misses into one origin fetch. **Cost:** egress bills dominate; long-tail videos have poor hit rates.

## Deep dives

### 1. Transcoding pipeline

Why transcode: devices need different codecs (H.264 for compatibility, VP9/AV1/HEVC for efficiency) and resolutions (240p to 4K); raw uploads are huge and in arbitrary formats.

Parallelism: transcoding a 1-hour 4K video serially takes hours. Split at keyframe (GOP) boundaries into chunks, transcode chunks in parallel across many workers, then stitch. A DAG orchestrator (Netflix described its own; generic options include Temporal or Step Functions) tracks tasks, retries failed chunks, and is idempotent per (video, chunk, rendition).

Cost control: transcode popular content into more codecs (expensive AV1 encodes pay off for videos with many views); long-tail videos get fewer renditions, possibly on demand.

```diagram
{"type":"timeline","title":"Serial vs chunked transcoding (60-min video)","lanes":["serial","worker 1","worker 2","worker 3"],"unit":"minutes","max":64,"tick":10,"width":380,"spans":[
 {"lane":"serial","start":0,"end":60,"label":"one long encode"},
 {"lane":"worker 1","start":0,"end":10,"label":"c1"},{"lane":"worker 1","start":10,"end":20,"label":"c4"},
 {"lane":"worker 2","start":0,"end":10,"label":"c2"},{"lane":"worker 2","start":10,"end":20,"label":"c5"},
 {"lane":"worker 3","start":0,"end":10,"label":"c3"},{"lane":"worker 3","start":10,"end":20,"label":"c6","hl":true}],
 "markers":[{"at":21,"label":"stitch"}],
 "caption":"Six GOP-aligned chunks on three workers finish in a third of the time; with hundreds of workers, wall time approaches one chunk's encode time."}
```

### 2. Adaptive bitrate streaming (ABR)

Each rendition is split into small segments (2-10 s). A manifest (HLS .m3u8 or MPEG-DASH .mpd) lists renditions and segment URLs.

```text
 master.m3u8
   240p  400 kbps  -> 240p/index.m3u8 -> seg_0, seg_1, ...
   480p  1.2 Mbps  -> 480p/index.m3u8
   720p  3 Mbps    -> 720p/index.m3u8
   1080p 6 Mbps    -> 1080p/index.m3u8
```

The player downloads segments over plain HTTP, measures throughput and buffer level, and picks the bitrate for the next segment. On a slow network it drops to 480p instead of stalling. Start with a lower bitrate for fast startup, then ramp up. Because segments are plain HTTP objects, any CDN can cache them.

```diagram
{"type":"bars","title":"A typical bitrate ladder (H.264)","unit":"Mbps","width":260,"items":[
 {"label":"240p","value":0.4},{"label":"360p","value":0.8},{"label":"480p","value":1.2},
 {"label":"720p","value":3,"hl":true},{"label":"1080p","value":6},{"label":"4K","value":16}]}
```

The player climbs this ladder while throughput and buffer allow and steps down before the buffer empties. Newer codecs (VP9, HEVC, AV1) reach the same quality at roughly 30-50% lower bitrates, which is why they are worth encoding for popular titles.

### 3. CDN strategy

- Popular videos: a small fraction of videos get most views, so edge caches have high hit rates.
- Netflix Open Connect: appliances inside ISPs pre-filled overnight with predicted popular titles (push). Netflix's catalogue is relatively small and predictable, so push works.
- YouTube: huge long-tail catalogue; Google's edge caches (Google Global Cache) pull on demand, with popular content replicated widely.
- Long tail: serve from regional caches or origin; acceptable slightly slower start.
- Signed URLs/tokens prevent hotlinking and enforce access; DRM (Widevine, FairPlay, PlayReady) for licensed content.

### 4. View counts and metadata scale

View events are high volume: batch from clients, send to Kafka, aggregate in a stream job, update counters in Redis and flush to the DB periodically. Display counts are approximate and slightly delayed. Metadata reads are cached heavily (CDN for public metadata, Redis).

## Pitfalls

> [!PITFALL] Streaming through your app servers
> Proxying uploads or video bytes through the API tier wastes bandwidth and caps scale at your fleet. Uploads go to object storage; playback goes to the CDN.

> [!PITFALL] One giant file per resolution
> Without segments there is no per-segment bitrate switching, seeking means range requests on huge objects, and caches work poorly. Segment everything.

> [!PITFALL] Encoding every video into every codec
> AV1 encodes can cost many times the CPU of H.264. Most uploads get few views; encode the long tail cheaply and spend compute where the views are.

> [!DEEP] How Netflix and YouTube actually do it
> - **Per-title encoding** (Netflix tech blog, 2015): instead of one fixed bitrate ladder, Netflix computes a ladder per title from its complexity (a cartoon needs far fewer bits than an action film for the same quality). Later "shot-based" encoding (the Dynamic Optimizer, 2018) chooses settings per shot, judged by **VMAF**, Netflix's open-source perceptual quality metric (2016).
> - **Netflix Open Connect** puts Netflix-owned cache appliances (OCAs) inside ISP networks and at internet exchanges, filled with predicted popular content during off-peak hours; the control plane steers each client to the best OCA.
> - **YouTube's Argos VCU** (2021) is a custom video-transcoding chip; Google reported 20-33x better compute efficiency than its previous optimised CPU setup, which made broad VP9/AV1 encoding affordable.
> - **ABR research:** buffer-based adaptation (Huang et al., SIGCOMM 2014, run on Netflix traffic) chooses bitrate mostly from buffer occupancy and reduced rebuffering versus throughput-based rules; MPC (Yin et al., SIGCOMM 2015) and Pensieve (Mao et al., SIGCOMM 2017, reinforcement learning) optimise a combined quality-of-experience score.
> - **CMAF** (Common Media Application Format) packages fragmented MP4 segments that both HLS and DASH can reference, so one set of files serves Apple and non-Apple players and halves CDN cache footprint.

## Bottlenecks & follow-ups

- "Upload over flaky mobile network?" Resumable multipart uploads with per-part retries.
- "Transcoding backlog?" Queue-based autoscaling of workers; prioritise by creator/popularity; spot instances for cost.
- "Viral new video?" CDN request collapsing and origin shield prevent origin overload; pre-push to edges if predicted.
- "Storage cost?" Lifecycle tiering of raw sources and rarely watched renditions to cold storage; delete raw after processing if policy allows.
- "Live streaming?" Similar segmenting, but low-latency ingest (RTMP/SRT), real-time transcoding, and short segments/LL-HLS.

> [!INTERVIEW] Likely follow-ups
> - "Thumbnails at scale?" Extract candidates during transcoding, pick with a model, A/B test; serve via the same CDN.
> - "Resume where I left off?" Store the last position per (user, video) on a heartbeat; read it on play.
> - "Region-restricted content?" Encode once; enforce with signed tokens/geo checks at the CDN and DRM licences.

> [!REMEMBER]
> - Upload to object storage, transcode chunk × rendition in parallel, package into HLS/DASH segments + manifests.
> - The player picks a bitrate per segment from throughput and buffer (ABR); everything is plain HTTP, so CDNs cache it.
> - Egress and storage dominate cost: CDN + origin shield, tiered storage, encoding effort proportional to popularity.

### Check yourself
- Why are videos split into short segments? :: Enables adaptive bitrate switching per segment, seeking, parallel CDN caching over plain HTTP.
- How does chunked parallel transcoding speed up processing? :: The source is split at keyframes and chunks are transcoded concurrently across many workers, then stitched.
- What does an ABR player use to choose the next segment's bitrate? :: Measured throughput and current buffer level.
- Why does Netflix push content to ISP appliances while YouTube mostly pulls? :: Netflix's catalogue is smaller and demand predictable; YouTube's long tail is huge and unpredictable.
- What dominates cost in video systems? :: Storage of renditions and CDN egress bandwidth (plus transcoding compute).

### Flashcards
- HLS / DASH :: HTTP-based adaptive streaming formats using manifests and short media segments.
- Adaptive bitrate (ABR) :: Player switches between renditions per segment based on bandwidth and buffer.
- GOP-aligned chunking :: Splitting video at keyframes so chunks can be transcoded independently.
- Rendition :: One encoding of a video at a specific resolution, codec, and bitrate.
- Origin shield :: Mid-tier cache that collapses edge misses to protect the origin.
- Video egress estimate method :: Views x seconds watched x bitrate.
- View counts at scale :: Batch events to Kafka, aggregate in stream, buffer in Redis, eventually consistent display.

# Case study: ride hailing (Uber / Lyft)
<!-- mins: 18 | tags: case-study, geospatial, matching, real-time -->

> [!TLDR]
> Drivers stream locations every 4 s (250K/s) into an in-memory geo index sharded by city that maps each H3/geohash cell to its available drivers. A ride request triggers a per-city matching service: look up the pickup cell and neighbouring rings, rank candidates by road ETA, atomically lock one driver (AVAILABLE -> OFFERED) and send a timed offer, falling back to the next on decline. Trips are durable and idempotent; locations are ephemeral; riders watch the driver over a WebSocket.

> [!DEF] Geospatial index
> A data structure that organises items by their location on a map so "what is near this point?" can be answered by looking at a few small areas instead of scanning everything.

> [!DEF] Geohash
> A way to encode a latitude/longitude as a short string by repeatedly halving the map; each added character narrows the point to a smaller rectangle, so nearby places usually share a prefix.
> *Example:* a 6-character geohash identifies a cell of about 1.2 km x 0.6 km.

> [!DEF] H3
> Uber's open-source system that covers the Earth with hexagonal cells at 16 sizes (resolutions); every hexagon has 6 neighbours at equal distance, which makes "this cell plus the cells within k steps" (a k-ring) a clean nearby search.

## Requirements

- **Functional:** riders request a ride from pickup to dropoff and see ETA and price estimate; nearby available drivers receive the request, one accepts, the rider is matched; live driver location during pickup and trip; lifecycle requested, matched, arriving, in progress, completed, paid.
- **Latency:** low-latency matching (within seconds).
- **Availability:** high, especially for location ingest and matching.
- **Consistency:** a driver must not be assigned two rides simultaneously; a ride must not be matched to two drivers.
- **Scale:** global, but naturally partitioned by city.

## Estimates

- Active drivers at peak: 1M, sending location every 4 s = 250K location updates/s.
- Rides: 20M/day, about 230/s average, perhaps 2K/s peak globally; each request triggers a geospatial query.
- Location payload: about 100 bytes; 250K/s x 100 B = 25 MB/s ingest. Storing all location history: 25 MB/s x 86,400 = about 2 TB/day (archived for analytics, not kept in the hot path).
- Current-location index: 1M drivers x about 100 bytes = 100 MB: fits in memory easily (sharded by city for throughput and isolation).

```diagram
{"type":"matrix","title":"Ride hailing numbers","rows":["Location updates","Ride requests","Ingest","History","Hot index"],"cols":["Value","How"],
 "values":[["250K/s","1M drivers ÷ 4 s"],["230/s avg, 2K/s peak","20M ÷ 86,400"],["25 MB/s","250K/s × 100 B"],["≈ 2 TB/day","25 MB/s × 86,400"],["≈ 100 MB","1M × 100 B"]],
 "hl":[[0,0]],"caption":"Location writes outnumber ride requests 1,000 to 1, yet the whole live index fits in RAM."}
```

## API

```text
Driver app (persistent connection or frequent HTTP):
  PUT  /v1/drivers/me/location {lat, lng, heading, speed, ts}    every ~4 s
  PUT  /v1/drivers/me/status {available | offline}
  POST /v1/offers/{offer_id}/accept | /decline

Rider app:
  POST /v1/rides/estimate {pickup, dropoff, product}  -> {price, eta, quote_id}
  POST /v1/rides {quote_id}  Idempotency-Key           -> 201 {ride_id, status:"MATCHING"}
  GET  /v1/rides/{id}  (+ WebSocket/SSE for live updates: driver location, status)
  POST /v1/rides/{id}/cancel
```

## Data model

```text
 Hot, in-memory (Redis or custom service, sharded by city/region):
   driver_loc:{driver_id} -> {lat, lng, ts, status, cell}
   cell:{h3_or_geohash} -> set of available driver_ids
 Durable (SQL, sharded by city or ride_id):
   rides: ride_id | rider_id | driver_id | status | pickup | dropoff | price | timestamps
   drivers: driver_id | vehicle | rating | current_ride_id | status
 Analytics: location stream -> Kafka -> data lake
```

## High-level design

```diagram
{"type":"flow","title":"Location ingest and ride matching","gap":[170,104],"nodes":[
 {"id":"d","label":"Driver app","kind":"actor","col":0,"row":0},
 {"id":"l","label":"Location svc","sub":"250K/s","col":0,"row":1},
 {"id":"k","label":"Kafka","sub":"history","kind":"queue","col":1,"row":1},
 {"id":"g","label":"Geo index","sub":"H3 cell → drivers","kind":"cache","col":0,"row":3.4},
 {"id":"r","label":"Rider app","kind":"actor","col":2,"row":0},
 {"id":"rs","label":"Ride service","sub":"idempotent","col":2,"row":1},
 {"id":"db","label":"Rides DB","sub":"by city / ride","kind":"store","col":2,"row":2.2},
 {"id":"m","label":"Matching","sub":"one owner per city","col":1,"row":2.2,"hl":true},
 {"id":"eta","label":"Routing / ETA","sub":"road graph","kind":"external","col":1,"row":3.4},
 {"id":"lk","label":"Driver state","sub":"conditional update","kind":"cache","col":2,"row":3.4}],
 "edges":[{"from":"d","to":"l","label":"loc / 4 s"},{"from":"l","to":"k","style":"dashed"},{"from":"l","to":"g","label":"update cell"},
 {"from":"r","to":"rs","label":"request"},{"from":"rs","to":"db","label":"create"},{"from":"rs","to":"m","label":"match"},
 {"from":"m","to":"g","label":"1. nearby"},{"from":"m","to":"eta","label":"2. ETA"},{"from":"m","to":"lk","label":"3. lock"}],
 "groups":[{"label":"Location ingest","nodes":["d","l"]},{"label":"Ride request","nodes":["r","rs","db"]}],
 "caption":"Locations live only in memory (history goes to Kafka); matching reads the geo index, ranks by ETA and locks one driver atomically."}
```

> [!DEF] Publish/subscribe (pub/sub)
> A messaging pattern where senders publish messages to a named channel (topic) without knowing who receives them, and every subscriber to that channel gets a copy.

Ride events go to Kafka for pricing, payments, notifications and analytics. For live tracking, the location service publishes positions of drivers on active trips to the rider's notification gateway (WebSocket).

```diagram
{"type":"sequence","title":"Ride request and match","actors":["Rider","Ride svc","Matching","Driver"],"gap":112,"reveal":true,"messages":[
 {"from":"Rider","to":"Ride svc","label":"POST /rides","why":"Carries the quote_id and an Idempotency-Key, so a retry cannot create two rides."},
 {"from":"Ride svc","to":"Rider","label":"201 MATCHING","style":"dashed","why":"The rider sees a spinner; updates arrive over a WebSocket."},
 {"from":"Ride svc","to":"Matching","label":"match(ride)","why":"Routed to the matching owner for this city."},
 {"from":"Matching","to":"Matching","label":"k-ring → rank by ETA","why":"Pickup cell + neighbouring rings give ~20 candidates; the routing engine ranks them by road ETA."},
 {"from":"Matching","to":"Matching","label":"lock D1","why":"Conditional update AVAILABLE -> OFFERED; 0 rows means another ride got D1 first."},
 {"from":"Matching","to":"Driver","label":"offer (15 s)","why":"Pushed to D1's app over its persistent connection."},
 {"from":"Driver","to":"Matching","label":"decline","style":"dashed","why":"Or no answer before the timeout."},
 {"from":"Matching","to":"Driver","label":"release D1, offer D2","why":"D1 goes back to AVAILABLE; the next-best candidate is locked and offered."},
 {"from":"Driver","to":"Matching","label":"accept","why":"D2 accepts within the window."},
 {"from":"Matching","to":"Ride svc","label":"assign D2","hl":true,"why":"One transaction: ride MATCHING -> MATCHED with driver D2, driver OFFERED -> ON_TRIP. Conditional on both states."},
 {"from":"Ride svc","to":"Rider","label":"MATCHED, ETA 4 min","why":"The rider now subscribes to D2's live location."}]}
```

## Key decisions

> [!KEY] In-memory geo index sharded by city
> **Choice:** cell -> set of available drivers in RAM (Redis or a custom service), partitioned by city. **Why:** 250K ephemeral writes/s and only the latest position matters; matching is local. **Cost:** a crashed shard loses positions, but drivers repopulate it within one 4 s update cycle.

> [!KEY] Hierarchical cells (H3 or geohash) with ring expansion
> **Choice:** precompute each driver's cell; query the pickup cell plus k-rings. **Why:** nearby search becomes a few set lookups, not a scan. **Cost:** cell size tuning (too big = many candidates, too small = many lookups), and edge effects at cell borders, solved by including neighbours.

> [!KEY] Atomic driver lock before the offer
> **Choice:** conditional update (or Redis `SET NX PX`) AVAILABLE -> OFFERED for the offer window. **Why:** two riders' matchers can never offer the same driver. **Cost:** a lock held for 15 s per offer; declined drivers must be released promptly.

> [!KEY] Rank by ETA, not distance
> **Choice:** call a routing engine for the top candidates. **Why:** rivers, bridges and one-way streets make straight-line distance misleading. **Cost:** an extra service call per match (fast with precomputed road graphs).

## Deep dives

### 1. Location ingest and geospatial index

250K writes/s of ephemeral data: don't write each to a disk-based DB. Keep current locations in memory (Redis or a custom in-memory service), partitioned by city so each partition handles a bounded load. Each update: compute the cell (geohash precision 6, or H3 resolution about 8-9); if the cell changed, move the driver ID between cell sets. Publish the update to Kafka for history/analytics and for riders watching that driver.

Query: for a pickup point, take its cell plus neighbouring rings (H3 k-ring or geohash 8 neighbours), gather available drivers, filter by exact distance. Uber built H3 (hexagons) partly for this: uniform neighbour distances make ring expansion clean.

Stale locations: entries carry timestamps; drivers not updated in 30 s are treated as unavailable (TTL).

```diagram
{"type":"matrix","title":"Available drivers per cell around a pickup (P)","scale":"heat",
 "values":[[1,0,2,0,0],[0,1,0,3,1],[2,0,0,1,0],[0,4,1,0,2],[1,0,0,2,0]],
 "steps":[
  {"hl":[[2,2]],"note":"Ring 0: the pickup cell itself has 0 available drivers."},
  {"hl":[[1,1],[1,2],[1,3],[2,1],[2,2],[2,3],[3,1],[3,2],[3,3]],"note":"Ring 1 (the 8 neighbours; 6 with H3 hexagons): 1 + 3 + 1 + 4 + 1 = 10 drivers. Enough candidates, so stop expanding."},
  {"hl":[[1,3],[3,1]],"note":"Filter by exact distance, then rank by road ETA: the 4 drivers south-west may beat the 3 north-east if a bridge is in the way."}]}
```

### 2. Matching

Straight-line distance is misleading (rivers, one-way streets). Rank the nearest N candidates by road ETA from a routing service (precomputed road graphs with contraction hierarchies or similar).

Offer flow: send the offer to the best driver with a 10-15 s timeout; if declined or expired, try the next. More advanced: batch requests over a short window (a few seconds) and solve an assignment problem across many riders and drivers to minimise total wait, instead of greedy first-come matching.

### 3. Preventing double assignment

> [!DEF] Conditional update (compare-and-set, CAS)
> An atomic write that only takes effect if the current value still matches an expected value, and otherwise changes nothing and reports failure; it lets many workers race for the same record safely without holding a lock.

Two matching attempts (two riders) might pick the same driver concurrently. Use an atomic conditional update on the driver's state:

```sql
UPDATE drivers SET status = 'OFFERED', offer_ride_id = :ride
WHERE driver_id = :d AND status = 'AVAILABLE';
-- 1 row updated = we own the driver; 0 rows = someone else did, pick next
```

Or a Redis SET driver_lock:{d} ride NX PX 15000 for the offer window, followed by a conditional DB update on accept. Make matching for a city run in one partition/owner to reduce contention. Ride creation is idempotent by Idempotency-Key so a retried request doesn't create two rides.

### 4. Live tracking to the rider

During pickup and trip, the rider subscribes to the driver's location. The location service publishes updates for drivers with active rides to a pub/sub channel; the rider's notification gateway pushes via WebSocket. Client-side interpolation smooths the 4-second updates.

## Pitfalls

> [!PITFALL] Writing every GPS ping to a relational database
> 250K indexed point updates per second will crush PostGIS or MySQL. Keep current positions in memory; stream history to Kafka and a data lake.

> [!PITFALL] Greedy "nearest driver" without locking
> Two concurrent requests pick the same nearest driver and both send offers. Always show the atomic state transition (or lock) and the fallback to the next candidate.

> [!PITFALL] Forgetting stale locations
> A driver whose app died still sits in the cell set. Timestamp every entry and treat drivers silent for 30 s as unavailable.

> [!DEEP] How Uber built it
> - **H3** (Uber, open-sourced 2018) is a hierarchical hexagonal grid with 16 resolutions. Hexagons have 6 neighbours all at the same centre-to-centre distance (squares have 4 edge and 4 corner neighbours at different distances), which makes k-ring expansion, smoothing and surge-pricing aggregation cleaner. Resolution 8 cells are about 0.7 km² and resolution 9 about 0.1 km².
> - **Ringpop** (Uber, 2015) sharded in-memory dispatch state across Node.js processes with consistent hashing over SWIM gossip membership, so any process could forward a request to the owner of a driver or city cell.
> - **Phone as backup** (Matt Ranney, "Scaling Uber's Real-time Market Platform", 2015): driver apps periodically receive an encrypted digest of trip state, so after a datacenter failover the new region can rebuild in-flight trips from the phones.
> - **Batched matching:** global optimisation over a few seconds of requests (a bipartite assignment minimising total pickup ETA) beats first-come greedy matching in dense areas, at the cost of a small added delay.
> - **Alternatives:** Google's S2 cells (Hilbert curve over a cube projection) give a 1-D ordering of 2-D space, ideal for range scans in sorted stores; geohash is simpler but cells are rectangles whose size varies with latitude.

## Bottlenecks & follow-ups

- "Surge pricing?" Stream job computes supply/demand per H3 cell per minute; price multiplier per cell; quotes lock the price for a few minutes.
- "Datacenter failure mid-trip?" Trip state is durable and replicated across regions; Uber described having driver phones hold trip state to help recover. Location is ephemeral and repopulates within seconds.
- "Hot city (New Year's Eve)?" Shard large cities further by area; precompute; load shed non-essential features.
- "Payments?" Ride completion event triggers the payment service (see payment case), asynchronously and idempotently.
- "Why not a SQL geospatial query?" PostGIS can't sustain 250K updates/s of rewriting indexed points; in-memory cell maps can.

> [!INTERVIEW] Likely follow-ups
> - "Rider and driver near a city border?" Query neighbouring shards for border cells, or shard by cell ranges with overlap.
> - "Pool / shared rides?" Matching becomes route insertion: test inserting the new pickup/dropoff into existing routes within detour limits.
> - "ETA accuracy?" Road graph + live traffic + ML correction trained on actual trip times.

> [!REMEMBER]
> - 250K location updates/s go to an in-memory cell -> drivers index sharded by city; history goes to Kafka.
> - Match = pickup cell + k-rings, rank by road ETA, atomic lock AVAILABLE -> OFFERED, timed offer, fall back.
> - Ride creation is idempotent; trips are durable; locations are ephemeral and self-healing.

### Check yourself
- Why keep current driver locations in memory rather than a disk DB? :: 250K updates/s of ephemeral data; memory handles it cheaply and only the latest value matters.
- How do you find nearby drivers? :: Compute the pickup cell, gather available drivers from that cell and neighbouring cells, filter by distance, rank by ETA.
- How do you prevent one driver being offered two rides? :: Atomic conditional update or lock on driver status (AVAILABLE to OFFERED); 0 rows updated means pick another.
- Why rank by ETA rather than straight-line distance? :: Road networks make straight-line distance a poor predictor of pickup time.
- Why partition by city? :: Matching is local, load is bounded per partition, and failures are isolated.

### Flashcards
- Ride hailing location ingest :: About 1M drivers / 4 s = 250K updates/s; in-memory geo index sharded by city.
- Cell set index :: Map from geohash/H3 cell to set of available drivers; move driver on cell change.
- H3 k-ring :: All hexagons within k steps of a cell, used to expand nearby search.
- Driver offer timeout :: Offer to best driver for 10-15 s, then fall back to the next candidate.
- Batch matching :: Collect requests for a short window and solve an assignment problem to minimise total wait.
- Surge pricing input :: Supply and demand per geo cell per time window from a stream job.
- H3 vs geohash :: H3 hexagons have 6 equidistant neighbours; geohash rectangles have 8 neighbours at varying distances and distort with latitude.

# Case study: typeahead / autocomplete
<!-- mins: 15 | tags: case-study, typeahead, trie, caching -->

> [!TLDR]
> Typeahead serves the top-k completions for a prefix in well under 20 ms of server time by doing nothing expensive at request time: an offline pipeline aggregates query logs with time decay, builds a trie that stores the top-k completions at every node, and ships versioned snapshots that suggest servers load and swap atomically. Client debouncing, browser caching and CDN caching of hot prefixes absorb most of the 200K/s peak; a small streaming layer merges in fast-rising trends.

> [!DEF] Typeahead (autocomplete)
> A feature that suggests complete search queries while the user is still typing, returning the few most popular completions of the current prefix after (almost) every keystroke.
> *Example:* typing "how t" shows "how to tie a tie".

> [!DEF] Trie (prefix tree)
> A tree for strings where each edge is one character, so the path from the root to a node spells a prefix, and all strings sharing that prefix live in that node's subtree.

> [!DEF] Top-k
> The k highest-ranked items of a collection by some score, for example the 8 most popular completions of a prefix; computing it does not require sorting everything.

> [!DEF] Debouncing
> A client-side technique that waits until the user has paused for a short time (say 150 ms) before acting, so a burst of rapid keystrokes triggers one request instead of one per key.

## Requirements

- **Functional:** as the user types a prefix, return the top 5-10 completions ranked by popularity; reflect recent trends within hours (minutes for breaking news, as a stretch).
- **Optional:** personalisation, multiple languages, filtering offensive terms.
- **Latency:** under 100 ms end to end, so server time well under 20 ms.
- **Availability:** high; stale suggestions are acceptable.
- **Scale:** a large search product with about 100M DAU.

## Estimates

- 100M DAU x 10 searches/day x about 6 keystroke requests per search (with debouncing) = 6B requests/day, about 70K/s average, about 200K/s peak.
- Distinct queries worth suggesting: keep the top 100M queries. Average 20 bytes each + count = about 3-4 GB raw; a trie with top-k lists per node is larger (tens of GB), so shard or use compact structures.
- Query log ingestion: 1B searches/day logged for aggregation (about 12K/s writes into Kafka).

```diagram
{"type":"matrix","title":"Typeahead load","rows":["Suggest requests","Peak","Query corpus","Trie + top-k","Log ingest"],"cols":["Value","How"],
 "values":[["70K/s avg","100M × 10 × 6 ÷ 86,400"],["≈ 200K/s","about 3 × average"],["3-4 GB raw","100M queries × ~30 B"],["tens of GB","k refs at every node"],["≈ 12K/s","1B searches ÷ 86,400"]],
 "hl":[[1,0]],"caption":"Reads are 17x the logged searches and must be answered from memory or caches; the build runs offline."}
```

## API

```text
GET /v1/suggest?q=how%20to%20m&limit=8&lang=en  ->  {suggestions: ["how to make pancakes", ...]}
```

Response is cacheable (Cache-Control: max-age=300 or so) by prefix.

## Data model

```text
 Aggregated table (offline):  query | count_weighted (time-decayed) | lang
 Serving structure:           trie node -> top-k list of (query, score)
   or key-value:              prefix -> [top-k queries]  for prefixes up to length ~20
```

## High-level design

```diagram
{"type":"flow","title":"Offline build, online serving","gap":[170,104],"nodes":[
 {"id":"ss","label":"Search service","kind":"actor","col":0,"row":0},
 {"id":"k","label":"Kafka","sub":"query logs","kind":"queue","col":0,"row":1},
 {"id":"a","label":"Aggregator","sub":"decayed counts","col":0,"row":2.2},
 {"id":"tb","label":"Trie builder","sub":"top-k per node","col":0,"row":3.4},
 {"id":"tr","label":"Trending","sub":"Flink windows","col":1,"row":2.2},
 {"id":"sn","label":"Snapshots","sub":"versioned tries","kind":"store","col":1,"row":3.4},
 {"id":"b","label":"Browser","sub":"debounce, cache","kind":"actor","col":2,"row":0},
 {"id":"cdn","label":"CDN edge","sub":"by prefix, 5 min","kind":"cache","col":2,"row":1},
 {"id":"s","label":"Suggest service","sub":"in-memory trie","col":2,"row":2.2,"hl":true}],
 "edges":[{"from":"ss","to":"k","label":"log","style":"dashed"},{"from":"k","to":"a","label":"hourly"},{"from":"a","to":"tb","label":"counts"},
 {"from":"tb","to":"sn"},{"from":"sn","to":"s","label":"load + swap"},{"from":"k","to":"tr","label":"stream"},{"from":"tr","to":"s","style":"dashed"},
 {"from":"b","to":"cdn","label":"GET /suggest"},{"from":"cdn","to":"s","label":"miss"}],
 "groups":[{"label":"Offline pipeline","nodes":["ss","k","a","tb"]},{"label":"Serving path","nodes":["b","cdn","s"]}],
 "caption":"The request path touches only caches and an in-memory trie; data flows in from the left as immutable snapshots plus a small trending feed."}
```

> [!DEF] Time-decayed count
> A popularity score in which each past occurrence counts less the older it is, typically halving after a fixed half-life, so recent activity outweighs old activity.
> *Example:* with a 1-day half-life, 100 searches yesterday count like 50 searches today.

The aggregator (Spark hourly or Flink streaming) computes counts per query with time decay and filters spam, offensive terms and PII before the trie builder serialises a snapshot to object storage.

```diagram
{"type":"sequence","title":"Typing 'how t'","actors":["Browser","CDN","Suggest"],"gap":170,"reveal":true,"messages":[
 {"from":"Browser","to":"Browser","label":"'h' + 150 ms idle","why":"Debounce: send only after the user pauses briefly."},
 {"from":"Browser","to":"CDN","label":"GET ?q=h","why":"Short prefixes are the most popular, so they are almost always cached at the edge."},
 {"from":"CDN","to":"Browser","label":"hit: top 8 for 'h'","style":"dashed","why":"Served in a few ms without reaching our servers."},
 {"from":"Browser","to":"Browser","label":"'o','w',' ','t' typed fast","why":"Keystrokes within the debounce window collapse into one request; in-flight requests for stale prefixes are cancelled."},
 {"from":"Browser","to":"CDN","label":"GET ?q=how%20t","why":"A longer, rarer prefix."},
 {"from":"CDN","to":"Suggest","label":"miss","why":"Forwarded to any suggest server (each holds the full trie, or the shard for this prefix range)."},
 {"from":"Suggest","to":"Suggest","label":"walk 5 nodes, read top-k","hl":true,"why":"O(prefix length): no subtree traversal because every node stores its precomputed top-k."},
 {"from":"Suggest","to":"CDN","label":"top 8, max-age=300","style":"dashed","why":"Cacheable for 5 minutes: the next user typing 'how t' is served by the edge."},
 {"from":"CDN","to":"Browser","label":"suggestions","why":"The browser also caches per prefix, so backspacing costs nothing."}]}
```

## Key decisions

> [!KEY] Precomputed top-k at every trie node
> **Choice:** store the best k completions (by decayed count) at each node. **Why:** lookup is O(prefix length) instead of traversing millions of nodes under "a". **Cost:** memory (k references per node) and updates ripple along a whole path, so the trie is built offline.

> [!KEY] Immutable snapshots with atomic swap
> **Choice:** build offline (hourly), load the new version beside the old, flip a pointer. **Why:** no locks on the read path; easy rollback to the previous version. **Cost:** freshness is bounded by the build interval, hence the trending layer.

> [!KEY] Cache at every layer
> **Choice:** browser cache + debounce, CDN cache by prefix with a short TTL, in-memory servers. **Why:** prefix popularity is extremely skewed, so caches absorb most traffic. **Cost:** personalised suggestions cannot be CDN-cached.

> [!KEY] Replicate the whole trie when it fits
> **Choice:** every server holds the full trie; shard by traffic-balanced prefix ranges only when it does not. **Why:** any server can answer any prefix, no routing layer. **Cost:** every server needs tens of GB of RAM.

## Deep dives

### 1. Trie with top-k at each node

Walking to the prefix node is O(len(prefix)). Without precomputation, finding the best completions requires traversing the whole subtree (millions of nodes under "a"). Storing the top-k (e.g. 10) completions at every node makes lookup O(len(prefix)) with no traversal.

Cost: memory (each node stores k references) and update complexity (changing one query's count can change top-k lists along its whole path). That is why we build offline and serve read-only.

Alternative simpler representation: a key-value map prefix -> top-k list for all prefixes up to length 20, stored in Redis or a sorted in-memory table. Easy to shard and cache; more memory due to duplication, but simple.

```diagram
{"type":"tree","title":"Trie nodes carry their own top-k","root":{"label":"(root)","children":[
  {"label":"h","sub":"how to, hotels","children":[
   {"label":"ho","sub":"how to, hotels","children":[
    {"label":"how","sub":"how to, how old","id":"how","children":[{"label":"how t","sub":"how to tie a tie","id":"howt"},{"label":"how o","sub":"how old is"}]},
    {"label":"hot","sub":"hotels, hot dog"}]},
   {"label":"he","sub":"health, helium"}]},
  {"label":"w","sub":"weather, wiki"}]},
 "steps":[{"hl":["(root)"],"note":"Start at the root."},
  {"hl":["(root)","h","ho","how"],"note":"Walk one node per character: 'h', 'o', 'w'."},
  {"hl":["(root)","h","ho","how","howt"],"ok":["howt"],"note":"At 'how t' the answer is already stored on the node: return its list. No subtree search."}]}
```

### 2. Building and updating

> [!DEF] Count-min sketch
> A fixed-size probabilistic counter for streams: a small table of counters indexed by several hash functions, where each item increments one counter per row and its estimated count is the minimum of those counters. Estimates can be too high, never too low.

- Batch: hourly or daily Spark job aggregates counts with exponential time decay (recent queries weigh more), applies filters, builds the trie, writes a snapshot.
- Serving nodes download the new snapshot and swap pointers atomically (blue-green), so no locking on the read path.
- Trending (minutes): a separate small streaming layer (Flink with sliding windows or count-min sketch + heap) tracks rapidly rising queries and merges them into results at serve time.

### 3. Sharding

200K requests/s and tens of GB of trie: replicate the full trie on many servers if it fits in memory (simplest; each server handles any prefix). If it doesn't fit, shard by prefix range (a-c, d-f, ...) using measured traffic to balance (prefixes starting with "s" are far more common than "x"), with a routing map in the service layer.

### 4. Latency tricks

- Client: debounce keystrokes, cache results per prefix in the browser, cancel in-flight requests when the user types more.
- Edge: CDN caching of popular prefixes (short TTL) absorbs a large share of traffic because prefix popularity is extremely skewed.
- Server: everything in memory; no DB in the request path.

### 5. Personalisation

Blend global suggestions with user history (recent searches stored per user, small) at serve time: fetch user's recent queries matching the prefix and merge with global top-k. Personalised responses are not cached at the CDN.

## Pitfalls

> [!PITFALL] Querying the database per keystroke
> `SELECT ... WHERE query LIKE 'how t%' ORDER BY count DESC LIMIT 8` at 200K/s will not meet a 20 ms budget. Nothing on the request path may touch a disk-based store.

> [!PITFALL] Updating counts in the serving trie
> Incrementing counts live means locking or copying top-k lists along every path on every search. Build offline; serve read-only.

> [!PITFALL] Raw counts without decay
> All-time counts make last year's news outrank today's. Use exponentially decayed counts, with a decay half-life you can state.

> [!DEEP] How production typeahead systems work
> - **Lucene/Elasticsearch completion suggester** stores completions in an in-memory **FST** (finite state transducer): like a trie that also shares common suffixes, with weights on arcs so the best completions are found without scanning. It is far more compact than a naive trie with top-k lists.
> - **Facebook typeahead** ("The Life of a Typeahead Query", engineering blog, 2010) prefetched a user's first-degree connections and frequent results into the browser on page load, so many keystrokes were answered locally; the server-side search (later the Unicorn index) handled the rest, with aggressive caching and request cancellation.
> - **LinkedIn Cleo** (open-sourced 2012) combined in-memory inverted indexes with per-document Bloom filters of prefixes to reject non-matches cheaply.
> - **Top-k with decay:** keep a score \( s \leftarrow s \cdot e^{-\lambda \Delta t} + 1 \) per query on each occurrence; the half-life is \( \ln 2 / \lambda \). Here \( s \) is the current score, \( \Delta t \) the time since the last update and \( \lambda \) the decay rate. A half-life of a few days balances stability and trendiness.
> - **Trending detection** uses Count-Min sketches (Cormode and Muthukrishnan, 2005) for approximate counts in sliding windows, comparing the current rate with a baseline to find spikes.

## Bottlenecks & follow-ups

- "Offensive or dangerous suggestions?" Blocklists and classifiers in the pipeline before building; an emergency removal list applied at serve time.
- "New query explodes (breaking news)?" Streaming trending layer, merged at serve time.
- "Typos?" Fuzzy matching via edit-distance search on the trie (expensive) or precomputed common misspellings mapping.
- "Multi-language?" Separate tries per language/locale.
- "How fresh is the data?" Hourly batch plus streaming trends; define it explicitly.

> [!INTERVIEW] Likely follow-ups
> - "Suggestions for 'new yo' should include 'new york times' even if 'new yo' is rare." That is exactly what top-k per node gives you; explain it with the tree.
> - "Mid-word matches ('york' → 'new york')?" Index every suffix/token start too, at a memory cost, or use an n-gram index.
> - "Measure quality?" Suggestion click-through and keystrokes saved per search.

> [!REMEMBER]
> - Top-k stored at every trie node makes lookup O(prefix length).
> - Build offline with time-decayed counts and filters; serve immutable snapshots swapped atomically; merge a streaming trending layer.
> - Debounce + browser cache + CDN by prefix absorb most traffic; nothing on the request path touches disk.

### Check yourself
- Why store top-k completions at every trie node? :: So lookup is O(prefix length) without traversing the subtree under short prefixes.
- Why build the trie offline instead of updating it per query? :: Updates ripple through top-k lists along the path; read-only snapshots avoid locking and keep serving fast.
- Name three ways to reduce suggestion traffic and latency. :: Client debouncing and caching, CDN caching of popular prefixes, in-memory serving.
- How do you reflect breaking trends quickly? :: A streaming layer (sliding windows or count-min sketch) merged with the batch trie at serve time.
- When must you shard the trie and how? :: When it doesn't fit in memory; shard by prefix ranges balanced by traffic.

### Flashcards
- Typeahead latency budget :: Under about 100 ms end to end; server work must be in memory.
- Trie top-k caching :: Precomputed best completions at each node for O(prefix) lookup.
- Prefix -> top-k table :: Simple alternative to a trie for prefixes up to a max length.
- Snapshot swap :: Load new trie version alongside the old, then atomically switch pointers.
- Time-decayed counts :: Weight recent queries more so suggestions follow trends.
- Debouncing :: Wait briefly after keystrokes before sending a request to cut request volume.

# Case study: web crawler
<!-- mins: 14 | tags: case-study, crawler, bloom-filter, queues -->

> [!TLDR]
> A crawler is a loop: take the next URL from a **frontier** that balances priority against per-host politeness, fetch it, store the page, extract and normalise links, drop URLs already seen (Bloom filter + key-value store) and pages that duplicate others (SHA-256 / SimHash), and feed the rest back. At 1B pages/month (about 400/s average; plan 1K/s and 4 Gbps at peak) the hard parts are politeness, dedup at tens of billions of URLs, and surviving traps, not raw throughput. Hosts are hashed to crawler nodes so each node enforces politeness locally.

> [!DEF] Web crawler
> A program that systematically downloads web pages: it starts from seed URLs, fetches each page, extracts the links it contains and queues the new ones for fetching, repeating to explore the web for indexing or analysis.

> [!DEF] URL frontier
> The crawler's to-do list: the data structure holding discovered but not yet fetched URLs, which decides which URL to fetch next based on priority and on when each host may be contacted again.

> [!DEF] Crawl politeness
> The rule that a crawler must not overload any single website: it limits how often it hits each host (for example one request per second) and obeys the site's robots.txt.

> [!DEF] robots.txt
> A plain-text file at the root of a website (example.com/robots.txt) in which the site owner lists which paths crawlers may or may not fetch, and sometimes a requested delay between requests.

## Requirements

Functional:

- Starting from seed URLs, download web pages, extract links, and recursively crawl.
- Store page content for downstream indexing (search engine) or analysis.
- Recrawl pages periodically based on how often they change.

Non-functional:

- Scale: 1B pages/month.
- Politeness: respect robots.txt and don't overload any single host.
- Robustness: handle malformed HTML, crawler traps, slow or malicious servers.
- Deduplicate: avoid re-downloading the same URL and storing duplicate content.
- Extensible: new content types (PDF, images) later.

## Estimates

- 1B pages/month = about 400 pages/s average; plan 1,000/s peak.
- Average page 500 KB (HTML with inline resources; HTML alone often 50-100 KB). Storage: 1B x 500 KB = 500 TB/month; compressed maybe 100-150 TB/month. Over 5 years, petabytes: object storage.
- Bandwidth: 1,000 pages/s x 500 KB = 500 MB/s = 4 Gbps.
- URL frontier: tens of billions of discovered URLs; seen-URL set too large for one machine's memory as a plain hash set (10B URLs x 100 bytes = 1 TB), so use Bloom filters or a sharded store.

```diagram
{"type":"matrix","title":"Crawler load","rows":["Fetches (peak)","Bandwidth","Raw storage","Seen-URL set","Bloom (1% FP)","Link checks"],"cols":["Value","How"],
 "values":[["≈ 1K/s","400/s avg × 2.5"],["≈ 4 Gbps","1K/s × 500 KB"],["500 TB/mo","1B × 500 KB"],["≈ 1 TB","10B URLs × 100 B"],["≈ 12 GB","10B × 9.6 bits"],["≈ 50K/s","1K/s × ~50 links"]],
 "hl":[[4,0]],"caption":"The seen-check runs 50x more often than fetches; a Bloom filter shrinks it from a terabyte to RAM size."}
```

The Bloom filter size comes from

$$
\frac{m}{n} = \frac{-\ln p}{(\ln 2)^2} \approx 9.6 \text{ bits at } p = 0.01
$$

where \( m \) is the number of bits, \( n \) the number of URLs inserted and \( p \) the false-positive rate; the best number of hash functions is \( k = (m/n)\ln 2 \approx 7 \).

## API

Mostly internal. Control plane:

```text
POST /v1/crawls {seeds[], scope_rules, max_depth, recrawl_policy} -> {crawl_id}
GET  /v1/crawls/{id}/stats
Downstream consumers read from: object storage + Kafka "pages_fetched" {url, content_hash, storage_key, fetched_at}
```

## Data model

> [!DEF] URL normalisation
> Rewriting a URL into one canonical form (lowercase host, default port removed, #fragment dropped, query parameters sorted, tracking parameters stripped) so different spellings of the same address are recognised as one URL.

> [!DEF] SimHash
> A fingerprinting method that turns a document into a short bit string (often 64 bits) such that similar documents get fingerprints differing in only a few bits, unlike a normal hash where one changed word changes everything.

```text
 URL frontier: per-host queues of URLs with priority and next_allowed_fetch_time
 url_seen:     Bloom filter (fast) backed by key-value store of normalized URL hash -> last_crawled, etag, change_rate
 content_seen: content fingerprint (SHA-256 for exact, SimHash for near-duplicate) -> canonical URL
 robots cache: host -> parsed robots.txt rules, fetched_at (TTL ~1 day)
 Pages:        object storage, key = hash(url)/fetched_at
```

## High-level design

```diagram
{"type":"flow","title":"The crawl loop","gap":[180,100],"nodes":[
 {"id":"s","label":"Seeds","kind":"actor","col":0,"row":0},
 {"id":"f","label":"URL frontier","sub":"priority + politeness","col":1,"row":0,"hl":true},
 {"id":"rb","label":"robots.txt cache","sub":"per host, TTL 1 day","kind":"cache","col":2,"row":0},
 {"id":"uf","label":"URL filter","sub":"scope, traps, Bloom","col":0,"row":1},
 {"id":"w","label":"Fetcher workers","sub":"timeouts, size caps","col":1,"row":1},
 {"id":"dns","label":"DNS resolver","sub":"local cache","kind":"cache","col":2,"row":1},
 {"id":"dd","label":"Content dedup","sub":"SHA-256 / SimHash","col":0,"row":2},
 {"id":"p","label":"Parser","sub":"links, normalise","col":1,"row":2},
 {"id":"st","label":"Content store","sub":"S3, WARC batches","kind":"store","col":2,"row":2},
 {"id":"ix","label":"Indexers","sub":"search, analytics","kind":"external","col":1,"row":3},
 {"id":"k","label":"Kafka","sub":"pages_fetched","kind":"queue","col":2,"row":3}],
 "edges":[{"from":"s","to":"f"},{"from":"f","to":"w","label":"next URL"},{"from":"w","to":"rb","label":"allowed?"},{"from":"w","to":"dns"},
 {"from":"w","to":"st","label":"raw page"},{"from":"w","to":"p","label":"HTML"},{"from":"p","to":"dd","label":"fingerprint"},{"from":"p","to":"uf","label":"links"},
 {"from":"uf","to":"f","label":"new URLs","hl":true},{"from":"st","to":"k","style":"dashed"},{"from":"k","to":"ix","style":"dashed"}],
 "groups":[{"label":"Crawl loop","nodes":["s","f","uf","w","dd","p"]},{"label":"Lookups","nodes":["rb","dns"]},{"label":"Output (async)","nodes":["st","k"]}],
 "caption":"Everything on the left is a feedback loop: each fetched page discovers URLs that re-enter the frontier, so the filter in front of it decides how much work the crawler does."}
```

```diagram
{"type":"sequence","title":"Crawling one URL","actors":["Frontier","Fetcher","Web host"],"gap":170,"reveal":true,"messages":[
 {"from":"Frontier","to":"Fetcher","label":"host A is ready: /docs/x","why":"The fetcher asks the frontier's heap for the host whose next-allowed time has passed, never just 'the next URL'."},
 {"from":"Fetcher","to":"Fetcher","label":"robots cached? path allowed?","why":"robots.txt is fetched once per host per day and cached; disallowed paths are dropped here."},
 {"from":"Fetcher","to":"Web host","label":"GET /docs/x  If-None-Match: etag","why":"A conditional GET: if the page has not changed the host answers 304 with no body, saving bandwidth on recrawls."},
 {"from":"Web host","to":"Fetcher","label":"200 + HTML (≤ 10 MB, ≤ 30 s)","style":"dashed","why":"Hard caps on size and time protect workers from slow or malicious servers."},
 {"from":"Fetcher","to":"Fetcher","label":"store page, emit pages_fetched","why":"The raw bytes go to object storage; downstream indexers consume the Kafka event asynchronously."},
 {"from":"Fetcher","to":"Fetcher","label":"parse, normalise, Bloom check","why":"About 50 links per page; most are already known, and the Bloom filter rejects them without a network call."},
 {"from":"Fetcher","to":"Frontier","label":"push genuinely new URLs","hl":true,"why":"Only URLs that pass scope, trap and seen checks re-enter the frontier, routed to the node that owns their host."},
 {"from":"Frontier","to":"Frontier","label":"host A next_allowed = now + 1 s","why":"Politeness: host A will not be fetched again until its delay (or robots Crawl-delay) has passed."}]}
```

## Key decisions

> [!KEY] Two-level frontier (Mercator)
> **Choice:** front queues by priority feed back queues, one per host, chosen by a heap of next-allowed times. **Why:** priority and politeness are separate concerns; mixing them lets a popular host monopolise workers. **Cost:** millions of host queues, so most of the frontier lives on disk with only queue heads in memory.

> [!KEY] Partition by host, not by URL
> **Choice:** hash(host) picks the crawler node (consistent hashing). **Why:** politeness, robots.txt and DNS caching stay local with zero coordination. **Cost:** giant hosts concentrate on one node; adding nodes moves host ownership.

> [!KEY] Bloom filter in front of the seen-store
> **Choice:** check an in-memory Bloom filter first; only "maybe seen" URLs hit the key-value store (or skip them outright). **Why:** 50K checks/s against a 1 TB set is too slow remotely. **Cost:** false positives silently skip about 1% of new URLs; entries cannot be deleted.

> [!KEY] Batch pages into large files
> **Choice:** append pages into compressed WARC files of about 1 GB in object storage. **Why:** a billion tiny objects a month costs a fortune in request fees and metadata. **Cost:** reading one page needs an offset index.

## Deep dives

### 1. URL frontier: priority and politeness

The frontier decides what to fetch next. The Mercator design splits it into:

- Front queues (priority): URLs assigned to priority levels by importance (PageRank-like score, domain quality, change frequency).
- Back queues (politeness): one queue per host; each host queue has a next-allowed-time. A worker only takes from a host queue when its delay has passed (e.g. 1 request per second per host, or the robots.txt Crawl-delay).

```diagram
{"type":"flow","title":"Mercator frontier: priority in, politeness out","gap":[170,84],"nodes":[
 {"id":"pr","label":"Prioritizer","sub":"score each URL","col":1,"row":0},
 {"id":"p1","label":"P1 (high)","kind":"queue","col":0,"row":1},
 {"id":"p2","label":"P2","kind":"queue","col":1,"row":1},
 {"id":"p3","label":"P3 (low)","kind":"queue","col":2,"row":1},
 {"id":"rt","label":"Biased selector + router","sub":"by host","col":1,"row":2},
 {"id":"ha","label":"host A","kind":"queue","col":0,"row":3},
 {"id":"hb","label":"host B","kind":"queue","col":1,"row":3},
 {"id":"hc","label":"host C","kind":"queue","col":2,"row":3},
 {"id":"h","label":"Heap of (next_allowed, host)","col":1,"row":4,"hl":true},
 {"id":"w","label":"Fetcher","kind":"actor","col":1,"row":5}],
 "edges":[{"from":"pr","to":"p1"},{"from":"pr","to":"p2"},{"from":"pr","to":"p3"},
 {"from":"p1","to":"rt","label":"often"},{"from":"p2","to":"rt"},{"from":"p3","to":"rt","label":"rarely"},
 {"from":"rt","to":"ha"},{"from":"rt","to":"hb"},{"from":"rt","to":"hc"},
 {"from":"ha","to":"h"},{"from":"hb","to":"h"},{"from":"hc","to":"h"},{"from":"h","to":"w","label":"earliest ready host"}],
 "groups":[{"label":"Front queues (priority)","nodes":["p1","p2","p3"]},{"label":"Back queues (politeness)","nodes":["ha","hb","hc"]}],
 "caption":"Front queues decide what matters; back queues plus the heap decide when each host may be hit again."}
```

Distribute the frontier by hashing hosts to crawler nodes, so each host is handled by exactly one node (politeness enforced locally without coordination).

### 2. Deduplication

- URL normalisation: lowercase host, remove default ports and fragments, sort query params, strip tracking params. Then check the seen set.
- URL seen: Bloom filter for a fast "definitely new" check (false positives mean occasionally skipping a new URL, acceptable), with the authoritative record in a key-value store.
- Content dedup: many URLs serve identical content (mirrors, session IDs). Exact duplicates via hash; near-duplicates via SimHash (similar documents have fingerprints differing in few bits). Store only one copy.

### 3. Robustness and traps

> [!DEF] Crawler trap
> A set of URLs that generates an endless supply of distinct-looking pages, such as a calendar with a "next month" link forever or URLs carrying a fresh session ID, which can keep a crawler busy indefinitely.

- Timeouts for connect and read; maximum page size.
- Crawler traps: infinite calendars, session IDs in URLs, deep path loops. Limit URL length, path depth, and pages per host; detect repeating patterns.
- DNS: resolution can be slow; maintain a local DNS cache/resolver.
- Respect robots.txt: fetch and cache per host; obey disallow rules.
- Fault tolerance: workers are stateless; frontier state is durable (on-disk queues or Kafka/DB), so crashes resume.

### 4. Recrawl policy

Pages change at different rates. Track change history per URL (compare content hash between fetches); schedule recrawls adaptively: news homepages every few minutes, static docs monthly. Use conditional requests (If-Modified-Since, ETag) to avoid re-downloading unchanged pages.

## Pitfalls

> [!PITFALL] A thread pool pulling from one global queue
> Links cluster by host, so a plain FIFO sends dozens of workers at the same site at once: you get rate-limited, banned, or you take a small site down. Politeness must be structural (per-host queues), not a sleep() in the worker.

> [!PITFALL] Deduplicating raw URL strings
> `HTTP://Example.com:80/a?b=2&a=1#top` and `http://example.com/a?a=1&b=2` are the same page. Without normalisation the seen-set misses them and the crawler fetches the same content many times.

> [!PITFALL] A database round trip per discovered link
> 1K pages/s x 50 links = 50K lookups/s, mostly for URLs already seen. Batch the checks (IRLbot's DRUM) or front them with a Bloom filter.

> [!DEEP] How real crawlers did it
> - **Mercator** (Heydon and Najork, Compaq SRC, 1999) introduced the front-queue/back-queue frontier, pluggable protocol and processing modules, and a disk-backed seen-URL set with an in-memory cache. Most textbook crawler designs are Mercator.
> - **Google's 1998 crawler** (Brin and Page, "The Anatomy of a Large-Scale Hypertextual Web Search Engine") used a central URL server feeding several crawler processes, each holding about 300 open connections, with each crawler keeping its own DNS cache because lookups were a major bottleneck.
> - **IRLbot** (Lee, Leonard, Wang and Loguinov, WWW 2008) crawled 6.3 billion valid HTML pages from a single server in 41 days. Its DRUM structure batches seen-URL checks against disk-sorted buckets, and its STAR budget gives spammy domains less crawl capacity based on in-links from other domains.
> - **Near-duplicates at Google:** Manku, Jain and Das Sarma ("Detecting Near-Duplicates for Web Crawling", WWW 2007) used 64-bit SimHash fingerprints over 8 billion pages, treating pages within Hamming distance 3 as duplicates, and showed how to find such neighbours quickly with permuted sorted tables.
> - **Common Crawl** publishes its monthly crawls as WARC files on Amazon S3, which is why batching pages into large archive files is the standard storage answer.

## Bottlenecks & follow-ups

- "Scale to 10x?" Add crawler nodes; re-partition host assignment with consistent hashing.
- "Rendering JavaScript-heavy sites?" A separate, expensive headless-browser rendering tier for pages that need it.
- "Geography?" Crawlers placed in multiple regions fetch hosts near them for latency.
- "Priority?" Importance score from link graph and domain authority, refreshed periodically.
- "Storage format?" Compressed WARC-like files batched in object storage, not one object per page, to reduce object count overhead.

> [!INTERVIEW] Likely follow-ups
> - "A crawler node dies. What is lost?" Nothing durable: its host queues live on disk or in Kafka; consistent hashing hands its hosts to neighbours, which resume from the persisted frontier. In-flight fetches are simply retried.
> - "How do you avoid crawling the same page twice across nodes?" A URL is routed to the node that owns its host, so the seen-check for that URL is always local.
> - "How would you crawl only 'important' pages first?" Priority from link-based scores (PageRank-like), domain quality and change rate decides the front queue.
> - "Detect a trap automatically?" Per-host page budgets, path-depth and URL-length limits, repeated path segments, and many URLs yielding near-identical SimHashes.

> [!REMEMBER]
> - Frontier = priority front queues + per-host back queues with a next-allowed-time heap; hosts are hashed to nodes.
> - Dedup twice: normalised URL against a Bloom filter + store, and content via SHA-256 / SimHash.
> - Defend against traps and slow hosts with caps (depth, length, size, time, pages per host); recrawl adaptively with conditional GETs.

### Check yourself
- How does the crawler stay polite? :: Per-host back queues with a next-allowed-fetch time, obeying robots.txt and crawl delays, with each host owned by one node.
- Why use a Bloom filter for the URL-seen check? :: It's compact and fast for billions of URLs; false positives only skip a few new URLs.
- How are near-duplicate pages detected? :: SimHash fingerprints where similar documents differ in few bits.
- Name two crawler traps and defences. :: Infinite calendars and session-ID URLs; limit depth, URL length, pages per host, and detect patterns.
- How do you avoid re-downloading unchanged pages? :: Conditional requests with ETag/If-Modified-Since and adaptive recrawl schedules.

### Flashcards
- Mercator frontier :: Front queues for priority, back queues per host for politeness.
- Crawler host partitioning :: Hash host to a crawler node so politeness is enforced locally.
- URL normalization :: Canonicalize URLs (case, ports, fragments, params) before dedup.
- SimHash :: Fingerprint where near-duplicate documents have small Hamming distance.
- robots.txt :: Per-host rules for which paths crawlers may fetch; cache and obey.
- Crawler trap :: URL space that generates infinite pages (calendars, session IDs).
- Adaptive recrawl :: Schedule revisits based on each page's observed change rate.

# Case study: ticket booking (BookMyShow / Ticketmaster)
<!-- mins: 15 | tags: case-study, booking, concurrency, payments -->

> [!TLDR]
> Ticket booking is a correctness problem wearing a scale costume. Browsing is read-heavy and can be a second stale (cached seat maps); booking is a short **hold → pay → confirm** saga whose only hard rule is that a seat is never sold twice, enforced by a conditional `UPDATE` on rows sharded by show. Flash sales are survived not by scaling the database but by a **virtual waiting room** that admits users at the rate the booking path can absorb.

> [!DEF] Seat hold
> A temporary reservation that marks specific seats as taken by one user for a few minutes while they pay, and releases them automatically if payment does not complete before the expiry time.

> [!DEF] Saga
> A way to run a multi-step business process across services without one long database transaction: each step commits on its own, and if a later step fails, earlier steps are undone by explicit compensating actions.
> *Example:* hold seats → charge card → confirm; if confirmation fails after charging, the compensation is a refund.

> [!DEF] Virtual waiting room
> An admission-control queue placed in front of a system during a traffic surge: arriving users get a queue position and are let through to the real service at a fixed rate it can handle, each with a short-lived access token.

## Requirements

Functional:

- Browse events/shows and venues; view a seat map with availability.
- Select specific seats and hold them for a few minutes while paying.
- Pay and receive a confirmed booking (e-ticket).
- Holds expire automatically if payment isn't completed.

Non-functional:

- Correctness above all: a seat must never be sold twice.
- Handle flash sales: millions of users arrive at once for a popular event.
- Browsing can be eventually consistent; booking must be strongly consistent.
- Availability: browsing highly available; booking may degrade (queue) under load rather than oversell.

## Estimates

- Normal: 10M bookings/day across all shows, about 120/s, about 500/s peak.
- Flash sale: 50K seats, 2M users arriving within minutes. Seat map reads could hit 100K+/s; booking attempts far exceed seats.
- Data: seats per show x shows: 10K shows/day x 500 seats = 5M seat-rows/day; small for SQL with sharding by show/event.

```diagram
{"type":"matrix","title":"Booking load","rows":["Bookings (normal)","Flash sale users","Seat-map reads","Admit rate","Seat rows/day"],"cols":["Value","How"],
 "values":[["120/s, 500/s peak","10M ÷ 86,400"],["2M in minutes","for 50K seats"],["100K+/s","users refreshing maps"],["≈ 2K users/min","matched to hold capacity"],["5M","10K shows × 500 seats"]],
 "hl":[[1,0]],"caption":"40 users per seat: most must be told 'sold out' cheaply, which is the waiting room's real job."}
```

## API

```text
GET  /v1/events?city=&date=                          -> events
GET  /v1/shows/{show_id}/seats                        -> seat map with status (cached, slightly stale)
POST /v1/shows/{show_id}/holds {seat_ids[]}           Idempotency-Key
     -> 201 {hold_id, expires_at}  | 409 {unavailable_seats[]}
POST /v1/holds/{hold_id}/payment {payment_method}     Idempotency-Key -> 202 {payment_id}
GET  /v1/bookings/{booking_id}                         -> {status, tickets[]}
DELETE /v1/holds/{hold_id}                             -> release
```

## Data model

> [!DEF] Payment service provider (PSP)
> A third-party company (such as Stripe, Adyen or Razorpay) that actually moves money for a merchant: it accepts card and other payment details, talks to card networks and banks, and reports each payment's outcome back.

```text
 events, venues, shows (SQL)
 seats:   (show_id, seat_id) PK | status (AVAILABLE/HELD/BOOKED) | hold_id | hold_expires_at | version
 holds:   hold_id | user_id | show_id | seat_ids | expires_at | status
 bookings: booking_id | hold_id | user_id | show_id | seat_ids | payment_id | status
 payments: payment_id | booking/hold ref | amount | status | psp_reference | idempotency_key
```

Sharded by show_id (or event_id) so all seats of a show are on one shard: booking transactions stay single-shard.

## High-level design

```diagram
{"type":"flow","title":"Browse eventually, book strongly","gap":[180,92],"nodes":[
 {"id":"u","label":"User","kind":"actor","col":0,"row":0},
 {"id":"cdn","label":"CDN","sub":"event pages","kind":"cache","col":1,"row":0},
 {"id":"wr","label":"Waiting room","sub":"admit N/min, token","kind":"queue","col":2,"row":0},
 {"id":"gw","label":"API gateway","sub":"auth, rate limit","col":1,"row":1},
 {"id":"br","label":"Browse service","sub":"catalog, search","col":0,"row":2},
 {"id":"bk","label":"Booking service","sub":"holds, bookings","col":1,"row":2,"hl":true},
 {"id":"pay","label":"Payment service","sub":"idempotent","col":2,"row":2},
 {"id":"smc","label":"Seat-map cache","sub":"1-2 s stale","kind":"cache","col":0,"row":3},
 {"id":"db","label":"Seats DB","sub":"SQL, by show_id","kind":"store","col":1,"row":3},
 {"id":"psp","label":"PSP","sub":"Stripe / Razorpay","kind":"external","col":2,"row":3},
 {"id":"exp","label":"Expiry worker","sub":"release holds","col":0,"row":4},
 {"id":"k","label":"Kafka","sub":"booking_confirmed","kind":"queue","col":2,"row":4}],
 "edges":[{"from":"u","to":"cdn","label":"browse"},{"from":"u","to":"wr","label":"sale opens","bend":-40},{"from":"cdn","to":"gw"},{"from":"wr","to":"gw","label":"access token"},
 {"from":"gw","to":"br","label":"read"},{"from":"gw","to":"bk","label":"hold / book"},{"from":"br","to":"smc"},{"from":"smc","to":"db","label":"refresh","style":"dashed"},
 {"from":"bk","to":"db","label":"conditional UPDATE","hl":true},{"from":"bk","to":"pay"},{"from":"pay","to":"psp","label":"charge / webhook","dir":"both"},
 {"from":"exp","to":"db","label":"expired → AVAILABLE","style":"dashed"},{"from":"pay","to":"k","label":"confirmed","style":"dashed","bend":40}],
 "groups":[{"label":"Read path (eventual)","nodes":["br","smc"]},{"label":"Write path (strong)","nodes":["bk","db"]},{"label":"Money","nodes":["pay","psp"]}],
 "caption":"Only the middle column must be strongly consistent; everything else is caches, queues and async events around it."}
```

```diagram
{"type":"sequence","title":"Hold, pay, confirm","actors":["User","Booking","Seats DB","PSP"],"gap":112,"reveal":true,"messages":[
 {"from":"User","to":"Booking","label":"POST holds [A3,A4] + key","why":"The access token proves the user came through the waiting room; the Idempotency-Key makes a double-click harmless."},
 {"from":"Booking","to":"Seats DB","label":"UPDATE … WHERE AVAILABLE","hl":true,"why":"One conditional statement both checks and claims the seats: no read-then-write race is possible."},
 {"from":"Seats DB","to":"Booking","label":"2 rows updated","style":"dashed","why":"Rows updated equals seats requested, so the hold succeeded. Fewer rows means rollback and 409 with the taken seats."},
 {"from":"Booking","to":"User","label":"201 hold_id, 8 min","why":"The user sees a countdown; nobody else can take A3 or A4 until it expires."},
 {"from":"User","to":"Booking","label":"POST payment","why":"Payment is created with an idempotency key tied to the hold."},
 {"from":"Booking","to":"PSP","label":"charge (key = hold_id)","why":"Our retries reuse the same key, so the PSP never charges twice."},
 {"from":"PSP","to":"Booking","label":"webhook: succeeded","style":"dashed","why":"The result arrives asynchronously; the handler dedupes by PSP event ID."},
 {"from":"Booking","to":"Seats DB","label":"txn: hold mine? → BOOKED","why":"Confirm only if the hold is still ours. If it expired and the seats were resold, refund instead (saga compensation)."},
 {"from":"Booking","to":"User","label":"booking confirmed","why":"booking_confirmed then flows through Kafka to tickets, email and analytics."}]}
```

## Key decisions

> [!DEF] ACID transaction
> A group of database operations that behaves as one unit: Atomic (all or nothing), Consistent (rules and constraints hold afterwards), Isolated (concurrent transactions do not see each other's half-done work) and Durable (once committed, it survives crashes).

> [!KEY] Shard by show_id
> **Choice:** all seats, holds and bookings of a show live on one shard. **Why:** every hold and confirm is a single-shard ACID transaction. **Cost:** a mega-event is a hot shard by design; the waiting room is what protects it.

> [!KEY] Conditional update instead of read-then-write
> **Choice:** `UPDATE seats ... WHERE status='AVAILABLE' OR hold expired`, then compare rows affected. **Why:** atomic check-and-claim with no long-held locks. **Cost:** all-or-nothing multi-seat holds need a transaction and sorted lock order.

> [!KEY] Holds with expiry (a small saga)
> **Choice:** hold seats for about 8 minutes, pay, then confirm; compensate with release or refund. **Why:** payment takes minutes and can fail; you cannot hold a DB transaction open that long. **Cost:** edge cases around expiry during payment, solved by extending the hold and auto-refunding.

> [!KEY] Admission control at the front door
> **Choice:** a virtual waiting room issues signed, rate-limited access tokens. **Why:** 2M users for 50K seats would melt any database; most users only need a fair queue position and a fast "sold out". **Cost:** extra moving part, and users dislike queues, so show position and ETA.

## Deep dives

### 1. Holding seats without double booking

> [!DEF] Pessimistic vs optimistic locking
> Two ways to handle concurrent updates: pessimistic locking locks the rows before reading them so others must wait (for example SELECT ... FOR UPDATE); optimistic locking takes no lock and instead makes the write conditional on the data being unchanged, retrying or failing if it was.

Option A: pessimistic locking in a transaction.

```sql
BEGIN;
SELECT * FROM seats WHERE show_id = :s AND seat_id IN (:ids) FOR UPDATE;
-- verify all AVAILABLE (or HELD but expired)
UPDATE seats SET status='HELD', hold_id=:h, hold_expires_at=now()+interval '8 min'
WHERE show_id=:s AND seat_id IN (:ids);
COMMIT;
```

Option B: optimistic conditional update (no long locks):

```sql
UPDATE seats SET status='HELD', hold_id=:h, hold_expires_at=now()+interval '8 min'
WHERE show_id=:s AND seat_id IN (:ids)
  AND (status='AVAILABLE' OR (status='HELD' AND hold_expires_at < now()));
-- if rows_updated < number of seats: rollback and return 409 with conflicts
```

Both are safe in a single-leader SQL DB. Option B is a single statement and scales better under contention. Lock rows in a consistent order (sorted seat IDs) to avoid deadlocks.

```diagram
{"type":"array","title":"Row A of show 42: two users race","rows":[{"label":"seats","cells":["A1","A2","A3","A4","A5","A6"],"marks":{"0":"BOOKED"},"dim":[0]}],
 "note":"A1 is already booked; A2-A6 are AVAILABLE.",
 "steps":[
  {"rows":[{"label":"seats","cells":["A1","A2","A3","A4","A5","A6"],"marks":{"0":"BOOKED"},"dim":[0]}],"note":"A1 is already booked; A2-A6 are AVAILABLE."},
  {"rows":[{"label":"seats","cells":["A1","A2","A3","A4","A5","A6"],"marks":{"0":"BOOKED","2":"Alice","3":"Alice"},"dim":[0],"hl":[2,3]}],"note":"Alice's UPDATE for A3, A4 matches 2 rows: hold granted, expires in 8 min."},
  {"rows":[{"label":"seats","cells":["A1","A2","A3","A4","A5","A6"],"marks":{"0":"BOOKED","2":"Alice","3":"Alice"},"dim":[0],"hl":[2],"bad":[3,4]}],"note":"Bob asks for A4, A5 a millisecond later. Only A5 matches (1 row < 2): roll back, 409 'A4 unavailable'."},
  {"rows":[{"label":"seats","cells":["A1","A2","A3","A4","A5","A6"],"marks":{"0":"BOOKED","2":"expired","3":"expired"},"dim":[0]}],"note":"Alice abandons checkout. Her hold expires; the next UPDATE treats it as AVAILABLE (lazy expiry)."},
  {"rows":[{"label":"seats","cells":["A1","A2","A3","A4","A5","A6"],"marks":{"0":"BOOKED","3":"Bob","4":"Bob"},"dim":[0],"ok":[3,4]}],"note":"Bob retries A4, A5: 2 rows updated. At no moment could two holders own the same seat."}]}
```

A Redis-only hold (SET seat:{show}:{seat} hold NX EX 480) is fast for flash sales, but the DB must remain the source of truth for the final booking; if you use Redis for holds, confirm with a conditional DB write.

### 2. Hold expiry

Holds have expires_at. Treat expired holds as available in the conditional update (lazy expiry), and run a background worker that releases expired holds (or a delayed message per hold) so the seat map shows correct availability. Payment must check the hold is still valid at confirmation.

### 3. Payment and confirmation

1. Create a payment with an idempotency key tied to the hold.
2. Redirect to the PSP; result arrives via webhook (idempotent handler).
3. On success: in one transaction, verify the hold is still ours and unexpired, set seats BOOKED, create booking. If the hold expired and seats were resold (edge case), refund automatically.
4. Extend the hold slightly while payment is in progress to reduce this race.

This is a small saga: hold, pay, confirm, with compensation (release seats, refund).

### 4. Flash sale: virtual waiting room

Letting 2M users hit the booking service at once would melt the DB and cause timeouts everywhere. Ticketmaster and others use a virtual queue:

- Users arriving at sale time get a random or arrival-ordered position (token signed by the queue service).
- The waiting room admits users at a controlled rate (e.g. 2,000/min) matching booking capacity; admitted users get a short-lived access token required by the booking API.
- Static waiting page served from CDN; position updates via polling.
- Bot protection (CAPTCHA, verified fan programs) and per-user seat limits.

Seat-map reads use cached snapshots (refreshed every second or two); the hold call is the authoritative check, returning 409 if a seat was taken.

## Pitfalls

> [!PITFALL] Check, then update
> `SELECT status` followed by `UPDATE status='HELD'` in separate steps lets two requests both see AVAILABLE. The check and the claim must be one atomic statement (or a `FOR UPDATE` lock).

> [!PITFALL] Holding a DB transaction open during payment
> Payment takes minutes and depends on a third party. Hold state belongs in rows with an expiry, not in an open transaction or lock.

> [!PITFALL] Trusting the seat map
> The seat map is a cache and may be seconds old. The UI must handle 409 on hold gracefully ("someone just took A4") instead of treating it as an error.

> [!DEEP] How Ticketmaster-scale sales actually behave
> - **Taylor Swift Eras Tour presale (November 2022):** Ticketmaster said its systems saw about 3.5 billion total requests, four times its previous peak, driven by fans plus bot attacks, even though access was meant to be limited to Verified Fan codes. The lesson is that admission control and bot defence, not the seat database, decide whether a flash sale works.
> - **Verified Fan and Smart Queue:** Ticketmaster pre-registers fans, filters bots before the sale and sends codes to a subset, then runs a queue on sale day; access tokens gate the purchase flow.
> - **Off-the-shelf waiting rooms:** Queue-it is a widely used commercial virtual waiting room, and AWS publishes a "Virtual Waiting Room on AWS" reference solution (API Gateway, Lambda, DynamoDB, signed tokens) built on the same idea: serve the queue page from the CDN, hand out positions, admit at a configured rate.
> - **Inventory in memory:** some flash-sale systems (common in Chinese e-commerce "seckill" designs) decrement stock in Redis with a Lua script first, then write orders to the database asynchronously, accepting a reconciliation step for far higher throughput. Use this for general admission counters, not for numbered seats where the DB must stay the authority.

## Bottlenecks & follow-ups

- "Hot show shard?" All contention is on one show by design (needed for single-shard transactions). The waiting room limits concurrency; the conditional update is short. For huge stadiums, partition by section with general-admission counters.
- "General admission (no seat numbers)?" Use a counter with conditional decrement: UPDATE inventory SET available = available - :n WHERE show_id=:s AND available >= :n.
- "Payment service down?" Holds expire and seats return; users see a clear error; no overselling.
- "Why not eventual consistency for seats?" Overselling is unacceptable: booking is a CP problem.

> [!INTERVIEW] Likely follow-ups
> - "User double-clicks Pay?" Same Idempotency-Key, same payment; the second request returns the stored response.
> - "Payment succeeds one second after the hold expired?" Confirmation re-checks the hold; if the seat was resold, refund automatically and apologise. Extending the hold when payment starts makes this rare.
> - "How is the waiting room fair?" Random positions for everyone present at sale start (prevents refresh races), FIFO after; signed tokens that expire and are bound to the user.
> - "Hold seats in Redis instead?" Fine as a fast pre-filter with `SET NX EX`, but the final booking still needs a conditional write to the database of record.

> [!REMEMBER]
> - Never sell a seat twice: shard by show, claim with one conditional UPDATE, check rows affected.
> - Hold → pay → confirm is a saga with expiry; compensate by releasing seats or refunding.
> - Flash sales are solved at the front door: waiting room, access tokens, bot checks, cached seat maps.

### Check yourself
- How does a conditional UPDATE prevent double booking? :: It only changes seats still AVAILABLE (or expired holds); fewer rows updated than requested means a conflict, so the transaction is rolled back.
- Why shard by show_id? :: Keeps all seats for a show on one shard so holds and bookings are single-shard transactions.
- How do holds expire? :: expires_at checked lazily in the conditional update plus a background release worker.
- What is a virtual waiting room? :: A queue admitting users to the booking flow at a controlled rate with signed access tokens, protecting backend capacity.
- What happens if payment succeeds after the hold expired and the seat was resold? :: Detect at confirmation and automatically refund (saga compensation).

### Flashcards
- Seat hold :: Temporary reservation with an expiry while the user pays.
- Optimistic seat update :: UPDATE ... WHERE status='AVAILABLE'; check rows affected.
- Deadlock avoidance in seat locking :: Lock seat rows in a consistent sorted order.
- General admission inventory :: Conditional decrement WHERE available >= n.
- Booking consistency class :: CP: never oversell, even if some requests must fail or wait.
- Flash sale protection :: Virtual waiting room, rate-limited admission, cached seat maps, bot checks.

# Case study: file storage and sync (Dropbox / Google Drive)
<!-- mins: 15 | tags: case-study, file-sync, chunking, dedup -->

> [!TLDR]
> File sync splits every file into content-addressed blocks (SHA-256 of about 4 MB chunks) stored once in a block store, and keeps a separate, strongly consistent **metadata** service: each file version is just an ordered list of block hashes, and every change appends to a per-namespace journal. Clients upload only blocks the server lacks, other devices learn of changes via a notification channel and pull the journal from their cursor, and concurrent edits are caught with a base-version check and resolved as "conflicted copies".

> [!DEF] File sync service
> A system that keeps copies of a user's files identical across several devices and the cloud: changes made on any device are uploaded, recorded centrally, and applied to the other devices automatically.
> *Example:* Dropbox, Google Drive, OneDrive.

> [!DEF] Content-addressed storage
> Storage in which each piece of data is named by a cryptographic hash of its own bytes (for example SHA-256), so identical data always gets the same name, is stored only once, and can be checked for corruption by re-hashing.

> [!DEF] Delta sync
> Transferring only the parts of a file that changed since the version the other side already has, instead of the whole file.
> *Example:* editing one paragraph of a 1 GB file uploads one 4 MB block, not 1 GB.

> [!DEF] Change journal and cursor
> A journal is an append-only, numbered log of every change in a folder tree; a cursor is the number of the last journal entry a device has applied, so the device syncs by asking for "everything after my cursor".

## Requirements

Functional:

- Upload, download, delete files and folders from multiple devices.
- Automatic sync: a change on one device appears on the user's other devices.
- Share files/folders with other users (view/edit).
- Version history (restore previous versions for 30 days).
- Offline edits sync when back online.

Non-functional:

- Durability: never lose a file (11 nines target via object storage).
- Efficient bandwidth: only changed parts of large files are transferred.
- Sync latency: seconds for small changes.
- Scale: 500M users, 100M DAU; files up to 50 GB.

## Estimates

- Storage: 500M users x 10 GB average used = 5 EB logical. Deduplication and compression reduce physical storage significantly (identical files like popular installers or shared documents stored once).
- Activity: 100M DAU x 20 file changes/day = 2B changes/day, about 23K/s; most are small.
- Upload bandwidth: 2B x average 200 KB changed = 400 TB/day, about 4.6 GB/s.
- Metadata: 500M users x 5,000 files x 500 bytes = 1.25 PB of metadata rows (files, chunks, versions); needs a sharded DB.

```diagram
{"type":"matrix","title":"File sync load","rows":["Logical data","File changes","Upload bandwidth","Metadata","Block size"],"cols":["Value","How"],
 "values":[["5 EB","500M × 10 GB"],["≈ 23K/s","100M × 20 ÷ 86,400"],["≈ 4.6 GB/s","2B × 200 KB changed"],["≈ 1.25 PB","500M × 5K files × 500 B"],["4 MB","1 GB file = 256 blocks"]],
 "hl":[[0,0]],"caption":"Exabytes of bytes but only petabytes of metadata: separate the two planes and scale each its own way."}
```

## API

> [!DEF] Long polling
> A technique where the client sends an HTTP request that the server deliberately holds open until it has news (or a timeout passes), then answers; the client immediately sends the next request, getting near-instant updates without a persistent socket.

```text
POST /v1/files/commit {path, chunk_hashes[], size, base_version}
     -> 200 {file_id, version} | 409 conflict | {missing_chunks[]} (upload these first)
PUT  {block_store}/chunks/{sha256}   (presigned)     upload a missing chunk
GET  /v1/files/{file_id}?version=    -> {chunk_hashes[], urls}
GET  /v1/changes?cursor=             -> {changes[], next_cursor}   (long poll / notification)
POST /v1/shares {file_or_folder_id, grantee, role}
```

## Data model

```text
 Metadata DB (sharded SQL/NewSQL by namespace = user root or shared folder):
   namespaces:   ns_id | owner | type
   files:        file_id | ns_id | path | latest_version | is_deleted
   versions:     file_id | version | chunk_list (ordered hashes) | size | modified_by | created_at
   journal:      ns_id | seq | change (file_id, version, op)          -- per-namespace change log
   chunks:       sha256 | size | storage_location | ref_count
   acl:          ns_id | user_id | role

 Block store: object storage keyed by chunk hash (content-addressed)
```

The per-namespace journal with a monotonically increasing seq is what devices sync against.

## High-level design

```diagram
{"type":"flow","title":"Metadata plane and block plane","gap":[176,110],"nodes":[
 {"id":"a","label":"Device A","sub":"watcher + chunker","kind":"actor","col":0,"row":0},
 {"id":"m","label":"Metadata service","sub":"commit, changes","col":1,"row":0,"hl":true},
 {"id":"db","label":"Metadata DB","sub":"by namespace + journal","kind":"store","col":2,"row":0},
 {"id":"bs","label":"Block store","sub":"key = SHA-256","kind":"store","col":0,"row":1.2},
 {"id":"n","label":"Notification svc","sub":"long poll","col":2,"row":1.2},
 {"id":"b","label":"Device B","sub":"local cursor","kind":"actor","col":1,"row":2.2}],
 "edges":[{"from":"a","to":"m","label":"1. commit → 2. missing","dir":"both"},{"from":"a","to":"bs","label":"3. PUT blocks"},
 {"from":"m","to":"db","label":"4. version, seq++","hl":true},{"from":"db","to":"n","label":"ns changed","style":"dashed"},
 {"from":"n","to":"b","label":"5. ping","style":"dashed"},{"from":"b","to":"m","label":"6. changes?cursor"},{"from":"b","to":"bs","label":"7. GET blocks"}],
 "groups":[{"label":"Metadata plane (strong)","nodes":["m","db","n"]},{"label":"Block plane","nodes":["bs"]}],
 "caption":"Bytes never pass through the metadata service: it only decides which hashes make up a version and in what order changes happened."}
```

```diagram
{"type":"sequence","title":"Saving an edited 1 GB file","actors":["Device A","Metadata","Block store"],"gap":170,"reveal":true,"messages":[
 {"from":"Device A","to":"Device A","label":"rechunk, hash: h1..h256","why":"Only the edited region produces new hashes; the rest match the previous version."},
 {"from":"Device A","to":"Metadata","label":"commit(path, hashes, base=5)","why":"The client proposes a new version as a list of hashes and says which version it edited."},
 {"from":"Metadata","to":"Device A","label":"missing: h3, h7","style":"dashed","why":"The server checks which hashes it has never seen; usually a tiny fraction."},
 {"from":"Device A","to":"Block store","label":"PUT h3, h7 (presigned)","why":"Bytes go straight to the block store; the server verifies each block hashes to its name."},
 {"from":"Device A","to":"Metadata","label":"commit again","why":"Now every referenced block exists."},
 {"from":"Metadata","to":"Metadata","label":"txn: version 6, journal seq 1042","hl":true,"why":"One single-shard transaction: base version still 5, so write the chunk list and append to the namespace journal atomically."},
 {"from":"Metadata","to":"Device A","label":"200 version 6","why":"Device A advances its cursor; the notification service pings the user's other devices."}]}
```

## Key decisions

> [!KEY] Content-addressed blocks
> **Choice:** split files into about 4 MB blocks named by their SHA-256. **Why:** delta sync, resumable transfers and global dedup fall out for free; a version is just a list of names. **Cost:** garbage collection of unreferenced blocks, and cross-user dedup can leak information.

> [!KEY] Separate metadata from blocks
> **Choice:** a sharded, strongly consistent metadata store; a cheap, immutable, eventually-replicated block store. **Why:** metadata needs transactions; blocks need only durability and throughput. **Cost:** two systems to keep in step (commit only after blocks exist).

> [!KEY] Per-namespace journal + cursor
> **Choice:** each user root or shared folder has an ordered change log; devices remember the last seq they applied. **Why:** incremental sync, offline catch-up and "what changed" are one query. **Cost:** a huge shared namespace becomes a hot shard.

> [!KEY] Optimistic concurrency, keep both on conflict
> **Choice:** commits carry base_version; a mismatch makes the loser save a conflicted copy. **Why:** never lose user data, never block editing offline. **Cost:** the user merges manually.

## Deep dives

### 1. Chunking and delta sync

Files are split into blocks (Dropbox described 4 MB blocks), each identified by its SHA-256 hash. A file version is an ordered list of block hashes.

- Editing a 1 GB file that changes one region re-uploads only the changed blocks.
- Upload resumes block by block.
- Downloads fetch only blocks the device doesn't already have.

> [!DEF] Content-defined chunking (CDC)
> A way to split a file into variable-size chunks where the cut points are chosen by the bytes themselves (wherever a rolling hash over a small sliding window matches a pattern), so inserting data shifts only nearby cut points instead of every later one.

Fixed-size blocks have a weakness: inserting bytes at the start shifts every block boundary, changing all hashes. Content-defined chunking (rolling hash like Rabin fingerprints picks boundaries based on content) keeps most boundaries stable after insertions, at some complexity cost. rsync-style rolling checksums are another option for deltas within blocks.

```diagram
{"type":"array","title":"Insert 10 bytes at the start of a file","rows":[
 {"label":"v1","cells":["h1","h2","h3","h4","h5"]},
 {"label":"fixed","cells":["h1","h2","h3","h4","h5"]},
 {"label":"CDC","cells":["h1","h2","h3","h4","h5"]}],
 "note":"Version 1: five blocks, five hashes.",
 "steps":[
  {"rows":[{"label":"v1","cells":["h1","h2","h3","h4","h5"]},{"label":"fixed","cells":["h1","h2","h3","h4","h5"]},{"label":"CDC","cells":["h1","h2","h3","h4","h5"]}],"note":"Version 1: five blocks, five hashes."},
  {"rows":[{"label":"v1","cells":["h1","h2","h3","h4","h5"]},{"label":"fixed","cells":["h1'","h2'","h3'","h4'","h5'"],"bad":[0,1,2,3,4]},{"label":"CDC","cells":["h1","h2","h3","h4","h5"],"dim":[0,1,2,3,4]}],"note":"Fixed 4 MB boundaries: every block shifts by 10 bytes, so every hash changes and the whole file is re-uploaded."},
  {"rows":[{"label":"v1","cells":["h1","h2","h3","h4","h5"]},{"label":"fixed","cells":["h1'","h2'","h3'","h4'","h5'"],"bad":[0,1,2,3,4]},{"label":"CDC","cells":["h1'","h2","h3","h4","h5"],"bad":[0],"ok":[1,2,3,4]}],"note":"Content-defined chunking cuts where a rolling hash of the bytes hits a pattern, so boundaries move with the content: only one block changes."}]}
```

### 2. Deduplication

Because blocks are content-addressed, identical blocks are stored once across all users. Before uploading, the client sends hashes; the server replies with only the missing ones. Reference counts (or periodic mark-and-sweep GC) delete blocks no longer referenced by any version after retention expires.

Security caveat: cross-user dedup can leak whether someone else has a given file (upload is instant). Mitigations: per-user dedup only for sensitive tiers, or require proof of possession.

### 3. Sync protocol and conflicts

Each namespace has a journal of changes with sequence numbers. Each device stores its cursor (last seen seq). Sync loop: notification arrives (or long poll returns), device fetches changes since cursor, applies them, advances cursor.

Conflicts: device A and B both edit file F based on version 5.

- A commits first: base_version 5 matches latest, so version 6 is created.
- B commits with base_version 5, but latest is 6: server returns 409.
- Resolution: B's client saves its version as "F (B's conflicted copy).docx" and downloads version 6. No data loss; the user merges manually. (Dropbox's documented behaviour.)

Real-time collaborative editors (Google Docs) instead use operational transformation or CRDTs at character level, a different design.

### 4. Metadata consistency

Committing a version must be atomic: either the new chunk list and journal entry exist, or neither. Keep a namespace's metadata on one shard so commits are single-shard transactions with optimistic concurrency (base_version check). Dropbox moved from a single MySQL to a sharded metadata system (Edgestore) and their own block storage (Magic Pocket) as they scaled.

Shared folders are separate namespaces mounted into users' trees, so one shared folder's changes live in one journal regardless of how many users see it.

## Pitfalls

> [!PITFALL] Uploading whole files through the API servers
> Streaming gigabytes through the metadata tier ties up its threads and memory. Clients upload blocks directly to the block store with presigned URLs; the API only handles hashes.

> [!PITFALL] Committing metadata before the blocks exist
> If a version points at a block that never finished uploading, other devices sync a broken file. The server must verify every referenced hash exists before the commit transaction.

> [!PITFALL] Last-writer-wins on conflict
> Silently overwriting one device's edit with another's loses user work, the one unforgivable sin in a sync product. Detect with base_version and keep both.

> [!DEF] Erasure coding
> A storage-redundancy technique that splits data into k pieces and computes m extra parity pieces so that any k of the k + m pieces can rebuild the original; it survives m lost pieces using far less extra space than keeping full copies.
> *Example:* 6 data + 3 parity pieces tolerate 3 failed disks with 1.5x storage, versus 3x for triple replication.

> [!DEEP] How Dropbox actually built it
> - **Blocks and dedup:** Dropbox has described splitting files into 4 MB blocks addressed by SHA-256 since its early architecture talks; the client first asks the server which hashes are missing.
> - **Magic Pocket (2016):** Dropbox moved the bulk of user data (over 500 PB at the time) off Amazon S3 into its own exabyte-scale block store, built around immutable blocks keyed by hash, erasure coding, and cells of storage machines with a separate cross-region replication layer.
> - **Edgestore** is Dropbox's metadata store: a graph-like object model on top of thousands of sharded MySQL instances, with caching, so file metadata gets transactions without a single giant database.
> - **Nucleus (2020):** Dropbox rewrote its desktop sync engine in Rust, modelling three trees (remote, local, and the last synced state) so the client can compute exactly which side changed and deterministically test sync with randomized simulations.
> - **Content-defined chunking** comes from LBFS (Muthitacharoen, Chen and Mazières, SOSP 2001), which used Rabin fingerprints over a 48-byte window to cut chunks averaging 8 KB. rsync (Tridgell, 1996) instead uses a rolling checksum to find matching blocks at any offset.
> - **Dedup as a side channel:** Mulazzani et al. ("Dark Clouds on the Horizon", USENIX Security 2011) showed that hash-based cross-user dedup let attackers learn whether a file existed and even fetch files they knew only by hash; mitigations are proof of ownership or per-user dedup.

## Bottlenecks & follow-ups

- "Huge folder shared by 10K users?" One journal, many readers; notifications fan out via pub/sub; readers fetch changes lazily.
- "Mobile bandwidth?" Mobile clients sync metadata and download content on demand (placeholders), not everything.
- "Version history storage?" Old versions are just old chunk lists referencing mostly the same blocks: cheap.
- "Deletion?" Soft delete into trash for 30 days, then GC unreferenced blocks.
- "Hot shards?" Large enterprise namespaces may need splitting; monitor per-namespace load.

> [!INTERVIEW] Likely follow-ups
> - "Why not just put everything in S3 with versioning?" S3 gives durable bytes, not an ordered change feed, atomic multi-file metadata, dedup, or delta transfer; you still need the metadata plane.
> - "Device offline for a month?" It replays the journal from its cursor; if the journal was compacted past that point, it does a full listing diff instead.
> - "Encrypt files end to end?" Then the server cannot dedup across users (ciphertexts differ) and cannot preview content: an explicit product trade-off.
> - "Large file upload fails halfway?" Already-uploaded blocks are kept; the retry's commit only lists the remaining missing hashes.

> [!REMEMBER]
> - A version is an ordered list of block hashes; blocks are content-addressed, uploaded once, deduped everywhere.
> - Metadata (strong, sharded by namespace, with a journal) is separate from blocks (cheap, immutable, huge).
> - Devices sync by cursor over the journal; conflicts are detected by base_version and kept as conflicted copies.

### Check yourself
- Why split files into blocks identified by hash? :: Enables delta sync (upload/download only changed blocks), resumability, and deduplication.
- What problem does content-defined chunking solve? :: Insertions near the start shifting all fixed-size block boundaries and changing every block hash.
- How does the server detect a sync conflict? :: The commit's base_version doesn't match the latest version (optimistic concurrency).
- How does Dropbox-style sync resolve conflicts? :: Keep both: save the losing edit as a "conflicted copy" file.
- What is the journal and cursor used for? :: Per-namespace ordered change log; devices fetch changes after their cursor to sync incrementally.

### Flashcards
- Content-addressed storage :: Blocks stored and referenced by their cryptographic hash; identical blocks stored once.
- File version representation :: Ordered list of block hashes plus metadata.
- Commit with missing chunks :: Client sends hashes; server replies with hashes it lacks; client uploads only those.
- Content-defined chunking :: Rolling hash picks chunk boundaries from content so edits don't shift all chunks.
- Conflicted copy :: Conflict resolution keeping both versions as separate files.
- Namespace :: Unit of sharding and sync (a user's root or a shared folder) with its own journal.
- Magic Pocket :: Dropbox's in-house exabyte-scale block storage system.

# Case study: payment system
<!-- mins: 16 | tags: case-study, payments, idempotency, ledger -->

> [!TLDR]
> A payment system at 115/s is not a scale problem; it is a **correctness** problem across systems you do not control. Make every hop idempotent (client → us, us → PSP, PSP webhook → us), drive each payment through a conditional state machine that tolerates "unknown" outcomes, record money only as balanced, append-only **double-entry ledger** entries written in the same transaction as the state change, and run **reconciliation** against PSP and bank reports to catch whatever slipped through.

> [!DEF] Double-entry ledger
> An accounting record in which every movement of money is written as at least two entries, debits to some accounts and credits to others, whose totals are equal; entries are never edited, so every balance is the sum of its history and any imbalance reveals an error.

> [!DEF] Payment state machine
> The fixed set of statuses a payment can be in (such as CREATED, PROCESSING, SUCCEEDED, FAILED, REFUNDED) plus the only allowed moves between them; every status change is checked against these rules, so duplicates and out-of-order events cannot corrupt a payment.

> [!DEF] Reconciliation
> The routine process of matching your own records line by line against external records (PSP settlement reports, bank statements) by reference and amount, and flagging anything missing or different for correction.

## Requirements

Functional:

- Merchants (or our own checkout) charge customers via cards, wallets, bank transfers through payment service providers (PSPs) like Stripe, Adyen, Razorpay.
- Refunds (full and partial).
- Pay out merchants/sellers (marketplace model).
- Accurate balances and transaction history; reconciliation with PSP and bank records.

> [!DEF] PCI DSS
> The Payment Card Industry Data Security Standard: the security rules any business that stores, processes or transmits card numbers must follow and be audited against. Systems that never see raw card numbers fall mostly outside its scope.

Non-functional:

- Correctness: never double charge, never lose money; every cent accounted for.
- Strong consistency for money movement; auditability (immutable history).
- Availability: high, but correctness wins over availability.
- Security and compliance: PCI DSS (don't store raw card numbers), encryption, audit logs.
- Scale: 10M payments/day.

## Estimates

- 10M/day, about 115/s average, about 1K/s peak (sales events). Throughput is modest; the challenge is correctness, not scale.
- Ledger entries: each payment produces multiple ledger entries (at least 2, often 4-6 including fees). 50M entries/day x 200 bytes = 10 GB/day, 3.6 TB/year: fits a well-provisioned relational DB with partitioning; archival for older years.

```diagram
{"type":"matrix","title":"Payment load","rows":["Payments","Peak","Ledger entries","Ledger growth","Cost of one bug"],"cols":["Value","How"],
 "values":[["≈ 115/s","10M ÷ 86,400"],["≈ 1K/s","sale events"],["50M/day","~5 per payment"],["3.6 TB/yr","50M × 200 B × 365"],["real money","double charge or loss"]],
 "hl":[[4,0]],"caption":"One Postgres primary handles this throughput; the design effort goes into never being wrong."}
```

## API

```text
POST /v1/payments  Idempotency-Key: <uuid>
     {amount: 4999, currency: "INR", customer_id, payment_method_token, order_id}
     -> 201 {payment_id, status: "PROCESSING" | "SUCCEEDED" | "REQUIRES_ACTION"}
GET  /v1/payments/{id}
POST /v1/payments/{id}/refunds  Idempotency-Key  {amount}
POST /v1/webhooks/psp           (PSP callbacks, signature verified)
GET  /v1/accounts/{id}/balance
```

Amounts as integers in minor units (paise, cents), never floating point.

## Data model

```text
 payments:       payment_id | order_id | amount | currency | status | psp | psp_reference
                 | idempotency_key (unique) | created_at | updated_at
 payment_events: payment_id | seq | from_status | to_status | payload | at   (append-only)
 ledger_entries: entry_id | txn_id | account_id | direction (DEBIT/CREDIT) | amount | currency | created_at
                 (append-only, never updated)
 accounts:       account_id | type (customer_receivable, merchant_payable, fees, psp_clearing, ...) 
 idempotency:    key | request_hash | response | status | expires_at
```

Relational DB (Postgres/MySQL) with ACID transactions; sharded by merchant/account if needed.

## High-level design

> [!DEF] Transactional outbox
> A pattern for reliably publishing events after a database change: the event is written as a row in an "outbox" table in the same transaction as the change, and a separate relay later reads those rows and publishes them to the message queue, so the change and its event can never get out of step.

```diagram
{"type":"flow","title":"Online charge, async confirm, offline check","gap":[176,100],"nodes":[
 {"id":"co","label":"Checkout","sub":"PSP SDK tokenizes card","kind":"actor","col":0,"row":0},
 {"id":"ps","label":"Payment service","sub":"idempotency, states","col":1,"row":0},
 {"id":"psp","label":"PSP","sub":"Stripe / Adyen","kind":"external","col":2,"row":0},
 {"id":"ob","label":"Outbox relay","sub":"CDC / poller","col":0,"row":1},
 {"id":"db","label":"Payments + ledger","sub":"Postgres, ACID","kind":"store","col":1,"row":1,"hl":true},
 {"id":"wh","label":"Webhook handler","sub":"verify sig, dedupe","col":2,"row":1},
 {"id":"k","label":"Kafka","sub":"payment_succeeded","kind":"queue","col":0,"row":2},
 {"id":"rc","label":"Reconciliation","sub":"daily match","col":1,"row":2},
 {"id":"sr","label":"Settlement reports","sub":"PSP + bank","kind":"external","col":2,"row":2}],
 "edges":[{"from":"co","to":"ps","label":"POST + Idem-Key"},{"from":"ps","to":"db","label":"1. PENDING + key"},{"from":"ps","to":"psp","label":"2. charge, key"},
 {"from":"psp","to":"wh","label":"3. webhook","style":"dashed"},{"from":"wh","to":"db","label":"4. state + ledger","hl":true},
 {"from":"db","to":"ob","label":"outbox rows","style":"dashed"},{"from":"ob","to":"k","style":"dashed"},
 {"from":"db","to":"rc","label":"ledger"},{"from":"sr","to":"rc","label":"files"}],
 "groups":[{"label":"Synchronous","nodes":["co","ps","psp"]},{"label":"Async confirmation","nodes":["ob","db","wh"]},{"label":"Downstream and offline","nodes":["k","rc","sr"]}],
 "caption":"Every arrow can be retried or duplicated; the database in the middle is where duplicates are collapsed and money is recorded atomically."}
```

> [!DEF] 3-D Secure (3DS)
> An extra authentication step for online card payments in which the card-issuing bank asks the cardholder to confirm the purchase (for example with an app approval or one-time code) before it authorises the charge.

The PSP can also answer synchronously or with REQUIRES_ACTION (a 3-D Secure redirect); either way the final status is confirmed through the same conditional update. Kafka consumers include the order service, notifications, payouts and analytics. Card data is tokenized client-side by the PSP SDK, so we only ever see tokens, which keeps our servers out of most PCI scope.

```diagram
{"type":"sequence","title":"A timeout, a retry, and no double charge","actors":["Client","Payment","DB","PSP"],"gap":112,"reveal":true,"messages":[
 {"from":"Client","to":"Payment","label":"POST /payments  key K","why":"The client generates K once per checkout attempt and reuses it on every retry."},
 {"from":"Payment","to":"DB","label":"insert K + PENDING","why":"Unique constraint on K, in the same transaction as the payment row: a concurrent duplicate fails here."},
 {"from":"Payment","to":"PSP","label":"charge  key=pay_123","why":"Our payment_id is the PSP idempotency key, so if we retry this call the PSP returns the first result."},
 {"from":"PSP","to":"Payment","label":"(timeout)","style":"dashed","why":"Unknown outcome: the card may or may not have been charged. Do not mark FAILED and do not blindly charge again."},
 {"from":"Payment","to":"Client","label":"202 PROCESSING","why":"Tell the truth: in progress. A status poller will ask the PSP later."},
 {"from":"Client","to":"Payment","label":"retry  key K","why":"The user hits Pay again, or the app auto-retries."},
 {"from":"Payment","to":"DB","label":"K exists → stored reply","why":"Same key, same answer. No second PSP call is made."},
 {"from":"PSP","to":"Payment","label":"webhook: succeeded","style":"dashed","why":"The real outcome arrives. Duplicate deliveries of the same PSP event ID are ignored."},
 {"from":"Payment","to":"DB","label":"txn: SUCCEEDED + ledger","hl":true,"why":"Conditional transition WHERE status='PROCESSING', balanced ledger entries and an outbox event, all in one transaction."}]}
```

## Key decisions

> [!KEY] Idempotency at every hop
> **Choice:** client keys, our payment_id as the PSP key, webhook dedupe by event ID. **Why:** networks retry; exactly-once delivery does not exist, but idempotent effects do. **Cost:** a key table with retention (24 h or more) and careful "in progress" handling.

> [!KEY] Relational DB with ACID transactions
> **Choice:** Postgres/MySQL for payments, ledger and outbox. **Why:** state change + balanced entries + event must commit together; throughput is modest. **Cost:** vertical limits, eventually sharding by merchant or account.

> [!KEY] Double-entry, append-only ledger
> **Choice:** every movement is entries whose debits equal credits; never update, only reverse. **Why:** errors become detectable and every balance is explainable to auditors. **Cost:** more rows, and balances are derived (cache them, verify periodically).

> [!KEY] Transactional outbox for events
> **Choice:** write the event row in the same transaction; a relay publishes to Kafka. **Why:** avoids "DB committed but event lost" (or the reverse). **Cost:** at-least-once publishing, so consumers must dedupe.

## Deep dives

### 1. Idempotency end to end

Double charges come from retries: the client times out and retries, our service retries the PSP call, the PSP sends the webhook twice.

- Client to us: Idempotency-Key unique per checkout attempt. Insert the key with a unique constraint before processing; duplicates return the stored response (or "in progress").
- Us to PSP: pass our payment_id as the PSP's idempotency key (Stripe and others support this), so our retries don't create a second charge.
- Webhooks: dedupe by PSP event ID; state transitions are conditional (only PROCESSING to SUCCEEDED, not SUCCEEDED to SUCCEEDED twice).

### 2. Payment state machine

```diagram
{"type":"graph","title":"Payment state machine","nodes":[
 {"id":"CREATED","x":0,"y":1},{"id":"PROCESSING","x":1.6,"y":1},{"id":"3DS","label":"3DS ACTION","x":1.6,"y":0},
 {"id":"SUCCEEDED","x":3.2,"y":1},{"id":"FAILED","x":3.2,"y":2},{"id":"REFUNDED","x":4.6,"y":1}],
 "edges":[{"from":"CREATED","to":"PROCESSING","directed":true},{"from":"PROCESSING","to":"3DS","directed":true,"bend":-20},{"from":"3DS","to":"PROCESSING","directed":true,"bend":-20},
 {"from":"PROCESSING","to":"SUCCEEDED","directed":true},{"from":"PROCESSING","to":"FAILED","directed":true},{"from":"SUCCEEDED","to":"REFUNDED","directed":true,"w":"(partial)"}],
 "steps":[
  {"hl":["CREATED"],"note":"Row inserted in the same transaction as the idempotency key."},
  {"done":["CREATED"],"hl":["PROCESSING"],"hlEdges":[["CREATED","PROCESSING"]],"note":"PSP call in flight. A timeout leaves the payment here; a poller asks the PSP instead of guessing."},
  {"done":["CREATED"],"hl":["3DS"],"hlEdges":[["PROCESSING","3DS"],["3DS","PROCESSING"]],"note":"The bank demands 3-D Secure: the user completes the challenge and the payment returns to PROCESSING."},
  {"done":["CREATED","PROCESSING"],"hl":["SUCCEEDED"],"hlEdges":[["PROCESSING","SUCCEEDED"]],"note":"UPDATE … SET status='SUCCEEDED' WHERE status='PROCESSING', plus ledger entries, in one transaction. A duplicate webhook updates 0 rows."},
  {"done":["CREATED","PROCESSING"],"hl":["FAILED"],"hlEdges":[["PROCESSING","FAILED"]],"note":"Declined instead: FAILED, and no ledger entries because no money moved."},
  {"done":["CREATED","PROCESSING","SUCCEEDED"],"hl":["REFUNDED"],"hlEdges":[["SUCCEEDED","REFUNDED"]],"note":"A refund appends reversing ledger entries; history is never edited."}]}
```

Transitions are conditional updates (UPDATE ... WHERE status = 'PROCESSING') recorded in payment_events. Unknown outcomes (PSP call timed out) stay PROCESSING; a background job queries the PSP for status rather than blindly retrying or failing.

### 3. Double-entry ledger

Every money movement is recorded as a transaction with at least two entries whose debits equal credits. Balances are derived by summing entries, never stored as a mutable number only.

Example: customer pays 1,000 for a marketplace order, platform fee 100, PSP fee 20.

| Account | Debit | Credit |
|---|---|---|
| PSP clearing (money held at PSP) | 980 | |
| PSP fees expense | 20 | |
| Merchant payable | | 900 |
| Platform revenue | | 100 |
| Total | 1,000 | 1,000 |

Benefits: errors are detectable (the books don't balance), history is immutable (corrections are new reversing entries, never edits), and every balance is explainable. Write all entries of a transaction in one DB transaction. Cached balances can be maintained alongside for fast reads, verified against entries.

### 4. Reconciliation

Our records, the PSP's records, and the bank's can diverge (webhooks lost, partial captures, chargebacks, fees differing from expectation). Daily (or more often), ingest PSP settlement reports and bank statements, match each line to our payments/ledger by reference and amount, and classify mismatches (missing on our side, missing on theirs, amount mismatch). Auto-fix known patterns; queue the rest for finance operations. Reconciliation is how payment systems catch the bugs that idempotency and state machines missed.

## Pitfalls

> [!PITFALL] Treating a timeout as a failure
> A timed-out PSP call may have charged the card. Marking it FAILED invites the user to pay again (double charge); retrying without the same idempotency key does the same. Keep it PROCESSING and ask the PSP.

> [!PITFALL] Floats and mutable balances
> `0.1 + 0.2 != 0.3` in binary floating point, and `UPDATE balance = balance - x` erases history. Use integer minor units and derive balances from immutable entries.

> [!PITFALL] Publishing the event outside the transaction
> Commit then `kafka.send()` loses the event if the process dies in between; send then commit announces money that was never recorded. Use an outbox.

> [!DEEP] How Stripe, Airbnb and Square do it
> - **Stripe idempotency keys:** clients send an `Idempotency-Key` header; Stripe stores the first response for that key and replays it for retries, and keys can be pruned after at least 24 hours. Brandur Leach's "Implementing Stripe-like Idempotency Keys in Postgres" (2017) shows the pattern with atomic phases and recovery points so a crashed request can resume.
> - **Airbnb (Orpheus):** "Avoiding Double Payments in a Distributed Payments System" (Airbnb Engineering, 2019) describes a library that splits each request into pre-RPC, RPC and post-RPC phases, committing idempotency state in database transactions around the network call and classifying errors as retryable or not.
> - **Square (Books):** Square described "Books", an immutable double-entry accounting database service, where every movement is a balanced journal entry and corrections are new entries, for the same auditability reasons as this design.
> - **Why reconciliation is never optional:** chargebacks, partial captures, currency conversion fees and lost webhooks mean external records disagree with yours on some fraction of transactions every day; mature payment teams treat the reconciliation mismatch rate as a core health metric.
> - **Exactly-once effects** in payments come from idempotency + conditional state transitions + an append-only ledger, the same recipe as the transactional outbox and idempotent consumers elsewhere in distributed systems.

## Bottlenecks & follow-ups

- "PSP outage?" Route to a secondary PSP for new payments (multi-PSP routing); in-flight payments remain PROCESSING until status can be checked.
- "Exactly-once?" Not achievable across systems; we get effectively-once via idempotency keys + conditional state transitions + reconciliation.
- "Currency?" Store currency per amount; FX conversions as explicit ledger transactions with rates recorded.
- "Payouts?" Batch job aggregates merchant payable balances, creates payout transactions, calls bank APIs idempotently, reconciles.
- "Why not NoSQL?" Multi-row atomic ledger writes and strong constraints favour a relational DB; scale is modest.
- "Hot account (platform revenue receives every fee)?" Avoid contention by not locking a single balance row; append entries and aggregate, or shard sub-accounts.

> [!INTERVIEW] Likely follow-ups
> - "Walk me through what happens if the server crashes right after the PSP charged the card." Payment stays PROCESSING; the webhook or the status poller moves it to SUCCEEDED; the client's retry with the same key returns the eventual result.
> - "Two webhooks for the same event arrive concurrently?" Unique constraint on PSP event ID plus the conditional `WHERE status='PROCESSING'`: one wins, the other is a no-op.
> - "How do you prove the books are right?" Sum of debits equals sum of credits per transaction and globally; balances re-derived from entries match cached balances; reconciliation matches external reports.
> - "Refund larger than the payment?" Validate against the sum of prior refunds inside the same transaction that writes the refund entries.

> [!REMEMBER]
> - Idempotency at all three hops; an unknown outcome stays PROCESSING until the PSP says otherwise.
> - Money lives in an append-only double-entry ledger, integer minor units, written atomically with the state change and an outbox event.
> - Reconciliation against PSP and bank reports is the safety net that finds what everything else missed.

### Check yourself
- Name the three places idempotency is needed in a payment flow. :: Client requests to our API, our calls to the PSP, and PSP webhooks to us.
- What is the double-entry invariant? :: Every transaction's total debits equal total credits.
- How do you correct a wrong ledger entry? :: Append a reversing entry and a new correct entry; never update or delete.
- What should happen when a PSP call times out? :: Keep the payment PROCESSING and query the PSP for its status later, rather than assuming failure or blindly retrying.
- Why is reconciliation necessary despite idempotency? :: External systems can diverge (lost webhooks, fees, chargebacks); matching against settlement reports finds discrepancies.

### Flashcards
- Money representation :: Integer minor units with explicit currency; never floats.
- Double-entry bookkeeping :: Each transaction has balanced debits and credits across accounts.
- Append-only ledger :: Entries are immutable; corrections are new entries; balances are derived.
- Payment state machine :: Conditional transitions (CREATED, PROCESSING, SUCCEEDED/FAILED, REFUNDED) logged as events.
- PSP idempotency :: Pass our payment_id as the PSP idempotency key so retries don't double charge.
- Reconciliation :: Matching internal ledger to PSP/bank settlement records to detect mismatches.
- PCI scope reduction :: Tokenize cards client-side via PSP SDK so raw card numbers never touch our servers.
- Effectively-once payments :: Idempotency keys + conditional state transitions + reconciliation.

# Case study: leaderboard and top-K (heavy hitters)
<!-- mins: 13 | tags: case-study, leaderboard, redis, top-k -->

> [!TLDR]
> Two problems share this lesson. A **leaderboard** needs exact, real-time ranks: keep scores in a Redis sorted set (hash + skip list, O(log n) update and rank), one key per board and period, with a durable score log to rebuild from. **Top-K heavy hitters** over a 1M events/s stream accepts approximation: partition by item, count with a count-min sketch or Space-Saving counters plus a heap per minute, merge minute buckets into sliding windows, and let a batch job compute exact daily results.

> [!DEF] Leaderboard
> A ranking of players (or any entities) by score that supports updating a score, listing the top N, and finding any one player's exact rank and neighbours, usually in real time.

> [!DEF] Heavy hitters
> The items that occur most often in a large data stream, for example the 100 most-used hashtags in the last hour; finding them is the streaming top-K problem, usually solved approximately to save memory.

> [!DEF] Sorted set (Redis ZSET)
> A Redis data type that stores unique members, each with a numeric score, kept ordered by score; it supports adding or changing a score, getting a member's rank, and reading a range of ranks, each in logarithmic time.

> [!DEF] Skip list
> An ordered linked list with extra "express lane" levels of pointers that skip over many nodes, built using random coin flips; search, insert and delete take O(log n) expected time, like a balanced tree but simpler to implement.

Two related problems: a game leaderboard (exact ranks for players by score) and top-K heavy hitters (most frequent items in a massive stream, like trending hashtags or most-viewed videos).

## Requirements

Functional:

- Leaderboard: update a player's score; show top 100 globally; show a player's rank and nearby players; daily/weekly/all-time boards.
- Top-K: show the top 100 most-played songs / trending hashtags in the last 1 hour and 24 hours.

Non-functional:

- Leaderboard: real-time (rank updates within a second), accurate ranks.
- Top-K: near real-time (minute-level), approximation acceptable.
- Scale: 50M daily players, 25K score updates/s peak; top-K over 1M events/s.

## Estimates

- Leaderboard memory: 50M players in a Redis sorted set at about 100 bytes per entry (member, score, skiplist + hash overhead) = about 5 GB. Fits one Redis instance in memory; ops/s is the constraint.
- 25K updates/s + rank reads 50K/s: one Redis instance handles about 100K simple ops/s; sorted set ops are O(log n), so it's near the limit. Add replicas for reads; partitioning needed for more.
- Top-K stream: 1M events/s, mostly long-tail items; exact counts for all items over 24 hours could be hundreds of millions of keys; sketches cut memory drastically.

```diagram
{"type":"matrix","title":"Leaderboard and top-K load","rows":["Sorted-set memory","Score updates","Rank reads","One Redis node","Stream events","CMS per window"],"cols":["Value","How"],
 "values":[["≈ 5 GB","50M × ~100 B"],["25K/s peak","game servers"],["≈ 50K/s","top-N + my rank"],["≈ 100K ops/s","O(log n) each"],["1M/s","plays, hashtags"],["≈ 1 MB","e.g. 5 × 50K × 4 B"]],
 "hl":[[3,0]],"caption":"Memory fits one Redis node easily; operations per second are what push you to replicas and sharding."}
```

## API

```text
POST /v1/leaderboards/{board}/scores {player_id, delta | score}   -> {new_score, rank}
GET  /v1/leaderboards/{board}/top?n=100                            -> [{player, score, rank}]
GET  /v1/leaderboards/{board}/players/{id}?around=5                -> {rank, score, neighbours[]}
GET  /v1/trending?window=1h&k=100                                  -> [{item, approx_count}]
```

## Data model

```text
 Redis sorted set per board:  lb:{game}:{period}  member=player_id score=points
 Durable score history (SQL/Cassandra): player_id | game | match_id | delta | ts (source of truth)
 Top-K output (Redis/DB): trending:{window} -> list of (item, count), refreshed every minute
```

## High-level design

```diagram
{"type":"flow","title":"Exact leaderboard, approximate trends","gap":[176,92],"nodes":[
 {"id":"gs","label":"Game servers","sub":"authoritative scores","kind":"actor","col":0,"row":0},
 {"id":"ss","label":"Score service","sub":"validate, batch","col":1,"row":0},
 {"id":"log","label":"Score log","sub":"Kafka / DB = truth","kind":"queue","col":2,"row":0},
 {"id":"cl","label":"Players","kind":"actor","col":0,"row":1},
 {"id":"api","label":"Leaderboard API","col":1,"row":1},
 {"id":"rz","label":"Redis sorted sets","sub":"lb:{game}:{period}","kind":"cache","col":2,"row":1,"hl":true},
 {"id":"ev","label":"Events","sub":"plays, hashtags","kind":"actor","col":0,"row":2.3},
 {"id":"kf","label":"Kafka","sub":"partitioned by item","kind":"queue","col":1,"row":2.3},
 {"id":"sw","label":"Stream workers","sub":"CMS + heap / min","col":2,"row":2.3},
 {"id":"sp","label":"Spark batch","sub":"exact daily top-K","col":0,"row":3.3},
 {"id":"tr","label":"Trending cache","sub":"trending:1h","kind":"cache","col":1,"row":3.3},
 {"id":"agg","label":"Aggregator","sub":"merge 60 buckets","col":2,"row":3.3}],
 "edges":[{"from":"gs","to":"ss"},{"from":"ss","to":"log","label":"1. persist"},{"from":"ss","to":"rz","label":"2. ZINCRBY"},
 {"from":"cl","to":"api"},{"from":"api","to":"rz","label":"ZREVRANGE / RANK"},{"from":"log","to":"rz","label":"replay","style":"dashed","bend":40},
 {"from":"ev","to":"kf"},{"from":"kf","to":"sw"},{"from":"sw","to":"agg","label":"top-K / min"},{"from":"agg","to":"tr"},
 {"from":"kf","to":"sp","label":"data lake","style":"dashed"},{"from":"sp","to":"tr","label":"exact daily","style":"dashed"}],
 "groups":[{"label":"Leaderboard: exact, real-time","nodes":["gs","ss","log","cl","api","rz"]},{"label":"Top-K: approximate stream","nodes":["ev","kf","sw","sp","tr","agg"]}],
 "caption":"Both halves keep a durable log as the truth and a fast in-memory structure for reads; only the bottom half trades accuracy for memory."}
```

```diagram
{"type":"sequence","title":"A match ends: update and rank","actors":["Game server","Score svc","Kafka","Redis"],"gap":112,"reveal":true,"messages":[
 {"from":"Game server","to":"Score svc","label":"p42 +50 (match 9)","why":"Scores come from game servers, never from clients, so they cannot be forged."},
 {"from":"Score svc","to":"Score svc","label":"validate, dedupe match 9","why":"Reject impossible scores; the match ID makes a retried report harmless."},
 {"from":"Score svc","to":"Kafka","label":"append score event","why":"The durable log is the source of truth: Redis can always be rebuilt by replaying it."},
 {"from":"Score svc","to":"Redis","label":"ZINCRBY daily/weekly/all","hl":true,"why":"One pipelined round trip updates every period's sorted set in O(log n) each."},
 {"from":"Redis","to":"Score svc","label":"new score 1,250","style":"dashed","why":"ZINCRBY returns the new score."},
 {"from":"Score svc","to":"Redis","label":"ZREVRANK lb p42","why":"Rank = number of members with a higher score, found by walking the skip list in O(log n)."},
 {"from":"Redis","to":"Score svc","label":"3417 (0-based)","style":"dashed","why":"Neighbours are then ZREVRANGE lb 3412 3422."},
 {"from":"Score svc","to":"Game server","label":"score 1,250, rank #3,418","why":"Shown on the post-match screen within milliseconds."}]}
```

## Key decisions

> [!KEY] Redis sorted set as the serving structure
> **Choice:** ZINCRBY / ZREVRANK / ZREVRANGE on one key per board. **Why:** update, rank and top-N are all logarithmic, versus O(n) `COUNT(*) WHERE score > mine` in SQL. **Cost:** memory-bound and single-threaded per key; Redis is a cache of the log, not the truth.

> [!KEY] Separate keys per period
> **Choice:** `lb:game:2025-W03`, `lb:game:2025-01-20` with expiry. **Why:** resets are free (new key) and old boards age out. **Cost:** every score update writes several keys (pipeline them).

> [!KEY] Exact where it matters, approximate elsewhere
> **Choice:** exact ranks for the top segment, percentile buckets for the long tail; sketches for trending. **Why:** nobody needs to know they are #3,456,789 exactly, and exact counts of every hashtag waste memory. **Cost:** you must explain the error bound.

> [!KEY] Partition the stream by item key
> **Choice:** Kafka partitions keyed by item. **Why:** each item is counted on exactly one worker, so merging per-worker top-K lists is correct. **Cost:** a viral item is a hot partition (pre-aggregate locally first).

## Deep dives

### 1. Why Redis sorted sets for leaderboards

A sorted set is a hash map plus a skip list: ZADD/ZINCRBY O(log n), ZREVRANK O(log n), top-N via ZREVRANGE O(log n + N). A SQL alternative needs ORDER BY score with a rank computation like COUNT(*) WHERE score > mine, which is O(n) per rank query for 50M rows, too slow at this rate.

Ties: sorted sets order equal scores lexicographically by member. To make earlier achievers rank higher, encode score = points x 10^10 + (MAX_TS - timestamp) or similar composite.

Periodic boards: separate keys per period (lb:game:2025-W03) with expiry. Rebuild from the durable score log if Redis loses data.

### 2. Scaling beyond one Redis node

Options:

- Read replicas for top-N and rank reads; writes still on one primary.
- Shard by score range: each shard holds players in a score range; a player's global rank = local rank + count of players in all higher shards (maintained counters). Moving players between shards when scores cross boundaries adds complexity.
- Approximate ranks for the long tail: exact rank for top 10K (sorted set), percentile buckets (histogram of score ranges) for everyone else: "you are in the top 12%". Most players don't need exact rank 3,456,789.
- Shard by player and compute top-N by merging each shard's top-N (scatter-gather): top-N is easy, exact individual rank is harder.

### 3. Top-K heavy hitters in a stream

Exact counting per item per window uses memory proportional to distinct items. Approaches:

> [!DEF] Space-Saving algorithm
> A streaming algorithm that finds frequent items with a fixed number K' of counters: a tracked item increments its counter; an untracked item replaces the item with the smallest counter and takes that count plus one. Any item's count is overestimated by at most N/K', where N is the stream length.

| Approach | How | Trade-off |
|---|---|---|
| Exact hash map + heap | Count everything per window | Memory heavy with long tail |
| Count-min sketch + heap | Sketch estimates counts; heap keeps current top K candidates | Fixed memory; overestimates; may misrank near the boundary |
| Space-Saving / Misra-Gries | Keep K' counters; replace min when a new item arrives | Deterministic error bounds; small memory |
| Batch MapReduce | Exact counts per day offline | Accurate but hours late |

Parallelism: partition the stream by item key so each worker counts a disjoint set of items exactly-ish, then merge per-worker top-K (merging top-K lists is exact only if items are partitioned by key; otherwise an item spread across workers could be missed).

Sliding windows: keep per-minute top-K summaries (or per-minute sketches, which are mergeable by addition) and merge the last 60 for the hourly view.

```diagram
{"type":"matrix","title":"Count-min sketch: 3 hash rows × 8 counters","rows":["h1","h2","h3"],"cols":["0","1","2","3","4","5","6","7"],"scale":"heat",
 "values":[[3,0,11,1,0,4,0,2],[0,5,1,0,0,12,2,1],[11,0,0,3,2,0,1,4]],
 "steps":[
  {"values":[[3,0,11,1,0,4,0,2],[0,5,1,0,0,12,2,1],[11,0,0,3,2,0,1,4]],"hl":[[0,2],[1,5],[2,0]],"note":"Event '#ai' arrives. Its three hashes point at column 2, 5 and 0, one counter per row."},
  {"values":[[3,0,12,1,0,4,0,2],[0,5,1,0,0,13,2,1],[12,0,0,3,2,0,1,4]],"hl":[[0,2],[1,5],[2,0]],"note":"Add 1 to each of those three counters. Memory never grows, however many distinct items exist."},
  {"values":[[3,0,12,1,0,4,0,2],[0,5,1,0,0,13,2,1],[12,0,0,3,2,0,1,4]],"hl":[[0,2],[2,0]],"note":"Estimate = min(12, 13, 12) = 12. Row h2 also counts a colliding item; taking the minimum limits overcounting, and it never undercounts."}],
 "caption":"Sketch counts feed a min-heap of the K best candidates; only the heap's items are reported."}
```

With width \( w = \lceil e/\varepsilon \rceil \) and depth \( d = \lceil \ln(1/\delta) \rceil \), every estimate satisfies

$$
\hat{f}(x) \le f(x) + \varepsilon N \quad \text{with probability at least } 1 - \delta
$$

where \( f(x) \) is the true count of item \( x \), \( \hat{f}(x) \) the estimate, \( N \) the total number of events in the window, \( \varepsilon \) the allowed error fraction and \( \delta \) the failure probability. Example: \( \varepsilon = 10^{-4} \), \( \delta = 0.01 \) gives 27,183 × 5 counters, about 0.5 MB with 4-byte counters.

> [!DEF] Lambda architecture
> A data-processing design that runs two paths over the same events: a fast streaming path that gives approximate, up-to-the-minute results and a slower batch path that later recomputes exact results, which replace the streaming ones.

This mirrors the lambda idea: fast approximate stream results plus an exact batch result for reporting.

## Pitfalls

> [!PITFALL] Computing rank with SQL on every request
> `SELECT COUNT(*) FROM scores WHERE score > :mine` scans or walks an index of 50M rows per call. At 50K rank reads/s the database melts; use a structure where rank is O(log n).

> [!PITFALL] Making Redis the only copy
> Failover with async replication loses the last writes, and a flushed instance loses everything. Keep the durable score log and be able to rebuild a board by replay.

> [!PITFALL] Merging top-K lists from randomly partitioned workers
> If '#ai' is spread across 10 workers with 40 hits each, it may be in no worker's local top-K but be first globally. Partition by item key, or merge sketches (which add) rather than lists.

> [!DEEP] How production systems count
> - **Redis sorted sets** are a dictionary (member → score) plus a skip list ordered by (score, member), with each skip-list level storing span counts so ZRANK is O(log n). Small sets (up to 128 entries by default) use a compact listpack encoding instead.
> - **RedisBloom's TOPK** data type implements HeavyKeeper (Gong et al., USENIX ATC 2018), a sketch that decays counters of colliding items probabilistically, which gives better top-K accuracy than count-min + heap in the same memory.
> - **Twitter** open-sourced Algebird, a Scala library of mergeable aggregations (count-min sketch, HyperLogLog, top-K) built on monoids, and Summingbird (2013), which ran the same aggregation code in streaming (Storm) and batch (Hadoop) modes: the lambda architecture used for counts like trends.
> - **Classic algorithms:** Misra and Gries (1982) and Space-Saving (Metwally, Agrawal and El Abbadi, ICDT 2005) keep K' counters with deterministic error at most \( N/K' \); count-min sketch is from Cormode and Muthukrishnan (2005).
> - **Huge leaderboards:** systems with hundreds of millions of players typically show exact ranks for the top tiers and a percentile ("top 3%") computed from a score histogram for everyone else, often per region or per league, which also keeps each sorted set small.

## Bottlenecks & follow-ups

- "Cheating/invalid scores?" Server-authoritative scoring; validate on game servers; anomaly detection.
- "Friends leaderboard?" Fetch friends' scores with ZMSCORE (or pipeline ZSCORE) on the global set and sort the small list, or maintain per-user friend boards if friend lists are small.
- "Redis failover loses recent updates?" Replay the score event log from Kafka/DB offsets.
- "Hot key (global board)?" Writes are serialized on one key; batch increments per player over 100 ms windows in the score service before applying.
- "Why not just query the database every minute?" Fine for small scale; doesn't give real-time rank updates at 25K/s.

> [!INTERVIEW] Likely follow-ups
> - "Two players tie: who ranks higher?" Encode `points × 10^10 + (MAX_TS − ts)` as the score so earlier achievers win, or tie-break on member order deliberately.
> - "Weekly reset at midnight Sunday in every timezone?" Boards are keyed by period in a defined timezone (often UTC or per region); a new key starts empty and the old one expires.
> - "How accurate is your trending list?" State the bound: estimate within \( \varepsilon N \) with probability \( 1 - \delta \), and the batch job corrects the daily report.
> - "Scale to 1B players?" Shard by region/league, exact top-N via scatter-gather, percentile buckets for global rank.

> [!REMEMBER]
> - Leaderboard = Redis sorted set (hash + skip list): O(log n) update, rank and top-N; durable log as truth; keys per period.
> - Heavy hitters = partition by item, count-min sketch or Space-Saving + heap per minute, merge buckets for sliding windows.
> - Exact for the top, approximate for the tail; batch recomputation for exact reports.

### Check yourself
- Why are Redis sorted sets well suited to leaderboards? :: Updates, rank lookups, and top-N range queries are all O(log n) (+N) using a skip list plus hash.
- How do you break ties so earlier achievers rank higher? :: Encode a composite score combining points and an inverted timestamp.
- How can you give ranks to 500M players cheaply? :: Exact ranks for the top segment and percentile buckets (score histograms) for the long tail.
- Why partition the stream by item key for top-K? :: So each item is counted on one worker, making the merge of per-worker top-K lists correct.
- What do count-min sketches contribute to top-K? :: Fixed-memory frequency estimates used with a heap of candidates.

### Flashcards
- Redis sorted set internals :: Hash map + skip list; O(log n) insert/rank.
- ZREVRANK :: Rank of a member with highest score first (0-based).
- Leaderboard periods :: Separate sorted sets per day/week with expiry.
- Space-Saving algorithm :: Fixed K' counters; new item replaces the minimum counter and inherits its count + 1.
- Sliding window top-K :: Keep per-minute summaries/sketches and merge the last N buckets.
- Approximate rank :: Percentile from a score histogram instead of exact position for the long tail.

# Case study: distributed job scheduler
<!-- mins: 14 | tags: case-study, scheduler, queues, leases -->

> [!TLDR]
> A distributed scheduler separates **triggering** from **executing**. Scheduler nodes each own a set of job shards (leases in etcd) and range-scan an index on `next_run_at` every second, inserting one execution row per (job_id, scheduled_time) so duplicate triggers are no-ops, then enqueue it. Workers claim executions with **leases**, heartbeat, and write results with a fencing token; expired leases are retried. The guarantee is at-least-once, so jobs must be idempotent, and round-time spikes (100K jobs at 00:00) are flattened by prefetching and jitter.

> [!DEF] Distributed job scheduler
> A service that runs tasks at specified future times or on repeating schedules across a cluster of machines, so that no single machine failing causes runs to be skipped.
> *Example:* "send the weekly report every Monday 09:00 IST" or "retry this webhook in 10 minutes".

> [!DEF] Cron expression
> A compact text format for repeating schedules with five fields: minute, hour, day of month, month and day of week, where * means "every".
> *Example:* "0 2 * * *" means every day at 02:00.

> [!DEF] Fencing token
> A number that increases every time a lease or lock is granted and is attached to every write the holder makes; the storage rejects writes carrying a lower token than the latest it has seen, so a holder whose lease silently expired cannot overwrite its successor's work.

## Requirements

Functional:

- Submit jobs to run once at a given time or on a recurring cron schedule.
- Jobs execute user-provided work (an HTTP callback, a container, or a task handler).
- Retries with backoff on failure; timeouts; job status and history.
- Cancel/pause jobs.

Non-functional:

- Scale: 100M job executions/day; 10M active recurring schedules.
- Timing precision: jobs start within a few seconds of their scheduled time.
- At-least-once execution (never silently skip); avoid duplicate concurrent runs of the same execution.
- Highly available: no single scheduler node failure stops scheduling.

## Estimates

- 100M executions/day = about 1.2K/s average; schedules cluster on round times (top of the hour, midnight), so peaks can be 50-100x: 100K jobs due in the same second at 00:00.
- Metadata: 10M schedules x 1 KB = 10 GB. Execution history: 100M/day x 300 bytes = 30 GB/day; keep 30 days hot (about 1 TB), archive older.

```diagram
{"type":"matrix","title":"Scheduler load","rows":["Executions","Midnight spike","Schedules","History/day","Hot history","Shards"],"cols":["Value","How"],
 "values":[["≈ 1.2K/s avg","100M ÷ 86,400"],["100K in 1 s","round-time cron"],["10 GB","10M × 1 KB"],["30 GB","100M × 300 B"],["≈ 1 TB","30 days"],["1,024","leased to nodes"]],
 "hl":[[1,0]],"caption":"Average load is trivial; the design is driven by the 80x spike at round times and by never losing a run."}
```

## API

```text
POST /v1/jobs {name, schedule: "0 2 * * *" | run_at, timezone, target: {type: "http", url, payload},
               timeout_s, max_retries, concurrency_policy: "forbid"|"allow"}  Idempotency-Key
     -> 201 {job_id, next_run_at}
GET  /v1/jobs/{id}                    GET /v1/jobs/{id}/executions?cursor=
POST /v1/jobs/{id}/pause | /resume    DELETE /v1/jobs/{id}
```

## Data model

```text
 jobs:        job_id | owner | schedule | timezone | target | timeout | max_retries | status
              | next_run_at (indexed) | shard_id
 executions:  execution_id = (job_id, scheduled_time) unique | status (QUEUED/RUNNING/SUCCEEDED/FAILED)
              | attempt | worker_id | lease_expires_at | started_at | finished_at | error
```

The unique key (job_id, scheduled_time) makes triggering idempotent: a duplicate trigger for the same slot is a no-op.

## High-level design

```diagram
{"type":"flow","title":"Trigger, queue, execute","gap":[180,96],"nodes":[
 {"id":"cl","label":"Clients","kind":"actor","col":0,"row":0},
 {"id":"api","label":"API service","sub":"validate cron, tz","col":1,"row":0},
 {"id":"db","label":"Jobs DB","sub":"(shard, next_run_at)","kind":"store","col":2,"row":0},
 {"id":"sch","label":"Scheduler nodes","sub":"own shards, poll 1 s","col":1,"row":1,"hl":true},
 {"id":"etcd","label":"etcd","sub":"shard leases","kind":"store","col":2,"row":1},
 {"id":"w","label":"Worker pool","sub":"lease + heartbeat","col":0,"row":2},
 {"id":"q","label":"Queue","sub":"Kafka / SQS","kind":"queue","col":1,"row":2},
 {"id":"ex","label":"Executions","sub":"unique (job, time)","kind":"store","col":2,"row":2},
 {"id":"rp","label":"Lease reaper","sub":"requeue expired","col":1,"row":3}],
 "edges":[{"from":"cl","to":"api"},{"from":"api","to":"db","label":"next_run_at"},{"from":"sch","to":"db","label":"due? SKIP LOCKED"},
 {"from":"sch","to":"etcd","label":"lease","style":"dashed"},{"from":"sch","to":"ex","label":"insert once","hl":true},{"from":"sch","to":"q","label":"enqueue"},
 {"from":"q","to":"w","label":"pull"},{"from":"w","to":"ex","label":"claim, result","bend":-50},
 {"from":"rp","to":"ex","label":"expired?","style":"dashed"},{"from":"rp","to":"q","label":"retry","style":"dashed"}],
 "groups":[{"label":"Submit","nodes":["cl","api","db"]},{"label":"Trigger","nodes":["sch","etcd"]},{"label":"Execute","nodes":["w","q","ex"]}],
 "caption":"Triggering is cheap and must be exactly-once per slot (unique key); executing is expensive and at-least-once (leases + retries)."}
```

> [!DEF] SELECT ... FOR UPDATE SKIP LOCKED
> A SQL locking clause (PostgreSQL, MySQL 8) that locks the selected rows for the current transaction and silently skips rows another transaction has already locked, so several workers can pull different rows from the same table without blocking each other.

The scheduler loop, every second, for its own shards:

```sql
SELECT job_id, next_run_at FROM jobs
WHERE shard_id IN (:mine) AND next_run_at <= now() + interval '5 seconds'
ORDER BY next_run_at LIMIT 1000 FOR UPDATE SKIP LOCKED;
-- per job, in the same transaction:
INSERT INTO executions (job_id, scheduled_time, status) VALUES (:j, :t, 'QUEUED') ON CONFLICT DO NOTHING;
UPDATE jobs SET next_run_at = :next_cron_occurrence WHERE job_id = :j;
-- then enqueue execution_id (delayed until the exact time if early)
```

Workers claim an execution (lease), run the target with a timeout, heartbeat to extend the lease and record the result; on failure they schedule a retry with backoff or mark it FAILED and send it to a DLQ with an alert. The lease reaper requeues executions whose lease expired without completion (attempt + 1).

```diagram
{"type":"sequence","title":"One cron slot, end to end","actors":["Scheduler","DB","Queue","Worker"],"gap":112,"reveal":true,"messages":[
 {"from":"Scheduler","to":"DB","label":"due in my shards?","why":"A range scan on (shard_id, next_run_at) with SKIP LOCKED, never a full table scan."},
 {"from":"DB","to":"Scheduler","label":"job 77 @ 00:00","style":"dashed","why":"Fetched a few seconds early so the enqueue is ready when the clock hits 00:00."},
 {"from":"Scheduler","to":"DB","label":"insert (77, 00:00); next=01:00","hl":true,"why":"One transaction: the unique key makes a second trigger for the same slot a no-op, and next_run_at moves forward."},
 {"from":"Scheduler","to":"Queue","label":"enqueue exec, delay to 00:00","why":"If the scheduler crashes before this, a recovery scan finds QUEUED executions that were never enqueued."},
 {"from":"Queue","to":"Worker","label":"deliver","why":"Workers pull, which gives natural backpressure."},
 {"from":"Worker","to":"DB","label":"claim: lease token 9","why":"lease_expires_at = now + timeout + margin; the token increases on every claim (a fencing token)."},
 {"from":"Worker","to":"Worker","label":"run, heartbeat","why":"Long jobs extend the lease periodically; a dead worker stops extending."},
 {"from":"Worker","to":"DB","label":"SUCCEEDED where token = 9","why":"If another worker took over (token 10), this write matches 0 rows and is ignored."}]}
```

## Key decisions

> [!KEY] Shard ownership via leases
> **Choice:** split jobs into 1,024 shards; each scheduler node holds etcd leases on a subset. **Why:** no two nodes poll the same jobs, and a dead node's shards move automatically. **Cost:** lease edge cases (two owners briefly), handled by the unique key and fencing tokens.

> [!KEY] Idempotent trigger with a unique key
> **Choice:** `UNIQUE (job_id, scheduled_time)` on executions. **Why:** duplicate triggers from failover or retries collapse to one row. **Cost:** one extra insert per run.

> [!KEY] Queue between trigger and execution
> **Choice:** schedulers enqueue; a separate worker pool pulls. **Why:** triggering stays fast even when jobs are slow; workers scale independently; backpressure for free. **Cost:** another system and an extra hop of latency.

> [!KEY] At-least-once with leases and fencing
> **Choice:** a worker owns a run only while its lease is valid; results carry the lease token. **Why:** crashed workers never leave runs stuck. **Cost:** a slow worker may run concurrently with its replacement, so jobs must be idempotent.

## Deep dives

### 1. Finding due jobs efficiently

Scanning 10M jobs each second is impossible; an index on next_run_at turns it into a range scan of due jobs. Partition jobs into shards (e.g. 1,024), each owned by exactly one scheduler node at a time via etcd leases. Each node only polls its shards, so there's no contention and adding nodes rebalances shards.

Alternative: time-bucketed storage (a table or Redis sorted set per minute bucket containing job IDs due in that minute). Schedulers read the current bucket. Good for very high volumes of one-off delayed jobs.

### 2. Avoiding missed and duplicate runs

- Missed: if a scheduler dies, its shard leases expire, another node takes over and polls next_run_at <= now, catching up overdue jobs (with a policy for how late is too late: run once vs skip missed runs).
- Duplicate triggers: two nodes briefly thinking they own a shard (lease edge cases) both try to insert the same (job_id, scheduled_time); the unique constraint lets only one succeed. Fencing tokens (lease revision) on writes add safety.
- Duplicate execution: a worker that stalls past its lease may finish after another worker started a retry. Use lease tokens in result writes and make jobs idempotent; offer concurrency_policy "forbid" (skip if previous run still running).

At-least-once is the guarantee; exactly-once effects require the job itself to be idempotent.

```diagram
{"type":"timeline","title":"A stalled worker and a fencing token","lanes":["Lease","Worker A","Worker B"],"unit":"s","max":50,"width":440,"tick":10,"spans":[
 {"lane":"Lease","start":0,"end":20,"label":"token 9 (A)"},{"lane":"Lease","start":21,"end":50,"label":"token 10 (B)","hl":true},
 {"lane":"Worker A","start":0,"end":12,"label":"running"},{"lane":"Worker A","start":12,"end":27,"label":"GC pause","kind":"idle"},{"lane":"Worker A","start":27,"end":31,"label":"✗","kind":"bubble"},
 {"lane":"Worker B","start":21,"end":39,"label":"attempt 2"},{"lane":"Worker B","start":39,"end":43,"label":"✓","kind":"comm"}],
 "markers":[{"at":20,"label":"lease expires"},{"at":21,"label":"reaper requeues"}],
 "caption":"A wakes up believing it still owns the run; its write carries token 9, the row now holds 10, so it updates 0 rows. Both ran, which is why jobs must be idempotent."}
```

### 3. Thundering herd at round times

> [!DEF] Thundering herd
> A load spike caused by many clients or tasks becoming active at the same instant, such as every cron job set for 00:00 or every client retrying right after an outage, which can overwhelm a system that handles the same total load easily when spread out.

100K jobs due at 00:00:00. Mitigations: pre-fetch jobs due in the next few seconds and enqueue them with delay; spread scheduling of jobs whose owners don't need exact time (add jitter, e.g. "hourly" jobs get a stable random offset); scale worker pools ahead of known peaks; priority queues so latency-sensitive jobs go first.

### 4. Execution: workers, timeouts, retries

- Workers pull from the queue (backpressure-friendly), claim the execution with a lease (lease_expires_at = now + timeout + margin), and heartbeat for long jobs.
- Timeout enforcement: kill the task (container) after timeout; mark failed.
- Retries: exponential backoff with jitter, max_retries, then FAILED + DLQ + alert to the job owner.
- Multi-tenant fairness: per-tenant concurrency limits so one tenant scheduling 1M jobs doesn't starve others.

### 5. Build vs buy

Real-world equivalents: Kubernetes CronJobs (cluster-level), Quartz (JVM, DB-backed clustering), Airflow (DAG workflows for data pipelines), Temporal/Cadence (durable workflows with timers), AWS EventBridge Scheduler. In an interview, design the core but mention these.

## Pitfalls

> [!PITFALL] One cron box
> A single machine running crontab is a single point of failure and silently skips runs while it is down. Leases plus catch-up scans are what make scheduling survive node loss.

> [!PITFALL] Scanning all jobs every second
> `SELECT * FROM jobs` and filtering in code dies at 10M schedules. Index `(shard_id, next_run_at)` and range-scan only what is due.

> [!PITFALL] Promising exactly-once
> Leases expire on slow-but-alive workers, so a run can execute twice. Say at-least-once, provide fencing tokens and a `forbid` concurrency policy, and require idempotent jobs.

> [!DEF] Timing wheel
> A circular array of time slots, each holding the timers due in that slot, with a pointer that advances one slot per tick; adding or firing a timer is O(1), and hierarchical wheels (seconds, minutes, hours) cover long delays.

> [!DEEP] How Google, Airbnb, Dropbox and Kubernetes schedule
> - **Google distributed cron** ("Distributed Periodic Scheduling with Cron", Site Reliability Engineering book, 2016): replicas use Paxos to elect a leader and store state; the leader records both "about to launch" and "launched" for each run in the replicated log, so a new leader knows which launches may be half-done. Launches use deterministic job names so a repeated launch is detected rather than duplicated.
> - **Airbnb Dynein** (2019) is a distributed delayed-job queue built on Amazon SQS and DynamoDB: delayed jobs land in an inbound SQS queue that buffers spikes, the scheduler stores a trigger per job in DynamoDB, queries for overdue triggers and dispatches them to per-service SQS queues that workers consume at least once.
> - **Dropbox ATF** (Async Task Framework, 2020) runs lambda-like tasks with at-least-once delivery, priorities, retries and per-lambda isolation, triggering from a store indexed by scheduled time, essentially this design.
> - **Kubernetes CronJob** exposes the same choices as fields: `concurrencyPolicy` (Allow, Forbid, Replace) and `startingDeadlineSeconds` (how late a missed run may still start).
> - **Timing wheels** (Varghese and Lauck, 1987) give O(1) timer insertion; Apache Kafka uses hierarchical timing wheels for its delayed operations, and schedulers use them for the next few minutes of jobs held in memory.

## Bottlenecks & follow-ups

- "Timezones and DST?" Store schedule with timezone; compute next_run_at in UTC using a timezone library; define behaviour for skipped/repeated hours.
- "Job dependencies (run B after A)?" Workflow/DAG layer on top: B's trigger is A's success event.
- "Jobs DB becomes a bottleneck?" Shard by job_id; separate hot executions table with TTL/partitioning by day.
- "Very long jobs?" Heartbeats, checkpointing, and lease extension.
- "Precision under one second?" Use in-memory timing wheels in scheduler nodes for near-term jobs loaded ahead of time.

> [!INTERVIEW] Likely follow-ups
> - "A scheduler node pauses for 30 s and comes back still thinking it owns its shards?" Its lease expired; writes it makes carry the old lease revision and are rejected, and the unique key blocks duplicate executions.
> - "The system was down for an hour. What runs?" Per-job missed-run policy: run once (most common), run every missed slot, or skip; plus a cap on how late is too late.
> - "One tenant schedules 1M jobs for midnight?" Per-tenant concurrency limits and fair queues so other tenants still run on time.
> - "How do you know it works?" Metrics on trigger lag (actual start minus scheduled time), missed runs, retry rate and DLQ size, with alerts.

> [!REMEMBER]
> - Trigger and execute are separate: leased shards + `next_run_at` index + unique (job_id, scheduled_time) trigger each slot once.
> - Workers run under leases with heartbeats and fencing tokens; expired leases are retried: at-least-once, jobs idempotent.
> - Flatten round-time spikes with prefetch + delayed enqueue, jitter, pre-scaled workers and priorities.

### Check yourself
- How do scheduler nodes avoid scanning all jobs? :: Index on next_run_at with shard ownership; each node range-scans only due jobs in its shards.
- What makes triggering idempotent? :: A unique constraint on (job_id, scheduled_time) for executions.
- How are jobs recovered when a worker dies mid-run? :: Lease expires; a reaper requeues the execution for retry.
- How do you handle 100K jobs due at midnight? :: Prefetch and delay-enqueue ahead of time, jitter flexible jobs, scale workers ahead of peaks, prioritise.
- What delivery guarantee does the scheduler provide? :: At-least-once; jobs must be idempotent for exactly-once effects.

### Flashcards
- Scheduler shard ownership :: Shards of jobs leased to scheduler nodes via etcd; rebalanced on failure.
- Due-job query :: next_run_at <= now ORDER BY next_run_at LIMIT n FOR UPDATE SKIP LOCKED.
- Execution lease :: Worker claims a run until lease_expires_at; heartbeats extend; expiry triggers retry.
- Concurrency policy forbid :: Skip a new run if the previous run of the same job is still running.
- Timing wheel :: In-memory circular buffer of time slots for efficient near-term timer scheduling.
- Missed-run policy :: After downtime, decide whether to run once, run all missed, or skip.

# Case study: LLM chat service at scale (ChatGPT-like)
<!-- mins: 18 | tags: case-study, llm, gpu, inference, streaming -->

> [!TLDR]
> An LLM chat service is a thin CPU tier wrapped around a scarce, expensive GPU tier. The orchestrator loads history, builds and moderates the prompt, checks token-based quotas, and hands it to an inference router that queues by plan and routes to a model replica holding the conversation's cached prefix. Model servers (vLLM, TensorRT-LLM) use **continuous batching** and a **paged KV cache** to keep GPUs full, and tokens stream back over SSE. Throughput is limited by decode memory bandwidth and KV cache memory, so almost every design choice is about using GPU memory well.

> [!DEF] Token (LLM)
> The unit of text a large language model (LLM) reads and writes: a word or piece of a word from the model's fixed vocabulary. The model generates its reply one token at a time, and cost and limits are measured in tokens.
> *Example:* "unbelievable" might be split into "un", "believ", "able"; English averages roughly 4 characters per token.

> [!DEF] Key-value cache (KV cache)
> GPU memory that stores, for every token already processed, the attention "key" and "value" vectors computed at each layer of the model, so generating the next token reuses them instead of recomputing the whole prompt; its size grows with context length and number of concurrent conversations.

> [!DEF] Continuous batching
> A GPU scheduling method for LLM serving in which the batch of sequences is re-formed at every generation step: finished sequences leave and waiting ones join immediately, instead of the whole batch waiting for its longest request.

> [!DEF] Time to first token (TTFT)
> The delay between sending a prompt and receiving the first generated token; with streaming, it is the latency the user actually perceives. Inter-token latency is the gap between each following token.

## Requirements

Functional:

- Users chat with an LLM in conversations; responses stream token by token.
- Conversation history persisted and shown in a sidebar; continue old conversations.
- Multiple models (fast/cheap and large/smart); file/image attachments as a stretch.
- Usage limits per user/plan (messages or tokens per time window).

Non-functional:

- Time to first token (TTFT) under about 1 s at p50; steady streaming (inter-token latency under about 50 ms).
- High availability; graceful degradation under GPU shortage (queue, smaller model, or limits) rather than errors.
- Cost efficiency: GPUs are the dominant cost.
- Safety: content moderation on inputs and outputs; abuse prevention.

## Estimates

- 10M DAU x 10 messages/day = 100M requests/day, about 1.2K/s average, about 4K/s peak.
- Tokens per request: about 2,000 input (system prompt + history + message), about 500 output.
- Output generation load: 1.2K/s x 500 = 600K tokens/s average; about 2M tokens/s at peak.
- GPU capacity (illustrative assumption): one 8-GPU node serving a 70B-class model with continuous batching sustains on the order of a few thousand output tokens/s overall; say 5K tokens/s. Peak needs 2M / 5K = 400 nodes = 3,200 GPUs, before redundancy. Real numbers depend heavily on model, hardware, quantisation, and batch size; the point is that GPU throughput, not CPU or DB, is the bottleneck.
- KV cache memory (Llama-2-7B-like: 32 layers, 32 KV heads, head dim 128, fp16): per token = 2 (K and V) x 32 x 32 x 128 x 2 bytes = 512 KB. A 4K-token context = 2 GB per sequence. KV cache memory limits how many concurrent sequences fit on a GPU. Models with grouped-query attention (fewer KV heads) cut this several-fold.
- Conversation storage: 100M messages/day x 2 KB = 200 GB/day.

```diagram
{"type":"matrix","title":"LLM chat load","rows":["Requests","Output tokens (peak)","Per 8-GPU node","GPUs at peak","KV per token (7B)","KV per 4K context"],"cols":["Value","How"],
 "values":[["1.2K/s, 4K peak","100M ÷ 86,400"],["≈ 2M tok/s","4K/s × 500"],["≈ 5K tok/s","70B, batched"],["≈ 3,200","400 nodes × 8"],["512 KB","2 × 32 × 32 × 128 × 2 B"],["2 GB","4,096 × 512 KB"]],
 "hl":[[3,0]],"caption":"Databases and CPUs are rounding errors here; GPU count and GPU memory per sequence set both cost and capacity."}
```

The KV cache size per token is

$$
\text{KV bytes/token} = 2 \times L \times H_{kv} \times d_{head} \times b
$$

where 2 counts keys and values, \( L \) is the number of layers, \( H_{kv} \) the number of key/value heads, \( d_{head} \) the head dimension and \( b \) bytes per number (2 for fp16).

## API

> [!DEF] Server-sent events (SSE)
> A standard way for a server to stream a sequence of text messages to a browser over one long-lived HTTP response (content type text/event-stream); data flows only from server to client.

```text
POST /v1/conversations                     -> {conversation_id}
POST /v1/conversations/{id}/messages       {content, model, parent_message_id}
     -> 200 text/event-stream (SSE):
        event: token  data: {"delta": "Hel"}
        event: token  data: {"delta": "lo"}
        event: done   data: {"message_id": "...", "usage": {"input_tokens": 2012, "output_tokens": 487}}
POST /v1/messages/{id}/stop                -> cancel generation
GET  /v1/conversations?cursor=             GET /v1/conversations/{id}/messages
Headers on 429: Retry-After, remaining message/token quota
```

## Data model

```text
 conversations: conversation_id | user_id | title | model | created_at | updated_at   (SQL, by user_id)
 messages:      (conversation_id, message_id) | parent_id | role | content | tokens | model | created_at
                (wide-column or sharded SQL; tree via parent_id supports edits/regenerations)
 usage:         user_id | window | tokens_in | tokens_out | requests    (Redis counters + durable rollups)
 prompt/prefix cache metadata lives in the inference layer (GPU memory), not the DB
```

## High-level design

```diagram
{"type":"flow","title":"CPU control plane, GPU serving plane","gap":[176,100],"nodes":[
 {"id":"u","label":"Client","sub":"web / app","kind":"actor","col":0,"row":0},
 {"id":"gw","label":"Edge + API gateway","sub":"TLS, WAF, auth","col":1,"row":0},
 {"id":"rl","label":"Quota store","sub":"Redis RPM / TPM","kind":"cache","col":2,"row":0},
 {"id":"cdb","label":"Conversations","sub":"sharded by user","kind":"store","col":0,"row":1},
 {"id":"orc","label":"Chat orchestrator","sub":"history, prompt","col":1,"row":1},
 {"id":"rt","label":"Inference router","sub":"queues, prefix-aware","col":2,"row":1},
 {"id":"k","label":"Kafka","sub":"usage → billing","kind":"queue","col":0,"row":2},
 {"id":"mod","label":"Moderation","sub":"input + output","col":1,"row":2},
 {"id":"gpu","label":"Model servers","sub":"vLLM, 8×GPU nodes","col":2,"row":2,"hl":true}],
 "edges":[{"from":"u","to":"gw","label":"POST / SSE","dir":"both"},{"from":"gw","to":"rl","label":"quota"},{"from":"gw","to":"orc"},
 {"from":"orc","to":"cdb","label":"load / save"},{"from":"orc","to":"mod"},{"from":"orc","to":"rt","label":"prompt, plan"},
 {"from":"rt","to":"gpu","label":"admit, route"},{"from":"gpu","to":"orc","label":"tokens","style":"dashed","hl":true},
 {"from":"orc","to":"k","label":"usage","style":"dashed"}],
 "groups":[{"label":"Control plane (CPU)","nodes":["gw","orc","mod"]},{"label":"Serving plane (GPU)","nodes":["rt","gpu"]},{"label":"State","nodes":["cdb","k"]}],
 "caption":"Everything except the highlighted box is ordinary web infrastructure; the router exists to keep that box full and to send each conversation where its KV cache already lives."}
```

> [!DEF] Prefix caching
> Reusing the stored KV cache of a prompt's beginning (a shared system prompt or a conversation's earlier turns) when a new request starts with exactly the same tokens, so only the new part has to be processed.

The orchestrator builds the prompt from the system prompt, truncated or summarised history and the new message, counts tokens and chooses the model. The router keeps per-model queues with priority by plan, applies admission control, and prefers a replica that already holds the matching prefix. Model servers (vLLM / TensorRT-LLM / TGI) run tensor-parallel across the GPUs of a node with continuous batching, a paged KV cache and prefix caching. On completion the orchestrator persists the assistant message and records usage.

```diagram
{"type":"sequence","title":"One message, first token to last","actors":["Client","Orchestrator","Router","Model server"],"gap":112,"reveal":true,"messages":[
 {"from":"Client","to":"Orchestrator","label":"POST message (SSE)","why":"The same HTTP response becomes the event stream."},
 {"from":"Orchestrator","to":"Orchestrator","label":"history, prompt, quota","why":"Build ~2,000 tokens of prompt, run input moderation, reserve input + max_tokens against the TPM bucket."},
 {"from":"Orchestrator","to":"Router","label":"enqueue (model, plan)","why":"Paid plans get higher priority; when queues are too deep, free traffic is shed or downgraded first."},
 {"from":"Router","to":"Model server","label":"replica with cached prefix","why":"Earlier turns of this conversation are likely still in that replica's KV cache."},
 {"from":"Model server","to":"Model server","label":"prefill new suffix only","hl":true,"why":"Prefix cache hit: only the new message is prefilled, so time to first token drops from seconds to a few hundred ms."},
 {"from":"Model server","to":"Orchestrator","label":"token, token, …","style":"dashed","why":"Each decode step emits one token for every sequence in the running batch."},
 {"from":"Orchestrator","to":"Client","label":"event: token","style":"dashed","why":"Relayed immediately; output moderation runs on the stream."},
 {"divider":"user closes the tab"},
 {"from":"Orchestrator","to":"Model server","label":"abort","why":"Cancel generation so the KV blocks and batch slot are freed for someone else."},
 {"from":"Orchestrator","to":"Orchestrator","label":"persist message, usage","why":"Save what was generated and publish real token counts to Kafka for billing."}]}
```

## Key decisions

> [!KEY] Continuous batching on dedicated model servers
> **Choice:** vLLM / TensorRT-LLM style iteration-level scheduling. **Why:** decode reads all weights per step, so serving 64 sequences costs barely more than 1; letting requests join and leave every step keeps the batch full. **Cost:** bigger batches raise per-token latency, so cap batch size to the inter-token SLO.

> [!KEY] Prefix-aware routing
> **Choice:** route a conversation's turns (and shared system prompts) to replicas that hold their KV prefix. **Why:** skips most of the prefill, cutting TTFT and GPU cost. **Cost:** load imbalance; the router must trade cache affinity against queue length.

> [!KEY] Limit tokens, not just requests
> **Choice:** RPM + TPM token buckets per user/key, plan quotas, per-user concurrency caps. **Why:** one request can cost 1,000x another. **Cost:** you must estimate cost before generation and reconcile after.

> [!KEY] SSE for streaming
> **Choice:** server-sent events on the POST response. **Why:** one-way, plain HTTP, proxy-friendly; perceived latency becomes TTFT, not total time. **Cost:** disable proxy buffering, handle disconnects and cancellation explicitly.

## Deep dives

### 1. Inference serving: prefill, decode, batching

> [!DEF] Prefill and decode
> The two phases of LLM generation: prefill processes all prompt tokens at once in parallel and fills the KV cache; decode then produces output tokens one per step, each step depending on the previous token.

Generation has two phases:

- Prefill: process all input tokens in parallel, filling the KV cache. Compute-bound; determines TTFT. Long prompts mean slow first token.
- Decode: generate one token at a time, each step reading all model weights and the KV cache. Memory-bandwidth-bound; determines inter-token latency.

Because decode reads all weights per step whether serving 1 sequence or 64, batching many sequences per step multiplies throughput almost for free until compute or KV memory saturates.

- Static batching: wait for a batch, run until all finish. Short requests wait for long ones; GPU idles.
- Continuous (in-flight) batching: at every decode step, finished sequences leave and new ones join (introduced by Orca, popularised by vLLM). Large throughput gains.
- PagedAttention (vLLM): KV cache stored in fixed-size blocks like OS virtual memory pages, eliminating fragmentation so more sequences fit.
- Trade-off: bigger batches raise throughput but increase per-token latency. Tune max batch size per model to meet the inter-token latency SLO.

```diagram
{"type":"timeline","title":"4 batch slots, 8 requests","lanes":["Slot 1","Slot 2","Slot 3","Slot 4"],"unit":"steps","max":16,"tick":2,"width":440,
 "spans":[{"lane":"Slot 1","start":0,"end":8,"label":"R1"},{"lane":"Slot 2","start":0,"end":3,"label":"R2"},{"lane":"Slot 2","start":3,"end":8,"label":"idle","kind":"idle"},
  {"lane":"Slot 3","start":0,"end":5,"label":"R3"},{"lane":"Slot 3","start":5,"end":8,"label":"idle","kind":"idle"},{"lane":"Slot 4","start":0,"end":2,"label":"R4"},{"lane":"Slot 4","start":2,"end":8,"label":"idle","kind":"idle"},
  {"lane":"Slot 1","start":8,"end":12,"label":"R5"},{"lane":"Slot 2","start":8,"end":14,"label":"R6"},{"lane":"Slot 3","start":8,"end":11,"label":"R7"},{"lane":"Slot 4","start":8,"end":13,"label":"R8"}],
 "markers":[{"at":8,"label":"batch 2"}],
 "steps":[
  {"note":"Static batching: R2, R3 and R4 finish early, but their slots sit idle until R1 ends at step 8. R5-R8 wait 8 steps to start; all done at 14."},
  {"spans":[{"lane":"Slot 1","start":0,"end":8,"label":"R1"},{"lane":"Slot 2","start":0,"end":3,"label":"R2"},{"lane":"Slot 2","start":3,"end":9,"label":"R6"},
   {"lane":"Slot 3","start":0,"end":5,"label":"R3"},{"lane":"Slot 3","start":5,"end":8,"label":"R7"},{"lane":"Slot 4","start":0,"end":2,"label":"R4"},{"lane":"Slot 4","start":2,"end":6,"label":"R5","hl":true},{"lane":"Slot 4","start":6,"end":11,"label":"R8"}],
   "markers":[{"at":2,"label":"R5 joins"}],"note":"Continuous batching: a waiting request joins at the very next step after a slot frees. No idle slots, R5 starts at step 2 instead of 8, all done at 11."}]}
```

Other levers: quantisation (FP8/INT8/INT4 weights shrink memory and speed decode with small quality loss), tensor parallelism across GPUs for large models, speculative decoding (a small draft model proposes tokens the big model verifies in one step), and separating prefill and decode onto different GPU pools (disaggregated serving) at very large scale.

### 2. Streaming tokens with SSE

Responses take seconds to tens of seconds; streaming gives perceived speed. SSE fits: one-directional, plain HTTP, works through proxies, auto-reconnect support. The client sends the message via POST and reads the stream on the same response.

Details:

- Disable response buffering at proxies/gateways; send keep-alive comments on long pauses.
- If the client disconnects, cancel generation to free GPU (propagate cancellation to the model server).
- Persist the final message on completion; for resilience, buffer partial output so a reconnecting client can resume (or regenerate).
- WebSockets are an alternative if you need bidirectional features (voice, interruptions).

### 3. Rate limits and quotas per user and per token

Requests vary enormously in cost (10 tokens vs 100K tokens), so limit on tokens, not just requests:

- Requests per minute (RPM) and tokens per minute (TPM) per user/API key, token-bucket in Redis; estimate tokens on admission (input count + max_tokens), then reconcile with actual usage.
- Plan-level quotas (e.g. N messages of the large model per 3 hours), with fallback to a smaller model when exhausted.
- Global admission control: when GPU queues exceed a threshold, shed or delay free-tier traffic first; return 429 with Retry-After.
- Concurrency limit per user (e.g. 2 in-flight generations) to prevent one user monopolising capacity.

### 4. Context management and caching

- Context window limits and cost: long conversations are truncated (keep system prompt and recent turns) or summarised periodically; summary stored with the conversation.
- Prefix (prompt) caching: many requests share the same system prompt, and a conversation's next turn shares its whole history. Model servers can reuse KV cache blocks for an identical prefix, skipping that prefill. Route follow-up turns of a conversation to the same replica (session affinity / prefix-aware routing) to maximise hits. Cuts TTFT and cost substantially.
- Response caching: exact-match caching of full responses rarely helps for chat (unique prompts, sampling randomness), but works for deterministic, repeated queries (temperature 0, FAQs). Semantic caching (embedding similarity) is risky: similar-looking questions may need different answers.

### 5. Reliability, safety, evaluation, cost

- GPU node failures: the router health-checks replicas; in-flight streams on a failed node are retried from scratch (or the client is told to regenerate).
- Multi-region pools; overflow routing to regions with spare GPU capacity.
- Moderation classifiers on input and streamed output; abuse detection by account.
- Evals: offline benchmark suites before model rollout, canary releases with online metrics (thumbs up/down, regeneration rate, latency), A/B tests.
- Cost levers: right-size models per task (route simple queries to a small model), quantisation, batching, prefix caching, autoscaling on queue depth (GPUs are slow to provision, so keep headroom and use reserved capacity for baseline).

```diagram
{"type":"bars","title":"KV cache for one 4,096-token conversation (fp16)","unit":"GB","items":[
 {"label":"7B, MHA","value":2,"note":"32 KV heads"},
 {"label":"8B, GQA","value":0.5,"note":"8 KV heads"},
 {"label":"70B, GQA","value":1.25,"note":"8 KV heads","hl":true},
 {"label":"70B if MHA","value":10,"note":"64 KV heads"}],
 "caption":"Grouped-query attention is why a 70B model can hold more concurrent conversations per GPU than an older 7B one would suggest."}
```

On an 80 GB GPU pair serving a 70B fp16 model (140 GB of weights across 2 × 80 GB leaves about 20 GB), that is only about 16 such conversations in flight, which is why FP8 weights, more GPUs per replica and paged KV memory matter so much.

## Pitfalls

> [!PITFALL] Sizing GPUs by requests per second
> A 50-token reply and a 4,000-token reply are both "one request". Capacity planning, autoscaling and rate limiting must be in tokens (input and output separately).

> [!PITFALL] Ignoring disconnects
> If a closed tab does not cancel generation, the GPU keeps decoding for nobody and holds KV memory. Propagate cancellation all the way to the model server.

> [!PITFALL] Round-robin load balancing across replicas
> It scatters a conversation's turns, so every turn re-prefills the whole history. Use prefix-aware (or at least session-affine) routing, balanced against queue depth.

> [!DEEP] How production inference stacks got here
> - **Orca** (Yu et al., OSDI 2022) introduced iteration-level scheduling: the batch is re-formed at every decode step, the idea now called continuous batching.
> - **vLLM / PagedAttention** (Kwon et al., SOSP 2023) stores the KV cache in fixed-size blocks mapped through a block table, like virtual memory pages, nearly eliminating fragmentation; the paper reports 2-4x higher throughput than prior systems at the same latency. Blocks can be shared copy-on-write across sequences with a common prefix.
> - **SGLang / RadixAttention** (Zheng et al., 2024) keeps cached prefixes in a radix tree with LRU eviction, so any request sharing a prefix (system prompt, few-shot examples, earlier turns) reuses it automatically.
> - **Chunked prefill and disaggregation:** Sarathi-Serve (Agrawal et al., OSDI 2024) splits long prefills into chunks mixed with decode steps to avoid latency spikes; DistServe (Zhong et al., OSDI 2024) and Splitwise (Patel et al., ISCA 2024) run prefill and decode on separate GPU pools because one is compute-bound and the other memory-bandwidth-bound.
> - **Speculative decoding** (Leviathan, Kalman and Matias, ICML 2023; Chen et al., DeepMind, 2023) lets a small draft model propose several tokens that the large model verifies in one forward pass, with an acceptance rule that preserves the large model's output distribution exactly.
> - **Prompt caching as a product:** Anthropic (August 2024) and OpenAI (October 2024) both expose prefix caching in their APIs with discounted prices for cached input tokens, which is exactly the KV-prefix reuse described here; OpenAI applies it automatically for prompts of 1,024 tokens or more.

## Bottlenecks & follow-ups

- "Why is TTFT high for long conversations?" Prefill of long contexts; fix with prefix caching, truncation/summarisation, chunked prefill.
- "GPU capacity exhausted at peak?" Queue with priority by plan, degrade to smaller model, rate limit free tier, shed load.
- "How do you count tokens before generation?" Tokenizer in the orchestrator for input; max_tokens bounds output; reconcile after.
- "Conversation storage at scale?" Shard by user_id; messages in a wide-column store keyed by conversation; titles generated asynchronously by a small model.
- "Tool use / browsing?" Orchestrator runs tool calls between model turns; each call adds latency and must be time-bounded.

> [!INTERVIEW] Likely follow-ups
> - "TTFT p99 spikes at peak but GPUs are not at 100%?" Queueing at admission or long prefills blocking decode steps; look at queue depth, add chunked prefill, separate long-context traffic.
> - "A GPU node dies mid-stream?" The router marks it unhealthy; the orchestrator retries the request on another replica (or tells the client to regenerate); already-streamed tokens cannot be un-sent, so resume from scratch with care.
> - "Launch a new model safely?" Offline evals, then canary a small traffic share and compare thumbs-down rate, regeneration rate, latency and cost before ramping.
> - "Estimate cost per message." GPU-hour price × GPUs per replica ÷ tokens per hour per replica × tokens per message, then show how batching and caching move it.

> [!REMEMBER]
> - Prefill is compute-bound (sets TTFT); decode is memory-bandwidth-bound (sets inter-token latency); batching amortises the weight reads.
> - Continuous batching + paged KV cache + prefix-aware routing keep GPUs full and skip repeated prefill.
> - Plan, limit and bill in tokens; stream over SSE; cancel on disconnect; degrade by plan when GPUs run out.

### Check yourself
- Why is decode memory-bandwidth-bound and why does batching help? :: Each step reads all weights and KV cache to produce one token per sequence; batching shares that read across many sequences.
- What does continuous batching change? :: Sequences join and leave the batch at each decode step, so the GPU isn't idle waiting for the longest request.
- Compute KV cache size per token for 32 layers, 32 KV heads, head dim 128, fp16. :: 2 x 32 x 32 x 128 x 2 bytes = 512 KB per token.
- Why rate limit on tokens rather than requests? :: Request cost varies by orders of magnitude with input and output length.
- How does prefix caching reduce TTFT? :: Reuses KV cache for a repeated prompt prefix (system prompt, prior turns), skipping that part of prefill.

### Flashcards
- TTFT :: Time to first token; dominated by queueing and prefill.
- Inter-token latency :: Time between streamed tokens; dominated by decode step time and batch size.
- Prefill vs decode :: Prefill processes the prompt in parallel (compute-bound); decode generates one token per step (memory-bound).
- KV cache :: Stored keys/values of past tokens per layer so attention doesn't recompute them; consumes GPU memory per sequence.
- PagedAttention :: vLLM technique storing KV cache in fixed-size blocks to avoid fragmentation.
- Speculative decoding :: Small draft model proposes tokens; large model verifies several per step.
- SSE for LLM streaming :: One-way HTTP event stream of token deltas; cancel generation on disconnect.
- TPM limit :: Tokens-per-minute quota per user/key enforced via token bucket.

# Case study: RAG document Q&A system
<!-- mins: 17 | tags: case-study, llm, rag, vector-db, embeddings -->

> [!TLDR]
> RAG Q&A is two pipelines sharing an index. **Ingestion** (async) turns source documents into structure-aware chunks, embeds them, and upserts them with ACL metadata into a vector index and a BM25 index. **Query** resolves the user's groups, runs hybrid retrieval with the ACL filter applied inside the search, fuses the lists (reciprocal rank fusion), reranks with a cross-encoder down to about 8 chunks, and asks the LLM to answer only from those sources with citations. Quality is won in retrieval and measured with evals; latency and cost are dominated by the single LLM call.

> [!DEF] Retrieval-augmented generation (RAG)
> A technique for answering questions with an LLM in which the system first searches a document collection for the passages most relevant to the question, then puts those passages into the prompt so the model answers from them and can cite them.

> [!DEF] Embedding (text embedding)
> A fixed-length list of numbers (a vector, for example 1,024 floats) produced by a model from a piece of text, such that texts with similar meaning get vectors that are close together.
> *Example:* "reset my password" and "credential recovery" get nearby vectors despite sharing no words.

> [!DEF] Approximate nearest neighbour search (ANN)
> Finding the stored vectors closest to a query vector using an index (such as HNSW or IVF) that checks only a small, promising part of the collection, trading a little accuracy (recall) for searches that are thousands of times faster than comparing against every vector.

> [!DEF] BM25
> A classic keyword-ranking formula used by search engines like Elasticsearch: it scores a document higher when it contains the query's words often, especially rare words, with diminishing returns for repetition and a correction for document length.

Design a system where employees ask questions over company documents (wikis, PDFs, tickets) and get grounded answers with citations, using retrieval-augmented generation (RAG).

## Requirements

Functional:

- Ingest documents from sources (Confluence, Google Drive, S3 uploads, ticketing systems); keep in sync with updates and deletions.
- Users ask natural language questions; answers cite source passages.
- Respect permissions: users only get answers from documents they can access.
- Feedback (thumbs up/down) on answers.

Non-functional:

- Answer latency: first token within 2-3 s; full answer streamed.
- Freshness: document changes reflected within minutes to an hour.
- Faithfulness: answers grounded in retrieved text; say "I don't know" when unsupported.
- Scale: 1M documents (about 20M chunks), 50K employees, 200K questions/day.
- Security: strict tenant/ACL isolation; data doesn't leave approved providers.

> [!DEF] Access control list (ACL)
> A list attached to a resource (here, a document) naming which users or groups may access it and how; a search system must check it so people only see what they are allowed to read.

## Estimates

- Chunks: 1M docs x 20 chunks of about 500 tokens = 20M chunks (10B tokens of text).
- Embeddings: 20M x 1,024 dims x 4 bytes (float32) = 80 GB raw vectors; with product quantisation (PQ) or int8, 10-20 GB. HNSW graph overhead adds more. Fits a few vector DB nodes, with replicas.
- Initial embedding cost: 10B tokens through an embedding model, a one-time batch job; incremental updates are small.
- Queries: 200K/day, about 2-3/s average, about 20/s peak. Each query: 1 embedding, 1 vector search (+ keyword search), rerank about 50 candidates, 1 LLM call with about 4K tokens of context, 300 output tokens. The LLM call dominates latency and cost.

```diagram
{"type":"matrix","title":"RAG load","rows":["Chunks","Raw vectors","Compressed","Initial embed","Queries","Prompt per query"],"cols":["Value","How"],
 "values":[["20M","1M docs × 20"],["80 GB","20M × 1,024 × 4 B"],["10-20 GB","int8 / PQ"],["10B tokens","one-time batch"],["≈ 20/s peak","200K/day"],["≈ 4K tokens","8 chunks × 500"]],
 "hl":[[5,0]],"caption":"The index fits on a few nodes and query volume is tiny; what costs money and time is the 4K-token LLM call per question."}
```

## API

```text
POST /v1/ask {question, conversation_id?, filters?: {source, date_range}}
     -> SSE stream: tokens..., then {citations: [{doc_id, title, url, chunk_id, snippet}]}
POST /v1/answers/{id}/feedback {rating, comment}
Ingestion (internal): POST /v1/sources {type, credentials_ref, sync_schedule}
                       webhooks from sources -> /v1/ingest/events
```

## Data model

```text
 documents:  doc_id | source | source_id | title | url | acl (groups/users) | updated_at | content_hash
 chunks:     chunk_id | doc_id | text | position | token_count | embedding_model_version
 vector index (vector DB): chunk_id -> embedding, metadata {doc_id, acl_groups, source, updated_at}
 keyword index (Elasticsearch/OpenSearch BM25): chunk_id -> text, same metadata
 qa_log:     question | retrieved chunk_ids | answer | model | latency | feedback   (for evals)
```

## High-level design

```diagram
{"type":"flow","title":"Ingestion writes the index, queries read it","gap":[176,96],"nodes":[
 {"id":"src","label":"Sources","sub":"Confluence, Drive, S3","kind":"external","col":0,"row":0},
 {"id":"kf","label":"Kafka","sub":"doc_changes","kind":"queue","col":1,"row":0},
 {"id":"pc","label":"Parse + chunk","sub":"~500 tok, headings","col":2,"row":0},
 {"id":"vdb","label":"Vector index","sub":"HNSW + ACL metadata","kind":"store","col":0,"row":1,"hl":true},
 {"id":"emb","label":"Embedding workers","sub":"batched","col":1,"row":1},
 {"id":"bm","label":"BM25 index","sub":"OpenSearch","kind":"store","col":2,"row":1},
 {"id":"u","label":"Employee","kind":"actor","col":0,"row":2.3},
 {"id":"orc","label":"RAG orchestrator","sub":"retrieve, fuse, prompt","col":1,"row":2.3},
 {"id":"acl","label":"ACL cache","sub":"user → groups","kind":"cache","col":2,"row":2.3},
 {"id":"rr","label":"Reranker","sub":"cross-encoder","col":0,"row":3.3},
 {"id":"llm","label":"LLM","sub":"streaming, cites","kind":"external","col":1,"row":3.3},
 {"id":"ev","label":"qa_log","sub":"evals, feedback","kind":"store","col":2,"row":3.3}],
 "edges":[{"from":"src","to":"kf","label":"poll + webhooks"},{"from":"kf","to":"pc"},{"from":"pc","to":"emb","label":"chunks"},{"from":"pc","to":"bm","label":"text"},{"from":"emb","to":"vdb","label":"upsert"},
 {"from":"u","to":"orc","label":"ask / SSE","dir":"both"},{"from":"orc","to":"acl","label":"1. groups"},{"from":"orc","to":"vdb","label":"2. kNN + filter","hl":true},{"from":"orc","to":"bm","label":"2. BM25 + filter"},
 {"from":"orc","to":"rr","label":"3. rerank"},{"from":"orc","to":"llm","label":"4. top 8 + question"},{"from":"orc","to":"ev","label":"log","style":"dashed"}],
 "groups":[{"label":"Ingestion (async)","nodes":["src","kf","pc","vdb","emb","bm"]},{"label":"Query path","nodes":["u","orc","acl","rr","llm","ev"]}],
 "caption":"The two indexes are the only contract between the pipelines; permissions travel with every chunk as metadata so the query side can filter inside the search."}
```

On the ingestion side, deletions remove chunks by doc_id and an unchanged content_hash skips re-processing. On the query side, the orchestrator may first rewrite the question using conversation context, and post-processes the model's chunk IDs into citation links.

```diagram
{"type":"sequence","title":"Answering one question (latency budget)","actors":["User","Orchestrator","Retrieval","LLM"],"gap":112,"reveal":true,"messages":[
 {"from":"User","to":"Orchestrator","label":"ask (SSO token)","why":"Identity comes from SSO; the answer will be limited to what this person may read."},
 {"from":"Orchestrator","to":"Orchestrator","label":"groups + embed: 100 ms","why":"Groups from a short-TTL ACL cache (50 ms); the question is embedded with the same model version as the chunks (50 ms)."},
 {"from":"Orchestrator","to":"Retrieval","label":"kNN 50 + BM25 50, ACL","hl":true,"why":"Both searches apply acl_groups ∩ user_groups inside the search, so restricted chunks never even become candidates (100 ms)."},
 {"from":"Retrieval","to":"Orchestrator","label":"~100 candidates","style":"dashed","why":"Two ranked lists that overlap partly."},
 {"from":"Orchestrator","to":"Orchestrator","label":"RRF → rerank → 8: 150 ms","why":"Fuse by rank, then a cross-encoder scores (question, chunk) pairs jointly and keeps the best 8."},
 {"from":"Orchestrator","to":"LLM","label":"rules + [S1..S8] + question","why":"Answer only from the sources, cite IDs like [S3], say 'not found' otherwise."},
 {"from":"LLM","to":"Orchestrator","label":"tokens (TTFT ≈ 1 s)","style":"dashed","why":"The LLM call is most of the latency and cost of the whole request."},
 {"from":"Orchestrator","to":"User","label":"SSE answer + citations","why":"Chunk IDs are turned into titles and links; the full trace goes to qa_log for evals."}]}
```

## Key decisions

> [!DEF] Cross-encoder reranker
> A model that reads the question and one candidate passage together and outputs a relevance score; it is more accurate than comparing separately computed embeddings but too slow for the whole collection, so it only re-orders a short candidate list.

> [!KEY] Hybrid retrieval with reranking
> **Choice:** dense vectors + BM25, fused with RRF, then a cross-encoder reranker. **Why:** vectors find meaning, BM25 finds exact codes and names, the reranker gives precision at the top. **Cost:** two indexes and about 150 ms of reranking.

> [!KEY] ACL as chunk metadata, filtered inside the search
> **Choice:** every chunk carries its allowed groups; queries pre-filter. **Why:** anything in the prompt can leak into the answer. **Cost:** permission changes must be synced quickly to every chunk of a document.

> [!KEY] Structure-aware chunks of about 500 tokens
> **Choice:** split on headings and paragraphs, small overlap, prepend title and section path. **Why:** chunks must be small enough to retrieve precisely yet self-explanatory. **Cost:** per-format parsers (PDF tables, HTML, slides).

> [!KEY] Versioned embeddings and an eval set
> **Choice:** store embedding_model_version; keep a golden question set. **Why:** model changes need a full re-embed, and every pipeline change needs a measured before/after. **Cost:** backfill compute and eval upkeep.

## Deep dives

### 1. Chunking and embeddings pipeline

- Chunking: split by document structure (headings, paragraphs) into about 300-800 token chunks with small overlap so ideas aren't cut mid-sentence. Too large: retrieval is imprecise and context is wasted; too small: chunks lack context. Prepend title/section headings to each chunk's text before embedding.
- Embedding model choice affects quality; store embedding_model_version per chunk. Changing models requires re-embedding everything (a batch backfill into a new index, then switch), since vectors from different models aren't comparable.
- Incremental sync: content_hash per document; only changed docs are re-chunked and re-embedded; deletions propagate quickly (important for compliance).
- Batch embedding calls for throughput; rate limit against provider quotas; retry idempotently by chunk_id.

### 2. Vector search and hybrid retrieval

Exact nearest neighbour over 20M vectors per query is too slow; use approximate nearest neighbour (ANN) indexes:

| Index | Idea | Trade-off |
|---|---|---|
| HNSW | Multi-layer proximity graph; greedy search from top layer down | High recall and speed; memory heavy |
| IVF (+PQ) | Cluster vectors; search only nearest clusters; PQ compresses vectors | Lower memory; recall depends on clusters probed |

Options: pgvector (Postgres extension; good at moderate scale, transactional with metadata), dedicated vector DBs (Pinecone, Weaviate, Milvus, Qdrant), or OpenSearch/Elasticsearch k-NN alongside BM25.

> [!DEF] Reciprocal rank fusion (RRF)
> A method for merging several ranked result lists into one: each item scores 1/(k + its rank) in every list it appears in, the scores are summed, and items are re-sorted, so items ranked well by several retrievers rise to the top.

Hybrid search: dense vectors capture meaning ("reset my password" matches "credential recovery"), BM25 catches exact terms (error codes, product names, acronyms) that embeddings often miss. Merge with reciprocal rank fusion, then a cross-encoder reranker scores (question, chunk) pairs jointly for much better precision on the final top-k.

Reciprocal rank fusion scores each chunk \( d \) as

$$
\text{RRF}(d) = \sum_{r \in R} \frac{1}{k + \text{rank}_r(d)}
$$

where \( R \) is the set of retrievers (here vector and BM25), \( \text{rank}_r(d) \) is the chunk's position in retriever \( r \)'s list (a chunk missing from a list contributes nothing), and \( k \) is a damping constant, usually 60. Only ranks are used, so the incomparable raw scores never need normalising.

```diagram
{"type":"matrix","title":"RRF with k = 60","rows":["chunk 7","chunk 33","chunk 12","chunk 5"],"cols":["vector rank","BM25 rank","RRF score"],
 "values":[["1","5","0.0318"],["8","1","0.0311"],["2","—","0.0161"],["—","2","0.0161"]],
 "hl":[[0,2],[1,2]],"caption":"Chunks found by both retrievers beat chunks that only one retriever ranked highly: chunk 33 jumps above chunk 12 despite vector rank 8."}
```

```diagram
{"type":"bars","title":"Retrieval funnel for one question","log":true,"items":[
 {"label":"Corpus","value":20000000,"note":"chunks"},
 {"label":"ACL-allowed","value":5000000,"note":"filtered"},
 {"label":"Retrieved","value":100,"note":"50 + 50"},
 {"label":"Fused (RRF)","value":70,"note":"deduped"},
 {"label":"In prompt","value":8,"note":"reranked","hl":true}],
 "caption":"Each stage is more expensive per item and sees fewer items; the LLM only ever reads the last bar."}
```

### 3. Permissions (the part people forget)

Retrieval must never surface chunks the user can't access, or the LLM will leak them. Store ACL groups as metadata on each chunk and apply a filter at query time (pre-filtering inside the ANN search, not post-filtering after top-k, which can return too few results). Sync permission changes from sources promptly; cache user group memberships briefly. For strict multi-tenant isolation, use separate indexes/namespaces per tenant.

### 4. Generation quality and evals

- Prompt: instruct to answer only from provided sources, cite chunk IDs, and say when the answer isn't present. Order the most relevant chunks first; keep the total context focused (more context isn't always better).
- Evals (offline): a golden set of questions with expected sources/answers. Measure retrieval recall@k (did the right chunk make top-k?), answer faithfulness/groundedness (are claims supported by cited chunks, often judged by an LLM grader plus human spot checks), and answer relevance. Run on every change to chunking, embeddings, retriever, prompt, or model.
- Online: feedback rates, "no answer" rate, citation click-through, latency, cost per query.

### 5. Latency and cost

- Latency budget: auth/ACL 50 ms, query embedding 50 ms, retrieval 100 ms, rerank 150 ms, LLM TTFT about 1 s. Stream the answer.
- Cache: query embeddings and retrieval results for repeated questions (keyed by normalised question + ACL group set); exact answer caching only when sources haven't changed.
- Cost: LLM tokens dominate; fewer, better chunks (reranking) cut prompt size; route simple questions to a smaller model; batch ingestion embeddings.

## Pitfalls

> [!PITFALL] Post-filtering permissions
> Taking the top 50 and then removing chunks the user cannot see can leave 0 results, and filtering after generation is far worse: the secret is already in the answer. Filter inside the ANN and BM25 search.

> [!PITFALL] Mixing embedding models in one index
> Vectors from different models (or versions) live in different spaces; cosine similarity between them is meaningless. Re-embed everything into a new index, then switch.

> [!PITFALL] Tuning only by reading answers
> If the right chunk never reaches the prompt, no prompt engineering fixes it. Measure retrieval recall@k separately from answer faithfulness.

> [!DEEP] What the research and production systems say
> - **RAG** was named by Lewis et al. (Facebook AI, NeurIPS 2020), who combined a dense retriever (DPR) with a seq2seq generator; today's systems keep the idea but use off-the-shelf LLMs and prompting instead of joint training.
> - **Reciprocal rank fusion** comes from Cormack, Clarke and Büttcher (SIGIR 2009), who found k = 60 worked well and that RRF beat more elaborate fusion methods. Elasticsearch, OpenSearch and many vector databases now ship it built in.
> - **HNSW** (Malkov and Yashunin, 2016; IEEE TPAMI 2018) is the default ANN index in most vector databases; **product quantization** (Jégou, Douze and Schmid, TPAMI 2011) and Meta's FAISS library (2017) made billion-scale IVF-PQ search practical.
> - **Contextual Retrieval** (Anthropic, September 2024) prepends a short, LLM-generated description of where each chunk sits in its document before embedding and BM25 indexing; Anthropic reported this cut top-20 retrieval failures by 49%, and by 67% when combined with reranking.
> - **Lost in the Middle** (Liu et al., TACL 2024) showed models use information at the start and end of a long context better than in the middle, one reason to send fewer, reranked chunks with the best ones first.

## Bottlenecks & follow-ups

- "Answers hallucinate?" Better retrieval (hybrid + rerank), stricter prompt, refuse when low retrieval scores, faithfulness evals, show citations.
- "Questions need info across many documents (summarise all incidents this quarter)?" Not a top-k problem: use structured metadata queries or map-reduce summarisation offline.
- "Embedding model upgrade?" Dual-write to a new index, backfill, evaluate, switch traffic.
- "Stale or deleted documents in answers?" Deletion events processed with priority; periodic full reconciliation between source and index.
- "Scale to 100x documents?" Shard the vector index, use PQ compression, tiered storage; filter by metadata to shrink search space.

> [!INTERVIEW] Likely follow-ups
> - "A user loses access to a document. How fast does RAG forget it?" ACL change events update chunk metadata with priority; the group cache TTL bounds the delay; state it (for example under 5 minutes).
> - "Why not just use a 1M-token context and skip retrieval?" Cost and latency per question explode, permissions still need filtering, and models attend unevenly over very long contexts; retrieval still pays.
> - "How do you know a change made answers better?" Run the golden set: recall@k for retrieval, faithfulness and relevance for answers, then an online A/B on feedback and no-answer rate.
> - "Multi-hop questions?" Query decomposition or iterative retrieval (retrieve, read, retrieve again), at a latency cost.

> [!REMEMBER]
> - Two pipelines, one index: ingest (parse, chunk ~500 tokens, embed, upsert with ACL) and query (filter, hybrid retrieve, RRF, rerank, generate with citations).
> - Permissions are filtered inside retrieval, never after; embedding model versions are never mixed.
> - Evaluate retrieval (recall@k) and generation (faithfulness) separately on a golden set; the LLM call dominates cost and latency.

### Check yourself
- Why combine vector search with BM25? :: Dense vectors capture semantic similarity; BM25 catches exact terms like error codes and names that embeddings miss.
- Why must ACL filtering happen during retrieval rather than after generation? :: Otherwise restricted content enters the LLM prompt and can leak into answers; pre-filtering also keeps enough valid results.
- What happens when you change the embedding model? :: All chunks must be re-embedded into a new index, since vectors from different models aren't comparable.
- What does a cross-encoder reranker add? :: Jointly scores question-chunk pairs for higher precision on the final few chunks than embedding similarity alone.
- Name two offline RAG eval metrics. :: Retrieval recall@k and answer faithfulness (groundedness); also answer relevance.

### Flashcards
- RAG :: Retrieve relevant chunks and include them in the LLM prompt so answers are grounded and citable.
- Chunk size trade-off :: Too large wastes context and blurs retrieval; too small loses context.
- HNSW :: Graph-based approximate nearest neighbour index; fast and accurate, memory heavy.
- IVF-PQ :: Cluster-based ANN with product-quantised compressed vectors; less memory, tunable recall.
- Reciprocal rank fusion :: Merge ranked lists by summing 1/(k + rank) across retrievers.
- Pre-filtering in vector search :: Apply metadata (ACL) filters inside the ANN search instead of after top-k.
- Faithfulness eval :: Checks that answer claims are supported by the retrieved/cited sources.
- Embedding model version :: Stored per chunk; changing models requires a full re-embed and index switch.
