import numpy as np

def attention_naive(Q, K, V):
    S = Q @ K.T / np.sqrt(Q.shape[1])            # (N, N) score matrix: the thing we want to avoid storing
    P = np.exp(S - S.max(axis=1, keepdims=True))
    return (P / P.sum(axis=1, keepdims=True)) @ V

def attention_flash(Q, K, V, Br=16, Bc=16):
    N, d = Q.shape
    O = np.zeros_like(Q)
    for i in range(0, N, Br):                    # outer loop: one query block (one thread block on a GPU)
        q = Q[i:i+Br] / np.sqrt(d)               # (Br, d), stays in SRAM
        m = np.full(q.shape[0], -np.inf)         # running row max
        l = np.zeros(q.shape[0])                 # running softmax denominator
        acc = np.zeros((q.shape[0], d))          # running unnormalised output
        for j in range(0, N, Bc):                # inner loop: stream K/V blocks through SRAM
            s = q @ K[j:j+Bc].T                  # (Br, Bc) scores for this tile only
            m_new = np.maximum(m, s.max(axis=1))
            p = np.exp(s - m_new[:, None])       # tile probabilities w.r.t. the new max
            scale = np.exp(m - m_new)            # rescale what we accumulated under the old max
            l = l * scale + p.sum(axis=1)
            acc = acc * scale[:, None] + p @ V[j:j+Bc]
            m = m_new
        O[i:i+Br] = acc / l[:, None]             # normalise once at the end (FA2 trick)
    return O

rng = np.random.default_rng(0)
N, d = 128, 32
Q, K, V = (rng.standard_normal((N, d)) for _ in range(3))
print("max |diff| =", np.abs(attention_naive(Q, K, V) - attention_flash(Q, K, V)).max())
