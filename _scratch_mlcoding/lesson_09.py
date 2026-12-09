import numpy as np

def numerical_grad(f, x, eps=1e-5):
    """Central differences of scalar f() w.r.t. array x, which f reads. x is perturbed in place and restored."""
    assert x.dtype == np.float64, "use float64: float32 round-off swamps the difference"
    grad = np.zeros_like(x)
    for idx in np.ndindex(x.shape):
        old = x[idx]
        x[idx] = old + eps
        f_plus = f()
        x[idx] = old - eps
        f_minus = f()
        x[idx] = old                                   # restore before the next coordinate
        grad[idx] = (f_plus - f_minus) / (2 * eps)
    return grad

def rel_error(a, b, floor=1e-8):
    """Max elementwise relative error; the floor avoids 0/0 where both gradients vanish."""
    return np.max(np.abs(a - b) / np.maximum(floor, np.abs(a) + np.abs(b)))

def check_backward(forward, backward, x, rng, eps=1e-5):
    """forward(x) -> y (any shape); backward(x, dy) -> dx (x.shape).
    Checks the vector-Jacobian product via the scalar L = sum(forward(x) * dy)."""
    dy = rng.normal(size=np.shape(forward(x)))         # random upstream gradient
    dx = backward(x, dy)
    num = numerical_grad(lambda: np.sum(forward(x) * dy), x, eps)
    return rel_error(dx, num)

rng = np.random.default_rng(0)

# 1. Scalar function with a known gradient: f = sum(x^3), grad = 3x^2.
x = rng.normal(size=(3, 4))
assert rel_error(numerical_grad(lambda: np.sum(x ** 3), x), 3 * x ** 2) < 1e-7   # truncation error is exactly eps^2 here
x_before = x.copy(); numerical_grad(lambda: np.sum(x ** 3), x)
assert np.array_equal(x, x_before)                                   # x restored exactly

# 2. Layers: matmul, tanh, row-softmax.
W = rng.normal(size=(4, 4))
err_mm = check_backward(lambda x: x @ W, lambda x, dy: dy @ W.T, x, rng)
err_tanh = check_backward(np.tanh, lambda x, dy: dy * (1 - np.tanh(x) ** 2), x, rng)
def softmax(x):
    e = np.exp(x - x.max(-1, keepdims=True)); return e / e.sum(-1, keepdims=True)
def softmax_backward(x, dy):
    p = softmax(x); return p * (dy - (dy * p).sum(-1, keepdims=True))
err_sm = check_backward(softmax, softmax_backward, x, rng)
assert max(err_mm, err_tanh, err_sm) < 1e-7, (err_mm, err_tanh, err_sm)

# 3. It catches a seeded bug: dy @ W instead of dy @ W.T (shapes agree because W is square).
err_bug = check_backward(lambda x: x @ W, lambda x, dy: dy @ W, x, rng)
assert err_bug > 1e-2

# 4. Kinks fool it: ReLU evaluated within eps of 0.
xk = np.array([1e-6, -1e-6, 0.5])
err_kink = check_backward(lambda x: np.maximum(x, 0), lambda x, dy: dy * (x > 0), xk, rng)
assert err_kink > 0.1                                                # a false alarm, not a bug
print(f"matmul {err_mm:.1e}  tanh {err_tanh:.1e}  softmax {err_sm:.1e}  bug {err_bug:.1e}  kink {err_kink:.1e}")

def sampled_grad_check(f, x, analytic, rng, n=20, eps=1e-5):
    """Check n random coordinates only; for large parameter tensors."""
    worst = 0.0
    for _ in range(n):
        idx = tuple(int(rng.integers(s)) for s in x.shape)
        old = x[idx]
        x[idx] = old + eps; fp = f()
        x[idx] = old - eps; fm = f()
        x[idx] = old
        num = (fp - fm) / (2 * eps)
        worst = max(worst, abs(num - analytic[idx]) / max(1e-8, abs(num) + abs(analytic[idx])))
    return worst

big = rng.normal(size=(200, 300))
assert sampled_grad_check(lambda: np.sum(np.sin(big)), big, np.cos(big), rng) < 1e-8
print("sampled check ok")