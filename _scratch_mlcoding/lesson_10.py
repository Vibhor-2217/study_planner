import numpy as np

def init_mlp(D, H, C, rng):
    return {"W1": rng.normal(0, np.sqrt(2.0 / D), (D, H)), "b1": np.zeros(H),   # He init for ReLU
            "W2": rng.normal(0, np.sqrt(1.0 / H), (H, C)), "b2": np.zeros(C)}

def mlp_loss(params, X, y, reg=0.0):
    """X (N, D), y (N,) int -> loss (float), grads (dict, same shapes as params)."""
    W1, b1, W2, b2 = params["W1"], params["b1"], params["W2"], params["b2"]
    N = X.shape[0]
    # ---- forward ----
    h = X @ W1 + b1                                       # (N, H) pre-activation
    a = np.maximum(h, 0.0)                                # (N, H) ReLU
    Z = a @ W2 + b2                                       # (N, C) logits
    Zs = Z - Z.max(axis=1, keepdims=True)                 # (N, C) stable
    logp = Zs - np.log(np.exp(Zs).sum(axis=1, keepdims=True))   # (N, C) log-softmax
    loss = -logp[np.arange(N), y].mean() + 0.5 * reg * (np.sum(W1 ** 2) + np.sum(W2 ** 2))
    # ---- backward (reverse order, one line per forward line) ----
    dZ = np.exp(logp)                                     # (N, C) softmax
    dZ[np.arange(N), y] -= 1.0
    dZ /= N                                               # mean loss
    dW2 = a.T @ dZ + reg * W2                             # (H, C)
    db2 = dZ.sum(axis=0)                                  # (C,)
    da = dZ @ W2.T                                        # (N, H)
    dh = da * (h > 0)                                     # (N, H) ReLU mask from the forward pass
    dW1 = X.T @ dh + reg * W1                             # (D, H)
    db1 = dh.sum(axis=0)                                  # (H,)
    return loss, {"W1": dW1, "b1": db1, "W2": dW2, "b2": db2}

def numerical_grad(f, x, eps=1e-5):                       # from the gradient-checking drill
    g = np.zeros_like(x)
    for idx in np.ndindex(x.shape):
        old = x[idx]
        x[idx] = old + eps; fp = f()
        x[idx] = old - eps; fm = f()
        x[idx] = old
        g[idx] = (fp - fm) / (2 * eps)
    return g

def rel_error(a, b):
    return np.max(np.abs(a - b) / np.maximum(1e-8, np.abs(a) + np.abs(b)))

rng = np.random.default_rng(0)
params = init_mlp(4, 6, 3, rng)
for k in params:                                          # non-zero biases so their gradients are tested too
    params[k] += 0.1 * rng.normal(size=params[k].shape)
X, y = rng.normal(size=(5, 4)), rng.integers(0, 3, 5)
loss, grads = mlp_loss(params, X, y, reg=0.1)
for name in params:
    num = numerical_grad(lambda: mlp_loss(params, X, y, reg=0.1)[0], params[name])
    err = rel_error(grads[name], num)
    assert err < 1e-6, (name, err)
    print(f"{name}: rel error {err:.1e}")

# Sanity: with tiny weights the initial loss is about ln(C).
small = {k: 1e-3 * v for k, v in init_mlp(4, 6, 3, rng).items()}
assert abs(mlp_loss(small, X, y)[0] - np.log(3)) < 1e-3

# Train on a 3-class spiral (not linearly separable).
def spiral(n, C, rng):
    X, y = [], []
    for c in range(C):
        r = np.linspace(0.0, 1.0, n)
        t = np.linspace(4 * c, 4 * (c + 1), n) + rng.normal(0, 0.2, n)
        X.append(np.c_[r * np.sin(t), r * np.cos(t)]); y.append(np.full(n, c))
    return np.vstack(X), np.concatenate(y)

Xs, ys = spiral(100, 3, rng)                              # (300, 2), (300,)
p = init_mlp(2, 100, 3, rng)
for step in range(3000):
    loss, g = mlp_loss(p, Xs, ys, reg=1e-3)
    for k in p:
        p[k] -= 1.0 * g[k]                                # plain full-batch gradient descent
acc = np.mean((np.maximum(Xs @ p["W1"] + p["b1"], 0) @ p["W2"] + p["b2"]).argmax(1) == ys)
assert acc > 0.9, acc
print(f"spiral: final loss {loss:.3f}, train accuracy {acc:.2f}")