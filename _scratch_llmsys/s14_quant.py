import numpy as np

def quant(w, bits, axis=None, group=None):
    """Symmetric round-to-nearest (RTN) with absmax scales per tensor, per row, or per group."""
    qmax = 2 ** (bits - 1) - 1
    if group:                                            # split each row into groups of `group` inputs
        g = w.reshape(w.shape[0], -1, group)
        s = np.abs(g).max(axis=-1, keepdims=True) / qmax
        return (np.round(g / s).clip(-qmax, qmax) * s).reshape(w.shape)
    s = np.abs(w).max(axis=axis, keepdims=axis is not None) / qmax
    return np.round(w / s).clip(-qmax, qmax) * s

def gptq(W, X, bits, damp=0.01):
    """Column-by-column RTN, pushing each column's rounding error onto the not-yet-quantized
    columns using the inverse Hessian H = X X^T of the layer inputs (Frantar et al. 2022)."""
    W = W.copy()
    H = X @ X.T
    H += damp * np.mean(np.diag(H)) * np.eye(len(H))     # dampening for numerical stability
    Hinv = np.linalg.inv(H)
    Q = np.zeros_like(W)
    s = np.abs(W).max(axis=1) / (2 ** (bits - 1) - 1)    # per-row scale fixed up front
    for i in range(W.shape[1]):
        q = np.round(W[:, i] / s).clip(-(2 ** (bits - 1) - 1), 2 ** (bits - 1) - 1) * s
        Q[:, i] = q
        err = (W[:, i] - q) / Hinv[i, i]
        W[:, i + 1:] -= np.outer(err, Hinv[i, i + 1:])   # compensate with the remaining weights
        Hinv -= np.outer(Hinv[:, i], Hinv[i, :]) / Hinv[i, i]   # remove column i from the problem
    return Q

rng = np.random.default_rng(0)
d_out, d_in, n = 64, 128, 512
W = rng.standard_normal((d_out, d_in)) * 0.02            # (d_out, d_in) weights
X = rng.standard_normal((d_in, d_in)) @ rng.standard_normal((d_in, n)) / np.sqrt(d_in)  # (d_in, n) correlated activations
X[:4] *= 20                                              # 4 outlier input channels, as in real LLMs
ref = W @ X

def rel_err(Wq):
    return np.linalg.norm(Wq @ X - ref) / np.linalg.norm(ref)

for bits in (8, 4, 3):
    print(f"int{bits}: per-tensor {rel_err(quant(W, bits)):.4f}  per-row {rel_err(quant(W, bits, axis=1)):.4f}  "
          f"group-32 {rel_err(quant(W, bits, group=32)):.4f}  GPTQ per-row {rel_err(gptq(W, X, bits)):.4f}")

# SmoothQuant: activation outliers make per-tensor int8 *activations* lossy; migrate scale into W
act_err = lambda Xq: np.linalg.norm(W @ Xq - ref) / np.linalg.norm(ref)
sm = np.sqrt(np.abs(X).max(axis=1) / np.abs(W).max(axis=0))   # alpha = 0.5 smoothing factor per channel
Xs, Ws = X / sm[:, None], W * sm[None, :]                 # Ws @ Xs == W @ X exactly
print(f"int8 activations per-tensor: plain {act_err(quant(X, 8)):.4f}  "
      f"smoothed {np.linalg.norm(quant(Ws, 8, axis=1) @ quant(Xs, 8) - ref) / np.linalg.norm(ref):.4f}")
