# Drill: k-means with k-means++ initialization
<!-- mins: 17 | tags: k-means, clustering, vectorization, numpy -->

> [!TLDR]
> k-means alternates two vectorized steps: assign every point to its nearest center (an `(n, k)` distance matrix plus `argmin`), then move each center to the mean of its points. k-means++ picks initial centers far apart, with probability proportional to squared distance. Handle the two classic edge cases: empty clusters and tiny negative distances.

## The task

Write `kmeans(X, k, iters, seed)` returning `centers (k, d)`, `labels (n,)` and the inertia (sum of squared distances to the assigned center) at each iteration.

- `X` of shape `(n, d)`. Initialize with k-means++. Stop when centers move less than `tol`.
- No Python loop over points; a loop over the k clusters is acceptable but avoidable.

## Think first

$$
\text{inertia} = \sum_{i=1}^{n} \lVert x_i - c_{\ell_i} \rVert^2
$$

Here \( c_j \) is center \( j \) and \( \ell_i \) is the cluster label of point \( x_i \). Each Lloyd step can only lower this number, so it is a built-in test.

> [!KEY] Hints
> - Distances without an `(n, k, d)` temporary: \( \lVert x - c \rVert^2 = \lVert x\rVert^2 - 2x^\top c + \lVert c\rVert^2 \), i.e. `(X**2).sum(1)[:, None] - 2 * X @ C.T + (C**2).sum(1)[None, :]`. Clamp at 0: cancellation can give `-1e-15`.
> - Per-cluster sums without a loop: `np.add.at(sums, labels, X)` or a one-hot matrix `M (n, k)` and `M.T @ X`.
> - k-means++: first center uniform; each next center sampled with probability \( D(x)^2 / \sum D^2 \), where \( D(x) \) is the distance to the nearest center chosen so far.

```diagram
{"type":"flow","title":"One Lloyd iteration, with shapes","nodes":[
 {"id":"x","label":"X","sub":"(n, d)","kind":"tensor","col":0,"row":0},
 {"id":"c","label":"C","sub":"(k, d)","kind":"tensor","col":0,"row":1},
 {"id":"d","label":"D = ‖x‖² − 2XCᵀ + ‖c‖²","sub":"(n, k)","col":1,"row":0.5,"hl":true},
 {"id":"l","label":"labels = argmin D","sub":"(n,)","col":2,"row":0},
 {"id":"m","label":"C ← per-cluster mean","sub":"(k, d); empty → keep","col":2,"row":1}],
 "edges":[{"from":"x","to":"d"},{"from":"c","to":"d"},{"from":"d","to":"l","label":"E-step"},{"from":"l","to":"m","label":"M-step"},{"from":"m","to":"c","style":"dashed","label":"repeat"}],
 "caption":"Both steps are single vectorized operations; only the outer iteration loop remains."}
```

```diagram
{"type":"plot","title":"Lloyd's algorithm from a bad start","x":[0,8],"y":[0,7],"xlabel":"x₁","ylabel":"x₂",
 "series":[{"label":"cluster 0","kind":"scatter","points":[[1,1]]},{"label":"cluster 1","kind":"scatter","points":[[1.5,2],[2,1.2],[2.5,2.2],[6,5],[7,6],[6.5,4.8]]},{"label":"centers","kind":"scatter","points":[[1,1],[2,1.2]]}],
 "steps":[
  {"series":[{"label":"cluster 0","kind":"scatter","points":[[1,1]]},{"label":"cluster 1","kind":"scatter","points":[[1.5,2],[2,1.2],[2.5,2.2],[6,5],[7,6],[6.5,4.8]]},{"label":"centers","kind":"scatter","points":[[1,1],[2,1.2]]}],"note":"Both initial centers sit in the left blob. Assignment: inertia 113.8."},
  {"series":[{"label":"cluster 0","kind":"scatter","points":[[1,1],[1.5,2],[2,1.2],[2.5,2.2]]},{"label":"cluster 1","kind":"scatter","points":[[6,5],[7,6],[6.5,4.8]]},{"label":"centers","kind":"scatter","points":[[1,1],[4.25,3.53]]}],"note":"Center 1 moves to the mean of its 6 points (4.25, 3.53); reassignment splits the blobs. Inertia 31.5."},
  {"series":[{"label":"cluster 0","kind":"scatter","points":[[1,1],[1.5,2],[2,1.2],[2.5,2.2]]},{"label":"cluster 1","kind":"scatter","points":[[6,5],[7,6],[6.5,4.8]]},{"label":"centers","kind":"scatter","points":[[1.75,1.6],[6.5,5.27]]}],"note":"Both centers move to their means; labels stop changing. Inertia 3.62: converged."}],
 "caption":"Inertia falls at every step; k-means++ would almost surely have started with one center in each blob."}
```

## Solution

```python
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
```

## Tests

```python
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
```

## Variations & follow-ups the interviewer will ask

- **"Empty cluster?"** Options: keep the old center (done here), or re-seed it at the point farthest from its center (scikit-learn re-seeds), which usually gives lower inertia.
- **"Local minima?"** Run with several seeds (`n_init`) and keep the lowest final inertia.
- **"Choosing k?"** Elbow on inertia, silhouette score, or a downstream metric. Inertia always decreases with k, so never minimize it over k.
- **"Huge n?"** Mini-batch k-means (Sculley, 2010): update centers with a per-center learning rate \( 1/\text{count} \) from small batches.
- **"Complexity?"** \( O(nkd) \) per iteration, memory \( O(nk) \) for D; chunk over n if \( nk \) is too large.
- **"Why k-means++?"** It is \( O(\log k) \)-competitive with the optimal clustering in expectation (Arthur & Vassilvitskii, 2007), and in practice converges faster and better than uniform init.

> [!PITFALL] Common bugs
> - `sums[labels] += X`: buffered fancy-index assignment; duplicate labels overwrite instead of add. Use `np.add.at` or `M.T @ X`.
> - Dividing by a zero count: NaN centers that then infect all distances.
> - `np.sqrt` of the expanded distance without clamping: `sqrt(-1e-16)` is NaN.
> - Broadcasting `X[:, None] - C[None]` for large n, k, d: an `(n, k, d)` tensor that can exhaust memory.
> - Comparing labels across runs: cluster ids are arbitrary; match centers, not label values.

> [!DEEP] What k-means is really optimizing
> Lloyd's algorithm is coordinate descent on inertia: the E-step is optimal for fixed centers, the M-step (mean) is optimal for fixed labels, so inertia is non-increasing and the algorithm terminates (finitely many labelings), but only at a local minimum; the global problem is NP-hard even for k = 2. k-means is also the zero-variance limit of EM for a Gaussian mixture with shared isotropic covariance, which explains its bias toward spherical, equal-sized clusters. The squared-distance expansion loses precision when points are far from the origin relative to their spread (catastrophic cancellation); centering the data first, or computing distances in float64, fixes it. Faiss and similar libraries use exactly this GEMM-based expansion on GPUs.

> [!REMEMBER]
> - Distances via \( \lVert x\rVert^2 - 2XC^\top + \lVert c\rVert^2 \), clamped at 0.
> - k-means++: sample next center with probability ∝ D(x)²; then Lloyd: argmin, then means.
> - Inertia never increases: assert it. Handle empty clusters explicitly.

### Check yourself
- How do you compute all point-to-center squared distances without an (n, k, d) tensor? :: (X**2).sum(1)[:, None] − 2 X Cᵀ + (C**2).sum(1)[None, :], then clamp at 0.
- What does k-means++ do? :: Picks the first center uniformly, then each next center with probability proportional to its squared distance to the nearest existing center.
- Why is `sums[labels] += X` wrong? :: Buffered fancy indexing applies each duplicate index once, so repeated labels overwrite instead of accumulate; use np.add.at.
- What invariant can you assert during k-means? :: Inertia is non-increasing across iterations.

### Flashcards
- k-means E-step and M-step? :: E: labels = argmin of the (n, k) distance matrix; M: each center = mean of its points.
- k-means++ sampling probability? :: D(x)² / Σ D², with D the distance to the nearest chosen center.
- k-means empty cluster fixes? :: Keep the old center or re-seed at the farthest point.
- k-means complexity per iteration? :: O(nkd) time, O(nk) memory for the distance matrix.
- Scatter-add in NumPy? :: np.add.at(target, idx, values), or one-hot M.T @ X.

# Drill: k-nearest neighbours with no Python loops
<!-- mins: 13 | tags: knn, vectorization, broadcasting, numpy -->

> [!TLDR]
> kNN classification is three vectorized lines: an `(m, n)` squared-distance matrix by the expansion trick, `np.argpartition` to grab the k nearest without a full sort, and a scatter-add vote. The follow-ups are about memory (chunking), ties and the choice of k.

## The task

Write `knn_predict(X_train, y_train, X_test, k)`:

- `X_train (n, d)`, `y_train (n,)` integer labels, `X_test (m, d)`.
- Return `(m,)` predicted labels by majority vote among the k nearest training points (Euclidean). No Python loops over test or train points.

## Think first

> [!KEY] Hints
> - Same expansion as k-means: \( D_{ij} = \lVert a_i\rVert^2 - 2a_i^\top b_j + \lVert b_j\rVert^2 \). Ranking only needs squared distances, so skip the `sqrt`.
> - `np.argpartition(D, k - 1, axis=1)[:, :k]` gives the k smallest per row in \( O(n) \) each (unordered), vs \( O(n \log n) \) for `argsort`.
> - Votes: a `(m, C)` count matrix filled with `np.add.at(votes, (rows, nn_labels), 1)`; `argmax` breaks ties toward the smallest label.

```diagram
{"type":"matrix","title":"D = ‖a‖² + ‖b‖² − 2ABᵀ by broadcasting","items":[
 {"label":"‖a‖² (m,1)","values":[[0],[2]]},
 {"label":"‖b‖² (1,n)","values":[[1,8,9]]},
 {"label":"2ABᵀ (m,n)","values":[[0,0,0],[2,8,6]]},
 {"label":"D (m,n)","values":[[1,8,9],[1,2,5]],"hl":[[1,0]]}],"ops":["+","−","="],
 "caption":"Test points a = (0,0), (1,1); train points b = (1,0), (2,2), (0,3). Row 1: the nearest train point to (1,1) is (1,0), distance² 1."}
```

## Solution

```python
import numpy as np

def knn_predict(X_train, y_train, X_test, k, n_classes=None):
    """X_train (n, d), y_train (n,) int, X_test (m, d) -> (m,) predicted labels."""
    n, m = len(X_train), len(X_test)
    assert 1 <= k <= n, "k must be in [1, n]"
    C = n_classes or int(y_train.max()) + 1
    D = ((X_test ** 2).sum(1)[:, None]                       # (m, 1)
         - 2.0 * X_test @ X_train.T                          # (m, n)
         + (X_train ** 2).sum(1)[None, :])                   # (1, n)  -> D (m, n)
    nn_idx = np.argpartition(D, k - 1, axis=1)[:, :k]        # (m, k) k smallest, unordered
    nn_lab = y_train[nn_idx]                                 # (m, k)
    votes = np.zeros((m, C), dtype=int)                      # (m, C)
    np.add.at(votes, (np.arange(m)[:, None], nn_lab), 1)     # rows broadcast against (m, k)
    return votes.argmax(1)                                   # (m,) ties -> smallest label
```

## Tests

```python
def knn_loop(X_train, y_train, X_test, k, C):
    """Slow reference with the same tie rule."""
    out = []
    for x in X_test:
        d = ((X_train - x) ** 2).sum(1)
        nearest = np.argsort(d)[:k]
        out.append(np.bincount(y_train[nearest], minlength=C).argmax())
    return np.array(out)

rng = np.random.default_rng(0)
X_train, y_train = rng.normal(size=(200, 5)), rng.integers(0, 4, 200)
X_test = rng.normal(size=(50, 5))
for k in (1, 3, 7):
    assert np.array_equal(knn_predict(X_train, y_train, X_test, k, 4), knn_loop(X_train, y_train, X_test, k, 4))

# k = 1 on the training set itself returns the training labels.
assert np.array_equal(knn_predict(X_train, y_train, X_train, 1, 4), y_train)

# Hand example from the diagram.
Xtr = np.array([[1.0, 0.0], [2.0, 2.0], [0.0, 3.0]]); ytr = np.array([0, 1, 1])
assert knn_predict(Xtr, ytr, np.array([[1.0, 1.0]]), 1).tolist() == [0]
assert knn_predict(Xtr, ytr, np.array([[1.0, 1.0]]), 3).tolist() == [1]   # 2 votes to 1
print("kNN matches the loop reference for k = 1, 3, 7")
```

## Variations & follow-ups the interviewer will ask

- **"Test set too big for an `(m, n)` matrix?"** Process test points in chunks of, say, 1024 rows; memory becomes \( O(\text{chunk} \cdot n) \).
- **"Regression?"** Return `y_train[nn_idx].mean(1)` instead of a vote.
- **"Weighted kNN?"** Weight votes by \( 1/(d + \varepsilon) \): `np.add.at(votes, (rows, nn_lab), 1 / (np.sqrt(d_k) + 1e-12))`.
- **"Need the neighbours in order?"** Sort only the k selected: `nn_idx[np.arange(m)[:, None], np.argsort(D_k, 1)]`.
- **"Millions of points?"** Approximate nearest neighbours: IVF or HNSW indexes (Faiss, ScaNN), trading a little recall for orders of magnitude in speed.
- **"Cosine distance?"** L2-normalize rows first; then ranking by squared Euclidean equals ranking by cosine similarity, because \( \lVert a - b\rVert^2 = 2 - 2\cos(a, b) \).

```python
def knn_predict_chunked(X_train, y_train, X_test, k, n_classes, chunk=16):
    """Same result, peak memory O(chunk * n) instead of O(m * n)."""
    return np.concatenate([knn_predict(X_train, y_train, X_test[i:i + chunk], k, n_classes)
                           for i in range(0, len(X_test), chunk)])

assert np.array_equal(knn_predict_chunked(X_train, y_train, X_test, 5, 4), knn_predict(X_train, y_train, X_test, 5, 4))
print("chunked == unchunked")
```

> [!PITFALL] Common bugs
> - Assuming `np.argpartition(D, k - 1, axis=1)[:, :k]` is sorted nearest-first: the k indices come back in arbitrary order. Sort them if a later step (tie-breaking by nearest, printing neighbours) depends on order.
> - Not scaling features: the feature with the largest range dominates Euclidean distance. Standardize with **training** statistics.
> - Including the query itself when classifying training points (leave-one-out needs the diagonal set to `+inf`).
> - `np.bincount` on a 2-D array: it only accepts 1-D, which tempts people into a Python loop.

> [!DEEP] The curse of dimensionality, concretely
> For i.i.d. random points in high dimension, distances concentrate: the ratio between the farthest and nearest neighbour distance tends to 1 as d grows (Beyer et al., 1999), so "nearest" stops meaning much on raw features. kNN works in practice on **learned embeddings** whose intrinsic dimension is low, which is exactly how retrieval-augmented generation and recommendation candidate generation use it. The 1-NN classifier's asymptotic error is at most twice the Bayes error (Cover & Hart, 1967), a classic interview fact.

> [!REMEMBER]
> - Distances by expansion, k nearest by `argpartition`, votes by `np.add.at`.
> - Squared distances are enough for ranking; skip the sqrt.
> - Chunk the test set when \( m \cdot n \) is large.

### Check yourself
- Why argpartition instead of argsort for kNN? :: It finds the k smallest in O(n) per row without fully sorting; you only sort the k if order matters.
- How do you vote without a loop? :: np.add.at on an (m, C) count matrix with row indices broadcast against the (m, k) neighbour labels, then argmax.
- What is the memory of the vectorized approach and how do you reduce it? :: O(m·n) for the distance matrix; process the test set in chunks.
- Why must features be standardized for kNN? :: Euclidean distance is dominated by the feature with the largest scale.

### Flashcards
- kNN distance matrix? :: (A**2).sum(1)[:, None] − 2 A Bᵀ + (B**2).sum(1)[None, :], shape (m, n).
- k smallest per row in NumPy? :: np.argpartition(D, k − 1, axis=1)[:, :k] (unordered).
- 1-NN asymptotic error bound? :: At most twice the Bayes error (Cover & Hart, 1967).
- ‖a − b‖² for unit vectors? :: 2 − 2 cos(a, b), so L2 ranking equals cosine ranking after normalization.

# Drill: decision-tree split finder (Gini and entropy)
<!-- mins: 16 | tags: decision-trees, gini, entropy, vectorization -->

> [!TLDR]
> The heart of CART is finding the single best (feature, threshold) split. Sort each feature once, use **cumulative class counts** to get left/right counts at every cut in one shot, and pick the cut that maximizes impurity decrease. Never cut between equal values.

## The task

Write `best_split(X, y, n_classes, criterion)`:

- `X (n, d)` numeric features, `y (n,)` integer labels in `[0, n_classes)`.
- Return `(feature, threshold, gain)` where samples with `x[feature] <= threshold` go left, and gain is the parent impurity minus the size-weighted child impurity. Return `(None, None, 0.0)` if no split has positive gain.
- `criterion` is `"gini"` or `"entropy"`. Per feature, \( O(n \log n) \), not \( O(n^2) \).

## Think first

$$
\text{Gini}(p) = 1 - \sum_c p_c^2, \qquad H(p) = -\sum_c p_c \log_2 p_c, \qquad \text{gain} = I(\text{parent}) - \frac{n_L}{n} I(L) - \frac{n_R}{n} I(R)
$$

Here \( p_c \) is the fraction of class \( c \) in a node, \( I \) is the chosen impurity, and \( n_L, n_R \) are the child sizes.

> [!KEY] Hints
> - After sorting by feature f, the cut "after position i" puts the first i + 1 samples left. Left class counts for all cuts = `np.cumsum(onehot_sorted, axis=0)[:-1]`, shape `(n - 1, C)`; right = total minus left.
> - A cut between two equal feature values is not realizable by a threshold: mask it out.
> - Threshold = midpoint between consecutive distinct sorted values.

```diagram
{"type":"array","title":"Scanning cuts on one feature (Gini, parent = 0.5)","rows":[{"label":"x sorted","cells":[1,2,3,4,5,6]},{"label":"y","cells":[0,0,1,0,1,1]}],
 "window":{"row":1,"from":0,"to":0,"label":"gain 0.100"},
 "steps":[
  {"window":{"row":1,"from":0,"to":0,"label":"gain 0.100"},"note":"Cut at 1.5: L = [0] pure, R = [0,1,0,1,1] Gini 0.48. Weighted 5/6 · 0.48 = 0.40, gain 0.10."},
  {"window":{"row":1,"from":0,"to":1,"label":"gain 0.250"},"note":"Cut at 2.5: L = [0,0] pure, R = [1,0,1,1] Gini 0.375. Weighted 4/6 · 0.375 = 0.25, gain 0.25."},
  {"window":{"row":1,"from":0,"to":2,"label":"gain 0.056"},"note":"Cut at 3.5: both sides have Gini 4/9. Gain only 0.056."},
  {"window":{"row":1,"from":0,"to":3,"label":"gain 0.250"},"note":"Cut at 4.5: L = [0,0,1,0] Gini 0.375, R = [1,1] pure. Gain 0.25, a tie."},
  {"window":{"row":1,"from":0,"to":4,"label":"gain 0.100"},"note":"Cut at 5.5: mirror of the first cut, gain 0.10."},
  {"rows":[{"label":"x sorted","cells":[1,2,3,4,5,6]},{"label":"y","cells":[0,0,1,0,1,1],"ok":[0,1]}],"window":{"row":1,"from":0,"to":1,"label":"best: x ≤ 2.5"},"note":"argmax returns the first of the tied cuts: threshold 2.5, gain 0.25."}],
 "caption":"Each cut's left counts are a prefix sum, so all n − 1 cuts cost one cumsum."}
```

## Solution

```python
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
```

## Tests

```python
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
```

## Variations & follow-ups the interviewer will ask

- **"Build the whole tree."** Recurse: split, partition rows, stop at max depth, min samples, or zero gain; leaves store the majority class (or class proportions).
- **"Regression trees?"** Impurity = variance; use cumulative sums of \( y \) and \( y^2 \) to get every cut's variance in \( O(n) \) after sorting.
- **"Categorical features?"** For binary targets, sort categories by their positive rate and scan as if numeric (optimal for Gini; Breiman et al., 1984).
- **"Huge data?"** Histogram-based splits (LightGBM, XGBoost `hist`): bucket each feature into ≤ 256 bins once; scanning is \( O(\text{bins}) \) instead of \( O(n) \).
- **"Missing values?"** Learn a default direction per split (XGBoost), or surrogate splits (CART).

> [!PITFALL] Common bugs
> - Allowing cuts between equal values: the threshold then fails to separate them and the reported gain is unachievable.
> - Weighting children by 1/2 each instead of \( n_L/n \) and \( n_R/n \).
> - `0 * log(0)` = NaN in entropy: define it as 0 (mask before the log).
> - Unstable sort plus duplicates is fine for correctness, but the threshold must come from sorted **values**, not from original indices.

> [!DEEP] Gini vs entropy, and why greedy works well enough
> Gini and entropy rank splits almost identically in practice (they disagree on only a few percent of splits in Raileanu & Stoffel, 2004); Gini is cheaper (no log). Both are strictly concave in \( p \), which guarantees gain ≥ 0 for any split, which is why gain can be used as a stopping signal. Finding the optimal tree is NP-hard (Hyafil & Rivest, 1976), so CART is greedy; the weakness of greedy splits (e.g. XOR, where no single split has positive gain) is one reason ensembles of deep trees (random forests, gradient boosting) dominate on tabular data.

> [!REMEMBER]
> - Sort per feature, cumulative one-hot counts → impurity at every cut in one shot.
> - Mask cuts between equal values; threshold = midpoint of distinct neighbours.
> - Gain = parent − (n_L/n)·I(L) − (n_R/n)·I(R).

### Check yourself
- How do you get the class counts of the left child for every cut at once? :: Sort by the feature, one-hot the labels, take cumsum along samples and drop the last row.
- Why must cuts between equal feature values be skipped? :: No threshold can put one copy left and the other right, so the computed gain is unachievable.
- What are Gini and entropy for a 50/50 binary node? :: Gini 0.5, entropy 1 bit.
- What is the complexity of the split search? :: O(d · n log n) for sorting plus O(d · n · C) for the scan.

### Flashcards
- Gini impurity? :: 1 − Σ p_c²; 0 for a pure node, 0.5 for a balanced binary node.
- Entropy impurity? :: −Σ p_c log₂ p_c, with 0·log 0 := 0.
- Information gain? :: I(parent) − (n_L/n) I(L) − (n_R/n) I(R).
- Fast split search trick? :: Sort once per feature; cumsum of one-hot labels gives left counts for all cuts.
- Histogram-based split finding? :: Bin each feature into ≤ 256 buckets once, then scan bins (LightGBM / XGBoost hist).

# Drill: PCA via SVD
<!-- mins: 14 | tags: pca, svd, linear-algebra, numpy -->

> [!TLDR]
> PCA = center the data, take the SVD \( X_c = U\Sigma V^\top \), and the rows of \( V^\top \) are the principal directions. Explained variance is \( \sigma_i^2/(n-1) \). Use SVD of the data, not an eigendecomposition of \( X^\top X \), and fix the sign ambiguity so results are deterministic.

## The task

Write `pca(X, k)` returning:

- `Z (n, k)`: the projected data; `components (k, d)`: orthonormal principal directions as rows;
- `explained_variance (k,)`, `explained_variance_ratio (k,)` and the mean `(d,)`.

Also `pca_reconstruct(Z, components, mean)` mapping back to `(n, d)`.

## Think first

$$
X_c = X - \bar{x} = U \Sigma V^\top, \qquad Z = X_c V_k = U_k \Sigma_k, \qquad \lambda_i = \frac{\sigma_i^2}{n-1}
$$

Here \( \bar x \) is the column mean, \( U \) `(n, r)` and \( V \) `(d, r)` have orthonormal columns, \( \Sigma \) holds the singular values \( \sigma_i \) in decreasing order, \( V_k \) is the first k columns of \( V \), and \( \lambda_i \) is the variance along direction i.

> [!KEY] Hints
> - Always center. Without centering the first "component" points at the mean, not along the spread.
> - `np.linalg.svd(Xc, full_matrices=False)`: `U (n, r)`, `S (r,)`, `Vt (r, d)` with \( r = \min(n, d) \).
> - Singular vectors are defined up to sign. Pick a convention (largest-magnitude entry positive) so tests are stable.

```diagram
{"type":"flow","title":"PCA with shapes","nodes":[
 {"id":"x","label":"X","sub":"(n, d)","kind":"tensor","col":0,"row":0},
 {"id":"c","label":"Xc = X − mean","sub":"(n, d)","col":1,"row":0},
 {"id":"s","label":"SVD: U Σ Vᵀ","sub":"(n,r) (r,) (r,d)","col":2,"row":0,"hl":true},
 {"id":"v","label":"components = Vᵀ[:k]","sub":"(k, d)","col":2,"row":1},
 {"id":"z","label":"Z = Xc · componentsᵀ","sub":"(n, k)","col":1,"row":1},
 {"id":"r","label":"X̂ = Z · comps + mean","sub":"(n, d)","col":0,"row":1}],
 "edges":[{"from":"x","to":"c"},{"from":"c","to":"s"},{"from":"s","to":"v"},{"from":"v","to":"z"},{"from":"z","to":"r","label":"reconstruct"}],
 "caption":"Projection is a (n, d) × (d, k) product; reconstruction maps back with the transpose."}
```

```diagram
{"type":"plot","title":"Principal direction of correlated 2-D data","x":[-3,11],"y":[-2,7],"xlabel":"x₁","ylabel":"x₂","series":[
 {"label":"data","kind":"scatter","points":[[7.08,3.93],[-2.11,-0.82],[3.84,2.0],[1.86,1.28],[2.09,1.74],[2.57,1.69],[-1.04,0.36],[2.54,1.69],[1.27,1.14],[9.65,5.94],[3.45,2.44],[2.29,1.45]]},
 {"label":"PC1 through the mean (99.5% of variance)","fn":"1.903 + 0.534*(x-2.791)"}],
 "marks":[{"at":[2.791,1.903],"label":"mean"}],
 "caption":"PC1 is the direction of maximum variance through the mean; projecting onto it keeps 99.5% of the variance."}
```

## Solution

```python
import numpy as np

def pca(X, k):
    """X (n, d) -> Z (n, k), components (k, d), explained_var (k,), ratio (k,), mean (d,)."""
    n = X.shape[0]
    mean = X.mean(axis=0)                                   # (d,)
    Xc = X - mean                                           # (n, d) PCA is about spread around the mean
    U, S, Vt = np.linalg.svd(Xc, full_matrices=False)       # (n, r), (r,), (r, d)
    signs = np.sign(Vt[np.arange(len(Vt)), np.abs(Vt).argmax(1)])   # (r,) sign of largest entry
    Vt = Vt * signs[:, None]                                # deterministic orientation
    components = Vt[:k]                                     # (k, d) orthonormal rows
    Z = Xc @ components.T                                   # (n, k)
    var = S ** 2 / (n - 1)                                  # (r,) sample variance along each direction
    return Z, components, var[:k], var[:k] / var.sum(), mean

def pca_reconstruct(Z, components, mean):
    """Z (n, k), components (k, d), mean (d,) -> (n, d)."""
    return Z @ components + mean
```

## Tests

```python
rng = np.random.default_rng(0)
n, d = 300, 4
A = rng.normal(size=(d, d))
X = rng.normal(size=(n, d)) @ A + np.array([1.0, -2.0, 3.0, 0.5])    # correlated, off-center

Z, comps, var, ratio, mean = pca(X, 2)
assert Z.shape == (n, 2) and comps.shape == (2, d)
np.testing.assert_allclose(comps @ comps.T, np.eye(2), atol=1e-12)  # orthonormal rows

# Reference: eigendecomposition of the sample covariance.
evals, evecs = np.linalg.eigh(np.cov(X, rowvar=False))              # ascending order
np.testing.assert_allclose(var, evals[::-1][:2], rtol=1e-10)
np.testing.assert_allclose(np.abs(np.sum(comps * evecs[:, ::-1][:, :2].T, 1)), 1.0, atol=1e-10)  # same up to sign

# Projected coordinates are uncorrelated, with the explained variances on the diagonal.
np.testing.assert_allclose(np.cov(Z, rowvar=False), np.diag(var), atol=1e-9)

# Reconstruction: exact with k = d; with k < d the squared error = discarded singular values squared.
Zf, cf, *_ , mf = pca(X, d)
np.testing.assert_allclose(pca_reconstruct(Zf, cf, mf), X, atol=1e-10)
S = np.linalg.svd(X - X.mean(0), compute_uv=False)
err = np.sum((X - pca_reconstruct(Z, comps, mean)) ** 2)
np.testing.assert_allclose(err, np.sum(S[2:] ** 2), rtol=1e-10)

# Points on a line: one component explains everything.
t = rng.normal(size=50)
_, c1, _, r1, _ = pca(np.c_[t, 2 * t, -t], 1)
assert r1[0] > 1 - 1e-12
print("explained variance ratio:", ratio.round(3))
```

## Variations & follow-ups the interviewer will ask

- **"Why SVD and not `eig(X.T @ X)`?"** Forming \( X^\top X \) squares the condition number, so small components lose precision; SVD works on \( X_c \) directly. `eigh` (symmetric) is acceptable for well-conditioned, small d.
- **"n ≫ d or d ≫ n?"** Cost of thin SVD is \( O(n d \min(n, d)) \). For huge matrices use randomized SVD (Halko, Martinsson & Tropp, 2011) to get the top k in roughly \( O(ndk) \).
- **"How many components?"** Smallest k with cumulative explained-variance ratio ≥ 0.95, or a scree-plot elbow.
- **"Whitening?"** Divide `Z` by \( \sqrt{\lambda_i} \) so every component has unit variance.
- **"Data leakage?"** Fit the mean and components on the training split only; apply them to test data.

> [!PITFALL] Common bugs
> - Forgetting to center (or centering rows instead of columns: `X.mean(1)`).
> - Using `U` columns as components: the directions in feature space are the rows of `Vt`, not columns of `U`.
> - Dividing by n in one place and n − 1 in another, then wondering why variances differ from `np.cov` by a factor.
> - `full_matrices=True` with n = 10⁶: `U` becomes a 10⁶ × 10⁶ matrix.

> [!DEEP] Two views of the same answer
> PCA maximizes projected variance (top eigenvectors of the covariance) and equivalently minimizes squared reconstruction error among all rank-k linear projections; the Eckart–Young theorem says the truncated SVD is the best rank-k approximation in Frobenius norm, with error \( \sum_{i>k}\sigma_i^2 \), which is exactly the identity tested above. PCA is sensitive to feature scale (standardize when units differ) and to outliers (robust PCA variants exist). Linear autoencoders with squared loss learn the PCA subspace (Baldi & Hornik, 1989), a nice bridge to deep learning, and LoRA's low-rank intuition rests on the same Eckart–Young picture.

> [!REMEMBER]
> - Center, thin SVD, components = rows of `Vt`, variance = \( \sigma^2/(n-1) \).
> - Fix signs for determinism; compare to `eigh(np.cov)` up to sign.
> - Reconstruction error with k components = sum of the discarded \( \sigma_i^2 \).

### Check yourself
- Where are the principal directions in X_c = UΣVᵀ? :: The rows of Vᵀ (columns of V), in decreasing order of singular value.
- How do you get explained variance from singular values? :: σᵢ²/(n − 1).
- Why is SVD of X_c preferred over eig of XᵀX? :: Forming XᵀX squares the condition number and loses precision on small components.
- What is the squared reconstruction error when keeping k components? :: The sum of the discarded squared singular values.
- Why fix signs of components? :: Singular vectors are only defined up to sign, so results and tests would otherwise flip between runs or libraries.

### Flashcards
- PCA in four steps? :: Center; thin SVD; components = Vt[:k]; Z = Xc · componentsᵀ.
- PCA explained variance? :: S² / (n − 1); ratio = S²/ΣS².
- Eckart–Young? :: Truncated SVD is the best rank-k approximation; error = Σ_{i>k} σᵢ².
- PCA projected coordinates covariance? :: Diagonal, with the explained variances on the diagonal.
- Randomized SVD use case? :: Top-k components of a huge matrix in about O(ndk) time.
