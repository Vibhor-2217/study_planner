# What machine learning is
<!-- mins: 12 | tags: ml-basics, supervised, unsupervised, reinforcement -->

> [!TLDR]
> Machine learning means writing a *family* of functions with adjustable numbers, then letting an algorithm pick the numbers that best reproduce known examples. You trade hand-written rules for data plus an optimisation procedure. Everything later in this track (losses, models, evaluation) is a refinement of that one idea.

## The problem

Write a function that decides whether an email is spam. The traditional approach: write rules. "If it contains 'free money', spam. If the sender is in contacts, not spam." This works for a week. Spammers change wording, rules multiply into thousands of brittle special cases, and nobody can maintain them.

Now try: "is there a cat in this image?" Nobody can even write the rules. You know a cat when you see one, but you cannot express it as `if` statements over pixel values.

## The idea: learn the rules from examples

Machine learning flips the process.

```diagram
{"type":"flow","title":"Programming vs machine learning","gap":[170,80],"nodes":[
 {"id":"r","label":"Rules","sub":"written by you","col":0,"row":0},
 {"id":"d1","label":"Data","col":0,"row":1},
 {"id":"p","label":"Program","col":1,"row":0.5},
 {"id":"a1","label":"Answers","col":2,"row":0.5},
 {"id":"d2","label":"Data","col":0,"row":2.3},
 {"id":"a2","label":"Answers","sub":"labels","col":0,"row":3.3},
 {"id":"l","label":"Learning algorithm","col":1,"row":2.8,"hl":true},
 {"id":"m","label":"Rules = model","sub":"f(x; θ)","col":2,"row":2.8,"hl":true}],
 "edges":[{"from":"r","to":"p"},{"from":"d1","to":"p"},{"from":"p","to":"a1"},
 {"from":"d2","to":"l"},{"from":"a2","to":"l"},{"from":"l","to":"m","hl":true}],
 "groups":[{"label":"Traditional","nodes":["r","d1","p","a1"]},{"label":"Machine learning","nodes":["d2","a2","l","m"]}],
 "caption":"ML takes data and answers as input and produces the rules (a model) as output."}
```

Instead of writing the function, you write a *family* of functions with adjustable numbers (parameters) and an automatic procedure that picks the numbers which best reproduce known examples. The result, the trained model, is then used on new inputs.

> [!ANALOGY]
> You do not teach a child "a dog has four legs, fur, and ...". You point at many dogs and say "dog". The child builds the concept internally. ML does the same, with a lot more examples and a lot less common sense.

> [!KEY]
> A model is a parameterised function \( \hat{y} = f(x; \theta) \). "Learning" is choosing \( \theta \) from data. The magic is not in any single model; it is in choosing \( \theta \) so the function works on examples it has **never seen**.

## Vocabulary

| Term | Meaning | Example (house prices) |
|---|---|---|
| sample / example / instance | one data point | one house |
| feature / input \( x \) | a measured property | area, rooms, location |
| label / target \( y \) | what we want to predict | the sale price |
| model \( f \) | function mapping \( x \) to a prediction \( \hat{y} = f(x) \) | \( \hat{y} = w \cdot x + b \) |
| parameters / weights \( \theta \) | numbers inside the model that are learned | \( w, b \) |
| training / fitting | choosing parameters using data | `model.fit(X, y)` |
| inference / prediction | using the trained model on new data | `model.predict(X_new)` |
| hyperparameter | setting chosen by you, not learned | learning rate, tree depth |

The data is usually a matrix \( X \) of shape `(n_samples, n_features)` and a vector \( y \) of length `n_samples`. Row \( i \) of \( X \) is one example \( x_i \in \mathbb{R}^d \).

## Types of machine learning

```diagram
{"type":"mindmap","center":"ML types","width":520,"branches":[
 {"label":"Supervised (x, y)","items":["Regression: y is a number","Classification: y is a class","Multi-label: several tags"],"hl":true},
 {"label":"Unsupervised (x only)","items":["Clustering","Dimensionality reduction","Anomaly detection"]},
 {"label":"Self-supervised","items":["Predict next token (GPT)","Predict masked token (BERT)","Labels come from data"]},
 {"label":"Reinforcement","items":["Agent, actions, rewards","Games, robotics","RLHF for chatbots"]},
 {"label":"Semi-supervised","items":["Few labels","Lots of unlabelled data"]}]}
```

**Supervised learning**: every training example has a label. Learn the mapping \( x \to y \).

- **Regression**: \( y \) is a number. Predict a house price, tomorrow's temperature, delivery time.
- **Classification**: \( y \) is a category. Spam or not (binary), which digit 0–9 (multi-class), which tags apply (multi-label).

**Unsupervised learning**: no labels. Find structure in \( X \) itself.

- **Clustering**: group similar customers.
- **Dimensionality reduction**: compress 1000 features to 10 while keeping the important variation.
- **Anomaly detection**: flag unusual transactions.

**Self-supervised learning**: labels are created automatically from the data itself. Hide part of the input and predict it. "Predict the next word" (GPT-style LLMs) or "predict the masked word" (BERT). No human labelling, so it scales to trillions of words. This is how foundation models are pretrained.

**Reinforcement learning (RL)**: an agent takes actions in an environment and receives rewards. No correct answer per step; it learns which actions lead to high cumulative reward by trial and error. Game-playing agents, robotics, and RLHF (reinforcement learning from human feedback) used to align chatbots.

**Semi-supervised**: a few labels plus lots of unlabelled data.

| | labels? | learns |
|---|---|---|
| supervised | yes (human) | \( x \to y \) |
| unsupervised | no | structure of \( x \) |
| self-supervised | yes (automatic) | predict hidden parts of \( x \) |
| reinforcement | rewards | actions that maximise reward |

## What learning means, precisely

> [!MATH] Supervised learning as risk minimisation
> Assume examples \( (x, y) \) are drawn independently from an unknown distribution \( P \). A loss \( \ell(\hat{y}, y) \) scores one prediction. What we truly want is low **expected risk**:
> $$ R(f) = \mathbb{E}_{(x,y) \sim P}\,[\ell(f(x), y)] $$
> We cannot compute it (we do not know \( P \)), so we minimise the **empirical risk** on the \( n \) training examples:
> $$ \hat{R}(f) = \frac{1}{n} \sum_{i=1}^{n} \ell(f(x_i), y_i) $$
> Training picks \( \hat{f} = \arg\min_{f \in \mathcal{F}} \hat{R}(f) \) over a model family \( \mathcal{F} \). The **generalisation gap** is \( R(\hat{f}) - \hat{R}(\hat{f}) \): how much worse it does on new data than on the data it fitted.

Every symbol: \( \mathbb{E} \) is an average over all possible data, \( \ell \) is the per-example loss, \( \mathcal{F} \) is the set of functions you allow (all lines, all trees of depth 4, ...), and \( \arg\min \) means "the \( f \) that makes this smallest".

> [!KEY]
> Training error is \( \hat{R} \); what you care about is \( R \). Nearly every technique in this track (validation sets, regularisation, cross-validation, ensembles) exists to shrink the gap between the two.

## What a model actually learns

A trained model is a function that captures *statistical patterns* in the training data. It does not "understand"; it interpolates. Consequences:

- It is only as good as its data. Garbage in, garbage out.
- It works on inputs that resemble the training data, and can fail silently on inputs that do not (a model trained on daytime photos may fail at night). This is **distribution shift**.
- It will learn any shortcut that predicts the label, including ones you did not intend (a pneumonia detector that learned the hospital's watermark on X-rays).

> [!PITFALL] Shortcut learning
> If a spurious feature correlates with the label in training data, the model will use it, because nothing in the loss tells it not to. The famous examples: hospital tokens on X-rays, snowy backgrounds for "wolf", and the ruler that dermatologists place next to malignant lesions. Always ask "what easy signal could the model be cheating with?"

## When not to use ML

- The rules are known, few and stable (tax calculation, sorting).
- There is no data, or no way to get labels.
- Errors are unacceptable and must be explainable line by line.
- A simple heuristic gets 95% of the value.

> [!INTERVIEW]
> A common interview question is "how would you solve X?". A strong answer often starts with a non-ML baseline (a heuristic or a rule), states the metric it achieves, and only then argues what ML adds. "Explain ML to a non-technical person" and "supervised vs unsupervised vs reinforcement, with examples" are classic openers. Mentioning self-supervised learning as the basis of LLMs shows current knowledge.

## Pitfalls and misconceptions

> [!PITFALL]
> - "More complex models are better." Often a simple model with good features wins, especially on small tabular data.
> - "High accuracy on training data means success." Only performance on unseen data matters (generalisation, coming soon).
> - "ML and AI are the same." AI is the broad goal; ML is the data-driven approach that dominates it today; deep learning is ML with neural networks.

> [!DEEP] Why learning is possible at all: i.i.d., no free lunch, and capacity
> **The i.i.d. assumption.** All the guarantees below assume training and future data are independent draws from the *same* distribution. Break it (time series, a new country, a new product) and training performance tells you little. Much of practical ML is checking this assumption.
>
> **Hoeffding for one fixed model.** For a single fixed \( f \) with loss in \( [0, 1] \), the empirical risk on \( n \) fresh samples concentrates: \( P(|\hat{R}(f) - R(f)| > \epsilon) \le 2e^{-2n\epsilon^2} \). With \( n = 1000 \) and \( \epsilon = 0.05 \) that is about \( 2e^{-5} \approx 0.013 \). This is why a held-out test set works: the model is fixed before you look.
>
> **Why training error lies.** After training, \( \hat{f} \) was *chosen* using the same data, so Hoeffding no longer applies directly. A union bound over a finite family of \( |\mathcal{F}| \) models gives a gap of order \( \sqrt{\log |\mathcal{F}| / n} \): bigger families need more data. VC dimension and Rademacher complexity generalise this to infinite families. Takeaway: **capacity relative to data size** controls overfitting.
>
> **No free lunch (Wolpert, 1996).** Averaged over *all* possible problems, every learner performs the same. A model only wins because its assumptions (inductive bias) match the problem. There is no universally best algorithm, only good matches.
>
> **Modern caveat.** Deep networks have enormous capacity yet generalise well; classical capacity bounds are too loose to explain it. Implicit regularisation of SGD, architecture priors and data structure are active research topics (Zhang et al., "Understanding deep learning requires rethinking generalization", 2017).

> [!TRY] Rules vs learning on a toy problem
> The hidden rule is "label 1 if \( x_2 > 2x_1 + 1 \)". The model never sees the rule, only examples, and recovers it.
> ```python
> import numpy as np
> from sklearn.linear_model import LogisticRegression
>
> rng = np.random.default_rng(0)
> X = rng.uniform(-5, 5, size=(500, 2))            # 500 samples, features (x1, x2)
> y = (X[:, 1] > 2 * X[:, 0] + 1).astype(int)     # hidden rule generates the labels
>
> model = LogisticRegression(C=100)                # a family of linear decision rules (weakly regularised)
> model.fit(X, y)                                  # learn the parameters from examples
>
> w = model.coef_[0]; b = model.intercept_[0]
> print("learned boundary: x2 =", round(-w[0] / w[1], 2), "* x1 +", round(-b / w[1], 2))  # ~2 and ~1
> X_new = np.array([[0.0, 3.0], [1.0, 0.0]])
> print(model.predict(X_new))                      # [1 0]: above, below
> ```
> Now shrink the training set to 20 points and rerun: the recovered line gets noticeably worse. Data quantity is part of the model.

> [!REMEMBER]
> - ML = choose parameters \( \theta \) of a function family by minimising a loss on examples.
> - What matters is performance on **unseen** data (expected risk), not training error.
> - A model learns whatever pattern predicts the label in its data, including shortcuts and only under the same distribution.

### Check yourself
- How does machine learning differ from traditional programming? :: Traditional programming writes rules to produce answers; ML infers the rules (a model) from data and answers.
- Is predicting tomorrow's temperature regression or classification? :: Regression, because the target is a number.
- What makes next-word prediction self-supervised? :: The labels (the next words) come from the data itself; no human labelling is needed.
- What is the difference between a parameter and a hyperparameter? :: Parameters are learned during training; hyperparameters are set by you before training.
- What is the difference between empirical risk and expected risk? :: Empirical risk is the average loss on training data; expected risk is the average loss over the true data distribution, which is what we actually care about.
- Give one situation where ML is the wrong tool. :: When rules are known and stable, data/labels are unavailable, or every decision must be fully explainable.

### Flashcards
- Machine learning in one line :: Fitting a function's parameters to data so it predicts well on new data.
- Regression vs classification :: Regression predicts a number; classification predicts a category.
- Unsupervised learning :: Finding structure (clusters, low-dimensional representations, anomalies) in unlabelled data.
- Self-supervised learning :: Labels derived automatically from the data, e.g. predicting the next token.
- Reinforcement learning :: An agent learns actions that maximise cumulative reward through interaction.
- Feature vs label :: Feature: measured input property; label: the target to predict.
- Empirical risk minimisation :: Choose \( f \) in a model family that minimises average training loss \( \frac{1}{n}\sum \ell(f(x_i), y_i) \).
- Shortcut learning :: A model exploiting spurious patterns that correlate with the label in training data.

# The universal recipe: data, model, loss, optimiser, evaluation
<!-- mins: 12 | tags: ml-basics, training, recipe -->

> [!TLDR]
> Almost every ML method is five ingredients: **data**, a **model** family, a **loss**, an **optimiser**, and an **evaluation** on held-out data. Name the five for any algorithm and you understand its essence. This is also the skeleton of every training script, from linear regression to LLM pretraining.

## Why this exists

There are hundreds of ML algorithms, but almost all of them are built from the same five ingredients. If you can name the five ingredients of any method, you understand its essence and can compare it to others. This is also the skeleton of every training script.

## The five ingredients

```diagram
{"type":"cycle","title":"The ML recipe","center":"find θ that generalises","items":["1. Data (X, y) split train / val / test","2. Model family f(x; θ)","3. Loss L(θ) on train",{"label":"4. Optimiser updates θ","hl":true},"5. Evaluate on held-out data"],
 "caption":"Steps 3 and 4 repeat until the loss stops falling; step 5 decides whether to change data, model or hyperparameters and go round again."}
```

| # | Ingredient | Question it answers |
|---|---|---|
| 1 | **Data** | examples \( (X, y) \), split into train / validation / test |
| 2 | **Model** | a family of functions \( f(x; \theta) \) with parameters \( \theta \) |
| 3 | **Loss** | a number \( L(\theta) \) measuring how wrong \( f \) is on the training data |
| 4 | **Optimiser** | a procedure that changes \( \theta \) to reduce \( L \) |
| 5 | **Evaluation** | a metric measured on data the model never trained on |

Training = "use the optimiser to find the \( \theta \) in the model family that minimises the loss on the training data". Then evaluation tells you whether that \( \theta \) generalises.

> [!ANALOGY]
> Learning archery. Data: practice shots. Model: your stance and aim (adjustable). Loss: distance from the bullseye. Optimiser: the coach's correction after each shot. Evaluation: the competition, with targets you did not practise on.

## The recipe applied to different methods

| Method | Model | Loss | Optimiser |
|---|---|---|---|
| Linear regression | \( \hat{y} = w \cdot x + b \) | MSE | gradient descent or closed form |
| Logistic regression | \( p = \sigma(w \cdot x + b) \) | binary cross-entropy | gradient descent / L-BFGS |
| Decision tree | nested if/else on features | Gini / entropy / MSE per split | greedy split search |
| k-means | \( k \) centroids | sum of squared distances to centroid | alternate assign/update |
| Neural network | layers of \( \sigma(Wx + b) \) | cross-entropy / MSE | SGD, Adam via backprop |
| LLM pretraining | transformer | next-token cross-entropy | AdamW on GPUs |

> [!KEY]
> The model and the loss define **what** you want; the optimiser is just **how** you get there. Changing the optimiser should change speed, not the answer (for convex problems). Changing the model or the loss changes the answer.

## Parameters vs hyperparameters

**Parameters** are learned by the optimiser: weights, biases, split thresholds, centroids.

**Hyperparameters** are choices you make before training: learning rate, number of trees, tree depth, regularisation strength, number of clusters, batch size, model size. You choose them by trying values and comparing **validation** performance.

## The optimiser: gradient descent in one picture

Most optimisers are variations of one move: step downhill along the negative gradient.

```diagram
{"type":"plot","title":"Gradient descent on L(θ) = (θ − 3)² + 1","x":[-1,6],"y":[0,18],"xlabel":"θ","ylabel":"loss",
 "series":[{"label":"L(θ)","fn":"(x-3)^2+1"},{"label":"iterates (η = 0.3)","points":[[-0.5,13.25],[1.6,2.96],[2.44,1.31],[2.78,1.05],[2.91,1.01]]}],
 "marks":[{"x":3,"label":"minimum"}],
 "caption":"Each step moves θ by −η·L′(θ); steps shrink automatically because the slope shrinks near the minimum."}
```

> [!MATH] Why "minus the gradient" goes downhill
> Expand the loss around the current \( \theta \) for a small step \( \Delta \) (first-order Taylor):
> $$ L(\theta + \Delta) \approx L(\theta) + \nabla L(\theta)^\top \Delta $$
> Choose \( \Delta = -\eta \nabla L(\theta) \) with learning rate \( \eta > 0 \):
> $$ L(\theta - \eta \nabla L) \approx L(\theta) - \eta \,\lVert \nabla L(\theta) \rVert^2 \le L(\theta) $$
> So for a small enough \( \eta \) the loss decreases, and among all steps of the same length, the negative gradient decreases it fastest (Cauchy–Schwarz). In the plot: \( L'(\theta) = 2(\theta - 3) \), so from \( \theta = -0.5 \) with \( \eta = 0.3 \): \( \theta \leftarrow -0.5 - 0.3 \cdot (-7) = 1.6 \).

## Generic training loop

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

In scikit-learn, everything above is inside `model.fit(X, y)`. In PyTorch you write the loop yourself. An **epoch** is one pass over the training data; a **mini-batch** is the subset used for one update.

## Loss vs metric

The **loss** is what the optimiser minimises; it must be differentiable (for gradient methods) and well behaved. The **metric** is what you or the business care about, such as accuracy, F1, or revenue.

They are often different. Accuracy is not differentiable (it jumps when a prediction flips), so we train with cross-entropy and report accuracy. Always know which one you are looking at.

> [!PITFALL] Watching only the loss
> Validation loss and validation metric can disagree: a classifier can get *more* accurate while its cross-entropy rises (it becomes overconfident on the few it gets wrong). Track both, and pick models by the metric you will be judged on.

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

> [!PITFALL]
> - Evaluating on training data: the model has seen the answers. Always hold data out.
> - Optimising the wrong loss for the goal (e.g. MSE when large errors are rare but costly, or when the target is heavily skewed).
> - Tuning hyperparameters on the test set: the test score then becomes optimistic.

> [!INTERVIEW]
> "Walk me through how you would train a model for X" is answered by the recipe, in order: what data and split (time-based?), what model family and why (inductive bias), what loss (and how it maps to the business metric), how it is optimised, and how you evaluate (metric, baseline, held-out set). Interviewers listen for the split and the baseline.

> [!DEEP] Three kinds of error: approximation, estimation, optimisation
> Bottou and Bousquet (2008) split the excess error of a trained model over the best possible predictor \( f^* \) into three parts:
> $$ \underbrace{R(f_{\mathcal{F}}) - R(f^*)}_{\text{approximation}} + \underbrace{R(\hat{f}_n) - R(f_{\mathcal{F}})}_{\text{estimation}} + \underbrace{R(\tilde{f}_n) - R(\hat{f}_n)}_{\text{optimisation}} $$
> Here \( f_{\mathcal{F}} \) is the best function in your model family, \( \hat{f}_n \) is the exact minimiser of training loss on \( n \) samples, and \( \tilde{f}_n \) is what your optimiser actually returned.
>
> - **Approximation** error falls when the family grows (more features, deeper trees, bigger nets): the "model" ingredient.
> - **Estimation** error falls with more data and rises with family size: the "data" ingredient. This is the variance side of bias–variance.
> - **Optimisation** error falls with more compute or better optimisers.
>
> Their key observation: with a fixed *time* budget on large data, it pays to optimise **less precisely** on **more data**. That is why SGD, which takes noisy cheap steps, beats exact second-order solvers at scale, and why modern scaling laws (Kaplan et al. 2020, Hoffmann et al. 2022) trade model size, data and compute against each other.
>
> **Surrogate losses.** We minimise cross-entropy or hinge instead of 0-1 error because they are convex and differentiable. Bartlett, Jordan and McAuliffe (2006) showed such "classification-calibrated" surrogates still lead to the Bayes-optimal classifier in the limit, which is why the loss–metric mismatch is safe in principle.

> [!TRY] Same data, three model families
> ```python
> import numpy as np
> from sklearn.model_selection import train_test_split
> from sklearn.linear_model import LinearRegression
> from sklearn.tree import DecisionTreeRegressor
> from sklearn.neighbors import KNeighborsRegressor
>
> rng = np.random.default_rng(0)
> X = rng.uniform(0, 10, size=(400, 1))                    # 1. data
> y = np.sin(X[:, 0]) * 3 + X[:, 0] + rng.normal(0, 0.5, 400)
> X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.25, random_state=0)
>
> for model in [LinearRegression(),                        # 2. different model families
>               DecisionTreeRegressor(max_depth=4),
>               KNeighborsRegressor(n_neighbors=10)]:
>     model.fit(X_tr, y_tr)                                # 3+4. loss + optimiser inside fit
>     print(f"{type(model).__name__:22s} train R2={model.score(X_tr, y_tr):.3f} "
>           f"test R2={model.score(X_te, y_te):.3f}")      # 5. evaluate on held-out data
> ```
> The linear model cannot follow the wave (wrong inductive bias); the tree and kNN can.

> [!REMEMBER]
> - Data, model, loss, optimiser, evaluation: name all five for any method.
> - Model + loss define the answer; the optimiser only finds it. Gradient descent steps by \( -\eta \nabla L \).
> - Train on a smooth loss, judge on the metric you care about, measured on held-out data.

### Check yourself
- Name the five ingredients of an ML method. :: Data, model, loss, optimiser, evaluation.
- What are the model, loss and optimiser of logistic regression? :: \( \sigma(w \cdot x + b) \), binary cross-entropy, gradient-based optimisation (e.g. L-BFGS or gradient descent).
- Why do we train with cross-entropy but report accuracy? :: Accuracy is not differentiable; cross-entropy is a smooth surrogate the optimiser can use.
- From θ = 1 on L(θ) = (θ − 3)² with η = 0.25, where does one gradient step land? :: L′(1) = −4, so θ = 1 − 0.25·(−4) = 2.
- How are hyperparameters chosen? :: By comparing performance on validation data (or cross-validation), never the test set.
- What does the trailing underscore in `model.coef_` signify in scikit-learn? :: A parameter learned during `fit`.

### Flashcards
- The universal ML recipe :: Data, model family, loss, optimiser, evaluation on held-out data.
- Gradient descent update :: \( \theta \leftarrow \theta - \eta \nabla_\theta L(\theta) \), with learning rate \( \eta \).
- Loss vs metric :: Loss is optimised (must be smooth); metric is what you report and care about.
- Inductive bias :: The assumptions a model family makes about which patterns are likely.
- Approximation vs estimation vs optimisation error :: Family too small; too little data for the family; optimiser did not reach the minimum.
- scikit-learn core API :: `fit`, `predict`, `score`; transformers add `transform`.
- Learned attributes in scikit-learn :: End with an underscore, e.g. `coef_`, `feature_importances_`.
- What `fit` hides :: The loss, the optimiser, and the training loop.

# Linear regression from scratch
<!-- mins: 16 | tags: linear-regression, gradient-descent, numpy, sklearn -->

> [!TLDR]
> Linear regression predicts a number as a weighted sum of features, \( \hat{y} = Xw + b \), and picks the weights that minimise mean squared error. You can solve it exactly (the normal equation) or iteratively (gradient descent). Implementing it by hand exercises the whole recipe; a neural network is this same loop with a bigger model.

## Why this exists

Linear regression is the "hello world" of ML and still widely used: interpretable, fast, and a strong baseline. More importantly, implementing it from scratch with gradient descent exercises every part of the recipe (model, loss, gradient, update loop) in about 20 lines. Neural networks are this same loop with a bigger model.

## The intuition: a line through a cloud

```diagram
{"type":"plot","title":"Least squares fit and its residuals","x":[0,9],"y":[0,10],"xlabel":"x (feature)","ylabel":"y (target)",
 "series":[{"label":"data","points":[[1,2.1],[2,3.9],[3,3.2],[4,5.8],[5,5.1],[6,7.4],[7,6.6],[8,8.9]]},
 {"label":"fit ŷ = 0.87x + 1.46","fn":"0.869*x+1.464"},
 {"label":"residuals y − ŷ","kind":"line","style":"dashed","points":[[1,2.1],[1,2.33],[1,null],[2,3.9],[2,3.2],[2,null],[3,3.2],[3,4.07],[3,null],[4,5.8],[4,4.94],[4,null],[5,5.1],[5,5.81],[5,null],[6,7.4],[6,6.68],[6,null],[7,6.6],[7,7.55],[7,null],[8,8.9],[8,8.42]]}],
 "caption":"The fitted line minimises the sum of the squared lengths of the dashed vertical segments."}
```

> [!KEY]
> "Best line" has a precise meaning: the one that minimises the **sum of squared vertical distances** (residuals) from the points. Vertical, because we predict \( y \) from \( x \); errors in \( x \) are not modelled.

## The model

Predict a number as a weighted sum of features plus a bias:

$$
\hat{y} = w_1 x_1 + w_2 x_2 + \dots + w_d x_d + b = w^\top x + b
$$

For a whole dataset at once: \( \hat{y} = Xw + b \), with \( X \) of shape \( (n, d) \), \( w \) of shape \( (d,) \) and \( \hat{y} \) of shape \( (n,) \).

Each weight \( w_j \) says "how much does the prediction change when feature \( j \) increases by 1, holding the others fixed". The bias \( b \) is the prediction when all features are 0.

> [!EXAMPLE]
> price (in lakhs) = \( 0.5 \cdot \text{area\_sqm} + 3 \cdot \text{rooms} + 10 \). A 100 sqm, 2-room flat: \( 50 + 6 + 10 = 66 \).

## The loss: mean squared error

$$
L(w, b) = \frac{1}{n} \sum_{i=1}^{n} (\hat{y}_i - y_i)^2
$$

Squaring makes all errors positive, punishes large errors heavily, and is smooth (easy to differentiate). It is also the maximum-likelihood loss under Gaussian noise (see the lesson "Probabilistic view: linear and logistic regression as maximum likelihood").

## The gradients

> [!MATH] Gradient of MSE
> Let the residual vector be \( r = \hat{y} - y = Xw + b - y \), shape \( (n,) \). Then \( L = \frac{1}{n} r^\top r \). By the chain rule, \( \partial L / \partial r = \frac{2}{n} r \) and \( \partial r / \partial w = X \), so
> $$ \nabla_w L = \frac{2}{n} X^\top r, \qquad \frac{\partial L}{\partial b} = \frac{2}{n} \sum_{i} r_i $$
> Shape check: \( X^\top \) is \( (d, n) \), \( r \) is \( (n,) \), the product is \( (d,) \), matching \( w \).

Read the formula in words: each weight's gradient is the correlation between its feature and the current errors. If a feature is large exactly where we under-predict, its weight should go up.

## Worked step by hand

One feature, data \( x = [1, 2, 3] \), \( y = [3, 5, 7] \) (truth: \( y = 2x + 1 \)). Start \( w = 0, b = 0 \), learning rate \( \eta = 0.1 \).

```text
ŷ = [0, 0, 0]       r = ŷ - y = [-3, -5, -7]
L = (9 + 25 + 49) / 3 = 27.67
∂L/∂w = (2/3) * (1*-3 + 2*-5 + 3*-7) = (2/3) * (-34) = -22.67
∂L/∂b = (2/3) * (-15) = -10
w = 0 - 0.1 * (-22.67) = 2.267
b = 0 - 0.1 * (-10)    = 1.0
new ŷ = [3.27, 5.53, 7.80]   new L ≈ 0.33
```

One step took the loss from 27.67 to about 0.33. Repeating converges to \( w = 2, b = 1 \).

```diagram
{"type":"plot","title":"Gradient descent on the 3-point example","x":[0,4],"y":[0,9],"xlabel":"x","ylabel":"y",
 "series":[{"label":"data","points":[[1,3],[2,5],[3,7]]},{"label":"current line","fn":"0*x+0"}],
 "steps":[
  {"series":[{"label":"data","points":[[1,3],[2,5],[3,7]]},{"label":"w = 0, b = 0","fn":"0*x+0"}],"note":"Step 0: w = 0, b = 0. Every residual is negative; loss 27.67."},
  {"series":[{"label":"data","points":[[1,3],[2,5],[3,7]]},{"label":"w = 2.267, b = 1.0","fn":"2.267*x+1.0"}],"note":"Step 1: gradient (−22.67, −10) pushes both up. Loss 0.332, now slightly too steep."},
  {"series":[{"label":"data","points":[[1,3],[2,5],[3,7]]},{"label":"w = 2.018, b = 0.893","fn":"2.018*x+0.893"}],"note":"Step 2: the slope is corrected back. Loss 0.005."},
  {"series":[{"label":"data","points":[[1,3],[2,5],[3,7]]},{"label":"w = 2.021, b = 0.951","fn":"2.021*x+0.951"}],"note":"Step 30: slowly creeping to w = 2, b = 1. The last bit is slow because w and b are correlated (a long narrow valley)."}]}
```

## The learning rate decides everything

Fix \( b = 1 \) in the example. Then \( L(w) = \tfrac{14}{3}(w-2)^2 \), a parabola with curvature \( L'' = 28/3 \). Gradient descent multiplies the distance to the optimum by \( (1 - \eta L'') \) each step.

```diagram
{"type":"plot","title":"Same parabola, two learning rates","x":[-0.5,4.5],"y":[0,22],"xlabel":"w","ylabel":"L(w)",
 "series":[{"label":"L(w) = 14/3 (w − 2)²","fn":"14/3*(x-2)^2"},
 {"label":"η = 0.05: smooth","kind":"line","points":[[0,18.67],[0.933,5.31],[1.431,1.51],[1.697,0.43],[1.838,0.12]]},
 {"label":"η = 0.2: zig-zag","kind":"line","style":"dashed","points":[[0,18.67],[3.733,14.02],[0.498,10.53],[3.302,7.91],[0.872,5.94]]}],
 "caption":"Convergence needs |1 − η·L″| < 1, i.e. η < 2/L″ ≈ 0.214 here; at η = 0.25 the zig-zag would grow and diverge."}
```

> [!PITFALL] Learning rate too high
> If the loss grows every step, the learning rate exceeds \( 2 / \lambda_{\max} \), where \( \lambda_{\max} \) is the largest curvature of the loss. Try 10x smaller. Unscaled features make \( \lambda_{\max} \) huge in one direction, forcing a tiny \( \eta \) that crawls in all the others: standardise first.

## Full implementation in NumPy

```python
import numpy as np

rng = np.random.default_rng(42)
n, d = 200, 2
X = rng.normal(size=(n, d))                         # features, shape (200, 2)
true_w, true_b = np.array([3.0, -2.0]), 5.0
y = X @ true_w + true_b + rng.normal(0, 0.5, n)     # targets with Gaussian noise, (200,)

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

For linear regression there is also an exact formula, the **normal equation**, obtained by setting the gradient to zero. Absorb the bias by appending a column of ones to \( X \).

> [!MATH] Deriving the normal equation
> With the bias absorbed, \( L(w) = \frac{1}{n}\lVert Xw - y \rVert^2 = \frac{1}{n}(w^\top X^\top X w - 2 y^\top X w + y^\top y) \).
> $$ \nabla_w L = \frac{2}{n}(X^\top X w - X^\top y) = 0 \;\Rightarrow\; X^\top X\, w = X^\top y $$
> If \( X^\top X \) is invertible (columns linearly independent):
> $$ w^* = (X^\top X)^{-1} X^\top y $$
> The Hessian \( \frac{2}{n} X^\top X \) is positive semi-definite, so the loss is convex and this stationary point is the global minimum.

In code use `np.linalg.lstsq` (QR/SVD based) rather than an explicit inverse: inverting \( X^\top X \) squares the condition number and loses precision. The closed form costs about \( O(nd^2 + d^3) \); gradient descent is preferred when \( d \) or \( n \) is huge, or for models with no closed form (almost all others). That is why we learn gradient descent here.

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

- **Linearity**: the effect of each feature is a straight line. You can still model curves by adding engineered features such as \( x^2 \) or \( \log x \); the model stays linear in the *parameters*.
- **Independent errors with constant variance** (homoscedasticity): needed for the textbook standard errors and confidence intervals, not for the predictions themselves.
- **Outliers**: squared loss lets a few extreme points drag the line. Consider Huber loss or MAE.
- **Correlated features** (multicollinearity): individual weights become unstable and uninterpretable, though predictions may be fine. Regularisation (ridge) helps.
- **Feature scale**: gradient descent converges slowly if features have very different scales; standardise first.

## Pitfalls

> [!PITFALL]
> - Shape bug: `y` of shape `(n, 1)` against `ŷ` of shape `(n,)` broadcasts the residual to `(n, n)`. Keep both 1-D.
> - Learning rate too high: the loss grows each step. Try 10x smaller.
> - Interpreting weights causally: a weight measures association given the other features, not cause.
> - Comparing raw weights across features with different units: standardise before reading importance from \( |w_j| \).

> [!INTERVIEW]
> Common asks: "derive the gradient of MSE for linear regression", "derive the normal equation", "closed form vs gradient descent: when each?", "what are the assumptions of linear regression?", and "what happens with correlated features?". Strong answers mention `lstsq`/QR instead of inverting, and that ridge makes \( X^\top X + \lambda I \) always invertible.

> [!DEEP] The geometry of least squares, Gauss–Markov, and conditioning
> **Projection.** The predictions \( \hat{y} = Xw \) live in the column space of \( X \) (all linear combinations of the feature columns). Least squares finds the point in that subspace closest to \( y \): the **orthogonal projection**. The normal equation says exactly that the residual is orthogonal to every column: \( X^\top (y - Xw^*) = 0 \). The projection matrix \( H = X(X^\top X)^{-1}X^\top \) is the "hat matrix" (\( \hat{y} = Hy \)); its diagonal \( h_{ii} \) is the **leverage** of point \( i \): how much that point pulls its own fit. High-leverage points far from the other \( x \)'s are what make outliers dangerous.
>
> **Gauss–Markov.** If errors have zero mean, equal variance \( \sigma^2 \) and are uncorrelated, OLS is the Best Linear Unbiased Estimator: no other unbiased estimator that is linear in \( y \) has lower variance. Its covariance is \( \sigma^2 (X^\top X)^{-1} \), which explodes when columns are nearly collinear (small eigenvalues of \( X^\top X \)). That is multicollinearity, quantified by the variance inflation factor \( \text{VIF}_j = 1/(1 - R_j^2) \), where \( R_j^2 \) is from regressing feature \( j \) on the others. Note "best *unbiased*": ridge deliberately adds bias to cut that variance and often wins on test error.
>
> **Conditioning and gradient descent.** Gradient descent on MSE converges at a rate set by the condition number \( \kappa = \lambda_{\max}/\lambda_{\min} \) of \( X^\top X \): error shrinks roughly like \( (1 - 1/\kappa)^t \). Features on scales 1 and 1000 give \( \kappa \sim 10^6 \): a long, narrow valley where GD zig-zags. Standardising features, or using momentum/Adam/second-order methods, fixes it. This is the same reason the worked example creeps at the end: \( w \) and \( b \) are correlated when \( x \) is not centred.
>
> **Underdetermined case.** If \( d > n \), infinitely many \( w \) fit the data exactly. `lstsq` (via the pseudo-inverse) returns the **minimum-norm** solution, and gradient descent started from zero converges to the same one. This implicit preference for small norms is a key ingredient in the modern "double descent" story.

> [!TRY] Three solvers, one answer
> Run the NumPy loop above, then compare with the closed form and scikit-learn on the same data.
> ```python
> import numpy as np
> from sklearn.linear_model import LinearRegression
>
> rng = np.random.default_rng(42)
> X = rng.normal(size=(200, 2))
> y = X @ np.array([3.0, -2.0]) + 5.0 + rng.normal(0, 0.5, 200)
>
> Xb = np.column_stack([X, np.ones(len(X))])           # append a bias column of 1s, (200, 3)
> theta, *_ = np.linalg.lstsq(Xb, y, rcond=None)        # closed-form least squares
> print("closed form:", theta.round(3))                 # [w1, w2, b]
>
> sk = LinearRegression().fit(X, y)
> print("sklearn:   ", sk.coef_.round(3), round(sk.intercept_, 3))
> print("R2:", round(sk.score(X, y), 4))
>
> r = y - Xb @ theta                                    # residuals
> print("residual orthogonal to columns:", np.abs(Xb.T @ r).max() < 1e-8)
> ```
> All methods should agree to about 2 decimals, and the residual is orthogonal to every column (the normal equation).

> [!REMEMBER]
> - Model \( \hat{y} = Xw + b \); loss MSE; gradient \( \frac{2}{n} X^\top(\hat{y} - y) \).
> - Normal equation \( X^\top X w = X^\top y \); solve with `lstsq`, not an inverse.
> - Gradient descent needs \( \eta < 2/\lambda_{\max} \); scale features so the valley is round.

### Check yourself
- Write the linear regression model for a batch in matrix form. :: \( \hat{y} = Xw + b \), with X of shape (n, d) and w of shape (d,).
- What is \( \nabla_w L \) for MSE in matrix form? :: \( \frac{2}{n} X^\top (\hat{y} - y) \).
- With x = [1, 2], y = [2, 4], w = 0, b = 0, what is ∂L/∂w? :: (2/2)(1·(−2) + 2·(−4)) = −10.
- When would you prefer gradient descent over the normal equation? :: When features or samples are very many (the closed form costs O(nd² + d³) and needs all data in memory) or for models without a closed form.
- What does the normal equation say geometrically? :: The residual \( y - Xw \) is orthogonal to every column of X: the fit is the projection of y onto the column space.
- How can a linear model fit a curve? :: By adding non-linear features like \( x^2 \); it remains linear in its parameters.

### Flashcards
- Linear regression model :: \( \hat{y} = w^\top x + b \); batch form \( Xw + b \).
- MSE gradient (matrix form) :: \( \nabla_w L = \frac{2}{n} X^\top(\hat{y} - y) \), \( \partial L/\partial b = \frac{2}{n} \sum (\hat{y} - y) \).
- Normal equation :: \( w = (X^\top X)^{-1} X^\top y \); compute with `lstsq`, not an explicit inverse.
- Gradient descent stability on a quadratic :: Converges iff \( \eta < 2/\lambda_{\max} \) of the Hessian.
- Meaning of a linear weight :: Change in prediction per unit increase of that feature, others held fixed.
- Multicollinearity :: Correlated features make individual weights unstable (large variance); ridge regularisation helps.
- Gauss–Markov theorem :: Under uncorrelated, equal-variance, zero-mean errors, OLS has the lowest variance among linear unbiased estimators.
- Linear in parameters :: Features can be non-linear transforms (\( x^2 \), \( \log x \)) while the model stays linear in w.

# Logistic regression and softmax regression
<!-- mins: 16 | tags: classification, logistic-regression, sigmoid, softmax -->

> [!TLDR]
> Logistic regression squashes a linear score \( z = w^\top x + b \) through the sigmoid to get a probability, and trains with binary cross-entropy. The boundary is a straight line (hyperplane), the loss is convex, and the gradient is the same "features times error" form as linear regression. Softmax regression extends it to K classes and is exactly the output layer of every classifier and LLM.

## Why this exists

Linear regression outputs any real number. For classification we need a probability between 0 and 1 ("82% chance this transaction is fraud"), and a loss that makes sense for yes/no labels. Logistic regression is the simplest correct answer, and it is literally a one-neuron neural network. Its multi-class extension, softmax regression, is exactly the final layer of every classifier and every LLM.

## Why not just use linear regression with 0/1 labels?

You could fit \( \hat{y} = w^\top x + b \) to labels 0 and 1 and threshold at 0.5. Problems: predictions go below 0 and above 1 (not probabilities), and a few extreme but correctly classified points drag the line and move the threshold. We need to squash the output.

## The sigmoid function

$$
\sigma(z) = \frac{1}{1 + e^{-z}}
$$

| \( z \) | −5 | −2 | 0 | 2 | 5 |
|---|---|---|---|---|---|
| \( \sigma(z) \) | 0.007 | 0.119 | 0.5 | 0.881 | 0.993 |

```diagram
{"type":"plot","title":"The sigmoid squashes any score into (0, 1)","x":[-7,7],"y":[-0.05,1.05],"xlabel":"z = w·x + b (logit)","ylabel":"p = σ(z)",
 "series":[{"label":"σ(z)","fn":"sigmoid(x)"},{"label":"slope σ(z)(1 − σ(z))","fn":"sigmoid(x)*(1-sigmoid(x))","style":"dashed"}],
 "marks":[{"y":0.5,"label":"threshold 0.5"},{"at":[0,0.5],"label":"z = 0"}],
 "caption":"Steepest at z = 0 (slope 0.25); nearly flat for |z| > 5, where the model is confident."}
```

It maps any real number to \( (0, 1) \), is 0.5 at \( z = 0 \), is symmetric (\( \sigma(-z) = 1 - \sigma(z) \)), and is smooth.

## The model

$$
z = w^\top x + b, \qquad p = \sigma(z) = P(y = 1 \mid x)
$$

Here \( z \) is the **logit** (a score, any real number) and \( p \) the probability of the positive class. Predict 1 if \( p \ge 0.5 \), equivalently \( z \ge 0 \).

The logit has a meaning: inverting the sigmoid gives \( z = \log \frac{p}{1 - p} \), the **log-odds**. Each weight is the change in log-odds per unit of its feature; \( e^{w_j} \) is the **odds ratio**.

> [!EXAMPLE] Reading a weight
> In a churn model, \( w_{\text{support\_calls}} = 0.4 \). Each extra support call multiplies the odds of churn by \( e^{0.4} \approx 1.49 \): 49% higher odds, holding other features fixed. It does **not** add a fixed amount of probability; the effect on \( p \) depends on where on the sigmoid you are.

## The decision boundary

The model predicts 1 exactly when \( w^\top x + b \ge 0 \). The boundary \( w^\top x + b = 0 \) is a straight line in 2-D (a plane / hyperplane in more dimensions). So logistic regression is a **linear classifier**: the probability is non-linear, but the boundary is linear.

```diagram
{"type":"plot","title":"w = (1, 1), b = −3: boundary x1 + x2 = 3","x":[0,4],"y":[0,4],"xlabel":"x1","ylabel":"x2",
 "series":[{"label":"class 0","points":[[0.5,1],[1,0.5],[1,1.5],[0.3,0.3],[1.5,0.8],[0.8,2]]},
 {"label":"class 1","points":[[2,2],[2.5,1.5],[3,2.5],[1.8,2.6],[3.2,1],[2.6,3]]},
 {"label":"boundary z = 0 (p = 0.5)","fn":"3-x"},
 {"label":"p = 0.88 contour (z = 2)","fn":"5-x","style":"dashed"}],
 "marks":[{"at":[1,1],"label":"z = −1, p = 0.27"},{"at":[2,2],"label":"z = 1, p = 0.73"}],
 "caption":"Probability contours are parallel lines; w is perpendicular to them and points towards class 1."}
```

Example: \( w = (1, 1) \), \( b = -3 \). Boundary \( x_1 + x_2 = 3 \). Point \( (1, 1) \): \( z = -1 \), \( p = 0.27 \), class 0. Point \( (2, 2) \): \( z = 1 \), \( p = 0.73 \), class 1.

## The loss: binary cross-entropy

$$
\text{BCE} = -\frac{1}{n} \sum_{i=1}^{n} \left[ y_i \log p_i + (1 - y_i) \log (1 - p_i) \right]
$$

For a positive example it is \( -\log p \); for a negative example \( -\log(1 - p) \). Confident wrong predictions cost a lot: label 1 with \( p = 0.01 \) costs 4.6, with \( p = 0.99 \) costs 0.01.

```diagram
{"type":"plot","title":"Per-example log loss","x":[0.01,0.99],"y":[0,5],"xlabel":"predicted p = P(y = 1)","ylabel":"loss",
 "series":[{"label":"y = 1: −log p","fn":"-log(x)"},{"label":"y = 0: −log(1 − p)","fn":"-log(1-x)"}],
 "caption":"The loss explodes as a confident prediction becomes wrong; this is what makes the gradients strong where they are needed."}
```

This is the Bernoulli negative log-likelihood (derived in the next lesson), and unlike MSE on a sigmoid it gives a convex problem for logistic regression: one global minimum.

## The gradient: surprisingly familiar

> [!MATH] Deriving the logistic gradient
> Two facts. The sigmoid derivative: \( \sigma'(z) = \sigma(z)(1 - \sigma(z)) = p(1-p) \). The per-example loss: \( \ell = -[y \log p + (1-y)\log(1-p)] \).
> $$ \frac{\partial \ell}{\partial p} = -\frac{y}{p} + \frac{1-y}{1-p} = \frac{p - y}{p(1-p)} $$
> Chain rule through \( p = \sigma(z) \):
> $$ \frac{\partial \ell}{\partial z} = \frac{p - y}{p(1-p)} \cdot p(1-p) = p - y $$
> And \( \partial z / \partial w = x \). Averaging over the batch:
> $$ \nabla_w L = \frac{1}{n} X^\top (p - y), \qquad \frac{\partial L}{\partial b} = \frac{1}{n} \sum_i (p_i - y_i) $$

Same form as linear regression: features times (prediction minus target). The sigmoid's derivative cancels out against the log in the loss.

> [!KEY]
> "Gradient = input × (prediction − target)" holds for linear regression, logistic regression, softmax regression, Poisson regression and every other GLM with its canonical link. It is why the output layer of a neural network is so easy to backpropagate through.

Worked for one sample: \( x = (1, 2) \), \( y = 1 \), \( w = (0.5, -0.25) \), \( b = 0 \).

```text
z = 0.5*1 - 0.25*2 + 0 = 0       p = σ(0) = 0.5
loss = -log(0.5) = 0.693
p - y = -0.5
∂L/∂w = -0.5 * (1, 2) = (-0.5, -1.0)      ∂L/∂b = -0.5
with lr 1: w = (1.0, 0.75), b = 0.5 -> new z = 3.0, p = 0.95, loss 0.049
```

> [!PITFALL] Why not MSE with a sigmoid?
> With MSE, \( \partial \ell / \partial z = 2(p - y)\,p(1-p) \). When the model is confidently wrong (\( p \approx 0 \), \( y = 1 \)), the factor \( p(1-p) \approx 0 \) kills the gradient: the model learns slowest exactly when it is most wrong. The loss is also non-convex in \( w \). Cross-entropy removes the factor.

## From scratch in NumPy

```python
import numpy as np
rng = np.random.default_rng(0)

n = 400
X = np.vstack([rng.normal(-1, 1, size=(n // 2, 2)),   # class 0 cloud around (-1, -1)
               rng.normal(1.5, 1, size=(n // 2, 2))]) # class 1 cloud around (1.5, 1.5); X: (400, 2)
y = np.r_[np.zeros(n // 2), np.ones(n // 2)]          # (400,)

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

For \( K \) classes, use one weight vector per class: \( W \) of shape \( (d, K) \), bias \( b \) of shape \( (K,) \).

$$
Z = XW + b, \qquad P_{ik} = \frac{e^{Z_{ik}}}{\sum_{j=1}^{K} e^{Z_{ij}}}, \qquad \text{CE} = -\frac{1}{n}\sum_i \log P_{i, y_i}
$$

\( Z \) is \( (n, K) \): one score per class. Softmax turns each row into probabilities that sum to 1. The loss is minus the log-probability of the correct class. With one-hot labels \( Y \) of shape \( (n, K) \):

$$
\nabla_W L = \frac{1}{n} X^\top (P - Y)
$$

Predict with argmax over each row.

```diagram
{"type":"flow","title":"Softmax regression for one input","gap":[170,84],"nodes":[
 {"id":"x","label":"x","sub":"(d,)","kind":"tensor","col":0,"row":0},
 {"id":"z","label":"logits z = Wᵀx + b","sub":"[2.0, 1.0, 0.1]","col":1,"row":0},
 {"id":"p","label":"softmax","sub":"[0.66, 0.24, 0.10]","col":2,"row":0,"hl":true},
 {"id":"l","label":"loss = −log p_y","sub":"true y = 0: 0.42","col":2,"row":1}],
 "edges":[{"from":"x","to":"z"},{"from":"z","to":"p"},{"from":"p","to":"l"}],
 "caption":"Gradient w.r.t. the logits is simply p − onehot(y) = [−0.34, 0.24, 0.10]."}
```

Same pattern again: (prediction minus one-hot target), multiplied by the inputs. With \( K = 2 \) it reduces to logistic regression. Swap \( X \) for the output of a deep network and you have the classification head of a neural net.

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

Strengths: fast, convex (reliable training), usually well-calibrated probabilities, interpretable weights, strong baseline for text with bag-of-words features.

Limits: linear boundary only. For a circular or XOR-shaped class pattern it fails unless you engineer features (like \( x_1^2 + x_2^2 \) or \( x_1 x_2 \)), or move to trees, kernels or neural networks.

## Pitfalls

> [!PITFALL]
> - It is a classifier despite the name "regression" (it regresses the log-odds).
> - 0.5 is not sacred: choose the threshold to fit the cost of errors (covered in metrics).
> - With perfectly separable data and no regularisation, weights grow without bound (the loss keeps shrinking towards 0). Regularisation fixes this.
> - Features on wildly different scales slow convergence and distort regularisation; standardise.

> [!INTERVIEW]
> Classics: "Why is it called regression if it classifies?" (it is a linear regression on the log-odds), "derive the gradient of the log loss", "why not MSE for logistic regression?" (non-convex, vanishing gradients), "is logistic regression a linear model?" (yes: linear decision boundary), and "how do you interpret a coefficient?" (log odds ratio).

> [!DEEP] Convexity, Newton's method, separability and softmax redundancy
> **Convexity.** The Hessian of the average log loss is \( \nabla^2 L = \frac{1}{n} X^\top S X \) with \( S = \operatorname{diag}(p_i(1 - p_i)) \). Since every \( p_i(1-p_i) > 0 \), for any vector \( v \): \( v^\top X^\top S X v = \sum_i p_i(1-p_i)(x_i^\top v)^2 \ge 0 \). Positive semi-definite, so convex: any local minimum is global.
>
> **Newton / IRLS.** Newton's update \( w \leftarrow w - (X^\top S X)^{-1} X^\top (p - y) \) can be rewritten as a *weighted least-squares* fit to a "working response", re-solved each iteration: Iteratively Reweighted Least Squares. It converges in a handful of iterations for small \( d \); this is what statistics packages run. scikit-learn's default `lbfgs` approximates the Hessian from recent gradients instead, which scales to large \( d \).
>
> **Separable data.** If a hyperplane separates the classes perfectly, scaling \( w \) by \( c \to \infty \) pushes every \( p_i \) to its label and the loss to 0: the MLE does not exist. Unregularised gradient descent then diverges in norm but, remarkably, its *direction* converges to the maximum-margin (hard-SVM) separator (Soudry et al., 2018). With L2 regularisation the optimum is finite and unique.
>
> **Softmax redundancy.** Adding the same vector to every class's weights leaves the softmax unchanged (\( e^{z_k + c} / \sum_j e^{z_j + c} \)), so the unregularised problem has a whole line of optima; regularisation picks one. For \( K = 2 \), softmax with logits \( (z_1, z_0) \) equals the sigmoid of \( z_1 - z_0 \). In code, subtract the row max before exponentiating (the same invariance) to avoid overflow.
>
> **Calibration.** At the MLE with an intercept, the gradient condition \( \sum_i (p_i - y_i) = 0 \) means the average predicted probability equals the observed positive rate on training data. That, plus the proper scoring rule it optimises, is why logistic regression tends to be well calibrated, unlike SVMs or boosted trees (see "Imbalanced data and probability calibration").

> [!TRY] Softmax by hand matches scikit-learn
> ```python
> import numpy as np
> from sklearn.datasets import load_iris
> from sklearn.linear_model import LogisticRegression
> from sklearn.model_selection import train_test_split
>
> X, y = load_iris(return_X_y=True)                    # 150 flowers, 4 features, 3 classes
> X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.3, random_state=0, stratify=y)
> clf = LogisticRegression(max_iter=1000).fit(X_tr, y_tr)   # softmax regression for 3 classes
> print("test accuracy:", clf.score(X_te, y_te))
> print("W shape:", clf.coef_.shape)                   # (3, 4): one weight row per class
>
> Z = X_te[:2] @ clf.coef_.T + clf.intercept_          # logits by hand, (2, 3)
> P = np.exp(Z - Z.max(axis=1, keepdims=True)); P /= P.sum(axis=1, keepdims=True)
> print(P.round(3))
> print(clf.predict_proba(X_te[:2]).round(3))          # matches the manual softmax
> ```
> Then try `C=1e6` on a separable pair of classes and watch `np.abs(clf.coef_).max()` grow.

> [!REMEMBER]
> - \( p = \sigma(w^\top x + b) \); the logit is the log-odds; the boundary \( w^\top x + b = 0 \) is linear.
> - Loss is BCE (Bernoulli NLL), convex; gradient \( \frac{1}{n} X^\top (p - y) \).
> - Softmax regression: logits \( XW + b \), softmax, cross-entropy, gradient \( X^\top (P - Y)/n \).

### Check yourself
- What does the sigmoid output for z = 0, and what does it mean? :: 0.5: equal probability of both classes; the decision boundary.
- What shape is the decision boundary of logistic regression? :: A hyperplane \( w^\top x + b = 0 \) (a straight line in 2-D).
- Write the BCE gradient with respect to w. :: \( \frac{1}{n} X^\top (p - y) \).
- A weight of 0.7 on a binary feature: what does it mean? :: Switching the feature on multiplies the odds of class 1 by \( e^{0.7} \approx 2 \), other features fixed.
- For softmax regression with d features and K classes, what is the shape of W? :: (d, K) (scikit-learn stores it transposed as (K, d)).
- What does `C` control in scikit-learn's LogisticRegression? :: Inverse regularisation strength: smaller C means stronger L2 regularisation.

### Flashcards
- Sigmoid :: \( \sigma(z) = 1 / (1 + e^{-z}) \), maps reals to (0, 1); derivative \( \sigma(1-\sigma) \).
- Logistic regression model :: \( p = \sigma(w^\top x + b) \); predict 1 when \( w^\top x + b \ge 0 \).
- Logit :: The pre-sigmoid score; equals the log-odds \( \log \frac{p}{1-p} \).
- Binary cross-entropy :: \( -[y \log p + (1-y) \log(1-p)] \), averaged over samples.
- Logistic regression gradient :: \( \nabla_w L = \frac{1}{n} X^\top(p - y) \): same form as linear regression.
- Softmax regression :: Logits \( XW + b \), softmax over classes, cross-entropy loss; gradient \( X^\top(P - Y)/n \).
- Logistic regression on separable data :: Unregularised weights diverge to infinity; regularisation keeps them finite.
- Logistic regression limitation :: Linear decision boundary; needs feature engineering for curved boundaries.

# Probabilistic view: linear and logistic regression as maximum likelihood
<!-- mins: 15 | tags: mle, map, likelihood, probabilistic-ml, regularization -->

> [!TLDR]
> Most losses are not arbitrary: they are **negative log-likelihoods** of a noise model. Gaussian noise gives MSE, Bernoulli labels give cross-entropy, Laplace noise gives MAE. Add a prior on the weights and maximum likelihood becomes MAP: a Gaussian prior is ridge, a Laplace prior is lasso. This one idea lets you *derive* the right loss for any new problem.

## The problem

So far we picked losses because they "make sense": squares are smooth, logs punish confident mistakes. But why MSE and not the fourth power? Why log loss and not something else? And what do you do for a target that is a count, a duration or a rating?

Without a principle, loss design is guesswork. With one, it is a three-line derivation.

## The intuition: which world makes the data least surprising?

Assume your data came from a model with unknown parameters. For each candidate parameter value, ask: "if this were the truth, how probable is the data I actually saw?" That probability, viewed as a function of the parameters, is the **likelihood**. Pick the parameters that maximise it.

> [!ANALOGY]
> A detective with three suspects asks, for each one, "if this person did it, how likely is the evidence I found?". The suspect who makes the evidence least surprising is the maximum-likelihood explanation. A detective who also weighs prior records is doing MAP.

> [!EXAMPLE] A coin
> 10 flips, 7 heads. If the head probability is \( p \), the likelihood is \( p^7 (1-p)^3 \). Take logs (products become sums and the maximiser is unchanged): \( \ell(p) = 7 \log p + 3 \log(1-p) \). Setting \( \ell'(p) = 7/p - 3/(1-p) = 0 \) gives \( \hat{p} = 0.7 \). The intuitive answer is the MLE.

```diagram
{"type":"plot","title":"Log-likelihood relative to its peak","x":[0.05,0.98],"y":[-10,0.5],"xlabel":"candidate p","ylabel":"ℓ(p) − ℓ(0.7)",
 "series":[{"label":"7 heads in 10","fn":"7*log(x/0.7)+3*log((1-x)/0.3)"},{"label":"70 heads in 100","fn":"70*log(x/0.7)+30*log((1-x)/0.3)","style":"dashed"}],
 "marks":[{"x":0.7,"label":"MLE p̂ = 0.7"}],
 "caption":"Same peak; with 10x more data the curve is 10x sharper, so fewer values of p remain plausible."}
```

## How it works: from noise model to loss

The recipe has three steps:

1. **Assume** a distribution for \( y \) given \( x \), whose parameters depend on the model output \( f(x; \theta) \).
2. **Write** the likelihood of all \( n \) examples, assuming they are independent: a product.
3. **Take** minus the log and drop constants: that is your loss.

```diagram
{"type":"flow","title":"Deriving a loss from an assumption","gap":[175,86],"nodes":[
 {"id":"a","label":"Noise model","sub":"y | x ~ P(· ; f(x))","col":0,"row":0},
 {"id":"b","label":"Likelihood","sub":"∏ P(yᵢ | xᵢ; θ)","col":1,"row":0},
 {"id":"c","label":"Negative log","sub":"−∑ log P(yᵢ | xᵢ; θ)","col":2,"row":0,"hl":true},
 {"id":"g","label":"Gaussian → MSE","col":0,"row":1},
 {"id":"be","label":"Bernoulli → log loss","col":1,"row":1},
 {"id":"l","label":"Laplace → MAE","col":2,"row":1}],
 "edges":[{"from":"a","to":"b","label":"independence"},{"from":"b","to":"c","label":"−log"},{"from":"c","to":"g","style":"dashed"},{"from":"c","to":"be","style":"dashed"},{"from":"c","to":"l","style":"dashed"}],
 "caption":"Choose the noise model; the loss falls out."}
```

> [!MATH] Gaussian noise gives MSE
> Assume \( y_i = w^\top x_i + \varepsilon_i \) with \( \varepsilon_i \sim \mathcal{N}(0, \sigma^2) \) independent. Then
> $$ P(y_i \mid x_i; w) = \frac{1}{\sqrt{2\pi\sigma^2}} \exp\!\left(-\frac{(y_i - w^\top x_i)^2}{2\sigma^2}\right) $$
> The negative log-likelihood of the dataset is
> $$ -\log \prod_i P(y_i \mid x_i; w) = \frac{n}{2}\log(2\pi\sigma^2) + \frac{1}{2\sigma^2}\sum_i (y_i - w^\top x_i)^2 $$
> The first term and the factor \( 1/(2\sigma^2) \) do not depend on \( w \). Minimising over \( w \) is **exactly** least squares. Then, minimising over \( \sigma^2 \) gives \( \hat{\sigma}^2 = \frac{1}{n}\sum_i r_i^2 \): the noise level is the mean squared residual.

> [!MATH] Bernoulli labels give cross-entropy
> Assume \( y_i \in \{0, 1\} \) with \( P(y_i = 1 \mid x_i) = p_i = \sigma(w^\top x_i) \). One formula covers both cases: \( P(y_i \mid x_i) = p_i^{y_i} (1 - p_i)^{1 - y_i} \). Then
> $$ -\log \prod_i p_i^{y_i}(1-p_i)^{1-y_i} = -\sum_i \left[ y_i \log p_i + (1 - y_i)\log(1 - p_i) \right] $$
> which is binary cross-entropy. With K classes and a categorical distribution, the same steps give softmax cross-entropy.

| Assumed noise / label distribution | Negative log-likelihood | Loss name |
|---|---|---|
| Gaussian \( \mathcal{N}(f(x), \sigma^2) \) | \( \propto (y - f(x))^2 \) | MSE |
| Laplace (double exponential) | \( \propto \lvert y - f(x) \rvert \) | MAE (predicts the median) |
| Bernoulli \( (\sigma(f(x))) \) | \( -[y \log p + (1-y)\log(1-p)] \) | log loss |
| Categorical (softmax) | \( -\log p_{y} \) | cross-entropy |
| Poisson \( (\lambda = e^{f(x)}) \) | \( \lambda - y \log \lambda \) | Poisson deviance |

> [!KEY]
> Choosing a loss is choosing an assumption about the noise. If your errors have heavy tails, MSE's Gaussian assumption is wrong, and that is *why* it over-reacts to outliers.

## MAP: adding a prior gives regularisation

Maximum likelihood trusts the data completely. With few examples and many features, it overfits. Bayesian thinking adds a **prior** \( P(w) \): what you believed about the weights before seeing data. Maximising the posterior \( P(w \mid \text{data}) \propto P(\text{data} \mid w)\,P(w) \) is **MAP** (maximum a posteriori).

> [!MATH] Gaussian prior gives ridge, Laplace prior gives lasso
> Take minus the log of the posterior:
> $$ -\log P(w \mid \mathcal{D}) = \underbrace{-\log P(\mathcal{D} \mid w)}_{\text{data loss}} \; \underbrace{- \log P(w)}_{\text{penalty}} + \text{const} $$
> With a Gaussian prior \( w_j \sim \mathcal{N}(0, \tau^2) \): \( -\log P(w) = \frac{1}{2\tau^2} \lVert w \rVert_2^2 + \text{const} \). Combined with Gaussian noise:
> $$ \min_w \; \sum_i (y_i - w^\top x_i)^2 + \lambda \lVert w \rVert_2^2, \quad \lambda = \sigma^2 / \tau^2 $$
> That is ridge regression. A Laplace prior \( P(w_j) \propto e^{-\lvert w_j \rvert / b} \) gives an L1 penalty: lasso.

The formula \( \lambda = \sigma^2/\tau^2 \) is worth reading: strong regularisation when the noise is large (do not trust the data) or the prior is narrow (strong belief weights are small).

```diagram
{"type":"compare","title":"MLE vs MAP vs full Bayes","cols":[
 {"title":"MLE","points":["Maximise P(data | θ)","No prior","Unbiased-ish, can overfit"],"verdict":"Plain loss"},
 {"title":"MAP","points":["Maximise P(data | θ) P(θ)","Prior acts as penalty","Point estimate"],"verdict":"Loss + regulariser","hl":true},
 {"title":"Full Bayes","points":["Keep whole posterior P(θ | data)","Average predictions over it","Gives uncertainty"],"verdict":"Predictive distribution"}]}
```

## Worked example: estimating the noise

Back to the eight-point fit from the linear regression lesson: residuals \( -0.23, 0.70, -0.87, 0.86, -0.71, 0.72, -0.95, 0.48 \). Sum of squares \( \approx 4.19 \).

- MLE of the noise variance: \( \hat{\sigma}^2 = 4.19 / 8 = 0.52 \), so \( \hat{\sigma} \approx 0.72 \).
- The unbiased version divides by \( n - d - 1 = 6 \) (two parameters were fitted): \( 0.70 \), \( \hat{\sigma} \approx 0.84 \).
- Under the Gaussian model, about 95% of new points should fall within \( \pm 2\hat{\sigma} \approx \pm 1.7 \) of the line (ignoring uncertainty in the line itself).

```diagram
{"type":"plot","title":"A probabilistic model predicts a band, not just a line","x":[0,9],"y":[0,11],"xlabel":"x","ylabel":"y",
 "series":[{"label":"data","points":[[1,2.1],[2,3.9],[3,3.2],[4,5.8],[5,5.1],[6,7.4],[7,6.6],[8,8.9]]},
 {"label":"mean ŷ = 0.87x + 1.46","fn":"0.869*x+1.464"},
 {"label":"± 2σ̂ (≈ 95% band)","fn":"0.869*x+1.464+1.68","style":"dashed"},
 {"fn":"0.869*x+1.464-1.68","style":"dashed"}],
 "caption":"The Gaussian model says y | x ~ N(0.87x + 1.46, 0.84²): a full distribution at every x."}
```

> [!PITFALL]
> - MLE is not "the truth": it is only as good as the assumed distribution. Heavy-tailed data under a Gaussian likelihood gives outlier-sensitive fits.
> - The prior in MAP is not magic knowledge; in practice \( \lambda \) is still chosen by cross-validation.
> - MAP is not full Bayes: it returns one point, so it gives no uncertainty about the weights.

> [!INTERVIEW]
> "Why do we use MSE for regression and cross-entropy for classification?" The expert answer: both are maximum likelihood, under Gaussian noise and a Bernoulli/categorical label model respectively. Follow-up: "what is the probabilistic interpretation of L2 regularisation?" A zero-mean Gaussian prior on the weights; L1 is a Laplace prior. Bonus: \( \lambda = \sigma^2/\tau^2 \).

> [!DEEP] MLE as KL minimisation, its guarantees, and going fully Bayesian
> **MLE minimises KL divergence.** Dividing the log-likelihood by \( n \), it becomes an average over the empirical data distribution \( \hat{P} \): maximising \( \mathbb{E}_{\hat{P}}[\log Q_\theta(y \mid x)] \) is the same as minimising the cross-entropy \( H(\hat{P}, Q_\theta) \), which is the same as minimising \( \mathrm{KL}(\hat{P} \,\Vert\, Q_\theta) \) since \( H(\hat{P}) \) does not depend on \( \theta \). So "cross-entropy loss", "maximum likelihood" and "KL to the data" are one idea. LLM pretraining is this, at scale.
>
> **Guarantees.** Under regularity conditions, the MLE is *consistent* (converges to the true parameter), *asymptotically normal* with covariance \( I(\theta)^{-1}/n \) where \( I \) is the Fisher information (the expected curvature of the log-likelihood), and *asymptotically efficient*: it attains the Cramér–Rao lower bound. The sharper peak in the coin plot is the Fisher information at work. For linear regression this gives the familiar \( \operatorname{Cov}(\hat{w}) = \sigma^2 (X^\top X)^{-1} \), from which standard errors and p-values come.
>
> **Bias of the MLE.** \( \hat{\sigma}^2 = \text{RSS}/n \) is biased low (the line was fitted to the same points, so residuals are too small); dividing by \( n - p \) fixes it. MLE is asymptotically unbiased, not exactly.
>
> **Heteroscedastic regression.** If the noise level varies with \( x \), predict both a mean \( \mu(x) \) and a variance \( \sigma^2(x) \) and minimise the full Gaussian NLL \( \frac{(y - \mu)^2}{2\sigma^2} + \frac{1}{2}\log \sigma^2 \). Neural nets do this for uncertainty estimates (Nix and Weigend, 1994; Lakshminarayanan et al., 2017 deep ensembles).
>
> **Bayesian linear regression.** With a Gaussian prior and Gaussian noise, the posterior over \( w \) is Gaussian in closed form: covariance \( \Sigma = (X^\top X/\sigma^2 + I/\tau^2)^{-1} \), mean \( \Sigma X^\top y / \sigma^2 \) (the ridge solution). The predictive variance at a new \( x_* \) is \( \sigma^2 + x_*^\top \Sigma x_* \): noise plus parameter uncertainty, which grows away from the training data. Gaussian processes are the kernelised version (see "Kernel methods beyond SVMs").

> [!TRY] MLE by brute force equals least squares
> ```python
> import numpy as np
> from scipy.optimize import minimize
>
> x = np.arange(1, 9.0)
> y = np.array([2.1, 3.9, 3.2, 5.8, 5.1, 7.4, 6.6, 8.9])
>
> def gaussian_nll(params):                     # params = (w, b, log_sigma)
>     w, b, log_s = params
>     s2 = np.exp(2 * log_s)                    # parametrise sigma > 0 through its log
>     r = y - (w * x + b)
>     return 0.5 * len(y) * np.log(2 * np.pi * s2) + (r @ r) / (2 * s2)
>
> res = minimize(gaussian_nll, x0=[0.0, 0.0, 0.0])
> w, b, log_s = res.x
> print("MLE:   w=%.3f b=%.3f sigma=%.3f" % (w, b, np.exp(log_s)))
> print("lstsq:", np.polyfit(x, y, 1).round(3))  # same w and b
> r = y - (w * x + b)
> print("sqrt(RSS/n) =", np.sqrt(r @ r / len(y)).round(3))  # equals the MLE sigma
> ```
> Then swap the Gaussian NLL for a Laplace one (\( \sum \lvert r \rvert / s + n \log 2s \)) and add an outlier: the Laplace fit barely moves.

> [!REMEMBER]
> - Loss = negative log-likelihood of an assumed noise model: Gaussian → MSE, Bernoulli → log loss, Laplace → MAE.
> - MAP = likelihood × prior: Gaussian prior → ridge (L2), Laplace prior → lasso (L1), with \( \lambda = \sigma^2/\tau^2 \).
> - Minimising cross-entropy = maximising likelihood = minimising KL from the data distribution.

### Check yourself
- What is the MLE of a coin's head probability after 7 heads in 10 flips? :: 0.7, from maximising \( 7\log p + 3\log(1-p) \).
- Which noise assumption makes least squares the maximum-likelihood estimator? :: Independent Gaussian noise with constant variance.
- What prior on the weights turns MAP into ridge regression? :: A zero-mean Gaussian prior; the penalty strength is \( \sigma^2/\tau^2 \).
- Which loss corresponds to Laplace-distributed noise, and what does it predict? :: MAE (absolute error), which predicts the conditional median.
- Why does maximising likelihood equal minimising cross-entropy? :: The average negative log-likelihood over the data is exactly the cross-entropy between the empirical distribution and the model.

### Flashcards
- Likelihood :: \( P(\text{data} \mid \theta) \) viewed as a function of the parameters \( \theta \).
- Maximum likelihood estimation :: Choose \( \theta \) maximising \( \sum_i \log P(y_i \mid x_i; \theta) \); equivalently minimise the NLL.
- Gaussian noise NLL :: \( \frac{1}{2\sigma^2}\sum (y_i - f(x_i))^2 + \text{const} \): MSE.
- Bernoulli NLL :: \( -\sum [y \log p + (1-y)\log(1-p)] \): binary cross-entropy.
- MAP estimation :: Maximise likelihood × prior; the log-prior is a regulariser.
- Gaussian vs Laplace prior :: Gaussian → L2 (ridge), Laplace → L1 (lasso, sparse).
- MLE noise variance in linear regression :: \( \hat{\sigma}^2 = \text{RSS}/n \) (biased; \( \text{RSS}/(n-p) \) is unbiased).
- MLE and KL :: MLE minimises \( \mathrm{KL}(\hat{P}_{\text{data}} \Vert Q_\theta) \).

# Generalized linear models
<!-- mins: 14 | tags: glm, poisson-regression, link-function, exponential-family -->

> [!TLDR]
> A generalized linear model (GLM) keeps a linear score \( \eta = w^\top x \) but passes it through an inverse **link** to get the mean of an appropriate distribution: Gaussian for real values, Bernoulli for yes/no, Poisson for counts, Gamma for positive skewed amounts. Linear and logistic regression are just two members. Learn the pattern once and you can model counts, rates and claim sizes correctly.

## The problem

You predict the number of support tickets per customer per week: mostly 0, 1 or 2, sometimes 15. Plain linear regression goes wrong in three ways:

- it can predict negative counts;
- it assumes constant noise, but counts with a higher mean also vary more;
- effects on counts are usually **multiplicative** ("premium users file 30% fewer tickets"), not additive.

Logistic regression fixed the same kind of problem for probabilities. GLMs are the general fix.

## The intuition: linear inside, the right shape outside

```diagram
{"type":"flow","title":"Three parts of every GLM","gap":[175,90],"nodes":[
 {"id":"x","label":"features x","kind":"tensor","col":0,"row":0},
 {"id":"eta","label":"linear predictor","sub":"η = wᵀx + b (any real)","col":1,"row":0},
 {"id":"mu","label":"inverse link","sub":"μ = g⁻¹(η)","col":2,"row":0,"hl":true},
 {"id":"y","label":"distribution","sub":"y ~ Poisson(μ), Bernoulli(μ), ...","col":2,"row":1}],
 "edges":[{"from":"x","to":"eta"},{"from":"eta","to":"mu","label":"e.g. exp, σ"},{"from":"mu","to":"y","label":"mean"}],
 "caption":"The link maps the mean's natural range (positive, (0,1), ...) onto the whole real line, where a linear model lives."}
```

> [!ANALOGY]
> The linear predictor is a universal engine. The link function is the gearbox that adapts it to the wheels: a probability needs the sigmoid gearbox to stay in (0, 1), a count needs the exponential gearbox to stay positive.

## How it works

A GLM has three components:

1. **Random component**: \( y \mid x \) follows a distribution from the exponential family (Gaussian, Bernoulli, Poisson, Gamma, ...).
2. **Linear predictor**: \( \eta = w^\top x + b \).
3. **Link function** \( g \): connects the mean to the predictor, \( g(\mu) = \eta \), so \( \mu = g^{-1}(\eta) \).

| Target | Distribution | Canonical link \( g(\mu) \) | Inverse link | Model |
|---|---|---|---|---|
| real number | Gaussian | identity \( \mu \) | \( \eta \) | linear regression |
| 0/1 | Bernoulli | logit \( \log\frac{\mu}{1-\mu} \) | \( \sigma(\eta) \) | logistic regression |
| count 0, 1, 2, ... | Poisson | log \( \log \mu \) | \( e^{\eta} \) | Poisson regression |
| positive, skewed (claim size) | Gamma | inverse \( 1/\mu \) (log used in practice) | \( e^{\eta} \) | Gamma regression |
| zeros + positive amounts | Tweedie | log | \( e^{\eta} \) | insurance pure premium |

With a log link, weights are **multiplicative**: \( \mu = e^{b} \cdot e^{w_1 x_1} \cdots \). A weight of \( -0.36 \) on "premium" means premium users have \( e^{-0.36} \approx 0.70 \) times the expected count: 30% fewer.

> [!MATH] One derivation for all GLMs
> An exponential-family distribution (canonical form, unit dispersion) is
> $$ P(y \mid \theta) = h(y)\, \exp\big(\theta y - A(\theta)\big) $$
> where \( \theta \) is the natural parameter and \( A \) the log-partition function. Two facts follow from normalisation: \( \mathbb{E}[y] = A'(\theta) = \mu \) and \( \operatorname{Var}[y] = A''(\theta) \). The **canonical link** sets \( \theta = \eta = w^\top x \). The per-example NLL is \( A(w^\top x) - y\, w^\top x \), whose gradient is
> $$ \nabla_w \ell = \big(A'(w^\top x) - y\big)\, x = (\mu - y)\, x $$
> Convex (since \( A'' = \operatorname{Var} \ge 0 \)) and again "input × (prediction − target)". Poisson: \( A(\theta) = e^{\theta} \), so \( \mu = e^{\eta} \). Bernoulli: \( A(\theta) = \log(1 + e^{\theta}) \), so \( \mu = \sigma(\eta) \). Gaussian: \( A(\theta) = \theta^2/2 \), so \( \mu = \eta \).

## Worked example: Poisson regression

Model weekly tickets with one feature \( x \) = number of active integrations: \( \mu = e^{0.2 + 0.25x} \).

| \( x \) | \( \eta = 0.2 + 0.25x \) | \( \mu = e^{\eta} \) |
|---|---|---|
| 0 | 0.20 | 1.22 |
| 4 | 1.20 | 3.32 |
| 8 | 2.20 | 9.03 |

Each extra integration multiplies the expected tickets by \( e^{0.25} \approx 1.28 \). Poisson variance equals the mean, so at \( x = 8 \) the spread is about \( \sqrt{9} = 3 \) tickets, while at \( x = 0 \) it is about 1.1.

One gradient step for a single customer with \( x = 4 \), \( y = 6 \): prediction \( \mu = 3.32 \), so \( \partial \ell / \partial w = (\mu - y)\,x = (3.32 - 6) \cdot 4 = -10.7 \). The step increases \( w \), raising predictions for customers with many integrations.

```diagram
{"type":"plot","title":"Counts with a log link: the mean curves, the spread grows","x":[0,10],"y":[-2,18],"xlabel":"x (integrations)","ylabel":"tickets / week",
 "series":[{"label":"observed counts","points":[[0,1],[1,2],[2,1],[3,3],[4,2],[5,4],[6,7],[7,5],[8,10],[9,8],[10,16]]},
 {"label":"Poisson GLM μ = e^(0.2 + 0.25x)","fn":"exp(0.2+0.25*x)"},
 {"label":"straight line (OLS)","fn":"-0.77+1.23*x","style":"dashed"}],
 "marks":[{"y":0}],
 "caption":"The straight line misses the curvature: too high in the middle, too low in the tail, and negative at x = 0."}
```

## In code

```python
from sklearn.linear_model import PoissonRegressor, GammaRegressor, TweedieRegressor
pois = PoissonRegressor(alpha=1e-4).fit(X, y)       # log link, Poisson deviance, L2 penalty alpha
mu = pois.predict(X_new)                             # always > 0
# Tweedie with power in (1, 2): compound Poisson-Gamma for zero-inflated positive amounts
tw = TweedieRegressor(power=1.5, link="log", alpha=1e-4)
```

Gradient-boosted trees support the same losses: `HistGradientBoostingRegressor(loss="poisson")`, LightGBM `objective="poisson"` or `"tweedie"`.

> [!PITFALL]
> - Log-transforming counts and fitting OLS (\( \log(y + 1) \)) is a common hack, but it predicts the mean of the log, not the log of the mean, and biases the total low. A Poisson GLM predicts \( \mathbb{E}[y] \) directly and its predictions sum to the observed total on training data (with an intercept).
> - Different exposure: if customers were observed for different numbers of weeks \( t_i \), add \( \log t_i \) as an **offset** (a feature with weight fixed to 1), or model the rate \( y/t \) with sample weights \( t \).
> - Evaluating a count model with RMSE alone: use the Poisson deviance (`mean_poisson_deviance`) too.

> [!INTERVIEW]
> "How would you model the number of purchases per user?" Mention a Poisson (or negative binomial) GLM with a log link, exposure offsets, multiplicative interpretation of coefficients, and checking overdispersion. "Is logistic regression a GLM?" Yes: Bernoulli distribution, logit link.

> [!DEEP] Deviance, overdispersion, IRLS and Tweedie
> **Deviance** generalises the residual sum of squares: \( D = 2[\ell(\text{saturated}) - \ell(\text{model})] \), twice the log-likelihood gap to a model that fits every point exactly. For Gaussian it is RSS; for Poisson it is \( 2\sum [y \log(y/\mu) - (y - \mu)] \). "Fraction of deviance explained" is the GLM analogue of \( R^2 \).
>
> **Overdispersion.** Poisson forces \( \operatorname{Var} = \mu \). Real counts are usually more variable (unobserved heterogeneity between customers). Symptoms: deviance much larger than the degrees of freedom. Fixes: quasi-Poisson (scale standard errors by an estimated dispersion), or a **negative binomial** model, \( \operatorname{Var} = \mu + \alpha\mu^2 \), a Poisson whose rate is itself Gamma-distributed. Many structural zeros (users who never buy) call for zero-inflated or hurdle models.
>
> **Fitting.** Because GLM log-likelihoods are concave in \( w \) (canonical link), Newton's method is reliable; written out, it becomes Iteratively Reweighted Least Squares, where each step solves a weighted least-squares problem with weights \( \operatorname{Var}(\mu_i)^{-1} (d\mu/d\eta)^2 \). Non-canonical links (Gamma with log link) use Fisher scoring, which replaces the Hessian by its expectation.
>
> **Tweedie** distributions with power \( 1 < p < 2 \) are Poisson sums of Gamma amounts: a point mass at zero plus a continuous positive part. That is exactly an insurance policy's annual claim total, and why Tweedie GLMs and Tweedie-loss GBMs are the industry standard in pricing.
>
> **Beyond GLMs.** GAMs (generalized additive models) replace \( w_j x_j \) by smooth functions \( f_j(x_j) \) while keeping the link: interpretable and non-linear. Neural networks with a softmax or exp output and the matching NLL are "deep GLMs" in this sense.

> [!TRY] Poisson GLM vs least squares on counts
> ```python
> import numpy as np
> from sklearn.linear_model import PoissonRegressor, LinearRegression
> from sklearn.metrics import mean_poisson_deviance
> from sklearn.model_selection import train_test_split
>
> rng = np.random.default_rng(0)
> X = rng.uniform(0, 10, size=(3000, 1))
> mu = np.exp(0.2 + 0.25 * X[:, 0])                      # true mean, multiplicative effect
> y = rng.poisson(mu)                                    # counts
> X_tr, X_te, y_tr, y_te = train_test_split(X, y, random_state=0)
>
> glm = PoissonRegressor(alpha=0).fit(X_tr, y_tr)
> ols = LinearRegression().fit(X_tr, y_tr)
> print("GLM coef, intercept:", glm.coef_.round(3), round(glm.intercept_, 3))  # ~0.25, ~0.2
> p_ols = np.clip(ols.predict(X_te), 1e-6, None)        # OLS can go negative; clip to score it
> print("Poisson deviance  GLM:", round(mean_poisson_deviance(y_te, glm.predict(X_te)), 3),
>       " OLS:", round(mean_poisson_deviance(y_te, p_ols), 3))
> print("min OLS prediction:", ols.predict(X_te).min().round(2))
> ```

> [!REMEMBER]
> - GLM = exponential-family distribution + linear predictor + link: \( g(\mu) = w^\top x \).
> - Gaussian/identity, Bernoulli/logit, Poisson/log, Gamma or Tweedie/log for positive amounts.
> - With the canonical link the gradient is always \( (\mu - y)\,x \), and the loss is convex.

### Check yourself
- What are the three components of a GLM? :: An exponential-family distribution for y, a linear predictor \( \eta = w^\top x \), and a link function with \( g(\mu) = \eta \).
- Which distribution and link suit counts, and why the log link? :: Poisson with a log link; it keeps the mean positive and makes effects multiplicative.
- In a Poisson GLM, a coefficient is 0.1. What does a one-unit increase in that feature do? :: Multiplies the expected count by \( e^{0.1} \approx 1.105 \) (about 10.5% more).
- How do you handle different observation periods in count data? :: Add log(exposure) as an offset (coefficient fixed at 1), or model rates with exposure weights.
- What is overdispersion and one fix? :: Variance larger than the Poisson mean; use a negative binomial model or quasi-Poisson.

### Flashcards
- Generalized linear model :: \( g(\mathbb{E}[y \mid x]) = w^\top x \) with y from an exponential-family distribution.
- Canonical link of Bernoulli / Poisson / Gaussian :: Logit / log / identity.
- Exponential family mean and variance :: \( \mu = A'(\theta) \), \( \operatorname{Var} = A''(\theta) \).
- GLM gradient with canonical link :: \( (\mu - y)\,x \): input times prediction error.
- Log-link coefficient meaning :: \( e^{w_j} \) is the multiplicative change in the mean per unit of \( x_j \).
- Offset :: A known term like log(exposure) added to the linear predictor with coefficient 1.
- Tweedie regression :: Log-link GLM for zero-inflated positive targets (1 < power < 2), standard in insurance.
- Deviance :: Twice the log-likelihood gap to the saturated model; GLM analogue of RSS.

# Loss functions: a catalogue and when to use each
<!-- mins: 15 | tags: loss-functions, mse, mae, huber, cross-entropy, hinge -->

> [!TLDR]
> The loss defines what "good" means. MSE chases the mean and outliers, MAE the median and ignores them, Huber sits between. For classification, log loss gives probabilities, hinge gives a margin and nothing more. Every loss implies an assumption about the noise and a "best constant prediction"; pick the one that matches your data and the decision you will make.

## Why this exists

The loss function defines what "good" means for your model. Two models with the same architecture trained with different losses behave differently: one ignores outliers, another chases them; one gives calibrated probabilities, another only cares about the margin. Choosing the loss is a modelling decision, and reading code requires recognising them.

## Regression losses

Let the error be \( e = \hat{y} - y \).

```diagram
{"type":"plot","title":"Regression losses as a function of the error","x":[-3,3],"y":[0,4.5],"xlabel":"error e = ŷ − y","ylabel":"loss",
 "series":[{"label":"squared e²","fn":"x^2"},{"label":"absolute |e|","fn":"abs(x)"},{"label":"Huber δ = 1","fn":"abs(x)<=1 ? 0.5*x^2 : abs(x)-0.5"},{"label":"log-cosh","fn":"log(cosh(x))","style":"dashed"}],
 "caption":"Squared loss grows fastest for big errors (outlier-sensitive); absolute and Huber grow linearly; Huber and log-cosh are smooth at 0."}
```

**Mean squared error (MSE)**: \( \frac{1}{n}\sum e_i^2 \).
Penalises large errors quadratically. Smooth gradient \( 2e \). Optimal constant prediction: the **mean**. Sensitive to outliers. Maximum likelihood under Gaussian noise.

**Mean absolute error (MAE, L1 loss)**: \( \frac{1}{n}\sum \lvert e_i \rvert \).
Linear penalty, robust to outliers. Gradient is \( \pm 1 \) regardless of error size (not differentiable at 0). Optimal constant prediction: the **median**.

**Huber loss** (close cousin of smooth L1): quadratic for small errors, linear for large ones, with threshold \( \delta \):

$$
\text{huber}_\delta(e) = \begin{cases} \tfrac{1}{2} e^2 & \lvert e \rvert \le \delta \\ \delta\,(\lvert e \rvert - \tfrac{1}{2}\delta) & \text{otherwise} \end{cases}
$$

Best of both: smooth near zero, robust to outliers. Its gradient is the error clipped to \( [-\delta, \delta] \): a big outlier pushes no harder than an error of size \( \delta \).

> [!KEY]
> Look at the **gradient**, not just the loss. MSE's gradient grows with the error, so outliers dominate training. MAE's gradient is constant, so every point gets one vote. Huber's gradient is MSE's, clipped.

## Worked comparison

Three errors: 1, 2, 10 (the 10 is an outlier). Huber with \( \delta = 1 \).

| error | squared | absolute | Huber (\( \delta = 1 \)) |
|---|---|---|---|
| 1 | 1 | 1 | 0.5 |
| 2 | 4 | 2 | \( 1 \cdot (2 - 0.5) = 1.5 \) |
| 10 | 100 | 10 | \( 1 \cdot (10 - 0.5) = 9.5 \) |
| **mean** | **35.0** | **4.33** | **3.83** |

Under MSE, the outlier contributes 100 of 105 total: the model will bend over backwards to fix that one point. Under MAE and Huber it contributes proportionally.

```diagram
{"type":"bars","title":"Share of total loss from the outlier (error 10)","unit":"%","items":[{"label":"MSE","value":95.2,"hl":true},{"label":"MAE","value":76.9},{"label":"Huber δ = 1","value":82.6}],
 "caption":"Under MSE one point is 95% of the objective; the fit is effectively about that point."}
```

Rule of thumb: MSE when large errors are genuinely much worse and data is clean; MAE when outliers are noise; Huber as a robust default. For skewed targets (prices, counts), consider predicting \( \log y \) or a Poisson/Tweedie loss (see "Generalized linear models").

## Which constant does each loss pick?

> [!MATH] Mean for MSE, median for MAE, quantile for pinball
> Predict one constant \( c \) for all points.
> **MSE**: \( \frac{d}{dc}\frac{1}{n}\sum (y_i - c)^2 = -\frac{2}{n}\sum (y_i - c) = 0 \Rightarrow c = \bar{y} \).
> **MAE**: \( \frac{d}{dc}\frac{1}{n}\sum \lvert y_i - c \rvert = \frac{1}{n}\big(\#\{y_i < c\} - \#\{y_i > c\}\big) = 0 \Rightarrow \) as many points below \( c \) as above: the **median**.
> **Pinball** loss at level \( \tau \), with \( u = y - c \): \( \rho_\tau(u) = \max(\tau u, (\tau - 1) u) \). The derivative balances \( \tau \cdot \#\{y_i > c\} \) against \( (1 - \tau)\cdot \#\{y_i < c\} \), so a fraction \( \tau \) of points lie below \( c \): the **\( \tau \)-quantile**.
> With features, the same holds *conditionally*: MSE learns \( \mathbb{E}[y \mid x] \), MAE the conditional median, pinball the conditional quantile.

Example: \( y = [1, 2, 3, 4, 100] \). MSE's best constant is the mean, 22; MAE's is the median, 3. If you are forecasting a typical delivery time, 22 is useless.

## Classification losses

All classification losses below are functions of the **margin** \( m = y \cdot s \), with labels \( y \in \{-1, +1\} \) and raw score \( s \). Positive margin = correct side; large positive = confidently correct.

```diagram
{"type":"plot","title":"Classification losses vs margin m = y·s","x":[-2,3],"y":[0,4],"xlabel":"margin y·s","ylabel":"loss",
 "series":[{"label":"0-1 (what we want)","fn":"x<0 ? 1 : 0"},{"label":"hinge max(0, 1 − m)","fn":"max(0,1-x)"},{"label":"logistic log₂(1 + e^(−m))","fn":"log(1+exp(-x))/log(2)"},{"label":"exponential e^(−m) (AdaBoost)","fn":"exp(-x)","style":"dashed"}],
 "marks":[{"x":1,"label":"hinge stops at m = 1"}],
 "caption":"All are convex upper bounds on the 0-1 loss; they differ in how hard they punish big mistakes and whether they keep pushing correct points."}
```

**Binary cross-entropy (BCE, log loss)** for labels \( y \in \{0, 1\} \) and predicted probability \( p \):

$$
\text{BCE} = -[y \log p + (1 - y) \log(1 - p)]
$$

In margin form it is \( \log(1 + e^{-m}) \). Produces probabilities; heavily penalises confident mistakes. In PyTorch use `BCEWithLogitsLoss`, which takes the raw logit and applies the sigmoid internally in a numerically stable way.

**Categorical cross-entropy (CE)** for K classes: \( -\log p_{\text{correct}} \). Used by every multi-class classifier and every LLM. PyTorch `CrossEntropyLoss` takes logits `(B, K)` and integer labels `(B,)`.

**Hinge loss** (SVMs):

$$
\text{hinge}(m) = \max(0, 1 - m)
$$

| \( m = y \cdot s \) | −1 | 0 | 0.5 | 1 | 2 |
|---|---|---|---|---|---|
| hinge | 2 | 1 | 0.5 | 0 | 0 |

Zero loss once a point is on the correct side **with margin** (\( m \ge 1 \)). It does not care how confident beyond that, and does not produce probabilities.

Compare BCE and hinge on a correct but unconfident prediction (\( m = 0.5 \)): hinge 0.5; logistic loss \( \log(1 + e^{-0.5}) = 0.47 \). On a very confident correct one (\( m = 5 \)): hinge exactly 0; logistic about 0.007, still slightly pushing.

**Exponential loss** \( e^{-m} \) is what AdaBoost minimises. It punishes mistakes exponentially, which makes AdaBoost sensitive to label noise.

## Other losses you will meet

| Loss | Formula (sketch) | Use |
|---|---|---|
| Focal loss | \( -(1 - p_t)^\gamma \log p_t \) | down-weights easy examples; heavy imbalance (object detection, Lin et al. 2017) |
| Weighted cross-entropy | \( -w_{y} \log p_y \) | class imbalance: weight rare classes higher |
| Quantile (pinball) | \( \max(\tau u, (\tau-1)u) \) | predict percentiles, e.g. 90th percentile delivery time |
| KL divergence | \( \sum p \log (p/q) \) | matching distributions: distillation, VAEs |
| Contrastive / triplet / InfoNCE | similarity-based | learning embeddings: similar pairs close, dissimilar far |
| Dice / IoU loss | overlap ratio | image segmentation |
| Poisson / Tweedie deviance | GLM NLL | counts, insurance claims |

## How to choose

```diagram
{"type":"tree","title":"Picking a loss","levelGap":74,"root":{"label":"target?","children":[
 {"label":"number","edge":"regression","children":[{"label":"MSE","edge":"clean"},{"label":"Huber","edge":"outliers","hl":true},{"label":"pinball","edge":"quantile"}]},
 {"label":"class","edge":"classification","children":[{"label":"log loss","edge":"need p"},{"label":"hinge","edge":"margin"}]}]},
 "caption":"Then adjust: weighted or focal loss for imbalance, Poisson for counts."}
```

```text
target is a real number      -> MSE (default), MAE/Huber if outliers, quantile for intervals
target is a count            -> Poisson deviance (log link)
target is binary             -> BCE (logistic), hinge (SVM)
target is one of K classes   -> cross-entropy
target is several labels     -> BCE per label (multi-label)
imbalanced classes           -> weighted CE or focal loss, plus the right metric
learning similarity          -> contrastive losses
```

## Pitfalls

> [!PITFALL]
> - Passing probabilities into a loss that expects logits (`CrossEntropyLoss`, `BCEWithLogitsLoss`), or vice versa.
> - Using MSE for classification: weak gradients when confidently wrong.
> - Loss going down while the metric does not improve: the loss and the business goal may be misaligned.
> - `log(0)` in hand-written cross-entropy: clip probabilities to \( [10^{-7}, 1 - 10^{-7}] \) or work with logits.
> - Training with MAE and then reporting "the mean prediction": an MAE model predicts medians.

> [!INTERVIEW]
> "Why is cross-entropy preferred over MSE for classification?" (likelihood of a Bernoulli/categorical model; convex for linear models; strong gradients when wrong). "When would you use MAE or Huber?" (outliers you do not trust). "What does each loss predict as a constant?" (mean, median, quantile). "How would you predict a range, not a point?" (two quantile models, e.g. \( \tau = 0.1 \) and \( 0.9 \)).

> [!DEEP] Proper scoring rules, M-estimators and calibrated surrogates
> **Proper scoring rules.** A loss on probabilities is *proper* if the expected loss is minimised by reporting the true probability, and *strictly proper* if only the truth minimises it. Log loss and the Brier score \( (p - y)^2 \) are strictly proper; that is why models trained on them output meaningful probabilities. Accuracy and hinge are not proper: they only care which side of 0.5 (or of the margin) you are on. Log loss is the unique (local) proper rule that depends only on the probability assigned to the outcome that happened; it also heavily punishes overconfidence, which is why one confident mistake can dominate the validation log loss.
>
> **Classification-calibrated surrogates.** Bartlett, Jordan and McAuliffe (2006): a convex margin loss \( \phi(m) \) leads to the Bayes-optimal *classifier* iff it is differentiable at 0 with \( \phi'(0) < 0 \). Hinge, logistic, exponential and squared losses all pass. But only some recover *probabilities*: the population minimiser of logistic loss is the true log-odds, of exponential loss half the log-odds (so AdaBoost scores can be turned into probabilities), while hinge's minimiser is just \( \operatorname{sign}(2p - 1) \): no probability information survives.
>
> **M-estimators and robustness.** Huber (1964) introduced his loss as an M-estimator: minimise \( \sum \rho(r_i) \) for a \( \rho \) that grows slower than squares. The *influence function* of an estimator is proportional to \( \psi = \rho' \): squared loss has unbounded influence (one point can move the fit arbitrarily far), Huber's is bounded at \( \delta \). Redescending losses (Tukey's biweight) push \( \psi \) back to zero for huge residuals, fully ignoring gross outliers, at the price of non-convexity. A common choice is \( \delta \approx 1.345\,\hat{\sigma} \), which keeps 95% efficiency under Gaussian noise.
>
> **Focal loss** multiplies cross-entropy by \( (1 - p_t)^\gamma \), where \( p_t \) is the probability of the true class. With \( \gamma = 2 \), an example classified at \( p_t = 0.9 \) gets 100x less weight than under CE; the gradient budget goes to hard examples. It distorts calibration, so recalibrate if you need probabilities.

> [!TRY] Losses on the same numbers
> ```python
> import numpy as np
>
> e = np.array([1.0, 2.0, 10.0])
> def huber(e, d=1.0):
>     a = np.abs(e)
>     return np.where(a <= d, 0.5 * e**2, d * (a - 0.5 * d))
> print("MSE", np.mean(e**2), "MAE", np.mean(np.abs(e)).round(2), "Huber", huber(e).mean().round(2))
>
> # Optimal constant prediction: mean for MSE, median for MAE, quantile for pinball
> y = np.array([1, 2, 3, 4, 100.0])
> cands = np.linspace(0, 100, 10001)
> best_mse = cands[np.argmin([np.mean((y - c)**2) for c in cands])]
> best_mae = cands[np.argmin([np.mean(np.abs(y - c)) for c in cands])]
> pinball = lambda u, t: np.maximum(t * u, (t - 1) * u)
> best_q70 = cands[np.argmin([np.mean(pinball(y - c, 0.7)) for c in cands])]
> print("best const MSE:", best_mse, "mean:", y.mean(), "| MAE:", best_mae, "median:", np.median(y),
>       "| pinball 0.7:", best_q70)       # 4.0: 70% quantile
>
> def bce(y, p, eps=1e-7):
>     p = np.clip(p, eps, 1 - eps)
>     return -(y * np.log(p) + (1 - y) * np.log(1 - p))
> print("BCE y=1:", bce(1, np.array([0.99, 0.5, 0.01])).round(3))     # [0.01 0.693 4.605]
>
> ms = np.array([-1.0, 0.0, 0.5, 1.0, 2.0])                            # margins y*s
> print("hinge:", np.maximum(0, 1 - ms))                                # [2. 1. 0.5 0. 0.]
> print("logistic:", np.log1p(np.exp(-ms)).round(3))
> ```

> [!REMEMBER]
> - MSE → mean (outlier-sensitive), MAE → median (robust), pinball → quantile, Huber = clipped-gradient compromise.
> - Classification losses are functions of the margin \( y \cdot s \); log loss gives probabilities, hinge only a margin.
> - The loss encodes a noise assumption; mismatch shows up as outlier chasing or miscalibration.

### Check yourself
- Which constant prediction minimises MSE, and which minimises MAE? :: The mean minimises MSE; the median minimises MAE.
- Compute the Huber loss (δ = 1) for an error of 3. :: \( 1 \cdot (3 - 0.5) = 2.5 \).
- What is the hinge loss for y = +1 and score s = 0.3? :: \( \max(0, 1 - 0.3) = 0.7 \).
- Why is MAE more robust to outliers than MSE? :: Its gradient has constant size, so one huge error does not dominate the total.
- How would you train a model to predict the 90th percentile of delivery time? :: Use the pinball (quantile) loss with \( \tau = 0.9 \).
- Which PyTorch loss should a binary classifier with raw logit outputs use? :: `BCEWithLogitsLoss` (stable sigmoid plus BCE).

### Flashcards
- MSE :: \( \text{mean}((\hat{y} - y)^2) \); smooth, outlier-sensitive; optimal constant is the mean.
- MAE :: \( \text{mean}(\lvert \hat{y} - y \rvert) \); robust; optimal constant is the median.
- Huber loss :: Quadratic within δ, linear beyond; gradient is the error clipped to ±δ.
- Binary cross-entropy :: \( -[y \log p + (1-y) \log(1-p)] \); margin form \( \log(1 + e^{-m}) \).
- Hinge loss :: \( \max(0, 1 - y \cdot s) \), labels ±1; zero once the margin is at least 1; used by SVMs.
- Pinball (quantile) loss :: \( \max(\tau u, (\tau-1)u) \) with \( u = y - \hat{y} \); learns the τ-quantile.
- Proper scoring rule :: A loss minimised in expectation by the true probability (log loss, Brier score).
- Focal loss :: Cross-entropy times \( (1 - p_t)^\gamma \); down-weights easy examples for heavy imbalance.
- Multi-label classification loss :: Independent BCE per label.

# Generalisation: overfitting, underfitting, bias and variance
<!-- mins: 17 | tags: generalization, overfitting, bias-variance, validation -->

> [!TLDR]
> The goal is low error on **new** data, not on the training set. Too simple a model underfits (high bias); too flexible a model memorises noise (high variance). For squared error, expected test error splits exactly into bias² + variance + irreducible noise, and every regularisation and model-selection technique is a way to trade the first two.

## Why this exists

The goal of ML is not to do well on the training data; a lookup table could do that. The goal is to do well on **new data** from the same source. That ability is called generalisation, and it is the central problem of the entire field. Every technique in the next few lessons (regularisation, cross-validation, ensembles) exists to improve or measure it.

## Train, validation, test

Split your data into three parts with distinct jobs:

```diagram
{"type":"timeline","title":"A typical three-way split","lanes":["dataset"],"unit":"% of rows","width":440,"max":100,"tick":10,"spans":[
 {"lane":"dataset","start":0,"end":70,"label":"train: fit parameters"},
 {"lane":"dataset","start":70,"end":85,"label":"validation","hl":true},
 {"lane":"dataset","start":85,"end":100,"label":"test","kind":"comm"}],
 "caption":"Train fits parameters; validation chooses hyperparameters, early stopping and models; test is a final, one-time unbiased estimate."}
```

> [!ANALOGY]
> The training set is the textbook exercises, the validation set is the practice exams you use to adjust how you study, the test set is the real exam. If you peek at the real exam while studying, your score stops meaning anything.

The test set should be used **once**, at the end. Every time you make a decision based on a dataset, it stops being an unbiased estimate.

## Underfitting and overfitting

**Underfitting**: the model is too simple to capture the pattern. High error on training *and* validation data.

**Overfitting**: the model is so flexible that it memorises the training data, including its noise. Very low training error, much higher validation error.

```diagram
{"type":"plot","title":"Fitting 10 noisy points from sin(2πx)","x":[0,1],"y":[-2,2],"xlabel":"x","ylabel":"y",
 "series":[{"label":"training points","points":[[0.05,0.31],[0.15,0.88],[0.25,0.93],[0.35,0.59],[0.45,0.2],[0.55,-0.56],[0.65,-0.79],[0.75,-0.66],[0.85,-0.93],[0.95,-0.46]]},{"label":"true curve","fn":"sin(2*PI*x)","style":"dashed"}],
 "steps":[
  {"series":[{"label":"training points","points":[[0.05,0.31],[0.15,0.88],[0.25,0.93],[0.35,0.59],[0.45,0.2],[0.55,-0.56],[0.65,-0.79],[0.75,-0.66],[0.85,-0.93],[0.95,-0.46]]},{"label":"true curve","fn":"sin(2*PI*x)","style":"dashed"},{"label":"degree 1","fn":"0.934333333-1.96666667*x"}],"note":"Degree 1 underfits: train MSE 0.136, error vs the true curve 0.20. It cannot bend."},
  {"series":[{"label":"training points","points":[[0.05,0.31],[0.15,0.88],[0.25,0.93],[0.35,0.59],[0.45,0.2],[0.55,-0.56],[0.65,-0.79],[0.75,-0.66],[0.85,-0.93],[0.95,-0.46]]},{"label":"true curve","fn":"sin(2*PI*x)","style":"dashed"},{"label":"degree 3","fn":"-0.0275861014+9.52914239*x-29.0061189*x^2+19.531857*x^3"}],"note":"Degree 3 is about right: train MSE 0.018, error vs the true curve 0.012."},
  {"series":[{"label":"training points","points":[[0.05,0.31],[0.15,0.88],[0.25,0.93],[0.35,0.59],[0.45,0.2],[0.55,-0.56],[0.65,-0.79],[0.75,-0.66],[0.85,-0.93],[0.95,-0.46]]},{"label":"true curve","fn":"sin(2*PI*x)","style":"dashed"},{"label":"degree 9","fn":"8.8513916-353.875025*x+5188.05495*x^2-37297.4297*x^3+152696.458*x^4-379676.071*x^5+582875*x^6-539031.085*x^7+275000*x^8-59413.5802*x^9"}],"note":"Degree 9 passes through every point (train MSE 0) but swings wildly between and beyond them: error vs the true curve 1.2."}]}
```

## Learning curves and the U-shape

As model complexity grows, training error keeps falling, while validation error falls then rises:

```diagram
{"type":"plot","title":"Error vs model complexity","x":[0,10],"y":[0,2.6],"xlabel":"model complexity (degree, depth, 1/λ ...)","ylabel":"error",
 "series":[{"label":"training error","fn":"2.2*exp(-0.35*x)+0.1"},{"label":"validation error","fn":"2.2*exp(-0.35*x)+0.35+0.012*x^2"}],
 "marks":[{"x":5.2,"label":"sweet spot"},{"at":[1,1.9],"label":"underfit"},{"at":[8.6,1.35],"label":"overfit"}],
 "caption":"The gap between the curves is the generalisation gap; it widens as capacity grows."}
```

The diagnosis table:

| train error | validation error | diagnosis |
|---|---|---|
| high | high | underfitting (high bias) |
| low | much higher | overfitting (high variance) |
| low | low, close | good |

A second, equally useful view fixes the model and varies the **amount of training data**:

```diagram
{"type":"plot","title":"Learning curves for a high-variance model","x":[10,1000],"y":[0,1],"xlabel":"training set size n","ylabel":"error",
 "series":[{"label":"training error","fn":"0.3-0.25*exp(-x/250)"},{"label":"validation error","fn":"0.32+0.6*exp(-x/300)"}],
 "marks":[{"y":0.3,"label":"floor (bias + noise)"}],
 "caption":"A large gap that is still shrinking means more data will help. If both curves are high and flat (high bias), more data will not."}
```

## Bias and variance

Imagine training the same model type on many different random training sets drawn from the same source.

- **Bias**: the error of the *average* model relative to the truth. Systematic error from wrong assumptions (a straight line for a curved relationship).
- **Variance**: how much the learned model changes from one training set to another. Sensitivity to the particular sample, including its noise.

```diagram
{"type":"matrix","title":"The dartboard picture","rows":["low variance","high variance"],"cols":["low bias","high bias"],
 "values":[["tight, on target","tight, off target"],["scattered, centred","scattered, off target"]],"hl":[[0,0]],
 "caption":"Each 'throw' is a model trained on a different sample; bias is how far the average throw is from the bullseye, variance is the spread."}
```

> [!MATH] The bias–variance decomposition
> Let \( y = f(x) + \varepsilon \) with \( \mathbb{E}[\varepsilon] = 0 \), \( \operatorname{Var}(\varepsilon) = \sigma^2 \). Train on a random dataset \( D \) to get \( \hat{f}_D \), and write \( \bar{f}(x) = \mathbb{E}_D[\hat{f}_D(x)] \) for the average model. At a fixed test point \( x \):
> $$ \mathbb{E}_{D,\varepsilon}\big[(y - \hat{f}_D(x))^2\big] = \mathbb{E}\big[(f - \bar{f} + \bar{f} - \hat{f}_D + \varepsilon)^2\big] $$
> Expand the square. Cross terms vanish: \( \varepsilon \) is independent of \( D \) with mean 0, and \( \mathbb{E}_D[\bar{f} - \hat{f}_D] = 0 \) by definition of \( \bar{f} \). What remains:
> $$ \underbrace{(f(x) - \bar{f}(x))^2}_{\text{bias}^2} + \underbrace{\mathbb{E}_D\big[(\hat{f}_D(x) - \bar{f}(x))^2\big]}_{\text{variance}} + \underbrace{\sigma^2}_{\text{noise}} $$
> Average over \( x \) for the total test error.

The noise term comes from randomness in the labels themselves; no model can remove it. It is the **Bayes error** floor.

```diagram
{"type":"plot","title":"Decomposition vs complexity","x":[0,10],"y":[0,2.2],"xlabel":"model complexity","ylabel":"expected test error",
 "series":[{"label":"bias²","fn":"1.6*exp(-0.45*x)"},{"label":"variance","fn":"0.015*x^2"},{"label":"noise σ²","fn":"0.25+0*x","style":"dashed"},{"label":"total","fn":"1.6*exp(-0.45*x)+0.015*x^2+0.25"}],
 "caption":"Bias falls and variance rises with complexity; the total is minimised where their slopes cancel."}
```

**The trade-off**: simple models have high bias and low variance; flexible models have low bias and high variance. Model selection is choosing the complexity that minimises the sum.

> [!EXAMPLE] k-nearest neighbours makes it concrete
> For kNN regression at a point, averaging \( k \) noisy neighbours gives variance \( \sigma^2 / k \). Large \( k \) cuts variance but averages over farther, less similar points: bias grows. \( k = 1 \) has zero training error and the highest variance.

## What to do in each case

| Problem | Remedies |
|---|---|
| High bias (underfit) | More flexible model, more or better features, less regularisation, train longer |
| High variance (overfit) | More training data, regularisation, simpler model, early stopping, ensembling (bagging), data augmentation, dropout |

> [!KEY]
> More data helps variance, not bias: a straight line stays a straight line no matter how many points you give it. Diagnose first (train vs validation error), then pick the remedy for that side.

## A modern footnote: double descent

Very large models can fit the training data perfectly, yet still generalise well; test error can come down again past the "interpolation threshold" where the number of parameters roughly equals the number of training points.

```diagram
{"type":"plot","title":"Double descent (schematic)","x":[0,3],"y":[0,1.6],"xlabel":"parameters / training points","ylabel":"test error",
 "series":[{"label":"test error","fn":"0.25+0.6*exp(-4*x)+0.15/(abs(x-1)+0.12)"}],
 "marks":[{"x":1,"label":"interpolation threshold"}],
 "caption":"Classical U-shape on the left; a peak where the model can just barely fit every point; a second descent in the over-parameterised regime."}
```

This does not break the bias-variance intuition for classical models, but it explains why huge models are not automatically overfit. Regularisation and data still matter: with good regularisation the peak largely disappears.

## Pitfalls

> [!PITFALL]
> - Reporting training accuracy as model quality.
> - Using the test set repeatedly while tuning (it becomes a validation set and the final number is optimistic).
> - Random splits on time-ordered data: the model "sees the future". Split by time.
> - Validation set too small: noisy comparisons between models. With 200 validation examples, accuracy has a standard error of about \( \sqrt{0.8 \cdot 0.2 / 200} \approx 2.8\% \), so a 1-point difference is noise.

> [!INTERVIEW]
> "Explain the bias-variance trade-off" is among the most frequently asked ML questions. Give the definitions, the decomposition, the diagnostic table, and remedies for each side. Common follow-ups: "Does adding more data help with high bias?" (No.) "Is a random forest high bias or high variance?" (Deep trees are low bias, high variance; averaging cuts variance.) "Why do huge neural nets not overfit?" (implicit regularisation, double descent).

> [!DEEP] What experts add: interpolation, double descent, and holdout reuse
> **Double descent in detail.** Belkin et al. (2019) showed the second descent in random-feature models and neural nets; Nakkiran et al. (2019, "Deep double descent") found it in model size, in training epochs, and even in data size (more data can briefly *hurt* near the threshold). The mechanism for linear models: at \( p \approx n \) there is exactly one interpolating solution and it is forced through the noise, with huge norm (the smallest singular value of \( X \) is near zero, so \( \hat{w} = X^{+}y \) explodes). For \( p > n \) there are infinitely many interpolators and gradient descent from zero picks the **minimum-norm** one, which is smooth. Variance falls again. Optimal ridge regularisation removes the peak.
>
> **Benign overfitting.** Bartlett et al. (2020) characterised when interpolating noisy data is harmless in linear regression: the noise must be absorbed by many low-variance directions that do not affect predictions much. It is why "zero training loss" is not, on its own, a red flag for large models.
>
> **Bias–variance for classification.** With 0-1 loss there is no clean additive decomposition; variance can even *help* when the average model is on the wrong side (Friedman 1997, Domingos 2000). The squared-error story is the reliable intuition; treat the rest as analogy.
>
> **Reusing a holdout set.** Every time you check the test set and react, you leak information; with enough adaptive queries you can overfit any holdout (Dwork et al., 2015, "The reusable holdout"; Recht et al., 2019, found ImageNet models lose 11–14% accuracy on a fresh test set, though model *rankings* were stable). Practical defences: keep a truly untouched final test set, limit how often you look, report confidence intervals, and prefer large validation sets.
>
> **Estimating variance directly.** Train the same pipeline on bootstrap resamples and look at the spread of predictions at fixed points. Bagging is exactly "average those resampled models", which is why it cuts variance and leaves bias untouched.

> [!TRY] Watch the U-shape appear
> ```python
> import numpy as np
> from sklearn.preprocessing import PolynomialFeatures
> from sklearn.linear_model import LinearRegression
> from sklearn.pipeline import make_pipeline
> from sklearn.model_selection import train_test_split
> from sklearn.metrics import mean_squared_error
>
> rng = np.random.default_rng(1)
> X = rng.uniform(0, 1, size=(20, 1))
> y = np.sin(2 * np.pi * X[:, 0]) + rng.normal(0, 0.2, 20)       # true curve + noise
> X_tr, X_va, y_tr, y_va = train_test_split(X, y, test_size=0.5, random_state=0)  # only 10 training points
>
> for degree in [1, 3, 9, 15]:
>     model = make_pipeline(PolynomialFeatures(degree), LinearRegression())
>     model.fit(X_tr, y_tr)
>     tr = mean_squared_error(y_tr, model.predict(X_tr))
>     va = mean_squared_error(y_va, model.predict(X_va))
>     print(f"degree {degree:2d}: train MSE {tr:.3f}   val MSE {va:.3f}")
> # expect: degree 1 underfits (both high), 3 is good, 9 and 15 have tiny train MSE but exploding val MSE
> ```
> Then estimate bias² and variance directly: refit degree 1 and degree 15 on 200 fresh samples each and compute the mean and spread of their predictions at x = 0.5.

> [!REMEMBER]
> - Expected squared error = bias² + variance + noise; complexity trades bias for variance.
> - Diagnose with train vs validation error (and learning curves); more data fixes variance, not bias.
> - The test set is for one final measurement; any decision made on it makes it optimistic.

### Check yourself
- What are the roles of the validation and test sets? :: Validation guides choices (hyperparameters, model selection, early stopping); test gives a one-time unbiased final estimate.
- Training error 2%, validation error 25%: what is the diagnosis? :: Overfitting (high variance).
- Training and validation error both 30% on an easy task: diagnosis? :: Underfitting (high bias).
- Write the bias-variance decomposition. :: Expected squared error = bias² + variance + irreducible noise.
- In the derivation, why do the cross terms vanish? :: The noise has mean zero and is independent of the training set, and the model's deviation from its own average has mean zero.
- Name three remedies for high variance. :: More data, regularisation, simpler model (also early stopping, bagging, augmentation, dropout).

### Flashcards
- Generalisation :: Performance on unseen data from the same distribution; the real goal of ML.
- Overfitting :: Model fits training noise: low training error, much higher validation error.
- Underfitting :: Model too simple: high training and validation error.
- Bias :: Systematic error from wrong assumptions; \( f(x) - \mathbb{E}_D[\hat{f}_D(x)] \).
- Variance :: Sensitivity of the learned model to the particular training sample; \( \mathbb{E}_D[(\hat{f}_D - \bar{f})^2] \).
- Bias-variance decomposition :: \( \mathbb{E}[\text{error}] = \text{bias}^2 + \text{variance} + \sigma^2 \).
- Does more data fix high bias? :: No; it reduces variance. Fix bias with a more flexible model or better features.
- Double descent :: Test error peaks near the interpolation threshold and falls again in the over-parameterised regime.
- Test set rule :: Use it once at the end; any decision made with it makes it optimistic.

# Regularisation and feature scaling
<!-- mins: 16 | tags: regularization, ridge, lasso, early-stopping, scaling -->

> [!TLDR]
> Regularisation adds a price for complexity: minimise data loss + \( \lambda \cdot \) penalty. L2 (ridge, weight decay) shrinks all weights smoothly; L1 (lasso) sets many to exactly zero. Feature scaling puts features on comparable units so gradient descent, distances and penalties treat them fairly. Fit both the scaler and \( \lambda \) using training/validation data only.

## Why this exists

A flexible model overfits by using extreme parameter values to chase noise: huge positive and negative weights that cancel on the training points but explode in between (look at the degree-9 polynomial in the previous lesson: its coefficients are in the hundreds of thousands). Regularisation discourages this by adding a cost for complexity. Separately, features measured in different units (rupees vs years) distort both gradient descent and distance-based models; feature scaling fixes that. Both are routine, and both are frequent interview topics.

## The idea of regularisation

Change the objective from "fit the data" to "fit the data, but keep the model simple":

$$
J(w) = \underbrace{L_{\text{data}}(w)}_{\text{fit}} + \lambda \cdot \underbrace{\Omega(w)}_{\text{penalty}}
$$

\( \lambda \) (lambda) is the regularisation strength, a hyperparameter. \( \lambda = 0 \): no regularisation. Large \( \lambda \): weights forced towards zero, the model becomes simpler (more bias, less variance). You pick \( \lambda \) on validation data.

> [!ANALOGY]
> A budget. The model may use large weights only if they buy a big enough reduction in error. \( \lambda \) is the price per unit of weight.

## L2 regularisation (ridge, weight decay)

$$
\Omega(w) = \lVert w \rVert_2^2 = \sum_j w_j^2
$$

Shrinks all weights smoothly towards zero, rarely exactly to zero. Large weights are penalised much more than small ones, so the model spreads importance across correlated features instead of putting huge opposite weights on them.

Effect on gradient descent: the gradient gains a term \( 2\lambda w \), so each step is \( w \leftarrow (1 - 2\eta\lambda)\,w - \eta \nabla L_{\text{data}} \): the weights are multiplied by slightly less than 1 before the usual update. That is why in deep learning it is called **weight decay** (AdamW's `weight_decay` argument).

> [!MATH] Ridge has a closed form that is always solvable
> For linear regression with squared loss \( \lVert Xw - y \rVert^2 + \lambda \lVert w \rVert^2 \), setting the gradient to zero:
> $$ 2X^\top(Xw - y) + 2\lambda w = 0 \;\Rightarrow\; w_{\text{ridge}} = (X^\top X + \lambda I)^{-1} X^\top y $$
> Adding \( \lambda I \) lifts every eigenvalue of \( X^\top X \) by \( \lambda \), so the matrix is invertible even when features are collinear or \( d > n \). This is where the name "ridge" comes from: a ridge added to the diagonal.

Bayesian reading: equivalent to a Gaussian prior on the weights centred at zero (see "Probabilistic view: linear and logistic regression as maximum likelihood").

## L1 regularisation (lasso)

$$
\Omega(w) = \lVert w \rVert_1 = \sum_j \lvert w_j \rvert
$$

Pushes many weights to **exactly zero**, producing sparse models: built-in feature selection.

Why exactly zero? The L1 gradient is a constant \( \pm\lambda \) no matter how small the weight is, so it keeps pushing small weights all the way to zero. The L2 gradient \( 2\lambda w \) shrinks as \( w \) shrinks, so it never quite reaches zero.

> [!MATH] Soft-thresholding: lasso in one dimension
> With one standardised feature (or orthonormal features), the problem separates per weight: minimise \( \tfrac{1}{2}(w - z)^2 + \lambda \lvert w \rvert \), where \( z \) is the ordinary least-squares weight. For \( w > 0 \) the derivative \( w - z + \lambda = 0 \) gives \( w = z - \lambda \), valid only if \( z > \lambda \); symmetric for \( w < 0 \); otherwise the minimum is at the kink \( w = 0 \):
> $$ w_{\text{lasso}} = \operatorname{sign}(z)\,\max(\lvert z \rvert - \lambda, 0), \qquad w_{\text{ridge}} = \frac{z}{1 + \lambda} $$
> (ridge here with penalty \( \tfrac{\lambda}{2}w^2 \)). Lasso subtracts a constant and clips at zero; ridge divides by a constant and never reaches zero.

```diagram
{"type":"plot","title":"How each penalty transforms the OLS weight (λ = 1)","x":[-3,3],"y":[-3,3],"xlabel":"OLS weight z","ylabel":"regularised weight",
 "series":[{"label":"no penalty: w = z","fn":"x","style":"dashed"},{"label":"ridge: z / (1 + λ)","fn":"x/2"},{"label":"lasso: soft-threshold","fn":"sign(x)*max(abs(x)-1,0)"}],
 "caption":"Lasso maps every |z| ≤ λ to exactly zero (the flat segment) and shifts the rest; ridge scales everything by the same factor."}
```

**Geometric picture.** Penalised regression is equivalent to minimising the data loss subject to \( \Omega(w) \le t \). The L1 region is a diamond with corners on the axes; the elliptical error contours usually first touch it at a corner, where some coordinates are zero. The L2 region is a disc, with no corners.

```diagram
{"type":"plot","title":"Constraint regions meet the loss contours","x":[-3.2,3.3],"y":[-1.4,1.6],"height":270,"xlabel":"w1","ylabel":"w2",
 "series":[
  {"label":"L1 ball |w1| + |w2| ≤ 1","fn":"abs(x)<=1 ? 1-abs(x) : NaN"},
  {"label":"L2 ball w1² + w2² ≤ 1","fn":"sqrt(1-x^2)"},
  {"label":"loss contour touching L1","fn":"0.3+0.731*sqrt(1-((x-2)/1.097)^2)","style":"dashed"},
  {"label":"loss contour touching L2","fn":"0.3+0.687*sqrt(1-((x-2)/1.031)^2)","style":"dashed"},
  {"label":"OLS solution","points":[[2,0.3]]},
  {"fn":"abs(x)<=1 ? abs(x)-1 : NaN"},
  {"fn":"-sqrt(1-x^2)"},
  {"fn":"0.3-0.731*sqrt(1-((x-2)/1.097)^2)","style":"dashed"},
  {"fn":"0.3-0.687*sqrt(1-((x-2)/1.031)^2)","style":"dashed"}],
 "marks":[{"at":[1,0],"label":"lasso: w2 = 0"},{"at":[0.979,0.205],"label":"ridge: (0.98, 0.20)"}],
 "caption":"Growing the loss contours outward from the OLS point, the first contact with the diamond is a corner (a sparse solution); with the disc it is a generic point."}
```

**Elastic net** mixes both: \( \lambda_1 \lVert w \rVert_1 + \lambda_2 \lVert w \rVert_2^2 \). Useful with many correlated features: lasso alone tends to pick one of a correlated group arbitrarily; the L2 part makes it share.

Note: the bias (intercept) term is usually not regularised; penalising it would pull predictions towards 0 for no reason.

## Watching weights shrink: the regularisation path

```diagram
{"type":"plot","title":"Lasso path on the diabetes dataset (standardised)","x":[-1,1.5],"y":[-28,34],"xlabel":"log10 λ (stronger regularisation →)","ylabel":"coefficient",
 "series":[
  {"label":"bmi","kind":"line","points":[[1.5,10.2],[1.25,19.2],[1,22.6],[0.75,24.1],[0.5,24.4],[0.25,24.7],[0,24.8],[-0.25,25],[-0.5,25],[-0.75,25],[-1,24.9]]},
  {"label":"s5","kind":"line","points":[[1.5,7.4],[1.25,16.4],[1,19.6],[0.75,21.1],[0.5,21.7],[0.25,23.4],[0,24.4],[-0.25,24.9],[-0.5,25.1],[-0.75,28.5],[-1,31.6]]},
  {"label":"bp","kind":"line","points":[[1.5,0],[1.25,2.2],[1,6.8],[0.75,9.7],[0.5,12.1],[0.25,13.4],[0,14.1],[-0.25,14.6],[-0.5,14.9],[-0.75,15.1],[-1,15.2]]},
  {"label":"s3","kind":"line","points":[[1.5,0],[1.25,0],[1,-3.1],[0.75,-6.2],[0.5,-9.4],[0.25,-10.2],[0,-10.6],[-0.25,-8.8],[-0.5,-7.5],[-0.75,-3.5],[-1,0]]},
  {"label":"s1","kind":"line","points":[[1.5,0],[1.25,0],[1,0],[0.75,0],[0.5,-0.3],[0.25,-3.2],[0,-4.8],[-0.25,-7.4],[-0.5,-8.9],[-0.75,-18.1],[-1,-26.4]]}],
 "marks":[{"y":0}],
 "caption":"Read right to left: as λ falls, features enter one at a time (bmi and s5 first). Correlated s1 and s3 swap roles at small λ, a sign of instability."}
```

## Early stopping

For iteratively trained models (neural networks, gradient boosting), stop training when validation error stops improving and keep the best checkpoint. Fewer steps means weights move less far from their small initial values: an implicit regulariser, and it saves compute. Typical rule: stop after `patience` epochs (e.g. 5) without improvement.

## Other regularisers (preview)

- **Dropout**: randomly zero activations during training so the network cannot rely on any single unit.
- **Data augmentation**: create label-preserving variants (flipped, cropped images) to effectively enlarge the dataset.
- **Limiting complexity**: tree depth, minimum samples per leaf, number of features.
- **Ensembling**: averaging models reduces variance.

## Feature scaling

Two common transforms, applied per feature (column):

$$
\text{standardisation: } x' = \frac{x - \mu}{\sigma} \qquad \text{min-max: } x' = \frac{x - \min}{\max - \min}
$$

Standardisation gives mean 0 and standard deviation 1; min-max gives range \( [0, 1] \). Here \( \mu \) and \( \sigma \) are the training-set mean and standard deviation of that column.

> [!EXAMPLE]
> Ages \( [20, 30, 40] \): mean 30, std (population) 8.165. Standardised: \( [-1.22, 0, 1.22] \). Min-max: \( [0, 0.5, 1] \).

Standardisation is the default. Min-max is common for bounded inputs like pixel intensities (divide by 255). For data with outliers, a robust scaler (median and interquartile range) is better.

## Why scaling matters for gradient descent

Suppose one feature is area in square feet (around 1000) and another is number of rooms (around 3). The loss surface is then an extremely elongated valley: the gradient for the area weight is huge, for the rooms weight tiny. A learning rate small enough to be stable for the steep direction makes the flat direction learn glacially, and gradient descent zig-zags. After standardisation, the valley is roughly round and the gradient points at the minimum.

```diagram
{"type":"plot","title":"Gradient descent on an elongated vs round bowl","x":[-6,6],"y":[-1.5,1.5],"xlabel":"w1","ylabel":"w2",
 "series":[{"fn":"sqrt(4-x^2)/5","style":"dashed"},{"fn":"sqrt(16-x^2)/5","style":"dashed"},{"label":"GD path, η = 0.075","kind":"line","points":[[-4,0.8],[-3.7,-0.7],[-3.42,0.61],[-3.17,-0.54],[-2.93,0.47],[-2.71,-0.41],[-2.51,0.36],[-2.32,-0.31],[-2.14,0.27],[-1.98,-0.24],[-1.83,0.21],[-1.7,-0.18],[-1.57,0.16]]},{"fn":"-sqrt(4-x^2)/5","style":"dashed"},{"fn":"-sqrt(16-x^2)/5","style":"dashed"}],
 "steps":[
  {"note":"Unscaled: L = ½(w1² + 25 w2²), curvatures 1 and 25. η must stay below 2/25, so w2 zig-zags and w1 crawls: 12 steps barely halve w1."},
  {"x":[-5,5],"y":[-5,5],"series":[{"fn":"sqrt(4-x^2)","style":"dashed"},{"fn":"sqrt(16-x^2)","style":"dashed"},{"label":"GD path, η = 0.5","kind":"line","points":[[-4,4],[-2,2],[-1,1],[-0.5,0.5],[-0.25,0.25]]},{"fn":"-sqrt(4-x^2)","style":"dashed"},{"fn":"-sqrt(16-x^2)","style":"dashed"}],"note":"Rescale w2 by 5: L = ½(w1² + w2²). Both curvatures are 1, a large step is safe, and the path heads straight for the minimum."}]}
```

## Which models need scaling?

| Needs scaling | Does not need it |
|---|---|
| Gradient-descent models (linear/logistic regression, neural nets) | Decision trees |
| Regularised models (penalty compares weight sizes across features) | Random forests |
| Distance-based models (kNN, k-means, SVM with RBF kernel) | Gradient boosted trees |
| PCA (variance depends on units) | Naive Bayes (mostly) |

Trees split on thresholds of one feature at a time, so monotonic rescaling changes nothing.

## The leakage rule

> [!KEY]
> Fit the scaler (compute mean and std) on the **training set only**, then apply those same numbers to validation and test data. Computing statistics on the full dataset leaks information about the test set into training. scikit-learn `Pipeline` enforces this automatically.

## Pitfalls

> [!PITFALL]
> - Scaling before splitting (leakage).
> - Forgetting to apply the same scaler at inference time in production (training/serving skew).
> - Regularising unscaled features: the penalty unfairly targets features with small units (which need large weights).
> - Choosing \( \lambda \) on the test set.
> - Reading lasso's selected features as "the true causes": with correlated features the choice among them is close to arbitrary and changes between bootstrap samples.

> [!INTERVIEW]
> "L1 vs L2: what's the difference and why does L1 give sparse solutions?" is extremely common: answer with the constant-vs-proportional gradient, the soft-threshold formula, and the diamond picture. Also: "Which models need feature scaling and why?", "Where do you fit the scaler?" (training data only), and "Is weight decay the same as L2 regularisation?" (for SGD yes; for Adam no, hence AdamW).

> [!DEEP] Ridge through the SVD, lasso's quirks, and decoupled weight decay
> **Ridge as spectral filtering.** Write \( X = U D V^\top \) (SVD, singular values \( d_j \)). Then ridge predictions are \( \hat{y} = \sum_j u_j \frac{d_j^2}{d_j^2 + \lambda} u_j^\top y \). Each principal direction of the data is shrunk by \( d_j^2/(d_j^2 + \lambda) \): high-variance directions are almost untouched, low-variance directions (where noise dominates and OLS is unstable) are crushed. The **effective degrees of freedom** \( \sum_j d_j^2/(d_j^2 + \lambda) \) slides from \( d \) (at \( \lambda = 0 \)) to 0. This is ESL's view (Hastie, Tibshirani, Friedman, ch. 3).
>
> **Early stopping ≈ ridge.** For least squares, gradient descent from zero after \( t \) steps shrinks direction \( j \) by \( 1 - (1 - \eta d_j^2)^t \): the same "keep big directions, suppress small ones" filter, with \( 1/(\eta t) \) playing the role of \( \lambda \). Training time is a regulariser.
>
> **Lasso's quirks.** Lasso selects at most \( n \) features when \( d > n \); among a group of highly correlated features it tends to pick one and drop the rest, and which one is unstable. Elastic net (Zou and Hastie, 2005) fixes both. Lasso also over-shrinks the large weights it keeps (bias); remedies are refitting OLS on the selected features ("relaxed lasso") or non-convex penalties (SCAD, MCP). Lasso's selection is consistent only under the strict "irrepresentable condition" on feature correlations.
>
> **Weight decay vs L2 with adaptive optimisers.** With plain SGD, adding \( \lambda\lVert w \rVert^2 \) to the loss and decaying weights are identical. With Adam, the L2 gradient gets divided by the running RMS of gradients, so weights with large gradients are barely regularised. Loshchilov and Hutter (2019) "decoupled" the decay from the adaptive step: AdamW, now the default for transformers.
>
> **Scale matters to penalties.** Penalties are not invariant to units: multiplying a feature by 1000 lets its weight shrink 1000x for free. Always standardise before L1/L2, or you are regularising by accident of units. Tree models, by contrast, are invariant to any monotone transform of a feature.

> [!TRY] Sparsity and scaling in practice
> ```python
> import numpy as np
> from sklearn.linear_model import Ridge, Lasso, LinearRegression
> from sklearn.preprocessing import StandardScaler
>
> rng = np.random.default_rng(0)
> n, d = 60, 10
> X = rng.normal(size=(n, d))                                         # (60, 10)
> y = 3 * X[:, 0] - 2 * X[:, 1] + 1.5 * X[:, 2] + rng.normal(0, 1, n)  # only 3 useful features
>
> for name, m in [("OLS  ", LinearRegression()), ("Ridge", Ridge(alpha=10)), ("Lasso", Lasso(alpha=0.2))]:
>     m.fit(X, y)
>     print(name, m.coef_.round(2))        # Lasso sets most useless weights to exactly 0
>
> ages_income = np.array([[25, 300000.0], [35, 900000.0], [45, 600000.0]])
> scaler = StandardScaler().fit(ages_income)         # learn mean and std per column
> print(scaler.mean_, scaler.scale_.round(1))
> print(scaler.transform(ages_income).round(2))      # each column now mean 0, std 1
>
> Xb = X.copy(); Xb[:, 0] *= 1000                    # same information, different units
> print("lasso on rescaled col 0:", Lasso(alpha=0.2).fit(Xb, y).coef_[:3].round(4))  # penalty now nearly free for w0
> ```

> [!REMEMBER]
> - Objective = data loss + \( \lambda \cdot \) penalty; larger \( \lambda \) = more bias, less variance; choose \( \lambda \) on validation data.
> - L2 shrinks proportionally (ridge, weight decay, \( (X^\top X + \lambda I)^{-1}X^\top y \)); L1 soft-thresholds to exact zeros.
> - Standardise features (fit on train only) for gradient descent, distances and penalties; trees do not care.

### Check yourself
- What does increasing λ do to bias and variance? :: Increases bias and decreases variance; weights shrink towards zero.
- Why does L1 produce exact zeros but L2 does not? :: L1's gradient is a constant push regardless of weight size (soft-thresholding); L2's push shrinks proportionally to the weight.
- With orthonormal features, OLS weight z = 0.6 and λ = 1, what are the lasso and ridge (penalty λw²/2) weights? :: Lasso: 0 (since |z| ≤ λ); ridge: 0.6 / 2 = 0.3.
- Standardise [2, 4, 6] using population std. :: Mean 4, std 1.633, giving [−1.22, 0, 1.22].
- Why do decision trees not need feature scaling? :: They split on per-feature thresholds, which monotonic rescaling does not change.
- Why is L2 called weight decay in deep learning? :: Its gradient term shrinks each weight by a constant factor every step.

### Flashcards
- Regularised objective :: \( L_{\text{data}}(w) + \lambda\,\Omega(w) \).
- L2 / ridge :: Penalty \( \sum w^2 \); shrinks weights smoothly; weight decay; Gaussian prior; \( (X^\top X + \lambda I)^{-1}X^\top y \).
- L1 / lasso :: Penalty \( \sum \lvert w \rvert \); soft-thresholding drives many weights to exactly zero (feature selection).
- Soft-thresholding :: \( \operatorname{sign}(z)\max(\lvert z \rvert - \lambda, 0) \).
- Elastic net :: Combination of L1 and L2 penalties; handles correlated features better than lasso.
- Early stopping :: Stop when validation error stops improving; keep the best checkpoint; acts like L2.
- Standardisation :: \( (x - \mu)/\sigma \) per feature, fitted on training data only.
- Models needing scaling :: Gradient-based, regularised, distance-based models and PCA; trees do not.
- AdamW :: Adam with weight decay decoupled from the adaptive gradient step.

# Cross-validation and data leakage
<!-- mins: 16 | tags: cross-validation, leakage, evaluation, pipeline -->

> [!TLDR]
> Cross-validation rotates which slice of data is held out, so every example is validated once and you get a mean **and** a spread instead of one lucky number. Data leakage is any path by which information unavailable at prediction time reaches training; it produces brilliant offline scores that collapse in production. Split first (by time or group when needed), then do every fitted step inside a Pipeline.

## Why this exists

A single train/validation split gives one noisy number: a lucky split can make a mediocre model look great. Cross-validation uses the data more efficiently and tells you how much the score varies. Data leakage is the opposite problem: subtle mistakes that let information about the answers sneak into training, producing excellent offline results that collapse in production. Leakage is the most common reason ML projects fail silently.

## k-fold cross-validation

Split the data into \( k \) equal folds. Train \( k \) times, each time holding out a different fold for validation and training on the other \( k - 1 \). Average the \( k \) scores.

```diagram
{"type":"matrix","title":"5-fold cross-validation","rows":["run 1","run 2","run 3","run 4","run 5"],"cols":["fold 1","fold 2","fold 3","fold 4","fold 5"],
 "values":[["VAL","trn","trn","trn","trn"],["trn","VAL","trn","trn","trn"],["trn","trn","VAL","trn","trn"],["trn","trn","trn","VAL","trn"],["trn","trn","trn","trn","VAL"]],
 "hl":[[0,0],[1,1],[2,2],[3,3],[4,4]],
 "caption":"Every row is one model; every sample is validated exactly once. Report mean ± std of the 5 scores."}
```

$$
\text{CV}_k = \frac{1}{k} \sum_{j=1}^{k} \text{score}\big(\hat{f}^{(-j)}, \text{fold}_j\big)
$$

Here \( \hat{f}^{(-j)} \) is the model trained on all folds except fold \( j \). Typical \( k \): 5 or 10. Cost: \( k \) times the training.

When to use it: small to medium datasets, model selection and hyperparameter tuning. For huge datasets or deep learning, a single large validation split is usually enough (and CV is too expensive).

> [!KEY]
> CV evaluates a **procedure** (preprocessing + model + hyperparameters), not one fitted model. After choosing the procedure, refit it on all training data. CV replaces the validation set, not the test set: keep a final test set aside, or use nested CV.

> [!EXAMPLE] Reading CV output
> Model A: \( 0.812 \pm 0.021 \). Model B: \( 0.818 \pm 0.025 \) (mean ± std over 5 folds). The difference 0.006 is far smaller than the fold-to-fold spread. Treat them as tied and prefer the simpler or cheaper one, or use repeated CV with a paired comparison per fold.

## CV variants

- **Stratified k-fold**: each fold keeps the class proportions of the full dataset. Default for classification in scikit-learn; essential for imbalanced classes.
- **Group k-fold**: all samples from the same group (patient, user, document) go to the same fold. Prevents the model from recognising the individual rather than learning the pattern.
- **Time series split**: always train on the past, validate on the future (expanding window). Never shuffle time-ordered data.
- **Leave-one-out**: \( k = n \). Very expensive, high variance; rarely used except for tiny datasets or models with a shortcut formula.

```diagram
{"type":"timeline","title":"TimeSeriesSplit (expanding window, with a gap)","lanes":["run 1","run 2","run 3"],"unit":"months","width":420,"max":12,"tick":1,"spans":[
 {"lane":"run 1","start":0,"end":5,"label":"train"},{"lane":"run 1","start":5,"end":6,"kind":"idle"},{"lane":"run 1","start":6,"end":8,"label":"VAL","hl":true},
 {"lane":"run 2","start":0,"end":7,"label":"train"},{"lane":"run 2","start":7,"end":8,"kind":"idle"},{"lane":"run 2","start":8,"end":10,"label":"VAL","hl":true},
 {"lane":"run 3","start":0,"end":9,"label":"train"},{"lane":"run 3","start":9,"end":10,"kind":"idle"},{"lane":"run 3","start":10,"end":12,"label":"VAL","hl":true}],
 "caption":"Train only on the past; the grey gap (TimeSeriesSplit's gap parameter) stops features with look-back windows from straddling the boundary."}
```

## Data leakage: definition

Leakage happens when the training process has access to information that would not be available at prediction time in the real world. The model learns to exploit it, scores beautifully offline, and fails in production.

> [!ANALOGY]
> A student who finds the answer key the night before scores 100% on the mock exam and learns nothing. The mock score is real; it just measures the wrong thing.

## The common leakage mistakes

1. **Preprocessing before splitting.** Fitting a scaler, imputer, PCA, or feature selector on the full dataset, then splitting. Test-set statistics leak into training.
2. **Target leakage.** A feature that is a consequence of the label. Predicting loan default with a feature "number of collection calls"; predicting churn with "account closed date"; Titanic's "lifeboat number" predicting survival.
3. **Time travel.** Random splits on temporal data; features computed with future information (e.g. "average price over the whole month" used for predicting mid-month).
4. **Duplicates or near-duplicates** across train and test (same image resized, same customer twice).
5. **Group leakage.** Multiple samples from the same patient in both train and test.
6. **Tuning on the test set.** Repeatedly checking test scores while making decisions.
7. **Oversampling before splitting.** Copies of the same minority example end up in both train and validation.

```diagram
{"type":"timeline","title":"Target leakage is a timing problem","lanes":["loan issued","features","default (label)","collections"],"unit":"months after loan","width":380,"max":12,"tick":2,
 "spans":[{"lane":"loan issued","start":0,"end":0.4,"label":""},
 {"lane":"features","start":0,"end":1,"label":"income","kind":"work"},
 {"lane":"default (label)","start":7,"end":8,"label":"default","hl":true},
 {"lane":"collections","start":8,"end":12,"label":"calls: LEAK","kind":"bubble"}],
 "markers":[{"at":1,"label":"prediction time"}],
 "caption":"Any feature whose value is only known after the prediction time (right of the marker) cannot be used, however predictive it looks."}
```

> [!PITFALL] Too good to be true
> Results that are "too good to be true" (99.9% accuracy on a hard problem, a single feature with enormous importance) are usually leakage. Inspect the most important features first and ask, for each one: "would I know this value at the moment I need the prediction?"

## The fix: split first, fit inside a Pipeline

```diagram
{"type":"flow","title":"Leaky vs correct preprocessing","gap":[175,80],"nodes":[
 {"id":"a","label":"All data","kind":"store","col":0,"row":0},
 {"id":"b","label":"fit scaler / selector","sub":"sees test rows","col":1,"row":0},
 {"id":"c","label":"split → CV","sub":"optimistic score","col":2,"row":0},
 {"id":"d","label":"All data","kind":"store","col":0,"row":1.4},
 {"id":"e","label":"split / CV folds","col":1,"row":1.4},
 {"id":"f","label":"Pipeline.fit on train fold","sub":"scaler + model","col":2,"row":1.4,"hl":true},
 {"id":"g","label":"transform + score val fold","sub":"honest score","col":2,"row":2.4}],
 "edges":[{"from":"a","to":"b"},{"from":"b","to":"c","label":"leak","style":"dashed"},{"from":"d","to":"e"},{"from":"e","to":"f"},{"from":"f","to":"g","hl":true}],
 "groups":[{"label":"Wrong","nodes":["a","b","c"]},{"label":"Right","nodes":["d","e","f","g"]}],
 "caption":"Every step that learns from data (mean, vocabulary, selected features, target encodings) must be fitted on the training fold only."}
```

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

## Nested cross-validation

If you tune hyperparameters with CV and then report that same best CV score, the score is optimistic: you picked the maximum of many noisy estimates. Nested CV wraps the whole tuning procedure in an outer CV loop.

```diagram
{"type":"flow","title":"Nested CV","gap":[170,86],"nodes":[
 {"id":"o","label":"Outer fold i","sub":"train / test split","col":0,"row":0},
 {"id":"i","label":"Inner CV on outer-train","sub":"grid / random search","col":1,"row":0,"hl":true},
 {"id":"b","label":"Refit best config","sub":"on outer-train","col":2,"row":0},
 {"id":"s","label":"Score on outer-test","sub":"unbiased for the procedure","col":2,"row":1}],
 "edges":[{"from":"o","to":"i"},{"from":"i","to":"b","label":"best λ"},{"from":"b","to":"s"}],
 "caption":"The outer score estimates how well 'tune-then-train' works; the inner loop only chooses hyperparameters."}
```

> [!MATH] Why the best CV score is biased upward
> Suppose \( m \) configurations all have the same true score \( \mu \), and each CV estimate has independent noise with standard deviation \( s \). The maximum of \( m \) such estimates has expectation roughly
> $$ \mathbb{E}\big[\max_j \widehat{\text{score}}_j\big] \approx \mu + s\sqrt{2 \ln m} $$
> With \( s = 0.01 \) and \( m = 100 \) configurations, the winner looks about \( 0.01 \cdot \sqrt{9.2} \approx 0.03 \) better than it is: 3 accuracy points of pure selection luck. Nested CV or an untouched test set removes it.

## Pitfalls

> [!PITFALL]
> - Reporting the mean CV score without the std: a difference of 0.5% between models may be noise.
> - Using plain KFold with shuffling on time series.
> - Doing feature engineering in pandas on the full DataFrame (target encoding, global statistics) before CV.
> - Using `GroupKFold` for training but a random split for the final test set: the leak just moves.
> - Treating the mean ± std of k folds as a confidence interval: the folds share training data, so the std understates the true uncertainty.

> [!INTERVIEW]
> "What is data leakage? Give examples" is a favourite, and "how would you validate a model on time series data?" (time-based splits, with a gap). Strong candidates mention group leakage, preprocessing inside pipelines, and nested CV for honest estimates after tuning. "How do you detect train/test distribution shift?" Adversarial validation (below).

> [!DEEP] What CV really estimates, and expert tools
> **What is being estimated.** Bates, Hastie and Tibshirani (2021, "Cross-validation: what does it estimate and how well does it do it?") show that CV estimates the *average* error of the procedure over training sets of size \( n(k-1)/k \), not the error of the specific model you will deploy. Because folds share data, the naive standard error \( \text{std}/\sqrt{k} \) is too small; their nested-CV estimator gives intervals with correct coverage.
>
> **Bias vs variance of the estimate.** Small \( k \) trains on less data, so it is pessimistic (biased); LOOCV is nearly unbiased but its \( n \) models are almost identical, so its estimate can have high variance. \( k = 5 \) or \( 10 \) is the usual compromise (ISLR 5.1). Repeated k-fold with different shuffles averages away the split luck.
>
> **LOOCV for free.** For linear smoothers like OLS and ridge, \( \hat{y} = Hy \), the leave-one-out residual has a closed form: \( y_i - \hat{y}_{(-i)} = \frac{y_i - \hat{y}_i}{1 - h_{ii}} \) (PRESS). One fit gives all \( n \) LOO errors; `RidgeCV` uses this (generalised CV).
>
> **The one-standard-error rule.** Among configurations, pick the simplest one whose CV score is within one standard error of the best (ESL 7.10). It trades a statistically invisible loss for a more robust model.
>
> **Finance and other autocorrelated data.** Labels built over a future window (e.g. 5-day returns) overlap between neighbouring samples. Purged CV removes training samples whose label window overlaps the validation period, and an embargo drops a buffer after it (López de Prado, 2018).
>
> **Adversarial validation.** Label training rows 0 and test (or production) rows 1, train a classifier to tell them apart, and look at its AUC. Near 0.5: same distribution. High: shift, and the top features of that classifier tell you which columns drifted or leak an ID or timestamp.

> [!TRY] Leakage creates signal out of pure noise
> There is no real signal here, so honest accuracy should be about 50%.
> ```python
> import numpy as np
> from sklearn.feature_selection import SelectKBest, f_classif
> from sklearn.linear_model import LogisticRegression
> from sklearn.model_selection import cross_val_score
> from sklearn.pipeline import make_pipeline
>
> rng = np.random.default_rng(0)
> X = rng.normal(size=(100, 5000))           # 100 samples, 5000 random features
> y = rng.integers(0, 2, size=100)           # random labels: nothing to learn
>
> # WRONG: select the 20 "best" features using ALL labels, then cross-validate
> X_sel = SelectKBest(f_classif, k=20).fit_transform(X, y)
> leaky = cross_val_score(LogisticRegression(max_iter=1000), X_sel, y, cv=5).mean()
>
> # RIGHT: selection happens inside each training fold
> pipe = make_pipeline(SelectKBest(f_classif, k=20), LogisticRegression(max_iter=1000))
> honest = cross_val_score(pipe, X, y, cv=5).mean()
>
> print(f"leaky CV accuracy:  {leaky:.2f}")    # far above 0.5: an illusion
> print(f"honest CV accuracy: {honest:.2f}")   # around 0.5, the truth
> ```
> Variation: give each of 20 "patients" 5 near-identical rows, and compare `KFold` with `GroupKFold`. The random split rewards memorising patients.

> [!REMEMBER]
> - k-fold CV: every sample validated once; report mean ± std; it evaluates a procedure, then refit on all training data.
> - Split by time for temporal data and by group for repeated entities; tune inside, test once (or nest).
> - Leakage = information unavailable at prediction time; fit every learned preprocessing step inside a Pipeline on the training fold.

### Check yourself
- How does 5-fold cross-validation work? :: Split into 5 folds; train 5 times, each time validating on a different fold; average the scores.
- When should you use stratified k-fold? :: For classification, especially with imbalanced classes, to keep class proportions in each fold.
- Why is fitting a scaler before splitting a leak? :: The scaler's statistics include test data, so information about the test set reaches training.
- Give an example of target leakage. :: A feature only known after the outcome, e.g. "collection calls" when predicting loan default.
- Why is the best score from a hyperparameter search optimistic, and what fixes it? :: It is the maximum of many noisy estimates (selection bias); nested CV or an untouched test set fixes it.
- How should you split time series data? :: By time: train on earlier periods, validate on later ones; never shuffle, optionally leave a gap.

### Flashcards
- k-fold cross-validation :: Rotate k held-out folds; average k validation scores; report mean and std.
- Stratified k-fold :: Keeps class proportions in each fold.
- Group k-fold :: Keeps all samples of a group (patient, user) in the same fold.
- TimeSeriesSplit :: Train on the past, validate on the future, expanding window.
- Nested cross-validation :: Outer CV scores the whole tuning procedure; inner CV picks hyperparameters.
- Data leakage :: Training uses information unavailable at prediction time; inflated offline results.
- Target leakage :: A feature that is caused by, or computed from, the label.
- Pipeline and leakage :: A Pipeline refits preprocessing on each training fold, preventing leakage.
- Adversarial validation :: Train a classifier to separate train from test rows; high AUC means distribution shift.

# Classification metrics: confusion matrix, precision, recall, ROC
<!-- mins: 17 | tags: metrics, precision, recall, f1, roc-auc, imbalance -->

> [!TLDR]
> Every binary prediction is a TP, FP, FN or TN; precision asks "when I say yes, am I right?", recall asks "did I find them all?". A classifier gives scores, and the threshold trades precision for recall. ROC-AUC measures ranking quality (the chance a random positive outscores a random negative); on rare-positive problems, precision-recall curves tell the truth that ROC hides.

## Why this exists

"95% accurate" can mean an excellent model or a useless one. If 95% of transactions are legitimate, a model that always says "legitimate" is 95% accurate and catches zero fraud. Choosing the right metric is choosing what "good" means for the problem, and it is asked in nearly every ML interview.

## The confusion matrix

For binary classification, every prediction falls into one of four cells. Worked example: a spam filter on 100 emails, 20 of which are actually spam.

```diagram
{"type":"matrix","title":"Confusion matrix: spam filter on 100 emails","rows":["actual spam (20)","actual ham (80)"],"cols":["predicted spam","predicted ham"],
 "values":[["TP = 15","FN = 5"],["FP = 10","TN = 70"]],"hl":[[0,0]],
 "caption":"Rows are the truth, columns the prediction. Recall reads along the top row; precision reads down the first column."}
```

- **FN** (false negative): a missed positive, here spam that reached the inbox.
- **FP** (false positive): a false alarm, here a real email sent to spam.

## The metrics, worked by hand

| Metric | Formula | Spam example |
|---|---|---|
| accuracy | \( \frac{TP + TN}{\text{total}} \) | \( 85/100 = 0.85 \) |
| precision | \( \frac{TP}{TP + FP} \) | \( 15/25 = 0.60 \) |
| recall (TPR, sensitivity) | \( \frac{TP}{TP + FN} \) | \( 15/20 = 0.75 \) |
| specificity (TNR) | \( \frac{TN}{TN + FP} \) | \( 70/80 = 0.875 \) |
| FPR | \( \frac{FP}{FP + TN} \) | \( 10/80 = 0.125 \) |
| F1 | \( \frac{2PR}{P + R} \) | \( \frac{2 \cdot 0.6 \cdot 0.75}{1.35} = 0.667 \) |

In words:

- **Precision**: of the emails we flagged as spam, how many really were? "When the model says yes, can I trust it?"
- **Recall** (sensitivity, true positive rate): of all the real spam, how much did we catch? "Does the model find them all?"
- **F1**: harmonic mean of precision and recall. Harmonic, not arithmetic, so it is low if either one is low (\( P = 1, R = 0.01 \) gives \( F_1 \approx 0.02 \), not 0.5).

> [!MATH] F-beta: weighting recall vs precision
> $$ F_\beta = (1 + \beta^2)\,\frac{P \cdot R}{\beta^2 P + R} $$
> \( \beta = 1 \) is F1. \( \beta = 2 \) treats recall as twice as important (screening); \( \beta = 0.5 \) favours precision. It comes from van Rijsbergen's effectiveness measure: \( \beta \) is the ratio of recall to precision at which the user is indifferent to trading one for the other.

## Which errors cost more?

| Situation | Costly error | Prioritise |
|---|---|---|
| Cancer screening | Missing a sick patient (FN) | Recall |
| Spam filter | Losing a real email to spam (FP) | Precision |
| Fraud detection | Both; investigators have limited time | Precision at a fixed recall, or PR-AUC |
| Search results top 10 | Irrelevant results shown | Precision@k |

## The threshold trade-off

A classifier outputs a score or probability; the threshold (default 0.5) turns it into a decision. Lowering the threshold flags more items: recall rises, precision usually falls. Raising it does the reverse.

```diagram
{"type":"plot","title":"Score distributions and the threshold (100 positives, 100 negatives)","x":[-3.5,5.5],"y":[0,0.45],"xlabel":"model score","ylabel":"density",
 "series":[{"label":"negatives","fn":"exp(-x*x/2)/sqrt(2*PI)"},{"label":"positives","fn":"exp(-(x-2)*(x-2)/2)/sqrt(2*PI)"}],
 "marks":[{"x":1,"label":"threshold"}],
 "steps":[
  {"marks":[{"x":0.5,"label":"t = 0.5"}],"note":"Low threshold: TP 93, FP 31. Precision 0.75, recall 0.93."},
  {"marks":[{"x":1,"label":"t = 1.0"}],"note":"Middle: TP 84, FP 16. Precision 0.84, recall 0.84."},
  {"marks":[{"x":1.5,"label":"t = 1.5"}],"note":"High threshold: TP 69, FP 7. Precision 0.91, recall 0.69. Everything right of the line is flagged."}]}
```

Choose the threshold on validation data to match business costs. It is a separate decision from training the model.

> [!KEY]
> A model produces a **ranking**; a threshold turns it into **decisions**. Metrics like ROC-AUC judge the ranking; precision, recall and F1 judge one threshold. Keep the two questions apart.

## ROC curve and ROC-AUC

Sweep the threshold from high to low and plot **TPR (recall)** against **FPR** at each value.

```diagram
{"type":"plot","title":"ROC curves","x":[0,1],"y":[0,1],"xlabel":"false positive rate","ylabel":"true positive rate (recall)",
 "series":[{"label":"strong model (AUC 0.92)","kind":"line","points":[[0,0],[0.01,0.372],[0.02,0.479],[0.05,0.639],[0.1,0.764],[0.2,0.877],[0.3,0.93],[0.4,0.96],[0.5,0.977],[0.6,0.988],[0.7,0.994],[0.8,0.998],[0.9,0.999],[1,1]]},
 {"label":"weak model (AUC 0.76)","kind":"line","points":[[0,0],[0.01,0.092],[0.02,0.146],[0.05,0.26],[0.1,0.389],[0.2,0.563],[0.3,0.683],[0.4,0.772],[0.5,0.841],[0.6,0.895],[0.7,0.936],[0.8,0.967],[0.9,0.989],[1,1]]},
 {"label":"random (AUC 0.5)","fn":"x","style":"dashed"}],
 "caption":"Better models bow towards the top-left corner (high recall at low false-alarm rate)."}
```

**ROC-AUC** is the area under that curve: 1.0 perfect, 0.5 random. It has a neat meaning: **the probability that a randomly chosen positive gets a higher score than a randomly chosen negative**. It measures ranking quality, independent of any threshold.

Worked: positive scores \( [0.9, 0.8, 0.4] \), negative scores \( [0.7, 0.3, 0.2] \). Count the 9 positive-negative pairs where the positive scores higher: 0.9 beats all 3, 0.8 beats all 3, 0.4 beats 0.3 and 0.2 but not 0.7. That is 8 of 9: AUC = 0.889.

```diagram
{"type":"plot","title":"The worked example as a ROC staircase","x":[0,1],"y":[0,1],"xlabel":"FPR","ylabel":"TPR",
 "series":[{"label":"ROC (AUC = 8/9)","kind":"line","points":[[0,0],[0,0.333],[0,0.667],[0.333,0.667],[0.333,1],[0.667,1],[1,1]]},{"label":"random","fn":"x","style":"dashed"}],
 "marks":[{"at":[0.333,0.667],"label":"negative 0.7 passes before positive 0.4"}],
 "caption":"Walk the scores from high to low: a positive steps up, a negative steps right. The one missing square is the one mis-ordered pair."}
```

> [!MATH] AUC is the Mann–Whitney statistic
> With \( n_+ \) positives with scores \( s_i^+ \) and \( n_- \) negatives with scores \( s_j^- \):
> $$ \text{AUC} = \frac{1}{n_+ n_-} \sum_{i=1}^{n_+} \sum_{j=1}^{n_-} \Big( \mathbb{1}[s_i^+ > s_j^-] + \tfrac{1}{2}\mathbb{1}[s_i^+ = s_j^-] \Big) $$
> Each pair contributes a unit square to the staircase: a positive moves the curve up by \( 1/n_+ \), a negative right by \( 1/n_- \), and the area under the steps counts exactly the correctly ordered pairs. Ties count half. This equals the Mann–Whitney U statistic divided by \( n_+ n_- \), so AUC can be computed in \( O(n \log n) \) by sorting.

## Precision-recall curve and PR-AUC

Plot precision against recall over thresholds. Its area (PR-AUC, or average precision) focuses on the positive class.

Why it matters: with heavy imbalance (1 positive in 1000), ROC-AUC can look great because FPR divides by the huge number of negatives; thousands of false positives still mean a tiny FPR. Precision reveals them. The baseline for PR-AUC is the positive rate (0.001 here), not 0.5.

> [!MATH] Precision depends on prevalence; ROC does not
> Let \( \pi = P(y = 1) \) be the positive rate. At a fixed threshold, by Bayes' rule,
> $$ \text{precision} = \frac{\text{TPR}\cdot \pi}{\text{TPR}\cdot\pi + \text{FPR}\cdot(1 - \pi)} $$
> TPR and FPR are each computed within one class, so the ROC curve is unchanged when \( \pi \) changes. Precision is not. Example: TPR 0.80, FPR 0.023. At \( \pi = 0.5 \): precision \( 0.80/(0.80 + 0.023) = 0.97 \). At \( \pi = 0.01 \): \( 0.008/(0.008 + 0.0228) = 0.26 \). Same model, same ROC point.

```diagram
{"type":"plot","title":"Same model (ROC-AUC 0.92), two prevalences","x":[0,1],"y":[0,1],"xlabel":"recall","ylabel":"precision",
 "series":[{"label":"50% positives","kind":"line","points":[[0.02,0.999],[0.05,0.997],[0.1,0.995],[0.2,0.989],[0.3,0.981],[0.4,0.971],[0.5,0.956],[0.6,0.937],[0.7,0.909],[0.8,0.866],[0.9,0.792],[0.95,0.725],[0.99,0.612]]},
 {"label":"1% positives","kind":"line","points":[[0.02,0.889],[0.05,0.791],[0.1,0.662],[0.2,0.474],[0.3,0.343],[0.4,0.25],[0.5,0.182],[0.6,0.131],[0.7,0.092],[0.8,0.061],[0.9,0.037],[0.95,0.026],[0.99,0.016]]}],
 "marks":[{"y":0.01,"label":"random baseline at 1%"}],
 "caption":"At 1% prevalence, recalling half the positives costs about 4.5 false alarms per true hit. ROC-AUC would report 0.92 for both."}
```

> [!KEY] The rule
> Imbalanced data with a focus on the rare class: use PR-AUC (and precision/recall at chosen thresholds), not accuracy, and be careful with ROC-AUC.

## Class imbalance: what to do

1. Use the right metric (above).
2. Use stratified splits so each split has some positives.
3. Class weights: `class_weight="balanced"` in scikit-learn, or weighted loss, so mistakes on the rare class cost more.
4. Resampling: oversample the minority (or SMOTE) or undersample the majority, **only on the training split**.
5. Tune the decision threshold.
6. Get more positive examples if at all possible.

The next lesson, "Imbalanced data and probability calibration", goes deep on these, including why resampling distorts probabilities and how to fix it.

## Multi-class averaging

Per-class precision/recall are combined by:

- **macro** average: unweighted mean over classes (every class counts equally; highlights rare-class performance),
- **weighted** average: weighted by class frequency,
- **micro** average: pool all TP/FP/FN counts (equals accuracy for single-label multi-class).

## Pitfalls

> [!PITFALL]
> - Reporting accuracy on imbalanced data.
> - Comparing PR-AUC across datasets with different positive rates (its baseline moves), or reading ROC-AUC as if it said anything about precision.
> - Choosing the threshold on the test set.
> - Confusing precision (column-wise: of predicted positives) with recall (row-wise: of actual positives).
> - Computing AUC from hard 0/1 predictions instead of scores: you get a single ROC point and a meaningless area.

> [!INTERVIEW]
> Expect a confusion matrix to compute by hand, "precision vs recall: which matters for X?", "what does ROC-AUC mean?", and "how do you handle class imbalance?". Saying "the probability a random positive outranks a random negative" for AUC is a strong signal; deriving why precision collapses at low prevalence while ROC stays put is a stronger one.

> [!DEEP] Choosing thresholds by cost, and metrics experts reach for
> **Bayes-optimal threshold.** If \( p = P(y = 1 \mid x) \) is calibrated and a false negative costs \( C_{FN} \) while a false positive costs \( C_{FP} \), flagging is worth it when the expected cost of not flagging, \( p\,C_{FN} \), exceeds that of flagging, \( (1 - p)\,C_{FP} \). So
> $$ t^* = \frac{C_{FP}}{C_{FP} + C_{FN}} $$
> Missed fraud costs 100, a manual review costs 5: \( t^* = 5/105 \approx 0.048 \). The default 0.5 is optimal only for equal costs. This needs calibrated probabilities, which is why calibration matters.
>
> **Iso-cost lines on ROC.** Expected cost is linear in (FPR, TPR), so lines of equal cost are straight with slope \( \frac{C_{FP}(1-\pi)}{C_{FN}\,\pi} \); the best operating point is where the highest such line touches the ROC convex hull (Provost and Fawcett, 2001).
>
> **PR curves interpolate non-linearly.** Unlike ROC, you cannot draw straight lines between PR points; the trapezoid rule overestimates PR-AUC. Use average precision \( \sum_k (R_k - R_{k-1}) P_k \) (scikit-learn's `average_precision_score`) (Davis and Goadrich, 2006).
>
> **Other metrics.** Matthews correlation coefficient \( \frac{TP\cdot TN - FP \cdot FN}{\sqrt{(TP+FP)(TP+FN)(TN+FP)(TN+FN)}} \) uses all four cells and is informative under imbalance. Cohen's kappa corrects accuracy for chance agreement. Partial AUC restricts to the low-FPR region that matters operationally. For ranking and retrieval: precision@k, recall@k, NDCG.
>
> **Uncertainty.** AUC on a small test set is noisy; get a confidence interval by bootstrapping the test set, or DeLong's method, and compare two models on the *same* bootstrap samples (paired).

> [!TRY] Compute everything for the spam example
> ```python
> import numpy as np
> from sklearn.metrics import (confusion_matrix, precision_score, recall_score, f1_score,
>                              accuracy_score, roc_auc_score, average_precision_score)
>
> y_true = np.array([1] * 20 + [0] * 80)
> y_pred = np.array([1] * 15 + [0] * 5 + [1] * 10 + [0] * 70)   # the spam example
> print(confusion_matrix(y_true, y_pred, labels=[1, 0]))        # [[15 5] [10 70]]
> print(accuracy_score(y_true, y_pred), precision_score(y_true, y_pred),
>       recall_score(y_true, y_pred), round(f1_score(y_true, y_pred), 3))  # 0.85 0.6 0.75 0.667
>
> print(roc_auc_score([1, 1, 1, 0, 0, 0], [0.9, 0.8, 0.4, 0.7, 0.3, 0.2]))  # 0.888...
>
> rng = np.random.default_rng(0)                                 # imbalance: 1% positives
> y = (rng.random(10000) < 0.01).astype(int)
> always_no = np.zeros_like(y)
> print("accuracy of always-negative:", accuracy_score(y, always_no))       # ~0.99, useless
> scores = rng.normal(size=10000) + 2.0 * y                      # a decent ranking model
> print("ROC-AUC", round(roc_auc_score(y, scores), 3),
>       "PR-AUC", round(average_precision_score(y, scores), 3))  # ROC looks great, PR much lower
> ```

> [!REMEMBER]
> - Precision = TP/(TP+FP) (trust a yes), recall = TP/(TP+FN) (find them all); the threshold trades one for the other.
> - ROC-AUC = P(random positive outscores random negative); it ignores prevalence.
> - With rare positives, judge by PR-AUC and precision at a working recall; precision = TPR·π / (TPR·π + FPR·(1−π)).

### Check yourself
- TP = 30, FP = 10, FN = 20. Compute precision, recall, F1. :: Precision 0.75, recall 0.6, F1 = 2·0.75·0.6/1.35 ≈ 0.667.
- For cancer screening, which metric do you prioritise and why? :: Recall, because missing a sick patient (false negative) is the costliest error.
- What does lowering the decision threshold usually do? :: Increases recall and decreases precision.
- What is the probabilistic meaning of ROC-AUC? :: The probability that a random positive is scored higher than a random negative.
- Why prefer PR-AUC on heavily imbalanced data? :: FPR stays tiny even with many false positives because negatives are so numerous; precision exposes them.
- A false negative costs 9 and a false positive costs 1. What probability threshold is optimal for a calibrated model? :: \( 1/(1+9) = 0.1 \).

### Flashcards
- Precision :: \( TP/(TP + FP) \): of predicted positives, the fraction that are correct.
- Recall (TPR, sensitivity) :: \( TP/(TP + FN) \): of actual positives, the fraction found.
- F1 score :: Harmonic mean \( 2PR/(P + R) \); low if either P or R is low.
- False positive rate :: \( FP/(FP + TN) \); the ROC x-axis.
- ROC curve :: TPR vs FPR across thresholds; AUC 0.5 is random, 1.0 perfect.
- ROC-AUC meaning :: Probability a random positive outscores a random negative (Mann–Whitney U / \( n_+ n_- \)).
- Accuracy paradox :: On imbalanced data, predicting the majority class gives high accuracy and no value.
- Cost-optimal threshold :: \( t^* = C_{FP}/(C_{FP} + C_{FN}) \) for calibrated probabilities.
- Macro vs weighted average :: Macro treats classes equally; weighted weights by class frequency.

# Imbalanced data and probability calibration
<!-- mins: 17 | tags: imbalance, calibration, platt-scaling, isotonic, resampling, thresholds -->

> [!TLDR]
> With rare positives, the fixes that matter most are the right metric and the right **threshold**, not clever resampling. Class weights and resampling change what the model optimises but also distort its probabilities. **Calibration** makes a predicted 0.8 mean "80% of such cases are positive"; Platt scaling and isotonic regression repair it on held-out data, and you need it whenever probabilities drive decisions or costs.

## The problem

Fraud is 0.5% of transactions. Your gradient-boosted model has ROC-AUC 0.95, but:

- At threshold 0.5 it flags almost nothing: recall 8%.
- A colleague retrained it on a 50/50 undersampled set. Now it flags plenty, but its "probabilities" say 40% fraud for cases that are fraud 2% of the time. Finance multiplies these by transaction amounts to estimate losses, and the estimates are 20x too high.

Two separate problems: deciding **where to cut** a rare class, and making the scores **mean what they say**.

## The intuition

> [!ANALOGY]
> A weather forecaster is *calibrated* if, on all the days they said "70% rain", it rained on about 70% of them. They can be calibrated and still useless (always say the yearly average), or sharp and badly calibrated (always 0% or 100%). We want sharp **and** calibrated. Ranking quality (AUC) and calibration are different properties.

```diagram
{"type":"plot","title":"Reliability diagram","x":[0,1],"y":[0,1],"xlabel":"mean predicted probability (bin)","ylabel":"observed fraction of positives",
 "series":[{"label":"perfectly calibrated","fn":"x","style":"dashed"},
 {"label":"overconfident (naive Bayes, big nets)","kind":"line","points":[[0.05,0.15],[0.15,0.25],[0.25,0.33],[0.35,0.42],[0.5,0.5],[0.65,0.58],[0.75,0.67],[0.85,0.75],[0.95,0.85]]},
 {"label":"underconfident (random forest)","kind":"line","points":[[0.05,0.01],[0.15,0.06],[0.25,0.18],[0.35,0.35],[0.5,0.5],[0.65,0.65],[0.75,0.82],[0.85,0.94],[0.95,0.99]]}],
 "caption":"Bin predictions, plot the observed positive rate in each bin. Below the diagonal at high p = overconfident; S-shaped the other way = underconfident."}
```

## How it works, part 1: handling imbalance

```diagram
{"type":"flow","title":"Levers for a rare positive class (in order of value)","gap":[178,76],"nodes":[
 {"id":"m","label":"1. Metric","sub":"PR-AUC, recall@precision","col":0,"row":0,"hl":true},
 {"id":"t","label":"2. Threshold","sub":"from costs, on validation","col":1,"row":0,"hl":true},
 {"id":"w","label":"3. Class weights","sub":"reweight the loss","col":2,"row":0},
 {"id":"r","label":"4. Resampling","sub":"under / over / SMOTE, train only","col":0,"row":1},
 {"id":"c","label":"5. Recalibrate","sub":"if 3 or 4 were used","col":1,"row":1},
 {"id":"d","label":"6. More positives","sub":"labelling, active learning","col":2,"row":1}],
 "edges":[{"from":"m","to":"t"},{"from":"t","to":"w"},{"from":"w","to":"r","style":"dashed"},{"from":"r","to":"c"},{"from":"c","to":"d","style":"dashed"}],
 "caption":"A strong model plus the right metric and threshold usually beats any resampling trick."}
```

**Class weights.** Multiply each example's loss by a weight \( w_{y} \). `class_weight="balanced"` uses \( w_c = \frac{n}{K \cdot n_c} \): with 990 negatives and 10 positives, positives get weight \( 1000/(2 \cdot 10) = 50 \) and negatives \( 1000/(2 \cdot 990) \approx 0.505 \). The model now pays 99x more per positive mistake.

**Resampling.** *Random undersampling* drops negatives (fast, loses information). *Random oversampling* duplicates positives (risk of memorising them). *SMOTE* creates synthetic positives by interpolating between a positive and one of its positive nearest neighbours: \( x_{\text{new}} = x_i + u\,(x_{nn} - x_i) \), \( u \sim U(0, 1) \). Always resample **inside** the training fold, never before the split.

**Threshold moving.** Keep the model, move the cut. For calibrated probabilities the cost-optimal cut is \( t^* = C_{FP}/(C_{FP} + C_{FN}) \) (previous lesson). Otherwise choose it on validation data to hit a target recall or precision.

> [!KEY]
> Class weights, oversampling and threshold moving are close substitutes: all three shift the decision boundary towards the majority class. Only the threshold does it without changing the model or its probabilities.

> [!MATH] Undoing undersampling: the prior-shift correction
> Keep every positive and a fraction \( \beta \) of negatives. Likelihoods \( P(x \mid y) \) are unchanged, but the negative prior is multiplied by \( \beta \), so the sampled model's odds are inflated by \( 1/\beta \):
> $$ \frac{p_s}{1 - p_s} = \frac{1}{\beta} \cdot \frac{p}{1 - p} \;\Rightarrow\; p = \frac{\beta\,p_s}{\beta\,p_s - p_s + 1} $$
> where \( p_s \) is the model's output after sampling and \( p \) the corrected probability. Example: prevalence 1%, undersampled to 50/50, so \( \beta = 1/99 \). A model output \( p_s = 0.5 \) becomes \( p = \frac{0.5/99}{0.5/99 - 0.5 + 1} \approx 0.0100 \): back to the base rate, as it should be (Dal Pozzolo et al., 2015). Class weights inflate the odds in exactly the same way, with \( \beta = w_- / w_+ \).

## How it works, part 2: calibration

**Definition.** A model is calibrated if \( P(y = 1 \mid \hat{p}(x) = p) = p \) for every \( p \).

**Measuring it.**

- **Reliability diagram**: bin \( \hat{p} \), plot the observed positive rate per bin (above).
- **Expected Calibration Error**: \( \text{ECE} = \sum_b \frac{n_b}{n}\,\lvert \bar{y}_b - \bar{p}_b \rvert \), the weighted gap per bin.
- **Brier score** \( \frac{1}{n}\sum (\hat{p}_i - y_i)^2 \) and **log loss**: proper scoring rules that reward calibration and sharpness together.

> [!EXAMPLE] ECE by hand
> Three bins. Bin A: 500 cases, mean prediction 0.10, observed 0.05. Bin B: 300 cases, 0.50 vs 0.40. Bin C: 200 cases, 0.90 vs 0.75. ECE \( = 0.5 \cdot 0.05 + 0.3 \cdot 0.10 + 0.2 \cdot 0.15 = 0.085 \). The model is overconfident everywhere.

**Fixing it: learn a monotone map** \( g \) from raw score to probability on **held-out** data, so \( g(s(x)) \) is calibrated. Monotone, so the ranking and AUC are preserved.

| Method | Map | Strengths | Weaknesses |
|---|---|---|---|
| Platt scaling | \( g(s) = \sigma(a s + b) \) | 2 parameters, works with ~hundreds of points | assumes a sigmoid-shaped distortion |
| Isotonic regression | any non-decreasing step function | fixes any monotone distortion | needs ~1000+ points, can overfit, produces ties |
| Temperature scaling | \( \operatorname{softmax}(z / T) \) | 1 parameter, keeps argmax, standard for neural nets | only fixes global over/under-confidence |

> [!MATH] Platt scaling and isotonic regression
> **Platt** (1999): fit a one-feature logistic regression on the calibration set, with the raw score \( s_i \) as the feature: minimise \( -\sum_i [y_i \log q_i + (1 - y_i)\log(1 - q_i)] \) with \( q_i = \sigma(a s_i + b) \). Example: \( a = 1.8, b = -0.4 \); an SVM margin \( s = 1.2 \) maps to \( \sigma(1.76) = 0.85 \).
> **Isotonic**: minimise \( \sum_i (y_i - g(s_i))^2 \) over all non-decreasing \( g \). The pool-adjacent-violators algorithm sorts by score and repeatedly merges neighbouring blocks whose averages are out of order, replacing them with their pooled mean. Labels sorted by score \( [0, 1, 0, 1, 1] \): the pair \( (1, 0) \) violates order, pool to \( (0.5, 0.5) \); result \( [0, 0.5, 0.5, 1, 1] \).

```diagram
{"type":"flow","title":"Calibrating without leakage","gap":[178,84],"nodes":[
 {"id":"tr","label":"Training split","kind":"store","col":0,"row":0},
 {"id":"m","label":"Fit model","sub":"scores s(x)","col":1,"row":0},
 {"id":"ca","label":"Calibration split","kind":"store","col":0,"row":1},
 {"id":"g","label":"Fit g on (s(x), y)","sub":"Platt or isotonic","col":1,"row":1,"hl":true},
 {"id":"te","label":"Predict","sub":"p = g(s(x))","col":2,"row":0.5}],
 "edges":[{"from":"tr","to":"m"},{"from":"ca","to":"g"},{"from":"m","to":"g","label":"scores","style":"dashed"},{"from":"g","to":"te"},{"from":"m","to":"te"}],
 "caption":"Fitting g on the model's own training scores would learn its overfitting, not its real error. CalibratedClassifierCV does this with cross-fitting."}
```

## Which models need calibrating?

- **Logistic regression**: usually well calibrated (it optimises log loss and matches the base rate).
- **Naive Bayes**: overconfident; the independence assumption double-counts correlated evidence and pushes outputs towards 0 and 1.
- **Random forests**: underconfident near 0 and 1; averaging many trees rarely produces unanimous votes.
- **SVMs**: scores are margins, not probabilities; Platt scaling was invented for them.
- **Boosted trees**: sigmoid-shaped distortion, often helped by Platt (Niculescu-Mizil and Caruana, 2005).
- **Modern deep nets**: overconfident (Guo et al., 2017); temperature scaling fixes most of it.
- **Anything trained with resampling, class weights or focal loss**: miscalibrated by construction.

## In code

```python
from sklearn.calibration import CalibratedClassifierCV, calibration_curve
from sklearn.metrics import brier_score_loss
cal = CalibratedClassifierCV(base_model, method="isotonic", cv=5)  # or method="sigmoid" (Platt)
cal.fit(X_tr, y_tr)                                  # cross-fitting: calibrator never sees its model's training rows
p = cal.predict_proba(X_te)[:, 1]
frac_pos, mean_pred = calibration_curve(y_te, p, n_bins=10)        # points of the reliability diagram
print(brier_score_loss(y_te, p))
```

## Pitfalls

> [!PITFALL]
> - Resampling or SMOTE before the train/validation split: synthetic or duplicated positives leak into validation.
> - Using probabilities from a resampled or class-weighted model as real probabilities (risk scores, expected losses) without correction.
> - Calibrating on the training data, or on the test set you then report.
> - Judging calibration with accuracy or AUC: both are blind to it. Use a reliability diagram plus Brier or log loss.
> - Isotonic on 200 points: it overfits into a jagged staircase; use Platt.

> [!INTERVIEW]
> "Your fraud model has 0.5% positives. What do you do?" Strong answer: PR-AUC and recall at a fixed precision as metrics; stratified, time-aware splits; a strong model (boosting) with class weights or no rebalancing; threshold chosen from costs on validation data; recalibrate if probabilities are consumed downstream; monitor the base rate in production. Bonus: "how do you correct probabilities after undersampling?" (prior-shift formula).

> [!DEEP] What experts know about imbalance and calibration
> **Is imbalance even a problem?** For a well-specified probabilistic model, imbalance mostly reduces the *effective sample size* of the minority class; it does not bias the probabilities. Van den Goorbergh et al. (2022) found that random over/undersampling and SMOTE for logistic regression produced severely miscalibrated risks with no AUC gain; the honest fix was the threshold. The genuine problem is having too *few* positives, which only more positive data fixes.
>
> **Brier decomposition** (Murphy, 1973): Brier = reliability − resolution + uncertainty. *Reliability* is the calibration error, *resolution* how far bin outcome rates differ from the base rate (sharpness that is real), *uncertainty* \( \bar{y}(1 - \bar{y}) \) is fixed by the data. Calibration methods lower the first term without touching ranking.
>
> **ECE caveats.** ECE depends on the binning (equal-width bins are dominated by the crowded low-probability region under imbalance; use equal-mass bins), is not a proper scoring rule (a constant base-rate predictor gets ECE ≈ 0), and with many classes "top-label" ECE ignores most of the probability vector. Report it alongside log loss or Brier.
>
> **Temperature scaling** divides the logits by one learned \( T > 0 \) (fit by minimising log loss on validation data). \( T > 1 \) softens overconfident predictions; argmax and accuracy are unchanged. Guo et al. (2017) found it beat more complex methods on modern CNNs. Under dataset shift, all post-hoc calibration degrades (Ovadia et al., 2019): recalibrate on recent data and monitor.
>
> **Beyond binary.** For multi-class, calibrate one-vs-rest and renormalise, or use matrix/vector scaling (temperature with per-class parameters), or Dirichlet calibration. Venn–Abers predictors give calibrated *intervals* with finite-sample guarantees; conformal prediction gives prediction *sets* with guaranteed coverage.
>
> **Focal loss and label smoothing** both trade calibration for other goals: focal loss under-weights easy examples (and can improve calibration of overconfident nets, Mukhoti et al., 2020), label smoothing caps confidence but hurts some downstream uses such as distillation.

> [!TRY] Imbalance, weights, and recalibration end to end
> ```python
> import numpy as np
> from sklearn.datasets import make_classification
> from sklearn.linear_model import LogisticRegression
> from sklearn.calibration import CalibratedClassifierCV
> from sklearn.model_selection import train_test_split
> from sklearn.metrics import average_precision_score, roc_auc_score, brier_score_loss
>
> X, y = make_classification(n_samples=40000, n_features=10, n_informative=5,
>                            weights=[0.98], class_sep=0.8, random_state=0)   # ~2% positives
> X_tr, X_te, y_tr, y_te = train_test_split(X, y, stratify=y, test_size=0.5, random_state=0)
>
> plain = LogisticRegression(max_iter=1000).fit(X_tr, y_tr)
> weighted = LogisticRegression(max_iter=1000, class_weight="balanced").fit(X_tr, y_tr)
> fixed = CalibratedClassifierCV(LogisticRegression(max_iter=1000, class_weight="balanced"),
>                                method="sigmoid", cv=5).fit(X_tr, y_tr)
>
> for name, m in [("plain", plain), ("balanced", weighted), ("balanced+Platt", fixed)]:
>     p = m.predict_proba(X_te)[:, 1]
>     print(f"{name:15s} AUC {roc_auc_score(y_te, p):.3f}  AP {average_precision_score(y_te, p):.3f}"
>           f"  mean p {p.mean():.3f} (true rate {y_te.mean():.3f})  Brier {brier_score_loss(y_te, p):.4f}")
> ```
> Class weighting does not buy better ranking here (AUC barely moves and average precision even falls), while the mean predicted probability jumps far above the true rate and the Brier score gets much worse. Platt scaling restores calibration (mean p and Brier) but, being monotone, cannot change the ranking. The plain model plus a tuned threshold was the better choice.

> [!REMEMBER]
> - For rare classes: right metric, then a cost-based threshold; resampling and weights are optional and distort probabilities.
> - Calibrated means "of cases scored p, a fraction p are positive"; check with a reliability diagram, Brier or log loss.
> - Calibrate on held-out data with Platt (few points, sigmoid distortion), isotonic (many points, any monotone distortion) or temperature scaling (neural nets).

### Check yourself
- With 990 negatives and 10 positives, what weight does class_weight="balanced" give each positive? :: \( n/(K n_c) = 1000/(2 \cdot 10) = 50 \).
- Why must resampling happen inside the training fold only? :: Otherwise duplicated or synthetic positives (or their neighbours) appear in validation, inflating scores.
- What does it mean for a classifier to be calibrated? :: Among all cases given probability p, a fraction p are actually positive.
- When would you choose Platt scaling over isotonic regression? :: With little calibration data or a sigmoid-shaped distortion; isotonic needs more data and can overfit.
- After undersampling negatives with keep-rate β, how do you correct a predicted probability p_s? :: \( p = \beta p_s / (\beta p_s - p_s + 1) \), which deflates the odds by β.
- Does calibration change ROC-AUC? :: No; it is a monotone transform, so the ranking and AUC are unchanged.

### Flashcards
- Calibration :: \( P(y = 1 \mid \hat{p} = p) = p \): predicted probabilities match observed frequencies.
- Reliability diagram :: Observed positive rate vs mean predicted probability per bin; the diagonal is perfect.
- Expected calibration error :: \( \sum_b \frac{n_b}{n}\lvert \bar{y}_b - \bar{p}_b \rvert \).
- Platt scaling :: Fit \( \sigma(a s + b) \) on held-out scores; two parameters.
- Isotonic calibration :: Non-decreasing step function fitted by pool-adjacent-violators; flexible, data-hungry.
- Temperature scaling :: Divide logits by one learned T; keeps accuracy, fixes neural-net overconfidence.
- SMOTE :: Synthesises minority points by interpolating between a minority example and a minority neighbour.
- Prior-shift correction :: Undersampling negatives by β multiplies odds by 1/β; undo with \( p = \beta p_s/(\beta p_s - p_s + 1) \).
- Naive Bayes vs random forest calibration :: NB overconfident (pushes to 0/1); RF underconfident near 0 and 1.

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
