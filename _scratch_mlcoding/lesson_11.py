import numpy as np

def conv_out_size(n, k, s, p):
    return (n + 2 * p - k) // s + 1

def conv2d_naive(x, w, b, stride=1, pad=0):
    """x (N, C, H, W), w (F, C, KH, KW), b (F,) -> (N, F, Ho, Wo). Reference implementation."""
    N, C, H, W = x.shape
    F, C2, KH, KW = w.shape
    assert C == C2, "channel mismatch"
    Ho, Wo = conv_out_size(H, KH, stride, pad), conv_out_size(W, KW, stride, pad)
    xp = np.pad(x, ((0, 0), (0, 0), (pad, pad), (pad, pad)))          # (N, C, H+2P, W+2P)
    out = np.zeros((N, F, Ho, Wo))
    for n in range(N):
        for f in range(F):
            for i in range(Ho):
                for j in range(Wo):
                    patch = xp[n, :, i * stride:i * stride + KH, j * stride:j * stride + KW]  # (C, KH, KW)
                    out[n, f, i, j] = np.sum(patch * w[f]) + b[f]
    return out

def im2col(x, KH, KW, stride, pad):
    """x (N, C, H, W) -> cols (N, C*KH*KW, Ho*Wo), Ho, Wo."""
    N, C, H, W = x.shape
    Ho, Wo = conv_out_size(H, KH, stride, pad), conv_out_size(W, KW, stride, pad)
    xp = np.pad(x, ((0, 0), (0, 0), (pad, pad), (pad, pad)))
    cols = np.empty((N, C, KH, KW, Ho, Wo))
    for u in range(KH):                                               # loop over kernel offsets only
        for v in range(KW):
            cols[:, :, u, v] = xp[:, :, u:u + stride * Ho:stride, v:v + stride * Wo:stride]  # (N, C, Ho, Wo)
    return cols.reshape(N, C * KH * KW, Ho * Wo), Ho, Wo

def conv2d_im2col(x, w, b, stride=1, pad=0):
    """Same contract as conv2d_naive, one matmul."""
    N = x.shape[0]
    F, C, KH, KW = w.shape
    cols, Ho, Wo = im2col(x, KH, KW, stride, pad)                     # (N, K, L), K = C*KH*KW, L = Ho*Wo
    out = w.reshape(F, -1) @ cols                                     # (F, K) @ (N, K, L) -> (N, F, L)
    out += b[None, :, None]
    return out.reshape(N, F, Ho, Wo)

# Hand example from the diagram.
x = np.arange(1.0, 10.0).reshape(1, 1, 3, 3)
w = np.array([[1.0, 0.0], [0.0, -1.0]]).reshape(1, 1, 2, 2)
expected = np.full((1, 1, 2, 2), -4.0)
np.testing.assert_allclose(conv2d_naive(x, w, np.zeros(1)), expected)
np.testing.assert_allclose(conv2d_im2col(x, w, np.zeros(1)), expected)

# Random shapes, stride and padding: im2col == naive.
rng = np.random.default_rng(0)
for (N, C, H, W, F, K, S, P) in [(2, 3, 7, 6, 4, 3, 1, 1), (2, 3, 7, 6, 4, 3, 2, 1), (1, 2, 5, 5, 3, 1, 1, 0)]:
    x, w, b = rng.normal(size=(N, C, H, W)), rng.normal(size=(F, C, K, K)), rng.normal(size=F)
    y1, y2 = conv2d_naive(x, w, b, S, P), conv2d_im2col(x, w, b, S, P)
    assert y1.shape == (N, F, conv_out_size(H, K, S, P), conv_out_size(W, K, S, P))
    np.testing.assert_allclose(y1, y2, atol=1e-12)

# A 1x1 convolution is a per-pixel matmul over channels.
x, w = rng.normal(size=(2, 3, 4, 4)), rng.normal(size=(5, 3, 1, 1))
np.testing.assert_allclose(conv2d_im2col(x, w, np.zeros(5)), np.einsum("fc,nchw->nfhw", w[:, :, 0, 0], x), atol=1e-12)
print("im2col matches naive loops")

def col2im(dcols, x_shape, KH, KW, stride, pad, Ho, Wo):
    """Adjoint of im2col: dcols (N, C*KH*KW, Ho*Wo) -> dx (N, C, H, W), summing overlaps."""
    N, C, H, W = x_shape
    dxp = np.zeros((N, C, H + 2 * pad, W + 2 * pad))
    d = dcols.reshape(N, C, KH, KW, Ho, Wo)
    for u in range(KH):
        for v in range(KW):
            dxp[:, :, u:u + stride * Ho:stride, v:v + stride * Wo:stride] += d[:, :, u, v]  # add, never assign
    return dxp[:, :, pad:pad + H, pad:pad + W]

def conv2d_backward(dout, x, w, stride, pad):
    """dout (N, F, Ho, Wo) -> dx (N, C, H, W), dw (F, C, KH, KW), db (F,)."""
    N, F, Ho, Wo = dout.shape
    _, C, KH, KW = w.shape
    cols, _, _ = im2col(x, KH, KW, stride, pad)                       # (N, K, L)
    d = dout.reshape(N, F, Ho * Wo)                                   # (N, F, L)
    db = d.sum(axis=(0, 2))                                           # (F,)
    dw = np.einsum("nfl,nkl->fk", d, cols).reshape(w.shape)           # (F, C, KH, KW)
    dcols = np.einsum("fk,nfl->nkl", w.reshape(F, -1), d)             # (N, K, L)
    dx = col2im(dcols, x.shape, KH, KW, stride, pad, Ho, Wo)
    return dx, dw, db

def num_grad(f, a, eps=1e-6):
    g = np.zeros_like(a)
    for idx in np.ndindex(a.shape):
        old = a[idx]; a[idx] = old + eps; fp = f(); a[idx] = old - eps; fm = f(); a[idx] = old
        g[idx] = (fp - fm) / (2 * eps)
    return g

x, w, b = rng.normal(size=(2, 2, 5, 5)), rng.normal(size=(3, 2, 3, 3)), rng.normal(size=3)
dout = rng.normal(size=conv2d_im2col(x, w, b, 2, 1).shape)
dx, dw, db = conv2d_backward(dout, x, w, 2, 1)
L = lambda: np.sum(conv2d_im2col(x, w, b, 2, 1) * dout)
for got, arr in ((dx, x), (dw, w), (db, b)):
    np.testing.assert_allclose(got, num_grad(L, arr), atol=1e-7)
print("conv backward passes the gradient check")