import numpy as np

def dropout_forward(x, p, train=True, rng=None):
    """x any shape; p = drop probability. Returns y (x.shape), mask (or None in eval / p == 0)."""
    if not train or p == 0.0:
        return x, None                                    # identity: nothing to undo at test time
    if p == 1.0:
        return np.zeros_like(x), np.zeros_like(x)         # everything dropped; avoid 0/0
    rng = rng or np.random.default_rng()
    mask = (rng.random(x.shape) >= p) / (1.0 - p)         # (x.shape) values in {0, 1/(1-p)}
    return x * mask, mask

def dropout_backward(dout, mask):
    """Same mask as the forward pass; identity if no mask was used."""
    return dout if mask is None else dout * mask

rng = np.random.default_rng(0)
x = rng.normal(size=(1000, 500))
y, mask = dropout_forward(x, 0.3, train=True, rng=rng)

frac_zero = np.mean(mask == 0)
assert abs(frac_zero - 0.3) < 0.005, frac_zero                  # about p of the units dropped
np.testing.assert_allclose(mask[mask > 0], 1 / 0.7)              # survivors scaled by 1/(1-p)
ones = np.ones((2000, 1000))
assert abs(dropout_forward(ones, 0.3, rng=rng)[0].mean() - 1.0) < 0.01   # expectation preserved

assert dropout_forward(x, 0.3, train=False)[0] is x              # eval: identity, no copy
assert np.all(dropout_forward(x, 1.0, rng=rng)[0] == 0)          # p = 1: all zeros, no NaN

dout = rng.normal(size=x.shape)
dx = dropout_backward(dout, mask)
assert np.all(dx[mask == 0] == 0) and np.allclose(dx[mask > 0], dout[mask > 0] / 0.7)
print(f"dropped fraction {frac_zero:.4f}; expectation and backward ok")