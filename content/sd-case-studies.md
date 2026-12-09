# Case study: URL shortener (TinyURL / bit.ly)
<!-- mins: 12 | tags: case-study, url-shortener, hashing, caching -->

A classic warm-up. The system is simple, so the interviewer looks for crisp estimates, a good key generation scheme, and a read-optimised path.

## Requirements

Functional:

- Given a long URL, return a short URL (e.g. sho.rt/aZ3kP9q).
- Visiting the short URL redirects to the long URL.
- Optional: custom aliases, expiry time, basic click analytics.

Out of scope: user accounts management UI, link previews.

Non-functional:

- Very high read availability; redirects must be fast (p99 under about 50 ms server-side).
- Short codes must be unique and not guessable in sequence (to avoid enumeration), ideally.
- Durable: a created link should work for years.
- Read-heavy: roughly 100:1 reads to writes.

## Estimates

- Writes: 100M new URLs/day, about 1,200/s average, about 3K/s peak.
- Reads: 100:1, so 10B redirects/day, about 120K/s average, about 300K/s peak.
- Storage: each record about 500 bytes (long URL up to 2 KB but average smaller, code, timestamps, owner). 100M/day x 365 x 10 years = 365B records x 500 B = about 180 TB over 10 years.
- Code length: base62 (a-z, A-Z, 0-9). 62^6 = 56.8 billion, 62^7 = 3.5 trillion. We need 365B over 10 years, so 7 characters.
- Cache: 20% of daily-read URLs are hot. If 1B distinct URLs read per day, 20% x 1B x 500 B = 100 GB, a small Redis cluster.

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

```text
                     +-------------------+
 Client -- POST ---> |  LB -> Write API  | --> Key generator (ranges from counter / KGS)
                     +-------------------+          |
                              |                     v
                              +-------------> URL store (DynamoDB/Cassandra, sharded by code)
                                                    ^
 Browser -- GET /code --> CDN/edge? --> LB --> Redirect service --> Redis cache
                                                    |  (miss) ------+
                                                    v
                                            Click events -> Kafka -> Analytics (stream/batch)
```

Read path: redirect service checks Redis for code; on a miss reads the store and fills the cache; responds with a redirect; asynchronously emits a click event.

## Deep dives

### 1. Generating short codes

| Option | How | Pros | Cons |
|---|---|---|---|
| Hash + truncate | base62(MD5(long_url))[:7] | Stateless, same URL gives same code | Collisions: must check DB and re-hash with salt; extra read per write |
| Counter + base62 | Global counter, encode integer | No collisions, compact | Central counter is a bottleneck/SPOF; sequential codes are guessable |
| Range allocation | Each server leases a block of 1M IDs from a coordinator (ZooKeeper/DB), encodes locally | No per-write coordination, no collisions | Lost ranges on crash (fine); still sequential within a range |
| Pre-generated key service (KGS) | Offline generate random unique codes into a table; servers fetch batches | Random-looking, no collision checks at write time | Extra service and storage; must mark keys used atomically |

Choice: range allocation with a bijective scramble. Each write server leases a range of counter values; before base62-encoding, apply a reversible permutation (e.g. multiply by a large odd constant modulo 62^7 or a small Feistel network) so consecutive IDs produce non-sequential codes. No collisions, no DB check, not trivially enumerable. Custom aliases are inserted with a conditional put (fail if exists).

### 2. 301 vs 302 redirect

- 301 (permanent): browsers cache the redirect; later clicks never reach us. Lower load, but we lose click analytics and can't change/expire the link reliably.
- 302 (temporary) or 307: every click hits our service; accurate analytics, link can be disabled.

Choice: 302 if analytics or expiry matter (bit.ly-style); 301 if only cost matters. Say the trade-off explicitly.

### 3. Scaling reads

- Redis cache-aside with LRU; 300K/s peak spread over a cluster (each node 100K+ ops/s).
- Hit ratio is high because popularity is skewed (a few links get most clicks).
- Viral link = hot key: add a short-lived in-process cache on redirect servers.
- Cache negative lookups (non-existent codes) briefly to blunt enumeration and penetration; optionally a Bloom filter of valid codes.
- Multi-region: replicate the store globally (DynamoDB global tables / Cassandra multi-DC); redirects served from the nearest region.

### 4. Analytics without slowing redirects

Emit click events (code, timestamp, referrer, country, user agent) to Kafka asynchronously. A stream job aggregates counts per code per minute into an OLAP store (ClickHouse, Druid). Redirect latency is unaffected even if analytics is down.

## Bottlenecks & follow-ups

- "What if the key generator coordinator dies?" Servers hold leased ranges; coordinator (ZooKeeper/DB with replicas) only needed when a range is exhausted.
- "Expired links?" Store expires_at; check on read; lazy delete plus a background cleanup job; TTL feature in DynamoDB/Cassandra.
- "Abuse (phishing/malware links)?" Scan long URLs against safe-browsing lists on creation and asynchronously; rate limit creation per user/IP.
- "Same long URL twice?" Either return a new code (simpler) or look up an index on hash(long_url) (dedup at the cost of an extra index).
- "Hot partition in the store?" Codes are scrambled, so writes spread evenly; reads absorbed by cache.

### Check yourself
- Why 7 base62 characters for 365B URLs? :: 62^6 is about 57 billion (too few); 62^7 is about 3.5 trillion (enough headroom).
- What is the trade-off between 301 and 302? :: 301 is cached by browsers (less load, no analytics, hard to change); 302 hits the server each time (analytics, revocable).
- Why is hash-and-truncate code generation awkward? :: Truncated hashes collide, so every write needs a DB existence check and retry with a salt.
- How do you prevent sequential, guessable codes with a counter? :: Apply a reversible permutation/scramble to the integer before base62 encoding (or use a pre-generated random key pool).
- Why keep click analytics off the redirect path? :: To keep redirects fast and available; analytics is processed asynchronously via Kafka.

### Flashcards
- URL shortener read:write ratio assumption :: About 100:1, so caching dominates the design.
- Base62 alphabet :: a-z, A-Z, 0-9 (62 characters).
- Range-based ID allocation :: Servers lease blocks of counter values, then generate locally without coordination.
- Key generation service (KGS) :: Pre-generates unique random codes and hands them out in batches.
- 302 redirect benefit :: Every click reaches the service, enabling analytics and expiry.
- URL store access pattern :: Pure key lookup by code: key-value store sharded by code.

# Case study: distributed rate limiter
<!-- mins: 12 | tags: case-study, rate-limiting, redis -->

## Requirements

Functional:

- Limit requests per client identity (API key, user ID, or IP) per rule, e.g. 100 req/min per user on /search, 10 req/s per API key overall.
- Return 429 with Retry-After and rate-limit headers when exceeded.
- Rules configurable without redeploying (per endpoint, per tier).

Non-functional:

- Low latency overhead: under about 1-2 ms added per request.
- Highly available: limiter failure must not take down the API (decide fail-open vs fail-closed).
- Accurate enough: small over-admission is acceptable; large is not.
- Scale: 1M requests/s across 500 API gateway instances; 50M distinct client keys.

## Estimates

- 1M checks/s, each a Redis operation (or script). A Redis node handles roughly 100K simple ops/s; Lua scripts are heavier, say 50K/s. So about 20-40 Redis primaries, plus replicas.
- Memory: token bucket = 2 numbers + key, about 100 bytes per key per rule. 50M keys x 2 rules x 100 B = 10 GB. Small.
- Network: 1M/s x ~200 bytes = 200 MB/s to the Redis cluster; fine within a datacenter.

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

```text
 Client -> LB -> API Gateway instances (rate-limit middleware) --allowed--> Services
                      |   ^                     \--denied--> 429
                      |   | local rule cache (pushed/polled from Rules service)
                      v   |
                 Redis Cluster (counters, Lua token bucket)
                      (sharded by hash slot of rl key; replicas for failover)
```

The limiter runs as middleware inside the gateway (no extra network hop to a separate service), calling Redis directly. A separate rate-limit service (like Envoy's global rate limit service) is an alternative when many proxies in different languages need it.

## Deep dives

### 1. Algorithm choice

Token bucket: two values per key, allows controlled bursts, easy to express tiers ("100/min with burst 20"). Sliding window counter is an alternative when you want smooth per-window limits with two counters. Fixed window is too bursty at boundaries; sliding log too memory-hungry at 50M keys. Choice: token bucket.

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

### 5. Multi-region

Strict global limits need cross-region coordination (adds 100+ ms). Usually: enforce per region with limit split by expected traffic share, or sync counters asynchronously between regions and accept temporary over-admission.

## Bottlenecks & follow-ups

- "Where should the limiter live: client, gateway, or service?" Gateway for uniform enforcement; services may add their own limits for expensive operations. Client-side limits can't be trusted.
- "How do clients know their limits?" Headers on every response; 429 with Retry-After.
- "How do you limit by cost, not count?" Pass cost (e.g. tokens for LLM calls, rows exported) and deduct that many tokens.
- "How do you change rules live?" Rules stored centrally, pushed to gateways via watch (etcd) or polled every few seconds.
- "Distributed denial of service?" Rate limiting alone isn't enough against large DDoS; combine with CDN/WAF at the edge.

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

# Case study: distributed key-value store / cache
<!-- mins: 14 | tags: case-study, key-value, dynamo, consistent-hashing -->

Design something like Amazon Dynamo, Cassandra, or a distributed cache. This case tests whether you can combine partitioning, replication, quorums, and storage engines into one coherent system.

## Requirements

Functional:

- put(key, value), get(key), delete(key).
- Values up to about 1 MB; keys up to a few hundred bytes.
- Optional TTL per key.

Non-functional:

- Scale: 100 TB of data, 1M ops/s (read:write about 1:1 to 10:1).
- Low latency: p99 under 10 ms.
- Highly available: always writable (AP); tolerate node and rack failures.
- Tunable consistency per request.
- Horizontal scalability: add nodes without downtime.

## Estimates

- 100 TB x replication factor 3 = 300 TB. At about 4 TB usable per node, about 75 nodes for storage; plan 100 for headroom and compaction space.
- 1M ops/s / 100 nodes = 10K ops/s per node: comfortable for SSD-backed LSM stores.
- Average value 10 KB: at 1M ops/s, about 10 GB/s cluster-wide network. With RF=3 writes, internal traffic is higher; 25 Gbps NICs per node needed.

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

```text
 Client (or smart client library knowing the ring)
    |
    v
 Any node (coordinator for this request)
    |  hash(key) -> ring -> preference list [N1, N2, N3]
    +--> N1 --+
    +--> N2   +--> wait for W acks (write) or R replies (read)
    +--> N3 --+

 Each node:
   Commit log (append) -> Memtable (in memory) -> flush -> SSTables on disk
   Bloom filter + sparse index per SSTable; background compaction

 Cluster membership and failure detection: gossip protocol
 Anti-entropy: Merkle trees per token range
```

## Deep dives

### 1. Partitioning: consistent hashing with virtual nodes

Keys are hashed onto a ring; each physical node owns many virtual node tokens. Adding a node takes small slices from many nodes (only about 1/N of data moves), and a failed node's load spreads evenly. Heterogeneous machines get proportionally more tokens.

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

## Bottlenecks & follow-ups

- "How do you add a node?" It picks tokens, streams the corresponding ranges from current owners, then starts serving; gossip propagates the new ring.
- "Hot key?" Consistent hashing won't help; use client-side caching, replicate reads to all N replicas (R = 1 with random replica), or split the key.
- "Large values?" Store large blobs in object storage and keep a pointer.
- "Strong consistency option?" Use consensus (Raft) per partition, like TiKV/CockroachDB, trading latency and availability during partitions for linearizability.
- "Multi-datacenter?" Replicate per DC (e.g. 3 replicas per DC), LOCAL_QUORUM for low latency, asynchronous cross-DC replication.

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
<!-- mins: 10 | tags: case-study, ids, snowflake -->

## Requirements

Functional:

- Generate unique IDs on demand for many services (tweets, orders, messages).
- IDs are numeric and fit in 64 bits.
- IDs are roughly sortable by creation time.

Non-functional:

- Scale: 1M IDs/s across the company at peak; any single service instance up to 10K/s.
- Latency: under 1 ms (ideally in-process).
- Highly available: ID generation must never be the reason a write fails.
- No duplicates, ever, including across datacenters and after restarts.

## Estimates

- 1M IDs/s. A Snowflake generator produces 4,096 IDs per ms = about 4M/s per node, so throughput is not an issue; availability and uniqueness are.
- 41-bit millisecond timestamp covers about 69 years from a custom epoch.
- 10 bits of machine ID = 1,024 concurrent generators. If you have more instances, reduce sequence bits or use a dedicated generator service.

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

```text
 Service instance
   [ App code ] -> [ Snowflake library ]
                      |  at startup: acquire worker_id lease from etcd (renew periodically)
                      |  per call:   ts = now_ms - epoch
                      |              if ts == last_ts: seq = (seq + 1) & 4095
                      |                  if seq == 0: spin until next ms
                      |              else seq = 0
                      |              if ts < last_ts: clock moved back -> wait or error
                      v
   id = (ts << 22) | (datacenter << 17) | (worker << 12) | seq
```

Alternative deployment: a small stateless ID service fleet that each own a worker ID, for languages/services that can't embed the library.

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

## Bottlenecks & follow-ups

- "What if etcd is down?" Existing generators keep running with their current lease until it expires; new instances can't start generating. Use long leases and alert.
- "Can IDs be used for pagination?" Yes: they're time-ordered within skew, so WHERE id < cursor works well.
- "Do IDs leak business info?" They reveal creation time and hint at volume; use opaque public IDs if sensitive.
- "Need strictly monotonic IDs per entity?" Use per-entity sequence numbers (e.g. message sequence per chat) assigned by the entity's owner shard.

### Check yourself
- Why is Snowflake preferred over UUIDv4 here? :: It fits 64 bits and is roughly time-sorted, while UUIDv4 is 128-bit and random.
- How should a generator react when the clock moves backwards? :: Refuse to generate (wait) until the clock passes the last timestamp; alert on large jumps.
- Why lease worker IDs from etcd/ZooKeeper? :: To guarantee no two live generators share a worker ID, even with autoscaling.
- What does k-sorted mean for Snowflake IDs? :: IDs are ordered by time only up to clock skew between generators.

### Flashcards
- Snowflake ID formula :: (timestamp << 22) | (datacenter << 17) | (worker << 12) | sequence.
- Sequence overflow in one ms :: Spin-wait until the next millisecond.
- Sonyflake layout idea :: 10 ms time units to extend lifetime to about 174 years.
- ID service batching :: Return many IDs per call to amortise network cost.
- Worker ID lease lost :: Stop generating until re-acquired to avoid duplicates.

# Case study: notification system
<!-- mins: 12 | tags: case-study, notifications, queues -->

## Requirements

Functional:

- Send notifications via push (iOS APNs, Android FCM), SMS, and email.
- Triggered by internal services (order shipped, new message) and by scheduled campaigns (marketing to millions).
- Respect user preferences (opt-outs per channel and category) and quiet hours.
- Templates with personalisation; track delivery status (sent, delivered, opened).

Non-functional:

- Scale: 10M push, 1M SMS, 5M email per day; campaigns can enqueue 50M in an hour.
- Latency: transactional (OTP, security alerts) within seconds; marketing can take minutes to hours.
- At-least-once delivery, but avoid user-visible duplicates.
- No single provider outage stops all notifications.

## Estimates

- Normal load: 16M/day, about 200/s average. Campaign bursts: 50M/hour, about 14K/s. Design for bursts via queues.
- Notification log: 16M/day x 500 bytes = 8 GB/day, about 3 TB/year. Fits a wide-column store or partitioned SQL with TTL/archival.
- Third-party limits matter more than our compute: SMS providers and APNs/FCM have rate limits and per-message cost (SMS costs real money per message).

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

```text
 Services / Campaign scheduler
        |  POST /notifications
        v
 Notification API --> validate, dedupe (idempotency key), persist log (PENDING)
        |
        v
 Kafka topic "notifications" (partitioned by user_id; separate high/low priority topics)
        |
        v
 Router/Enricher workers: fetch preferences, contact info, render template,
                          apply quiet hours, frequency caps
        |           |               |
        v           v               v
   push queue   sms queue      email queue        (per-channel queues)
        |           |               |
   Push workers  SMS workers   Email workers  --(rate limited)--> APNs/FCM, Twilio/SNS, SES/SendGrid
        |
        v
 Status updates / provider callbacks (webhooks) --> notification_log, analytics
 Failures --> retry with backoff --> DLQ
```

## Deep dives

### 1. Reliability and duplicates

- API: idempotency key per logical notification; a repeated request returns the existing notification_id.
- Workers process at-least-once; before sending, check/update a per-(notification_id, channel) status with a conditional update (PENDING to SENDING). A redelivered message seeing SENT skips the send.
- Retry transient provider errors (5xx, timeouts) with exponential backoff and jitter; permanent errors (invalid token, unsubscribed email) are not retried and update data (remove dead device tokens).
- DLQ after N attempts, with alerting.

Note the inherent gap: if a worker crashes after the provider accepted the message but before recording SENT, a retry duplicates it. Providers that accept an idempotency key help; otherwise accept rare duplicates.

### 2. Priority and isolation

Separate topics/queues per priority and per channel. An OTP must not wait behind a 50M-message campaign. Campaign workers have their own pool and lower concurrency. Per-channel queues isolate failures: an SMS provider outage doesn't block push.

### 3. Rate limits, cost, and provider failover

- Respect provider throughput limits with token buckets per provider/account.
- Per-user frequency caps (e.g. max 3 marketing pushes per day) to avoid annoying users.
- Multiple SMS/email providers with health-based routing: failover when one degrades; route by country for cost.

### 4. Campaign fan-out

A campaign to 50M users isn't one API call per user. The campaign service paginates the audience segment (from a data warehouse or user DB) in batches of 1,000, enqueues batch jobs, and workers expand them. Throttle to a target rate and spread across time zones (send at 10 AM local time).

## Bottlenecks & follow-ups

- "How do you track opens/delivery?" Push: client SDK reports receipt/open; email: tracking pixel and link redirects; SMS: provider delivery receipts via webhooks.
- "User has 3 devices?" Send push to all active tokens; collapse keys so later notifications replace earlier ones on device.
- "Scheduled notifications?" Store with send_at; a scheduler (delayed queue or time-bucketed table) enqueues when due.
- "Template changes?" Version templates; notifications reference a version.
- "In-app notifications?" Store in a per-user inbox table; deliver live via WebSocket if connected.

### Check yourself
- Why separate queues by channel and priority? :: To isolate provider failures and ensure urgent messages (OTP) don't wait behind bulk campaigns.
- How do you avoid duplicate sends with at-least-once workers? :: Idempotency keys at the API plus conditional status transitions per (notification, channel) before sending.
- What should happen on an invalid device token error? :: Don't retry; remove or deactivate the token.
- How do you send a campaign to 50M users without overwhelming providers? :: Batch audience expansion, throttle with rate limiters, spread over time zones.

### Flashcards
- Push providers :: APNs for iOS, FCM for Android (and web push).
- Notification pipeline stages :: API (validate/dedupe) -> queue -> router (preferences, template) -> channel queues -> senders -> status callbacks.
- Permanent vs transient provider errors :: Retry transient (5xx/timeouts) with backoff; never retry permanent (invalid recipient).
- Frequency cap :: Per-user limit on notifications per category per time window.
- Provider failover :: Multiple SMS/email vendors with health-based routing.
- Collapse key :: Push option so newer notifications replace older ones on the device.

# Case study: news feed (Twitter / Instagram)
<!-- mins: 15 | tags: case-study, news-feed, fan-out, caching -->

## Requirements

Functional:

- Users post (text, media).
- Users follow others.
- Home feed: recent posts from followed accounts, newest first (optionally ranked).
- Paginated infinite scroll.

Non-functional:

- Scale: 300M DAU, 500M total users.
- Feed load latency p99 under 200-300 ms.
- High availability; eventual consistency is fine (a post may appear in followers' feeds a few seconds late).
- Read-heavy.

## Estimates

- Feed reads: 300M DAU x 10 feed loads/day = 3B/day, about 35K/s average, about 100K/s peak.
- Posts: 300M x 0.5/day = 150M posts/day, about 1.7K/s average, about 5K/s peak.
- Average followers per user: 200. Fan-out on write: 1.7K posts/s x 200 = 340K timeline inserts/s average, about 1M/s peak.
- Post storage: 150M/day x 1 KB metadata = 150 GB/day, about 55 TB/year. Media separately in object storage (much larger).
- Timeline cache: store last 800 post IDs per active user x 8 bytes = 6.4 KB; for 300M users about 2 TB of Redis (with overhead, more; can keep only for active users).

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

Snowflake post IDs make "newest first" a sort by ID and give natural cursors.

## High-level design

```text
 POST /posts
 Client -> LB -> Post service -> posts DB (+ media in S3/CDN)
                     |
                     +--> Kafka "post_created"
                              |
                              v
                       Fan-out workers --(get followers from follow graph)--> 
                              |   for each follower (non-celebrity author):
                              v   ZADD home:{follower} post_id; trim to 800
                         Timeline cache (Redis cluster)

 GET /feed
 Client -> LB -> Feed service -> 1. read home:{user} from Redis (post IDs)
                                 2. merge in recent posts from followed celebrities (pull)
                                 3. hydrate post IDs -> post objects (post cache / DB)
                                 4. (optional) rank -> return page + cursor
```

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

### 2. Timeline storage and hydration

Timelines store only post IDs (8 bytes), not post content. Hydration fetches post objects by ID from a post cache (Redis/Memcached, multi-get), then author info from a user cache. Benefits: an edited or deleted post is fixed in one place; timelines are compact.

Deletion: remove from post store; hydration skips missing posts. Optionally async-remove IDs from timelines.

### 3. Ranking

Chronological is simplest. Ranked feeds (Instagram, Facebook) fetch a larger candidate set (e.g. 500 IDs from timeline + celebrity posts), compute features (author affinity, engagement, recency, media type), score with an ML model, and return the top 20. Cache the ranked page for the session to keep pagination stable.

### 4. Pagination

Cursor = last post ID seen (or ranked-session token). For chronological: ZREVRANGEBYSCORE home:{u} (cursor -inf LIMIT 0 20. New posts arriving don't shift pages.

## Bottlenecks & follow-ups

- "Celebrity posts?" Hybrid pull. Define celebrity by follower threshold (e.g. > 100K).
- "Fan-out lag at peak?" Kafka buffers; scale fan-out workers; prioritise active users' timelines.
- "Redis failure?" Timelines are a cache; rebuild from posts_by_author of followees (pull) on miss; replicas for faster recovery.
- "Media?" Uploaded via presigned URLs to S3, served via CDN; posts store references.
- "Like counts?" Separate counters service with Redis aggregation, eventually consistent.
- "Unfollow?" Remove that author's posts from the timeline lazily (filter at read using follow set) or via background job.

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
<!-- mins: 16 | tags: case-study, chat, websockets, presence -->

## Requirements

Functional:

- 1:1 chat and group chat (up to about 500 members).
- Messages delivered in real time when online; stored and delivered when the recipient comes online.
- Delivery receipts: sent (server got it), delivered (device got it), read.
- Presence: online / last seen.
- Multiple devices per user; message history sync.
- Media (images, video) via attachments.

Non-functional:

- Low latency: under about 200 ms end-to-end within a region.
- No message loss; per-conversation ordering.
- High availability.
- Scale: 500M DAU.

## Estimates

- Messages: 500M DAU x 40 messages/day = 20B/day, about 230K/s average, about 700K/s peak.
- Storage: 20B x 200 bytes (text + metadata) = 4 TB/day, about 1.5 PB/year before replication. (WhatsApp historically deleted messages from servers after delivery; many products keep history.)
- Concurrent connections: maybe 30% of DAU online at peak = 150M connections. At 500K per gateway server: 300 gateways, plus headroom.
- Presence heartbeats: 150M / 30 s = 5M/s, so heartbeats must stay at the gateway layer and be batched.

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

```text
 Device A                                                   Device B
   | wss                                                       ^ wss
   v                                                           |
 LB -> Gateway G1 --(send)--> Chat service --+--> Message store (Cassandra)
            ^                    |           |   (assign seq, persist)
            |                    |           +--> lookup B in Connection registry
            | ack(seq)           |                  -> B on Gateway G7
            +--------------------+                  -> route to G7 (RPC / pub-sub) --> push to B
                                 |
                                 +--> if B offline: Push notification service (APNs/FCM)
                                 +--> Kafka "messages" -> search indexing, analytics, multi-device sync
 Media: client uploads to S3 via presigned URL, sends media_ref in message; recipients fetch via CDN
```

## Deep dives

### 1. Message flow and delivery guarantees

1. Sender's client generates client_msg_id (for dedupe) and sends over WebSocket.
2. Chat service assigns seq (per-conversation counter: e.g. atomic increment in Redis or a per-conversation owner shard), persists the message, then acks the sender with seq. Single tick = persisted on server.
3. Service looks up recipient devices and pushes to their gateways.
4. Recipient device acks; server updates last_delivered_seq and sends a "delivered" receipt to the sender (double tick).
5. When the recipient opens the chat, client sends read up_to_seq; server updates last_read_seq and notifies sender (read receipt).

Reliability: the sender retries until acked; the client_msg_id makes retries idempotent (server dedupes). The recipient may miss pushes (socket dropped), so on reconnect it syncs: "for each conversation, messages after my last seq". The durable store is the source of truth; pushes are an optimisation.

### 2. Ordering

Global ordering is unnecessary; per-conversation ordering is required. A single sequence per conversation, assigned at one place, provides total order within the conversation. Route all writes for a conversation to the same partition (e.g. Kafka partition or service shard by conversation_id) to make seq assignment simple and consistent. Clients display by seq, not by device timestamps (device clocks are wrong).

### 3. Group chat fan-out

For a group of 200: persist the message once (keyed by conversation), then fan out delivery to members' online devices, grouping recipients by gateway. Offline members get push notifications (possibly collapsed) and sync later. Per-member read receipts in big groups are expensive: aggregate ("read by 37") and update lazily.

Very large groups/channels (100K+ members) switch to a pull model, like a feed: members fetch on open; only notifications are pushed.

### 4. Presence

Heartbeats every 30 s refresh a TTL key; expiry means offline and last_seen = last heartbeat. Presence changes are only sent to contacts who are online and have that chat open (subscribe on demand), and debounced to avoid flapping. Privacy settings control who sees last seen.

### 5. Storage choice

Write-heavy (230K/s), append-only, read by conversation in seq order: wide-column store with partition key (conversation_id, bucket) and clustering by seq. Discord stores trillions of messages this way (moved from Cassandra to ScyllaDB); Facebook Messenger used HBase. Bucketing (e.g. by seq range or time) bounds partition size for long-lived conversations.

## Bottlenecks & follow-ups

- "End-to-end encryption?" With the Signal protocol (WhatsApp), the server stores only ciphertext; keys live on devices. Server can't search or index content; multi-device needs per-device encryption (sender encrypts for each device).
- "User has phone and laptop?" Registry stores all devices; deliver to each; each device syncs by seq independently.
- "Gateway server crashes?" Clients reconnect (jittered backoff) to another gateway, re-register, and sync missed messages.
- "Hot group?" Partition by conversation still concentrates load; acceptable up to group limits; big broadcast channels use the pull model.
- "Message search?" Index into Elasticsearch asynchronously from Kafka (not possible with E2E encryption, where search is on-device).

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
<!-- mins: 15 | tags: case-study, video, transcoding, cdn -->

## Requirements

Functional:

- Creators upload videos (up to several GB).
- Viewers stream videos on many devices and network conditions, with seeking.
- Video metadata: title, description, thumbnails; view counts.
- Out of scope: comments, recommendations (mention briefly), live streaming.

Non-functional:

- Smooth playback: fast start (under 2 s), minimal rebuffering, adapting to bandwidth.
- Massive read scale; highly available streaming.
- Uploads can take minutes to process (eventual availability is fine).
- Cost efficiency: storage and egress dominate costs.

## Estimates

- Uploads: 500K videos/day, average 10 minutes, raw 1 GB each = 500 TB/day raw. YouTube publicly cited hundreds of hours uploaded per minute, so this order is realistic.
- Transcoded renditions: about 6 resolutions x multiple codecs; total often comparable to or larger than the source. Assume 1.5x raw: 750 TB/day stored, about 270 PB/year (before replication). Storage tiering matters.
- Views: 1B views/day, average 5 minutes watched at about 3 Mbps = 1B x 300 s x 3 Mb = 9 x 10^17 bits/day, about 10 Tbps average egress. Only a global CDN can serve this.
- Metadata: 500K/day x 5 KB, tiny by comparison.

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

```text
 UPLOAD
 Creator -> API (create video, presigned multipart URLs) 
    |-- parts --> Object storage (raw bucket)
    v
 upload-complete -> Kafka "video_uploaded"
    v
 Transcoding orchestrator (DAG per video)
    -> split source into chunks (e.g. 10 s GOP-aligned)
    -> parallel transcode workers (CPU/GPU fleet): each chunk x each rendition
    -> merge/package into HLS/DASH segments + manifests
    -> thumbnails, content moderation, copyright fingerprint
    -> write to processed bucket; status = READY; notify creator

 PLAYBACK
 Viewer app -> API (metadata, manifest URL, signed CDN token)
           -> CDN edge (cache hit) --miss--> regional shield --> origin (object storage)
           player picks bitrate per segment (ABR) based on throughput and buffer
```

## Deep dives

### 1. Transcoding pipeline

Why transcode: devices need different codecs (H.264 for compatibility, VP9/AV1/HEVC for efficiency) and resolutions (240p to 4K); raw uploads are huge and in arbitrary formats.

Parallelism: transcoding a 1-hour 4K video serially takes hours. Split at keyframe (GOP) boundaries into chunks, transcode chunks in parallel across many workers, then stitch. A DAG orchestrator (Netflix described its own; generic options include Temporal or Step Functions) tracks tasks, retries failed chunks, and is idempotent per (video, chunk, rendition).

Cost control: transcode popular content into more codecs (expensive AV1 encodes pay off for videos with many views); long-tail videos get fewer renditions, possibly on demand.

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

### 3. CDN strategy

- Popular videos: a small fraction of videos get most views, so edge caches have high hit rates.
- Netflix Open Connect: appliances inside ISPs pre-filled overnight with predicted popular titles (push). Netflix's catalogue is relatively small and predictable, so push works.
- YouTube: huge long-tail catalogue; Google's edge caches (Google Global Cache) pull on demand, with popular content replicated widely.
- Long tail: serve from regional caches or origin; acceptable slightly slower start.
- Signed URLs/tokens prevent hotlinking and enforce access; DRM (Widevine, FairPlay, PlayReady) for licensed content.

### 4. View counts and metadata scale

View events are high volume: batch from clients, send to Kafka, aggregate in a stream job, update counters in Redis and flush to the DB periodically. Display counts are approximate and slightly delayed. Metadata reads are cached heavily (CDN for public metadata, Redis).

## Bottlenecks & follow-ups

- "Upload over flaky mobile network?" Resumable multipart uploads with per-part retries.
- "Transcoding backlog?" Queue-based autoscaling of workers; prioritise by creator/popularity; spot instances for cost.
- "Viral new video?" CDN request collapsing and origin shield prevent origin overload; pre-push to edges if predicted.
- "Storage cost?" Lifecycle tiering of raw sources and rarely watched renditions to cold storage; delete raw after processing if policy allows.
- "Live streaming?" Similar segmenting, but low-latency ingest (RTMP/SRT), real-time transcoding, and short segments/LL-HLS.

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
<!-- mins: 16 | tags: case-study, geospatial, matching, real-time -->

## Requirements

Functional:

- Riders request a ride from pickup to dropoff and see ETA and price estimate.
- Nearby available drivers receive the request; one accepts; the rider is matched.
- Live location of the driver shown to the rider during pickup and trip.
- Trip lifecycle: requested, matched, arriving, in progress, completed, paid.

Non-functional:

- Low-latency matching (match within seconds).
- High availability, especially for location ingest and matching.
- Consistency: a driver must not be assigned two rides simultaneously; a ride must not be matched to two drivers.
- Scale: global, but naturally partitioned by city.

## Estimates

- Active drivers at peak: 1M, sending location every 4 s = 250K location updates/s.
- Rides: 20M/day, about 230/s average, perhaps 2K/s peak globally; each request triggers a geospatial query.
- Location payload: about 100 bytes; 250K/s x 100 B = 25 MB/s ingest. Storing all location history: 25 MB/s x 86,400 = about 2 TB/day (archived for analytics, not kept in the hot path).
- Current-location index: 1M drivers x about 100 bytes = 100 MB: fits in memory easily (sharded by city for throughput and isolation).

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

```text
 Driver apps --(location every 4s)--> Location gateway --> Location service
                                                            | update driver_loc + cell sets
                                                            v
                                                   Geo index (in-memory, sharded by city)
                                                            ^
 Rider app --request--> Ride service --create ride--> Matching service (per city)
                             |                         1. query geo index: drivers in nearby cells
                             |                         2. rank by ETA (routing engine), rating, etc.
                             |                         3. lock candidate driver, send offer (push/WS)
                             |                         4. on accept: assign atomically, update ride
                             v
                        Rides DB  <---------------------+
                             |
                             +--> Kafka (ride events) --> pricing, payments, notifications, analytics
 Rider <--live driver location / status-- Notification gateway (WebSocket) <-- Location service
```

## Deep dives

### 1. Location ingest and geospatial index

250K writes/s of ephemeral data: don't write each to a disk-based DB. Keep current locations in memory (Redis or a custom in-memory service), partitioned by city so each partition handles a bounded load. Each update: compute the cell (geohash precision 6, or H3 resolution about 8-9); if the cell changed, move the driver ID between cell sets. Publish the update to Kafka for history/analytics and for riders watching that driver.

Query: for a pickup point, take its cell plus neighbouring rings (H3 k-ring or geohash 8 neighbours), gather available drivers, filter by exact distance. Uber built H3 (hexagons) partly for this: uniform neighbour distances make ring expansion clean.

Stale locations: entries carry timestamps; drivers not updated in 30 s are treated as unavailable (TTL).

### 2. Matching

Straight-line distance is misleading (rivers, one-way streets). Rank the nearest N candidates by road ETA from a routing service (precomputed road graphs with contraction hierarchies or similar).

Offer flow: send the offer to the best driver with a 10-15 s timeout; if declined or expired, try the next. More advanced: batch requests over a short window (a few seconds) and solve an assignment problem across many riders and drivers to minimise total wait, instead of greedy first-come matching.

### 3. Preventing double assignment

Two matching attempts (two riders) might pick the same driver concurrently. Use an atomic conditional update on the driver's state:

```sql
UPDATE drivers SET status = 'OFFERED', offer_ride_id = :ride
WHERE driver_id = :d AND status = 'AVAILABLE';
-- 1 row updated = we own the driver; 0 rows = someone else did, pick next
```

Or a Redis SET driver_lock:{d} ride NX PX 15000 for the offer window, followed by a conditional DB update on accept. Make matching for a city run in one partition/owner to reduce contention. Ride creation is idempotent by Idempotency-Key so a retried request doesn't create two rides.

### 4. Live tracking to the rider

During pickup and trip, the rider subscribes to the driver's location. The location service publishes updates for drivers with active rides to a pub/sub channel; the rider's notification gateway pushes via WebSocket. Client-side interpolation smooths the 4-second updates.

## Bottlenecks & follow-ups

- "Surge pricing?" Stream job computes supply/demand per H3 cell per minute; price multiplier per cell; quotes lock the price for a few minutes.
- "Datacenter failure mid-trip?" Trip state is durable and replicated across regions; Uber described having driver phones hold trip state to help recover. Location is ephemeral and repopulates within seconds.
- "Hot city (New Year's Eve)?" Shard large cities further by area; precompute; load shed non-essential features.
- "Payments?" Ride completion event triggers the payment service (see payment case), asynchronously and idempotently.
- "Why not a SQL geospatial query?" PostGIS can't sustain 250K updates/s of rewriting indexed points; in-memory cell maps can.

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

# Case study: typeahead / autocomplete
<!-- mins: 13 | tags: case-study, typeahead, trie, caching -->

## Requirements

Functional:

- As the user types a prefix, return the top 5-10 completions ranked by popularity.
- Suggestions reflect recent trends within hours (or minutes for breaking news, as a stretch).
- Optional: personalisation, multiple languages, filtering offensive terms.

Non-functional:

- Very low latency: under 100 ms end to end, so server time well under 20 ms.
- High availability; stale suggestions are acceptable.
- Scale: a large search product with about 100M DAU.

## Estimates

- 100M DAU x 10 searches/day x about 6 keystroke requests per search (with debouncing) = 6B requests/day, about 70K/s average, about 200K/s peak.
- Distinct queries worth suggesting: keep the top 100M queries. Average 20 bytes each + count = about 3-4 GB raw; a trie with top-k lists per node is larger (tens of GB), so shard or use compact structures.
- Query log ingestion: 1B searches/day logged for aggregation (about 12K/s writes into Kafka).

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

```text
 SERVING PATH
 Browser (debounce 100-150 ms, local cache) -> CDN/edge cache (by prefix)
     -> LB -> Suggest service (in-memory trie shard) -> response

 DATA PIPELINE
 Search service --query logs--> Kafka --> Aggregator (Spark hourly / Flink streaming)
     counts per query with time decay, filtering (spam, offensive, PII)
     --> Trie builder: build top-k-per-node trie, serialize snapshot
     --> Object storage (versioned snapshots) --> Suggest servers load new snapshot, swap atomically
```

## Deep dives

### 1. Trie with top-k at each node

Walking to the prefix node is O(len(prefix)). Without precomputation, finding the best completions requires traversing the whole subtree (millions of nodes under "a"). Storing the top-k (e.g. 10) completions at every node makes lookup O(len(prefix)) with no traversal.

Cost: memory (each node stores k references) and update complexity (changing one query's count can change top-k lists along its whole path). That is why we build offline and serve read-only.

Alternative simpler representation: a key-value map prefix -> top-k list for all prefixes up to length 20, stored in Redis or a sorted in-memory table. Easy to shard and cache; more memory due to duplication, but simple.

### 2. Building and updating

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

## Bottlenecks & follow-ups

- "Offensive or dangerous suggestions?" Blocklists and classifiers in the pipeline before building; an emergency removal list applied at serve time.
- "New query explodes (breaking news)?" Streaming trending layer, merged at serve time.
- "Typos?" Fuzzy matching via edit-distance search on the trie (expensive) or precomputed common misspellings mapping.
- "Multi-language?" Separate tries per language/locale.
- "How fresh is the data?" Hourly batch plus streaming trends; define it explicitly.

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

## API

Mostly internal. Control plane:

```text
POST /v1/crawls {seeds[], scope_rules, max_depth, recrawl_policy} -> {crawl_id}
GET  /v1/crawls/{id}/stats
Downstream consumers read from: object storage + Kafka "pages_fetched" {url, content_hash, storage_key, fetched_at}
```

## Data model

```text
 URL frontier: per-host queues of URLs with priority and next_allowed_fetch_time
 url_seen:     Bloom filter (fast) backed by key-value store of normalized URL hash -> last_crawled, etag, change_rate
 content_seen: content fingerprint (SHA-256 for exact, SimHash for near-duplicate) -> canonical URL
 robots cache: host -> parsed robots.txt rules, fetched_at (TTL ~1 day)
 Pages:        object storage, key = hash(url)/fetched_at
```

## High-level design

```text
 Seeds --> URL Frontier (prioritizer + per-host politeness queues)
                |
                v
          Fetcher workers  <-- DNS resolver cache
                |   (check robots cache; HTTP GET with timeouts, size limits)
                v
          Content store (S3)  --> Kafka "pages_fetched" --> indexers/analytics
                |
                v
          Parser (extract links, normalize URLs)
                |
                v
          Content dedup (fingerprint)      URL filter (scope, traps, Bloom seen-check)
                                                |
                                                +--> new URLs back into URL Frontier
```

## Deep dives

### 1. URL frontier: priority and politeness

The frontier decides what to fetch next. The Mercator design splits it into:

- Front queues (priority): URLs assigned to priority levels by importance (PageRank-like score, domain quality, change frequency).
- Back queues (politeness): one queue per host; each host queue has a next-allowed-time. A worker only takes from a host queue when its delay has passed (e.g. 1 request per second per host, or the robots.txt Crawl-delay).

```text
 prioritizer -> [P1][P2][P3]   (front queues by priority)
                     |  biased selection
                     v
 router (by host) -> [host A][host B][host C] ...  (back queues)
                     heap of (next_allowed_time, host) -> fetcher picks earliest ready host
```

Distribute the frontier by hashing hosts to crawler nodes, so each host is handled by exactly one node (politeness enforced locally without coordination).

### 2. Deduplication

- URL normalisation: lowercase host, remove default ports and fragments, sort query params, strip tracking params. Then check the seen set.
- URL seen: Bloom filter for a fast "definitely new" check (false positives mean occasionally skipping a new URL, acceptable), with the authoritative record in a key-value store.
- Content dedup: many URLs serve identical content (mirrors, session IDs). Exact duplicates via hash; near-duplicates via SimHash (similar documents have fingerprints differing in few bits). Store only one copy.

### 3. Robustness and traps

- Timeouts for connect and read; maximum page size.
- Crawler traps: infinite calendars, session IDs in URLs, deep path loops. Limit URL length, path depth, and pages per host; detect repeating patterns.
- DNS: resolution can be slow; maintain a local DNS cache/resolver.
- Respect robots.txt: fetch and cache per host; obey disallow rules.
- Fault tolerance: workers are stateless; frontier state is durable (on-disk queues or Kafka/DB), so crashes resume.

### 4. Recrawl policy

Pages change at different rates. Track change history per URL (compare content hash between fetches); schedule recrawls adaptively: news homepages every few minutes, static docs monthly. Use conditional requests (If-Modified-Since, ETag) to avoid re-downloading unchanged pages.

## Bottlenecks & follow-ups

- "Scale to 10x?" Add crawler nodes; re-partition host assignment with consistent hashing.
- "Rendering JavaScript-heavy sites?" A separate, expensive headless-browser rendering tier for pages that need it.
- "Geography?" Crawlers placed in multiple regions fetch hosts near them for latency.
- "Priority?" Importance score from link graph and domain authority, refreshed periodically.
- "Storage format?" Compressed WARC-like files batched in object storage, not one object per page, to reduce object count overhead.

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

```text
 events, venues, shows (SQL)
 seats:   (show_id, seat_id) PK | status (AVAILABLE/HELD/BOOKED) | hold_id | hold_expires_at | version
 holds:   hold_id | user_id | show_id | seat_ids | expires_at | status
 bookings: booking_id | hold_id | user_id | show_id | seat_ids | payment_id | status
 payments: payment_id | booking/hold ref | amount | status | psp_reference | idempotency_key
```

Sharded by show_id (or event_id) so all seats of a show are on one shard: booking transactions stay single-shard.

## High-level design

```text
 Users -> CDN (static, event pages) -> LB -> API Gateway (auth, rate limit)
                                             |
           +---------------------------------+----------------------------+
           v                                 v                            v
   Catalog/Browse service           Virtual waiting room            Booking service
   (cached seat maps, ES search)    (admits N users/min per event)  (holds, bookings; SQL, strong)
                                                                          |
                                                    Hold expiry worker ---+
                                                                          v
                                                                   Payment service --> PSP (Stripe/Razorpay)
                                                                          |  webhook / result
                                                                          v
                                                           Kafka "booking_confirmed" -> tickets, email, analytics
```

## Deep dives

### 1. Holding seats without double booking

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

## Bottlenecks & follow-ups

- "Hot show shard?" All contention is on one show by design (needed for single-shard transactions). The waiting room limits concurrency; the conditional update is short. For huge stadiums, partition by section with general-admission counters.
- "General admission (no seat numbers)?" Use a counter with conditional decrement: UPDATE inventory SET available = available - :n WHERE show_id=:s AND available >= :n.
- "Payment service down?" Holds expire and seats return; users see a clear error; no overselling.
- "Why not eventual consistency for seats?" Overselling is unacceptable: booking is a CP problem.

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

## API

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

```text
 Desktop/mobile client
   [watcher] -> [chunker: split into ~4 MB blocks, SHA-256 each] -> [local metadata DB]
       |  1. commit(path, hashes)              ^ 5. changes since cursor
       v                                       |
  API / Metadata service --> Metadata DB (sharded by namespace) --> journal
       |  2. "missing chunks: h3, h7"            |
       v                                         v
  Client uploads missing chunks --> Block store (S3 / custom, content-addressed)
       |  3. commit again -> new version, journal seq++
       v
  Notification service (long poll / WebSocket) --4. "namespace X changed"--> other devices
  Other devices: GET /changes?cursor -> fetch new chunk lists -> download missing chunks -> rebuild file
```

## Deep dives

### 1. Chunking and delta sync

Files are split into blocks (Dropbox described 4 MB blocks), each identified by its SHA-256 hash. A file version is an ordered list of block hashes.

- Editing a 1 GB file that changes one region re-uploads only the changed blocks.
- Upload resumes block by block.
- Downloads fetch only blocks the device doesn't already have.

Fixed-size blocks have a weakness: inserting bytes at the start shifts every block boundary, changing all hashes. Content-defined chunking (rolling hash like Rabin fingerprints picks boundaries based on content) keeps most boundaries stable after insertions, at some complexity cost. rsync-style rolling checksums are another option for deltas within blocks.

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

## Bottlenecks & follow-ups

- "Huge folder shared by 10K users?" One journal, many readers; notifications fan out via pub/sub; readers fetch changes lazily.
- "Mobile bandwidth?" Mobile clients sync metadata and download content on demand (placeholders), not everything.
- "Version history storage?" Old versions are just old chunk lists referencing mostly the same blocks: cheap.
- "Deletion?" Soft delete into trash for 30 days, then GC unreferenced blocks.
- "Hot shards?" Large enterprise namespaces may need splitting; monitor per-namespace load.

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

## Requirements

Functional:

- Merchants (or our own checkout) charge customers via cards, wallets, bank transfers through payment service providers (PSPs) like Stripe, Adyen, Razorpay.
- Refunds (full and partial).
- Pay out merchants/sellers (marketplace model).
- Accurate balances and transaction history; reconciliation with PSP and bank records.

Non-functional:

- Correctness: never double charge, never lose money; every cent accounted for.
- Strong consistency for money movement; auditability (immutable history).
- Availability: high, but correctness wins over availability.
- Security and compliance: PCI DSS (don't store raw card numbers), encryption, audit logs.
- Scale: 10M payments/day.

## Estimates

- 10M/day, about 115/s average, about 1K/s peak (sales events). Throughput is modest; the challenge is correctness, not scale.
- Ledger entries: each payment produces multiple ledger entries (at least 2, often 4-6 including fees). 50M entries/day x 200 bytes = 10 GB/day, 3.6 TB/year: fits a well-provisioned relational DB with partitioning; archival for older years.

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

```text
 Checkout/Order service
      | POST /payments (Idempotency-Key)
      v
 Payment service --(1) store payment PENDING + idempotency record (same txn)
      |
      +--(2) call PSP (tokenized card) with our payment_id as PSP idempotency key
      |        <-- sync response or REQUIRES_ACTION (3-D Secure redirect)
      |
      +--(3) PSP webhook --> Webhook handler (verify signature, dedupe) --> update status
      |
      +--(4) on SUCCEEDED: write balanced ledger entries in a txn (+ outbox event)
      v
 Outbox -> Kafka "payment_succeeded" -> Order service, notifications, payouts, analytics

 Reconciliation job (daily): PSP settlement files vs our ledger -> mismatches -> alerts/ops queue
 Card data: client-side tokenization by PSP SDK; we only see tokens (minimizes PCI scope)
```

## Deep dives

### 1. Idempotency end to end

Double charges come from retries: the client times out and retries, our service retries the PSP call, the PSP sends the webhook twice.

- Client to us: Idempotency-Key unique per checkout attempt. Insert the key with a unique constraint before processing; duplicates return the stored response (or "in progress").
- Us to PSP: pass our payment_id as the PSP's idempotency key (Stripe and others support this), so our retries don't create a second charge.
- Webhooks: dedupe by PSP event ID; state transitions are conditional (only PROCESSING to SUCCEEDED, not SUCCEEDED to SUCCEEDED twice).

### 2. Payment state machine

```text
 CREATED -> PROCESSING -> SUCCEEDED -> (PARTIALLY_)REFUNDED
               |    \-> REQUIRES_ACTION (3DS) -> PROCESSING
               \-> FAILED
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

## Bottlenecks & follow-ups

- "PSP outage?" Route to a secondary PSP for new payments (multi-PSP routing); in-flight payments remain PROCESSING until status can be checked.
- "Exactly-once?" Not achievable across systems; we get effectively-once via idempotency keys + conditional state transitions + reconciliation.
- "Currency?" Store currency per amount; FX conversions as explicit ledger transactions with rates recorded.
- "Payouts?" Batch job aggregates merchant payable balances, creates payout transactions, calls bank APIs idempotently, reconciles.
- "Why not NoSQL?" Multi-row atomic ledger writes and strong constraints favour a relational DB; scale is modest.
- "Hot account (platform revenue receives every fee)?" Avoid contention by not locking a single balance row; append entries and aggregate, or shard sub-accounts.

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

```text
 LEADERBOARD
 Game servers -> Score service --(1) persist score event (DB / Kafka)
                              --(2) ZINCRBY lb:{game}:daily player delta  (also weekly, all-time)
 Clients -> Leaderboard API -> ZREVRANGE lb 0 99 WITHSCORES (top 100)
                            -> ZREVRANK lb player ; ZREVRANGE around rank (neighbours)

 TOP-K (heavy hitters)
 Events -> Kafka (partitioned) -> Stream workers (each partition):
             count-min sketch + local min-heap of top candidates per 1-min window
          -> Aggregator merges per-partition top-K lists per window
          -> Sliding 1h = merge last 60 minute-buckets -> Redis "trending:1h"
          -> Batch job (Spark) recomputes exact daily top-K from the data lake
```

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

| Approach | How | Trade-off |
|---|---|---|
| Exact hash map + heap | Count everything per window | Memory heavy with long tail |
| Count-min sketch + heap | Sketch estimates counts; heap keeps current top K candidates | Fixed memory; overestimates; may misrank near the boundary |
| Space-Saving / Misra-Gries | Keep K' counters; replace min when a new item arrives | Deterministic error bounds; small memory |
| Batch MapReduce | Exact counts per day offline | Accurate but hours late |

Parallelism: partition the stream by item key so each worker counts a disjoint set of items exactly-ish, then merge per-worker top-K (merging top-K lists is exact only if items are partitioned by key; otherwise an item spread across workers could be missed).

Sliding windows: keep per-minute top-K summaries (or per-minute sketches, which are mergeable by addition) and merge the last 60 for the hourly view.

This mirrors the lambda idea: fast approximate stream results plus an exact batch result for reporting.

## Bottlenecks & follow-ups

- "Cheating/invalid scores?" Server-authoritative scoring; validate on game servers; anomaly detection.
- "Friends leaderboard?" Fetch friends' scores with ZMSCORE (or pipeline ZSCORE) on the global set and sort the small list, or maintain per-user friend boards if friend lists are small.
- "Redis failover loses recent updates?" Replay the score event log from Kafka/DB offsets.
- "Hot key (global board)?" Writes are serialized on one key; batch increments per player over 100 ms windows in the score service before applying.
- "Why not just query the database every minute?" Fine for small scale; doesn't give real-time rank updates at 25K/s.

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

```text
 Clients -> API service -> Jobs DB (sharded by job_id; index on (shard_id, next_run_at))
                                  ^
                                  | poll due jobs per shard (leased shards)
 Scheduler nodes (each owns a set of shards via etcd leases / consistent hashing)
    loop every ~1 s:
      SELECT ... WHERE shard_id IN (mine) AND next_run_at <= now() + 5s
           ORDER BY next_run_at LIMIT 1000 FOR UPDATE SKIP LOCKED
      for each: INSERT execution (job_id, scheduled_time) ON CONFLICT DO NOTHING
                UPDATE jobs SET next_run_at = next cron occurrence
                enqueue execution_id (delayed until exact time if early)
                                  |
                                  v
                       Queue (Kafka / SQS, partitioned; priority queues)
                                  |
                                  v
 Worker pool: claim execution (lease), run target with timeout, heartbeat to extend lease,
              record result; on failure schedule retry (backoff) or mark FAILED -> DLQ/alert
 Lease reaper: executions whose lease expired without completion -> requeue (attempt + 1)
```

## Deep dives

### 1. Finding due jobs efficiently

Scanning 10M jobs each second is impossible; an index on next_run_at turns it into a range scan of due jobs. Partition jobs into shards (e.g. 1,024), each owned by exactly one scheduler node at a time via etcd leases. Each node only polls its shards, so there's no contention and adding nodes rebalances shards.

Alternative: time-bucketed storage (a table or Redis sorted set per minute bucket containing job IDs due in that minute). Schedulers read the current bucket. Good for very high volumes of one-off delayed jobs.

### 2. Avoiding missed and duplicate runs

- Missed: if a scheduler dies, its shard leases expire, another node takes over and polls next_run_at <= now, catching up overdue jobs (with a policy for how late is too late: run once vs skip missed runs).
- Duplicate triggers: two nodes briefly thinking they own a shard (lease edge cases) both try to insert the same (job_id, scheduled_time); the unique constraint lets only one succeed. Fencing tokens (lease revision) on writes add safety.
- Duplicate execution: a worker that stalls past its lease may finish after another worker started a retry. Use lease tokens in result writes and make jobs idempotent; offer concurrency_policy "forbid" (skip if previous run still running).

At-least-once is the guarantee; exactly-once effects require the job itself to be idempotent.

### 3. Thundering herd at round times

100K jobs due at 00:00:00. Mitigations: pre-fetch jobs due in the next few seconds and enqueue them with delay; spread scheduling of jobs whose owners don't need exact time (add jitter, e.g. "hourly" jobs get a stable random offset); scale worker pools ahead of known peaks; priority queues so latency-sensitive jobs go first.

### 4. Execution: workers, timeouts, retries

- Workers pull from the queue (backpressure-friendly), claim the execution with a lease (lease_expires_at = now + timeout + margin), and heartbeat for long jobs.
- Timeout enforcement: kill the task (container) after timeout; mark failed.
- Retries: exponential backoff with jitter, max_retries, then FAILED + DLQ + alert to the job owner.
- Multi-tenant fairness: per-tenant concurrency limits so one tenant scheduling 1M jobs doesn't starve others.

### 5. Build vs buy

Real-world equivalents: Kubernetes CronJobs (cluster-level), Quartz (JVM, DB-backed clustering), Airflow (DAG workflows for data pipelines), Temporal/Cadence (durable workflows with timers), AWS EventBridge Scheduler. In an interview, design the core but mention these.

## Bottlenecks & follow-ups

- "Timezones and DST?" Store schedule with timezone; compute next_run_at in UTC using a timezone library; define behaviour for skipped/repeated hours.
- "Job dependencies (run B after A)?" Workflow/DAG layer on top: B's trigger is A's success event.
- "Jobs DB becomes a bottleneck?" Shard by job_id; separate hot executions table with TTL/partitioning by day.
- "Very long jobs?" Heartbeats, checkpointing, and lease extension.
- "Precision under one second?" Use in-memory timing wheels in scheduler nodes for near-term jobs loaded ahead of time.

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

## API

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

```text
 Client --HTTPS/SSE--> CDN/edge (TLS, WAF) --> API gateway (auth, rate limit by user/plan)
                                                     |
                                                     v
                                          Chat orchestrator service
             (load history, build prompt: system + truncated/summarized history + message,
              input moderation, choose model, count tokens, check quota)
                                                     |
                                                     v
                                     Inference router / scheduler
            (per-model queues, priority by plan, route to replica with capacity
             and with matching cached prefix; admission control)
                                                     |
                   +---------------------+-----------+----------+
                   v                     v                      v
           Model server pool A    Model server pool B   ...  (vLLM / TensorRT-LLM / TGI)
           (8xGPU nodes, tensor    continuous batching, paged KV cache, prefix caching
            parallel)
                   |  tokens streamed back
                   v
 Orchestrator relays tokens over SSE -> client; output moderation on the stream
   on completion: persist assistant message, record usage (Kafka -> billing/analytics)
```

## Deep dives

### 1. Inference serving: prefill, decode, batching

Generation has two phases:

- Prefill: process all input tokens in parallel, filling the KV cache. Compute-bound; determines TTFT. Long prompts mean slow first token.
- Decode: generate one token at a time, each step reading all model weights and the KV cache. Memory-bandwidth-bound; determines inter-token latency.

Because decode reads all weights per step whether serving 1 sequence or 64, batching many sequences per step multiplies throughput almost for free until compute or KV memory saturates.

- Static batching: wait for a batch, run until all finish. Short requests wait for long ones; GPU idles.
- Continuous (in-flight) batching: at every decode step, finished sequences leave and new ones join (introduced by Orca, popularised by vLLM). Large throughput gains.
- PagedAttention (vLLM): KV cache stored in fixed-size blocks like OS virtual memory pages, eliminating fragmentation so more sequences fit.
- Trade-off: bigger batches raise throughput but increase per-token latency. Tune max batch size per model to meet the inter-token latency SLO.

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

## Bottlenecks & follow-ups

- "Why is TTFT high for long conversations?" Prefill of long contexts; fix with prefix caching, truncation/summarisation, chunked prefill.
- "GPU capacity exhausted at peak?" Queue with priority by plan, degrade to smaller model, rate limit free tier, shed load.
- "How do you count tokens before generation?" Tokenizer in the orchestrator for input; max_tokens bounds output; reconcile after.
- "Conversation storage at scale?" Shard by user_id; messages in a wide-column store keyed by conversation; titles generated asynchronously by a small model.
- "Tool use / browsing?" Orchestrator runs tool calls between model turns; each call adds latency and must be time-bounded.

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

## Estimates

- Chunks: 1M docs x 20 chunks of about 500 tokens = 20M chunks (10B tokens of text).
- Embeddings: 20M x 1,024 dims x 4 bytes (float32) = 80 GB raw vectors; with product quantisation (PQ) or int8, 10-20 GB. HNSW graph overhead adds more. Fits a few vector DB nodes, with replicas.
- Initial embedding cost: 10B tokens through an embedding model, a one-time batch job; incremental updates are small.
- Queries: 200K/day, about 2-3/s average, about 20/s peak. Each query: 1 embedding, 1 vector search (+ keyword search), rerank about 50 candidates, 1 LLM call with about 4K tokens of context, 300 output tokens. The LLM call dominates latency and cost.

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

```text
 INGESTION (async)
 Connectors (per source, poll + webhooks) -> Kafka "doc_changes"
   -> Parser (PDF/HTML to text, tables, OCR) -> Chunker (structure-aware, ~500 tokens, overlap)
   -> Embedding workers (batched, GPU or embedding API) -> Vector DB upsert (+ ACL metadata)
   -> Keyword index upsert ; deletions remove chunks by doc_id ; content_hash skips unchanged docs

 QUERY
 User -> API gateway (SSO auth) -> RAG orchestrator
   1. resolve user's groups (ACL service, cached)
   2. (optional) rewrite query using conversation context
   3. hybrid retrieval: vector top-50 + BM25 top-50, both filtered by ACL metadata
   4. merge (reciprocal rank fusion) -> cross-encoder reranker -> top 8 chunks
   5. build prompt: instructions + chunks with IDs + question; "answer only from sources, cite IDs"
   6. LLM (streaming) -> client via SSE ; post-process citations -> links
   7. log to qa_log -> eval pipeline
```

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

Hybrid search: dense vectors capture meaning ("reset my password" matches "credential recovery"), BM25 catches exact terms (error codes, product names, acronyms) that embeddings often miss. Merge with reciprocal rank fusion, then a cross-encoder reranker scores (question, chunk) pairs jointly for much better precision on the final top-k.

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

## Bottlenecks & follow-ups

- "Answers hallucinate?" Better retrieval (hybrid + rerank), stricter prompt, refuse when low retrieval scores, faithfulness evals, show citations.
- "Questions need info across many documents (summarise all incidents this quarter)?" Not a top-k problem: use structured metadata queries or map-reduce summarisation offline.
- "Embedding model upgrade?" Dual-write to a new index, backfill, evaluate, switch traffic.
- "Stale or deleted documents in answers?" Deletion events processed with priority; periodic full reconciliation between source and index.
- "Scale to 100x documents?" Shard the vector index, use PQ compression, tiered storage; filter by metadata to shrink search space.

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
