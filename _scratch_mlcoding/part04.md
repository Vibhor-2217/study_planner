# Drill: BatchNorm forward and backward
<!-- mins: 18 | tags: batchnorm, normalization, backprop, numpy -->

> [!TLDR]
> BatchNorm normalizes each feature using the **batch's** mean and variance, then rescales with learned \( \gamma, \beta \). Training uses batch statistics and updates running averages; evaluation uses the running averages. The backward pass has a compact closed form because every output depends on every input in the batch through the mean and variance.

## The task

Write `batchnorm_forward(x, gamma, beta, state, train, momentum, eps)` and `batchnorm_backward(dout, cache)`:

- `x (N, D)`; `gamma`, `beta (D,)`; `state` holds `running_mean`, `running_var (D,)`.
- Train mode: normalize with batch statistics and update running stats with PyTorch semantics (momentum 0.1 is the weight of the **new** value; running variance uses the unbiased estimate). Eval mode: use running stats.
- Backward (train mode) returns `dx (N, D)`, `dgamma (D,)`, `dbeta (D,)`.

## Think first

$$
\mu = \frac{1}{N}\sum_i x_i,\quad \sigma^2 = \frac{1}{N}\sum_i (x_i - \mu)^2,\quad \hat x_i = \frac{x_i - \mu}{\sqrt{\sigma^2 + \varepsilon}},\quad y_i = \gamma \hat x_i + \beta
$$

All operations are per feature (column); \( \varepsilon \) avoids division by zero.

> [!KEY] Hints
> - Cache \( \hat x \) and \( 1/\sqrt{\sigma^2 + \varepsilon} \); the backward needs nothing else (besides \( \gamma \)).
> - \( d\beta = \sum_i dy_i \), \( d\gamma = \sum_i dy_i \hat x_i \), and with \( d\hat x = dy \cdot \gamma \):
>   \( dx = \frac{1}{N\sqrt{\sigma^2+\varepsilon}}\left(N\,d\hat x - \sum_i d\hat x_i - \hat x \sum_i d\hat x_i \hat x_i\right) \).
> - The two subtracted sums are the gradient flowing through \( \mu \) and through \( \sigma^2 \).

```diagram
{"type":"flow","title":"BatchNorm (training), with shapes","nodes":[
 {"id":"x","label":"x","sub":"(N, D)","kind":"tensor","col":0,"row":0},
 {"id":"s","label":"μ, σ² over the batch","sub":"(D,) each","col":1,"row":0,"hl":true},
 {"id":"r","label":"running stats","sub":"(D,) EMA, momentum 0.1","kind":"store","col":2,"row":0},
 {"id":"h","label":"x̂ = (x − μ)/√(σ² + ε)","sub":"(N, D)","col":1,"row":1},
 {"id":"y","label":"y = γ·x̂ + β","sub":"(N, D)","col":2,"row":1}],
 "edges":[{"from":"x","to":"s"},{"from":"s","to":"r","label":"update","style":"dashed"},{"from":"x","to":"h"},{"from":"s","to":"h"},{"from":"h","to":"y"}],
 "caption":"Statistics are per column (feature), computed across the rows (examples) of the batch."}
```

## Solution

```python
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
```

## Tests

```python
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
```

## Variations & follow-ups the interviewer will ask

- **"Conv layers `(N, C, H, W)`?"** Statistics per channel over \( (N, H, W) \): move channels last, flatten to `(N·H·W, C)`, reuse the same code (below).
- **"Eval-mode backward?"** Statistics are constants then: \( dx = dy \cdot \gamma / \sqrt{\sigma^2_{\text{run}} + \varepsilon} \).
- **"Batch size 1?"** Variance is 0 per feature, \( \hat x = 0 \): the layer outputs \( \beta \). PyTorch raises an error in training mode when there is one value per channel.
- **"Fuse BN into the previous conv at inference?"** \( W' = W \cdot \gamma/\sqrt{\sigma^2+\varepsilon} \) per output channel, \( b' = (b - \mu)\gamma/\sqrt{\sigma^2+\varepsilon} + \beta \).
- **"Why do transformers use LayerNorm instead?"** Batch statistics are noisy with small or variable-length batches and leak information across sequences; see the next drill.

```python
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
```

> [!PITFALL] Common bugs
> - Normalizing over the wrong axis (`axis=1`): that is LayerNorm, and on `(N, C, H, W)` axis 0 alone is also wrong.
> - Using the running statistics during training, or batch statistics during evaluation (forgetting `model.eval()` in PyTorch).
> - Using momentum as the weight of the **old** value (Keras convention, 0.99) with PyTorch's 0.1, or vice versa.
> - Writing the backward as only `dout * gamma * inv_std`: that ignores the paths through μ and σ² and fails the gradient check (it is the eval-mode gradient).

> [!DEEP] Deriving the backward
> Let \( s = 1/\sqrt{\sigma^2 + \varepsilon} \) and \( g_i = d\hat x_i \). Then \( \partial \hat x_i/\partial x_j = s(\delta_{ij} - \tfrac1N) - \tfrac{s}{N}\hat x_i \hat x_j \): the first term is through the centering, the second through the variance (because \( \partial\sigma^2/\partial x_j = \tfrac{2}{N}(x_j - \mu) \) and \( \partial s/\partial \sigma^2 = -\tfrac12 s^3 \)). Summing \( dx_j = \sum_i g_i\,\partial\hat x_i/\partial x_j \) gives the formula. Two sanity checks follow: \( \sum_j dx_j = 0 \) (adding a constant to a feature does nothing) and \( \sum_j dx_j \hat x_j = 0 \) (scaling a feature does nothing). Why BN helps optimization is debated: the original "internal covariate shift" story (Ioffe & Szegedy, 2015) was challenged by Santurkar et al. (2018), who argue it smooths the loss landscape.

> [!REMEMBER]
> - Train: batch stats + running-average update; eval: running stats only.
> - dx = s/N · (N·dx̂ − Σdx̂ − x̂·Σ(dx̂·x̂)), with dx̂ = dy·γ.
> - Conv BN: per channel over (N, H, W).

### Check yourself
- Over which axes does BatchNorm compute statistics for (N, D) and for (N, C, H, W)? :: Axis 0 (per feature) for (N, D); axes (0, 2, 3) (per channel) for (N, C, H, W).
- What does PyTorch's momentum = 0.1 mean for running stats? :: running = 0.9·running + 0.1·batch_stat, with the unbiased variance for running_var.
- Why is dout·γ·inv_std the wrong training-mode gradient? :: It ignores that μ and σ² depend on x; it is only correct in eval mode.
- Name two invariants of the BatchNorm input gradient. :: Each column of dx sums to 0, and Σ dx ⊙ x̂ = 0 per column.

### Flashcards
- BatchNorm forward (train)? :: x̂ = (x − μ_B)/√(σ²_B + ε), y = γx̂ + β; update running stats.
- BatchNorm backward dx? :: (s/N)(N·dx̂ − Σdx̂ − x̂ Σ(dx̂ x̂)), s = 1/√(σ² + ε), dx̂ = dy·γ.
- BatchNorm dγ and dβ? :: dγ = Σ dy·x̂, dβ = Σ dy (over the batch).
- BatchNorm at eval time? :: Uses running mean/var; becomes an affine per-feature map (fusable into the previous layer).
- PyTorch BN momentum convention? :: Weight 0.1 on the new batch statistic.

# Drill: LayerNorm and RMSNorm
<!-- mins: 15 | tags: layernorm, rmsnorm, transformers, backprop -->

> [!TLDR]
> LayerNorm normalizes each **token** (row) over its features, so it behaves identically in training and inference and does not care about batch size. RMSNorm drops the mean subtraction and the bias and divides by the root mean square; it is cheaper and is what most modern LLMs (Llama, Mistral, Qwen) use. Both backward passes are one line once you have \( \hat x \).

## The task

Write forward and backward for:

1. `layernorm(x, gamma, beta, eps)`: `x (..., D)` normalized over the last axis; `gamma`, `beta (D,)`.
2. `rmsnorm(x, g, eps)`: `x (..., D)`, gain `g (D,)`, no bias.

Inputs may have any number of leading axes, e.g. `(B, T, D)`. Gradients for the parameters must sum over all leading axes.

## Think first

$$
\text{LN}: \hat x = \frac{x - \mu}{\sqrt{\sigma^2 + \varepsilon}},\ y = \gamma \odot \hat x + \beta \qquad \text{RMS}: r = \sqrt{\tfrac{1}{D}\textstyle\sum_j x_j^2 + \varepsilon},\ y = g \odot \frac{x}{r}
$$

Here \( \mu, \sigma^2 \) are the mean and variance of one row's D features, and \( r \) is that row's root mean square.

> [!KEY] Hints
> - Same algebra as BatchNorm, transposed: reduce over `axis=-1` with `keepdims=True` instead of over the batch.
> - LayerNorm: \( dx = \frac{s}{D}\left(D\,d\hat x - \sum d\hat x - \hat x \sum d\hat x\,\hat x\right) \) per row.
> - RMSNorm: \( dx = \frac{1}{r}\left(d\hat x - \hat x \cdot \operatorname{mean}(d\hat x \odot \hat x)\right) \) per row. No mean term because there is no centering.

```diagram
{"type":"matrix","title":"Same activations, different normalization axes","items":[
 {"label":"BatchNorm: one column at a time","values":[[1,4,2,0],[3,8,2,1],[5,0,2,3]],"rows":["ex 1","ex 2","ex 3"],"hl":[[0,1],[1,1],[2,1]]},
 {"label":"LayerNorm / RMSNorm: one row at a time","values":[[1,4,2,0],[3,8,2,1],[5,0,2,3]],"rows":["tok 1","tok 2","tok 3"],"hl":[[1,0],[1,1],[1,2],[1,3]]}],
 "caption":"BatchNorm mixes examples (column statistics); LayerNorm and RMSNorm only look inside one token (row statistics)."}
```

## Solution

```python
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
```

## Tests

```python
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
```

## Variations & follow-ups the interviewer will ask

- **"PyTorch version?"** `nn.LayerNorm(D)` for the module, or by hand: `(x - x.mean(-1, keepdim=True)) / torch.sqrt(x.var(-1, keepdim=True, unbiased=False) + eps) * w + b`. Note `unbiased=False`.
- **"Pre-norm vs post-norm?"** Pre-norm `x + f(LN(x))` keeps an identity path through the residual stream and trains stably without warmup tricks; post-norm `LN(x + f(x))` (original Transformer) can reach slightly better quality but is harder to train deep.
- **"Mixed precision?"** Compute the statistics in float32 even when activations are bf16; variance of large-magnitude activations overflows or loses precision in half precision.
- **"QK-norm?"** Applying LayerNorm or RMSNorm to queries and keys per head stabilizes attention logits in large models (e.g. used in some recent LLMs and ViT-22B).

> [!PITFALL] Common bugs
> - `keepdims` missing: `(B, T, D) - (B, T)` raises, or silently mis-broadcasts when T happens to equal D.
> - Summing `dgamma` over only axis 0 for a 3-D input: shape `(T, D)` instead of `(D,)`.
> - `torch.var` defaults to the **unbiased** estimator; LayerNorm uses the biased one.
> - RMSNorm with a mean subtraction "for safety": that is LayerNorm without a bias, not RMSNorm, and pretrained weights will not match.

> [!DEEP] Why RMSNorm is enough
> Zhang & Sennrich (2019) observed that the re-centering in LayerNorm contributes little; the re-scaling invariance is what stabilizes training. Dropping the mean saves one reduction and the bias, about 7–64% of the layer's time in their measurements, and in practice matches LayerNorm quality. Both layers make the output invariant to scaling the input row, so the gradient \( dx \) is orthogonal to \( x \) (for RMSNorm with \( \varepsilon = 0 \), \( \langle dx, x\rangle = 0 \)): normalization layers cannot change a row's scale through their input gradient, which interacts with weight decay to set an effective learning rate (van Laarhoven, 2017).

> [!REMEMBER]
> - LayerNorm and RMSNorm reduce over the last axis with `keepdims=True`; identical in train and eval.
> - RMSNorm: \( y = g \cdot x/\sqrt{\operatorname{mean}(x^2)+\varepsilon} \), no centering, no bias.
> - Parameter gradients sum over every leading axis.

### Check yourself
- Over which axis does LayerNorm normalize a (B, T, D) tensor? :: The last axis D, separately for every (b, t) token.
- What does RMSNorm drop compared to LayerNorm? :: The mean subtraction and the bias β.
- What is the RMSNorm input gradient? :: dx = (dx̂ − x̂ · mean(dx̂ ⊙ x̂)) / r with dx̂ = dy ⊙ g.
- Why does LayerNorm behave the same in training and evaluation? :: Its statistics come from the current token only, not from the batch, so there are no running averages.

### Flashcards
- LayerNorm vs BatchNorm axis? :: LN: per token over features (last axis); BN: per feature over the batch.
- RMSNorm formula? :: y = g ⊙ x / √(mean(x²) + ε).
- RMSNorm backward? :: dx = (dx̂ − x̂ · mean(dx̂ x̂)) / r.
- LayerNorm backward? :: dx = (s/D)(D·dx̂ − Σdx̂ − x̂ Σ dx̂ x̂) per row.
- torch.var pitfall in LayerNorm? :: Default is unbiased; LayerNorm needs unbiased=False.
- Pre-norm residual block? :: x + f(LN(x)): identity path, stable deep training.

# Drill: inverted dropout
<!-- mins: 10 | tags: dropout, regularization, train-eval, numpy -->

> [!TLDR]
> Dropout zeroes each activation with probability p during training. **Inverted** dropout divides the survivors by \( 1 - p \) at training time, so the expected activation is unchanged and inference is the identity. The backward pass multiplies by the same mask.

## The task

Write `dropout_forward(x, p, train, rng)` and `dropout_backward(dout, mask)`:

- `x` any shape; `p` in `[0, 1]` is the **drop** probability (PyTorch convention).
- Training: keep each element independently with probability \( 1 - p \), scale kept ones by \( 1/(1-p) \). Evaluation: identity.
- Handle `p = 0` and `p = 1` without NaNs.

## Think first

$$
y = \frac{m \odot x}{1 - p}, \qquad m_i \sim \text{Bernoulli}(1-p), \qquad \mathbb{E}[y_i] = x_i
$$

Here \( m \) is the 0/1 keep-mask and \( \odot \) is elementwise multiplication.

> [!KEY] Hints
> - Build the mask once: `mask = (rng.random(x.shape) >= p) / (1 - p)`, a float array holding 0 or \( 1/(1-p) \). Store it for backward.
> - Backward is `dout * mask`: the same elements that were dropped get zero gradient.
> - `p = 1` would divide by zero: return zeros directly.

```diagram
{"type":"array","title":"Inverted dropout, p = 0.5","rows":[
 {"label":"x","cells":[1,2,3,4,5,6]},
 {"label":"keep mask","cells":[1,0,1,1,0,0],"bad":[1,4,5]},
 {"label":"y = x·mask/(1−p)","cells":[2,0,6,8,0,0],"ok":[0,2,3]}],
 "caption":"Survivors are doubled so the expected value of each output equals its input; at inference nothing is dropped or scaled."}
```

## Solution

```python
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
```

## Tests

```python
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
```

## Variations & follow-ups the interviewer will ask

- **"Why inverted rather than scaling at test time?"** Inference code stays untouched and identical for models trained with or without dropout; the original paper (Srivastava et al., 2014) scaled weights by \( 1-p \) at test time, which is equivalent in expectation.
- **"Does dropout preserve variance?"** No. \( \operatorname{Var}(y_i) = \frac{p}{1-p}x_i^2 \) extra noise, which is why it interacts badly with BatchNorm placed after it (Li et al., 2019).
- **"Where is dropout in a transformer?"** On attention probabilities, after each sublayer before the residual add, and on embeddings; many modern LLM pre-training runs set it to 0 because they see each token about once.
- **"MC dropout?"** Keep dropout on at inference and average several stochastic passes to estimate uncertainty (Gal & Ghahramani, 2016).
- **"PyTorch?"** `F.dropout(x, p, training=self.training)`; forgetting `model.eval()` leaves it on.

> [!PITFALL] Common bugs
> - Mixing conventions: `p` as **keep** probability (old TensorFlow `keep_prob`) vs **drop** probability (PyTorch).
> - Sampling a fresh mask in the backward pass instead of reusing the forward mask.
> - Scaling at both training and test time, or at neither.
> - Applying dropout at evaluation because the train flag is never switched (in PyTorch, `model.eval()`).

> [!DEEP] What dropout is doing
> Each step trains a random thinned sub-network that shares weights with all others; at test time the full network with scaled weights approximates the geometric mean of that exponential ensemble (exactly so for a single softmax layer). For a linear model with squared loss, dropout is equivalent in expectation to an adaptive L2 penalty scaled by each feature's second moment (Wager et al., 2013). Variants: DropConnect drops weights instead of activations; DropPath (stochastic depth) drops whole residual branches and is standard in vision transformers; attention dropout zeroes individual attention weights after softmax.

> [!REMEMBER]
> - Mask = Bernoulli(1−p) / (1−p) at train time; identity at eval.
> - Backward reuses the exact forward mask.
> - p is the drop probability in PyTorch; check the convention.

### Check yourself
- Why divide by (1 − p) during training? :: So each output's expected value equals its input and inference needs no rescaling.
- What does dropout's backward pass do? :: Multiplies the upstream gradient by the same scaled mask used in the forward pass.
- Does inverted dropout preserve the variance of activations? :: No, it adds variance p/(1−p)·x² per element; only the mean is preserved.
- What happens if you forget model.eval() in PyTorch? :: Dropout keeps dropping at inference, making predictions noisy and worse.

### Flashcards
- Inverted dropout forward? :: y = x · m / (1 − p), m ~ Bernoulli(1 − p); eval: y = x.
- Dropout backward? :: dx = dout · mask (same mask).
- PyTorch dropout p means? :: Probability of dropping (zeroing) an element.
- MC dropout? :: Keep dropout on at test time and average passes to estimate uncertainty.
- DropPath / stochastic depth? :: Randomly skip entire residual branches during training.

# Drill: Adam and AdamW optimizer step
<!-- mins: 15 | tags: adam, adamw, optimizers, weight-decay -->

> [!TLDR]
> Adam keeps exponential moving averages of the gradient (m) and squared gradient (v), corrects their startup bias, and steps by \( \text{lr}\cdot \hat m/(\sqrt{\hat v} + \varepsilon) \). AdamW applies weight decay **directly to the weights**, outside that adaptive scaling, which is what "decoupled" means and why it regularizes properly.

## The task

Write an optimizer that updates a dict of NumPy parameter arrays in place:

- `Adam(params, lr, betas, eps, weight_decay, decoupled)`; `step(grads)` with `grads` matching `params`.
- `decoupled=False`: classic Adam with L2 added to the gradient. `decoupled=True`: AdamW (PyTorch semantics).

## Think first

$$
m_t = \beta_1 m_{t-1} + (1-\beta_1) g_t,\quad v_t = \beta_2 v_{t-1} + (1-\beta_2) g_t^2,\quad \hat m_t = \frac{m_t}{1-\beta_1^t},\quad \hat v_t = \frac{v_t}{1-\beta_2^t}
$$

$$
\theta_t = \theta_{t-1} - \text{lr}\,\lambda\,\theta_{t-1} - \text{lr}\,\frac{\hat m_t}{\sqrt{\hat v_t} + \varepsilon}
$$

Here \( g_t \) is the gradient at step \( t \), \( \beta_1, \beta_2 \) are decay rates (0.9, 0.999), \( \lambda \) is the AdamW weight decay, and \( \varepsilon \) (1e-8) avoids division by zero.

> [!KEY] Hints
> - Increment `t` **before** bias correction, so the first step uses \( 1 - \beta^1 \), not \( 1 - \beta^0 = 0 \).
> - With a constant gradient, \( \hat m = g \) and \( \hat v = g^2 \) exactly, so every step moves each weight by about `lr`: a perfect hand test.
> - L2-in-the-gradient gets divided by \( \sqrt{\hat v} \), so heavily-updated weights are barely decayed. AdamW subtracts \( \text{lr}\cdot\lambda\cdot\theta \) separately.

```diagram
{"type":"flow","title":"One AdamW step for one tensor","nodes":[
 {"id":"g","label":"g","sub":"same shape as θ","kind":"tensor","col":0,"row":0},
 {"id":"m","label":"m ← β₁m + (1−β₁)g","sub":"momentum","col":1,"row":0},
 {"id":"v","label":"v ← β₂v + (1−β₂)g²","sub":"per-weight scale","col":1,"row":1},
 {"id":"bc","label":"m̂ = m/(1−β₁ᵗ), v̂ = v/(1−β₂ᵗ)","sub":"bias correction","col":2,"row":0.5},
 {"id":"wd","label":"θ ← θ(1 − lr·λ)","sub":"decoupled decay","col":0,"row":1.5,"hl":true},
 {"id":"up","label":"θ ← θ − lr·m̂/(√v̂ + ε)","col":2,"row":1.5}],
 "edges":[{"from":"g","to":"m"},{"from":"g","to":"v"},{"from":"m","to":"bc"},{"from":"v","to":"bc"},{"from":"bc","to":"up"},{"from":"wd","to":"up","style":"dashed"}],
 "caption":"Weight decay never passes through √v̂: that is the whole difference between Adam+L2 and AdamW."}
```

## Solution

```python
import numpy as np

class Adam:
    """Adam / AdamW over a dict of float arrays, updated in place (PyTorch semantics)."""
    def __init__(self, params, lr=1e-3, betas=(0.9, 0.999), eps=1e-8, weight_decay=0.0, decoupled=True):
        self.params, self.lr, self.eps = params, lr, eps
        self.b1, self.b2 = betas
        self.wd, self.decoupled = weight_decay, decoupled
        self.m = {k: np.zeros_like(v) for k, v in params.items()}   # first moment, same shapes
        self.v = {k: np.zeros_like(v) for k, v in params.items()}   # second moment
        self.t = 0

    def step(self, grads):
        self.t += 1                                                 # before bias correction
        bc1, bc2 = 1 - self.b1 ** self.t, 1 - self.b2 ** self.t
        for k, p in self.params.items():
            g = grads[k]
            if self.wd and not self.decoupled:
                g = g + self.wd * p                                 # classic L2: goes through the scaling
            self.m[k] = self.b1 * self.m[k] + (1 - self.b1) * g
            self.v[k] = self.b2 * self.v[k] + (1 - self.b2) * g * g
            m_hat, v_hat = self.m[k] / bc1, self.v[k] / bc2
            if self.wd and self.decoupled:
                p *= 1 - self.lr * self.wd                          # AdamW: decay the weight directly
            p -= self.lr * m_hat / (np.sqrt(v_hat) + self.eps)      # in place: caller's arrays change
```

## Tests

```python
# 1. Constant gradient: each step moves by lr (m_hat = g, v_hat = g^2 exactly).
p = {"w": np.array([1.0, -2.0])}
opt = Adam(p, lr=0.1)
for _ in range(2):
    opt.step({"w": np.array([0.5, -3.0])})
np.testing.assert_allclose(p["w"], [0.8, -1.8], atol=1e-7)

# 2. AdamW vs Adam + L2 on the first step (lr = 0.1, decay 0.1, w = 1, g = 0.5).
pw = {"w": np.array([1.0])}
Adam(pw, lr=0.1, weight_decay=0.1, decoupled=True).step({"w": np.array([0.5])})
pl = {"w": np.array([1.0])}
Adam(pl, lr=0.1, weight_decay=0.1, decoupled=False).step({"w": np.array([0.5])})
np.testing.assert_allclose(pw["w"], [0.89], atol=1e-7)     # 1*(1 - 0.01) - 0.1
np.testing.assert_allclose(pl["w"], [0.90], atol=1e-7)     # the L2 term was normalized away

# 3. Invariance to gradient scale (up to eps): x1000 gradients give the same trajectory.
def run(scale):
    q = {"x": np.array([3.0, -1.0])}
    o = Adam(q, lr=0.05)
    for _ in range(100):
        o.step({"x": scale * 2 * (q["x"] - np.array([1.0, 2.0]))})
    return q["x"]
np.testing.assert_allclose(run(1.0), run(1000.0), atol=1e-6)

# 4. Converges on an ill-conditioned quadratic f = 0.5 * sum(a * (x - c)^2).
a, c = np.array([1.0, 100.0]), np.array([1.0, -2.0])
q = {"x": np.array([5.0, 5.0])}
opt = Adam(q, lr=0.02)
for _ in range(3000):
    opt.step({"x": a * (q["x"] - c)})
assert np.max(np.abs(q["x"] - c)) < 1e-2, q["x"]
print("Adam/AdamW: hand values, decoupling, scale invariance, convergence ok", q["x"].round(4))
```

## Variations & follow-ups the interviewer will ask

- **"Memory cost?"** Two extra tensors per parameter (m and v): with fp32 states that is 8 bytes per parameter, plus fp32 master weights in mixed precision. This is why ZeRO / FSDP shard optimizer state.
- **"Which parameters get weight decay?"** Usually matrices only; biases, LayerNorm/RMSNorm gains and often embeddings are excluded via parameter groups.
- **"Gradient clipping?"** Clip the **global** norm across all parameters before `step`: `g *= min(1, max_norm / total_norm)`.
- **"Learning-rate schedule?"** Linear warmup then cosine or linear decay; warmup matters for Adam partly because early \( v \) estimates are noisy (Liu et al., 2020, RAdam).
- **"SGD with momentum?"** `buf = mu * buf + g; p -= lr * buf` (PyTorch form). Adam's per-weight scaling is what SGD lacks.

```diagram
{"type":"plot","title":"First-moment bias correction 1/(1 − 0.9ᵗ)","x":[1,40],"y":[0,11],"xlabel":"step t","series":[{"label":"β₁ = 0.9","fn":"1/(1-pow(0.9,x))"}],"marks":[{"y":1}],
 "caption":"At t = 1, m = 0.1·g, so it must be multiplied by 10; the correction fades after a few dozen steps (hundreds to thousands for β₂ = 0.999)."}
```

> [!PITFALL] Common bugs
> - `t` starting at 0 in the bias correction: division by zero on the first step.
> - `eps` inside the square root (`sqrt(v_hat + eps)`): a different variant with small numeric differences, enough to break a "match PyTorch" test.
> - Rebinding `p = p - ...` inside the loop: the caller's parameters never change.
> - Adding weight decay to the gradient and calling it AdamW.
> - Reusing one `m`/`v` buffer for all parameters (shape errors, or silent mixing if shapes agree).

> [!DEEP] Why decoupling matters, and what Adam's update really is
> With L2 inside the gradient, the decay term \( \lambda\theta \) is divided by \( \sqrt{\hat v} \): weights with large historical gradients are decayed less, so L2 and "weight decay" stop being equivalent under adaptive methods (Loshchilov & Hutter, 2019). AdamW restores a uniform shrink \( \theta \leftarrow (1-\text{lr}\,\lambda)\theta \). Adam's step is roughly \( \text{lr}\cdot\operatorname{sign}(g) \) when gradients are consistent and shrinks when they flip sign (m averages out while v does not), which makes it a sign-like method with automatic per-coordinate damping; Lion (Chen et al., 2023) makes this explicit with a pure sign update. The effective step bound \( |\Delta\theta| \lesssim \text{lr} \) is why Adam's learning rate has natural units of "how far a weight may move per step".

> [!REMEMBER]
> - m, v EMAs; bias-correct with \( 1-\beta^t \) after incrementing t; step lr·m̂/(√v̂ + ε).
> - AdamW: θ ← θ(1 − lr·λ) separately from the adaptive step.
> - Constant gradient ⇒ each step moves exactly about lr: the go-to hand test.

### Check yourself
- Why does Adam need bias correction? :: m and v start at 0, so early averages are biased toward 0; dividing by 1 − βᵗ removes that bias.
- What is the difference between Adam with L2 and AdamW? :: Adam+L2 adds λθ to the gradient, which then gets divided by √v̂; AdamW shrinks θ by lr·λ·θ directly.
- With a constant gradient g, how far does Adam move a weight per step? :: About lr (since m̂ = g and v̂ = g²), independent of the gradient's magnitude.
- How much optimizer memory does Adam add per parameter? :: Two moment tensors, 8 bytes per parameter in fp32.

### Flashcards
- Adam update? :: θ −= lr · m̂ / (√v̂ + ε), m̂ = m/(1−β₁ᵗ), v̂ = v/(1−β₂ᵗ).
- AdamW weight decay? :: θ ← θ(1 − lr·λ) applied outside the adaptive scaling.
- Default Adam hyperparameters? :: lr 1e-3, β₁ 0.9, β₂ 0.999, ε 1e-8.
- Adam invariance? :: Update is (almost) invariant to rescaling the gradient by a constant.
- Parameters usually excluded from weight decay? :: Biases and normalization gains (often embeddings too).
- Global gradient-norm clipping? :: Scale all grads by min(1, max_norm / ‖g‖_total) before the optimizer step.
