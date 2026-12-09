# What machine learning is
<!-- mins: 9 | tags: ml-basics, supervised, unsupervised, reinforcement -->

## The problem

Write a function that decides whether an email is spam. The traditional approach: write rules. "If it contains 'free money', spam. If the sender is in contacts, not spam." This works for a week. Spammers change wording, rules multiply into thousands of brittle special cases, and nobody can maintain them.

Now try: "is there a cat in this image?" Nobody can even write the rules. You know a cat when you see one, but you cannot express it as `if` statements over pixel values.

## The idea: learn the rules from examples

Machine learning flips the process.

```text
Traditional programming:   rules + data      -> answers
Machine learning:          data + answers    -> rules (a model)
```

Instead of writing the function, you write a *family* of functions with adjustable numbers (parameters) and an automatic procedure that picks the numbers which best reproduce known examples. The result, the trained model, is then used on new inputs.

Analogy: you do not teach a child "a dog has four legs, fur, and ...". You point at many dogs and say "dog". The child builds the concept internally. ML does the same, with a lot more examples and a lot less common sense.

## Vocabulary

| Term | Meaning | Example (house prices) |
|---|---|---|
| sample / example / instance | one data point | one house |
| feature / input `x` | a measured property | area, rooms, location |
| label / target `y` | what we want to predict | the sale price |
| model `f` | function mapping x to a prediction `ŷ = f(x)` | `ŷ = w·x + b` |
| parameters / weights | numbers inside the model that are learned | `w`, `b` |
| training / fitting | choosing parameters using data | `model.fit(X, y)` |
| inference / prediction | using the trained model on new data | `model.predict(X_new)` |
| hyperparameter | setting chosen by you, not learned | learning rate, tree depth |

The data is usually a matrix `X` of shape `(n_samples, n_features)` and a vector `y` of length `n_samples`.

## Types of machine learning

**Supervised learning**: every training example has a label. Learn the mapping `x -> y`.

- **Regression**: `y` is a number. Predict a house price, tomorrow's temperature, delivery time.
- **Classification**: `y` is a category. Spam or not (binary), which digit 0–9 (multi-class), which tags apply (multi-label).

**Unsupervised learning**: no labels. Find structure in `X` itself.

- **Clustering**: group similar customers.
- **Dimensionality reduction**: compress 1000 features to 10 while keeping the important variation.
- **Anomaly detection**: flag unusual transactions.

**Self-supervised learning**: labels are created automatically from the data itself. Hide part of the input and predict it. "Predict the next word" (GPT-style LLMs) or "predict the masked word" (BERT). No human labelling, so it scales to trillions of words. This is how foundation models are pretrained.

**Reinforcement learning (RL)**: an agent takes actions in an environment and receives rewards. No correct answer per step; it learns which actions lead to high cumulative reward by trial and error. Game-playing agents, robotics, and RLHF (reinforcement learning from human feedback) used to align chatbots.

**Semi-supervised**: a few labels plus lots of unlabelled data.

```text
                 labels?          learns
supervised       yes (human)      x -> y
unsupervised     no               structure of x
self-supervised  yes (automatic)  predict hidden parts of x
reinforcement    rewards          actions that maximise reward
```

## What a model actually learns

A trained model is a function that captures *statistical patterns* in the training data. It does not "understand"; it interpolates. Consequences:

- It is only as good as its data. Garbage in, garbage out.
- It works on inputs that resemble the training data, and can fail silently on inputs that do not (a model trained on daytime photos may fail at night).
- It will learn any shortcut that predicts the label, including ones you did not intend (a pneumonia detector that learned the hospital's watermark on X-rays).

## When not to use ML

- The rules are known, few and stable (tax calculation, sorting).
- There is no data, or no way to get labels.
- Errors are unacceptable and must be explainable line by line.
- A simple heuristic gets 95% of the value.

A common interview question is "how would you solve X?", and a strong answer often starts with a non-ML baseline.

## Pitfalls and misconceptions

- "More complex models are better." Often a simple model with good features wins, especially on small tabular data.
- "High accuracy on training data means success." Only performance on unseen data matters (generalisation, coming soon).
- "ML and AI are the same." AI is the broad goal; ML is the data-driven approach that dominates it today; deep learning is ML with neural networks.

## Try it

```python
# Rules vs learning on a toy problem: is a point above the line y = 2x + 1?
import numpy as np
from sklearn.linear_model import LogisticRegression

rng = np.random.default_rng(0)
X = rng.uniform(-5, 5, size=(500, 2))            # 500 samples, features (x1, x2)
y = (X[:, 1] > 2 * X[:, 0] + 1).astype(int)     # hidden rule generates the labels

model = LogisticRegression()                     # a family of linear decision rules
model.fit(X, y)                                  # learn the parameters from examples

w = model.coef_[0]; b = model.intercept_[0]
print("learned boundary: x2 =", round(-w[0] / w[1], 2), "* x1 +", round(-b / w[1], 2))  # ~2 and ~1
X_new = np.array([[0.0, 3.0], [1.0, 0.0]])
print(model.predict(X_new))                      # [1 0]: above, below
```

### Interview angle

"Explain ML to a non-technical person" and "supervised vs unsupervised vs reinforcement learning, with examples" are classic openers. Mentioning self-supervised learning as the basis of LLMs shows current knowledge.

### Check yourself
- How does machine learning differ from traditional programming? :: Traditional programming writes rules to produce answers; ML infers the rules (a model) from data and answers.
- Is predicting tomorrow's temperature regression or classification? :: Regression, because the target is a number.
- What makes next-word prediction self-supervised? :: The labels (the next words) come from the data itself; no human labelling is needed.
- What is the difference between a parameter and a hyperparameter? :: Parameters are learned during training; hyperparameters are set by you before training.
- Give one situation where ML is the wrong tool. :: When rules are known and stable, data/labels are unavailable, or every decision must be fully explainable.

### Flashcards
- Machine learning in one line :: Fitting a function's parameters to data so it predicts well on new data.
- Regression vs classification :: Regression predicts a number; classification predicts a category.
- Unsupervised learning :: Finding structure (clusters, low-dimensional representations, anomalies) in unlabelled data.
- Self-supervised learning :: Labels derived automatically from the data, e.g. predicting the next token.
- Reinforcement learning :: An agent learns actions that maximise cumulative reward through interaction.
- Feature vs label :: Feature: measured input property; label: the target to predict.
- Shortcut learning :: A model exploiting spurious patterns that correlate with the label in training data.

# The universal recipe: data, model, loss, optimiser, evaluation
<!-- mins: 9 | tags: ml-basics, training, recipe -->

## Why this exists

There are hundreds of ML algorithms, but almost all of them are built from the same five ingredients. If you can name the five ingredients of any method, you understand its essence and can compare it to others. This is also the skeleton of every training script.

## The five ingredients

```text
1. DATA        examples (X, y), split into train / validation / test
2. MODEL       a family of functions f(x; θ) with parameters θ
3. LOSS        a number L(θ) measuring how wrong f is on the training data
4. OPTIMISER   a procedure that changes θ to reduce L
5. EVALUATION  a metric measured on data the model never trained on
```

Training = "use the optimiser to find the θ in the model family that minimises the loss on the training data". Then evaluation tells you whether that θ generalises.

Analogy: learning archery. Data: practice shots. Model: your stance and aim (adjustable). Loss: distance from the bullseye. Optimiser: the coach's correction after each shot. Evaluation: the competition, with targets you did not practise on.

## The recipe applied to different methods

| Method | Model | Loss | Optimiser |
|---|---|---|---|
| Linear regression | `ŷ = w·x + b` | MSE | gradient descent or closed form |
| Logistic regression | `p = σ(w·x + b)` | binary cross-entropy | gradient descent / L-BFGS |
| Decision tree | nested if/else on features | Gini / entropy / MSE per split | greedy split search |
| k-means | k centroids | sum of squared distances to centroid | alternate assign/update |
| Neural network | layers of `σ(Wx + b)` | cross-entropy / MSE | SGD, Adam via backprop |
| LLM pretraining | transformer | next-token cross-entropy | AdamW on GPUs |

The table shows a key insight: the model and the loss define *what* you want; the optimiser is just *how* you get there.

## Parameters vs hyperparameters

**Parameters** are learned by the optimiser: weights, biases, split thresholds, centroids.

**Hyperparameters** are choices you make before training: learning rate, number of trees, tree depth, regularisation strength, number of clusters, batch size, model size. You choose them by trying values and comparing **validation** performance.

## Generic training loop in pseudocode

```text
initialise θ (randomly or zeros)
repeat for a number of epochs:
    for each mini-batch (X_b, y_b) of training data:
        ŷ = model(X_b; θ)            forward
        L = loss(ŷ, y_b)              score
        g = ∂L/∂θ                     gradient (backprop)
        θ = θ - η * g                 update
    evaluate on validation data; keep the best θ
report final metric on test data once
```

In scikit-learn, everything above is inside `model.fit(X, y)`. In PyTorch you write the loop yourself.

## Loss vs metric

The **loss** is what the optimiser minimises; it must be differentiable (for gradient methods) and well behaved. The **metric** is what you or the business care about, such as accuracy, F1, or revenue.

They are often different. Accuracy is not differentiable (it jumps when a prediction flips), so we train with cross-entropy and report accuracy. Always know which one you are looking at.

## Inductive bias

Every model family makes assumptions about what patterns are likely, called its inductive bias. Linear models assume straight-line relationships. Trees assume axis-aligned, step-like rules. Convolutional networks assume nearby pixels are related and patterns can appear anywhere. kNN assumes similar inputs have similar outputs. Choosing a model is choosing assumptions that match your data.

## The scikit-learn API

scikit-learn makes the recipe uniform across dozens of algorithms:

```python
model = SomeModel(hyperparam=value)   # 2. model family + hyperparameters
model.fit(X_train, y_train)           # 3+4. loss and optimiser run inside
y_pred = model.predict(X_val)         # inference
score = model.score(X_val, y_val)     # 5. default metric (accuracy or R²)
```

Learned parameters end with an underscore: `model.coef_`, `model.intercept_`, `model.feature_importances_`. Preprocessing objects follow the same pattern with `fit` and `transform`.

## Pitfalls

- Evaluating on training data: the model has seen the answers. Always hold data out.
- Optimising the wrong loss for the goal (e.g. MSE when large errors are rare but costly, or when the target is heavily skewed).
- Tuning hyperparameters on the test set: the test score then becomes optimistic.

## Try it

```python
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LinearRegression
from sklearn.tree import DecisionTreeRegressor
from sklearn.neighbors import KNeighborsRegressor

rng = np.random.default_rng(0)
X = rng.uniform(0, 10, size=(400, 1))                    # 1. data
y = np.sin(X[:, 0]) * 3 + X[:, 0] + rng.normal(0, 0.5, 400)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.25, random_state=0)

for model in [LinearRegression(),                        # 2. different model families
              DecisionTreeRegressor(max_depth=4),
              KNeighborsRegressor(n_neighbors=10)]:
    model.fit(X_tr, y_tr)                                # 3+4. loss + optimiser inside fit
    print(f"{type(model).__name__:22s} train R2={model.score(X_tr, y_tr):.3f} "
          f"test R2={model.score(X_te, y_te):.3f}")      # 5. evaluate on held-out data
```

The linear model cannot follow the wave (wrong inductive bias); the tree and kNN can.

### Check yourself
- Name the five ingredients of an ML method. :: Data, model, loss, optimiser, evaluation.
- What are the model, loss and optimiser of logistic regression? :: `σ(w·x + b)`, binary cross-entropy, gradient-based optimisation (e.g. L-BFGS or gradient descent).
- Why do we train with cross-entropy but report accuracy? :: Accuracy is not differentiable; cross-entropy is a smooth surrogate the optimiser can use.
- How are hyperparameters chosen? :: By comparing performance on validation data (or cross-validation), never the test set.
- What does the trailing underscore in `model.coef_` signify in scikit-learn? :: A parameter learned during `fit`.

### Flashcards
- The universal ML recipe :: Data, model family, loss, optimiser, evaluation on held-out data.
- Loss vs metric :: Loss is optimised (must be smooth); metric is what you report and care about.
- Inductive bias :: The assumptions a model family makes about which patterns are likely.
- scikit-learn core API :: `fit`, `predict`, `score`; transformers add `transform`.
- Learned attributes in scikit-learn :: End with an underscore, e.g. `coef_`, `feature_importances_`.
- What `fit` hides :: The loss, the optimiser, and the training loop.

# Linear regression from scratch
<!-- mins: 13 | tags: linear-regression, gradient-descent, numpy, sklearn -->

## Why this exists

Linear regression is the "hello world" of ML and still widely used: interpretable, fast, and a strong baseline. More importantly, implementing it from scratch with gradient descent exercises every part of the recipe (model, loss, gradient, update loop) in about 20 lines. Neural networks are this same loop with a bigger model.

## The model

Predict a number as a weighted sum of features plus a bias:

```text
ŷ = w1*x1 + w2*x2 + ... + wd*xd + b = w · x + b
for a whole dataset at once:  ŷ = X @ w + b      X: (n, d), w: (d,), ŷ: (n,)
```

Each weight says "how much does the prediction change when this feature increases by 1, holding the others fixed". The bias is the prediction when all features are 0.

Example: price (in lakhs) = `0.5 * area_sqm + 3 * rooms + 10`. A 100 sqm, 2-room flat: `50 + 6 + 10 = 66`.

## The loss: mean squared error

```text
L(w, b) = (1/n) Σ (ŷ_i - y_i)^2
```

Squaring makes all errors positive, punishes large errors heavily, and is smooth (easy to differentiate). As the statistics track showed, it is the maximum-likelihood loss under Gaussian noise.

## The gradients

From the chain rule (derivative of the square times derivative of the prediction):

```text
residual r = ŷ - y                       shape (n,)
∂L/∂w = (2/n) * Xᵀ @ r                   shape (d,)  (one entry per weight)
∂L/∂b = (2/n) * Σ r                      scalar
```

Shape check: `Xᵀ` is `(d, n)`, `r` is `(n,)`, so the product is `(d,)`, matching `w`. Each weight's gradient is the correlation between its feature and the current errors.

## Worked step by hand

One feature, data `x = [1, 2, 3]`, `y = [3, 5, 7]` (truth: `y = 2x + 1`). Start `w = 0, b = 0`, learning rate `0.1`.

```text
ŷ = [0, 0, 0]       r = ŷ - y = [-3, -5, -7]
L = (9 + 25 + 49) / 3 = 27.67
∂L/∂w = (2/3) * (1*-3 + 2*-5 + 3*-7) = (2/3) * (-34) = -22.67
∂L/∂b = (2/3) * (-15) = -10
w = 0 - 0.1 * (-22.67) = 2.267
b = 0 - 0.1 * (-10)    = 1.0
new ŷ = [3.27, 5.53, 7.80]   new L ≈ 0.33
```

One step took the loss from 27.67 to about 0.33. Repeating converges to `w = 2, b = 1`.

## Full implementation in NumPy

```python
import numpy as np

rng = np.random.default_rng(42)
n, d = 200, 2
X = rng.normal(size=(n, d))                         # features, shape (200, 2)
true_w, true_b = np.array([3.0, -2.0]), 5.0
y = X @ true_w + true_b + rng.normal(0, 0.5, n)     # targets with Gaussian noise

w = np.zeros(d)                                     # parameters start at zero
b = 0.0
lr = 0.1                                            # learning rate
for step in range(200):
    y_hat = X @ w + b                               # forward: predictions (n,)
    r = y_hat - y                                   # residuals (n,)
    loss = np.mean(r ** 2)                          # MSE
    grad_w = (2 / n) * (X.T @ r)                    # (d,)
    grad_b = (2 / n) * r.sum()                      # scalar
    w -= lr * grad_w                                # gradient descent update
    b -= lr * grad_b
    if step % 50 == 0:
        print(f"step {step:3d}  loss {loss:.4f}")

print("learned w:", w.round(3), "b:", round(b, 3))  # close to [3, -2] and 5
```

## The closed-form solution

For linear regression there is also an exact formula (the **normal equation**), obtained by setting the gradient to zero:

```text
w = (Xᵀ X)⁻¹ Xᵀ y      (with a column of 1s appended to X for the bias)
```

In code use `np.linalg.lstsq` rather than an explicit inverse. The closed form costs about `O(n d^2 + d^3)`; gradient descent is preferred when `d` or `n` is huge, or for models with no closed form (almost all others). That is why we learn gradient descent here.

## The scikit-learn way

```python
from sklearn.linear_model import LinearRegression
model = LinearRegression()        # uses a least-squares solver, no learning rate needed
model.fit(X, y)                   # X: (n, d), y: (n,)
print(model.coef_, model.intercept_)   # learned w and b
print(model.predict(X[:3]))       # predictions for the first 3 rows
print(model.score(X, y))          # R² (1.0 is perfect)
```

## Assumptions and limitations

- **Linearity**: the effect of each feature is a straight line. You can still model curves by adding engineered features such as `x^2` or `log(x)`; the model stays linear in the *parameters*.
- **Outliers**: squared loss lets a few extreme points drag the line. Consider Huber loss or MAE.
- **Correlated features** (multicollinearity): individual weights become unstable and uninterpretable, though predictions may be fine. Regularisation (ridge) helps.
- **Feature scale**: gradient descent converges slowly if features have very different scales; standardise first.

## Pitfalls

- Shape bug: `y` of shape `(n, 1)` against `ŷ` of shape `(n,)` broadcasts to `(n, n)`. Keep both 1-D.
- Learning rate too high: the loss grows each step. Try 10x smaller.
- Interpreting weights causally: a weight measures association given the other features, not cause.

## Try it

Run the full NumPy implementation above, then compare with scikit-learn on the same data:

```python
import numpy as np
from sklearn.linear_model import LinearRegression

rng = np.random.default_rng(42)
X = rng.normal(size=(200, 2))
y = X @ np.array([3.0, -2.0]) + 5.0 + rng.normal(0, 0.5, 200)

Xb = np.column_stack([X, np.ones(len(X))])           # append a bias column of 1s
theta, *_ = np.linalg.lstsq(Xb, y, rcond=None)        # closed-form least squares
print("closed form:", theta.round(3))                 # [w1, w2, b]

sk = LinearRegression().fit(X, y)
print("sklearn:   ", sk.coef_.round(3), round(sk.intercept_, 3))
print("R2:", round(sk.score(X, y), 4))
```

All three methods should agree to about 2 decimals.

### Interview angle

Common asks: "derive the gradient of MSE for linear regression", "closed form vs gradient descent: when each?", "what are the assumptions of linear regression?", and "what happens with correlated features?".

### Check yourself
- Write the linear regression model for a batch in matrix form. :: `ŷ = X @ w + b`, with X `(n, d)`, w `(d,)`.
- What is `∂L/∂w` for MSE in matrix form? :: `(2/n) Xᵀ (ŷ - y)`.
- With x = [1, 2], y = [2, 4], w = 0, b = 0, what is `∂L/∂w`? :: `(2/2)(1*-2 + 2*-4) = -10`.
- When would you prefer gradient descent over the normal equation? :: When features or samples are very many (the closed form costs O(d^3) and needs all data in memory) or for models without a closed form.
- How can a linear model fit a curve? :: By adding non-linear features like `x^2`; it remains linear in its parameters.

### Flashcards
- Linear regression model :: `ŷ = w · x + b`; batch form `X @ w + b`.
- MSE gradient (matrix form) :: `∂L/∂w = (2/n) Xᵀ(ŷ - y)`, `∂L/∂b = (2/n) Σ(ŷ - y)`.
- Normal equation :: `w = (XᵀX)⁻¹ Xᵀ y`; compute with `lstsq`, not an explicit inverse.
- Meaning of a linear weight :: Change in prediction per unit increase of that feature, others held fixed.
- Multicollinearity :: Correlated features make individual weights unstable; ridge regularisation helps.
- scikit-learn linear regression :: `LinearRegression().fit(X, y)`; then `coef_`, `intercept_`.
- Linear in parameters :: Features can be non-linear transforms (x², log x) while the model stays linear in w.

# Logistic regression and softmax regression
<!-- mins: 13 | tags: classification, logistic-regression, sigmoid, softmax -->

## Why this exists

Linear regression outputs any real number. For classification we need a probability between 0 and 1 ("82% chance this transaction is fraud"), and a loss that makes sense for yes/no labels. Logistic regression is the simplest correct answer, and it is literally a one-neuron neural network. Its multi-class extension, softmax regression, is exactly the final layer of every classifier and every LLM.

## Why not just use linear regression with 0/1 labels?

You could fit `ŷ = w·x + b` to labels 0 and 1 and threshold at 0.5. Problems: predictions go below 0 and above 1 (not probabilities), and a few extreme but correctly classified points drag the line and move the threshold. We need to squash the output.

## The sigmoid function

```text
σ(z) = 1 / (1 + e^(-z))

z:     -5      -2      0      2      5
σ(z):  0.007   0.119   0.5    0.881  0.993
```

```text
 1.0 |                 ______
     |              .-'
 0.5 |-----------.'-----------
     |        .-'
 0.0 |______.'
      -6        0         6   z
```

It maps any real number to (0, 1), is 0.5 at z = 0, and is smooth.

## The model

```text
z = w · x + b              the "logit": a score, any real number
p = σ(z) = P(y = 1 | x)    probability of the positive class
predict 1 if p ≥ 0.5 (equivalently z ≥ 0), else 0
```

The logit has a meaning: `z = log(p / (1 - p))`, the log-odds. Each weight is the change in log-odds per unit of its feature.

## The decision boundary

The model predicts 1 exactly when `w · x + b ≥ 0`. The boundary `w · x + b = 0` is a straight line in 2-D (a plane / hyperplane in more dimensions). So logistic regression is a **linear classifier**: the probability is non-linear, but the boundary is linear.

```text
x2 |  0  0        1
   |    0   \   1   1        boundary: w1*x1 + w2*x2 + b = 0
   |  0   0  \    1
   |    0     \ 1   1        w points towards the class-1 side
   |___________\_________ x1
```

Example: `w = (1, 1)`, `b = -3`. Boundary `x1 + x2 = 3`. Point `(1, 1)`: `z = -1`, `p = 0.27`, class 0. Point `(2, 2)`: `z = 1`, `p = 0.73`, class 1.

## The loss: binary cross-entropy

```text
BCE = -(1/n) Σ [ y_i log p_i + (1 - y_i) log(1 - p_i) ]
```

For a positive example it is `-log p`; for a negative example `-log(1 - p)`. Confident wrong predictions cost a lot: label 1 with `p = 0.01` costs `4.6`, with `p = 0.99` costs `0.01`.

This is the Bernoulli negative log-likelihood (see the math track), and unlike MSE on a sigmoid it gives a convex problem for logistic regression: one global minimum.

## The gradient: surprisingly familiar

```text
∂L/∂w = (1/n) Xᵀ (p - y)
∂L/∂b = (1/n) Σ (p - y)
```

Same form as linear regression: features times (prediction minus target). The sigmoid's derivative cancels out against the log in the loss.

Worked for one sample: `x = (1, 2)`, `y = 1`, `w = (0.5, -0.25)`, `b = 0`.

```text
z = 0.5*1 - 0.25*2 + 0 = 0       p = σ(0) = 0.5
loss = -log(0.5) = 0.693
p - y = -0.5
∂L/∂w = -0.5 * (1, 2) = (-0.5, -1.0)      ∂L/∂b = -0.5
with lr 1: w = (1.0, 0.75), b = 0.5 -> new z = 3.0, p = 0.95, loss 0.049
```

## From scratch in NumPy

```python
import numpy as np
rng = np.random.default_rng(0)

n = 400
X = np.vstack([rng.normal(-1, 1, size=(n // 2, 2)),   # class 0 cloud around (-1, -1)
               rng.normal(1.5, 1, size=(n // 2, 2))]) # class 1 cloud around (1.5, 1.5)
y = np.r_[np.zeros(n // 2), np.ones(n // 2)]

sigmoid = lambda z: 1 / (1 + np.exp(-z))
w, b, lr = np.zeros(2), 0.0, 0.5
for step in range(300):
    p = sigmoid(X @ w + b)                              # probabilities (n,)
    eps = 1e-12                                         # avoid log(0)
    loss = -np.mean(y * np.log(p + eps) + (1 - y) * np.log(1 - p + eps))
    w -= lr * X.T @ (p - y) / n                         # gradient step on w
    b -= lr * np.mean(p - y)                            # gradient step on b
print("loss", round(loss, 4), "w", w.round(2), "b", round(b, 2))
print("train accuracy", np.mean((p >= 0.5) == y))
```

## Softmax regression (multinomial logistic regression)

For K classes, use one weight vector per class: `W` of shape `(d, K)`, bias `b` of shape `(K,)`.

```text
logits  Z = X @ W + b                 (n, K): one score per class
probs   P = softmax(Z) row-wise       (n, K): rows sum to 1
loss    CE = -(1/n) Σ log P[i, y_i]   probability of the correct class
grad    ∂L/∂W = (1/n) Xᵀ (P - Y)      Y = one-hot labels (n, K)
predict argmax over each row
```

Same pattern again: (prediction minus one-hot target), multiplied by the inputs. With K = 2 it reduces to logistic regression. Swap `X` for the output of a deep network and you have the classification head of a neural net.

## scikit-learn

```python
from sklearn.linear_model import LogisticRegression
clf = LogisticRegression(C=1.0, max_iter=1000)  # C = inverse regularisation strength
clf.fit(X, y)                                   # y can have 2 or more classes
clf.predict_proba(X[:3])                        # (3, K) probabilities
clf.predict(X[:3])                              # class labels
clf.coef_, clf.intercept_                       # learned weights
```

Note: scikit-learn applies L2 regularisation by default. Smaller `C` means stronger regularisation.

## Strengths and limits

Strengths: fast, convex (reliable training), calibrated-ish probabilities, interpretable weights, strong baseline for text with bag-of-words features.

Limits: linear boundary only. For a circular or XOR-shaped class pattern it fails unless you engineer features (like `x1^2 + x2^2` or `x1*x2`), or move to trees, kernels or neural networks.

## Pitfalls

- It is a classifier despite the name "regression".
- 0.5 is not sacred: choose the threshold to fit the cost of errors (covered in metrics).
- With perfectly separable data and no regularisation, weights grow without bound (the loss keeps shrinking towards 0). Regularisation fixes this.
- Features on wildly different scales slow convergence and distort regularisation; standardise.

## Try it

```python
import numpy as np
from sklearn.datasets import load_iris
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split

X, y = load_iris(return_X_y=True)                    # 150 flowers, 4 features, 3 classes
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.3, random_state=0, stratify=y)
clf = LogisticRegression(max_iter=1000).fit(X_tr, y_tr)   # softmax regression for 3 classes
print("test accuracy:", clf.score(X_te, y_te))
print("W shape:", clf.coef_.shape)                   # (3, 4): one weight row per class

Z = X_te[:2] @ clf.coef_.T + clf.intercept_          # logits by hand
P = np.exp(Z - Z.max(axis=1, keepdims=True)); P /= P.sum(axis=1, keepdims=True)
print(P.round(3))
print(clf.predict_proba(X_te[:2]).round(3))          # matches the manual softmax
```

### Interview angle

Classics: "Why is it called regression if it classifies?", "derive the gradient of the log loss", "why not MSE for logistic regression?" (non-convex, vanishing gradients), and "is logistic regression a linear model?" (yes: linear decision boundary).

### Check yourself
- What does the sigmoid output for z = 0, and what does it mean? :: 0.5: equal probability of both classes; the decision boundary.
- What shape is the decision boundary of logistic regression? :: A hyperplane `w·x + b = 0` (a straight line in 2-D).
- Write the BCE gradient with respect to w. :: `(1/n) Xᵀ (p - y)`.
- For softmax regression with d features and K classes, what is the shape of W? :: `(d, K)` (scikit-learn stores it transposed as `(K, d)`).
- What does `C` control in scikit-learn's LogisticRegression? :: Inverse regularisation strength: smaller C means stronger L2 regularisation.

### Flashcards
- Sigmoid :: `σ(z) = 1 / (1 + e^(-z))`, maps reals to (0, 1).
- Logistic regression model :: `p = σ(w·x + b)`; predict 1 when `w·x + b ≥ 0`.
- Logit :: The pre-sigmoid score; equals the log-odds `log(p/(1-p))`.
- Binary cross-entropy :: `-[y log p + (1-y) log(1-p)]`, averaged over samples.
- Logistic regression gradient :: `∂L/∂w = (1/n) Xᵀ(p - y)`: same form as linear regression.
- Softmax regression :: Logits `XW + b`, softmax over classes, cross-entropy loss; gradient `Xᵀ(P - Y)/n`.
- Logistic regression limitation :: Linear decision boundary; needs feature engineering for curved boundaries.

# Loss functions: a catalogue and when to use each
<!-- mins: 11 | tags: loss-functions, mse, mae, huber, cross-entropy, hinge -->

## Why this exists

The loss function defines what "good" means for your model. Two models with the same architecture trained with different losses behave differently: one ignores outliers, another chases them; one gives calibrated probabilities, another only cares about the margin. Choosing the loss is a modelling decision, and reading code requires recognising them.

## Regression losses

Let the error be `e = ŷ - y`.

**Mean squared error (MSE)**: `mean(e^2)`.
Penalises large errors quadratically. Smooth gradient `2e`. Optimal constant prediction: the **mean**. Sensitive to outliers. Maximum likelihood under Gaussian noise.

**Mean absolute error (MAE, L1 loss)**: `mean(|e|)`.
Linear penalty, robust to outliers. Gradient is `±1` regardless of error size (not smooth at 0). Optimal constant prediction: the **median**.

**Huber loss** (smooth L1): quadratic for small errors, linear for large ones, with threshold `δ`:

```text
huber(e) = 0.5 * e^2               if |e| ≤ δ
         = δ * (|e| - 0.5 * δ)     otherwise
```

Best of both: smooth near zero, robust to outliers.

## Worked comparison

Three errors: `1, 2, 10` (the 10 is an outlier). Huber with `δ = 1`.

```text
error    squared    absolute    huber(δ=1)
1        1          1           0.5
2        4          2           1 * (2 - 0.5)  = 1.5
10       100        10          1 * (10 - 0.5) = 9.5
mean     35.0       4.33        3.83
```

Under MSE, the outlier contributes 100 of 105 total: the model will bend over backwards to fix that one point. Under MAE and Huber it contributes proportionally.

Rule of thumb: MSE when large errors are genuinely much worse and data is clean; MAE when outliers are noise; Huber as a robust default. For skewed targets (prices, counts), consider predicting `log(y)`.

## Classification losses

**Binary cross-entropy (BCE, log loss)** for binary labels `y ∈ {0, 1}` and predicted probability `p`:

```text
BCE = -[y log p + (1 - y) log(1 - p)]
```

Produces probabilities; heavily penalises confident mistakes. In PyTorch use `BCEWithLogitsLoss`, which takes the raw logit and applies the sigmoid internally in a numerically stable way.

**Categorical cross-entropy (CE)** for K classes: `-log p_correct`. Used by every multi-class classifier and every LLM. PyTorch `CrossEntropyLoss` takes logits `(B, K)` and integer labels `(B,)`.

**Hinge loss** (SVMs), with labels `y ∈ {-1, +1}` and raw score `s`:

```text
hinge = max(0, 1 - y * s)
```

```text
y*s:     -1     0     0.5    1     2
hinge:    2     1     0.5    0     0
```

Zero loss once a point is on the correct side **with margin** (`y*s ≥ 1`). It does not care how confident beyond that, and does not produce probabilities.

Compare BCE and hinge on a correct but unconfident prediction (`y*s = 0.5`): hinge 0.5; BCE in the same units (`log(1 + e^(-0.5))`) is 0.47. On a very confident correct one (`y*s = 5`): hinge exactly 0; BCE about 0.007, still slightly pushing.

## Other losses you will meet

| Loss | Use |
|---|---|
| Focal loss | Down-weights easy examples; heavy class imbalance (object detection) |
| Weighted cross-entropy | Class imbalance: weight rare classes higher |
| Quantile (pinball) loss | Predict percentiles, e.g. the 90th percentile delivery time |
| KL divergence | Matching distributions: distillation, VAEs |
| Contrastive / triplet / InfoNCE | Learning embeddings: similar pairs close, dissimilar far |
| Dice / IoU loss | Image segmentation |
| Poisson / Tweedie | Count data, insurance claims |

## How to choose

```text
target is a real number      -> MSE (default), MAE/Huber if outliers, quantile for intervals
target is binary             -> BCE (logistic), hinge (SVM)
target is one of K classes   -> cross-entropy
target is several labels     -> BCE per label (multi-label)
imbalanced classes           -> weighted CE or focal loss, plus the right metric
learning similarity          -> contrastive losses
```

## Pitfalls

- Passing probabilities into a loss that expects logits (`CrossEntropyLoss`, `BCEWithLogitsLoss`), or vice versa.
- Using MSE for classification: weak gradients when confidently wrong.
- Loss going down while the metric does not improve: the loss and the business goal may be misaligned.
- `log(0)` in hand-written cross-entropy: clip probabilities to `[1e-7, 1 - 1e-7]`.

## Try it

```python
import numpy as np

e = np.array([1.0, 2.0, 10.0])
def huber(e, d=1.0):
    a = np.abs(e)
    return np.where(a <= d, 0.5 * e**2, d * (a - 0.5 * d))
print("MSE", np.mean(e**2), "MAE", np.mean(np.abs(e)).round(2), "Huber", huber(e).mean().round(2))

# Optimal constant prediction: mean for MSE, median for MAE
y = np.array([1, 2, 3, 4, 100.0])
cands = np.linspace(0, 100, 10001)
best_mse = cands[np.argmin([np.mean((y - c)**2) for c in cands])]
best_mae = cands[np.argmin([np.mean(np.abs(y - c)) for c in cands])]
print("best const MSE:", best_mse, "mean:", y.mean(), "| best const MAE:", best_mae, "median:", np.median(y))

def bce(y, p, eps=1e-7):
    p = np.clip(p, eps, 1 - eps)
    return -(y * np.log(p) + (1 - y) * np.log(1 - p))
print("BCE y=1:", bce(1, np.array([0.99, 0.5, 0.01])).round(3))     # [0.01 0.693 4.605]

ys = np.array([-1.0, 0.0, 0.5, 1.0, 2.0])                            # margins y*s
print("hinge:", np.maximum(0, 1 - ys))                                # [2. 1. 0.5 0. 0.]
print("logistic:", np.log1p(np.exp(-ys)).round(3))
```

### Check yourself
- Which constant prediction minimises MSE, and which minimises MAE? :: The mean minimises MSE; the median minimises MAE.
- Compute the Huber loss (δ = 1) for an error of 3. :: `1 * (3 - 0.5) = 2.5`.
- What is the hinge loss for y = +1 and score s = 0.3? :: `max(0, 1 - 0.3) = 0.7`.
- Why is MAE more robust to outliers than MSE? :: Its penalty grows linearly, so one huge error does not dominate the total.
- Which PyTorch loss should a binary classifier with raw logit outputs use? :: `BCEWithLogitsLoss` (stable sigmoid plus BCE).

### Flashcards
- MSE :: `mean((ŷ - y)^2)`; smooth, outlier-sensitive; optimal constant is the mean.
- MAE :: `mean(|ŷ - y|)`; robust; optimal constant is the median.
- Huber loss :: Quadratic within δ, linear beyond; robust and smooth.
- Binary cross-entropy :: `-[y log p + (1-y) log(1-p)]`; for probabilistic binary classifiers.
- Hinge loss :: `max(0, 1 - y·s)`, labels ±1; zero once the margin is at least 1; used by SVMs.
- Focal loss :: Cross-entropy that down-weights easy examples; for heavy imbalance.
- Quantile loss :: Asymmetric loss to predict a chosen percentile.
- Multi-label classification loss :: Independent BCE per label.

# Generalisation: overfitting, underfitting, bias and variance
<!-- mins: 13 | tags: generalization, overfitting, bias-variance, validation -->

## Why this exists

The goal of ML is not to do well on the training data; a lookup table could do that. The goal is to do well on **new data** from the same source. That ability is called generalisation, and it is the central problem of the entire field. Every technique in the next few lessons (regularisation, cross-validation, ensembles) exists to improve or measure it.

## Train, validation, test

Split your data into three parts with distinct jobs:

```text
|------------ train (60-80%) ------------|-- validation (10-20%) --|-- test (10-20%) --|
  fit parameters                            choose hyperparameters,    final, one-time
                                            early stopping, compare    unbiased estimate
                                            models
```

Analogy: the training set is the textbook exercises, the validation set is the practice exams you use to adjust how you study, the test set is the real exam. If you peek at the real exam while studying, your score stops meaning anything.

The test set should be used **once**, at the end. Every time you make a decision based on a dataset, it stops being an unbiased estimate.

## Underfitting and overfitting

**Underfitting**: the model is too simple to capture the pattern. High error on training *and* validation data.

**Overfitting**: the model is so flexible that it memorises the training data, including its noise. Very low training error, much higher validation error.

```text
    underfit (degree 1)      good fit (degree 3)        overfit (degree 15)
  y|   .   .               y|   . .                   y|  ./\.  /\
   |  ___.---'''            |  .'   '.  .              | / .  \/. \   /
   |.'.  .                  | /       '.'              |/        '../ .
   |__________ x            |__________ x              |__________ x
  misses the curve         follows the trend          chases every noisy point
```

## Learning curves and the U-shape

As model complexity grows, training error keeps falling, while validation error falls then rises:

```text
error
  |\
  | \  .                         . validation error
  |  \   .                  .  '
  |   \     .  .  .   .  '
  |    \          ^
  |     '-.       |  sweet spot
  |        '--.___|___________   training error
  |________________________________ model complexity
     underfit              overfit
```

The diagnosis table:

```text
train error   validation error    diagnosis
high          high                underfitting (high bias)
low           much higher         overfitting (high variance)
low           low, close          good
```

## Bias and variance

Imagine training the same model type on many different random training sets drawn from the same source.

- **Bias**: the error of the *average* model relative to the truth. Systematic error from wrong assumptions (a straight line for a curved relationship).
- **Variance**: how much the learned model changes from one training set to another. Sensitivity to the particular sample, including its noise.

Dartboard picture:

```text
low bias, low variance    high bias, low variance   low bias, high variance   high bias, high variance
       .:.                     .:.                        .    .                 .      .
      (:::)  on target        (   )   tight but          ( .  ⊙ . )             (   ⊙      .)
                              ⊙ off target                scattered               scattered and off
```

For squared error, the expected test error decomposes exactly:

```text
expected error = bias^2 + variance + irreducible noise
```

The noise term comes from randomness in the labels themselves; no model can remove it.

**The trade-off**: simple models have high bias and low variance; flexible models have low bias and high variance. Model selection is choosing the complexity that minimises the sum.

## What to do in each case

| Problem | Remedies |
|---|---|
| High bias (underfit) | More flexible model, more or better features, less regularisation, train longer |
| High variance (overfit) | More training data, regularisation, simpler model, early stopping, ensembling (bagging), data augmentation, dropout |

More data helps variance, not bias: a straight line stays a straight line no matter how many points you give it.

## A modern footnote: double descent

Very large neural networks often have enough parameters to fit the training data perfectly, yet still generalise well; test error can come down again past the "interpolation threshold". This "double descent" does not break the bias-variance intuition for classical models, but it explains why huge models are not automatically overfit. Regularisation and data still matter.

## Pitfalls

- Reporting training accuracy as model quality.
- Using the test set repeatedly while tuning (it becomes a validation set and the final number is optimistic).
- Random splits on time-ordered data: the model "sees the future". Split by time.
- Validation set too small: noisy comparisons between models.

## Try it

```python
import numpy as np
from sklearn.preprocessing import PolynomialFeatures
from sklearn.linear_model import LinearRegression
from sklearn.pipeline import make_pipeline
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error

rng = np.random.default_rng(1)
X = rng.uniform(0, 1, size=(20, 1))
y = np.sin(2 * np.pi * X[:, 0]) + rng.normal(0, 0.2, 20)       # true curve + noise
X_tr, X_va, y_tr, y_va = train_test_split(X, y, test_size=0.5, random_state=0)  # only 10 training points

for degree in [1, 3, 9, 15]:
    model = make_pipeline(PolynomialFeatures(degree), LinearRegression())
    model.fit(X_tr, y_tr)
    tr = mean_squared_error(y_tr, model.predict(X_tr))
    va = mean_squared_error(y_va, model.predict(X_va))
    print(f"degree {degree:2d}: train MSE {tr:.3f}   val MSE {va:.3f}")
# expect: degree 1 underfits (both high), 3 is good, 9 and 15 have tiny train MSE but exploding val MSE
```

### Interview angle

"Explain the bias-variance trade-off" is among the most frequently asked ML questions. Give the definitions, the decomposition, the diagnostic table, and remedies for each side. A common follow-up: "Does adding more data help with high bias?" (No.)

### Check yourself
- What are the roles of the validation and test sets? :: Validation guides choices (hyperparameters, model selection, early stopping); test gives a one-time unbiased final estimate.
- Training error 2%, validation error 25%: what is the diagnosis? :: Overfitting (high variance).
- Training and validation error both 30% on an easy task: diagnosis? :: Underfitting (high bias).
- Write the bias-variance decomposition. :: Expected squared error = bias² + variance + irreducible noise.
- Name three remedies for high variance. :: More data, regularisation, simpler model (also early stopping, bagging, augmentation, dropout).

### Flashcards
- Generalisation :: Performance on unseen data from the same distribution; the real goal of ML.
- Overfitting :: Model fits training noise: low training error, much higher validation error.
- Underfitting :: Model too simple: high training and validation error.
- Bias :: Systematic error from wrong assumptions; error of the average model.
- Variance :: Sensitivity of the learned model to the particular training sample.
- Bias-variance decomposition :: `E[error] = bias² + variance + noise`
- Does more data fix high bias? :: No; it reduces variance. Fix bias with a more flexible model or better features.
- Test set rule :: Use it once at the end; any decision made with it makes it optimistic.

# Regularisation and feature scaling
<!-- mins: 12 | tags: regularization, ridge, lasso, early-stopping, scaling -->

## Why this exists

A flexible model overfits by using extreme parameter values to chase noise: huge positive and negative weights that cancel on the training points but explode in between. Regularisation discourages this by adding a cost for complexity. Separately, features measured in different units (rupees vs years) distort both gradient descent and distance-based models; feature scaling fixes that. Both are routine, and both are frequent interview topics.

## The idea of regularisation

Change the objective from "fit the data" to "fit the data, but keep the model simple":

```text
total loss = data loss + λ * penalty(weights)
λ (lambda) = regularisation strength, a hyperparameter
```

`λ = 0`: no regularisation. Large `λ`: weights forced towards zero, the model becomes simpler (more bias, less variance). You pick `λ` on validation data.

Analogy: a budget. The model may use large weights only if they buy a big reduction in error.

## L2 regularisation (ridge, weight decay)

```text
penalty = Σ w_j^2 = ‖w‖^2
```

Shrinks all weights smoothly towards zero, rarely exactly to zero. Large weights are penalised much more than small ones, so the model spreads importance across correlated features instead of putting huge opposite weights on them.

Effect on gradient descent: the gradient gains a term `2λw`, so each step multiplies the weights by slightly less than 1 before the usual update. That is why in deep learning it is called **weight decay** (AdamW's `weight_decay` argument).

Bayesian reading: equivalent to a Gaussian prior on the weights centred at zero.

## L1 regularisation (lasso)

```text
penalty = Σ |w_j| = ‖w‖_1
```

Pushes many weights to **exactly zero**, producing sparse models: built-in feature selection.

Why exactly zero? The L1 gradient is a constant `±λ` no matter how small the weight is, so it keeps pushing small weights all the way to zero. The L2 gradient `2λw` shrinks as w shrinks, so it never quite reaches zero.

Geometric picture: the L1 constraint region is a diamond with corners on the axes; the error contours usually first touch it at a corner, where some coordinates are zero. The L2 region is a circle, with no corners.

```text
       w2                         w2
       |                          |
      /|\   L1 diamond          .-|-.   L2 circle
     / | \                     /  |  \
 ---<--+-->--- w1          ---(---+---)--- w1
     \ | /                     \  |  /
      \|/  corners on axes      '-|-'   smooth, no corners
       |   -> zeros               |     -> small but non-zero
```

**Elastic net** mixes both: `λ1 ‖w‖_1 + λ2 ‖w‖^2`. Useful with many correlated features.

Note: the bias term is usually not regularised.

## Early stopping

For iteratively trained models (neural networks, gradient boosting), stop training when validation error stops improving and keep the best checkpoint. Fewer steps means weights move less far from their small initial values: an implicit regulariser, and it saves compute. Typical rule: stop after `patience` epochs (e.g. 5) without improvement.

## Other regularisers (preview)

- **Dropout**: randomly zero activations during training so the network cannot rely on any single unit.
- **Data augmentation**: create label-preserving variants (flipped, cropped images) to effectively enlarge the dataset.
- **Limiting complexity**: tree depth, minimum samples per leaf, number of features.
- **Ensembling**: averaging models reduces variance.

## Feature scaling

Two common transforms, applied per feature (column):

```text
standardisation (z-score):  x' = (x - mean) / std        -> mean 0, std 1
min-max normalisation:      x' = (x - min) / (max - min)  -> range [0, 1]
```

Worked: ages `[20, 30, 40]`: mean 30, std (population) 8.165. Standardised: `[-1.22, 0, 1.22]`. Min-max: `[0, 0.5, 1]`.

Standardisation is the default. Min-max is common for bounded inputs like pixel intensities (divide by 255). For data with outliers, a robust scaler (median and interquartile range) is better.

## Why scaling matters for gradient descent

Suppose one feature is area in square feet (around 1000) and another is number of rooms (around 3). The loss surface is then an extremely elongated valley: the gradient for the area weight is huge, for the rooms weight tiny. A learning rate small enough to be stable for area makes rooms learn glacially, and gradient descent zig-zags. After standardisation, the valley is roughly round and the gradient points at the minimum.

## Which models need scaling?

| Needs scaling | Does not need it |
|---|---|
| Gradient-descent models (linear/logistic regression, neural nets) | Decision trees |
| Regularised models (penalty compares weight sizes across features) | Random forests |
| Distance-based models (kNN, k-means, SVM with RBF kernel) | Gradient boosted trees |
| PCA (variance depends on units) | Naive Bayes (mostly) |

Trees split on thresholds of one feature at a time, so monotonic rescaling changes nothing.

## The leakage rule

Fit the scaler (compute mean and std) on the **training set only**, then apply those same numbers to validation and test data. Computing statistics on the full dataset leaks information about the test set into training. scikit-learn `Pipeline` enforces this automatically.

## Pitfalls

- Scaling before splitting (leakage).
- Forgetting to apply the same scaler at inference time in production (training/serving skew).
- Regularising unscaled features: the penalty unfairly targets features with small units (which need large weights).
- Choosing `λ` on the test set.

## Try it

```python
import numpy as np
from sklearn.linear_model import Ridge, Lasso, LinearRegression
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(0)
n, d = 60, 10
X = rng.normal(size=(n, d))
y = 3 * X[:, 0] - 2 * X[:, 1] + 1.5 * X[:, 2] + rng.normal(0, 1, n)  # only 3 useful features

for name, m in [("OLS  ", LinearRegression()), ("Ridge", Ridge(alpha=10)), ("Lasso", Lasso(alpha=0.2))]:
    m.fit(X, y)
    print(name, m.coef_.round(2))        # Lasso sets most useless weights to exactly 0

ages_income = np.array([[25, 300000.0], [35, 900000.0], [45, 600000.0]])
scaler = StandardScaler().fit(ages_income)         # learn mean and std per column
print(scaler.mean_, scaler.scale_.round(1))
print(scaler.transform(ages_income).round(2))      # each column now mean 0, std 1
```

### Interview angle

"L1 vs L2: what's the difference and why does L1 give sparse solutions?" is extremely common. Also: "Which models need feature scaling and why?" and "Where do you fit the scaler?" (training data only).

### Check yourself
- What does increasing λ do to bias and variance? :: Increases bias and decreases variance; weights shrink towards zero.
- Why does L1 produce exact zeros but L2 does not? :: L1's gradient is a constant push regardless of weight size; L2's push shrinks proportionally to the weight.
- Standardise `[2, 4, 6]` using population std. :: Mean 4, std 1.633, giving `[-1.22, 0, 1.22]`.
- Why do decision trees not need feature scaling? :: They split on per-feature thresholds, which monotonic rescaling does not change.
- Why is L2 called weight decay in deep learning? :: Its gradient term shrinks each weight by a constant factor every step.

### Flashcards
- Regularised objective :: `data loss + λ * penalty(weights)`
- L2 / ridge :: Penalty `Σ w²`; shrinks weights smoothly; weight decay; Gaussian prior.
- L1 / lasso :: Penalty `Σ |w|`; drives many weights to exactly zero (feature selection).
- Elastic net :: Combination of L1 and L2 penalties.
- Early stopping :: Stop when validation error stops improving; keep the best checkpoint.
- Standardisation :: `(x - mean) / std` per feature, fitted on training data only.
- Models needing scaling :: Gradient-based, regularised, distance-based models and PCA; trees do not.
- Why scaling speeds up gradient descent :: Turns an elongated loss valley into a round bowl, avoiding zig-zag.

# Cross-validation and data leakage
<!-- mins: 12 | tags: cross-validation, leakage, evaluation, pipeline -->

## Why this exists

A single train/validation split gives one noisy number: a lucky split can make a mediocre model look great. Cross-validation uses the data more efficiently and tells you how much the score varies. Data leakage is the opposite problem: subtle mistakes that let information about the answers sneak into training, producing excellent offline results that collapse in production. Leakage is the most common reason ML projects fail silently.

## k-fold cross-validation

Split the data into k equal folds. Train k times, each time holding out a different fold for validation and training on the other k - 1. Average the k scores.

```text
k = 5
run 1: [VAL][trn][trn][trn][trn]
run 2: [trn][VAL][trn][trn][trn]
run 3: [trn][trn][VAL][trn][trn]
run 4: [trn][trn][trn][VAL][trn]
run 5: [trn][trn][trn][trn][VAL]
score = mean of 5 validation scores (report ± std too)
```

Every sample is used for validation exactly once and for training k - 1 times. Typical k: 5 or 10. Cost: k times the training.

When to use it: small to medium datasets, model selection and hyperparameter tuning. For huge datasets or deep learning, a single large validation split is usually enough (and CV is too expensive).

Note: CV replaces the validation set, not the test set. Keep a final test set aside, or use nested CV.

## CV variants

- **Stratified k-fold**: each fold keeps the class proportions of the full dataset. Default for classification in scikit-learn; essential for imbalanced classes.
- **Group k-fold**: all samples from the same group (patient, user, document) go to the same fold. Prevents the model from recognising the individual rather than learning the pattern.
- **Time series split**: always train on the past, validate on the future (expanding window). Never shuffle time-ordered data.

```text
TimeSeriesSplit
run 1: [trn][VAL]
run 2: [trn][trn][VAL]
run 3: [trn][trn][trn][VAL]
```

- **Leave-one-out**: k = n. Very expensive, high variance; rarely used.

## Data leakage: definition

Leakage happens when the training process has access to information that would not be available at prediction time in the real world. The model learns to exploit it, scores beautifully offline, and fails in production.

## The common leakage mistakes

1. **Preprocessing before splitting.** Fitting a scaler, imputer, PCA, or feature selector on the full dataset, then splitting. Test-set statistics leak into training.
2. **Target leakage.** A feature that is a consequence of the label. Predicting loan default with a feature "number of collection calls"; predicting churn with "account closed date"; Titanic's "lifeboat number" predicting survival.
3. **Time travel.** Random splits on temporal data; features computed with future information (e.g. "average price over the whole month" used for predicting mid-month).
4. **Duplicates or near-duplicates** across train and test (same image resized, same customer twice).
5. **Group leakage.** Multiple samples from the same patient in both train and test.
6. **Tuning on the test set.** Repeatedly checking test scores while making decisions.
7. **Oversampling before splitting.** Copies of the same minority example end up in both train and validation.

Red flag: results that are "too good to be true" (e.g. 99.9% accuracy on a hard problem). Investigate the most important features first; leaked features usually dominate.

## The fix: Pipelines

A scikit-learn `Pipeline` chains preprocessing and model into one estimator. When you cross-validate the pipeline, every preprocessing step is re-fitted on each training fold only.

```python
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_score

pipe = make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000))
scores = cross_val_score(pipe, X, y, cv=5)       # scaler fitted inside each fold
print(scores.mean(), scores.std())
```

## Pitfalls

- Reporting the mean CV score without the std: a difference of 0.5% between models may be noise.
- Using plain KFold with shuffling on time series.
- Doing feature engineering in pandas on the full DataFrame (target encoding, global statistics) before CV.

## Try it

This demonstrates leakage via feature selection on pure noise. There is no real signal, so honest accuracy should be about 50%.

```python
import numpy as np
from sklearn.feature_selection import SelectKBest, f_classif
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_score
from sklearn.pipeline import make_pipeline

rng = np.random.default_rng(0)
X = rng.normal(size=(100, 5000))           # 100 samples, 5000 random features
y = rng.integers(0, 2, size=100)           # random labels: nothing to learn

# WRONG: select the 20 "best" features using ALL labels, then cross-validate
X_sel = SelectKBest(f_classif, k=20).fit_transform(X, y)
leaky = cross_val_score(LogisticRegression(max_iter=1000), X_sel, y, cv=5).mean()

# RIGHT: selection happens inside each training fold
pipe = make_pipeline(SelectKBest(f_classif, k=20), LogisticRegression(max_iter=1000))
honest = cross_val_score(pipe, X, y, cv=5).mean()

print(f"leaky CV accuracy:  {leaky:.2f}")    # far above 0.5: an illusion
print(f"honest CV accuracy: {honest:.2f}")   # around 0.5, the truth
```

### Interview angle

"What is data leakage? Give examples" is a favourite, and "how would you validate a model on time series data?" (time-based splits). Strong candidates mention group leakage and preprocessing inside pipelines.

### Check yourself
- How does 5-fold cross-validation work? :: Split into 5 folds; train 5 times, each time validating on a different fold; average the scores.
- When should you use stratified k-fold? :: For classification, especially with imbalanced classes, to keep class proportions in each fold.
- Why is fitting a scaler before splitting a leak? :: The scaler's statistics include test data, so information about the test set reaches training.
- Give an example of target leakage. :: A feature only known after the outcome, e.g. "collection calls" when predicting loan default.
- How should you split time series data? :: By time: train on earlier periods, validate on later ones; never shuffle.

### Flashcards
- k-fold cross-validation :: Rotate k held-out folds; average k validation scores; report mean and std.
- Stratified k-fold :: Keeps class proportions in each fold.
- Group k-fold :: Keeps all samples of a group (patient, user) in the same fold.
- TimeSeriesSplit :: Train on the past, validate on the future, expanding window.
- Data leakage :: Training uses information unavailable at prediction time; inflated offline results.
- Target leakage :: A feature that is caused by, or computed from, the label.
- Pipeline and leakage :: A Pipeline refits preprocessing on each training fold, preventing leakage.
- Too-good-to-be-true results :: Suspect leakage; inspect the top features first.

# Classification metrics: confusion matrix, precision, recall, ROC
<!-- mins: 14 | tags: metrics, precision, recall, f1, roc-auc, imbalance -->

## Why this exists

"95% accurate" can mean an excellent model or a useless one. If 95% of transactions are legitimate, a model that always says "legitimate" is 95% accurate and catches zero fraud. Choosing the right metric is choosing what "good" means for the problem, and it is asked in nearly every ML interview.

## The confusion matrix

For binary classification, every prediction falls into one of four cells:

```text
                      predicted positive    predicted negative
actual positive       TP (true positive)    FN (false negative)  <- missed
actual negative       FP (false positive)   TN (true negative)
                      ^ false alarm
```

Worked example: a spam filter on 100 emails, 20 of which are actually spam.

```text
                 pred spam   pred ham
actual spam        TP = 15     FN = 5       (20 spam)
actual ham         FP = 10     TN = 70      (80 ham)
```

## The metrics, worked by hand

```text
accuracy    = (TP + TN) / total       = (15 + 70) / 100 = 0.85
precision   = TP / (TP + FP)          = 15 / 25         = 0.60
recall      = TP / (TP + FN)          = 15 / 20         = 0.75
specificity = TN / (TN + FP)          = 70 / 80         = 0.875
FPR         = FP / (FP + TN)          = 10 / 80         = 0.125
F1          = 2 * P * R / (P + R)     = 2*0.6*0.75/1.35 = 0.667
```

In words:

- **Precision**: of the emails we flagged as spam, how many really were? "When the model says yes, can I trust it?"
- **Recall** (sensitivity, true positive rate): of all the real spam, how much did we catch? "Does the model find them all?"
- **F1**: harmonic mean of precision and recall. Harmonic, not arithmetic, so it is low if either one is low (P = 1, R = 0.01 gives F1 ≈ 0.02, not 0.5).

## Which errors cost more?

| Situation | Costly error | Prioritise |
|---|---|---|
| Cancer screening | Missing a sick patient (FN) | Recall |
| Spam filter | Losing a real email to spam (FP) | Precision |
| Fraud detection | Both; investigators have limited time | Precision at a fixed recall, or PR-AUC |
| Search results top 10 | Irrelevant results shown | Precision@k |

## The threshold trade-off

A classifier outputs a score or probability; the threshold (default 0.5) turns it into a decision. Lowering the threshold flags more items: recall rises, precision usually falls. Raising it does the reverse.

```text
threshold   flagged   precision   recall
0.9         few       high        low
0.5         some      medium      medium
0.1         many      low         high
```

Choose the threshold on validation data to match business costs. It is a separate decision from training the model.

## ROC curve and ROC-AUC

Sweep the threshold from high to low and plot **TPR (recall)** against **FPR** at each value.

```text
TPR
 1 |      .-------
   |    .'
   |   /      good model: bows towards the top-left
   |  /  .'
   | / .'     diagonal = random guessing (AUC 0.5)
   |/.'
 0 +------------- FPR
   0             1
```

**ROC-AUC** is the area under that curve: 1.0 perfect, 0.5 random. It has a neat meaning: **the probability that a randomly chosen positive gets a higher score than a randomly chosen negative**. It measures ranking quality, independent of any threshold.

Worked: positive scores `[0.9, 0.8, 0.4]`, negative scores `[0.7, 0.3, 0.2]`. Count the 9 positive-negative pairs where the positive scores higher: 0.9 beats all 3, 0.8 beats all 3, 0.4 beats 0.3 and 0.2 but not 0.7. That is 8 of 9: AUC = 0.889.

## Precision-recall curve and PR-AUC

Plot precision against recall over thresholds. Its area (PR-AUC, or average precision) focuses on the positive class.

Why it matters: with heavy imbalance (1 positive in 1000), ROC-AUC can look great because FPR divides by the huge number of negatives; thousands of false positives still mean a tiny FPR. Precision reveals them. The baseline for PR-AUC is the positive rate (0.001 here), not 0.5.

Rule: **imbalanced data with a focus on the rare class: use PR-AUC (and precision/recall at chosen thresholds), not accuracy, and be careful with ROC-AUC.**

## Class imbalance: what to do

1. Use the right metric (above).
2. Use stratified splits so each split has some positives.
3. Class weights: `class_weight="balanced"` in scikit-learn, or weighted loss, so mistakes on the rare class cost more.
4. Resampling: oversample the minority (or SMOTE) or undersample the majority, **only on the training split**.
5. Tune the decision threshold.
6. Get more positive examples if at all possible.

## Multi-class averaging

Per-class precision/recall are combined by:

- **macro** average: unweighted mean over classes (every class counts equally; highlights rare-class performance),
- **weighted** average: weighted by class frequency,
- **micro** average: pool all TP/FP/FN counts (equals accuracy for single-label multi-class).

## Pitfalls

- Reporting accuracy on imbalanced data.
- Comparing ROC-AUC across datasets with different positive rates and calling it "precision".
- Choosing the threshold on the test set.
- Confusing precision (column-wise: of predicted positives) with recall (row-wise: of actual positives).

## Try it

```python
import numpy as np
from sklearn.metrics import (confusion_matrix, precision_score, recall_score, f1_score,
                             accuracy_score, roc_auc_score, average_precision_score)

y_true = np.array([1] * 20 + [0] * 80)
y_pred = np.array([1] * 15 + [0] * 5 + [1] * 10 + [0] * 70)   # the spam example
print(confusion_matrix(y_true, y_pred, labels=[1, 0]))        # [[15 5] [10 70]]
print(accuracy_score(y_true, y_pred), precision_score(y_true, y_pred),
      recall_score(y_true, y_pred), round(f1_score(y_true, y_pred), 3))  # 0.85 0.6 0.75 0.667

print(roc_auc_score([1, 1, 1, 0, 0, 0], [0.9, 0.8, 0.4, 0.7, 0.3, 0.2]))  # 0.888...

rng = np.random.default_rng(0)                                 # imbalance: 1% positives
y = (rng.random(10000) < 0.01).astype(int)
always_no = np.zeros_like(y)
print("accuracy of always-negative:", accuracy_score(y, always_no))       # ~0.99, useless
scores = rng.normal(size=10000) + 2.0 * y                      # a decent ranking model
print("ROC-AUC", round(roc_auc_score(y, scores), 3),
      "PR-AUC", round(average_precision_score(y, scores), 3))  # ROC looks great, PR much lower
```

### Interview angle

Expect a confusion matrix to compute by hand, "precision vs recall: which matters for X?", "what does ROC-AUC mean?", and "how do you handle class imbalance?". Saying "the probability a random positive outranks a random negative" for AUC is a strong signal.

### Check yourself
- TP = 30, FP = 10, FN = 20. Compute precision, recall, F1. :: Precision 0.75, recall 0.6, F1 = 2*0.75*0.6/1.35 ≈ 0.667.
- For cancer screening, which metric do you prioritise and why? :: Recall, because missing a sick patient (false negative) is the costliest error.
- What does lowering the decision threshold usually do? :: Increases recall and decreases precision.
- What is the probabilistic meaning of ROC-AUC? :: The probability that a random positive is scored higher than a random negative.
- Why prefer PR-AUC on heavily imbalanced data? :: FPR stays tiny even with many false positives because negatives are so numerous; precision exposes them.

### Flashcards
- Precision :: `TP / (TP + FP)`: of predicted positives, the fraction that are correct.
- Recall (TPR, sensitivity) :: `TP / (TP + FN)`: of actual positives, the fraction found.
- F1 score :: Harmonic mean `2PR / (P + R)`; low if either P or R is low.
- False positive rate :: `FP / (FP + TN)`; the ROC x-axis.
- ROC curve :: TPR vs FPR across thresholds; AUC 0.5 is random, 1.0 perfect.
- Accuracy paradox :: On imbalanced data, predicting the majority class gives high accuracy and no value.
- Handling class imbalance :: Right metric, stratification, class weights, resampling on train only, threshold tuning.
- Macro vs weighted average :: Macro treats classes equally; weighted weights by class frequency.

# Regression metrics: MAE, RMSE, R²
<!-- mins: 8 | tags: metrics, regression, rmse, r2 -->

## Why this exists

For regression the prediction is a number, so "right or wrong" does not apply. You need a measure of how far off predictions are, in a form that stakeholders understand and that matches the cost of errors. Different metrics tell different stories about the same predictions.

## The metrics

With residuals `r_i = y_i - ŷ_i`:

```text
MAE   = (1/n) Σ |r_i|                       average absolute error, in target units
MSE   = (1/n) Σ r_i^2                       average squared error, in squared units
RMSE  = sqrt(MSE)                           back in target units, weights large errors
MAPE  = (1/n) Σ |r_i / y_i|                 average percentage error
R²    = 1 - Σ r_i^2 / Σ (y_i - ȳ)^2         fraction of variance explained
```

## Worked example by hand

`y = [3, 5, 7, 9]`, `ŷ = [2, 5, 8, 11]`. Residuals `y - ŷ = [1, 0, -1, -2]`.

```text
MAE   = (1 + 0 + 1 + 2) / 4         = 1.0
MSE   = (1 + 0 + 1 + 4) / 4         = 1.5
RMSE  = sqrt(1.5)                   ≈ 1.225
MAPE  = (1/3 + 0 + 1/7 + 2/9) / 4   ≈ 0.175  (17.5%)
mean y = 6;  SS_tot = 9 + 1 + 1 + 9 = 20;  SS_res = 6
R²    = 1 - 6/20                    = 0.70
```

## Interpreting each

**MAE**: "on average we are off by 1.0 units". Easy to explain, robust to outliers.

**RMSE**: always at least MAE. The gap between them signals the spread of errors: if RMSE is much larger than MAE, a few large errors dominate. Use it when large errors are disproportionately bad.

**R²**: compares your model to the dumbest baseline, always predicting the mean.

- `R² = 1`: perfect.
- `R² = 0`: no better than predicting the mean.
- `R² < 0`: worse than predicting the mean (possible on test data for a bad model).

R² is unitless, so it compares across problems, but a "good" R² depends on the domain: 0.3 can be excellent for predicting human behaviour; 0.95 may be poor for a physics simulation.

**MAPE**: intuitive ("8% off on average"), but explodes when true values are near zero and penalises over-predictions and under-predictions asymmetrically.

## Always compare to a baseline

A metric in isolation means little. "RMSE 50,000 rupees" is only meaningful next to the baseline's RMSE (predict the training mean or median, or a simple heuristic like last week's value). scikit-learn's `DummyRegressor` gives the mean baseline in one line.

## Choosing

```text
explain to business, robust to outliers         -> MAE
large errors are especially costly              -> RMSE
compare model vs mean baseline, unitless        -> R²
relative error matters, targets far from zero   -> MAPE (or a log-based error)
```

The loss used for training does not have to be the metric, but they should be aligned: training with MSE and judging by MAE is common and fine; just know the MSE-trained model aims at the mean, not the median.

## Pitfalls

- R² on training data says little about generalisation.
- RMSE of a log-transformed target is in log units; transform predictions back before reporting.
- Averages hide segments: check error by region, price band, or time period.

## Try it

```python
import numpy as np
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score, mean_absolute_percentage_error
from sklearn.dummy import DummyRegressor

y = np.array([3, 5, 7, 9.0])
y_hat = np.array([2, 5, 8, 11.0])
print(mean_absolute_error(y, y_hat), mean_squared_error(y, y_hat),
      np.sqrt(mean_squared_error(y, y_hat)).round(3), r2_score(y, y_hat),
      round(mean_absolute_percentage_error(y, y_hat), 3))        # 1.0 1.5 1.225 0.7 0.175

base = DummyRegressor(strategy="mean").fit(np.zeros((4, 1)), y)
print("baseline R2:", r2_score(y, base.predict(np.zeros((4, 1)))))  # 0.0
print("negative R2 example:", r2_score(y, [9, 7, 5, 3.0]))          # worse than the mean: -3.0
```

### Check yourself
- Compute MAE and RMSE for residuals `[2, -2, 0, 4]`. :: MAE = 8/4 = 2; MSE = 24/4 = 6, RMSE ≈ 2.449.
- What does R² = 0 mean? :: The model is no better than always predicting the mean of the targets.
- Can R² be negative? :: Yes, on held-out data when the model is worse than predicting the mean.
- What does a large gap between RMSE and MAE indicate? :: A few large errors dominate (errors are spread out / outliers).
- Why can MAPE be misleading? :: It explodes when true values are near zero and is asymmetric.

### Flashcards
- MAE :: Mean absolute error; average miss in target units; robust.
- RMSE :: Square root of MSE; target units; emphasises large errors; always ≥ MAE.
- R² :: `1 - SS_res / SS_tot`: fraction of variance explained relative to the mean baseline.
- MAPE :: Mean absolute percentage error; unstable near zero targets.
- Regression baseline :: Predict the training mean (`DummyRegressor`); compare every model to it.
- Negative R² :: The model is worse than predicting the mean.

# k-nearest neighbours
<!-- mins: 9 | tags: knn, distance, lazy-learning -->

## Why this exists

kNN is the simplest possible learning algorithm and a perfect lens on core ideas: distance, the role of `k` in the bias-variance trade-off, why scaling matters, and the curse of dimensionality. Its modern descendant, approximate nearest-neighbour search over embeddings, powers vector databases and retrieval-augmented generation (RAG).

## The idea

"Tell me who your neighbours are and I will tell you who you are." To predict for a new point:

1. Compute the distance from the new point to every training point.
2. Take the `k` closest.
3. Classification: majority vote of their labels. Regression: average of their targets.

There is no training step beyond storing the data. kNN is a **lazy** (instance-based, non-parametric) learner: all the work happens at prediction time.

## Worked example by hand

Training points (2 features):

```text
red:  R1 (1, 1)   R2 (2, 2)   R3 (3, 1)
blue: B1 (4, 3)   B2 (5, 5)
query Q = (3, 3)
```

Euclidean distances from Q:

```text
B1: sqrt((4-3)^2 + (3-3)^2) = 1.00   blue
R2: sqrt((2-3)^2 + (2-3)^2) = 1.41   red
R3: sqrt((3-3)^2 + (1-3)^2) = 2.00   red
R1: sqrt(4 + 4)             = 2.83   red
B2: sqrt(4 + 4)             = 2.83   blue
```

- k = 1: nearest is B1, predict **blue**.
- k = 3: B1, R2, R3 is 1 blue vs 2 red, predict **red**.

The prediction depends on `k`, which is the key hyperparameter.

## Choosing k: bias vs variance

```text
k = 1      jagged boundary that wraps around every noisy point   low bias, high variance (overfit)
k large    very smooth boundary; k = n predicts the majority class everywhere   high bias (underfit)
```

Pick `k` by cross-validation. Use odd `k` for binary classification to avoid ties. A common refinement is **distance weighting** (`weights="distance"`), where closer neighbours get larger votes.

## Distance metrics

- **Euclidean** (L2): the default straight-line distance.
- **Manhattan** (L1): sum of absolute differences; less dominated by one large difference.
- **Cosine distance** (`1 - cosine similarity`): for text and embeddings, where direction matters more than length.

## Scaling is mandatory

Distances add up differences across features. If income ranges over 100,000s and age over tens, income completely dominates and age is ignored. Standardise features first.

## The curse of dimensionality

In high dimensions, distances stop being informative: the nearest and farthest points end up at almost the same distance, and you need exponentially more data to fill the space. Intuition: to capture 10% of uniformly spread data in a cube, in 1-D you need 10% of the range; in 10-D you need `0.1^(1/10) ≈ 80%` of the range along *each* axis. "Neighbours" are no longer local.

Practical consequence: kNN works on low to moderate dimensions, or on learned embeddings where distances are meaningful by design.

## Cost

Training: O(1) (store data). Prediction: O(n · d) per query by brute force, slow for large n. Speed-ups: KD-trees and ball trees for low dimensions; **approximate nearest neighbour** indexes (HNSW graphs, FAISS, ScaNN) for high-dimensional embeddings, trading a little accuracy for huge speed. These are what vector databases implement.

## Strengths and weaknesses

Strengths: no training, naturally multi-class, adapts to complex boundaries, easy to explain ("these 5 similar cases were...").

Weaknesses: slow and memory-heavy at prediction, needs scaling, suffers in high dimensions, sensitive to irrelevant features, and has no model to inspect.

## Try it

```python
import numpy as np
from sklearn.neighbors import KNeighborsClassifier
from sklearn.datasets import load_wine
from sklearn.model_selection import cross_val_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

# Hand example
X = np.array([[1, 1], [2, 2], [3, 1], [4, 3], [5, 5]])
y = np.array(["red", "red", "red", "blue", "blue"])
q = np.array([3, 3])
d = np.linalg.norm(X - q, axis=1)                  # distances to every point
order = np.argsort(d)
print(d.round(2), y[order[:1]], y[order[:3]])      # k=1 -> blue; k=3 -> blue, red, red (majority red)

# Scaling matters: wine features have very different ranges
Xw, yw = load_wine(return_X_y=True)
raw = cross_val_score(KNeighborsClassifier(5), Xw, yw, cv=5).mean()
scaled = cross_val_score(make_pipeline(StandardScaler(), KNeighborsClassifier(5)), Xw, yw, cv=5).mean()
print(f"unscaled {raw:.3f}  scaled {scaled:.3f}")  # scaling gives a large jump

for k in [1, 5, 15, 51]:
    s = cross_val_score(make_pipeline(StandardScaler(), KNeighborsClassifier(k)), Xw, yw, cv=5).mean()
    print(k, round(s, 3))
```

### Check yourself
- In the worked example, why does k = 1 predict blue but k = 3 red? :: The single nearest point is blue, but two of the three nearest are red.
- What happens with k = 1 and with very large k? :: k = 1 overfits (high variance); very large k underfits, approaching the majority class.
- Why must features be scaled for kNN? :: Distances sum across features, so features with large ranges dominate.
- What is the curse of dimensionality for kNN? :: In high dimensions all points become nearly equidistant, so nearest neighbours stop being meaningful.
- What is the prediction cost of brute-force kNN? :: O(n · d) per query.

### Flashcards
- kNN algorithm :: Find the k closest training points; vote (classification) or average (regression).
- Lazy learner :: Stores data at training time; computation happens at prediction time.
- Effect of k :: Small k: low bias, high variance; large k: high bias, low variance.
- Distance-weighted kNN :: Closer neighbours get larger votes.
- Curse of dimensionality :: In high dimensions distances concentrate and data becomes sparse.
- Approximate nearest neighbour :: Indexes like HNSW/FAISS trade slight accuracy for fast search over embeddings.

# Decision trees
<!-- mins: 13 | tags: decision-trees, gini, entropy, information-gain -->

## Why this exists

Decision trees are the building block of the strongest methods for tabular data (random forests, gradient boosting). On their own they are interpretable: a tree is a flowchart you can read. Understanding how a tree picks a split (impurity and information gain) is a classic interview exercise.

## The idea: twenty questions

A tree asks a sequence of yes/no questions about features, each narrowing down the answer.

```text
                 [income > 50k?]
                 /            \
               no              yes
               /                  \
     [age < 25?]               [debt ratio > 0.4?]
      /       \                  /           \
  reject    review           review        approve
```

Each internal node tests one feature against a threshold. Each leaf holds a prediction: the majority class (classification) or the mean target (regression) of the training samples that reach it.

The boundary this creates is made of axis-aligned rectangles:

```text
x2 |  B  B | A  A
   |  B  B | A  A
   |-------+------    split 2: x2 > 3 (only in the left region)
   |  A  A | A  A
   |_______|_______ x1
        split 1: x1 > 5
```

## How to choose a split: impurity

A good split produces children that are **purer** (more dominated by one class) than the parent. Two common impurity measures for a node with class proportions `p_k`:

```text
Gini    = 1 - Σ p_k^2            0 = pure; 0.5 = 50/50 binary
Entropy = -Σ p_k log2 p_k        0 = pure; 1 bit = 50/50 binary
```

**Information gain** = parent impurity minus the weighted average impurity of the children (weighted by the fraction of samples in each child). The tree picks the split with the largest gain.

## Worked example

10 samples: 5 yes, 5 no. Parent Gini = `1 - (0.5^2 + 0.5^2) = 0.5`. Parent entropy = 1 bit.

**Split A** sends 5 samples left (4 yes, 1 no) and 5 right (1 yes, 4 no).

```text
Gini left  = 1 - (0.8^2 + 0.2^2) = 1 - 0.68 = 0.32;  Gini right = 0.32
weighted   = 0.5 * 0.32 + 0.5 * 0.32 = 0.32           gain = 0.5 - 0.32 = 0.18
entropy left = -(0.8 log2 0.8 + 0.2 log2 0.2) = 0.722;  right = 0.722
weighted   = 0.722                                     gain = 1 - 0.722 = 0.278
```

**Split B** sends 3 left (3 yes, 0 no) and 7 right (2 yes, 5 no).

```text
Gini left  = 0 (pure)
Gini right = 1 - ((2/7)^2 + (5/7)^2) = 1 - (4 + 25)/49 = 20/49 = 0.408
weighted   = 0.3 * 0 + 0.7 * 0.408 = 0.286            gain = 0.5 - 0.286 = 0.214
entropy right = -(2/7 log2 2/7 + 5/7 log2 5/7) = 0.863
weighted   = 0.7 * 0.863 = 0.604                       gain = 1 - 0.604 = 0.396
```

Split B wins under both measures: a perfectly pure child is valuable. Gini and entropy almost always agree; Gini is slightly cheaper (no logarithm) and is scikit-learn's default.

## Building the tree

The algorithm (CART) is **greedy and recursive**:

```text
build(node):
    if stopping condition: make a leaf
    for each feature, for each candidate threshold (midpoints between sorted values):
        compute the information gain
    apply the best split; build(left child); build(right child)
```

Greedy means it picks the best split now, without lookahead, so it is not guaranteed to find the best overall tree (that problem is NP-hard).

**Regression trees** use the same procedure with variance (MSE) as impurity: choose the split that most reduces the squared error, and predict the mean in each leaf.

## Overfitting and how to control it

An unrestricted tree keeps splitting until every leaf is pure, memorising the training set (training accuracy 100%). Controls (hyperparameters):

- `max_depth`: limit the number of questions.
- `min_samples_leaf`: each leaf must have at least this many samples.
- `min_samples_split`, `max_leaf_nodes`, `min_impurity_decrease`.
- Cost-complexity pruning (`ccp_alpha`): grow fully, then cut back branches that do not pay for themselves.

Single trees are **high-variance**: small changes in the data can produce a completely different tree. This instability is exactly what ensembles fix.

## Strengths and weaknesses

Strengths: interpretable; no feature scaling needed; handles mixed feature types and non-linear interactions; fast prediction; feature importance for free.

Weaknesses: high variance; axis-aligned boundaries approximate a diagonal line with a staircase; piecewise-constant predictions cannot extrapolate beyond the training range; greedy.

## Feature importance

Impurity-based importance: total gain contributed by each feature across all splits, normalised to sum to 1. Caveat: biased towards high-cardinality features (many unique values offer many split points). Permutation importance (shuffle a feature and measure the drop in validation score) is more reliable.

## Try it

```python
import numpy as np
from sklearn.datasets import load_iris
from sklearn.tree import DecisionTreeClassifier, export_text
from sklearn.model_selection import train_test_split

def gini(counts):
    p = np.array(counts) / sum(counts)
    return round(1 - np.sum(p ** 2), 3)
print(gini([5, 5]), gini([4, 1]), gini([2, 5]), gini([3, 0]))   # 0.5 0.32 0.408 0.0

X, y = load_iris(return_X_y=True)
names = ["sepal_len", "sepal_wid", "petal_len", "petal_wid"]
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.3, random_state=0, stratify=y)

for depth in [1, 2, 3, None]:                       # None = grow until pure
    t = DecisionTreeClassifier(max_depth=depth, random_state=0).fit(X_tr, y_tr)
    print(depth, "train", round(t.score(X_tr, y_tr), 3), "test", round(t.score(X_te, y_te), 3))

tree = DecisionTreeClassifier(max_depth=2, random_state=0).fit(X_tr, y_tr)
print(export_text(tree, feature_names=names))       # the learned flowchart
print(dict(zip(names, tree.feature_importances_.round(3))))
```

### Interview angle

Expect to compute Gini or entropy for a split by hand, and questions like "how does a tree decide where to split?", "why do trees overfit and how do you stop it?", and "do trees need feature scaling?" (no).

### Check yourself
- Compute the Gini impurity of a node with 6 of class A and 2 of class B. :: `1 - (0.75^2 + 0.25^2) = 1 - 0.625 = 0.375`.
- What is information gain? :: Parent impurity minus the sample-weighted average impurity of the children.
- Why is tree building called greedy? :: It chooses the best split at each node without looking ahead to future splits.
- Name three hyperparameters that limit overfitting in a tree. :: `max_depth`, `min_samples_leaf`, `ccp_alpha` (also `max_leaf_nodes`, `min_samples_split`).
- What impurity do regression trees use, and what does a leaf predict? :: Variance / MSE; the mean target of the samples in the leaf.

### Flashcards
- Gini impurity :: `1 - Σ p_k²`; 0 for a pure node, 0.5 for a 50/50 binary node.
- Entropy (trees) :: `-Σ p_k log2 p_k`; 0 pure, 1 bit for a 50/50 binary node.
- Information gain :: Impurity reduction from a split, weighting children by sample count.
- CART :: Greedy, recursive binary splitting on feature thresholds.
- Tree overfitting :: Unrestricted trees grow pure leaves and memorise; limit depth or leaf size, or prune.
- Trees and scaling :: No scaling needed; splits depend only on the order of values.
- Tree weakness :: High variance and unstable; cannot extrapolate beyond the training range.
- Impurity importance caveat :: Biased towards high-cardinality features; prefer permutation importance.

# Ensembles 1: bagging and random forests
<!-- mins: 11 | tags: ensembles, bagging, random-forest -->

## Why this exists

A single deep decision tree has low bias but very high variance: retrain it on slightly different data and you get a different tree. If you could average many such trees, the noise would cancel while the signal remains. That is bagging, and random forests add one trick that makes it work much better. Random forests are a robust, low-tuning default for tabular data.

## Wisdom of the crowd

Ask one person to guess the number of sweets in a jar and they may be far off. Average 500 independent guesses and the average is often remarkably close. Individual errors cancel, provided they are not all wrong in the same way.

The maths: averaging `n` models, each with variance `σ^2` and pairwise correlation `ρ`:

```text
variance of the average = ρ σ^2 + (1 - ρ) σ^2 / n
```

As `n` grows, the second term vanishes, but the first term `ρ σ^2` remains. So **averaging helps only as much as the models are decorrelated**. Ten copies of the same tree (ρ = 1) give no benefit.

## Bagging (bootstrap aggregating)

To get different trees from one dataset:

1. Draw a **bootstrap sample**: n samples drawn *with replacement* from the n training samples. Some appear multiple times, others not at all; on average about 63.2% of unique samples appear (`1 - 1/e`).
2. Train a deep tree on it.
3. Repeat B times (e.g. 100–500 trees).
4. Predict by majority vote (classification) or average (regression).

```text
data ──┬─ bootstrap 1 ─> tree 1 ─┐
       ├─ bootstrap 2 ─> tree 2 ─┼─> vote / average ─> prediction
       └─ bootstrap B ─> tree B ─┘
```

## Random forest = bagging + feature randomness

Plain bagged trees are still correlated: if one feature is very strong, every tree splits on it first and they all look alike. Random forests add: **at each split, consider only a random subset of features** (`max_features`, typically `sqrt(d)` for classification, a fraction like `1/3` or all for regression in some libraries).

This forces trees to explore different features, lowers their correlation ρ, and so lowers the variance of the average. Each individual tree gets slightly worse; the forest gets better.

## Out-of-bag (OOB) evaluation

Each tree never saw about 36.8% of samples (those not in its bootstrap). For each sample, average the predictions of only the trees that did not see it. This gives a free validation estimate without a separate hold-out set: `oob_score=True` in scikit-learn.

## Hyperparameters

| Hyperparameter | Effect |
|---|---|
| `n_estimators` | More trees: lower variance, never overfits by adding trees, just slower. Use hundreds. |
| `max_features` | Fewer: more decorrelation (but weaker trees). The key knob. |
| `max_depth`, `min_samples_leaf` | Limit each tree; usually trees are grown deep. |
| `class_weight` | Handling imbalance. |
| `n_jobs=-1` | Train trees in parallel on all CPU cores (trees are independent). |

Random forests work well with defaults, which is a big part of their appeal.

## Feature importance

Average impurity decrease across all trees (the `feature_importances_` attribute), or more reliably, permutation importance on validation data. Correlated features share importance, so each can look less important than it is.

## Strengths and weaknesses

Strengths: strong accuracy out of the box; robust to outliers and irrelevant features; no scaling; handles non-linearity and interactions; parallel training; OOB estimate.

Weaknesses: large models (hundreds of deep trees) with slower prediction; less interpretable than one tree; cannot extrapolate (predictions bounded by the training target range); usually beaten by well-tuned gradient boosting on tabular data.

## Bagging works for other models too

Any high-variance model can be bagged (`BaggingClassifier`). Bagging mostly reduces variance, so it helps unstable models (deep trees) and does little for stable ones (linear regression).

## Try it

```python
import numpy as np
from sklearn.datasets import load_breast_cancer
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier, BaggingClassifier
from sklearn.model_selection import cross_val_score

X, y = load_breast_cancer(return_X_y=True)          # 569 samples, 30 features
models = {
    "single deep tree": DecisionTreeClassifier(random_state=0),
    "bagged trees":     BaggingClassifier(DecisionTreeClassifier(), n_estimators=200, random_state=0),
    "random forest":    RandomForestClassifier(n_estimators=200, random_state=0, n_jobs=-1),
}
for name, m in models.items():
    s = cross_val_score(m, X, y, cv=5)
    print(f"{name:17s} {s.mean():.3f} ± {s.std():.3f}")

rf = RandomForestClassifier(n_estimators=300, oob_score=True, random_state=0, n_jobs=-1).fit(X, y)
print("OOB accuracy:", round(rf.oob_score_, 3))

rng = np.random.default_rng(0)
n = 10000
print("unique fraction in a bootstrap:", len(np.unique(rng.integers(0, n, n))) / n)  # ~0.632
```

### Interview angle

"How does a random forest work and why does it beat a single tree?", "what is the role of `max_features`?", "bagging vs boosting?", and "can a random forest overfit by adding more trees?" (no, though individual trees can be too deep for noisy data).

### Check yourself
- What is a bootstrap sample? :: n samples drawn with replacement from the n training samples.
- What fraction of unique samples does a bootstrap contain on average? :: About 63.2% (`1 - 1/e`).
- What does a random forest add to bagging, and why? :: A random subset of features at each split, to decorrelate the trees and reduce the variance of their average.
- What is the OOB score? :: Accuracy measured on each sample using only the trees that did not see it in their bootstrap.
- Does bagging mainly reduce bias or variance? :: Variance.

### Flashcards
- Bagging :: Train models on bootstrap samples and average or vote their predictions.
- Variance of an average of correlated models :: `ρσ² + (1-ρ)σ²/n`; correlation limits the gain.
- Random forest :: Bagged deep trees with a random feature subset considered at each split.
- `max_features` :: Number of features tried per split; smaller means more decorrelated trees.
- Out-of-bag estimate :: Free validation using trees that did not train on each sample.
- Adding more trees to a forest :: Reduces variance and does not cause overfitting; only costs compute.
- Random forest extrapolation :: Cannot predict outside the range of training targets.

# Ensembles 2: boosting and gradient boosting
<!-- mins: 13 | tags: ensembles, boosting, gradient-boosting, xgboost, lightgbm -->

## Why this exists

On tabular data (rows and columns, like spreadsheets and database tables), gradient boosted trees are the most consistently winning method, in Kaggle competitions and in industry: credit scoring, fraud, ranking, demand forecasting. XGBoost, LightGBM and CatBoost are household names. Understanding boosting also deepens your grasp of gradient descent, because gradient boosting is gradient descent in "function space".

## Bagging vs boosting in one picture

```text
bagging:   many strong, independent models in PARALLEL, averaged        -> reduces variance
boosting:  many weak models in SEQUENCE, each fixing the last's errors  -> reduces bias
```

Analogy: bagging is asking 500 people independently and averaging. Boosting is a study group where each new student focuses on exactly the questions the group still gets wrong.

## AdaBoost (the original, briefly)

Train a weak learner (e.g. a one-split "stump"). Increase the weights of the samples it misclassified. Train the next learner on the reweighted data. Combine all learners with weights based on their accuracy. Each round concentrates on the hard cases.

## Gradient boosting: fit the residuals

For regression with squared error, the idea is beautifully simple:

```text
F0(x) = mean of y                         start with a constant
repeat for m = 1..M:
    r_i = y_i - F_{m-1}(x_i)              residuals: what we still get wrong
    fit a small tree h_m to predict r     learn the mistakes
    F_m(x) = F_{m-1}(x) + η * h_m(x)      add a damped correction (η = learning rate)
```

## Worked example by hand

Data: `x = [1, 2, 3]`, `y = [10, 20, 30]`. Trees are depth-1 stumps; learning rate `η = 0.5`.

```text
F0 = mean = 20                    predictions [20, 20, 20]
residuals r = [-10, 0, 10]        MSE = (100 + 0 + 100)/3 = 66.7

tree 1: split x < 2.5 -> left leaf mean(-10, 0) = -5, right leaf 10
F1 = F0 + 0.5 * h1 = [17.5, 17.5, 25]
residuals = [-7.5, 2.5, 5]        MSE = (56.25 + 6.25 + 25)/3 = 29.2

tree 2: split x < 1.5 -> left -7.5, right mean(2.5, 5) = 3.75
F2 = [17.5 - 3.75, 17.5 + 1.875, 25 + 1.875] = [13.75, 19.375, 26.875]
residuals = [-3.75, 0.625, 3.125] MSE ≈ 8.1
```

Each tree is weak, but the sum steadily approaches the targets.

## Why "gradient"?

For squared loss `L = 0.5 (y - F)^2`, the negative gradient with respect to the prediction F is exactly the residual `y - F`. So "fit a tree to the residuals" is really "fit a tree to the **negative gradient** of the loss", and adding it is a gradient descent step taken in the space of functions.

That generalises to any differentiable loss: log loss for classification, Huber for robust regression, ranking losses for search. Each round, compute the negative gradient for every sample ("pseudo-residuals"), fit a tree to them, add it with a small learning rate.

## Key hyperparameters

| Hyperparameter | Typical | Effect |
|---|---|---|
| `learning_rate` (η) | 0.01–0.1 | Smaller = more trees needed, usually better generalisation |
| `n_estimators` | 100–5000 | More rounds; unlike random forests, too many **can overfit**: use early stopping |
| `max_depth` / `num_leaves` | 3–8 / 15–255 | Size of each tree; controls interaction order |
| `subsample` | 0.5–1.0 | Row sampling per round (stochastic gradient boosting); reduces variance |
| `colsample_bytree` | 0.5–1.0 | Feature sampling per tree |
| `min_child_weight` / `min_data_in_leaf` | | Minimum data per leaf |
| `reg_lambda`, `reg_alpha` | | L2 / L1 penalties on leaf values |

Practical recipe: set a small learning rate, a large `n_estimators`, and **early stopping** on a validation set to pick the number of rounds automatically.

## The big three libraries

- **XGBoost**: uses second-order (gradient and curvature) information, regularised objective, handles missing values by learning a default direction at each split, highly optimised.
- **LightGBM**: histogram-based splits (bins feature values for speed), **leaf-wise** growth (grows the leaf with the largest gain rather than level by level: faster, more accurate, needs `num_leaves` limits to avoid overfitting). Very fast on large data.
- **CatBoost**: native handling of categorical features with ordered target statistics (avoids target leakage), strong defaults.

scikit-learn's `HistGradientBoostingClassifier/Regressor` implements the LightGBM-style histogram approach and is a fine choice without extra installs.

## Why boosted trees win on tabular data

- Tabular features are heterogeneous (age, income, category codes, counts), with different scales and meanings. Trees handle each feature by thresholds, so no scaling or careful normalisation is needed.
- They capture non-linearities and feature interactions automatically.
- They are robust to irrelevant features and monotonic transforms, and handle missing values natively.
- They are data-efficient: strong with thousands of rows, where deep networks overfit.
- Neural networks shine when the input has structure to exploit (pixels, tokens, audio) and huge data; typical tables have neither.

## Pitfalls

- Too high a learning rate or too many rounds without early stopping: overfitting.
- Leaf-wise growth (LightGBM) with no `num_leaves`/`min_data_in_leaf` limits overfits small data.
- Trees cannot extrapolate: predicting a target beyond its training range (e.g. a rising trend) needs care (detrend, or add a linear component).
- Sequential training: rounds cannot be parallelised (though each tree's construction is).

## Try it

```python
import numpy as np
from sklearn.datasets import load_breast_cancer
from sklearn.ensemble import HistGradientBoostingClassifier, RandomForestClassifier
from sklearn.model_selection import cross_val_score
from sklearn.tree import DecisionTreeRegressor

# Gradient boosting by hand for regression
x = np.array([[1.0], [2.0], [3.0]]); y = np.array([10.0, 20.0, 30.0])
F = np.full(3, y.mean()); lr = 0.5
for m in range(5):
    r = y - F                                            # residuals = negative gradient of 0.5*(y-F)^2
    stump = DecisionTreeRegressor(max_depth=1).fit(x, r) # weak learner fitted to residuals
    F = F + lr * stump.predict(x)
    print(m + 1, F.round(3), "MSE", round(np.mean((y - F) ** 2), 2))
# Round 1 has two equally good splits (x < 1.5 and x < 2.5); scikit-learn may pick the
# other one than the hand example, so intermediate numbers can differ. The trend is the same.

X, yb = load_breast_cancer(return_X_y=True)
gb = HistGradientBoostingClassifier(learning_rate=0.1, max_iter=500,
                                    early_stopping=True, validation_fraction=0.15, random_state=0)
rf = RandomForestClassifier(n_estimators=300, random_state=0, n_jobs=-1)
for name, m in [("grad boosting", gb), ("random forest", rf)]:
    print(name, round(cross_val_score(m, X, yb, cv=5).mean(), 4))
# With XGBoost (pip install xgboost):
# from xgboost import XGBClassifier
# XGBClassifier(n_estimators=1000, learning_rate=0.05, max_depth=4, early_stopping_rounds=50)
```

### Interview angle

"Bagging vs boosting", "how does gradient boosting work?", "why does gradient boosting dominate tabular data?", "XGBoost vs LightGBM?" and "can gradient boosting overfit with more trees?" (yes, unlike random forests) are all common.

### Check yourself
- In gradient boosting with squared loss, what does each new tree fit? :: The residuals `y - F(x)`, which equal the negative gradient of the loss.
- Using the worked example, what is F1 for x = 3 if η = 1 instead of 0.5? :: `20 + 1 * 10 = 30`.
- Does boosting mainly reduce bias or variance, and bagging? :: Boosting mainly reduces bias; bagging mainly reduces variance.
- Why use a small learning rate with early stopping? :: Small steps generalise better; early stopping picks the number of rounds before overfitting.
- What is leaf-wise growth in LightGBM? :: Splitting the leaf with the largest loss reduction next, rather than growing level by level.

### Flashcards
- Boosting :: Sequentially add weak learners, each correcting the errors of the current ensemble.
- Gradient boosting update :: `F_m = F_{m-1} + η h_m`, with `h_m` fitted to the negative gradient (pseudo-residuals).
- Why "gradient" boosting :: Fitting residuals is gradient descent on the loss in function space.
- Boosting and more trees :: Can overfit; use early stopping on validation data.
- XGBoost hallmarks :: Second-order gradients, regularised objective, learned missing-value directions.
- LightGBM hallmarks :: Histogram binning and leaf-wise tree growth; very fast.
- CatBoost hallmark :: Native categorical handling with ordered target statistics.
- Why GBDTs win on tables :: Heterogeneous features, no scaling, automatic interactions, missing-value handling, data efficiency.

# Support vector machines and the kernel trick
<!-- mins: 12 | tags: svm, margin, kernel-trick, hinge-loss -->

## Why this exists

When two classes can be separated by a line, infinitely many lines do it. Which one generalises best? SVMs answer: the one with the **widest margin**, the biggest gap to the nearest points of either class. And with the kernel trick, the same machinery draws curved boundaries without ever computing high-dimensional features. SVMs were the state of the art before deep learning, and the kernel trick remains a classic interview topic.

## Maximum margin intuition

```text
x2 |  o   o                      o = class -1, x = class +1
   |     o    \  .   \
   |  o     o  \   .  \   x
   |      o  [o]\  .   \[x]  x       solid lines: margin edges
   |             \   .  \    x  x    dotted: decision boundary
   |              \    . \ x
   |_______________\_____.\_______ x1
          [ ] = support vectors (points on the margin)
```

Think of fitting the widest possible street between two neighbourhoods. The decision boundary is the centre line of the street. Only the houses on the edge of the street (the **support vectors**) determine where it goes; moving any other point (without crossing the edge) changes nothing.

A wide margin means small perturbations of new points are less likely to flip their classification: better generalisation.

## The maths, plainly

Linear classifier: predict `sign(w · x + b)`, with labels `y ∈ {-1, +1}`. Require every point to be on the correct side with a margin:

```text
y_i (w · x_i + b) ≥ 1     for all i
```

The width of the street is `2 / ‖w‖`. Maximising it is equivalent to minimising `‖w‖^2 / 2`. That is the **hard-margin SVM**.

## Soft margin and C

Real data overlaps, so allow violations with a penalty:

```text
minimise   (1/2) ‖w‖^2  +  C * Σ max(0, 1 - y_i (w · x_i + b))
           wide margin       hinge loss: penalty for points inside the street or misclassified
```

This is just "L2 regularisation plus hinge loss", the same recipe as before with a different loss.

`C` controls the trade-off:

- **Large C**: violations are expensive; narrow margin that fits the training data tightly (low bias, high variance).
- **Small C**: violations are cheap; wide margin, more regularised (higher bias, lower variance).

## The kernel trick

Some data cannot be separated by a line. 1-D example:

```text
x:      -3   -2   -1    0    1    2    3
class:   -    -    +    +    +    -    -
```

No single threshold separates them. Map each point to 2-D with `φ(x) = (x, x^2)`:

```text
x^2
 9 | -                    -
 4 |     -            -
 . |  - - - - - - - - - - -   line x^2 = 2.5 separates them
 1 |         +     +
 0 |___________+__________ x
```

Now the `+` points have `x^2 ≤ 1` and the `-` points `x^2 ≥ 4`: a straight line in the new space, a pair of thresholds back in the original space.

The trick: the SVM's optimisation and predictions depend on the data only through **dot products** `x_i · x_j`. So replace each dot product with a **kernel function** `k(x, z) = φ(x) · φ(z)` that computes the dot product in the mapped space directly, without ever building `φ(x)`. That allows enormous, even infinite-dimensional, feature spaces at the cost of evaluating `k`.

Common kernels:

```text
linear       k(x, z) = x · z
polynomial   k(x, z) = (x · z + c)^d          all feature products up to degree d
RBF / Gauss  k(x, z) = exp(-γ ‖x - z‖^2)        similarity decaying with distance
```

The RBF kernel is the default. It behaves like a smooth, weighted nearest-neighbour vote around support vectors. **γ (gamma)** sets the reach of each point: large γ means each point influences only a tiny neighbourhood (wiggly boundary, overfitting); small γ gives smooth boundaries.

## Practical notes

- **Scale features**: the margin and RBF distances depend on units.
- Tune `C` and `γ` together, on a log grid (e.g. `C` in 0.1..1000, `γ` in 0.001..1).
- Training cost is between O(n^2) and O(n^3) for kernel SVMs: great up to tens of thousands of samples, impractical for millions. Linear SVMs (`LinearSVC`) scale much better.
- Outputs are scores, not probabilities (`probability=True` adds a slow calibration step).
- For multi-class, libraries combine several binary SVMs (one-vs-one or one-vs-rest).

## Where SVMs stand today

Strong on small and medium datasets with clear margins, high-dimensional sparse data (text classification with linear SVMs). Mostly replaced by gradient boosting for tabular data and by neural networks for images, audio and text. The concepts (margins, hinge loss, kernels as similarity) remain influential.

## Try it

```python
import numpy as np
from sklearn.datasets import make_moons
from sklearn.svm import SVC
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split

X, y = make_moons(n_samples=400, noise=0.25, random_state=0)   # two interleaving half-circles
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.3, random_state=0)

for kernel, params in [("linear", {}), ("poly", {"degree": 3}), ("rbf", {"gamma": 1.0})]:
    clf = make_pipeline(StandardScaler(), SVC(kernel=kernel, C=1.0, **params)).fit(X_tr, y_tr)
    print(f"{kernel:6s} test acc {clf.score(X_te, y_te):.3f}")

for gamma in [0.1, 1, 10, 100]:                                  # large gamma overfits
    clf = make_pipeline(StandardScaler(), SVC(kernel="rbf", C=1.0, gamma=gamma)).fit(X_tr, y_tr)
    print(f"gamma {gamma:5}: train {clf.score(X_tr, y_tr):.3f} test {clf.score(X_te, y_te):.3f}")

svc = SVC(kernel="linear", C=1.0).fit(X_tr, y_tr)
print("support vectors per class:", svc.n_support_)

x1 = np.array([-3, -2, -1, 0, 1, 2, 3.0]); lab = np.array([-1, -1, 1, 1, 1, -1, -1])
phi = np.column_stack([x1, x1 ** 2])                             # explicit feature map
print(SVC(kernel="linear").fit(phi, lab).score(phi, lab))        # 1.0: separable after mapping
```

### Interview angle

"What is the kernel trick?", "what are support vectors?", "what do C and gamma do?", and "why don't SVMs scale to large datasets?" are standard. Expressing the soft-margin SVM as "hinge loss plus L2 regularisation" shows depth.

### Check yourself
- What does an SVM maximise? :: The margin: the distance between the decision boundary and the nearest points of each class.
- What are support vectors? :: Training points on or inside the margin; they alone determine the boundary.
- What does a large C do? :: Penalises violations heavily: narrower margin, closer fit, higher variance.
- What is the kernel trick? :: Replacing dot products with a kernel `k(x, z) = φ(x)·φ(z)` to work in a high-dimensional feature space without computing φ.
- What happens with a very large RBF gamma? :: Each point's influence is tiny, the boundary becomes wiggly, and the model overfits.

### Flashcards
- SVM objective (soft margin) :: `(1/2)‖w‖² + C Σ max(0, 1 - y(w·x + b))`: L2 regularisation plus hinge loss.
- Margin width :: `2 / ‖w‖`
- Support vectors :: Points on or within the margin that define the boundary.
- Kernel trick :: Compute dot products in a mapped space via a kernel function, never building the features.
- RBF kernel :: `exp(-γ‖x - z‖²)`; γ controls each point's reach.
- C in SVMs :: Large C fits training data tightly; small C gives a wider, more regularised margin.
- SVM scaling limitation :: Kernel SVM training is roughly O(n²) to O(n³); impractical for millions of samples.

# Naive Bayes
<!-- mins: 9 | tags: naive-bayes, bayes, text-classification -->

## Why this exists

Naive Bayes is a fast, simple classifier that applies Bayes' theorem with one bold simplifying assumption. It trains in a single pass over the data, works with very little data, and was the classic spam filter. It is still a strong baseline for text classification and a common interview question because it tests Bayes' theorem and independence.

## The model

We want `P(class | features)`. Bayes' theorem:

```text
P(c | x1, ..., xd) ∝ P(c) * P(x1, ..., xd | c)
```

Estimating the joint `P(x1, ..., xd | c)` is hopeless with many features (too many combinations). The **naive assumption**: features are conditionally independent given the class. Then the joint factorises:

```text
P(c | x) ∝ P(c) * Π_j P(x_j | c)
predict the class with the largest value
```

"Naive" because it is almost never literally true (the words "machine" and "learning" are not independent). Yet the classifier often works well because it only needs the *ranking* of classes to be right, not the exact probabilities.

## Worked spam example

From training data:

```text
P(spam) = 0.4                 P(ham) = 0.6
P("free" | spam) = 0.5        P("free" | ham) = 0.05
P("meeting" | spam) = 0.1     P("meeting" | ham) = 0.4
```

A new email contains "free" and "meeting":

```text
spam score: 0.4 * 0.5  * 0.1 = 0.020
ham score:  0.6 * 0.05 * 0.4 = 0.012
normalise:  P(spam | email) = 0.020 / (0.020 + 0.012) = 0.625
```

Predict spam, with probability 0.625. "Free" pushed strongly towards spam (10x more likely in spam), "meeting" pushed back towards ham (4x), and the prior favoured ham.

## Training is just counting

For text (multinomial Naive Bayes):

```text
P(c)       = fraction of training documents in class c
P(word | c) = (count of word in class c + α) / (total words in class c + α * V)
V = vocabulary size, α = smoothing (α = 1: Laplace smoothing)
```

**Why smoothing**: if "unsubscribe" never appeared in ham during training, `P("unsubscribe" | ham) = 0`, and one word would zero out the whole product regardless of all other evidence. Adding α to every count prevents zeros. This is the same overconfidence issue as MLE with tiny data.

## Log space

Multiplying hundreds of small probabilities underflows to 0.0 in floating point. Implementations sum logarithms instead:

```text
score(c) = log P(c) + Σ_j log P(x_j | c)
```

The argmax is unchanged because log is increasing.

## Variants

| Variant | Features | Use |
|---|---|---|
| Multinomial NB | word counts | text classification |
| Bernoulli NB | binary present/absent | short texts, binary features |
| Gaussian NB | continuous, modelled as Gaussian per class | numeric features |
| Complement NB | counts | text with imbalanced classes |

## Strengths and weaknesses

Strengths: extremely fast training and prediction; works with small data; handles thousands of features; easy to update incrementally; good baseline for text.

Weaknesses: the independence assumption makes predicted probabilities poorly calibrated (often pushed towards 0 or 1, because correlated evidence is counted multiple times); cannot learn feature interactions; usually beaten by logistic regression or modern models given enough data.

Generative vs discriminative: Naive Bayes is generative (models `P(x | c)` and `P(c)`), logistic regression is discriminative (models `P(c | x)` directly). With little data the generative model often wins; with more data the discriminative one usually does.

## Try it

```python
import numpy as np
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import make_pipeline

texts = ["win free money now", "free prize claim now", "cheap pills free offer",
         "meeting at noon tomorrow", "project meeting notes attached", "lunch tomorrow with the team"]
labels = ["spam", "spam", "spam", "ham", "ham", "ham"]

model = make_pipeline(CountVectorizer(), MultinomialNB(alpha=1.0))   # counts -> NB with Laplace smoothing
model.fit(texts, labels)
tests = ["free money meeting", "team meeting tomorrow", "claim your free prize"]
for t, p in zip(tests, model.predict_proba(tests)):
    print(f"{t:25s} P(ham)={p[0]:.2f} P(spam)={p[1]:.2f}")          # classes sorted: ham, spam

# The worked example by hand, in log space
log_spam = np.log(0.4) + np.log(0.5) + np.log(0.1)
log_ham = np.log(0.6) + np.log(0.05) + np.log(0.4)
p_spam = np.exp(log_spam) / (np.exp(log_spam) + np.exp(log_ham))
print(round(p_spam, 3))                                              # 0.625
```

### Check yourself
- What is the naive assumption? :: Features are conditionally independent given the class.
- Write the Naive Bayes decision rule. :: Predict `argmax_c P(c) Π_j P(x_j | c)` (sum of logs in practice).
- Why is Laplace smoothing needed? :: A word unseen in a class would get probability 0 and zero out the whole product.
- Why compute in log space? :: Products of many small probabilities underflow; sums of logs do not, and the argmax is unchanged.
- Why are Naive Bayes probabilities poorly calibrated? :: Correlated features are treated as independent evidence and counted multiple times, pushing probabilities to extremes.

### Flashcards
- Naive Bayes rule :: `P(c|x) ∝ P(c) Π P(x_j|c)`
- Naive assumption :: Conditional independence of features given the class.
- Laplace smoothing :: Add α (1) to every count so unseen features never get zero probability.
- Multinomial NB :: Word-count features; the classic text classifier.
- Gaussian NB :: Continuous features modelled as a Gaussian per class.
- Generative vs discriminative :: Generative models `P(x|c)P(c)` (NB); discriminative models `P(c|x)` (logistic regression).
- Naive Bayes strengths :: Very fast, works with little data and many features; strong text baseline.

# Clustering: k-means, hierarchical, DBSCAN
<!-- mins: 13 | tags: unsupervised, clustering, kmeans, dbscan -->

## Why this exists

Often you have data but no labels: customers, documents, sensor readings. Clustering groups similar items so you can discover segments, summarise data, detect anomalies, or create pseudo-labels. k-means is the workhorse and a classic "implement it by hand" exercise; hierarchical clustering and DBSCAN cover cases where k-means fails.

## k-means: the algorithm

Goal: split n points into k clusters so that each point is close to its cluster's centre (centroid).

```text
1. choose k initial centroids
2. ASSIGN: each point joins the cluster of its nearest centroid
3. UPDATE: each centroid moves to the mean of its assigned points
4. repeat 2-3 until assignments stop changing
```

Objective being minimised (inertia, within-cluster sum of squares):

```text
J = Σ_i ‖x_i - μ_{cluster(i)}‖^2
```

Each step can only lower J, so the algorithm always converges, though possibly to a local optimum.

## Worked by hand

1-D points: `1, 2, 3, 10, 11, 12`, k = 2. Deliberately poor initial centroids: `c1 = 1`, `c2 = 2`.

```text
iteration 1
  assign: 1 -> c1 (distance 0 vs 1)
          2, 3, 10, 11, 12 -> c2 (closer to 2)
  update: c1 = 1
          c2 = (2 + 3 + 10 + 11 + 12) / 5 = 38 / 5 = 7.6

iteration 2
  assign: 1 -> c1 (0 vs 6.6);  2 -> c1 (1 vs 5.6);  3 -> c1 (2 vs 4.6)
          10, 11, 12 -> c2
  update: c1 = (1 + 2 + 3) / 3 = 2
          c2 = (10 + 11 + 12) / 3 = 11

iteration 3
  assign: unchanged  ->  converged
  clusters {1, 2, 3} and {10, 11, 12}; inertia = (1 + 0 + 1) + (1 + 0 + 1) = 4
```

## Initialisation and k-means++

Bad starts can lead to bad local optima (e.g. two centroids inside one true cluster). **k-means++** picks initial centroids spread apart: the first at random, each next one with probability proportional to its squared distance from the nearest already-chosen centroid. scikit-learn uses it by default and also runs several initialisations (`n_init`), keeping the best inertia.

## Choosing k

- **Elbow method**: plot inertia against k. Inertia always falls as k grows; look for the "elbow" where improvement slows sharply.
- **Silhouette score**: for each point, compare the mean distance to its own cluster (a) with the mean distance to the nearest other cluster (b): `s = (b - a) / max(a, b)`, from -1 to 1. Pick the k with the highest average.
- **Domain needs**: often k is a business choice ("we can run 5 marketing campaigns").

## k-means assumptions and failure modes

k-means implicitly assumes clusters are roughly spherical, similar in size, and similar in density, because it uses distance to a mean.

```text
fails on:  two concentric rings      two crescent moons      one huge + one tiny cluster
              .-""-.                    .--.                  ......   .
             / .--. \                  /    \  .--.           .......  .
             | |  | |                       '-'    \          ......
             \ '--' /                               '
```

Also: scale features first (distances), and it is sensitive to outliers (means get pulled).

## Hierarchical (agglomerative) clustering, briefly

Start with every point as its own cluster. Repeatedly merge the two closest clusters until one remains. The merge history is a tree called a **dendrogram**; cut it at a chosen height to get clusters.

```text
height
  |        ______________
  |       |              |
  |    ___|___        ___|___
  |   |       |      |       |
  |  _|_     _|_    _|_      |
  |  a b     c d    e f      g
```

The **linkage** defines the distance between clusters: single (closest pair; finds chains), complete (farthest pair; compact clusters), average, and Ward (merge that least increases variance; similar to k-means). No need to choose k up front, but O(n^2) memory or worse, so it suits thousands of points, not millions.

## DBSCAN, briefly

Density-based clustering. Two parameters: radius `eps` and `min_samples`.

- **Core point**: has at least `min_samples` points within `eps`.
- **Border point**: within `eps` of a core point but not itself core.
- **Noise**: neither. Labelled `-1`.

Clusters grow by connecting core points that are within `eps` of each other. Advantages: finds arbitrarily shaped clusters (rings, moons), detects outliers, no k. Disadvantages: sensitive to `eps`, struggles when clusters have very different densities, and needs scaled features.

## Evaluating clustering

Without labels, use internal measures (silhouette, inertia) and, above all, domain inspection: look at cluster members and summary statistics. If labels exist for a subset, external measures like the adjusted Rand index compare clusterings.

## Try it

```python
import numpy as np
from sklearn.cluster import KMeans, DBSCAN, AgglomerativeClustering
from sklearn.datasets import make_blobs, make_moons
from sklearn.metrics import silhouette_score

def kmeans_1d(x, c, iters=10):                       # tiny from-scratch k-means
    for _ in range(iters):
        assign = np.argmin(np.abs(x[:, None] - c[None, :]), axis=1)   # nearest centroid
        new_c = np.array([x[assign == k].mean() for k in range(len(c))])
        if np.allclose(new_c, c):
            break
        c = new_c
    return c, assign
print(kmeans_1d(np.array([1, 2, 3, 10, 11, 12.0]), np.array([1.0, 2.0])))  # centroids [2, 11]

X, _ = make_blobs(n_samples=500, centers=4, cluster_std=0.8, random_state=0)
for k in range(2, 7):
    km = KMeans(n_clusters=k, n_init=10, random_state=0).fit(X)
    print(k, "inertia", round(km.inertia_), "silhouette", round(silhouette_score(X, km.labels_), 3))

Xm, ym = make_moons(n_samples=400, noise=0.05, random_state=0)
km_labels = KMeans(n_clusters=2, n_init=10, random_state=0).fit_predict(Xm)
db_labels = DBSCAN(eps=0.2, min_samples=5).fit_predict(Xm)
agree = lambda a, b: max(np.mean(a == b), np.mean(a != b))   # label ids are arbitrary
print("k-means on moons:", round(agree(km_labels, ym), 3))    # mediocre: cuts moons with a line
print("DBSCAN on moons: ", round(agree(db_labels, ym), 3), "clusters:", set(db_labels))
print("Ward:", AgglomerativeClustering(n_clusters=4).fit_predict(X)[:10])
```

### Interview angle

"Implement k-means" or "walk through k-means" is very common, along with "how do you choose k?", "when does k-means fail?", and "k-means vs DBSCAN?".

### Check yourself
- What are the two alternating steps of k-means? :: Assign each point to the nearest centroid; move each centroid to the mean of its points.
- Why is k-means guaranteed to converge? :: Each step does not increase the inertia, and there are finitely many assignments.
- What does k-means++ do? :: Chooses spread-out initial centroids, sampling proportional to squared distance from existing ones.
- Give two shapes of data where k-means fails. :: Non-spherical clusters such as concentric rings or crescent moons (also very different sizes/densities).
- What are DBSCAN's parameters and what does it label -1? :: `eps` and `min_samples`; -1 marks noise points.

### Flashcards
- k-means objective :: Minimise within-cluster sum of squared distances to centroids (inertia).
- k-means steps :: Assign to nearest centroid, recompute centroids as means, repeat until stable.
- k-means++ :: Initialisation that spreads starting centroids apart for better optima.
- Elbow method :: Plot inertia vs k and pick where improvements flatten.
- Silhouette score :: `(b - a) / max(a, b)` per point; higher means better-separated clusters.
- Agglomerative clustering :: Repeatedly merge the closest clusters; dendrogram; linkage defines closeness.
- DBSCAN :: Density-based: core points within eps chain into clusters; finds arbitrary shapes and noise.
- k-means assumptions :: Spherical, similar-size, similar-density clusters; scaled features.

# Dimensionality reduction: PCA, t-SNE, UMAP
<!-- mins: 12 | tags: unsupervised, pca, tsne, umap -->

## Why this exists

Data often has many features: hundreds of sensor readings, 784 pixels, 768-dimensional embeddings. High dimensions make models slower, distances less meaningful (curse of dimensionality), and visualisation impossible. Yet much of the variation usually lives in far fewer directions. Dimensionality reduction finds a compact representation: for compression, denoising, speeding up models, or plotting data in 2-D.

## PCA intuition

Imagine a cloud of points shaped like a flattened rugby ball in 3-D. Most of the spread is along its long axis, some along the second axis, almost none along the thin third. PCA finds these axes in order of how much variance they capture, then lets you keep just the first few.

```text
    x2                         PC1 = direction of most spread
     |     . .' '             PC2 = perpendicular, next most spread
     |   .' .' . '            projecting onto PC1 keeps most information
     |  . .' . '              in 1 number instead of 2
     | . .' .
     |_____________ x1
```

## PCA steps

```text
1. standardise features (or at least centre them: subtract the mean)
2. compute the directions of maximum variance:
   eigenvectors of the covariance matrix, or equivalently the SVD of the centred data
3. sort by variance explained (eigenvalues)
4. keep the top k directions V_k (shape (d, k))
5. project: Z = X_centred @ V_k   -> shape (n, k)
```

The **explained variance ratio** of each component is its variance divided by the total. Choose k to keep, say, 95% of the variance, or 2–3 components for plotting.

Reconstruction: `X_approx = Z @ V_kᵀ + mean`. The reconstruction error is what was thrown away.

## Worked mini example

Points on the line y = x, `(-2,-2), (-1,-1), (1,1), (2,2)` (see the math track): PC1 is `[1, 1]/√2` with 100% of the variance, PC2 `[1, -1]/√2` with 0%. Projecting onto PC1 gives `[-2.83, -1.41, 1.41, 2.83]`: one number per point, no information lost.

## PCA from scratch vs scikit-learn

```python
import numpy as np
from sklearn.decomposition import PCA
from sklearn.datasets import load_iris
from sklearn.preprocessing import StandardScaler

X = StandardScaler().fit_transform(load_iris().data)   # (150, 4), standardised
Xc = X - X.mean(axis=0)                                 # already ~0 mean; centring for clarity
U, S, Vt = np.linalg.svd(Xc, full_matrices=False)       # rows of Vt = principal directions
var = S ** 2 / (len(X) - 1)                             # variance along each direction
print("explained ratio (numpy):  ", (var / var.sum()).round(3))
Z_np = Xc @ Vt[:2].T                                    # project to 2-D, shape (150, 2)

pca = PCA(n_components=2).fit(X)
print("explained ratio (sklearn):", pca.explained_variance_ratio_.round(3))
Z_sk = pca.transform(X)
print(np.allclose(np.abs(Z_np), np.abs(Z_sk)))         # True (signs may flip)
```

## What PCA is and is not

- **Linear**: it can only find flat subspaces. A curled "Swiss roll" cannot be unrolled by PCA.
- **Unsupervised**: it ignores labels. The direction with the most variance is not necessarily the most useful for prediction.
- **Deterministic and invertible** (approximately): it has a `transform` for new data and an `inverse_transform`.
- Components are mixtures of original features, so they are harder to interpret.
- Fit PCA on training data only (it is a preprocessing step; leakage rules apply).

## t-SNE, briefly

t-SNE is a non-linear method designed for **visualisation** in 2-D or 3-D. It converts distances into neighbour probabilities in the original space and in the low-dimensional map, then moves the map points to make the two match (minimising a KL divergence). It preserves **local neighbourhoods**: points close in high dimensions stay close.

Important caveats when reading t-SNE plots:

- Distances between clusters and cluster sizes are **not meaningful**.
- Results depend on the **perplexity** hyperparameter (roughly the number of neighbours considered, typically 5–50) and on the random seed.
- It is slow on large data and has no `transform` for new points.
- Use it for exploration, never as features for a model.

## UMAP, briefly

UMAP is another non-linear method based on neighbourhood graphs. Compared with t-SNE it is faster, scales to millions of points, tends to preserve more global structure, and can transform new data. Key hyperparameters: `n_neighbors` (local vs global balance) and `min_dist` (how tightly points pack). Install with `pip install umap-learn`. The same caution about over-interpreting distances applies.

## Choosing

```text
compress or speed up a model, need transform for new data   -> PCA
visualise clusters in 2-D (exploration only)                -> t-SNE or UMAP
very large data, need speed or a transform                  -> UMAP
denoise, decorrelate features                               -> PCA
```

Modern deep learning also learns compact representations (autoencoders, embeddings), which you will meet later.

## Try it

```python
import numpy as np
from sklearn.datasets import load_digits
from sklearn.decomposition import PCA
from sklearn.manifold import TSNE
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

X, y = load_digits(return_X_y=True)              # 1797 images of 8x8 = 64 features
pca = PCA().fit(X)
cum = np.cumsum(pca.explained_variance_ratio_)
print("components for 90% variance:", np.argmax(cum >= 0.90) + 1, "of", X.shape[1])

for k in [5, 10, 20, 64]:
    pipe = make_pipeline(StandardScaler(), PCA(n_components=k), LogisticRegression(max_iter=2000))
    print(k, "components -> CV acc", round(cross_val_score(pipe, X, y, cv=3).mean(), 3))

Z = TSNE(n_components=2, perplexity=30, random_state=0).fit_transform(X[:500])
print("t-SNE output shape:", Z.shape)            # (500, 2): plot with plt.scatter(Z[:,0], Z[:,1], c=y[:500])
```

### Interview angle

"Explain PCA", "how do you choose the number of components?", "PCA vs t-SNE?", and "should you standardise before PCA?" are common. Mention that t-SNE cluster distances are not meaningful.

### Check yourself
- What do the principal components represent? :: Orthogonal directions of maximum variance in the data, in decreasing order of variance.
- How do you choose the number of PCA components? :: Keep enough to reach a target cumulative explained variance (e.g. 95%), or use downstream validation performance.
- Why standardise before PCA? :: Otherwise features with large units dominate the variance.
- What can you not conclude from a t-SNE plot? :: Distances between clusters and relative cluster sizes.
- Name two advantages of UMAP over t-SNE. :: Faster and more scalable; preserves more global structure; can transform new data.

### Flashcards
- PCA in one line :: Project centred data onto the top-k directions of maximum variance.
- PCA via SVD :: Rows of `Vt` from `svd(X_centred)` are the principal directions; `S²/(n-1)` the variances.
- Explained variance ratio :: Fraction of total variance captured by each component.
- PCA limitation :: Linear only; ignores labels; components are hard to interpret.
- t-SNE :: Non-linear visualisation preserving local neighbourhoods; perplexity parameter; no transform.
- t-SNE caveat :: Inter-cluster distances and cluster sizes are not meaningful.
- UMAP :: Graph-based non-linear reduction; faster than t-SNE, keeps more global structure, can transform new points.

# Feature engineering: encoding, missing values, outliers
<!-- mins: 13 | tags: feature-engineering, encoding, imputation, outliers -->

## Why this exists

Models only see numbers. Real data has categories ("Pune", "Delhi"), missing entries, dates, free text, skewed amounts and outliers. How you turn raw columns into numeric features often matters more than which algorithm you choose, especially for classical ML on tabular data. "Better features beat fancier models" is a well-worn truth.

## Numeric features

- **Scaling**: standardise for linear models, neural nets, kNN, SVMs (see the regularisation lesson).
- **Log transform** for right-skewed positive values (income, prices, counts): `log1p(x) = log(1 + x)` compresses the long tail so a few huge values do not dominate. A model predicting `log(price)` also turns multiplicative effects into additive ones.
- **Binning**: turn age into ranges (`18-25`, `26-35`, ...) when the effect is step-like or to make linear models non-linear. Loses information; trees do not need it.
- **Interactions and ratios**: `price_per_sqm = price / area`, `debt_to_income`. Domain knowledge shines here; a linear model cannot invent a ratio itself.
- **Polynomial features**: `x^2`, `x1 * x2` let linear models fit curves and interactions.

## Categorical features

**Nominal** categories have no order (city, colour). **Ordinal** ones do (small < medium < large; education level).

**One-hot encoding**: one binary column per category.

```text
city       city_Delhi  city_Mumbai  city_Pune
Pune   ->      0           0            1
Delhi  ->      1           0            0
Mumbai ->      0           1            0
```

Why not just map Pune=0, Delhi=1, Mumbai=2? That imposes a fake order and fake distances (Mumbai is "twice" Delhi) on a linear model. For nominal data, one-hot is the safe default for linear and distance-based models.

**Ordinal encoding**: map ordered categories to integers that respect the order (small=0, medium=1, large=2). Tree models can also use arbitrary integer codes for nominal data reasonably well, since they split on thresholds.

**High cardinality** (thousands of categories, like ZIP codes or product IDs): one-hot creates a huge sparse matrix. Options:

- Group rare categories into "other".
- **Target encoding**: replace each category with the mean target for that category. Powerful but **leaks** unless computed out-of-fold on training data only, with smoothing towards the global mean for rare categories.
- **Hashing**: hash categories into a fixed number of columns (collisions accepted).
- **Embeddings**: learn a dense vector per category.

## Embeddings preview

An embedding is a learned lookup table: each category ID maps to a dense vector of, say, 16 numbers, trained along with the model so that categories that behave similarly end up with similar vectors. In PyTorch: `nn.Embedding(num_categories, 16)`. Words in an LLM are embedded exactly this way. One-hot times a weight matrix is mathematically the same as an embedding lookup, just far less efficient.

## Missing values

First ask *why* the value is missing: random glitch, or meaningful (no credit history because the person is new)? Missingness itself can be predictive.

| Strategy | When |
|---|---|
| Drop rows | Few rows affected and missing at random |
| Drop the column | Mostly missing and not informative |
| Impute mean / median | Numeric; median is robust to outliers |
| Impute most frequent or "missing" category | Categorical |
| Add a missing-indicator column | When missingness may carry signal (do this with imputation) |
| Model-based imputation (kNN, iterative) | Correlated features, enough data |
| Leave as NaN | Models that handle it natively (HistGradientBoosting, XGBoost, LightGBM) |

Always fit imputers on training data only.

## Outliers

Detect:

- **IQR rule**: compute quartiles Q1, Q3 and `IQR = Q3 - Q1`; flag values below `Q1 - 1.5*IQR` or above `Q3 + 1.5*IQR`.
- **z-score**: flag `|x - mean| / std > 3` (but outliers inflate the std itself).
- Plots: box plots, histograms, scatter plots.

Worked: values `10, 11, 12, 12, 12, 13, 13, 14, 15, 102`. Q1 = 12, Q3 = 13.75, IQR = 1.75. Upper fence `13.75 + 2.625 = 16.4`. 102 is an outlier.

Handle:

- If it is a **data error** (age 999, negative price), fix or remove it.
- If it is **real but extreme**, consider clipping (winsorising) at a percentile, a log transform, robust losses (Huber, MAE), or tree models (robust to feature outliers).
- Never drop outliers blindly: in fraud detection, the outliers are the point.

## Dates, text and other types

- **Dates**: extract year, month, day of week, hour, is_weekend, days since an event. Cyclical features (hour, month) can be encoded as `sin` and `cos` so that 23:00 is close to 00:00.
- **Text**: bag-of-words counts or TF-IDF for classical models; embeddings from pretrained models for modern ones.
- **Geography**: distances to key points, region clusters.
- **Aggregates**: per-user counts and averages ("number of purchases in last 30 days"), computed strictly from past data to avoid time leakage.

## Doing it right in scikit-learn

`ColumnTransformer` applies different preprocessing to different columns, and goes inside a `Pipeline` so that everything is fitted on training data only and applied identically at prediction time.

## Pitfalls

- Fitting encoders, imputers or target encoders on the full dataset (leakage).
- Unseen categories at prediction time crashing the encoder: use `OneHotEncoder(handle_unknown="ignore")`.
- Features computed with future information (time leakage).
- Different preprocessing code in training and serving (training/serving skew).

## Try it

```python
import numpy as np, pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, OrdinalEncoder, StandardScaler, FunctionTransformer
from sklearn.impute import SimpleImputer

df = pd.DataFrame({
    "city":   ["Pune", "Delhi", np.nan, "Mumbai", "Pune"],
    "size":   ["small", "large", "medium", "small", "large"],
    "income": [30000, 120000, 45000, np.nan, 1_000_000],
    "age":    [25, 40, np.nan, 31, 52],
})

pre = ColumnTransformer([
    ("city", make_pipeline(SimpleImputer(strategy="constant", fill_value="missing"),
                           OneHotEncoder(handle_unknown="ignore")), ["city"]),
    ("size", OrdinalEncoder(categories=[["small", "medium", "large"]]), ["size"]),
    ("income", make_pipeline(SimpleImputer(strategy="median", add_indicator=True),
                             FunctionTransformer(np.log1p, feature_names_out="one-to-one"), StandardScaler()), ["income"]),
    ("age", make_pipeline(SimpleImputer(strategy="median"), StandardScaler()), ["age"]),
], sparse_threshold=0)

out = pre.fit_transform(df)
print(pre.get_feature_names_out())
print(np.round(out, 2))

x = np.array([10, 11, 12, 12, 12, 13, 13, 14, 15, 102])
q1, q3 = np.percentile(x, [25, 75]); iqr = q3 - q1
print("fences:", q1 - 1.5 * iqr, q3 + 1.5 * iqr, "outliers:", x[(x < q1 - 1.5 * iqr) | (x > q3 + 1.5 * iqr)])
```

### Interview angle

Expect "how do you handle categorical variables with many levels?", "how do you handle missing data?", "one-hot vs label encoding?", and "what is target encoding and its risk?" (leakage). Mentioning missing-indicator features and native NaN handling in boosted trees is a plus.

### Check yourself
- Why not encode nominal cities as 0, 1, 2 for a linear model? :: It imposes a fake order and fake distances between categories.
- What is target encoding's main risk and how do you mitigate it? :: Target leakage; compute it out-of-fold on training data with smoothing.
- When is a missing-indicator column useful? :: When the fact that a value is missing carries information about the target.
- State the IQR outlier rule. :: Flag values below `Q1 - 1.5 IQR` or above `Q3 + 1.5 IQR`.
- How do you encode hour of day so 23 and 0 are close? :: As `sin(2π h/24)` and `cos(2π h/24)`.

### Flashcards
- One-hot encoding :: One binary column per category; safe default for nominal data with linear models.
- Ordinal encoding :: Integers that respect a natural order (small < medium < large).
- Target encoding :: Replace a category with its mean target; must be out-of-fold to avoid leakage.
- Embedding :: Learned dense vector per category ID; `nn.Embedding`; equivalent to one-hot times a matrix.
- Log transform :: `log1p(x)` compresses right-skewed positive features.
- Median imputation :: Fill numeric NaNs with the training median; robust to outliers.
- `handle_unknown="ignore"` :: Lets OneHotEncoder accept unseen categories at prediction time.
- ColumnTransformer :: Applies different preprocessing to different columns inside a Pipeline.

# Hyperparameter tuning: grid, random, Bayesian
<!-- mins: 10 | tags: hyperparameters, grid-search, random-search, optuna -->

## Why this exists

Every model has knobs that are not learned: tree depth, learning rate, regularisation strength, number of neighbours. The right values can change performance dramatically, and they depend on the data. Tuning is the systematic search for good values, done without fooling yourself about the final score.

## Parameters vs hyperparameters (again)

Parameters are fitted by the training algorithm. Hyperparameters configure the algorithm and are chosen by evaluating trained models on validation data (or by cross-validation). The final test set is never used for tuning.

## Grid search

Try every combination from a list of values per hyperparameter.

```text
C:     [0.1, 1, 10, 100]
gamma: [0.001, 0.01, 0.1, 1]
-> 4 x 4 = 16 combinations; with 5-fold CV = 80 model fits
```

Simple and exhaustive, but the cost multiplies with each added hyperparameter: 5 hyperparameters with 5 values each is 3125 combinations. Grid search also wastes effort when some hyperparameters barely matter.

## Random search

Sample combinations at random from distributions, for a fixed budget of trials.

Why it beats grid search with the same budget: usually only a few hyperparameters matter. A 3x3 grid tests only 3 distinct values of the important one; 9 random trials test 9 distinct values of it.

```text
grid (9 trials)                random (9 trials)
important ->                   important ->
 x  x  x                        x     x  x
 x  x  x                         x  x     x
 x  x  x                        x    x  x
only 3 distinct values tried   9 distinct values tried
```

**Sample on the right scale**: learning rates and regularisation strengths span orders of magnitude, so sample them **log-uniformly** (e.g. between 1e-5 and 1e-1), not uniformly (which would put 90% of samples between 0.01 and 0.1).

## Bayesian optimisation

Each trial is expensive, so use previous results to choose the next trial smartly. A **surrogate model** (a Gaussian process, or tree-structured Parzen estimators in Optuna/Hyperopt) predicts the score for untried settings along with its uncertainty. An **acquisition function** picks the next point to balance exploitation (near the current best) and exploration (where uncertainty is high).

Worth it when each trial takes minutes to hours and the budget is tens to hundreds of trials. Popular tool: **Optuna**.

## Early stopping of bad trials

**Successive halving** and **Hyperband**: start many configurations with a small budget (few epochs or a data subset), keep the best half, double their budget, repeat. Bad configurations are killed early. scikit-learn has `HalvingGridSearchCV`; Optuna has pruners.

## Avoiding self-deception

- Tuning on a validation set makes that validation score optimistic (you picked the maximum of many noisy estimates). Report performance on an untouched **test set**.
- With small data, **nested cross-validation** gives an honest estimate: an inner CV loop tunes, an outer CV loop evaluates the whole tuning procedure.
- Put preprocessing inside the pipeline being tuned, so each CV fold refits it.
- Keep the search space sensible; a tiny improvement from a huge search is often noise.

## Practical order of attack

1. Start with library defaults and a solid validation setup.
2. Tune the most impactful hyperparameters first: learning rate (boosting, neural nets), regularisation strength, model capacity (depth, leaves, layers).
3. Use random search or Optuna with log-scaled ranges.
4. Narrow the range around good regions; re-run if needed.
5. Retrain the final configuration on train + validation data, evaluate once on test.

## Try it

```python
import numpy as np
from scipy.stats import loguniform
from sklearn.datasets import load_breast_cancer
from sklearn.model_selection import GridSearchCV, RandomizedSearchCV, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC

X, y = load_breast_cancer(return_X_y=True)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=0, stratify=y)
pipe = Pipeline([("scale", StandardScaler()), ("svc", SVC())])  # step names prefix the params

grid = GridSearchCV(pipe, {"svc__C": [0.1, 1, 10, 100], "svc__gamma": [0.001, 0.01, 0.1, 1]},
                    cv=5, n_jobs=-1).fit(X_tr, y_tr)
print("grid best:", grid.best_params_, round(grid.best_score_, 4))

rand = RandomizedSearchCV(pipe, {"svc__C": loguniform(1e-2, 1e3), "svc__gamma": loguniform(1e-4, 1e0)},
                          n_iter=16, cv=5, random_state=0, n_jobs=-1).fit(X_tr, y_tr)
print("random best:", {k: round(v, 4) for k, v in rand.best_params_.items()}, round(rand.best_score_, 4))

print("test accuracy of the tuned model:", round(rand.score(X_te, y_te), 4))  # evaluated once

# Optuna sketch (pip install optuna):
# def objective(trial):
#     C = trial.suggest_float("C", 1e-2, 1e3, log=True)
#     return cross_val_score(make_pipeline(StandardScaler(), SVC(C=C)), X_tr, y_tr, cv=5).mean()
# optuna.create_study(direction="maximize").optimize(objective, n_trials=50)
```

### Check yourself
- Why does random search often beat grid search with the same budget? :: Few hyperparameters matter; random search tries many more distinct values of each.
- How should you sample a learning rate range of 1e-5 to 1e-1? :: Log-uniformly, so each order of magnitude gets equal coverage.
- What does Bayesian optimisation add over random search? :: A surrogate model of score vs hyperparameters and an acquisition function that chooses promising trials.
- Why is the best validation score after tuning optimistic? :: It is the maximum over many noisy estimates; selection bias.
- What is nested cross-validation for? :: Honest performance estimates when tuning: the inner loop tunes, the outer loop evaluates.

### Flashcards
- Grid search :: Exhaustive search over a hyperparameter grid; cost multiplies per hyperparameter.
- Random search :: Samples configurations from distributions; more efficient when few hyperparameters matter.
- Log-uniform sampling :: Sample the exponent uniformly; for learning rates and regularisation strengths.
- Bayesian optimisation :: Surrogate model plus acquisition function to pick the next trial; e.g. Optuna (TPE).
- Successive halving / Hyperband :: Give many configs small budgets, keep the best, increase their budget.
- Pipeline parameter naming :: `stepname__param`, e.g. `svc__C`.
- Nested CV :: Inner CV tunes hyperparameters; outer CV estimates generalisation of the whole procedure.

# End-to-end project: Titanic with a scikit-learn Pipeline
<!-- mins: 15 | tags: project, pipeline, sklearn, workflow -->

## Why this exists

Individual techniques only become a skill when you chain them into a complete, leak-free workflow. This lesson walks through a full supervised learning project on the classic Titanic dataset (predict which passengers survived), in the order a professional would do it. The same template applies to churn, fraud, credit or any tabular problem.

## Step 1: frame the problem

- **Task**: binary classification. Input: passenger attributes. Output: probability of survival.
- **Label**: `Survived` (1/0). Known for 891 passengers.
- **Metric**: accuracy is acceptable here (about 38% positives, mild imbalance); we will also look at precision and recall.
- **Baseline**: always predict the majority class ("died"), about 62% accuracy. Any model must beat this.
- **Prediction-time availability**: only use information known before the outcome. The OpenML version of this dataset includes `boat` (lifeboat number) and `body` (body identification number): both are only known *because of* the outcome. Using them is target leakage and produces a near-perfect, useless model.

## Step 2: load and explore (EDA)

```python
import pandas as pd
URL = "https://raw.githubusercontent.com/datasciencedojo/datasets/master/titanic.csv"
df = pd.read_csv(URL)                                 # 891 rows, 12 columns
print(df.head())
print(df.isna().sum()[lambda s: s > 0])               # Age 177, Cabin 687, Embarked 2 missing
print(df["Survived"].mean())                          # 0.384 survived
print(df.groupby("Sex")["Survived"].mean())           # female 0.742, male 0.189
print(df.groupby("Pclass")["Survived"].mean())        # 1st 0.630, 2nd 0.473, 3rd 0.242
```

Findings that shape the model: sex and class are hugely predictive ("women and children first", upper decks nearer lifeboats); age is missing for 20% of rows; cabin is mostly missing (drop it, or extract the deck letter as an extension); name and ticket are free text (drop for a first version).

## Step 3: features and split

```python
from sklearn.model_selection import train_test_split

df["FamilySize"] = df["SibSp"] + df["Parch"] + 1      # row-wise feature: no leakage risk
y = df["Survived"]
X = df.drop(columns=["Survived", "PassengerId", "Name", "Ticket", "Cabin"])
num = ["Age", "SibSp", "Parch", "Fare", "FamilySize"]
cat = ["Pclass", "Sex", "Embarked"]
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, stratify=y, random_state=42)
```

Rule: features computed **within one row** (like FamilySize) are safe before splitting. Anything computed **across rows** (means, medians, encodings, scalers) must be fitted on training data only, which is what the pipeline guarantees.

## Step 4: preprocessing pipeline

```python
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import OneHotEncoder, StandardScaler

pre = ColumnTransformer([
    ("num", Pipeline([("imp", SimpleImputer(strategy="median", add_indicator=True)),  # Age NaN -> median + flag
                      ("sc", StandardScaler())]), num),
    ("cat", Pipeline([("imp", SimpleImputer(strategy="most_frequent")),               # 2 missing Embarked
                      ("oh", OneHotEncoder(handle_unknown="ignore"))]), cat),
])
```

```text
raw DataFrame
   ├── numeric cols ──> median impute (+ missing flag) ──> standardise ──┐
   └── categorical  ──> mode impute ──> one-hot ──────────────────────────┴──> model
```

## Step 5: compare models with cross-validation

```python
from sklearn.model_selection import cross_val_score
from sklearn.dummy import DummyClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier

models = {
    "baseline": DummyClassifier(strategy="most_frequent"),
    "logreg":   LogisticRegression(max_iter=1000),
    "forest":   RandomForestClassifier(n_estimators=300, random_state=42),
}
for name, m in models.items():
    pipe = Pipeline([("pre", pre), ("model", m)])
    s = cross_val_score(pipe, X_tr, y_tr, cv=5)          # preprocessing refitted per fold
    print(f"{name:9s} {s.mean():.3f} ± {s.std():.3f}")
# baseline ≈ 0.617, logreg ≈ 0.796, forest ≈ 0.789
```

Note the standard deviations (about 0.02–0.05): differences of one or two points between models are within noise.

## Step 6: tune

```python
from sklearn.model_selection import GridSearchCV
pipe = Pipeline([("pre", pre), ("model", RandomForestClassifier(n_estimators=300, random_state=42))])
grid = GridSearchCV(pipe, {"model__max_depth": [4, 6, 8, None],
                           "model__min_samples_leaf": [1, 3, 5]}, cv=5, n_jobs=-1)
grid.fit(X_tr, y_tr)
print(grid.best_params_, grid.best_score_)              # e.g. depth 8, leaf 3, ≈ 0.82
```

## Step 7: final evaluation on the test set, once

```python
from sklearn.metrics import classification_report, confusion_matrix
best = grid.best_estimator_                              # refit on all training data
pred = best.predict(X_te)
print(confusion_matrix(y_te, pred))                      # ≈ [[102 8] [26 43]]
print(classification_report(y_te, pred, digits=3))       # accuracy ≈ 0.81
```

Reading the result: precision for survivors is high (0.84) but recall is lower (0.62): the model misses about a third of survivors, typically men who survived or women in third class who did not. If recall mattered more, lower the decision threshold using `predict_proba`.

## Step 8: save and use

```python
import joblib
joblib.dump(best, "titanic_model.joblib")                # the WHOLE pipeline: preprocessing + model
model = joblib.load("titanic_model.joblib")
new = pd.DataFrame([{"Pclass": 3, "Sex": "male", "Age": 22, "SibSp": 0, "Parch": 0,
                     "Fare": 7.25, "Embarked": "S", "FamilySize": 1}])
print(model.predict_proba(new)[:, 1])                    # low survival probability
```

Saving the whole pipeline means production applies exactly the same preprocessing as training, preventing training/serving skew.

## Step 9: iterate

Ideas, each validated with CV on the training set: extract title from names (Mr, Mrs, Master, Miss), deck letter from cabin, ticket group sizes; try gradient boosting; calibrate probabilities; inspect errors to find patterns the model misses.

## The checklist

```text
1 frame: task, label, metric, baseline, what is known at prediction time
2 EDA: shapes, missing values, distributions, label balance, quick relationships
3 split first (stratified / by time / by group as appropriate)
4 preprocessing inside a Pipeline / ColumnTransformer
5 baseline, then simple model, then complex models, compared by CV (mean ± std)
6 tune the promising one
7 test set once; error analysis
8 save the whole pipeline; document metrics and data version
```

## Try it

Run the steps above in order in one Colab notebook (they share variables), or run this condensed version:

```python
import pandas as pd
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.linear_model import LogisticRegression

df = pd.read_csv("https://raw.githubusercontent.com/datasciencedojo/datasets/master/titanic.csv")
df["FamilySize"] = df["SibSp"] + df["Parch"] + 1
df["Title"] = df["Name"].str.extract(r",\s*([^\.]+)\.")[0]              # 'Mr', 'Mrs', 'Master', ...
df["Title"] = df["Title"].where(df["Title"].isin(["Mr", "Mrs", "Miss", "Master"]), "Rare")
y = df["Survived"]
X = df[["Pclass", "Sex", "Age", "SibSp", "Parch", "Fare", "Embarked", "FamilySize", "Title"]]
num, cat = ["Age", "SibSp", "Parch", "Fare", "FamilySize"], ["Pclass", "Sex", "Embarked", "Title"]
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, stratify=y, random_state=42)

pre = ColumnTransformer([
    ("num", Pipeline([("imp", SimpleImputer(strategy="median")), ("sc", StandardScaler())]), num),
    ("cat", Pipeline([("imp", SimpleImputer(strategy="most_frequent")),
                      ("oh", OneHotEncoder(handle_unknown="ignore", sparse_output=False))]), cat),
])
for m in [LogisticRegression(max_iter=1000), HistGradientBoostingClassifier(max_depth=3, random_state=0)]:
    pipe = Pipeline([("pre", pre), ("model", m)])
    cv = cross_val_score(pipe, X_tr, y_tr, cv=5).mean()
    test = pipe.fit(X_tr, y_tr).score(X_te, y_te)
    print(f"{type(m).__name__:32s} CV {cv:.3f}  test {test:.3f}")
```

### Interview angle

"Walk me through how you would build a model for X" is the most common open-ended ML question. Structure the answer like the checklist: framing and metric, baseline, data split, preprocessing without leakage, model progression, validation, error analysis, deployment.

### Check yourself
- Why must `boat` and `body` be excluded from Titanic features? :: They are only known because of the outcome (target leakage), so they are unavailable at prediction time.
- Which features can be computed before the split without leakage? :: Row-wise features (e.g. FamilySize from the same row); not anything using statistics across rows.
- Why save the whole pipeline instead of just the model? :: Production must apply identical preprocessing; saving the pipeline prevents training/serving skew.
- What is the role of the DummyClassifier? :: A baseline: the score a trivial model gets, which any real model must beat.
- When do you touch the test set? :: Once, at the end, after all model choices and tuning are done.

### Flashcards
- First step of any ML project :: Frame it: task type, label, metric, baseline, features available at prediction time.
- Split before fitting anything :: Every fitted preprocessing step must see training data only.
- ColumnTransformer + Pipeline :: Per-column preprocessing chained with a model, refitted per CV fold.
- Comparing models :: Cross-validated mean ± std on training data; small differences may be noise.
- Final evaluation :: One test-set evaluation plus confusion matrix and error analysis.
- `joblib.dump(pipeline)` :: Persists preprocessing and model together for consistent serving.
- Titanic strongest signals :: Sex and passenger class.

# ML system design basics
<!-- mins: 13 | tags: system-design, mlops, monitoring, ab-testing, drift -->

## Why this exists

A model in a notebook creates no value. A model in production meets a different world: live data that drifts, latency budgets, feature pipelines that can break, and business metrics that may not move even when offline metrics improve. ML system design interviews test whether you can think end to end. Most of the work in real ML systems is everything around the model.

## Step 1: problem framing

Turn a vague business goal into an ML task.

```text
business goal:   "reduce fraud losses"
ML task:         binary classification per transaction: P(fraud)
label:           chargeback confirmed within 60 days (note the delay!)
decision:        block if P > t1; send to manual review if t2 < P < t1
constraints:     < 50 ms latency, 2,000 transactions/second, explainable declines
```

Questions to ask: Is ML needed, or would rules do? What is the label and how is it collected? How noisy and delayed is it? What happens on errors (cost of false positives vs negatives)? What is a non-ML baseline?

## Step 2: data

Sources, volume, freshness; how labels are obtained (logs, human annotation, implicit feedback such as clicks); sampling and class balance; privacy and consent; train/validation/test splits by **time** for anything that will predict the future.

Beware **feedback loops**: a recommender trained on clicks only sees items it already chose to show; a fraud model's blocked transactions never get a label.

## Step 3: features and the feature pipeline

Batch features (user's 30-day purchase count, computed daily) vs real-time features (transactions in the last 5 minutes, computed from a stream). A **feature store** keeps one definition of each feature and serves the same values to training (historical, point-in-time correct) and to serving (low latency).

## Step 4: model

Start simple (logistic regression, gradient boosted trees) and only add complexity when the gain is worth the cost in latency, maintenance and interpretability. Consider multi-stage designs for scale: a cheap model narrows millions of candidates to hundreds, an expensive model ranks those (the standard architecture of recommendation and search systems).

## Offline vs online metrics

**Offline metrics** are computed on held-out historical data: AUC, log loss, RMSE, precision@k. Fast and cheap.

**Online metrics** are measured on live users: click-through rate, conversion, revenue, fraud losses, retention, latency.

They often disagree. An offline AUC gain might not move revenue because the metric is a poor proxy, the historical data is biased by the old system, or the change affects only cases that do not matter commercially. Offline metrics gate a model; online experiments decide.

## Training/serving skew

The model sees different data in production than in training. Causes:

- Feature computed by different code paths (Python batch job vs Java service) with subtle differences.
- Preprocessing (scaler, encoder) not applied, or applied with different parameters, at serving time.
- Time travel in training data: features computed with information not yet available at prediction time.
- Missing-value handling that differs.

Prevention: shared feature code or a feature store, saving the full pipeline, logging the features actually used at serving time and training on those logs, and comparing feature distributions between training and serving.

## Drift

The world changes after deployment.

- **Data (covariate) drift**: the input distribution `P(x)` changes. New user demographics, a new phone model, inflation changing prices.
- **Label (prior) drift**: `P(y)` changes. Fraud rate doubles during holidays.
- **Concept drift**: the relationship `P(y | x)` changes. Fraudsters adapt; what used to be a safe pattern becomes risky.

Detect by monitoring distributions (population stability index, KS test, simple statistics per feature), prediction distributions, and performance once labels arrive. Respond by retraining on recent data (scheduled, or triggered by drift alerts).

## Monitoring checklist

```text
system:      latency (p50, p99), throughput, errors, timeouts, resource use
data:        schema violations, missing rates, feature distributions vs training
predictions: score distribution, fraction of positives, confidence
performance: online metrics; offline metrics once delayed labels arrive
business:    the KPI the model is meant to move
```

Plus a fallback: if the model service fails, what happens? (A rule-based default, the previous model, or fail-open/fail-closed by policy.)

## Deployment and A/B testing

Before full rollout:

- **Shadow mode**: the new model receives live traffic and logs predictions, but its decisions are not used. Catches crashes, latency issues and skew safely.
- **Canary**: route a small percentage of traffic to the new model and watch for problems.
- **A/B test**: randomly assign users to control (old model) and treatment (new model); compare the primary online metric.

A/B testing essentials:

- Randomise by the right unit (usually user, not request, so one user gets a consistent experience).
- Decide the primary metric, guardrail metrics (latency, complaints, revenue) and the minimum detectable effect **before** starting.
- Compute the required sample size; run for full weekly cycles; do not stop early when the result looks good ("peeking" inflates false positives).
- Use a significance test (p-value / confidence interval) to judge whether the difference is real.
- Watch for novelty effects and network effects (users influencing each other).

## A template for design interviews

```text
1 clarify: goal, users, scale, latency, constraints
2 frame: ML task, label, offline + online metrics, baseline
3 data: sources, labelling, splits, biases, feedback loops
4 features: key signals, batch vs real-time, feature store
5 model: simple baseline -> stronger model; multi-stage if large scale
6 serving: batch vs online inference, latency, caching, fallback
7 evaluation: offline, then shadow / canary / A/B test
8 monitoring and retraining: drift, skew, alerts, retrain cadence
```

## Try it

Simulate covariate drift detection with a simple distribution comparison:

```python
import numpy as np
from scipy.stats import ks_2samp

rng = np.random.default_rng(0)
train_amounts = rng.lognormal(mean=3.0, sigma=0.8, size=20_000)    # training-time feature
live_same = rng.lognormal(mean=3.0, sigma=0.8, size=5_000)         # production, no drift
live_drift = rng.lognormal(mean=3.3, sigma=0.8, size=5_000)        # production, prices rose

def psi(expected, actual, bins=10):
    edges = np.quantile(expected, np.linspace(0, 1, bins + 1))      # bins from training data
    edges[0], edges[-1] = -np.inf, np.inf
    e = np.histogram(expected, edges)[0] / len(expected)
    a = np.histogram(actual, edges)[0] / len(actual)
    e, a = np.clip(e, 1e-6, None), np.clip(a, 1e-6, None)
    return np.sum((a - e) * np.log(a / e))                          # population stability index

for name, live in [("no drift", live_same), ("drift", live_drift)]:
    print(f"{name:9s} PSI={psi(train_amounts, live):.3f}  KS p-value={ks_2samp(train_amounts, live).pvalue:.3g}")
# Rule of thumb: PSI < 0.1 stable, 0.1-0.25 moderate shift, > 0.25 significant shift
```

### Interview angle

Typical prompts: "design a fraud detection system", "design a news feed ranker", "design a product recommender". Interviewers look for framing, sensible metrics, data and label thinking, a simple-first model, skew and drift awareness, and a rollout plan with A/B testing.

### Check yourself
- Why can offline and online metrics disagree? :: Offline metrics are proxies on historical, system-biased data; the business outcome depends on user behaviour and on which cases change.
- What is training/serving skew and one way to prevent it? :: Production features differ from training features; prevent with shared feature code or a feature store and saving the full pipeline.
- Distinguish data drift from concept drift. :: Data drift: P(x) changes; concept drift: P(y|x), the relationship itself, changes.
- What is shadow mode? :: Running a new model on live traffic and logging its predictions without acting on them.
- Why is peeking at an A/B test and stopping early a problem? :: Repeated checking inflates the false-positive rate; decide sample size in advance.

### Flashcards
- Problem framing :: Map the business goal to an ML task, label, decision rule, metrics and constraints.
- Offline vs online metrics :: Offline: computed on held-out historical data (AUC); online: live business outcomes (CTR, revenue).
- Training/serving skew :: Mismatch between features at training time and at serving time.
- Feature store :: One definition of each feature, served consistently for training and low-latency inference.
- Covariate drift :: Input distribution P(x) shifts after deployment.
- Concept drift :: The mapping P(y|x) changes, e.g. fraudsters adapting.
- A/B test essentials :: Randomise by user, pre-register the metric and sample size, guardrails, no early peeking.
- Feedback loop :: The model's own decisions shape its future training data.

# Classic ML interview questions: rapid fire
<!-- mins: 14 | tags: interview, review, rapid-fire -->

## How to use this lesson

These are short, high-frequency questions with crisp answers. Say each answer aloud before reading it. If you cannot explain one, revisit its lesson. Interviewers usually follow up with "why?" or "give an example", so know the reasoning, not just the phrase.

## Fundamentals

**Q: Supervised vs unsupervised learning?**
Supervised learns a mapping from inputs to given labels (regression, classification). Unsupervised finds structure in unlabelled data (clustering, dimensionality reduction).

**Q: What is overfitting and how do you detect it?**
The model fits noise in the training data; training error is low while validation error is much higher. Detect with a held-out set or cross-validation and learning curves.

**Q: Explain the bias-variance trade-off.**
Expected error = bias² + variance + noise. Simple models err systematically (bias); flexible models are sensitive to the sample (variance). Choose complexity to minimise the sum.

**Q: Why do we need a validation set and a test set?**
Validation guides choices (hyperparameters, model selection); every choice made with it biases it upward. The test set, used once, gives an unbiased final estimate.

**Q: What is data leakage?**
Information unavailable at prediction time reaches training: preprocessing fitted on all data, target-derived features, future data, duplicates across splits.

## Models

**Q: Linear vs logistic regression?**
Linear predicts a real number with MSE. Logistic predicts a probability via sigmoid with cross-entropy; its decision boundary is linear.

**Q: Why is logistic regression's loss cross-entropy, not MSE?**
Cross-entropy is the Bernoulli negative log-likelihood, convex for logistic regression, and gives strong gradients when confidently wrong; MSE with a sigmoid is non-convex and saturates.

**Q: L1 vs L2 regularisation?**
L2 (ridge) shrinks weights smoothly; L1 (lasso) drives some weights exactly to zero, performing feature selection. L1's gradient is a constant push; L2's shrinks with the weight.

**Q: How does a decision tree choose a split?**
Greedily picks the feature and threshold that maximise impurity reduction (Gini or entropy for classification, variance for regression).

**Q: Random forest vs gradient boosting?**
Random forest: deep trees trained independently on bootstrap samples with feature subsampling, averaged; reduces variance; hard to overfit by adding trees. Gradient boosting: shallow trees added sequentially to fit residuals (negative gradients); reduces bias; needs learning rate and early stopping; usually more accurate when tuned.

**Q: What is the kernel trick?**
Replace dot products with a kernel function equal to a dot product in a high-dimensional feature space, getting non-linear boundaries without computing the features.

**Q: Why is Naive Bayes "naive"?**
It assumes features are conditionally independent given the class. Works surprisingly well for text; probabilities are poorly calibrated.

**Q: How does k-means work and what are its weaknesses?**
Alternate assigning points to the nearest centroid and moving centroids to the mean. Needs k, sensitive to initialisation, scale and outliers, assumes spherical similar-size clusters.

**Q: kNN: what happens as k grows?**
Smoother boundaries: variance falls, bias rises. k = 1 overfits; k = n predicts the majority class.

**Q: What is PCA?**
Projects centred data onto the orthogonal directions of maximum variance (eigenvectors of the covariance matrix / right singular vectors of the data). Linear, unsupervised; standardise first.

## Optimisation

**Q: Explain gradient descent and the learning rate.**
Repeatedly step parameters against the gradient of the loss. Too small: slow. Too large: oscillation or divergence.

**Q: Batch vs stochastic vs mini-batch gradient descent?**
Full dataset per step (accurate, slow) vs one example (noisy, cheap) vs a small batch (the practical balance, GPU-friendly, noise helps escape saddles).

**Q: Why does feature scaling help gradient descent?**
Unscaled features make the loss surface an elongated valley, causing zig-zagging; scaling makes it rounder so steps point toward the minimum.

**Q: What is backpropagation?**
The chain rule applied in reverse over the computation graph, reusing upstream gradients to compute all parameter gradients in about the cost of one forward pass.

## Evaluation

**Q: Precision vs recall? When does each matter?**
Precision: fraction of predicted positives that are right (matters when false positives are costly, e.g. spam filtering). Recall: fraction of actual positives found (matters when misses are costly, e.g. cancer screening).

**Q: What does ROC-AUC measure?**
Ranking quality across all thresholds: the probability a random positive scores above a random negative. 0.5 is random.

**Q: Why is accuracy misleading on imbalanced data, and what do you do?**
Predicting the majority class scores high. Use precision, recall, F1, PR-AUC; stratify; use class weights or resampling on the training split; tune the threshold.

**Q: RMSE vs MAE?**
Both in target units; RMSE penalises large errors more (and is minimised by the mean), MAE is robust to outliers (minimised by the median).

**Q: How do you validate a time-series model?**
Time-based splits: train on the past, validate on the future (rolling or expanding windows); never shuffle.

## Practical

**Q: How do you handle missing values?**
Understand why they are missing; drop, impute (median/mode) with optional missing indicators, model-based imputation, or use models that handle NaN natively. Fit imputers on training data only.

**Q: How do you handle categorical variables?**
One-hot for nominal with few levels; ordinal encoding for ordered; target encoding (out-of-fold), hashing or embeddings for high cardinality.

**Q: Your model is 99% accurate on training and 70% on validation. What do you do?**
It is overfitting: get more data, regularise, simplify the model, use early stopping or ensembling, check for leakage between duplicates or differing distributions.

**Q: Your model performs great offline but poorly in production. Why?**
Training/serving skew, data or concept drift, leakage in offline evaluation, a non-representative test set, or a misaligned offline metric.

**Q: Why do gradient boosted trees win on tabular data?**
They handle heterogeneous, unscaled features, missing values and interactions natively and are data-efficient; neural nets need structured inputs (images, text) and lots of data to shine.

**Q: Generative vs discriminative models?**
Generative models learn `P(x|y)` and `P(y)` (Naive Bayes); discriminative models learn `P(y|x)` directly (logistic regression, most neural nets).

**Q: What is cross-entropy and why is it the loss for LLMs?**
`-log` of the probability the model assigns to the correct class or token: the negative log-likelihood of a categorical distribution. Perplexity is its exponential.

## Try it

Quiz yourself with a script that shuffles the questions:

```python
import random

qa = {
    "Bias-variance decomposition": "E[err] = bias^2 + variance + noise",
    "L1 vs L2": "L1 sparsity (exact zeros); L2 smooth shrinkage (weight decay)",
    "ROC-AUC meaning": "P(random positive scored above random negative)",
    "Gradient boosting fits": "negative gradient (residuals) with small trees, sequentially",
    "Random forest adds to bagging": "random feature subset at each split",
    "k-means steps": "assign to nearest centroid, update centroid to mean",
    "Precision": "TP / (TP + FP)",
    "Recall": "TP / (TP + FN)",
    "Leakage example": "scaler fitted before split; target-derived feature",
    "Why scale features for GD": "rounder loss surface, no zig-zag",
}
items = list(qa.items())
random.shuffle(items)
for q, a in items[:5]:
    input(f"Q: {q}  (press Enter to reveal)")   # in Colab, an input box appears
    print("A:", a, "\n")
```

### Check yourself
- In one sentence each: bagging reduces what, boosting reduces what? :: Bagging mainly reduces variance; boosting mainly reduces bias.
- What are two reasons a model can look great offline and fail in production? :: Training/serving skew and drift (also leakage or a misaligned offline metric).
- When is recall more important than precision? :: When missing a positive is costly, e.g. disease screening or safety-critical detection.
- Why does L1 regularisation produce sparse models? :: Its constant-magnitude gradient pushes small weights all the way to exactly zero.
- What is the probabilistic interpretation of ROC-AUC? :: The probability a randomly chosen positive is scored higher than a randomly chosen negative.

### Flashcards
- Overfitting fixes :: More data, regularisation, simpler model, early stopping, ensembling, augmentation.
- Underfitting fixes :: More flexible model, better features, less regularisation, train longer.
- Bagging vs boosting :: Parallel independent models averaged (variance) vs sequential error-correcting weak learners (bias).
- Imbalanced data toolkit :: PR-AUC/F1, stratified splits, class weights, resampling on train only, threshold tuning.
- Time-series validation :: Train on past, validate on future; never shuffle.
- Offline-great, online-poor :: Suspect skew, drift, leakage, or a proxy metric misaligned with the goal.
- Generative vs discriminative :: `P(x|y)P(y)` vs `P(y|x)`.
- Cross-entropy for LLMs :: Negative log-probability of the correct next token; perplexity = exp(loss).
