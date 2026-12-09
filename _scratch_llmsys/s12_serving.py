import numpy as np

rng = np.random.default_rng(0)
n_req, max_len, block = 200, 2048, 16
prompt = rng.integers(50, 500, n_req)            # prompt lengths
output = rng.geometric(1 / 200, n_req)           # output lengths: unknown in advance, long-tailed
used = prompt + np.minimum(output, max_len - prompt)

# (1) Memory: contiguous pre-allocation for max_len vs PagedAttention blocks of 16 tokens
contig = n_req * max_len
paged = (np.ceil(used / block) * block).sum()
print(f"KV slots actually used: {used.sum():,}")
print(f"contiguous reservation: {contig:,}  -> {1 - used.sum() / contig:.0%} wasted")
print(f"paged (16-token blocks): {int(paged):,} -> {1 - used.sum() / paged:.1%} wasted")

# (2) Scheduling: static batches wait for their longest member; continuous batching refills slots
def static_steps(lengths, B):
    return sum(max(lengths[i:i + B]) for i in range(0, len(lengths), B))

def continuous_steps(lengths, B):
    queue, slots, steps = list(lengths), [], 0
    while queue or slots:
        while queue and len(slots) < B:          # admit new requests the moment a slot frees up
            slots.append(queue.pop(0))
        steps += 1                               # one decode iteration for every running request
        slots = [s - 1 for s in slots if s > 1]
    return steps

out = list(np.minimum(output, max_len))
print("decode iterations, batch 32: static =", static_steps(out, 32), " continuous =", continuous_steps(out, 32))
