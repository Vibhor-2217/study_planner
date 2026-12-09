# Why math for ML, and how little you need to start
<!-- mins: 9 | tags: math, notation, overview -->

> [!TLDR]
> Machine learning is "pick a function with adjustable numbers, score it with one number (the loss), and nudge the numbers to lower the score". Four branches of maths power that sentence: linear algebra (data and models), calculus (nudging), probability and statistics (uncertainty and where losses come from), and information theory (the classification loss). Every formula you meet translates into a line of NumPy.

> [!DEF] Machine learning (ML)
> A way of building programs in which, instead of writing the rules by hand, you choose a flexible function with adjustable numbers and let an algorithm set those numbers from example data so the function's outputs match the examples well.

> [!DEF] Model
> In ML, the function that maps an input to a prediction, written \( f_\theta(x) \); its form is fixed by you (for example "a weighted sum of the inputs"), while its parameters \( \theta \) are learned.

> [!DEF] Parameter
> One of the adjustable numbers inside a model, such as a weight or a bias, whose value is set by training rather than by hand.
> *Example:* in \( \hat{y} = 2.5x + 1 \), the parameters are 2.5 (weight) and 1 (bias).

> [!DEF] Loss function
> A function that turns a model's prediction and the true answer into a single number measuring how wrong the prediction is, with 0 or lower being better; training adjusts the parameters to make the average loss small.
> *Example:* squared error \( (y - \hat{y})^2 \): predicting 2 when the answer is 3 gives loss 1.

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

> [!DEF] Mean squared error (MSE)
> A loss for predicting numbers: the average, over all samples, of the squared difference between the true value and the prediction. Squaring makes every error positive and punishes large errors much more than small ones.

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

> [!DEF] Vector
> An ordered list of numbers, which can also be pictured as an arrow from the origin to the point those numbers give; in ML each sample, word or image is usually represented as one vector.
> *Example:* a house as `[area, rooms, age] = [120, 3, 10]`, a vector in \( \mathbb{R}^3 \).

> [!DEF] Norm
> A function that gives a vector's length or size as a single non-negative number, zero only for the all-zero vector. The usual one is the L2 (Euclidean) norm, the square root of the sum of squared entries.
> *Example:* \( \lVert [3, 4] \rVert_2 = \sqrt{9 + 16} = 5 \).

> [!DEF] Dot product
> An operation that takes two vectors of equal length, multiplies matching entries and adds the results, giving one number; it equals the product of their lengths times the cosine of the angle between them, so it measures how much they point the same way.
> *Example:* \( [1, 2, 3] \cdot [4, 5, 6] = 4 + 10 + 18 = 32 \).

> [!DEF] Cosine similarity
> A similarity score between two non-zero vectors equal to their dot product divided by the product of their lengths, which is the cosine of the angle between them: 1 for the same direction, 0 for perpendicular, −1 for opposite. It ignores length and compares direction only.

## Why this exists

> [!DEF] Embedding
> A learned vector of numbers that represents an item such as a word, sentence, image or user, arranged so that items with similar meaning get vectors pointing in similar directions.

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

> [!DEF] Unit vector
> A vector whose length (L2 norm) is exactly 1, so it represents a pure direction; any non-zero vector becomes one when divided by its own length.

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

> [!DEF] Projection
> The part of one vector that lies along another vector's direction: the point on that direction's line closest to the first vector's tip, like a shadow cast straight down onto the line.
> *Example:* projecting \( (2, 3) \) onto the x-axis gives \( (2, 0) \).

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
> - **Random vectors are nearly orthogonal in high dimensions.** For independent random vectors with i.i.d. zero-mean, unit-variance entries in \( \mathbb{R}^d \), the dot product has mean 0 and variance \( d \), so its standard deviation grows like \( \sqrt{d} \), while the product of the two norms grows like \( d \) (each norm is about \( \sqrt{d} \)): the cosine concentrates around 0 with spread \( 1/\sqrt{d} \). This is why embedding spaces can pack huge numbers of almost-unrelated concepts, and why the transformer divides \( q \cdot k \) by \( \sqrt{d_k} \) (Vaswani et al., 2017): it keeps logits at unit scale so softmax does not saturate.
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

> [!DEF] Matrix
> A rectangular grid of numbers with a fixed number of rows and columns, written as shape \( (m, n) \). In ML it serves both as a data table (one row per sample) and as a linear transformation that turns n-vectors into m-vectors.

> [!DEF] Linear transformation
> A function from vectors to vectors that preserves addition and scaling, \( A(x + z) = Ax + Az \) and \( A(cx) = c\,Ax \); geometrically it keeps grid lines straight, parallel and evenly spaced, and every one can be written as multiplication by a matrix.

> [!DEF] Matrix multiplication
> The operation that combines an \( (m, n) \) matrix \( A \) and an \( (n, p) \) matrix \( B \) into an \( (m, p) \) matrix whose entry in row \( i \), column \( j \) is the dot product of row \( i \) of \( A \) with column \( j \) of \( B \); as transformations, \( AB \) means "apply \( B \), then \( A \)".

> [!DEF] Determinant
> A single number computed from a square matrix that tells you the factor by which the transformation scales areas (volumes in higher dimensions); 0 means space is flattened and the matrix cannot be undone, and a negative sign means the space is mirrored.
> *Example:* \( \det \begin{bmatrix} 2 & 0 \\ 0 & 1 \end{bmatrix} = 2 \): it doubles areas.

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

> [!DEF] Identity matrix
> The square matrix with 1s on its main diagonal and 0s everywhere else, written \( I \); multiplying by it leaves any vector or matrix unchanged, like multiplying a number by 1.

The identity matrix \( I \) has 1s on the diagonal, 0s elsewhere. \( Ix = x \) and \( AI = A \), like multiplying by 1. In NumPy: `np.eye(n)`.

## Inverse and determinant: undoing a transformation

> [!DEF] Inverse matrix
> For a square matrix \( A \), the matrix \( A^{-1} \) that undoes it, so that \( A^{-1}A = AA^{-1} = I \); it exists only when \( A \) does not flatten space, that is when its determinant is non-zero.

If \( A \) maps \( x \) to \( y \), the inverse \( A^{-1} \) maps \( y \) back to \( x \): \( A^{-1}A = I \). Only square matrices can have one, and only if \( A \) does not squash space into a lower dimension.

Example: \( \begin{bmatrix} 2 & 0 \\ 0 & 1 \end{bmatrix} \) stretches x by 2; its inverse \( \begin{bmatrix} 0.5 & 0 \\ 0 & 1 \end{bmatrix} \) shrinks it back.

For a 2×2 matrix the determinant and inverse have closed forms:

$$
\det \begin{bmatrix} a & b \\ c & d \end{bmatrix} = ad - bc, \qquad
\begin{bmatrix} a & b \\ c & d \end{bmatrix}^{-1} = \frac{1}{ad - bc}\begin{bmatrix} d & -b \\ -c & a \end{bmatrix}
$$

> [!DEF] Singular matrix
> A square matrix that squashes space into fewer dimensions, so different inputs land on the same output and it has no inverse; equivalently, its determinant is 0.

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

> [!DEF] Span
> The set of every vector you can make by scaling a given set of vectors and adding the results (all their linear combinations).
> *Example:* the span of \( (1, 0) \) and \( (0, 1) \) is the whole plane; the span of \( (1, 2) \) alone is a line.

> [!DEF] Linear independence
> A property of a set of vectors meaning none of them can be built from the others by scaling and adding, so each one adds a genuinely new direction.
> *Example:* \( (1, 2) \) and \( (2, 4) \) are dependent, because the second is twice the first.

> [!DEF] Basis
> A set of linearly independent vectors whose span is the whole space, so every vector in the space can be written as a combination of them in exactly one way; the number of vectors in a basis is the space's dimension.

> [!DEF] Rank
> The number of genuinely independent directions among a matrix's outputs: the dimension of its column space (the set of all possible \( Ax \)), which always equals the number of independent rows as well.
> *Example:* \( \begin{bmatrix} 1 & 2 \\ 2 & 4 \end{bmatrix} \) has rank 1, since every output lies on one line.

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

> [!DEF] Null space
> The set of all input vectors that a matrix sends to the zero vector, \( \{x : Ax = 0\} \): the directions the matrix completely destroys.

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

> [!DEF] Orthonormal vectors
> A set of vectors that each have length 1 and are all mutually perpendicular (every pair has dot product 0); stacked as the columns of a matrix \( Q \), they satisfy \( Q^\top Q = I \).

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

> [!DEF] Least squares
> A method for choosing the parameters of a model so that the sum of the squared differences between its predictions and the observed values is as small as possible; for a linear model it means projecting the target vector onto the column space of the data matrix.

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

> [!DEF] Eigenvector
> A non-zero vector whose direction a square matrix leaves unchanged: multiplying by the matrix only stretches, shrinks or flips it, \( Av = \lambda v \).
> *Example:* \( (1, 1) \) for \( \begin{bmatrix} 2 & 1 \\ 1 & 2 \end{bmatrix} \), which sends it to \( (3, 3) \).

> [!DEF] Eigenvalue
> The number \( \lambda \) by which a matrix scales one of its eigenvectors; negative means the vector is flipped, and 0 means that direction is squashed to nothing.

> [!DEF] Principal component analysis (PCA)
> A technique that finds the perpendicular directions along which a dataset varies most (the principal components, which are the eigenvectors of its covariance matrix) and re-expresses each sample by its coordinates along the top few, compressing the data while keeping as much of its spread as possible.

> [!DEF] Singular value decomposition (SVD)
> A factorisation of any matrix \( X \) into \( U\Sigma V^\top \): two matrices with orthonormal columns and, between them, a diagonal matrix of non-negative "singular values". Geometrically, every linear map is a rotation, then a stretch along the axes, then another rotation.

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

> [!DEF] Covariance matrix
> For data with \( d \) features, the \( d \times d \) symmetric matrix whose diagonal entries are each feature's variance (average squared distance from its mean) and whose off-diagonal entry \( (j, k) \) is the covariance of features \( j \) and \( k \): positive when they tend to rise together, negative when one rises as the other falls.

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

> [!DEF] Low-rank approximation
> Replacing a matrix by a simpler matrix of small rank \( k \) that is as close to it as possible, so it can be stored as a few vectors instead of a full grid; the truncated SVD gives the best one.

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

> [!DEF] Derivative
> For a function of one variable, the rate at which its output changes per unit change of its input at a given point, defined as the limit of (change in output)/(change in input) as the input change shrinks to zero; geometrically, the slope of the curve at that point.
> *Example:* for \( f(x) = x^2 \), \( f'(x) = 2x \), so the slope at \( x = 3 \) is 6.

> [!DEF] Secant line
> A straight line through two points on a curve; its slope is the average rate of change of the function between those two points.

> [!DEF] Tangent line
> The straight line that touches a smooth curve at one point and has the same slope as the curve there; it is what a secant line becomes as its two points move together.

> [!DEF] Linear approximation
> Estimating a function near a point by its tangent line, \( f(x + \Delta) \approx f(x) + f'(x)\Delta \), which is accurate when the step \( \Delta \) is small.
> *Example:* \( 3.01^2 \approx 9 + 6 \times 0.01 = 9.06 \) (exact: 9.0601).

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

> [!DEF] Activation function
> A simple non-linear function applied to each number output by a neural-network layer; without it, a stack of layers would collapse into a single linear transformation.
> *Example:* ReLU, \( \max(0, x) \), turns negative values into 0.

> [!DEF] Sigmoid function
> The S-shaped function \( \sigma(x) = 1/(1 + e^{-x}) \), which squashes any real number into the range 0 to 1, passing through 0.5 at \( x = 0 \); used to turn a score into a probability.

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

> [!DEF] Second derivative
> The derivative of the derivative, written \( f'' \): how fast the slope itself is changing, which measures the curve's bending (curvature). Positive means it curves up like a bowl, negative like a cap.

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
<!-- mins: 11 | tags: calculus, gradient, multivariable -->

> [!TLDR]
> With many parameters you take one derivative per parameter, holding the others fixed: partial derivatives. Stacked into a vector they form the gradient \( \nabla f \), which points in the direction of steepest increase and is perpendicular to the contour lines. Training steps against it. The gradient with respect to a parameter always has that parameter's shape.

> [!DEF] Partial derivative
> For a function of several variables, the derivative with respect to one of them while all the others are held fixed at their current values, written \( \partial f / \partial x \).
> *Example:* for \( f(x, y) = x^2 y + 3y \), \( \partial f / \partial x = 2xy \).

> [!DEF] Gradient
> The vector of all partial derivatives of a scalar function, written \( \nabla f \); it points in the direction in which the function increases fastest, and its length is how steep that increase is.
> *Example:* for \( f(x, y) = x^2 + 4y^2 \), \( \nabla f = (2x, 8y) \).

> [!DEF] Contour line
> A curve on which a function of two variables has the same value everywhere, like a line of equal height on a hiking map; also called a level set. The gradient is always perpendicular to it.

## Why this exists

A real model has many parameters: a linear model has one weight per feature plus a bias; a large language model has billions. The loss is a function of all of them at once. We need the slope with respect to each parameter separately, and a way to package them. That package is the gradient.

## Partial derivative: vary one, freeze the rest

For a function of several variables, the partial derivative with respect to one variable treats all others as constants. For \( f(x, y) = x^2 y + 3y \):

$$
\frac{\partial f}{\partial x} = 2xy \quad (\text{treat } y \text{ as a constant}), \qquad \frac{\partial f}{\partial y} = x^2 + 3 \quad (\text{treat } x \text{ as a constant})
$$

At the point \( (x, y) = (1, 2) \): \( \partial f / \partial x = 2 \cdot 1 \cdot 2 = 4 \) and \( \partial f / \partial y = 1 + 3 = 4 \). So nudging \( x \) up by 0.01 raises \( f \) by about 0.04, and the same for \( y \).

Check numerically: \( f(1, 2) = 2 + 6 = 8 \) and \( f(1.01, 2) = 1.0201 \cdot 2 + 6 = 8.0402 \). The change is 0.0402, about \( 4 \times 0.01 \). Correct.

The symbol \( \partial \) ("partial", or "del") just signals "other variables are held fixed".

## The gradient

The gradient collects all partial derivatives into a vector:

$$
\nabla f(x, y) = \begin{bmatrix} \partial f / \partial x \\ \partial f / \partial y \end{bmatrix}, \qquad \nabla f(1, 2) = \begin{bmatrix} 4 \\ 4 \end{bmatrix}
$$

Two facts make it the core of optimisation:

1. **The gradient points in the direction of steepest ascent.** Moving along \( \nabla f \) increases \( f \) fastest.
2. **Its length is the steepness** in that direction. At a minimum, the gradient is the zero vector.

So moving along \( -\nabla f \) (the negative gradient) decreases \( f \) fastest. That is gradient descent.

> [!MATH] Why the gradient is the steepest direction
> For a small step \( \Delta \), the multivariable linear approximation is \( f(x + \Delta) \approx f(x) + \nabla f(x)^\top \Delta \). Among all steps of fixed length \( \lVert \Delta \rVert = \epsilon \), the change \( \nabla f^\top \Delta = \lVert \nabla f \rVert\, \epsilon \cos\theta \) is largest when \( \theta = 0 \) (step along \( \nabla f \)) and most negative when \( \theta = 180^\circ \) (step along \( -\nabla f \)). Along a contour line \( f \) does not change, so \( \nabla f^\top \Delta = 0 \): the gradient is perpendicular to the contour.

> [!ANALOGY]
> You stand on a hillside in thick fog. You cannot see the valley, but you can feel the ground's tilt under your feet. The gradient is "which way is uphill and how steep". To descend, step in the opposite direction, re-feel the slope, repeat. You only ever use local information, exactly like training, which never sees the whole loss landscape.

## Picture: contour map

A function of two variables can be drawn as a contour map: lines of equal height, like a hiking map. Take the elongated bowl \( f(x, y) = x^2 + 4y^2 \), minimum at the origin, with gradient \( \nabla f = (2x, 8y) \).

```diagram
{"type":"plot","title":"Contours of f(x, y) = x² + 4y² and the gradient","x":[-3.5,3.5],"y":[-2,2],"xlabel":"x","ylabel":"y",
 "series":[{"label":"contours f = 1, 4, 9","kind":"line","style":"dashed","points":[[1,0],[0.92,0.19],[0.71,0.35],[0.38,0.46],[0,0.5],[-0.38,0.46],[-0.71,0.35],[-0.92,0.19],[-1,0],[-0.92,-0.19],[-0.71,-0.35],[-0.38,-0.46],[0,-0.5],[0.38,-0.46],[0.71,-0.35],[0.92,-0.19],[1,0],[0,null],[2,0],[1.85,0.38],[1.41,0.71],[0.77,0.92],[0,1],[-0.77,0.92],[-1.41,0.71],[-1.85,0.38],[-2,0],[-1.85,-0.38],[-1.41,-0.71],[-0.77,-0.92],[0,-1],[0.77,-0.92],[1.41,-0.71],[1.85,-0.38],[2,0],[0,null],[3,0],[2.77,0.57],[2.12,1.06],[1.15,1.39],[0,1.5],[-1.15,1.39],[-2.12,1.06],[-2.77,0.57],[-3,0],[-2.77,-0.57],[-2.12,-1.06],[-1.15,-1.39],[0,-1.5],[1.15,-1.39],[2.12,-1.06],[2.77,-0.57],[3,0]]}],
 "marks":[{"at":[0,0],"label":"minimum"},{"at":[1.41,0.71],"label":"P"}],
 "steps":[
  {"note":"Each dashed ellipse is a level set: f = 1, 4 and 9. P = (1.41, 0.71) lies on the f = 4 contour."},
  {"series":[{"label":"contours f = 1, 4, 9","kind":"line","style":"dashed","points":[[1,0],[0.92,0.19],[0.71,0.35],[0.38,0.46],[0,0.5],[-0.38,0.46],[-0.71,0.35],[-0.92,0.19],[-1,0],[-0.92,-0.19],[-0.71,-0.35],[-0.38,-0.46],[0,-0.5],[0.38,-0.46],[0.71,-0.35],[0.92,-0.19],[1,0],[0,null],[2,0],[1.85,0.38],[1.41,0.71],[0.77,0.92],[0,1],[-0.77,0.92],[-1.41,0.71],[-1.85,0.38],[-2,0],[-1.85,-0.38],[-1.41,-0.71],[-0.77,-0.92],[0,-1],[0.77,-0.92],[1.41,-0.71],[1.85,-0.38],[2,0],[0,null],[3,0],[2.77,0.57],[2.12,1.06],[1.15,1.39],[0,1.5],[-1.15,1.39],[-2.12,1.06],[-2.77,0.57],[-3,0],[-2.77,-0.57],[-2.12,-1.06],[-1.15,-1.39],[0,-1.5],[1.15,-1.39],[2.12,-1.06],[2.77,-0.57],[3,0]]},{"label":"∇f at P (scaled)","kind":"line","points":[[1.41,0.71],[1.83,1.56]]}],
   "marks":[{"at":[0,0],"label":"minimum"},{"at":[1.83,1.56],"label":"∇f = (2.83, 5.66)"}],"note":"∇f(P) = (2x, 8y) = (2.83, 5.66): perpendicular to the contour, pointing uphill, mostly in y where the bowl is steeper."},
  {"series":[{"label":"contours f = 1, 4, 9","kind":"line","style":"dashed","points":[[1,0],[0.92,0.19],[0.71,0.35],[0.38,0.46],[0,0.5],[-0.38,0.46],[-0.71,0.35],[-0.92,0.19],[-1,0],[-0.92,-0.19],[-0.71,-0.35],[-0.38,-0.46],[0,-0.5],[0.38,-0.46],[0.71,-0.35],[0.92,-0.19],[1,0],[0,null],[2,0],[1.85,0.38],[1.41,0.71],[0.77,0.92],[0,1],[-0.77,0.92],[-1.41,0.71],[-1.85,0.38],[-2,0],[-1.85,-0.38],[-1.41,-0.71],[-0.77,-0.92],[0,-1],[0.77,-0.92],[1.41,-0.71],[1.85,-0.38],[2,0],[0,null],[3,0],[2.77,0.57],[2.12,1.06],[1.15,1.39],[0,1.5],[-1.15,1.39],[-2.12,1.06],[-2.77,0.57],[-3,0],[-2.77,-0.57],[-2.12,-1.06],[-1.15,-1.39],[0,-1.5],[1.15,-1.39],[2.12,-1.06],[2.77,-0.57],[3,0]]},{"label":"-∇f (descent direction)","kind":"line","points":[[1.41,0.71],[0.99,-0.14]]},{"label":"straight to the minimum","kind":"line","style":"dashed","points":[[1.41,0.71],[0,0]]}],
   "marks":[{"at":[0,0],"label":"minimum"},{"at":[0.99,-0.14],"label":"-∇f"}],"note":"-∇f is the steepest way down locally, but it does not aim at the minimum: in an elongated bowl it overshoots in y. That is the seed of zig-zagging."}],
 "caption":"The gradient is always perpendicular to the contour through the current point."}
```

> [!KEY]
> The gradient is local: it points straight uphill from where you stand, not towards the minimum. In elongated valleys these two directions differ a lot, which is why feature scaling and optimisers like Adam help.

## Gradient of a real loss: linear regression

Model: \( \hat{y}_i = w x_i + b \). Loss: mean squared error over \( n \) points:

$$
L(w, b) = \frac{1}{n} \sum_{i=1}^{n} \left(\hat{y}_i - y_i\right)^2
$$

Partial derivatives (using the chain rule, explained fully two lessons on):

$$
\frac{\partial L}{\partial w} = \frac{2}{n} \sum_{i=1}^{n} (\hat{y}_i - y_i)\, x_i, \qquad \frac{\partial L}{\partial b} = \frac{2}{n} \sum_{i=1}^{n} (\hat{y}_i - y_i)
$$

Worked example: data \( x = [1, 2] \), \( y = [3, 5] \), current parameters \( w = 1, b = 0 \).

| Quantity | Value |
|---|---|
| \( \hat{y} \) | \( [1, 2] \) |
| \( \hat{y} - y \) | \( [-2, -3] \) |
| \( L \) | \( (4 + 9)/2 = 6.5 \) |
| \( \partial L / \partial w \) | \( \frac{2}{2}\left((-2)(1) + (-3)(2)\right) = -8 \) |
| \( \partial L / \partial b \) | \( \frac{2}{2}(-2 - 3) = -5 \) |
| \( \nabla L \) | \( [-8, -5] \) |

Both partials are negative: increasing \( w \) or \( b \) lowers the loss. The true line is \( y = 2x + 1 \), so indeed both should go up. The weight's partial is larger because it is multiplied by the inputs.

## Shapes: the gradient matches the parameter

The gradient with respect to a parameter has the **same shape as that parameter**. If \( W \) is a \( (784, 128) \) weight matrix, \( \partial L / \partial W \) is also \( (784, 128) \): one slope per weight. In PyTorch, `W.grad.shape == W.shape`. This is a great sanity check when reading code.

The loss is always a single number (a scalar). Gradients are defined for scalar outputs. If you see `.backward()` on a non-scalar tensor raising an error, that is why.

## Jacobian (preview)

When a function outputs a vector (not a scalar), its derivatives form a matrix: the Jacobian, with entry \( J_{ij} = \partial \text{out}_i / \partial \text{in}_j \). Backpropagation chains Jacobians, but libraries never build them fully; they compute products with them efficiently. The matrix-calculus lesson develops this.

## Pitfalls

- The gradient is local. A step that is too large can overshoot and increase the loss.
- Partial derivatives depend on the point: always say "at \( (w, b) = \dots \)".

> [!PITFALL] The gradient points up
> \( \nabla L \) is the direction of steepest *increase*. Training subtracts it: \( \theta \leftarrow \theta - \eta \nabla L \). Writing `w += lr * w.grad` in a hand-rolled loop is gradient *ascent*: the loss climbs every step and quickly becomes `nan`.

> [!TRY]
> Compute the regression gradient analytically, check it numerically, take one step.
>
> ```python
> import numpy as np
>
> x = np.array([1.0, 2.0]); y = np.array([3.0, 5.0])
> w, b = 1.0, 0.0
>
> def loss(w, b):
>     return np.mean((w * x + b - y) ** 2)
>
> y_hat = w * x + b
> grad_w = 2 * np.mean((y_hat - y) * x)     # (2/n) sum (yhat - y) x
> grad_b = 2 * np.mean(y_hat - y)           # (2/n) sum (yhat - y)
> print(loss(w, b), grad_w, grad_b)         # 6.5 -8.0 -5.0
>
> h = 1e-5                                   # numeric check of each partial
> print((loss(w + h, b) - loss(w - h, b)) / (2 * h))   # ~ -8
> print((loss(w, b + h) - loss(w, b - h)) / (2 * h))   # ~ -5
>
> lr = 0.1                                   # one step downhill
> w, b = w - lr * grad_w, b - lr * grad_b
> print(w, b, loss(w, b))                    # 1.8 0.5 -> loss drops from 6.5 to 0.65
>
> # gradient is perpendicular to the contour of f = x^2 + 4y^2 at P
> P = np.array([np.sqrt(2), np.sqrt(2) / 2])            # on the f = 4 contour
> grad = np.array([2 * P[0], 8 * P[1]])
> tangent = np.array([-2 * P[1], P[0] / 2])             # derivative of the contour (2cos t, sin t) at P
> print(round(grad @ tangent, 10))                      # 0.0
> ```

> [!DEEP] Directional derivatives, Hessians, and why the gradient depends on your units
> - **Directional derivative.** The rate of change along a unit vector \( u \) is \( D_u f = \nabla f^\top u \). The gradient is the unique vector that produces every directional derivative this way; that is its real definition.
> - **Partials existing is not enough.** \( f(x, y) = \frac{xy}{x^2 + y^2} \) (with \( f(0,0) = 0 \)) has both partials at the origin yet is not even continuous there. "Differentiable" means a linear approximation \( f(x + \Delta) = f(x) + \nabla f^\top \Delta + o(\lVert\Delta\rVert) \) works in every direction at once. Neural network losses are differentiable almost everywhere, with kinks (ReLU) on a set of measure zero.
> - **Second derivatives form the Hessian** \( H_{ij} = \partial^2 f / \partial x_i \partial x_j \). For smooth functions it is symmetric (Schwarz's theorem). For \( x^2 + 4y^2 \), \( H = \operatorname{diag}(2, 8) \): curvature 4 times larger in \( y \), the numerical signature of the elongated bowl. The optimisation-landscape lesson turns this into the condition number.
> - **The gradient is not invariant to reparameterisation.** Measure \( y \) in units 10 times smaller (\( y = y'/10 \)) and \( \partial f / \partial y' = \frac{1}{10}\partial f/\partial y \): the "steepest" direction rotates. Steepest descent is only steepest with respect to the Euclidean metric on your chosen coordinates. Feature scaling, Adam's per-parameter rescaling, and the natural gradient (which uses the Fisher information as the metric; Amari, 1998) are all ways of picking better coordinates.

> [!REMEMBER]
> - Partial derivative = derivative in one variable with the others frozen; the gradient stacks them.
> - \( \nabla f \) points steepest uphill, is perpendicular to contours, and is zero at a minimum; step along \( -\nabla f \).
> - \( \partial L / \partial W \) has exactly the shape of \( W \); the loss must be a scalar.

### Check yourself
- Compute \( \partial f / \partial y \) for \( f(x, y) = 3xy + y^2 \). :: \( 3x + 2y \).
- What does the gradient vector point towards? :: The direction of steepest increase of the function; its length is the steepness.
- At \( x = [1, 2] \), \( y = [3, 5] \), \( w = 1 \), \( b = 0 \), what is \( \partial L / \partial b \) for MSE? :: \( \frac{2}{2}\left((1-3) + (2-5)\right) = -5 \).
- What shape is the gradient of the loss with respect to a \( (64, 10) \) weight matrix? :: \( (64, 10) \), the same as the parameter.
- Why is the gradient perpendicular to contour lines? :: Along a contour the function does not change, so \( \nabla f^\top \Delta = 0 \) for steps along it.

### Flashcards
- Partial derivative :: Derivative with respect to one variable while all others are held constant.
- Gradient :: Vector of all partial derivatives; points in the direction of steepest ascent.
- Gradient at a minimum :: The zero vector.
- MSE gradient for \( \hat{y} = wx + b \) :: \( \partial L/\partial w = \frac{2}{n}\sum(\hat{y} - y)x \); \( \partial L/\partial b = \frac{2}{n}\sum(\hat{y} - y) \).
- Shape rule for gradients :: \( \partial L / \partial W \) has exactly the shape of \( W \).
- Why the loss must be scalar for `backward()` :: Gradients are defined for a single output number.
- Jacobian :: Matrix of partial derivatives of a vector-valued function, \( J_{ij} = \partial \text{out}_i / \partial \text{in}_j \).
- Directional derivative :: \( D_u f = \nabla f^\top u \) for a unit vector \( u \).

# Matrix calculus: gradients of vectors and matrices, Jacobians
<!-- mins: 14 | tags: calculus, matrix-calculus, jacobian, backprop -->

> [!TLDR]
> When inputs and outputs are vectors, the derivative is a matrix: the Jacobian \( J_{ij} = \partial y_i / \partial x_j \), the best local linear map. Jacobians compose by matrix multiplication (the chain rule), and a handful of identities, such as \( \nabla_x(a^\top x) = a \), \( \nabla_x(x^\top A x) = (A + A^\top)x \) and \( \partial L/\partial W = X^\top G \) for \( Y = XW \), cover almost every gradient in deep learning. Backprop never builds full Jacobians; it multiplies vectors by them.

> [!DEF] Jacobian
> For a function that maps a vector of \( n \) inputs to a vector of \( m \) outputs, the \( m \times n \) matrix of all partial derivatives, with entry \( (i, j) \) equal to \( \partial y_i / \partial x_j \); it is the matrix that best approximates the function near a point.

> [!DEF] Matrix calculus
> The rules and notation for differentiating functions whose inputs or outputs are vectors or matrices, so a whole block of partial derivatives (for example, the gradient of the loss with respect to a weight matrix) can be derived and written at once.

> [!DEF] Upstream gradient
> When gradients are computed backwards through a network one layer at a time, the gradient of the loss with respect to a layer's output, handed down from the layers above; the layer uses it to compute the gradients for its own inputs and parameters.

> [!DEF] Vector-Jacobian product (VJP)
> The product of a row vector with a Jacobian, \( g^\top J \), computed directly from the operation's formula without ever building \( J \); it is exactly what each layer's backward pass computes.
> *Example:* for an elementwise ReLU the VJP is \( g \odot \mathbf{1}[z > 0] \), costing \( n \) multiplications instead of an \( n \times n \) matrix.

## The problem

A layer computes \( Y = XW + b \) with \( X \) of shape \( (n, d) \) and \( W \) of shape \( (d, k) \). The loss is one number. You need \( \partial L / \partial W \): \( d \times k \) partial derivatives. Deriving them one scalar at a time is slow and error-prone.

Matrix calculus is the bookkeeping that lets you derive the whole block at once, in a line, and check it by shape. It is what you need to read papers ("the gradient is \( X^\top(\hat{y} - y) \)") and to write custom backward passes.

## The intuition: the derivative is the best linear map

In one dimension, \( f(x + \Delta) \approx f(x) + f'(x)\Delta \): near a point, \( f \) looks like multiplication by a number.

For \( f: \mathbb{R}^n \to \mathbb{R}^m \), near a point \( f \) looks like multiplication by a **matrix**:

$$
f(x + \Delta) \approx f(x) + J\,\Delta, \qquad J_{ij} = \frac{\partial y_i}{\partial x_j}
$$

Here \( J \) is the Jacobian: \( m \times n \), one row per output, one column per input. Zoom in on any smooth map and it becomes the linear transformation \( J \), the kind of matrix you met in the matrices lesson.

```diagram
{"type":"matrix","title":"Jacobian of f: R³ → R²","rows":["y₁","y₂"],"cols":["x₁","x₂","x₃"],"values":[["∂y₁/∂x₁","∂y₁/∂x₂","∂y₁/∂x₃"],["∂y₂/∂x₁","∂y₂/∂x₂","∂y₂/∂x₃"]],"hl":[[1,0],[1,1],[1,2]],"caption":"Row i is the gradient of output i; column j says how every output responds to input j. Shape: (outputs, inputs)."}
```

> [!ANALOGY]
> A mixing desk with \( n \) input sliders and \( m \) output speakers. The Jacobian is the table "nudge slider \( j \) by a hair, how much does speaker \( i \) change?" Near the current setting, the whole desk behaves like that table.

Two special cases you already know:

- **Scalar output** (\( m = 1 \)), e.g. a loss: \( J \) is a single row; its transpose is the gradient \( \nabla f \), a vector with the shape of \( x \).
- **Elementwise function** \( y_i = \phi(x_i) \) (ReLU, sigmoid): \( y_i \) depends only on \( x_i \), so \( J = \operatorname{diag}(\phi'(x)) \).

> [!KEY] Shape rule
> For a scalar loss \( L \) and a parameter of any shape, \( \partial L / \partial W \) has exactly the shape of \( W \): entry \( (i, j) \) is \( \partial L / \partial W_{ij} \). If your derived gradient has a different shape, it is wrong. Transposes usually fix it, and the shape tells you where they go.

## How it works: the identities you need

All vectors are column vectors; \( a \) and \( A \) are constants.

| Function | Derivative | Comment |
|---|---|---|
| \( y = Ax \) | \( J = A \) | a linear map is its own Jacobian |
| \( f = a^\top x \) | \( \nabla f = a \) | like \( \frac{d}{dx} ax = a \) |
| \( f = x^\top x = \lVert x \rVert^2 \) | \( \nabla f = 2x \) | like \( \frac{d}{dx} x^2 = 2x \) |
| \( f = x^\top A x \) | \( \nabla f = (A + A^\top)x \) | \( 2Ax \) if \( A \) symmetric |
| \( f = \lVert Xw - y \rVert^2 \) | \( \nabla_w f = 2X^\top(Xw - y) \) | least squares |
| \( y = \phi(x) \) elementwise | \( J = \operatorname{diag}(\phi'(x)) \) | backward is \( g \odot \phi'(x) \) |
| \( s = \operatorname{softmax}(z) \) | \( J = \operatorname{diag}(s) - s s^\top \) | see below |
| \( Y = XW \), loss \( L \) | \( \partial L/\partial W = X^\top G \), \( \partial L/\partial X = G W^\top \) | \( G = \partial L/\partial Y \) |

Here \( \odot \) is elementwise multiplication and \( G \) the upstream gradient, with the shape of \( Y \).

> [!MATH] Deriving \( \nabla_x (x^\top A x) = (A + A^\top)x \) with indices
> Write the scalar as a double sum: \( f = \sum_i \sum_j x_i A_{ij} x_j \). Differentiate with respect to one coordinate \( x_k \) (product rule; \( x_k \) appears as \( x_i \) when \( i = k \) and as \( x_j \) when \( j = k \)):
> $$ \frac{\partial f}{\partial x_k} = \sum_j A_{kj} x_j + \sum_i x_i A_{ik} = (Ax)_k + (A^\top x)_k $$
> Stack over \( k \): \( \nabla f = (A + A^\top)x \). With \( A = I \) this gives \( \nabla \lVert x \rVert^2 = 2x \). Recipe: write it with indices, differentiate one entry, recognise the result as a matrix product.

> [!MATH] Deriving the matmul backward rule
> \( Y_{ij} = \sum_k X_{ik} W_{kj} \). The weight \( W_{kj} \) affects every \( Y_{ij} \) in column \( j \), once per example \( i \), with \( \partial Y_{ij} / \partial W_{kj} = X_{ik} \). Chain rule, summing over everything it touches:
> $$ \frac{\partial L}{\partial W_{kj}} = \sum_i \frac{\partial L}{\partial Y_{ij}} X_{ik} = \sum_i (X^\top)_{ki} G_{ij} = (X^\top G)_{kj} $$
> So \( \partial L / \partial W = X^\top G \): shapes \( (d, n)(n, k) = (d, k) \). Similarly \( \partial L / \partial X = G W^\top \). For a bias \( b \) broadcast over the batch, \( \partial L / \partial b = \sum_i G_{i,:} \): sum the upstream gradient over the batch axis.

## Worked example: one batch through a linear layer

Two examples, three features, two outputs. The upstream gradient \( G = \partial L / \partial Y \) came from the layers above:

$$
X = \begin{bmatrix} 1 & 2 & 0 \\ 0 & 1 & 3 \end{bmatrix}, \qquad G = \begin{bmatrix} 1 & -1 \\ 2 & 0 \end{bmatrix}, \qquad \frac{\partial L}{\partial W} = X^\top G = \begin{bmatrix} 1 & -1 \\ 4 & -2 \\ 6 & 0 \end{bmatrix}
$$

```diagram
{"type":"matrix","title":"Backward through Y = XW: dW = Xᵀ dY","items":[{"label":"Xᵀ (3×2)","values":[[1,0],[2,1],[0,3]],"hl":[[1,0],[1,1]]},{"label":"dY (2×2)","values":[[1,-1],[2,0]],"hl":[[0,0],[1,0]]},{"label":"dW (3×2)","values":[[1,-1],[4,-2],[6,0]],"hl":[[1,0]]}],"ops":["×","="],"caption":"dW[1][0] = 2·1 + 1·2 = 4: how weight W[1][0] was used, summed over both examples in the batch."}
```

Read one entry: \( \partial L / \partial W_{10} = 4 \) collects "feature 1 times the error signal on output 0" over both examples: \( 2 \cdot 1 + 1 \cdot 2 \). The bias gradient is the column sum of \( G \): \( (3, -1) \).

## Softmax and the famous \( s - y \)

> [!DEF] Softmax
> A function that turns a vector of arbitrary real scores (logits) into a probability distribution: exponentiate each score and divide by the sum of all the exponentials, so every output is positive, they sum to 1, and larger scores get larger shares.
> *Example:* \( \operatorname{softmax}(2, 1, 0) \approx (0.665, 0.245, 0.090) \).

For \( s = \operatorname{softmax}(z) \), \( s_i = e^{z_i} / \sum_k e^{z_k} \), the Jacobian is

$$
\frac{\partial s_i}{\partial z_j} = s_i(\delta_{ij} - s_j), \qquad J = \operatorname{diag}(s) - s s^\top
$$

where \( \delta_{ij} \) is 1 if \( i = j \) and 0 otherwise.

```diagram
{"type":"matrix","title":"Softmax Jacobian at z = (2, 1, 0)","rows":["s₁","s₂","s₃"],"cols":["z₁","z₂","z₃"],"scale":"heat","digits":3,"values":[[0.223,-0.163,-0.06],[-0.163,0.185,-0.022],[-0.06,-0.022,0.082]],"hl":[[0,0]],"caption":"diag(s) − ssᵀ: positive on the diagonal (raising your own logit raises your probability), negative elsewhere; every row sums to 0."}
```

> [!DEF] One-hot vector
> A vector that is 0 everywhere except for a single 1 at the position of the correct class; it is the usual way to write a classification label as a target probability distribution.
> *Example:* the label "class 0 of 3" is \( (1, 0, 0) \).

Chain it with cross-entropy \( L = -\sum_i y_i \log s_i \) (one-hot \( y \)): \( \partial L/\partial s_i = -y_i / s_i \), so

$$
\frac{\partial L}{\partial z_j} = \sum_i \left(-\frac{y_i}{s_i}\right) s_i(\delta_{ij} - s_j) = -y_j + s_j \sum_i y_i = s_j - y_j
$$

The \( 3 \times 3 \) Jacobian collapses to "probabilities minus target". Frameworks fuse softmax and cross-entropy for exactly this reason (and for the numerical stability discussed in the numerical-stability lesson).

## The chain rule for Jacobians, and why backprop never builds them

For \( h = f \circ g \), Jacobians multiply: \( J_h(x) = J_f(g(x))\, J_g(x) \). A network \( L = \ell(f_3(f_2(f_1(x)))) \) has

$$
\nabla_x L^\top = \underbrace{\nabla \ell^\top}_{1 \times m} J_3 J_2 J_1
$$

Backprop evaluates this **left to right**: a row vector times a matrix, again and again. Each step is a *vector-Jacobian product* (VJP), and each layer implements it directly without forming \( J \). An elementwise ReLU on a vector of size \( 4096 \) has a \( 4096 \times 4096 \) diagonal Jacobian (16.8 million entries); its VJP is just \( g \odot \mathbf{1}[z > 0] \): 4096 multiplications.

> [!PITFALL] Layout conventions disagree
> Some texts write the derivative of a scalar by a column vector as a row (numerator layout), others as a column (denominator layout). Formulas then differ by transposes. Do not memorise a convention; check shapes. In ML code, gradients always have the shape of the parameter.

- Elementwise vs matrix products: \( \operatorname{diag}(v) G \) is just `v[:, None] * G`; writing an explicit diagonal matrix wastes memory and time.
- Forgetting to sum over the batch for broadcast parameters (biases, LayerNorm gains): their gradient sums the per-example contributions.

> [!TRY]
> Check the identities against finite differences, then see a VJP beat a full Jacobian.
>
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
>
> def num_grad(f, X, h=1e-6):
>     G = np.zeros_like(X)                      # same shape as the input: the shape rule
>     for idx in np.ndindex(X.shape):
>         E = np.zeros_like(X); E[idx] = h
>         G[idx] = (f(X + E) - f(X - E)) / (2 * h)
>     return G
>
> A = rng.normal(size=(3, 3)); x = rng.normal(size=3)
> print(np.allclose(num_grad(lambda v: v @ A @ v, x), (A + A.T) @ x))      # True
>
> X = np.array([[1., 2, 0], [0, 1, 3]]); W = rng.normal(size=(3, 2))
> C = np.array([[1., -1], [2, 0]])              # L = sum(C * Y) makes G = dL/dY = C
> L = lambda W_: np.sum(C * (X @ W_))
> print(X.T @ C)                                # [[1 -1] [4 -2] [6 0]]
> print(np.allclose(num_grad(L, W), X.T @ C))   # True
>
> z = np.array([2., 1, 0]); s = np.exp(z) / np.exp(z).sum()
> J = np.diag(s) - np.outer(s, s)
> y = np.array([1., 0, 0])
> print((-(y / s)) @ J, s - y)                  # VJP through softmax = s - y
>
> g = rng.normal(size=4096); pre = rng.normal(size=4096)
> vjp = g * (pre > 0)                           # ReLU backward without the 4096x4096 Jacobian
> print(vjp.shape, 4096 * 4096)
> ```

> [!DEEP] Differentials, the trace trick, Hessians and change of variables
> - **Differentials.** For scalar \( L(W) \), if you can write \( dL = \operatorname{tr}(G^\top dW) = \sum_{ij} G_{ij}\, dW_{ij} \), then \( \partial L/\partial W = G \). Rules: \( d(XW) = X\,dW \) (for fixed \( X \)), \( \operatorname{tr}(AB) = \operatorname{tr}(BA) \). Matmul: \( dL = \operatorname{tr}(G_Y^\top X\, dW) = \operatorname{tr}((X^\top G_Y)^\top dW) \), so the gradient is \( X^\top G_Y \) in one line. *The Matrix Cookbook* (Petersen and Pedersen) tabulates hundreds of these.
> - **Two identities worth knowing:** \( \nabla_A \operatorname{tr}(AB) = B^\top \) and \( \nabla_A \log\lvert\det A\rvert = A^{-\top} \). The second appears in Gaussian likelihoods and normalising flows.
> - **Hessian = Jacobian of the gradient.** \( H = \nabla^2 f \), an \( n \times n \) matrix. For \( x^\top A x \) it is \( A + A^\top \); for least squares \( \lVert Xw - y\rVert^2 \) it is \( 2X^\top X \), whose eigenvalues set the condition number in the optimisation-landscape lesson. Hessian-vector products \( Hv \) cost about two gradient evaluations (Pearlmutter, 1994), so second-order information is usable even when \( H \) has \( 10^{18} \) entries.
> - **Change of variables.** If \( y = g(x) \) is invertible and differentiable and \( x \) has density \( p_X \), then \( p_Y(y) = p_X(x)\,\lvert\det J_g(x)\rvert^{-1} \). The determinant is the factor by which \( g \) stretches volume near \( x \); probability mass is conserved, so density must shrink where volume grows. Normalising flows (Rezende and Mohamed, 2015; RealNVP, Dinh et al., 2017) stack invertible layers with triangular Jacobians so \( \log\lvert\det J\rvert \) is just the sum of the log-diagonal.
> - **Forward-mode JVPs** \( J v \) are the transpose operation of VJPs; `torch.func.jvp` and JAX expose both. Jacobian columns come from JVPs, rows from VJPs.

> [!REMEMBER]
> - Jacobian \( J_{ij} = \partial y_i / \partial x_j \), shape (outputs, inputs); the gradient of a scalar has the shape of the variable.
> - \( \nabla(a^\top x) = a \), \( \nabla(x^\top A x) = (A + A^\top)x \), \( \nabla_w \lVert Xw - y\rVert^2 = 2X^\top(Xw - y) \), \( Y = XW \Rightarrow \partial L/\partial W = X^\top G \).
> - Backprop computes vector-Jacobian products layer by layer; check every derivation by shape.

### Check yourself
- What is the shape of the Jacobian of \( f: \mathbb{R}^5 \to \mathbb{R}^3 \)? :: \( 3 \times 5 \): one row per output, one column per input.
- What is \( \nabla_x (x^\top A x) \) when \( A \) is symmetric? :: \( 2Ax \).
- For \( Y = XW \) with \( X \) of shape \( (32, 100) \) and \( W \) of shape \( (100, 10) \), what is \( \partial L/\partial W \) and its shape? :: \( X^\top G \) with \( G = \partial L/\partial Y \); shape \( (100, 10) \), like \( W \).
- What is the Jacobian of an elementwise ReLU, and how does backprop use it without building it? :: \( \operatorname{diag}(\mathbf{1}[z > 0]) \); the VJP is the elementwise product \( g \odot \mathbf{1}[z > 0] \).
- What is the gradient of softmax followed by cross-entropy with respect to the logits? :: \( s - y \): predicted probabilities minus the one-hot target.

### Flashcards
- Jacobian :: Matrix \( J_{ij} = \partial y_i/\partial x_j \) of a vector function; the best local linear approximation.
- Chain rule for Jacobians :: \( J_{f \circ g}(x) = J_f(g(x))\, J_g(x) \).
- \( \nabla_x (x^\top A x) \) :: \( (A + A^\top)x \).
- Least-squares gradient :: \( \nabla_w \lVert Xw - y\rVert^2 = 2X^\top(Xw - y) \).
- Matmul backward :: \( \partial L/\partial W = X^\top G \), \( \partial L/\partial X = G W^\top \).
- Bias gradient :: Sum of the upstream gradient over the batch axis.
- Softmax Jacobian :: \( \operatorname{diag}(s) - s s^\top \).
- Vector-Jacobian product :: What each layer's backward computes: \( g^\top J \) without forming \( J \).
- Change of variables :: \( p_Y(y) = p_X(x)\,\lvert\det J_g(x)\rvert^{-1} \) for invertible \( y = g(x) \).

# The chain rule and backpropagation
<!-- mins: 14 | tags: calculus, chain-rule, backprop, autograd -->

> [!TLDR]
> Rates along a pipeline multiply: \( \frac{dy}{dx} = \frac{dy}{du}\frac{du}{dx} \). Backpropagation is this chain rule applied to a computation graph from the loss backwards, reusing each intermediate gradient, so one backward pass (costing about one or two forward passes) yields the gradient for every parameter. It is the algorithm that makes deep learning trainable.

> [!DEF] Chain rule
> The calculus rule for differentiating a function of a function: the rate of change through a pipeline is the product of the rates of each stage, \( \frac{dy}{dx} = \frac{dy}{du}\frac{du}{dx} \); when a variable reaches the output by several paths, the contributions of the paths are added.
> *Example:* \( y = (3x + 1)^2 \) has \( dy/dx = 2(3x + 1) \cdot 3 \).

> [!DEF] Computation graph
> A diagram of a calculation as a network of tiny operations (add, multiply, ReLU...) connected by the values flowing between them; each node needs to know only its own local derivative.

> [!DEF] Forward pass
> Running a model's computation from inputs to output (and loss), storing the intermediate values along the way because the gradient computation will need them.

> [!DEF] Backpropagation
> The algorithm that computes the gradient of the loss with respect to every parameter by applying the chain rule to the computation graph from the loss backwards, reusing each intermediate gradient, so one backward pass costs only about as much as one or two forward passes.

## Why this exists

A neural network is a long pipeline of simple functions: multiply, add, activation, multiply, add, ..., loss. To train it you need \( \partial L / \partial w \) for every weight deep inside that pipeline. The chain rule tells you how to get it, and backpropagation is simply the chain rule applied efficiently, from the loss backwards. This lesson is the heart of how deep learning works.

## Intuition: rates multiply

Three gears: gear A turns 3 times for each turn of gear B; gear B turns 2 times for each turn of gear C. How many times does A turn per turn of C? \( 3 \times 2 = 6 \).

Derivatives are rates of change, and rates along a pipeline multiply the same way.

> [!ANALOGY]
> A rumour passed along a line of people, each of whom exaggerates by their own factor. The total exaggeration is the product of the factors. Backprop asks the question in reverse: "if the final story changed by one unit, how much did each person's input matter?" and answers it by walking the line backwards, multiplying as it goes.

## The rule

If \( y = f(g(x)) \), write \( u = g(x) \) so \( y = f(u) \). Then:

$$
\frac{dy}{dx} = \frac{dy}{du} \cdot \frac{du}{dx} = f'(g(x))\, g'(x)
$$

"Derivative of the outer function, evaluated at the inner, times derivative of the inner."

Worked example: \( y = (3x + 1)^2 \) at \( x = 1 \).

| Piece | Formula | Value at \( x = 1 \) |
|---|---|---|
| inner \( u = 3x + 1 \) | \( du/dx = 3 \) | \( u = 4 \) |
| outer \( y = u^2 \) | \( dy/du = 2u \) | \( 8 \) |
| chain | \( dy/dx = 8 \cdot 3 \) | \( 24 \) |

Check: \( x = 1.001 \Rightarrow u = 4.003 \Rightarrow y = 16.024009 \); slope \( \approx 0.024009 / 0.001 \approx 24.01 \).

> [!MATH] Why rates multiply
> Linearise each stage: \( \Delta u \approx g'(x)\,\Delta x \) and \( \Delta y \approx f'(u)\,\Delta u \). Substitute the first into the second: \( \Delta y \approx f'(u)\, g'(x)\, \Delta x \). Divide by \( \Delta x \) and let it go to 0. A composition of local linear maps is the product of their slopes; in many dimensions, the product of their Jacobian matrices.

## Computation graphs

Write any calculation as a graph of tiny operations. Each node knows only its own local derivative. A one-neuron model with squared-error loss:

$$
z = w x + b, \qquad a = \operatorname{ReLU}(z), \qquad L = (a - y)^2
$$

Here \( x \) is the input, \( w \) and \( b \) the weight and bias, \( z \) the pre-activation, \( a \) the activation and \( y \) the target. Take \( x = 2 \), \( w = 3 \), \( b = 1 \), \( y = 5 \) and step through both passes:

```diagram
{"type":"flow","title":"One neuron: forward, then backward","gap":[150,90],"nodes":[{"id":"x","label":"x = 2","kind":"tensor","col":0,"row":0},{"id":"w","label":"w = 3","kind":"tensor","col":1,"row":0},{"id":"mul","label":"×","kind":"op","col":0.5,"row":1},{"id":"b","label":"b = 1","kind":"tensor","col":1.6,"row":1},{"id":"add","label":"+","kind":"op","col":1,"row":2},{"id":"relu","label":"ReLU","col":1,"row":3},{"id":"y","label":"y = 5","kind":"tensor","col":2,"row":3},{"id":"loss","label":"(a − y)²","col":1.5,"row":4}],"edges":[{"from":"x","to":"mul"},{"from":"w","to":"mul"},{"from":"mul","to":"add"},{"from":"b","to":"add"},{"from":"add","to":"relu"},{"from":"relu","to":"loss"},{"from":"y","to":"loss"}],"caption":"Forward flows down and caches values; backward flows up and multiplies local derivatives.",
 "steps":[
  {"nodes":[{"id":"x","label":"x = 2","kind":"tensor","col":0,"row":0},{"id":"w","label":"w = 3","kind":"tensor","col":1,"row":0},{"id":"mul","label":"×","kind":"op","col":0.5,"row":1},{"id":"b","label":"b = 1","kind":"tensor","col":1.6,"row":1},{"id":"add","label":"+","kind":"op","col":1,"row":2},{"id":"relu","label":"ReLU","col":1,"row":3},{"id":"y","label":"y = 5","kind":"tensor","col":2,"row":3},{"id":"loss","label":"(a − y)²","col":1.5,"row":4}],"edges":[{"from":"x","to":"mul"},{"from":"w","to":"mul"},{"from":"mul","to":"add"},{"from":"b","to":"add"},{"from":"add","to":"relu"},{"from":"relu","to":"loss"},{"from":"y","to":"loss"}],"note":"The graph: every node is a tiny operation that knows only its own local derivative."},
  {"nodes":[{"id":"x","label":"x = 2","kind":"tensor","col":0,"row":0},{"id":"w","label":"w = 3","kind":"tensor","col":1,"row":0},{"id":"mul","label":"×","kind":"op","col":0.5,"row":1,"hl":true},{"id":"b","label":"b = 1","kind":"tensor","col":1.6,"row":1},{"id":"add","label":"+","kind":"op","col":1,"row":2},{"id":"relu","label":"ReLU","col":1,"row":3},{"id":"y","label":"y = 5","kind":"tensor","col":2,"row":3},{"id":"loss","label":"(a − y)²","col":1.5,"row":4}],"edges":[{"from":"x","to":"mul"},{"from":"w","to":"mul"},{"from":"mul","to":"add","label":"wx = 6","hl":true},{"from":"b","to":"add"},{"from":"add","to":"relu"},{"from":"relu","to":"loss"},{"from":"y","to":"loss"}],"note":"Forward: the multiply node computes w·x = 6 and caches x and w for later."},
  {"nodes":[{"id":"x","label":"x = 2","kind":"tensor","col":0,"row":0},{"id":"w","label":"w = 3","kind":"tensor","col":1,"row":0},{"id":"mul","label":"×","kind":"op","col":0.5,"row":1},{"id":"b","label":"b = 1","kind":"tensor","col":1.6,"row":1},{"id":"add","label":"+","kind":"op","col":1,"row":2,"hl":true},{"id":"relu","label":"ReLU","col":1,"row":3},{"id":"y","label":"y = 5","kind":"tensor","col":2,"row":3},{"id":"loss","label":"(a − y)²","col":1.5,"row":4}],"edges":[{"from":"x","to":"mul"},{"from":"w","to":"mul"},{"from":"mul","to":"add","label":"wx = 6"},{"from":"b","to":"add"},{"from":"add","to":"relu","label":"z = 7","hl":true},{"from":"relu","to":"loss"},{"from":"y","to":"loss"}],"note":"Forward: z = 6 + 1 = 7."},
  {"nodes":[{"id":"x","label":"x = 2","kind":"tensor","col":0,"row":0},{"id":"w","label":"w = 3","kind":"tensor","col":1,"row":0},{"id":"mul","label":"×","kind":"op","col":0.5,"row":1},{"id":"b","label":"b = 1","kind":"tensor","col":1.6,"row":1},{"id":"add","label":"+","kind":"op","col":1,"row":2},{"id":"relu","label":"ReLU","col":1,"row":3,"hl":true},{"id":"y","label":"y = 5","kind":"tensor","col":2,"row":3},{"id":"loss","label":"(a − y)²","col":1.5,"row":4}],"edges":[{"from":"x","to":"mul"},{"from":"w","to":"mul"},{"from":"mul","to":"add","label":"wx = 6"},{"from":"b","to":"add"},{"from":"add","to":"relu","label":"z = 7"},{"from":"relu","to":"loss","label":"a = 7","hl":true},{"from":"y","to":"loss"}],"note":"Forward: a = ReLU(7) = 7. ReLU remembers that its input was positive."},
  {"nodes":[{"id":"x","label":"x = 2","kind":"tensor","col":0,"row":0},{"id":"w","label":"w = 3","kind":"tensor","col":1,"row":0},{"id":"mul","label":"×","kind":"op","col":0.5,"row":1},{"id":"b","label":"b = 1","kind":"tensor","col":1.6,"row":1},{"id":"add","label":"+","kind":"op","col":1,"row":2},{"id":"relu","label":"ReLU","col":1,"row":3},{"id":"y","label":"y = 5","kind":"tensor","col":2,"row":3},{"id":"loss","label":"(a − y)²","col":1.5,"row":4,"sub":"L = 4","hl":true}],"edges":[{"from":"x","to":"mul"},{"from":"w","to":"mul"},{"from":"mul","to":"add","label":"wx = 6"},{"from":"b","to":"add"},{"from":"add","to":"relu","label":"z = 7"},{"from":"relu","to":"loss","label":"a = 7"},{"from":"y","to":"loss"}],"note":"Forward done: L = (7 − 5)² = 4. All intermediate values are stored."},
  {"nodes":[{"id":"x","label":"x = 2","kind":"tensor","col":0,"row":0},{"id":"w","label":"w = 3","kind":"tensor","col":1,"row":0},{"id":"mul","label":"×","kind":"op","col":0.5,"row":1},{"id":"b","label":"b = 1","kind":"tensor","col":1.6,"row":1},{"id":"add","label":"+","kind":"op","col":1,"row":2},{"id":"relu","label":"ReLU","col":1,"row":3},{"id":"y","label":"y = 5","kind":"tensor","col":2,"row":3},{"id":"loss","label":"(a − y)²","col":1.5,"row":4,"sub":"L = 4, ∂L/∂L = 1","hl":true}],"edges":[{"from":"x","to":"mul"},{"from":"w","to":"mul"},{"from":"mul","to":"add","label":"wx = 6"},{"from":"b","to":"add"},{"from":"add","to":"relu","label":"z = 7"},{"from":"relu","to":"loss","label":"a = 7 (∂L/∂a = 4)","hl":true},{"from":"y","to":"loss"}],"note":"Backward: seed ∂L/∂L = 1. The square node sends back 2(a − y) = 4 along its input edge."},
  {"nodes":[{"id":"x","label":"x = 2","kind":"tensor","col":0,"row":0},{"id":"w","label":"w = 3","kind":"tensor","col":1,"row":0},{"id":"mul","label":"×","kind":"op","col":0.5,"row":1},{"id":"b","label":"b = 1","kind":"tensor","col":1.6,"row":1},{"id":"add","label":"+","kind":"op","col":1,"row":2},{"id":"relu","label":"ReLU","col":1,"row":3,"hl":true},{"id":"y","label":"y = 5","kind":"tensor","col":2,"row":3},{"id":"loss","label":"(a − y)²","col":1.5,"row":4,"sub":"L = 4"}],"edges":[{"from":"x","to":"mul"},{"from":"w","to":"mul"},{"from":"mul","to":"add","label":"wx = 6"},{"from":"b","to":"add"},{"from":"add","to":"relu","label":"z = 7 (∂L/∂z = 4)","hl":true},{"from":"relu","to":"loss","label":"a = 7 (∂L/∂a = 4)"},{"from":"y","to":"loss"}],"note":"ReLU is a gate: its input was positive, so it passes 4 × 1 = 4 through."},
  {"nodes":[{"id":"x","label":"x = 2","kind":"tensor","col":0,"row":0},{"id":"w","label":"w = 3","kind":"tensor","col":1,"row":0},{"id":"mul","label":"×","kind":"op","col":0.5,"row":1},{"id":"b","label":"b = 1","kind":"tensor","col":1.6,"row":1,"sub":"∂L/∂b = 4","hl":true},{"id":"add","label":"+","kind":"op","col":1,"row":2,"hl":true},{"id":"relu","label":"ReLU","col":1,"row":3},{"id":"y","label":"y = 5","kind":"tensor","col":2,"row":3},{"id":"loss","label":"(a − y)²","col":1.5,"row":4,"sub":"L = 4"}],"edges":[{"from":"x","to":"mul"},{"from":"w","to":"mul"},{"from":"mul","to":"add","label":"wx = 6 (∂ = 4)","hl":true},{"from":"b","to":"add","hl":true},{"from":"add","to":"relu","label":"z = 7 (∂L/∂z = 4)"},{"from":"relu","to":"loss","label":"a = 7 (∂L/∂a = 4)"},{"from":"y","to":"loss"}],"note":"The add node copies the upstream 4 to both inputs: ∂L/∂b = 4, and 4 flows on to the multiply node."},
  {"nodes":[{"id":"x","label":"x = 2","kind":"tensor","col":0,"row":0,"sub":"∂L/∂x = 4·w = 12","hl":true},{"id":"w","label":"w = 3","kind":"tensor","col":1,"row":0,"sub":"∂L/∂w = 4·x = 8","hl":true},{"id":"mul","label":"×","kind":"op","col":0.5,"row":1,"hl":true},{"id":"b","label":"b = 1","kind":"tensor","col":1.6,"row":1,"sub":"∂L/∂b = 4"},{"id":"add","label":"+","kind":"op","col":1,"row":2},{"id":"relu","label":"ReLU","col":1,"row":3},{"id":"y","label":"y = 5","kind":"tensor","col":2,"row":3},{"id":"loss","label":"(a − y)²","col":1.5,"row":4,"sub":"L = 4"}],"edges":[{"from":"x","to":"mul","hl":true},{"from":"w","to":"mul","hl":true},{"from":"mul","to":"add","label":"wx = 6 (∂ = 4)"},{"from":"b","to":"add"},{"from":"add","to":"relu","label":"z = 7 (∂L/∂z = 4)"},{"from":"relu","to":"loss","label":"a = 7 (∂L/∂a = 4)"},{"from":"y","to":"loss"}],"note":"The multiply node swaps its cached inputs: ∂L/∂w = 4·2 = 8, ∂L/∂x = 4·3 = 12. One backward pass, every gradient."}]}
```

## Forward pass with numbers

$$
z = 3 \cdot 2 + 1 = 7, \qquad a = \operatorname{ReLU}(7) = 7, \qquad L = (7 - 5)^2 = 4
$$

The forward pass computes values from inputs to loss and **stores them**, because the backward pass needs them.

## Backward pass with numbers

Start at the end with \( \partial L / \partial L = 1 \) and walk backwards, multiplying by each local derivative:

| Gradient | Local rule | Value |
|---|---|---|
| \( \partial L/\partial a \) | \( 2(a - y) \) | \( 2(7 - 5) = 4 \) |
| \( \partial L/\partial z \) | \( \cdot\, \partial a/\partial z = 1 \) (since \( z > 0 \)) | \( 4 \) |
| \( \partial L/\partial w \) | \( \cdot\, \partial z/\partial w = x = 2 \) | \( 8 \) |
| \( \partial L/\partial b \) | \( \cdot\, \partial z/\partial b = 1 \) | \( 4 \) |
| \( \partial L/\partial x \) | \( \cdot\, \partial z/\partial x = w = 3 \) | \( 12 \) |

Verify \( \partial L / \partial w \) numerically: set \( w = 3.001 \). Then \( z = 7.002 \), \( a = 7.002 \), \( L = 2.002^2 = 4.008004 \). The change \( 0.008004 / 0.001 \approx 8.004 \) matches 8.

> [!KEY] Reuse is the whole trick
> \( \partial L / \partial z = 4 \) was computed once and then used for \( w \), \( b \) and \( x \). In a deep network each layer's "upstream gradient" is computed once and handed down. That reuse is why backprop is efficient.

## Local rules for common nodes

| Node | Forward | Backward: multiply the upstream gradient \( g \) by |
|---|---|---|
| add \( z = p + q \) | \( p + q \) | 1 to each input: add copies \( g \) unchanged |
| multiply \( z = pq \) | \( pq \) | to \( p \): \( q \); to \( q \): \( p \) (swap the inputs) |
| ReLU | \( \max(0, z) \) | 1 if \( z > 0 \) else 0: a gate |
| sigmoid | \( \sigma(z) \) | \( \sigma(z)(1 - \sigma(z)) \) |
| square \( (a - y)^2 \) | | \( 2(a - y) \) |
| matmul \( Y = XW \) | | to \( W \): \( X^\top G \); to \( X \): \( G W^\top \) |

The matmul row is the matrix version of "multiply swaps inputs", with transposes to make shapes fit. Check shapes: \( X \) is \( (n, d) \), the upstream \( G = \partial L/\partial Y \) is \( (n, k) \), so \( X^\top G \) is \( (d, k) \), matching \( W \). The matrix-calculus lesson derives it.

## When a value is used twice: add the paths

If a variable reaches the output through several paths, its gradient is the **sum** of the contributions from each path (the multivariable chain rule):

$$
\frac{df}{dx} = \sum_{\text{paths } k} \frac{\partial f}{\partial u_k} \frac{du_k}{dx}
$$

```diagram
{"type":"flow","title":"x is used twice: gradients add","gap":[150,80],"nodes":[{"id":"x","label":"x = 1","kind":"tensor","col":0.5,"row":0},{"id":"a","label":"a = x + 1","sub":"= 2","col":0,"row":1},{"id":"b","label":"b = 2x","sub":"= 2","col":1,"row":1},{"id":"m","label":"×","kind":"op","col":0.5,"row":2},{"id":"f","label":"f = a·b = 4","kind":"tensor","col":0.5,"row":3,"hl":true}],"edges":[{"from":"x","to":"a","label":"da/dx = 1"},{"from":"x","to":"b","label":"db/dx = 2"},{"from":"a","to":"m","label":"∂f/∂a = b = 2"},{"from":"b","to":"m","label":"∂f/∂b = a = 2"},{"from":"m","to":"f"}],"caption":"Path via a contributes 2·1 = 2, path via b contributes 2·2 = 4: df/dx = 2 + 4 = 6."}
```

Example: \( a = x + 1 \), \( b = 2x \), \( f = ab \), at \( x = 1 \) (so \( a = 2 \), \( b = 2 \), \( f = 4 \)). Via \( a \): \( b \cdot 1 = 2 \). Via \( b \): \( a \cdot 2 = 4 \). Total \( df/dx = 6 \). Check: \( f = (x + 1)(2x) = 2x^2 + 2x \), \( f' = 4x + 2 = 6 \) at \( x = 1 \).

This is why PyTorch *accumulates* into `.grad`: contributions from different paths (and, if you forget `zero_grad`, from different steps) are added.

## Why backprop is efficient

> [!DEF] Automatic differentiation (autodiff)
> A technique in which software computes exact derivatives of a program by recording the elementary operations it executes and applying the chain rule to them; reverse-mode autodiff, which works backwards from the output, is backpropagation. PyTorch's version is called autograd.

Computing each of a million partial derivatives separately by nudging would need a million forward passes. Backprop gets **all** of them in one backward pass that costs about as much as one or two forward passes. This algorithm (reverse-mode automatic differentiation) is what makes training billion-parameter models feasible.

## Vanishing and exploding gradients

> [!DEF] Vanishing gradient
> A training problem in deep networks where the gradients reaching the early layers become tiny, because they are products of many local derivatives smaller than 1, so those layers learn extremely slowly or not at all.

> [!DEF] Exploding gradient
> The opposite of a vanishing gradient: the product of many local derivatives larger than 1 makes gradients grow exponentially with depth, causing huge, unstable parameter updates and often `nan` losses.

In a deep network the gradient for an early layer is a product of many local derivatives. If each factor is small (the sigmoid's derivative is at most 0.25), the product shrinks exponentially: \( 0.25^{10} \approx 9.5 \times 10^{-7} \). Early layers barely learn: **vanishing gradients**. If factors are larger than 1, the product blows up: **exploding gradients**.

```diagram
{"type":"bars","title":"Best-case gradient factor through sigmoid layers","log":true,"items":[{"label":"1 layer","value":0.25},{"label":"5 layers","value":0.00097656,"note":"≈ 1e-3"},{"label":"10 layers","value":9.54e-07,"note":"≈ 1e-6"},{"label":"20 layers","value":9.09e-13,"note":"≈ 1e-12","hl":true}],"caption":"Each sigmoid multiplies the gradient by at most 0.25, so the signal reaching early layers shrinks exponentially with depth."}
```

Fixes you will meet later: ReLU activations, careful initialisation, normalisation layers, residual connections, gradient clipping.

## Autograd: the chain rule, automated

PyTorch records every operation on tensors with `requires_grad=True` into a graph during the forward pass. `loss.backward()` walks that graph in reverse applying the local rules above, and stores results in `.grad`. You never write derivatives by hand; but knowing the mechanism lets you debug `None` gradients, detached tensors and exploding values.

## In code

The same one-neuron example with PyTorch autograd (preinstalled on Colab):

```python
import torch
xt = torch.tensor(2.0, requires_grad=True)
wt = torch.tensor(3.0, requires_grad=True)
bt = torch.tensor(1.0, requires_grad=True)
Lt = (torch.relu(wt * xt + bt) - 5.0) ** 2   # forward builds the graph
Lt.backward()                                 # reverse pass fills .grad
print(Lt.item(), wt.grad.item(), bt.grad.item(), xt.grad.item())  # 4.0 8.0 4.0 12.0
```

## Pitfalls

- Forgetting the inner derivative: \( \frac{d}{dx}(3x + 1)^2 \) is not \( 2(3x + 1) \); it is \( 6(3x + 1) \).
- Forgetting to sum over multiple paths.

> [!PITFALL] Backprop is not a learning algorithm
> Backprop only computes gradients. The optimiser (gradient descent, Adam) does the learning by using them. "Training with backprop" really means "training with gradient descent, where the gradients come from backprop".

> [!TRY]
> Manual backprop for the one neuron, then a numeric check of every gradient.
>
> ```python
> import numpy as np
>
> x, w, b, y = 2.0, 3.0, 1.0, 5.0
> z = w * x + b                  # forward, caching z and a
> a = max(0.0, z)
> L = (a - y) ** 2
> dL_da = 2 * (a - y)            # backward, local rule by local rule
> dL_dz = dL_da * (1.0 if z > 0 else 0.0)
> dL_dw, dL_db, dL_dx = dL_dz * x, dL_dz * 1.0, dL_dz * w
> print(L, dL_dw, dL_db, dL_dx)  # 4.0 8.0 4.0 12.0
>
> def loss(x, w, b):
>     return (max(0.0, w * x + b) - y) ** 2
> h = 1e-6
> print((loss(x, w + h, b) - loss(x, w - h, b)) / (2 * h))   # ~8
> print((loss(x + h, w, b) - loss(x - h, w, b)) / (2 * h))   # ~12
>
> # vanishing gradients: product of sigmoid slopes at random pre-activations
> rng = np.random.default_rng(0)
> sig = lambda t: 1 / (1 + np.exp(-t))
> zs = rng.normal(size=20)
> slopes = sig(zs) * (1 - sig(zs))
> print(np.cumprod(slopes)[[0, 4, 9, 19]])   # shrinks by > 4x per layer
> ```

> [!DEEP] Forward vs reverse mode, memory, and a little history
> - **Two orders of multiplying Jacobians.** For \( f = f_3 \circ f_2 \circ f_1 \) the Jacobian is \( J = J_3 J_2 J_1 \). *Forward mode* multiplies right to left, pushing a tangent vector \( J v \) along with the forward pass: one pass per input direction. *Reverse mode* multiplies left to right, pulling a cotangent \( u^\top J \) backwards: one pass per output. A loss has one output and millions of inputs, so reverse mode wins by a factor of millions.
> - **Cost.** Reverse mode costs a small constant times the forward pass (the "cheap gradient principle"; Baur and Strassen 1983, Griewank). The price is **memory**: every intermediate value needed by a local rule must be stored until the backward pass reaches it. Activation memory, not parameters, usually limits batch size.
> - **Gradient checkpointing** (Chen et al., 2016) stores only some activations and recomputes the rest during backward, trading about one extra forward pass for \( O(\sqrt{n}) \) memory in an \( n \)-layer net.
> - **Exploding gradients in recurrences.** Backprop through time multiplies the same Jacobian \( W^\top \operatorname{diag}(\sigma') \) many times; its largest singular value decides vanishing (\( < 1 \)) or exploding (\( > 1 \)) (Bengio et al., 1994; Pascanu et al., 2013). LSTMs and residual connections add an identity path so the product contains a \( 1 + \dots \) term.
> - **History.** Reverse-mode differentiation appears in Linnainmaa's 1970 thesis; Werbos applied it to neural networks (1974/1982); Rumelhart, Hinton and Williams (1986) made it famous as "backpropagation".

> [!INTERVIEW]
> "Explain backpropagation" is a top-five ML interview question. A strong answer: the forward pass computes and caches intermediate values; the backward pass applies the chain rule from the loss to each parameter, reusing upstream gradients so all gradients cost about one extra pass; the optimiser then uses them. Follow-up: vanishing gradients and fixes.

> [!REMEMBER]
> - Chain rule: local derivatives multiply along a path and add across paths.
> - Backprop = reverse-mode autodiff: cache values forward, multiply local Jacobians backward, reuse upstream gradients.
> - Add copies the gradient, multiply swaps inputs, ReLU gates, matmul gives \( X^\top G \) and \( G W^\top \).

### Check yourself
- Differentiate \( y = (2x - 1)^3 \). :: \( 3(2x - 1)^2 \cdot 2 = 6(2x - 1)^2 \).
- With \( z = wx + b \), \( x = 2 \), upstream gradient \( \partial L/\partial z = 4 \), what is \( \partial L/\partial w \)? :: \( 4 \cdot x = 8 \).
- What does an addition node do to the gradient in the backward pass? :: Passes the upstream gradient unchanged to each input.
- How do you combine gradients when a variable is used on two paths? :: Add the contributions from each path.
- Why do gradients vanish in deep sigmoid networks? :: The gradient is a product of many local derivatives each at most 0.25, so it shrinks exponentially.

### Flashcards
- Chain rule :: \( \frac{d}{dx} f(g(x)) = f'(g(x))\, g'(x) \): rates along a pipeline multiply.
- Backpropagation :: Reverse-mode chain rule over the computation graph, reusing upstream gradients to get all parameter gradients in one pass.
- Why the forward pass caches values :: Local derivatives (e.g. \( x \) for \( wx \)) need the forward values.
- Multiply node backward :: Each input gets the upstream gradient times the other input.
- ReLU backward :: Passes the gradient where the input was positive, blocks it (0) otherwise.
- Matmul backward for \( Y = XW \) :: \( \partial L/\partial W = X^\top G \), \( \partial L/\partial X = G W^\top \), with \( G = \partial L/\partial Y \).
- Multiple paths rule :: Total gradient is the sum over paths; PyTorch accumulates into `.grad`.
- Backprop vs optimiser :: Backprop computes gradients; the optimiser uses them to update parameters.
- Reverse vs forward mode :: Reverse costs one pass per output (ideal for a scalar loss); forward costs one pass per input.

# Gradient descent by hand
<!-- mins: 13 | tags: optimization, gradient-descent, learning-rate -->

> [!TLDR]
> Gradient descent trains almost every model: repeatedly step against the gradient, \( \theta \leftarrow \theta - \eta \nabla L(\theta) \). The learning rate \( \eta \) decides everything: too small crawls, too large oscillates or diverges to `nan`. In practice the gradient comes from a random mini-batch (SGD), and momentum or Adam smooth the path.

> [!DEF] Gradient descent
> An iterative method for minimising a function: compute the gradient of the loss at the current parameters and take a small step in the opposite direction, repeating until the loss stops falling.
> *Example:* to minimise \( f(w) = w^2 \) from \( w = 4 \) with step 0.1, the next \( w \) is \( 4 - 0.1 \cdot 8 = 3.2 \).

> [!DEF] Learning rate
> The positive number \( \eta \) that multiplies the gradient in each gradient-descent step, setting how far the parameters move; too small makes training crawl, too large makes it oscillate or blow up.

> [!DEF] Mini-batch
> A small random subset of the training examples (typically 32 to 1024) used to estimate the gradient for one update step, instead of using the whole dataset.

> [!DEF] Stochastic gradient descent (SGD)
> Gradient descent in which each step uses a gradient computed from one randomly chosen example or, in common usage, one random mini-batch; the estimate is noisy but correct on average, and far cheaper than a full-dataset gradient.

## Why this exists

You now have the gradient: the direction of steepest increase of the loss. Gradient descent is the simple algorithm that uses it to train almost every ML model: repeatedly take a small step in the opposite direction. Understanding its behaviour (learning rate, convergence, failure modes) explains most "my model won't train" problems.

## The update rule

$$
\theta_{\text{new}} = \theta_{\text{old}} - \eta\, \nabla L(\theta_{\text{old}})
$$

Here \( \theta \) are the parameters, \( \eta \) ("eta") is the learning rate (step size), and \( \nabla L \) is the gradient of the loss. In words: compute the slope, step downhill by an amount proportional to the slope, repeat.

> [!ANALOGY]
> Walking down a foggy hill with a rule: "look at the tilt under your feet, take a stride proportional to it, look again". Strides are long on steep ground and short near the bottom, without you deciding to slow down. The learning rate is your leg length: too short and night falls before you arrive, too long and you leap across the valley onto the opposite slope.

## Worked example by hand

Minimise \( f(w) = (w - 3)^2 \). The answer is \( w = 3 \). Derivative: \( f'(w) = 2(w - 3) \). Start at \( w = 0 \), learning rate \( \eta = 0.1 \).

| Step | \( w \) | \( f'(w) = 2(w - 3) \) | Update \( w - 0.1 f'(w) \) | Distance to 3 |
|---|---|---|---|---|
| 0 | 0.000 | −6.000 | \( 0 + 0.600 = 0.600 \) | 3.000 |
| 1 | 0.600 | −4.800 | \( 0.6 + 0.480 = 1.080 \) | 2.400 |
| 2 | 1.080 | −3.840 | \( 1.08 + 0.384 = 1.464 \) | 1.920 |
| 3 | 1.464 | −3.072 | \( 1.464 + 0.307 = 1.771 \) | 1.536 |

Each step multiplies the distance to the minimum by \( 0.8 \). In general for this function the factor is \( (1 - 2\eta) \). After 30 steps the distance is \( 3 \cdot 0.8^{30} \approx 0.0037 \).

```diagram
{"type":"plot","title":"Gradient descent on (w − 3)², η = 0.1","x":[-0.5,6.5],"y":[-1,10],"xlabel":"w","ylabel":"f(w)","series":[{"label":"f(w) = (w − 3)²","fn":"(x - 3)^2"},{"label":"tangent: slope -6","fn":"9 + -6*(x - 0)","style":"dashed"},{"label":"iterates","points":[[0,9]]}],"marks":[{"at":[0,9],"label":"w0 = 0"}],"caption":"Each step goes against the tangent slope, by η times the slope.",
 "steps":[
  {"series":[{"label":"f(w) = (w − 3)²","fn":"(x - 3)^2"},{"label":"tangent: slope -6","fn":"9 + -6*(x - 0)","style":"dashed"},{"label":"iterates","points":[[0,9]]}],"marks":[{"at":[0,9],"label":"w0 = 0"}],"note":"Step 0: slope f'(0) = -6, so w moves right to 0.6."},
  {"series":[{"label":"f(w) = (w − 3)²","fn":"(x - 3)^2"},{"label":"tangent: slope -4.8","fn":"5.76 + -4.8*(x - 0.6)","style":"dashed"},{"label":"iterates","points":[[0,9],[0.6,5.76]]}],"marks":[{"at":[0.6,5.76],"label":"w1 = 0.6"}],"note":"Step 1: slope f'(0.6) = -4.8, so w moves right to 1.08."},
  {"series":[{"label":"f(w) = (w − 3)²","fn":"(x - 3)^2"},{"label":"tangent: slope -3.84","fn":"3.6864 + -3.84*(x - 1.08)","style":"dashed"},{"label":"iterates","points":[[0,9],[0.6,5.76],[1.08,3.686]]}],"marks":[{"at":[1.08,3.686],"label":"w2 = 1.08"}],"note":"Step 2: slope f'(1.08) = -3.84, so w moves right to 1.464."},
  {"series":[{"label":"f(w) = (w − 3)²","fn":"(x - 3)^2"},{"label":"tangent: slope -3.07","fn":"2.3593 + -3.072*(x - 1.464)","style":"dashed"},{"label":"iterates","points":[[0,9],[0.6,5.76],[1.08,3.686],[1.464,2.359]]}],"marks":[{"at":[1.464,2.359],"label":"w3 = 1.464"}],"note":"Step 3: slope f'(1.464) = -3.072, so w moves right to 1.771."},
  {"series":[{"label":"f(w) = (w − 3)²","fn":"(x - 3)^2"},{"label":"tangent: slope -2.46","fn":"1.5099 + -2.4576*(x - 1.7712)","style":"dashed"},{"label":"iterates","points":[[0,9],[0.6,5.76],[1.08,3.686],[1.464,2.359],[1.771,1.51]]}],"marks":[{"at":[1.771,1.51],"label":"w4 = 1.771"}],"note":"Step 4: slope f'(1.771) = -2.458, so w moves right to 2.017."},
  {"series":[{"label":"f(w) = (w − 3)²","fn":"(x - 3)^2"},{"label":"iterates","points":[[0,9],[0.6,5.76],[1.08,3.686],[1.464,2.359],[1.771,1.51],[2.017,0.966],[2.214,0.618],[2.371,0.396],[2.497,0.253],[2.597,0.162],[2.678,0.104],[2.742,0.066],[2.794,0.043],[2.835,0.027],[2.868,0.017],[2.894,0.011],[2.916,0.007],[2.932,0.005],[2.946,0.003],[2.957,0.002],[2.965,0.001],[2.972,0.001],[2.978,0],[2.982,0],[2.986,0],[2.989,0],[2.991,0],[2.993,0],[2.994,0],[2.995,0],[2.996,0]]}],"marks":[{"at":[3,0],"label":"minimum w = 3"}],"note":"After 30 steps w ≈ 2.996: the slope shrinks near the bottom, so the steps shrink on their own."}]}
```

Notice the steps get smaller automatically, because the slope shrinks near the minimum.

> [!MATH] Where the factor \( 1 - 2\eta \) comes from
> Let \( e = w - 3 \) be the error. The update is \( w' = w - \eta \cdot 2(w - 3) \), so \( e' = e - 2\eta e = (1 - 2\eta)\, e \). After \( t \) steps \( e_t = (1 - 2\eta)^t e_0 \). This converges if and only if \( \lvert 1 - 2\eta \rvert < 1 \), i.e. \( 0 < \eta < 1 \). For a general 1-D quadratic with curvature \( f'' = \lambda \), the factor is \( 1 - \eta\lambda \) and the stability limit is \( \eta < 2/\lambda \): **sharper bowls need smaller steps**.

## The learning rate decides everything

Same function, different \( \eta \):

| \( \eta \) | Factor \( 1 - 2\eta \) | Behaviour |
|---|---|---|
| 0.01 | 0.98 | crawls: about 100 steps to get within 0.4 of the answer |
| 0.1 | 0.8 | smooth, steady convergence |
| 0.5 | 0 | lands exactly on 3 in one step (lucky: perfect for this bowl) |
| 1.0 | −1 | bounces forever: 0, 6, 0, 6, ... |
| 1.1 | −1.2 | diverges: distance 3, 3.6, 4.32, ... (loss explodes) |

```diagram
{"type":"plot","title":"Same bowl, six learning rates","x":[-3,9],"y":[-1,30],"xlabel":"w","ylabel":"f(w)","series":[{"label":"f(w)","fn":"(x - 3)^2"},{"label":"path, η = 0.01","kind":"line","points":[[0,9],[0.06,8.644],[0.119,8.301],[0.176,7.973],[0.233,7.657],[0.288,7.354],[0.342,7.062],[0.396,6.783],[0.448,6.514],[0.499,6.256],[0.549,6.008]]},{"label":"","kind":"scatter","points":[[0,9],[0.06,8.644],[0.119,8.301],[0.176,7.973],[0.233,7.657],[0.288,7.354],[0.342,7.062],[0.396,6.783],[0.448,6.514],[0.499,6.256],[0.549,6.008]]}],"caption":"Stability on this bowl needs |1 − 2η| < 1, i.e. 0 < η < 1.",
 "steps":[
  {"series":[{"label":"f(w)","fn":"(x - 3)^2"},{"label":"path, η = 0.01","kind":"line","points":[[0,9],[0.06,8.644],[0.119,8.301],[0.176,7.973],[0.233,7.657],[0.288,7.354],[0.342,7.062],[0.396,6.783],[0.448,6.514],[0.499,6.256],[0.549,6.008]]},{"label":"","kind":"scatter","points":[[0,9],[0.06,8.644],[0.119,8.301],[0.176,7.973],[0.233,7.657],[0.288,7.354],[0.342,7.062],[0.396,6.783],[0.448,6.514],[0.499,6.256],[0.549,6.008]]}],"note":"η = 0.01: factor 0.98 per step, a crawl (still 2.5 away after 10 steps)."},
  {"series":[{"label":"f(w)","fn":"(x - 3)^2"},{"label":"path, η = 0.1","kind":"line","points":[[0,9],[0.6,5.76],[1.08,3.686],[1.464,2.359],[1.771,1.51],[2.017,0.966],[2.214,0.618],[2.371,0.396],[2.497,0.253],[2.597,0.162],[2.678,0.104]]},{"label":"","kind":"scatter","points":[[0,9],[0.6,5.76],[1.08,3.686],[1.464,2.359],[1.771,1.51],[2.017,0.966],[2.214,0.618],[2.371,0.396],[2.497,0.253],[2.597,0.162],[2.678,0.104]]}],"note":"η = 0.1: factor 0.8, smooth and steady."},
  {"series":[{"label":"f(w)","fn":"(x - 3)^2"},{"label":"path, η = 0.5","kind":"line","points":[[0,9],[3,0],[3,0],[3,0],[3,0],[3,0],[3,0],[3,0],[3,0],[3,0],[3,0]]},{"label":"","kind":"scatter","points":[[0,9],[3,0],[3,0],[3,0],[3,0],[3,0],[3,0],[3,0],[3,0],[3,0],[3,0]]}],"note":"η = 0.5: factor 0, lands exactly on 3 in one step (perfect for this bowl only)."},
  {"series":[{"label":"f(w)","fn":"(x - 3)^2"},{"label":"path, η = 0.9","kind":"line","points":[[0,9],[5.4,5.76],[1.08,3.686],[4.536,2.359],[1.771,1.51],[3.983,0.966],[2.214,0.618],[3.629,0.396],[2.497,0.253],[3.403,0.162],[2.678,0.104]]},{"label":"","kind":"scatter","points":[[0,9],[5.4,5.76],[1.08,3.686],[4.536,2.359],[1.771,1.51],[3.983,0.966],[2.214,0.618],[3.629,0.396],[2.497,0.253],[3.403,0.162],[2.678,0.104]]}],"note":"η = 0.9: factor −0.8, overshoots every step but still converges, zig-zagging."},
  {"series":[{"label":"f(w)","fn":"(x - 3)^2"},{"label":"path, η = 1.0","kind":"line","points":[[0,9],[6,9],[0,9],[6,9],[0,9],[6,9],[0,9],[6,9],[0,9],[6,9],[0,9]]},{"label":"","kind":"scatter","points":[[0,9],[6,9],[0,9],[6,9],[0,9],[6,9],[0,9],[6,9],[0,9],[6,9],[0,9]]}],"note":"η = 1.0: factor −1, bounces between 0 and 6 forever."},
  {"series":[{"label":"f(w)","fn":"(x - 3)^2"},{"label":"path, η = 1.1","kind":"line","points":[[0,9],[6.6,12.96],[-1.32,18.662],[8.184,26.874],[-3.221,38.698],[10.465,55.726],[-5.958,80.245],[13.75,115.553],[-9.899,166.396],[18.479,239.61],[-15.575,345.038]]},{"label":"","kind":"scatter","points":[[0,9],[6.6,12.96],[-1.32,18.662],[8.184,26.874]]}],"note":"η = 1.1: factor −1.2, every bounce is bigger: divergence, then nan."}]}
```

```diagram
{"type":"plot","title":"Distance to the minimum, |w_t − 3| = 3|1 − 2η|ᵗ","x":[0,30],"y":[0,4],"xlabel":"step t","ylabel":"distance","series":[{"label":"η = 0.01 (too small)","fn":"3*0.98^x"},{"label":"η = 0.1","fn":"3*0.8^x"},{"label":"η = 0.4 (fast)","fn":"3*0.2^x"},{"label":"η = 1.05 (diverges)","fn":"3*1.1^x","style":"dashed"}],"caption":"Geometric convergence when |1 − 2η| < 1; the base of the exponent is everything."}
```

> [!DEF] Hyperparameter
> A setting chosen by you before or during training, rather than learned from the data by gradient descent, that controls how the model is built or trained.
> *Example:* the learning rate, the batch size or the number of layers.

> [!KEY]
> Symptoms in practice: loss decreasing extremely slowly means \( \eta \) may be too small; loss becoming `nan` or jumping up means \( \eta \) is too large. The learning rate is the first hyperparameter to tune, usually on a log scale (\( 10^{-4}, 3 \times 10^{-4}, 10^{-3}, \dots \)).

## Batch, stochastic and mini-batch

The loss is an average over training examples, \( L(\theta) = \frac{1}{n}\sum_{i=1}^{n} \ell_i(\theta) \). Computing its exact gradient requires the whole dataset.

- **Batch gradient descent**: gradient over all \( n \) examples per step. Accurate but slow per step.
- **Stochastic gradient descent (SGD)**: gradient from one random example per step. Noisy but cheap.
- **Mini-batch SGD**: gradient from a random batch \( B \) of, say, 32 to 1024 examples. The standard: noise is moderate, and batches use GPU parallelism well.

$$
g_B = \frac{1}{\lvert B \rvert} \sum_{i \in B} \nabla \ell_i(\theta), \qquad \mathbb{E}[g_B] = \nabla L(\theta)
$$

> [!DEF] Epoch
> One complete pass of the training loop over the entire training dataset; with \( n \) examples and batch size \( B \), it contains about \( n/B \) update steps.

An **epoch** is one full pass through the training data. With 10,000 examples and batch size 100, one epoch is 100 update steps.

The mini-batch gradient is an unbiased but noisy estimate of the full gradient; its variance shrinks like \( 1/\lvert B \rvert \). The noise is not purely bad: it helps escape shallow bad regions.

## Convergence and stopping

When do you stop? Common criteria: a fixed number of epochs; the validation loss has not improved for several epochs (early stopping); the gradient norm is below a tolerance.

For a convex loss (a single bowl, like linear regression's MSE), gradient descent with a suitable \( \eta \) reaches the global minimum. Neural network losses are not convex.

## Local minima, saddle points, plateaus

```diagram
{"type":"plot","title":"A non-convex loss in one dimension","x":[-3.2,3.2],"y":[-1,4.5],"xlabel":"θ","ylabel":"loss","series":[{"label":"L(θ) = 0.1θ⁴ − θ² + 0.5θ + 3","fn":"0.1*x^4 - x^2 + 0.5*x + 3"}],"marks":[{"at":[-2.35,-0.65],"label":"global min"},{"at":[2.1,1.58],"label":"local min"},{"at":[0.25,3.06],"label":"local max"}],"caption":"GD started right of the bump slides into the worse, local minimum; where you start matters for non-convex losses."}
```

> [!DEF] Local minimum
> A point where a function's value is lower than at every nearby point, though possibly not the lowest anywhere; the lowest value over the whole domain is the global minimum.

A **local minimum** is lower than its neighbours but not lowest overall; the **global minimum** is lowest overall.

A **saddle point** has zero gradient but is a minimum in one direction and a maximum in another, like a horse saddle or mountain pass. Example: \( f(x, y) = x^2 - y^2 \) at the origin: the gradient \( (2x, -2y) = (0, 0) \), yet moving along \( y \) decreases \( f \).

In high dimensions (millions of parameters), saddle points and flat plateaus are far more common than bad local minima, because a true minimum requires curving up in every one of millions of directions. Noisy mini-batch gradients and momentum help move off saddles. In practice, the local minima that large networks reach tend to be good enough. The optimisation-landscape lesson makes this precise with the Hessian.

## Ill-conditioning: why scaling matters

If the loss is a long narrow valley (one parameter far more sensitive than another, often because features have very different scales), the gradient points mostly across the valley, not along it. Gradient descent zig-zags and progresses slowly.

```diagram
{"type":"plot","title":"GD on f = x² + 25y², η = 0.035","x":[-1,6],"y":[-1.2,1.2],"xlabel":"x","ylabel":"y","series":[{"label":"contours f = 4, 16","kind":"line","style":"dashed","points":[[2,0],[1.96,0.08],[1.85,0.15],[1.66,0.22],[1.41,0.28],[1.11,0.33],[0.77,0.37],[0.39,0.39],[0,0.4],[-0.39,0.39],[-0.77,0.37],[-1.11,0.33],[-1.41,0.28],[-1.66,0.22],[-1.85,0.15],[-1.96,0.08],[-2,0],[-1.96,-0.08],[-1.85,-0.15],[-1.66,-0.22],[-1.41,-0.28],[-1.11,-0.33],[-0.77,-0.37],[-0.39,-0.39],[0,-0.4],[0.39,-0.39],[0.77,-0.37],[1.11,-0.33],[1.41,-0.28],[1.66,-0.22],[1.85,-0.15],[1.96,-0.08],[2,0],[0,null],[4,0],[3.92,0.16],[3.7,0.31],[3.33,0.44],[2.83,0.57],[2.22,0.67],[1.53,0.74],[0.78,0.78],[0,0.8],[-0.78,0.78],[-1.53,0.74],[-2.22,0.67],[-2.83,0.57],[-3.33,0.44],[-3.7,0.31],[-3.92,0.16],[-4,0],[-3.92,-0.16],[-3.7,-0.31],[-3.33,-0.44],[-2.83,-0.57],[-2.22,-0.67],[-1.53,-0.74],[-0.78,-0.78],[0,-0.8],[0.78,-0.78],[1.53,-0.74],[2.22,-0.67],[2.83,-0.57],[3.33,-0.44],[3.7,-0.31],[3.92,-0.16],[4,0]]},{"label":"GD path","kind":"line","points":[[5,1],[4.65,-0.75],[4.325,0.563],[4.022,-0.422],[3.74,0.316],[3.478,-0.237],[3.235,0.178],[3.009,-0.133],[2.798,0.1],[2.602,-0.075],[2.42,0.056],[2.251,-0.042],[2.093,0.032]]},{"label":"","kind":"scatter","points":[[5,1],[4.65,-0.75],[4.325,0.563],[4.022,-0.422],[3.74,0.316],[3.478,-0.237],[3.235,0.178],[3.009,-0.133],[2.798,0.1],[2.602,-0.075],[2.42,0.056],[2.251,-0.042],[2.093,0.032]]}],"marks":[{"at":[0,0],"label":"min"}],"caption":"y (steep direction) flips sign every step while x (shallow direction) creeps: the classic zig-zag of an ill-conditioned bowl."}
```

The step size must be small enough for the steep direction (curvature 50 here, so \( \eta < 2/50 = 0.04 \)), which makes it tiny for the shallow direction (curvature 2). After scaling the features so the bowl is round, one step size suits every direction and the path goes almost straight to the minimum.

Fixes: standardise input features; use adaptive optimisers.

## Better optimisers (preview)

- **Momentum**: keep a running average of past gradients, \( v \leftarrow \beta v + \nabla L \), \( \theta \leftarrow \theta - \eta v \), with \( \beta \approx 0.9 \). Like a heavy ball rolling downhill: it speeds up along consistent directions and damps zig-zags.
- **Adam**: momentum plus a per-parameter step size scaled by the recent gradient magnitude. The default choice for deep learning, typically with \( \eta \) around \( 10^{-3} \) to \( 3 \times 10^{-4} \).
- **Learning rate schedules**: warm up from a small \( \eta \), then decay it over training.

All are variations on "step against the gradient".

> [!PITFALL] Comparing learning rates across optimisers or batch sizes
> A good \( \eta \) for SGD (often 0.01 to 0.1) is far too large for Adam (around \( 10^{-3} \)), because Adam already normalises the step. And changing the batch size changes the gradient noise, so the best \( \eta \) moves with it. Re-tune when either changes.

> [!TRY]
> Reproduce the table and the six learning-rate behaviours, then the zig-zag.
>
> ```python
> import numpy as np
>
> def gd(lr, steps=20, w=0.0):
>     path = [w]
>     for _ in range(steps):
>         grad = 2 * (w - 3)           # f'(w) for f(w) = (w - 3)^2
>         w = w - lr * grad            # the update rule
>         path.append(w)
>     return np.array(path)
>
> for lr in [0.01, 0.1, 0.5, 0.9, 1.0, 1.1]:
>     p = gd(lr)
>     print(f"lr={lr:<5} first steps {p[:4].round(3)}  final w={p[-1]:.4f}")
>
> # 2-D elongated bowl f = x^2 + 25 y^2: watch the zig-zag in y
> xy = np.array([5.0, 1.0])
> for step in range(6):
>     grad = np.array([2 * xy[0], 50 * xy[1]])
>     xy = xy - 0.035 * grad
>     print(step, xy.round(3))         # y flips sign each step while x shrinks slowly
>
> # mini-batch gradients are unbiased but noisy: noise std shrinks like 1/sqrt(B)
> rng = np.random.default_rng(0)
> X = rng.normal(size=10_000); Y = 2 * X + rng.normal(size=10_000)
> w = 0.0
> full = np.mean(2 * (w * X - Y) * X)
> for B in [1, 10, 100, 1000]:
>     gs = [np.mean(2 * (w * X[i] - Y[i]) * X[i]) for i in (rng.integers(0, 10_000, B) for _ in range(500))]
>     print(B, round(full, 3), round(np.mean(gs), 3), round(np.std(gs), 3))
> ```

> [!DEEP] What theory guarantees, and what large-scale practice found
> - **Smoothness sets the step.** If the gradient is \( \beta \)-Lipschitz (curvature at most \( \beta \)), then any \( \eta \le 1/\beta \) guarantees the loss decreases every step: \( L(\theta') \le L(\theta) - \frac{\eta}{2}\lVert\nabla L\rVert^2 \). For convex losses this gives error \( O(1/t) \); for \( \mu \)-strongly convex ones, a linear rate \( (1 - \mu/\beta)^t \): the condition number \( \kappa = \beta/\mu \) decides the speed (next lesson).
> - **Non-convex guarantee.** Without convexity, GD still finds an approximately stationary point: \( \min_{t \le T} \lVert\nabla L(\theta_t)\rVert^2 \le 2\beta\,(L(\theta_0) - L^*)/T \). Stationary, not necessarily minimal.
> - **SGD needs decaying steps** (or averaging) to converge exactly, because the noise does not vanish at the minimum: Robbins and Monro (1951) required \( \sum \eta_t = \infty \), \( \sum \eta_t^2 < \infty \). With a constant \( \eta \), SGD hovers in a region whose size scales with \( \eta \times \) gradient variance.
> - **Batch size and learning rate.** Gradient noise scales like \( \eta / \lvert B\rvert \). Goyal et al. (2017) trained ImageNet in an hour with the *linear scaling rule* (multiply \( \eta \) by \( k \) when the batch grows \( k\times \)) plus warmup; beyond a "critical batch size" (McCandlish et al., 2018) bigger batches stop helping.
> - **Edge of stability.** The quadratic analysis says \( \eta < 2/\lambda_{\max} \). Cohen et al. (2021) observed that full-batch training of neural nets drives \( \lambda_{\max} \) of the Hessian up until it hovers right at \( 2/\eta \), with the loss still decreasing non-monotonically: the network adapts its curvature to the step size.

> [!INTERVIEW]
> Expect: "What happens if the learning rate is too high or too low?", "SGD vs batch gradient descent?", "Why are saddle points a bigger concern than local minima in deep learning?", and "Why does feature scaling speed up gradient descent?".

> [!REMEMBER]
> - \( \theta \leftarrow \theta - \eta \nabla L(\theta) \); on a quadratic with curvature \( \lambda \) the error shrinks by \( 1 - \eta\lambda \) per step, so \( \eta < 2/\lambda \).
> - Too small crawls; too large oscillates, diverges, `nan`. Tune \( \eta \) first, on a log scale.
> - Mini-batch SGD: unbiased noisy gradients; momentum and Adam fix zig-zags and scale differences.

### Check yourself
- Write the gradient descent update rule. :: \( \theta \leftarrow \theta - \eta \nabla L(\theta) \).
- For \( f(w) = (w - 3)^2 \), \( w = 1 \), \( \eta = 0.25 \), what is the next \( w \)? :: \( f'(1) = -4 \), so \( w = 1 - 0.25 \cdot (-4) = 2 \).
- What are the symptoms of a learning rate that is too large? :: Loss oscillates, increases, or becomes `nan`.
- What is a saddle point? :: A point with zero gradient that is a minimum along some directions and a maximum along others.
- Why does mini-batch SGD dominate in practice? :: Cheap noisy gradient estimates, GPU-friendly batches, and the noise helps escape saddles and plateaus.

### Flashcards
- Gradient descent update :: \( \theta_{\text{new}} = \theta_{\text{old}} - \eta \nabla L(\theta_{\text{old}}) \)
- Learning rate too small :: Very slow convergence.
- Learning rate too large :: Overshooting, oscillation, divergence to `nan`.
- Stability limit on a quadratic :: \( \eta < 2/\lambda \), where \( \lambda \) is the curvature (largest Hessian eigenvalue).
- Epoch :: One full pass through the training data; steps per epoch = \( n \) / batch size.
- Mini-batch SGD :: Each update uses the gradient from a random batch of examples.
- Saddle point example :: \( f = x^2 - y^2 \) at the origin.
- Momentum :: Running average of gradients that accelerates consistent directions and damps zig-zags.
- Adam :: Momentum plus per-parameter adaptive step sizes; default deep learning optimiser.

# Optimization landscape: convexity, saddle points, conditioning
<!-- mins: 14 | tags: optimization, convexity, hessian, saddle-points, conditioning -->

> [!TLDR]
> The shape of the loss surface decides how training behaves. Convex losses have one basin, so every local minimum is global. At a point where the gradient is zero, the eigenvalues of the Hessian (the matrix of second derivatives) tell a minimum, maximum and saddle apart. Their spread, the condition number \( \kappa = \lambda_{\max}/\lambda_{\min} \), sets how many steps gradient descent needs: about \( \kappa \).

> [!DEF] Convex function
> A function whose graph never rises above the straight line (chord) joining any two of its points, so it has a single basin: every local minimum is also the global minimum.
> *Example:* \( f(x) = x^2 \) is convex; \( x^4/4 - x^2 \), with two dips and a bump, is not.

> [!DEF] Hessian
> For a function of several variables, the square matrix of all its second partial derivatives, \( H_{ij} = \partial^2 f / \partial x_i \partial x_j \); it describes the curvature of the surface in every direction.

> [!DEF] Saddle point
> A point where the gradient is zero but the function curves up in some directions and down in others, so it is neither a minimum nor a maximum, like the centre of a horse saddle or a mountain pass.
> *Example:* \( f(x, y) = x^2 - y^2 \) at the origin.

> [!DEF] Condition number
> For the Hessian at a minimum, the ratio of its largest to its smallest eigenvalue, \( \kappa = \lambda_{\max}/\lambda_{\min} \): how much more sharply the surface curves in its steepest direction than in its flattest; large values mean long narrow valleys and slow gradient descent.

## The problem

Gradient descent only sees the local slope. Whether it reaches a good answer, and how fast, depends on the terrain: one smooth bowl, many basins, flat saddles, or a long narrow canyon.

Three questions explain most optimisation behaviour you will meet:

1. Is the loss **convex** (can I trust any minimum I find)?
2. At a point with zero gradient, is it a **minimum, maximum or saddle**?
3. How **well-conditioned** is it (how elongated are the valleys)?

## The intuition: chords, curvature and canyons

A function is convex if the straight line (chord) between any two points on its graph never dips below the graph. Bowls pass; anything with a bump between two dips fails.

```diagram
{"type":"plot","title":"Convex: every chord lies above the graph","x":[-2.5,2.5],"y":[-0.5,5],"xlabel":"x","series":[{"label":"f(x) = x²","fn":"x^2"},{"label":"chord from x = −1 to 2","points":[[-1,1],[2,4]],"kind":"line","style":"dashed"}],"marks":[{"at":[-1,1]},{"at":[2,4]}],"caption":"Convexity is a statement about chords; it rules out bumps between minima.",
 "steps":[
  {"note":"Convex: the chord between any two points of the graph never dips below the curve."},
  {"series":[{"label":"f(x) = x⁴/4 − x² + 1","fn":"x^4/4 - x^2 + 1"},{"label":"chord from x = −1.4 to 1.4","points":[[-1.4,0],[1.4,0]],"kind":"line","style":"dashed"}],"marks":[{"at":[-1.41,0],"label":"min"},{"at":[1.41,0],"label":"min"},{"at":[0,1],"label":"bump above chord"}],"note":"Non-convex: the curve rises above the chord, and there are two separate minima."}]}
```

> [!ANALOGY]
> Convex: a salad bowl. A marble released anywhere ends at the single bottom. Non-convex: an egg carton. Where the marble ends depends on where you drop it. A saddle: a mountain pass, the lowest point along the ridge but the highest point along the road through it. An ill-conditioned valley: a long narrow canyon, where the marble rattles from wall to wall while barely moving along the floor.

## How it works

### Convexity

Formally, \( f \) is convex if for all points \( x, y \) and every \( t \in [0, 1] \):

$$
f(tx + (1 - t)y) \le t f(x) + (1 - t) f(y)
$$

> [!DEF] Positive semidefinite matrix (PSD)
> A symmetric matrix \( H \) for which \( v^\top H v \ge 0 \) for every vector \( v \); equivalently, all its eigenvalues are zero or positive, so the quadratic surface it describes never curves downward.

The left side is the function between the points; the right side is the chord. Two equivalent tests for smooth functions:

- **First order:** \( f(y) \ge f(x) + \nabla f(x)^\top (y - x) \). Every tangent plane lies below the graph, so a point with \( \nabla f = 0 \) is a global minimum.
- **Second order:** the Hessian \( H = \nabla^2 f \) is positive semidefinite everywhere (all eigenvalues \( \ge 0 \)): the surface curves up, or is flat, in every direction.

Convex in ML: linear regression with MSE, logistic regression with cross-entropy, SVMs, L1/L2 penalties. **Not** convex: essentially every neural network. A simple reason: permuting the hidden units of a layer gives the same function, so minima come in symmetric copies, and the average of two copies is usually not a minimum.

> [!KEY]
> Convex means "every local minimum is global": no bad basins to get stuck in. Non-convex means the answer can depend on initialisation, learning rate and noise.

### Classifying critical points with the Hessian

> [!DEF] Critical point
> A point where a function's gradient is the zero vector, so the surface is flat there; it may be a minimum, a maximum or a saddle point.

A **critical point** has \( \nabla f = 0 \). Near it, the second-order Taylor expansion is all that matters:

$$
f(x^* + \Delta) \approx f(x^*) + \tfrac{1}{2}\, \Delta^\top H\, \Delta, \qquad H_{ij} = \frac{\partial^2 f}{\partial x_i\, \partial x_j}
$$

Write \( \Delta \) in the eigenvector basis of the symmetric matrix \( H \), with eigenvalues \( \lambda_i \): the change is \( \tfrac{1}{2}\sum_i \lambda_i c_i^2 \). So:

| Hessian eigenvalues | Critical point |
|---|---|
| all \( > 0 \) | local minimum |
| all \( < 0 \) | local maximum |
| some \( > 0 \), some \( < 0 \) | saddle point |
| some \( = 0 \) | inconclusive (flat direction; look at higher order) |

```diagram
{"type":"plot","title":"Critical points: slices through the origin","x":[-2,2],"y":[-4,4],"xlabel":"t","series":[{"label":"along x: f(t, 0)","fn":"x^2"},{"label":"along y: f(0, t)","fn":"x^2","style":"dashed"}],"marks":[{"at":[0,0],"label":"gradient = 0"}],"caption":"The gradient is zero in all three cases; only the signs of the Hessian eigenvalues tell them apart.",
 "steps":[
  {"note":"f = x² + y²: Hessian eigenvalues (2, 2), both positive. Up in every direction: a minimum."},
  {"series":[{"label":"along x: f(t, 0)","fn":"-(x^2)"},{"label":"along y: f(0, t)","fn":"-(x^2)","style":"dashed"}],"note":"f = −x² − y²: eigenvalues (−2, −2). Down in every direction: a maximum."},
  {"series":[{"label":"along x: f(t, 0)","fn":"x^2"},{"label":"along y: f(0, t)","fn":"-(x^2)","style":"dashed"}],"note":"f = x² − y²: eigenvalues (2, −2), mixed signs. Up along x, down along y: a saddle."}]}
```

### Conditioning: why elongated bowls are slow

Near a minimum, every smooth loss looks like a quadratic \( f(x) = \tfrac{1}{2} x^\top H x \). In the eigenbasis of \( H \), gradient descent decouples into independent 1-D problems, one per eigenvalue \( \lambda_i \):

$$
c_i \leftarrow (1 - \eta \lambda_i)\, c_i
$$

Stability needs \( \lvert 1 - \eta\lambda_i \rvert < 1 \) for every \( i \), so \( \eta < 2/\lambda_{\max} \). With that step, the flattest direction shrinks by only \( 1 - 2\lambda_{\min}/\lambda_{\max} \) per step. The ratio

$$
\kappa = \frac{\lambda_{\max}}{\lambda_{\min}}
$$

is the **condition number**. The best fixed step \( \eta = 2/(\lambda_{\max} + \lambda_{\min}) \) gives a contraction of \( (\kappa - 1)/(\kappa + 1) \) per step, i.e. roughly \( \kappa \) steps per factor \( e \) of error reduction.

```diagram
{"type":"bars","title":"Steps to shrink the error 10⁶× on a quadratic","log":true,"unit":"steps","items":[{"label":"GD, κ = 1","value":1,"hl":false},{"label":"momentum, κ = 1","value":1},{"label":"GD, κ = 10","value":69,"hl":false},{"label":"momentum, κ = 10","value":21},{"label":"GD, κ = 100","value":691,"hl":false},{"label":"momentum, κ = 100","value":69},{"label":"GD, κ = 1000","value":6908,"hl":true},{"label":"momentum, κ = 1000","value":218}],"caption":"Gradient descent needs about κ steps, optimal heavy-ball momentum about √κ: conditioning, not dimension, sets the pace."}
```

> [!MATH] The optimal fixed step and its rate
> The worst contraction over the spectrum is \( \max(\lvert 1 - \eta\lambda_{\min}\rvert, \lvert 1 - \eta\lambda_{\max}\rvert) \). The first decreases in \( \eta \), the second increases once \( \eta > 1/\lambda_{\max} \); the max is smallest where they are equal: \( 1 - \eta\lambda_{\min} = \eta\lambda_{\max} - 1 \), so \( \eta^* = 2/(\lambda_{\min} + \lambda_{\max}) \). Plugging in: \( 1 - \frac{2\lambda_{\min}}{\lambda_{\min} + \lambda_{\max}} = \frac{\kappa - 1}{\kappa + 1} \). For \( \kappa = 100 \): \( 99/101 \approx 0.980 \), so about 690 steps to gain six digits.

## Worked example

Take \( f(x, y) = x^2 + \tfrac{1}{4}y^4 - \tfrac{1}{2}y^2 \). Gradient and Hessian:

$$
\nabla f = \begin{bmatrix} 2x \\ y^3 - y \end{bmatrix}, \qquad H = \begin{bmatrix} 2 & 0 \\ 0 & 3y^2 - 1 \end{bmatrix}
$$

Critical points: \( x = 0 \) and \( y^3 - y = 0 \), so \( y \in \{-1, 0, 1\} \).

| Point | Hessian eigenvalues | Type | \( f \) |
|---|---|---|---|
| \( (0, 0) \) | \( 2, -1 \) | saddle | \( 0 \) |
| \( (0, \pm 1) \) | \( 2, 2 \) | minima (\( \kappa = 1 \), perfectly round) | \( -0.25 \) |

Start gradient descent exactly at \( (1, 0) \): the \( y \)-gradient \( y^3 - y \) is exactly 0, so GD slides along \( x \) straight into the saddle and stops there. Add a perturbation of \( 10^{-6} \) to \( y \) and the negative curvature amplifies it by about \( (1 + \eta) \) per step until it falls into a minimum. Saddles are unstable equilibria: easy to leave if you are not exactly on them.

> [!PITFALL] "Small gradient" does not mean "near a minimum"
> A loss plateau with a tiny gradient may be a saddle region, not convergence. Training curves that flatten then suddenly drop again (common in transformers and grokking experiments) are often escaping saddle-like plateaus. Check the trend over many steps before calling it converged.

## Fixing bad conditioning

- **Standardise inputs.** For linear regression the Hessian is \( \tfrac{2}{n}X^\top X \). Features with variances \( 1 \) and \( 10^4 \) give \( \kappa \approx 10^4 \); after standardisation, \( \kappa \) depends only on the correlations.
- **Normalisation layers** (BatchNorm, LayerNorm) keep activations at similar scales inside the network.
- **Momentum** improves the dependence from \( \kappa \) to \( \sqrt{\kappa} \) on quadratics (Polyak's heavy ball, Nesterov).
- **Adaptive / preconditioned methods** rescale each direction: Adam divides by a running RMS of the gradient (a diagonal estimate of curvature scale); Newton's method divides by the full Hessian.

> [!TRY]
> Classify critical points with Hessian eigenvalues, measure steps versus \( \kappa \), and escape a saddle.
>
> ```python
> import numpy as np
>
> grad = lambda p: np.array([2 * p[0], p[1] ** 3 - p[1]])
> hess = lambda p: np.array([[2.0, 0.0], [0.0, 3 * p[1] ** 2 - 1]])
> for p in [(0, 0), (0, 1), (0, -1)]:
>     print(p, np.linalg.eigvalsh(hess(np.array(p, float))))   # [-1 2] saddle, [2 2] minima
>
> def run(p, lr=0.1, steps=200):
>     p = np.array(p, float)
>     for _ in range(steps):
>         p = p - lr * grad(p)
>     return p.round(4)
> print(run((1.0, 0.0)), run((1.0, 1e-6)))   # stuck at the saddle vs escapes to y = 1
>
> def steps_needed(kappa, tol=1e-6):
>     lam = np.array([1.0, kappa]); eta = 2 / (lam.sum())   # optimal fixed step
>     c = np.ones(2); t = 0
>     while np.abs(c).max() > tol:
>         c = (1 - eta * lam) * c; t += 1
>     return t
> print([steps_needed(k) for k in [1, 10, 100, 1000]])     # ~ [1, 69, 691, 6908]
>
> # feature scaling shrinks the condition number of X^T X
> rng = np.random.default_rng(0)
> X = np.c_[rng.normal(0, 1, 500), rng.normal(0, 100, 500)]
> Xs = (X - X.mean(0)) / X.std(0)
> print(np.linalg.cond(X.T @ X).round(0), np.linalg.cond(Xs.T @ Xs).round(2))
> ```

> [!DEEP] Hessians of real networks, Newton's method, and flat minima
> - **Newton's method.** Minimise the local quadratic exactly: \( \Delta = -H^{-1}\nabla f \). It is affine-invariant (rescaling coordinates does not change the path), so \( \kappa \) no longer matters, and it converges quadratically near a minimum. Costs: storing \( H \) is \( O(p^2) \) and solving is \( O(p^3) \) for \( p \) parameters, hopeless at \( p = 10^9 \). Near a saddle it is attracted *to* the saddle, because it treats negative curvature as a target; saddle-free Newton (Dauphin et al., 2014) uses \( \lvert H\rvert \) instead.
> - **Practical curvature.** Quasi-Newton (L-BFGS) builds a low-rank curvature estimate from recent gradients; K-FAC (Martens and Grosse, 2015) and Shampoo approximate the Gauss-Newton / Fisher matrix with Kronecker factors per layer. The natural gradient \( F^{-1}\nabla L \) (Amari, 1998) uses the Fisher information \( F \) as the metric, giving steps invariant to how the model is parameterised.
> - **Saddles dominate in high dimension.** For a random symmetric matrix, the chance that all \( p \) eigenvalues are positive falls exponentially in \( p \), so most critical points of high-dimensional non-convex functions with high loss are saddles (Dauphin et al., 2014; Choromanska et al., 2015). Gradient descent from a random start almost surely avoids strict saddles (Lee et al., 2016), and noise escapes them in polynomial time (Ge et al., 2015; Jin et al., 2017).
> - **Spectrum of trained nets.** Measured Hessians have a large bulk of near-zero eigenvalues plus a few large outliers, roughly one per class (Sagun et al., 2017; Ghorbani et al., 2019). So the landscape is very flat in most directions and sharp in a few, which is why \( \eta \) is limited by \( \lambda_{\max} \).
> - **Flat vs sharp minima.** Flat minima (small Hessian eigenvalues) were linked to better generalisation (Hochreiter and Schmidhuber, 1997; Keskar et al., 2017, with large batches finding sharper minima). Dinh et al. (2017) showed sharpness can be changed by reparameterising without changing the function, so the claim needs care; sharpness-aware minimisation (SAM; Foret et al., 2021) still helps in practice.
> - **Mode connectivity.** Independently trained minima of large nets are joined by low-loss paths (Garipov et al., 2018; Draxler et al., 2018): the "egg carton" picture is too pessimistic for overparameterised models.

> [!REMEMBER]
> - Convex: chords lie above the graph, Hessian PSD, every local minimum is global.
> - At \( \nabla f = 0 \): all Hessian eigenvalues positive is a minimum, all negative a maximum, mixed signs a saddle.
> - \( \kappa = \lambda_{\max}/\lambda_{\min} \): \( \eta < 2/\lambda_{\max} \) and GD needs about \( \kappa \) steps (momentum about \( \sqrt{\kappa} \)); scaling, normalisation and Adam reduce the effective \( \kappa \).

### Check yourself
- State the chord definition of convexity. :: \( f(tx + (1-t)y) \le t f(x) + (1-t) f(y) \) for all \( x, y \) and \( t \in [0, 1] \).
- A critical point has Hessian eigenvalues \( 3 \) and \( -0.5 \). What is it? :: A saddle point (mixed signs).
- What is the largest stable learning rate for GD on a quadratic with Hessian eigenvalues 2 and 50? :: \( 2/50 = 0.04 \).
- Why is gradient descent slow when \( \kappa \) is large? :: The step must be small enough for the steepest direction, so the flattest direction shrinks by only about \( 1 - 2/\kappa \) per step.
- Why are saddle points more common than bad local minima in high dimensions? :: A minimum needs positive curvature in every one of millions of directions; mixed signs are overwhelmingly more likely.

### Flashcards
- Convex function :: Chord between any two graph points lies on or above the graph; every local minimum is global.
- Second-order convexity test :: Hessian positive semidefinite everywhere.
- Hessian :: Matrix of second derivatives \( H_{ij} = \partial^2 f/\partial x_i \partial x_j \); describes curvature.
- Saddle point :: Zero gradient with Hessian eigenvalues of both signs.
- Condition number :: \( \kappa = \lambda_{\max}/\lambda_{\min} \) of the Hessian; GD needs about \( \kappa \) steps.
- GD contraction per eigen-direction :: \( 1 - \eta\lambda_i \); stable iff \( \eta < 2/\lambda_{\max} \).
- Newton step :: \( -H^{-1}\nabla f \): affine-invariant, quadratic convergence, too expensive at scale.
- Momentum on quadratics :: Improves steps from about \( \kappa \) to about \( \sqrt{\kappa} \).

# Probability basics: random variables and distributions
<!-- mins: 13 | tags: probability, distributions, expectation, variance -->

> [!TLDR]
> A random variable is a number produced by chance; its distribution says how likely each value is (a PMF for discrete values, a density for continuous ones, where only areas are probabilities). Three distributions cover most of ML: Bernoulli (what a sigmoid predicts), categorical (what softmax predicts) and Gaussian (noise, initialisation, sums of many effects). Expectation and variance summarise the centre and the spread.

> [!DEF] Random variable
> A quantity whose value is determined by chance, described by how likely each of its possible values is; discrete ones take countable values (a die roll, a class label), continuous ones any real number in a range (a height).

> [!DEF] Probability distribution
> A rule assigning likelihood to every possible value of a random variable: for discrete values, probabilities between 0 and 1 that sum to 1 (a probability mass function); for continuous values, a density curve whose total area is 1.

> [!DEF] Expected value
> The probability-weighted average of all values a random variable can take, written \( \mathbb{E}[X] \): the long-run average you would get from many independent draws.
> *Example:* a fair die has \( \mathbb{E}[X] = (1 + 2 + \dots + 6)/6 = 3.5 \).

> [!DEF] Variance
> The expected squared distance of a random variable from its mean, \( \operatorname{Var}(X) = \mathbb{E}[(X - \mu)^2] \), measuring how spread out its values are; its square root, the standard deviation, is in the same units as the variable.

## Why this exists

ML models rarely output certainties. A classifier says "cat with probability 0.92". A language model outputs a probability for every possible next token. Data is noisy, samples are random, and losses are derived from probabilities. Probability is the language for all of this.

## Random variables

A random variable is a quantity whose value is determined by chance. Code view: a function you call that returns a different value each time, following some rule.

- **Discrete**: countable values. A die roll (1 to 6), a class label, a token id.
- **Continuous**: any real number in a range. Height, temperature, a measurement error.

> [!DEF] Probability density function (PDF)
> For a continuous random variable, a non-negative curve whose area over any interval is the probability that the variable falls in that interval; the total area is 1, and the curve's height is a density, not a probability, so it can exceed 1.

A **distribution** describes how likely each value is.

- Discrete: a **probability mass function (PMF)** \( P(X = x) \). All values are in \( [0, 1] \) and they sum to 1.
- Continuous: a **probability density function (PDF)** \( p(x) \). Probabilities are areas under the curve, and the total area is 1:

$$
P(a < X < b) = \int_a^b p(x)\, dx, \qquad \int_{-\infty}^{\infty} p(x)\, dx = 1
$$

A density value itself can exceed 1; it is not a probability.

> [!ANALOGY]
> A PMF is a set of buckets holding a total of one litre of water: each bucket's level is a probability. A PDF is sand spread along a line, one kilogram in total: the height of the sand pile at a point is a density, and only the sand between two points (an area) is a probability. A tall narrow pile can be very high while still weighing one kilogram.

## Bernoulli: one yes/no trial

\( X \in \{0, 1\} \) with \( P(X = 1) = p \), \( P(X = 0) = 1 - p \). A coin flip, "is this email spam", "did the user click".

$$
\mathbb{E}[X] = p, \qquad \operatorname{Var}(X) = p(1 - p)
$$

A binary classifier with a sigmoid output is predicting the \( p \) of a Bernoulli distribution for each input.

## Categorical: one of K outcomes

\( X \in \{0, \dots, K-1\} \) with probabilities \( p_0, \dots, p_{K-1} \) summing to 1. A die is categorical with \( K = 6 \) and all \( p_k = 1/6 \). An image classifier over 1000 classes or an LLM over a 50,000-token vocabulary outputs a categorical distribution, produced by softmax.

```diagram
{"type":"bars","title":"A classifier output is a categorical distribution","items":[{"label":"cat","value":0.7,"hl":true},{"label":"dog","value":0.2},{"label":"fox","value":0.1}],"caption":"K = 3 outcomes, probabilities in [0, 1] summing to 1: exactly what softmax produces."}
```

## Gaussian (normal): the bell curve

> [!DEF] Gaussian distribution
> The bell-shaped continuous distribution, also called the normal distribution, written \( \mathcal{N}(\mu, \sigma^2) \), fully described by its mean \( \mu \) (centre) and standard deviation \( \sigma \) (spread); about 68% of its values lie within one \( \sigma \) of the mean.

Continuous, parameterised by mean \( \mu \) (centre) and standard deviation \( \sigma \) (spread):

$$
p(x) = \frac{1}{\sigma\sqrt{2\pi}} \exp\!\left( -\frac{(x - \mu)^2}{2\sigma^2} \right), \qquad X \sim \mathcal{N}(\mu, \sigma^2)
$$

The exponent penalises the squared distance from \( \mu \), measured in units of \( \sigma \); the factor in front makes the total area exactly 1. The 68-95-99.7 rule:

```diagram
{"type":"plot","title":"Standard normal N(0, 1)","x":[-4,4],"y":[0,0.45],"xlabel":"x","ylabel":"density p(x)","series":[{"label":"p(x)","fn":"exp(-(x^2)/2)/sqrt(2*PI)"}],"marks":[{"x":-1},{"x":1,"label":"±1σ: 68.3%"}],"caption":"Probabilities are areas under the curve, not heights.",
 "steps":[
  {"marks":[{"x":-1},{"x":1,"label":"±1σ: 68.3%"}],"note":"68.3% of the area lies between −1σ and +1σ."},
  {"marks":[{"x":-2},{"x":2,"label":"±2σ: 95.4%"}],"note":"95.4% lies within ±2σ."},
  {"marks":[{"x":-3},{"x":3,"label":"±3σ: 99.7%"}],"note":"99.7% lies within ±3σ; beyond is rare (about 3 in 1000)."}]}
```

```diagram
{"type":"plot","title":"Changing μ and σ","x":[-4,5],"y":[0,1.4],"xlabel":"x","ylabel":"density","series":[{"label":"N(0, 1)","fn":"exp(-(x^2)/2)/sqrt(2*PI)"},{"label":"N(2, 1): shifted","fn":"exp(-((x-2)^2)/2)/sqrt(2*PI)","style":"dashed"},{"label":"N(0, 0.3²): narrow","fn":"exp(-(x^2)/(2*0.09))/(0.3*sqrt(2*PI))"}],"marks":[{"at":[0,1.33],"label":"density 1.33 > 1"}],"caption":"μ slides the bell, σ squeezes it; a narrow density exceeds 1, yet its area is still exactly 1."}
```

> [!DEF] Central limit theorem (CLT)
> The result that the average of many independent random values drawn from the same distribution with finite variance is approximately Gaussian, whatever the original distribution looks like, with a spread that shrinks like \( 1/\sqrt{n} \).

Why it is everywhere: the **central limit theorem** says sums and averages of many independent random effects tend to be Gaussian, whatever the individual effects look like. Measurement noise is usually modelled as Gaussian. Neural network weights are initialised from Gaussians.

```diagram
{"type":"plot","title":"Central limit theorem with dice","x":[1,6],"y":[0,1.6],"xlabel":"average of the rolls","ylabel":"probability × n","series":[{"label":"mean of 1 dice","kind":"line","points":[[1,0.1667],[2,0.1667],[3,0.1667],[4,0.1667],[5,0.1667],[6,0.1667]]}],"caption":"Averages of independent effects become bell-shaped, whatever one effect looks like.",
 "steps":[
  {"series":[{"label":"mean of 1 dice","kind":"line","points":[[1,0.1667],[2,0.1667],[3,0.1667],[4,0.1667],[5,0.1667],[6,0.1667]]}],"note":"One die: flat. Every face equally likely."},
  {"series":[{"label":"mean of 2 dice","kind":"line","points":[[1,0.0556],[1.5,0.1111],[2,0.1667],[2.5,0.2222],[3,0.2778],[3.5,0.3333],[4,0.2778],[4.5,0.2222],[5,0.1667],[5.5,0.1111],[6,0.0556]]}],"note":"Mean of 2 dice: already a triangle peaked at 3.5."},
  {"series":[{"label":"mean of 5 dice","kind":"line","points":[[1,0.0006],[1.2,0.0032],[1.4,0.0096],[1.6,0.0225],[1.8,0.045],[2,0.081],[2.2,0.1318],[2.4,0.1961],[2.6,0.2701],[2.8,0.3472],[3,0.4186],[3.2,0.4726],[3.4,0.5015],[3.6,0.5015],[3.8,0.4726],[4,0.4186],[4.2,0.3472],[4.4,0.2701],[4.6,0.1961],[4.8,0.1318],[5,0.081],[5.2,0.045],[5.4,0.0225],[5.6,0.0096],[5.8,0.0032],[6,0.0006]]}],"note":"Mean of 5 dice: a bell is appearing."},
  {"series":[{"label":"mean of 20 dice","kind":"line","points":[[1,0],[1.05,0],[1.1,0],[1.15,0],[1.2,0],[1.25,0],[1.3,0],[1.35,0],[1.4,0],[1.45,0],[1.5,0],[1.55,0],[1.6,0],[1.65,0],[1.7,0],[1.75,0],[1.8,0],[1.85,0],[1.9,0.0001],[1.95,0.0002],[2,0.0003],[2.05,0.0005],[2.1,0.0009],[2.15,0.0016],[2.2,0.0026],[2.25,0.0042],[2.3,0.0066],[2.35,0.0102],[2.4,0.0155],[2.45,0.0229],[2.5,0.033],[2.55,0.0468],[2.6,0.0649],[2.65,0.0883],[2.7,0.1177],[2.75,0.1541],[2.8,0.1978],[2.85,0.2494],[2.9,0.3088],[2.95,0.3754],[3,0.4485],[3.05,0.5265],[3.1,0.6074],[3.15,0.6888],[3.2,0.7679],[3.25,0.8417],[3.3,0.9073],[3.35,0.9617],[3.4,1.0025],[3.45,1.0278],[3.5,1.0364],[3.55,1.0278],[3.6,1.0025],[3.65,0.9617],[3.7,0.9073],[3.75,0.8417],[3.8,0.7679],[3.85,0.6888],[3.9,0.6074],[3.95,0.5265],[4,0.4485],[4.05,0.3754],[4.1,0.3088],[4.15,0.2494],[4.2,0.1978],[4.25,0.1541],[4.3,0.1177],[4.35,0.0883],[4.4,0.0649],[4.45,0.0468],[4.5,0.033],[4.55,0.0229],[4.6,0.0155],[4.65,0.0102],[4.7,0.0066],[4.75,0.0042],[4.8,0.0026],[4.85,0.0016],[4.9,0.0009],[4.95,0.0005],[5,0.0003],[5.05,0.0002],[5.1,0.0001],[5.15,0],[5.2,0],[5.25,0],[5.3,0],[5.35,0],[5.4,0],[5.45,0],[5.5,0],[5.55,0],[5.6,0],[5.65,0],[5.7,0],[5.75,0],[5.8,0],[5.85,0],[5.9,0],[5.95,0],[6,0]]}],"note":"Mean of 20 dice: essentially Gaussian, and narrower (std shrinks like 1/√n)."}]}
```

## Expectation: the long-run average

The expected value \( \mathbb{E}[X] \) is the probability-weighted average of the values:

$$
\text{discrete: } \mathbb{E}[X] = \sum_x x\, P(X = x), \qquad \text{continuous: } \mathbb{E}[X] = \int x\, p(x)\, dx
$$

Fair die: \( \mathbb{E}[X] = (1 + 2 + 3 + 4 + 5 + 6)/6 = 21/6 = 3.5 \). You can never roll 3.5; it is the average over many rolls.

In code, an expectation is approximated by averaging many samples: `samples.mean()`. The training loss is an estimate of the *expected* loss over the data distribution.

> [!KEY] Linearity of expectation
> \( \mathbb{E}[aX + bY] = a\,\mathbb{E}[X] + b\,\mathbb{E}[Y] \), always, even when \( X \) and \( Y \) are dependent. It is the most used fact in probability: the expected number of heads in 100 flips is \( 100p \) without any combinatorics.

## Variance and standard deviation: the spread

$$
\operatorname{Var}(X) = \mathbb{E}\big[(X - \mu)^2\big] = \mathbb{E}[X^2] - \big(\mathbb{E}[X]\big)^2, \qquad \operatorname{std}(X) = \sqrt{\operatorname{Var}(X)}
$$

The standard deviation is in the same units as \( X \). Die worked by hand:

$$
\mathbb{E}[X^2] = \frac{1 + 4 + 9 + 16 + 25 + 36}{6} = \frac{91}{6} \approx 15.167, \qquad \operatorname{Var}(X) = 15.167 - 3.5^2 = 2.917 \;\left(= \tfrac{35}{12}\right), \qquad \operatorname{std} \approx 1.708
$$

Rules: \( \operatorname{Var}(aX + b) = a^2 \operatorname{Var}(X) \) (shifting does not change spread; scaling by \( a \) scales the std by \( \lvert a \rvert \)). For independent \( X \) and \( Y \), \( \operatorname{Var}(X + Y) = \operatorname{Var}(X) + \operatorname{Var}(Y) \).

> [!MATH] Why \( \operatorname{Var}(X) = \mathbb{E}[X^2] - \mu^2 \), and the general sum rule
> Expand and use linearity: \( \mathbb{E}[(X - \mu)^2] = \mathbb{E}[X^2] - 2\mu\,\mathbb{E}[X] + \mu^2 = \mathbb{E}[X^2] - \mu^2 \).
> For a sum: \( \operatorname{Var}(X + Y) = \operatorname{Var}(X) + \operatorname{Var}(Y) + 2\operatorname{Cov}(X, Y) \), with \( \operatorname{Cov}(X, Y) = \mathbb{E}[(X - \mu_X)(Y - \mu_Y)] \). Independence makes the covariance 0. Consequence: the mean of \( n \) i.i.d. samples has variance \( \sigma^2/n \), so its std shrinks like \( 1/\sqrt{n} \), visible in the dice stepper above.

## Joint, marginal, independence

With two variables, the **joint** distribution gives the probability of each combination:

```diagram
{"type":"matrix","title":"Joint distribution P(weather, umbrella)","rows":["rain","no rain","total"],"cols":["umbrella","no umbrella","total"],"digits":2,"values":[[0.25,0.05,0.3],[0.1,0.6,0.7],[0.35,0.65,1.0]],"hl":[[0,2],[2,0]],"caption":"Marginals are row and column sums. P(rain)·P(umbrella) = 0.105 ≠ 0.25, so they are dependent."}
```

The **marginal** distribution of one variable sums out the other (the row and column totals): \( P(\text{rain}) = 0.25 + 0.05 = 0.30 \). This is the **sum rule**: \( P(x) = \sum_y P(x, y) \).

\( X \) and \( Y \) are **independent** if \( P(X, Y) = P(X)\,P(Y) \) for all values. Check: \( P(\text{rain})\,P(\text{umbrella}) = 0.30 \cdot 0.35 = 0.105 \), but the joint is \( 0.25 \). Not independent: rain and umbrellas are related.

Many ML methods assume training examples are **i.i.d.**: independent and identically distributed (each drawn independently from the same distribution). When this fails (time series, users appearing in both train and test), evaluation becomes misleading.

## Pitfalls

- Mean alone hides spread: two models with the same average error can have very different worst cases.
- Assuming independence where there is none (the "naive" in Naive Bayes is exactly this assumption, made knowingly).

> [!PITFALL] A density value is not a probability
> \( \mathcal{N}(0, 0.3^2) \) has density 1.33 at 0, and the probability of any single exact value of a continuous variable is 0. Only areas are probabilities. This matters when you see "log-likelihood" values above 0 for continuous models: perfectly legal, because log-densities can be positive.

> [!TRY]
> Simulate each distribution and check the formulas.
>
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
>
> rolls = rng.integers(1, 7, size=100_000)          # fair die
> print(rolls.mean(), rolls.var())                  # ~3.5, ~2.917
>
> flips = rng.random(100_000) < 0.3                 # Bernoulli(p = 0.3)
> print(flips.mean(), flips.var())                  # ~0.3, ~0.21 = 0.3*0.7
>
> g = rng.normal(loc=170, scale=10, size=100_000)   # N(170, 10^2)
> within1 = np.mean(np.abs(g - 170) < 10)
> within2 = np.mean(np.abs(g - 170) < 20)
> print(round(within1, 3), round(within2, 3))       # ~0.683, ~0.954
>
> probs = np.array([0.7, 0.2, 0.1])                 # categorical over 3 classes
> draws = rng.choice(3, size=10_000, p=probs)
> print(np.bincount(draws) / len(draws))            # ~[0.7 0.2 0.1]
>
> means = rng.integers(1, 7, size=(100_000, 20)).mean(axis=1)   # CLT: mean of 20 dice
> print(means.std(), np.sqrt(35 / 12 / 20))         # std shrinks like 1/sqrt(n): ~0.382
>
> narrow = lambda x: np.exp(-x**2 / (2 * 0.09)) / (0.3 * np.sqrt(2 * np.pi))
> xs = np.linspace(-3, 3, 60_001)
> print(narrow(0.0), narrow(xs).sum() * (xs[1] - xs[0]))   # density 1.33 > 1, area 1.0
> ```

> [!DEEP] Change of variables, LOTUS, and what the CLT really says
> - **LOTUS** (law of the unconscious statistician): \( \mathbb{E}[g(X)] = \sum_x g(x) P(x) \) or \( \int g(x) p(x)\,dx \). You never need the distribution of \( g(X) \) to get its mean. The expected loss \( \mathbb{E}_{(x,y)}[\ell(f(x), y)] \) is exactly this.
> - **Change of variables for densities.** If \( Y = g(X) \) with \( g \) strictly monotone, then \( p_Y(y) = p_X(g^{-1}(y)) \left\lvert \frac{d}{dy} g^{-1}(y) \right\rvert \). The derivative factor converts "probability per unit of \( x \)" into "per unit of \( y \)". Example: \( X \sim \mathcal{N}(0, 1) \), \( Y = \sigma X + \mu \) gives \( p_Y(y) = \frac{1}{\sigma}\, p_X\!\big(\frac{y - \mu}{\sigma}\big) \): the \( 1/\sigma \) in the Gaussian formula. Densities are not invariant under reparameterisation, so neither is the mode of a density.
> - **CLT precisely.** For i.i.d. \( X_i \) with mean \( \mu \) and finite variance \( \sigma^2 \), \( \sqrt{n}(\bar{X}_n - \mu)/\sigma \) converges in distribution to \( \mathcal{N}(0, 1) \). Finite variance is essential: averages of Cauchy variables are Cauchy, no matter how many. The Berry-Esseen theorem bounds the error by \( O(1/\sqrt{n}) \) times the third absolute moment, so skewed variables need larger \( n \).
> - **Why Gaussian init uses \( 1/\sqrt{\text{fan-in}} \).** A pre-activation \( \sum_{j=1}^{d} w_j x_j \) is a sum of \( d \) roughly independent terms; its variance is \( d\,\operatorname{Var}(w)\operatorname{Var}(x) \). Choosing \( \operatorname{Var}(w) = 1/d \) (LeCun) or \( 2/d \) for ReLU (He et al., 2015) keeps activations at unit scale through depth.

> [!REMEMBER]
> - PMF values are probabilities that sum to 1; density values are not probabilities, only areas are.
> - Bernoulli (sigmoid), categorical (softmax), Gaussian (noise, sums, init): 68-95-99.7 within 1-2-3 \( \sigma \).
> - \( \mathbb{E} \) is linear always; \( \operatorname{Var}(aX + b) = a^2\operatorname{Var}(X) \); variances add for independent variables.

### Check yourself
- What is the mean and variance of a Bernoulli with \( p = 0.2 \)? :: Mean 0.2, variance \( 0.2 \cdot 0.8 = 0.16 \).
- What is \( \mathbb{E}[X] \) for a variable that is 10 with probability 0.3 and 0 otherwise? :: \( 0.3 \cdot 10 + 0.7 \cdot 0 = 3 \).
- If \( \operatorname{Var}(X) = 4 \), what is \( \operatorname{Var}(3X + 7) \)? :: \( 9 \cdot 4 = 36 \).
- How do you check whether two variables are independent from a joint table? :: Check whether every joint probability equals the product of the marginals.
- What fraction of a Gaussian lies within two standard deviations of the mean? :: About 95%.

### Flashcards
- PMF vs PDF :: PMF gives probabilities of discrete values (sum to 1); PDF gives densities whose areas are probabilities (integrate to 1).
- Bernoulli(\( p \)) :: Binary outcome; mean \( p \), variance \( p(1 - p) \); what a sigmoid classifier predicts.
- Categorical distribution :: One of \( K \) outcomes with probabilities summing to 1; what softmax outputs.
- Gaussian 68-95-99.7 :: Fraction within 1, 2, 3 standard deviations of the mean.
- Expectation :: Probability-weighted average \( \sum_x x\,P(x) \); estimated by a sample mean.
- Variance formula :: \( \mathbb{E}[X^2] - (\mathbb{E}[X])^2 \)
- Linearity of expectation :: \( \mathbb{E}[aX + bY] = a\mathbb{E}[X] + b\mathbb{E}[Y] \), even for dependent variables.
- i.i.d. :: Independent and identically distributed: the standard assumption about training examples.
- Central limit theorem :: Means of many i.i.d. finite-variance variables are approximately Gaussian, with std \( \sigma/\sqrt{n} \).

# Multivariate Gaussians and covariance
<!-- mins: 14 | tags: probability, gaussian, covariance, mahalanobis -->

> [!TLDR]
> A vector of features is described by its mean vector \( \mu \) and covariance matrix \( \Sigma \): variances on the diagonal, co-movements off it. The multivariate Gaussian \( \mathcal{N}(\mu, \Sigma) \) has elliptical contours whose axes are the eigenvectors of \( \Sigma \). You sample it as \( \mu + Lz \) with \( LL^\top = \Sigma \), its marginals and conditionals are again Gaussian, and it powers VAEs, diffusion models, Gaussian processes and anomaly detection.

> [!DEF] Covariance
> A measure of how two random variables vary together: the expected product of their deviations from their means, \( \mathbb{E}[(X - \mu_X)(Y - \mu_Y)] \); positive when they tend to be above (or below) their means together, negative when one tends to be high while the other is low.

> [!DEF] Correlation coefficient
> Covariance divided by the product of the two standard deviations, \( \rho \), a unit-free number between −1 and 1 that measures how close two variables are to a straight-line relationship: ±1 is a perfect line, 0 means no linear relationship.

> [!DEF] Multivariate Gaussian distribution
> The extension of the bell curve to random vectors, \( \mathcal{N}(\mu, \Sigma) \), described by a mean vector \( \mu \) and a covariance matrix \( \Sigma \); its contours of equal density are ellipses (ellipsoids) whose axes point along the eigenvectors of \( \Sigma \).

> [!DEF] Mahalanobis distance
> A distance from a point to the centre of a distribution measured in standard deviations along each principal direction, \( \sqrt{(x - \mu)^\top \Sigma^{-1} (x - \mu)} \), so a step against the data's correlation counts for more than the same-length step along it.

## The problem

One feature at a time is not enough. Height and weight rise together; pixel neighbours are nearly equal; the dimensions of an embedding interact. A list of separate means and variances throws that structure away.

You need one object that describes how a whole vector varies: which directions are wide, which are narrow, which coordinates move together. That object is the covariance matrix, and the distribution built on it is the multivariate Gaussian.

## Covariance and correlation

For two variables:

$$
\operatorname{Cov}(X, Y) = \mathbb{E}\big[(X - \mu_X)(Y - \mu_Y)\big], \qquad \rho_{XY} = \frac{\operatorname{Cov}(X, Y)}{\sigma_X \sigma_Y} \in [-1, 1]
$$

Covariance is positive when the two tend to be above their means together, negative when one tends to be above while the other is below. Correlation \( \rho \) is covariance with the units divided out.

Worked: points \( (1, 2), (2, 3), (3, 5), (4, 6) \). Means \( \bar{x} = 2.5 \), \( \bar{y} = 4 \). Deviations \( x: (-1.5, -0.5, 0.5, 1.5) \), \( y: (-2, -1, 1, 2) \). Products sum to \( 3 + 0.5 + 0.5 + 3 = 7 \).

$$
\widehat{\operatorname{Cov}} = \frac{7}{n - 1} = 2.33, \qquad s_x^2 = \frac{5}{3}, \quad s_y^2 = \frac{10}{3}, \qquad \rho = \frac{2.33}{\sqrt{1.67 \cdot 3.33}} \approx 0.99
$$

Nearly a perfect line, as the points suggest.

## The covariance matrix

For a random vector \( x \in \mathbb{R}^d \) with mean \( \mu \):

$$
\Sigma = \mathbb{E}\big[(x - \mu)(x - \mu)^\top\big], \qquad \Sigma_{ij} = \operatorname{Cov}(x_i, x_j)
$$

From data (rows of \( X \) are samples, \( X_c \) is \( X \) with column means subtracted): \( \hat\Sigma = X_c^\top X_c / (n - 1) \), which is `np.cov(X, rowvar=False)`.

```diagram
{"type":"matrix","title":"Covariance matrix Σ of (x₁, x₂, x₃)","rows":["x₁","x₂","x₃"],"cols":["x₁","x₂","x₃"],"scale":"heat","digits":1,"values":[[4.0,1.6,0.0],[1.6,1.0,-0.3],[0.0,-0.3,2.0]],"hl":[[0,1],[1,0]],"caption":"Diagonal = variances; off-diagonal = covariances. Symmetric: Σ₁₂ = Σ₂₁. Correlation ρ₁₂ = 1.6 / (2·1) = 0.8."}
```

Two properties always hold: \( \Sigma \) is **symmetric**, and it is **positive semidefinite**, because for any direction \( v \)

$$
v^\top \Sigma v = \operatorname{Var}(v^\top x) \ge 0
$$

So the variance of the data along any direction \( v \) (unit length) is \( v^\top\Sigma v \). The largest such variance is the top eigenvalue of \( \Sigma \), achieved along its eigenvector: exactly the first principal component from the eigen/SVD lesson.

> [!KEY]
> \( v^\top \Sigma v \) is the variance along direction \( v \). The eigenvectors of \( \Sigma \) are the directions of greatest and least spread, and the eigenvalues are those variances.

## The multivariate Gaussian

$$
p(x) = \frac{1}{(2\pi)^{d/2} \lvert\Sigma\rvert^{1/2}} \exp\!\Big( -\tfrac{1}{2} (x - \mu)^\top \Sigma^{-1} (x - \mu) \Big)
$$

Here \( d \) is the dimension, \( \lvert\Sigma\rvert \) the determinant (the "volume" of the spread, which keeps the total probability at 1) and \( \Sigma^{-1} \) the inverse covariance (also called the precision matrix). The exponent contains the squared **Mahalanobis distance**

$$
D^2(x) = (x - \mu)^\top \Sigma^{-1} (x - \mu)
$$

which measures distance in units of standard deviations along each principal direction. Contours of equal density are ellipses (ellipsoids in higher dimension) \( D(x) = k \), with axes along the eigenvectors of \( \Sigma \) and half-lengths \( k\sqrt{\lambda_i} \).

```diagram
{"type":"plot","title":"Samples and contours of a 2-D Gaussian","x":[-5,5],"y":[-4.5,4.5],"xlabel":"x₁","ylabel":"x₂","series":[{"label":"samples x = Lz","points":[[2.04,-2.56],[0.42,-0.57],[-0.45,-0.22],[-2.02,-0.23],[-0.87,3.32],[0.23,-0.35],[-0.28,-0.67],[-1.06,-0.39],[0.48,-0.24],[0.96,-0.2],[0.02,1.55],[0.55,-0.51],[-0.18,0.54],[1.94,-0.27],[-0.24,1],[-0.89,-0.29],[0.88,0.58],[0.09,0.67],[-2.83,1.02],[-0.96,-1.67],[0.28,0.7],[-0.44,-1.08],[0.03,-0.05],[1.41,0.75],[0.19,1.11],[-0.21,-0.93],[0.58,0.58],[-0.21,-0.78],[0.23,-2.49],[0.69,0.49],[-1.64,0.06],[-0.96,0.76],[-2.03,-0.91],[0.71,1.16],[-2.16,-0.5],[0.33,-0.61],[1.59,-1.19],[0.35,-1.05],[1.41,-0.02],[-0.37,-1.72],[1.68,0.75],[0.75,1.14],[0.35,-0.64],[-0.8,-0.8],[1.37,-1.46],[-0.6,-0.32],[0.22,0.58],[-1.25,-1.73],[0,1.21],[0.76,0.22],[-0.32,0.29],[-0.24,0.82],[-0.79,0.13],[-0.11,0.54],[0.22,2.55],[1.5,1.5],[-2.04,-0.34],[-0.61,0.53],[-2.28,1.17],[1.07,-1.3],[-0.98,-0.8],[0.04,0.64],[2.05,-0.2],[0.77,0.16],[1.76,0.74],[1.37,-1.08],[-0.19,-0.81],[1.5,0.66],[-0.31,-0.45],[0.48,-0.7],[-0.93,0.48],[2.46,-0.25],[-0.56,-1.17],[-1.34,0.52],[0.85,0.01],[0.33,0.12],[0.14,-1.53],[-0.46,0.11],[-0.78,-0.48],[-0.82,-0.33]]},{"label":"1σ and 2σ contours","kind":"line","points":[[1,0],[0.98,0.2],[0.92,0.38],[0.83,0.56],[0.71,0.71],[0.56,0.83],[0.38,0.92],[0.2,0.98],[0,1],[-0.2,0.98],[-0.38,0.92],[-0.56,0.83],[-0.71,0.71],[-0.83,0.56],[-0.92,0.38],[-0.98,0.2],[-1,0],[-0.98,-0.2],[-0.92,-0.38],[-0.83,-0.56],[-0.71,-0.71],[-0.56,-0.83],[-0.38,-0.92],[-0.2,-0.98],[0,-1],[0.2,-0.98],[0.38,-0.92],[0.56,-0.83],[0.71,-0.71],[0.83,-0.56],[0.92,-0.38],[0.98,-0.2],[1,0],[0,null],[2,0],[1.96,0.39],[1.85,0.77],[1.66,1.11],[1.41,1.41],[1.11,1.66],[0.77,1.85],[0.39,1.96],[0,2],[-0.39,1.96],[-0.77,1.85],[-1.11,1.66],[-1.41,1.41],[-1.66,1.11],[-1.85,0.77],[-1.96,0.39],[-2,0],[-1.96,-0.39],[-1.85,-0.77],[-1.66,-1.11],[-1.41,-1.41],[-1.11,-1.66],[-0.77,-1.85],[-0.39,-1.96],[0,-2],[0.39,-1.96],[0.77,-1.85],[1.11,-1.66],[1.41,-1.41],[1.66,-1.11],[1.85,-0.77],[1.96,-0.39],[2,0]]}],"caption":"Same standard-normal z in every step; only the matrix L (with LLᵀ = Σ) changes.",
 "steps":[
  {"series":[{"label":"samples x = Lz","points":[[2.04,-2.56],[0.42,-0.57],[-0.45,-0.22],[-2.02,-0.23],[-0.87,3.32],[0.23,-0.35],[-0.28,-0.67],[-1.06,-0.39],[0.48,-0.24],[0.96,-0.2],[0.02,1.55],[0.55,-0.51],[-0.18,0.54],[1.94,-0.27],[-0.24,1],[-0.89,-0.29],[0.88,0.58],[0.09,0.67],[-2.83,1.02],[-0.96,-1.67],[0.28,0.7],[-0.44,-1.08],[0.03,-0.05],[1.41,0.75],[0.19,1.11],[-0.21,-0.93],[0.58,0.58],[-0.21,-0.78],[0.23,-2.49],[0.69,0.49],[-1.64,0.06],[-0.96,0.76],[-2.03,-0.91],[0.71,1.16],[-2.16,-0.5],[0.33,-0.61],[1.59,-1.19],[0.35,-1.05],[1.41,-0.02],[-0.37,-1.72],[1.68,0.75],[0.75,1.14],[0.35,-0.64],[-0.8,-0.8],[1.37,-1.46],[-0.6,-0.32],[0.22,0.58],[-1.25,-1.73],[0,1.21],[0.76,0.22],[-0.32,0.29],[-0.24,0.82],[-0.79,0.13],[-0.11,0.54],[0.22,2.55],[1.5,1.5],[-2.04,-0.34],[-0.61,0.53],[-2.28,1.17],[1.07,-1.3],[-0.98,-0.8],[0.04,0.64],[2.05,-0.2],[0.77,0.16],[1.76,0.74],[1.37,-1.08],[-0.19,-0.81],[1.5,0.66],[-0.31,-0.45],[0.48,-0.7],[-0.93,0.48],[2.46,-0.25],[-0.56,-1.17],[-1.34,0.52],[0.85,0.01],[0.33,0.12],[0.14,-1.53],[-0.46,0.11],[-0.78,-0.48],[-0.82,-0.33]]},{"label":"1σ and 2σ contours","kind":"line","points":[[1,0],[0.98,0.2],[0.92,0.38],[0.83,0.56],[0.71,0.71],[0.56,0.83],[0.38,0.92],[0.2,0.98],[0,1],[-0.2,0.98],[-0.38,0.92],[-0.56,0.83],[-0.71,0.71],[-0.83,0.56],[-0.92,0.38],[-0.98,0.2],[-1,0],[-0.98,-0.2],[-0.92,-0.38],[-0.83,-0.56],[-0.71,-0.71],[-0.56,-0.83],[-0.38,-0.92],[-0.2,-0.98],[0,-1],[0.2,-0.98],[0.38,-0.92],[0.56,-0.83],[0.71,-0.71],[0.83,-0.56],[0.92,-0.38],[0.98,-0.2],[1,0],[0,null],[2,0],[1.96,0.39],[1.85,0.77],[1.66,1.11],[1.41,1.41],[1.11,1.66],[0.77,1.85],[0.39,1.96],[0,2],[-0.39,1.96],[-0.77,1.85],[-1.11,1.66],[-1.41,1.41],[-1.66,1.11],[-1.85,0.77],[-1.96,0.39],[-2,0],[-1.96,-0.39],[-1.85,-0.77],[-1.66,-1.11],[-1.41,-1.41],[-1.11,-1.66],[-0.77,-1.85],[-0.39,-1.96],[0,-2],[0.39,-1.96],[0.77,-1.85],[1.11,-1.66],[1.41,-1.41],[1.66,-1.11],[1.85,-0.77],[1.96,-0.39],[2,0]]}],"note":"Σ = I: independent unit-variance coordinates. Contours are circles."},
  {"series":[{"label":"samples x = Lz","points":[[4.08,-2.56],[0.84,-0.57],[-0.91,-0.22],[-4.04,-0.23],[-1.73,3.32],[0.45,-0.35],[-0.56,-0.67],[-2.11,-0.39],[0.96,-0.24],[1.92,-0.2],[0.05,1.55],[1.09,-0.51],[-0.37,0.54],[3.87,-0.27],[-0.49,1],[-1.77,-0.29],[1.77,0.58],[0.18,0.67],[-1.92,-1.67],[0.55,0.7],[-0.89,-1.08],[0.05,-0.05],[2.81,0.75],[0.39,1.11],[-0.41,-0.93],[1.17,0.58],[-0.43,-0.78],[0.46,-2.49],[1.38,0.49],[-3.28,0.06],[-1.93,0.76],[-4.07,-0.91],[1.42,1.16],[-4.32,-0.5],[0.66,-0.61],[3.18,-1.19],[0.71,-1.05],[2.81,-0.02],[-0.74,-1.72],[3.36,0.75],[1.51,1.14],[0.7,-0.64],[-1.6,-0.8],[2.74,-1.46],[-1.19,-0.32],[0.45,0.58],[-2.5,-1.73],[-0.01,1.21],[1.51,0.22],[-0.63,0.29],[-0.49,0.82],[-1.59,0.13],[-0.22,0.54],[0.45,2.55],[3,1.5],[-4.08,-0.34],[-1.22,0.53],[-4.56,1.17],[2.13,-1.3],[-1.96,-0.8],[0.09,0.64],[4.1,-0.2],[1.54,0.16],[3.52,0.74],[2.74,-1.08],[-0.38,-0.81],[3.01,0.66],[-0.61,-0.45],[0.97,-0.7],[-1.86,0.48],[-1.11,-1.17],[-2.67,0.52],[1.7,0.01],[0.67,0.12],[0.28,-1.53],[-0.92,0.11],[-1.57,-0.48],[-1.64,-0.33]]},{"label":"1σ and 2σ contours","kind":"line","points":[[2,0],[1.96,0.2],[1.85,0.38],[1.66,0.56],[1.41,0.71],[1.11,0.83],[0.77,0.92],[0.39,0.98],[0,1],[-0.39,0.98],[-0.77,0.92],[-1.11,0.83],[-1.41,0.71],[-1.66,0.56],[-1.85,0.38],[-1.96,0.2],[-2,0],[-1.96,-0.2],[-1.85,-0.38],[-1.66,-0.56],[-1.41,-0.71],[-1.11,-0.83],[-0.77,-0.92],[-0.39,-0.98],[0,-1],[0.39,-0.98],[0.77,-0.92],[1.11,-0.83],[1.41,-0.71],[1.66,-0.56],[1.85,-0.38],[1.96,-0.2],[2,0],[0,null],[4,0],[3.92,0.39],[3.7,0.77],[3.33,1.11],[2.83,1.41],[2.22,1.66],[1.53,1.85],[0.78,1.96],[0,2],[-0.78,1.96],[-1.53,1.85],[-2.22,1.66],[-2.83,1.41],[-3.33,1.11],[-3.7,0.77],[-3.92,0.39],[-4,0],[-3.92,-0.39],[-3.7,-0.77],[-3.33,-1.11],[-2.83,-1.41],[-2.22,-1.66],[-1.53,-1.85],[-0.78,-1.96],[0,-2],[0.78,-1.96],[1.53,-1.85],[2.22,-1.66],[2.83,-1.41],[3.33,-1.11],[3.7,-0.77],[3.92,-0.39],[4,0]]}],"note":"Σ = diag(4, 1): x has variance 4 (std 2). The ellipse stretches along x, axes still aligned."},
  {"series":[{"label":"samples x = Lz","points":[[2.89,0.14],[0.59,-0.01],[-0.64,-0.7],[-2.86,-2.48],[-1.22,1.84],[0.32,-0.04],[-0.4,-0.89],[-1.49,-1.53],[0.68,0.34],[1.35,0.91],[0.03,1.34],[0.77,0.19],[-0.26,0.25],[2.74,1.96],[-0.34,0.57],[-1.25,-1.25],[1.25,1.49],[0.13,0.67],[-4,-2.33],[-1.36,-2.5],[0.39,0.91],[-0.63,-1.42],[0.04,-0.02],[1.99,2.22],[0.27,1.16],[-0.29,-1.02],[0.83,1.16],[-0.3,-0.91],[0.32,-1.86],[0.98,1.2],[-2.32,-1.8],[-1.36,-0.45],[-2.88,-3.08],[1,1.78],[-3.05,-2.86],[0.46,-0.15],[2.25,0.79],[0.5,-0.49],[1.99,1.57],[-0.53,-1.88],[2.38,2.54],[1.07,1.82],[0.49,-0.15],[-1.13,-1.58],[1.94,0.31],[-0.84,-0.95],[0.32,0.74],[-1.77,-2.88],[-0.01,1.02],[1.07,1.04],[-0.45,-0.11],[-0.34,0.42],[-1.12,-0.78],[-0.16,0.34],[0.32,2.42],[2.12,2.97],[-2.88,-2.6],[-0.86,-0.24],[-3.22,-1.58],[1.51,0.1],[-1.38,-1.79],[0.06,0.59],[2.9,2.15],[1.09,1],[2.49,2.62],[1.94,0.63],[-0.27,-0.91],[2.13,2.26],[-0.43,-0.73],[0.69,-0.05],[-1.32,-0.64],[3.48,2.58],[-0.79,-1.62],[-1.89,-1.06],[1.2,0.97],[0.47,0.47],[0.2,-1.14],[-0.65,-0.42],[-1.11,-1.29],[-1.16,-1.21]]},{"label":"1σ and 2σ contours","kind":"line","points":[[1.41,1.13],[1.39,1.28],[1.31,1.37],[1.18,1.41],[1,1.4],[0.79,1.33],[0.54,1.22],[0.28,1.05],[0,0.85],[-0.28,0.61],[-0.54,0.35],[-0.79,0.08],[-1,-0.2],[-1.18,-0.47],[-1.31,-0.72],[-1.39,-0.94],[-1.41,-1.13],[-1.39,-1.28],[-1.31,-1.37],[-1.18,-1.41],[-1,-1.4],[-0.79,-1.33],[-0.54,-1.22],[-0.28,-1.05],[0,-0.85],[0.28,-0.61],[0.54,-0.35],[0.79,-0.08],[1,0.2],[1.18,0.47],[1.31,0.72],[1.39,0.94],[1.41,1.13],[0,null],[2.83,2.26],[2.77,2.55],[2.61,2.74],[2.35,2.82],[2,2.8],[1.57,2.67],[1.08,2.43],[0.55,2.11],[0,1.7],[-0.55,1.22],[-1.08,0.7],[-1.57,0.15],[-2,-0.4],[-2.35,-0.94],[-2.61,-1.44],[-2.77,-1.89],[-2.83,-2.26],[-2.77,-2.55],[-2.61,-2.74],[-2.35,-2.82],[-2,-2.8],[-1.57,-2.67],[-1.08,-2.43],[-0.55,-2.11],[0,-1.7],[0.55,-1.22],[1.08,-0.7],[1.57,-0.15],[2,0.4],[2.35,0.94],[2.61,1.44],[2.77,1.89],[2.83,2.26]]}],"note":"Σ = [[2, 1.6], [1.6, 2]]: correlation 0.8. The ellipse tilts along the eigenvector (1, 1) with eigenvalue 3.6."}]}
```

> [!ANALOGY]
> Start with a round cloud of standard-normal dust, \( z \sim \mathcal{N}(0, I) \). A matrix \( L \) stretches and rotates the cloud into an ellipse; adding \( \mu \) moves it. Every multivariate Gaussian is that round cloud seen through a linear transformation. The covariance remembers the transformation up to rotation: \( \Sigma = LL^\top \).

### Sampling and linear transformations

> [!DEF] Cholesky decomposition
> A factorisation of a symmetric positive-definite matrix \( \Sigma \) into \( LL^\top \), where \( L \) is lower-triangular (all zeros above the diagonal); it acts like a matrix square root and is the standard way to sample from, or solve with, a covariance matrix.

If \( z \sim \mathcal{N}(0, I) \) and \( x = \mu + Lz \), then \( x \sim \mathcal{N}(\mu, LL^\top) \). The usual choice of \( L \) is the Cholesky factor (lower-triangular, \( LL^\top = \Sigma \)). More generally, linear maps keep Gaussians Gaussian:

$$
x \sim \mathcal{N}(\mu, \Sigma) \;\Rightarrow\; Ax + b \sim \mathcal{N}(A\mu + b,\; A\Sigma A^\top)
$$

> [!DEF] Reparameterisation trick
> Writing a random sample as a deterministic function of the distribution's parameters plus independent fixed noise, such as \( \mu + \sigma \varepsilon \) with \( \varepsilon \sim \mathcal{N}(0, 1) \), so that gradients can flow back into \( \mu \) and \( \sigma \) during training.

This is the **reparameterisation trick** of variational autoencoders (Kingma and Welling, 2014): write a sample as \( \mu + \sigma \odot \varepsilon \) with \( \varepsilon \sim \mathcal{N}(0, I) \), so gradients flow into \( \mu \) and \( \sigma \). Diffusion models use the same form for their noising step, \( x_t = \sqrt{\bar\alpha_t}\, x_0 + \sqrt{1 - \bar\alpha_t}\, \varepsilon \).

### Marginals and conditionals

Split \( x = (x_1, x_2) \) with blocks \( \mu = (\mu_1, \mu_2) \) and \( \Sigma = \begin{bmatrix} \Sigma_{11} & \Sigma_{12} \\ \Sigma_{21} & \Sigma_{22} \end{bmatrix} \).

- **Marginal:** \( x_1 \sim \mathcal{N}(\mu_1, \Sigma_{11}) \). Just read off the block.
- **Conditional:** given \( x_2 \), \( x_1 \) is Gaussian with

$$
\mu_{1 \mid 2} = \mu_1 + \Sigma_{12}\Sigma_{22}^{-1}(x_2 - \mu_2), \qquad \Sigma_{1 \mid 2} = \Sigma_{11} - \Sigma_{12}\Sigma_{22}^{-1}\Sigma_{21}
$$

The mean shifts linearly with what you observed (this is linear regression); the variance shrinks and does not depend on the observed value.

## Worked example

Two standardised features with correlation \( 0.8 \): \( \mu = 0 \), \( \Sigma = \begin{bmatrix} 1 & 0.8 \\ 0.8 & 1 \end{bmatrix} \).

**Conditioning.** Observe \( x_1 = 1.5 \). Then \( x_2 \mid x_1 \sim \mathcal{N}(0.8 \cdot 1.5,\; 1 - 0.8^2) = \mathcal{N}(1.2, 0.36) \): standard deviation drops from 1 to 0.6.

```diagram
{"type":"plot","title":"Marginal vs conditional of x₂ (ρ = 0.8)","x":[-4,4],"y":[0,0.7],"xlabel":"x₂","ylabel":"density","series":[{"label":"marginal x₂ ~ N(0, 1)","fn":"exp(-(x^2)/2)/sqrt(2*PI)","style":"dashed"},{"label":"x₂ | x₁ = 1.5 ~ N(1.2, 0.36)","fn":"exp(-((x-1.2)^2)/(2*0.36))/(0.6*sqrt(2*PI))"}],"marks":[{"x":1.2,"label":"ρx₁ = 1.2"}],"caption":"Observing x₁ shifts the mean of x₂ towards ρ·x₁ and shrinks its variance to 1 − ρ² = 0.36."}
```

**Mahalanobis.** Now take \( \Sigma = \begin{bmatrix} 2 & 1.6 \\ 1.6 & 2 \end{bmatrix} \) (the tilted ellipse above). Its inverse is \( \frac{1}{1.44}\begin{bmatrix} 2 & -1.6 \\ -1.6 & 2 \end{bmatrix} \). Points \( a = (1, 1) \) and \( b = (1, -1) \) are both at Euclidean distance \( \sqrt{2} \) from the mean, but

$$
D^2(a) = \frac{2 - 1.6 - 1.6 + 2}{1.44} = 0.56, \qquad D^2(b) = \frac{2 + 1.6 + 1.6 + 2}{1.44} = 5
$$

So \( D(a) \approx 0.75 \) and \( D(b) \approx 2.24 \). Point \( b \) goes against the correlation, and is three times as many standard deviations out. Anomaly detectors built on Mahalanobis distance flag \( b \), not \( a \).

> [!PITFALL] Uncorrelated does not mean independent
> Zero covariance implies independence only when the variables are *jointly* Gaussian. Counterexample: \( X \sim \mathcal{N}(0, 1) \), \( Y = X^2 \). Then \( \operatorname{Cov}(X, Y) = \mathbb{E}[X^3] = 0 \), yet \( Y \) is completely determined by \( X \). Covariance only sees linear relationships.

- Inverting \( \Sigma \) explicitly is slow and unstable when it is nearly singular (highly correlated features, \( d > n \)). Use a Cholesky solve, and add a small ridge \( \Sigma + \epsilon I \) if needed.
- `np.cov` treats rows as variables by default; pass `rowvar=False` when rows are samples.

> [!TRY]
> Sample with a Cholesky factor, recover \( \Sigma \), and verify the conditional and Mahalanobis numbers.
>
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
>
> mu = np.array([0.0, 0.0]); S = np.array([[2.0, 1.6], [1.6, 2.0]])
> L = np.linalg.cholesky(S)                       # lower-triangular, L @ L.T == S
> z = rng.standard_normal((200_000, 2))           # (n, 2) round cloud
> x = mu + z @ L.T                                # (n, 2) tilted ellipse
> print(np.cov(x, rowvar=False).round(2))         # ~[[2 1.6] [1.6 2]]
> print(np.linalg.eigh(S))                        # eigenvalues 0.4, 3.6; axis (1, 1)/sqrt(2)
>
> def mahal2(p):
>     d = p - mu
>     return d @ np.linalg.solve(S, d)            # solve instead of inv
> print(round(mahal2(np.array([1, 1.])), 3), round(mahal2(np.array([1, -1.])), 3))  # 0.556 5.0
>
> R = np.array([[1.0, 0.8], [0.8, 1.0]])         # conditional: x2 | x1 = 1.5
> y = rng.standard_normal((2_000_000, 2)) @ np.linalg.cholesky(R).T
> sel = y[np.abs(y[:, 0] - 1.5) < 0.01, 1]
> print(sel.mean().round(2), sel.var().round(2))  # ~1.2, ~0.36
>
> X = rng.standard_normal(100_000); Y = X**2      # uncorrelated but dependent
> print(np.corrcoef(X, Y)[0, 1].round(3))         # ~0
> ```

> [!DEEP] Where the density comes from, log-determinants, MLE and KL
> - **Derivation by change of variables.** \( z \sim \mathcal{N}(0, I) \) has density \( (2\pi)^{-d/2} e^{-\lVert z\rVert^2/2} \) (a product of \( d \) independent standard normals). For \( x = \mu + Lz \), \( z = L^{-1}(x - \mu) \) and \( \lVert z \rVert^2 = (x - \mu)^\top \Sigma^{-1}(x - \mu) \). The Jacobian determinant is \( \lvert\det L\rvert = \lvert\Sigma\rvert^{1/2} \), which is where the normaliser comes from.
> - **Numerics.** Never compute \( \lvert\Sigma\rvert \) directly (it under- or overflows in high dimension). With Cholesky, \( \log\lvert\Sigma\rvert = 2\sum_i \log L_{ii} \), and \( \Sigma^{-1}(x - \mu) \) is two triangular solves.
> - **Maximum likelihood.** For i.i.d. samples, \( \hat\mu = \bar{x} \) and \( \hat\Sigma = \frac{1}{n}\sum_i (x_i - \bar{x})(x_i - \bar{x})^\top \) (divide by \( n \); the unbiased version uses \( n - 1 \)). With \( d \) close to \( n \) this estimate is badly conditioned; shrinkage estimators such as Ledoit-Wolf (2004) blend it with a diagonal matrix.
> - **KL between Gaussians** in closed form: \( \mathrm{KL}(\mathcal{N}_0 \Vert \mathcal{N}_1) = \tfrac{1}{2}\big[\operatorname{tr}(\Sigma_1^{-1}\Sigma_0) + (\mu_1 - \mu_0)^\top\Sigma_1^{-1}(\mu_1 - \mu_0) - d + \log\frac{\lvert\Sigma_1\rvert}{\lvert\Sigma_0\rvert}\big] \). The VAE regulariser is the special case \( \mathrm{KL}(\mathcal{N}(\mu, \operatorname{diag}\sigma^2) \Vert \mathcal{N}(0, I)) = \tfrac{1}{2}\sum_j(\sigma_j^2 + \mu_j^2 - 1 - \log\sigma_j^2) \).
> - **Maximum entropy.** Among all distributions with a given mean and covariance, the Gaussian has the largest entropy, \( \tfrac{1}{2}\log\big((2\pi e)^d\lvert\Sigma\rvert\big) \). Assuming Gaussianity is therefore the least committal choice once you only know two moments.
> - **Gaussian processes** treat a function's values at any finite set of inputs as jointly Gaussian with a kernel covariance \( \Sigma_{ij} = k(x_i, x_j) \); prediction is exactly the conditional formula above (Rasmussen and Williams, 2006).

> [!REMEMBER]
> - \( \Sigma = \mathbb{E}[(x - \mu)(x - \mu)^\top] \) is symmetric PSD; \( v^\top\Sigma v \) is the variance along \( v \); eigenvectors give the ellipse axes.
> - \( \mathcal{N}(\mu, \Sigma) \): sample as \( \mu + Lz \) with \( LL^\top = \Sigma \); \( Ax + b \sim \mathcal{N}(A\mu + b, A\Sigma A^\top) \).
> - Marginal = sub-block; conditional mean shifts linearly, conditional variance shrinks; Mahalanobis distance measures "how many sigmas" in the right geometry.

### Check yourself
- What do the diagonal and off-diagonal entries of a covariance matrix mean? :: Diagonal: variance of each feature; off-diagonal: covariance between pairs of features.
- How do you sample from \( \mathcal{N}(\mu, \Sigma) \) given a standard-normal sampler? :: Compute \( L \) with \( LL^\top = \Sigma \) (Cholesky) and return \( \mu + Lz \).
- Two standard-normal features have correlation 0.8. Given \( x_1 = 1.5 \), what is the distribution of \( x_2 \)? :: \( \mathcal{N}(1.2, 0.36) \).
- Why is \( \Sigma \) always positive semidefinite? :: \( v^\top\Sigma v = \operatorname{Var}(v^\top x) \ge 0 \) for every \( v \).
- Does zero correlation imply independence? :: Only for jointly Gaussian variables; \( X \) and \( X^2 \) are uncorrelated but dependent.

### Flashcards
- Covariance :: \( \mathbb{E}[(X - \mu_X)(Y - \mu_Y)] \): do two variables move together.
- Correlation :: Covariance divided by both standard deviations; in \( [-1, 1] \).
- Covariance matrix :: \( \Sigma = \mathbb{E}[(x - \mu)(x - \mu)^\top] \); symmetric, positive semidefinite.
- Mahalanobis distance :: \( \sqrt{(x - \mu)^\top\Sigma^{-1}(x - \mu)} \): distance in standard deviations along the data's own axes.
- Contours of \( \mathcal{N}(\mu, \Sigma) \) :: Ellipses along the eigenvectors of \( \Sigma \), half-lengths proportional to \( \sqrt{\lambda_i} \).
- Affine transform of a Gaussian :: \( Ax + b \sim \mathcal{N}(A\mu + b, A\Sigma A^\top) \).
- Gaussian conditional mean :: \( \mu_1 + \Sigma_{12}\Sigma_{22}^{-1}(x_2 - \mu_2) \).
- Reparameterisation trick :: Sample \( \mu + \sigma \odot \varepsilon \), \( \varepsilon \sim \mathcal{N}(0, I) \), so gradients reach \( \mu \) and \( \sigma \).
- VAE KL term :: \( \tfrac{1}{2}\sum_j(\sigma_j^2 + \mu_j^2 - 1 - \log\sigma_j^2) \).

# Conditional probability and Bayes' theorem
<!-- mins: 12 | tags: probability, bayes, conditional -->

> [!TLDR]
> \( P(A \mid B) \) restricts the world to cases where \( B \) happened. Bayes' theorem flips a conditional around: posterior \( \propto \) likelihood \( \times \) prior, \( P(H \mid E) = P(E \mid H)P(H)/P(E) \). Ignoring the prior (the base rate) is the classic error, and it is exactly why precision collapses on rare classes.

> [!DEF] Conditional probability
> The probability that event \( A \) happens given that event \( B \) is known to have happened, written \( P(A \mid B) = P(A \cap B)/P(B) \): restrict attention to the cases where \( B \) occurred and ask how often \( A \) occurs among them.

> [!DEF] Bayes' theorem
> The rule for reversing a conditional probability: \( P(H \mid E) = P(E \mid H)\,P(H) / P(E) \), which updates the belief in a hypothesis \( H \) after seeing evidence \( E \).
> *Example:* with a 1% disease rate, a test that is 90% sensitive with 5% false positives gives \( P(\text{disease} \mid +) \approx 15\% \).

> [!DEF] Prior probability
> The probability you assign to a hypothesis before looking at the current evidence, often the base rate of how common it is.

> [!DEF] Posterior probability
> The updated probability of a hypothesis after taking the evidence into account, computed with Bayes' theorem as proportional to likelihood times prior.

## Why this exists

Most ML questions are conditional: "what is the probability this email is spam, *given* these words?", "what is the probability of this token, *given* the previous tokens?". A classifier is a model of \( P(\text{label} \mid \text{input}) \). Bayes' theorem lets you flip a conditional around, and it underlies Naive Bayes, Bayesian reasoning about evidence, and the interpretation of many losses.

## Conditional probability

\( P(A \mid B) \) reads "probability of \( A \) given \( B \)": restrict the world to cases where \( B \) happened, then ask how often \( A \) happens.

$$
P(A \mid B) = \frac{P(A \cap B)}{P(B)}
$$

Using the rain/umbrella table from the previous lesson (restrict to the umbrella column, then to the rain row):

```diagram
{"type":"matrix","title":"Joint distribution P(weather, umbrella)","rows":["rain","no rain","total"],"cols":["umbrella","no umbrella","total"],"digits":2,"values":[[0.25,0.05,0.3],[0.1,0.6,0.7],[0.35,0.65,1.0]],"hl":[[0,0],[2,0]],"caption":"Given umbrella, the umbrella column becomes the whole world: P(rain | umbrella) = 0.25 / 0.35."}
```

$$
P(\text{rain} \mid \text{umbrella}) = \frac{0.25}{0.35} \approx 0.714, \qquad P(\text{umbrella} \mid \text{rain}) = \frac{0.25}{0.30} \approx 0.833
$$

The two are different. Confusing \( P(A \mid B) \) with \( P(B \mid A) \) is one of the most common reasoning errors there is.

Rearranging gives the **product rule**: \( P(A \cap B) = P(A \mid B)\,P(B) = P(B \mid A)\,P(A) \).

## Bayes' theorem

Set the two forms of the product rule equal and divide by \( P(E) \):

$$
P(H \mid E) = \frac{P(E \mid H)\, P(H)}{P(E)}, \qquad P(E) = P(E \mid H)P(H) + P(E \mid \neg H)P(\neg H)
$$

> [!DEF] Likelihood
> How probable the observed evidence or data would be if a particular hypothesis or parameter value were true, \( P(E \mid H) \); viewed as a function of the hypothesis with the data fixed, it is not itself a probability distribution over hypotheses.

| Term | Name | Meaning |
|---|---|---|
| \( P(H) \) | prior | belief in hypothesis \( H \) before seeing evidence |
| \( P(E \mid H) \) | likelihood | how probable the evidence \( E \) is if \( H \) is true |
| \( P(H \mid E) \) | posterior | updated belief after the evidence |
| \( P(E) \) | evidence | total probability of the evidence, the normaliser |

In words: **posterior is proportional to likelihood times prior**.

> [!ANALOGY]
> A detective with a suspect list. The prior is how plausible each suspect was before the clue. The likelihood is how well the clue (muddy boots) fits each suspect's story. The posterior re-weights the list by "fits the clue" and renormalises. A clue that fits everyone (most people own boots) barely moves the list; a clue that fits one person strongly moves it a lot.

## Worked example: a medical test

A disease affects 1% of people. A test detects it 90% of the time when present (sensitivity). It gives a false positive 5% of the time when absent. You test positive. What is the chance you have the disease?

| Quantity | Value |
|---|---|
| \( P(D) \), prior | 0.01 |
| \( P(+ \mid D) \), likelihood | 0.90 |
| \( P(+ \mid \neg D) \), false positive rate | 0.05 |
| \( P(+) = 0.90 \cdot 0.01 + 0.05 \cdot 0.99 \) | \( 0.009 + 0.0495 = 0.0585 \) |
| \( P(D \mid +) = 0.009 / 0.0585 \) | \( \approx 0.154 \) |

Only about **15%**, despite a "90% accurate" test.

## The same thing with natural frequencies

Imagine 10,000 people and press Next:

```diagram
{"type":"tree","title":"10,000 people, one test","root":{"id":"all","label":"10,000","children":[{"id":"sick","label":"100 sick","edge":"1%","children":[{"id":"tp","label":"90 +","edge":"90%"},{"id":"fn","label":"10 −","edge":"10%"}]},{"id":"healthy","label":"9,900 healthy","edge":"99%","children":[{"id":"fp","label":"495 +","edge":"5%"},{"id":"tn","label":"9,405 −","edge":"95%"}]}]},"caption":"The 5% false positives of a huge healthy group swamp the 90% true positives of a tiny sick group.",
 "steps":[
  {"hl":["all"],"note":"Start with a population, not with percentages."},
  {"hl":["sick","healthy"],"note":"The prior splits it: 1% sick, 99% healthy."},
  {"hl":["tp","fn","fp","tn"],"note":"The test splits each branch: 90% of the sick and 5% of the healthy test positive."},
  {"hl":["tp","fp"],"ok":["tp"],"dim":["fn","tn"],"note":"Keep only positives: 90 + 495 = 585. Sick among them: 90 / 585 ≈ 15.4%."}]}
```

> [!DEF] Base-rate fallacy
> The reasoning error of judging how likely something is from the strength of the evidence alone while ignoring how common it was to begin with (the prior), which badly overestimates rare events.

The false positives from the huge healthy group swamp the true positives from the small sick group. Ignoring the prior is called the **base-rate fallacy**.

```diagram
{"type":"plot","title":"Posterior P(D | +) as a function of the prior","x":[0,0.3],"y":[0,1],"xlabel":"prior P(D)","ylabel":"posterior","series":[{"label":"FPR 5%","fn":"0.9*x/(0.9*x + 0.05*(1 - x))"},{"label":"FPR 1%","fn":"0.9*x/(0.9*x + 0.01*(1 - x))","style":"dashed"}],"marks":[{"at":[0.01,0.154],"label":"1% → 15%"}],"caption":"Same test, different populations: rare conditions need very low false-positive rates."}
```

> [!DEF] Precision
> For a classifier, the fraction of the items it flags as positive that really are positive; it differs from recall, the fraction of all real positives that the classifier manages to flag.
> *Example:* flag 100 transactions, 9 of them truly fraud: precision 9%.

> [!KEY] Base rates and ML metrics
> This is exactly why **precision** collapses on imbalanced data. Precision is \( P(\text{fraud} \mid \text{flagged}) \), a posterior. A fraud model with 99% recall and a 1% false positive rate, on data with 0.1% fraud, has precision \( \frac{0.99 \cdot 0.001}{0.99 \cdot 0.001 + 0.01 \cdot 0.999} \approx 9\% \): about 10 legitimate transactions flagged for every fraud.

## Bayes for classification

A classifier wants \( P(\text{class} \mid x) \). Bayes rewrites it:

$$
P(\text{class} \mid x) \propto P(x \mid \text{class})\, P(\text{class})
$$

- **Discriminative** models (logistic regression, neural nets) learn \( P(\text{class} \mid x) \) directly.
- **Generative** models (Naive Bayes, Gaussian discriminant analysis) learn \( P(x \mid \text{class}) \) and \( P(\text{class}) \), then apply Bayes.

Spam preview: if 40% of email is spam (prior), and the word "free" appears in 50% of spam but 5% of ham:

$$
P(\text{spam} \mid \text{free}) = \frac{0.5 \cdot 0.4}{0.5 \cdot 0.4 + 0.05 \cdot 0.6} = \frac{0.20}{0.23} \approx 0.87
$$

> [!MATH] The odds form: how evidence multiplies belief
> Divide Bayes for \( H \) by Bayes for \( \neg H \); \( P(E) \) cancels:
> $$ \frac{P(H \mid E)}{P(\neg H \mid E)} = \frac{P(E \mid H)}{P(E \mid \neg H)} \cdot \frac{P(H)}{P(\neg H)} $$
> Posterior odds = likelihood ratio \( \times \) prior odds. Medical test: prior odds \( 1:99 \), likelihood ratio \( 0.9/0.05 = 18 \), posterior odds \( 18:99 \), probability \( 18/117 \approx 0.154 \). Independent pieces of evidence multiply their ratios; in logs they add. That is precisely what logistic regression and Naive Bayes compute: a logit is a sum of log-likelihood-ratio contributions plus the log prior odds.

## Bayesian vs frequentist (brief)

Frequentists treat parameters as fixed unknowns and probability as long-run frequency. Bayesians treat parameters as uncertain, with a prior distribution updated by data into a posterior. Practical ML mostly fits single best parameters, but ideas like L2 regularisation have a Bayesian reading: it is equivalent to a Gaussian prior on the weights.

## Pitfalls

- Ignoring base rates.
- Assuming a prior is irrelevant once you have "a lot" of evidence: with rare events it dominates.

> [!PITFALL] The prosecutor's fallacy
> "If the suspect were innocent, there is only a 1-in-a-million chance the DNA would match, so there is a 1-in-a-million chance they are innocent." This swaps \( P(\text{match} \mid \text{innocent}) \) for \( P(\text{innocent} \mid \text{match}) \). In a city of 10 million, about 10 innocent people match too. Same structure as the medical test.

> [!TRY]
> Simulate the test, confirm the asymmetry, and see the prior's effect.
>
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
>
> n = 1_000_000
> sick = rng.random(n) < 0.01                              # prior 1%
> positive = np.where(sick, rng.random(n) < 0.90,          # sensitivity 90%
>                           rng.random(n) < 0.05)          # false positive rate 5%
> print("P(D | +) simulated:", sick[positive].mean())     # ~0.154
> print("P(+ | D) simulated:", positive[sick].mean())     # ~0.90  (different!)
>
> def posterior(prior, sens, fpr):
>     evidence = sens * prior + fpr * (1 - prior)
>     return sens * prior / evidence
>
> for prior in [0.001, 0.01, 0.1, 0.5]:
>     print(prior, round(posterior(prior, 0.9, 0.05), 3))  # the prior matters a lot
>
> # a second independent positive test: yesterday's posterior is today's prior
> p1 = posterior(0.01, 0.9, 0.05)
> print(round(p1, 3), round(posterior(p1, 0.9, 0.05), 3))  # 0.154 -> 0.766
> print(round(posterior(0.001, 0.99, 0.01), 3))            # fraud example: ~0.09 precision
> ```

> [!DEEP] Sequential updating, conjugate priors, MAP and the L2 connection
> - **Sequential updating.** With conditionally independent evidence, today's posterior is tomorrow's prior: two positive tests take the 1% patient to about 77%. Order does not matter; in log-odds each test adds \( \log 18 \approx 2.89 \).
> - **Conjugate priors.** For a coin with unknown \( p \), a Beta\( (\alpha, \beta) \) prior and \( h \) heads in \( n \) flips give a Beta\( (\alpha + h, \beta + n - h) \) posterior, so the prior acts like extra imaginary flips. How many depends on which estimate you read off: the posterior **mode** (MAP) \( (h + \alpha - 1)/(n + \alpha + \beta - 2) \) counts \( \alpha - 1 \) imaginary heads and \( \beta - 1 \) tails, while the posterior **mean** \( (h + \alpha)/(n + \alpha + \beta) \) counts \( \alpha \) and \( \beta \). Laplace smoothing in Naive Bayes is the posterior mean under a uniform Beta(1, 1) prior: \( (h + 1)/(n + 2) \).
> - **MAP estimation.** The maximum a posteriori estimate maximises \( \log P(\text{data} \mid \theta) + \log P(\theta) \). With a Gaussian prior \( \theta \sim \mathcal{N}(0, \tau^2 I) \), \( \log P(\theta) = -\lVert\theta\rVert^2/(2\tau^2) + \text{const} \): MAP is maximum likelihood plus an L2 penalty with \( \lambda = 1/(2\tau^2) \) (per dataset, relative to the noise scale). A Laplace prior gives L1 (the lasso).
> - **Full Bayesian prediction** averages over the posterior instead of picking one \( \theta \): \( p(y \mid x, D) = \int p(y \mid x, \theta)\, p(\theta \mid D)\, d\theta \). Exact for Gaussian processes; approximated in deep learning by ensembles (Lakshminarayanan et al., 2017), MC dropout (Gal and Ghahramani, 2016) or Laplace approximations.
> - **Calibration.** A classifier's output equals \( P(y \mid x) \) only if it is calibrated; modern deep nets tend to be over-confident (Guo et al., 2017), and temperature scaling is the usual fix. A model trained on balanced data must have its prior corrected (multiply by the new class frequencies and renormalise) before deployment on skewed data.

> [!REMEMBER]
> - \( P(A \mid B) = P(A \cap B)/P(B) \), and \( P(A \mid B) \ne P(B \mid A) \).
> - Posterior \( \propto \) likelihood \( \times \) prior; in odds form, posterior odds = likelihood ratio \( \times \) prior odds.
> - Rare positives plus a small false-positive rate still means mostly false alarms: always ask for the base rate.

### Check yourself
- Write Bayes' theorem and name each term. :: \( P(H \mid E) = P(E \mid H)P(H)/P(E) \): posterior = likelihood times prior over evidence.
- From the rain table, what is \( P(\text{no umbrella} \mid \text{rain}) \)? :: \( 0.05 / 0.30 \approx 0.167 \).
- Why does a 90%-sensitive test give only about 15% posterior with a 1% prior? :: False positives from the large healthy group outnumber true positives from the small sick group.
- What is the difference between a discriminative and a generative classifier? :: Discriminative models learn \( P(y \mid x) \) directly; generative models learn \( P(x \mid y) \) and \( P(y) \) and apply Bayes.
- What is the base-rate fallacy? :: Ignoring the prior probability when interpreting evidence.

### Flashcards
- Conditional probability :: \( P(A \mid B) = P(A \cap B)/P(B) \)
- Product rule :: \( P(A \cap B) = P(A \mid B)\,P(B) \)
- Bayes' theorem :: \( P(H \mid E) = P(E \mid H)\,P(H)/P(E) \)
- Posterior proportionality :: Posterior \( \propto \) likelihood \( \times \) prior.
- Evidence term :: \( P(E) = P(E \mid H)P(H) + P(E \mid \neg H)P(\neg H) \), the normaliser.
- Medical test answer (1% prior, 90% sensitivity, 5% FPR) :: About 15% chance of disease given a positive.
- Base rates and ML :: Rare positive classes make precision low even with good recall and low FPR.
- L2 regularisation, Bayesian view :: Equivalent to a Gaussian prior on the weights (MAP estimation).
- Odds form of Bayes :: Posterior odds = likelihood ratio \( \times \) prior odds.

# Statistics for ML: estimation and maximum likelihood
<!-- mins: 14 | tags: statistics, mle, loss-functions, fisher-information -->

> [!TLDR]
> Statistics runs probability backwards: from data to the parameters that produced it. Maximum likelihood picks the parameters under which the observed data is most probable, and minimising the negative log-likelihood is where the standard losses come from: Gaussian noise gives MSE, Laplace gives MAE, Bernoulli gives binary cross-entropy, categorical gives cross-entropy. Every estimate (including a test accuracy) carries a standard error that shrinks like \( 1/\sqrt{n} \).

> [!DEF] Estimator
> A rule for computing, from a sample of data, a best guess (an estimate) of an unknown quantity of the whole population or of the process that generated the data.
> *Example:* the sample mean is an estimator of the population mean; a test-set accuracy estimates the model's true accuracy.

> [!DEF] Standard error (SE)
> The standard deviation of an estimate across hypothetical repeated samples: the typical distance between the estimate and the true value. For a sample mean it is \( \sigma/\sqrt{n} \).
> *Example:* 90% accuracy on 100 test examples has SE \( \sqrt{0.9 \cdot 0.1 / 100} = 0.03 \).

> [!DEF] Maximum likelihood estimation (MLE)
> A method of fitting parameters by choosing the values under which the observed data would have been most probable, that is, the values that maximise the likelihood (in practice, the log-likelihood).
> *Example:* after 7 heads in 10 flips, the MLE of the heads probability is 0.7.

> [!DEF] Negative log-likelihood (NLL)
> The negative of the logarithm of the probability a model assigns to the observed data; minimising it is the same as maximum likelihood, and most standard loss functions (MSE, cross-entropy) are NLLs under some noise assumption.

## Why this exists

Probability goes from a known distribution to data ("given a fair die, what will I see?"). Statistics goes the other way: from data to the distribution ("given these rolls, is the die fair?"). Training a model is a statistics problem: infer parameters from samples. And the most important idea here, **maximum likelihood**, explains where the standard loss functions come from.

## Describing data

**Mean** \( \bar{x} = \frac{1}{n}\sum_{i=1}^{n} x_i \): the balance point. Sensitive to outliers.

> [!DEF] Median
> The middle value of a dataset once it is sorted (the average of the two middle values when the count is even); unlike the mean, it barely moves when a few extreme values are added.

**Median**: the middle value when sorted. Robust to outliers.

```diagram
{"type":"array","title":"Salaries (thousands): one outlier","rows":[{"label":"x","cells":[30,32,35,38,500],"bad":[4],"ok":[2],"marks":{"2":"median 35"}}],"caption":"Mean = 635 / 5 = 127, far from every typical value; the median, 35, does not care."}
```

> [!DEF] Mean absolute error (MAE)
> A loss for predicting numbers: the average, over all samples, of the absolute difference between the true value and the prediction; because errors count linearly rather than squared, outliers influence it far less than MSE.

Worked: salaries \( [30, 32, 35, 38, 500] \) (in thousands). Mean \( = 635/5 = 127 \). Median \( = 35 \). One outlier moves the mean far away from every typical value. This is also why MAE (median-like) is more robust than MSE (mean-like) as a loss.

**Variance and standard deviation**: average squared distance from the mean, and its square root. For a sample you divide by \( n - 1 \) instead of \( n \) (Bessel's correction) to get an unbiased estimate of the population variance:

$$
s^2 = \frac{1}{n - 1}\sum_{i=1}^{n} (x_i - \bar{x})^2
$$

In NumPy, `x.var()` divides by \( n \) (`ddof=0`); `x.var(ddof=1)` divides by \( n - 1 \). pandas defaults to `ddof=1`.

> [!MATH] Why \( n - 1 \)
> The deviations are measured from \( \bar{x} \), which was fitted to the same data, so they are slightly too small. Write \( \sum_i (x_i - \bar{x})^2 = \sum_i (x_i - \mu)^2 - n(\bar{x} - \mu)^2 \). Take expectations: \( n\sigma^2 - n \cdot \frac{\sigma^2}{n} = (n - 1)\sigma^2 \). Dividing by \( n - 1 \) makes the estimate unbiased. One "degree of freedom" was spent estimating the mean.

**Correlation** (Pearson, from −1 to 1) measures linear association between two variables. Correlation is not causation, and zero correlation does not mean no relationship (it can be non-linear).

## Samples and populations

Your dataset is a **sample** from an unknown **population** (the data distribution). Anything you compute on it (a mean, a model's accuracy) is an **estimate** with uncertainty.

The **standard error** of a sample mean is \( \sigma/\sqrt{n} \): the typical distance between your estimate and the truth. It shrinks with the square root of the sample size.

Worked: a model gets 90% accuracy on a test set of 100 examples. Accuracy is a mean of Bernoulli outcomes, so:

$$
\text{SE} = \sqrt{\frac{p(1 - p)}{n}} = \sqrt{\frac{0.9 \cdot 0.1}{100}} = 0.03, \qquad \text{rough 95\% interval: } 0.90 \pm 2 \cdot 0.03 = [0.84, 0.96]
$$

With \( n = 10{,}000 \): SE \( = 0.003 \), interval \( [0.894, 0.906] \).

```diagram
{"type":"bars","title":"Standard error of a 90% accuracy","items":[{"label":"n = 100","value":0.03,"note":"±6 points","hl":true},{"label":"n = 1,000","value":0.0095,"note":"±1.9 points"},{"label":"n = 10,000","value":0.003,"note":"±0.6 points"}],"caption":"SE = √(p(1 − p)/n): 100× more test data buys only 10× more precision."}
```

> [!KEY]
> "Model B scored 91% vs model A's 90%" on 100 test examples means nothing: the difference is a third of one standard error. Small test sets give noisy metrics. Before celebrating a gain, compare it to the SE.

## Maximum likelihood estimation (MLE)

Idea: choose the parameters under which the observed data would have been **most probable**.

Coin example. You flip a coin 10 times and see 7 heads. What is the best estimate of \( p = P(\text{heads}) \)? The flips are independent, so the probability of the data is a product:

$$
L(p) = P(\text{data} \mid p) = p^7 (1 - p)^3
$$

| \( p \) | \( L(p) \) |
|---|---|
| 0.5 | \( 0.5^7 \cdot 0.5^3 \approx 0.00098 \) |
| 0.7 | \( 0.7^7 \cdot 0.3^3 \approx 0.00222 \) (largest) |
| 0.9 | \( 0.9^7 \cdot 0.1^3 \approx 0.00048 \) |

```diagram
{"type":"plot","title":"Likelihood of p after 7 heads in 10 flips","x":[0,1],"y":[0,0.0025],"xlabel":"p","ylabel":"L(p)","series":[{"label":"L(p) = p⁷(1 − p)³","fn":"x^7*(1-x)^3"}],"marks":[{"at":[0.5,0.00098],"label":"0.5"},{"at":[0.7,0.00222],"label":"MLE 0.7"},{"at":[0.9,0.00048],"label":"0.9"}],"caption":"The MLE sits at the peak; how sharp the peak is tells you how sure to be.",
 "steps":[
  {"note":"Each p gives the observed data a probability. The peak, p = 0.7, is the maximum likelihood estimate."},
  {"y":[-12,0],"ylabel":"log L(p)","series":[{"label":"log L = 7 log p + 3 log(1 − p)","fn":"7*log(x) + 3*log(1-x)"}],"marks":[{"at":[0.7,-6.11],"label":"same peak, p = 0.7"}],"note":"The log turns the product into a sum and has its maximum in the same place."},
  {"y":[0,1.1],"ylabel":"L(p) / L(0.7)","series":[{"label":"7 of 10 heads","fn":"(x/0.7)^7*((1-x)/0.3)^3"},{"label":"70 of 100 heads","fn":"(x/0.7)^70*((1-x)/0.3)^30"}],"marks":[{"x":0.7}],"note":"10× more data: same peak, much sharper curve. Curvature at the peak = Fisher information = certainty."}]}
```

Products of many small numbers underflow, so take the logarithm (it is increasing, so the maximiser is the same) and turn products into sums:

$$
\log L(p) = 7\log p + 3\log(1 - p), \qquad \frac{d}{dp}\log L = \frac{7}{p} - \frac{3}{1 - p} = 0 \;\Rightarrow\; 7(1 - p) = 3p \;\Rightarrow\; p = 0.7
$$

The MLE is the intuitive answer: the observed fraction. Likewise, the MLE of a Gaussian's mean is the sample mean.

> [!ANALOGY]
> A crime-scene reconstruction. Several stories (parameter values) could explain the evidence. Maximum likelihood picks the story under which this exact evidence was most likely to appear. It does not say the story is certainly true; the sharpness of the peak says how much better it is than its rivals.

Training = MLE: we choose model weights that make the observed labels most probable. Since optimisers *minimise*, we minimise the **negative log-likelihood (NLL)**. Now watch the standard losses fall out.

## MSE comes from Gaussian noise

Assume the target is the model's prediction plus Gaussian noise: \( y = f(x) + \varepsilon \), \( \varepsilon \sim \mathcal{N}(0, \sigma^2) \). Then the density of one observed \( y \) is

$$
p(y \mid x) = \frac{1}{\sigma\sqrt{2\pi}} \exp\!\left(-\frac{(y - f(x))^2}{2\sigma^2}\right), \qquad -\log p(y \mid x) = \frac{(y - f(x))^2}{2\sigma^2} + \log\big(\sigma\sqrt{2\pi}\big)
$$

Summing over the dataset:

$$
\text{NLL} = \frac{1}{2\sigma^2}\sum_{i=1}^{n} \big(y_i - f(x_i)\big)^2 + \text{const}
$$

With \( \sigma \) fixed, minimising NLL is exactly minimising the sum of squared errors. **MSE is maximum likelihood under Gaussian noise.** (If you assume Laplace-distributed noise instead, you get MAE.)

```diagram
{"type":"plot","title":"Negative log-likelihood per residual","x":[-3,3],"y":[0,4.5],"xlabel":"residual r = y − f(x)","ylabel":"loss","series":[{"label":"Gaussian noise → r²/2 (MSE)","fn":"x^2/2"},{"label":"Laplace noise → |r| (MAE)","fn":"abs(x)","style":"dashed"}],"caption":"The squared loss grows quadratically, so one outlier dominates it; the absolute loss grows only linearly."}
```

## Cross-entropy comes from Bernoulli/categorical likelihood

> [!DEF] Binary cross-entropy (BCE)
> The loss for yes/no classification: minus the log of the probability the model gave to the true label, \( -[y\log p + (1 - y)\log(1 - p)] \) for label \( y \in \{0, 1\} \) and predicted probability \( p \) of class 1; it is the negative log-likelihood of a Bernoulli label.
> *Example:* true label 1 and \( p = 0.9 \) gives \( -\ln 0.9 \approx 0.105 \).

Binary classification: the model outputs \( p = P(y = 1 \mid x) \). The Bernoulli probability of the observed label \( y \in \{0, 1\} \) can be written in one line (\( y = 1 \) gives \( p \); \( y = 0 \) gives \( 1 - p \)):

$$
P(y \mid x) = p^{y}(1 - p)^{1 - y}, \qquad -\log P(y \mid x) = -\big[y\log p + (1 - y)\log(1 - p)\big]
$$

That is **binary cross-entropy**. Averaged over the dataset, minimising it is maximum likelihood.

Worked: true label 1. If the model says \( p = 0.9 \), the loss is \( -\ln 0.9 = 0.105 \). If it says \( p = 0.1 \), the loss is \( -\ln 0.1 = 2.303 \). Confidently wrong is punished heavily.

For \( K \) classes the categorical likelihood gives \( -\log p_{\text{correct class}} \): categorical cross-entropy, the loss behind image classifiers and LLMs.

## The takeaway

| Probabilistic model of the labels | Loss = negative log-likelihood |
|---|---|
| Gaussian noise on a real number | MSE |
| Laplace noise | MAE |
| Bernoulli label | binary cross-entropy |
| Categorical label | cross-entropy |

When you see an unfamiliar loss in a paper, ask: "what likelihood is this the negative log of?"

## MLE pitfalls

- Biased samples give biased estimates, no matter how much data you collect.

> [!PITFALL] MLE overfits with little data
> 3 heads in 3 flips gives \( \hat{p} = 1 \), claiming tails is impossible; the log-likelihood of a later tail is \( -\infty \). Priors (MAP estimation) or regularisation fix this; Laplace smoothing in Naive Bayes, \( (h + 1)/(n + 2) \), is the same fix.

> [!TRY]
> Find the MLE by search, measure the standard error, and confirm that MSE picks the Gaussian MLE.
>
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
>
> # MLE for a coin by grid search over p
> heads, n = 7, 10
> ps = np.linspace(0.01, 0.99, 99)
> loglik = heads * np.log(ps) + (n - heads) * np.log(1 - ps)
> print("MLE p:", ps[np.argmax(loglik)])                  # 0.7
>
> # Standard error of accuracy shrinks with test-set size
> for m in [100, 1000, 10000]:
>     accs = (rng.random((2000, m)) < 0.9).mean(axis=1)   # 2000 simulated test sets
>     print(m, "std of measured accuracy:", accs.std().round(4), "theory:", round(np.sqrt(0.09 / m), 4))
>
> # Mean vs median under an outlier
> x = np.array([30, 32, 35, 38, 500])
> print(x.mean(), np.median(x), x.std(), x.std(ddof=1).round(2))
>
> # Gaussian NLL and MSE pick the same best constant prediction
> y = rng.normal(5, 2, size=1000)
> cands = np.linspace(3, 7, 401)
> mse = [np.mean((y - c) ** 2) for c in cands]
> print("best constant by MSE:", cands[np.argmin(mse)].round(2), "sample mean:", y.mean().round(2))
>
> # Curvature of the log-likelihood at the MLE gives the standard error (Fisher information)
> p_hat = 0.7
> obs_info = heads / p_hat**2 + (n - heads) / (1 - p_hat) ** 2   # -d2/dp2 log L
> print(round(1 / np.sqrt(obs_info), 4), round(np.sqrt(p_hat * (1 - p_hat) / n), 4))  # both 0.1449
> ```

> [!DEEP] Fisher information: how sharp the likelihood is
> - **Definition.** For one observation, the score is \( s(\theta) = \frac{\partial}{\partial\theta}\log p(x \mid \theta) \). It has mean zero at the true \( \theta \), and its variance is the Fisher information \( I(\theta) = \mathbb{E}[s^2] = -\mathbb{E}\big[\frac{\partial^2}{\partial\theta^2}\log p(x \mid \theta)\big] \): the expected curvature of the log-likelihood. \( n \) i.i.d. observations carry \( nI(\theta) \).
> - **Bernoulli.** \( \log p = x\log p + (1 - x)\log(1 - p) \) gives \( I(p) = \frac{1}{p(1 - p)} \). So \( 1/(nI) = p(1 - p)/n \): the squared standard error of accuracy is exactly the inverse Fisher information. The sharper peak for 70/100 heads in the stepper above is \( 10\times \) the information.
> - **Asymptotics and the Cramér-Rao bound.** Under regularity conditions the MLE is consistent and asymptotically normal, \( \hat\theta \approx \mathcal{N}\big(\theta, (nI(\theta))^{-1}\big) \), and no unbiased estimator has smaller variance than \( (nI)^{-1} \) (Cramér-Rao). MLE is asymptotically the best you can do. In many dimensions \( I \) is a matrix and the bound is \( I^{-1}/n \).
> - **MLE = KL minimisation.** \( \frac{1}{n}\sum_i \log q_\theta(x_i) \to \mathbb{E}_{p}[\log q_\theta(x)] = -H(p) - \mathrm{KL}(p \Vert q_\theta) \). Maximising likelihood minimises the KL divergence from the data distribution to the model (next lesson).
> - **Fisher in deep learning.** The Fisher matrix is the metric of the natural gradient (Amari, 1998) and the curvature in K-FAC; for exponential-family outputs it equals the Gauss-Newton matrix. Elastic weight consolidation (Kirkpatrick et al., 2017) uses its diagonal to protect weights that were important for an earlier task. Beware the "empirical Fisher" (squared gradients at the observed labels), which is not the Fisher and can mislead (Kunstner et al., 2019).
> - **Bias-variance of estimators.** Mean squared error of an estimator \( = \text{bias}^2 + \text{variance} \). The \( 1/n \) variance estimator is biased but has lower MSE than the \( 1/(n-1) \) one; shrinkage (James-Stein, 1961) beats the sample mean in 3+ dimensions. Unbiased is not the same as best.

> [!REMEMBER]
> - MLE: maximise \( \sum_i \log p(x_i \mid \theta) \); training minimises the negative log-likelihood.
> - Gaussian noise gives MSE, Laplace gives MAE, Bernoulli gives BCE, categorical gives cross-entropy.
> - Every metric is an estimate: SE \( = \sigma/\sqrt{n} \), for accuracy \( \sqrt{p(1 - p)/n} \); the inverse Fisher information sets that floor.

### Check yourself
- Why is the median more robust than the mean? :: An extreme value changes the mean a lot but barely moves the middle value.
- What is the standard error of 80% accuracy measured on 400 examples? :: \( \sqrt{0.8 \cdot 0.2/400} = 0.02 \).
- What is the MLE of \( p \) after 3 heads in 12 flips? :: \( 3/12 = 0.25 \).
- Which noise assumption makes MSE the maximum likelihood loss? :: Additive Gaussian noise with fixed variance.
- Derive binary cross-entropy from the Bernoulli likelihood. :: \( P(y) = p^y(1 - p)^{1 - y} \); the negative log is \( -[y\log p + (1 - y)\log(1 - p)] \).

### Flashcards
- Maximum likelihood estimation :: Choose parameters that make the observed data most probable.
- Why use log-likelihood :: Turns products into sums, avoids underflow, same maximiser.
- MSE and likelihood :: MSE is the negative log-likelihood under Gaussian noise.
- Binary cross-entropy and likelihood :: BCE is the negative log-likelihood of a Bernoulli label.
- MAE and likelihood :: MAE is the negative log-likelihood under Laplace noise.
- Standard error of a mean :: \( \sigma/\sqrt{n} \); for accuracy \( \sqrt{p(1 - p)/n} \).
- Sample variance divisor :: \( n - 1 \) (Bessel's correction); `ddof=1` in NumPy.
- MLE with tiny data :: Overconfident (e.g. \( p = 1 \) after 3/3 heads); fix with priors or smoothing.
- Fisher information :: Expected curvature of the log-likelihood, \( -\mathbb{E}[\partial^2_\theta \log p] \); MLE variance \( \approx 1/(nI) \).

# Information theory: entropy, cross-entropy, KL, softmax
<!-- mins: 14 | tags: information-theory, cross-entropy, softmax, kl -->

> [!TLDR]
> Surprise is \( -\log p \). Entropy is average surprise (uncertainty), cross-entropy is average surprise when you predict with the wrong distribution \( q \), and KL divergence is the gap between them: \( H(p, q) = H(p) + \mathrm{KL}(p \Vert q) \). With one-hot labels, cross-entropy is \( -\log q_{\text{correct}} \), the loss of virtually every classifier and LLM; softmax turns logits into \( q \), and the gradient with respect to the logits is simply \( q - p \).

> [!DEF] Surprise (self-information)
> The amount of information carried by observing an event of probability \( p \), defined as \( -\log p \): zero for a certain event and larger the rarer the event; measured in bits with log base 2, or nats with the natural log.
> *Example:* an event with probability 0.25 carries \( -\log_2 0.25 = 2 \) bits.

> [!DEF] Entropy
> The average surprise of outcomes drawn from a probability distribution, \( H(p) = -\sum_k p_k \log p_k \): a measure of how uncertain the outcome is, and the minimum average number of bits needed to encode it.
> *Example:* a fair coin has entropy 1 bit; a coin that always lands heads has 0.

> [!DEF] Cross-entropy
> The average surprise when outcomes come from a true distribution \( p \) but you score them with a predicted distribution \( q \), \( H(p, q) = -\sum_k p_k \log q_k \); with a one-hot true label it reduces to minus the log of the probability the model gave the correct class, the standard classification loss.

> [!DEF] Kullback-Leibler divergence (KL divergence)
> A measure of how much a predicted distribution \( q \) differs from a true distribution \( p \): the extra average surprise from using \( q \) instead of \( p \), \( \mathrm{KL}(p \Vert q) = H(p, q) - H(p) \). It is never negative, is 0 only when \( q = p \), and is not symmetric.

## Why this exists

Cross-entropy is the loss function for virtually every classifier and every large language model. When an LLM paper reports "loss 2.1" or "perplexity 8", it is speaking information theory. This lesson builds the three key quantities from one idea: surprise.

## Surprise

How surprised should you be when an event with probability \( p \) happens? Requirements: certain events (\( p = 1 \)) cause zero surprise; rarer events cause more; surprises of independent events add (and their probabilities multiply). The function that fits is:

$$
\text{surprise}(p) = -\log p
$$

```diagram
{"type":"plot","title":"Surprise −log₂ p","x":[0.01,1],"y":[0,7],"xlabel":"probability p","ylabel":"bits","series":[{"label":"−log₂ p","fn":"-log(x)/log(2)"}],"marks":[{"at":[1,0],"label":"certain: 0"},{"at":[0.5,1],"label":"1 bit"},{"at":[0.25,2],"label":"2 bits"},{"at":[0.01,6.64],"label":"6.64 bits"}],"caption":"Halving the probability adds exactly one bit of surprise."}
```

| \( p \) | Surprise (base 2) |
|---|---|
| 1 | 0 |
| 0.5 | 1 bit |
| 0.25 | 2 bits |
| 0.01 | 6.64 bits |

Base 2 gives **bits**; the natural log gives **nats**. ML code uses natural logs (nats). The base only changes a constant factor (1 nat \( \approx 1.443 \) bits).

> [!ANALOGY]
> A weather forecast in the desert. "Sunny tomorrow" tells you almost nothing (you expected it): near-zero surprise. "Snow tomorrow" is shocking and carries a lot of information. Information is the resolution of uncertainty, and rare outcomes resolve more of it.

## Entropy: average surprise

The entropy of a distribution \( p \) is its expected surprise:

$$
H(p) = -\sum_k p_k \log p_k
$$

It measures uncertainty: how many bits you need, on average, to encode an outcome.

Worked (base 2):

| Distribution | Entropy |
|---|---|
| fair coin \( (0.5, 0.5) \) | \( -(0.5\log_2 0.5 + 0.5\log_2 0.5) = 1 \) bit |
| biased coin \( (0.9, 0.1) \) | \( -(0.9 \cdot (-0.152) + 0.1 \cdot (-3.322)) = 0.137 + 0.332 = 0.469 \) bits |
| certain \( (1, 0) \) | 0 bits (no uncertainty; \( 0 \log 0 \) is taken as 0) |
| uniform over 4 | 2 bits; uniform over \( K \): \( \log_2 K \) bits (the maximum) |

```diagram
{"type":"plot","title":"Entropy of a coin with P(heads) = p","x":[0,1],"y":[0,1.1],"xlabel":"p","ylabel":"H(p) in bits","series":[{"label":"H(p) = −p log₂ p − (1 − p) log₂(1 − p)","fn":"x <= 0 || x >= 1 ? 0 : -(x*log(x) + (1-x)*log(1-x))/log(2)"}],"marks":[{"at":[0.5,1],"label":"fair: 1 bit"},{"at":[0.9,0.469],"label":"0.9: 0.469 bits"}],"caption":"Uncertainty peaks for the fair coin and vanishes when the outcome is certain."}
```

Entropy is also how decision trees choose splits (information gain), as you will see in the ML foundations track.

## Cross-entropy: surprise when using the wrong distribution

Suppose the truth is \( p \) but you predict with distribution \( q \). Your average surprise, measured with your beliefs \( q \), on outcomes drawn from \( p \):

$$
H(p, q) = -\sum_k p_k \log q_k
$$

It is always at least \( H(p) \), with equality only when \( q = p \). So minimising cross-entropy pushes your model \( q \) towards the truth \( p \).

## Classification: cross-entropy with one-hot labels

In classification, the "true distribution" for one example is one-hot: probability 1 on the correct class. All terms but one vanish. With \( p = (1, 0, 0) \) (true class 0) and the model's prediction \( q = (0.7, 0.2, 0.1) \):

$$
H(p, q) = -1 \cdot \ln 0.7 = 0.357 \text{ nats}; \qquad \text{if the true class were 2: } -\ln 0.1 = 2.303 \text{ nats}
$$

> [!KEY]
> **Cross-entropy loss = \( -\log \) (probability the model gave to the correct answer).** Averaged over the dataset it equals the negative log-likelihood from the previous lesson: the same loss, reached from two directions.

Sanity check you can use on any classifier: at initialisation the model is roughly uniform over \( K \) classes, so the loss should start near \( \ln K \). For 10 classes, \( \ln 10 \approx 2.303 \). If your initial loss is 50, something is broken.

## KL divergence: the extra cost of being wrong

$$
\mathrm{KL}(p \Vert q) = \sum_k p_k \log\frac{p_k}{q_k} = H(p, q) - H(p)
$$

The extra surprise you pay for using \( q \) instead of the truth \( p \). Properties: \( \mathrm{KL} \ge 0 \), equal to 0 only when \( q = p \), and **not symmetric**.

Worked (nats): \( p = (0.5, 0.5) \), \( q = (0.9, 0.1) \).

$$
\mathrm{KL}(p \Vert q) = 0.5\ln\tfrac{0.5}{0.9} + 0.5\ln\tfrac{0.5}{0.1} = -0.294 + 0.805 = 0.511, \qquad \mathrm{KL}(q \Vert p) = 0.9\ln\tfrac{0.9}{0.5} + 0.1\ln\tfrac{0.1}{0.5} = 0.529 - 0.161 = 0.368
$$

Since \( H(p) \) does not depend on the model, minimising cross-entropy and minimising KL give the same model. KL appears explicitly in variational autoencoders, knowledge distillation, and the RLHF penalty that keeps a fine-tuned LLM close to its original.

> [!MATH] Why \( \mathrm{KL} \ge 0 \) (Gibbs' inequality)
> \( \log \) is concave, so Jensen's inequality gives \( \mathbb{E}[\log Y] \le \log \mathbb{E}[Y] \). With \( Y = q_k/p_k \) under \( p \):
> $$ -\mathrm{KL}(p \Vert q) = \sum_k p_k \log\frac{q_k}{p_k} \le \log \sum_k p_k \frac{q_k}{p_k} = \log \sum_k q_k = \log 1 = 0 $$
> Equality needs \( q_k/p_k \) constant, i.e. \( q = p \). Hence \( H(p, q) \ge H(p) \): no model can beat the true distribution's entropy on average.

## Softmax: turning scores into a distribution

> [!DEF] Logit
> A raw, unbounded real-valued score that a classifier outputs for a class before any conversion to probability; a softmax (or, for two classes, a sigmoid) turns logits into probabilities.

A network's last layer outputs arbitrary real numbers, **logits**. Softmax converts them to probabilities: exponentiate (making everything positive) and normalise (making them sum to 1).

$$
\operatorname{softmax}(z)_k = \frac{e^{z_k}}{\sum_j e^{z_j}}
$$

Worked: \( z = (2, 1, 0) \). The exponentials are \( e^2 = 7.389 \), \( e^1 = 2.718 \), \( e^0 = 1.000 \), sum \( 11.107 \), so \( \operatorname{softmax}(z) = (0.665, 0.245, 0.090) \).

Properties: the largest logit gets the largest probability; adding a constant to all logits changes nothing; it is a "soft" version of argmax.

**Numerical stability**: \( e^{1000} \) overflows. Since adding a constant is harmless, subtract the maximum first: \( \operatorname{softmax}(z - \max z) \). Libraries do this for you, and combine log and softmax into a stable `log_softmax`. That is why PyTorch's `CrossEntropyLoss` takes raw logits: never apply softmax yourself before it. The numerical-stability lesson covers the details.

> [!DEF] Softmax temperature
> A positive number \( T \) that divides the logits before softmax, \( \operatorname{softmax}(z/T) \): \( T < 1 \) makes the distribution sharper and more confident, \( T > 1 \) makes it flatter and more random.

**Temperature**: \( \operatorname{softmax}(z/T) \). \( T < 1 \) sharpens the distribution (more confident, greedier LLM sampling); \( T > 1 \) flattens it (more random).

```diagram
{"type":"matrix","title":"softmax(z / T) for z = (2, 1, 0)","rows":["T = 0.5","T = 1","T = 2"],"cols":["class 0","class 1","class 2"],"scale":"heat","digits":3,"values":[[0.867,0.117,0.016],[0.665,0.245,0.09],[0.506,0.307,0.186]],"hl":[[1,0]],"caption":"Low temperature sharpens towards argmax; high temperature flattens towards uniform."}
```

## The beautiful gradient

For softmax followed by cross-entropy, the gradient of the loss with respect to the logits is simply

$$
\frac{\partial L}{\partial z} = q - p
$$

(predicted probabilities minus one-hot truth; derived in the matrix-calculus lesson). With \( z = (2, 1, 0) \) and true class 0: \( q - p = (0.665 - 1, 0.245, 0.090) = (-0.335, 0.245, 0.090) \).

Gradient descent raises the correct logit and lowers the others, in proportion to the error. Clean and never saturating.

## Why not MSE for classification?

With a sigmoid output and MSE, the gradient includes the factor \( \sigma'(z) \), which is near zero when the model is confidently wrong. Example: label 1, logit \( z = -5 \), \( p \approx 0.0067 \).

$$
\text{MSE: } \frac{\partial}{\partial z}(p - 1)^2 = 2(p - 1)\,p(1 - p) \approx -0.013, \qquad \text{CE: } p - 1 \approx -0.993
$$

Cross-entropy is about 75 times stronger: it learns fastest exactly when the model is most wrong.

```diagram
{"type":"plot","title":"Gradient size vs logit when the label is 1","x":[-6,6],"y":[0,1.05],"xlabel":"logit z","ylabel":"|∂L/∂z|","series":[{"label":"cross-entropy: 1 − σ(z)","fn":"1 - sigmoid(x)"},{"label":"MSE on σ(z): 2(1 − σ)σ(1 − σ)","fn":"2*(1-sigmoid(x))*sigmoid(x)*(1-sigmoid(x))","style":"dashed"}],"marks":[{"at":[-5,0.993],"label":"CE: 0.993"},{"at":[-5,0.013],"label":"MSE: 0.013"}],"caption":"Confidently wrong (z = −5): cross-entropy pushes about 75× harder than MSE, whose gradient vanishes."}
```

## LLMs speak cross-entropy

> [!DEF] Perplexity
> The exponential of a language model's average per-token cross-entropy (in nats): roughly the number of equally likely tokens the model is effectively choosing between at each step; lower is better.
> *Example:* a loss of 2.0 nats means perplexity \( e^2 \approx 7.4 \).

A language model predicts a categorical distribution over its vocabulary for the next token. Its training loss is the average cross-entropy, \( -\log q(\text{actual next token}) \), over all positions. **Perplexity** is

$$
\text{PPL} = \exp(\text{average cross-entropy in nats})
$$

the effective number of tokens the model is choosing between. A loss of 2.0 nats means perplexity \( e^2 \approx 7.4 \); a uniform guess over 50,000 tokens has loss \( \ln 50000 \approx 10.8 \).

> [!PITFALL] Comparing losses across tokenizers
> Per-token cross-entropy depends on what a token is. A model with a larger vocabulary has fewer, "bigger" tokens and a higher per-token loss for the same text quality. Compare models with different tokenizers in bits per byte or bits per character, not per-token loss or perplexity.

> [!TRY]
> Compute every quantity in the lesson.
>
> ```python
> import numpy as np
>
> def entropy(p, base=2):
>     p = np.asarray(p, dtype=float); p = p[p > 0]
>     return -(p * np.log(p)).sum() / np.log(base)
>
> print(entropy([0.5, 0.5]), round(entropy([0.9, 0.1]), 3), entropy([0.25] * 4))  # 1.0 0.469 2.0
>
> def softmax(z):
>     z = np.asarray(z, dtype=float)
>     e = np.exp(z - z.max())               # subtract max for stability
>     return e / e.sum()
>
> q = softmax([2.0, 1.0, 0.0])
> print(q.round(3))                          # [0.665 0.245 0.09 ]
> print(softmax([1002.0, 1001.0, 1000.0]).round(3))   # same: shift-invariant, no overflow
>
> def cross_entropy(q, true_idx):
>     return -np.log(q[true_idx])
> print(round(cross_entropy(q, 0), 3), round(cross_entropy(q, 2), 3))  # 0.408 2.408
>
> p = np.array([1.0, 0.0, 0.0])
> print("grad wrt logits:", (q - p).round(3))       # [-0.335  0.245  0.09 ]
>
> kl = lambda p, q: np.sum(p * np.log(p / q))
> a, b = np.array([0.5, 0.5]), np.array([0.9, 0.1])
> print(round(kl(a, b), 3), round(kl(b, a), 3))     # 0.511 0.368  (asymmetric)
> print("H(p,q) = H(p) + KL:", round(-np.sum(a * np.log(b)), 3), round(entropy(a, np.e) + kl(a, b), 3))
> print("initial loss for 10 classes ~", round(np.log(10), 3))
> for T in [0.5, 1, 2]:
>     print(T, softmax(np.array([2.0, 1.0, 0.0]) / T).round(3))
>
> sig = lambda t: 1 / (1 + np.exp(-t)); pz = sig(-5.0)
> print(round(2 * (pz - 1) * pz * (1 - pz), 4), round(pz - 1, 4))   # MSE vs CE gradient
> ```

> [!DEEP] Coding, forward vs reverse KL, and what the loss number means
> - **Shannon's source coding theorem** (1948): no lossless code can use fewer than \( H(p) \) bits per symbol on average, and codes within 1 bit of it exist (Huffman, arithmetic coding). Using a code built for \( q \) on data from \( p \) costs \( H(p, q) \) bits. So an LLM's cross-entropy *is* a compression rate: a model with lower loss compresses text better (Delétang et al., 2024, "Language Modeling Is Compression").
> - **Forward vs reverse KL.** Fitting \( q \) by minimising \( \mathrm{KL}(p \Vert q) \) (what MLE does) is *mass-covering*: \( q \) is penalised wherever \( p > 0 \) but \( q \approx 0 \), so it spreads over all modes. Minimising \( \mathrm{KL}(q \Vert p) \) (variational inference, many RL fine-tuning objectives) is *mode-seeking*: \( q \) is penalised for putting mass where \( p \) is small, so it locks onto one mode.
> - **Mutual information** \( I(X; Y) = \mathrm{KL}\big(p(x, y) \Vert p(x)p(y)\big) = H(X) - H(X \mid Y) \): how much knowing \( Y \) reduces uncertainty about \( X \). Information gain in decision trees is exactly this; contrastive losses (InfoNCE; van den Oord et al., 2018) maximise a lower bound on it.
> - **Label smoothing** (Szegedy et al., 2016) trains against \( (1 - \epsilon) \cdot \text{one-hot} + \epsilon/K \) instead of the one-hot target. The loss can then never reach 0, which stops logits from growing without bound and improves calibration.
> - **Irreducible loss.** Natural text has positive entropy, so even a perfect model has loss \( H(p) > 0 \). Scaling laws (Kaplan et al., 2020; Hoffmann et al., 2022) fit loss \( = E + A/N^\alpha + B/D^\beta \), where \( E \) estimates that entropy floor and the other terms shrink with parameters \( N \) and data \( D \).

> [!INTERVIEW]
> "Why cross-entropy and not MSE for classification?", "What is KL divergence and is it symmetric?", "Why subtract the max in softmax?", and "What is perplexity?" are all common. Knowing that the initial loss should be about \( \ln K \) is a practical debugging signal interviewers like.

> [!REMEMBER]
> - Surprise \( -\log p \); entropy \( H(p) = -\sum p\log p \); cross-entropy \( H(p, q) = -\sum p\log q = H(p) + \mathrm{KL}(p \Vert q) \).
> - Classification loss is \( -\log q_{\text{correct}} \); it should start near \( \ln K \); its gradient on logits is \( q - p \).
> - KL is non-negative and asymmetric; softmax is shift-invariant (subtract the max); perplexity \( = e^{\text{loss}} \).

### Check yourself
- What is the entropy of a fair 8-sided die in bits? :: \( \log_2 8 = 3 \) bits.
- The model assigns probability 0.25 to the correct class. What is the cross-entropy loss in nats? :: \( -\ln 0.25 \approx 1.386 \).
- How are cross-entropy, entropy and KL related? :: \( H(p, q) = H(p) + \mathrm{KL}(p \Vert q) \).
- Why subtract \( \max(z) \) inside softmax? :: To prevent overflow in \( \exp \); softmax is unchanged by adding a constant to all logits.
- What is the gradient of softmax plus cross-entropy with respect to the logits? :: \( q - p \): predicted probabilities minus the one-hot target.

### Flashcards
- Surprise of an event :: \( -\log p \)
- Entropy :: \( H(p) = -\sum p\log p \): expected surprise; maximal for the uniform distribution.
- Cross-entropy :: \( H(p, q) = -\sum p\log q \); with one-hot labels it is \( -\log q_{\text{correct}} \).
- KL divergence :: \( \mathrm{KL}(p \Vert q) = \sum p\log(p/q) = H(p, q) - H(p) \); non-negative and asymmetric.
- Softmax :: \( e^{z_k}/\sum_j e^{z_j} \): logits to probabilities; shift-invariant.
- Expected initial classification loss :: About \( \ln K \) for \( K \) classes (2.303 for 10).
- Perplexity :: \( \exp(\text{average cross-entropy}) \): effective number of choices per token.
- Softmax temperature :: \( \operatorname{softmax}(z/T) \): \( T < 1 \) sharpens, \( T > 1 \) flattens.
- Forward vs reverse KL :: \( \mathrm{KL}(p \Vert q) \) is mass-covering (MLE); \( \mathrm{KL}(q \Vert p) \) is mode-seeking.

# Numerical stability: log-sum-exp, softmax overflow, floating point
<!-- mins: 14 | tags: numerics, floating-point, log-sum-exp, softmax, mixed-precision -->

> [!TLDR]
> Computers store reals as floating point: about 7 significant digits in float32, 3 in float16, 2 to 3 in bfloat16, with hard limits on size. Naive formulas overflow (\( e^{1000} = \infty \)), underflow (\( \log 0 = -\infty \)) or cancel (\( (1 + 10^{-8}) - 1 = 0 \)). The cure is algebra that is exact on paper but safe in hardware: subtract the max (log-sum-exp), work in log space, fuse softmax with cross-entropy, and keep sensitive accumulations in float32.

> [!DEF] Floating-point number
> The way computers store real numbers: a sign, a fixed number of significant binary digits (the mantissa) and a power-of-two scale (the exponent), like scientific notation in base 2. This gives a huge range but limited precision, so most real numbers are rounded to the nearest representable value.
> *Example:* float32 keeps about 7 significant decimal digits and reaches about \( 3.4 \times 10^{38} \).

> [!DEF] Machine epsilon
> The gap between 1 and the next larger number a floating-point format can represent; it sets the format's relative precision, since any result is rounded with a relative error of at most half of it.
> *Example:* about \( 1.2 \times 10^{-7} \) for float32, so \( 1 + 10^{-8} \) rounds back to exactly 1.

> [!DEF] Overflow
> A numerical failure in which a computed result is larger in magnitude than the largest finite value the format can hold, so it becomes infinity.
> *Example:* \( e^{1000} \) gives `inf` in float32 and float64.

> [!DEF] Underflow
> A numerical failure in which a computed result is closer to zero than the smallest value the format can represent, so it is rounded to exactly 0.
> *Example:* multiplying a thousand probabilities of 0.01 gives \( 10^{-2000} \), which becomes 0.

## The problem

The formulas in the previous lessons are correct mathematics. Typed directly into code, several of them fail:

- `np.exp(1000)` is `inf`, so a softmax over logits around 1000 returns `nan`.
- The likelihood of 1000 independent observations, each with probability 0.01, is \( 10^{-2000} \): it rounds to 0, and its log becomes `-inf`.
- In float16, any gradient below about \( 6 \times 10^{-8} \) becomes exactly 0, and any activation above 65,504 becomes `inf`.

One `nan` anywhere poisons every number it touches, and a training run that diverges at step 40,000 is expensive. Numerical stability is knowing why, and the handful of standard rewrites that prevent it.

## The intuition: a ruler with a fixed number of marks

A floating-point number is scientific notation in binary: \( x = \pm\, 1.m \times 2^{e} \). The **exponent** \( e \) sets the scale (how big or small), the **mantissa** \( m \) sets the precision (how many significant digits).

```diagram
{"type":"compare","title":"Floating-point formats used in ML","cols":[{"title":"float32","points":["1 sign, 8 exponent, 23 mantissa bits","max ≈ 3.4e38","ε ≈ 1.2e-7 (about 7 digits)"],"verdict":"Safe default"},{"title":"float16","points":["1, 5, 10 bits","max = 65,504","ε ≈ 9.8e-4; tiny gradients underflow"],"verdict":"Needs loss scaling"},{"title":"bfloat16","points":["1, 8, 7 bits","max ≈ 3.4e38 (float32 range)","ε ≈ 7.8e-3 (2–3 digits)"],"verdict":"Range of fp32, little precision","hl":true}]}
```

> [!ANALOGY]
> A ruler that always has the same number of marks, but which you can zoom. Zoomed in near 1, the marks are \( 10^{-7} \) apart (float32); zoomed out near \( 10^8 \), they are 8 apart. Any value between two marks snaps to the nearest one. Off the ends of the zoom range you get \( \infty \) or 0. Every numerical-stability trick is about keeping your numbers where the marks are dense and the ruler does not end.

The spacing between 1 and the next representable number is **machine epsilon** \( \varepsilon \). Relative rounding error is at most \( \varepsilon/2 \): so \( 1 + x = 1 \) in floating point whenever \( \lvert x \rvert < \varepsilon/2 \).

```diagram
{"type":"bars","title":"Machine epsilon (gap after 1.0)","log":true,"items":[{"label":"float64","value":2.2e-16},{"label":"float32","value":1.19e-07},{"label":"float16","value":0.000977},{"label":"bfloat16","value":0.00781,"hl":true}],"caption":"Relative precision of each format: 1 + x == 1 whenever x is below about ε/2."}
```

## How it works: the three failure modes

> [!DEF] Catastrophic cancellation
> The loss of almost all significant digits that happens when two nearly equal floating-point numbers are subtracted: their matching leading digits cancel, leaving mostly the rounding errors they carried.

| Failure | What happens | Classic example |
|---|---|---|
| Overflow | result exceeds the largest finite value, becomes `inf` | \( e^{89} \) in float32 (limit \( \approx 3.4 \times 10^{38} \), i.e. \( e^{88.7} \)); \( e^{710} \) in float64 |
| Underflow | result is smaller than the tiniest value, becomes 0 | \( e^{-104} \) in float32; products of many probabilities |
| Cancellation | subtracting nearly equal numbers loses all significant digits | \( \mathbb{E}[x^2] - \mathbb{E}[x]^2 \) when the mean is large |

Then `inf - inf`, `0 * inf`, `0 / 0` and `log(negative)` produce `nan`, and `nan` spreads through every later operation.

### Log-sum-exp

> [!DEF] Log-sum-exp trick
> A rewrite for computing \( \log \sum_i e^{z_i} \) safely: subtract the largest value \( m \) before exponentiating and add it back afterwards, \( m + \log \sum_i e^{z_i - m} \). It is mathematically identical but never overflows and never takes the log of 0.

Softmax, log-likelihoods of mixtures, attention and cross-entropy all need

$$
\operatorname{LSE}(z) = \log \sum_{i=1}^{K} e^{z_i}
$$

Pull out the largest logit \( m = \max_i z_i \):

$$
\operatorname{LSE}(z) = \log\Big(e^{m}\sum_i e^{z_i - m}\Big) = m + \log \sum_i e^{z_i - m}
$$

Exact algebra. But now every exponent is \( \le 0 \), so nothing overflows, and the largest term is exactly \( e^0 = 1 \), so the sum is at least 1 and the log never sees 0.

```diagram
{"type":"array","title":"log-sum-exp of z = (1000, 999, 998)","rows":[{"label":"z","cells":[1000,999,998]}],"caption":"Shifting by the max changes nothing mathematically and everything numerically.",
 "steps":[
  {"rows":[{"label":"z","cells":[1000,999,998]}],"note":"Naively, exp(1000) = inf in float32 and float64. The answer is about 1000.41, perfectly representable."},
  {"rows":[{"label":"z","cells":[1000,999,998]},{"label":"exp(z)","cells":["inf","inf","inf"],"bad":[0,1,2]}],"note":"Naive path: every exponential overflows; log(inf) = inf and softmax gives inf/inf = nan."},
  {"rows":[{"label":"z","cells":[1000,999,998],"hl":[0]},{"label":"z − m","cells":[0,-1,-2]}],"note":"Subtract the max m = 1000. Every shifted value is ≤ 0."},
  {"rows":[{"label":"z","cells":[1000,999,998],"hl":[0]},{"label":"z − m","cells":[0,-1,-2]},{"label":"exp","cells":[1,0.368,0.135],"ok":[0]}],"note":"Now exp is in (0, 1], and the largest term is exactly 1, so the sum is at least 1: no overflow, no log(0)."},
  {"rows":[{"label":"z","cells":[1000,999,998],"hl":[0]},{"label":"z − m","cells":[0,-1,-2]},{"label":"exp","cells":[1,0.368,0.135]},{"label":"result","cells":["sum 1.503","log 0.408","m + log = 1000.408"],"ok":[2],"indices":false}],"note":"LSE = m + log Σ exp(z − m) = 1000 + 0.408. Exact algebra, safe arithmetic."}]}
```

> [!MATH] Facts about log-sum-exp
> - **Bounds:** \( \max_i z_i \le \operatorname{LSE}(z) \le \max_i z_i + \log K \). LSE is a "soft maximum".
> - **Gradient:** \( \frac{\partial}{\partial z_k}\operatorname{LSE}(z) = \frac{e^{z_k}}{\sum_j e^{z_j}} = \operatorname{softmax}(z)_k \).
> - **Log-softmax:** \( \log\operatorname{softmax}(z)_k = z_k - \operatorname{LSE}(z) \). For \( z = (1000, 999, 998) \), that is \( (-0.408, -1.408, -2.408) \), with no exponential of anything large ever computed.
> - **Cross-entropy from logits:** \( -\log\operatorname{softmax}(z)_y = \operatorname{LSE}(z) - z_y \). This is what `F.cross_entropy` computes, and why it takes logits.

### Stable sigmoid, log-sigmoid and binary cross-entropy

The same idea for two classes. Computing \( \sigma(z) = 1/(1 + e^{-z}) \) and then \( \log\sigma(z) \) fails for very negative \( z \): \( e^{-z} \) overflows, \( \sigma \) becomes 0, the log becomes \( -\infty \). Rewrite with softplus, \( \operatorname{softplus}(t) = \log(1 + e^{t}) \):

$$
\log \sigma(z) = -\operatorname{softplus}(-z), \qquad \operatorname{softplus}(t) = \max(t, 0) + \log\!\big(1 + e^{-\lvert t \rvert}\big)
$$

The right-hand form only ever exponentiates a non-positive number. Binary cross-entropy from a logit \( z \) and label \( y \in \{0, 1\} \) becomes

$$
\ell(z, y) = \max(z, 0) - zy + \log\!\big(1 + e^{-\lvert z \rvert}\big)
$$

which is exactly what `BCEWithLogitsLoss` implements.

```diagram
{"type":"plot","title":"log σ(z) computed stably","x":[-10,6],"y":[-10.5,0.5],"xlabel":"z","ylabel":"log σ(z)","series":[{"label":"log σ(z) = −softplus(−z)","fn":"-softplus(-x)"},{"label":"asymptote z","fn":"x","style":"dashed"}],"marks":[{"y":0}],"caption":"For very negative z, log σ(z) ≈ z. Computing σ first underflows to 0 (float32 below about z = −88; float16 below about −17), and log(0) = −inf."}
```

Use `np.log1p(t)` for \( \log(1 + t) \) and `np.expm1(t)` for \( e^{t} - 1 \) when \( t \) is tiny: in float32, `log(1 + 1e-8)` is exactly 0 because \( 1 + 10^{-8} \) rounds to 1, while `log1p(1e-8)` is \( 10^{-8} \).

### Work in log space

Multiply probabilities and you underflow; add log-probabilities and you are fine. Sequence likelihoods in LLMs, HMM forward passes, beam-search scores and Naive Bayes all accumulate \( \sum \log p \), and when they must add probabilities (mixtures, marginalising), they use LSE on the logs.

> [!KEY]
> Rewrite, do not clip. Subtracting the max, `log_softmax`, `logsumexp`, `log1p`, softplus and fused losses are exact identities. Clamping values (`np.clip(p, 1e-7, 1)`) hides the symptom and silently biases gradients.

## Worked example: why the cross-entropy input must be logits

Logits \( z = (1000, 999, 998) \), true class 2.

- **Naive:** softmax computes \( e^{1000} = \infty \) three times; \( \infty/\infty = \) `nan`; the loss is `nan` and so is every gradient.
- **Softmax with max-subtraction, then log:** probabilities \( (0.665, 0.245, 0.090) \), loss \( -\ln 0.090 = 2.408 \). Fine here, but if the logits were \( (1000, 999, 800) \) with true class 2, its probability \( e^{-200}/1.37 \approx 10^{-87} \) underflows to 0 in float32 and the loss is \( -\log 0 = \infty \).
- **Fused:** \( \operatorname{LSE}(z) - z_y = 1000.408 - 998 = 2.408 \); for \( (1000, 999, 800) \) it is \( 1000.313 - 800 = 200.313 \), a perfectly finite loss with a perfectly finite gradient \( q - p \).

## Floating-point arithmetic is not real arithmetic

- **Not associative.** In float32, \( (10^8 + 1) - 10^8 = 0 \) but \( (10^8 - 10^8) + 1 = 1 \). Summing the same numbers in a different order (different GPU thread schedules, different batch splits) gives slightly different results: one source of run-to-run nondeterminism.
- **Integers run out.** float32 represents every integer only up to \( 2^{24} = 16{,}777{,}216 \); `float32(16777217)` is 16777216. Never count tokens or steps in float32.
- **Catastrophic cancellation.** Variance via \( \mathbb{E}[x^2] - \mathbb{E}[x]^2 \) for data near \( 10^4 \) subtracts two numbers near \( 10^8 \), where float32 marks are 8 apart. Compute deviations first (\( \mathbb{E}[(x - \bar{x})^2] \)) or use Welford's one-pass algorithm.
- **Small sums swallowed.** Adding \( 10^{-4} \)-sized updates to a weight of size 1 in bfloat16 (\( \varepsilon \approx 0.0078 \)) does nothing at all. This is why optimisers keep a float32 "master" copy of the weights.

> [!PITFALL] Epsilons that vanish in half precision
> Adam's default \( \epsilon = 10^{-8} \) is below float16's smallest positive value (about \( 6 \times 10^{-8} \)), so in pure float16 it rounds to 0 and \( m/(\sqrt{v} + \epsilon) \) can divide by zero. Similar traps: `sqrt(x)` has an infinite gradient at \( x = 0 \) (use `sqrt(x + eps)` for norms), and LayerNorm needs its \( \epsilon \) (typically \( 10^{-5} \)) inside the square root of the variance.

## Mixed precision in practice

> [!DEF] Mixed precision training
> Training a neural network with the bulk of the arithmetic (especially matrix multiplies) in a 16-bit floating-point format for speed and memory, while keeping numerically sensitive parts, such as sums, losses and a master copy of the weights, in float32.

Modern training runs matrix multiplies in 16-bit (2 to 8 times faster on tensor cores, half the memory) and keeps sensitive parts in float32 (Micikevicius et al., 2018):

- **float16** has precision but little range: small gradients underflow. **Loss scaling** multiplies the loss by \( S \) (say \( 2^{16} \)) before backward, so gradients are \( S\times \) larger and representable, then divides by \( S \) before the optimiser step; dynamic scalers lower \( S \) when they see `inf`.
- **bfloat16** has float32's range and little precision: no loss scaling needed, so it is the default for LLM training. Reductions (softmax sums, norms, loss averaging) and the optimiser state stay in float32.
- **Autocast** (`torch.autocast`) applies these rules per operation: matmuls in 16-bit, `softmax`, `log_softmax`, norms and losses in float32.

> [!TRY]
> Trigger every failure mode in NumPy, then fix each one.
>
> ```python
> import numpy as np
> np.seterr(all="ignore")                         # we want to see inf/nan, not warnings
> f32 = np.float32
>
> z = np.array([1000.0, 999.0, 998.0])
> naive = np.exp(z) / np.exp(z).sum()
> print(naive)                                     # [nan nan nan]
>
> def logsumexp(z):
>     m = z.max()
>     return m + np.log(np.exp(z - m).sum())       # every exponent <= 0
> lse = logsumexp(z)
> print(round(lse, 3), (z - lse).round(3))         # 1000.408, log-softmax [-0.408 -1.408 -2.408]
> print(round(logsumexp(np.array([1000.0, 999.0, 800.0])) - 800.0, 3))   # CE for class 2: 200.313
>
> x = f32(-90.0)
> sig = f32(1) / (f32(1) + np.exp(-x))             # exp(90) overflows float32
> print(np.log(sig), -(np.maximum(-x, 0) + np.log1p(np.exp(-np.abs(x)))))  # -inf vs -90.0
>
> print(np.log(f32(1) + f32(1e-8)), np.log1p(f32(1e-8)))   # 0.0 vs 1e-08
> print((f32(1e8) + f32(1)) - f32(1e8), (f32(1e8) - f32(1e8)) + f32(1))   # 0.0 vs 1.0
> print(f32(16777217))                             # 16777216.0
>
> data = (10_000 + np.array([0, 1, 2, 3, 4], dtype=f32)).astype(f32)
> naive_var = np.mean(data * data) - np.mean(data) ** 2
> print(naive_var, np.mean((data - data.mean()) ** 2))   # garbage vs 2.0
>
> print(np.float16(1e-8), np.float16(70000), np.finfo(np.float16).tiny)  # 0.0 inf 6.1e-05
> ```

> [!DEEP] Online softmax, compensated sums, conditioning and 8-bit formats
> - **Online softmax** (Milakov and Gimelshein, 2018). Softmax needs the max before the sum, apparently two passes. Instead keep a running max \( m \) and running sum \( s \); when a new block raises the max to \( m' \), rescale: \( s \leftarrow s\,e^{m - m'} + \sum e^{z_i - m'} \). FlashAttention (Dao et al., 2022) applies this to attention tile by tile, so the \( T \times T \) score matrix is never stored, and the result is still exact.
> - **Compensated summation.** Kahan's algorithm carries a correction term for the low-order bits lost at each addition, making the error of a long sum independent of its length. Pairwise (tree) summation, which NumPy uses, gets \( O(\varepsilon \log n) \) error instead of the naive \( O(\varepsilon n) \).
> - **Stability vs conditioning.** A *problem* is ill-conditioned if small input changes cause large output changes (relative condition number \( \kappa \)); no algorithm can fix that, and you should expect to lose about \( \log_{10}\kappa \) digits. An *algorithm* is backward-stable if its result is the exact answer for a slightly perturbed input. Solving \( Ax = b \) by forming \( A^{-1} \) or the normal equations \( X^\top X \) squares the condition number; QR or Cholesky solves do not (Higham, *Accuracy and Stability of Numerical Algorithms*).
> - **FP8.** Micikevicius et al. (2022) standardised two 8-bit formats: E4M3 (max 448, more precision, for weights and activations) and E5M2 (max 57,344, more range, for gradients). They work only with per-tensor (or per-block) scaling factors, the same idea as loss scaling made systematic; DeepSeek-V3 (2024) trained at scale with fine-grained FP8 scaling.
> - **Stochastic rounding** rounds up or down at random with probabilities proportional to the distances, so tiny updates survive in expectation instead of always rounding away: useful for low-precision weights.
> - **Debugging.** Check `np.isfinite(x).all()` after each stage; in PyTorch, `torch.autograd.detect_anomaly()` reports the operation that first produced `nan` in backward. The first non-finite value, not the last, points to the cause.

> [!REMEMBER]
> - float32 \( \approx \) 7 digits, max \( 3.4 \times 10^{38} \); float16 max 65,504, tiny values underflow; bfloat16 has fp32 range but only 2 to 3 digits.
> - \( \operatorname{LSE}(z) = m + \log\sum e^{z_i - m} \); log-softmax \( = z - \operatorname{LSE}(z) \); pass logits to fused losses, never probabilities.
> - Work in log space, use `log1p`/`expm1`/softplus, avoid subtracting nearly equal numbers, and keep sums and optimiser state in float32.

### Check yourself
- Why does `softmax([1000, 999, 998])` return `nan` when computed naively? :: \( e^{1000} \) overflows to `inf` and `inf / inf` is `nan`.
- Write the log-sum-exp trick. :: \( \log\sum_i e^{z_i} = m + \log\sum_i e^{z_i - m} \) with \( m = \max_i z_i \).
- Why does PyTorch's `CrossEntropyLoss` take logits rather than probabilities? :: It computes \( \operatorname{LSE}(z) - z_y \) directly, which never overflows or takes \( \log 0 \).
- What is the difference between float16 and bfloat16? :: float16 has more precision (10 mantissa bits) but range only to 65,504; bfloat16 has float32's range (8 exponent bits) with only 7 mantissa bits.
- Why is \( \mathbb{E}[x^2] - \mathbb{E}[x]^2 \) a bad way to compute variance? :: It subtracts two large, nearly equal numbers, so rounding error swamps the result (catastrophic cancellation).

### Flashcards
- Machine epsilon :: Gap between 1 and the next float: \( 2^{-23} \approx 1.2 \times 10^{-7} \) (fp32), \( 2^{-10} \) (fp16), \( 2^{-7} \) (bf16).
- Log-sum-exp trick :: \( \operatorname{LSE}(z) = m + \log\sum e^{z_i - m} \), \( m = \max z \): no overflow, no \( \log 0 \).
- Log-softmax :: \( z_k - \operatorname{LSE}(z) \).
- Stable log-sigmoid :: \( \log\sigma(z) = -\operatorname{softplus}(-z) \), softplus computed as \( \max(t, 0) + \log(1 + e^{-\lvert t\rvert}) \).
- BCE with logits :: \( \max(z, 0) - zy + \log(1 + e^{-\lvert z\rvert}) \).
- Catastrophic cancellation :: Subtracting nearly equal numbers destroys significant digits.
- Loss scaling :: Multiply the loss by \( S \) before backward so float16 gradients do not underflow; divide before the update.
- float32 overflow threshold for exp :: \( e^{x} \) is `inf` for \( x \gtrsim 88.7 \) (float64: about 709.8).
- Online softmax :: Running max and rescaled running sum: exact softmax in one pass; the core of FlashAttention.
