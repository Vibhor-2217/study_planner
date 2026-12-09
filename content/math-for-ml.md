# Why math for ML, and how little you need to start
<!-- mins: 9 | tags: math, notation, overview -->

> [!TLDR]
> Machine learning is "pick a function with adjustable numbers, score it with one number (the loss), and nudge the numbers to lower the score". Four branches of maths power that sentence: linear algebra (data and models), calculus (nudging), probability and statistics (uncertainty and where losses come from), and information theory (the classification loss). Every formula you meet translates into a line of NumPy.

## The problem

Open any ML paper or library docstring and you meet symbols: \( \sum \), \( \partial L / \partial w \), \( \mathbb{E}[x] \), \( \operatorname{softmax}(Wx + b) \). Without a way to read them, ML stays a black box you can only copy-paste.

The good news: the core of practical ML uses a small, specific slice of mathematics. You do not need a degree. You need to be fluent with about a dozen ideas, and every one of them maps to a line of NumPy.

## What ML actually is, mathematically

Almost every ML method is this sentence:

> Choose a function with adjustable numbers (parameters), measure how wrong it is on data with a single number (the loss), and adjust the parameters to make that number smaller.

In symbols, training solves

$$
\theta^\star = \arg\min_{\theta} \; \frac{1}{n}\sum_{i=1}^{n} \ell\big(f_\theta(x_i),\, y_i\big)
$$

where \( f_\theta \) is the model with parameters \( \theta \), \( (x_i, y_i) \) are the \( n \) training examples (input and target), \( \ell \) is the per-example loss, and \( \theta^\star \) is the best parameter setting found. Each part needs one branch of maths:

| Part of ML | Math needed | Why |
|---|---|---|
| Data and models | Linear algebra (vectors, matrices) | Data is a table of numbers; models multiply it by weight matrices |
| Learning | Calculus (derivatives, gradients, chain rule) | To know which way to nudge each parameter |
| Uncertainty and losses | Probability and statistics | Predictions are probabilities; losses come from likelihood |
| Classification losses | Information theory (entropy, cross-entropy) | The standard loss for classifiers and LLMs |

```diagram
{"type":"mindmap","center":"Math","width":520,"branches":[
 {"label":"Linear algebra","items":["vectors, dot product","matrices, matmul","rank, projections","eigen, SVD, PCA"]},
 {"label":"Calculus","items":["derivatives","gradients, Jacobians","chain rule = backprop","gradient descent"],"hl":true},
 {"label":"Probability","items":["distributions","expectation, variance","Bayes","Gaussians"]},
 {"label":"Statistics","items":["estimation","maximum likelihood","standard error"]},
 {"label":"Information theory","items":["entropy","cross-entropy","KL divergence"]},
 {"label":"Numerics","items":["floating point","log-sum-exp","conditioning"]}],
 "caption":"Calculus is highlighted because it is how learning happens; the other branches describe what is learned and how it is scored."}
```

> [!KEY]
> Training is optimisation: a loss built from probability, over a model built from linear algebra, minimised with calculus. Keep that sentence in mind and every lesson in this track has an obvious place.

## The minimum viable toolkit

If you learn only these, you can read most ML code:

1. **Shapes**: a vector of length \( d \), a matrix of shape \( (n, d) \), and the rule \( (n, k) \times (k, m) \to (n, m) \).
2. **Dot product**: \( a \cdot b = a_1 b_1 + a_2 b_2 + \dots \); it measures similarity and is what a neuron computes.
3. **Derivative as slope**: how much the output changes per small change of input.
4. **Gradient**: the vector of slopes for every parameter; step against it to reduce loss.
5. **Chain rule**: slopes of a pipeline multiply; this is backpropagation.
6. **Mean and variance**: centre and spread of data.
7. **Probability distribution**: non-negative numbers summing to 1; softmax produces one.
8. **Cross-entropy**: \( -\log(\text{probability assigned to the correct answer}) \).

The rest of this track builds these carefully, with numbers you can check by hand.

## Reading notation: a translation table

Math notation is a compact programming language. Here is the dictionary.

| Notation | Read as | Code |
|---|---|---|
| \( x \) (lower case) | a scalar or a vector | `x = 3.0` or `x = np.array([...])` |
| \( X \) (upper case) | a matrix, often data \( (n, d) \) | `X.shape == (n, d)` |
| \( x_i \) | the i-th element / sample | `x[i]` |
| \( x_{ij} \) | row i, column j | `X[i, j]` |
| \( \sum_{i=1}^{n} f(i) \) | sum over i from 1 to n | `sum(f(i) for i in range(1, n+1))` |
| \( \prod_i p_i \) | product over i | `np.prod(p)` |
| \( \hat{y} \) ("y hat") | a prediction / estimate | `y_pred` |
| \( \theta \) ("theta"), \( w \), \( b \) | parameters, weights, bias | `model.parameters()` |
| \( \lVert x \rVert \) | length (norm) of vector x | `np.linalg.norm(x)` |
| \( X^\top \) | transpose | `X.T` |
| \( \partial L / \partial w \) | partial derivative of L w.r.t. w | `w.grad` in PyTorch |
| \( \nabla L \) | gradient: vector of all partials | all the `.grad`s |
| \( \mathbb{E}[X] \) | expected value (average) | `x.mean()` over many samples |
| \( P(A \mid B) \) | probability of A given B | |
| \( \arg\min_w L(w) \) | the w that minimises L | what training searches for |
| \( x \in \mathbb{R}^d \) | x is a vector of d real numbers | `x.shape == (d,)` |

Indexing note: math usually counts from 1, code from 0.

> [!ANALOGY]
> Notation is a programming language optimised for whiteboards: \( \sum \) is a `for` loop with an accumulator, a subscript is an index, a hat means "the model's guess", and \( \arg\min \) is "the input that made the smallest output". You already know the semantics; you are learning the syntax.

## Worked example: reading a formula as code

Mean squared error:

$$
\text{MSE} = \frac{1}{n} \sum_{i=1}^{n} \left(y_i - \hat{y}_i\right)^2
$$

Here \( y_i \) is the true target of sample \( i \), \( \hat{y}_i \) the prediction, and \( n \) the number of samples. Read aloud: "for each sample, take the error between target and prediction, square it, add them all up, divide by the number of samples".

By hand with \( y = [3, 5, 2] \), \( \hat{y} = [2, 5, 4] \): errors \( 1, 0, -2 \); squares \( 1, 0, 4 \); sum \( 5 \); divide by 3: \( 1.667 \).

```python
import numpy as np
y = np.array([3, 5, 2])
y_hat = np.array([2, 5, 4])

# Literal translation of the sum as a loop
total = 0.0
for i in range(len(y)):
    total += (y[i] - y_hat[i]) ** 2
print(total / len(y))                 # 1.6667

# Vectorised: the same formula in one line
print(np.mean((y - y_hat) ** 2))      # 1.6667
```

This is the general skill: **every \( \sum \) is a loop or a `.sum()`; every subscript is an index; every bold or capital variable is an array**.

## How to study math for ML efficiently

- Compute one tiny example by hand (2 or 3 numbers) for each new formula.
- Then check it with NumPy.
- Always ask "what is the shape of this?" for each symbol.
- Do not try to learn proofs first. Intuition and computation first, rigour later if you need it.

## Common misconceptions

- "I need to master all of linear algebra before starting." No: shapes, products and transpose cover most code.
- "Math notation is precise and consistent." It is not; authors overload symbols. Always check the paper's own definitions.
- "Libraries make math unnecessary." Libraries compute it, but debugging a model that will not train requires knowing what is computed.

> [!PITFALL] Same symbol, different meaning
> \( \sigma \) is a standard deviation in statistics and the sigmoid function in neural networks; \( \log \) is natural log in ML papers but often base 2 in information theory; \( W x \) (column vectors, \( W \) is out × in) in textbooks becomes `X @ W.T` in PyTorch. Read every paper's notation section before its equations.

> [!TRY]
> Translate two more formulas into code and check they agree.
>
> ```python
> import numpy as np
>
> # Translate: L = (1/n) * sum_i |y_i - yhat_i|   (mean absolute error)
> y = np.array([3.0, 5.0, 2.0, 7.0])
> y_hat = np.array([2.5, 5.0, 4.0, 6.0])
> mae_loop = sum(abs(a - b) for a, b in zip(y, y_hat)) / len(y)
> mae_vec = np.abs(y - y_hat).mean()
> print(mae_loop, mae_vec)              # 0.875 0.875
>
> # Translate: yhat = sum_j w_j x_j + b   (a linear model for one sample)
> w = np.array([0.5, -1.0, 2.0]); x = np.array([4.0, 1.0, 0.5]); b = 0.1
> print(sum(w[j] * x[j] for j in range(3)) + b, w @ x + b)   # 2.1 2.1
> ```

> [!DEEP] What "rigour later" eventually means
> - **Empirical risk vs true risk.** The formula above minimises the *empirical* risk, an average over your sample. What you actually want is the *expected* risk \( R(\theta) = \mathbb{E}_{(x,y)\sim \mathcal{D}}[\ell(f_\theta(x), y)] \) over the unknown data distribution \( \mathcal{D} \). The gap between the two is generalisation, the subject of statistical learning theory (VC dimension, Rademacher complexity, PAC-Bayes bounds; see Shalev-Shwartz and Ben-David, *Understanding Machine Learning*, 2014).
> - **Why gradient methods at all.** For a linear model with squared loss there is a closed form (the normal equations, later in this track). For anything with non-linearities there is not, so we iterate. Deep learning's surprise is that plain first-order methods find good solutions of enormous non-convex problems.
> - **The real prerequisites for research papers** are a step beyond this track: matrix calculus fluency, multivariate Gaussians, convexity and duality, and basic measure-theoretic probability (densities, expectations under change of variables). Deisenroth, Faisal and Ong, *Mathematics for Machine Learning* (2020), and the Stanford CS229 notes cover exactly that bridge.

> [!REMEMBER]
> - ML = minimise an average loss over parameters: \( \arg\min_\theta \frac{1}{n}\sum_i \ell(f_\theta(x_i), y_i) \).
> - Sum = loop or `.sum()`, subscript = index, hat = prediction, \( \nabla \) = gradient.
> - For every symbol ask "what is its shape?" and check one tiny example by hand.

### Check yourself
- Which branch of math tells you how to adjust parameters? :: Calculus: derivatives, gradients and the chain rule.
- How do you translate \( \sum_{i=1}^{n} f(x_i) \) into NumPy? :: `f(x).sum()` (or a Python loop summing `f(x[i])`).
- What does \( \hat{y} \) denote? :: A prediction or estimate of \( y \).
- Compute the MSE for \( y = [1, 2] \), \( \hat{y} = [2, 4] \). :: Errors -1 and -2, squares 1 and 4, mean 2.5.
- What does \( \arg\min_w L(w) \) mean? :: The value of \( w \) that makes \( L \) smallest (not the smallest value itself).

### Flashcards
- ML in one sentence :: Adjust a parameterised function's numbers to minimise a loss measured on data.
- Four math areas for ML :: Linear algebra, calculus, probability/statistics, information theory.
- \( \sum \) in code :: A loop or `.sum()`.
- \( \nabla L \) :: The gradient: vector of partial derivatives of L with respect to all parameters.
- \( x \in \mathbb{R}^d \) :: x is a vector of d real numbers, shape `(d,)`.
- \( \mathbb{E}[X] \) :: Expected value: the probability-weighted average of X.
- First question to ask about any symbol :: What is its shape?
- \( \min \) vs \( \arg\min \) :: \( \min \) is the smallest value of the function; \( \arg\min \) is the input that achieves it.

# Vectors: norm, dot product, cosine similarity
<!-- mins: 11 | tags: linear-algebra, vectors, similarity -->

> [!TLDR]
> A vector is both a list of numbers (code view) and an arrow (geometry view). Its norm is its length; the dot product \( a \cdot b = \sum_i a_i b_i = \lVert a \rVert \lVert b \rVert \cos\theta \) measures how much two arrows point the same way. Cosine similarity divides out the lengths and keeps only direction, which is how embeddings are compared in search and RAG.

## Why this exists

ML represents everything as vectors: a house is `[area, rooms, age]`, an image is a long list of pixel values, a word in an LLM is a vector of thousands of numbers (an embedding). To compare things, combine them, or feed them to a model, you need vector operations. The dot product in particular is the single most important operation in ML.

## Two views of a vector

**List of numbers**: \( v = [3, 4] \). Code view. A sample with 2 features.

**Arrow in space**: from the origin to the point \( (3, 4) \). Geometric view. It has a direction and a length.

```text
 y
 4 |        * (3,4)
   |      /
   |    /
   |  /
   |/_________ x
  0         3
```

Both views are the same object. The geometric view gives intuition (angles, lengths, closeness). The list view gives computation. In high dimensions you cannot picture the arrow, but the 2-D intuition still holds.

We write \( v \in \mathbb{R}^d \) for a vector of \( d \) real numbers, with components \( v_1, \dots, v_d \).

## Basic operations

Addition and scalar multiplication are elementwise:

$$
[1, 2] + [3, 1] = [4, 3] \qquad 2 \cdot [1, 2] = [2, 4] \qquad -1 \cdot [1, 2] = [-1, -2]
$$

Adding puts arrows tip to tail; multiplying by a scalar keeps the direction and scales the length (a negative scalar flips the direction).

## Norm (length)

The L2 (Euclidean) norm is the arrow's length, by Pythagoras:

$$
\lVert v \rVert_2 = \sqrt{v_1^2 + v_2^2 + \dots + v_d^2} = \sqrt{\textstyle\sum_{i=1}^{d} v_i^2}
\qquad \lVert [3, 4] \rVert = \sqrt{9 + 16} = 5
$$

The L1 norm sums absolute values: \( \lVert [3, -4] \rVert_1 = 3 + 4 = 7 \) ("taxicab" distance).

Distance between two points is the norm of their difference: \( \operatorname{dist}(a, b) = \lVert a - b \rVert \). kNN and k-means are built on this.

A **unit vector** has length 1. Normalising: \( v / \lVert v \rVert \). For example \( [3, 4] / 5 = [0.6, 0.8] \).

Where norms show up: L2 regularisation penalises \( \lVert w \rVert^2 \); L1 regularisation penalises \( \lVert w \rVert_1 \); gradient clipping caps \( \lVert \nabla L \rVert \).

## Dot product

Algebraic definition: multiply matching entries and add.

$$
a \cdot b = a^\top b = \sum_{i=1}^{d} a_i b_i \qquad [1, 2, 3] \cdot [4, 5, 6] = 4 + 10 + 18 = 32
$$

Geometric meaning, where \( \theta \) is the angle between the arrows:

$$
a \cdot b = \lVert a \rVert \, \lVert b \rVert \cos\theta
$$

So the dot product is large and positive when the vectors point the same way, zero when they are perpendicular (orthogonal), negative when they point in opposite directions.

| Pair | Dot product | Angle | \( \cos\theta \) |
|---|---|---|---|
| \( [1, 0] \cdot [2, 0] \) | 2 | 0° | 1 |
| \( [1, 0] \cdot [0, 3] \) | 0 | 90° | 0 |
| \( [1, 0] \cdot [-2, 0] \) | -2 | 180° | -1 |

Note \( v \cdot v = \lVert v \rVert^2 \).

Rotate \( b \) around a fixed \( a = (4, 1) \) and watch the sign. The dashed segment drops from the tip of \( b \) straight onto the line of \( a \): the foot of that segment is \( b \)'s **shadow** (projection) on \( a \).

```diagram
{"type":"plot","title":"The dot product is a signed shadow","x":[-4,5],"y":[-1,4.5],"height":330,"xlabel":"x","ylabel":"y",
 "series":[{"label":"a = (4, 1)","kind":"line","points":[[0,0],[4,1]]},{"label":"b","kind":"line","points":[[0,0],[2,3]]},{"label":"drop onto a","kind":"line","style":"dashed","points":[[2,3],[2.59,0.65]]}],
 "marks":[{"at":[2,3],"label":"b = (2, 3)"},{"at":[2.59,0.65],"label":"shadow"}],
 "steps":[
  {"note":"b = (2, 3): a·b = 8 + 3 = 11 > 0. Angle about 42°, the shadow lands on a's side."},
  {"series":[{"label":"a = (4, 1)","kind":"line","points":[[0,0],[4,1]]},{"label":"b","kind":"line","points":[[0,0],[-1,4]]},{"label":"drop onto a","kind":"line","style":"dashed","points":[[-1,4],[0,0]]}],"marks":[{"at":[-1,4],"label":"b = (-1, 4)"},{"at":[0,0],"label":"shadow = 0"}],"note":"b = (-1, 4): a·b = -4 + 4 = 0. Exactly 90°: perpendicular, no shadow at all."},
  {"series":[{"label":"a = (4, 1)","kind":"line","points":[[0,0],[4,1]]},{"label":"b","kind":"line","points":[[0,0],[-3,1]]},{"label":"drop onto a","kind":"line","style":"dashed","points":[[-3,1],[-2.59,-0.65]]}],"marks":[{"at":[-3,1],"label":"b = (-3, 1)"},{"at":[-2.59,-0.65],"label":"shadow"}],"note":"b = (-3, 1): a·b = -12 + 1 = -11 < 0. Angle about 148°: the shadow points backwards."}],
 "caption":"a·b = (length of a) × (signed length of b's shadow on a)."}
```

> [!KEY]
> The dot product answers "how much does \( b \) go in \( a \)'s direction, times how long is \( a \)?" Positive means agreeing, zero means unrelated (orthogonal), negative means opposing. Every neuron, attention score and recommender score is this question.

> [!ANALOGY]
> Shine a torch straight down onto the line of \( a \): \( b \)'s shadow on that line is its projection. The dot product is the shadow's signed length multiplied by \( a \)'s length. A perpendicular \( b \) casts no shadow.

## The dot product is a similarity score

This is why it is everywhere:

- **A neuron** computes \( w \cdot x + b \): how well the input \( x \) matches the pattern \( w \).
- **Linear regression** predicts \( \hat{y} = w \cdot x + b \).
- **Attention** in transformers scores how relevant token \( j \) is to token \( i \) with \( q_i \cdot k_j \).
- **Recommendation**: user vector · item vector = predicted affinity.

## Cosine similarity

The raw dot product grows with vector length, so a long document looks "more similar" to everything. Cosine similarity removes length and keeps only direction:

$$
\cos(a, b) = \frac{a \cdot b}{\lVert a \rVert \, \lVert b \rVert} \in [-1, 1]
$$

Worked example: \( a = [1, 2, 3] \), \( b = [4, 5, 6] \).

$$
a \cdot b = 32, \quad \lVert a \rVert = \sqrt{14} \approx 3.742, \quad \lVert b \rVert = \sqrt{77} \approx 8.775, \quad \cos(a, b) = \frac{32}{32.83} \approx 0.975
$$

Very similar directions. Now \( c = [2, 4, 6] = 2a \): the cosine similarity of \( a \) and \( c \) is exactly 1, even though their dot product (28) differs from \( a \cdot a = 14 \). Scaling does not change direction.

Cosine similarity is the standard way to compare text embeddings in semantic search and RAG. If vectors are pre-normalised to unit length, cosine similarity equals the plain dot product, which is cheaper.

```diagram
{"type":"matrix","title":"Cosine similarity of toy word embeddings","rows":["king","queen","banana"],"cols":["king","queen","banana"],"scale":"heat","digits":2,
 "values":[[1,0.98,0.01],[0.98,1,0.15],[0.01,0.15,1]],"hl":[[0,1]],
 "caption":"Computed by the Try it code below: normalise each row, then En @ En.T gives every pairwise cosine at once."}
```

## Projection

The projection of \( b \) onto the direction of \( a \) is the shadow from the diagram, as a vector:

$$
\operatorname{proj}_a(b) = \frac{a \cdot b}{a \cdot a}\, a
$$

For \( a = (4, 1) \), \( b = (2, 3) \): \( \frac{11}{17}(4, 1) \approx (2.59, 0.65) \). If \( u \) is a unit vector, the length of the shadow is simply \( u \cdot b \). PCA projects data onto a few chosen directions; the next linear-algebra lessons build on this.

## Pitfalls

- Dot product needs equal lengths. In NumPy, `a @ b` raises an error on mismatch, but `a * b` with broadcasting might not.
- Cosine similarity of a zero vector is undefined (division by zero). Add a small epsilon.

> [!PITFALL] Unscaled features hijack distances
> With features `[salary in rupees, age in years]`, a 1,000-rupee difference outweighs a 40-year age gap in \( \lVert a - b \rVert \). kNN, k-means and RBF kernels then silently ignore age. Standardise each feature (subtract mean, divide by std) before any distance-based method.

> [!TRY]
> Compute norms, dot products and a full cosine-similarity matrix.
>
> ```python
> import numpy as np
>
> a = np.array([1.0, 2.0, 3.0])
> b = np.array([4.0, 5.0, 6.0])
> print(a @ b, np.dot(a, b))                  # 32.0 32.0
> print(np.linalg.norm(a), np.sqrt(a @ a))    # 3.742 both
> print(np.linalg.norm([3, -4], ord=1))       # 7.0 (L1)
>
> def cos_sim(u, v, eps=1e-12):
>     return (u @ v) / (np.linalg.norm(u) * np.linalg.norm(v) + eps)
>
> print(round(cos_sim(a, b), 3))              # 0.975
> print(round(cos_sim(a, 2 * a), 3))          # 1.0  (direction only)
> print(round(cos_sim(np.array([1, 0]), np.array([0, 1])), 3))  # 0.0
>
> # toy "embeddings": rows are words
> E = np.array([[0.9, 0.1, 0.0],    # king
>               [0.8, 0.2, 0.1],    # queen
>               [0.0, 0.1, 0.9]])   # banana
> En = E / np.linalg.norm(E, axis=1, keepdims=True)   # normalise rows
> print((En @ En.T).round(2))       # all pairwise cosine similarities at once
>
> u = np.array([4.0, 1.0]); v = np.array([2.0, 3.0])
> print((u @ v) / (u @ u) * u)      # projection of v on u: [2.588 0.647]
> ```

> [!DEEP] High dimensions, inner products and why attention divides by the square root of d
> - **Cauchy–Schwarz** \( |a \cdot b| \le \lVert a \rVert \lVert b \rVert \) is what guarantees cosine similarity lies in \([-1, 1]\), and it holds for any inner product, including over functions.
> - **Random vectors are nearly orthogonal in high dimensions.** For independent random vectors with i.i.d. zero-mean, unit-variance entries in \( \mathbb{R}^d \), the dot product has mean 0 and variance \( d \), so its standard deviation grows like \( \sqrt{d} \) while the norms grow like \( \sqrt{d} \) too: the cosine concentrates around 0 with spread \( 1/\sqrt{d} \). This is why embedding spaces can pack huge numbers of almost-unrelated concepts, and why the transformer divides \( q \cdot k \) by \( \sqrt{d_k} \) (Vaswani et al., 2017): it keeps logits at unit scale so softmax does not saturate.
> - **Norms are a family.** \( \lVert v \rVert_p = (\sum_i |v_i|^p)^{1/p} \); \( p = \infty \) gives \( \max_i |v_i| \). L1 balls have corners on the axes, which is the geometric reason L1 regularisation produces exactly-zero weights (sparsity) while L2 only shrinks them.
> - **Maximum inner product search.** Vector databases (FAISS, HNSW indexes) find the top-k dot products among billions of vectors approximately, because exact search is \( O(nd) \) per query. Normalising vectors turns cosine search into dot-product search and makes Euclidean and cosine rankings agree: \( \lVert a - b \rVert^2 = 2 - 2\cos(a, b) \) for unit vectors.

> [!REMEMBER]
> - \( a \cdot b = \sum_i a_i b_i = \lVert a \rVert \lVert b \rVert \cos\theta \): sign tells agreement, zero means orthogonal.
> - Cosine similarity \( = a \cdot b / (\lVert a \rVert \lVert b \rVert) \) compares direction only; on unit vectors it equals the dot product.
> - Scale features before using distances; add an epsilon before dividing by a norm.

### Check yourself
- Compute \( \lVert [6, 8] \rVert \). :: \( \sqrt{36 + 64} = 10 \).
- Compute \( [1, 0, 2] \cdot [3, 5, 1] \). :: \( 3 + 0 + 2 = 5 \).
- What does a dot product of zero mean geometrically? :: The vectors are perpendicular (orthogonal).
- Why use cosine similarity instead of the dot product to compare documents? :: It ignores vector length and compares only direction, so long documents are not favoured.
- What is the cosine similarity of \( v \) and \( 3v \)? What about \( v \) and \( -3v \)? :: 1 (same direction) and -1 (opposite direction).

### Flashcards
- L2 norm :: \( \lVert v \rVert = \sqrt{\sum_i v_i^2} \), the Euclidean length.
- L1 norm :: \( \sum_i |v_i| \), the taxicab length.
- Dot product, two definitions :: \( \sum_i a_i b_i \) and \( \lVert a \rVert \lVert b \rVert \cos\theta \).
- Cosine similarity :: \( a \cdot b / (\lVert a \rVert \lVert b \rVert) \), in \([-1, 1]\); direction only.
- Where the dot product appears in ML :: Neurons (\( w \cdot x + b \)), linear models, attention scores, recommenders, embedding search.
- Dot product of unit vectors :: Equals their cosine similarity.
- \( v \cdot v \) :: \( \lVert v \rVert^2 \)
- Projection of b onto a :: \( \frac{a \cdot b}{a \cdot a}\, a \); its length is \( u \cdot b \) for the unit vector \( u \) along \( a \).

# Matrices: data tables and transformations
<!-- mins: 13 | tags: linear-algebra, matrices, matmul -->

> [!TLDR]
> A matrix is two things at once: a data table (rows = samples, columns = features) and a linear transformation that moves every vector in space. Its columns tell you where the basis vectors land. Multiplying matrices composes transformations; the shape rule \( (m, n)(n, p) \to (m, p) \) predicts every layer's output, and the determinant tells you whether the transformation can be undone.

## Why this exists

A dataset is a matrix. A neural network layer is a matrix. Running a batch of inputs through a layer is one matrix multiplication. If you can multiply matrices by hand and predict output shapes, most "shape mismatch" errors become trivial.

## View 1: a matrix as a data table

\( X \) with shape \( (n, d) \): \( n \) rows (samples), \( d \) columns (features).

```text
           area  rooms  age
house 0  [ 120,    3,    10 ]
house 1  [  80,    2,     5 ]      X.shape = (3, 3)
house 2  [ 200,    4,    30 ]
```

Row \( i \) is sample \( x_i \) (a vector of length \( d \)). Column \( j \) is one feature across all samples. Convention in ML code: **rows are samples**.

## View 2: a matrix as a transformation

A matrix \( A \) of shape \( (m, n) \) is a function that takes an n-vector and returns an m-vector: \( y = Ax \). It can stretch, rotate, shear, project, and change dimension. And it is *linear*:

$$
A(x + z) = Ax + Az \qquad A(cx) = c\,Ax
$$

Linearity has a powerful consequence. Any 2-D vector is \( x = x_1 e_1 + x_2 e_2 \) with \( e_1 = (1, 0) \), \( e_2 = (0, 1) \), so \( Ax = x_1 (Ae_1) + x_2 (Ae_2) \). **Knowing where the two basis vectors land tells you where everything lands**, and those landing spots are exactly the columns of \( A \).

Step through five matrices acting on the unit square (dashed). Read each matrix column by column: column 1 is where \( e_1 \) goes, column 2 is where \( e_2 \) goes.

```diagram
{"type":"plot","title":"What a 2×2 matrix does to the unit square","x":[-1.5,3.5],"y":[-0.5,2.2],"xlabel":"x","ylabel":"y",
 "series":[{"label":"unit square","kind":"line","style":"dashed","points":[[0,0],[1,0],[1,1],[0,1],[0,0]]},{"label":"A × square","kind":"line","points":[[0,0],[1,0],[1,1],[0,1],[0,0]]}],
 "marks":[{"at":[1,0],"label":"Ae1"},{"at":[0,1],"label":"Ae2"}],
 "steps":[
  {"note":"A = [[1, 0], [0, 1]] (identity): e1 stays at (1, 0), e2 at (0, 1). Nothing moves; determinant 1."},
  {"series":[{"label":"unit square","kind":"line","style":"dashed","points":[[0,0],[1,0],[1,1],[0,1],[0,0]]},{"label":"A × square","kind":"line","points":[[0,0],[2,0],[2,1],[0,1],[0,0]]}],"marks":[{"at":[2,0],"label":"Ae1 = (2, 0)"},{"at":[0,1],"label":"Ae2 = (0, 1)"}],"note":"A = [[2, 0], [0, 1]]: stretch x by 2. Area doubles, so the determinant is 2."},
  {"series":[{"label":"unit square","kind":"line","style":"dashed","points":[[0,0],[1,0],[1,1],[0,1],[0,0]]},{"label":"A × square","kind":"line","points":[[0,0],[0,1],[-1,1],[-1,0],[0,0]]}],"marks":[{"at":[0,1],"label":"Ae1 = (0, 1)"},{"at":[-1,0],"label":"Ae2 = (-1, 0)"}],"note":"A = [[0, -1], [1, 0]]: rotate 90° counter-clockwise. Area unchanged, determinant 1."},
  {"series":[{"label":"unit square","kind":"line","style":"dashed","points":[[0,0],[1,0],[1,1],[0,1],[0,0]]},{"label":"A × square","kind":"line","points":[[0,0],[1,0],[2,1],[1,1],[0,0]]}],"marks":[{"at":[1,0],"label":"Ae1 = (1, 0)"},{"at":[1,1],"label":"Ae2 = (1, 1)"}],"note":"A = [[1, 1], [0, 1]]: shear. The square leans into a parallelogram of the same area (determinant 1)."},
  {"series":[{"label":"unit square","kind":"line","style":"dashed","points":[[0,0],[1,0],[1,1],[0,1],[0,0]]},{"label":"A × square","kind":"line","points":[[0,0],[1,0.5],[3,1.5],[2,1],[0,0]]}],"marks":[{"at":[1,0.5],"label":"Ae1"},{"at":[2,1],"label":"Ae2"}],"note":"A = [[1, 2], [0.5, 1]]: both columns lie on the line y = x/2, so the square is flattened onto a line. Area 0, determinant 0: singular, no inverse."}],
 "caption":"The columns of A are the images of e1 and e2; the determinant is the signed area of the transformed square."}
```

> [!KEY]
> Read a matrix by its columns: column \( j \) is where the \( j \)-th basis vector lands. Then \( Ax \) is "\( x_1 \) copies of column 1 plus \( x_2 \) copies of column 2 plus ...". A neural network layer \( y = Wx + b \) is a learned transformation followed by a shift.

> [!ANALOGY]
> Draw a grid on a rubber sheet and pin the origin. A matrix is one way of stretching, rotating and shearing the sheet so that grid lines stay straight, parallel and evenly spaced. A singular matrix squashes the sheet flat onto a line, and no amount of un-stretching can recover the original picture.

## Matrix-vector multiplication by hand

Each output entry is the dot product of one **row** of \( A \) with \( x \):

$$
A = \begin{bmatrix} 1 & 2 \\ 3 & 4 \end{bmatrix}, \quad x = \begin{bmatrix} 5 \\ 6 \end{bmatrix}, \quad
Ax = \begin{bmatrix} 1 \cdot 5 + 2 \cdot 6 \\ 3 \cdot 5 + 4 \cdot 6 \end{bmatrix} = \begin{bmatrix} 17 \\ 39 \end{bmatrix}
$$

Equivalent column view: \( Ax \) is a weighted sum of \( A \)'s **columns**: \( 5 \cdot [1, 3] + 6 \cdot [2, 4] = [17, 39] \). Both views are useful.

## Matrix-matrix multiplication by hand

\( C = AB \): entry \( C_{ij} \) is the dot product of row \( i \) of \( A \) with column \( j \) of \( B \):

$$
C_{ij} = \sum_{k} A_{ik} B_{kj}
$$

```diagram
{"type":"matrix","title":"C = A B, one entry at a time","ops":["×","="],"items":[
 {"label":"A","values":[[1,2],[3,4]],"hl":[[0,0],[0,1]]},
 {"label":"B","values":[[5,6],[7,8]],"hl":[[0,0],[1,0]]},
 {"label":"C","values":[[19,null],[null,null]],"hl":[[0,0]]}],
 "steps":[
  {"note":"C[0, 0] = row 0 of A · column 0 of B = 1·5 + 2·7 = 19."},
  {"items":[{"label":"A","values":[[1,2],[3,4]],"hl":[[0,0],[0,1]]},{"label":"B","values":[[5,6],[7,8]],"hl":[[0,1],[1,1]]},{"label":"C","values":[[19,22],[null,null]],"hl":[[0,1]]}],"note":"C[0, 1] = row 0 · column 1 = 1·6 + 2·8 = 22."},
  {"items":[{"label":"A","values":[[1,2],[3,4]],"hl":[[1,0],[1,1]]},{"label":"B","values":[[5,6],[7,8]],"hl":[[0,0],[1,0]]},{"label":"C","values":[[19,22],[43,null]],"hl":[[1,0]]}],"note":"C[1, 0] = row 1 · column 0 = 3·5 + 4·7 = 43."},
  {"items":[{"label":"A","values":[[1,2],[3,4]],"hl":[[1,0],[1,1]]},{"label":"B","values":[[5,6],[7,8]],"hl":[[0,1],[1,1]]},{"label":"C","values":[[19,22],[43,50]],"hl":[[1,1]]}],"note":"C[1, 1] = row 1 · column 1 = 3·6 + 4·8 = 50. Four dot products of length 2: 2·2·2 = 8 multiplies."}]}
```

As transformations, \( AB \) means "apply \( B \) first, then \( A \)", like function composition \( A(B(x)) \).

## The shape rule

$$
(m, n) \times (n, p) \to (m, p)
$$

The inner dimensions must match, and they disappear. Examples:

- \( (3, 2) \times (2, 4) \to (3, 4) \).
- \( (3, 2) \times (3, 2) \): error, inner 2 vs 3.
- A batch through a layer: \( X_{(\text{batch}, \text{in})} \, W_{(\text{in}, \text{out})} \to (\text{batch}, \text{out}) \).

Cost: \( m \cdot n \cdot p \) multiply-adds. A \( (1000, 1000) \times (1000, 1000) \) product is a billion of them; this is what GPUs accelerate.

## Order matters

Matrix multiplication is **not commutative**: in general \( AB \ne BA \) (often one of them is not even shape-valid). Check with the example: \( BA = \begin{bmatrix} 23 & 34 \\ 31 & 46 \end{bmatrix} \), different from \( AB \). It is associative: \( (AB)C = A(BC) \).

## Transpose

\( A^\top \) swaps rows and columns: \( (A^\top)_{ij} = A_{ji} \). Shape \( (m, n) \) becomes \( (n, m) \).

$$
\begin{bmatrix} 1 & 2 & 3 \\ 4 & 5 & 6 \end{bmatrix}^\top = \begin{bmatrix} 1 & 4 \\ 2 & 5 \\ 3 & 6 \end{bmatrix}
$$

Rule: \( (AB)^\top = B^\top A^\top \) (order reverses). Transposes appear constantly in gradients, e.g. \( \partial L / \partial W = X^\top \, (\partial L / \partial Y) \), and the dot product of column vectors is written \( a^\top b \).

Note on conventions: textbooks write \( y = Wx \) with column vectors (\( W \) is \( (\text{out}, \text{in}) \)). PyTorch's `nn.Linear` stores `W` as `(out, in)` and computes `X @ W.T + b` for row-vector batches. Same maths, different layout.

## Identity

The identity matrix \( I \) has 1s on the diagonal, 0s elsewhere. \( Ix = x \) and \( AI = A \), like multiplying by 1. In NumPy: `np.eye(n)`.

## Inverse and determinant: undoing a transformation

If \( A \) maps \( x \) to \( y \), the inverse \( A^{-1} \) maps \( y \) back to \( x \): \( A^{-1}A = I \). Only square matrices can have one, and only if \( A \) does not squash space into a lower dimension.

Example: \( \begin{bmatrix} 2 & 0 \\ 0 & 1 \end{bmatrix} \) stretches x by 2; its inverse \( \begin{bmatrix} 0.5 & 0 \\ 0 & 1 \end{bmatrix} \) shrinks it back.

For a 2×2 matrix the determinant and inverse have closed forms:

$$
\det \begin{bmatrix} a & b \\ c & d \end{bmatrix} = ad - bc, \qquad
\begin{bmatrix} a & b \\ c & d \end{bmatrix}^{-1} = \frac{1}{ad - bc}\begin{bmatrix} d & -b \\ -c & a \end{bmatrix}
$$

Counter-example: \( \begin{bmatrix} 1 & 2 \\ 2 & 4 \end{bmatrix} \) maps every vector onto the line \( y = 2x \) (the second row is twice the first). Information is lost, so there is no inverse. Such a matrix is **singular**; its determinant is \( 1 \cdot 4 - 2 \cdot 2 = 0 \). The determinant measures how much the matrix scales area (volume in higher dimensions); zero means space is flattened, and a negative sign means orientation is flipped (a mirror image).

In ML you rarely compute inverses explicitly (slow and numerically unstable). To solve \( Ax = b \), use `np.linalg.solve(A, b)`.

## Rank (one line)

The rank is the number of independent directions the output can span. \( \begin{bmatrix} 1 & 2 \\ 2 & 4 \end{bmatrix} \) has rank 1. Low-rank matrices can be stored compactly; LoRA fine-tuning of LLMs exploits this. The next lesson develops rank, span and projections properly.

## Pitfalls

- Confusing elementwise `A * B` with matrix product `A @ B`.
- Forgetting that `(n,)` vectors in NumPy are neither rows nor columns.

> [!PITFALL] Assuming \( AB = BA \)
> Order is the transformation order. "Rotate then stretch" and "stretch then rotate" put the square in different places. In code, `X @ W` and `W @ X` usually fail with a shape error, but with square matrices both run and one is silently wrong. The same trap appears as \( (AB)^\top = B^\top A^\top \), not \( A^\top B^\top \).

> [!TRY]
> Multiply, transpose, invert and transform.
>
> ```python
> import numpy as np
>
> A = np.array([[1, 2], [3, 4]])
> B = np.array([[5, 6], [7, 8]])
> x = np.array([5, 6])
> print(A @ x)                 # [17 39]
> print(A @ B)                 # [[19 22] [43 50]]
> print(B @ A)                 # [[23 34] [31 46]]  -- not equal to A @ B
> print(np.allclose((A @ B).T, B.T @ A.T))   # True: (AB)^T = B^T A^T
>
> R = np.array([[0, -1], [1, 0]])            # 90 degree rotation
> print(R @ np.array([1, 0]))                # [0 1]
>
> S = np.array([[1, 2], [2, 4]])
> print(np.linalg.det(S), np.linalg.matrix_rank(S))  # ~0.0, 1 -> singular
> Ainv = np.linalg.inv(A)
> print(np.allclose(Ainv @ A, np.eye(2)))    # True
> print(np.linalg.solve(A, np.array([17, 39])))  # [5. 6.] recovers x
>
> square = np.array([[0, 1, 1, 0], [0, 0, 1, 1]])  # corners as columns
> shear = np.array([[1, 1], [0, 1]])
> print(shear @ square)                      # columns: (0,0) (1,0) (2,1) (1,1)
>
> X = np.random.default_rng(0).normal(size=(8, 3))  # batch of 8, 3 features
> W = np.random.default_rng(1).normal(size=(3, 4))  # layer: 3 -> 4
> print((X @ W).shape)                       # (8, 4)
> ```

> [!DEEP] Four ways to see a matrix product, and what they buy you
> 1. **Dot products:** \( C_{ij} = \text{row}_i(A) \cdot \text{col}_j(B) \). The way you compute by hand.
> 2. **Column combinations:** column \( j \) of \( C \) is \( A \) applied to column \( j \) of \( B \). This is "a batch of inputs through a layer".
> 3. **Row combinations:** row \( i \) of \( C \) is row \( i \) of \( A \) times \( B \). This is the row-vector convention PyTorch uses.
> 4. **Sum of outer products:** \( AB = \sum_k \text{col}_k(A)\,\text{row}_k(B) \), a sum of rank-1 matrices. This view explains low-rank factorisation and LoRA (\( \Delta W = BA \) with inner dimension \( r \ll d \) is a sum of only \( r \) rank-1 pieces), and it is how attention \( \sum_j p_{ij} v_j \) mixes value vectors.
>
> **Determinant facts worth knowing:** \( \det(AB) = \det A \det B \), \( \det A^{-1} = 1/\det A \), and \( \det A \) equals the product of the eigenvalues. Log-determinants of Jacobians are the "change of variables" term in normalising flows: if \( y = f(x) \) is invertible, densities transform as \( p_Y(y) = p_X(x)\,/\,|\det J_f(x)| \), so flow architectures are designed so this determinant is cheap (triangular Jacobians).
>
> **Cost reality:** naive multiplication is \( O(n^3) \); Strassen-type algorithms are asymptotically faster but rarely used because blocked \( O(n^3) \) kernels on GPUs (tensor cores) win in practice. What matters is arithmetic intensity: a matmul does \( O(n^3) \) work on \( O(n^2) \) data, so it can keep compute units busy, unlike elementwise operations.

> [!REMEMBER]
> - Columns of \( A \) are where the basis vectors land; \( Ax \) mixes the columns with weights \( x \).
> - Shape rule \( (m, n)(n, p) \to (m, p) \); \( AB \ne BA \); \( (AB)^\top = B^\top A^\top \).
> - Determinant 0 means space is flattened: singular, no inverse. Solve systems with `np.linalg.solve`, not `inv`.

### Check yourself
- Compute \( \begin{bmatrix} 1 & 0 \\ 2 & 1 \end{bmatrix} \begin{bmatrix} 3 \\ 4 \end{bmatrix} \). :: \( [3, 10] \) (rows dotted with the vector: 3 + 0, 6 + 4).
- What is the shape of \( (5, 3) \times (3, 7) \)? :: \( (5, 7) \).
- What does \( (AB)^\top \) equal? :: \( B^\top A^\top \), with the order reversed.
- When does a square matrix have no inverse? :: When it is singular: determinant 0, it squashes space into a lower dimension.
- Where does the matrix \( \begin{bmatrix} 3 & 1 \\ 0 & 2 \end{bmatrix} \) send \( e_2 = (0, 1) \)? :: To its second column, \( (1, 2) \).

### Flashcards
- Matrix multiply entry rule :: \( C_{ij} = \sum_k A_{ik} B_{kj} \): row i of A dot column j of B.
- Matmul shape rule :: \( (m, n)(n, p) \to (m, p) \); inner dims match and vanish.
- Is matrix multiplication commutative? :: No: generally \( AB \ne BA \); it is associative.
- Matrix as transformation :: A linear map whose columns are the images of the basis vectors.
- Identity matrix :: 1s on the diagonal; \( Ix = x \); `np.eye(n)`.
- Singular matrix :: Determinant 0, no inverse, loses a dimension.
- Determinant meaning :: Signed factor by which the transformation scales area or volume.
- Batch through a linear layer :: \( (\text{batch}, \text{in})(\text{in}, \text{out}) \to (\text{batch}, \text{out}) \), then add bias of shape \( (\text{out},) \).
- Solve \( Ax = b \) :: `np.linalg.solve(A, b)`, not `inv(A) @ b`.

# Linear algebra II: span, rank, basis, projections and least squares
<!-- mins: 14 | tags: linear-algebra, rank, projection, least-squares -->

> [!TLDR]
> The outputs a matrix can produce form a subspace (its column space); its rank is that subspace's dimension. When \( Ax = b \) has no exact solution (more data points than parameters), the best you can do is project \( b \) onto the column space. That projection is least squares, and the condition "residual is perpendicular to every column" gives the normal equations \( A^\top A \hat{x} = A^\top b \), the closed-form solution of linear regression.

## The problem

You have 100 houses and 3 features, and you want weights \( w \) with \( Xw = y \). That is 100 equations in 3 unknowns. Almost surely no \( w \) satisfies all of them: real data is noisy. So "solve" must mean "come as close as possible". To make that precise you need four ideas: span, rank, orthogonality and projection.

## Span, independence, basis

A **linear combination** of vectors \( v_1, \dots, v_k \) is \( c_1 v_1 + \dots + c_k v_k \) for any scalars \( c_i \). The **span** is the set of all such combinations.

- The span of \( (1, 0) \) is the x-axis. The span of \( (1, 0) \) and \( (0, 1) \) is the whole plane.
- The span of \( (1, 2) \) and \( (2, 4) \) is only a line, because \( (2, 4) = 2 \cdot (1, 2) \) adds nothing new.

Vectors are **linearly independent** if none is a combination of the others; equivalently, \( c_1 v_1 + \dots + c_k v_k = 0 \) only when all \( c_i = 0 \). A **basis** of a space is an independent set that spans it; the number of basis vectors is the **dimension**. In a basis, every vector has exactly one set of coordinates.

> [!ANALOGY]
> A basis is a set of independent ingredients. Span is every dish you can cook from them. A dependent ingredient (a pre-made mix of two others) gives you no new dishes; it only creates multiple recipes for the same dish, which is exactly the "many solutions" problem below.

## Column space, null space, rank

For \( A \) of shape \( (m, n) \):

- The **column space** is the span of \( A \)'s columns: every possible output \( Ax \). \( Ax = b \) has a solution exactly when \( b \) lies in it.
- The **null space** is every input \( x \) with \( Ax = 0 \): directions that \( A \) destroys.
- The **rank** is the dimension of the column space (equivalently the number of independent rows).

They are tied together by the rank-nullity theorem:

$$
\operatorname{rank}(A) + \dim \operatorname{null}(A) = n \quad (\text{number of columns})
$$

Worked: \( A = \begin{bmatrix} 1 & 2 \\ 2 & 4 \end{bmatrix} \). Columns \( (1, 2) \) and \( (2, 4) \) are parallel, so the column space is the line through \( (1, 2) \) and the rank is 1. The null space is the line through \( (2, -1) \), because \( A(2, -1)^\top = (2 - 2,\ 4 - 4) = (0, 0) \). Check: \( 1 + 1 = 2 \) columns.

> [!KEY]
> Rank counts genuinely different directions. If a data matrix has a duplicated feature (price in rupees and price in dollars), its rank drops, its null space becomes non-trivial, and any weight vector can be shifted along that null direction without changing predictions: the weights are no longer unique. That is multicollinearity.

## Orthogonal and orthonormal bases

Vectors are **orthonormal** if each has length 1 and every pair is perpendicular. Stack them as columns of \( Q \) and

$$
Q^\top Q = I
$$

Coordinates in an orthonormal basis are just dot products: the coordinate of \( x \) along \( q_i \) is \( q_i^\top x \). No system of equations to solve. This is why PCA, the SVD and the Fourier transform all prefer orthonormal bases.

## Projection onto a line

From the vectors lesson: the projection of \( b \) onto the line through \( a \) is

$$
\hat{b} = \frac{a^\top b}{a^\top a}\, a, \qquad r = b - \hat{b} \ \perp\ a
$$

Here \( \hat{b} \) is the closest point to \( b \) on the line and \( r \) is the residual. Worked with \( a = (2, 1) \), \( b = (1, 3) \): \( a^\top b = 5 \), \( a^\top a = 5 \), so \( \hat{b} = (2, 1) \) and \( r = (-1, 2) \). Check: \( a^\top r = -2 + 2 = 0 \).

```diagram
{"type":"plot","title":"Projection = closest point on the line","x":[-1,4],"y":[-0.5,3.5],"height":330,"xlabel":"x","ylabel":"y",
 "series":[{"label":"span of a","kind":"line","style":"dashed","points":[[-1,-0.5],[4,2]]},{"label":"b","kind":"line","points":[[0,0],[1,3]]}],
 "marks":[{"at":[1,3],"label":"b = (1, 3)"},{"at":[2,1],"label":"a = (2, 1)"}],
 "steps":[
  {"note":"b = (1, 3) is not on the line spanned by a = (2, 1), so b = c·a has no solution."},
  {"series":[{"label":"span of a","kind":"line","style":"dashed","points":[[-1,-0.5],[4,2]]},{"label":"b","kind":"line","points":[[0,0],[1,3]]},{"label":"projection","kind":"line","points":[[0,0],[2,1]]}],"marks":[{"at":[1,3],"label":"b"},{"at":[2,1],"label":"b-hat = (2, 1)"}],"note":"The best approximation is b-hat = (a·b / a·a) a = (5/5)(2, 1) = (2, 1)."},
  {"series":[{"label":"span of a","kind":"line","style":"dashed","points":[[-1,-0.5],[4,2]]},{"label":"b","kind":"line","points":[[0,0],[1,3]]},{"label":"projection","kind":"line","points":[[0,0],[2,1]]},{"label":"residual r","kind":"line","points":[[2,1],[1,3]]}],"marks":[{"at":[1,3],"label":"b"},{"at":[2,1],"label":"b-hat"}],"note":"The residual r = (-1, 2) meets the line at a right angle (a·r = 0). Any other point on the line is farther from b, by Pythagoras."}],
 "caption":"Least squares in one picture: drop a perpendicular from b to the set of reachable outputs."}
```

## Projection onto a column space: least squares

Now replace the line by the column space of \( A \) (shape \( (m, n) \), \( m > n \)). We want the \( \hat{x} \) whose output \( A\hat{x} \) is closest to \( b \):

$$
\hat{x} = \arg\min_x \lVert Ax - b \rVert^2
$$

By the same picture, the residual \( r = b - A\hat{x} \) must be perpendicular to every column of \( A \).

> [!MATH] Deriving the normal equations
> "Perpendicular to every column" means \( a_j^\top r = 0 \) for each column \( a_j \). Stacking those \( n \) equations:
>
> $$ A^\top (b - A\hat{x}) = 0 \quad\Longrightarrow\quad A^\top A\, \hat{x} = A^\top b $$
>
> If the columns are independent (rank \( n \)), \( A^\top A \) is invertible and
>
> $$ \hat{x} = (A^\top A)^{-1} A^\top b, \qquad A\hat{x} = \underbrace{A (A^\top A)^{-1} A^\top}_{P}\, b $$
>
> \( P \) is the projection matrix onto the column space. The calculus route (set the gradient of \( \lVert Ax - b \rVert^2 \) to zero, next lessons) gives the identical equation.

## Worked example: fitting a line by hand

Fit \( y \approx w x + c \) to the points \( (0, 1), (1, 3), (2, 4) \). Each point is one row; the column of ones carries the intercept:

$$
A = \begin{bmatrix} 0 & 1 \\ 1 & 1 \\ 2 & 1 \end{bmatrix}, \quad b = \begin{bmatrix} 1 \\ 3 \\ 4 \end{bmatrix}, \quad
A^\top A = \begin{bmatrix} 5 & 3 \\ 3 & 3 \end{bmatrix}, \quad A^\top b = \begin{bmatrix} 11 \\ 8 \end{bmatrix}
$$

Solve \( 5w + 3c = 11 \) and \( 3w + 3c = 8 \): subtracting gives \( 2w = 3 \), so \( w = 1.5 \) and \( c = 7/6 \approx 1.167 \). Predictions \( 1.167, 2.667, 4.167 \); residuals \( -1/6, 1/3, -1/6 \). Check perpendicularity: they sum to 0 (orthogonal to the ones column) and \( 0 \cdot (-\tfrac16) + 1 \cdot \tfrac13 + 2 \cdot (-\tfrac16) = 0 \) (orthogonal to the x column).

```diagram
{"type":"plot","title":"Least squares: minimise the squared vertical gaps","x":[-0.5,2.5],"y":[0,5],"xlabel":"x","ylabel":"y",
 "series":[{"label":"data","kind":"scatter","points":[[0,1],[1,3],[2,4]]},{"label":"guess y = x + 1","fn":"x + 1"},{"label":"residuals","kind":"line","style":"dashed","points":[[0,1],[0,1],[0,null],[1,3],[1,2],[1,null],[2,4],[2,3]]}],
 "steps":[
  {"note":"A guess y = x + 1: residuals 0, 1, 1, so the sum of squares is 2."},
  {"series":[{"label":"data","kind":"scatter","points":[[0,1],[1,3],[2,4]]},{"label":"least squares y = 1.5x + 1.167","fn":"1.5*x + 7/6"},{"label":"residuals","kind":"line","style":"dashed","points":[[0,1],[0,1.167],[0,null],[1,3],[1,2.667],[1,null],[2,4],[2,4.167]]}],"note":"Normal equations give w = 1.5, c = 7/6: residuals -1/6, 1/3, -1/6, sum of squares 1/6. No line does better."}],
 "caption":"Each dashed gap is one component of the residual vector r = b - Ax; least squares makes r perpendicular to the columns of A."}
```

## In code

```python
import numpy as np
A = np.array([[0, 1], [1, 1], [2, 1]], dtype=float)
b = np.array([1, 3, 4], dtype=float)

x_normal = np.linalg.solve(A.T @ A, A.T @ b)       # normal equations (fine for small, well-conditioned A)
x_lstsq, res, rank, sv = np.linalg.lstsq(A, b, rcond=None)  # preferred: SVD-based, stable
print(x_normal, x_lstsq, rank)                     # [1.5 1.1667] twice, rank 2
r = b - A @ x_lstsq
print(A.T @ r)                                     # ~[0, 0]: residual is orthogonal to the columns
```

## Pitfalls

- Forgetting the column of ones: the fitted line is forced through the origin.
- Inverting \( A^\top A \) when features are (nearly) collinear: the inverse explodes and the weights become huge and unstable.

> [!PITFALL] "Solved" is not "unique"
> If rank \( < n \), \( A^\top A \) is singular and there are infinitely many least-squares solutions (any null-space direction can be added). `np.linalg.inv` will fail or return garbage; `np.linalg.lstsq` and `np.linalg.pinv` return the minimum-norm one. In ML, ridge regularisation (next) makes the solution unique.

> [!TRY]
> Rank, null space, projection and least squares on real-looking data.
>
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
>
> S = np.array([[1, 2], [2, 4]], dtype=float)
> print(np.linalg.matrix_rank(S), S @ np.array([2, -1]))   # 1 [0. 0.]: (2, -1) is in the null space
>
> a, b = np.array([2.0, 1.0]), np.array([1.0, 3.0])
> b_hat = (a @ b) / (a @ a) * a
> print(b_hat, a @ (b - b_hat))                 # [2. 1.] 0.0
>
> # noisy line: y = 3x - 2 + noise, 50 points
> x = rng.uniform(0, 5, 50)
> y = 3 * x - 2 + rng.normal(0, 0.5, 50)
> A = np.column_stack([x, np.ones_like(x)])     # (50, 2) design matrix
> w, c = np.linalg.lstsq(A, y, rcond=None)[0]
> print(round(w, 2), round(c, 2))               # close to 3 and -2
>
> P = A @ np.linalg.inv(A.T @ A) @ A.T          # (50, 50) projection matrix
> print(np.allclose(P @ P, P), np.allclose(P, P.T))   # True True: idempotent and symmetric
>
> A_dup = np.column_stack([x, 2 * x, np.ones_like(x)])   # duplicated feature
> print(np.linalg.matrix_rank(A_dup))           # 2, not 3: rank-deficient
> print(np.linalg.lstsq(A_dup, y, rcond=None)[0].round(3))  # minimum-norm split of the slope
> ```

> [!DEEP] What numerical linear algebra people actually do
> - **Normal equations square the condition number.** The sensitivity of a linear solve is governed by \( \kappa(A) = \sigma_{\max}/\sigma_{\min} \) (ratio of largest to smallest singular value). Forming \( A^\top A \) gives \( \kappa(A^\top A) = \kappa(A)^2 \): with \( \kappa = 10^6 \) and float64's about 16 digits, you keep only about 4. Production solvers instead use the **QR decomposition** \( A = QR \) (orthonormal \( Q \), upper-triangular \( R \)), which turns the problem into \( R\hat{x} = Q^\top b \) without squaring \( \kappa \), or the SVD.
> - **The pseudo-inverse.** With the SVD \( A = U\Sigma V^\top \), \( A^+ = V \Sigma^+ U^\top \) (invert the non-zero singular values). \( \hat{x} = A^+ b \) is the least-squares solution of minimum norm, and it exists for any shape or rank.
> - **Ridge regression** solves \( (A^\top A + \lambda I)\hat{x} = A^\top b \). Adding \( \lambda \) lifts every eigenvalue of \( A^\top A \) by \( \lambda \), so the system is always invertible and \( \kappa \) drops to \( (\sigma_{\max}^2 + \lambda)/(\sigma_{\min}^2 + \lambda) \). Statistically it is a Gaussian prior on \( x \).
> - **Projection matrices** satisfy \( P^2 = P \) and \( P^\top = P \); their eigenvalues are only 0 and 1 and \( \operatorname{tr}(P) = \operatorname{rank}(A) \). In statistics \( P \) is the "hat matrix", and its trace is the effective number of parameters.
> - **Gauss–Markov theorem.** If noise has zero mean, equal variance and no correlation, ordinary least squares is the best linear unbiased estimator. With Gaussian noise it is also the maximum-likelihood estimator (see the statistics lesson).
> - **Overparameterised regime.** When \( n > m \) (more parameters than data points, as in deep nets), there are infinitely many exact fits. Gradient descent started at zero on least squares converges to the minimum-norm one, because its updates \( A^\top(\cdot) \) never leave the row space of \( A \). This "implicit bias" is one ingredient in explaining why huge models still generalise (and in double descent).

> [!REMEMBER]
> - Rank = number of independent directions; rank + nullity = number of columns.
> - Least squares projects \( b \) onto the column space; the residual is perpendicular to every column.
> - Normal equations \( A^\top A\hat{x} = A^\top b \); in code use `np.linalg.lstsq` (or QR/SVD), not an explicit inverse.

### Check yourself
- What is the rank of \( \begin{bmatrix} 1 & 2 & 3 \\ 2 & 4 & 6 \end{bmatrix} \) and the dimension of its null space? :: Rank 1 (second row is twice the first); null space has dimension \( 3 - 1 = 2 \).
- Project \( b = (3, 4) \) onto the line through \( a = (1, 0) \). :: \( \frac{3}{1}(1, 0) = (3, 0) \); residual \( (0, 4) \) is perpendicular to \( a \).
- Why is the residual of a least-squares fit perpendicular to the columns of \( A \)? :: The closest point in a subspace is the foot of the perpendicular; any other point is farther by Pythagoras.
- Write the normal equations. :: \( A^\top A \hat{x} = A^\top b \).
- What goes wrong when two features are exact multiples of each other? :: The design matrix is rank-deficient, \( A^\top A \) is singular, and the weights are not unique.

### Flashcards
- Span :: The set of all linear combinations of a set of vectors.
- Linear independence :: No vector is a combination of the others; only the zero combination gives 0.
- Rank :: Dimension of the column space: the number of independent columns (or rows).
- Rank-nullity theorem :: \( \operatorname{rank}(A) + \dim\operatorname{null}(A) = \) number of columns.
- Orthonormal columns :: \( Q^\top Q = I \); coordinates are dot products \( q_i^\top x \).
- Projection onto a line :: \( \hat{b} = \frac{a^\top b}{a^\top a} a \), residual perpendicular to \( a \).
- Normal equations :: \( A^\top A \hat{x} = A^\top b \), from requiring \( A^\top(b - A\hat{x}) = 0 \).
- Why avoid forming \( A^\top A \) :: It squares the condition number; use QR or SVD (`np.linalg.lstsq`).

# Eigenvectors and SVD: just enough for PCA
<!-- mins: 14 | tags: linear-algebra, eigenvectors, svd, pca -->

> [!TLDR]
> An eigenvector is a direction a matrix only stretches, never turns: \( Av = \lambda v \). For a covariance matrix the eigenvectors are the directions of greatest variance and the eigenvalues are those variances: that is PCA. The SVD \( X = U\Sigma V^\top \) generalises this to any matrix (rotate, scale, rotate), and keeping its top \( k \) singular values gives the best possible rank-\( k \) approximation.

## Why this exists

Suppose your data has 100 features, but most of the variation lies along a few hidden directions (height and weight move together; many pixels move together). Finding those directions lets you compress, denoise and visualise data. That is Principal Component Analysis (PCA), and the maths underneath is eigenvectors and the Singular Value Decomposition (SVD).

You do not need to compute these by hand in practice. You need to know what they *mean*.

## Eigenvectors: directions a matrix only stretches

Most vectors get rotated when you multiply them by a matrix. But some special directions only get stretched or shrunk (or flipped). Those are eigenvectors; the stretch factor is the eigenvalue:

$$
A v = \lambda v, \qquad v \ne 0
$$

Here \( v \) is the eigenvector and the scalar \( \lambda \) is its eigenvalue.

> [!ANALOGY]
> Spin a globe. Every point moves, except points on the axis, which stay on the axis. The axis is the eigenvector of the rotation (with \( \lambda = 1 \)). For a stretching matrix, the eigenvectors are the grain of the wood: push along the grain and it only compresses, push across and it shears.

## Worked example by hand

Take \( A = \begin{bmatrix} 2 & 1 \\ 1 & 2 \end{bmatrix} \).

- Try \( v = (1, 1) \): \( Av = (2 + 1,\ 1 + 2) = (3, 3) = 3v \), eigenvalue 3.
- Try \( v = (1, -1) \): \( Av = (2 - 1,\ 1 - 2) = (1, -1) = 1 \cdot v \), eigenvalue 1.
- Try \( v = (1, 0) \): \( Av = (2, 1) \), not a multiple of \( (1, 0) \): not an eigenvector.

Interpretation: \( A \) stretches space by 3 along the diagonal \( (1, 1) \) and leaves the anti-diagonal \( (1, -1) \) unchanged. Any vector is a mix of those two directions, so this fully describes what \( A \) does.

```diagram
{"type":"plot","title":"A = [[2, 1], [1, 2]] turns the unit circle into an ellipse","x":[-3.5,3.5],"y":[-3.2,3.2],"width":440,"height":420,
 "series":[{"label":"unit circle","kind":"line","style":"dashed","points":[[1,0],[0.92,0.38],[0.71,0.71],[0.38,0.92],[0,1],[-0.38,0.92],[-0.71,0.71],[-0.92,0.38],[-1,0],[-0.92,-0.38],[-0.71,-0.71],[-0.38,-0.92],[0,-1],[0.38,-0.92],[0.71,-0.71],[0.92,-0.38],[1,0]]},
  {"label":"eigen-directions","kind":"line","style":"dashed","points":[[-3,-3],[3,3],[0,null],[-2,2],[2,-2]]}],
 "marks":[{"at":[0.71,0.71],"label":"v1"},{"at":[0.71,-0.71],"label":"v2"},{"at":[1,0],"label":"e1"}],
 "steps":[
  {"note":"Before: unit vectors in every direction, including v1 = (1, 1)/√2, v2 = (1, -1)/√2 and e1 = (1, 0)."},
  {"series":[{"label":"unit circle","kind":"line","style":"dashed","points":[[1,0],[0.92,0.38],[0.71,0.71],[0.38,0.92],[0,1],[-0.38,0.92],[-0.71,0.71],[-0.92,0.38],[-1,0],[-0.92,-0.38],[-0.71,-0.71],[-0.38,-0.92],[0,-1],[0.38,-0.92],[0.71,-0.71],[0.92,-0.38],[1,0]]},{"label":"eigen-directions","kind":"line","style":"dashed","points":[[-3,-3],[3,3],[0,null],[-2,2],[2,-2]]},{"label":"A × circle","kind":"line","points":[[2,1],[2.23,1.69],[2.12,2.12],[1.69,2.23],[1,2],[0.16,1.47],[-0.71,0.71],[-1.47,-0.16],[-2,-1],[-2.23,-1.69],[-2.12,-2.12],[-1.69,-2.23],[-1,-2],[-0.16,-1.47],[0.71,-0.71],[1.47,0.16],[2,1]]}],
   "marks":[{"at":[2.12,2.12],"label":"Av1 = 3 v1"},{"at":[0.71,-0.71],"label":"Av2 = v2"},{"at":[2,1],"label":"Ae1 = (2, 1)"}],
   "note":"After: v1 is stretched 3x along its own line, v2 is unchanged, but e1 is knocked off its direction. The ellipse's axes ARE the eigenvectors; their half-lengths are the eigenvalues 3 and 1."}],
 "caption":"Eigenvectors are the directions that stay on their own line; the eigenvalues are how much they stretch."}
```

An \( n \times n \) matrix has up to \( n \) eigenvalues. Eigenvectors are only defined up to scale, so they are usually normalised to length 1. To find them by hand for 2×2, solve \( \det(A - \lambda I) = 0 \): here \( (2 - \lambda)^2 - 1 = 0 \), so \( \lambda = 3 \) or \( \lambda = 1 \).

## Symmetric matrices are special

If \( A = A^\top \) (symmetric), the **spectral theorem** guarantees:

- all eigenvalues are real numbers, and
- the eigenvectors can be chosen perpendicular to each other, so \( A = Q \Lambda Q^\top \) with orthonormal \( Q \) (eigenvectors as columns) and diagonal \( \Lambda \) (eigenvalues).

Covariance matrices are always symmetric, which is why PCA produces perpendicular directions.

## The covariance matrix

For centred data \( X \) (each column has mean 0), shape \( (n, d) \):

$$
C = \frac{1}{n - 1} X^\top X \quad (d \times d), \qquad C_{jj} = \operatorname{var}(x_j), \quad C_{jk} = \operatorname{cov}(x_j, x_k)
$$

A positive \( C_{jk} \) means features \( j \) and \( k \) rise together.

Worked example: four points lying on the line \( y = x \): \( (-2,-2), (-1,-1), (1,1), (2,2) \). The mean is \( (0, 0) \).

$$
\operatorname{var}(x) = \frac{4 + 1 + 1 + 4}{3} = \frac{10}{3}, \quad \operatorname{cov}(x, y) = \frac{4 + 1 + 1 + 4}{3} = \frac{10}{3}, \quad C = \frac{10}{3}\begin{bmatrix} 1 & 1 \\ 1 & 1 \end{bmatrix}
$$

(the products \( x \cdot y \) per point are 4, 1, 1, 4). Eigenvectors: \( (1, 1)/\sqrt{2} \) with eigenvalue \( 20/3 \), and \( (1, -1)/\sqrt{2} \) with eigenvalue 0.

Meaning: all the variance lies along the diagonal; there is zero variance perpendicular to it. The data is really one-dimensional.

## PCA in one paragraph

Eigenvectors of the covariance matrix are the **principal components**: the directions of maximum variance, mutually perpendicular. The eigenvalue of each is the variance of the data along that direction. Sort by eigenvalue, keep the top \( k \) directions \( V_k \) (shape \( d \times k \)), and project: \( Z = X V_k \), shape \( (n, k) \). You lose the least possible variance for a k-dimensional linear summary.

```diagram
{"type":"plot","title":"PCA on correlated 2-D data","x":[-8,8],"y":[-8,8],"width":440,"height":440,"xlabel":"feature 1 (centred)","ylabel":"feature 2 (centred)",
 "series":[{"label":"data","kind":"scatter","points":[[2.08,4.03],[-2.51,-4.72],[0.46,2.06],[-0.52,-1.24],[-0.41,-0.99],[-0.17,0.23],[-1.98,-4.51],[-0.19,-0.58],[-0.82,-1.14],[3.37,7.06],[0.27,0.57],[-0.31,-0.24],[-0.24,-2.2],[-0.62,-0.66],[-1.01,-2.62],[-0.35,-1.72],[0.53,1.19],[-0.2,0.01],[1.0,1.71],[-0.16,-0.98],[0.07,0.13],[1.59,3.12],[0.59,2.0],[-0.46,-0.5]]}],
 "steps":[
  {"note":"24 centred points with feature 2 ≈ 2 × feature 1 plus noise. Most of the spread is along one slanted direction."},
  {"series":[{"label":"data","kind":"scatter","points":[[2.08,4.03],[-2.51,-4.72],[0.46,2.06],[-0.52,-1.24],[-0.41,-0.99],[-0.17,0.23],[-1.98,-4.51],[-0.19,-0.58],[-0.82,-1.14],[3.37,7.06],[0.27,0.57],[-0.31,-0.24],[-0.24,-2.2],[-0.62,-0.66],[-1.01,-2.62],[-0.35,-1.72],[0.53,1.19],[-0.2,0.01],[1.0,1.71],[-0.16,-0.98],[0.07,0.13],[1.59,3.12],[0.59,2.0],[-0.46,-0.5]]},{"label":"PC1 = (0.42, 0.91)","kind":"line","points":[[-3.35,-7.27],[3.35,7.27]]},{"label":"PC2 (perpendicular)","kind":"line","style":"dashed","points":[[-1.82,0.84],[1.82,-0.84]]}],"note":"Top eigenvector of the covariance: PC1 ≈ (0.42, 0.91), variance 7.99. PC2 is perpendicular, variance only 0.07."},
  {"series":[{"label":"data","kind":"scatter","points":[[2.08,4.03],[-2.51,-4.72],[0.46,2.06],[-0.52,-1.24],[-0.41,-0.99],[-0.17,0.23],[-1.98,-4.51],[-0.19,-0.58],[-0.82,-1.14],[3.37,7.06],[0.27,0.57],[-0.31,-0.24],[-0.24,-2.2],[-0.62,-0.66],[-1.01,-2.62],[-0.35,-1.72],[0.53,1.19],[-0.2,0.01],[1.0,1.71],[-0.16,-0.98],[0.07,0.13],[1.59,3.12],[0.59,2.0],[-0.46,-0.5]]},{"label":"PC1","kind":"line","points":[[-3.35,-7.27],[3.35,7.27]]},{"label":"projected (1-D codes)","kind":"scatter","points":[[1.9,4.12],[-2.23,-4.85],[0.86,1.87],[-0.56,-1.22],[-0.45,-0.97],[0.06,0.13],[-2.06,-4.47],[-0.25,-0.55],[-0.58,-1.25],[3.27,7.1],[0.26,0.57],[-0.15,-0.32],[-0.88,-1.9],[-0.36,-0.78],[-1.17,-2.55],[-0.71,-1.55],[0.54,1.18],[-0.03,-0.07],[0.83,1.79],[-0.4,-0.87],[0.06,0.13],[1.46,3.18],[0.86,1.87],[-0.27,-0.59]]}],"note":"Project every point onto PC1: each 2-D point becomes one number, and 99% of the variance (7.99 of 8.06) survives."}],
 "caption":"PCA = rotate to the eigenvector axes of the covariance, then drop the low-variance ones."}
```

> [!KEY]
> PCA is an eigen-decomposition of the covariance matrix: eigenvectors give the directions (principal components), eigenvalues give the variance along each. Keeping the top \( k \) is the best \( k \)-dimensional linear summary of the data.

## SVD: every matrix is rotate, scale, rotate

Eigen-decomposition needs a square matrix. The SVD works for **any** matrix \( X \) of shape \( (n, d) \):

$$
X = U \Sigma V^\top
$$

- \( U \): \( (n, n) \), orthonormal columns (a rotation in sample space).
- \( \Sigma \): \( (n, d) \), diagonal, non-negative "singular values" \( \sigma_1 \ge \sigma_2 \ge \dots \ge 0 \).
- \( V \): \( (d, d) \), orthonormal columns (a rotation in feature space).

Geometric reading: any linear map = rotate (\( V^\top \)), stretch along the axes (\( \Sigma \)), rotate (\( U \)). The unit circle becomes an ellipse whose semi-axes have lengths \( \sigma_i \).

The connection to PCA:

$$
X^\top X = V \Sigma^\top U^\top U \Sigma V^\top = V\, \Sigma^\top\Sigma\, V^\top
$$

So the columns of \( V \) are the eigenvectors of \( X^\top X \) (the principal components, for centred \( X \)) and its eigenvalues are \( \sigma_i^2 \). The variance along component \( i \) is \( \sigma_i^2 / (n - 1) \).

In practice libraries (including scikit-learn's PCA) compute PCA through the SVD of the centred data, because it is more numerically stable than forming \( X^\top X \).

## Low-rank approximation

Keeping only the top \( k \) singular values gives the best rank-\( k \) approximation of \( X \):

$$
X \approx X_k = U_k \Sigma_k V_k^\top = \sum_{i=1}^{k} \sigma_i\, u_i v_i^\top
$$

Storage drops from \( n \cdot d \) numbers to \( k(n + d + 1) \).

```diagram
{"type":"bars","title":"Singular values of a noisy 64×64 smooth image","items":[
 {"label":"σ1","value":33.61,"hl":true},{"label":"σ2","value":12.48,"hl":true},{"label":"σ3","value":4.03,"hl":true},
 {"label":"σ4","value":0.8},{"label":"σ5","value":0.74},{"label":"σ6","value":0.7},{"label":"σ7","value":0.68},{"label":"σ8","value":0.66}],
 "caption":"Three values hold 99.3% of the energy; the flat tail is noise. Rank 3 stores 387 numbers instead of 4,096 and also denoises."}
```

Uses: image compression, denoising, recommender systems (matrix factorisation), and the intuition behind LoRA, which fine-tunes an LLM by learning a low-rank update \( BA \) instead of a full weight matrix.

## Pitfalls

- Eigenvectors have arbitrary sign: \( v \) and \( -v \) are equally valid. Different libraries may flip signs; do not compare signs.
- PCA finds linear structure only. Curved structure (a spiral) needs non-linear methods.

> [!PITFALL] PCA on unscaled or uncentred data
> PCA maximises variance, so a feature measured in rupees (variance \( 10^{10} \)) beats one in years (variance 100) and becomes "PC1" for no meaningful reason. Standardise features unless they share units. And always centre: without subtracting the mean, the first component just points at the mean.

> [!TRY]
> Eigenvectors, covariance and PCA through the SVD.
>
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
>
> A = np.array([[2.0, 1.0], [1.0, 2.0]])
> vals, vecs = np.linalg.eigh(A)        # eigh: for symmetric matrices, ascending eigenvalues
> print(vals)                           # [1. 3.]
> print(vecs)                           # columns ~ [1,-1]/sqrt2 and [1,1]/sqrt2 (signs may differ)
> v = vecs[:, 1]
> print(np.allclose(A @ v, vals[1] * v))  # True: A v = lambda v
>
> # Correlated 2-D data: y = 2x + noise
> x = rng.normal(size=500)
> X = np.column_stack([x, 2 * x + 0.3 * rng.normal(size=500)])
> Xc = X - X.mean(axis=0)               # centre
> C = Xc.T @ Xc / (len(Xc) - 1)         # covariance (same as np.cov(Xc.T))
> evals, evecs = np.linalg.eigh(C)
> print("variance per component:", evals[::-1].round(3))   # one large, one tiny
>
> U, S, Vt = np.linalg.svd(Xc, full_matrices=False)
> print("from SVD:", (S**2 / (len(Xc) - 1)).round(3))     # same variances
> print("top direction:", Vt[0].round(3))                   # ~ +/-[0.447, 0.894] = [1, 2]/sqrt5
> Z = Xc @ Vt[0]                                            # 1-D projection, shape (500,)
> print(Z.shape, round(Z.var(ddof=1) / np.trace(C), 4))     # fraction of variance kept
>
> # Eckart-Young: error of the best rank-1 approximation = the discarded singular value
> X1 = S[0] * np.outer(U[:, 0], Vt[0])
> print(round(np.linalg.norm(Xc - X1), 4), round(S[1], 4))  # equal
> ```

> [!DEEP] Eckart–Young, power iteration and what the spectrum tells you
> - **Eckart–Young–Mirsky theorem (1936).** For any matrix \( X \) and any rank-\( k \) matrix \( B \), \( \lVert X - B \rVert \ge \lVert X - X_k \rVert \) in both the Frobenius norm and the spectral norm, with errors \( \sqrt{\sum_{i > k}\sigma_i^2} \) and \( \sigma_{k+1} \) respectively. Truncated SVD is not a heuristic: it is provably optimal, and the discarded singular values are exactly the price you pay.
> - **PCA as optimisation.** The first principal component solves \( \max_{\lVert v \rVert = 1} v^\top C v \) (maximise projected variance). Setting up a Lagrangian gives \( Cv = \lambda v \), and the attained value is \( \lambda \) itself: the Rayleigh quotient. Equivalently PCA minimises the squared reconstruction error, the same problem seen from the residual side.
> - **How eigenvectors are really computed.** Power iteration \( v \leftarrow Av / \lVert Av \rVert \) converges to the top eigenvector at a rate set by \( |\lambda_2 / \lambda_1| \). Production libraries use Householder reductions and QR iterations (LAPACK), and randomised SVD (Halko, Martinsson and Tropp, 2011) for huge matrices where only the top \( k \) components are needed. PageRank is a power iteration.
> - **The spectrum diagnoses models.** The largest singular value of a weight matrix is its spectral norm, the maximum factor by which a layer can stretch an input; spectral normalisation in GANs divides by it to control Lipschitz constants. Effective rank (how many singular values matter) of trained weight updates is low, which is the empirical observation behind LoRA (Hu et al., 2021).
> - **Non-symmetric matrices** can have complex eigenvalues (a pure rotation has \( \lambda = e^{\pm i\theta} \)) or too few eigenvectors (a shear). The SVD never has these problems, which is why it is the workhorse.

> [!REMEMBER]
> - \( Av = \lambda v \): eigenvectors keep their direction; symmetric matrices have real eigenvalues and orthogonal eigenvectors.
> - PCA = eigenvectors of the covariance (or right singular vectors of centred data); eigenvalues are variances.
> - SVD \( X = U\Sigma V^\top \) works for any matrix; truncating it gives the best rank-\( k \) approximation.

### Check yourself
- What equation defines an eigenvector and eigenvalue? :: \( Av = \lambda v \) with \( v \ne 0 \): multiplying by A only scales v by \( \lambda \).
- Verify that \( (1, 1) \) is an eigenvector of \( \begin{bmatrix} 2 & 1 \\ 1 & 2 \end{bmatrix} \). :: \( A(1, 1) = (3, 3) = 3(1, 1) \), so yes, with eigenvalue 3.
- In PCA, what do the eigenvectors and eigenvalues of the covariance matrix represent? :: Eigenvectors are directions of maximal variance (principal components); eigenvalues are the variance along each.
- How does SVD relate to PCA? :: For centred \( X = U\Sigma V^\top \), the columns of \( V \) are the principal components and \( \sigma_i^2/(n-1) \) are their variances.
- Why standardise before PCA? :: Otherwise features with large units dominate the variance and the components.

### Flashcards
- Eigenvector intuition :: A direction that a matrix only stretches (or flips), never rotates.
- Symmetric matrix eigen facts :: Real eigenvalues and mutually perpendicular eigenvectors: \( A = Q\Lambda Q^\top \).
- Covariance matrix of centred X :: \( X^\top X / (n - 1) \), shape \( (d, d) \).
- SVD :: \( X = U \Sigma V^\top \): rotate, scale, rotate; works for any matrix.
- PCA projection :: \( Z = X_{\text{centred}} V_k \), keeping the top k components.
- Best rank-k approximation :: Keep the top k singular values and vectors of the SVD (Eckart–Young).
- Sign of eigenvectors :: Arbitrary: \( v \) and \( -v \) are both valid.
- Finding 2×2 eigenvalues by hand :: Solve \( \det(A - \lambda I) = 0 \).

# Derivatives: slopes and the rules you need
<!-- mins: 11 | tags: calculus, derivatives -->

> [!TLDR]
> The derivative \( f'(x) \) is the slope of a function at a point: how much the output changes per tiny change in the input. It gives the best local straight-line approximation \( f(x + \Delta) \approx f(x) + f'(x)\Delta \), its sign says which way is downhill, and a handful of rules (power, product, chain, exp, log) compute it for every function used in ML.

## Why this exists

Training a model means changing its parameters to reduce the loss. The question at every step is: "if I nudge this parameter up a little, does the loss go up or down, and by how much?" That ratio is the derivative. Everything in deep learning optimisation is built on it.

## Intuition: slope of a curve at a point

For a straight line \( y = 3x + 1 \), the slope is 3 everywhere: increase \( x \) by 1, \( y \) increases by 3.

A curve has a different slope at each point. Zoom in close enough on a smooth curve and it looks like a straight line; the derivative is the slope of that tiny line. Watch a secant line (through two points of \( f(x) = x^2 \)) turn into the tangent as the gap \( h \) shrinks, then compare tangents at different points.

```diagram
{"type":"plot","title":"From secant to tangent on f(x) = x²","x":[-1,5.5],"y":[-2,27],"xlabel":"x","ylabel":"f(x)",
 "series":[{"label":"f(x) = x²","fn":"x^2"},{"label":"secant, h = 2","fn":"9 + 8*(x - 3)","style":"dashed"}],
 "marks":[{"at":[3,9],"label":"(3, 9)"},{"at":[5,25],"label":"(5, 25)"}],
 "steps":[
  {"note":"Secant through x = 3 and x = 5: slope (25 - 9) / 2 = 8."},
  {"series":[{"label":"f(x) = x²","fn":"x^2"},{"label":"secant, h = 1","fn":"9 + 7*(x - 3)","style":"dashed"}],"marks":[{"at":[3,9],"label":"(3, 9)"},{"at":[4,16],"label":"(4, 16)"}],"note":"h = 1: slope (16 - 9) / 1 = 7."},
  {"series":[{"label":"f(x) = x²","fn":"x^2"},{"label":"secant, h = 0.1","fn":"9 + 6.1*(x - 3)","style":"dashed"}],"marks":[{"at":[3,9],"label":"(3, 9)"}],"note":"h = 0.1: slope (9.61 - 9) / 0.1 = 6.1. The secant is almost touching."},
  {"series":[{"label":"f(x) = x²","fn":"x^2"},{"label":"tangent at 3, slope 6","fn":"9 + 6*(x - 3)"}],"marks":[{"at":[3,9],"label":"slope 6 (steep)"}],"note":"The limit h → 0 is the tangent: f'(3) = 2·3 = 6."},
  {"series":[{"label":"f(x) = x²","fn":"x^2"},{"label":"tangent at 1, slope 2","fn":"1 + 2*(x - 1)"}],"marks":[{"at":[1,1],"label":"slope 2 (gentle)"}],"note":"At x = 1 the tangent is gentler: f'(1) = 2."},
  {"series":[{"label":"f(x) = x²","fn":"x^2"},{"label":"tangent at 0, slope 0","fn":"0*x"}],"marks":[{"at":[0,0],"label":"slope 0: the minimum"}],"note":"At x = 0 the tangent is flat: f'(0) = 0, the bottom of the bowl."}],
 "caption":"The derivative is a function: f'(x) = 2x gives the tangent slope at every x."}
```

> [!ANALOGY]
> A car's speedometer. Average speed over an hour is a secant slope (distance / time). The speedometer reading right now is the derivative: the slope of the position-time curve at this instant.

## Numeric example

Estimate the slope of \( f(x) = x^2 \) at \( x = 3 \) by nudging \( x \):

$$
\frac{f(3.001) - f(3)}{0.001} = \frac{9.006001 - 9}{0.001} = 6.001
$$

The smaller the nudge, the closer to exactly 6.

## Precise definition

$$
f'(x) = \frac{df}{dx} = \lim_{h \to 0} \frac{f(x + h) - f(x)}{h}
$$

Notations \( f'(x) \), \( \frac{df}{dx} \) and \( \frac{dy}{dx} \) all mean the same thing. The derivative is itself a function: for \( f(x) = x^2 \), \( f'(x) = 2x \). At \( x = 3 \), \( 2 \cdot 3 = 6 \).

Interpretation as a local linear approximation:

$$
f(x + \Delta) \approx f(x) + f'(x)\, \Delta \qquad (\text{small } \Delta)
$$

> [!KEY]
> \( f(x + \Delta) \approx f(x) + f'(x)\Delta \) is the single most useful formula in optimisation. It predicts the change in output from a small change in input, and it says: to decrease \( f \), move \( x \) opposite to the sign of \( f'(x) \).

## The rules

You rarely use the limit definition. You use rules:

| Function | Derivative | Example |
|---|---|---|
| constant \( c \) | \( 0 \) | \( \frac{d}{dx} 5 = 0 \) |
| \( x^n \) | \( n x^{n-1} \) | \( \frac{d}{dx} x^3 = 3x^2 \) |
| \( c \cdot f(x) \) | \( c \cdot f'(x) \) | \( \frac{d}{dx} 4x^2 = 8x \) |
| \( f + g \) | \( f' + g' \) | \( \frac{d}{dx}(x^2 + x) = 2x + 1 \) |
| \( f g \) (product) | \( f' g + f g' \) | \( \frac{d}{dx}\, x e^x = e^x + x e^x \) |
| \( e^x \) | \( e^x \) | |
| \( \ln x \) | \( 1/x \) | |
| \( f(g(x)) \) (chain rule) | \( f'(g(x))\, g'(x) \) | next lessons |

Worked: \( f(x) = 3x^2 + 2x + 1 \).

$$
f'(x) = 6x + 2, \qquad f'(1) = 8
$$

Near \( x = 1 \), \( f \) rises 8 units per unit of \( x \). Check: \( f(1) = 6 \), \( f(1.001) = 3 \cdot 1.002001 + 2.002 + 1 = 6.008003 \), slope \( \approx 8.003 \).

## Derivatives of the activation functions you will meet

**Sigmoid** \( \sigma(x) = \frac{1}{1 + e^{-x}} \) squashes any number into \( (0, 1) \). Its derivative has a neat form:

> [!MATH] Deriving the sigmoid derivative
> Write \( \sigma = (1 + e^{-x})^{-1} \). Chain rule: \( \sigma'(x) = -(1 + e^{-x})^{-2} \cdot (-e^{-x}) = \frac{e^{-x}}{(1 + e^{-x})^2} \).
> Split the fraction: \( \frac{1}{1 + e^{-x}} \cdot \frac{e^{-x}}{1 + e^{-x}} = \sigma(x)\,\big(1 - \sigma(x)\big) \), because \( \frac{e^{-x}}{1 + e^{-x}} = 1 - \frac{1}{1 + e^{-x}} \).

At \( x = 0 \): \( \sigma = 0.5 \), \( \sigma' = 0.25 \) (its maximum). At \( x = 5 \): \( \sigma \approx 0.9933 \), \( \sigma' \approx 0.0066 \) (almost flat: "saturated").

**tanh**: \( \tanh'(x) = 1 - \tanh^2(x) \), maximum 1 at \( x = 0 \).

**ReLU** \( \max(0, x) \): derivative 1 for \( x > 0 \), 0 for \( x < 0 \) (at exactly 0 it is undefined; libraries use 0).

```diagram
{"type":"plot","title":"Activations and their derivatives","x":[-6,6],"y":[-0.1,1.1],"xlabel":"x","series":[
 {"label":"sigmoid","fn":"sigmoid(x)"},
 {"label":"sigmoid' = σ(1 - σ)","fn":"sigmoid(x)*(1 - sigmoid(x))"},
 {"label":"tanh' = 1 - tanh²","fn":"1 - tanh(x)^2","style":"dashed"},
 {"label":"ReLU' (step)","fn":"x > 0 ? 1 : 0","style":"dashed"}],
 "marks":[{"at":[0,0.25],"label":"max 0.25"},{"at":[5,0.0066],"label":"saturated"}],
 "caption":"The sigmoid's slope never exceeds 0.25 and is nearly 0 for |x| > 4; ReLU's slope is exactly 1 for every positive input."}
```

The flatness of the sigmoid at large \( |x| \) is the root of the "vanishing gradient" problem: a slope near zero means almost no learning signal.

## Where the derivative is zero

At a minimum or maximum of a smooth function, the curve is flat: \( f'(x) = 0 \).

Worked: \( f(x) = (x - 3)^2 + 1 \). \( f'(x) = 2(x - 3) \). Setting it to zero gives \( x = 3 \), where \( f = 1 \) is the minimum.

The sign tells direction: for \( x < 3 \), \( f' < 0 \) (the function is decreasing; move right to go down). For \( x > 3 \), \( f' > 0 \) (move left). Gradient descent follows exactly this rule: move opposite to the sign of the derivative.

The **second derivative** \( f'' \) is the slope of the slope: curvature. \( f'' > 0 \) means a bowl (a flat point is a minimum), \( f'' < 0 \) a cap (a maximum).

## Numerical derivatives and gradient checking

The central difference is more accurate than the one-sided nudge:

$$
f'(x) \approx \frac{f(x + h) - f(x - h)}{2h}, \qquad h \approx 10^{-5}
$$

It is used to verify hand-written gradients ("gradient checking"). Too large an \( h \) gives approximation error; too small causes floating-point cancellation.

## Pitfalls

- The derivative is a *local* property: it tells you about an infinitesimal neighbourhood, not about far-away points.
- Non-differentiable points (ReLU at 0, \( |x| \) at 0) are handled by convention in practice.

> [!PITFALL] Zero slope does not mean minimum
> \( f'(x) = 0 \) only says "flat". It could be a minimum (\( x^2 \) at 0), a maximum (\( -x^2 \) at 0) or a flat inflection (\( x^3 \) at 0). Check the second derivative, or in many dimensions the Hessian, as the optimisation-landscape lesson shows.

> [!TRY]
> Check derivative rules numerically, including the sigmoid formula.
>
> ```python
> import numpy as np
>
> def num_deriv(f, x, h=1e-5):
>     return (f(x + h) - f(x - h)) / (2 * h)     # central difference
>
> f = lambda x: 3 * x**2 + 2 * x + 1
> print(num_deriv(f, 1.0), 6 * 1.0 + 2)          # ~8.0 vs exact 8.0
>
> sigmoid = lambda x: 1 / (1 + np.exp(-x))
> for x in [0.0, 2.0, 5.0]:
>     s = sigmoid(x)
>     print(x, round(num_deriv(sigmoid, x), 5), round(s * (1 - s), 5))  # numeric vs formula
>
> relu = lambda x: np.maximum(0, x)
> print(num_deriv(relu, 2.0), num_deriv(relu, -2.0))   # 1.0 0.0
>
> g = lambda x: (x - 3) ** 2 + 1
> xs = np.linspace(0, 6, 7)
> print([round(num_deriv(g, x), 2) for x in xs])       # negative, 0 at x=3, positive
>
> # the step size trade-off: error of the central difference for sin at x=1
> for h in [1e-1, 1e-3, 1e-5, 1e-8, 1e-11]:
>     print(h, abs(num_deriv(np.sin, 1.0, h) - np.cos(1.0)))
> ```

> [!DEEP] Taylor series, Newton's method and the finite-difference error budget
> - **Taylor expansion.** Smooth functions satisfy \( f(x + \Delta) = f(x) + f'(x)\Delta + \tfrac{1}{2} f''(x)\Delta^2 + O(\Delta^3) \). First order gives gradient descent; second order gives curvature-aware steps.
> - **Newton's method.** Minimise the quadratic model: setting \( f'(x) + f''(x)\Delta = 0 \) gives \( \Delta = -f'(x)/f''(x) \). Near a minimum it converges quadratically (the number of correct digits doubles each step). On \( (x - 3)^2 + 1 \) it lands on 3 in one step from anywhere, because the function *is* its own quadratic model. Its many-dimensional version needs the Hessian (see the optimisation-landscape lesson).
> - **Error budget of finite differences.** The central difference has truncation error \( \approx \tfrac{h^2}{6}|f'''| \) and rounding error \( \approx \varepsilon |f| / h \), with machine epsilon \( \varepsilon \approx 2.2 \times 10^{-16} \) in float64. Balancing them gives an optimal \( h \approx \varepsilon^{1/3} \approx 6 \times 10^{-6} \) and a best error around \( 10^{-11} \); the Try it loop shows the error falling, then rising again as \( h \) gets too small. In float32 (\( \varepsilon \approx 1.2 \times 10^{-7} \)) the best achievable accuracy is only about \( 10^{-5} \), which is why gradient checks are run in float64.
> - **Three ways to differentiate.** Numeric (finite differences: easy, approximate, one pass per input), symbolic (exact formulas, but expressions blow up), and automatic differentiation (exact to floating point, applies the chain rule to each executed operation). Deep learning uses the third; the chain-rule lesson shows how.
> - **Non-smooth points.** For convex functions like \( |x| \) or ReLU, any slope between the left and right derivatives is a valid *subgradient* at the kink, which is enough for convergence theory. Frameworks simply pick one (0 for ReLU at 0).

> [!REMEMBER]
> - \( f'(x) \) = slope = limit of secant slopes; \( f(x + \Delta) \approx f(x) + f'(x)\Delta \).
> - Power, product, chain, \( e^x \to e^x \), \( \ln x \to 1/x \); sigmoid' \( = \sigma(1 - \sigma) \le 0.25 \).
> - To go downhill move against the sign of \( f' \); check gradients with central differences in float64.

### Check yourself
- What is the derivative of \( 5x^3 - 2x \)? :: \( 15x^2 - 2 \).
- Use \( f(x + \Delta) \approx f(x) + f'(x)\Delta \) to estimate \( 3.01^2 \). :: \( 9 + 6 \cdot 0.01 = 9.06 \) (exact 9.0601).
- What is the derivative of the sigmoid in terms of itself, and its maximum? :: \( \sigma(x)(1 - \sigma(x)) \), maximum 0.25 at \( x = 0 \).
- Where is the minimum of \( (x + 2)^2 \)? :: Set \( 2(x + 2) = 0 \), so \( x = -2 \).
- Why is a sigmoid with large input bad for learning? :: It is saturated: its derivative is near zero, so gradients vanish.

### Flashcards
- Derivative intuition :: Slope of the function at a point: output change per tiny input change.
- Power rule :: \( \frac{d}{dx} x^n = n x^{n-1} \)
- Product rule :: \( (fg)' = f'g + fg' \)
- \( \frac{d}{dx} e^x \) and \( \frac{d}{dx} \ln x \) :: \( e^x \) and \( 1/x \).
- Linear approximation :: \( f(x + \Delta) \approx f(x) + f'(x)\Delta \) for small \( \Delta \).
- ReLU derivative :: 1 for \( x > 0 \), 0 for \( x < 0 \).
- Central difference :: \( \frac{f(x+h) - f(x-h)}{2h} \), used for gradient checking.
- Meaning of \( f'' > 0 \) :: The function curves upward (bowl), so a flat point is a minimum.
- Newton's step in 1-D :: \( x \leftarrow x - f'(x)/f''(x) \): jump to the minimum of the local quadratic.

# Partial derivatives and gradients
<!-- mins: 10 | tags: calculus, gradient, multivariable -->

## Why this exists

A real model has many parameters: a linear model has one weight per feature plus a bias; a large language model has billions. The loss is a function of all of them at once. We need the slope with respect to each parameter separately, and a way to package them. That package is the gradient.

## Partial derivative: vary one, freeze the rest

For a function of several variables, the partial derivative with respect to one variable treats all others as constants.

```text
f(x, y) = x^2 * y + 3y

∂f/∂x: treat y as a constant number   -> 2x * y
∂f/∂y: treat x as a constant number   -> x^2 + 3
```

At the point `(x, y) = (1, 2)`:

```text
∂f/∂x = 2 * 1 * 2 = 4      nudge x up by 0.01 -> f rises about 0.04
∂f/∂y = 1 + 3     = 4      nudge y up by 0.01 -> f rises about 0.04
```

Check numerically: `f(1, 2) = 2 + 6 = 8`. `f(1.01, 2) = 1.0201 * 2 + 6 = 8.0402`. Change 0.0402, about `4 * 0.01`. Correct.

The symbol `∂` ("partial", or "del") just signals "other variables are held fixed".

## The gradient

The gradient collects all partial derivatives into a vector:

```text
∇f(x, y) = [∂f/∂x, ∂f/∂y]
∇f(1, 2) = [4, 4]
```

Two facts make it the core of optimisation:

1. **The gradient points in the direction of steepest ascent.** Moving along `∇f` increases f fastest.
2. **Its length is the steepness** in that direction. At a minimum, the gradient is the zero vector.

So moving along `-∇f` (negative gradient) decreases f fastest. That is gradient descent.

## Analogy: a hiker in fog

You stand on a hillside in thick fog. You cannot see the valley, but you can feel the ground's tilt under your feet. The gradient is "which way is uphill and how steep". To descend, step in the opposite direction, re-feel the slope, repeat.

You only ever use local information. That is exactly what training does: it never sees the whole loss landscape, only the gradient at the current parameters.

## Picture: contour map

A function of two variables can be drawn as a contour map: lines of equal height, like a hiking map. The gradient is always perpendicular to the contour line, pointing uphill.

```text
f(x, y) = x^2 + 4y^2     (an elongated bowl, minimum at the origin)

       y
       |    .-------------.
       |  .'  .-------.    '.
   ----+-(---(    o    )----)---- x       o = minimum (0, 0)
       |  '.  '-------'    .'
       |    '-------------'

∇f = [2x, 8y].  At (1, 1): [2, 8]  -- mostly pointing in y, where the bowl is steeper.
```

Note the gradient does not point at the minimum; it points straight uphill locally. In elongated bowls this causes zig-zagging, which is why feature scaling and optimisers like Adam help.

## Gradient of a real loss: linear regression

Model: `ŷ_i = w * x_i + b`. Loss: mean squared error over n points:

```text
L(w, b) = (1/n) Σ (ŷ_i - y_i)^2
```

Partial derivatives (using the chain rule, explained fully next lesson):

```text
∂L/∂w = (2/n) Σ (ŷ_i - y_i) * x_i
∂L/∂b = (2/n) Σ (ŷ_i - y_i)
```

Worked example: data `x = [1, 2]`, `y = [3, 5]`, current parameters `w = 1, b = 0`.

```text
ŷ        = [1, 2]
ŷ - y    = [-2, -3]
L        = (4 + 9) / 2 = 6.5
∂L/∂w    = (2/2) * (-2*1 + -3*2) = -8
∂L/∂b    = (2/2) * (-2 + -3)     = -5
∇L       = [-8, -5]
```

Both partials are negative: increasing `w` or `b` lowers the loss. The true line is `y = 2x + 1`, so indeed both should go up. The weight's partial is larger because it is multiplied by the inputs.

## Shapes: the gradient matches the parameter

The gradient with respect to a parameter has the **same shape as that parameter**. If `W` is a `(784, 128)` weight matrix, `∂L/∂W` is also `(784, 128)`: one slope per weight. In PyTorch, `W.grad.shape == W.shape`. This is a great sanity check when reading code.

The loss is always a single number (a scalar). Gradients are defined for scalar outputs. If you see `.backward()` on a non-scalar tensor raising an error, that is why.

## Jacobian (one paragraph)

When a function outputs a vector (not a scalar), its derivatives form a matrix: the Jacobian, with entry `[i, j] = ∂output_i / ∂input_j`. Backpropagation chains Jacobians, but libraries never build them fully; they compute products with them efficiently.

## Pitfalls

- The gradient is local. A step that is too large can overshoot and increase the loss.
- Partial derivatives depend on the point: always say "at (w, b) = ...".
- Sign confusion: the gradient points *up*. Training subtracts it.

## Try it

```python
import numpy as np

x = np.array([1.0, 2.0]); y = np.array([3.0, 5.0])
w, b = 1.0, 0.0

def loss(w, b):
    return np.mean((w * x + b - y) ** 2)

y_hat = w * x + b
grad_w = 2 * np.mean((y_hat - y) * x)     # (2/n) Σ (ŷ - y) x
grad_b = 2 * np.mean(y_hat - y)           # (2/n) Σ (ŷ - y)
print(loss(w, b), grad_w, grad_b)         # 6.5 -8.0 -5.0

h = 1e-5                                   # numeric check of each partial
print((loss(w + h, b) - loss(w - h, b)) / (2 * h))   # ~ -8
print((loss(w, b + h) - loss(w, b - h)) / (2 * h))   # ~ -5

lr = 0.1                                   # one step downhill
w, b = w - lr * grad_w, b - lr * grad_b
print(w, b, loss(w, b))                    # 1.8 0.5 -> loss drops from 6.5 to 0.65
```

### Check yourself
- Compute `∂f/∂y` for `f(x, y) = 3xy + y^2`. :: `3x + 2y`.
- What does the gradient vector point towards? :: The direction of steepest increase of the function; its length is the steepness.
- At `x = [1, 2]`, `y = [3, 5]`, `w = 1`, `b = 0`, what is `∂L/∂b` for MSE? :: `(2/2) * ((1-3) + (2-5)) = -5`.
- What shape is the gradient of the loss with respect to a `(64, 10)` weight matrix? :: `(64, 10)`, the same as the parameter.
- Why is the gradient perpendicular to contour lines? :: Along a contour the function does not change, so the steepest direction must be at right angles to it.

### Flashcards
- Partial derivative :: Derivative with respect to one variable while all others are held constant.
- Gradient :: Vector of all partial derivatives; points in the direction of steepest ascent.
- Gradient at a minimum :: The zero vector.
- MSE gradient for `ŷ = w x + b` :: `∂L/∂w = (2/n) Σ (ŷ - y) x`; `∂L/∂b = (2/n) Σ (ŷ - y)`.
- Shape rule for gradients :: `∂L/∂W` has exactly the shape of `W`.
- Why the loss must be scalar for `backward()` :: Gradients are defined for a single output number.
- Jacobian :: Matrix of partial derivatives of a vector-valued function, `∂out_i/∂in_j`.

# The chain rule and backpropagation
<!-- mins: 12 | tags: calculus, chain-rule, backprop, autograd -->

## Why this exists

A neural network is a long pipeline of simple functions: multiply, add, activation, multiply, add, ..., loss. To train it you need `∂L/∂w` for every weight deep inside that pipeline. The chain rule tells you how to get it, and backpropagation is simply the chain rule applied efficiently, from the loss backwards. This lesson is the heart of how deep learning works.

## Intuition: rates multiply

Three gears: gear A turns 3 times for each turn of gear B; gear B turns 2 times for each turn of gear C. How many times does A turn per turn of C? `3 * 2 = 6`.

Derivatives are rates of change, and rates along a pipeline multiply the same way.

## The rule

If `y = f(g(x))`, write `u = g(x)` so `y = f(u)`. Then:

```text
dy/dx = dy/du * du/dx = f'(g(x)) * g'(x)
```

"Derivative of the outer function, evaluated at the inner, times derivative of the inner."

Worked example: `y = (3x + 1)^2` at `x = 1`.

```text
inner: u = 3x + 1     du/dx = 3          at x = 1: u = 4
outer: y = u^2        dy/du = 2u         at u = 4: 8
dy/dx = 8 * 3 = 24
check: x = 1.001 -> u = 4.003 -> y = 16.024009; slope ≈ 0.024009 / 0.001 ≈ 24.01
```

## Computation graphs

Write any calculation as a graph of tiny operations. Each node knows only its own local derivative.

A one-neuron model with squared-error loss:

```text
z = w * x + b          (linear)
a = relu(z)            (activation)
L = (a - y)^2          (loss)
```

```text
 x ---\
       (*)--- wx ---\
 w ---/              (+)--- z --- relu --- a --- (a - y)^2 --- L
               b ---/                                ^
                                                     y
```

## Forward pass with numbers

Take `x = 2`, `w = 3`, `b = 1`, target `y = 5`.

```text
z = 3 * 2 + 1 = 7
a = relu(7)   = 7
L = (7 - 5)^2 = 4
```

The forward pass computes values left to right and **stores them**, because the backward pass needs them.

## Backward pass with numbers

Start at the end with `dL/dL = 1` and walk backwards, multiplying by each local derivative.

```text
dL/da = 2 * (a - y)         = 2 * (7 - 5) = 4
da/dz = 1 (since z > 0)     -> dL/dz = 4 * 1 = 4
dz/dw = x = 2               -> dL/dw = 4 * 2 = 8
dz/db = 1                   -> dL/db = 4 * 1 = 4
dz/dx = w = 3               -> dL/dx = 4 * 3 = 12
```

Verify `dL/dw` numerically: set `w = 3.001`. Then `z = 7.002`, `a = 7.002`, `L = 2.002^2 = 4.008004`. Change `0.008004 / 0.001 ≈ 8.004`. Matches 8.

Notice the reuse: `dL/dz = 4` was computed once and then used for `w`, `b` and `x`. In a deep network, each layer's "upstream gradient" is computed once and passed down. That reuse is why backprop is efficient.

## Local rules for common nodes

| Node | Forward | Local derivative (multiply upstream gradient by) |
|---|---|---|
| add `z = p + q` | `p + q` | 1 to each input: add distributes gradient unchanged |
| multiply `z = p * q` | `p * q` | to p: `q`; to q: `p` (swap the inputs) |
| relu | `max(0, z)` | 1 if `z > 0` else 0: acts as a gate |
| sigmoid | `σ(z)` | `σ(z)(1 - σ(z))` |
| square `(a - y)^2` | | `2(a - y)` |
| matmul `Y = X W` | | to W: `Xᵀ @ dY`; to X: `dY @ Wᵀ` |

The matmul row is the vector version of "multiply swaps inputs", with transposes to make shapes fit. Check shapes: X `(n, d)`, dY `(n, k)`, so `Xᵀ @ dY` is `(d, k)`, matching W.

## When a value is used twice: add the paths

If a variable feeds into the output through several paths, its gradient is the **sum** of the contributions from each path (multivariable chain rule).

```text
a = x + 1,   b = 2x,   f = a * b       at x = 1: a = 2, b = 2, f = 4
path via a: ∂f/∂a * da/dx = b * 1 = 2
path via b: ∂f/∂b * db/dx = a * 2 = 4
df/dx = 2 + 4 = 6
check: f = (x + 1)(2x) = 2x^2 + 2x, f' = 4x + 2 = 6 at x = 1
```

This is why PyTorch *accumulates* into `.grad`: contributions from different paths (and, if you forget `zero_grad`, from different steps) are added.

## Why backprop is efficient

Computing each of a million partial derivatives separately by nudging would need a million forward passes. Backprop gets **all** of them in one backward pass that costs about as much as one or two forward passes. This algorithm (reverse-mode automatic differentiation) is what makes training billion-parameter models feasible.

## Vanishing and exploding gradients

In a deep network the gradient for an early layer is a product of many local derivatives. If each factor is small (sigmoid's derivative is at most 0.25), the product shrinks exponentially: `0.25^10 ≈ 0.00000095`. Early layers barely learn: **vanishing gradients**. If factors are larger than 1, the product blows up: **exploding gradients**.

Fixes you will meet later: ReLU activations, careful initialisation, normalisation layers, residual connections, gradient clipping.

## Autograd: the chain rule, automated

PyTorch records every operation on tensors with `requires_grad=True` into a graph during the forward pass. `loss.backward()` walks that graph in reverse applying the local rules above, and stores results in `.grad`. You never write derivatives by hand; but knowing the mechanism lets you debug `None` gradients, detached tensors and exploding values.

## Pitfalls

- Forgetting the inner derivative: `d/dx (3x + 1)^2` is not `2(3x + 1)`.
- Forgetting to sum over multiple paths.
- Thinking backprop is a learning algorithm. It only computes gradients; the optimiser (e.g. gradient descent) does the learning.

## Try it

```python
# Manual backprop for the one-neuron example
x, w, b, y = 2.0, 3.0, 1.0, 5.0
z = w * x + b                  # forward
a = max(0.0, z)
L = (a - y) ** 2
dL_da = 2 * (a - y)            # backward, local rule by local rule
dL_dz = dL_da * (1.0 if z > 0 else 0.0)
dL_dw, dL_db, dL_dx = dL_dz * x, dL_dz * 1.0, dL_dz * w
print(L, dL_dw, dL_db, dL_dx)  # 4.0 8.0 4.0 12.0

# Same with PyTorch autograd (preinstalled on Colab)
import torch
xt = torch.tensor(2.0, requires_grad=True)
wt = torch.tensor(3.0, requires_grad=True)
bt = torch.tensor(1.0, requires_grad=True)
Lt = (torch.relu(wt * xt + bt) - 5.0) ** 2   # forward builds the graph
Lt.backward()                                 # reverse pass fills .grad
print(Lt.item(), wt.grad.item(), bt.grad.item(), xt.grad.item())  # 4.0 8.0 4.0 12.0
```

### Interview angle

"Explain backpropagation" is a top-five ML interview question. A strong answer: forward pass computes and caches intermediate values; backward pass applies the chain rule from the loss to each parameter, reusing upstream gradients so all gradients cost about one extra pass; the optimiser then uses them. Follow-up: vanishing gradients and fixes.

### Check yourself
- Differentiate `y = (2x - 1)^3`. :: `3(2x - 1)^2 * 2 = 6(2x - 1)^2`.
- With `z = w*x + b`, `x = 2`, upstream gradient `dL/dz = 4`, what is `dL/dw`? :: `4 * x = 8`.
- What does an addition node do to the gradient in the backward pass? :: Passes the upstream gradient unchanged to each input.
- How do you combine gradients when a variable is used on two paths? :: Add the contributions from each path.
- Why do gradients vanish in deep sigmoid networks? :: The gradient is a product of many local derivatives each at most 0.25, so it shrinks exponentially.

### Flashcards
- Chain rule :: `d/dx f(g(x)) = f'(g(x)) * g'(x)`: rates along a pipeline multiply.
- Backpropagation :: Reverse-mode chain rule over the computation graph, reusing upstream gradients to get all parameter gradients in one pass.
- Why the forward pass caches values :: Local derivatives (e.g. `x` for `w*x`) need the forward values.
- Multiply node backward :: Each input gets the upstream gradient times the other input.
- ReLU backward :: Passes the gradient where the input was positive, blocks it (0) otherwise.
- Matmul backward for `Y = X W` :: `dW = Xᵀ @ dY`, `dX = dY @ Wᵀ`.
- Multiple paths rule :: Total gradient is the sum over paths; PyTorch accumulates into `.grad`.
- Backprop vs optimiser :: Backprop computes gradients; the optimiser uses them to update parameters.

# Gradient descent by hand
<!-- mins: 11 | tags: optimization, gradient-descent, learning-rate -->

## Why this exists

You now have the gradient: the direction of steepest increase of the loss. Gradient descent is the simple algorithm that uses it to train almost every ML model: repeatedly take a small step in the opposite direction. Understanding its behaviour (learning rate, convergence, failure modes) explains most "my model won't train" problems.

## The update rule

```text
θ_new = θ_old - η * ∇L(θ_old)
θ = parameters, η ("eta") = learning rate (step size), ∇L = gradient
```

In words: compute the slope, step downhill by an amount proportional to the slope, repeat.

## Worked example by hand

Minimise `f(w) = (w - 3)^2`. The answer is `w = 3`. Derivative: `f'(w) = 2(w - 3)`. Start at `w = 0`, learning rate `η = 0.1`.

```text
step  w       f'(w) = 2(w-3)   update w - 0.1*f'(w)     distance to 3
0     0.000   -6.000           0 + 0.600   = 0.600      3.000
1     0.600   -4.800           0.6 + 0.480 = 1.080      2.400
2     1.080   -3.840           1.08 + 0.384 = 1.464     1.920
3     1.464   -3.072           1.464 + 0.307 = 1.771    1.536
...
```

Each step multiplies the distance to the minimum by `0.8`. In general for this function the factor is `(1 - 2η)`. After 30 steps the distance is `3 * 0.8^30 ≈ 0.0037`.

Notice the steps get smaller automatically, because the slope shrinks near the minimum.

## The learning rate decides everything

Same function, different `η`:

```text
η = 0.01  factor 0.98   crawls: 100 steps to get within 0.4 of the answer
η = 0.1   factor 0.8    smooth, steady convergence
η = 0.5   factor 0      lands exactly on 3 in one step (lucky: perfect for this bowl)
η = 1.0   factor -1     bounces forever: 0, 6, 0, 6, ...
η = 1.1   factor -1.2   diverges: distance 3, 3.6, 4.32, ... (loss explodes)
```

```text
too small            good                 too large
 \                    \                    \        /
  \.                   \                    \  /\  /
   \..                  \_                   \/  \/ ... grows
    \....___             \___                 (overshoots back and forth)
```

Symptoms in practice: loss decreasing extremely slowly means η may be too small; loss becoming `nan` or jumping up means η is too large. Learning rate is the first hyperparameter to tune.

## Batch, stochastic and mini-batch

The loss is an average over training examples. Computing its exact gradient requires the whole dataset.

- **Batch gradient descent**: gradient over all n examples per step. Accurate but slow per step.
- **Stochastic gradient descent (SGD)**: gradient from one random example per step. Noisy but cheap.
- **Mini-batch SGD**: gradient from a random batch of, say, 32–1024 examples. The standard: noise is moderate, and batches use GPU parallelism well.

An **epoch** is one full pass through the training data. With 10,000 examples and batch size 100, one epoch is 100 update steps.

The mini-batch gradient is an unbiased but noisy estimate of the full gradient. The noise is not purely bad: it helps escape shallow bad regions.

## Convergence and stopping

When do you stop? Common criteria: a fixed number of epochs; the validation loss has not improved for several epochs (early stopping); the gradient norm is below a tolerance.

For a convex loss (a single bowl, like linear regression's MSE), gradient descent with a suitable η reaches the global minimum. Neural network losses are not convex.

## Local minima, saddle points, plateaus

```text
loss
 |\        /\
 | \  /\  /  \
 |  \/  \/    \___/      local minimum: lower than neighbours, not lowest overall
 |                       global minimum: lowest overall
```

A **saddle point** has zero gradient but is a minimum in one direction and a maximum in another, like a horse saddle or mountain pass. Example: `f(x, y) = x^2 - y^2` at the origin: gradient `[2x, -2y] = [0, 0]`, yet moving along y decreases f.

In high dimensions (millions of parameters), saddle points and flat plateaus are far more common than bad local minima, because a true minimum requires curving up in every one of millions of directions. Noisy mini-batch gradients and momentum help move off saddles. In practice, the local minima that large networks reach tend to be good enough.

## Ill-conditioning: why scaling matters

If the loss is a long narrow valley (one parameter far more sensitive than another, often because features have very different scales), the gradient points mostly across the valley, not along it. Gradient descent zig-zags and progresses slowly.

```text
elongated valley                 after feature scaling (round bowl)
  ______________________              ____
 /  /\/\/\/\/\/\/-> min \            /    \
 \______________________/           |  ->o |   direct path
                                     \____/
```

Fixes: standardise input features; use adaptive optimisers.

## Better optimisers (preview)

- **Momentum**: keep a running average of past gradients (`v = β v + ∇L; θ -= η v`, with β ≈ 0.9). Like a heavy ball rolling downhill: it speeds up along consistent directions and damps zig-zags.
- **Adam**: momentum plus a per-parameter step size scaled by the recent gradient magnitude. The default choice for deep learning, typically with η around `1e-3` to `3e-4`.
- **Learning rate schedules**: warm up from a small η, then decay it over training.

All are variations on "step against the gradient".

## Try it

```python
import numpy as np

def gd(lr, steps=20, w=0.0):
    path = [w]
    for _ in range(steps):
        grad = 2 * (w - 3)           # f'(w) for f(w) = (w - 3)^2
        w = w - lr * grad            # the update rule
        path.append(w)
    return np.array(path)

for lr in [0.01, 0.1, 0.5, 1.0, 1.1]:
    p = gd(lr)
    print(f"lr={lr:<5} first steps {p[:4].round(3)}  final w={p[-1]:.4f}")

# 2-D elongated bowl f = x^2 + 25 y^2: watch the zig-zag in y
xy = np.array([5.0, 1.0])
for step in range(6):
    grad = np.array([2 * xy[0], 50 * xy[1]])
    xy = xy - 0.035 * grad
    print(step, xy.round(3))         # y flips sign each step while x shrinks slowly
```

### Interview angle

Expect: "What happens if the learning rate is too high or too low?", "SGD vs batch gradient descent?", "Why are saddle points a bigger concern than local minima in deep learning?", and "Why does feature scaling speed up gradient descent?".

### Check yourself
- Write the gradient descent update rule. :: `θ ← θ - η ∇L(θ)`.
- For `f(w) = (w - 3)^2`, `w = 1`, `η = 0.25`, what is the next w? :: `f'(1) = -4`, so `w = 1 - 0.25 * (-4) = 2`.
- What are the symptoms of a learning rate that is too large? :: Loss oscillates, increases, or becomes `nan`.
- What is a saddle point? :: A point with zero gradient that is a minimum along some directions and a maximum along others.
- Why does mini-batch SGD dominate in practice? :: Cheap noisy gradient estimates, GPU-friendly batches, and the noise helps escape saddles and plateaus.

### Flashcards
- Gradient descent update :: `θ_new = θ_old - η * ∇L(θ_old)`
- Learning rate too small :: Very slow convergence.
- Learning rate too large :: Overshooting, oscillation, divergence to `nan`.
- Epoch :: One full pass through the training data; steps per epoch = n / batch size.
- Mini-batch SGD :: Each update uses the gradient from a random batch of examples.
- Saddle point example :: `f = x^2 - y^2` at the origin.
- Momentum :: Running average of gradients that accelerates consistent directions and damps zig-zags.
- Adam :: Momentum plus per-parameter adaptive step sizes; default deep learning optimiser.

# Probability basics: random variables and distributions
<!-- mins: 11 | tags: probability, distributions, expectation, variance -->

## Why this exists

ML models rarely output certainties. A classifier says "cat with probability 0.92". A language model outputs a probability for every possible next token. Data is noisy, samples are random, and losses are derived from probabilities. Probability is the language for all of this.

## Random variables

A random variable is a quantity whose value is determined by chance. Code view: a function you call that returns a different value each time, following some rule.

- **Discrete**: countable values. A die roll (1–6), a class label, a token id.
- **Continuous**: any real number in a range. Height, temperature, a measurement error.

A **distribution** describes how likely each value is.

- Discrete: a **probability mass function (PMF)** `P(X = x)`. All values are in [0, 1] and they sum to 1.
- Continuous: a **probability density function (PDF)** `p(x)`. Probabilities are areas under the curve: `P(a < X < b) = ∫ p(x) dx` from a to b. The total area is 1. A density value itself can exceed 1; it is not a probability.

## Bernoulli: one yes/no trial

`X ∈ {0, 1}` with `P(X = 1) = p`, `P(X = 0) = 1 - p`. A coin flip, "is this email spam", "did the user click".

```text
mean = p,    variance = p(1 - p)
```

A binary classifier with a sigmoid output is predicting the `p` of a Bernoulli distribution for each input.

## Categorical: one of K outcomes

`X ∈ {0, ..., K-1}` with probabilities `p_0, ..., p_{K-1}` summing to 1. A die is categorical with K = 6 and all `p_k = 1/6`. An image classifier over 1000 classes or an LLM over a 50,000-token vocabulary outputs a categorical distribution, produced by softmax.

## Gaussian (normal): the bell curve

Continuous, parameterised by mean `μ` (centre) and standard deviation `σ` (spread):

```text
p(x) = 1 / (σ * sqrt(2π)) * exp( -(x - μ)^2 / (2σ^2) )
written X ~ N(μ, σ^2)
```

```text
            ___
          /     \
        /    |    \           68%  within μ ± 1σ
      /      |      \         95%  within μ ± 2σ
  __/        |        \__     99.7% within μ ± 3σ
  μ-3σ  μ-σ  μ  μ+σ  μ+3σ
```

Why it is everywhere: the **central limit theorem** says sums and averages of many independent random effects tend to be Gaussian, whatever the individual effects look like. Measurement noise is usually modelled as Gaussian. Neural network weights are initialised from Gaussians.

## Expectation: the long-run average

The expected value `E[X]` is the probability-weighted average of the values:

```text
discrete:   E[X] = Σ x * P(X = x)
continuous: E[X] = ∫ x * p(x) dx
```

Fair die: `E[X] = (1 + 2 + 3 + 4 + 5 + 6) / 6 = 21/6 = 3.5`. You can never roll 3.5; it is the average over many rolls.

In code, an expectation is approximated by averaging many samples: `samples.mean()`. The training loss is an estimate of the *expected* loss over the data distribution.

**Linearity of expectation**: `E[aX + bY] = a E[X] + b E[Y]`, always, even when X and Y are dependent.

## Variance and standard deviation: the spread

```text
Var(X) = E[(X - μ)^2] = E[X^2] - (E[X])^2
std(X) = sqrt(Var(X))       (same units as X)
```

Die worked by hand:

```text
E[X^2] = (1 + 4 + 9 + 16 + 25 + 36) / 6 = 91/6 ≈ 15.167
Var(X) = 15.167 - 3.5^2 = 15.167 - 12.25 = 2.917   (exactly 35/12)
std(X) ≈ 1.708
```

Rules: `Var(aX + b) = a^2 Var(X)` (shifting does not change spread; scaling by a scales std by |a|). For independent X and Y, `Var(X + Y) = Var(X) + Var(Y)`.

## Joint, marginal, independence

With two variables, the **joint** distribution gives the probability of each combination:

```text
               umbrella   no umbrella   total
rain             0.25        0.05        0.30
no rain          0.10        0.60        0.70
total            0.35        0.65        1.00
```

The **marginal** distribution of one variable sums out the other (the row and column totals): `P(rain) = 0.25 + 0.05 = 0.30`. This is the **sum rule**.

X and Y are **independent** if `P(X, Y) = P(X) P(Y)` for all values. Check: `P(rain) * P(umbrella) = 0.30 * 0.35 = 0.105`, but the joint is `0.25`. Not independent: rain and umbrellas are related.

Many ML methods assume training examples are **i.i.d.**: independent and identically distributed (each drawn independently from the same distribution). When this fails (time series, users appearing in both train and test), evaluation becomes misleading.

## Pitfalls

- A density value is not a probability; only areas are.
- Mean alone hides spread: two models with the same average error can have very different worst cases.
- Assuming independence where there is none (the "naive" in Naive Bayes is exactly this assumption, made knowingly).

## Try it

```python
import numpy as np
rng = np.random.default_rng(0)

rolls = rng.integers(1, 7, size=100_000)          # fair die
print(rolls.mean(), rolls.var())                  # ~3.5, ~2.917

flips = rng.random(100_000) < 0.3                 # Bernoulli(p = 0.3)
print(flips.mean(), flips.var())                  # ~0.3, ~0.21 = 0.3*0.7

g = rng.normal(loc=170, scale=10, size=100_000)   # N(170, 10^2)
within1 = np.mean(np.abs(g - 170) < 10)
within2 = np.mean(np.abs(g - 170) < 20)
print(round(within1, 3), round(within2, 3))       # ~0.683, ~0.954

probs = np.array([0.7, 0.2, 0.1])                 # categorical over 3 classes
draws = rng.choice(3, size=10_000, p=probs)
print(np.bincount(draws) / len(draws))            # ~[0.7 0.2 0.1]
```

### Check yourself
- What is the mean and variance of a Bernoulli with p = 0.2? :: Mean 0.2, variance 0.2 * 0.8 = 0.16.
- What is `E[X]` for a variable that is 10 with probability 0.3 and 0 otherwise? :: `0.3 * 10 + 0.7 * 0 = 3`.
- If `Var(X) = 4`, what is `Var(3X + 7)`? :: `9 * 4 = 36`.
- How do you check whether two variables are independent from a joint table? :: Check whether every joint probability equals the product of the marginals.
- What fraction of a Gaussian lies within two standard deviations of the mean? :: About 95%.

### Flashcards
- PMF vs PDF :: PMF gives probabilities of discrete values (sum to 1); PDF gives densities whose areas are probabilities (integrate to 1).
- Bernoulli(p) :: Binary outcome; mean p, variance p(1 - p); what a sigmoid classifier predicts.
- Categorical distribution :: One of K outcomes with probabilities summing to 1; what softmax outputs.
- Gaussian 68-95-99.7 :: Fraction within 1, 2, 3 standard deviations of the mean.
- Expectation :: Probability-weighted average `Σ x P(x)`; estimated by a sample mean.
- Variance formula :: `E[X^2] - (E[X])^2`
- Linearity of expectation :: `E[aX + bY] = aE[X] + bE[Y]`, even for dependent variables.
- i.i.d. :: Independent and identically distributed: the standard assumption about training examples.

# Conditional probability and Bayes' theorem
<!-- mins: 10 | tags: probability, bayes, conditional -->

## Why this exists

Most ML questions are conditional: "what is the probability this email is spam, *given* these words?", "what is the probability of this token, *given* the previous tokens?". A classifier is a model of `P(label | input)`. Bayes' theorem lets you flip a conditional around, and it underlies Naive Bayes, Bayesian reasoning about evidence, and the interpretation of many losses.

## Conditional probability

`P(A | B)` reads "probability of A given B": restrict the world to cases where B happened, then ask how often A happens.

```text
P(A | B) = P(A and B) / P(B)
```

Using the rain/umbrella table from the previous lesson:

```text
               umbrella   no umbrella   total
rain             0.25        0.05        0.30
no rain          0.10        0.60        0.70
total            0.35        0.65        1.00

P(rain | umbrella) = 0.25 / 0.35 ≈ 0.714
P(umbrella | rain) = 0.25 / 0.30 ≈ 0.833
```

The two are different. Confusing `P(A | B)` with `P(B | A)` is one of the most common reasoning errors there is.

Rearranging gives the **product rule**: `P(A and B) = P(A | B) P(B) = P(B | A) P(A)`.

## Bayes' theorem

From the two forms of the product rule:

```text
P(H | E) = P(E | H) * P(H) / P(E)

H = hypothesis, E = evidence
P(H)      prior:      belief before seeing evidence
P(E | H)  likelihood: how probable the evidence is if H is true
P(H | E)  posterior:  updated belief after the evidence
P(E)      evidence:   total probability of the evidence, the normaliser
P(E) = P(E | H) P(H) + P(E | not H) P(not H)
```

In words: **posterior is proportional to likelihood times prior**.

## Worked example: a medical test

A disease affects 1% of people. A test detects it 90% of the time when present (sensitivity). It gives a false positive 5% of the time when absent. You test positive. What is the chance you have the disease?

```text
P(D)       = 0.01        prior
P(+ | D)   = 0.90        likelihood
P(+ | ¬D)  = 0.05        false positive rate
P(+)       = 0.90 * 0.01 + 0.05 * 0.99 = 0.009 + 0.0495 = 0.0585
P(D | +)   = 0.009 / 0.0585 ≈ 0.154
```

Only about **15%**, despite a "90% accurate" test.

## The same thing with natural frequencies

Imagine 10,000 people:

```text
10,000 people
 ├── 100 sick (1%)
 │     ├── 90 test positive   (90%)
 │     └── 10 test negative
 └── 9,900 healthy
       ├── 495 test positive  (5% false positives)
       └── 9,405 test negative

Positives: 90 + 495 = 585.  Sick among positives: 90 / 585 ≈ 15.4%
```

The false positives from the huge healthy group swamp the true positives from the small sick group. Ignoring the prior is called the **base-rate fallacy**.

ML connection: this is exactly why **precision** collapses on imbalanced data. A fraud model with 99% recall and a 1% false positive rate, on data with 0.1% fraud, flags mostly legitimate transactions.

## Bayes for classification

A classifier wants `P(class | features)`. Bayes rewrites it:

```text
P(class | x) ∝ P(x | class) * P(class)
```

- **Discriminative** models (logistic regression, neural nets) learn `P(class | x)` directly.
- **Generative** models (Naive Bayes, Gaussian discriminant analysis) learn `P(x | class)` and `P(class)`, then apply Bayes.

Spam preview: if 40% of email is spam (prior), and the word "free" appears in 50% of spam but 5% of ham:

```text
P(spam | free) = 0.5 * 0.4 / (0.5 * 0.4 + 0.05 * 0.6) = 0.20 / 0.23 ≈ 0.87
```

## Bayesian vs frequentist (brief)

Frequentists treat parameters as fixed unknowns and probability as long-run frequency. Bayesians treat parameters as uncertain, with a prior distribution updated by data into a posterior. Practical ML mostly fits single best parameters, but ideas like L2 regularisation have a Bayesian reading: it is equivalent to a Gaussian prior on the weights.

## Pitfalls

- Mixing up `P(A | B)` and `P(B | A)` ("prosecutor's fallacy").
- Ignoring base rates.
- Assuming a prior is irrelevant once you have "a lot" of evidence: with rare events it dominates.

## Try it

```python
import numpy as np
rng = np.random.default_rng(0)

n = 1_000_000
sick = rng.random(n) < 0.01                              # prior 1%
positive = np.where(sick, rng.random(n) < 0.90,          # sensitivity 90%
                          rng.random(n) < 0.05)          # false positive rate 5%
print("P(D | +) simulated:", sick[positive].mean())     # ~0.154
print("P(+ | D) simulated:", positive[sick].mean())     # ~0.90  (different!)

def posterior(prior, sens, fpr):
    evidence = sens * prior + fpr * (1 - prior)
    return sens * prior / evidence

for prior in [0.001, 0.01, 0.1, 0.5]:
    print(prior, round(posterior(prior, 0.9, 0.05), 3))  # the prior matters a lot
```

### Check yourself
- Write Bayes' theorem and name each term. :: `P(H|E) = P(E|H) P(H) / P(E)`: posterior = likelihood times prior over evidence.
- From the rain table, what is `P(no umbrella | rain)`? :: `0.05 / 0.30 ≈ 0.167`.
- Why does a 90%-sensitive test give only about 15% posterior with a 1% prior? :: False positives from the large healthy group outnumber true positives from the small sick group.
- What is the difference between a discriminative and a generative classifier? :: Discriminative models learn `P(y|x)` directly; generative models learn `P(x|y)` and `P(y)` and apply Bayes.
- What is the base-rate fallacy? :: Ignoring the prior probability when interpreting evidence.

### Flashcards
- Conditional probability :: `P(A|B) = P(A and B) / P(B)`
- Product rule :: `P(A and B) = P(A|B) P(B)`
- Bayes' theorem :: `P(H|E) = P(E|H) P(H) / P(E)`
- Posterior proportionality :: Posterior ∝ likelihood × prior.
- Evidence term :: `P(E) = P(E|H)P(H) + P(E|¬H)P(¬H)`, the normaliser.
- Medical test answer (1% prior, 90% sens, 5% FPR) :: About 15% chance of disease given a positive.
- Base rates and ML :: Rare positive classes make precision low even with good recall and low FPR.
- L2 regularisation, Bayesian view :: Equivalent to a Gaussian prior on the weights.

# Statistics for ML: estimation and maximum likelihood
<!-- mins: 12 | tags: statistics, mle, loss-functions -->

## Why this exists

Probability goes from a known distribution to data ("given a fair die, what will I see?"). Statistics goes the other way: from data to the distribution ("given these rolls, is the die fair?"). Training a model is a statistics problem: infer parameters from samples. And the most important idea here, **maximum likelihood**, explains where the standard loss functions come from.

## Describing data

**Mean** `x̄ = (1/n) Σ x_i`: the balance point. Sensitive to outliers.

**Median**: the middle value when sorted. Robust to outliers.

Worked: salaries `[30, 32, 35, 38, 500]` (in thousands). Mean = 635 / 5 = 127. Median = 35. One outlier moves the mean far away from every typical value. This is also why MAE (median-like) is more robust than MSE (mean-like) as a loss.

**Variance and standard deviation**: average squared distance from the mean, and its square root. For a sample you divide by `n - 1` instead of `n` (Bessel's correction) to get an unbiased estimate of the population variance:

```text
sample variance s^2 = Σ (x_i - x̄)^2 / (n - 1)
NumPy: x.var() divides by n (ddof=0); x.var(ddof=1) divides by n-1. pandas defaults to ddof=1.
```

**Correlation** (Pearson, from -1 to 1) measures linear association between two variables. Correlation is not causation, and zero correlation does not mean no relationship (it can be non-linear).

## Samples and populations

Your dataset is a **sample** from an unknown **population** (the data distribution). Anything you compute on it (a mean, a model's accuracy) is an **estimate** with uncertainty.

The **standard error** of a sample mean is `σ / sqrt(n)`: the typical distance between your estimate and the truth. It shrinks with the square root of the sample size.

Worked: a model gets 90% accuracy on a test set of 100 examples. Accuracy is a mean of Bernoulli outcomes, so:

```text
SE = sqrt(p(1 - p) / n) = sqrt(0.9 * 0.1 / 100) = 0.03
rough 95% interval: 0.90 ± 2 * 0.03 = [0.84, 0.96]
with n = 10,000: SE = 0.003, interval [0.894, 0.906]
```

So "model B scored 91% vs model A's 90%" on 100 test examples means nothing. Small test sets give noisy metrics.

## Maximum likelihood estimation (MLE)

Idea: choose the parameters under which the observed data would have been **most probable**.

Coin example. You flip a coin 10 times and see 7 heads. What is the best estimate of `p = P(heads)`?

```text
Likelihood L(p) = P(data | p) = p^7 * (1 - p)^3      (flips independent)

p = 0.5:  0.5^7 * 0.5^3   ≈ 0.00098
p = 0.7:  0.7^7 * 0.3^3   ≈ 0.00222    <- largest
p = 0.9:  0.9^7 * 0.1^3   ≈ 0.00048
```

Products of many small numbers underflow, so take the logarithm (it is increasing, so the maximiser is the same) and turn products into sums:

```text
log L(p) = 7 log p + 3 log(1 - p)
d/dp: 7/p - 3/(1 - p) = 0   ->  7(1 - p) = 3p  ->  p = 0.7
```

The MLE is the intuitive answer: the observed fraction. Likewise, the MLE of a Gaussian's mean is the sample mean.

Training = MLE: we choose model weights that make the observed labels most probable. Since optimisers *minimise*, we minimise the **negative log-likelihood (NLL)**. Now watch the standard losses fall out.

## MSE comes from Gaussian noise

Assume the target is the model's prediction plus Gaussian noise: `y = f(x) + ε`, `ε ~ N(0, σ^2)`. Then the probability density of one observed `y` is:

```text
p(y | x) = 1/(σ sqrt(2π)) * exp( -(y - f(x))^2 / (2σ^2) )
-log p(y | x) = (y - f(x))^2 / (2σ^2) + log(σ sqrt(2π))
```

Summing over the dataset:

```text
NLL = (1 / (2σ^2)) * Σ (y_i - f(x_i))^2 + constant
```

With σ fixed, minimising NLL is exactly minimising the sum of squared errors. **MSE is maximum likelihood under Gaussian noise.** (If you assume Laplace-distributed noise instead, you get MAE.)

## Cross-entropy comes from Bernoulli/categorical likelihood

Binary classification: the model outputs `p = P(y = 1 | x)`. The Bernoulli probability of the observed label `y ∈ {0, 1}` can be written in one line:

```text
P(y | x) = p^y * (1 - p)^(1 - y)        (y = 1 gives p; y = 0 gives 1 - p)
-log P(y | x) = -[ y log p + (1 - y) log(1 - p) ]
```

That is **binary cross-entropy**. Averaged over the dataset, minimising it is maximum likelihood.

Worked: true label 1. If the model says `p = 0.9`, the loss is `-ln 0.9 = 0.105`. If it says `p = 0.1`, the loss is `-ln 0.1 = 2.303`. Confidently wrong is punished heavily.

For K classes the categorical likelihood gives `-log(p_correct_class)`: categorical cross-entropy, the loss behind image classifiers and LLMs.

## The takeaway

```text
Choose a probabilistic model of the labels  ->  loss = negative log-likelihood
Gaussian noise on a real number             ->  MSE
Laplace noise                               ->  MAE
Bernoulli label                             ->  binary cross-entropy
Categorical label                           ->  cross-entropy
```

When you see an unfamiliar loss in a paper, ask: "what likelihood is this the negative log of?"

## MLE pitfalls

- MLE overfits with little data: 3 heads in 3 flips gives `p = 1`, claiming tails is impossible. Priors (MAP estimation) or regularisation fix this; Laplace smoothing in Naive Bayes is the same fix.
- Biased samples give biased estimates, no matter how much data you collect.

## Try it

```python
import numpy as np
rng = np.random.default_rng(0)

# MLE for a coin by grid search over p
heads, n = 7, 10
ps = np.linspace(0.01, 0.99, 99)
loglik = heads * np.log(ps) + (n - heads) * np.log(1 - ps)
print("MLE p:", ps[np.argmax(loglik)])                  # 0.7

# Standard error of accuracy shrinks with test-set size
for m in [100, 1000, 10000]:
    accs = (rng.random((2000, m)) < 0.9).mean(axis=1)   # 2000 simulated test sets
    print(m, "std of measured accuracy:", accs.std().round(4), "theory:", round(np.sqrt(0.09 / m), 4))

# Mean vs median under an outlier
x = np.array([30, 32, 35, 38, 500])
print(x.mean(), np.median(x), x.std(), x.std(ddof=1).round(2))

# Gaussian NLL and MSE pick the same best constant prediction
y = rng.normal(5, 2, size=1000)
cands = np.linspace(3, 7, 401)
mse = [np.mean((y - c) ** 2) for c in cands]
print("best constant by MSE:", cands[np.argmin(mse)].round(2), "sample mean:", y.mean().round(2))
```

### Check yourself
- Why is the median more robust than the mean? :: An extreme value changes the mean a lot but barely moves the middle value.
- What is the standard error of 80% accuracy measured on 400 examples? :: `sqrt(0.8 * 0.2 / 400) = 0.02`.
- What is the MLE of p after 3 heads in 12 flips? :: `3/12 = 0.25`.
- Which noise assumption makes MSE the maximum likelihood loss? :: Additive Gaussian noise with fixed variance.
- Derive binary cross-entropy from the Bernoulli likelihood. :: `P(y) = p^y (1-p)^(1-y)`; negative log gives `-[y log p + (1-y) log(1-p)]`.

### Flashcards
- Maximum likelihood estimation :: Choose parameters that make the observed data most probable.
- Why use log-likelihood :: Turns products into sums, avoids underflow, same maximiser.
- MSE ↔ likelihood :: MSE is the negative log-likelihood under Gaussian noise.
- Binary cross-entropy ↔ likelihood :: BCE is the negative log-likelihood of a Bernoulli label.
- MAE ↔ likelihood :: MAE is the negative log-likelihood under Laplace noise.
- Standard error of a mean :: `σ / sqrt(n)`; for accuracy `sqrt(p(1-p)/n)`.
- Sample variance divisor :: `n - 1` (Bessel's correction); `ddof=1` in NumPy.
- MLE with tiny data :: Overconfident (e.g. p = 1 after 3/3 heads); fix with priors or smoothing.

# Information theory: entropy, cross-entropy, KL, softmax
<!-- mins: 12 | tags: information-theory, cross-entropy, softmax, kl -->

## Why this exists

Cross-entropy is the loss function for virtually every classifier and every large language model. When an LLM paper reports "loss 2.1" or "perplexity 8", it is speaking information theory. This lesson builds the three key quantities from one idea: surprise.

## Surprise

How surprised should you be when an event with probability `p` happens? Requirements: certain events (`p = 1`) cause zero surprise; rarer events cause more; surprises of independent events add. The function that fits is:

```text
surprise(p) = -log(p)
p = 1     -> 0
p = 0.5   -> 1 bit (log base 2)
p = 0.25  -> 2 bits
p = 0.01  -> 6.64 bits
```

Base 2 gives **bits**; the natural log gives **nats**. ML code uses natural logs (nats). The base only changes a constant factor.

## Entropy: average surprise

The entropy of a distribution `p` is its expected surprise:

```text
H(p) = -Σ_k p_k log p_k
```

It measures uncertainty: how many bits you need, on average, to encode an outcome.

Worked (base 2):

```text
fair coin (0.5, 0.5):   -(0.5*log2 0.5 + 0.5*log2 0.5) = 1 bit
biased coin (0.9, 0.1): -(0.9*(-0.152) + 0.1*(-3.322)) = 0.137 + 0.332 = 0.469 bits
certain (1, 0):          0 bits (no uncertainty; 0 log 0 is taken as 0)
uniform over 4:          2 bits;  uniform over K: log2 K bits (the maximum)
```

Entropy is also how decision trees choose splits (information gain), as you will see in the ML foundations track.

## Cross-entropy: surprise when using the wrong distribution

Suppose the truth is `p` but you predict with distribution `q`. Your average surprise, measured with your beliefs `q`, on outcomes drawn from `p`:

```text
H(p, q) = -Σ_k p_k log q_k
```

It is always at least `H(p)`, with equality only when `q = p`. So minimising cross-entropy pushes your model `q` towards the truth `p`.

## Classification: cross-entropy with one-hot labels

In classification, the "true distribution" for one example is one-hot: probability 1 on the correct class. All terms but one vanish:

```text
p = (1, 0, 0)         true class is 0
q = (0.7, 0.2, 0.1)   model's prediction
H(p, q) = -1 * ln 0.7 = 0.357 nats

if the true class were 2: H = -ln 0.1 = 2.303 nats
```

**Cross-entropy loss = -log(probability the model gave to the correct answer).** Averaged over the dataset it equals the negative log-likelihood from the previous lesson: the same loss, reached from two directions.

Sanity check you can use on any classifier: at initialisation the model is roughly uniform over K classes, so the loss should start near `ln K`. For 10 classes, `ln 10 ≈ 2.303`. If your initial loss is 50, something is broken.

## KL divergence: the extra cost of being wrong

```text
KL(p || q) = Σ_k p_k log(p_k / q_k) = H(p, q) - H(p)
```

The extra surprise you pay for using `q` instead of the truth `p`. Properties: `KL ≥ 0`, equal to 0 only when `q = p`, and **not symmetric**.

Worked (nats): `p = (0.5, 0.5)`, `q = (0.9, 0.1)`.

```text
KL(p || q) = 0.5 ln(0.5/0.9) + 0.5 ln(0.5/0.1) = -0.294 + 0.805 = 0.511
KL(q || p) = 0.9 ln(0.9/0.5) + 0.1 ln(0.1/0.5) =  0.529 - 0.161 = 0.368
```

Since `H(p)` does not depend on the model, minimising cross-entropy and minimising KL give the same model. KL appears explicitly in variational autoencoders, knowledge distillation, and the RLHF penalty that keeps a fine-tuned LLM close to its original.

## Softmax: turning scores into a distribution

A network's last layer outputs arbitrary real numbers, **logits**. Softmax converts them to probabilities: exponentiate (making everything positive) and normalise (making them sum to 1).

```text
softmax(z)_k = exp(z_k) / Σ_j exp(z_j)
```

Worked: `z = (2, 1, 0)`.

```text
exp:  e^2 = 7.389,  e^1 = 2.718,  e^0 = 1.000     sum = 11.107
softmax = (0.665, 0.245, 0.090)
```

Properties: the largest logit gets the largest probability; adding a constant to all logits changes nothing; it is a "soft" version of argmax.

**Numerical stability**: `exp(1000)` overflows. Since adding a constant is harmless, subtract the maximum first: `softmax(z - max(z))`. Libraries do this for you, and combine log and softmax into a stable `log_softmax`. That is why PyTorch's `CrossEntropyLoss` takes raw logits: never apply softmax yourself before it.

**Temperature**: `softmax(z / T)`. `T < 1` sharpens the distribution (more confident, greedier LLM sampling); `T > 1` flattens it (more random).

## The beautiful gradient

For softmax followed by cross-entropy, the gradient of the loss with respect to the logits is simply:

```text
∂L/∂z = q - p          (predicted probabilities minus one-hot truth)
z = (2, 1, 0), true class 0: q - p = (0.665 - 1, 0.245, 0.090) = (-0.335, 0.245, 0.090)
```

Gradient descent raises the correct logit and lowers the others, in proportion to the error. Clean and never saturating.

## Why not MSE for classification?

With a sigmoid output and MSE, the gradient includes the factor `σ'(z)`, which is near zero when the model is confidently wrong. Example: label 1, logit `z = -5`, `p ≈ 0.0067`. MSE gradient w.r.t. z: `2(p - 1) * p(1 - p) ≈ -0.013`. Cross-entropy gradient: `p - 1 ≈ -0.993`, about 75 times stronger. Cross-entropy learns fastest exactly when the model is most wrong.

## LLMs speak cross-entropy

A language model predicts a categorical distribution over its vocabulary for the next token. Its training loss is the average cross-entropy, `-log q(actual next token)`, over all positions. **Perplexity** = `exp(average cross-entropy)`: the effective number of tokens the model is choosing between. A loss of 2.0 nats means perplexity `e^2 ≈ 7.4`; a uniform guess over 50,000 tokens has loss `ln 50000 ≈ 10.8`.

## Try it

```python
import numpy as np

def entropy(p, base=2):
    p = np.asarray(p, dtype=float); p = p[p > 0]
    return -(p * np.log(p)).sum() / np.log(base)

print(entropy([0.5, 0.5]), round(entropy([0.9, 0.1]), 3), entropy([0.25] * 4))  # 1.0 0.469 2.0

def softmax(z):
    z = np.asarray(z, dtype=float)
    e = np.exp(z - z.max())               # subtract max for stability
    return e / e.sum()

q = softmax([2.0, 1.0, 0.0])
print(q.round(3))                          # [0.665 0.245 0.09 ]
print(softmax([1002.0, 1001.0, 1000.0]).round(3))   # same: shift-invariant, no overflow

def cross_entropy(q, true_idx):
    return -np.log(q[true_idx])
print(round(cross_entropy(q, 0), 3), round(cross_entropy(q, 2), 3))  # 0.408 2.408

p = np.array([1.0, 0.0, 0.0])
print("grad wrt logits:", (q - p).round(3))       # [-0.335  0.245  0.09 ]

kl = lambda p, q: np.sum(p * np.log(p / q))
a, b = np.array([0.5, 0.5]), np.array([0.9, 0.1])
print(round(kl(a, b), 3), round(kl(b, a), 3))     # 0.511 0.368  (asymmetric)
print("initial loss for 10 classes ~", round(np.log(10), 3))
for T in [0.5, 1, 2]:
    print(T, softmax(np.array([2.0, 1.0, 0.0]) / T).round(3))
```

### Interview angle

"Why cross-entropy and not MSE for classification?", "What is KL divergence and is it symmetric?", "Why subtract the max in softmax?", and "What is perplexity?" are all common. Knowing that the initial loss should be about `ln K` is a practical debugging signal interviewers like.

### Check yourself
- What is the entropy of a fair 8-sided die in bits? :: `log2 8 = 3` bits.
- The model assigns probability 0.25 to the correct class. What is the cross-entropy loss in nats? :: `-ln 0.25 ≈ 1.386`.
- How are cross-entropy, entropy and KL related? :: `H(p, q) = H(p) + KL(p || q)`.
- Why subtract `max(z)` inside softmax? :: To prevent overflow in `exp`; softmax is unchanged by adding a constant to all logits.
- What is the gradient of softmax plus cross-entropy with respect to the logits? :: `q - p`: predicted probabilities minus the one-hot target.

### Flashcards
- Surprise of an event :: `-log p`
- Entropy :: `H(p) = -Σ p log p`: expected surprise; maximal for the uniform distribution.
- Cross-entropy :: `H(p, q) = -Σ p log q`; with one-hot labels it is `-log q_correct`.
- KL divergence :: `KL(p||q) = Σ p log(p/q) = H(p,q) - H(p)`; non-negative and asymmetric.
- Softmax :: `exp(z_k) / Σ exp(z_j)`: logits to probabilities; shift-invariant.
- Expected initial classification loss :: About `ln K` for K classes (2.303 for 10).
- Perplexity :: `exp(average cross-entropy)`: effective number of choices per token.
- Softmax temperature :: `softmax(z/T)`: T < 1 sharpens, T > 1 flattens.
