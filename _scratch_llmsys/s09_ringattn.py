import numpy as np

def full_attention(Q, K, V):
    S = Q @ K.T / np.sqrt(Q.shape[1])
    P = np.exp(S - S.max(axis=1, keepdims=True))
    return (P / P.sum(axis=1, keepdims=True)) @ V

def ring_attention(Q, K, V, n_dev):
    """Each 'device' owns one sequence chunk of Q, K, V. K/V chunks rotate around the ring;
    each device folds every visiting chunk into its running (max, denominator, output)."""
    d = Q.shape[1]
    Qs, Ks, Vs = (np.array_split(t, n_dev) for t in (Q, K, V))
    m = [np.full(len(q), -np.inf) for q in Qs]
    l = [np.zeros(len(q)) for q in Qs]
    acc = [np.zeros_like(q) for q in Qs]
    kv = list(zip(Ks, Vs))                        # kv[r] = the K/V chunk currently held by device r
    for step in range(n_dev):
        for r in range(n_dev):                    # all devices compute in parallel
            k, v = kv[r]
            s = Qs[r] @ k.T / np.sqrt(d)
            m_new = np.maximum(m[r], s.max(axis=1))
            p = np.exp(s - m_new[:, None])
            c = np.exp(m[r] - m_new)
            l[r] = l[r] * c + p.sum(axis=1)
            acc[r] = acc[r] * c[:, None] + p @ v
            m[r] = m_new
        kv = [kv[(r - 1) % n_dev] for r in range(n_dev)]   # send to right neighbour (overlaps compute on GPUs)
    return np.concatenate([a / li[:, None] for a, li in zip(acc, l)])

rng = np.random.default_rng(0)
Q, K, V = (rng.standard_normal((64, 16)) for _ in range(3))
print("max |diff| =", np.abs(ring_attention(Q, K, V, n_dev=4) - full_attention(Q, K, V)).max())
