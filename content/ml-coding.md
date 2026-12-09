# ML coding rounds: how they work and what wins them
<!-- mins: 14 | tags: interview, method, testing, numpy -->

> [!TLDR]
> AI-lab "ML coding" rounds ask you to build a real component (attention, k-means, BPE, a backward pass) from a blank file in 30–60 minutes. You are judged less on knowing the formula and more on **shapes, numerical stability, vectorization and testing**. This track is 27 drills, each written so you can reproduce it cold.

> [!DEF] ML coding round
> A technical interview in which you implement a machine-learning component (a layer, a loss, an algorithm, a training loop) from scratch in Python, usually with NumPy or PyTorch, and show that it is correct. Unlike a data-structures round, it is graded on tensor shapes, numerical safety, speed of array code and testing.
> *Example:* "write causal self-attention in NumPy, then add a KV cache".

> [!DEF] Vectorization
> Writing array code as whole-array operations (matrix multiplies, element-wise maths, reductions) instead of explicit Python loops over elements, so the work runs inside fast compiled library code.
> *Example:* `X @ w` instead of a loop that sums `X[i, j] * w[j]` for every `i` and `j`.

> [!DEF] Broadcasting
> NumPy and PyTorch's rule for combining arrays of different shapes: dimensions are matched from the right, and any dimension of size 1 (or a missing one) is virtually stretched to match the other array, without copying data.
> *Example:* a `(3, 1)` array plus a `(4,)` array gives a `(3, 4)` array.

> [!DEF] Numerical stability
> The property of a computation that its floating-point result stays accurate for extreme inputs, instead of overflowing to infinity, underflowing to zero or producing NaN ("not a number"). It is usually achieved by rewriting the formula into an equivalent form that never builds huge or tiny intermediates.
> *Example:* computing softmax after subtracting the largest input, so `exp` never sees a value above 0.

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

> [!DEF] Invariant (in testing)
> A property that must hold for every correct output whatever the input, so it can be asserted on random data without knowing the exact answer.
> *Example:* every row of a softmax output sums to 1; a causal model's output at position 2 does not change when token 5 changes.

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

> [!DEF] Linear regression
> A model that predicts a real number as a weighted sum of the input features plus a constant, \( \hat y = x^\top w + b \), with the weights \( w \) and bias \( b \) chosen to make predictions close to the targets on training data.
> *Example:* house price \( = 3000 \times \text{area} + 50000 \).

> [!DEF] Mean squared error (MSE)
> A loss function for predicting numbers: the average over examples of (prediction minus target) squared. Squaring makes every error positive and punishes large errors much more than small ones.
> *Example:* errors 1 and 3 give MSE \( (1 + 9)/2 = 5 \).

> [!DEF] Gradient descent
> An iterative method for minimising a function: compute the slope (gradient) of the loss at the current parameters and take a small step in the opposite direction, repeating until the loss stops falling. "Full-batch" means the gradient is computed on all training examples at every step.
> *Example:* to minimise \( f(w)=w^2 \) from \( w=4 \) with step 0.1, the next \( w \) is \( 4 - 0.1\cdot 8 = 3.2 \).

> [!DEF] Least squares
> The problem of choosing parameters that minimise the sum of squared errors of a linear model; it has an exact closed-form solution, so it serves as the ground truth for gradient descent on linear regression.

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

> [!DEF] Ridge regression
> Linear regression with an extra penalty \( \lambda\lVert w\rVert^2 \) added to the loss (L2 regularization), which pulls the weights towards zero to reduce overfitting and keeps the problem solvable when features are collinear.

> [!DEF] Hessian matrix
> The square matrix of all second derivatives of a scalar function with respect to its parameters; entry \( (i, j) \) is \( \partial^2 L / \partial \theta_i \partial \theta_j \). It describes the curvature of the loss: large eigenvalues mean steep, sharply curved directions.

> [!DEF] Condition number
> For a symmetric positive matrix, the ratio of its largest to its smallest eigenvalue, \( \kappa = \lambda_{\max}/\lambda_{\min} \). A large value means the problem is stretched: some directions are steep and others flat, so gradient descent is slow and solving equations loses precision.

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

> [!DEF] Logistic regression
> A linear model for yes/no classification: it computes a weighted sum of the features, \( z = x^\top w + b \), and squashes it through the sigmoid to get the probability that the label is 1.
> *Example:* spam filter with \( P(\text{spam}) = \sigma(2\cdot\text{num\_links} - 3) \).

> [!DEF] Sigmoid function
> The S-shaped function \( \sigma(z) = 1/(1+e^{-z}) \) that maps any real number into the open interval (0, 1), with \( \sigma(0) = 0.5 \); it turns a score into a probability.

> [!DEF] Logit
> The raw, unbounded score a model outputs before it is turned into a probability; for a sigmoid output it equals the log-odds \( \log\frac{p}{1-p} \).
> *Example:* logit 0 means probability 0.5; logit 2 means about 0.88.

> [!DEF] Binary cross-entropy (BCE)
> The loss for predicting a probability \( p \) of a 0/1 label \( y \): \( -[y\log p + (1-y)\log(1-p)] \), i.e. minus the log of the probability the model gave to the true label. It is near 0 for confident correct predictions and grows without bound for confident wrong ones.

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

> [!DEF] Softmax
> A function that turns a vector of \( C \) real scores (logits) into a probability distribution over \( C \) classes: exponentiate each score, then divide by the sum of the exponentials, so outputs are positive and sum to 1 while keeping the scores' order.
> *Example:* logits [1, 2, 3] become probabilities [0.09, 0.24, 0.67].

> [!DEF] Cross-entropy loss
> The standard loss for multi-class classification: minus the log of the probability the model assigns to the correct class, averaged over examples. It is 0 when the model is certain and right, and large when it gives the true class low probability.
> *Example:* probability 0.665 on the true class gives loss \( -\ln 0.665 = 0.408 \).

> [!DEF] Log-sum-exp (LSE)
> The function \( \operatorname{LSE}(z) = \log\sum_k e^{z_k} \), a smooth version of the maximum. The log-sum-exp trick computes it stably as \( m + \log\sum_k e^{z_k - m} \) with \( m = \max_k z_k \), so no exponential overflows.

> [!DEF] One-hot vector
> A vector encoding a class label as all zeros except a single 1 at the position of that class.
> *Example:* class 2 out of 4 classes is [0, 0, 1, 0].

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

> [!DEF] Label smoothing
> A regularization technique for classification that replaces the one-hot training target with a softened one: the true class gets \( 1-\varepsilon+\varepsilon/C \) and every other class gets \( \varepsilon/C \), which discourages the model from becoming over-confident.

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

> [!DEF] k-means clustering
> An unsupervised method that splits \( n \) unlabelled points into \( k \) groups, each represented by a center point, so that the total squared distance from every point to its own group's center is as small as possible.
> *Example:* grouping customers by (age, spend) into 3 segments.

> [!DEF] Lloyd's algorithm
> The standard way to run k-means: repeat two steps until nothing changes: assign each point to its nearest center, then move each center to the mean of the points assigned to it. It always converges, but only to a local optimum that depends on the starting centers.

> [!DEF] k-means++ initialization
> A way to choose k-means' starting centers: pick the first uniformly at random, then pick each next one at random with probability proportional to its squared distance from the nearest center already chosen, so the starting centers tend to be spread out.

> [!DEF] Inertia (within-cluster sum of squares)
> The quantity k-means minimises: the sum, over all points, of the squared distance to the center of the cluster the point is assigned to. Lower means tighter clusters.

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

> [!DEF] k-nearest neighbours (kNN)
> A "lazy" learning method with no training step: it stores the labelled training points and predicts for a new point by finding the k training points closest to it (usually by Euclidean distance) and taking their majority label (classification) or average value (regression).
> *Example:* with k = 3, if the 3 closest emails are spam, spam, not-spam, predict spam.

> [!DEF] Partial sort (argpartition)
> An operation that finds the k smallest elements of an array without fully sorting it, in linear time on average; `np.argpartition` returns their indices, with the k smallest placed first but in no guaranteed order among themselves.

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

> [!DEF] Approximate nearest neighbour search (ANN)
> Finding points that are very probably among the closest to a query, using a prebuilt index (for example clusters to probe, or a navigable graph) instead of comparing against every stored point, trading a little accuracy (recall) for a large speed-up.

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

> [!DEF] Decision tree (CART)
> A model that predicts by asking a sequence of yes/no questions of the form "is feature \( f \le t \)?", each answer sending the example down one branch until a leaf gives the prediction. CART (Classification And Regression Trees) is the standard algorithm that grows such a binary tree greedily, choosing the best single split at each node.

> [!DEF] Gini impurity
> A measure of how mixed the class labels in a node are: the probability that two labels drawn at random (with replacement) from the node differ, \( 1 - \sum_c p_c^2 \). It is 0 for a pure node and 0.5 for a 50/50 two-class node.

> [!DEF] Entropy
> A measure of uncertainty of a class distribution, \( -\sum_c p_c \log_2 p_c \) bits: the average number of yes/no questions needed to identify a random label. It is 0 for a pure node and 1 bit for a 50/50 two-class node.

> [!DEF] Information gain (impurity decrease)
> How much a split reduces impurity: the parent node's impurity minus the size-weighted average impurity of the two children. The best split is the one with the largest gain.
> *Example:* parent Gini 0.5, children of sizes 2 and 4 with Gini 0 and 0.375 give gain \( 0.5 - \tfrac{4}{6}\cdot 0.375 = 0.25 \).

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

> [!DEF] Principal component analysis (PCA)
> A linear dimensionality-reduction method: it finds an ordered set of perpendicular directions (principal components) along which the centered data varies most, and represents each point by its coordinates along the first \( k \) of them.
> *Example:* 2-D points lying near a line are summarised by one number each, their position along that line.

> [!DEF] Singular value decomposition (SVD)
> A factorization of any matrix as \( X = U\Sigma V^\top \): \( U \) and \( V \) have orthonormal columns (perpendicular unit vectors) and \( \Sigma \) is diagonal with non-negative "singular values" in decreasing order. It says every linear map is a rotation, then an axis-wise stretch, then another rotation.

> [!DEF] Explained variance ratio
> The fraction of the data's total variance captured by one principal component: that component's variance divided by the sum over all components. Summing it over the first \( k \) components tells you how much information a \( k \)-dimensional projection keeps.
> *Example:* ratios [0.90, 0.07, 0.03] mean 2 components keep 97% of the variance.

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

> [!DEF] Gradient checking
> A test for hand-written backward passes: estimate each partial derivative numerically by nudging one input up and down by a tiny amount and measuring how the output changes, then compare these estimates with the analytic gradient your code computes.

> [!DEF] Central difference
> A finite-difference estimate of a derivative that evaluates the function on both sides of the point, \( (f(x+\varepsilon) - f(x-\varepsilon))/2\varepsilon \). Its error shrinks like \( \varepsilon^2 \), much faster than the one-sided \( (f(x+\varepsilon) - f(x))/\varepsilon \), whose error shrinks like \( \varepsilon \).
> *Example:* for \( f(x)=x^2 \) at \( x=3 \) with \( \varepsilon=0.1 \): \( (9.61 - 8.41)/0.2 = 6 \), the exact derivative.

> [!DEF] Vector-Jacobian product (VJP)
> What a layer's backward pass actually computes: given the gradient of the final loss with respect to the layer's output (\( dy \)), return the gradient with respect to its input, \( dx = J^\top dy \), where the Jacobian \( J \) is the matrix of all partial derivatives of outputs with respect to inputs. \( J \) itself is never built.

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

> [!DEF] Multilayer perceptron (MLP)
> A neural network made of a stack of fully connected (linear) layers, \( XW + b \), with a non-linear activation function between them; without the non-linearity the stack would collapse into a single linear map.

> [!DEF] Backpropagation
> The algorithm that computes the gradient of the loss with respect to every parameter of a network by applying the chain rule layer by layer from the loss back to the input, reusing values cached during the forward pass. Its cost is a small constant multiple of one forward pass.

> [!DEF] Rectified linear unit (ReLU)
> The activation function \( \text{ReLU}(h) = \max(h, 0) \): it passes positive values unchanged and outputs 0 for negative ones. Its derivative is 1 where \( h > 0 \) and 0 elsewhere, so in the backward pass it acts as an on/off mask.

> [!DEF] Pre-activation
> A layer's value just before the non-linearity is applied (here \( h = XW_1 + b_1 \)); the value after it (\( a = \text{ReLU}(h) \)) is called the activation.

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

> [!DEF] He initialization
> A rule for setting a layer's starting weights at random from a normal distribution with mean 0 and variance \( 2/D \), where \( D \) is the number of inputs to the layer; designed for ReLU networks so that the size of activations stays roughly constant from layer to layer.

- **"Why He initialization?"** ReLU zeroes half the inputs, so variance \( 2/D \) keeps activation variance roughly constant across layers (He et al., 2015).
- **"Write it in PyTorch."** `nn.Sequential(nn.Linear(D, H), nn.ReLU(), nn.Linear(H, C))` + `F.cross_entropy`; `weight_decay` replaces the reg term (note `nn.Linear` stores `W` as `(out, in)`).

> [!PITFALL] Common bugs
> - `dW1 = dh @ X` or `X @ dh`: shape errors at best, silent nonsense for square shapes. Derive the order from shapes.
> - Using `a > 0` vs `h > 0` for the mask: equivalent for ReLU (and leaky ReLU), but for GELU or SiLU the derivative must be computed from the pre-activation `h`.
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

> [!DEF] 2-D convolution (conv2d)
> A neural-network layer that slides a small grid of learned weights (a filter or kernel) across an image and, at each position, outputs the weighted sum of the input values under it, summed over all input channels; each filter produces one output channel. The same weights are reused at every position.
> *Example:* a 3×3 filter with +1s on the left column and −1s on the right responds strongly to vertical edges.

> [!DEF] Stride and padding
> Two settings of a convolution: the stride is how many pixels the filter moves between output positions (stride 2 roughly halves the output size), and padding is the number of rows and columns of zeros added around the input border so that edge pixels are covered and the output size can be controlled.

> [!DEF] im2col
> A technique that turns a convolution into one matrix multiplication: copy every input patch that a filter covers (its receptive field) into a column of a large matrix, reshape the filters into rows, and multiply. It trades extra memory for the speed of highly optimized matrix-multiply code.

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

> [!DEF] General matrix multiply (GEMM)
> The standard library routine that computes \( C \leftarrow \alpha AB + \beta C \) for dense matrices. It is the most heavily optimized operation on CPUs and GPUs, so rewriting other operations (such as convolution) as one GEMM usually makes them much faster.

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

> [!DEF] Max pooling
> A parameter-free downsampling layer in convolutional networks: it slides a small window (e.g. 2×2) over each channel of a feature map and outputs only the largest value in each window, shrinking the spatial size while keeping the strongest responses.

> [!DEF] Argmax
> The position (index) of the largest element rather than the value itself; on ties, NumPy and PyTorch return the first such position.
> *Example:* argmax of [3, 7, 7, 1] is 1.

> [!DEF] Scatter-add
> An array operation that adds values into a target array at given indices, accumulating correctly when the same index appears several times. In NumPy it is `np.add.at(target, indices, values)`; the plain `target[indices] += values` silently keeps only one contribution per repeated index.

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

> [!DEF] Batch normalization (BatchNorm)
> A neural-network layer that, during training, standardizes each feature (or each channel, for images) using the mean and variance of that feature across the examples in the current mini-batch (the small group of examples processed together in one training step), then applies a learned per-feature scale \( \gamma \) and shift \( \beta \). It makes deep networks train faster and more reliably.

> [!DEF] Running statistics
> Exponential moving averages of the batch mean and variance that BatchNorm keeps during training (e.g. new = 0.9·old + 0.1·batch value). At evaluation time they replace the batch statistics, so a prediction no longer depends on which other examples share its batch.

> [!DEF] Train mode vs eval mode
> The two behaviours of layers such as BatchNorm and dropout: in train mode they use randomness or batch statistics and update internal state; in eval (inference) mode they are deterministic and frozen. In PyTorch you switch with `model.train()` and `model.eval()`.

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
> Let \( s = 1/\sqrt{\sigma^2 + \varepsilon} \) and \( g_i = d\hat x_i \). Then \( \partial \hat x_i/\partial x_j = s(\delta_{ij} - \tfrac1N) - \tfrac{s}{N}\hat x_i \hat x_j \): the first term is through the centering, the second through the variance (because \( \partial\sigma^2/\partial x_j = \tfrac{2}{N}(x_j - \mu) \) and \( \partial s/\partial \sigma^2 = -\tfrac12 s^3 \)). Summing \( dx_j = \sum_i g_i\,\partial\hat x_i/\partial x_j \) gives the formula. Two sanity checks follow: \( \sum_j dx_j = 0 \) (adding a constant to a feature does nothing) and \( \sum_j dx_j \hat x_j \approx 0 \) (scaling a feature does nothing; exactly 0 when \( \varepsilon = 0 \)). Why BN helps optimization is debated: the original "internal covariate shift" story (Ioffe & Szegedy, 2015) was challenged by Santurkar et al. (2018), who argue it smooths the loss landscape.

> [!REMEMBER]
> - Train: batch stats + running-average update; eval: running stats only.
> - dx = s/N · (N·dx̂ − Σdx̂ − x̂·Σ(dx̂·x̂)), with dx̂ = dy·γ.
> - Conv BN: per channel over (N, H, W).

### Check yourself
- Over which axes does BatchNorm compute statistics for (N, D) and for (N, C, H, W)? :: Axis 0 (per feature) for (N, D); axes (0, 2, 3) (per channel) for (N, C, H, W).
- What does PyTorch's momentum = 0.1 mean for running stats? :: running = 0.9·running + 0.1·batch_stat, with the unbiased variance for running_var.
- Why is dout·γ·inv_std the wrong training-mode gradient? :: It ignores that μ and σ² depend on x; it is only correct in eval mode.
- Name two invariants of the BatchNorm input gradient. :: Each column of dx sums to 0, and Σ dx ⊙ x̂ = 0 per column (up to the small ε term).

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

> [!DEF] Layer normalization (LayerNorm)
> A normalization layer that standardizes each example (in a transformer, each token's feature vector) separately: subtract the mean of its \( D \) features, divide by their standard deviation, then apply a learned per-feature scale \( \gamma \) and shift \( \beta \). It uses no batch statistics, so it behaves the same in training and inference.

> [!DEF] Root mean square normalization (RMSNorm)
> A simpler variant of LayerNorm that skips the mean subtraction and the shift: it divides each feature vector by its root mean square \( \sqrt{\operatorname{mean}(x^2)} \) and multiplies by a learned per-feature gain. It is cheaper and is standard in modern large language models.
> *Example:* the row [3, 4] has root mean square \( \sqrt{(9+16)/2} \approx 3.54 \), so it becomes about [0.85, 1.13] before the gain.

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

> [!DEF] Mixed-precision training
> Training with most tensors and matrix multiplies in a 16-bit floating-point format (float16 or bfloat16, "bf16") for speed and memory, while keeping numerically sensitive parts (master weights, reductions such as norms, softmax and losses) in 32-bit float.

- **"Mixed precision?"** Compute the statistics in float32 even when activations are bf16; variance of large-magnitude activations overflows or loses precision in half precision.
- **"QK-norm?"** Applying LayerNorm or RMSNorm to queries and keys per head stabilizes attention logits in large models (e.g. used in some recent LLMs and ViT-22B).

> [!PITFALL] Common bugs
> - `keepdims` missing: `(B, T, D) - (B, T)` raises, or silently mis-broadcasts when the sizes happen to line up (e.g. B = T = D).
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

> [!DEF] Dropout
> A regularization technique (a way to reduce overfitting) for neural networks: during training, each activation is independently set to zero with probability \( p \), so the network cannot rely on any single unit; at inference nothing is dropped.

> [!DEF] Inverted dropout
> The standard way to implement dropout: the activations that survive are multiplied by \( 1/(1-p) \) during training, so each output's expected value equals its input and the layer can simply be the identity at inference.
> *Example:* with \( p = 0.5 \), the input [1, 2, 3] might become [2, 0, 6].

> [!DEF] Bernoulli random variable
> A random variable that equals 1 with probability \( q \) and 0 otherwise, like a biased coin flip; a dropout keep-mask is a grid of independent Bernoulli variables with \( q = 1 - p \).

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

> [!DEF] Exponential moving average (EMA)
> A running average that gives recent values more weight: \( m_t = \beta\, m_{t-1} + (1-\beta)\, x_t \) with \( \beta \) between 0 and 1. Older values fade by a factor \( \beta \) per step, so it roughly averages the last \( 1/(1-\beta) \) values.
> *Example:* with \( \beta = 0.9 \) it behaves like an average over about the last 10 steps.

> [!DEF] Adam optimizer
> A gradient-based optimization algorithm that keeps, for every parameter, an EMA of its gradient (momentum, \( m \)) and an EMA of its squared gradient (\( v \)), and steps by \( m/\sqrt{v} \), so each weight gets its own automatically scaled step size of roughly the learning rate.

> [!DEF] Weight decay
> A regularization method that shrinks every weight towards zero by a small fraction at each training step, \( \theta \leftarrow \theta(1 - \text{lr}\cdot\lambda) \). For plain gradient descent it is equivalent to adding an L2 penalty \( \tfrac{\lambda}{2}\lVert\theta\rVert^2 \) to the loss; for adaptive optimizers such as Adam it is not.

> [!DEF] AdamW
> Adam with decoupled weight decay: the decay is applied directly to the weights, separately from Adam's per-weight scaled gradient step, instead of being added to the gradient as an L2 term. It is the default optimizer for training transformers.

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

> [!DEF] Gradient clipping
> A safeguard against exploding updates: before the optimizer step, if the combined length (L2 norm) of all gradients exceeds a threshold, every gradient is scaled down by the same factor so that the norm equals the threshold; the direction is unchanged.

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

# Drill: scaled dot-product attention with a causal mask
<!-- mins: 18 | tags: attention, transformers, masking, numpy -->

> [!TLDR]
> Attention is three lines: scores \( QK^\top/\sqrt{d} \), a masked row-wise softmax, and a weighted sum of \( V \). The interview is won on the details: which axis the softmax runs over, the \( \sqrt{d} \), a causal mask that keeps the diagonal, rows that are fully masked, and a test proving the future cannot leak into the past.

> [!DEF] Scaled dot-product attention
> The core operation of transformers: each query vector scores every key vector by their dot product divided by \( \sqrt{d} \), a softmax turns each query's scores into weights that sum to 1, and the output for that query is the weighted average of the value vectors.
> *Example:* if a query's weights over 2 keys are [0.25, 0.75] and their values are 1 and 5, the output is 4.

> [!DEF] Query, key and value (Q, K, V)
> The three learned linear projections of the input tokens used by attention: a query describes what a position is looking for, a key describes what a position offers to be matched against, and a value is the information a position passes on when it is attended to.

> [!DEF] Causal mask
> A boolean pattern applied to attention scores before the softmax that lets each position attend only to itself and earlier positions, never later ones; masked scores are set to \( -\infty \) so they get weight exactly 0. It is what lets a language model be trained to predict the next token without seeing it.
## The task

Write `attention(Q, K, V, mask=None)` in NumPy.

- `Q (B, Tq, d)`, `K (B, Tk, d)`, `V (B, Tk, dv)`; `mask` is boolean, broadcastable to `(B, Tq, Tk)`, **True = may attend**.
- Return the output `(B, Tq, dv)` and the attention weights `(B, Tq, Tk)`.
- Write `causal_mask(Tq, Tk)` that also works when `Tq < Tk` (new queries appended after cached keys).
- A fully masked row must give a zero output, not NaN.

## Think first

$$
\text{Attention}(Q,K,V) = \operatorname{softmax}\!\left(\frac{QK^\top}{\sqrt{d}} + M\right)V, \qquad M_{ij} = \begin{cases} 0 & \text{query } i \text{ may see key } j \\ -\infty & \text{otherwise} \end{cases}
$$

Here \( Q, K, V \) are the query, key and value matrices, \( d \) is the query/key width, and \( M \) is the additive mask; the softmax runs along each **row** (over keys), so each query gets a probability distribution over the keys it may see.

> [!KEY] Hints
> - Scores are `Q @ K.swapaxes(-1, -2)`: shape `(B, Tq, Tk)`. Softmax over the **last** axis (keys).
> - Causal: query \( i \) sits at absolute position \( i + (T_k - T_q) \), so it sees keys \( j \le i + T_k - T_q \): `np.tril(ones, k=Tk - Tq)`. With \( T_q = T_k \) this keeps the diagonal: a token always sees itself.
> - Masking with \( -\infty \) then subtracting the row max gives `-inf - (-inf) = NaN` on a fully masked row. Replace a non-finite row max by 0 and guard the zero denominator.
> - The test that matters: change tokens after position \( t \); outputs at positions \( \le t \) must not move.

```diagram
{"type":"flow","title":"Attention, with shapes","nodes":[
 {"id":"q","label":"Q","sub":"(B, Tq, d)","kind":"tensor","col":0,"row":0},
 {"id":"k","label":"K","sub":"(B, Tk, d)","kind":"tensor","col":0,"row":1},
 {"id":"v","label":"V","sub":"(B, Tk, dv)","kind":"tensor","col":0,"row":2},
 {"id":"s","label":"S = QKᵀ/√d","sub":"(B, Tq, Tk)","col":1,"row":0.5},
 {"id":"m","label":"mask → −∞","sub":"(B, Tq, Tk)","col":2,"row":0.5},
 {"id":"p","label":"P = softmax(S, axis=−1)","sub":"rows sum to 1","col":2,"row":1.5,"hl":true},
 {"id":"o","label":"O = P V","sub":"(B, Tq, dv)","col":1,"row":2}],
 "edges":[{"from":"q","to":"s"},{"from":"k","to":"s"},{"from":"s","to":"m"},{"from":"m","to":"p"},{"from":"p","to":"o"},{"from":"v","to":"o"}],
 "caption":"Only the softmax is non-linear; it runs over keys (the last axis), once per query row."}
```

```diagram
{"type":"matrix","title":"One head, T = 3: scores → masked → weights","rows":["q0","q1","q2"],"cols":["k0","k1","k2"],"digits":2,"scale":"heat",
 "values":[[1.0,2.0,0.5],[0.0,1.0,3.0],[1.0,1.0,1.0]],
 "steps":[
  {"values":[[1.0,2.0,0.5],[0.0,1.0,3.0],[1.0,1.0,1.0]],"note":"Raw scaled scores QKᵀ/√d: every query can see every key."},
  {"values":[[1.0,null,null],[0.0,1.0,null],[1.0,1.0,1.0]],"hl":[[0,0],[1,1],[2,2]],"note":"Causal mask: keys after the query become −∞ (blank). The diagonal stays: a token sees itself."},
  {"values":[[1.0,null,null],[0.27,0.73,null],[0.33,0.33,0.33]],"hl":[[1,1]],"note":"Row-wise softmax over the surviving keys: each row sums to 1, masked entries get exactly 0."}],
 "caption":"Masking happens before the softmax, so masked keys get weight exactly zero and the rest renormalize."}
```

## Solution

```python
import numpy as np

def causal_mask(Tq, Tk):
    """(Tq, Tk) bool, True = may attend. Query i is at absolute position i + Tk - Tq."""
    return np.tril(np.ones((Tq, Tk), dtype=bool), k=Tk - Tq)

def masked_softmax(S, mask=None):
    """Softmax over the last axis; masked (False) entries get weight 0; fully masked rows -> all 0."""
    if mask is not None:
        S = np.where(mask, S, -np.inf)                      # (B, Tq, Tk)
    m = S.max(axis=-1, keepdims=True)                       # (B, Tq, 1)
    m = np.where(np.isfinite(m), m, 0.0)                    # fully masked row: avoid -inf - (-inf) = NaN
    e = np.exp(S - m)                                       # exp(-inf) = 0 exactly
    z = e.sum(axis=-1, keepdims=True)                       # (B, Tq, 1)
    return e / np.where(z == 0, 1.0, z)

def attention(Q, K, V, mask=None):
    """Q (B, Tq, d), K (B, Tk, d), V (B, Tk, dv), mask bool broadcastable to (B, Tq, Tk), True = keep."""
    assert Q.shape[-1] == K.shape[-1] and K.shape[-2] == V.shape[-2]
    d = Q.shape[-1]
    S = Q @ K.swapaxes(-1, -2) / np.sqrt(d)                 # (B, Tq, Tk)
    P = masked_softmax(S, mask)                             # (B, Tq, Tk)
    return P @ V, P                                         # (B, Tq, dv), (B, Tq, Tk)
```

## Tests

```python
def attention_loop(Q, K, V, mask):
    """Slow reference: one query at a time, plain Python softmax over the visible keys."""
    B, Tq, d = Q.shape
    out = np.zeros((B, Tq, V.shape[-1]))
    for b in range(B):
        for i in range(Tq):
            keep = [j for j in range(K.shape[1]) if mask[i, j]]
            if not keep:
                continue
            s = np.array([Q[b, i] @ K[b, j] / np.sqrt(d) for j in keep])
            w = np.exp(s - s.max()); w /= w.sum()
            out[b, i] = sum(wj * V[b, j] for wj, j in zip(w, keep))
    return out

# 1. Hand example, d = 1: query 1 sees keys with scores [0, ln 3] -> weights [0.25, 0.75].
Q = np.array([[[1.0], [1.0]]])                              # (1, 2, 1)
K = np.array([[[0.0], [np.log(3.0)]]])                      # (1, 2, 1)
V = np.array([[[1.0], [5.0]]])                              # (1, 2, 1)
O, P = attention(Q, K, V, causal_mask(2, 2))
np.testing.assert_allclose(P[0], [[1, 0], [0.25, 0.75]], atol=1e-12)
np.testing.assert_allclose(O[0, :, 0], [1.0, 4.0], atol=1e-12)      # 0.25*1 + 0.75*5 = 4

# 2. Random batch vs the loop reference, including Tq < Tk (queries after a cache of keys).
rng = np.random.default_rng(0)
for Tq, Tk in [(5, 5), (2, 6)]:
    Q, K, V = rng.normal(size=(3, Tq, 8)), rng.normal(size=(3, Tk, 8)), rng.normal(size=(3, Tk, 4))
    M = causal_mask(Tq, Tk)
    O, P = attention(Q, K, V, M)
    np.testing.assert_allclose(O, attention_loop(Q, K, V, M), atol=1e-12)
    np.testing.assert_allclose(P.sum(-1), 1.0, atol=1e-12)
    assert np.all(P[:, ~M] == 0)                            # masked weights are exactly zero

# 3. Causality: changing the future (positions >= 3) leaves outputs at positions < 3 unchanged.
X = rng.normal(size=(1, 6, 8))
O1, _ = attention(X, X, X, causal_mask(6, 6))
X2 = X.copy(); X2[:, 3:] = rng.normal(size=(1, 3, 8))
O2, _ = attention(X2, X2, X2, causal_mask(6, 6))
np.testing.assert_allclose(O1[:, :3], O2[:, :3], atol=1e-14)
assert not np.allclose(O1[:, 3:], O2[:, 3:])

# 4. Stability: huge scores, and a fully masked row (e.g. a query with only padding keys).
O, P = attention(1e4 * rng.normal(size=(1, 3, 4)), rng.normal(size=(1, 3, 4)), rng.normal(size=(1, 3, 2)))
assert np.isfinite(O).all()
pad = np.array([[True, True, False], [False, False, False]])        # row 1 sees nothing
O, P = attention(rng.normal(size=(1, 2, 4)), rng.normal(size=(1, 3, 4)), rng.normal(size=(1, 3, 2)), pad)
assert np.isfinite(O).all() and np.all(O[0, 1] == 0) and np.all(P[0, 1] == 0)
print("attention: hand example, loop reference, causality, stability ok")
```

## Variations & follow-ups the interviewer will ask

- **"Now the backward pass."** With \( O = PV \) and \( P = \operatorname{softmax}(S) \): \( dV = P^\top dO \), \( dP = dO\,V^\top \), \( dS = P \odot (dP - \operatorname{rowsum}(dP \odot P)) \), \( dQ = dS\,K/\sqrt{d} \), \( dK = dS^\top Q/\sqrt{d} \). Code and gradient check below.
- **"Why divide by \( \sqrt{d} \)?"** For independent unit-variance entries, \( q\cdot k \) has variance \( d \). Without the scale, large \( d \) pushes the softmax into a near one-hot regime with vanishing gradients (Vaswani et al., 2017).
- **"Padding plus causal?"** Combine with AND: `mask = causal_mask(T, T)[None] & key_is_real[:, None, :]` giving `(B, T, T)`.

> [!DEF] FlashAttention
> A GPU implementation of exact attention that never stores the full \( T \times T \) score matrix: it processes keys in small blocks held in fast on-chip memory, keeping a running maximum and running sum per query row (an "online softmax"). The result is the same as ordinary attention, but with far less memory traffic and \( O(T) \) instead of \( O(T^2) \) extra memory.

- **"Complexity?"** \( O(T_q T_k d) \) time and an \( O(T_q T_k) \) score matrix per head; FlashAttention (Dao et al., 2022) avoids materializing it by tiling with an online softmax.

```python
def attention_backward(Q, K, V, P, dO):
    """Gradients of O = softmax(QK^T/sqrt(d) + mask) V. P are the saved weights (masked entries are 0)."""
    d = Q.shape[-1]
    dV = P.swapaxes(-1, -2) @ dO                            # (B, Tk, dv)
    dP = dO @ V.swapaxes(-1, -2)                            # (B, Tq, Tk)
    dS = P * (dP - (dP * P).sum(-1, keepdims=True))         # (B, Tq, Tk) softmax Jacobian-vector product
    dQ = dS @ K / np.sqrt(d)                                # (B, Tq, d)
    dK = dS.swapaxes(-1, -2) @ Q / np.sqrt(d)               # (B, Tk, d)
    return dQ, dK, dV

def num_grad(f, x, eps=1e-6):
    g = np.zeros_like(x)
    for i in np.ndindex(x.shape):
        old = x[i]
        x[i] = old + eps; fp = f()
        x[i] = old - eps; fm = f()
        x[i] = old
        g[i] = (fp - fm) / (2 * eps)
    return g

Q, K, V = rng.normal(size=(2, 4, 3)), rng.normal(size=(2, 4, 3)), rng.normal(size=(2, 4, 2))
R = rng.normal(size=(2, 4, 2))                              # loss = sum(O * R), so dO = R
M = causal_mask(4, 4)
O, P = attention(Q, K, V, M)
dQ, dK, dV = attention_backward(Q, K, V, P, R)
for name, x, g in [("dQ", Q, dQ), ("dK", K, dK), ("dV", V, dV)]:
    num = num_grad(lambda: np.sum(attention(Q, K, V, M)[0] * R), x)
    np.testing.assert_allclose(g, num, atol=1e-7, err_msg=name)
print("attention backward matches finite differences")
```

> [!PITFALL] Common bugs
> - Softmax over axis 0 or 1 instead of the key axis: rows no longer sum to 1, and test 2 fails.
> - `np.triu(ones, k=1)` used as the **keep** mask (it is the **block** mask), or `tril(..., k=-1)`: each token can no longer see itself.
> - Mixing mask conventions: here True = keep. PyTorch's `F.scaled_dot_product_attention` also uses True = keep for boolean masks, but `nn.MultiheadAttention` uses True = **block**.
> - Masking by multiplying weights by 0 **after** the softmax: rows stop summing to 1. Mask scores before.
> - Using a finite fill like `-1e9` in float16: it overflows to `-inf` anyway; prefer `-inf` plus the NaN guard, or `torch.finfo(dtype).min`.

> [!DEEP] Why the \( dS \) formula, and what FlashAttention changes
> Each row of \( P \) is a softmax, whose Jacobian is \( \operatorname{diag}(p) - pp^\top \). Multiplying a row gradient \( g = dP_i \) by it gives \( p \odot g - p\,(p^\top g) = p \odot (g - p\cdot g) \): the term subtracted is one scalar per row, which is exactly the `rowsum(dP * P)` in the code. FlashAttention computes the forward pass in key blocks while keeping a running max \( m \) and running sum \( \ell \) per row (the online softmax of Milakov & Gimelshein, 2018), rescaling the partial output whenever the max grows. In the backward pass it recomputes \( P \) blockwise from the saved \( m, \ell \) instead of storing the \( T\times T \) matrix, and it uses \( \operatorname{rowsum}(dP\odot P) = \operatorname{rowsum}(dO \odot O) \), which needs only \( O(T) \) memory. The arithmetic is identical up to rounding; the win is memory traffic.

> [!REMEMBER]
> - Scores `(B, Tq, Tk)`, scale \( 1/\sqrt{d} \), mask before softmax, softmax over keys (last axis).
> - Causal keep-mask: `np.tril(ones((Tq, Tk)), k=Tk - Tq)`; the diagonal is kept.
> - Test causality by perturbing the future; guard fully masked rows against NaN.

### Check yourself
- What is the shape of the attention score matrix for Q (B, Tq, d) and K (B, Tk, d)? :: (B, Tq, Tk): one row of scores per query, one column per key.
- Why divide the scores by √d? :: q·k has variance d for unit-variance entries; scaling keeps the softmax out of its saturated, near-one-hot regime.
- How do you build a causal keep-mask when there are more keys than queries (a KV cache)? :: np.tril(ones((Tq, Tk)), k=Tk − Tq), because query i is at absolute position i + Tk − Tq.
- How do you test that attention is causal? :: Change inputs at positions ≥ t and assert outputs at positions < t are unchanged.
- Why can a fully masked row produce NaN, and how do you avoid it? :: The row max is −∞ and −∞ − (−∞) = NaN; replace a non-finite max by 0 and guard the zero sum.

### Flashcards
- Scaled dot-product attention? :: softmax(QKᵀ/√d + mask) V, softmax over the key axis.
- Softmax backward (row-wise)? :: dS = P ⊙ (dP − rowsum(dP ⊙ P)).
- Attention backward: dQ, dK, dV? :: dV = Pᵀ dO, dQ = dS K/√d, dK = dSᵀ Q/√d, with dP = dO Vᵀ.
- Bool mask meaning in F.scaled_dot_product_attention vs nn.MultiheadAttention? :: SDPA: True = attend; nn.MultiheadAttention: True = blocked.
- Attention cost per head? :: O(Tq·Tk·d) time, O(Tq·Tk) memory for scores (FlashAttention avoids storing them).

# Drill: multi-head attention in PyTorch
<!-- mins: 18 | tags: attention, multi-head, pytorch, transformers -->

> [!TLDR]
> Multi-head attention projects \( x \) to Q, K, V once, **splits the channel dimension into heads** with a reshape plus a transpose, runs attention per head in one batched matmul, then merges the heads and applies an output projection. The bugs live in the reshapes: `view` in the wrong order mixes heads silently.

> [!DEF] Multi-head attention (MHA)
> A layer that runs several attention operations ("heads") in parallel on different learned projections of the same input, then concatenates their outputs and mixes them with a final linear projection. Each head can learn a different pattern, e.g. one attends to the previous word and another to the subject of the sentence.

> [!DEF] Attention head
> One of the parallel attention computations inside multi-head attention. With model width \( C \) and \( H \) heads, each head works on its own contiguous slice of \( d_h = C/H \) channels of the query, key and value projections.
> *Example:* \( C = 768 \) with 12 heads gives \( d_h = 64 \) channels per head.

> [!DEF] Padding mask (key padding mask)
> A boolean mask marking which positions in a batch of sequences are filler tokens, added only so that sequences of different lengths fit one rectangular tensor; attention is blocked from using those positions as keys.
## The task

Implement `MultiHeadAttention(d_model, n_heads)` as an `nn.Module` without `nn.MultiheadAttention`.

- `forward(x, causal=True, key_padding_mask=None)`: `x (B, T, C)`, `key_padding_mask (B, T)` bool with **True = padding**.
- One fused `Linear(C, 3C)` for Q, K, V and one `Linear(C, C)` output projection.
- Prove it matches `torch.nn.MultiheadAttention` with the same weights.

## Think first

$$
\text{head}_h = \operatorname{softmax}\!\left(\frac{Q_h K_h^\top}{\sqrt{d_h}} + M\right)V_h, \qquad \text{MHA}(x) = \operatorname{concat}(\text{head}_1, \dots, \text{head}_H)\,W_O
$$

Here \( H \) is the number of heads, \( d_h = C/H \) the width per head, \( Q_h, K_h, V_h \) are the slices of the projections belonging to head \( h \), and \( W_O \) mixes the concatenated heads back into \( C \) channels.

> [!KEY] Hints
> - Split heads: `(B, T, C) → view(B, T, H, dh) → transpose(1, 2) → (B, H, T, dh)`. The channel axis is split **where it lives** (last), then heads move next to the batch.
> - Merge: `transpose(1, 2) → (B, T, H, dh) → reshape(B, T, C)`. After a transpose the tensor is not contiguous, so use `reshape` (or `.contiguous().view`).
> - Masks broadcast as `(1, 1, T, T)` for causal and `(B, 1, 1, T)` for padding.
> - Parameters: \( 4C^2 + 4C \) (three input projections and one output, each with bias).

```diagram
{"type":"flow","title":"Multi-head attention, with shapes","nodes":[
 {"id":"x","label":"x","sub":"(B, T, C)","kind":"tensor","col":0,"row":0},
 {"id":"qkv","label":"Linear(C, 3C)","sub":"(B, T, 3C)","col":1,"row":0},
 {"id":"split","label":"split + view + transpose","sub":"3 × (B, H, T, dh)","col":2,"row":0,"hl":true},
 {"id":"att","label":"softmax(QKᵀ/√dh + M) V","sub":"(B, H, T, dh)","col":2,"row":1},
 {"id":"merge","label":"transpose + reshape","sub":"(B, T, C)","col":1,"row":1},
 {"id":"o","label":"Linear(C, C)","sub":"(B, T, C)","col":0,"row":1}],
 "edges":[{"from":"x","to":"qkv"},{"from":"qkv","to":"split"},{"from":"split","to":"att"},{"from":"att","to":"merge"},{"from":"merge","to":"o"}],
 "caption":"Heads are just a batch dimension: one batched matmul runs all H heads at once."}
```

```diagram
{"type":"array","title":"Channels of one token, C = 6, H = 2","rows":[{"label":"q","cells":["c0","c1","c2","c3","c4","c5"]}],
 "steps":[
  {"rows":[{"label":"q","cells":["c0","c1","c2","c3","c4","c5"]}],"note":"The projection gives each token C = 6 query channels."},
  {"rows":[{"label":"q","cells":["c0","c1","c2","c3","c4","c5"],"hl":[0,1,2]}],"window":{"row":0,"from":0,"to":2,"label":"head 0"},"note":"view(B, T, H, dh): head 0 owns the first dh = 3 contiguous channels..."},
  {"rows":[{"label":"q","cells":["c0","c1","c2","c3","c4","c5"],"ok":[3,4,5]}],"window":{"row":0,"from":3,"to":5,"label":"head 1"},"note":"...and head 1 the next 3. Then transpose(1, 2) moves H before T."},
  {"rows":[{"label":"q","cells":["c0","c1","c2","c3","c4","c5"],"bad":[0,1,2,3,4,5]}],"note":"Bug: view(B, H, T, dh) directly reinterprets memory, so a 'head' gets channels from different tokens. No error, wrong model."}],
 "caption":"A head is a contiguous slice of the channel axis of each token, never a slice across tokens."}
```

## Solution

```python
import math
import torch
import torch.nn as nn
import torch.nn.functional as F

class MultiHeadAttention(nn.Module):
    def __init__(self, d_model, n_heads):
        super().__init__()
        assert d_model % n_heads == 0
        self.h, self.dh = n_heads, d_model // n_heads
        self.qkv = nn.Linear(d_model, 3 * d_model)          # fused Q, K, V projection
        self.proj = nn.Linear(d_model, d_model)              # output projection W_O

    def forward(self, x, causal=True, key_padding_mask=None):
        B, T, C = x.shape                                    # (B, T, C)
        q, k, v = self.qkv(x).split(C, dim=-1)               # 3 x (B, T, C)
        q, k, v = (t.view(B, T, self.h, self.dh).transpose(1, 2) for t in (q, k, v))  # (B, H, T, dh)
        att = q @ k.transpose(-2, -1) / math.sqrt(self.dh)   # (B, H, T, T)
        keep = torch.ones(T, T, dtype=torch.bool, device=x.device)
        if causal:
            keep = keep.tril()                               # (T, T), diagonal kept
        keep = keep.view(1, 1, T, T)
        if key_padding_mask is not None:
            keep = keep & ~key_padding_mask.view(B, 1, 1, T) # (B, 1, T, T); True in kpm = padding
        att = att.masked_fill(~keep, float("-inf"))
        att = torch.softmax(att, dim=-1)                     # (B, H, T, T); NaN only for fully masked rows
        y = att @ v                                          # (B, H, T, dh)
        y = y.transpose(1, 2).reshape(B, T, C)               # (B, T, C) merge heads
        return self.proj(y)                                  # (B, T, C)
```

## Tests

```python
torch.manual_seed(0)
B, T, C, H = 2, 5, 12, 3
mha = MultiHeadAttention(C, H).double()
x = torch.randn(B, T, C, dtype=torch.float64)

# 1. Matches nn.MultiheadAttention with copied weights (its in_proj packs Q, K, V in the same order).
ref = nn.MultiheadAttention(C, H, batch_first=True).double()
with torch.no_grad():
    ref.in_proj_weight.copy_(mha.qkv.weight); ref.in_proj_bias.copy_(mha.qkv.bias)
    ref.out_proj.weight.copy_(mha.proj.weight); ref.out_proj.bias.copy_(mha.proj.bias)
block = torch.ones(T, T, dtype=torch.bool).triu(1)          # nn.MultiheadAttention: True = BLOCKED
y_ref, _ = ref(x, x, x, attn_mask=block, need_weights=False)
torch.testing.assert_close(mha(x), y_ref)

# 2. Matches F.scaled_dot_product_attention (bool mask there: True = ATTEND).
q, k, v = mha.qkv(x).split(C, dim=-1)
q, k, v = (t.view(B, T, H, C // H).transpose(1, 2) for t in (q, k, v))
y_sdpa = F.scaled_dot_product_attention(q, k, v, attn_mask=~block)
torch.testing.assert_close(mha(x), mha.proj(y_sdpa.transpose(1, 2).reshape(B, T, C)))
torch.testing.assert_close(mha(x), mha.proj(F.scaled_dot_product_attention(q, k, v, is_causal=True).transpose(1, 2).reshape(B, T, C)))

# 3. Per-head loop reference: each head only uses its own dh-channel slice.
def mha_loop(m, x):
    q, k, v = m.qkv(x).split(C, dim=-1)
    heads = []
    for h in range(H):
        s = slice(h * m.dh, (h + 1) * m.dh)
        a = q[..., s] @ k[..., s].transpose(-2, -1) / math.sqrt(m.dh)       # (B, T, T)
        a = a.masked_fill(block, float("-inf")).softmax(-1)
        heads.append(a @ v[..., s])                                          # (B, T, dh)
    return m.proj(torch.cat(heads, dim=-1))
torch.testing.assert_close(mha(x), mha_loop(mha, x))

# 4. Causality and padding.
x2 = x.clone(); x2[:, 3:] = torch.randn(B, T - 3, C, dtype=torch.float64)
torch.testing.assert_close(mha(x)[:, :3], mha(x2)[:, :3])
pad = torch.tensor([[False] * T, [False, False, False, True, True]])        # batch 1: last 2 are padding
xp = x.clone(); xp[1, 3:] = 100.0                                            # garbage in the padded slots
y1, y2 = mha(x, key_padding_mask=pad), mha(xp, key_padding_mask=pad)
torch.testing.assert_close(y1[1, :3], y2[1, :3])                             # real tokens ignore padding

# 5. Parameter count 4C^2 + 4C.
assert sum(p.numel() for p in mha.parameters()) == 4 * C * C + 4 * C
print("MHA: matches nn.MultiheadAttention, SDPA, per-head loop; causal; padding; params ok")
```

## Variations & follow-ups the interviewer will ask

> [!DEF] Grouped-query attention (GQA)
> A variant of multi-head attention in which several query heads share one key head and one value head (e.g. 32 query heads but 8 key/value heads). It shrinks the memory needed to store keys and values during generation with little quality loss; with a single shared key/value head it is called multi-query attention (MQA).

> [!DEF] Cross-attention
> Attention in which the queries come from one sequence and the keys and values from another, e.g. a translation decoder attending to the encoded source sentence; in self-attention all three come from the same sequence.

- **"Use the fused kernel."** Replace the four attention lines with `F.scaled_dot_product_attention(q, k, v, is_causal=True)`; it dispatches to FlashAttention or memory-efficient kernels when available.
- **"Grouped-query attention (GQA)."** Use `H_kv < H` key/value heads; project K, V to `H_kv * dh`, then `repeat_interleave(H // H_kv, dim=1)` before the matmul (Ainslie et al., 2023). Multi-query attention is \( H_{kv} = 1 \). Both shrink the KV cache by \( H / H_{kv} \).
- **"Cross-attention."** Q comes from the decoder `x`, K and V from the encoder output `(B, S, C)`; scores become `(B, H, T, S)` and there is no causal mask.
- **"Return the attention weights."** Keep `att` (`(B, H, T, T)`); note that the fused kernels do not materialize it.

> [!PITFALL] Common bugs
> - `x.view(B, H, T, dh)` instead of `view(B, T, H, dh).transpose(1, 2)`: same shape, scrambled heads. Test 3 catches it.
> - `y.transpose(1, 2).view(B, T, C)`: raises "view size is not compatible" because the tensor is not contiguous; `reshape` copies when needed.
> - Scaling by \( \sqrt{C} \) instead of \( \sqrt{d_h} \): attention becomes too flat as heads get narrower.
> - Inverting a mask convention when switching between `nn.MultiheadAttention` (True = block) and SDPA (True = attend).
> - A left-padded row whose query is itself padding has every key masked under causal + padding: softmax gives NaN there. Mask the loss at padded positions, or use a finite fill.

> [!DEEP] Why several heads, and what they cost
> One head produces a single convex combination of values per query, so it can attend sharply to one thing or blur several. \( H \) heads of width \( C/H \) cost the same FLOPs as one head of width \( C \) (the projections are identical in size, the score matmuls sum to the same total) but give \( H \) independent attention patterns; trained models show heads specialising (previous-token heads, induction heads; Olsson et al., 2022). Many heads can be pruned with little loss (Michel et al., 2019), which motivated MQA (Shazeer, 2019) and GQA: at inference the bottleneck is reading the KV cache from memory, and sharing K/V across query heads divides that traffic. A subtle point when matching PyTorch: `nn.MultiheadAttention` returns head-**averaged** weights by default (`average_attn_weights=True`) and uses `need_weights=True`, which disables the fused fast path.

> [!REMEMBER]
> - Split: `view(B, T, H, dh).transpose(1, 2)`; merge: `transpose(1, 2).reshape(B, T, C)`.
> - Scale by \( \sqrt{d_h} \); causal mask `(1, 1, T, T)`, padding mask `(B, 1, 1, T)`.
> - Test against a per-head loop and against `nn.MultiheadAttention` with copied weights.

### Check yourself
- How do you split (B, T, C) into heads? :: view(B, T, H, dh) then transpose(1, 2) to get (B, H, T, dh).
- Why does .view after transpose fail when merging heads? :: The transposed tensor is not contiguous; use reshape or .contiguous().view.
- How many parameters does an MHA layer with biases have? :: 4C² + 4C (Q, K, V and output projections).
- What does True mean in a bool mask for nn.MultiheadAttention vs F.scaled_dot_product_attention? :: nn.MultiheadAttention: blocked; SDPA: allowed to attend.
- What does GQA change and why? :: Fewer K/V heads shared by groups of query heads, shrinking the KV cache and memory traffic at inference.

### Flashcards
- MHA head split shape sequence? :: (B, T, C) → (B, T, H, dh) → transpose → (B, H, T, dh).
- MHA scale factor? :: 1/√dh with dh = C/H, not 1/√C.
- MHA parameter count (with biases)? :: 4C² + 4C.
- Padding mask broadcast shape in MHA? :: (B, 1, 1, T) over keys.
- GQA / MQA? :: Share K/V across groups of query heads (MQA: one K/V head); cache shrinks by H/H_kv.
- Silent MHA reshape bug? :: x.view(B, H, T, dh) without transpose: same shape, heads mix tokens.

# Drill: a transformer decoder block (pre-norm) in PyTorch
<!-- mins: 20 | tags: transformers, gpt, pytorch, residual, layernorm -->

> [!TLDR]
> A GPT-style block is two residual sublayers: \( x \leftarrow x + \text{Attn}(\text{LN}(x)) \), then \( x \leftarrow x + \text{MLP}(\text{LN}(x)) \). Stack \( L \) of them between token + position embeddings and a final LayerNorm + tied output head, and you have a language model. Prove it works three ways: initial loss \( \approx \ln V \), strict causality, and overfitting one batch.

> [!DEF] Decoder-only transformer (GPT-style model)
> A language-model architecture made of a stack of identical blocks, each containing causal self-attention and an MLP, that reads a sequence of tokens and outputs, at every position, a probability distribution over the next token. GPT, Llama and most modern LLMs use it.

> [!DEF] Residual connection
> A shortcut that adds a sublayer's input to its output, \( x \leftarrow x + f(x) \), so the sublayer only has to learn a change to \( x \). The running sum that flows through all blocks is called the residual stream; the identity path lets gradients reach early layers easily.

> [!DEF] Pre-norm vs post-norm
> Two places to put LayerNorm in a residual block. Pre-norm normalizes the sublayer's input, \( x + f(\text{LN}(x)) \), leaving the residual stream untouched (GPT-2 onwards); post-norm normalizes after the addition, \( \text{LN}(x + f(x)) \) (the original 2017 Transformer). Pre-norm trains deep stacks more stably.

> [!DEF] Token and position embedding
> Learned lookup tables that turn integers into vectors: the token embedding maps each vocabulary id to a \( C \)-dimensional vector, and the position embedding maps each position \( 0, 1, 2, \dots \) to another vector; adding them gives the transformer's input, which knows both what each token is and where it is.
## The task

> [!DEF] Weight tying
> Reusing the token-embedding matrix \( E \) (shape \( V \times C \)) as the weights of the output layer, so logits are \( x E^\top \). It removes \( V \cdot C \) parameters and links how a token is read in with how it is predicted.

> [!DEF] Gaussian error linear unit (GELU)
> A smooth activation function, \( \text{GELU}(x) = x\,\Phi(x) \) where \( \Phi \) is the standard normal cumulative distribution; it behaves like ReLU for large \( |x| \) but curves smoothly near 0 and lets small negative values through. It is the usual activation in GPT-style MLPs.

1. `Block(C, H)`: pre-norm causal self-attention + MLP (`C → 4C → C`, GELU), both residual.
2. `TinyGPT(V, C, H, L, T_max)`: embeddings, `L` blocks, final LayerNorm, output head tied to the token embedding; `forward(idx, targets=None)` returns logits `(B, T, V)` and the mean cross-entropy.
3. Tests that prove it is a correct causal LM.

## Think first

> [!KEY] Hints
> - **Pre-norm** (GPT-2 onward): normalize the sublayer **input**, add the output to the untouched residual stream. The stream itself is only normalized once, by the final LayerNorm.
> - Positions: `pos = arange(T)`, `x = tok_emb(idx) + pos_emb(pos)`: `(B, T, C) + (T, C)` broadcasts.
> - Next-token loss: logits at position \( t \) predict `idx[t + 1]`. Either the caller passes shifted targets, or you shift inside. Say which.
> - Sanity numbers: with small init the logits are near 0, so the initial loss is \( \ln V \). A block has \( 12C^2 + 13C \) parameters.

```diagram
{"type":"stack","title":"Decoder-only LM, bottom to top","layers":[
 {"label":"logits = LN_f(x) · Eᵀ","sub":"(B, T, V), tied","tag":"out"},
 {"label":"x = x + MLP(LN₂(x))","sub":"C → 4C → C, GELU"},
 {"label":"x = x + CausalAttn(LN₁(x))","sub":"H heads","hl":true},
 {"label":"⋮  L blocks"},
 {"label":"x = E[idx] + P[0..T−1]","sub":"(B, T, C)","tag":"in"}],
 "side":[{"label":"one block","from":1,"to":2}],
 "caption":"The residual stream x flows straight up; each sublayer reads a normalized copy and writes an additive update."}
```

```diagram
{"type":"flow","title":"Inside one pre-norm block","nodes":[
 {"id":"x","label":"x","sub":"(B, T, C)","kind":"tensor","col":0,"row":0},
 {"id":"ln1","label":"LayerNorm","col":1,"row":0},
 {"id":"att","label":"causal MHA","sub":"(B, T, C)","col":2,"row":0},
 {"id":"p1","label":"+","kind":"op","col":2,"row":1,"hl":true},
 {"id":"ln2","label":"LayerNorm","col":1,"row":1},
 {"id":"mlp","label":"MLP 4C","col":1,"row":2},
 {"id":"p2","label":"+","kind":"op","col":2,"row":2},
 {"id":"y","label":"x'","sub":"(B, T, C)","kind":"tensor","col":0,"row":2}],
 "edges":[{"from":"x","to":"ln1"},{"from":"ln1","to":"att"},{"from":"att","to":"p1"},{"from":"x","to":"p1","style":"dashed","label":"residual","bend":40},{"from":"p1","to":"ln2"},{"from":"ln2","to":"mlp"},{"from":"mlp","to":"p2"},{"from":"p1","to":"p2","style":"dashed"},{"from":"p2","to":"y"}],
 "caption":"Dashed lines are the identity paths: gradients reach early layers without passing through any LayerNorm."}
```

## Solution

```python
import math
import torch
import torch.nn as nn
import torch.nn.functional as F

class CausalSelfAttention(nn.Module):
    def __init__(self, C, H):
        super().__init__()
        self.H = H
        self.qkv = nn.Linear(C, 3 * C)
        self.proj = nn.Linear(C, C)

    def forward(self, x):
        B, T, C = x.shape
        q, k, v = (t.view(B, T, self.H, C // self.H).transpose(1, 2)
                   for t in self.qkv(x).split(C, dim=-1))                  # 3 x (B, H, T, dh)
        y = F.scaled_dot_product_attention(q, k, v, is_causal=True)       # (B, H, T, dh)
        return self.proj(y.transpose(1, 2).reshape(B, T, C))              # (B, T, C)

class Block(nn.Module):
    def __init__(self, C, H):
        super().__init__()
        self.ln1, self.ln2 = nn.LayerNorm(C), nn.LayerNorm(C)
        self.attn = CausalSelfAttention(C, H)
        self.mlp = nn.Sequential(nn.Linear(C, 4 * C), nn.GELU(), nn.Linear(4 * C, C))

    def forward(self, x):                                                  # (B, T, C)
        x = x + self.attn(self.ln1(x))                                     # pre-norm residual
        x = x + self.mlp(self.ln2(x))
        return x

class TinyGPT(nn.Module):
    def __init__(self, V, C, H, L, T_max):
        super().__init__()
        self.tok = nn.Embedding(V, C)
        self.pos = nn.Embedding(T_max, C)
        self.blocks = nn.ModuleList(Block(C, H) for _ in range(L))
        self.ln_f = nn.LayerNorm(C)
        self.head = nn.Linear(C, V, bias=False)
        self.head.weight = self.tok.weight                                 # weight tying: one (V, C) matrix
        for name, p in self.named_parameters():                            # GPT-2 style init
            if p.dim() >= 2:
                std = 0.02 / math.sqrt(2 * L) if name.endswith(("proj.weight", "mlp.2.weight")) else 0.02
                nn.init.normal_(p, 0.0, std)                               # residual writers scaled down
            elif name.endswith("bias"):
                nn.init.zeros_(p)

    def forward(self, idx, targets=None):
        B, T = idx.shape
        assert T <= self.pos.num_embeddings
        x = self.tok(idx) + self.pos(torch.arange(T, device=idx.device))  # (B, T, C)
        for blk in self.blocks:
            x = blk(x)                                                     # (B, T, C)
        logits = self.head(self.ln_f(x))                                   # (B, T, V)
        loss = None
        if targets is not None:                                            # targets already shifted: (B, T)
            loss = F.cross_entropy(logits.reshape(-1, logits.size(-1)), targets.reshape(-1))
        return logits, loss
```

## Tests

```python
torch.manual_seed(0)
V, C, H, L, T = 20, 32, 4, 2, 16

# 1. Parameter count of one block: 12 C^2 + 13 C.
blk = Block(C, H)
assert sum(p.numel() for p in blk.parameters()) == 12 * C * C + 13 * C

# 2. Strict causality via the Jacobian: output at t must not depend on input at t' > t.
blk = blk.double()
x = torch.randn(1, 6, C, dtype=torch.float64)
J = torch.autograd.functional.jacobian(blk, x)                    # (1, 6, C, 1, 6, C)
dep = J[0, :, :, 0, :, :].abs().sum(dim=(1, 3))                   # (6, 6): [t_out, t_in]
assert torch.all(dep.triu(1) == 0) and torch.all(dep.diagonal() > 0)

# 3. Initial loss ~ ln V, then overfit one fixed batch (the model can memorize 2 sequences).
model = TinyGPT(V, C, H, L, T)
data = torch.randint(0, V, (2, T + 1))
idx, targets = data[:, :-1], data[:, 1:]                          # shift: predict the next token
_, loss0 = model(idx, targets)
assert abs(loss0.item() - math.log(V)) < 0.1, loss0.item()
opt = torch.optim.AdamW(model.parameters(), lr=3e-3, weight_decay=0.0)
for step in range(300):
    _, loss = model(idx, targets)
    opt.zero_grad(set_to_none=True)
    loss.backward()
    opt.step()
assert loss.item() < 0.05, loss.item()

# 4. Tied head: one shared tensor, and the logits use it.
assert model.head.weight.data_ptr() == model.tok.weight.data_ptr()
print(f"block params ok, causal Jacobian ok, loss {loss0.item():.3f} (ln V = {math.log(V):.3f}) -> {loss.item():.4f}")
```

## Variations & follow-ups the interviewer will ask

> [!DEF] SwiGLU
> A gated MLP used in LLaMA-style transformers: two parallel linear projections of the input are computed, one is passed through the SiLU activation \( z\,\sigma(z) \) and multiplied element-wise with the other (the "gate"), and a third linear layer maps the result back to width \( C \).

- **"Post-norm vs pre-norm?"** The original Transformer used post-norm, `x = LN(x + sublayer(x))`. It needs learning-rate warmup to train deep stacks; pre-norm keeps an identity path from output to input and trains stably (Xiong et al., 2020).
- **"Make it LLaMA-style."** RMSNorm instead of LayerNorm, RoPE instead of learned positions, SwiGLU MLP `W2(silu(W1 x) * W3 x)` with hidden size about \( \tfrac{8}{3}C \) (keeps parameters equal to the 4C GELU MLP), no biases.
- **"Add dropout."** After the attention softmax, after each sublayer output (before the residual add), and on the embeddings; call `model.eval()` at inference.
- **"Generate text."** Loop: crop context to `T_max`, take `logits[:, -1]`, sample, append. Each step recomputes everything; the KV-cache drill removes that cost.
- **"How many parameters does GPT-2 small have?"** \( L=12, C=768, V=50257, T=1024 \): \( 12\cdot(12C^2+13C) + VC + TC + 2C \approx 124\text{M} \) with the head tied.

```python
gpt2 = 12 * (12 * 768**2 + 13 * 768) + 50257 * 768 + 1024 * 768 + 2 * 768
print(f"GPT-2 small parameters: {gpt2 / 1e6:.1f}M")              # 124.4M
assert 124e6 < gpt2 < 125e6
```

> [!PITFALL] Common bugs
> - Not shifting targets: the model learns to copy the current token, the loss drops to ~0, and generation is garbage.
> - `x = self.ln1(x); x = x + self.attn(x)`: the residual now carries the normalized stream, which is a different (and worse) architecture.
> - Forgetting the final LayerNorm in a pre-norm model: the residual stream's scale grows with depth and the logits blow up.
> - Tying weights by copying values (`head.weight.data = tok.weight.data.clone()`) instead of sharing the Parameter: they diverge after one step.
> - Positions as `arange(T_max)` instead of `arange(T)`: a shape error, or worse, a broadcast when `T_max == 1`.

> [!DEEP] What the residual stream view buys you
> Because every sublayer only **adds** to \( x \), the final representation is a sum of the embedding and every sublayer's output; the gradient of the loss with respect to any block's output is the same \( \partial L/\partial x_L \) plus contributions from later blocks. This is why pre-norm trains without warmup tricks and why scaling the residual-writing projections by \( 1/\sqrt{2L} \) at init (GPT-2) keeps the stream's variance roughly constant with depth: \( 2L \) additive writes of variance \( \sigma^2 \) give total variance \( 2L\sigma^2 \). The interpretability literature builds on the same view (Elhage et al., 2021): attention heads read from and write to subspaces of a shared stream. The cost of pre-norm is that later layers' contributions get relatively smaller as the stream grows, one motivation for variants such as sandwich norm, DeepNorm (Wang et al., 2022) and QK-norm in large models.

> [!REMEMBER]
> - Pre-norm block: `x += attn(ln1(x)); x += mlp(ln2(x))`; final LayerNorm before the head.
> - Block parameters \( 12C^2 + 13C \); initial loss \( \approx \ln V \).
> - Three tests: causal Jacobian is lower-triangular, initial loss \( \ln V \), loss → 0 when overfitting one batch.

### Check yourself
- Write the two lines of a pre-norm block. :: x = x + attn(ln1(x)); x = x + mlp(ln2(x)).
- Why should the initial cross-entropy of a fresh LM be about ln V? :: Small init makes logits near zero, so the prediction is nearly uniform over V tokens.
- How many parameters are in one GPT block with biases? :: 12C² + 13C (attention 4C² + 4C, MLP 8C² + 5C, two LayerNorms 4C).
- How do you test causality of a whole block? :: Compute the Jacobian of outputs w.r.t. inputs and check that output t has zero dependence on inputs t' > t.
- Why is overfitting a single batch a useful test? :: A correct model and training loop can drive the loss near zero on a tiny fixed batch; if it cannot, there is a bug.

### Flashcards
- Pre-norm vs post-norm? :: Pre: x + f(LN(x)), stable deep training; post: LN(x + f(x)), needs warmup.
- GPT block parameter count? :: 12C² + 13C.
- Weight tying? :: Output head shares the (V, C) token-embedding matrix.
- LLaMA-style block changes? :: RMSNorm, RoPE, SwiGLU MLP (~8/3·C hidden), no biases.
- GPT-2 residual init trick? :: Scale std of residual-writing projections by 1/√(2L).
- LM sanity checks? :: Initial loss ≈ ln V; overfit one batch to ~0; causal Jacobian lower-triangular.

# Drill: rotary position embeddings (RoPE)
<!-- mins: 16 | tags: rope, positional-encoding, transformers, numpy -->

> [!TLDR]
> RoPE encodes position by **rotating** each pair of query/key channels by an angle proportional to the token's position, with a different frequency per pair. Because rotations compose, the dot product of a rotated query and key depends only on their **relative** offset. Implement it in both common layouts (interleaved and half-split) and prove the relative property with a test.

> [!DEF] Positional encoding
> Any mechanism that tells a transformer where each token sits in the sequence. Attention by itself treats its inputs as an unordered set, so without position information "dog bites man" and "man bites dog" would look the same.

> [!DEF] Rotary position embedding (RoPE)
> A positional encoding that, instead of adding a position vector, rotates each pair of query and key channels by an angle equal to the token's position times a fixed per-pair frequency. Because rotations compose, the attention score between two tokens then depends on their relative distance, not their absolute positions.
> *Example:* a pair with frequency 1 at position 3 is rotated by 3 radians.

> [!DEF] Interleaved vs half-split layout (RoPE)
> Two conventions for which channels form a rotated pair: interleaved pairs neighbours \( (x_0, x_1), (x_2, x_3), \dots \) (RoFormer paper, Meta's LLaMA code), while half-split pairs channel \( i \) with channel \( i + d/2 \) (GPT-NeoX, Hugging Face). They are equivalent up to a fixed reordering of channels, but weights trained with one break under the other.
## The task

Write `rope(x, pos, base=10000)` in NumPy.

- `x (..., T, d)` with `d` even (queries or keys of any batch/head layout), `pos (T,)` integer positions.
- Use the half-split ("rotate-half") layout used by GPT-NeoX and Hugging Face LLaMA. Also write the interleaved layout of the RoFormer paper, and show the two agree up to a channel permutation.

## Think first

For pair \( i \in \{0, \dots, d/2 - 1\} \) at position \( m \):

$$
\theta_i = \text{base}^{-2i/d}, \qquad \begin{pmatrix} x'_a \\ x'_b \end{pmatrix} = \begin{pmatrix} \cos m\theta_i & -\sin m\theta_i \\ \sin m\theta_i & \cos m\theta_i \end{pmatrix}\begin{pmatrix} x_a \\ x_b \end{pmatrix}
$$

Here \( \theta_i \) is the rotation speed of pair \( i \) (pair 0 turns 1 radian per position, the last pair very slowly), and \( (x_a, x_b) \) are the two channels of the pair: \( (x_{2i}, x_{2i+1}) \) in the interleaved layout, \( (x_i, x_{i+d/2}) \) in the half-split layout.

> [!KEY] Hints
> - Precompute `angles = pos[:, None] * theta[None, :]`: shape `(T, d/2)`; cos and sin of it are the whole "embedding".
> - Half-split trick: \( x' = x \odot \cos + \operatorname{rotate\_half}(x) \odot \sin \) with `rotate_half(x) = concat(-x2, x1)` and cos/sin repeated as `[c, c]`.
> - Relative property: \( \langle R_m q, R_n k\rangle = \langle q, R_{n-m} k\rangle \), so shifting both positions by the same amount changes nothing. That is the test.
> - Apply to Q and K only, never V, after the head split.

```diagram
{"type":"plot","title":"One query pair rotated at positions m = 0..3","x":[-1.2,1.2],"y":[-1.2,1.2],
 "series":[{"label":"fast pair θ = 1","points":[[0,0],[1,0]],"kind":"line"},{"label":"slow pair θ = 0.1","points":[[0,0],[1,0]],"kind":"line","style":"dashed"}],
 "steps":[
  {"series":[{"label":"fast pair θ = 1","points":[[0,0],[1,0]],"kind":"line"},{"label":"slow pair θ = 0.1","points":[[0,0],[1,0]],"kind":"line","style":"dashed"}],"note":"m = 0: no rotation; RoPE is the identity at position 0."},
  {"series":[{"label":"fast pair θ = 1","points":[[0,0],[0.540,0.841]],"kind":"line"},{"label":"slow pair θ = 0.1","points":[[0,0],[0.995,0.100]],"kind":"line","style":"dashed"}],"note":"m = 1: the fast pair turns 1 rad, the slow pair 0.1 rad."},
  {"series":[{"label":"fast pair θ = 1","points":[[0,0],[-0.416,0.909]],"kind":"line"},{"label":"slow pair θ = 0.1","points":[[0,0],[0.980,0.199]],"kind":"line","style":"dashed"}],"note":"m = 2: fast pairs resolve nearby positions, slow pairs barely move."},
  {"series":[{"label":"fast pair θ = 1","points":[[0,0],[-0.990,0.141]],"kind":"line"},{"label":"slow pair θ = 0.1","points":[[0,0],[0.955,0.296]],"kind":"line","style":"dashed"}],"note":"m = 3: lengths never change; only angles encode position."}],
 "caption":"Each channel pair is a clock hand turning at its own speed; together they encode position at many scales."}
```

```diagram
{"type":"bars","title":"Wavelength 2π/θᵢ of pair i (d = 64, base 10000)","unit":"tokens","log":true,"items":[
 {"label":"i = 0","value":6.28},{"label":"i = 8","value":62.8},{"label":"i = 16","value":628},{"label":"i = 24","value":6283},{"label":"i = 31","value":47117,"hl":true}],
 "caption":"Wavelengths span 6 to about 47,000 tokens, a geometric progression like the sinusoidal encoding."}
```

## Solution

```python
import numpy as np

def rope_angles(pos, d, base=10000.0):
    """pos (T,) -> angles (T, d/2) with angles[m, i] = pos[m] * base^(-2i/d)."""
    assert d % 2 == 0
    theta = base ** (-np.arange(0, d, 2) / d)              # (d/2,)
    return np.asarray(pos, dtype=float)[:, None] * theta[None, :]

def rotate_half(x):
    x1, x2 = np.split(x, 2, axis=-1)                         # (..., d/2) each
    return np.concatenate([-x2, x1], axis=-1)                # (..., d)

def rope(x, pos, base=10000.0):
    """Half-split layout (GPT-NeoX / HF LLaMA). x (..., T, d), pos (T,)."""
    ang = rope_angles(pos, x.shape[-1], base)                # (T, d/2)
    cos = np.concatenate([np.cos(ang)] * 2, axis=-1)         # (T, d) = [c, c]
    sin = np.concatenate([np.sin(ang)] * 2, axis=-1)         # (T, d)
    return x * cos + rotate_half(x) * sin                    # broadcasts over leading dims

def rope_interleaved(x, pos, base=10000.0):
    """Interleaved layout (RoFormer / Meta LLaMA reference): pairs (2i, 2i+1) as complex numbers."""
    ang = rope_angles(pos, x.shape[-1], base)                # (T, d/2)
    xc = x[..., 0::2] + 1j * x[..., 1::2]                    # (..., T, d/2) complex
    yc = xc * np.exp(1j * ang)                               # rotate each pair by its angle
    out = np.empty_like(x)
    out[..., 0::2], out[..., 1::2] = yc.real, yc.imag
    return out
```

## Tests

```python
rng = np.random.default_rng(0)

# 1. Hand example: d = 2 means theta_0 = 1, so position 1 rotates (1, 0) by 1 radian.
np.testing.assert_allclose(rope(np.array([[1.0, 0.0]]), [1]), [[np.cos(1), np.sin(1)]], atol=1e-15)

# 2. Position 0 is the identity, and norms are preserved everywhere.
x = rng.normal(size=(2, 4, 7, 16))                           # (B, H, T, d)
pos = np.arange(7)
np.testing.assert_allclose(rope(x, pos)[..., 0, :], x[..., 0, :], atol=1e-15)
np.testing.assert_allclose(np.linalg.norm(rope(x, pos), axis=-1), np.linalg.norm(x, axis=-1), atol=1e-12)

# 3. Matches an explicit block-rotation matrix (the slow reference).
def rope_matrix(m, d, base=10000.0):
    R = np.zeros((d, d))
    for i in range(d // 2):
        a = m * base ** (-2 * i / d)
        j, k = i, i + d // 2                                 # half-split pair
        R[j, j], R[j, k], R[k, j], R[k, k] = np.cos(a), -np.sin(a), np.sin(a), np.cos(a)
    return R
v = rng.normal(size=16)
np.testing.assert_allclose(rope(v[None], [5])[0], rope_matrix(5, 16) @ v, atol=1e-12)

# 4. Relative property: <rope(q, m), rope(k, n)> depends only on n - m.
q, k = rng.normal(size=16), rng.normal(size=16)
def score(m, n):
    return rope(q[None], [m])[0] @ rope(k[None], [n])[0]
np.testing.assert_allclose(score(3, 10), score(103, 110), atol=1e-10)
np.testing.assert_allclose(score(3, 10), score(0, 7), atol=1e-10)
assert not np.isclose(score(3, 10), score(3, 11))

# 5. Interleaved == half-split after permuting channels (even ones first, then odd ones).
perm = np.concatenate([np.arange(0, 16, 2), np.arange(1, 16, 2)])
np.testing.assert_allclose(rope_interleaved(x, pos)[..., perm], rope(x[..., perm], pos), atol=1e-12)
print("RoPE: hand, identity at 0, norms, matrix reference, relative property, layouts ok")
```

## Variations & follow-ups the interviewer will ask

- **"With a KV cache?"** Rotate each key once, at its absolute position, **before** caching it; a new query at position \( t \) uses `pos = [t]`. Never re-rotate cached keys.
- **"Extend the context window."** Position interpolation (Chen et al., 2023) divides positions by the extension factor; NTK-aware scaling raises the base; YaRN (Peng et al., 2023) scales frequency bands differently. LLaMA 3 uses base 500,000 for long contexts.
- **"Loading a checkpoint from the other layout?"** Permute the rows of \( W_Q \) and \( W_K \) per head (what the HF LLaMA conversion script does); outputs are then identical, by test 5.
- **"Partial rotary?"** Some models (GPT-J, GPT-NeoX) rotate only the first fraction of each head's dims and leave the rest position-free.
- **"Cost?"** Elementwise, \( O(BHTd) \); cos/sin tables of shape `(T_max, d/2)` are precomputed once and cached.

> [!PITFALL] Common bugs
> - Mixing layouts: weights trained with interleaved pairs, code that rotates halves. No error, degraded model.
> - Applying RoPE before the head split with `d = C`: frequencies then span the full width instead of each head's `dh`.
> - Rotating V, or rotating Q but not K: the relative property disappears.
> - Positions restarting at 0 for each decoding step with a KV cache: every new token thinks it is first.
> - Computing angles in float16 for long contexts: `pos * theta` loses precision at large positions; compute in float32 or higher.

> [!DEEP] Why rotations give relative positions
> Write a pair as a complex number \( z = x_a + i\,x_b \). RoPE maps \( z \mapsto z\,e^{i m\theta} \). The real dot product of two pairs is \( \operatorname{Re}(z_q \bar z_k) \), so after rotation it becomes \( \operatorname{Re}(z_q \bar z_k\, e^{i(m-n)\theta}) \): only the offset \( m - n \) survives (Su et al., 2021, RoFormer). Unlike additive sinusoidal embeddings, nothing is added to the content vector, so the content and position terms do not interfere, and the scheme works unchanged with a KV cache. The frequency spread matters: high-frequency pairs distinguish nearby tokens but alias over long ranges, low-frequency pairs carry coarse long-range position. Context extension methods work by keeping the low-frequency pairs inside the angle range seen in training; extrapolating beyond it presents the model with unseen angles, which is why naive extension fails.

> [!REMEMBER]
> - \( \theta_i = \text{base}^{-2i/d} \), angle \( = m\theta_i \), rotate each channel pair; norms unchanged.
> - Half-split: `x*cos + rotate_half(x)*sin`; interleaved: complex multiply on (2i, 2i+1).
> - Test: identity at position 0, norm preserved, dot product depends only on n − m.

### Check yourself
- What is the rotation frequency of pair i in RoPE? :: θᵢ = base^(−2i/d), with base usually 10000.
- Why does RoPE give relative position information? :: Rotations compose, so ⟨Rₘq, Rₙk⟩ = ⟨q, R₍ₙ₋ₘ₎k⟩ depends only on the offset.
- What does rotate_half do? :: Splits the last dim into halves (x1, x2) and returns concat(−x2, x1).
- Which tensors does RoPE rotate? :: Queries and keys, per head, after the head split; never values.
- With a KV cache, which position does a new key use? :: Its absolute position; it is rotated once before being cached.

### Flashcards
- RoPE formula (half-split)? :: x' = x·cos(mθ) + rotate_half(x)·sin(mθ), cos/sin repeated [c, c].
- RoPE interleaved layout? :: Pairs (x₂ᵢ, x₂ᵢ₊₁) treated as complex numbers multiplied by e^{imθᵢ}.
- RoPE key property test? :: score(m, n) == score(m + s, n + s) for any shift s.
- Position interpolation? :: Divide positions by the context-extension factor so angles stay in the trained range.
- RoPE preserves what? :: Vector norms (it is a rotation); position 0 is the identity.

# Drill: a byte-level BPE tokenizer (train, encode, decode)
<!-- mins: 20 | tags: tokenization, bpe, llm, python -->

> [!TLDR]
> Byte-pair encoding starts from the 256 byte values and repeatedly **merges the most frequent adjacent pair** into a new token, recording each merge. Encoding replays those merges on new text in the order they were learned. Byte-level BPE (GPT-2 onward) can encode any string, so `decode(encode(s)) == s` is the first test.

> [!DEF] Tokenization
> The step that converts text into a sequence of integer ids (tokens) from a fixed vocabulary before a language model sees it, and back again afterwards. Tokens are usually sub-word pieces: common words get one token, rare words are split into several.
> *Example:* "unhappiness" might become ["un", "happiness"].

> [!DEF] Byte-pair encoding (BPE)
> A tokenizer-training algorithm: start with single symbols (in byte-level BPE, the 256 possible byte values), then repeatedly find the most frequent pair of adjacent tokens in the training text, add it to the vocabulary as a new token, and record that merge. The ordered list of merges is the tokenizer.

> [!DEF] UTF-8
> The standard variable-length encoding of Unicode text as bytes: ASCII characters take 1 byte, while accented letters, other scripts and emoji take 2 to 4 bytes. Working on UTF-8 bytes means every possible string can be represented with just 256 base symbols.
> *Example:* "é" is the two bytes 0xC3 0xA9.
## The task

Write a class `BPE` in plain Python:

- `train(text, vocab_size)`: learn `vocab_size - 256` merges from UTF-8 bytes.
- `encode(text) -> list[int]` and `decode(ids) -> str`.
- Ties between equally frequent pairs: pick the pair seen **first**. Stop early if no pair occurs twice.

## Think first

> [!KEY] Hints
> - State: `merges: dict[(a, b) -> new_id]` (insertion order = rank) and `vocab: dict[id -> bytes]` with `vocab[new] = vocab[a] + vocab[b]`.
> - One training step = count all adjacent pairs, take the most frequent, replace every occurrence left to right, record it.
> - Encoding must apply merges in **rank order**: repeatedly find, among pairs present, the one learned earliest. Not "the most frequent in this text".
> - The slow reference for encoding: apply every merge in training order to the whole sequence. Both must agree.

```diagram
{"type":"array","title":"Training on \"aaabdaaabac\" (11 bytes)","rows":[{"label":"ids","cells":["a","a","a","b","d","a","a","a","b","a","c"]}],
 "steps":[
  {"rows":[{"label":"ids","cells":["a","a","a","b","d","a","a","a","b","a","c"]}],"note":"Start from raw bytes. Pair counts: (a,a) = 4 is the most frequent."},
  {"rows":[{"label":"ids","cells":["aa","a","b","d","aa","a","b","a","c"],"hl":[0,4]}],"note":"Merge 256 = (a,a), left to right: 'aaa' becomes [aa, a]. Now (aa,a) and (a,b) both occur twice; (aa,a) was seen first."},
  {"rows":[{"label":"ids","cells":["aaa","b","d","aaa","b","a","c"],"hl":[0,3]}],"note":"Merge 257 = (aa,a). Now (aaa,b) occurs twice."},
  {"rows":[{"label":"ids","cells":["aaab","d","aaab","a","c"],"ok":[0,2]}],"note":"Merge 258 = (aaa,b). Every pair now occurs once, so training stops: 11 bytes → 5 tokens."}],
 "caption":"Each merge creates a token for a frequent byte string; later merges build on earlier ones."}
```

```diagram
{"type":"flow","title":"Data flow","nodes":[
 {"id":"t","label":"text","sub":"str","kind":"tensor","col":0,"row":0},
 {"id":"b","label":"UTF-8 bytes","sub":"list[int] in 0..255","col":1,"row":0},
 {"id":"m","label":"apply merges by rank","sub":"lowest rank first","col":2,"row":0,"hl":true},
 {"id":"ids","label":"token ids","sub":"list[int]","kind":"tensor","col":2,"row":1},
 {"id":"d","label":"b''.join(vocab[i])","sub":"then .decode('utf-8')","col":1,"row":1},
 {"id":"t2","label":"text","kind":"tensor","col":0,"row":1}],
 "edges":[{"from":"t","to":"b","label":"encode"},{"from":"b","to":"m"},{"from":"m","to":"ids"},{"from":"ids","to":"d","label":"decode"},{"from":"d","to":"t2"}],
 "caption":"Decoding is a table lookup and a byte concatenation; all the logic is in the merge order."}
```

## Solution

```python
def get_stats(ids, counts=None, weight=1):
    """Count adjacent pairs; dict insertion order = first occurrence (used for tie-breaking)."""
    counts = {} if counts is None else counts
    for pair in zip(ids, ids[1:]):
        counts[pair] = counts.get(pair, 0) + weight
    return counts

def merge(ids, pair, new_id):
    """Replace every non-overlapping occurrence of pair, scanning left to right."""
    out, i = [], 0
    while i < len(ids):
        if i + 1 < len(ids) and ids[i] == pair[0] and ids[i + 1] == pair[1]:
            out.append(new_id)
            i += 2
        else:
            out.append(ids[i])
            i += 1
    return out

class BPE:
    def __init__(self):
        self.merges = {}                                  # (a, b) -> new id; insertion order = rank
        self.vocab = {i: bytes([i]) for i in range(256)}  # id -> bytes

    def train(self, text, vocab_size):
        assert vocab_size >= 256
        ids = list(text.encode("utf-8"))
        for new_id in range(256, vocab_size):
            stats = get_stats(ids)
            if not stats:
                break
            pair = max(stats, key=stats.get)              # first-seen pair wins ties
            if stats[pair] < 2:
                break                                     # merging a singleton compresses nothing
            ids = merge(ids, pair, new_id)
            self.merges[pair] = new_id
            self.vocab[new_id] = self.vocab[pair[0]] + self.vocab[pair[1]]
        return ids

    def encode(self, text):
        ids = list(text.encode("utf-8"))
        while len(ids) >= 2:
            stats = get_stats(ids)
            pair = min(stats, key=lambda p: self.merges.get(p, float("inf")))  # earliest-learned pair
            if pair not in self.merges:
                break                                     # nothing left to merge
            ids = merge(ids, pair, self.merges[pair])
        return ids

    def decode(self, ids):
        return b"".join(self.vocab[i] for i in ids).decode("utf-8", errors="replace")
```

## Tests

```python
# 1. Hand example from the diagram.
tok = BPE()
train_ids = tok.train("aaabdaaabac", 259)
assert tok.merges == {(97, 97): 256, (256, 97): 257, (257, 98): 258}
assert train_ids == [258, ord("d"), 258, ord("a"), ord("c")]
assert tok.encode("aaabdaaabac") == train_ids and tok.vocab[258] == b"aaab"
assert tok.decode(train_ids) == "aaabdaaabac"

# 2. A bigger corpus: round trip on unseen Unicode text, compression, vocab consistency.
corpus = ("the quick brown fox jumps over the lazy dog. " * 20 +
          "then the theory of the thermal theme thinned. " * 20)
tok = BPE()
tok.train(corpus, 300)
for s in ["the lazy theme", "héllo wörld, 世界 🙂", "", "x"]:
    assert tok.decode(tok.encode(s)) == s, s
assert len(tok.encode(corpus)) < len(corpus.encode("utf-8")) / 3
for (a, b), new in tok.merges.items():
    assert tok.vocab[new] == tok.vocab[a] + tok.vocab[b] and new > max(a, b)

# 3. Rank-greedy encode equals the slow reference: apply every merge in training order.
def encode_slow(tok, text):
    ids = list(text.encode("utf-8"))
    for pair, new_id in tok.merges.items():
        ids = merge(ids, pair, new_id)
    return ids
for s in [corpus, "theory of the quick fox", "zzz the the the"]:
    assert tok.encode(s) == encode_slow(tok, s)

# 4. Overlap subtlety: "aaa" counts (a, a) twice, but only one merge happens.
assert get_stats([97, 97, 97]) == {(97, 97): 2} and merge([97, 97, 97], (97, 97), 256) == [256, 97]
print(f"BPE ok: {len(tok.merges)} merges, corpus {len(corpus.encode())} bytes -> {len(tok.encode(corpus))} tokens")
```

## Variations & follow-ups the interviewer will ask

> [!DEF] Pre-tokenization
> Splitting raw text into chunks (roughly words, numbers, punctuation runs and whitespace) with a regular expression before BPE runs, so that merges never cross chunk boundaries and tokens like "dog." or "the cat" cannot form.

- **"Merges cross word boundaries."** Pre-tokenize with a regex (GPT-2 splits letters, digits, punctuation and whitespace runs; it needs the `regex` module for `\p{L}`), train on chunk **frequencies**, and encode chunk by chunk. Sketch below.
- **"Training is slow."** Naive training is \( O(N \cdot M) \) for \( N \) bytes and \( M \) merges. Keep pair counts and their positions, update only neighbours of each merge, and pop the max from a heap: roughly \( O(N \log N) \) overall (what Hugging Face `tokenizers` does).
- **"Special tokens."** Split the input on special strings like `<|endoftext|>` first, map them straight to reserved ids, and never let merges see them.
- **"Alternatives?"** WordPiece (BERT) merges by likelihood gain; Unigram LM (SentencePiece) starts large and prunes by likelihood. SentencePiece can run BPE directly on raw text with whitespace as a symbol.

```python
import re
from collections import Counter

def train_chunked(text, vocab_size, pattern=r" ?\w+| ?[^\w\s]+|\s+"):
    """BPE over pre-tokenized chunks, counting each distinct chunk once with its frequency."""
    chunks = Counter(tuple(c.encode("utf-8")) for c in re.findall(pattern, text))
    words = {w: list(w) for w in chunks}                  # chunk -> current ids
    tok = BPE()
    for new_id in range(256, vocab_size):
        stats = {}
        for w, ids in words.items():
            get_stats(ids, stats, weight=chunks[w])       # frequency-weighted counts
        if not stats or max(stats.values()) < 2:
            break
        pair = max(stats, key=stats.get)
        for w in words:
            words[w] = merge(words[w], pair, new_id)
        tok.merges[pair] = new_id
        tok.vocab[new_id] = tok.vocab[pair[0]] + tok.vocab[pair[1]]
    return tok

tc = train_chunked(corpus, 300)
assert all(b" " not in t[1:] for t in tc.vocab.values())   # a space can only start a token
assert tc.decode(tc.encode("the thermal fox")) == "the thermal fox"
```

> [!PITFALL] Common bugs
> - Encoding by "merge the most frequent pair in this input": produces different tokens than training, so the model sees ids in unfamiliar combinations.
> - Working on Python characters instead of UTF-8 bytes: unseen characters (emoji, accents) cannot be encoded.
> - Decoding each token to `str` separately: a multi-byte character split across tokens raises a `UnicodeDecodeError`. Join bytes first, decode once.
> - Using a `set` for merges: rank order is lost. The order is the tokenizer.
> - Non-deterministic tie-breaking (iterating over a `set` of pairs): two training runs give different vocabularies.

> [!DEEP] What tokenization does to a model
> BPE was a compression algorithm (Gage, 1994) adapted to NMT by Sennrich et al. (2016); GPT-2 (Radford et al., 2019) made it byte-level so nothing is ever out of vocabulary. Tokenization explains several "LLM weirdnesses": digits merged inconsistently hurt arithmetic (LLaMA splits numbers into single digits; GPT-4's `cl100k` regex caps digit runs at 3), leading spaces make `" the"` and `"the"` different tokens, and rare merged strings that barely appear in training data become under-trained "glitch tokens" (the `SolidGoldMagikarp` case, 2023). Vocabulary size trades sequence length against embedding/softmax cost: 32k (LLaMA 2), 128k (LLaMA 3), about 200k (GPT-4o's `o200k`). Larger vocabularies shorten sequences, which lowers attention cost and effectively lengthens the context window.

> [!REMEMBER]
> - Train: count adjacent pairs, merge the most frequent, record `(a, b) → new_id` in order.
> - Encode: repeatedly merge the present pair with the **lowest rank**; equals replaying merges in order.
> - Byte-level means any string round-trips; decode by joining bytes, then UTF-8 decoding once.

### Check yourself
- What does one BPE training step do? :: Counts adjacent token pairs, merges every occurrence of the most frequent pair into a new id, and records that merge.
- In what order are merges applied at encode time? :: By rank: repeatedly merge the present pair that was learned earliest.
- Why byte-level BPE? :: Every string is a byte sequence, so any text (emoji, any script) can be encoded with no unknown token.
- Why decode by joining bytes before calling .decode? :: A UTF-8 character can be split across tokens; decoding tokens separately breaks it.
- Why pre-tokenize with a regex? :: To stop merges crossing word, number and punctuation boundaries, and to train on chunk frequencies efficiently.

### Flashcards
- BPE training loop? :: Count pairs → merge most frequent → vocab[new] = vocab[a] + vocab[b] → repeat.
- BPE encode rule? :: Merge the present pair with the lowest merge rank until none apply.
- BPE slow reference for encode? :: Apply every learned merge, in training order, to the whole sequence.
- Naive BPE training complexity? :: O(N·M) for N bytes and M merges; heaps + incremental counts make it near O(N log N).
- Typical LLM vocab sizes? :: 32k (LLaMA 2), 128k (LLaMA 3), ~200k (GPT-4o).

# Drill: sampling with temperature, top-k and top-p
<!-- mins: 16 | tags: sampling, decoding, llm, numpy -->

> [!TLDR]
> Decoding turns next-token logits into a choice. **Temperature** rescales logits (sharper or flatter), **top-k** keeps the k most likely tokens, **top-p** (nucleus) keeps the smallest set whose probability reaches p. Implement all three as logit filters that set removed tokens to \( -\infty \), then sample from the renormalized softmax, vectorized over the batch.

> [!DEF] Decoding (text generation)
> The procedure that turns a language model's next-token probabilities into actual text, one token at a time: pick a token, append it to the input, run the model again. Greedy decoding always picks the most likely token; sampling draws one at random from the (possibly reshaped) distribution.

> [!DEF] Temperature
> A sampling knob \( T > 0 \) that divides the logits before the softmax: \( T < 1 \) makes the distribution sharper (more predictable text), \( T > 1 \) flatter (more varied text), and \( T \to 0 \) approaches greedy decoding.
> *Example:* probabilities [0.5, 0.3, 0.15, 0.05] become about [0.69, 0.25, 0.06, 0.01] at \( T = 0.5 \).

> [!DEF] Top-k sampling
> Sampling only from the \( k \) most probable tokens: all other tokens get probability 0 and the remaining \( k \) are renormalized to sum to 1.

> [!DEF] Top-p (nucleus) sampling
> Sampling only from the smallest set of most-probable tokens whose probabilities add up to at least \( p \), renormalized; the set is small when the model is confident and large when it is unsure.
> *Example:* with probabilities [0.5, 0.3, 0.15, 0.05] and \( p = 0.7 \), only the first two tokens remain, as [0.625, 0.375].
## The task

Write in NumPy:

- `filter_logits(logits, temperature=1.0, top_k=None, top_p=None) -> (B, V)` with removed tokens at `-inf`.
- `sample(logits, rng, temperature, top_k, top_p) -> (B,)` token ids; `temperature == 0` means greedy.
- Top-p must always keep at least the most likely token. No Python loop over the batch or vocabulary.

## Think first

$$
p_i(T) = \frac{e^{z_i/T}}{\sum_j e^{z_j/T}}, \qquad \text{nucleus} = \text{smallest prefix of tokens sorted by } p \text{ with } \sum p \ge p_{\text{top}}
$$

Here \( z_i \) are the logits, \( T \) is the temperature (\( T<1 \) sharpens, \( T>1 \) flattens, \( T \to 0 \) is greedy), and \( p_{\text{top}} \) is the top-p threshold.

> [!DEF] Inverse-CDF sampling
> A way to draw from a discrete distribution with one uniform random number: build the running total of the probabilities (the cumulative distribution function, CDF), draw \( u \) uniformly in [0, 1), and return the first index whose running total exceeds \( u \).
> *Example:* probabilities [0.5, 0.3, 0.2] have CDF [0.5, 0.8, 1.0]; \( u = 0.65 \) picks index 1.

> [!KEY] Hints
> - Order: temperature, then top-k, then top-p (Hugging Face's default order). Each is a mask on logits; softmax happens once at the end.
> - Top-k threshold without a full sort: `np.partition(z, -k, axis=-1)[:, -k]` is the k-th largest value per row.
> - Top-p: sort descending, cumulative sum; remove token \( j \) if the mass **before** it, `cum - p`, is already \( \ge p_{\text{top}} \). The first token always survives.
> - Vectorized sampling by inverse CDF: `u = rng.random((B, 1)) * cdf[:, -1:]`, token = first index with `cdf > u`.

```diagram
{"type":"flow","title":"Logits to a token","nodes":[
 {"id":"z","label":"logits z","sub":"(B, V)","kind":"tensor","col":0,"row":0},
 {"id":"t","label":"z / T","sub":"temperature","col":1,"row":0},
 {"id":"k","label":"top-k mask","sub":"z < k-th largest → −∞","col":2,"row":0},
 {"id":"p","label":"top-p mask","sub":"sort, cumsum, cut","col":2,"row":1,"hl":true},
 {"id":"s","label":"softmax","sub":"(B, V), renormalized","col":1,"row":1},
 {"id":"x","label":"inverse-CDF sample","sub":"(B,) ids","col":0,"row":1}],
 "edges":[{"from":"z","to":"t"},{"from":"t","to":"k"},{"from":"k","to":"p"},{"from":"p","to":"s"},{"from":"s","to":"x"}],
 "caption":"Every filter only writes −∞ into logits, so the final softmax renormalizes automatically."}
```

```diagram
{"type":"bars","title":"Next-token distribution","items":[{"label":"the","value":0.5},{"label":"a","value":0.3},{"label":"one","value":0.15},{"label":"zebra","value":0.05}],
 "steps":[
  {"items":[{"label":"the","value":0.5},{"label":"a","value":0.3},{"label":"one","value":0.15},{"label":"zebra","value":0.05}],"note":"T = 1: the model's distribution."},
  {"items":[{"label":"the","value":0.685,"hl":true},{"label":"a","value":0.247},{"label":"one","value":0.062},{"label":"zebra","value":0.007}],"note":"T = 0.5: probabilities ∝ p², so the top token dominates."},
  {"items":[{"label":"the","value":0.379},{"label":"a","value":0.294},{"label":"one","value":0.208},{"label":"zebra","value":0.12,"hl":true}],"note":"T = 2: probabilities ∝ √p, so rare tokens gain mass."},
  {"items":[{"label":"the","value":0.625},{"label":"a","value":0.375},{"label":"one","value":0},{"label":"zebra","value":0}],"note":"T = 1, top-p = 0.7: 'the' (0.5) is not enough, 'the' + 'a' (0.8) is; renormalize to 0.625 / 0.375."}],
 "caption":"Temperature reshapes the whole distribution; top-k and top-p cut its tail."}
```

## Solution

```python
import numpy as np

def softmax(z):
    z = z - z.max(axis=-1, keepdims=True)                   # stable; -inf entries stay -inf
    e = np.exp(z)
    return e / e.sum(axis=-1, keepdims=True)

def filter_logits(logits, temperature=1.0, top_k=None, top_p=None):
    """logits (B, V) -> (B, V) with removed tokens set to -inf."""
    assert temperature > 0
    z = logits / temperature                                # (B, V)
    V = z.shape[-1]
    if top_k is not None and top_k < V:
        kth = np.partition(z, -top_k, axis=-1)[:, [-top_k]]   # (B, 1) k-th largest
        z = np.where(z < kth, -np.inf, z)                   # ties with the k-th value are kept
    if top_p is not None and top_p < 1.0:
        order = np.argsort(-z, axis=-1, kind="stable")      # (B, V) descending
        p_sorted = softmax(np.take_along_axis(z, order, axis=-1))
        before = np.cumsum(p_sorted, axis=-1) - p_sorted    # mass strictly before each token
        remove_sorted = before >= top_p                     # first token: before = 0, always kept
        remove = np.empty_like(remove_sorted)
        np.put_along_axis(remove, order, remove_sorted, axis=-1)  # back to vocabulary order
        z = np.where(remove, -np.inf, z)
    return z

def sample(logits, rng, temperature=1.0, top_k=None, top_p=None):
    """logits (B, V) -> token ids (B,)."""
    if temperature == 0:
        return logits.argmax(axis=-1)                       # greedy
    probs = softmax(filter_logits(logits, temperature, top_k, top_p))   # (B, V)
    cdf = np.cumsum(probs, axis=-1)                         # (B, V)
    u = rng.random((len(cdf), 1)) * cdf[:, -1:]             # scale by the total: guards cdf[-1] = 0.9999999
    return (u < cdf).argmax(axis=-1)                        # first index with cdf > u
```

## Tests

```python
p = np.array([0.5, 0.3, 0.15, 0.05])
z = np.log(p)[None, :]                                      # (1, 4)
P = lambda **kw: softmax(filter_logits(z, **kw))[0]

# 1. Hand values from the diagram.
np.testing.assert_allclose(P(top_p=0.7), [0.625, 0.375, 0, 0], atol=1e-12)
np.testing.assert_allclose(P(top_p=0.9), np.array([0.5, 0.3, 0.15, 0]) / 0.95, atol=1e-12)
np.testing.assert_allclose(P(top_k=2), [0.625, 0.375, 0, 0], atol=1e-12)
np.testing.assert_allclose(P(temperature=0.5), p**2 / np.sum(p**2), atol=1e-12)
np.testing.assert_allclose(P(top_p=0.01), [1, 0, 0, 0], atol=1e-12)          # never empty

# 2. Order matters: temperature 0.5 first makes 'the' = 0.685 >= 0.6, so the nucleus is one token.
np.testing.assert_allclose(P(temperature=0.5, top_p=0.6), [1, 0, 0, 0], atol=1e-12)
np.testing.assert_allclose(P(temperature=1.0, top_p=0.6), [0.625, 0.375, 0, 0], atol=1e-12)

# 3. Empirical frequencies match the filtered distribution (200k samples in one vectorized call).
rng = np.random.default_rng(0)
N = 200_000
ids = sample(np.repeat(z, N, axis=0), rng, temperature=1.0, top_p=0.9)
freq = np.bincount(ids, minlength=4) / N
np.testing.assert_allclose(freq, P(top_p=0.9), atol=0.005)
assert freq[3] == 0                                         # a removed token is never sampled

# 4. Rows are independent, greedy, and top_k = 1 == greedy.
logits = rng.normal(size=(5, 50))
assert np.array_equal(sample(logits, rng, temperature=0), logits.argmax(-1))
assert np.array_equal(sample(logits, rng, top_k=1), logits.argmax(-1))
f = filter_logits(logits, top_k=7, top_p=0.8)
assert np.all(np.isfinite(f).sum(-1) <= 7) and np.all(np.isfinite(f).sum(-1) >= 1)
print("sampling: hand values, order of filters, empirical frequencies, greedy ok", freq.round(3))
```

## Variations & follow-ups the interviewer will ask

- **"min-p sampling?"** Keep tokens with \( p_i \ge p_{\min}\cdot \max_j p_j \) (Nguyen et al., 2024): the cut adapts to how confident the model is. One line: `z = np.where(probs < min_p * probs.max(-1, keepdims=True), -np.inf, z)`.
- **"Repetition penalty?"** For tokens already generated, divide positive logits by \( \theta \) and multiply negative ones by \( \theta \) (CTRL, Keskar et al., 2019). Frequency/presence penalties (OpenAI API) subtract from logits instead.
- **"Gumbel-max trick?"** `argmax(z/T + Gumbel noise)` samples exactly from `softmax(z/T)`; it is how some GPU samplers avoid a cumulative sum.
- **"Why is top-p preferred over top-k?"** A fixed k is too many on confident steps and too few on flat ones; the nucleus size adapts (Holtzman et al., 2020).
- **"Reproducibility?"** Pass a seeded generator in; never use global RNG state inside library code.

```python
def gumbel_max_sample(z, rng, temperature=1.0):
    g = -np.log(-np.log(rng.random(z.shape)))               # (B, V) standard Gumbel noise
    return np.argmax(z / temperature + g, axis=-1)

ids = gumbel_max_sample(np.repeat(z, N, axis=0), rng)
np.testing.assert_allclose(np.bincount(ids, minlength=4) / N, p, atol=0.005)
```

> [!PITFALL] Common bugs
> - Removing the token that crosses the threshold (`cum >= top_p` instead of `cum - p >= top_p`): the nucleus can become empty and softmax returns NaN.
> - Top-p on the unsorted distribution, or forgetting to scatter the mask back to vocabulary order.
> - Applying temperature **after** softmax as `p ** (1/T)` without renormalizing, or dividing probabilities by T (does nothing after renormalization).
> - Sampling with `rng.choice(V, p=probs)` in a Python loop over the batch: correct but slow; also fails when probs do not sum to 1 within tolerance.
> - Treating `temperature=0` as a division: it needs an explicit greedy branch.

> [!DEEP] Why truncation helps, and what it costs
> A language model's tail is individually tiny but collectively large: with a 50k vocabulary, thousands of tokens at \( 10^{-5} \) each add up to several percent per step, and over a hundred steps an unreliable token is almost certain to be drawn. Holtzman et al. (2020) showed pure sampling degenerates into incoherence for this reason, while greedy and beam search degenerate into repetition; truncating the tail fixes the first without the second. The cost is that the generated distribution is no longer the model's: perplexity-based evaluation and RL algorithms that need exact log-probabilities (PPO, GRPO importance ratios) must use the same sampling distribution or correct for it, a mismatch that is a known source of training-inference discrepancy in RL fine-tuning pipelines.

> [!REMEMBER]
> - Temperature → top-k → top-p, each writing −∞ into logits; one softmax at the end.
> - Top-p removes token j when the mass before it is already ≥ p; the top token always survives.
> - Vectorized sampling: inverse CDF with `u` scaled by the row total, or Gumbel-max.

### Check yourself
- What does temperature T do to probabilities? :: p ∝ exp(z/T): T < 1 sharpens toward argmax, T > 1 flattens toward uniform.
- How do you find the top-k threshold per row without sorting? :: np.partition(z, −k, axis=−1)[:, −k] gives the k-th largest value.
- Which tokens does top-p keep? :: The smallest prefix of tokens sorted by probability whose cumulative mass reaches p; at least one token.
- How do you sample a whole batch without a Python loop? :: Inverse CDF: cumulative sums per row, a uniform per row scaled by the total, take the first index where cdf > u (or Gumbel-max).
- Why does the order of temperature and top-p matter? :: Temperature changes the probabilities, so it changes which tokens fall inside the nucleus.

### Flashcards
- Top-p removal rule? :: Remove token j if cumsum(p)ⱼ − pⱼ ≥ top_p (in sorted order).
- Top-k in NumPy? :: kth = np.partition(z, −k, −1)[:, [−k]]; z[z < kth] = −∞ (ties kept).
- Gumbel-max trick? :: argmax(z/T − log(−log U)) samples from softmax(z/T).
- min-p sampling? :: Keep tokens with p ≥ min_p · max p.
- Temperature 0? :: Greedy decoding: argmax, handled as a special case.

# Drill: beam search with length normalization
<!-- mins: 18 | tags: decoding, beam-search, seq2seq, numpy -->

> [!TLDR]
> Beam search keeps the **B best partial sequences** by total log-probability, expands each by every token, and keeps the best B again. Finished hypotheses (that emitted EOS) leave the beam; length normalization stops it preferring short outputs. Test it against brute force on a tiny model, where a large enough beam must find the exact best sequence.

> [!DEF] Beam search
> A decoding algorithm that keeps the \( B \) highest-scoring partial outputs (the "beam") at each step instead of only one: it extends every kept sequence by every possible next token, scores the extensions by total log-probability, and keeps the best \( B \) again. \( B = 1 \) is greedy decoding; an unlimited beam is exhaustive search.

> [!DEF] Length normalization
> Dividing a hypothesis's total log-probability by its length raised to a power \( \alpha \) (\( |y|^\alpha \)) before comparing hypotheses. Without it, every extra token adds a negative log-probability, so search unfairly prefers short outputs.

> [!DEF] BOS and EOS tokens
> Special vocabulary entries marking the beginning of sequence (BOS), fed in to start generation, and the end of sequence (EOS), which the model emits to say the output is complete.
## The task

Write `beam_search(log_prob_fn, bos, eos, beam_size, max_len, alpha=0.0)` in NumPy.

- `log_prob_fn(seqs) -> (n, V)`: next-token log-probabilities for each of `n` prefixes (each a list of ids starting with BOS).
- Score of a hypothesis: \( \sum_t \log p(y_t \mid y_{<t}) / |y|^{\alpha} \), where \( |y| \) counts generated tokens including EOS.
- Return the best `(sequence_without_bos, score)`. Sequences reaching `max_len` without EOS count as finished.

## Think first

> [!KEY] Hints
> - Candidate scores are `alive_lp[:, None] + logp`: shape `(n, V)`. Flatten, take the top `2B`, and recover `(beam, token) = divmod(flat_index, V)`.
> - Why `2B`: up to `B` of the best candidates may end in EOS; you still need `B` alive ones.
> - Work in log space: a product of 50 probabilities underflows; a sum of logs does not.
> - With \( \alpha = 0 \), scores only decrease as sequences grow, so you can stop once `B` finished hypotheses beat every alive one.
> - Tests: beam size 1 equals greedy; a huge beam equals exhaustive search.

```diagram
{"type":"tree","title":"Greedy vs beam (B = 2), probabilities of each path","root":{"id":"r","label":"BOS","children":[
  {"id":"A","label":"A","sub":"0.6","children":[{"id":"AE","label":"EOS","sub":"0.24"},{"id":"AA","label":"A","sub":"0.18"},{"id":"AB","label":"B","sub":"0.18"}]},
  {"id":"B","label":"B","sub":"0.4","children":[{"id":"BE","label":"EOS","sub":"0.36"},{"id":"BA","label":"A","sub":"0.02"},{"id":"BB","label":"B","sub":"0.02"}]}]},
 "steps":[
  {"hl":["r"],"note":"From BOS the model gives A 0.6, B 0.4."},
  {"hl":["r","A"],"dim":["B","BE","BA","BB"],"note":"Greedy commits to A (0.6) and drops B forever."},
  {"hl":["r","A","AE"],"dim":["B","BE","BA","BB"],"note":"Greedy ends with A EOS: 0.6 × 0.4 = 0.24."},
  {"hl":["r","A","B"],"note":"Beam B = 2 keeps both A and B after step 1."},
  {"hl":["r","B","BE"],"ok":["BE"],"note":"Step 2 ranks all 6 extensions: B EOS = 0.4 × 0.9 = 0.36 wins. Beam search found what greedy missed."}],
 "caption":"Greedy is beam search with B = 1; a wider beam can recover from a locally worse first choice."}
```

## Solution

```python
import numpy as np

def beam_search(log_prob_fn, bos, eos, beam_size, max_len, alpha=0.0):
    """Returns (best sequence without BOS, its normalized score)."""
    alive = [[bos]]                                         # n prefixes
    alive_lp = np.zeros(1)                                  # (n,) total log-prob of each prefix
    finished = []                                           # (normalized score, seq)
    norm = lambda lp, length: lp / length ** alpha
    for step in range(1, max_len + 1):                      # step = number of generated tokens
        cand = alive_lp[:, None] + log_prob_fn(alive)       # (n, V)
        V = cand.shape[1]
        flat = cand.ravel()                                 # (n * V,)
        k = min(2 * beam_size, flat.size)
        top = np.argpartition(-flat, k - 1)[:k]             # k best, unordered
        top = top[np.argsort(-flat[top], kind="stable")]    # (k,) best first
        new_alive, new_lp = [], []
        for f in top:                                       # loop over <= 2B candidates only
            b, tok = divmod(int(f), V)
            seq = alive[b] + [tok]
            if tok == eos:
                finished.append((norm(flat[f], step), seq[1:]))
            else:
                new_alive.append(seq)
                new_lp.append(flat[f])
                if len(new_alive) == beam_size:
                    break
        alive, alive_lp = new_alive, np.array(new_lp)
        if not alive:
            break
        if alpha == 0 and len(finished) >= beam_size and max(s for s, _ in finished) >= alive_lp.max():
            break                                           # alive scores can only decrease
    else:
        finished += [(norm(lp, max_len), s[1:]) for s, lp in zip(alive, alive_lp)]   # hit max_len
    score, seq = max(finished, key=lambda x: x[0])
    return seq, score
```

## Tests

```python
def bigram_model(P):
    """P (V, V): row = previous token. Returns log_prob_fn using only the last token."""
    logP = np.log(np.maximum(P, 1e-30))                     # floor avoids log(0)
    return lambda seqs: logP[[s[-1] for s in seqs]]         # (n, V)

def brute_force(log_prob_fn, bos, eos, V, max_len, alpha):
    """Exhaustive search over every sequence; same scoring rule."""
    best = (-np.inf, None)
    def rec(seq, lp):
        nonlocal best
        logp = log_prob_fn([seq])[0]
        for tok in range(V):
            s, l = seq + [tok], lp + logp[tok]
            n = len(s) - 1
            if tok == eos or n == max_len:
                best = max(best, (l / n ** alpha, s[1:]), key=lambda x: x[0])
            else:
                rec(s, l)
    rec([bos], 0.0)
    return best[1], best[0]

# 1. Hand example from the diagram: tokens 0 = BOS, 1 = EOS, 2 = A, 3 = B.
P = np.array([[0, 0, 0.6, 0.4],
              [0, 1, 0, 0],
              [0, 0.4, 0.3, 0.3],
              [0, 0.9, 0.05, 0.05]])
f = bigram_model(P)
seq, s = beam_search(f, 0, 1, beam_size=1, max_len=2)
assert seq == [2, 1] and np.isclose(np.exp(s), 0.24)       # greedy: A EOS
seq, s = beam_search(f, 0, 1, beam_size=2, max_len=2)
assert seq == [3, 1] and np.isclose(np.exp(s), 0.36)       # beam: B EOS

# 2. A huge beam equals exhaustive search on random models, with and without length normalization.
rng = np.random.default_rng(0)
for trial in range(20):
    V = 5
    P = rng.dirichlet(np.ones(V) * 0.5, size=V)             # (V, V) random rows
    P[:, 0] = 0; P /= P.sum(1, keepdims=True)               # never generate BOS
    f = bigram_model(P)
    for alpha in (0.0, 0.7, 1.0):
        got = beam_search(f, 0, 1, beam_size=10_000, max_len=4, alpha=alpha)
        want = brute_force(f, 0, 1, V, 4, alpha)
        assert got[0] == want[0] and np.isclose(got[1], want[1]), (trial, alpha, got, want)

# 3. Beam size 1 equals step-by-step greedy decoding.
seq, _ = beam_search(f, 0, 1, beam_size=1, max_len=6)
g = [0]
while len(g) - 1 < 6 and (len(g) == 1 or g[-1] != 1):
    g.append(int(np.argmax(f([g])[0])))
assert seq == g[1:]
print("beam search: hand example, exhaustive equality (20 models x 3 alphas), greedy ok")
```

## Variations & follow-ups the interviewer will ask

- **"Batch it on a GPU."** Keep tensors `(batch, beam, T)` and scores `(batch, beam)`; flatten to `(batch, beam * V)`, `topk(2B)`, and gather the parent beams with the indices `// V`. With a KV cache, the cache rows must be **reordered** by the parent indices every step.
- **"Why length normalization?"** Every extra token adds a negative log-prob, so unnormalized beam search prefers short outputs. GNMT (Wu et al., 2016) used \( \text{lp}(y) = ((5+|y|)/6)^{\alpha} \); dividing by \( |y|^{\alpha} \) is the simpler common form.
- **"Does a bigger beam always help?"** No. In NMT, very large beams often lower BLEU by finding short or empty translations the model scores highly (Koehn & Knowles, 2017; Stahlberg & Byrne, 2019 found the empty string is often the model's mode).
- **"Diverse beam search? Constraints?"** Penalize beams that share tokens across groups (Vijayakumar et al., 2016); constrained decoding forces required tokens or masks illegal ones (JSON grammars).
- **"Why not for chat LLMs?"** Open-ended generation from beam search is repetitive and bland; sampling is preferred. Beam search remains common for translation, ASR and constrained tasks.

> [!PITFALL] Common bugs
> - Multiplying probabilities instead of adding log-probs: underflow to 0 after a few dozen tokens.
> - Keeping only the top `B` candidates: when some end in EOS, the beam shrinks and good continuations are lost.
> - Letting finished hypotheses keep expanding (after EOS), or counting BOS in the length.
> - Recovering the token with `flat % n_beams` instead of `flat % V` (and the beam with `// V`).
> - Early stopping with \( \alpha > 0 \) using the raw-score argument: normalized scores can still improve as sequences grow.

> [!DEEP] What beam search optimizes, and the beam search curse
> Beam search approximates MAP decoding, \( \arg\max_y \log p(y\mid x) \), which is NP-hard in general for autoregressive models. Exact search experiments (Stahlberg & Byrne, 2019) showed that for many NMT models the true mode is degenerate (often empty), so beam search works **because** it is inexact: its bias toward high-probability prefixes acts as a regularizer, an idea formalized as "uniform information density" by Meister et al. (2020). This is the same reason truncation sampling beats pure sampling: model probability alone is not the quality we want. Minimum Bayes risk decoding (sample many candidates, pick the one with the highest expected utility against the others) is the principled alternative, and it underlies "self-consistency" voting in LLM reasoning (Wang et al., 2023).

> [!REMEMBER]
> - Score = sum of log-probs (/ length^α); expand `(n, V)`, take top 2B, split finished vs alive.
> - B = 1 is greedy; a beam covering everything is exhaustive search: both are the tests.
> - With a KV cache, reorder cache rows by parent beam index every step.

### Check yourself
- Why take the top 2B candidates instead of B? :: Up to B of them may end in EOS and leave the beam; 2B guarantees B alive continuations remain.
- How do you recover the parent beam and the token from a flat index into (n, V)? :: beam = index // V, token = index % V.
- Why does unnormalized beam search prefer short outputs? :: Every additional token adds a negative log-probability, so longer hypotheses score lower.
- Which two tests pin down a beam search implementation? :: Beam size 1 equals greedy; a beam larger than the search space equals brute-force search.
- What extra step does beam search need with a KV cache? :: Reorder (gather) the cache rows by the parent beam indices after each step.

### Flashcards
- Beam search score? :: \( \sum_t \log p(y_t \mid y_{<t}) / |y|^{\alpha} \), length counting EOS but not BOS.
- Beam search per step? :: Candidates (n, V) = alive scores + log-probs; top 2B; finished (EOS) leave, keep B alive.
- Beam search curse? :: Larger beams can lower quality because the model's mode is often short or degenerate.
- GNMT length penalty? :: ((5 + |y|)/6)^α.
- Beam search vs sampling for chat LLMs? :: Beam is bland and repetitive for open-ended text; sampling is preferred.

# Drill: KV-cache incremental decoding
<!-- mins: 20 | tags: kv-cache, inference, transformers, numpy -->

> [!TLDR]
> In a causal transformer, the keys and values of past tokens never change, so generation can **cache** them per layer and process only the newest token: each step costs \( O(t) \) instead of re-running the whole \( O(t^2) \) prefix. The one test that matters: logits from cached step-by-step decoding must **equal** a full recompute, to floating-point precision.

> [!DEF] Autoregressive generation
> Producing a sequence one element at a time, where each new token is predicted from all the tokens generated so far and then appended to the input for the next step.

> [!DEF] Key-value cache (KV cache)
> Memory that stores, for every layer, the attention keys and values already computed for earlier tokens during autoregressive generation, so each new step computes keys and values only for the newest token and reuses the rest instead of reprocessing the whole sequence.

> [!DEF] Prefill and decode
> The two phases of LLM inference: prefill runs the whole prompt through the model in one parallel pass and fills the KV cache; decode then generates one token per step, each step attending to the cache and appending to it.
## The task

Build a tiny decoder-only transformer in NumPy (random weights are fine) with one `forward(tokens, cache=None)`:

- `tokens (T,)` are the **new** tokens; `cache` holds keys/values of all earlier tokens, per layer.
- Without a cache it is a normal full forward pass. With a cache it handles a prompt chunk (prefill) or one token (decode), and appends to the cache.
- Prove: full recompute == prefill + token-by-token decoding, and greedy generation is identical with and without the cache.

## Think first

> [!KEY] Hints
> - Two things depend on how many tokens came before: the **position** (`wpe[past : past + T]`) and the **causal mask** (`tril(ones(T, Tk), k = Tk - T)`, query \( i \) sits at absolute position `past + i`).
> - Cache layout: `k, v` of shape `(L, H, T_max, dh)`, preallocated; layer `l` writes rows `past : past + T` and reads rows `: past + T`. Advance the length once, after all layers.
> - Only K and V are cached: queries of old tokens are never needed again, and nothing after attention is shared across positions.
> - Memory per token: \( 2 \cdot L \cdot H \cdot d_h \) numbers (K and V, every layer).

```diagram
{"type":"flow","title":"One decode step with a cache (unbatched)","nodes":[
 {"id":"x","label":"new token embedding","sub":"(1, C) at position t","kind":"tensor","col":0,"row":0},
 {"id":"qkv","label":"q, k, v","sub":"(H, 1, dh) each","col":1,"row":0},
 {"id":"c","label":"KV cache, layer l","sub":"(H, t+1, dh) after write","kind":"store","col":2,"row":0,"hl":true},
 {"id":"a","label":"softmax(q Kᵀ/√dh) V","sub":"(H, 1, t+1) weights","col":2,"row":1},
 {"id":"o","label":"MLP, next layer…","sub":"(1, C)","col":1,"row":1},
 {"id":"l","label":"logits","sub":"(1, V)","kind":"tensor","col":0,"row":1}],
 "edges":[{"from":"x","to":"qkv"},{"from":"qkv","to":"c","label":"write k, v"},{"from":"c","to":"a","label":"read all"},{"from":"qkv","to":"a","label":"q","style":"dashed"},{"from":"a","to":"o"},{"from":"o","to":"l"}],
 "caption":"A decode step does one row of attention against the whole cache; every other operation touches one token."}
```

```diagram
{"type":"matrix","title":"Attention rows computed (prompt of 2, then 2 decode steps)","rows":["t0","t1","t2","t3"],"cols":["k0","k1","k2","k3"],
 "values":[[1,null,null,null],[1,1,null,null],[null,null,null,null],[null,null,null,null]],
 "steps":[
  {"values":[[1,null,null,null],[1,1,null,null],[null,null,null,null],[null,null,null,null]],"hl":[[0,0],[1,0],[1,1]],"note":"Prefill: the 2-token prompt runs as a chunk (Tq = Tk = 2); k0, k1, v0, v1 go into the cache."},
  {"values":[[1,null,null,null],[1,1,null,null],[1,1,1,null],[null,null,null,null]],"hl":[[2,0],[2,1],[2,2]],"note":"Decode t2: Tq = 1, Tk = 3. Only one new row; rows 0–1 are never recomputed."},
  {"values":[[1,null,null,null],[1,1,null,null],[1,1,1,null],[1,1,1,1]],"hl":[[3,0],[3,1],[3,2],[3,3]],"note":"Decode t3: Tq = 1, Tk = 4. Total work matches the lower triangle a full pass computes."}],
 "caption":"With the cache, each attention row is computed exactly once; without it, step t recomputes all t rows."}
```

## Solution

```python
import numpy as np

def layer_norm(x, eps=1e-5):
    mu = x.mean(-1, keepdims=True)
    return (x - mu) / np.sqrt(x.var(-1, keepdims=True) + eps)

def gelu(x):
    return 0.5 * x * (1 + np.tanh(np.sqrt(2 / np.pi) * (x + 0.044715 * x**3)))

def softmax(z):
    z = z - z.max(-1, keepdims=True)
    e = np.exp(z)
    return e / e.sum(-1, keepdims=True)

class KVCache:
    def __init__(self, L, H, T_max, dh):
        self.k = np.zeros((L, H, T_max, dh))                # preallocated: appends are O(1) writes
        self.v = np.zeros((L, H, T_max, dh))
        self.len = 0                                        # tokens already cached

class TinyLM:
    def __init__(self, V, C, H, L, T_max, seed=0):
        r = np.random.default_rng(seed)
        self.C, self.H, self.L, self.T_max = C, H, L, T_max
        self.wte = r.normal(0, 0.5, (V, C))                 # (V, C), also the tied output head
        self.wpe = r.normal(0, 0.5, (T_max, C))             # (T_max, C)
        self.layers = [dict(qkv=r.normal(0, C**-0.5, (C, 3 * C)), o=r.normal(0, C**-0.5, (C, C)),
                            w1=r.normal(0, C**-0.5, (C, 4 * C)), w2=r.normal(0, (4 * C)**-0.5, (4 * C, C)))
                       for _ in range(L)]

    def new_cache(self):
        return KVCache(self.L, self.H, self.T_max, self.C // self.H)

    def forward(self, tokens, cache=None):
        """tokens (T,) new ids -> logits (T, V). With a cache, attends to cached tokens and appends."""
        T, H, dh = len(tokens), self.H, self.C // self.H
        past = cache.len if cache is not None else 0
        assert past + T <= self.T_max
        x = self.wte[tokens] + self.wpe[past:past + T]      # (T, C) absolute positions
        for l, p in enumerate(self.layers):
            q, k, v = np.split(layer_norm(x) @ p["qkv"], 3, axis=-1)          # 3 x (T, C)
            q, k, v = (t.reshape(T, H, dh).transpose(1, 0, 2) for t in (q, k, v))  # (H, T, dh)
            if cache is not None:
                cache.k[l, :, past:past + T] = k            # write new keys/values
                cache.v[l, :, past:past + T] = v
                k, v = cache.k[l, :, :past + T], cache.v[l, :, :past + T]     # (H, Tk, dh)
            Tk = k.shape[1]
            S = q @ k.transpose(0, 2, 1) / np.sqrt(dh)      # (H, T, Tk)
            keep = np.tril(np.ones((T, Tk), dtype=bool), k=Tk - T)            # query i at past + i
            A = softmax(np.where(keep, S, -np.inf))         # (H, T, Tk)
            y = (A @ v).transpose(1, 0, 2).reshape(T, self.C)                  # (T, C)
            x = x + y @ p["o"]
            x = x + gelu(layer_norm(x) @ p["w1"]) @ p["w2"]
        if cache is not None:
            cache.len += T                                  # advance once, after every layer wrote
        return layer_norm(x) @ self.wte.T                   # (T, V)
```

## Tests

```python
model = TinyLM(V=50, C=32, H=4, L=3, T_max=64, seed=0)
rng = np.random.default_rng(1)
seq = rng.integers(0, 50, size=20)                          # (20,)

full = model.forward(seq)                                   # (20, V) no cache: reference

# 1. Token-by-token decoding from an empty cache equals the full pass at every position.
cache = model.new_cache()
steps = np.concatenate([model.forward(seq[t:t + 1], cache) for t in range(20)])   # (20, V)
np.testing.assert_allclose(steps, full, atol=1e-10)

# 2. Prefill a 7-token prompt as one chunk, then a 5-token chunk, then single tokens.
cache = model.new_cache()
parts = [model.forward(seq[:7], cache), model.forward(seq[7:12], cache)]
parts += [model.forward(seq[t:t + 1], cache) for t in range(12, 20)]
np.testing.assert_allclose(np.concatenate(parts), full, atol=1e-10)
assert cache.len == 20

# 3. Greedy generation: cached and uncached produce the same tokens.
def generate(model, prompt, n, use_cache):
    out = list(prompt)
    cache = model.new_cache() if use_cache else None
    logits = model.forward(np.array(out), cache)            # prefill
    for _ in range(n):
        nxt = int(logits[-1].argmax())
        out.append(nxt)
        logits = model.forward(np.array([nxt]), cache) if use_cache else model.forward(np.array(out))
    return out
a, b = generate(model, seq[:5], 30, True), generate(model, seq[:5], 30, False)
assert a == b, (a, b)

# 4. KV-cache memory for a LLaMA-2-7B-like shape: L = 32, H = 32, dh = 128, fp16.
per_token = 2 * 32 * 32 * 128 * 2                           # K and V, bytes
print(f"cached == full (max err {np.abs(steps - full).max():.1e}); greedy identical; "
      f"7B cache: {per_token / 2**20:.2f} MiB/token, {per_token * 4096 / 2**30:.1f} GiB per 4k sequence")
assert per_token == 2**19
```

## Variations & follow-ups the interviewer will ask

- **"Batch it with prompts of different lengths."** Left-pad prompts so every sequence's next token sits at the same index, pass a padding mask over keys, and compute positions per sequence (`cumsum(mask) - 1`). Serving systems avoid padding altogether with paged caches (vLLM's PagedAttention, Kwon et al., 2023).
- **"Memory is the bottleneck. Options?"** GQA/MQA (fewer K/V heads), quantized caches (int8/fp8), sliding-window attention (cache only the last \( W \) tokens), and cross-layer or latent caches (DeepSeek-V2's MLA caches a low-rank latent per token).

> [!DEF] Memory-bound vs compute-bound
> A computation is memory-bound when its speed is limited by how fast data can be moved from memory, and compute-bound when it is limited by how fast the processor can do arithmetic. The deciding number is arithmetic intensity: floating-point operations performed per byte read.

- **"Why is decoding memory-bound?"** Each step reads every weight and the whole cache to do one token's worth of math; arithmetic intensity is about 1–2 FLOPs per byte at batch 1, which is why batching many requests raises throughput.
- **"What about RoPE?"** Rotate each key at its absolute position before writing it to the cache; queries use position `past + i`.
- **"Beam search with a cache?"** After each step, reorder cache rows with the surviving beams' parent indices (`cache.k[:, parents]` with a beam dimension).

> [!PITFALL] Common bugs
> - Positions restart at 0 for every decode step (`wpe[:T]` instead of `wpe[past:past + T]`): logits differ from the full pass after the first token. Test 1 fails immediately.
> - Causal mask built as `tril(ones(T, T))` when `Tk > T`: shape error, or (after a careless broadcast) chunked prefill that cannot see the cache.
> - Advancing `cache.len` inside the layer loop: layer 2 then writes at the wrong offset.
> - Caching post-projection queries, or caching the layer input instead of K and V (then K and V are recomputed every step and nothing is saved).
> - Using `np.concatenate` to grow the cache every step: correct, but \( O(T^2) \) total copying; preallocate.

> [!DEEP] Prefill vs decode, and why the cache dominates serving
> Prefill processes the prompt in parallel and is compute-bound, like training. Decode produces one token per step per sequence and is memory-bandwidth-bound: the time per step is roughly (weight bytes + KV-cache bytes) / HBM bandwidth. For a 7B fp16 model on a GPU with about 2 TB/s, reading 14 GB of weights takes about 7 ms, so batch 1 decoding is near 140 tokens/s regardless of FLOPs. Batching shares the weight reads across sequences, but each sequence brings its own cache: at 0.5 MiB per token, 32 sequences of 4k tokens need 64 GiB of cache, more than the weights. That is why the field moved to GQA (LLaMA 2 70B onward), paged allocation, prefix caching (reusing the KV of shared system prompts), cache quantization, and speculative decoding (a small draft model proposes several tokens; the large model verifies them in one parallel pass, Leviathan et al., 2023).

> [!REMEMBER]
> - Cache K and V per layer; new tokens use positions `past + i` and the mask `tril(ones(T, Tk), k = Tk − T)`.
> - The test: cached decoding logits == full recompute logits, plus identical greedy generations.
> - KV memory per token = 2 · L · H_kv · dh · bytes; 0.5 MiB for a 7B-class model in fp16.

### Check yourself
- Why can keys and values of past tokens be cached in a causal transformer? :: Under a causal mask, a token's representation at every layer depends only on itself and earlier tokens, so it never changes when new tokens arrive.
- What two things must use the offset of previously cached tokens? :: The position embedding (or RoPE angle) and the causal mask between new queries and all keys.
- What is the definitive test for a KV-cache implementation? :: Logits from prefill plus incremental steps must equal the full no-cache forward pass to floating-point precision.
- How much KV-cache memory does a token need? :: 2 · layers · KV heads · head dim · bytes per value (K and V).
- Why is decoding memory-bandwidth-bound? :: Each step reads all weights and the cache to compute just one token per sequence, so FLOPs per byte are tiny.

### Flashcards
- KV cache: what is cached? :: Per layer, the keys and values of all previous tokens; not queries.
- KV cache causal mask for Tq new queries and Tk keys? :: np.tril(ones((Tq, Tk)), k = Tk − Tq).
- KV cache memory per token? :: 2 · L · H_kv · dh · bytes (0.5 MiB for LLaMA-2-7B in fp16).
- Prefill vs decode? :: Prefill: prompt in parallel, compute-bound. Decode: one token per step, memory-bound.
- PagedAttention? :: vLLM's block-based KV-cache allocation, removing fragmentation and padding waste.
- Ways to shrink the KV cache? :: GQA/MQA, quantization, sliding windows, latent caches (MLA).

# Drill: a LoRA linear layer with merge and unmerge
<!-- mins: 16 | tags: lora, peft, fine-tuning, pytorch -->

> [!TLDR]
> LoRA freezes a pretrained weight \( W_0 \) and learns a low-rank update \( \Delta W = \frac{\alpha}{r} BA \) with \( B \) of shape `(out, r)` and \( A \) of shape `(r, in)`. Because \( B \) starts at zero, the model is unchanged at step 0. After training, \( \Delta W \) can be **merged** into \( W_0 \) so inference costs nothing extra.

> [!DEF] Fine-tuning
> Continuing to train an already pretrained model on a smaller, task-specific dataset so it adapts to the new task while keeping what it learned in pretraining. Full fine-tuning updates every weight; parameter-efficient fine-tuning (PEFT) updates only a small number of added or selected parameters.

> [!DEF] Rank of a matrix
> The number of linearly independent rows (equivalently, columns) of a matrix: the number of independent directions it can output. A matrix written as a product \( BA \) with inner dimension \( r \) has rank at most \( r \), so it is described by far fewer numbers than a full matrix.
> *Example:* a 4096×4096 matrix of rank 8 can be stored as 4096×8 and 8×4096 factors, 65,536 numbers instead of 16.8 million.

> [!DEF] Low-rank adaptation (LoRA)
> A parameter-efficient fine-tuning method that freezes a pretrained weight matrix \( W_0 \) and learns only a low-rank correction \( \frac{\alpha}{r}BA \) added to it, where \( B \) and \( A \) are thin matrices with inner width \( r \) (often 8 to 64).

> [!DEF] Adapter merging
> Folding a trained LoRA update into the frozen weight, \( W \leftarrow W_0 + \frac{\alpha}{r}BA \), so the layer becomes a plain linear layer again with no extra inference cost; unmerging subtracts the same product to recover \( W_0 \).
## The task

Write `LoRALinear(base: nn.Linear, r, alpha, dropout=0.0)` in PyTorch:

- Freeze `base`; trainable `A (r, in)` (Kaiming-uniform init) and `B (out, r)` (zeros).
- `forward(x) = base(x) + (alpha / r) · dropout(x) Aᵀ Bᵀ`.
- `merge()` folds the update into `base.weight`; `unmerge()` removes it exactly. Forward must give the same output in both states.

## Think first

$$
h = W_0 x + \frac{\alpha}{r} B A x, \qquad W_0 \in \mathbb{R}^{d_{out}\times d_{in}},\; B \in \mathbb{R}^{d_{out}\times r},\; A \in \mathbb{R}^{r\times d_{in}},\; r \ll \min(d_{in}, d_{out})
$$

Here \( W_0 \) is the frozen pretrained weight, \( r \) the rank of the update, and \( \alpha \) a scaling constant so that changing \( r \) does not require re-tuning the learning rate.

> [!KEY] Hints
> - Compute `(x @ A.T) @ B.T`, never `x @ (B @ A).T`: the first costs \( O(r(d_{in}+d_{out})) \) per token, the second builds a full `(out, in)` matrix every call.
> - Zero-init **B**, not A: if both were zero, neither would get a gradient (\( \partial L/\partial A \propto B^\top \), \( \partial L/\partial B \propto A \)).
> - Trainable parameters: \( r(d_{in} + d_{out}) \) instead of \( d_{in} d_{out} \).
> - Merge: `W += scale * B @ A` under `torch.no_grad()`, and set a flag so forward skips the adapter path.

```diagram
{"type":"flow","title":"LoRA forward, with shapes","nodes":[
 {"id":"x","label":"x","sub":"(N, d_in)","kind":"tensor","col":0,"row":0},
 {"id":"w","label":"W₀ (frozen)","sub":"(d_out, d_in)","col":1,"row":0},
 {"id":"a","label":"A","sub":"(r, d_in) → (N, r)","col":0,"row":1,"hl":true},
 {"id":"b","label":"B · α/r","sub":"(d_out, r), init 0","col":1,"row":1},
 {"id":"p","label":"+","kind":"op","col":2,"row":0.5},
 {"id":"h","label":"h","sub":"(N, d_out)","kind":"tensor","col":2,"row":1.5}],
 "edges":[{"from":"x","to":"w"},{"from":"x","to":"a"},{"from":"a","to":"b"},{"from":"w","to":"p"},{"from":"b","to":"p"},{"from":"p","to":"h"}],
 "caption":"The adapter is a narrow bottleneck of width r beside the frozen weight; after merging, only W₀ + (α/r)BA remains."}
```

```diagram
{"type":"bars","title":"Trainable parameters for one 4096 × 4096 projection","log":true,"items":[
 {"label":"full fine-tune","value":16777216},{"label":"LoRA r = 64","value":524288},{"label":"LoRA r = 8","value":65536,"hl":true}],
 "caption":"r = 8 trains 0.39% of the matrix: r(d_in + d_out) = 8 × 8192."}
```

## Solution

```python
import math
import torch
import torch.nn as nn

class LoRALinear(nn.Module):
    def __init__(self, base: nn.Linear, r=8, alpha=16, dropout=0.0):
        super().__init__()
        self.base = base
        for p in self.base.parameters():
            p.requires_grad_(False)                                   # frozen W0 (and bias)
        self.scale = alpha / r
        self.A = nn.Parameter(torch.empty(r, base.in_features, dtype=base.weight.dtype))   # (r, in)
        self.B = nn.Parameter(torch.zeros(base.out_features, r, dtype=base.weight.dtype))  # (out, r)
        nn.init.kaiming_uniform_(self.A, a=math.sqrt(5))              # same init as nn.Linear
        self.drop = nn.Dropout(dropout)
        self.merged = False

    def forward(self, x):                                             # (..., in)
        y = self.base(x)                                              # (..., out)
        if not self.merged:
            y = y + (self.drop(x) @ self.A.T) @ self.B.T * self.scale  # (..., r) -> (..., out)
        return y

    @torch.no_grad()
    def merge(self):
        if not self.merged:
            self.base.weight += self.scale * (self.B @ self.A)        # (out, in)
            self.merged = True

    @torch.no_grad()
    def unmerge(self):
        if self.merged:
            self.base.weight -= self.scale * (self.B @ self.A)
            self.merged = False
```

## Tests

```python
torch.manual_seed(0)
d_in, d_out, r = 32, 24, 4
base = nn.Linear(d_in, d_out).double()
W0 = base.weight.detach().clone()
layer = LoRALinear(base, r=r, alpha=8)
x = torch.randn(256, d_in, dtype=torch.float64)

# 1. At init the layer is exactly the base layer, and only A, B train.
torch.testing.assert_close(layer(x), base(x), rtol=0, atol=0)
trainable = [n for n, p in layer.named_parameters() if p.requires_grad]
assert trainable == ["A", "B"]
assert sum(p.numel() for p in layer.parameters() if p.requires_grad) == r * (d_in + d_out)

# 2. At init only B gets a gradient (dL/dA is proportional to B = 0).
layer(x).pow(2).sum().backward()
assert torch.all(layer.A.grad == 0) and layer.B.grad.abs().sum() > 0
layer.zero_grad()

# 3. LoRA learns a rank-r change of the weights; W0 itself never moves.
delta_true = 0.3 * torch.randn(d_out, r, dtype=torch.float64) @ torch.randn(r, d_in, dtype=torch.float64)
with torch.no_grad():
    y_target = x @ (W0 + delta_true).T + base.bias
opt = torch.optim.Adam([layer.A, layer.B], lr=1e-2)
for step in range(3000):
    loss = (layer(x) - y_target).pow(2).mean()
    opt.zero_grad()
    loss.backward()
    opt.step()
assert loss.item() < 1e-6, loss.item()
torch.testing.assert_close(base.weight, W0, rtol=0, atol=0)
learned = layer.scale * (layer.B @ layer.A).detach()
assert torch.linalg.matrix_rank(learned) <= r
torch.testing.assert_close(learned, delta_true, atol=1e-3, rtol=0)

# 4. Merge / unmerge: same outputs, and W0 is restored.
with torch.no_grad():
    y_adapter = layer(x)
    layer.merge()
    torch.testing.assert_close(layer(x), y_adapter, atol=1e-10, rtol=0)
    torch.testing.assert_close(base(x), y_adapter, atol=1e-10, rtol=0)   # plain Linear now
    layer.merge()                                                       # idempotent
    layer.unmerge()
torch.testing.assert_close(base.weight, W0, atol=1e-12, rtol=0)
print(f"LoRA: identity at init, grads, rank-{r} fit (loss {loss.item():.1e}), merge/unmerge ok")
```

## Variations & follow-ups the interviewer will ask

- **"Wrap a whole model."** Walk `model.named_modules()`, and replace chosen `nn.Linear`s (commonly q, k, v, o projections, often the MLP too) with `LoRALinear(module)` via `setattr` on the parent. Freeze everything else.
- **"Why \( \alpha / r \)?"** So the update's scale stays similar when you change \( r \) and you can keep the learning rate. rsLoRA (Kalajdzievski, 2023) argues for \( \alpha/\sqrt{r} \) so higher ranks actually help.
- **"QLoRA?"** Store \( W_0 \) in 4-bit NF4, dequantize on the fly in forward, and keep A and B in bf16 (Dettmers et al., 2023). Merging into a 4-bit weight requires dequantizing first, and re-quantizing loses a little accuracy.
- **"Serve many adapters?"** Do not merge: keep one base model and apply per-request A, B (S-LoRA, Punica batch different adapters in one forward).
- **"DoRA?"** Decompose \( W \) into magnitude and direction and apply LoRA to the direction only (Liu et al., 2024).

> [!PITFALL] Common bugs
> - Initializing both A and B to zero: gradients of both are zero forever, so nothing trains (test 2 explains why).
> - Forgetting to freeze the base weight (or passing `model.parameters()` to the optimizer): you are doing full fine-tuning with extra steps.
> - Merging and then still adding the adapter path in forward: the update is applied twice.
> - Merging without `torch.no_grad()`: PyTorch raises ("Cannot assign non-leaf Tensor to parameter" or "a leaf Variable that requires grad is being used in an in-place operation"), because the update would join the autograd graph.
> - Mismatched dtypes: fp32 adapters on a bf16 base cause an error or silent upcasting; match dtypes or autocast.

> [!DEEP] Why low rank works, and what it gives up
> Aghajanyan et al. (2020) showed fine-tuning has a low "intrinsic dimension": a random low-dimensional subspace of parameters often suffices. Hu et al. (2021) applied this per matrix and found ranks as small as 1–8 on attention projections matched full fine-tuning on GPT-3 for many tasks, while cutting optimizer memory by orders of magnitude (no Adam moments for \( W_0 \)). The cost shows up on tasks that need new knowledge or skills: Biderman et al. (2024), "LoRA Learns Less and Forgets Less", found LoRA lags full fine-tuning on code and maths continued pre-training while preserving base capabilities better. Learning-rate behaviour also differs: with \( B = 0 \) the early dynamics are driven by \( B \) alone, and LoRA+ (Hayou et al., 2024) shows using a larger learning rate for \( B \) than \( A \) improves feature learning at large width.

> [!REMEMBER]
> - \( h = W_0x + \frac{\alpha}{r}BAx \); A Kaiming-init, B zero; base frozen.
> - Compute `(x @ A.T) @ B.T`; trainable params \( r(d_{in}+d_{out}) \).
> - Merge: `W += (α/r) B @ A` under no_grad; outputs identical, inference cost unchanged.

### Check yourself
- Why is B initialized to zero in LoRA? :: So BA = 0 and the adapted model equals the pretrained one at step 0.
- Why not initialize both A and B to zero? :: Each one's gradient is proportional to the other, so both would stay zero.
- How many trainable parameters does LoRA add to a d_in × d_out layer? :: r · (d_in + d_out).
- What does merging do and why is it useful? :: Adds (α/r)BA into W₀ so inference uses a single plain matmul with no extra latency.
- Why compute (x Aᵀ) Bᵀ instead of x (BA)ᵀ? :: It costs O(r(d_in + d_out)) per token instead of building a full d_out × d_in matrix.

### Flashcards
- LoRA forward? :: h = W₀x + (α/r) B A x, with A (r, d_in), B (d_out, r).
- LoRA init? :: A Kaiming/random, B zeros, so ΔW = 0 at start.
- LoRA merge? :: W₀ ← W₀ + (α/r) B A (under no_grad); unmerge subtracts it.
- QLoRA? :: 4-bit NF4 frozen base + bf16 LoRA adapters.
- rsLoRA scaling? :: α/√r instead of α/r.
- "LoRA learns less and forgets less"? :: LoRA underperforms full FT on new skills but preserves base abilities better (Biderman et al., 2024).

# Drill: DPO loss and InfoNCE (contrastive) loss
<!-- mins: 20 | tags: dpo, alignment, contrastive, infonce, pytorch -->

> [!TLDR]
> Both losses are **classification in disguise**. DPO is a logistic loss on "which response is preferred", where the logit is \( \beta \) times the difference of policy-vs-reference log-ratios. InfoNCE is cross-entropy over an \( N\times N \) similarity matrix whose correct "class" for row \( i \) is column \( i \). The hard part of DPO is computing **sequence log-probabilities** correctly: shift by one and mask the prompt and padding.

> [!DEF] Direct preference optimization (DPO)
> A method for aligning a language model with human preferences directly from pairs of responses (one preferred, one rejected) to the same prompt, without training a separate reward model or running reinforcement learning. Its loss is a logistic loss that raises the preferred response's probability relative to the rejected one, measured against a frozen reference model.

> [!DEF] Policy and reference model
> In preference tuning, the policy is the language model being trained, and the reference model is a frozen copy of its starting point. Losses such as DPO compare the two models' log-probabilities so the policy cannot drift arbitrarily far from the reference.

> [!DEF] Contrastive learning
> Learning embeddings by pulling matching pairs (positives, e.g. an image and its caption) close together and pushing non-matching pairs (negatives) apart, instead of predicting explicit labels.

> [!DEF] InfoNCE loss
> The standard contrastive loss: for each anchor, a softmax over its similarity to one positive and many negatives (usually the other items in the batch), trained with cross-entropy so the positive gets the highest probability. A temperature \( \tau \) controls how sharp the softmax is.
## The task

In PyTorch:

1. `sequence_logprobs(logits, input_ids, loss_mask)`: `logits (B, T, V)` from a causal LM on `input_ids (B, T)`; `loss_mask (B, T)` is 1 on response tokens. Return `(B,)` summed log-probs of the response.
2. `dpo_loss(pi_chosen, pi_rejected, ref_chosen, ref_rejected, beta)`: all `(B,)`; return the mean loss and the implicit rewards.
3. `info_nce(za, zb, tau, symmetric=True)`: `za, zb (N, D)` paired embeddings (row \( i \) of each is a positive pair).

## Think first

$$
\mathcal{L}_{\text{DPO}} = -\log \sigma\!\Big(\beta\big[(\log \pi_\theta(y_w\mid x) - \log \pi_{\text{ref}}(y_w\mid x)) - (\log \pi_\theta(y_l\mid x) - \log \pi_{\text{ref}}(y_l\mid x))\big]\Big)
$$

> [!DEF] Supervised fine-tuning (SFT)
> Fine-tuning a pretrained language model on example prompts paired with good responses, using the ordinary next-token cross-entropy loss. It usually comes before preference tuning, and the resulting model often serves as the reference model.

Here \( y_w \) and \( y_l \) are the chosen and rejected responses, \( \pi_\theta \) the policy being trained, \( \pi_{\text{ref}} \) the frozen reference (usually the SFT model), \( \sigma \) the logistic sigmoid, and \( \beta \) controls how far the policy may move from the reference (Rafailov et al., 2023).

$$
\mathcal{L}_{\text{InfoNCE}} = -\frac{1}{N}\sum_{i=1}^{N} \log \frac{\exp(s_{ii}/\tau)}{\sum_{j=1}^{N}\exp(s_{ij}/\tau)}, \qquad s_{ij} = \frac{a_i^\top b_j}{\lVert a_i\rVert\,\lVert b_j\rVert}
$$

Here \( s_{ij} \) is the cosine similarity of anchor \( i \) and candidate \( j \), \( \tau \) the temperature, and the other \( N-1 \) items in the batch serve as negatives (van den Oord et al., 2018; CLIP uses the symmetric version).

> [!KEY] Hints
> - Logits at position \( t \) predict token \( t+1 \): use `logits[:, :-1]` with `input_ids[:, 1:]` and `loss_mask[:, 1:]`.
> - `log_softmax` then `gather`; never `log(softmax(...))`.
> - DPO: use `-F.logsigmoid(z)`, which is stable for large \( |z| \). With policy = reference the loss is exactly \( \ln 2 \): that is test 1.
> - InfoNCE: `F.cross_entropy(sim / tau, torch.arange(N))`; symmetric = average with the transpose.

```diagram
{"type":"flow","title":"DPO, with shapes","nodes":[
 {"id":"pc","label":"policy log p(y_w)","sub":"(B,)","kind":"tensor","col":0,"row":0},
 {"id":"rc","label":"ref log p(y_w)","sub":"(B,), no grad","kind":"tensor","col":0,"row":1},
 {"id":"pr","label":"policy log p(y_l)","sub":"(B,)","kind":"tensor","col":0,"row":2},
 {"id":"rr","label":"ref log p(y_l)","sub":"(B,), no grad","kind":"tensor","col":0,"row":3},
 {"id":"w","label":"r_w = β(π − ref)","sub":"chosen reward","col":1,"row":0.5},
 {"id":"l","label":"r_l = β(π − ref)","sub":"rejected reward","col":1,"row":2.5},
 {"id":"loss","label":"−log σ(r_w − r_l)","sub":"mean over B","col":2,"row":1.5,"hl":true}],
 "edges":[{"from":"pc","to":"w"},{"from":"rc","to":"w"},{"from":"pr","to":"l"},{"from":"rr","to":"l"},{"from":"w","to":"loss"},{"from":"l","to":"loss"}],
 "caption":"Four forward passes (two models × two responses) reduce to one logistic loss per pair."}
```

```diagram
{"type":"matrix","title":"InfoNCE: similarities sᵢⱼ / τ for a batch of 4","rows":["a0","a1","a2","a3"],"cols":["b0","b1","b2","b3"],"scale":"heat","digits":1,
 "values":[[9.0,1.2,0.4,2.0],[0.8,8.5,1.5,0.2],[1.1,0.3,7.9,3.1],[2.2,0.9,0.6,9.4]],"hl":[[0,0],[1,1],[2,2],[3,3]],
 "caption":"Row i is a softmax classification whose correct class is column i; every other column is a free negative."}
```

## Solution

```python
import math
import torch
import torch.nn.functional as F

def sequence_logprobs(logits, input_ids, loss_mask):
    """logits (B, T, V), input_ids (B, T), loss_mask (B, T) 1 = response token -> (B,)."""
    logp = F.log_softmax(logits[:, :-1], dim=-1)                         # (B, T-1, V) predicts t+1; upcast bf16 first
    tok_logp = logp.gather(-1, input_ids[:, 1:].unsqueeze(-1)).squeeze(-1)  # (B, T-1)
    return (tok_logp * loss_mask[:, 1:]).sum(-1)                         # (B,)

def dpo_loss(pi_chosen, pi_rejected, ref_chosen, ref_rejected, beta=0.1):
    """All inputs (B,). Returns mean loss and the implicit rewards (detached)."""
    r_w = beta * (pi_chosen - ref_chosen)                                # (B,)
    r_l = beta * (pi_rejected - ref_rejected)                            # (B,)
    loss = -F.logsigmoid(r_w - r_l).mean()                               # stable for any margin
    return loss, r_w.detach(), r_l.detach()

def info_nce(za, zb, tau=0.07, symmetric=True):
    """za, zb (N, D); row i of za and row i of zb are a positive pair."""
    za, zb = F.normalize(za, dim=-1), F.normalize(zb, dim=-1)            # cosine similarity
    logits = za @ zb.T / tau                                             # (N, N)
    labels = torch.arange(len(za), device=za.device)                     # positives on the diagonal
    loss = F.cross_entropy(logits, labels)
    if symmetric:
        loss = 0.5 * (loss + F.cross_entropy(logits.T, labels))          # b -> a direction too (CLIP)
    return loss
```

## Tests

```python
torch.manual_seed(0)
t = lambda *v: torch.tensor(v, dtype=torch.float64)

# DPO 1. Policy == reference -> loss is exactly ln 2 for any log-probs.
x = torch.randn(5, dtype=torch.float64)
y = torch.randn(5, dtype=torch.float64)
loss, _, _ = dpo_loss(x, y, x.clone(), y.clone())
assert abs(loss.item() - math.log(2)) < 1e-12

# DPO 2. Hand example: beta 0.1, chosen log-ratio +2, rejected -3 -> z = 0.5, loss = log(1 + e^-0.5).
loss, rw, rl = dpo_loss(t(-10.0), t(-15.0), t(-12.0), t(-12.0), beta=0.1)
assert abs(loss.item() - math.log1p(math.exp(-0.5))) < 1e-12            # 0.474077
assert abs(rw.item() - 0.2) < 1e-12 and abs(rl.item() + 0.3) < 1e-12

# DPO 3. Stable for huge margins, and the gradient pushes the right way: dL/dpi_w = -beta * sigmoid(-z).
assert abs(dpo_loss(t(0.0), t(1e4), t(0.0), t(0.0), beta=0.1)[0].item() - 1000.0) < 1e-9
pw, pl = t(-10.0).requires_grad_(), t(-15.0).requires_grad_()
dpo_loss(pw, pl, t(-12.0), t(-12.0), beta=0.1)[0].backward()
assert abs(pw.grad.item() + 0.1 * torch.sigmoid(t(-0.5)).item()) < 1e-12 and pw.grad < 0 < pl.grad

# Sequence log-probs vs a loop; only response positions receive gradient.
B, T, V = 2, 6, 7
logits = torch.randn(B, T, V, dtype=torch.float64, requires_grad=True)
ids = torch.randint(0, V, (B, T))
mask = torch.tensor([[0, 0, 1, 1, 1, 0],                                 # prompt 2 tokens, response 3, pad 1
                     [0, 0, 0, 1, 1, 1]], dtype=torch.float64)
got = sequence_logprobs(logits, ids, mask)
want = torch.zeros(B, dtype=torch.float64)
for b in range(B):
    for s in range(1, T):
        if mask[b, s]:
            want[b] += torch.log_softmax(logits[b, s - 1], -1)[ids[b, s]]  # token s predicted at s-1
torch.testing.assert_close(got, want)
got.sum().backward()
used = logits.grad.abs().sum(-1) > 0                                     # (B, T)
assert used.tolist() == [[False, True, True, True, False, False], [False, False, True, True, True, False]]

# InfoNCE 1. Loop reference (one direction).
za, zb = torch.randn(8, 16, dtype=torch.float64), torch.randn(8, 16, dtype=torch.float64)
ref = 0.0
for i in range(8):
    s = torch.stack([F.cosine_similarity(za[i], zb[j], dim=0) for j in range(8)]) / 0.1
    ref += -(s[i] - torch.logsumexp(s, 0)) / 8
torch.testing.assert_close(info_nce(za, zb, 0.1, symmetric=False), ref)

# InfoNCE 2. Collapsed embeddings give exactly ln N; perfectly aligned orthogonal pairs give ~0.
assert abs(info_nce(torch.ones(8, 4), torch.ones(8, 4)).item() - math.log(8)) < 1e-6
e = torch.eye(8, dtype=torch.float64)
assert info_nce(e, 3 * e, tau=0.05).item() < 1e-7                       # scale-invariant: cosine
print("DPO: ln2, hand value, stability, gradient sign; seq log-probs; InfoNCE: loop, ln N, ~0 ok")
```

## Variations & follow-ups the interviewer will ask

- **"Where do the four log-probs come from?"** Concatenate chosen and rejected along the batch, run the policy once with grad and the reference once under `torch.no_grad()` (or precompute reference log-probs offline), then split.
- **"Sum or mean over tokens?"** DPO uses the **sum** (the sequence log-likelihood). Averaging per token changes the objective; length-normalized variants (SimPO, Meng et al., 2024) do it deliberately and drop the reference model.
- **"Other preference losses?"** IPO replaces the logistic loss with a squared loss \( (z - \tfrac{1}{2\beta})^2 \) to avoid over-fitting deterministic preferences (Azar et al., 2023); cDPO/label smoothing mixes in the flipped label.
- **"InfoNCE with a learnable temperature?"** CLIP learns \( \log(1/\tau) \) clamped so \( 1/\tau \le 100 \).
- **"Hard negatives? Bigger batches?"** More negatives tighten the bound \( I \ge \ln N - \mathcal{L} \); MoCo keeps a queue of past embeddings, SimCLR uses large batches; SigLIP replaces the softmax by per-pair sigmoid losses so no global normalization is needed.

> [!PITFALL] Common bugs
> - No shift: pairing `logits[:, t]` with `input_ids[:, t]` scores each token given **itself**; log-probs look great and training does nothing useful.
> - Including prompt or padding tokens in the sum: identical prompts cancel in the margin, but padding does not, and it biases toward length.
> - Letting gradients flow into the reference model, or using the policy's own current log-probs as the reference (the loss is then constant at ln 2).
> - `torch.log(torch.sigmoid(z))`: −inf for very negative z; use `F.logsigmoid`.
> - InfoNCE without normalizing embeddings, or with labels that are not `arange(N)` after shuffling one side only.

> [!DEEP] Where the DPO loss comes from
> RLHF maximizes \( \mathbb{E}[r(x,y)] - \beta\,\mathrm{KL}(\pi\,\|\,\pi_{\text{ref}}) \), whose optimum is \( \pi^*(y\mid x) \propto \pi_{\text{ref}}(y\mid x)\exp(r(x,y)/\beta) \). Inverting gives \( r(x,y) = \beta\log\frac{\pi^*(y\mid x)}{\pi_{\text{ref}}(y\mid x)} + \beta\log Z(x) \). Plug this into the Bradley–Terry preference model \( P(y_w \succ y_l) = \sigma(r_w - r_l) \): the intractable \( \log Z(x) \) cancels because both responses share the prompt, leaving a maximum-likelihood objective on the policy itself. Hence "your language model is secretly a reward model". Known failure modes: both chosen and rejected log-probs often **decrease** during training (only the margin grows), and DPO can over-optimize when preferences are near-deterministic, since the logistic loss keeps pushing the margin to infinity. For InfoNCE, Poole et al. (2019) show \( \ln N - \mathcal{L} \) is a lower bound on mutual information that saturates at \( \ln N \), one reason contrastive methods want large batches.

> [!REMEMBER]
> - DPO: \( -\log\sigma(\beta[(\pi_w - \text{ref}_w) - (\pi_l - \text{ref}_l)]) \) on **summed response** log-probs; equals ln 2 at init.
> - Sequence log-probs: `log_softmax(logits[:, :-1])` gathered at `ids[:, 1:]`, masked by `mask[:, 1:]`.
> - InfoNCE: cross-entropy of `normalize(a) @ normalize(b).T / τ` with labels `arange(N)`; collapsed = ln N.

### Check yourself
- What is the DPO loss value when the policy equals the reference? :: ln 2, because the margin is 0 and −log σ(0) = ln 2.
- How do you align logits and labels to get sequence log-probs from a causal LM? :: Use logits[:, :-1] with input_ids[:, 1:] (and the mask shifted the same way).
- Why does log Z(x) disappear from the DPO objective? :: Chosen and rejected share the prompt, so the partition term cancels in the reward difference.
- What are the labels in InfoNCE over a batch of N pairs? :: arange(N): the positive for row i is column i.
- What InfoNCE value do collapsed (identical) embeddings give? :: Exactly ln N, since every row is a uniform softmax.

### Flashcards
- DPO loss? :: −log σ(β[(log π(y_w) − log π_ref(y_w)) − (log π(y_l) − log π_ref(y_l))]).
- DPO implicit reward? :: β · (log π_θ(y|x) − log π_ref(y|x)).
- Stable −log σ(z) in PyTorch? :: −F.logsigmoid(z).
- InfoNCE loss? :: CE(normalize(a) normalize(b)ᵀ / τ, arange(N)); CLIP averages both directions.
- InfoNCE mutual-information bound? :: I(X; Y) ≥ ln N − L_InfoNCE.
- SimPO vs DPO? :: SimPO uses length-normalized log-probs and no reference model, plus a target margin.

# Drill: evaluation metrics: ROC-AUC, precision@k and NDCG
<!-- mins: 18 | tags: evaluation, metrics, ranking, auc, ndcg, numpy -->

> [!TLDR]
> ROC-AUC is the probability that a random positive is scored above a random negative, computable in \( O(n\log n) \) from **ranks** (ties count one half). Precision@k asks how many of the top k are relevant; NDCG@k also rewards putting the **most** relevant items **first**, normalized by the best possible ordering. Every one of them has a tie or empty-case trap.

> [!DEF] ROC curve
> A plot that shows how a scoring classifier trades off its two error rates as the decision threshold moves from high to low: the true positive rate (fraction of positives scored above the threshold) against the false positive rate (fraction of negatives scored above it).

> [!DEF] Area under the ROC curve (ROC-AUC)
> A threshold-free quality score for a binary classifier: the area under its ROC curve, which equals the probability that a randomly chosen positive example gets a higher score than a randomly chosen negative one (ties count one half). 0.5 is random guessing, 1.0 is perfect ordering.

> [!DEF] Precision@k
> A ranking metric: the fraction of the top \( k \) items returned by a system that are actually relevant.
> *Example:* if 3 of the top 4 search results are relevant, precision@4 = 0.75.

> [!DEF] Normalized discounted cumulative gain (NDCG)
> A ranking metric that sums the relevance of the returned items with weights that shrink with rank (\( 1/\log_2(i+1) \) at position \( i \)), then divides by the same sum for the best possible ordering, so the result lies between 0 and 1. Unlike precision@k it rewards placing the most relevant items first and supports graded relevance (0, 1, 2, 3...).
## The task

In NumPy, no scikit-learn:

- `roc_auc(y, s)`: `y (n,)` in {0, 1}, `s (n,)` scores. \( O(n \log n) \), ties handled.
- `precision_at_k(rel, scores, k)` and `ndcg_at_k(rel, scores, k)`: `rel (Q, n)` relevance per item (binary or graded) for Q queries, `scores (Q, n)`; return `(Q,)`.
- Test each against a slow definition.

## Think first

$$
\text{AUC} = P(s^+ > s^-) + \tfrac{1}{2}P(s^+ = s^-) = \frac{R_+ - n_+(n_+ + 1)/2}{n_+\, n_-}
$$

Here \( n_+, n_- \) are the numbers of positives and negatives, and \( R_+ \) is the sum of the (1-based, tie-averaged) ranks of the positives when all scores are sorted ascending: the Mann–Whitney U statistic.

$$
\text{DCG@}k = \sum_{i=1}^{k} \frac{2^{\text{rel}_i} - 1}{\log_2(i + 1)}, \qquad \text{NDCG@}k = \frac{\text{DCG@}k}{\text{IDCG@}k}
$$

Here \( \text{rel}_i \) is the relevance of the item ranked at position \( i \) by the model, and IDCG@k is the DCG of the ideal ordering (items sorted by true relevance), so NDCG lies in \( [0, 1] \).

> [!KEY] Hints
> - Average ranks with `np.unique(s, return_inverse=True, return_counts=True)`: the last rank of each tie group is `cumsum(counts)`; the average is `last − (counts − 1)/2`.
> - The slow reference is the definition: loop over all positive–negative pairs, 1 if ordered right, 0.5 if tied.
> - Ranking metrics: `order = argsort(-scores, axis=-1, kind="stable")`, then `take_along_axis(rel, order, -1)[:, :k]`.
> - IDCG uses the **true** relevances sorted, not the model's scores; if IDCG = 0 (no relevant items), define NDCG = 0 and say so.

```diagram
{"type":"plot","title":"ROC of the hand example (AUC = 3.5/6)","x":[0,1],"y":[0,1],"xlabel":"false positive rate","ylabel":"true positive rate",
 "series":[{"label":"model","points":[[0,0],[0,0.333],[0.5,0.333],[0.5,0.667],[1,1]],"kind":"line"},{"label":"random","fn":"x","style":"dashed"}],
 "marks":[{"at":[0.5,0.667],"label":"threshold 0.7"},{"at":[1,1],"label":"tie at 0.3: diagonal step"}],
 "caption":"Each threshold adds a point; a tie between a positive and a negative moves diagonally, which is where the ½ comes from."}
```

```diagram
{"type":"bars","title":"NDCG position discount 1/log₂(i + 1)","items":[{"label":"rank 1","value":1,"hl":true},{"label":"rank 2","value":0.631},{"label":"rank 3","value":0.5},{"label":"rank 4","value":0.431},{"label":"rank 5","value":0.387},{"label":"rank 10","value":0.289}],
 "caption":"Moving a relevant item from rank 2 to rank 1 is worth more than moving it from rank 10 to rank 5."}
```

## Solution

```python
import numpy as np

def average_ranks(x):
    """1-based ranks of x (ascending); tied values share the average of their ranks."""
    _, inv, counts = np.unique(x, return_inverse=True, return_counts=True)
    last = np.cumsum(counts)                                # rank of the last member of each tie group
    return (last - (counts - 1) / 2.0)[inv]                 # (n,)

def roc_auc(y, s):
    y = np.asarray(y).astype(bool)
    n_pos, n_neg = y.sum(), (~y).sum()
    if n_pos == 0 or n_neg == 0:
        raise ValueError("AUC is undefined with only one class")
    r = average_ranks(np.asarray(s, dtype=float))
    return (r[y].sum() - n_pos * (n_pos + 1) / 2.0) / (n_pos * n_neg)

def _ranked(rel, scores, k):
    order = np.argsort(-scores, axis=-1, kind="stable")    # (Q, n) best first; ties -> lower index first
    return np.take_along_axis(rel, order, axis=-1)[:, :k]  # (Q, k) relevance in ranked order

def precision_at_k(rel, scores, k):
    return (_ranked(rel, scores, k) > 0).sum(-1) / k        # (Q,); divide by k even if n < k

def ndcg_at_k(rel, scores, k):
    rel = np.asarray(rel, dtype=float)
    disc = 1.0 / np.log2(np.arange(2, k + 2))               # (k,) positions 1..k
    gains = 2.0 ** _ranked(rel, scores, k) - 1              # (Q, k')
    dcg = (gains * disc[:gains.shape[-1]]).sum(-1)          # (Q,)
    ideal = -np.sort(-rel, axis=-1)[:, :k]                  # true relevances, best first
    idcg = ((2.0 ** ideal - 1) * disc[:ideal.shape[-1]]).sum(-1)
    return np.where(idcg > 0, dcg / np.where(idcg > 0, idcg, 1.0), 0.0)   # no relevant items -> 0
```

## Tests

```python
def auc_pairs(y, s):
    """Slow reference: the definition over all positive-negative pairs."""
    pos, neg = s[y == 1], s[y == 0]
    return np.mean([1.0 if p > q else 0.5 if p == q else 0.0 for p in pos for q in neg])

def auc_trapezoid(y, s):
    """ROC curve from distinct thresholds, area by the trapezoid rule."""
    order = np.argsort(-s, kind="stable")
    ys, ss = y[order], s[order]
    tps, fps = np.cumsum(ys), np.cumsum(1 - ys)
    idx = np.r_[np.nonzero(np.diff(ss))[0], len(s) - 1]     # last index of each distinct score
    tpr = np.r_[0, tps[idx]] / tps[-1]
    fpr = np.r_[0, fps[idx]] / fps[-1]
    return np.trapezoid(tpr, fpr)

# AUC 1. Hand example from the diagram: 3 positives, 2 negatives, one tied pair.
y = np.array([1, 0, 1, 0, 1]); s = np.array([0.9, 0.8, 0.7, 0.3, 0.3])
assert np.isclose(roc_auc(y, s), 3.5 / 6) and np.isclose(auc_trapezoid(y, s), 3.5 / 6)
np.testing.assert_allclose(average_ranks(s), [5, 4, 3, 1.5, 1.5])

# AUC 2. Random data with many ties: rank formula == pair definition == trapezoid.
rng = np.random.default_rng(0)
for _ in range(50):
    y = rng.integers(0, 2, 60); y[:2] = [0, 1]
    s = np.round(rng.normal(size=60) + y, 1)                # rounding creates ties
    a = roc_auc(y, s)
    assert np.isclose(a, auc_pairs(y, s)) and np.isclose(a, auc_trapezoid(y, s))
    assert np.isclose(roc_auc(y, np.exp(3 * s)), a)          # invariant to monotone transforms
    assert np.isclose(roc_auc(y, -s), 1 - a)                 # flipping scores flips AUC
assert roc_auc([0, 0, 1, 1], [1, 1, 1, 1]) == 0.5           # constant scores

# Ranking 1. Hand example: relevance in ranked order [3, 2, 3, 0, 1, 2].
rel = np.array([[3, 2, 3, 0, 1, 2]]); scores = np.array([[6.0, 5, 4, 3, 2, 1]])
np.testing.assert_allclose(precision_at_k(rel, scores, 3), [1.0])
np.testing.assert_allclose(precision_at_k(rel, scores, 4), [0.75])
d = 7 + 3 / np.log2(3) + 7 / 2 + 0 + 1 / np.log2(6) + 3 / np.log2(7)       # gains 2^rel - 1
i = 7 + 7 / np.log2(3) + 3 / 2 + 3 / np.log2(5) + 1 / np.log2(6) + 0       # ideal [3, 3, 2, 2, 1, 0]
np.testing.assert_allclose(ndcg_at_k(rel, scores, 6), [d / i])
print(f"NDCG@6 hand example = {d / i:.4f}")                                   # 0.9488

# Ranking 2. Batched queries vs a per-query loop; perfect ordering = 1; no relevant items = 0.
R = rng.integers(0, 4, size=(20, 15)); S = rng.normal(size=(20, 15))
def ndcg_loop(r, s, k):
    ranked = r[np.argsort(-s, kind="stable")][:k]
    dcg = sum((2.0 ** g - 1) / np.log2(p + 2) for p, g in enumerate(ranked))
    idcg = sum((2.0 ** g - 1) / np.log2(p + 2) for p, g in enumerate(sorted(r, reverse=True)[:k]))
    return dcg / idcg if idcg > 0 else 0.0
np.testing.assert_allclose(ndcg_at_k(R, S, 5), [ndcg_loop(R[q], S[q], 5) for q in range(20)])
np.testing.assert_allclose(ndcg_at_k(R, R + 0.0, 10), 1.0)                  # scores = true relevance
assert ndcg_at_k(np.zeros((1, 5)), rng.normal(size=(1, 5)), 3)[0] == 0.0
print("AUC: hand, pairs, trapezoid, invariances; precision@k; NDCG hand, batched, edges ok")
```

## Variations & follow-ups the interviewer will ask

> [!DEF] Average precision (AP, PR-AUC)
> A summary of the precision–recall trade-off of a ranked list: the average of precision@k taken at each position \( k \) where a relevant (positive) item appears. Its mean over queries is called mean average precision (MAP).

- **"PR-AUC / average precision?"** \( \text{AP} = \frac{1}{n_+}\sum_{k:\,y_k = 1} \text{precision@}k \) over the ranked list. Prefer it to ROC-AUC under heavy class imbalance: ROC-AUC can look excellent while precision at useful thresholds is poor.
- **"Recall@k, MRR, hit rate?"** Recall@k divides hits by the number of relevant items; MRR averages \( 1/\text{rank} \) of the first relevant item; HR@k is "any hit in the top k".
- **"Linear or exponential gain in NDCG?"** \( 2^{\text{rel}} - 1 \) (Burges et al., 2005) emphasizes highly relevant items; linear gain \( \text{rel} \) is also common. Always state which one, since numbers are not comparable.
- **"AUC on 1 billion rows?"** Sort once (or histogram scores into bins and count positives/negatives per bin, which is what streaming metrics do), then the rank formula is a single pass.
- **"Is AUC a proper metric for calibration?"** No: it only depends on the ordering. Use log loss, Brier score or a reliability diagram (ECE) for calibration.

> [!PITFALL] Common bugs
> - Ignoring ties: sorting and counting with strict `>` gives a different (and order-dependent) AUC whenever scores repeat, which is common with quantized or rounded scores.
> - The O(n²) pairwise loop or an (n_pos, n_neg) broadcast in production: fine as a test, out of memory at scale.
> - IDCG computed from the **model's** ranking (always gives NDCG = 1) or over all items instead of the top k.
> - Precision@k dividing by the number of retrieved items when fewer than k exist, silently inflating it; state the convention.
> - Averaging per-query NDCG with queries that have no relevant items counted as 1 (or as NaN that `np.mean` propagates).

> [!DEEP] What these metrics really measure
> AUC equals the Wilcoxon–Mann–Whitney statistic (Hanley & McNeil, 1982): it is the normalized number of correctly ordered positive–negative pairs, so it is threshold-free and invariant to any monotone transform of the scores, but it weights all pairs equally, including pairs deep in the tail that no deployed threshold will ever separate. That is why ranking and retrieval use top-heavy metrics. NDCG's \( 1/\log_2(i+1) \) discount comes from Järvelin & Kekäläinen (2002); LambdaRank/LambdaMART (Burges, 2010) optimize it by weighting pairwise gradients by \( |\Delta\text{NDCG}| \) from swapping two items, since NDCG itself is piecewise constant in the scores and has zero gradient almost everywhere. Offline metric gains do not always transfer online: position bias in logged clicks means "relevance labels" from clicks need debiasing (inverse propensity weighting) before NDCG on them means much.

> [!REMEMBER]
> - AUC = (sum of positive ranks − n₊(n₊+1)/2) / (n₊n₋), tie-averaged ranks; pairs and trapezoid as references.
> - Precision@k = relevant in top k / k; NDCG@k = DCG of model order / DCG of ideal order, discount 1/log₂(i+1).
> - State conventions: tie handling, gain function, empty-query value.

### Check yourself
- What probability does ROC-AUC equal? :: P(score of a random positive > score of a random negative), with ties counting one half.
- How do you compute AUC in O(n log n)? :: Rank all scores with tie-averaged ranks; AUC = (R₊ − n₊(n₊+1)/2)/(n₊n₋).
- What is IDCG@k? :: The DCG@k of the ideal ordering, items sorted by their true relevance.
- Why is AUC invariant to applying exp to the scores? :: It depends only on the ordering of scores, which any strictly increasing transform preserves.
- When would you prefer average precision over ROC-AUC? :: Under heavy class imbalance, where ROC-AUC stays high even when precision at useful thresholds is low.

### Flashcards
- ROC-AUC rank formula? :: (R₊ − n₊(n₊+1)/2) / (n₊ n₋) with tie-averaged ascending ranks.
- DCG@k? :: Σᵢ₌₁ᵏ (2^relᵢ − 1) / log₂(i + 1).
- NDCG@k? :: DCG@k / IDCG@k, IDCG from true relevances sorted descending; 0 if no relevant items.
- Precision@k vs recall@k? :: Hits in top k divided by k vs divided by the total number of relevant items.
- MRR? :: Mean over queries of 1 / rank of the first relevant item.
- Average precision? :: Mean of precision@k over the ranks k of the relevant items.

# Reviewing AI-generated ML code: a checklist with 10 seeded-bug examples
<!-- mins: 25 | tags: code-review, debugging, testing, numpy, pytorch -->

> [!TLDR]
> AI-generated ML code usually **runs**: shapes line up, the loss is a finite number, and the bug is silent. Review it with a fixed checklist (shapes, axes, numerics, masks and shifts, train/eval state, the optimizer loop, the data pipeline), then **write the one test that would fail** if the suspected bug were real. Ten seeded bugs below, each with the test that exposes it.

> [!DEF] Silent bug
> A defect that produces no error, crash or obviously broken output: the code runs and the loss is a finite, often decreasing number, yet the computation is not what was intended. Most ML bugs are of this kind.
> *Example:* a softmax normalized over the batch axis instead of the class axis.

> [!DEF] Seeded bug
> A bug deliberately planted in otherwise working code, used to practise code review or to check that a test suite is strong enough to catch it.

> [!DEF] Data leakage
> Any path by which information from the evaluation (test) data, or from the future, reaches the model or its preprocessing during training, making reported metrics better than real-world performance.
> *Example:* standardizing features with a mean computed over the training and test sets together.
## The problem

Interviewers increasingly hand you code ("this was written by a model, is it right?") and score how fast you find what is wrong and how you prove it. Day to day, you will review far more ML code than you write.

ML bugs are uniquely quiet. A wrong axis, a missing shift or a mask off by one still produces a decreasing loss curve. Reading for syntax finds nothing; you need to read for **meaning**, then confirm with evidence.

## The review checklist

```diagram
{"type":"mindmap","center":"Review ML code","branches":[
 {"label":"Shapes","items":["Annotate every line","(n,) vs (n, 1)","view vs transpose"]},
 {"label":"Axes + reductions","items":["softmax axis","mean vs sum","which dim is batch"]},
 {"label":"Numerics","items":["exp / log of raw logits","eps placement","fp16 overflow"]},
 {"label":"Masks + shifts","items":["causal diagonal","padding in loss","labels shifted by 1"],"hl":true},
 {"label":"State","items":["train() / eval()","zero_grad","no_grad at eval"]},
 {"label":"Data","items":["X, y aligned","leakage across split","shuffle per epoch"]}]}
```

| Area | Question to ask of every line | Typical silent failure |
|---|---|---|
| Shapes | What is the shape here? Write it in a comment. | Broadcast to `(n, n)`, scrambled heads |
| Axes | Which axis is reduced, and is it the right one? | Softmax over the batch |
| Numerics | Can any `exp` overflow or `log` see 0? | NaN after some steps, or `inf` loss |
| Masks / shifts | Can position t see t? t+1? Does padding count? | Leakage of the future, copy-task loss |
| State | Is the model in the right mode, are gradients fresh? | Dropout at eval, accumulating gradients |
| Data | Are inputs and labels still paired? Any test data in fitting? | Chance-level accuracy, optimistic metrics |

## How to review: the procedure

```diagram
{"type":"flow","title":"From suspicion to proof","nodes":[
 {"id":"a","label":"Read the spec","sub":"what should it compute?","col":0,"row":0},
 {"id":"b","label":"Annotate shapes","sub":"every tensor line","col":1,"row":0},
 {"id":"c","label":"Walk the checklist","sub":"axes, numerics, masks, state, data","col":2,"row":0},
 {"id":"d","label":"Form a hypothesis","sub":"'softmax over batch'","col":2,"row":1},
 {"id":"e","label":"Write the failing test","sub":"invariant or reference","col":1,"row":1,"hl":true},
 {"id":"f","label":"Fix + rerun","sub":"test now passes","col":0,"row":1}],
 "edges":[{"from":"a","to":"b"},{"from":"b","to":"c"},{"from":"c","to":"d"},{"from":"d","to":"e"},{"from":"e","to":"f"}],
 "caption":"A review claim without a failing test is an opinion; with one, it is a bug report."}
```

> [!KEY] The tests that catch most bugs
> Rows sum to 1. Output unchanged when the future changes. Loss at init \( \approx \ln V \). Loss reaches ~0 when overfitting one batch. Matches a slow loop reference. Matches the library implementation with copied weights. Two eval passes give identical outputs.

## The 10 seeded bugs

Each block below is runnable: it shows the bug, the symptom and the test that catches it. Shared imports first.

```python
import math
import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
rng = np.random.default_rng(0)
torch.manual_seed(0)
```

### Bug 1: softmax over the wrong axis

```python
def softmax_bug(z):                                         # z (B, V)
    e = np.exp(z - z.max(axis=-1, keepdims=True))
    return e / e.sum(axis=0, keepdims=True)                 # BUG: normalizes over the batch

def softmax_fix(z):
    e = np.exp(z - z.max(axis=-1, keepdims=True))
    return e / e.sum(axis=-1, keepdims=True)

z = rng.normal(size=(4, 4))                                 # square: no shape error to warn you
assert not np.allclose(softmax_bug(z).sum(-1), 1)           # invariant test catches it
assert np.allclose(softmax_fix(z).sum(-1), 1)
```

Symptom: trains "somewhat", because each column is still a distribution. Test: every row sums to 1.

### Bug 2: log of a softmax on raw logits

```python
def ce_bug(z, y):                                           # z (B, V), y (B,)
    p = np.exp(z) / np.exp(z).sum(-1, keepdims=True)        # BUG: exp(1000) = inf
    return -np.log(p[np.arange(len(y)), y]).mean()

def ce_fix(z, y):
    m = z.max(-1, keepdims=True)
    logZ = m[:, 0] + np.log(np.exp(z - m).sum(-1))          # log-sum-exp
    return (logZ - z[np.arange(len(y)), y]).mean()

z, y = np.array([[1000.0, 0.0], [0.0, 1000.0]]), np.array([0, 0])
with np.errstate(all="ignore"):
    assert np.isnan(ce_bug(z, y))                           # inf / inf = NaN
assert np.isclose(ce_fix(z, y), 500.0)                      # (0 + 1000) / 2
```

Symptom: NaN after a few thousand steps, once some logit grows large. Test: extreme inputs (1e3, -1e3) must give finite, exact values.

### Bug 3: a causal mask that hides the diagonal

```python
def causal_attn(x, k_offset):                               # x (T, d); self-attention, Q = K = V = x
    T = len(x)
    S = x @ x.T / np.sqrt(x.shape[1])
    S[np.triu(np.ones((T, T), dtype=bool), k=k_offset)] = -np.inf   # positions to BLOCK
    S = S - S.max(-1, keepdims=True)
    P = np.exp(S); P /= P.sum(-1, keepdims=True)
    return P @ x

x = rng.normal(size=(4, 3))
with np.errstate(all="ignore"):
    out_bug = causal_attn(x, k_offset=0)                    # BUG: blocks j >= i, including i itself
assert np.isnan(out_bug[0]).all()                           # token 0 sees nothing -> NaN
np.testing.assert_allclose(causal_attn(x, k_offset=1)[0], x[0])   # token 0 attends only to itself
```

Symptom: NaN at position 0, or (with a finite fill like `-1e9`) a model where no token sees itself. Test: the first position's output must equal its own value vector.

### Bug 4: `(n, 1)` minus `(n,)` broadcasts to `(n, n)`

```python
X = rng.normal(size=(50, 3)); w = rng.normal(size=(3, 1)); y = rng.normal(size=50)
pred = X @ w                                                # (50, 1)
loss_bug = ((pred - y) ** 2).mean()                         # BUG: (50, 1) - (50,) -> (50, 50)
loss_fix = ((pred[:, 0] - y) ** 2).mean()
loss_loop = sum((pred[i, 0] - y[i]) ** 2 for i in range(50)) / 50
assert np.isclose(loss_fix, loss_loop) and not np.isclose(loss_bug, loss_loop)
assert (pred - y).shape == (50, 50)                         # one shape assert would have caught it
```

Symptom: the loss decreases but plateaus high; gradients are averaged over all pairs. Test: compare with a loop, or `assert pred.shape == y.shape`.

### Bug 5: shuffling features and labels separately

```python
X = rng.normal(size=(500, 2)); y = (X[:, 0] + X[:, 1] > 0).astype(int)
Xb, yb = X.copy(), y.copy()
rng.shuffle(Xb); rng.shuffle(yb)                            # BUG: two different permutations
perm = rng.permutation(len(X)); Xf, yf = X[perm], y[perm]   # FIX: one permutation for both

def agreement(X, y):                                        # how well the true rule explains the labels
    return np.mean((X[:, 0] + X[:, 1] > 0) == y)
assert agreement(Xf, yf) == 1.0 and abs(agreement(Xb, yb) - 0.5) < 0.1
```

Symptom: training accuracy stuck at chance (or a model that memorizes noise). Test: a known relation (or simply `X[i]` still paired with `y[i]`) survives the pipeline.

### Bug 6: softmax before `F.cross_entropy`

```python
V = 10
logits = torch.full((1, V), -20.0); logits[0, 3] = 20.0     # a perfectly confident, correct model
target = torch.tensor([3])
loss_bug = F.cross_entropy(torch.softmax(logits, -1), target)   # BUG: cross_entropy applies log_softmax itself
loss_fix = F.cross_entropy(logits, target)
assert abs(loss_bug.item() - math.log(1 + (V - 1) / math.e)) < 1e-4   # stuck at 1.46, can never reach 0
assert loss_fix.item() < 1e-6
```

Symptom: the loss plateaus at a strange floor and gradients are tiny. Test: a perfect model must get a loss near 0.

### Bug 7: no `zero_grad()` in the training loop

```python
def train(zero_grad):
    w = torch.tensor([0.0], requires_grad=True)
    opt = torch.optim.SGD([w], lr=0.1)
    for _ in range(200):
        if zero_grad:
            opt.zero_grad()
        loss = ((w - 3.0) ** 2).sum()
        loss.backward()                                     # .grad ACCUMULATES across calls
        opt.step()
    return w.item()

assert abs(train(zero_grad=True) - 3.0) < 1e-4
assert abs(train(zero_grad=False) - 3.0) > 0.5              # BUG: steps use the sum of all past gradients
```

Symptom: oscillation or divergence that a smaller learning rate only delays. Test: on a convex toy problem the loop must converge to the known optimum.

### Bug 8: evaluating without `model.eval()`

```python
net = nn.Sequential(nn.Linear(4, 16), nn.BatchNorm1d(16), nn.ReLU(), nn.Dropout(0.5), nn.Linear(16, 2))
xb = torch.randn(32, 4)
net.train(); net(torch.randn(64, 4) * 3 + 1)                # one training step's forward
with torch.no_grad():
    stats_before = net[1].running_mean.clone()
    a, b = net(xb), net(xb)                                 # BUG: still in train mode
    assert not torch.allclose(a, b)                         # dropout: two "evals" disagree
    assert not torch.allclose(net[1].running_mean, stats_before)   # BN statistics drifted on eval data
    net.eval()                                              # FIX
    torch.testing.assert_close(net(xb), net(xb))
```

Symptom: noisy validation metrics, and BatchNorm running statistics silently fitted to the evaluation set. Test: two evaluation passes must be identical, and evaluation must not change any buffer.

### Bug 9: splitting heads with `view` alone

```python
B, T, C, H = 2, 5, 8, 2
q = torch.randn(B, T, C)
heads_bug = q.view(B, H, T, C // H)                         # BUG: same shape, mixes tokens into heads
heads_fix = q.view(B, T, H, C // H).transpose(1, 2)         # (B, H, T, dh)
ref = torch.stack([q[..., h * (C // H):(h + 1) * (C // H)] for h in range(H)], dim=1)  # head h = channel slice h
torch.testing.assert_close(heads_fix, ref)
assert not torch.allclose(heads_bug, ref)
```

Symptom: the model trains, a little worse; attention patterns look odd. Test: compare with a per-head slicing reference.

### Bug 10: next-token labels not shifted

```python
V, T = 50, 12
ids = torch.randint(0, V, (4, T))
copy_logits = 30.0 * F.one_hot(ids, V).float()              # a "model" that just copies its input
loss_bug = F.cross_entropy(copy_logits.reshape(-1, V), ids.reshape(-1))        # BUG: target = input
loss_fix = F.cross_entropy(copy_logits[:, :-1].reshape(-1, V), ids[:, 1:].reshape(-1))
assert loss_bug.item() < 1e-6                               # a trivial model looks perfect
assert loss_fix.item() > 5.0                                # and is exposed once labels are shifted
```

Symptom: the loss falls to ~0 within a few hundred steps and generation is garbage. Test: a copy model must **not** score well; or check that the loss at init is \( \approx \ln V \) and does not collapse suspiciously fast.

```python
print("all 10 seeded bugs reproduced and caught by their tests")
```

## Worked example: reviewing a snippet out loud

```diagram
{"type":"sequence","title":"A 3-minute review","actors":["You","Code"],"reveal":true,"messages":[
 {"from":"You","to":"Code","label":"What are the shapes?","why":"Annotate: logits (B, T, V), targets (B, T)."},
 {"from":"Code","to":"You","label":"loss = CE(logits.view(-1, V), ids.view(-1))","why":"Logits and targets come from the same ids with no shift."},
 {"from":"You","to":"Code","label":"Hypothesis: labels not shifted","hl":true,"why":"Position t is trained to predict token t, which it can see."},
 {"from":"You","to":"Code","label":"Test: copy model loss","why":"If a copy model gets ~0 loss, the objective is wrong. It does: bug confirmed."},
 {"from":"You","to":"Code","label":"Fix: logits[:, :-1] vs ids[:, 1:]","why":"Rerun: copy model now has high loss; real training starts at ≈ ln V."}]}
```

> [!PITFALL] Reviewing by reading only
> "Looks right" is not evidence. AI-written code is fluent and well commented, which makes silent bugs more convincing, not less. Every claim in your review should come with a two-line test or a hand calculation.

> [!PITFALL] Trusting a decreasing loss
> Bugs 4, 6, 9 and 10 all train with a falling loss. Compare against the expected numbers: \( \ln V \) at init, a known optimum on a toy problem, a reference implementation.

> [!DEEP] Why ML bugs are silent, and how experienced reviewers think
> Neural networks are robust optimizers: given a broken objective, they find the best solution to the problem you **actually** wrote. A scrambled head split is just a different fixed permutation the next layer can partly undo; a missing shift is a solvable (trivial) task; dropout at eval is noise the metric averages over. That is why Karpathy's "recipe for training neural networks" (2019) insists on verifying the loss at init, overfitting one batch, visualizing the exact tensors entering the network, and adding complexity one step at a time. Experienced reviewers also look for **distribution-level** bugs that no unit test sees: train/test leakage through normalization fitted on all data or duplicate items across splits, evaluation sets contaminated by pretraining data, a tokenizer or preprocessing mismatch between training and serving, and metrics computed on padded positions. For these, the evidence is a comparison: metric on a clean held-out set, a deduplication check, or the same input pushed through both pipelines.

> [!REMEMBER]
> - Checklist: shapes, axes, numerics, masks and shifts, train/eval state, optimizer loop, data pairing and leakage.
> - Turn every suspicion into a failing test: invariant, slow reference, library reference, or expected loss value.
> - A falling loss proves nothing; ln V at init, overfit-one-batch, and copy-model checks do.

### Check yourself
- Why are ML bugs often silent? :: The code still runs and the optimizer minimizes whatever objective was actually written, so the loss still falls.
- What test exposes a softmax over the wrong axis? :: Assert every row of the output sums to 1 (use a square input so shapes do not hide it).
- What is the loss floor when softmax is applied before F.cross_entropy for V classes and a perfect model? :: log(1 + (V − 1)/e), about 1.46 for V = 10, instead of 0.
- How do you prove next-token labels are not shifted? :: A model that copies its input gets near-zero loss; with correct shifting it must score badly.
- Which two things go wrong when evaluating without model.eval()? :: Dropout stays active (non-deterministic outputs) and BatchNorm uses batch statistics and updates its running stats on eval data.

### Flashcards
- ML code review checklist? :: Shapes, axes/reductions, numerics, masks/shifts, train-eval state, optimizer loop, data pairing/leakage.
- Test for missing zero_grad? :: A convex toy problem must converge to its known optimum; accumulating gradients oscillate.
- Test for causal-mask diagonal bug? :: Position 0's output must equal its own value vector (no NaN).
- Test for head-split view bug? :: Compare against slicing channel block h for head h.
- Test for (n, 1) vs (n,) broadcasting? :: assert pred.shape == y.shape, or compare loss with a loop.
- Double softmax symptom? :: Loss floor > 0 and tiny gradients; F.cross_entropy expects raw logits.
- Shuffled X and y separately? :: Labels decouple from features; accuracy at chance. Use one permutation for both.

