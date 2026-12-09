import numpy as np

def fit_linear_gd(X, y, lr=0.1, epochs=500):
    """X (n, d), y (n,) -> w (d,), b float, losses list[float] (MSE before each update)."""
    n, d = X.shape
    assert y.shape == (n,), "y must be 1-D; a (n, 1) y would broadcast r into (n, n)"
    w = np.zeros(d)                      # (d,)
    b = 0.0
    losses = []
    for _ in range(epochs):
        y_hat = X @ w + b                # (n,)
        r = y_hat - y                    # (n,) residuals
        losses.append(np.mean(r ** 2))
        dw = (2.0 / n) * (X.T @ r)       # (d,)  dL/dw
        db = (2.0 / n) * r.sum()         # scalar dL/db
        w -= lr * dw
        b -= lr * db
    return w, b, losses

rng = np.random.default_rng(0)
n, d = 200, 3
X = rng.normal(size=(n, d))                              # (n, d)
w_true, b_true = np.array([2.0, -3.0, 0.5]), 1.0
y = X @ w_true + b_true + 0.01 * rng.normal(size=n)      # (n,)

w, b, losses = fit_linear_gd(X, y, lr=0.1, epochs=500)

# Reference: exact least squares with a ones column for the bias.
Xb = np.hstack([X, np.ones((n, 1))])                     # (n, d+1)
coef, *_ = np.linalg.lstsq(Xb, y, rcond=None)            # (d+1,)
np.testing.assert_allclose(w, coef[:d], atol=1e-6)
np.testing.assert_allclose(b, coef[d], atol=1e-6)
import numpy as _n; dl=_n.diff(losses); print("max increase", dl.max(), "at", dl.argmax(), "loss there", losses[dl.argmax()])
print("w =", w.round(3), "b =", round(b, 3))             # w ≈ [2, -3, 0.5], b ≈ 1

def fit_ridge_closed_form(X, y, lam):
    """Minimizes ||Xw + b - y||^2 + lam * ||w||^2 (bias not penalized). Returns (d+1,) = [w, b]."""
    n, d = X.shape
    Xb = np.hstack([X, np.ones((n, 1))])                 # (n, d+1)
    reg = lam * np.eye(d + 1)
    reg[d, d] = 0.0                                      # do not shrink the bias
    return np.linalg.solve(Xb.T @ Xb + reg, Xb.T @ y)    # (d+1,)

np.testing.assert_allclose(fit_ridge_closed_form(X, y, 0.0), coef, atol=1e-10)
assert np.linalg.norm(fit_ridge_closed_form(X, y, 100.0)[:d]) < np.linalg.norm(coef[:d])  # shrinks w

# The learning-rate threshold 2 / lambda_max(H), checked empirically.
H = (2.0 / n) * Xb.T @ Xb                                # (d+1, d+1) Hessian of the MSE
lr_max = 2.0 / np.linalg.eigvalsh(H).max()
_, _, ok = fit_linear_gd(X, y, lr=0.9 * lr_max, epochs=50)
_, _, bad = fit_linear_gd(X, y, lr=1.1 * lr_max, epochs=50)
assert ok[-1] < ok[0] and bad[-1] > bad[0]
print(f"lr_max = {lr_max:.3f}; 0.9x converges, 1.1x diverges")
