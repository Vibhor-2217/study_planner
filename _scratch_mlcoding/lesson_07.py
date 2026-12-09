import numpy as np

def impurity(counts, criterion="gini"):
    """counts (..., C) class counts -> (...,) impurity of each count vector."""
    n = counts.sum(-1, keepdims=True)                                # (..., 1)
    p = counts / np.maximum(n, 1)                                    # (..., C); avoids 0/0
    if criterion == "gini":
        return 1.0 - (p ** 2).sum(-1)
    safe = np.where(p > 0, p, 1.0)                                   # log2(1) = 0 for empty classes
    return -(p * np.log2(safe)).sum(-1)

def best_split(X, y, n_classes, criterion="gini"):
    """X (n, d), y (n,) int -> (feature, threshold, gain); left branch is x[feature] <= threshold."""
    n, d = X.shape
    if n < 2:
        return None, None, 0.0
    Y = np.eye(n_classes)[y]                                         # (n, C) one-hot
    total = Y.sum(0)                                                 # (C,)
    parent = impurity(total, criterion)
    n_left = np.arange(1, n)                                         # (n-1,) left size per cut
    best_f, best_t, best_gain = None, None, 0.0
    for f in range(d):                                               # loop over features only
        order = np.argsort(X[:, f], kind="stable")
        xs, Ys = X[order, f], Y[order]                               # (n,), (n, C)
        left = np.cumsum(Ys, axis=0)[:-1]                            # (n-1, C) counts left of each cut
        right = total - left                                         # (n-1, C)
        child = (n_left * impurity(left, criterion)
                 + (n - n_left) * impurity(right, criterion)) / n    # (n-1,)
        gain = parent - child
        gain[xs[:-1] == xs[1:]] = -np.inf                            # cannot split equal values
        i = int(np.argmax(gain))
        if gain[i] > best_gain + 1e-12:
            best_f, best_t, best_gain = f, (xs[i] + xs[i + 1]) / 2.0, float(gain[i])
    return best_f, best_t, best_gain

# Hand example from the diagram.
X = np.array([[1.0], [2.0], [3.0], [4.0], [5.0], [6.0]])
y = np.array([0, 0, 1, 0, 1, 1])
f, t, g = best_split(X, y, 2)
assert (f, t) == (0, 2.5) and abs(g - 0.25) < 1e-12

# A perfectly separating second feature wins with gain = parent impurity.
X2 = np.c_[X, [0, 0, 5, 0, 5, 5]]
assert best_split(X2, y, 2)[:2] == (1, 2.5) and abs(best_split(X2, y, 2)[2] - 0.5) < 1e-12
assert abs(best_split(X2, y, 2, "entropy")[2] - 1.0) < 1e-12       # entropy of a 50/50 parent = 1 bit

# Pure node and constant feature: no split.
assert best_split(X, np.zeros(6, int), 2) == (None, None, 0.0)
assert best_split(np.ones((6, 1)), y, 2) == (None, None, 0.0)

# Brute force over every distinct threshold, with many duplicate values.
def best_gain_brute(X, y, C, criterion):
    imp = lambda lab: impurity(np.bincount(lab, minlength=C).astype(float), criterion)
    parent, best = imp(y), 0.0
    for f in range(X.shape[1]):
        v = np.unique(X[:, f])
        for t in (v[:-1] + v[1:]) / 2:
            L = X[:, f] <= t
            best = max(best, parent - (L.sum() * imp(y[L]) + (~L).sum() * imp(y[~L])) / len(y))
    return best

rng = np.random.default_rng(0)
for crit in ("gini", "entropy"):
    for _ in range(20):
        Xr, yr = rng.integers(0, 6, size=(40, 3)).astype(float), rng.integers(0, 3, 40)
        f, t, g = best_split(Xr, yr, 3, crit)
        assert abs(g - best_gain_brute(Xr, yr, 3, crit)) < 1e-12
        if f is not None:                                # the returned split really achieves g
            L = Xr[:, f] <= t
            achieved = impurity(np.bincount(yr, minlength=3).astype(float), crit) - (
                L.sum() * impurity(np.bincount(yr[L], minlength=3).astype(float), crit)
                + (~L).sum() * impurity(np.bincount(yr[~L], minlength=3).astype(float), crit)) / 40
            assert abs(achieved - g) < 1e-12
print("split finder matches brute force (gini and entropy)")