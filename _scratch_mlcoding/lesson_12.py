import numpy as np

def maxpool_forward(x, k=2, stride=2):
    """x (N, C, H, W) -> out (N, C, Ho, Wo), cache for backward."""
    N, C, H, W = x.shape
    Ho, Wo = (H - k) // stride + 1, (W - k) // stride + 1
    win = np.empty((N, C, Ho, Wo, k, k))
    for u in range(k):                                                  # loop over window offsets only
        for v in range(k):
            win[..., u, v] = x[:, :, u:u + stride * Ho:stride, v:v + stride * Wo:stride]   # (N, C, Ho, Wo)
    win = win.reshape(N, C, Ho, Wo, k * k)                              # (N, C, Ho, Wo, k*k)
    arg = win.argmax(axis=-1)                                           # (N, C, Ho, Wo) first max on ties
    out = np.take_along_axis(win, arg[..., None], axis=-1)[..., 0]      # (N, C, Ho, Wo)
    return out, (x.shape, arg, k, stride)

def maxpool_backward(dout, cache):
    """dout (N, C, Ho, Wo) -> dx (N, C, H, W)."""
    x_shape, arg, k, stride = cache
    N, C, Ho, Wo = dout.shape
    du, dv = np.divmod(arg, k)                                          # (N, C, Ho, Wo) offsets inside window
    n, c, i, j = np.indices((N, C, Ho, Wo))                             # each (N, C, Ho, Wo)
    dx = np.zeros(x_shape)
    np.add.at(dx, (n, c, i * stride + du, j * stride + dv), dout)       # overlapping windows accumulate
    return dx

x = np.array([[1, 3, 2, 1], [4, 6, 5, 0], [3, 1, 1, 2], [0, 2, 7, 4]], float).reshape(1, 1, 4, 4)
out, cache = maxpool_forward(x, 2, 2)
assert out[0, 0].tolist() == [[6, 5], [3, 7]]
dx = maxpool_backward(np.array([[1.0, 2.0], [3.0, 4.0]]).reshape(1, 1, 2, 2), cache)
assert dx[0, 0].tolist() == [[0, 0, 0, 0], [0, 1, 2, 0], [3, 0, 0, 0], [0, 0, 4, 0]]

def maxpool_loop(x, k, s):
    """Slow reference: forward and backward (with dout = ones-weighted by a given array) via loops."""
    N, C, H, W = x.shape
    Ho, Wo = (H - k) // s + 1, (W - k) // s + 1
    out = np.zeros((N, C, Ho, Wo))
    for n in range(N):
        for c in range(C):
            for i in range(Ho):
                for j in range(Wo):
                    out[n, c, i, j] = x[n, c, i * s:i * s + k, j * s:j * s + k].max()
    return out

rng = np.random.default_rng(0)
x = rng.normal(size=(2, 3, 7, 7))
for k, s in ((2, 2), (3, 2), (3, 1)):                   # (3, 2) and (3, 1) have overlapping windows
    out, cache = maxpool_forward(x, k, s)
    np.testing.assert_allclose(out, maxpool_loop(x, k, s))
    dout = rng.normal(size=out.shape)
    dx = maxpool_backward(dout, cache)
    num = np.zeros_like(x)                              # numerical gradient of sum(out * dout)
    for idx in np.ndindex(x.shape):
        old = x[idx]
        x[idx] = old + 1e-6; fp = np.sum(maxpool_forward(x, k, s)[0] * dout)
        x[idx] = old - 1e-6; fm = np.sum(maxpool_forward(x, k, s)[0] * dout)
        x[idx] = old
        num[idx] = (fp - fm) / 2e-6
    np.testing.assert_allclose(dx, num, atol=1e-6)
    assert np.isclose(dx.sum(), dout.sum())             # gradient mass is conserved by routing
print("max-pool forward/backward ok, including overlapping windows")