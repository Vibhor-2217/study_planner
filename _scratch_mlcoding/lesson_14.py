import numpy as np

def layernorm_forward(x, gamma, beta, eps=1e-5):
    """x (..., D); gamma, beta (D,) -> y (..., D), cache."""
    mu = x.mean(axis=-1, keepdims=True)                          # (..., 1)
    var = x.var(axis=-1, keepdims=True)                          # (..., 1) biased
    inv_std = 1.0 / np.sqrt(var + eps)                           # (..., 1)
    xhat = (x - mu) * inv_std                                    # (..., D)
    return gamma * xhat + beta, (xhat, inv_std, gamma)

def layernorm_backward(dout, cache):
    """dout (..., D) -> dx (..., D), dgamma (D,), dbeta (D,)."""
    xhat, inv_std, gamma = cache
    D = dout.shape[-1]
    lead = tuple(range(dout.ndim - 1))                           # every axis except features
    dgamma = (dout * xhat).sum(axis=lead)                        # (D,)
    dbeta = dout.sum(axis=lead)                                  # (D,)
    dxhat = dout * gamma                                         # (..., D)
    dx = inv_std / D * (D * dxhat
                        - dxhat.sum(axis=-1, keepdims=True)
                        - xhat * (dxhat * xhat).sum(axis=-1, keepdims=True))
    return dx, dgamma, dbeta

def rmsnorm_forward(x, g, eps=1e-6):
    """x (..., D), g (D,) -> y (..., D), cache."""
    r = np.sqrt((x ** 2).mean(axis=-1, keepdims=True) + eps)     # (..., 1) root mean square
    xhat = x / r                                                 # (..., D)
    return g * xhat, (xhat, r, g)

def rmsnorm_backward(dout, cache):
    """dout (..., D) -> dx (..., D), dg (D,)."""
    xhat, r, g = cache
    lead = tuple(range(dout.ndim - 1))
    dg = (dout * xhat).sum(axis=lead)                            # (D,)
    dxhat = dout * g                                             # (..., D)
    dx = (dxhat - xhat * (dxhat * xhat).mean(axis=-1, keepdims=True)) / r
    return dx, dg

rng = np.random.default_rng(0)
B, T, D = 2, 3, 5
x = rng.normal(1.0, 3.0, size=(B, T, D))
gamma, beta, g = rng.normal(size=D), rng.normal(size=D), rng.normal(size=D)

def num_grad(f, a, eps=1e-6):
    out = np.zeros_like(a)
    for idx in np.ndindex(a.shape):
        old = a[idx]; a[idx] = old + eps; fp = f(); a[idx] = old - eps; fm = f(); a[idx] = old
        out[idx] = (fp - fm) / (2 * eps)
    return out

# LayerNorm: per-row statistics and gradients.
y, cache = layernorm_forward(x, np.ones(D), np.zeros(D))
np.testing.assert_allclose(y.mean(-1), 0.0, atol=1e-12)
dout = rng.normal(size=x.shape)
_, cache = layernorm_forward(x, gamma, beta)
dx, dgamma, dbeta = layernorm_backward(dout, cache)
L = lambda: np.sum(layernorm_forward(x, gamma, beta)[0] * dout)
for got, arr in ((dx, x), (dgamma, gamma), (dbeta, beta)):
    np.testing.assert_allclose(got, num_grad(L, arr), rtol=1e-5, atol=1e-8)

# RMSNorm: gradients, scale invariance, and equality with LayerNorm on zero-mean rows.
_, cache = rmsnorm_forward(x, g)
dx, dg = rmsnorm_backward(dout, cache)
L = lambda: np.sum(rmsnorm_forward(x, g)[0] * dout)
for got, arr in ((dx, x), (dg, g)):
    np.testing.assert_allclose(got, num_grad(L, arr), rtol=1e-5, atol=1e-8)
np.testing.assert_allclose(rmsnorm_forward(7.0 * x, g, eps=0)[0], rmsnorm_forward(x, g, eps=0)[0], atol=1e-12)
xc = x - x.mean(-1, keepdims=True)
np.testing.assert_allclose(rmsnorm_forward(xc, g, eps=1e-5)[0], layernorm_forward(xc, g, np.zeros(D), eps=1e-5)[0], atol=1e-12)
print("LayerNorm and RMSNorm: forward properties and gradients ok")