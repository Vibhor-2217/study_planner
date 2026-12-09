# ML coding rounds: how they work and what wins them
<!-- mins: 14 | tags: interview, method, testing, numpy -->

> [!TLDR]
> AI-lab "ML coding" rounds ask you to build a real component (attention, k-means, BPE, a backward pass) from a blank file in 30–60 minutes. You are judged less on knowing the formula and more on **shapes, numerical stability, vectorization and testing**. This track is 27 drills, each written so you can reproduce it cold.

## The problem

LeetCode practice trains you to manipulate indices. ML coding rounds test something else: can you turn a formula into **correct tensor code**, prove it is correct, and keep it from blowing up on real numbers?

Most candidates who fail know the maths. They fail on a transposed matrix, a reduction over the wrong axis, `exp(1000)`, a mask that is off by one, or code that was never run on a tiny example.

## What the round looks like

Formats vary by company, team and year, so treat this as the common shapes reported by candidates rather than a fixed rulebook.

| Format | Typical prompt | What it really tests |
|---|---|---|
| Implement a component | "Write multi-head causal attention", "write k-means" | Shapes, broadcasting, masks |
| Implement + train | "Logistic regression with GD on this data, report accuracy" | Gradient derivation, convergence, debugging |
| Backward by hand | "Forward and backward of BatchNorm / an MLP, no autograd" | Chain rule on matrices, gradient checking |
| Debug | "This training script does not learn. Fix it." | Reading code, knowing the classic bugs |
| Incremental | One task, then 3–4 follow-ups ("now batch it", "now add a KV cache") | Clean structure you can extend |

Usually NumPy or PyTorch is allowed, but not the high-level layer you are asked to build (no `nn.MultiheadAttention` when the task is attention). Sometimes the code is run, sometimes it is only read. Write as if it will be run.

## What interviewers score

| Signal | Good looks like | Red flag |
|---|---|---|
| Correctness | Matches the spec on a hand example | "I think this is right" with no evidence |
| Shapes | Every tensor line has `# (B, T, C)`, asserts at boundaries | Silent `(n,)` vs `(n, 1)` broadcasting |
| Numerical stability | Max-subtraction, log-sum-exp, `log1p`, eps in denominators | `np.log(softmax(x))`, `exp` of raw logits |
| Vectorization | Matrix ops; loops only over small dims (layers, kernel offsets) | Python loop over samples or vocabulary |
| Testing | Hand example + slow reference + invariant + gradient check | No test, or a test that only checks shapes |
| Communication | States assumptions, complexity, trade-offs out loud | Silent typing for 20 minutes |

> [!KEY] The one habit
> Write the **slow, obviously correct version first** (loops are fine), test it on a tiny input you can compute by hand, then vectorize and test the fast version **against the slow one**. Correct-then-fast beats fast-then-debug every time.

## The checklist

```diagram
{"type":"flow","title":"The ML coding checklist","nodes":[
 {"id":"a","label":"Clarify the spec","sub":"inputs, outputs, dtype","col":0,"row":0},
 {"id":"b","label":"Signature + shapes","sub":"# (B, T, C) comments","col":1,"row":0},
 {"id":"c","label":"Slow, obvious version","sub":"loops allowed","col":2,"row":0},
 {"id":"d","label":"Tiny hand test","sub":"numbers you can verify","col":2,"row":1,"hl":true},
 {"id":"e","label":"Vectorize","sub":"test vs slow version","col":1,"row":1},
 {"id":"f","label":"Stabilize numerics","sub":"max-subtract, log1p, eps","col":0,"row":1},
 {"id":"g","label":"Edge cases + asserts","sub":"empty, ties, masks","col":0,"row":2},
 {"id":"h","label":"Complexity + memory","sub":"time, peak tensor size","col":1,"row":2},
 {"id":"i","label":"Follow-ups","sub":"batch, cache, backward","col":2,"row":2}],
 "edges":[{"from":"a","to":"b"},{"from":"b","to":"c"},{"from":"c","to":"d"},{"from":"d","to":"e"},{"from":"e","to":"f"},{"from":"f","to":"g"},{"from":"g","to":"h"},{"from":"h","to":"i"}],
 "caption":"The tiny hand test sits in the middle: everything after it is checked against something you already trust."}
```

1. **Clarify.** Shapes of inputs and outputs, dtype, batch or not, what "mask" means (True = keep or True = block?), reduction (mean or sum).
2. **Signature.** Write the function header and a docstring with shapes before any body.
3. **Slow version.** Loops over every index. It is your reference.
4. **Tiny test.** 2–3 elements, numbers you can do in your head.
5. **Vectorize.** Replace loops by matmuls and broadcasting; compare with the slow version on random inputs.
6. **Stabilize.** Ask "what if the inputs are 1e4 or 1e-12?"
7. **Edge cases.** Empty clusters, ties, fully masked rows, `k > n`.
8. **Complexity.** Time and the largest temporary tensor (an `(n, m, d)` broadcast can be gigabytes).
9. **Follow-ups.** Expect "now batch it", "now the backward pass", "now make it fast at inference".

## Worked example: the habits on a tiny function

Task: "cosine similarity between every row of `A (n, d)` and every row of `B (m, d)`." Clarify before typing: the interviewer confirms `S[i, j] = cos(A[i], B[j])`, so `S` is `(n, m)`, and a zero row should give similarity 0, not NaN.

```python
import numpy as np

def check(name, got, want, atol=1e-8):
    """Tiny test helper: shape must match exactly, values within atol."""
    got, want = np.asarray(got, float), np.asarray(want, float)
    assert got.shape == want.shape, f"{name}: shape {got.shape} != {want.shape}"
    err = np.max(np.abs(got - want)) if got.size else 0.0
    assert err <= atol, f"{name}: max abs err {err:.2e}"
    print(f"ok  {name}  (max err {err:.1e})")

def cosine_sim_loop(A, B):
    """Slow reference: obviously correct, used only in tests."""
    S = np.zeros((len(A), len(B)))
    for i in range(len(A)):
        for j in range(len(B)):
            na, nb = np.linalg.norm(A[i]), np.linalg.norm(B[j])
            S[i, j] = 0.0 if na == 0 or nb == 0 else A[i] @ B[j] / (na * nb)
    return S

def cosine_sim(A, B, eps=1e-12):
    """A (n, d), B (m, d) -> S (n, m) with S[i, j] = cos(A[i], B[j])."""
    assert A.ndim == 2 and B.ndim == 2 and A.shape[1] == B.shape[1]
    An = A / np.maximum(np.linalg.norm(A, axis=1, keepdims=True), eps)  # (n, d); eps guards zero rows
    Bn = B / np.maximum(np.linalg.norm(B, axis=1, keepdims=True), eps)  # (m, d)
    return An @ Bn.T                                                      # (n, m)
```

The tests use all four kinds of evidence: a hand example, a slow reference, an edge case and a shape that would expose a transpose.

```python
A = np.array([[1.0, 0.0], [1.0, 1.0]])               # (2, 2)
B = np.array([[0.0, 2.0], [3.0, 0.0], [0.0, 0.0]])   # (3, 2): n != m catches a transposed result
s = 1 / np.sqrt(2)
check("hand example", cosine_sim(A, B), [[0, 1, 0], [s, s, 0]])   # zero row -> 0, not NaN

rng = np.random.default_rng(0)
A, B = rng.normal(size=(5, 4)), rng.normal(size=(7, 4))
check("vs loop reference", cosine_sim(A, B), cosine_sim_loop(A, B), atol=1e-12)
check("self-similarity diagonal", np.diag(cosine_sim(A, A)), np.ones(5), atol=1e-12)
```

## The four kinds of test

| Test | How | Catches |
|---|---|---|
| Hand example | 2–3 elements, compute on paper | Wrong formula, wrong axis |
| Slow reference | Loop version, or a trusted library call | Vectorization and broadcasting bugs |
| Invariant | Rows sum to 1, output unchanged by future tokens, loss falls | Masking and logic bugs |
| Gradient check | Central finite differences vs your backward | Every backward-pass bug |

> [!PITFALL] Silent broadcasting
> `y_pred` of shape `(n,)` minus `y` of shape `(n, 1)` gives an `(n, n)` matrix, and `.mean()` happily returns a number. Assert shapes where data enters your function; it costs one line and saves the interview.

> [!PITFALL] Testing only shapes
> `assert out.shape == (B, T, C)` passes for an all-zeros output. Every drill here checks **values** against a hand calculation or a reference.

## Map of this track

```diagram
{"type":"mindmap","center":"ML coding drills","branches":[
 {"label":"Classic ML","items":["Linear / logistic reg.","Softmax + CE","k-means, kNN","Tree split, PCA"]},
 {"label":"Backprop by hand","items":["Grad check","MLP","Conv, max-pool","BatchNorm, LayerNorm"],"hl":true},
 {"label":"Training","items":["Dropout","Adam / AdamW"]},
 {"label":"Transformers","items":["Attention, MHA","Decoder block","RoPE","KV cache"]},
 {"label":"LLM pipeline","items":["BPE","Sampling","Beam search","LoRA, DPO, InfoNCE"]},
 {"label":"Evaluation + review","items":["ROC-AUC","precision@k, NDCG","Seeded-bug review"]}]}
```

## How to practise these drills

- Read the task and **Think first** section, then close the lesson and write the solution in a blank file with a 25-minute timer.
- Run your code against the **Tests** section. Then read the reference solution line by line and note every difference.
- Re-do the drill from blank after 2 days and again after a week. The goal is fluency: shapes and stability tricks should be automatic.

> [!DEEP] What separates strong candidates
> Strong candidates narrate invariants ("each row of the weights must sum to 1, let me assert that"), name complexity including memory ("the `(n, m, d)` broadcast is 8·n·m·d bytes, so I expand the square instead"), and know the production version of what they wrote (`F.scaled_dot_product_attention`, fused AdamW, FlashAttention, `torch.compile`). When autograd is allowed, they still know the manual backward, because follow-ups often ask "what is the gradient of this?" Interviewers also probe judgment: "would you ever loop here?" The right answer is yes, over small dimensions (layers, kernel offsets, heads in a reference implementation), never over samples, tokens or the vocabulary.

> [!REMEMBER]
> - Slow and obviously correct first, then vectorize and compare against it.
> - Comment the shape of every tensor line and assert shapes at function boundaries.
> - Every exp, log and division gets a stability question: max-subtract, log1p, eps.

### Check yourself
- What are the four kinds of test you can use in an ML coding round? :: A hand-computed tiny example, comparison with a slow reference, invariants (rows sum to 1, causality), and a numerical gradient check.
- Why use a non-square test input such as A (2, 2) and B (3, 2)? :: A transposed or wrongly shaped result raises or fails the shape check instead of silently passing.
- What should you do before writing a vectorized version? :: Write and test a slow loop version, so the fast one can be compared against it on random inputs.
- What does y_pred (n,) minus y (n, 1) produce in NumPy? :: An (n, n) matrix by broadcasting, so any mean over it is silently wrong.

### Flashcards
- ML coding round: the core habit? :: Slow obvious version → tiny hand test → vectorize → compare with the slow version → stabilize → edge cases.
- ML coding round: five things interviewers score? :: Correctness, shapes, numerical stability, vectorization, testing (plus communication).
- When is a Python loop acceptable in ML code? :: Over small dimensions (layers, kernel offsets, heads in a reference version); never over samples, tokens or vocabulary.
- Why is "assert out.shape == ..." not enough as a test? :: An all-zeros or garbage output can have the right shape; check values against a reference.

# Drill: linear regression with vectorized gradient descent
<!-- mins: 15 | tags: linear-regression, gradient-descent, numpy -->

> [!TLDR]
> Fit \( \hat y = Xw + b \) by minimizing mean squared error with full-batch gradient descent, with no loop over samples. The gradient is one matrix–vector product, \( \frac{2}{n} X^\top r \). Then check it against the exact least-squares solution.

## The task

Write `fit_linear_gd(X, y, lr, epochs)`.

- Input `X` of shape `(n, d)` (n samples, d features) and `y` of shape `(n,)`.
- Output weights `w` of shape `(d,)`, a scalar bias `b`, and the list of losses per epoch.
- Loss: mean squared error. No Python loop over samples.

## Think first

$$
L(w, b) = \frac{1}{n}\sum_{i=1}^{n} \left(x_i^\top w + b - y_i\right)^2 = \frac{1}{n}\lVert r \rVert^2, \qquad r = Xw + b - y
$$

Here \( x_i \) is row \( i \) of \( X \), \( r \) is the vector of residuals (prediction minus target), and \( \lVert r \rVert^2 \) is the sum of squared residuals.

> [!KEY] Hints
> - Differentiate the scalar loss: \( \partial L / \partial w = \frac{2}{n} X^\top r \) has shape `(d,)`, the same as `w`. A gradient always has the shape of the thing it is the gradient of.
> - \( \partial L / \partial b = \frac{2}{n}\sum_i r_i \): the bias sees every residual with weight 1.
> - Reference to test against: `np.linalg.lstsq` on `X` with a column of ones appended.

```diagram
{"type":"flow","title":"One gradient-descent step, with shapes","nodes":[
 {"id":"x","label":"X","sub":"(n, d)","kind":"tensor","col":0,"row":0},
 {"id":"w","label":"w, b","sub":"(d,), scalar","kind":"tensor","col":0,"row":1},
 {"id":"yh","label":"ŷ = Xw + b","sub":"(n,)","col":1,"row":0},
 {"id":"r","label":"r = ŷ − y","sub":"(n,)","col":2,"row":0},
 {"id":"L","label":"L = mean(r²)","sub":"scalar","col":2,"row":1},
 {"id":"g","label":"dw = (2/n) Xᵀr","sub":"(d,)","col":1,"row":1,"hl":true}],
 "edges":[{"from":"x","to":"yh"},{"from":"w","to":"yh"},{"from":"yh","to":"r"},{"from":"r","to":"L"},{"from":"r","to":"g","label":"backward"},{"from":"g","to":"w","label":"w −= lr·dw","style":"dashed"}],
 "caption":"The backward pass reuses the residual r: one (d, n) × (n,) product gives the whole gradient."}
```

## Solution

```python
import numpy as np

def fit_linear_gd(X, y, lr=0.1, epochs=500):
    """X (n, d), y (n,) -> w (d,), b float, losses list[float] (MSE before each update)."""
    n, d = X.shape
    assert y.shape == (n,), "y must be 1-D; a (n, 1) y would broadcast r into (n, n)"
    w = np.zeros(d)                      # (d,)
    b = 0.0
    losses = []
    for _ in range(epochs):
        y_hat = X @ w + b                # (n,)
        r = y_hat - y                    # (n,) residuals
        losses.append(np.mean(r ** 2))
        dw = (2.0 / n) * (X.T @ r)       # (d,)  dL/dw
        db = (2.0 / n) * r.sum()         # scalar dL/db
        w -= lr * dw
        b -= lr * db
    return w, b, losses
```

## Tests

```python
rng = np.random.default_rng(0)
n, d = 200, 3
X = rng.normal(size=(n, d))                              # (n, d)
w_true, b_true = np.array([2.0, -3.0, 0.5]), 1.0
y = X @ w_true + b_true + 0.01 * rng.normal(size=n)      # (n,)

w, b, losses = fit_linear_gd(X, y, lr=0.1, epochs=500)

# Reference: exact least squares with a ones column for the bias.
Xb = np.hstack([X, np.ones((n, 1))])                     # (n, d+1)
coef, *_ = np.linalg.lstsq(Xb, y, rcond=None)            # (d+1,)
np.testing.assert_allclose(w, coef[:d], atol=1e-6)
np.testing.assert_allclose(b, coef[d], atol=1e-6)
assert all(a >= c - 1e-15 for a, c in zip(losses, losses[1:]))   # monotone (up to rounding) for a small enough lr
print("w =", w.round(3), "b =", round(b, 3))             # w ≈ [2, -3, 0.5], b ≈ 1
```

## Variations & follow-ups the interviewer will ask

- **"Solve it in closed form."** Normal equations \( (X^\top X)w = X^\top y \). Use `np.linalg.solve` (or `lstsq`), never `inv`: it is slower and less accurate.
- **"Add L2 regularization (ridge)."** Add \( \lambda\lVert w\rVert^2 \) to the loss, so the gradient gains \( 2\lambda w \). Do not penalize the bias.
- **"Make it mini-batch SGD."** Shuffle indices each epoch, take slices of size B, use the same gradient formula with \( n \to B \).
- **"What learning rate is safe?"** For this quadratic, GD converges iff \( \text{lr} < 2/\lambda_{\max}(H) \) where \( H = \frac{2}{n}X_b^\top X_b \) is the Hessian (see DEEP). The test below proves it empirically.
- **"Why standardize features?"** It shrinks the condition number of \( H \), so one learning rate suits all directions.

```python
def fit_ridge_closed_form(X, y, lam):
    """Minimizes ||Xw + b - y||^2 + lam * ||w||^2 (bias not penalized). Returns (d+1,) = [w, b]."""
    n, d = X.shape
    Xb = np.hstack([X, np.ones((n, 1))])                 # (n, d+1)
    reg = lam * np.eye(d + 1)
    reg[d, d] = 0.0                                      # do not shrink the bias
    return np.linalg.solve(Xb.T @ Xb + reg, Xb.T @ y)    # (d+1,)

np.testing.assert_allclose(fit_ridge_closed_form(X, y, 0.0), coef, atol=1e-10)
assert np.linalg.norm(fit_ridge_closed_form(X, y, 100.0)[:d]) < np.linalg.norm(coef[:d])  # shrinks w

# The learning-rate threshold 2 / lambda_max(H), checked empirically.
H = (2.0 / n) * Xb.T @ Xb                                # (d+1, d+1) Hessian of the MSE
lr_max = 2.0 / np.linalg.eigvalsh(H).max()
_, _, ok = fit_linear_gd(X, y, lr=0.9 * lr_max, epochs=50)
_, _, bad = fit_linear_gd(X, y, lr=1.1 * lr_max, epochs=50)
assert ok[-1] < ok[0] and bad[-1] > bad[0]
print(f"lr_max = {lr_max:.3f}; 0.9x converges, 1.1x diverges")
```

> [!PITFALL] Common bugs
> - `y` of shape `(n, 1)` with `y_hat` of shape `(n,)`: `r` becomes `(n, n)` and the loss is nonsense but finite.
> - Forgetting the \( 1/n \): the effective learning rate then grows with the dataset size.
> - `np.linalg.inv(X.T @ X) @ X.T @ y`: squares the condition number and fails on collinear features; use `solve` or `lstsq`.
> - Updating `w` before computing `db` from the old prediction (fine here, but a real bug in hand-written multi-parameter updates).

> [!DEEP] Why lr < 2 / λmax
> The loss is quadratic, so with \( \theta = (w, b) \) and minimizer \( \theta^\star \) the GD update is exactly \( \theta_{t+1} - \theta^\star = (I - \text{lr}\,H)(\theta_t - \theta^\star) \). In the eigenbasis of \( H \) each component is multiplied by \( 1 - \text{lr}\,\lambda_i \) per step. It shrinks iff \( |1 - \text{lr}\,\lambda_i| < 1 \), i.e. \( \text{lr} < 2/\lambda_i \) for every \( i \); the largest eigenvalue is binding. The slowest direction contracts by \( 1 - \text{lr}\,\lambda_{\min} \), so the number of steps scales with the condition number \( \kappa = \lambda_{\max}/\lambda_{\min} \). That is the precise reason feature scaling speeds up training, and the seed of the "edge of stability" literature for neural nets (Cohen et al., 2021), where sharpness hovers near \( 2/\text{lr} \).

```diagram
{"type":"plot","title":"Error per direction: (1 − lr·λ)^(2t)","x":[0,10],"y":[0,2],"xlabel":"step t","ylabel":"relative loss","series":[
 {"label":"lr·λ = 0.6","fn":"pow(0.4, 2*x)"},{"label":"lr·λ = 1.9 (oscillates, converges)","fn":"pow(0.9, 2*x)"},{"label":"lr·λ = 2.1 (diverges)","fn":"pow(1.1, 2*x)","style":"dashed"}],
 "caption":"Crossing lr·λ = 2 flips the per-step factor above 1 in magnitude, and the loss explodes."}
```

> [!REMEMBER]
> - Gradient of MSE: \( \frac{2}{n}X^\top(Xw + b - y) \); shape of a gradient = shape of its parameter.
> - Test GD against `lstsq`; solve normal equations with `solve`, never `inv`.
> - GD on a quadratic converges iff lr < 2/λmax of the Hessian; conditioning sets the speed.

### Check yourself
- What is the gradient of the MSE loss with respect to w, and its shape? :: (2/n) Xᵀ(Xw + b − y), shape (d,).
- What goes wrong if y has shape (n, 1)? :: The residual broadcasts to (n, n) and the loss is silently wrong.
- What is the largest safe learning rate for GD on linear regression? :: 2/λmax of the Hessian (2/n)XᵀX (with the bias column included).
- Why prefer solve or lstsq over inv for the normal equations? :: inv is slower and numerically worse; forming XᵀX already squares the condition number, and lstsq avoids even that.

### Flashcards
- Linear regression: dL/dw for L = mean((Xw+b−y)²)? :: (2/n) Xᵀr with r = Xw + b − y, shape (d,).
- Linear regression: dL/db? :: (2/n) · sum(r).
- Gradient descent on a quadratic: convergence condition? :: lr < 2/λmax(H); speed set by condition number λmax/λmin.
- Ridge closed form? :: (XᵀX + λI)w = Xᵀy, solved with np.linalg.solve; do not penalize the bias.
- Reference to test a linear-regression GD against? :: np.linalg.lstsq on [X, 1].

# Drill: logistic regression with a stable sigmoid and BCE
<!-- mins: 16 | tags: logistic-regression, numerical-stability, sigmoid, bce -->

> [!TLDR]
> Logistic regression is linear regression pushed through a sigmoid and trained with binary cross-entropy. The interview test is stability: `1/(1+exp(-z))` overflows for very negative z and `log(sigmoid(z))` hits `log(0)`. Compute the loss **from logits** as \( \max(z,0) - yz + \log(1+e^{-|z|}) \).

## The task

1. `sigmoid(z)` that never overflows for any float `z` (any shape).
2. `bce_with_logits(z, y)`: mean binary cross-entropy from logits `z (n,)` and labels `y (n,)` in {0, 1}, finite even for \( |z| = 1000 \).
3. `fit_logreg(X, y, lr, epochs)`: full-batch gradient descent, `X (n, d)` → `w (d,)`, `b`.

## Think first

The model is \( p = \sigma(z) \) with \( z = Xw + b \) and \( \sigma(z) = 1/(1+e^{-z}) \). Per example the loss is \( -[y\log p + (1-y)\log(1-p)] \).

$$
\ell(z, y) = \log(1 + e^{z}) - yz = \max(z, 0) - yz + \log\!\left(1 + e^{-|z|}\right)
$$

Here \( \log(1+e^z) \) is the softplus function, and the right-hand form never exponentiates a positive number.

> [!KEY] Hints
> - Sigmoid: for \( z \ge 0 \) use \( 1/(1+e^{-z}) \); for \( z < 0 \) use \( e^{z}/(1+e^{z}) \). Both only call `exp` on non-positive numbers.
> - The gradient of the mean loss with respect to the logits is beautifully simple: \( (\sigma(z) - y)/n \).
> - `np.where(cond, a, b)` evaluates **both** branches, so it still overflows (and warns). Use boolean indexing instead.

```diagram
{"type":"flow","title":"Logistic regression from logits","nodes":[
 {"id":"x","label":"X","sub":"(n, d)","kind":"tensor","col":0,"row":0},
 {"id":"z","label":"z = Xw + b","sub":"logits (n,)","col":1,"row":0},
 {"id":"l","label":"softplus(z) − y·z","sub":"stable loss (n,) → mean","col":2,"row":0,"hl":true},
 {"id":"p","label":"p = σ(z)","sub":"(n,) only for predictions/grad","col":1,"row":1},
 {"id":"g","label":"dz = (p − y)/n","sub":"(n,)","col":2,"row":1},
 {"id":"dw","label":"dw = Xᵀdz","sub":"(d,)","col":0,"row":1}],
 "edges":[{"from":"x","to":"z"},{"from":"z","to":"l"},{"from":"z","to":"p"},{"from":"p","to":"g"},{"from":"g","to":"dw"}],
 "caption":"The loss is computed from z directly; probabilities are never logged."}
```

## Solution

```python
import numpy as np

def sigmoid(z):
    """Stable sigmoid for any shape; exp is only ever called on non-positive numbers."""
    z = np.asarray(z, dtype=float)
    out = np.empty_like(z)
    pos = z >= 0
    out[pos] = 1.0 / (1.0 + np.exp(-z[pos]))      # exp(-z) <= 1 here
    ez = np.exp(z[~pos])                          # z < 0, so exp(z) < 1
    out[~pos] = ez / (1.0 + ez)
    return out

def bce_with_logits(z, y):
    """z (n,) logits, y (n,) in {0,1} -> mean BCE = mean(softplus(z) - y*z)."""
    return np.mean(np.maximum(z, 0) - y * z + np.log1p(np.exp(-np.abs(z))))

def fit_logreg(X, y, lr=0.5, epochs=1000, l2=0.0):
    """X (n, d), y (n,) -> w (d,), b float."""
    n, d = X.shape
    w, b = np.zeros(d), 0.0
    for _ in range(epochs):
        z = X @ w + b                      # (n,) logits
        g = (sigmoid(z) - y) / n           # (n,) dL/dz for the mean loss
        w -= lr * (X.T @ g + l2 * w)       # (d,)
        b -= lr * g.sum()
    return w, b
```

## Tests

```python
# 1. Stability: turn every overflow into an exception, then use extreme inputs.
with np.errstate(over="raise", invalid="raise", divide="raise"):
    s = sigmoid(np.array([-1000.0, -5.0, 0.0, 5.0, 1000.0]))
    big = bce_with_logits(np.array([1000.0, -1000.0]), np.array([1.0, 0.0]))
np.testing.assert_allclose(s, [0.0, 0.0066928509242848554, 0.5, 0.9933071490757153, 1.0], atol=1e-15)
assert big == 0.0                                 # confident and correct -> zero loss, no NaN

# 2. Agrees with the textbook formula where that formula is safe.
z = np.linspace(-10, 10, 41)
y = (z > 1).astype(float)
p = 1 / (1 + np.exp(-z))
naive = -np.mean(y * np.log(p) + (1 - y) * np.log(1 - p))
np.testing.assert_allclose(bce_with_logits(z, y), naive, rtol=1e-9)

# 3. Training separates two blobs.
rng = np.random.default_rng(0)
X = np.vstack([rng.normal(-2, 1, (100, 2)), rng.normal(2, 1, (100, 2))])   # (200, 2)
y = np.r_[np.zeros(100), np.ones(100)]                                      # (200,)
w, b = fit_logreg(X, y)
acc = np.mean((sigmoid(X @ w + b) > 0.5) == y)
assert acc > 0.95, acc

# 4. Analytic gradient vs central differences at a random point.
w0, eps = rng.normal(size=2), 1e-6
loss_w = lambda w_: bce_with_logits(X @ w_ + 0.3, y)
g = X.T @ ((sigmoid(X @ w0 + 0.3) - y) / len(y))
num = np.array([(loss_w(w0 + eps * e) - loss_w(w0 - eps * e)) / (2 * eps) for e in np.eye(2)])
np.testing.assert_allclose(g, num, rtol=1e-6, atol=1e-10)
print("accuracy", acc, "| grad", g.round(4))
```

## Variations & follow-ups the interviewer will ask

- **"Derive the gradient."** \( \frac{d}{dz}\log(1+e^z) = \sigma(z) \), so \( d\ell/dz = \sigma(z) - y \). The sigmoid's derivative \( \sigma(1-\sigma) \) cancels against the log; this is why we pair sigmoid with BCE.
- **"Class imbalance?"** Weight positives: \( \ell = -[\,\text{pos\_weight}\cdot y\log p + (1-y)\log(1-p)\,] \) (PyTorch's `pos_weight` in `BCEWithLogitsLoss`).
- **"Log-sigmoid?"** \( \log\sigma(z) = -\operatorname{softplus}(-z) \); in NumPy `-np.logaddexp(0, -z)`. Used in DPO.
- **"Multiclass?"** Softmax + cross-entropy (next drill); sigmoid per class is for multi-label.
- **"Second-order method?"** Newton / IRLS: Hessian \( X^\top \operatorname{diag}(p(1-p)) X / n \); converges in a handful of iterations for small d.

```diagram
{"type":"plot","title":"BCE for a positive example (y = 1) vs the logit","x":[-6,6],"y":[0,6],"xlabel":"logit z","series":[
 {"label":"loss = softplus(−z)","fn":"softplus(-x)"},{"label":"σ(z)","fn":"sigmoid(x)","style":"dashed"}],
 "marks":[{"x":0,"label":"z = 0: loss = ln 2"}],
 "caption":"The loss grows linearly (not exponentially) for confident mistakes, so computing it from logits is both stable and well-behaved."}
```

> [!PITFALL] Common bugs
> - `np.log(sigmoid(z))`: `sigmoid(-800)` is exactly 0 in float64, giving `-inf` and then NaN gradients.
> - Clipping probabilities to `[1e-7, 1 - 1e-7]` "fixes" the NaN but kills the gradient on clipped examples and is wrong in float32 (`1 - 1e-8 == 1`).
> - `np.where(z >= 0, 1/(1+np.exp(-z)), ...)` still computes `exp(-z)` for all z and overflows.
> - In PyTorch: applying `torch.sigmoid` and then `BCEWithLogitsLoss` (double sigmoid). The model still trains, badly.

> [!DEEP] Separable data and float32 limits
> If the classes are linearly separable, the maximum-likelihood weights do not exist: scaling \( w \) up always lowers the loss, so \( \lVert w \rVert \to \infty \) slowly (gradient descent converges in direction to the max-margin SVM solution; Soudry et al., 2018). L2 regularization or early stopping gives a finite answer. Overflow thresholds: `exp` overflows above about 709.78 in float64 and 88.72 in float32, and `1 + exp(-z)` rounds to 1 for \( z \) above about 36.7 (float64) or 16.6 (float32), which is why `log1p` matters for the tail.

> [!REMEMBER]
> - Compute BCE from logits: \( \max(z,0) - yz + \log1p(e^{-|z|}) \).
> - Stable sigmoid: two formulas split by sign, via boolean indexing, not `np.where`.
> - Gradient with respect to logits is \( (\sigma(z) - y)/n \).

### Check yourself
- Why does 1/(1+exp(−z)) fail and how do you fix it? :: exp(−z) overflows for z ≲ −710; for z < 0 use exp(z)/(1+exp(z)) instead.
- What is the stable BCE-from-logits formula? :: max(z,0) − y·z + log1p(exp(−|z|)).
- What is dL/dz for mean BCE with a sigmoid output? :: (σ(z) − y)/n.
- Why is np.where not a stability fix for sigmoid? :: It evaluates both branches on all elements, so the overflowing branch still runs.

### Flashcards
- Stable sigmoid? :: z ≥ 0: 1/(1+e^−z); z < 0: e^z/(1+e^z) (boolean indexing, not np.where).
- BCE with logits (stable)? :: max(z,0) − yz + log1p(e^−|z|) = softplus(z) − yz.
- log σ(z) stably? :: −softplus(−z) = −np.logaddexp(0, −z).
- Logistic regression gradient w.r.t. weights? :: Xᵀ(σ(Xw+b) − y)/n.
- Logistic regression on separable data without regularization? :: Weights grow without bound; GD converges in direction to the max-margin solution.
- exp overflow thresholds? :: About 709.8 in float64, 88.7 in float32.

# Drill: softmax and cross-entropy with log-sum-exp and the gradient
<!-- mins: 16 | tags: softmax, cross-entropy, log-sum-exp, gradients -->

> [!TLDR]
> Softmax turns logits into probabilities, cross-entropy scores the true class. Subtract the row max before `exp` (log-sum-exp trick), compute **log-softmax** directly, and the gradient with respect to the logits is just \( (p - \text{onehot}(y))/n \). This is the most-asked building block in ML coding rounds.

## The task

Write `log_softmax(Z)`, `softmax(Z)` and `cross_entropy(Z, y)`:

- `Z` of shape `(n, C)`: logits for n examples and C classes. `y` of shape `(n,)`: integer labels in `[0, C)`.
- `cross_entropy` returns the mean loss and the gradient `dZ` of shape `(n, C)`.
- Must work for logits like 1000 without overflow.

## Think first

$$
p_{ic} = \frac{e^{z_{ic}}}{\sum_{k} e^{z_{ik}}}, \qquad L = -\frac{1}{n}\sum_{i} \log p_{i, y_i}
$$

Here \( z_{ic} \) is the logit of example \( i \) for class \( c \), \( p_{ic} \) its probability, and \( y_i \) the true class of example \( i \).

> [!KEY] Hints
> - Softmax is unchanged by subtracting any constant per row. Subtract the row max \( m_i \): the largest exponent becomes \( e^0 = 1 \), nothing overflows.
> - \( \log p_{ic} = z_{ic} - m_i - \log\sum_k e^{z_{ik} - m_i} \). Never compute `log(softmax(z))`: tiny probabilities underflow to 0.
> - Gradient: \( \partial L/\partial z_{ic} = (p_{ic} - [c = y_i])/n \). Pick the true-class entries with `Z[np.arange(n), y]`.

```diagram
{"type":"matrix","title":"Stable softmax, row by row","rows":["x1","x2"],"cols":["c0","c1","c2"],"digits":3,
 "values":[[1,2,3],[1000,1001,1002]],"hl":[[1,2]],"note":"Naive exp(1002) overflows to inf in float64 (limit ≈ 709.8).",
 "steps":[
  {"values":[[1,2,3],[1000,1001,1002]],"hl":[[1,2]],"note":"Raw logits. Naive exp(1002) overflows to inf in float64 (limit ≈ 709.8)."},
  {"values":[[-2,-1,0],[-2,-1,0]],"hl":[[0,2],[1,2]],"note":"Subtract each row's max. Both rows become identical: softmax only sees differences."},
  {"values":[[0.135,0.368,1],[0.135,0.368,1]],"hl":[[0,2],[1,2]],"note":"exp: every value is in (0, 1], the max is exactly 1, so the sum is ≥ 1 and log(sum) is safe."},
  {"values":[[0.09,0.245,0.665],[0.09,0.245,0.665]],"hl":[[0,2],[1,2]],"note":"Divide by the row sum (1.503). If the label is c2, the loss is −ln 0.665 = 0.408."}],
 "caption":"Max-subtraction makes large logits harmless without changing the result."}
```

## Solution

```python
import numpy as np

def log_softmax(Z):
    """Z (n, C) logits -> (n, C) log-probabilities, stable for huge logits."""
    m = Z.max(axis=1, keepdims=True)                              # (n, 1) row max
    lse = m + np.log(np.exp(Z - m).sum(axis=1, keepdims=True))    # (n, 1) log-sum-exp
    return Z - lse                                                # (n, C)

def softmax(Z):
    """Z (n, C) -> (n, C) rows summing to 1."""
    E = np.exp(Z - Z.max(axis=1, keepdims=True))                  # (n, C), max entry is 1
    return E / E.sum(axis=1, keepdims=True)

def cross_entropy(Z, y):
    """Z (n, C) logits, y (n,) int labels -> (mean loss, dZ (n, C))."""
    n = Z.shape[0]
    logp = log_softmax(Z)                                         # (n, C)
    loss = -logp[np.arange(n), y].mean()                          # true-class log-prob per row
    dZ = np.exp(logp)                                             # (n, C) = softmax(Z)
    dZ[np.arange(n), y] -= 1.0                                    # p - onehot(y)
    return loss, dZ / n                                           # mean over the batch -> divide by n
```

## Tests

```python
Z = np.array([[1.0, 2.0, 3.0], [1000.0, 1001.0, 1002.0]])       # (2, 3)
y = np.array([2, 0])
with np.errstate(over="raise", invalid="raise"):
    P = softmax(Z)
    loss, dZ = cross_entropy(Z, y)
np.testing.assert_allclose(P[0], [0.09003057, 0.24472847, 0.66524096], atol=1e-8)
np.testing.assert_allclose(P[1], P[0], atol=1e-12)              # shift invariance
np.testing.assert_allclose(P.sum(1), 1.0)
expected = (-np.log(0.66524096) - np.log(0.09003057)) / 2       # 0.4076 and 2.4076 averaged
np.testing.assert_allclose(loss, expected, atol=1e-7)

# Gradient check with central differences on random logits.
rng = np.random.default_rng(0)
Z, y = rng.normal(size=(4, 5)), rng.integers(0, 5, size=4)
_, dZ = cross_entropy(Z, y)
num, eps = np.zeros_like(Z), 1e-6
for idx in np.ndindex(Z.shape):
    Zp, Zm = Z.copy(), Z.copy()
    Zp[idx] += eps
    Zm[idx] -= eps
    num[idx] = (cross_entropy(Zp, y)[0] - cross_entropy(Zm, y)[0]) / (2 * eps)
np.testing.assert_allclose(dZ, num, atol=1e-8)
np.testing.assert_allclose(dZ.sum(1), 0.0, atol=1e-12)          # each gradient row sums to 0
print("loss", round(loss, 4), "| grad check ok")
```

## Variations & follow-ups the interviewer will ask

- **"Language-model logits `(B, T, V)`?"** Reshape to `(B*T, V)` and labels to `(B*T,)`; shift first so position t predicts token t+1.
- **"Padding tokens?"** `ignore_index`: drop those rows and average over the remaining ones.
- **"Label smoothing?"** Target \( q = (1-\varepsilon)\,\text{onehot} + \varepsilon / C \); loss \( -\sum_c q_c \log p_c \); gradient \( p - q \).
- **"Why does the gradient row sum to zero?"** Because \( \sum_c p_c = 1 \) and the one-hot sums to 1: adding a constant to all logits cannot change the loss.
- **"Softmax Jacobian?"** \( \operatorname{diag}(p) - pp^\top \). Never materialize it; for a backward pass use \( dz = p \odot (dp - \langle dp, p\rangle) \).

```python
def cross_entropy_ext(Z, y, ignore_index=-100, smoothing=0.0):
    """Mean CE over rows with y != ignore_index, with PyTorch-style label smoothing."""
    keep = y != ignore_index                          # (n,) bool
    logp = log_softmax(Z[keep])                       # (k, C)
    yk = y[keep]                                      # (k,)
    C = Z.shape[1]
    q = np.full_like(logp, smoothing / C)             # (k, C) smoothed target
    q[np.arange(len(yk)), yk] += 1.0 - smoothing
    return -(q * logp).sum(axis=1).mean()

Z, y = rng.normal(size=(6, 4)), np.array([0, 3, -100, 1, -100, 2])
np.testing.assert_allclose(cross_entropy_ext(Z, y), cross_entropy(Z[y >= 0], y[y >= 0])[0])
assert cross_entropy_ext(Z, y, smoothing=0.1) > 0
print("ignore_index + smoothing ok")
```

> [!PITFALL] Common bugs
> - Max over the wrong axis: `Z.max()` (global) is still correct mathematically but can underflow whole rows to 0 and give `log(0)`; `Z.max(axis=0)` mixes examples. Use `axis=-1, keepdims=True`.
> - Forgetting `keepdims=True`: `(n, C) - (n,)` broadcasts wrongly when n = C, or raises otherwise.
> - Gradient not divided by n when the loss is a mean.
> - `Z[:, y]` instead of `Z[np.arange(n), y]`: the first returns an `(n, n)` matrix.
> - In PyTorch: calling `softmax` before `F.cross_entropy`, which expects raw logits.

> [!DEEP] Why the gradient is p − y
> Write the per-example loss as \( \ell = -z_y + \operatorname{LSE}(z) \) where \( \operatorname{LSE}(z) = \log\sum_k e^{z_k} \). The derivative of LSE is the softmax: \( \partial \operatorname{LSE}/\partial z_c = e^{z_c}/\sum_k e^{z_k} = p_c \). The first term contributes \( -1 \) at \( c = y \). Hence \( \partial \ell/\partial z = p - e_y \). LSE is convex and 1-Lipschitz in the max-norm sense, which is why cross-entropy on logits is so well-behaved. In mixed precision, LLM frameworks compute the log-softmax in float32 even when logits are bf16, and fused kernels (e.g. chunked or "cut" cross-entropy, Wijmans et al., 2024) avoid materializing the full `(B·T, V)` probability matrix, which for V = 128k can dominate activation memory.

> [!REMEMBER]
> - Subtract the row max; compute log-softmax as \( z - m - \log\sum e^{z - m} \).
> - Cross-entropy gradient on logits: \( (p - \text{onehot})/n \), rows sum to 0.
> - Pick true-class entries with `[np.arange(n), y]`.

### Check yourself
- Why is subtracting the row max allowed in softmax? :: Softmax is invariant to adding a constant per row, and after subtraction the largest exponent is e⁰ = 1, so nothing overflows.
- Why compute log_softmax directly instead of log(softmax(z))? :: Small probabilities underflow to 0 and log(0) = −inf; the direct form stays finite.
- What is the gradient of mean cross-entropy with respect to the logits? :: (softmax(Z) − onehot(y))/n.
- What does Z[:, y] return for Z (n, C) and y (n,)? :: An (n, n) matrix of columns, not the per-row true-class entries.
- What is the label-smoothing target and its gradient? :: q = (1−ε)·onehot + ε/C; the gradient is p − q.

### Flashcards
- Log-sum-exp trick? :: LSE(z) = m + log Σ exp(z − m), with m = max(z).
- log_softmax(z) stably? :: z − m − log Σ exp(z − m).
- Cross-entropy gradient w.r.t. logits? :: p − onehot(y), divided by n for a mean.
- Softmax Jacobian? :: diag(p) − ppᵀ; backward: dz = p ⊙ (dp − ⟨dp, p⟩).
- Indexing the true-class log-probs? :: logp[np.arange(n), y].
- PyTorch F.cross_entropy expects? :: Raw logits (it applies log_softmax internally), integer class targets.
