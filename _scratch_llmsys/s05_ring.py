import numpy as np

def ring_allreduce(xs):
    """xs[r] is rank r's gradient. Returns per-rank results and bytes each rank sent."""
    n = len(xs)
    chunks = [np.array_split(x.astype(np.float64), n) for x in xs]   # each rank splits into n chunks
    sent = 0
    # Phase 1, reduce-scatter: after n-1 steps rank r owns the full sum of chunk (r+1) % n
    for step in range(n - 1):
        msgs = [(r, (r - step) % n, chunks[r][(r - step) % n].copy()) for r in range(n)]
        for r, c, data in msgs:                  # all ranks send to their right neighbour at once
            chunks[(r + 1) % n][c] += data
            sent += data.size
    # Phase 2, all-gather: circulate the finished chunks so everyone has all of them
    for step in range(n - 1):
        msgs = [(r, (r + 1 - step) % n, chunks[r][(r + 1 - step) % n].copy()) for r in range(n)]
        for r, c, data in msgs:
            chunks[(r + 1) % n][c] = data
            sent += data.size
    return [np.concatenate(c) for c in chunks], sent / n

rng = np.random.default_rng(0)
n, S = 4, 1_000_000
xs = [rng.standard_normal(S) for _ in range(n)]
out, per_rank = ring_allreduce(xs)
assert all(np.allclose(o, sum(xs)) for o in out)
print(f"elements sent per rank = {per_rank:,.0f}; theory 2(n-1)/n * S = {2 * (n - 1) / n * S:,.0f}")
