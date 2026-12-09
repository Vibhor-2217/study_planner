import numpy as np

rng = np.random.default_rng(0)
n_dev, experts_per_dev, top_k = 4, 2, 2
E = n_dev * experts_per_dev                       # 8 experts, expert e lives on device e // 2
tokens_per_dev, capacity_factor = 64, 1.25

logits = rng.standard_normal((n_dev, tokens_per_dev, E))  # (devices, T, E) router scores
logits[..., 0] += 1.0                             # expert 0 is "popular": a realistic imbalance
choice = np.argsort(-logits, axis=-1)[..., :top_k]        # (devices, T, k) top-k experts per token

# All-to-all send matrix: send[i, j] = token copies device i must ship to device j
send = np.zeros((n_dev, n_dev), dtype=int)
for i in range(n_dev):
    for e in choice[i].ravel():
        send[i, e // experts_per_dev] += 1
print("all-to-all send matrix (rows = source device):\n", send)

load = np.bincount(choice.ravel(), minlength=E)   # copies routed to each expert
capacity = int(capacity_factor * n_dev * tokens_per_dev * top_k / E)
dropped = np.maximum(load - capacity, 0).sum()
print("tokens per expert:", load, "| capacity:", capacity, "| dropped copies:", dropped,
      f"({dropped / load.sum():.1%})")
