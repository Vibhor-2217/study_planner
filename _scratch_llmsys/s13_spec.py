import numpy as np

def expected_tokens(alpha, gamma):
    """Leviathan et al. 2023: tokens produced per target forward pass when each of gamma
    drafted tokens is accepted independently with probability alpha."""
    return (1 - alpha ** (gamma + 1)) / (1 - alpha)

def speculative_step(p, q, gamma, rng):
    """One round of speculative sampling over a toy vocabulary (same p, q at every position).
    p = target distribution, q = draft distribution. Returns the emitted tokens."""
    out = []
    for _ in range(gamma):
        x = rng.choice(len(q), p=q)                       # draft proposes x ~ q
        if rng.random() < min(1.0, p[x] / q[x]):          # accept with prob min(1, p/q)
            out.append(x)
        else:                                             # reject: resample from the residual max(0, p - q)
            r = np.maximum(p - q, 0)
            out.append(rng.choice(len(p), p=r / r.sum()))
            return out
    out.append(rng.choice(len(p), p=p))                   # all accepted: one bonus token from the target
    return out

rng = np.random.default_rng(0)
p = np.array([0.5, 0.3, 0.15, 0.05])                      # target model
q = np.array([0.4, 0.4, 0.1, 0.1])                        # cheaper, slightly wrong draft model
alpha = np.minimum(p, q).sum()                            # acceptance rate = 1 - total variation distance
rounds = [speculative_step(p, q, 4, rng) for _ in range(20000)]
emitted = np.concatenate(rounds)
print(f"alpha = {alpha:.2f}; tokens per target pass: simulated {np.mean([len(r) for r in rounds]):.3f}, "
      f"formula {expected_tokens(alpha, 4):.3f}")
print("empirical distribution:", np.round(np.bincount(emitted, minlength=4) / len(emitted), 3), "target:", p)
