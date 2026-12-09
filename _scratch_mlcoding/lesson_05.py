import numpy as np

def pairwise_sq_dists(X, C):
    """X (n, d), C (k, d) -> (n, k) squared Euclidean distances, no (n, k, d) temporary."""
    d2 = (X ** 2).sum(1)[:, None] - 2.0 * X @ C.T + (C ** 2).sum(1)[None, :]   # (n, k)
    return np.maximum(d2, 0.0)                     # cancellation can produce tiny negatives

def kmeans_pp_init(X, k, rng):
    """k-means++: next center drawn with probability proportional to D(x)^2."""
    n = X.shape[0]
    centers = [X[rng.integers(n)]]                                  # first center: uniform
    d2 = pairwise_sq_dists(X, centers[0][None])[:, 0]               # (n,) to nearest chosen center
    for _ in range(1, k):
        total = d2.sum()
        idx = rng.choice(n, p=d2 / total) if total > 0 else rng.integers(n)   # all points identical
        centers.append(X[idx])
        d2 = np.minimum(d2, pairwise_sq_dists(X, X[idx][None])[:, 0])
    return np.array(centers)                                        # (k, d)

def kmeans(X, k, iters=100, seed=0, tol=1e-8):
    """X (n, d) -> centers (k, d), labels (n,), inertia history (list)."""
    rng = np.random.default_rng(seed)
    C = kmeans_pp_init(X, k, rng)                                   # (k, d)
    history = []
    for _ in range(iters):
        D = pairwise_sq_dists(X, C)                                 # (n, k)
        labels = D.argmin(1)                                        # (n,) E-step
        history.append(D[np.arange(len(X)), labels].sum())          # inertia for current C
        counts = np.bincount(labels, minlength=k)                   # (k,)
        sums = np.zeros_like(C)
        np.add.at(sums, labels, X)                                  # (k, d) unbuffered scatter-add
        newC = np.where(counts[:, None] > 0,                        # empty cluster keeps its center
                        sums / np.maximum(counts, 1)[:, None], C)
        shift = np.abs(newC - C).max()
        C = newC
        if shift < tol:
            break
    labels = pairwise_sq_dists(X, C).argmin(1)
    return C, labels, history

rng = np.random.default_rng(42)
true_C = np.array([[0.0, 0.0], [5.0, 5.0], [0.0, 5.0]])
X = np.vstack([c + 0.5 * rng.normal(size=(100, 2)) for c in true_C])     # (300, 2)

# Distance trick vs the direct (n, k, d) broadcast.
D_direct = ((X[:, None, :] - true_C[None, :, :]) ** 2).sum(-1)
np.testing.assert_allclose(pairwise_sq_dists(X, true_C), D_direct, atol=1e-10)

C, labels, hist = kmeans(X, 3, seed=0)
dist = np.sqrt(pairwise_sq_dists(true_C, C))                 # (3, 3) true vs found
assert len(set(dist.argmin(1))) == 3                         # one found center per true center
assert dist.min(1).max() < 0.2, dist.min(1)
assert np.all(np.diff(hist) <= 1e-9)                         # inertia never increases
assert np.array_equal(labels, pairwise_sq_dists(X, C).argmin(1))
assert np.allclose(C, [X[labels == j].mean(0) for j in range(3)])   # fixed point: centers are means

# Degenerate input: 5 identical points, k = 2 must not crash or produce NaN.
C2, l2, _ = kmeans(np.ones((5, 2)), 2)
assert np.isfinite(C2).all()
print("centers:\n", C.round(2), "\ninertia:", np.round(hist, 1))