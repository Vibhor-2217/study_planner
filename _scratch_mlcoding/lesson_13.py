import numpy as np

def batchnorm_forward(x, gamma, beta, state, train=True, momentum=0.1, eps=1e-5):
    """x (N, D); gamma, beta (D,); state: dict with running_mean, running_var (D,). -> out (N, D), cache."""
    if train:
        N = x.shape[0]
        mu = x.mean(axis=0)                                           # (D,)
        var = x.var(axis=0)                                           # (D,) biased: used to normalize
        state["running_mean"] = (1 - momentum) * state["running_mean"] + momentum * mu
        state["running_var"] = (1 - momentum) * state["running_var"] + momentum * var * N / (N - 1)  # unbiased
    else:
        mu, var = state["running_mean"], state["running_var"]
    inv_std = 1.0 / np.sqrt(var + eps)                                # (D,)
    xhat = (x - mu) * inv_std                                         # (N, D)
    out = gamma * xhat + beta                                         # (N, D)
    return out, (xhat, inv_std, gamma)

def batchnorm_backward(dout, cache):
    """Training-mode backward. dout (N, D) -> dx (N, D), dgamma (D,), dbeta (D,)."""
    xhat, inv_std, gamma = cache
    N = dout.shape[0]
    dbeta = dout.sum(axis=0)                                          # (D,)
    dgamma = (dout * xhat).sum(axis=0)                                # (D,)
    dxhat = dout * gamma                                              # (N, D)
    dx = inv_std / N * (N * dxhat
                        - dxhat.sum(axis=0)                           # path through the mean
                        - xhat * (dxhat * xhat).sum(axis=0))          # path through the variance
    return dx, dgamma, dbeta

rng = np.random.default_rng(0)
N, D = 8, 3
x = rng.normal(3.0, 2.0, size=(N, D))
gamma, beta = rng.normal(size=D), rng.normal(size=D)
new_state = lambda: {"running_mean": np.zeros(D), "running_var": np.ones(D)}

# 1. With gamma = 1, beta = 0 each output column has mean 0 and (almost) unit variance.
out, _ = batchnorm_forward(x, np.ones(D), np.zeros(D), new_state())
np.testing.assert_allclose(out.mean(0), 0.0, atol=1e-12)
np.testing.assert_allclose(out.var(0), x.var(0) / (x.var(0) + 1e-5), rtol=1e-12)

# 2. Running statistics follow PyTorch's convention.
st = new_state()
batchnorm_forward(x, gamma, beta, st)
np.testing.assert_allclose(st["running_mean"], 0.1 * x.mean(0))
np.testing.assert_allclose(st["running_var"], 0.9 + 0.1 * x.var(0, ddof=1))

# 3. Gradient check of dx, dgamma, dbeta (train mode).
dout = rng.normal(size=(N, D))
_, cache = batchnorm_forward(x, gamma, beta, new_state())
dx, dgamma, dbeta = batchnorm_backward(dout, cache)
def num_grad(f, a, eps=1e-6):
    g = np.zeros_like(a)
    for idx in np.ndindex(a.shape):
        old = a[idx]; a[idx] = old + eps; fp = f(); a[idx] = old - eps; fm = f(); a[idx] = old
        g[idx] = (fp - fm) / (2 * eps)
    return g
L = lambda: np.sum(batchnorm_forward(x, gamma, beta, new_state())[0] * dout)
for got, arr in ((dx, x), (dgamma, gamma), (dbeta, beta)):
    np.testing.assert_allclose(got, num_grad(L, arr), rtol=1e-5, atol=1e-8)
np.testing.assert_allclose(dx.sum(0), 0.0, atol=1e-10)          # shifting a column changes nothing

# 4. Eval mode after many batches from the same distribution ~= train-mode output.
st = new_state()
for _ in range(500):
    batchnorm_forward(rng.normal(3.0, 2.0, size=(64, D)), gamma, beta, st)
xb = rng.normal(3.0, 2.0, size=(4096, D))
y_eval, _ = batchnorm_forward(xb, gamma, beta, st, train=False)
y_train, _ = batchnorm_forward(xb, gamma, beta, new_state(), train=True)
assert np.max(np.abs(y_eval - y_train)) < 0.15
print("BatchNorm: stats, running averages, gradients and eval mode ok")

def batchnorm2d_forward(x, gamma, beta, state, train=True, **kw):
    """x (N, C, H, W) -> same shape; statistics per channel over (N, H, W)."""
    N, C, H, W = x.shape
    x2 = x.transpose(0, 2, 3, 1).reshape(-1, C)                      # (N*H*W, C) channels last
    out, cache = batchnorm_forward(x2, gamma, beta, state, train, **kw)
    return out.reshape(N, H, W, C).transpose(0, 3, 1, 2), cache       # back to (N, C, H, W)

x4 = rng.normal(size=(2, 3, 4, 5))
y4, _ = batchnorm2d_forward(x4, np.ones(3), np.zeros(3), new_state())
np.testing.assert_allclose(y4.mean(axis=(0, 2, 3)), 0.0, atol=1e-12)
print("BatchNorm2d per-channel ok")