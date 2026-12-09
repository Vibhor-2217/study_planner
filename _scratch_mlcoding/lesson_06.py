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

def knn_predict_chunked(X_train, y_train, X_test, k, n_classes, chunk=16):
    """Same result, peak memory O(chunk * n) instead of O(m * n)."""
    return np.concatenate([knn_predict(X_train, y_train, X_test[i:i + chunk], k, n_classes)
                           for i in range(0, len(X_test), chunk)])

assert np.array_equal(knn_predict_chunked(X_train, y_train, X_test, 5, 4), knn_predict(X_train, y_train, X_test, 5, 4))
print("chunked == unchunked")