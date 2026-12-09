import numpy as np

def sigmoid(z):
    """Stable sigmoid for any shape; exp is only ever called on non-positive numbers."""
    z = np.asarray(z, dtype=float)
    out = np.empty_like(z)
    pos = z >= 0
    out[pos] = 1.0 / (1.0 + np.exp(-z[pos]))      # exp(-z) <= 1 here
    ez = np.exp(z[~pos])                          # z < 0, so exp(z) < 1
    out[~pos] = ez / (1.0 + ez)
    return out

def bce_with_logits(z, y):
    """z (n,) logits, y (n,) in {0,1} -> mean BCE = mean(softplus(z) - y*z)."""
    return np.mean(np.maximum(z, 0) - y * z + np.log1p(np.exp(-np.abs(z))))

def fit_logreg(X, y, lr=0.5, epochs=1000, l2=0.0):
    """X (n, d), y (n,) -> w (d,), b float."""
    n, d = X.shape
    w, b = np.zeros(d), 0.0
    for _ in range(epochs):
        z = X @ w + b                      # (n,) logits
        g = (sigmoid(z) - y) / n           # (n,) dL/dz for the mean loss
        w -= lr * (X.T @ g + l2 * w)       # (d,)
        b -= lr * g.sum()
    return w, b

# 1. Stability: turn every overflow into an exception, then use extreme inputs.
with np.errstate(over="raise", invalid="raise", divide="raise"):
    s = sigmoid(np.array([-1000.0, -5.0, 0.0, 5.0, 1000.0]))
    big = bce_with_logits(np.array([1000.0, -1000.0]), np.array([1.0, 0.0]))
np.testing.assert_allclose(s, [0.0, 0.0066928509242848554, 0.5, 0.9933071490757153, 1.0], atol=1e-15)
assert big == 0.0                                 # confident and correct -> zero loss, no NaN

# 2. Agrees with the textbook formula where that formula is safe.
z = np.linspace(-10, 10, 41)
y = (z > 1).astype(float)
p = 1 / (1 + np.exp(-z))
naive = -np.mean(y * np.log(p) + (1 - y) * np.log(1 - p))
np.testing.assert_allclose(bce_with_logits(z, y), naive, rtol=1e-9)

# 3. Training separates two blobs.
rng = np.random.default_rng(0)
X = np.vstack([rng.normal(-2, 1, (100, 2)), rng.normal(2, 1, (100, 2))])   # (200, 2)
y = np.r_[np.zeros(100), np.ones(100)]                                      # (200,)
w, b = fit_logreg(X, y)
acc = np.mean((sigmoid(X @ w + b) > 0.5) == y)
assert acc > 0.95, acc

# 4. Analytic gradient vs central differences at a random point.
w0, eps = rng.normal(size=2), 1e-6
loss_w = lambda w_: bce_with_logits(X @ w_ + 0.3, y)
g = X.T @ ((sigmoid(X @ w0 + 0.3) - y) / len(y))
num = np.array([(loss_w(w0 + eps * e) - loss_w(w0 - eps * e)) / (2 * eps) for e in np.eye(2)])
np.testing.assert_allclose(g, num, rtol=1e-6, atol=1e-10)
print("accuracy", acc, "| grad", g.round(4))