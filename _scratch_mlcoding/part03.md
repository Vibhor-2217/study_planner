# Drill: a gradient-checking utility
<!-- mins: 14 | tags: gradient-check, finite-differences, backprop, testing -->

> [!TLDR]
> A gradient check compares your analytic backward pass with central finite differences \( (f(x+\varepsilon) - f(x-\varepsilon))/2\varepsilon \), one coordinate at a time, in float64. With \( \varepsilon \approx 10^{-5} \) a correct gradient gives relative error around \( 10^{-8} \) or smaller; a bug gives \( 10^{-2} \) or worse. Every later backward-pass drill is tested with this tool.

## The task

Write three functions:

1. `numerical_grad(f, x, eps)`: gradient of a scalar function `f()` that reads array `x`, by central differences. Same shape as `x`.
2. `rel_error(a, b)`: maximum elementwise relative error, safe when both are 0.
3. `check_backward(forward, backward, x)`: checks a layer whose output is a tensor, not a scalar.

## Think first

$$
\frac{\partial f}{\partial x_i} \approx \frac{f(x + \varepsilon e_i) - f(x - \varepsilon e_i)}{2\varepsilon}, \qquad \text{rel}(a, b) = \frac{|a - b|}{\max(|a| + |b|,\ 10^{-8})}
$$

Here \( e_i \) is the unit vector for coordinate \( i \) and \( \varepsilon \) the step. The central difference has error \( O(\varepsilon^2) \); the one-sided version has \( O(\varepsilon) \).

> [!KEY] Hints
> - Perturb **in place** and **restore** the old value before the next coordinate: then `f` can be any closure over model parameters.
> - For a layer with tensor output `y = forward(x)`, check the scalar surrogate \( L = \sum y \odot dy \) for a random `dy`. Its gradient is exactly what `backward(x, dy)` must return.
> - Use float64. In float32 the subtraction \( f_+ - f_- \) loses most significant digits.

```diagram
{"type":"flow","title":"Checking one coordinate","nodes":[
 {"id":"x","label":"x","sub":"any shape, float64","kind":"tensor","col":0,"row":0.5},
 {"id":"p","label":"x[i] += ε → f₊","col":1,"row":0},
 {"id":"m","label":"x[i] −= ε → f₋","col":1,"row":1},
 {"id":"n","label":"num[i] = (f₊ − f₋)/2ε","sub":"then restore x[i]","col":2,"row":0.5},
 {"id":"a","label":"analytic grad[i]","sub":"from backward()","col":2,"row":1.5},
 {"id":"r","label":"rel error","sub":"< 1e-7 ok, > 1e-3 bug","col":1,"row":2,"hl":true}],
 "edges":[{"from":"x","to":"p"},{"from":"x","to":"m"},{"from":"p","to":"n"},{"from":"m","to":"n"},{"from":"n","to":"r"},{"from":"a","to":"r"}],
 "caption":"Two forward passes per coordinate: cheap for tiny test shapes, far too slow for real training."}
```

## Solution

```python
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
```

## Tests

```python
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
```

## Variations & follow-ups the interviewer will ask

- **"The parameter has 10 million entries."** Check a random sample of coordinates (below), on a tiny batch, with regularization and dropout off.
- **"Which ε?"** About \( 10^{-5} \)–\( 10^{-6} \) in float64 for central differences (see DEEP for why).
- **"What thresholds?"** Rough guide in float64: below \( 10^{-7} \) correct; \( 10^{-7} \) to \( 10^{-4} \) suspicious unless kinks are nearby; above \( 10^{-3} \) almost surely a bug. Deeper networks accumulate somewhat larger errors.
- **"Randomness in the forward pass?"** Fix the dropout mask (or seed) so \( f_+ \) and \( f_- \) see the same mask.
- **"In PyTorch?"** `torch.autograd.gradcheck(fn, inputs)` with `dtype=torch.float64` inputs does exactly this for custom autograd functions.

```python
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
```

> [!PITFALL] Common bugs
> - Not restoring `x[idx]`: every later coordinate is measured at a wrong point.
> - `x = x + eps` inside the loop: rebinds the name, `f` never sees the change, the numerical gradient is all zeros.
> - Integer arrays: `x[idx] += 1e-5` truncates to no change. Cast to float64.
> - Checking with dropout active or with a fresh random mask per call: \( f_+ \) and \( f_- \) are different functions.
> - Concluding "my gradient is wrong" when the error comes from a kink (ReLU, max, abs) within ε of the evaluation point.

> [!DEEP] Choosing ε: truncation vs round-off
> Taylor expansion gives truncation error \( \frac{\varepsilon^2}{6}|f'''| \) for the central difference and \( \frac{\varepsilon}{2}|f''| \) for the forward difference. Round-off contributes about \( u|f|/\varepsilon \), where \( u \approx 1.1\times10^{-16} \) is float64 unit round-off. Minimizing the sum gives \( \varepsilon^\star \sim u^{1/3} \approx 5\times10^{-6} \) for central differences (error \( \sim u^{2/3} \approx 10^{-11} \)) and \( \varepsilon^\star \sim u^{1/2} \approx 10^{-8} \) for forward differences (error \( \sim 10^{-8} \)). In float32 (\( u \approx 6\times10^{-8} \)) the best achievable central-difference error is only about \( 10^{-5} \), which is why gradient checks must run in float64. The complex-step method \( f'(x) \approx \operatorname{Im} f(x + ih)/h \) has no subtraction at all and is exact to machine precision for analytic functions.

```diagram
{"type":"plot","title":"Total error vs step size (log10 scale, model)","x":[-12,0],"y":[-12,1],"xlabel":"log10 ε","ylabel":"log10 error","series":[
 {"label":"central difference","fn":"log(pow(10,2*x) + pow(10,-16-x))/log(10)"},
 {"label":"forward difference","fn":"log(pow(10,x) + pow(10,-16-x))/log(10)","style":"dashed"}],
 "marks":[{"x":-5.3,"label":"central optimum"},{"x":-8,"label":"forward optimum"}],
 "caption":"Too large ε: truncation error. Too small ε: round-off. Central differences win by about three orders of magnitude."}
```

> [!REMEMBER]
> - Central differences, float64, ε ≈ 1e-5, perturb in place and restore.
> - Relative error with a floor; < 1e-7 good, > 1e-3 bug.
> - Tensor outputs: check \( \sum y \odot dy \) with a random dy.

### Check yourself
- Why central rather than forward differences? :: Central has O(ε²) truncation error vs O(ε), so it is about 1000× more accurate at the best ε.
- How do you gradient-check a layer whose output is a tensor? :: Pick a random dy and check the scalar sum(forward(x) * dy) against backward(x, dy).
- Why must gradient checks run in float64? :: In float32 round-off in f₊ − f₋ limits accuracy to about 1e-5, hiding real bugs.
- Why can a correct ReLU backward fail a gradient check? :: If an input is within ε of 0 the finite difference straddles the kink.

### Flashcards
- Central difference formula? :: (f(x + εeᵢ) − f(x − εeᵢ)) / 2ε.
- Relative error for grad checks? :: |a − b| / max(|a| + |b|, 1e-8), take the max over entries.
- Grad check: good vs bad thresholds (float64)? :: < 1e-7 good; > 1e-3 almost surely a bug.
- Best ε for central differences in float64? :: About 1e-5 to 1e-6 (cube root of machine epsilon).
- PyTorch's gradient checker? :: torch.autograd.gradcheck with float64 inputs.

# Drill: a 2-layer MLP forward and backward in pure NumPy
<!-- mins: 20 | tags: mlp, backprop, numpy, gradient-check -->

> [!TLDR]
> Implement Linear → ReLU → Linear → softmax cross-entropy by hand: the forward pass caches intermediate values, the backward pass walks the same lines in reverse, one gradient per forward line. Verify every parameter gradient with a numerical check, then train it on a spiral dataset a linear model cannot fit.

## The task

Write `mlp_loss(params, X, y, reg)` returning `(loss, grads)`:

- `X (N, D)`, `y (N,)` integer labels in `[0, C)`; params `W1 (D, H)`, `b1 (H,)`, `W2 (H, C)`, `b2 (C,)`.
- Loss: mean softmax cross-entropy plus \( \frac{\text{reg}}{2}(\lVert W_1\rVert^2 + \lVert W_2\rVert^2) \).
- `grads` has the same keys and shapes as `params`. Then train with gradient descent.

## Think first

$$
h = XW_1 + b_1,\quad a = \max(h, 0),\quad Z = aW_2 + b_2,\quad L = \operatorname{CE}(Z, y) + \tfrac{\text{reg}}{2}\textstyle\sum \lVert W\rVert^2
$$

Here \( h \) is the hidden pre-activation `(N, H)`, \( a \) the ReLU output, \( Z \) the logits `(N, C)`.

> [!KEY] Hints
> - Linear layer \( Y = XW + b \): \( dW = X^\top dY \), \( db = \sum_{\text{rows}} dY \), \( dX = dY\,W^\top \). Check by shapes: `dW` must be `(D, H)`, and `X.T @ dY` is the only product that gives it.
> - ReLU backward: multiply by the mask \( [h > 0] \) from the **forward** pass.
> - Start backward with \( dZ = (\operatorname{softmax}(Z) - \text{onehot}(y))/N \).

```diagram
{"type":"flow","title":"Forward pass with shapes","nodes":[
 {"id":"x","label":"X","sub":"(N, D)","kind":"tensor","col":0,"row":0},
 {"id":"h","label":"h = XW₁ + b₁","sub":"(N, H)","col":1,"row":0},
 {"id":"a","label":"a = ReLU(h)","sub":"(N, H)","col":2,"row":0},
 {"id":"z","label":"Z = aW₂ + b₂","sub":"(N, C)","col":2,"row":1},
 {"id":"l","label":"L = CE(Z, y) + reg","sub":"scalar","col":1,"row":1,"hl":true}],
 "edges":[{"from":"x","to":"h"},{"from":"h","to":"a"},{"from":"a","to":"z"},{"from":"z","to":"l"}],
 "caption":"Cache h (for the ReLU mask) and a (for dW₂); the backward pass needs both."}
```

```diagram
{"type":"stack","title":"Backward pass, top to bottom","layers":[
 {"label":"L = CE(Z, y)","sub":"scalar","hl":true},
 {"label":"Z = aW₂ + b₂","sub":"(N, C)"},
 {"label":"a = ReLU(h)","sub":"(N, H)"},
 {"label":"h = XW₁ + b₁","sub":"(N, H)"},
 {"label":"X","sub":"(N, D)"}],
 "steps":[
  {"layers":[{"label":"L = CE(Z, y)","sub":"scalar","hl":true},{"label":"Z = aW₂ + b₂","sub":"(N, C)"},{"label":"a = ReLU(h)","sub":"(N, H)"},{"label":"h = XW₁ + b₁","sub":"(N, H)"},{"label":"X","sub":"(N, D)"}],"note":"dZ = (softmax(Z) − onehot(y)) / N, shape (N, C)."},
  {"layers":[{"label":"L = CE(Z, y)","sub":"scalar"},{"label":"Z = aW₂ + b₂","sub":"(N, C)","hl":true},{"label":"a = ReLU(h)","sub":"(N, H)"},{"label":"h = XW₁ + b₁","sub":"(N, H)"},{"label":"X","sub":"(N, D)"}],"note":"dW₂ = aᵀdZ + reg·W₂ (H, C); db₂ = dZ.sum(0) (C,); da = dZ W₂ᵀ (N, H)."},
  {"layers":[{"label":"L = CE(Z, y)","sub":"scalar"},{"label":"Z = aW₂ + b₂","sub":"(N, C)"},{"label":"a = ReLU(h)","sub":"(N, H)","hl":true},{"label":"h = XW₁ + b₁","sub":"(N, H)"},{"label":"X","sub":"(N, D)"}],"note":"dh = da ⊙ [h > 0] (N, H): gradient flows only through units that were active."},
  {"layers":[{"label":"L = CE(Z, y)","sub":"scalar"},{"label":"Z = aW₂ + b₂","sub":"(N, C)"},{"label":"a = ReLU(h)","sub":"(N, H)"},{"label":"h = XW₁ + b₁","sub":"(N, H)","hl":true},{"label":"X","sub":"(N, D)"}],"note":"dW₁ = Xᵀdh + reg·W₁ (D, H); db₁ = dh.sum(0) (H,)."},
  {"layers":[{"label":"L = CE(Z, y)","sub":"scalar"},{"label":"Z = aW₂ + b₂","sub":"(N, C)"},{"label":"a = ReLU(h)","sub":"(N, H)"},{"label":"h = XW₁ + b₁","sub":"(N, H)"},{"label":"X","sub":"(N, D)","hl":true}],"note":"dX = dh W₁ᵀ (N, D): only needed when another layer sits below."}],
 "caption":"Each backward line mirrors one forward line; shapes tell you where the transpose goes."}
```

## Solution

```python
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
```

## Tests

```python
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
```

## Variations & follow-ups the interviewer will ask

- **"Make it L layers."** Store layers in a list; forward caches `(input, pre-activation)` per layer; backward loops in reverse, passing `dX` down.
- **"Add mini-batches and momentum or Adam."** Same gradients on a batch; see the Adam drill.
- **"Use tanh / GELU."** Replace the mask by the local derivative: tanh → \( 1 - a^2 \).
- **"Why He initialization?"** ReLU zeroes half the inputs, so variance \( 2/D \) keeps activation variance roughly constant across layers (He et al., 2015).
- **"Write it in PyTorch."** `nn.Sequential(nn.Linear(D, H), nn.ReLU(), nn.Linear(H, C))` + `F.cross_entropy`; `weight_decay` replaces the reg term (note `nn.Linear` stores `W` as `(out, in)`).

> [!PITFALL] Common bugs
> - `dW1 = dh @ X` or `X @ dh`: shape errors at best, silent nonsense for square shapes. Derive the order from shapes.
> - Using `a > 0` vs `h > 0` for the mask: equivalent for ReLU, but for leaky ReLU or GELU only the pre-activation is correct.
> - Forgetting the `/ N` on `dZ` while the loss is a mean: gradients N times too large.
> - Regularizing biases, or adding `reg * W` to the gradient but `reg * W²` (no ½) to the loss: grad check catches the factor 2.
> - Initializing all weights to zero: every hidden unit stays identical (symmetry is never broken).

> [!DEEP] Why backprop costs about two forward passes
> Each linear layer's forward is one matmul \( XW \); its backward needs two: \( X^\top dY \) for the weights and \( dY W^\top \) for the input. Hence the standard estimate that training costs about 3× the forward FLOPs, \( \approx 6 \times \text{params} \times \text{tokens} \) for transformers (Kaplan et al., 2020). Memory is the other cost: the forward activations (`X`, `h`, `a` here) must be kept until backward, which is why activation checkpointing (recompute instead of store) trades about 33% more compute for much less memory in large models.

> [!REMEMBER]
> - Linear backward: dW = Xᵀ dY, db = Σ dY, dX = dY Wᵀ.
> - ReLU backward multiplies by the forward mask [h > 0].
> - Grad-check every parameter on a tiny batch with non-zero biases, then train.

### Check yourself
- For Y = XW + b with X (N, D) and W (D, H), what are dW, db and dX? :: dW = XᵀdY (D, H), db = dY.sum(0) (H,), dX = dY Wᵀ (N, D).
- What is the ReLU backward rule? :: dh = da ⊙ [h > 0], using the pre-activation from the forward pass.
- What should the initial loss be for C classes with small weights, and why check it? :: About ln C; a very different value reveals a loss or init bug before training.
- Why not initialize weights to zero? :: All hidden units compute the same function and get the same gradient, so they never differentiate.

### Flashcards
- Linear layer backward? :: dW = Xᵀ dY, db = sum over rows of dY, dX = dY Wᵀ.
- ReLU backward? :: Multiply upstream gradient by the mask [h > 0] from the forward pass.
- Expected initial softmax CE with C classes? :: ln C (≈ 1.0986 for C = 3).
- He initialization? :: W ~ N(0, 2/fan_in) for ReLU layers.
- Training FLOPs rule of thumb? :: ≈ 3× forward; ≈ 6 · params · tokens for transformers.

# Drill: conv2d, naive loops and im2col
<!-- mins: 20 | tags: convolution, im2col, cnn, numpy -->

> [!TLDR]
> A 2-D convolution slides F filters of shape `(C, KH, KW)` over the input. Write the naive 4-loop version first, then **im2col**: unfold every receptive field into a column so the whole convolution becomes one matrix multiply. Output size is \( \lfloor (H + 2P - K)/S \rfloor + 1 \).

## The task

Write `conv2d_naive(x, w, b, stride, pad)` and `conv2d_im2col(x, w, b, stride, pad)`:

- `x (N, C, H, W)`, `w (F, C, KH, KW)`, `b (F,)`; zero padding `pad` on each side; integer `stride`.
- Return `(N, F, Ho, Wo)`. Like PyTorch, this is cross-correlation (no kernel flip).
- Follow-up: the backward pass (`dx`, `dw`, `db`).

## Think first

$$
y_{n,f,i,j} = b_f + \sum_{c}\sum_{u=0}^{K_H-1}\sum_{v=0}^{K_W-1} w_{f,c,u,v}\; x^{\text{pad}}_{n,\,c,\,iS+u,\,jS+v}, \qquad H_o = \left\lfloor \frac{H + 2P - K_H}{S} \right\rfloor + 1
$$

Here \( S \) is the stride, \( P \) the padding and \( x^{\text{pad}} \) the zero-padded input.

> [!KEY] Hints
> - im2col: for each kernel offset \( (u, v) \), the strided slice `xp[:, :, u : u + S*Ho : S, v : v + S*Wo : S]` has shape `(N, C, Ho, Wo)`: it is that offset's input value for every output position. Only \( K_H K_W \) loop iterations.
> - Stack them into `(N, C, KH, KW, Ho, Wo)`, reshape to `(N, C·KH·KW, Ho·Wo)`; the weights reshape to `(F, C·KH·KW)`; one matmul gives `(N, F, Ho·Wo)`.
> - Test im2col against the naive loops on random inputs with stride 2 and padding 1.

```diagram
{"type":"matrix","title":"im2col on a 3×3 input with a 2×2 kernel","items":[
 {"label":"w (1×4)","values":[[1,0,0,-1]]},
 {"label":"cols (4×4): one column per output","values":[[1,2,4,5],[2,3,5,6],[4,5,7,8],[5,6,8,9]],"hl":[[0,0],[1,0],[2,0],[3,0]]},
 {"label":"out (1×4)","values":[[-4,-4,-4,-4]],"hl":[[0,0]]}],"ops":["×","="],
 "caption":"Input [[1,2,3],[4,5,6],[7,8,9]]: column 0 is the top-left patch (1,2,4,5); w·patch = 1 − 5 = −4. Reshape out to (2, 2)."}
```

## Solution

```python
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
```

## Tests

```python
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
```

## Variations & follow-ups the interviewer will ask

- **"Backward pass?"** With `cols` cached: \( dw = \sum_n dY_n\, \text{cols}_n^\top \), \( db = \sum dY \), \( d\text{cols} = W^\top dY \), then **col2im** scatter-adds `dcols` back to the padded input. Overlapping windows must **add**, not overwrite.
- **"Memory cost of im2col?"** `cols` is \( K_H K_W \) times larger than the input (9× for 3×3), the price of turning convolution into GEMM.
- **"Faster alternatives?"** Winograd (fewer multiplies for 3×3), FFT (large kernels), and implicit GEMM in cuDNN, which never materializes `cols`.
- **"Dilation / groups?"** Dilation d: effective kernel size \( d(K-1) + 1 \) and slice offsets `u*d`. Groups: split channels into g independent convolutions; depthwise is `groups = C`.
- **"Without the offset loop?"** `np.lib.stride_tricks.sliding_window_view` builds the windows as a strided view.

```python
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
```

> [!PITFALL] Common bugs
> - Off-by-one output size: forgetting the `+ 1` or the `2P`. With H = 7, K = 3, S = 2, P = 1 the answer is 4.
> - Slicing `xp[..., u:u + Ho]` with the stride missing: correct only for stride 1.
> - Reshaping `cols` with the wrong axis order: the flattened order of `(C, KH, KW)` must match `w.reshape(F, -1)`.
> - `col2im` with `=` instead of `+=`: overlapping windows lose gradient.
> - Flipping the kernel: deep-learning "convolution" is cross-correlation; a flipped kernel fails the comparison with PyTorch.

> [!DEEP] Cost model and why GEMM wins
> A conv layer costs \( N \cdot F \cdot H_o W_o \cdot C K_H K_W \) multiply-adds, exactly the GEMM \( (F \times K)(K \times L) \) per image. Turning it into one large GEMM lets BLAS or cuBLAS run near peak (tiled, cache-blocked, tensor cores), which beats any direct loop even after paying the \( K_H K_W \times \) memory blow-up; this was the cuDNN design insight (Chetlur et al., 2014). Modern GPU libraries do "implicit GEMM": they compute the im2col indices on the fly inside the matmul kernel, so the blow-up never hits memory. The backward pass is itself convolutions: \( dx \) is a transposed convolution of \( dY \) with \( W \), and \( dw \) is a correlation of \( x \) with \( dY \).

> [!REMEMBER]
> - Output size \( \lfloor (H + 2P - K)/S \rfloor + 1 \).
> - im2col: loop over kernel offsets with strided slices, reshape to `(N, C·KH·KW, Ho·Wo)`, one matmul.
> - Backward: dw = dY·colsᵀ, dcols = Wᵀ·dY, col2im with `+=`.

### Check yourself
- What is the output height for H = 32, K = 5, stride 1, padding 2? :: (32 + 4 − 5)/1 + 1 = 32 ("same" padding).
- What are the shapes in the im2col matmul? :: Weights (F, C·KH·KW) times cols (N, C·KH·KW, Ho·Wo) gives (N, F, Ho·Wo).
- Why must col2im use += ? :: Overlapping receptive fields send gradient to the same input pixel; their contributions add.
- What is the memory cost of explicit im2col? :: About KH·KW times the input size (9× for 3×3 kernels).

### Flashcards
- Conv output size? :: ⌊(H + 2P − K)/S⌋ + 1.
- im2col idea? :: Unfold every receptive field into a column so convolution becomes one GEMM.
- Conv backward? :: db = ΣdY; dw = dY · colsᵀ; dx = col2im(Wᵀ · dY).
- Deep-learning convolution vs math convolution? :: DL uses cross-correlation (no kernel flip).
- Conv layer MACs? :: N · F · Ho · Wo · C · KH · KW.
- Implicit GEMM? :: Computing im2col indices inside the matmul kernel so the unfolded matrix is never stored.

# Drill: max-pool forward and backward
<!-- mins: 14 | tags: max-pool, cnn, backprop, numpy -->

> [!TLDR]
> Max-pooling keeps the largest value in each window; its backward pass routes each upstream gradient to the **single** input position that won, and zeros elsewhere. Store the argmax in the forward pass, and use a scatter-**add**, because overlapping windows can pick the same input.

## The task

Write `maxpool_forward(x, k, stride)` and `maxpool_backward(dout, cache)`:

- `x (N, C, H, W)`, square window `k`, stride `s`, no padding. Output `(N, C, Ho, Wo)` with \( H_o = \lfloor (H - k)/s \rfloor + 1 \).
- Backward returns `dx (N, C, H, W)`. Ties go to the first maximum (as in PyTorch).

## Think first

> [!KEY] Hints
> - Gather windows like im2col: loop over the \( k^2 \) offsets, stack into `(N, C, Ho, Wo, k·k)`, take `argmax` on the last axis.
> - Convert the flat argmax to input coordinates: `du, dv = divmod(arg, k)`, row `= i·s + du`, col `= j·s + dv`.
> - Backward: `np.add.at(dx, (n, c, rows, cols), dout)`. Plain fancy assignment would drop duplicates when windows overlap (s < k).

```diagram
{"type":"matrix","title":"2×2 max-pool, stride 2: forward then backward","items":[
 {"label":"x (4×4)","values":[[1,3,2,1],[4,6,5,0],[3,1,1,2],[0,2,7,4]],"hl":[[1,1]]},
 {"label":"out (2×2)","values":[[6,null],[null,null]],"hl":[[0,0]]}],"ops":["→"],
 "steps":[
  {"items":[{"label":"x (4×4)","values":[[1,3,2,1],[4,6,5,0],[3,1,1,2],[0,2,7,4]],"hl":[[1,1]]},{"label":"out (2×2)","values":[[6,null],[null,null]],"hl":[[0,0]]}],"note":"Top-left window {1,3,4,6}: max 6 at (1,1). Cache that position."},
  {"items":[{"label":"x (4×4)","values":[[1,3,2,1],[4,6,5,0],[3,1,1,2],[0,2,7,4]],"hl":[[1,1],[1,2]]},{"label":"out (2×2)","values":[[6,5],[null,null]],"hl":[[0,1]]}],"note":"Top-right window {2,1,5,0}: max 5 at (1,2)."},
  {"items":[{"label":"x (4×4)","values":[[1,3,2,1],[4,6,5,0],[3,1,1,2],[0,2,7,4]],"hl":[[1,1],[1,2],[2,0]]},{"label":"out (2×2)","values":[[6,5],[3,null]],"hl":[[1,0]]}],"note":"Bottom-left window {3,1,0,2}: max 3 at (2,0)."},
  {"items":[{"label":"x (4×4)","values":[[1,3,2,1],[4,6,5,0],[3,1,1,2],[0,2,7,4]],"hl":[[1,1],[1,2],[2,0],[3,2]]},{"label":"out (2×2)","values":[[6,5],[3,7]],"hl":[[1,1]]}],"note":"Bottom-right window {1,2,7,4}: max 7 at (3,2). Forward done."},
  {"items":[{"label":"dout (2×2)","values":[[1,2],[3,4]]},{"label":"dx (4×4)","values":[[0,0,0,0],[0,1,2,0],[3,0,0,0],[0,0,4,0]],"hl":[[1,1],[1,2],[2,0],[3,2]]}],"note":"Backward: each upstream gradient lands on its window's argmax; the other 12 entries get 0."}],
 "caption":"Max-pool has no parameters; its backward is pure routing."}
```

## Solution

```python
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
```

## Tests

```python
x = np.array([[1, 3, 2, 1], [4, 6, 5, 0], [3, 1, 1, 2], [0, 2, 7, 4]], float).reshape(1, 1, 4, 4)
out, cache = maxpool_forward(x, 2, 2)
assert out[0, 0].tolist() == [[6, 5], [3, 7]]
dx = maxpool_backward(np.array([[1.0, 2.0], [3.0, 4.0]]).reshape(1, 1, 2, 2), cache)
assert dx[0, 0].tolist() == [[0, 0, 0, 0], [0, 1, 2, 0], [3, 0, 0, 0], [0, 0, 4, 0]]

def maxpool_loop(x, k, s):
    """Slow reference for the forward pass."""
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
```

## Variations & follow-ups the interviewer will ask

- **"Non-overlapping and divisible?"** Pure reshape: `x.reshape(N, C, H//k, k, W//k, k).max(axis=(3, 5))`. Backward via a mask `x == out` upsampled, but then ties receive gradient twice (see pitfall).
- **"Average pooling backward?"** Every input in the window gets `dout / k²` (scatter-add again if windows overlap).
- **"Global average pooling?"** `x.mean(axis=(2, 3))`; backward broadcasts `dout / (H·W)`.
- **"Padding?"** Pad with \( -\infty \), not 0, so padding never wins the max.
- **"Why do modern CNNs use fewer pooling layers?"** Strided convolutions learn the downsampling; pooling remains common at the stem and as global average pooling at the head.

> [!PITFALL] Common bugs
> - Mask-based backward `(x == max) * dout`: when two inputs tie for the max, both receive the full gradient, doubling it. Store an argmax instead.
> - `dx[n, c, rows, cols] = dout` (assignment) with overlapping windows: later writes overwrite earlier ones.
> - Forgetting the window offset: `rows = i * stride` without `+ du`.
> - Padding with zeros before a max: negative activations then lose to the padding.

> [!DEEP] Subgradients and ties
> Max is not differentiable where two inputs tie; any convex combination of the tied unit vectors is a valid subgradient. Frameworks pick one (the first index), which is what makes the backward deterministic and the gradient mass conserved (`dx.sum() == dout.sum()`), a handy invariant. On GPUs, the scatter in the backward pass of overlapping pooling uses atomic adds, which makes the result order-dependent in floating point; PyTorch's deterministic mode (`torch.use_deterministic_algorithms(True)`) exists partly for kernels like this.

> [!REMEMBER]
> - Forward: gather windows, argmax, cache the argmax.
> - Backward: route `dout` to the argmax position with `np.add.at`.
> - Ties: exactly one winner, or gradients get duplicated.

### Check yourself
- Where does the gradient go in max-pool backward? :: Entirely to the input position that was the max of each window; all other positions get 0.
- Why use np.add.at in max-pool backward? :: With overlapping windows the same input can be the argmax of several windows, so contributions must add.
- What goes wrong with a mask (x == max) backward? :: Tied maxima each receive the full gradient, double counting it.
- What should padding be for max-pool? :: −∞, so padded cells never win.

### Flashcards
- Max-pool backward? :: Scatter-add dout to the cached argmax positions; zeros elsewhere.
- Average-pool backward? :: Each window input gets dout / k².
- Max-pool output size? :: ⌊(H − k)/s⌋ + 1 (no padding).
- Invariant of max-pool backward? :: dx.sum() == dout.sum() (gradient is routed, not created).
- Non-overlapping max-pool via reshape? :: x.reshape(N, C, H//k, k, W//k, k).max(axis=(3, 5)).
