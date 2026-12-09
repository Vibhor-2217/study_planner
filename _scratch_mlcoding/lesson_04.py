import numpy as np

def log_softmax(Z):
    """Z (n, C) logits -> (n, C) log-probabilities, stable for huge logits."""
    m = Z.max(axis=1, keepdims=True)                              # (n, 1) row max
    lse = m + np.log(np.exp(Z - m).sum(axis=1, keepdims=True))    # (n, 1) log-sum-exp
    return Z - lse                                                # (n, C)

def softmax(Z):
    """Z (n, C) -> (n, C) rows summing to 1."""
    E = np.exp(Z - Z.max(axis=1, keepdims=True))                  # (n, C), max entry is 1
    return E / E.sum(axis=1, keepdims=True)

def cross_entropy(Z, y):
    """Z (n, C) logits, y (n,) int labels -> (mean loss, dZ (n, C))."""
    n = Z.shape[0]
    logp = log_softmax(Z)                                         # (n, C)
    loss = -logp[np.arange(n), y].mean()                          # true-class log-prob per row
    dZ = np.exp(logp)                                             # (n, C) = softmax(Z)
    dZ[np.arange(n), y] -= 1.0                                    # p - onehot(y)
    return loss, dZ / n                                           # mean over the batch -> divide by n

Z = np.array([[1.0, 2.0, 3.0], [1000.0, 1001.0, 1002.0]])       # (2, 3)
y = np.array([2, 0])
with np.errstate(over="raise", invalid="raise"):
    P = softmax(Z)
    loss, dZ = cross_entropy(Z, y)
np.testing.assert_allclose(P[0], [0.09003057, 0.24472847, 0.66524096], atol=1e-8)
np.testing.assert_allclose(P[1], P[0], atol=1e-12)              # shift invariance
np.testing.assert_allclose(P.sum(1), 1.0)
expected = (-np.log(0.66524096) - np.log(0.09003057)) / 2       # 0.4076 and 2.4076 averaged
np.testing.assert_allclose(loss, expected, atol=1e-7)

# Gradient check with central differences on random logits.
rng = np.random.default_rng(0)
Z, y = rng.normal(size=(4, 5)), rng.integers(0, 5, size=4)
_, dZ = cross_entropy(Z, y)
num, eps = np.zeros_like(Z), 1e-6
for idx in np.ndindex(Z.shape):
    Zp, Zm = Z.copy(), Z.copy()
    Zp[idx] += eps
    Zm[idx] -= eps
    num[idx] = (cross_entropy(Zp, y)[0] - cross_entropy(Zm, y)[0]) / (2 * eps)
np.testing.assert_allclose(dZ, num, atol=1e-8)
np.testing.assert_allclose(dZ.sum(1), 0.0, atol=1e-12)          # each gradient row sums to 0
print("loss", round(loss, 4), "| grad check ok")

def cross_entropy_ext(Z, y, ignore_index=-100, smoothing=0.0):
    """Mean CE over rows with y != ignore_index, with PyTorch-style label smoothing."""
    keep = y != ignore_index                          # (n,) bool
    logp = log_softmax(Z[keep])                       # (k, C)
    yk = y[keep]                                      # (k,)
    C = Z.shape[1]
    q = np.full_like(logp, smoothing / C)             # (k, C) smoothed target
    q[np.arange(len(yk)), yk] += 1.0 - smoothing
    return -(q * logp).sum(axis=1).mean()

Z, y = rng.normal(size=(6, 4)), np.array([0, 3, -100, 1, -100, 2])
np.testing.assert_allclose(cross_entropy_ext(Z, y), cross_entropy(Z[y >= 0], y[y >= 0])[0])
assert cross_entropy_ext(Z, y, smoothing=0.1) > 0
print("ignore_index + smoothing ok")