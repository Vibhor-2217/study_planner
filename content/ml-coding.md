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

# Drill: k-means with k-means++ initialization
<!-- mins: 17 | tags: k-means, clustering, vectorization, numpy -->

> [!TLDR]
> k-means alternates two vectorized steps: assign every point to its nearest center (an `(n, k)` distance matrix plus `argmin`), then move each center to the mean of its points. k-means++ picks initial centers far apart, with probability proportional to squared distance. Handle the two classic edge cases: empty clusters and tiny negative distances.

## The task

Write `kmeans(X, k, iters, seed)` returning `centers (k, d)`, `labels (n,)` and the inertia (sum of squared distances to the assigned center) at each iteration.

- `X` of shape `(n, d)`. Initialize with k-means++. Stop when centers move less than `tol`.
- No Python loop over points; a loop over the k clusters is acceptable but avoidable.

## Think first

$$
\text{inertia} = \sum_{i=1}^{n} \lVert x_i - c_{\ell_i} \rVert^2
$$

Here \( c_j \) is center \( j \) and \( \ell_i \) is the cluster label of point \( x_i \). Each Lloyd step can only lower this number, so it is a built-in test.

> [!KEY] Hints
> - Distances without an `(n, k, d)` temporary: \( \lVert x - c \rVert^2 = \lVert x\rVert^2 - 2x^\top c + \lVert c\rVert^2 \), i.e. `(X**2).sum(1)[:, None] - 2 * X @ C.T + (C**2).sum(1)[None, :]`. Clamp at 0: cancellation can give `-1e-15`.
> - Per-cluster sums without a loop: `np.add.at(sums, labels, X)` or a one-hot matrix `M (n, k)` and `M.T @ X`.
> - k-means++: first center uniform; each next center sampled with probability \( D(x)^2 / \sum D^2 \), where \( D(x) \) is the distance to the nearest center chosen so far.

```diagram
{"type":"flow","title":"One Lloyd iteration, with shapes","nodes":[
 {"id":"x","label":"X","sub":"(n, d)","kind":"tensor","col":0,"row":0},
 {"id":"c","label":"C","sub":"(k, d)","kind":"tensor","col":0,"row":1},
 {"id":"d","label":"D = ‖x‖² − 2XCᵀ + ‖c‖²","sub":"(n, k)","col":1,"row":0.5,"hl":true},
 {"id":"l","label":"labels = argmin D","sub":"(n,)","col":2,"row":0},
 {"id":"m","label":"C ← per-cluster mean","sub":"(k, d); empty → keep","col":2,"row":1}],
 "edges":[{"from":"x","to":"d"},{"from":"c","to":"d"},{"from":"d","to":"l","label":"E-step"},{"from":"l","to":"m","label":"M-step"},{"from":"m","to":"c","style":"dashed","label":"repeat"}],
 "caption":"Both steps are single vectorized operations; only the outer iteration loop remains."}
```

```diagram
{"type":"plot","title":"Lloyd's algorithm from a bad start","x":[0,8],"y":[0,7],"xlabel":"x₁","ylabel":"x₂",
 "series":[{"label":"cluster 0","kind":"scatter","points":[[1,1]]},{"label":"cluster 1","kind":"scatter","points":[[1.5,2],[2,1.2],[2.5,2.2],[6,5],[7,6],[6.5,4.8]]},{"label":"centers","kind":"scatter","points":[[1,1],[2,1.2]]}],
 "steps":[
  {"series":[{"label":"cluster 0","kind":"scatter","points":[[1,1]]},{"label":"cluster 1","kind":"scatter","points":[[1.5,2],[2,1.2],[2.5,2.2],[6,5],[7,6],[6.5,4.8]]},{"label":"centers","kind":"scatter","points":[[1,1],[2,1.2]]}],"note":"Both initial centers sit in the left blob. Assignment: inertia 113.8."},
  {"series":[{"label":"cluster 0","kind":"scatter","points":[[1,1],[1.5,2],[2,1.2],[2.5,2.2]]},{"label":"cluster 1","kind":"scatter","points":[[6,5],[7,6],[6.5,4.8]]},{"label":"centers","kind":"scatter","points":[[1,1],[4.25,3.53]]}],"note":"Center 1 moves to the mean of its 6 points (4.25, 3.53); reassignment splits the blobs. Inertia 31.5."},
  {"series":[{"label":"cluster 0","kind":"scatter","points":[[1,1],[1.5,2],[2,1.2],[2.5,2.2]]},{"label":"cluster 1","kind":"scatter","points":[[6,5],[7,6],[6.5,4.8]]},{"label":"centers","kind":"scatter","points":[[1.75,1.6],[6.5,5.27]]}],"note":"Both centers move to their means; labels stop changing. Inertia 3.62: converged."}],
 "caption":"Inertia falls at every step; k-means++ would almost surely have started with one center in each blob."}
```

## Solution

```python
import numpy as np

def pairwise_sq_dists(X, C):
    """X (n, d), C (k, d) -> (n, k) squared Euclidean distances, no (n, k, d) temporary."""
    d2 = (X ** 2).sum(1)[:, None] - 2.0 * X @ C.T + (C ** 2).sum(1)[None, :]   # (n, k)
    return np.maximum(d2, 0.0)                     # cancellation can produce tiny negatives

def kmeans_pp_init(X, k, rng):
    """k-means++: next center drawn with probability proportional to D(x)^2."""
    n = X.shape[0]
    centers = [X[rng.integers(n)]]                                  # first center: uniform
    d2 = pairwise_sq_dists(X, centers[0][None])[:, 0]               # (n,) to nearest chosen center
    for _ in range(1, k):
        total = d2.sum()
        idx = rng.choice(n, p=d2 / total) if total > 0 else rng.integers(n)   # all points identical
        centers.append(X[idx])
        d2 = np.minimum(d2, pairwise_sq_dists(X, X[idx][None])[:, 0])
    return np.array(centers)                                        # (k, d)

def kmeans(X, k, iters=100, seed=0, tol=1e-8):
    """X (n, d) -> centers (k, d), labels (n,), inertia history (list)."""
    rng = np.random.default_rng(seed)
    C = kmeans_pp_init(X, k, rng)                                   # (k, d)
    history = []
    for _ in range(iters):
        D = pairwise_sq_dists(X, C)                                 # (n, k)
        labels = D.argmin(1)                                        # (n,) E-step
        history.append(D[np.arange(len(X)), labels].sum())          # inertia for current C
        counts = np.bincount(labels, minlength=k)                   # (k,)
        sums = np.zeros_like(C)
        np.add.at(sums, labels, X)                                  # (k, d) unbuffered scatter-add
        newC = np.where(counts[:, None] > 0,                        # empty cluster keeps its center
                        sums / np.maximum(counts, 1)[:, None], C)
        shift = np.abs(newC - C).max()
        C = newC
        if shift < tol:
            break
    labels = pairwise_sq_dists(X, C).argmin(1)
    return C, labels, history
```

## Tests

```python
rng = np.random.default_rng(42)
true_C = np.array([[0.0, 0.0], [5.0, 5.0], [0.0, 5.0]])
X = np.vstack([c + 0.5 * rng.normal(size=(100, 2)) for c in true_C])     # (300, 2)

# Distance trick vs the direct (n, k, d) broadcast.
D_direct = ((X[:, None, :] - true_C[None, :, :]) ** 2).sum(-1)
np.testing.assert_allclose(pairwise_sq_dists(X, true_C), D_direct, atol=1e-10)

C, labels, hist = kmeans(X, 3, seed=0)
dist = np.sqrt(pairwise_sq_dists(true_C, C))                 # (3, 3) true vs found
assert len(set(dist.argmin(1))) == 3                         # one found center per true center
assert dist.min(1).max() < 0.2, dist.min(1)
assert np.all(np.diff(hist) <= 1e-9)                         # inertia never increases
assert np.array_equal(labels, pairwise_sq_dists(X, C).argmin(1))
assert np.allclose(C, [X[labels == j].mean(0) for j in range(3)])   # fixed point: centers are means

# Degenerate input: 5 identical points, k = 2 must not crash or produce NaN.
C2, l2, _ = kmeans(np.ones((5, 2)), 2)
assert np.isfinite(C2).all()
print("centers:\n", C.round(2), "\ninertia:", np.round(hist, 1))
```

## Variations & follow-ups the interviewer will ask

- **"Empty cluster?"** Options: keep the old center (done here), or re-seed it at the point farthest from its center (scikit-learn re-seeds), which usually gives lower inertia.
- **"Local minima?"** Run with several seeds (`n_init`) and keep the lowest final inertia.
- **"Choosing k?"** Elbow on inertia, silhouette score, or a downstream metric. Inertia always decreases with k, so never minimize it over k.
- **"Huge n?"** Mini-batch k-means (Sculley, 2010): update centers with a per-center learning rate \( 1/\text{count} \) from small batches.
- **"Complexity?"** \( O(nkd) \) per iteration, memory \( O(nk) \) for D; chunk over n if \( nk \) is too large.
- **"Why k-means++?"** It is \( O(\log k) \)-competitive with the optimal clustering in expectation (Arthur & Vassilvitskii, 2007), and in practice converges faster and better than uniform init.

> [!PITFALL] Common bugs
> - `sums[labels] += X`: buffered fancy-index assignment; duplicate labels overwrite instead of add. Use `np.add.at` or `M.T @ X`.
> - Dividing by a zero count: NaN centers that then infect all distances.
> - `np.sqrt` of the expanded distance without clamping: `sqrt(-1e-16)` is NaN.
> - Broadcasting `X[:, None] - C[None]` for large n, k, d: an `(n, k, d)` tensor that can exhaust memory.
> - Comparing labels across runs: cluster ids are arbitrary; match centers, not label values.

> [!DEEP] What k-means is really optimizing
> Lloyd's algorithm is coordinate descent on inertia: the E-step is optimal for fixed centers, the M-step (mean) is optimal for fixed labels, so inertia is non-increasing and the algorithm terminates (finitely many labelings), but only at a local minimum; the global problem is NP-hard even for k = 2. k-means is also the zero-variance limit of EM for a Gaussian mixture with shared isotropic covariance, which explains its bias toward spherical, equal-sized clusters. The squared-distance expansion loses precision when points are far from the origin relative to their spread (catastrophic cancellation); centering the data first, or computing distances in float64, fixes it. Faiss and similar libraries use exactly this GEMM-based expansion on GPUs.

> [!REMEMBER]
> - Distances via \( \lVert x\rVert^2 - 2XC^\top + \lVert c\rVert^2 \), clamped at 0.
> - k-means++: sample next center with probability ∝ D(x)²; then Lloyd: argmin, then means.
> - Inertia never increases: assert it. Handle empty clusters explicitly.

### Check yourself
- How do you compute all point-to-center squared distances without an (n, k, d) tensor? :: (X**2).sum(1)[:, None] − 2 X Cᵀ + (C**2).sum(1)[None, :], then clamp at 0.
- What does k-means++ do? :: Picks the first center uniformly, then each next center with probability proportional to its squared distance to the nearest existing center.
- Why is `sums[labels] += X` wrong? :: Buffered fancy indexing applies each duplicate index once, so repeated labels overwrite instead of accumulate; use np.add.at.
- What invariant can you assert during k-means? :: Inertia is non-increasing across iterations.

### Flashcards
- k-means E-step and M-step? :: E: labels = argmin of the (n, k) distance matrix; M: each center = mean of its points.
- k-means++ sampling probability? :: D(x)² / Σ D², with D the distance to the nearest chosen center.
- k-means empty cluster fixes? :: Keep the old center or re-seed at the farthest point.
- k-means complexity per iteration? :: O(nkd) time, O(nk) memory for the distance matrix.
- Scatter-add in NumPy? :: np.add.at(target, idx, values), or one-hot M.T @ X.

# Drill: k-nearest neighbours with no Python loops
<!-- mins: 13 | tags: knn, vectorization, broadcasting, numpy -->

> [!TLDR]
> kNN classification is three vectorized lines: an `(m, n)` squared-distance matrix by the expansion trick, `np.argpartition` to grab the k nearest without a full sort, and a scatter-add vote. The follow-ups are about memory (chunking), ties and the choice of k.

## The task

Write `knn_predict(X_train, y_train, X_test, k)`:

- `X_train (n, d)`, `y_train (n,)` integer labels, `X_test (m, d)`.
- Return `(m,)` predicted labels by majority vote among the k nearest training points (Euclidean). No Python loops over test or train points.

## Think first

> [!KEY] Hints
> - Same expansion as k-means: \( D_{ij} = \lVert a_i\rVert^2 - 2a_i^\top b_j + \lVert b_j\rVert^2 \). Ranking only needs squared distances, so skip the `sqrt`.
> - `np.argpartition(D, k - 1, axis=1)[:, :k]` gives the k smallest per row in \( O(n) \) each (unordered), vs \( O(n \log n) \) for `argsort`.
> - Votes: a `(m, C)` count matrix filled with `np.add.at(votes, (rows, nn_labels), 1)`; `argmax` breaks ties toward the smallest label.

```diagram
{"type":"matrix","title":"D = ‖a‖² + ‖b‖² − 2ABᵀ by broadcasting","items":[
 {"label":"‖a‖² (m,1)","values":[[0],[2]]},
 {"label":"‖b‖² (1,n)","values":[[1,8,9]]},
 {"label":"2ABᵀ (m,n)","values":[[0,0,0],[2,8,6]]},
 {"label":"D (m,n)","values":[[1,8,9],[1,2,5]],"hl":[[1,0]]}],"ops":["+","−","="],
 "caption":"Test points a = (0,0), (1,1); train points b = (1,0), (2,2), (0,3). Row 1: the nearest train point to (1,1) is (1,0), distance² 1."}
```

## Solution

```python
import numpy as np

def knn_predict(X_train, y_train, X_test, k, n_classes=None):
    """X_train (n, d), y_train (n,) int, X_test (m, d) -> (m,) predicted labels."""
    n, m = len(X_train), len(X_test)
    assert 1 <= k <= n, "k must be in [1, n]"
    C = n_classes or int(y_train.max()) + 1
    D = ((X_test ** 2).sum(1)[:, None]                       # (m, 1)
         - 2.0 * X_test @ X_train.T                          # (m, n)
         + (X_train ** 2).sum(1)[None, :])                   # (1, n)  -> D (m, n)
    nn_idx = np.argpartition(D, k - 1, axis=1)[:, :k]        # (m, k) k smallest, unordered
    nn_lab = y_train[nn_idx]                                 # (m, k)
    votes = np.zeros((m, C), dtype=int)                      # (m, C)
    np.add.at(votes, (np.arange(m)[:, None], nn_lab), 1)     # rows broadcast against (m, k)
    return votes.argmax(1)                                   # (m,) ties -> smallest label
```

## Tests

```python
def knn_loop(X_train, y_train, X_test, k, C):
    """Slow reference with the same tie rule."""
    out = []
    for x in X_test:
        d = ((X_train - x) ** 2).sum(1)
        nearest = np.argsort(d)[:k]
        out.append(np.bincount(y_train[nearest], minlength=C).argmax())
    return np.array(out)

rng = np.random.default_rng(0)
X_train, y_train = rng.normal(size=(200, 5)), rng.integers(0, 4, 200)
X_test = rng.normal(size=(50, 5))
for k in (1, 3, 7):
    assert np.array_equal(knn_predict(X_train, y_train, X_test, k, 4), knn_loop(X_train, y_train, X_test, k, 4))

# k = 1 on the training set itself returns the training labels.
assert np.array_equal(knn_predict(X_train, y_train, X_train, 1, 4), y_train)

# Hand example from the diagram.
Xtr = np.array([[1.0, 0.0], [2.0, 2.0], [0.0, 3.0]]); ytr = np.array([0, 1, 1])
assert knn_predict(Xtr, ytr, np.array([[1.0, 1.0]]), 1).tolist() == [0]
assert knn_predict(Xtr, ytr, np.array([[1.0, 1.0]]), 3).tolist() == [1]   # 2 votes to 1
print("kNN matches the loop reference for k = 1, 3, 7")
```

## Variations & follow-ups the interviewer will ask

- **"Test set too big for an `(m, n)` matrix?"** Process test points in chunks of, say, 1024 rows; memory becomes \( O(\text{chunk} \cdot n) \).
- **"Regression?"** Return `y_train[nn_idx].mean(1)` instead of a vote.
- **"Weighted kNN?"** Weight votes by \( 1/(d + \varepsilon) \): `np.add.at(votes, (rows, nn_lab), 1 / (np.sqrt(d_k) + 1e-12))`.
- **"Need the neighbours in order?"** Sort only the k selected: `nn_idx[np.arange(m)[:, None], np.argsort(D_k, 1)]`.
- **"Millions of points?"** Approximate nearest neighbours: IVF or HNSW indexes (Faiss, ScaNN), trading a little recall for orders of magnitude in speed.
- **"Cosine distance?"** L2-normalize rows first; then ranking by squared Euclidean equals ranking by cosine similarity, because \( \lVert a - b\rVert^2 = 2 - 2\cos(a, b) \).

```python
def knn_predict_chunked(X_train, y_train, X_test, k, n_classes, chunk=16):
    """Same result, peak memory O(chunk * n) instead of O(m * n)."""
    return np.concatenate([knn_predict(X_train, y_train, X_test[i:i + chunk], k, n_classes)
                           for i in range(0, len(X_test), chunk)])

assert np.array_equal(knn_predict_chunked(X_train, y_train, X_test, 5, 4), knn_predict(X_train, y_train, X_test, 5, 4))
print("chunked == unchunked")
```

> [!PITFALL] Common bugs
> - Assuming `np.argpartition(D, k - 1, axis=1)[:, :k]` is sorted nearest-first: the k indices come back in arbitrary order. Sort them if a later step (tie-breaking by nearest, printing neighbours) depends on order.
> - Not scaling features: the feature with the largest range dominates Euclidean distance. Standardize with **training** statistics.
> - Including the query itself when classifying training points (leave-one-out needs the diagonal set to `+inf`).
> - `np.bincount` on a 2-D array: it only accepts 1-D, which tempts people into a Python loop.

> [!DEEP] The curse of dimensionality, concretely
> For i.i.d. random points in high dimension, distances concentrate: the ratio between the farthest and nearest neighbour distance tends to 1 as d grows (Beyer et al., 1999), so "nearest" stops meaning much on raw features. kNN works in practice on **learned embeddings** whose intrinsic dimension is low, which is exactly how retrieval-augmented generation and recommendation candidate generation use it. The 1-NN classifier's asymptotic error is at most twice the Bayes error (Cover & Hart, 1967), a classic interview fact.

> [!REMEMBER]
> - Distances by expansion, k nearest by `argpartition`, votes by `np.add.at`.
> - Squared distances are enough for ranking; skip the sqrt.
> - Chunk the test set when \( m \cdot n \) is large.

### Check yourself
- Why argpartition instead of argsort for kNN? :: It finds the k smallest in O(n) per row without fully sorting; you only sort the k if order matters.
- How do you vote without a loop? :: np.add.at on an (m, C) count matrix with row indices broadcast against the (m, k) neighbour labels, then argmax.
- What is the memory of the vectorized approach and how do you reduce it? :: O(m·n) for the distance matrix; process the test set in chunks.
- Why must features be standardized for kNN? :: Euclidean distance is dominated by the feature with the largest scale.

### Flashcards
- kNN distance matrix? :: (A**2).sum(1)[:, None] − 2 A Bᵀ + (B**2).sum(1)[None, :], shape (m, n).
- k smallest per row in NumPy? :: np.argpartition(D, k − 1, axis=1)[:, :k] (unordered).
- 1-NN asymptotic error bound? :: At most twice the Bayes error (Cover & Hart, 1967).
- ‖a − b‖² for unit vectors? :: 2 − 2 cos(a, b), so L2 ranking equals cosine ranking after normalization.

# Drill: decision-tree split finder (Gini and entropy)
<!-- mins: 16 | tags: decision-trees, gini, entropy, vectorization -->

> [!TLDR]
> The heart of CART is finding the single best (feature, threshold) split. Sort each feature once, use **cumulative class counts** to get left/right counts at every cut in one shot, and pick the cut that maximizes impurity decrease. Never cut between equal values.

## The task

Write `best_split(X, y, n_classes, criterion)`:

- `X (n, d)` numeric features, `y (n,)` integer labels in `[0, n_classes)`.
- Return `(feature, threshold, gain)` where samples with `x[feature] <= threshold` go left, and gain is the parent impurity minus the size-weighted child impurity. Return `(None, None, 0.0)` if no split has positive gain.
- `criterion` is `"gini"` or `"entropy"`. Per feature, \( O(n \log n) \), not \( O(n^2) \).

## Think first

$$
\text{Gini}(p) = 1 - \sum_c p_c^2, \qquad H(p) = -\sum_c p_c \log_2 p_c, \qquad \text{gain} = I(\text{parent}) - \frac{n_L}{n} I(L) - \frac{n_R}{n} I(R)
$$

Here \( p_c \) is the fraction of class \( c \) in a node, \( I \) is the chosen impurity, and \( n_L, n_R \) are the child sizes.

> [!KEY] Hints
> - After sorting by feature f, the cut "after position i" puts the first i + 1 samples left. Left class counts for all cuts = `np.cumsum(onehot_sorted, axis=0)[:-1]`, shape `(n - 1, C)`; right = total minus left.
> - A cut between two equal feature values is not realizable by a threshold: mask it out.
> - Threshold = midpoint between consecutive distinct sorted values.

```diagram
{"type":"array","title":"Scanning cuts on one feature (Gini, parent = 0.5)","rows":[{"label":"x sorted","cells":[1,2,3,4,5,6]},{"label":"y","cells":[0,0,1,0,1,1]}],
 "window":{"row":1,"from":0,"to":0,"label":"gain 0.100"},
 "steps":[
  {"window":{"row":1,"from":0,"to":0,"label":"gain 0.100"},"note":"Cut at 1.5: L = [0] pure, R = [0,1,0,1,1] Gini 0.48. Weighted 5/6 · 0.48 = 0.40, gain 0.10."},
  {"window":{"row":1,"from":0,"to":1,"label":"gain 0.250"},"note":"Cut at 2.5: L = [0,0] pure, R = [1,0,1,1] Gini 0.375. Weighted 4/6 · 0.375 = 0.25, gain 0.25."},
  {"window":{"row":1,"from":0,"to":2,"label":"gain 0.056"},"note":"Cut at 3.5: both sides have Gini 4/9. Gain only 0.056."},
  {"window":{"row":1,"from":0,"to":3,"label":"gain 0.250"},"note":"Cut at 4.5: L = [0,0,1,0] Gini 0.375, R = [1,1] pure. Gain 0.25, a tie."},
  {"window":{"row":1,"from":0,"to":4,"label":"gain 0.100"},"note":"Cut at 5.5: mirror of the first cut, gain 0.10."},
  {"rows":[{"label":"x sorted","cells":[1,2,3,4,5,6]},{"label":"y","cells":[0,0,1,0,1,1],"ok":[0,1]}],"window":{"row":1,"from":0,"to":1,"label":"best: x ≤ 2.5"},"note":"argmax returns the first of the tied cuts: threshold 2.5, gain 0.25."}],
 "caption":"Each cut's left counts are a prefix sum, so all n − 1 cuts cost one cumsum."}
```

## Solution

```python
import numpy as np

def impurity(counts, criterion="gini"):
    """counts (..., C) class counts -> (...,) impurity of each count vector."""
    n = counts.sum(-1, keepdims=True)                                # (..., 1)
    p = counts / np.maximum(n, 1)                                    # (..., C); avoids 0/0
    if criterion == "gini":
        return 1.0 - (p ** 2).sum(-1)
    safe = np.where(p > 0, p, 1.0)                                   # log2(1) = 0 for empty classes
    return -(p * np.log2(safe)).sum(-1)

def best_split(X, y, n_classes, criterion="gini"):
    """X (n, d), y (n,) int -> (feature, threshold, gain); left branch is x[feature] <= threshold."""
    n, d = X.shape
    if n < 2:
        return None, None, 0.0
    Y = np.eye(n_classes)[y]                                         # (n, C) one-hot
    total = Y.sum(0)                                                 # (C,)
    parent = impurity(total, criterion)
    n_left = np.arange(1, n)                                         # (n-1,) left size per cut
    best_f, best_t, best_gain = None, None, 0.0
    for f in range(d):                                               # loop over features only
        order = np.argsort(X[:, f], kind="stable")
        xs, Ys = X[order, f], Y[order]                               # (n,), (n, C)
        left = np.cumsum(Ys, axis=0)[:-1]                            # (n-1, C) counts left of each cut
        right = total - left                                         # (n-1, C)
        child = (n_left * impurity(left, criterion)
                 + (n - n_left) * impurity(right, criterion)) / n    # (n-1,)
        gain = parent - child
        gain[xs[:-1] == xs[1:]] = -np.inf                            # cannot split equal values
        i = int(np.argmax(gain))
        if gain[i] > best_gain + 1e-12:
            best_f, best_t, best_gain = f, (xs[i] + xs[i + 1]) / 2.0, float(gain[i])
    return best_f, best_t, best_gain
```

## Tests

```python
# Hand example from the diagram.
X = np.array([[1.0], [2.0], [3.0], [4.0], [5.0], [6.0]])
y = np.array([0, 0, 1, 0, 1, 1])
f, t, g = best_split(X, y, 2)
assert (f, t) == (0, 2.5) and abs(g - 0.25) < 1e-12

# A perfectly separating second feature wins with gain = parent impurity.
X2 = np.c_[X, [0, 0, 5, 0, 5, 5]]
assert best_split(X2, y, 2)[:2] == (1, 2.5) and abs(best_split(X2, y, 2)[2] - 0.5) < 1e-12
assert abs(best_split(X2, y, 2, "entropy")[2] - 1.0) < 1e-12       # entropy of a 50/50 parent = 1 bit

# Pure node and constant feature: no split.
assert best_split(X, np.zeros(6, int), 2) == (None, None, 0.0)
assert best_split(np.ones((6, 1)), y, 2) == (None, None, 0.0)

# Brute force over every distinct threshold, with many duplicate values.
def best_gain_brute(X, y, C, criterion):
    imp = lambda lab: impurity(np.bincount(lab, minlength=C).astype(float), criterion)
    parent, best = imp(y), 0.0
    for f in range(X.shape[1]):
        v = np.unique(X[:, f])
        for t in (v[:-1] + v[1:]) / 2:
            L = X[:, f] <= t
            best = max(best, parent - (L.sum() * imp(y[L]) + (~L).sum() * imp(y[~L])) / len(y))
    return best

rng = np.random.default_rng(0)
for crit in ("gini", "entropy"):
    for _ in range(20):
        Xr, yr = rng.integers(0, 6, size=(40, 3)).astype(float), rng.integers(0, 3, 40)
        f, t, g = best_split(Xr, yr, 3, crit)
        assert abs(g - best_gain_brute(Xr, yr, 3, crit)) < 1e-12
        if f is not None:                                # the returned split really achieves g
            L = Xr[:, f] <= t
            achieved = impurity(np.bincount(yr, minlength=3).astype(float), crit) - (
                L.sum() * impurity(np.bincount(yr[L], minlength=3).astype(float), crit)
                + (~L).sum() * impurity(np.bincount(yr[~L], minlength=3).astype(float), crit)) / 40
            assert abs(achieved - g) < 1e-12
print("split finder matches brute force (gini and entropy)")
```

## Variations & follow-ups the interviewer will ask

- **"Build the whole tree."** Recurse: split, partition rows, stop at max depth, min samples, or zero gain; leaves store the majority class (or class proportions).
- **"Regression trees?"** Impurity = variance; use cumulative sums of \( y \) and \( y^2 \) to get every cut's variance in \( O(n) \) after sorting.
- **"Categorical features?"** For binary targets, sort categories by their positive rate and scan as if numeric (optimal for Gini; Breiman et al., 1984).
- **"Huge data?"** Histogram-based splits (LightGBM, XGBoost `hist`): bucket each feature into ≤ 256 bins once; scanning is \( O(\text{bins}) \) instead of \( O(n) \).
- **"Missing values?"** Learn a default direction per split (XGBoost), or surrogate splits (CART).

> [!PITFALL] Common bugs
> - Allowing cuts between equal values: the threshold then fails to separate them and the reported gain is unachievable.
> - Weighting children by 1/2 each instead of \( n_L/n \) and \( n_R/n \).
> - `0 * log(0)` = NaN in entropy: define it as 0 (mask before the log).
> - Unstable sort plus duplicates is fine for correctness, but the threshold must come from sorted **values**, not from original indices.

> [!DEEP] Gini vs entropy, and why greedy works well enough
> Gini and entropy rank splits almost identically in practice (they disagree on only a few percent of splits in Raileanu & Stoffel, 2004); Gini is cheaper (no log). Both are strictly concave in \( p \), which guarantees gain ≥ 0 for any split, which is why gain can be used as a stopping signal. Finding the optimal tree is NP-hard (Hyafil & Rivest, 1976), so CART is greedy; the weakness of greedy splits (e.g. XOR, where no single split has positive gain) is one reason ensembles of deep trees (random forests, gradient boosting) dominate on tabular data.

> [!REMEMBER]
> - Sort per feature, cumulative one-hot counts → impurity at every cut in one shot.
> - Mask cuts between equal values; threshold = midpoint of distinct neighbours.
> - Gain = parent − (n_L/n)·I(L) − (n_R/n)·I(R).

### Check yourself
- How do you get the class counts of the left child for every cut at once? :: Sort by the feature, one-hot the labels, take cumsum along samples and drop the last row.
- Why must cuts between equal feature values be skipped? :: No threshold can put one copy left and the other right, so the computed gain is unachievable.
- What are Gini and entropy for a 50/50 binary node? :: Gini 0.5, entropy 1 bit.
- What is the complexity of the split search? :: O(d · n log n) for sorting plus O(d · n · C) for the scan.

### Flashcards
- Gini impurity? :: 1 − Σ p_c²; 0 for a pure node, 0.5 for a balanced binary node.
- Entropy impurity? :: −Σ p_c log₂ p_c, with 0·log 0 := 0.
- Information gain? :: I(parent) − (n_L/n) I(L) − (n_R/n) I(R).
- Fast split search trick? :: Sort once per feature; cumsum of one-hot labels gives left counts for all cuts.
- Histogram-based split finding? :: Bin each feature into ≤ 256 buckets once, then scan bins (LightGBM / XGBoost hist).

# Drill: PCA via SVD
<!-- mins: 14 | tags: pca, svd, linear-algebra, numpy -->

> [!TLDR]
> PCA = center the data, take the SVD \( X_c = U\Sigma V^\top \), and the rows of \( V^\top \) are the principal directions. Explained variance is \( \sigma_i^2/(n-1) \). Use SVD of the data, not an eigendecomposition of \( X^\top X \), and fix the sign ambiguity so results are deterministic.

## The task

Write `pca(X, k)` returning:

- `Z (n, k)`: the projected data; `components (k, d)`: orthonormal principal directions as rows;
- `explained_variance (k,)`, `explained_variance_ratio (k,)` and the mean `(d,)`.

Also `pca_reconstruct(Z, components, mean)` mapping back to `(n, d)`.

## Think first

$$
X_c = X - \bar{x} = U \Sigma V^\top, \qquad Z = X_c V_k = U_k \Sigma_k, \qquad \lambda_i = \frac{\sigma_i^2}{n-1}
$$

Here \( \bar x \) is the column mean, \( U \) `(n, r)` and \( V \) `(d, r)` have orthonormal columns, \( \Sigma \) holds the singular values \( \sigma_i \) in decreasing order, \( V_k \) is the first k columns of \( V \), and \( \lambda_i \) is the variance along direction i.

> [!KEY] Hints
> - Always center. Without centering the first "component" points at the mean, not along the spread.
> - `np.linalg.svd(Xc, full_matrices=False)`: `U (n, r)`, `S (r,)`, `Vt (r, d)` with \( r = \min(n, d) \).
> - Singular vectors are defined up to sign. Pick a convention (largest-magnitude entry positive) so tests are stable.

```diagram
{"type":"flow","title":"PCA with shapes","nodes":[
 {"id":"x","label":"X","sub":"(n, d)","kind":"tensor","col":0,"row":0},
 {"id":"c","label":"Xc = X − mean","sub":"(n, d)","col":1,"row":0},
 {"id":"s","label":"SVD: U Σ Vᵀ","sub":"(n,r) (r,) (r,d)","col":2,"row":0,"hl":true},
 {"id":"v","label":"components = Vᵀ[:k]","sub":"(k, d)","col":2,"row":1},
 {"id":"z","label":"Z = Xc · componentsᵀ","sub":"(n, k)","col":1,"row":1},
 {"id":"r","label":"X̂ = Z · comps + mean","sub":"(n, d)","col":0,"row":1}],
 "edges":[{"from":"x","to":"c"},{"from":"c","to":"s"},{"from":"s","to":"v"},{"from":"v","to":"z"},{"from":"z","to":"r","label":"reconstruct"}],
 "caption":"Projection is a (n, d) × (d, k) product; reconstruction maps back with the transpose."}
```

```diagram
{"type":"plot","title":"Principal direction of correlated 2-D data","x":[-3,11],"y":[-2,7],"xlabel":"x₁","ylabel":"x₂","series":[
 {"label":"data","kind":"scatter","points":[[7.08,3.93],[-2.11,-0.82],[3.84,2.0],[1.86,1.28],[2.09,1.74],[2.57,1.69],[-1.04,0.36],[2.54,1.69],[1.27,1.14],[9.65,5.94],[3.45,2.44],[2.29,1.45]]},
 {"label":"PC1 through the mean (99.5% of variance)","fn":"1.903 + 0.534*(x-2.791)"}],
 "marks":[{"at":[2.791,1.903],"label":"mean"}],
 "caption":"PC1 is the direction of maximum variance through the mean; projecting onto it keeps 99.5% of the variance."}
```

## Solution

```python
import numpy as np

def pca(X, k):
    """X (n, d) -> Z (n, k), components (k, d), explained_var (k,), ratio (k,), mean (d,)."""
    n = X.shape[0]
    mean = X.mean(axis=0)                                   # (d,)
    Xc = X - mean                                           # (n, d) PCA is about spread around the mean
    U, S, Vt = np.linalg.svd(Xc, full_matrices=False)       # (n, r), (r,), (r, d)
    signs = np.sign(Vt[np.arange(len(Vt)), np.abs(Vt).argmax(1)])   # (r,) sign of largest entry
    Vt = Vt * signs[:, None]                                # deterministic orientation
    components = Vt[:k]                                     # (k, d) orthonormal rows
    Z = Xc @ components.T                                   # (n, k)
    var = S ** 2 / (n - 1)                                  # (r,) sample variance along each direction
    return Z, components, var[:k], var[:k] / var.sum(), mean

def pca_reconstruct(Z, components, mean):
    """Z (n, k), components (k, d), mean (d,) -> (n, d)."""
    return Z @ components + mean
```

## Tests

```python
rng = np.random.default_rng(0)
n, d = 300, 4
A = rng.normal(size=(d, d))
X = rng.normal(size=(n, d)) @ A + np.array([1.0, -2.0, 3.0, 0.5])    # correlated, off-center

Z, comps, var, ratio, mean = pca(X, 2)
assert Z.shape == (n, 2) and comps.shape == (2, d)
np.testing.assert_allclose(comps @ comps.T, np.eye(2), atol=1e-12)  # orthonormal rows

# Reference: eigendecomposition of the sample covariance.
evals, evecs = np.linalg.eigh(np.cov(X, rowvar=False))              # ascending order
np.testing.assert_allclose(var, evals[::-1][:2], rtol=1e-10)
np.testing.assert_allclose(np.abs(np.sum(comps * evecs[:, ::-1][:, :2].T, 1)), 1.0, atol=1e-10)  # same up to sign

# Projected coordinates are uncorrelated, with the explained variances on the diagonal.
np.testing.assert_allclose(np.cov(Z, rowvar=False), np.diag(var), atol=1e-9)

# Reconstruction: exact with k = d; with k < d the squared error = discarded singular values squared.
Zf, cf, *_ , mf = pca(X, d)
np.testing.assert_allclose(pca_reconstruct(Zf, cf, mf), X, atol=1e-10)
S = np.linalg.svd(X - X.mean(0), compute_uv=False)
err = np.sum((X - pca_reconstruct(Z, comps, mean)) ** 2)
np.testing.assert_allclose(err, np.sum(S[2:] ** 2), rtol=1e-10)

# Points on a line: one component explains everything.
t = rng.normal(size=50)
_, c1, _, r1, _ = pca(np.c_[t, 2 * t, -t], 1)
assert r1[0] > 1 - 1e-12
print("explained variance ratio:", ratio.round(3))
```

## Variations & follow-ups the interviewer will ask

- **"Why SVD and not `eig(X.T @ X)`?"** Forming \( X^\top X \) squares the condition number, so small components lose precision; SVD works on \( X_c \) directly. `eigh` (symmetric) is acceptable for well-conditioned, small d.
- **"n ≫ d or d ≫ n?"** Cost of thin SVD is \( O(n d \min(n, d)) \). For huge matrices use randomized SVD (Halko, Martinsson & Tropp, 2011) to get the top k in roughly \( O(ndk) \).
- **"How many components?"** Smallest k with cumulative explained-variance ratio ≥ 0.95, or a scree-plot elbow.
- **"Whitening?"** Divide `Z` by \( \sqrt{\lambda_i} \) so every component has unit variance.
- **"Data leakage?"** Fit the mean and components on the training split only; apply them to test data.

> [!PITFALL] Common bugs
> - Forgetting to center (or centering rows instead of columns: `X.mean(1)`).
> - Using `U` columns as components: the directions in feature space are the rows of `Vt`, not columns of `U`.
> - Dividing by n in one place and n − 1 in another, then wondering why variances differ from `np.cov` by a factor.
> - `full_matrices=True` with n = 10⁶: `U` becomes a 10⁶ × 10⁶ matrix.

> [!DEEP] Two views of the same answer
> PCA maximizes projected variance (top eigenvectors of the covariance) and equivalently minimizes squared reconstruction error among all rank-k linear projections; the Eckart–Young theorem says the truncated SVD is the best rank-k approximation in Frobenius norm, with error \( \sum_{i>k}\sigma_i^2 \), which is exactly the identity tested above. PCA is sensitive to feature scale (standardize when units differ) and to outliers (robust PCA variants exist). Linear autoencoders with squared loss learn the PCA subspace (Baldi & Hornik, 1989), a nice bridge to deep learning, and LoRA's low-rank intuition rests on the same Eckart–Young picture.

> [!REMEMBER]
> - Center, thin SVD, components = rows of `Vt`, variance = \( \sigma^2/(n-1) \).
> - Fix signs for determinism; compare to `eigh(np.cov)` up to sign.
> - Reconstruction error with k components = sum of the discarded \( \sigma_i^2 \).

### Check yourself
- Where are the principal directions in X_c = UΣVᵀ? :: The rows of Vᵀ (columns of V), in decreasing order of singular value.
- How do you get explained variance from singular values? :: σᵢ²/(n − 1).
- Why is SVD of X_c preferred over eig of XᵀX? :: Forming XᵀX squares the condition number and loses precision on small components.
- What is the squared reconstruction error when keeping k components? :: The sum of the discarded squared singular values.
- Why fix signs of components? :: Singular vectors are only defined up to sign, so results and tests would otherwise flip between runs or libraries.

### Flashcards
- PCA in four steps? :: Center; thin SVD; components = Vt[:k]; Z = Xc · componentsᵀ.
- PCA explained variance? :: S² / (n − 1); ratio = S²/ΣS².
- Eckart–Young? :: Truncated SVD is the best rank-k approximation; error = Σ_{i>k} σᵢ².
- PCA projected coordinates covariance? :: Diagonal, with the explained variances on the diagonal.
- Randomized SVD use case? :: Top-k components of a huge matrix in about O(ndk) time.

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
> - `eps` inside the square root (`sqrt(v_hat + eps)`): a different (TensorFlow-style) algorithm; small numeric differences, and it breaks a "match PyTorch" test.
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
