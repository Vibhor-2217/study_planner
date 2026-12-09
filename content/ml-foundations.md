# What machine learning is
<!-- mins: 12 | tags: ml-basics, supervised, unsupervised, reinforcement -->

> [!TLDR]
> Machine learning means writing a *family* of functions with adjustable numbers, then letting an algorithm pick the numbers that best reproduce known examples. You trade hand-written rules for data plus an optimisation procedure. Everything later in this track (losses, models, evaluation) is a refinement of that one idea.

> [!DEF] Machine learning (ML)
> A way of building software in which, instead of writing the decision rules by hand, you give a program many examples and it automatically adjusts a function's internal numbers until the function reproduces those examples and, ideally, works on new ones.
> *Example:* a spam filter that learns which words signal spam from 100,000 emails already marked "spam" or "not spam".

> [!DEF] Model
> In ML, a function with adjustable internal numbers (its parameters, also called weights) that maps an input to a prediction; training picks the parameter values, and the trained model is then used on new inputs.
> *Example:* \( \hat{y} = w \cdot \text{area} + b \), where the learned numbers \( w \) and \( b \) turn a house's area into a predicted price.

> [!DEF] Supervised learning
> The kind of machine learning where every training example comes with the correct answer (its label), and the goal is to learn the mapping from input to label so it can predict labels for new inputs.
> *Example:* learning to predict a house's sale price from its area and location, using past sales.

> [!DEF] Unsupervised learning
> The kind of machine learning where examples have no labels, and the goal is to find structure in the inputs themselves, such as groups of similar items, a compact summary, or unusual points.
> *Example:* grouping shop customers into segments by their purchase history, with no predefined segment names.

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

> [!DEF] Self-supervised learning
> A form of training on unlabelled data in which the labels are created automatically from the data itself, typically by hiding part of an input and training the model to predict the hidden part.
> *Example:* training a language model to predict the next word of a sentence taken from the web.

**Self-supervised learning**: labels are created automatically from the data itself. Hide part of the input and predict it. "Predict the next word" (GPT-style LLMs) or "predict the masked word" (BERT). No human labelling, so it scales to trillions of words. This is how foundation models are pretrained.

> [!DEF] Reinforcement learning (RL)
> A kind of machine learning where an agent learns by trial and error: it takes actions in an environment, receives numeric rewards rather than correct answers, and adjusts its behaviour to maximise the total reward it collects over time.
> *Example:* a program that learns to play chess by playing many games and being rewarded +1 for wins and -1 for losses.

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

> [!DEF] Distribution shift
> A mismatch between the data a model was trained on and the data it meets in use, for example new kinds of inputs or a changed relationship between inputs and labels, which makes its real-world accuracy drop below what testing suggested.
> *Example:* a face detector trained only on daytime photos that misses faces in night-time camera footage.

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

> [!DEF] Loss function
> A formula that turns a model's predictions on training examples into a single number measuring how wrong they are (0 or small means good), so that training can be framed as "make this number as small as possible".
> *Example:* squared error: predicting 9 when the true value is 12 costs \( (9-12)^2 = 9 \).

> [!DEF] Optimiser
> The procedure that adjusts a model's parameters step by step so the loss goes down; it decides which direction to move each parameter and by how much.
> *Example:* gradient descent, or Adam, which is used to train most neural networks.

> [!DEF] Hyperparameter
> A setting of the model or of training that you choose before training starts, rather than one the optimiser learns from data; you pick it by trying several values and comparing results on validation data.
> *Example:* the maximum depth of a decision tree, or the learning rate of gradient descent.

> [!DEF] Validation set
> A slice of labelled data held back from training and used to compare models and choose hyperparameters; it is distinct from the test set, a further held-back slice scored only once at the very end to estimate real-world performance.
> *Example:* split 10,000 examples into 7,000 train, 1,500 validation, 1,500 test.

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

> [!DEF] Gradient descent
> An iterative method for minimising a function: compute the slope (gradient) of the loss with respect to each parameter at the current values, take a small step in the opposite direction, and repeat until the loss stops falling. The step size is called the learning rate.
> *Example:* to minimise \( f(w)=w^2 \) from \( w=4 \) with learning rate 0.1, the slope is 8, so the next \( w \) is \( 4 - 0.1\cdot 8 = 3.2 \).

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

> [!DEF] Evaluation metric
> A number that measures how good a model's predictions are in the terms you actually care about, reported on held-out data; unlike the loss, it need not be smooth or usable by the optimiser.
> *Example:* accuracy, the fraction of emails a spam filter classifies correctly.

The **loss** is what the optimiser minimises; it must be differentiable (for gradient methods) and well behaved. The **metric** is what you or the business care about, such as accuracy, F1, or revenue.

They are often different. Accuracy is not differentiable (it jumps when a prediction flips), so we train with cross-entropy and report accuracy. Always know which one you are looking at.

> [!PITFALL] Watching only the loss
> Validation loss and validation metric can disagree: a classifier can get *more* accurate while its cross-entropy rises (it becomes overconfident on the few it gets wrong). Track both, and pick models by the metric you will be judged on.

## Inductive bias

> [!DEF] Inductive bias
> The built-in assumptions a model family makes about what the true pattern looks like, which let it generalise from finite examples to new inputs and decide among the many functions that fit the training data equally well.
> *Example:* linear regression assumes the output changes in a straight line with each input.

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

> [!DEF] Linear regression
> A supervised model that predicts a number as a weighted sum of the input features plus a constant (the bias or intercept), with the weights chosen to minimise the squared prediction errors on the training data.
> *Example:* price = 0.5 × area + 3 × rooms + 10.

> [!DEF] Residual
> The difference between a model's prediction and the true value for one example, \( \hat{y}_i - y_i \) (some books use \( y_i - \hat{y}_i \)); it is the error the model makes on that point.
> *Example:* predicting 66 lakhs for a flat that sold for 70 gives a residual of -4.

> [!DEF] Mean squared error (MSE)
> A loss for numeric predictions equal to the average of the squared residuals, \( \frac{1}{n}\sum_i (\hat{y}_i - y_i)^2 \); squaring makes every error positive and punishes large errors much more than small ones.
> *Example:* errors of 1, -2 and 3 give MSE \( (1 + 4 + 9)/3 \approx 4.67 \).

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

Read the formula in words: each weight's gradient is proportional to the average of (its feature × the current error) over the examples, a measure of how the two move together. If a feature is large exactly where we under-predict, its weight should go up.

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

> [!DEF] Normal equation
> The equation \( X^\top X\, w = X^\top y \), obtained by setting the gradient of the squared-error loss to zero; solving it gives the exact least-squares weights of linear regression in one step, with no iterations or learning rate.

> [!DEF] Convex function
> A function whose graph curves upward everywhere like a bowl: the straight line between any two points on the graph never dips below it. Its key property for ML is that any local minimum is a global minimum, so an optimiser cannot get stuck in a worse valley.
> *Example:* \( f(w) = (w-2)^2 \) is convex; \( \sin(w) \) is not.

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

> [!DEF] Multicollinearity
> A situation in which two or more input features are strongly correlated with each other, so the data cannot separate their individual effects; their fitted weights become unstable and hard to interpret even if predictions stay good.
> *Example:* using both a house's floor area and its number of rooms, which rise together, as features.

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

> [!DEF] Logistic regression
> A linear classification model: it computes a weighted sum of the features plus a bias, then passes it through the sigmoid function to output the probability that the example belongs to the positive class. Despite its name it is used for classification, not for predicting numbers.
> *Example:* \( P(\text{fraud}) = \sigma(0.8 \cdot \text{amount\_zscore} - 2) \).

> [!DEF] Sigmoid function
> The S-shaped function \( \sigma(z) = 1/(1+e^{-z}) \), which squashes any real number into the range 0 to 1, giving exactly 0.5 at \( z=0 \); it converts an unbounded score into a probability.
> *Example:* \( \sigma(2) \approx 0.88 \), \( \sigma(-2) \approx 0.12 \).

> [!DEF] Binary cross-entropy (BCE)
> The standard loss for yes/no classification, also called log loss: for each example it is minus the log of the probability the model gave to the true label, averaged over examples, so confident wrong answers are punished very heavily.
> *Example:* true label 1 and predicted probability 0.9 cost \( -\log 0.9 \approx 0.11 \); predicted 0.01 costs about 4.6.

> [!DEF] Softmax
> A function that turns a list of K real-valued scores into K probabilities that are positive and sum to 1, by exponentiating each score and dividing by the sum of the exponentials; bigger scores get exponentially bigger shares.
> *Example:* scores [2.0, 1.0, 0.1] become probabilities about [0.66, 0.24, 0.10].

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

> [!DEF] Logit
> The raw, unbounded score a classifier computes before converting it to a probability; for logistic regression it equals the log-odds \( \log\frac{p}{1-p} \), the log of how many times likelier the positive class is than the negative.
> *Example:* a logit of 0 means \( p = 0.5 \); a logit of \( \log 3 \approx 1.1 \) means odds 3 to 1, so \( p = 0.75 \).

Here \( z \) is the **logit** (a score, any real number) and \( p \) the probability of the positive class. Predict 1 if \( p \ge 0.5 \), equivalently \( z \ge 0 \).

The logit has a meaning: inverting the sigmoid gives \( z = \log \frac{p}{1 - p} \), the **log-odds**. Each weight is the change in log-odds per unit of its feature; \( e^{w_j} \) is the **odds ratio**.

> [!EXAMPLE] Reading a weight
> In a churn model, \( w_{\text{support\_calls}} = 0.4 \). Each extra support call multiplies the odds of churn by \( e^{0.4} \approx 1.49 \): 49% higher odds, holding other features fixed. It does **not** add a fixed amount of probability; the effect on \( p \) depends on where on the sigmoid you are.

## The decision boundary

> [!DEF] Decision boundary
> The surface in feature space that separates the regions where a classifier predicts different classes; points exactly on it are tied between classes. A linear classifier's boundary is a straight line in 2-D, a flat plane or hyperplane in more dimensions.
> *Example:* the line \( x_1 + x_2 = 3 \) for a model that predicts class 1 whenever \( x_1 + x_2 - 3 \ge 0 \).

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

\( Z \) is \( (n, K) \): one score per class. Softmax turns each row into probabilities that sum to 1. The loss is minus the log-probability of the correct class.

> [!DEF] One-hot encoding
> A way of representing one of K categories as a vector of K numbers that is all zeros except for a single 1 in the position of that category.
> *Example:* with classes (cat, dog, bird), "dog" becomes [0, 1, 0].

With one-hot labels \( Y \) of shape \( (n, K) \):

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

> [!DEF] Likelihood
> The probability (or probability density) of the observed data under a model, viewed as a function of the model's parameters with the data held fixed; it scores how well each candidate parameter value explains what you saw.
> *Example:* for 7 heads in 10 coin flips, the likelihood of head-probability \( p \) is \( p^7(1-p)^3 \), which is larger at \( p=0.7 \) than at \( p=0.5 \).

> [!DEF] Maximum likelihood estimation (MLE)
> A method for fitting a model's parameters by choosing the values that make the observed data most probable, i.e. that maximise the likelihood (in practice, minimise its negative logarithm).
> *Example:* the MLE of a coin's head probability after 7 heads in 10 flips is 0.7.

> [!DEF] Prior
> In Bayesian statistics, a probability distribution expressing what you believe about a parameter before seeing the data; combined with the likelihood it yields the posterior, your updated belief after seeing the data.
> *Example:* "each weight is probably near 0", written as a Gaussian centred at 0.

> [!DEF] Maximum a posteriori estimation (MAP)
> A method for fitting parameters by choosing the single value that is most probable after combining the data's likelihood with a prior; it equals maximum likelihood plus a penalty term, which is how regularisation arises.
> *Example:* a zero-mean Gaussian prior on linear-regression weights turns MAP into ridge regression.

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

> [!DEF] Negative log-likelihood (NLL)
> Minus the logarithm of the likelihood, summed (or averaged) over examples; minimising it is the same as maximising the likelihood, but sums are numerically safer than products of tiny probabilities, so it is used as a training loss.
> *Example:* if a model gives the true labels of two examples probabilities 0.9 and 0.5, the NLL is \( -\log 0.9 - \log 0.5 \approx 0.80 \).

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

> [!DEF] Generalized linear model (GLM)
> A family of regression models that compute a linear score \( w^\top x + b \) and pass it through an inverse link function to get the mean of a chosen probability distribution for the target, then fit by maximum likelihood; linear, logistic and Poisson regression are all GLMs.
> *Example:* Poisson regression predicts expected tickets per week as \( e^{0.2 + 0.25x} \).

> [!DEF] Link function
> In a GLM, the function \( g \) that connects the mean of the target to the linear score, \( g(\mu) = w^\top x + b \); it maps the mean's allowed range (such as positive numbers or 0 to 1) onto all real numbers, where a linear score lives.
> *Example:* the log link for counts, \( \log \mu = w^\top x + b \), so the predicted mean \( e^{w^\top x + b} \) is always positive.

> [!DEF] Exponential family
> A broad class of probability distributions whose formula can be written as \( h(y)\exp(\theta y - A(\theta)) \), where \( \theta \) (the natural parameter) is a number determined by the mean; it includes the Gaussian, Bernoulli, Poisson and Gamma distributions, and this shared form is what lets GLMs treat them all with one recipe.

> [!DEF] Poisson regression
> A GLM for count targets (0, 1, 2, ...) that assumes the count follows a Poisson distribution, whose variance equals its mean, and models the log of the expected count as a linear function of the features, so each feature has a multiplicative effect.
> *Example:* a weight of 0.25 means each extra unit of that feature multiplies the expected count by \( e^{0.25} \approx 1.28 \).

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

> [!DEF] Offset
> A known quantity added to a GLM's linear score with its weight fixed at 1 rather than learned, typically the log of each example's exposure (observation time or size), so the model predicts a rate per unit of exposure.
> *Example:* adding \( \log(\text{weeks observed}) \) so a customer watched for 4 weeks is expected to file 4 times the tickets of one watched for 1 week.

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

> [!DEF] Mean absolute error (MAE)
> A loss (and metric) for numeric predictions equal to the average size of the errors, ignoring their sign, \( \frac{1}{n}\sum_i |\hat{y}_i - y_i| \); because big errors count only in proportion, it is robust to outliers, and the best constant prediction under it is the median.
> *Example:* errors of 1, -2 and 10 give MAE \( (1+2+10)/3 \approx 4.33 \).

> [!DEF] Huber loss
> A regression loss that is squared error for small errors and absolute error for large ones, switching at a threshold \( \delta \); it is smooth near zero like MSE but robust to outliers like MAE.
> *Example:* with \( \delta = 1 \), an error of 0.5 costs \( 0.5 \cdot 0.5^2 = 0.125 \) and an error of 10 costs \( 10 - 0.5 = 9.5 \).

> [!DEF] Margin
> In classification with labels -1 and +1, the product \( m = y \cdot s \) of the true label and the model's raw score: positive means the example is on the correct side of the decision boundary, and the larger it is, the more confidently correct.
> *Example:* true label -1 and score -2.5 give margin 2.5 (confidently correct); score +0.3 gives -0.3 (wrong).

> [!DEF] Hinge loss
> The classification loss \( \max(0, 1 - m) \) of the margin \( m \), used by support vector machines: zero once an example is correct by a margin of at least 1, and growing linearly the more it falls short; it yields a decision rule but no probabilities.
> *Example:* margin 0.3 costs 0.7; margin 2 costs 0.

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

> [!DEF] Pinball loss (quantile loss)
> An asymmetric regression loss that charges under-predictions \( \tau \) per unit and over-predictions \( 1-\tau \) per unit, for a chosen level \( \tau \) between 0 and 1; minimising it makes the model predict the \( \tau \)-quantile (the value below which a fraction \( \tau \) of outcomes fall) instead of the mean.
> *Example:* with \( \tau = 0.9 \), predicting 10 minutes too little costs 9, too much costs 1, so the model learns the 90th-percentile delivery time.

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

> [!DEF] Cross-entropy
> The standard loss for classification into K classes: minus the log of the probability the model assigned to the correct class, averaged over examples; binary cross-entropy is the K = 2 case. More generally, the cross-entropy between a true distribution \( p \) and a predicted one \( q \) is \( -\sum_k p_k \log q_k \).
> *Example:* if the model gives the true class probability 0.66, the loss is \( -\log 0.66 \approx 0.42 \).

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

> [!DEF] Kullback-Leibler divergence (KL divergence)
> A measure of how different one probability distribution \( q \) is from a reference distribution \( p \), \( \sum_k p_k \log(p_k/q_k) \): zero only when they are identical, always non-negative, and not symmetric (KL of p from q differs from KL of q from p).
> *Example:* for \( p = (0.5, 0.5) \) and \( q = (0.9, 0.1) \), KL is about 0.51 (using natural logs).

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
> **Focal loss** multiplies cross-entropy by \( (1 - p_t)^\gamma \), where \( p_t \) is the probability of the true class. With \( \gamma = 2 \), an example classified at \( p_t = 0.9 \) gets 100x less weight than under CE; the gradient budget goes to hard examples. Because it is not a proper scoring rule, its outputs are not calibrated probabilities by construction: it pushes predictions away from 0 and 1, which often fixes an overconfident network (Mukhoti et al., 2020) but can leave a well-calibrated one underconfident. Check calibration (and recalibrate) if you need probabilities.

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

> [!DEF] Generalisation
> A trained model's ability to perform well on new data from the same source as its training data, rather than only on the examples it was fitted to; it is measured by error on held-out data.
> *Example:* a digit classifier that is 99% accurate on its training images and 98% on images it has never seen generalises well.

> [!DEF] Overfitting
> When a model fits the noise and quirks of its training data as well as the real pattern, so its training error is low but its error on new data is much higher.
> *Example:* a degree-9 polynomial that passes exactly through 10 noisy points but swings wildly between them.

> [!DEF] Underfitting
> When a model is too simple or too constrained to capture the real pattern in the data, so its error is high on the training data and on new data alike.
> *Example:* fitting a straight line to points that follow a sine wave.

> [!DEF] Bias-variance trade-off
> The tension, when choosing how flexible a model should be, between bias (systematic error from assumptions too simple for the truth) and variance (how much the fitted model changes with the particular training sample): more flexibility usually lowers bias but raises variance, and the best test error lies in between.
> *Example:* on 10 noisy points, a straight line has high bias and low variance; a degree-9 polynomial has the reverse.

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

> [!DEF] Bias (statistical)
> The systematic part of a model's error: how far the prediction of the average model (averaged over many training sets drawn from the same source) is from the truth. It comes from assumptions that are too simple, not from the luck of the sample.
> *Example:* a straight line fitted to a curved relationship is wrong in the same way no matter how many datasets you train it on.

> [!DEF] Variance (of a model)
> How much a model's predictions change when it is trained on different random samples of data from the same source; high variance means the model is sensitive to the particular examples, including their noise.
> *Example:* a very deep decision tree trained on two different samples of 1,000 customers can make very different predictions for the same new customer.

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

> [!DEF] Bayes error (irreducible error)
> The lowest error any model could achieve on a problem, even one that knew the true data distribution, because the inputs do not fully determine the label (randomness or missing information).
> *Example:* if identical-looking emails are spam 10% of the time, no classifier using only their text can beat 10% error on them.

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

> [!DEF] Regularisation
> Any technique that deliberately limits how complex a model can become, to reduce overfitting; most commonly, adding a penalty on the size of the weights to the training loss, so large weights are used only when they buy a big enough drop in error.
> *Example:* minimising MSE \( + \lambda \sum_j w_j^2 \) instead of MSE alone.

> [!DEF] L2 regularisation (ridge)
> A penalty equal to a strength \( \lambda \) times the sum of squared weights, added to the loss; it shrinks all weights smoothly towards zero but rarely makes any exactly zero. Ridge regression is linear regression with this penalty; in deep learning it is called weight decay.
> *Example:* with \( \lambda = 0.1 \), weights (3, -2) add \( 0.1 \cdot (9 + 4) = 1.3 \) to the loss.

> [!DEF] L1 regularisation (lasso)
> A penalty equal to a strength \( \lambda \) times the sum of the absolute values of the weights, added to the loss; it drives many weights to exactly zero, so the model automatically ignores unhelpful features. Lasso is linear regression with this penalty.
> *Example:* with \( \lambda = 0.1 \), weights (3, -2) add \( 0.1 \cdot (3 + 2) = 0.5 \) to the loss.

> [!DEF] Feature scaling
> Transforming each numeric feature (column) to a comparable range or spread, using statistics computed on the training data, so features measured in large units do not dominate gradient descent, distance calculations or weight penalties.
> *Example:* rescaling income in rupees and age in years so both have mean 0 and standard deviation 1.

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

> [!DEF] Elastic net
> A regularisation penalty that adds both an L1 term and an L2 term to the loss, so it still zeroes out unhelpful weights like lasso but shares weight across groups of correlated features like ridge.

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

> [!DEF] Early stopping
> A regularisation technique for models trained in many steps: monitor the validation error during training, stop once it has not improved for a set number of rounds, and keep the parameters from the best round.
> *Example:* validation loss bottoms out at epoch 12 and rises for 5 epochs, so training stops at epoch 17 and the epoch-12 weights are kept.

For iteratively trained models (neural networks, gradient boosting), stop training when validation error stops improving and keep the best checkpoint. Fewer steps means weights move less far from their small initial values: an implicit regulariser, and it saves compute. Typical rule: stop after `patience` epochs (e.g. 5) without improvement.

## Other regularisers (preview)

- **Dropout**: randomly zero activations during training so the network cannot rely on any single unit.
- **Data augmentation**: create label-preserving variants (flipped, cropped images) to effectively enlarge the dataset.
- **Limiting complexity**: tree depth, minimum samples per leaf, number of features.
- **Ensembling**: averaging models reduces variance.

## Feature scaling

> [!DEF] Standardisation (z-score scaling)
> A feature-scaling transform that subtracts a feature's training-set mean and divides by its training-set standard deviation, so the feature ends up with mean 0 and standard deviation 1.
> *Example:* ages [20, 30, 40] become about [-1.22, 0, 1.22].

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

> [!DEF] Cross-validation (k-fold CV)
> A way of estimating how well a modelling procedure will do on new data: split the data into k equal parts (folds), train k times, each time holding out a different fold for scoring and training on the rest, then average the k scores.
> *Example:* 5-fold CV on 1,000 rows trains 5 models on 800 rows each and scores each on its own held-out 200.

> [!DEF] Data leakage
> A flaw in how a model is built or evaluated whereby information that will not be available at prediction time in real use reaches the training process, making offline scores look far better than production performance.
> *Example:* computing a scaler's mean over the whole dataset, test rows included, before splitting.

> [!DEF] Target leakage
> A kind of data leakage in which a feature is itself a consequence of, or computed from, the label, so it is known only after the outcome it is meant to predict.
> *Example:* using "number of collection calls" to predict whether a loan will default.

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

> [!DEF] Stratified k-fold
> A variant of k-fold cross-validation that assigns examples to folds so that each fold has (nearly) the same class proportions as the full dataset.
> *Example:* with 5% fraud overall, each of 5 folds gets about 5% fraud cases rather than, by chance, 1% or 9%.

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

> [!DEF] Pipeline (scikit-learn)
> An object that chains preprocessing steps and a final model into one estimator with a single `fit` and `predict`, so that, during cross-validation, every step learns its statistics from the training fold only.
> *Example:* `make_pipeline(StandardScaler(), LogisticRegression())`.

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

> [!DEF] Nested cross-validation
> Two cross-validation loops, one inside the other: the inner loop chooses hyperparameters using only the outer loop's training part, and the outer loop scores that whole "tune then train" procedure on data the tuning never saw, giving an honest estimate after tuning.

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

> [!DEF] Confusion matrix
> A table that counts a classifier's predictions against the true labels; for two classes its four cells are true positives (TP, correctly flagged), false positives (FP, false alarms), false negatives (FN, missed positives) and true negatives (TN, correctly passed).
> *Example:* a spam filter on 100 emails with TP 15, FN 5, FP 10, TN 70.

> [!DEF] Precision
> A classification metric: of all the examples the model labelled positive, the fraction that really are positive, \( TP/(TP+FP) \). It answers "when the model says yes, can I trust it?"
> *Example:* a filter flags 25 emails as spam and 15 of them are spam: precision 0.60.

> [!DEF] Recall (sensitivity, true positive rate)
> A classification metric: of all the truly positive examples, the fraction the model caught, \( TP/(TP+FN) \). It answers "did the model find them all?"
> *Example:* 20 spam emails arrive and the filter catches 15: recall 0.75.

> [!DEF] F1 score
> A single-number classification metric that combines precision and recall by their harmonic mean, \( 2PR/(P+R) \); unlike a plain average, it is low whenever either of the two is low.
> *Example:* precision 0.60 and recall 0.75 give F1 \( = 0.9/1.35 \approx 0.667 \).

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

> [!DEF] Decision threshold
> The cut-off value that converts a classifier's continuous score or probability into a yes/no decision: examples scoring at or above it are labelled positive. It is chosen separately from training, to match the costs of each kind of error.
> *Example:* flag a transaction as fraud if its predicted probability is at least 0.2 instead of the default 0.5.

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

> [!DEF] ROC-AUC
> The area under the ROC (receiver operating characteristic) curve, which plots the true positive rate against the false positive rate (the fraction of negatives wrongly flagged) as the decision threshold sweeps from high to low. It equals the probability that a randomly chosen positive gets a higher score than a randomly chosen negative: 1.0 is perfect ranking, 0.5 is random.
> *Example:* an AUC of 0.9 means 90% of positive-negative pairs are ranked correctly.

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

> [!DEF] PR-AUC (average precision)
> The area under the precision-recall curve, which plots precision against recall as the decision threshold varies; it summarises how well a model finds the positive class, and its no-skill baseline equals the fraction of positives, which makes it informative when positives are rare.
> *Example:* with 1% positives, a random model scores about 0.01, so a PR-AUC of 0.40 is a big improvement.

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

> [!DEF] Class imbalance
> A classification setting in which one class is far rarer than the others in the data, so a model can score high accuracy by mostly predicting the common class while barely detecting the rare one.
> *Example:* fraud making up 0.5% of card transactions.

> [!DEF] Probability calibration
> The property that a model's predicted probabilities match observed frequencies: among all cases given probability p, about a fraction p turn out positive. Also, the post-processing step that adjusts scores on held-out data to achieve this.
> *Example:* of 1,000 loans a calibrated model scores at 0.2 default risk, about 200 default.

> [!DEF] Class weights
> Per-class multipliers on the training loss that make mistakes on some classes cost more than others, typically up-weighting the rare class so the model pays more attention to it.
> *Example:* with 990 negatives and 10 positives, "balanced" weights give each positive 50 and each negative about 0.505.

> [!DEF] Reliability diagram
> A chart for checking calibration: group predictions into bins by predicted probability, then plot each bin's average prediction against the fraction of its cases that were actually positive; a perfectly calibrated model lies on the diagonal.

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

> [!DEF] SMOTE (Synthetic Minority Over-sampling Technique)
> A resampling method for imbalanced data that creates new artificial minority-class examples by picking a minority example and one of its nearest minority-class neighbours and placing a new point at a random position on the line between them.
> *Example:* minority points at (1, 2) and (3, 2) can yield a synthetic point at (2.2, 2).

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

> [!DEF] Brier score
> A metric for probabilistic predictions of a yes/no outcome: the mean squared difference between the predicted probability and the actual outcome (1 or 0); lower is better, and it rewards both calibration and confident correct predictions.
> *Example:* predicting 0.8 for an event that happens costs \( (0.8-1)^2 = 0.04 \); for one that does not, \( 0.64 \).

- **Reliability diagram**: bin \( \hat{p} \), plot the observed positive rate per bin (above).
- **Expected Calibration Error**: \( \text{ECE} = \sum_b \frac{n_b}{n}\,\lvert \bar{y}_b - \bar{p}_b \rvert \), the weighted gap per bin.
- **Brier score** \( \frac{1}{n}\sum (\hat{p}_i - y_i)^2 \) and **log loss**: proper scoring rules that reward calibration and sharpness together.

> [!EXAMPLE] ECE by hand
> Three bins. Bin A: 500 cases, mean prediction 0.10, observed 0.05. Bin B: 300 cases, 0.50 vs 0.40. Bin C: 200 cases, 0.90 vs 0.75. ECE \( = 0.5 \cdot 0.05 + 0.3 \cdot 0.10 + 0.2 \cdot 0.15 = 0.085 \). The model over-predicts the positive rate in every bin.

> [!DEF] Platt scaling
> A calibration method that fits a tiny logistic regression, \( \sigma(a s + b) \), mapping a model's raw score \( s \) to a probability, using held-out data; its two parameters can fix a sigmoid-shaped distortion without changing the ranking.
> *Example:* turning SVM margins into probabilities.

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
<!-- mins: 12 | tags: metrics, regression, rmse, r2, mae, mape -->

> [!TLDR]
> A regression metric turns a pile of residuals into one number. **MAE** is the typical miss (robust, aims at the median), **RMSE** punishes big misses (aims at the mean), **R²** compares you to always predicting the average. Pick the metric that matches the cost of errors, and always report it next to a baseline.

> [!DEF] Root mean squared error (RMSE)
> A regression metric equal to the square root of the mean squared error; it is in the same units as the target and, because errors are squared before averaging, weights large misses more heavily than MAE does.
> *Example:* errors of 1, 0, -1 and -2 give MSE 1.5 and RMSE \( \sqrt{1.5} \approx 1.22 \).

> [!DEF] Coefficient of determination (R²)
> A unitless regression metric that compares a model's squared error with that of always predicting the average target: \( R^2 = 1 - \frac{\text{sum of squared residuals}}{\text{sum of squared deviations from the mean}} \). 1 is perfect, 0 is no better than the average, and it can be negative on new data.
> *Example:* squared residuals summing to 6 against 20 for the mean baseline give \( R^2 = 0.70 \).

> [!DEF] Mean absolute percentage error (MAPE)
> A regression metric equal to the average of each absolute error divided by the size of the true value, expressed as a percentage; it is easy to explain but blows up when true values are near zero.
> *Example:* predicting 110 for 100 and 45 for 50 gives MAPE \( (10\% + 10\%)/2 = 10\% \).

> [!DEF] Baseline model
> A deliberately simple reference predictor, such as always predicting the training mean or the most common class, that any real model must beat to show it has learned something useful.
> *Example:* scikit-learn's `DummyRegressor(strategy="mean")`.

## Why this exists

For regression the prediction is a number, so "right or wrong" does not apply. You need a measure of how far off predictions are, in a form that stakeholders understand and that matches the cost of errors. Different metrics tell different stories about the same predictions.

## The intuition

> [!ANALOGY]
> Imagine fining a delivery driver for lateness. **MAE** fines a flat amount per minute late: ten one-minute delays cost the same as one ten-minute delay. **RMSE** fines by the square of the delay: the single ten-minute delay costs ten times more than the ten small ones together. Which fine is fair depends on whether one big miss is worse than many small ones.

```diagram
{"type":"plot","title":"How each metric charges a single residual","x":[-3,3],"y":[0,6],"xlabel":"residual r = y − ŷ","ylabel":"penalty",
 "series":[{"label":"absolute |r| (MAE)","fn":"abs(x)"},{"label":"squared r² (MSE)","fn":"x*x"},{"label":"Huber (δ = 1)","fn":"abs(x)<=1 ? 0.5*x*x : abs(x)-0.5","style":"dashed"}],
 "marks":[{"at":[2,4],"label":"r = 2 costs 4, not 2"}],
 "caption":"Squared error is gentle on small residuals and brutal on large ones; absolute error is linear everywhere."}
```

## The metrics

With residuals \( r_i = y_i - \hat{y}_i \) (true value minus prediction) over \( n \) examples:

$$
\text{MAE} = \frac{1}{n}\sum_{i=1}^n |r_i| \qquad \text{MSE} = \frac{1}{n}\sum_{i=1}^n r_i^2 \qquad \text{RMSE} = \sqrt{\text{MSE}}
$$

$$
\text{MAPE} = \frac{1}{n}\sum_{i=1}^n \left|\frac{r_i}{y_i}\right| \qquad R^2 = 1 - \frac{\sum_i r_i^2}{\sum_i (y_i - \bar{y})^2}
$$

| Metric | Meaning | Units |
|---|---|---|
| MAE | average absolute error | target units |
| MSE | average squared error | squared units |
| RMSE | square root of MSE; weights large errors | target units |
| MAPE | average percentage error | percent |
| \( R^2 \) | fraction of variance explained, with \( \bar{y} \) the mean target | unitless |

## Worked example by hand

\( y = [3, 5, 7, 9] \), \( \hat{y} = [2, 5, 8, 11] \). Residuals \( y - \hat{y} = [1, 0, -1, -2] \).

```diagram
{"type":"matrix","title":"Residual table","rows":["y","ŷ","r = y − ŷ","|r|","r²","|r / y|"],"cols":["#1","#2","#3","#4","mean"],"digits":3,
 "values":[[3,5,7,9,6],[2,5,8,11,null],[1,0,-1,-2,null],[1,0,1,2,1],[1,0,1,4,1.5],[0.333,0,0.143,0.222,0.175]],
 "hl":[[3,4],[4,4],[5,4]],
 "caption":"The last column holds MAE = 1.0, MSE = 1.5 and MAPE = 0.175; RMSE is √1.5 ≈ 1.225."}
```

- MAE \( = (1 + 0 + 1 + 2)/4 = 1.0 \)
- MSE \( = (1 + 0 + 1 + 4)/4 = 1.5 \), so RMSE \( = \sqrt{1.5} \approx 1.225 \)
- MAPE \( = (1/3 + 0 + 1/7 + 2/9)/4 \approx 0.175 \) (17.5%)
- \( \bar{y} = 6 \); \( SS_{\text{tot}} = 9 + 1 + 1 + 9 = 20 \); \( SS_{\text{res}} = 6 \); \( R^2 = 1 - 6/20 = 0.70 \)

## Interpreting each

**MAE**: "on average we are off by 1.0 units". Easy to explain, robust to outliers.

**RMSE**: always at least MAE. The gap between them signals the spread of errors: if RMSE is much larger than MAE, a few large errors dominate. Use it when large errors are disproportionately bad.

**R²**: compares your model to the dumbest baseline, always predicting the mean.

- \( R^2 = 1 \): perfect.
- \( R^2 = 0 \): no better than predicting the mean.
- \( R^2 < 0 \): worse than predicting the mean (possible on test data for a bad model).

R² is unitless, so it compares across problems, but a "good" R² depends on the domain: 0.3 can be excellent for predicting human behaviour; 0.95 may be poor for a physics simulation.

**MAPE**: intuitive ("8% off on average"), but explodes when true values are near zero and penalises over-predictions and under-predictions asymmetrically.

> [!KEY]
> Every metric secretly picks a "best constant prediction": MSE/RMSE are minimised by the **mean**, MAE by the **median**. Choosing a metric is choosing which centre of the error distribution you are aiming at.

## Always compare to a baseline

A metric in isolation means little. "RMSE 50,000 rupees" is only meaningful next to the baseline's RMSE (predict the training mean or median, or a simple heuristic like last week's value). scikit-learn's `DummyRegressor` gives the mean baseline in one line.

## Choosing

| Situation | Metric |
|---|---|
| Explain to business, robust to outliers | MAE |
| Large errors are especially costly | RMSE |
| Compare model vs mean baseline, unitless | \( R^2 \) |
| Relative error matters, targets far from zero | MAPE (or a log-based error) |

The loss used for training does not have to be the metric, but they should be aligned: training with MSE and judging by MAE is common and fine; just know the MSE-trained model aims at the mean, not the median.

> [!MATH] Why the mean minimises MSE and the median minimises MAE
> For a constant prediction \( c \), \( \frac{d}{dc}\sum_i (y_i - c)^2 = -2\sum_i (y_i - c) = 0 \Rightarrow c = \bar{y} \).
> For MAE, \( \frac{d}{dc}\sum_i |y_i - c| = \sum_i -\operatorname{sign}(y_i - c) = \#\{y_i < c\} - \#\{y_i > c\} \). This is zero when as many points lie below \( c \) as above: the median.
> Consequence: on \( y = [1, 2, 3, 100] \), the MSE-optimal constant is 26.5 and the MAE-optimal one is anywhere in \( [2, 3] \). One outlier drags the mean; it barely moves the median.

> [!MATH] R² as a ratio of variances
> Divide numerator and denominator by \( n \): \( R^2 = 1 - \frac{\text{MSE}}{\operatorname{Var}(y)} \). So R² is "how much of the target's variance the model removes". For ordinary least squares with an intercept, evaluated on its own training data, \( R^2 \) also equals the squared correlation between \( y \) and \( \hat{y} \). That identity fails on test data and for other models, which is why test R² can be negative while a squared correlation never is.

## Pitfalls

> [!PITFALL]
> - R² on training data says little about generalisation.
> - RMSE of a log-transformed target is in log units; transform predictions back before reporting.
> - Averages hide segments: check error by region, price band, or time period.
> - Comparing R² across datasets with different target variance: the same RMSE gives a higher R² on a more spread-out target.
> - MAPE with zeros or tiny targets in the data: a single \( y = 0.01 \) can dominate the average.

> [!INTERVIEW]
> Expect "MAE vs RMSE, which would you use and why?" (cost of large errors; mean vs median), "can R² be negative?" (yes, on held-out data), and "how do you evaluate a forecasting model?" (scale-free metrics like MASE against a naive last-value baseline, time-based splits). Mentioning that the metric decides which conditional statistic you are estimating is a strong signal.

> [!DEEP] What experts know about regression metrics
> **Metric = statistic you are estimating.** Squared error elicits the conditional mean \( E[y \mid x] \); absolute error the conditional median; the **pinball (quantile) loss** \( \rho_\tau(r) = \max(\tau r, (\tau - 1) r) \) elicits the \( \tau \)-quantile, which is how prediction intervals are trained with gradient boosting (`loss="quantile"`). A metric is *consistent* for a statistic if that statistic minimises its expected value (Gneiting, 2011). Training with one loss and reporting a metric consistent for another (MSE-trained, judged by MAE on skewed targets) systematically leaves performance on the table.
>
> **Log-scale errors.** RMSLE \( = \sqrt{\frac{1}{n}\sum (\log(1 + \hat{y}_i) - \log(1 + y_i))^2} \) measures *ratio* errors: predicting 110 for 100 costs about the same as 1100 for 1000. It penalises under-prediction slightly more than over-prediction. Training on \( \log y \) with MSE and exponentiating gives the conditional *geometric* mean (median under log-normal noise), which is biased low for the arithmetic mean; multiply by \( e^{\hat{\sigma}^2/2} \) (smearing) if you need the mean.
>
> **Scale-free forecasting metrics.** MAPE is undefined at zero and favours under-forecasts (an under-forecast can at most be 100% wrong, an over-forecast unboundedly). sMAPE patches this but has its own asymmetry. **MASE** (Hyndman and Koehler, 2006) divides MAE by the in-sample MAE of the naive "last value" (or seasonal naive) forecast: MASE < 1 means you beat the naive method, and it works with zeros.
>
> **Adjusted R²** \( = 1 - (1 - R^2)\frac{n - 1}{n - p - 1} \) penalises adding \( p \) features, because in-sample R² can never fall when you add a feature. On a proper held-out set you do not need it.
>
> **Uncertainty.** Report a bootstrap confidence interval for the test metric, and when comparing two models, bootstrap the *difference* on paired samples. A 1% RMSE gain inside the noise band is not a win.

> [!TRY] Compute every metric and meet a negative R²
> ```python
> import numpy as np
> from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score, mean_absolute_percentage_error
> from sklearn.dummy import DummyRegressor
>
> y = np.array([3, 5, 7, 9.0])
> y_hat = np.array([2, 5, 8, 11.0])
> print(mean_absolute_error(y, y_hat), mean_squared_error(y, y_hat),
>       np.sqrt(mean_squared_error(y, y_hat)).round(3), r2_score(y, y_hat),
>       round(mean_absolute_percentage_error(y, y_hat), 3))        # 1.0 1.5 1.225 0.7 0.175
>
> base = DummyRegressor(strategy="mean").fit(np.zeros((4, 1)), y)
> print("baseline R2:", r2_score(y, base.predict(np.zeros((4, 1)))))  # 0.0
> print("negative R2 example:", r2_score(y, [9, 7, 5, 3.0]))          # worse than the mean: -3.0
>
> skewed = np.array([1, 2, 3, 100.0])                                   # mean vs median as best constant
> for c in [np.mean(skewed), np.median(skewed)]:
>     print(c, "MSE", np.mean((skewed - c) ** 2).round(1), "MAE", np.mean(np.abs(skewed - c)).round(2))
> ```
> The mean (26.5) wins on MSE, the median (2.5) wins on MAE. Change the outlier to 1000 and watch only the mean move.

> [!REMEMBER]
> - MAE = typical miss (median-seeking, robust); RMSE ≥ MAE, punishes large misses (mean-seeking).
> - \( R^2 = 1 - \text{MSE}/\operatorname{Var}(y) \): 0 means "no better than the mean", negative is possible on test data.
> - Always report the metric next to a baseline, and pick the metric that matches the real cost of errors.

### Check yourself
- Compute MAE and RMSE for residuals \( [2, -2, 0, 4] \). :: MAE = 8/4 = 2; MSE = 24/4 = 6, RMSE ≈ 2.449.
- What does R² = 0 mean? :: The model is no better than always predicting the mean of the targets.
- Can R² be negative? :: Yes, on held-out data when the model is worse than predicting the mean.
- What does a large gap between RMSE and MAE indicate? :: A few large errors dominate (errors are spread out / outliers).
- Why can MAPE be misleading? :: It explodes when true values are near zero and is asymmetric.
- Which constant prediction minimises MAE, and which minimises MSE? :: The median minimises MAE; the mean minimises MSE.

### Flashcards
- MAE :: Mean absolute error; average miss in target units; robust; minimised by the median.
- RMSE :: Square root of MSE; target units; emphasises large errors; always ≥ MAE.
- R² :: \( 1 - SS_{\text{res}}/SS_{\text{tot}} \): fraction of variance explained relative to the mean baseline.
- MAPE :: Mean absolute percentage error; unstable near zero targets.
- Regression baseline :: Predict the training mean (`DummyRegressor`); compare every model to it.
- Negative R² :: The model is worse than predicting the mean.
- Pinball (quantile) loss :: \( \max(\tau r, (\tau - 1) r) \); minimised by the \( \tau \)-quantile; used for prediction intervals.
- MASE :: MAE divided by the naive last-value forecast's MAE; below 1 beats naive.

# k-nearest neighbours
<!-- mins: 12 | tags: knn, distance, lazy-learning, curse-of-dimensionality -->

> [!TLDR]
> kNN predicts by looking up the k most similar training examples and letting them vote (or averaging their targets). It has no training step, one key knob (k, which trades variance for bias), needs scaled features, and breaks down in high dimensions where "nearest" stops meaning "similar". Its modern form, approximate nearest-neighbour search over embeddings, powers vector databases and RAG.

> [!DEF] k-nearest neighbours (kNN)
> A learning method with no training step beyond storing the data: to predict for a new point it finds the k training examples closest to it by some distance and takes a majority vote of their labels (classification) or the average of their targets (regression).
> *Example:* estimating a flat's rent as the average rent of the 5 most similar flats.

> [!DEF] Euclidean distance
> The ordinary straight-line distance between two points: the square root of the sum of squared differences across all their coordinates (features).
> *Example:* between (1, 2) and (4, 6) it is \( \sqrt{3^2 + 4^2} = 5 \).

> [!DEF] Curse of dimensionality
> The collection of problems that appear as the number of features grows: data becomes sparse, the amount needed to cover the space grows exponentially, and distances between points become nearly equal, so "nearest" stops meaning "similar".
> *Example:* in 10 dimensions, a cube holding 10% of uniformly spread data must span about 80% of every axis.

> [!DEF] Embedding
> A list of numbers (a vector) that represents an item such as a word, image or user, produced by a trained model so that similar items get nearby vectors; it turns "similar meaning" into "small distance".
> *Example:* the vectors for "cat" and "kitten" lie closer together than those for "cat" and "invoice".

## Why this exists

kNN is the simplest possible learning algorithm and a perfect lens on core ideas: distance, the role of \( k \) in the bias-variance trade-off, why scaling matters, and the curse of dimensionality. Its modern descendant, approximate nearest-neighbour search over embeddings, powers vector databases and retrieval-augmented generation (RAG).

## The idea

"Tell me who your neighbours are and I will tell you who you are." To predict for a new point:

1. Compute the distance from the new point to every training point.
2. Take the \( k \) closest.
3. Classification: majority vote of their labels. Regression: average of their targets.

There is no training step beyond storing the data. kNN is a **lazy** (instance-based, non-parametric) learner: all the work happens at prediction time.

> [!ANALOGY]
> Estimating a flat's rent by asking the five most similar flats nearby what they pay. No formula, no model: just "find the closest comparable cases and copy them". That is how estate agents work, and it is kNN.

## Worked example by hand

Training points (2 features): red R1 (1, 1), R2 (2, 2), R3 (3, 1); blue B1 (4, 3), B2 (5, 5). Query Q = (3, 3).

Euclidean distances from Q, \( d(a, b) = \sqrt{\sum_j (a_j - b_j)^2} \):

| Point | Computation | Distance | Class |
|---|---|---|---|
| B1 | \( \sqrt{(4-3)^2 + (3-3)^2} \) | 1.00 | blue |
| R2 | \( \sqrt{(2-3)^2 + (2-3)^2} \) | 1.41 | red |
| R3 | \( \sqrt{(3-3)^2 + (1-3)^2} \) | 2.00 | red |
| R1 | \( \sqrt{4 + 4} \) | 2.83 | red |
| B2 | \( \sqrt{4 + 4} \) | 2.83 | blue |

```diagram
{"type":"plot","title":"kNN vote for the query Q = (3, 3)","x":[0,6],"y":[0,6],"xlabel":"feature 1","ylabel":"feature 2",
 "series":[{"label":"red","points":[[1,1],[2,2],[3,1]]},{"label":"blue","points":[[4,3],[5,5]]},{"label":"query Q","points":[[3,3]]}],
 "marks":[{"at":[3,3],"label":"Q"}],
 "steps":[
  {"note":"Five labelled points and an unlabelled query. Compute the distance to every point."},
  {"series":[{"label":"red","points":[[1,1],[2,2],[3,1]]},{"label":"blue","points":[[4,3],[5,5]]},{"label":"query Q","points":[[3,3]]},{"label":"k = 1 neighbourhood","kind":"line","points":[[4,3],[3.866,3.5],[3.5,3.866],[3,4],[2.5,3.866],[2.134,3.5],[2,3],[2.134,2.5],[2.5,2.134],[3,2],[3.5,2.134],[3.866,2.5],[4,3]]}],"marks":[{"at":[4,3],"label":"B1, d = 1.00"}],"note":"k = 1: the single nearest point is B1 (blue). Predict blue."},
  {"series":[{"label":"red","points":[[1,1],[2,2],[3,1]]},{"label":"blue","points":[[4,3],[5,5]]},{"label":"query Q","points":[[3,3]]},{"label":"k = 3 neighbourhood","kind":"line","points":[[5,3],[4.732,4],[4,4.732],[3,5],[2,4.732],[1.268,4],[1,3],[1.268,2],[2,1.268],[3,1],[4,1.268],[4.732,2],[5,3]]}],"marks":[{"at":[2,2],"label":"R2"},{"at":[3,1],"label":"R3"}],"note":"k = 3: B1, R2 and R3 (radius 2.00) vote 2 red to 1 blue. Predict red."}],
 "caption":"Same data, same query, different k, different answer: k is the key hyperparameter. (Circles look oval because the axes are not to scale.)"}
```

- \( k = 1 \): nearest is B1, predict **blue**.
- \( k = 3 \): B1, R2, R3 is 1 blue vs 2 red, predict **red**.

The prediction depends on \( k \), which is the key hyperparameter.

## Choosing k: bias vs variance

| k | Boundary | Bias / variance |
|---|---|---|
| \( k = 1 \) | jagged boundary that wraps around every noisy point | low bias, high variance (overfit) |
| \( k \) large | very smooth boundary; \( k = n \) predicts the majority class everywhere | high bias (underfit) |

Pick \( k \) by cross-validation. Use odd \( k \) for binary classification to avoid ties. A common refinement is **distance weighting** (`weights="distance"`), where closer neighbours get larger votes.

```diagram
{"type":"plot","title":"Error vs k (400 noisy two-moons points, 5x5-fold CV)","x":[1,151],"y":[0,0.2],"xlabel":"k (number of neighbours)","ylabel":"error rate",
 "series":[{"label":"training error","kind":"line","points":[[1,0],[3,0.087],[5,0.096],[9,0.112],[15,0.113],[25,0.113],[35,0.114],[51,0.112],[75,0.126],[101,0.137],[151,0.171]]},
 {"label":"cross-validated error","kind":"line","points":[[1,0.172],[3,0.138],[5,0.137],[9,0.125],[15,0.122],[25,0.118],[35,0.118],[51,0.115],[75,0.129],[101,0.139],[151,0.174]]}],
 "marks":[{"x":51,"label":"best k ≈ 25–51"}],
 "caption":"k = 1 has zero training error and the worst validation error; very large k underfits and both errors rise together."}
```

> [!KEY]
> \( k \) is a smoothing knob. Small \( k \) trusts individual points (variance); large \( k \) averages over a wide area (bias). The effective number of parameters of kNN is roughly \( n/k \).

## Distance metrics

> [!DEF] Cosine similarity
> A similarity measure between two vectors equal to the cosine of the angle between them, \( \frac{a \cdot b}{\lVert a \rVert \lVert b \rVert} \): 1 when they point the same way, 0 when perpendicular, regardless of their lengths. Cosine distance is \( 1 - \) cosine similarity.
> *Example:* (1, 1) and (3, 3) have cosine similarity 1 even though their Euclidean distance is about 2.83.

- **Euclidean** (L2): the default straight-line distance.
- **Manhattan** (L1): sum of absolute differences; less dominated by one large difference.
- **Cosine distance** (\( 1 - \cos\theta \), with \( \cos\theta = \frac{a \cdot b}{\lVert a \rVert \lVert b \rVert} \)): for text and embeddings, where direction matters more than length.

## Scaling is mandatory

Distances add up differences across features. If income ranges over 100,000s and age over tens, income completely dominates and age is ignored. Standardise features first.

> [!EXAMPLE]
> Two customers differ by 10 years of age and by ₹1,000 of income. Unscaled, the distance is \( \sqrt{10^2 + 1000^2} \approx 1000.05 \): age contributes 0.005%. After standardising (age std 12, income std 40,000) the differences become 0.83 and 0.025, and age now dominates, as it should here.

## The curse of dimensionality

In high dimensions, distances stop being informative: the nearest and farthest points end up at almost the same distance, and you need exponentially more data to fill the space. Intuition: to capture 10% of uniformly spread data in a cube, in 1-D you need 10% of the range; in 10-D you need \( 0.1^{1/10} \approx 80\% \) of the range along *each* axis. "Neighbours" are no longer local.

```diagram
{"type":"plot","title":"Edge length of a sub-cube holding 10% of uniform data","x":[1,50],"y":[0,1],"xlabel":"dimension d","ylabel":"fraction of each axis needed",
 "series":[{"label":"0.1^(1/d)","fn":"0.1^(1/x)"}],
 "marks":[{"at":[10,0.794],"label":"d = 10: 79% of every axis"},{"at":[2,0.316],"label":"d = 2: 32%"}],
 "caption":"In high dimensions a neighbourhood that holds 10% of the data spans almost the whole range of every feature: it is not local any more."}
```

Practical consequence: kNN works on low to moderate dimensions, or on learned embeddings where distances are meaningful by design.

> [!MATH] Distance concentration
> For \( n \) points with i.i.d. uniform coordinates in \( [0, 1]^d \) and a random query, the relative contrast \( \frac{d_{\max} - d_{\min}}{d_{\min}} \) shrinks towards 0 as \( d \) grows (Beyer et al., 1999). A quick simulation with 1000 points: about 66 at \( d = 2 \), 2.1 at \( d = 10 \), 0.45 at \( d = 100 \), 0.14 at \( d = 1000 \). Reason: the squared distance is a sum of \( d \) independent terms, so its mean grows like \( d \) while its standard deviation grows like \( \sqrt{d} \); relative spread falls like \( 1/\sqrt{d} \).

## Cost

> [!DEF] Approximate nearest neighbour search (ANN)
> A family of index structures and algorithms that find points very likely to be among the nearest to a query, without comparing against every stored point; they give up a little accuracy (occasionally missing a true neighbour) for search that is orders of magnitude faster.
> *Example:* an HNSW index in a vector database returning the 10 closest embeddings out of 100 million in a few milliseconds.

Training: \( O(1) \) (store data). Prediction: \( O(n \cdot d) \) per query by brute force, slow for large \( n \). Speed-ups: KD-trees and ball trees for low dimensions; **approximate nearest neighbour** indexes (HNSW graphs, FAISS, ScaNN) for high-dimensional embeddings, trading a little accuracy for huge speed. These are what vector databases implement.

## Strengths and weaknesses

Strengths: no training, naturally multi-class, adapts to complex boundaries, easy to explain ("these 5 similar cases were...").

Weaknesses: slow and memory-heavy at prediction, needs scaling, suffers in high dimensions, sensitive to irrelevant features, and has no model to inspect.

> [!PITFALL]
> - Forgetting to scale, or fitting the scaler on all data before the split (leakage).
> - Even \( k \) in binary problems: ties get broken arbitrarily.
> - Adding many irrelevant features: each one adds noise to every distance. Feature selection or metric learning helps.
> - Using kNN as-is on raw high-dimensional data (pixels, bag-of-words) instead of on embeddings.

> [!INTERVIEW]
> Common prompts: "walk through kNN on this small dataset", "how does k affect bias and variance?", "why must you scale?", "what is the curse of dimensionality?", and "how would you find nearest neighbours among 100 million embeddings?" (ANN index such as HNSW or IVF-PQ in FAISS; mention the recall/latency trade-off).

> [!DEEP] What experts know about nearest neighbours
> **Cover–Hart bound (1967).** As \( n \to \infty \), the 1-NN error rate is at most twice the Bayes error \( R^* \) (more precisely \( R^* \le R_{1NN} \le 2R^*(1 - R^*) \) for two classes). With \( k \to \infty \) and \( k/n \to 0 \), kNN is **universally consistent**: it converges to the Bayes-optimal classifier for any distribution (Stone, 1977). No other algorithm in this course has a guarantee that simple, and none pays such a high price in data for it in high dimensions.
>
> **kNN as a density/probability estimator.** The fraction of the \( k \) neighbours with label \( c \) estimates \( P(y = c \mid x) \). The rate at which it converges depends on dimension: for smooth targets the mean squared error of kNN regression (Lipschitz target, best \( k \)) falls like \( n^{-2/(d + 2)} \). At \( d = 2 \) that is \( n^{-1/2} \); at \( d = 20 \) it is \( n^{-1/11} \), so halving the squared error needs about \( 2^{11} \approx 2000 \) times more data. This is the curse of dimensionality quantified.
>
> **Why it still works on real data.** Real data lies near low-dimensional manifolds (images of faces are not uniform in pixel space). The rate depends on this *intrinsic* dimension, not the ambient one. Learned embeddings are trained precisely so that Euclidean or cosine distance reflects semantic similarity, which is why kNN over embeddings (retrieval, recommendation, few-shot classification) works so well.
>
> **Metric learning.** Instead of fixing Euclidean distance, learn a Mahalanobis distance \( d_M(a, b) = \sqrt{(a - b)^\top M (a - b)} \) with \( M = L^\top L \), i.e. Euclidean distance after a learned linear map \( L \). NCA (Goldberger et al., 2004) and LMNN (Weinberger and Saul, 2009) optimise \( L \) for kNN accuracy; contrastive and triplet losses are the deep-learning version.
>
> **ANN in one paragraph.** HNSW (Malkov and Yashunin, 2016) builds a multi-layer proximity graph and does greedy search from a coarse layer down, giving roughly logarithmic query time with recall above 0.95. IVF partitions space with k-means and searches only the nearest few cells; product quantisation (PQ) compresses vectors into short codes so billions fit in RAM. You tune the recall/latency trade-off with parameters like `efSearch` or `nprobe`.

> [!TRY] The hand example, then scaling and k on real data
> ```python
> import numpy as np
> from sklearn.neighbors import KNeighborsClassifier
> from sklearn.datasets import load_wine
> from sklearn.model_selection import cross_val_score
> from sklearn.pipeline import make_pipeline
> from sklearn.preprocessing import StandardScaler
>
> # Hand example
> X = np.array([[1, 1], [2, 2], [3, 1], [4, 3], [5, 5]])
> y = np.array(["red", "red", "red", "blue", "blue"])
> q = np.array([3, 3])
> d = np.linalg.norm(X - q, axis=1)                  # distances to every point
> order = np.argsort(d)
> print(d.round(2), y[order[:1]], y[order[:3]])      # k=1 -> blue; k=3 -> blue, red, red (majority red)
>
> # Scaling matters: wine features have very different ranges
> Xw, yw = load_wine(return_X_y=True)
> raw = cross_val_score(KNeighborsClassifier(5), Xw, yw, cv=5).mean()
> scaled = cross_val_score(make_pipeline(StandardScaler(), KNeighborsClassifier(5)), Xw, yw, cv=5).mean()
> print(f"unscaled {raw:.3f}  scaled {scaled:.3f}")  # scaling gives a large jump
>
> for k in [1, 5, 15, 51]:
>     s = cross_val_score(make_pipeline(StandardScaler(), KNeighborsClassifier(k)), Xw, yw, cv=5).mean()
>     print(k, round(s, 3))
>
> rng = np.random.default_rng(0)                     # distance concentration
> for dim in [2, 10, 100, 1000]:
>     P = rng.random((1000, dim)); dist = np.linalg.norm(P - rng.random(dim), axis=1)
>     print(dim, "relative contrast", round((dist.max() - dist.min()) / dist.min(), 3))
> ```

> [!REMEMBER]
> - kNN = store the data; predict by vote/average of the k nearest. Small k overfits, large k underfits; choose k by CV.
> - Always scale features: distances add up raw differences.
> - In high dimensions distances concentrate; use kNN on low-dimensional data or learned embeddings, with ANN indexes at scale.

### Check yourself
- In the worked example, why does k = 1 predict blue but k = 3 red? :: The single nearest point is blue, but two of the three nearest are red.
- What happens with k = 1 and with very large k? :: k = 1 overfits (high variance); very large k underfits, approaching the majority class.
- Why must features be scaled for kNN? :: Distances sum across features, so features with large ranges dominate.
- What is the curse of dimensionality for kNN? :: In high dimensions all points become nearly equidistant, so nearest neighbours stop being meaningful.
- What is the prediction cost of brute-force kNN? :: \( O(n \cdot d) \) per query.

### Flashcards
- kNN algorithm :: Find the k closest training points; vote (classification) or average (regression).
- Lazy learner :: Stores data at training time; computation happens at prediction time.
- Effect of k :: Small k: low bias, high variance; large k: high bias, low variance.
- Distance-weighted kNN :: Closer neighbours get larger votes.
- Curse of dimensionality :: In high dimensions distances concentrate and data becomes sparse.
- Approximate nearest neighbour :: Indexes like HNSW/FAISS trade slight accuracy for fast search over embeddings.
- Cover–Hart bound :: Asymptotically, 1-NN error is at most twice the Bayes error.
- Metric learning :: Learn a linear map (Mahalanobis distance) so that kNN distances reflect labels.

# Decision trees
<!-- mins: 16 | tags: decision-trees, gini, entropy, information-gain, cart, pruning -->

> [!TLDR]
> A decision tree is a learned flowchart: each node asks "is feature j ≤ threshold?", each leaf predicts a class or a mean. It is grown greedily, at every node picking the split that most reduces **impurity** (Gini, entropy, or variance). Trees are readable and need no scaling, but a single deep tree memorises noise (high variance), which is exactly what random forests and boosting fix.

> [!DEF] Decision tree
> A model shaped like a flowchart: each internal node tests one feature against a threshold ("is income > 50k?"), each branch is an answer, and each leaf gives a prediction, the majority class or the average target of the training examples that reach it.
> *Example:* "income > 50k? yes, then debt ratio > 0.4? no, then approve."

> [!DEF] Gini impurity
> A measure of how mixed the classes in a tree node are, \( 1 - \sum_k p_k^2 \) where \( p_k \) is the fraction of class k; it is the chance that two labels drawn at random (with replacement) from the node differ. 0 means a pure node.
> *Example:* a node with 4 yes and 1 no has Gini \( 1 - (0.8^2 + 0.2^2) = 0.32 \).

> [!DEF] Entropy
> A measure of uncertainty in a probability distribution, \( -\sum_k p_k \log_2 p_k \) bits: 0 when one outcome is certain, maximal when all outcomes are equally likely. In trees it measures how mixed a node's classes are.
> *Example:* a fair coin has entropy 1 bit; a node with 4 yes and 1 no has about 0.72 bits.

> [!DEF] Information gain
> How much a split reduces impurity: the parent node's impurity minus the average impurity of its children, each weighted by the fraction of samples it receives. Trees choose the split with the largest gain.
> *Example:* parent Gini 0.5, children 0.32 and 0.32 of equal size: gain \( 0.5 - 0.32 = 0.18 \).

## Why this exists

Decision trees are the building block of the strongest methods for tabular data (random forests, gradient boosting). On their own they are interpretable: a tree is a flowchart you can read. Understanding how a tree picks a split (impurity and information gain) is a classic interview exercise.

## The idea: twenty questions

A tree asks a sequence of yes/no questions about features, each narrowing down the answer.

```diagram
{"type":"tree","title":"A loan decision tree","root":{"id":"r","label":"income > 50k?","children":[
  {"id":"a","label":"age < 25?","edge":"no","children":[{"id":"l1","label":"reject","edge":"yes"},{"id":"l2","label":"review","edge":"no"}]},
  {"id":"d","label":"debt > 0.4?","edge":"yes","children":[{"id":"l3","label":"review","edge":"yes"},{"id":"l4","label":"approve","edge":"no","hl":true}]}]},
 "caption":"Internal nodes test one feature against a threshold; leaves hold the prediction."}
```

Each internal node tests one feature against a threshold. Each leaf holds a prediction: the majority class (classification) or the mean target (regression) of the training samples that reach it.

The boundary this creates is made of axis-aligned rectangles:

```diagram
{"type":"plot","title":"A depth-2 tree carves the plane into rectangles","x":[0,10],"y":[0,6],"xlabel":"x1","ylabel":"x2",
 "series":[{"label":"class A","points":[[1,1],[2,2],[3,1.5],[4,2.5],[1.5,2.8],[6,1],[7,4],[8,2],[9,5],[6.5,5.2],[8.5,3.5],[7.5,1.5]]},
 {"label":"class B","points":[[1,4],[2,5],[3,4.5],[4,3.8],[1.5,5.5],[3.5,5.2]]},
 {"label":"split 2: x2 > 3 (left region only)","kind":"line","points":[[0,3],[5,3]]}],
 "marks":[{"x":5,"label":"split 1: x1 > 5"}],
 "caption":"Every boundary is parallel to an axis; a diagonal boundary would need a staircase of many splits."}
```

> [!ANALOGY]
> A tree is the game of twenty questions played by a greedy player: at each turn they ask whichever single question splits the remaining possibilities most cleanly, without planning ahead.

## How to choose a split: impurity

A good split produces children that are **purer** (more dominated by one class) than the parent. Two common impurity measures for a node with class proportions \( p_k \):

$$
\text{Gini} = 1 - \sum_k p_k^2 \qquad\qquad \text{Entropy} = -\sum_k p_k \log_2 p_k
$$

| Measure | Pure node | 50/50 binary node |
|---|---|---|
| Gini | 0 | 0.5 |
| Entropy | 0 | 1 bit |

**Information gain** = parent impurity minus the weighted average impurity of the children (weighted by the fraction of samples in each child). The tree picks the split with the largest gain:

$$
\text{Gain} = I(\text{parent}) - \frac{n_L}{n} I(L) - \frac{n_R}{n} I(R)
$$

where \( I \) is the impurity, \( n_L, n_R \) the sample counts in the left and right child, and \( n = n_L + n_R \).

```diagram
{"type":"plot","title":"Impurity of a binary node vs class-1 proportion p","x":[0.001,0.999],"y":[0,1.05],"xlabel":"p","ylabel":"impurity",
 "series":[{"label":"entropy (bits)","fn":"-(x*log2(x)+(1-x)*log2(1-x))"},{"label":"Gini 2p(1−p)","fn":"2*x*(1-x)"},{"label":"misclassification min(p, 1−p)","fn":"min(x,1-x)","style":"dashed"}],
 "marks":[{"x":0.5,"label":"maximally mixed"}],
 "caption":"Gini and entropy are strictly concave, so any split that changes the proportions gains something; misclassification error is flat-sided and often reports zero gain for useful splits."}
```

## Worked example

10 samples: 5 yes, 5 no. Parent Gini \( = 1 - (0.5^2 + 0.5^2) = 0.5 \). Parent entropy = 1 bit.

**Split A** sends 5 samples left (4 yes, 1 no) and 5 right (1 yes, 4 no).

- Gini left \( = 1 - (0.8^2 + 0.2^2) = 1 - 0.68 = 0.32 \); Gini right \( = 0.32 \).
- Weighted \( = 0.5 \cdot 0.32 + 0.5 \cdot 0.32 = 0.32 \); gain \( = 0.5 - 0.32 = 0.18 \).
- Entropy left \( = -(0.8 \log_2 0.8 + 0.2 \log_2 0.2) = 0.722 \); right \( = 0.722 \); weighted 0.722; gain \( = 1 - 0.722 = 0.278 \).

**Split B** sends 3 left (3 yes, 0 no) and 7 right (2 yes, 5 no).

- Gini left \( = 0 \) (pure).
- Gini right \( = 1 - ((2/7)^2 + (5/7)^2) = 1 - (4 + 25)/49 = 20/49 = 0.408 \).
- Weighted \( = 0.3 \cdot 0 + 0.7 \cdot 0.408 = 0.286 \); gain \( = 0.5 - 0.286 = 0.214 \).
- Entropy right \( = -(\tfrac{2}{7} \log_2 \tfrac{2}{7} + \tfrac{5}{7} \log_2 \tfrac{5}{7}) = 0.863 \); weighted \( = 0.7 \cdot 0.863 = 0.604 \); gain \( = 1 - 0.604 = 0.396 \).

```diagram
{"type":"matrix","title":"Gini calculation for both candidate splits","rows":["A: left","A: right","B: left","B: right"],"cols":["yes","no","share of n","Gini","weighted"],"digits":3,
 "values":[[4,1,0.5,0.32,0.16],[1,4,0.5,0.32,0.16],[3,0,0.3,0,0],[2,5,0.7,0.408,0.286]],"hl":[[2,3],[3,4]],
 "caption":"Split A: weighted Gini 0.32 (gain 0.18). Split B: 0 + 0.286 = 0.286 (gain 0.214). B wins because it creates a perfectly pure child."}
```

Split B wins under both measures: a perfectly pure child is valuable. Gini and entropy almost always agree; Gini is slightly cheaper (no logarithm) and is scikit-learn's default.

## Building the tree

> [!DEF] Greedy algorithm
> An algorithm that builds a solution step by step, always taking the option that looks best right now and never revisiting earlier choices; it is fast but can miss the overall best solution.
> *Example:* a tree picking the single best split at each node without checking whether a worse split now would enable better splits later.

The algorithm (CART) is **greedy and recursive**:

```text
build(node):
    if stopping condition: make a leaf
    for each feature, for each candidate threshold (midpoints between sorted values):
        compute the information gain
    apply the best split; build(left child); build(right child)
```

Greedy means it picks the best split now, without lookahead, so it is not guaranteed to find the best overall tree (that problem is NP-hard).

Here is the real tree scikit-learn grows on the iris flowers (105 training samples, 3 species) with `max_depth=2`:

```diagram
{"type":"tree","title":"Growing a tree on iris, one greedy split at a time","root":{"id":"root","label":"all 105 flowers","sub":"35/35/35, Gini 0.667","children":[
  {"id":"set","label":"setosa","sub":"35/0/0, Gini 0","edge":"petal width ≤ 0.8"},
  {"id":"mid","label":"70 flowers","sub":"0/35/35, Gini 0.5","edge":"> 0.8","children":[
    {"id":"ver","label":"versicolor","sub":"0/34/3, Gini 0.149","edge":"≤ 1.75"},
    {"id":"vir","label":"virginica","sub":"0/1/32, Gini 0.059","edge":"> 1.75"}]}]},
 "steps":[
  {"hl":["root"],"dim":["set","mid","ver","vir"],"note":"Root: three equal classes, Gini 1 − 3·(1/3)² = 0.667. Try every feature and threshold."},
  {"hl":["set","mid"],"dim":["ver","vir"],"labels":{"root":"petal width ≤ 0.8?"},"note":"Best split isolates setosa perfectly: weighted Gini (35·0 + 70·0.5)/105 = 0.333, gain 0.333."},
  {"hl":["ver","vir"],"ok":["set"],"labels":{"root":"petal width ≤ 0.8?","mid":"petal width ≤ 1.75?"},"note":"Recurse on the impure child: the best split leaves only 4 mistakes. Depth limit reached; leaves predict their majority."}],
 "caption":"Counts are setosa/versicolor/virginica. The same greedy rule is applied at every node."}
```

**Regression trees** use the same procedure with variance (MSE) as impurity: choose the split that most reduces the squared error, and predict the mean in each leaf.

> [!MATH] The regression split criterion
> For a node with targets \( y_i \) and mean \( \bar{y} \), impurity is \( \frac{1}{n}\sum_i (y_i - \bar{y})^2 \). A split into \( L \) and \( R \) is scored by
> $$ \Delta = \sum_{i \in \text{node}} (y_i - \bar{y})^2 - \sum_{i \in L} (y_i - \bar{y}_L)^2 - \sum_{i \in R} (y_i - \bar{y}_R)^2 = \frac{n_L n_R}{n} (\bar{y}_L - \bar{y}_R)^2 $$
> The right-hand form shows what the tree is looking for: two big groups with very different means. Example: \( y = [1, 2, 9, 10] \) split as \( \{1, 2\}, \{9, 10\} \): \( \Delta = \frac{2 \cdot 2}{4}(1.5 - 9.5)^2 = 64 \), which is the total sum of squares 65 minus the 1 that remains.

## Overfitting and how to control it

An unrestricted tree keeps splitting until every leaf is pure, memorising the training set (training accuracy 100%). Controls (hyperparameters):

- `max_depth`: limit the number of questions.
- `min_samples_leaf`: each leaf must have at least this many samples.
- `min_samples_split`, `max_leaf_nodes`, `min_impurity_decrease`.
- Cost-complexity pruning (`ccp_alpha`): grow fully, then cut back branches that do not pay for themselves.

> [!DEF] Pruning
> Simplifying a fully grown decision tree by removing branches whose extra accuracy does not justify their size; cost-complexity pruning removes them when training error + \( \alpha \) × number of leaves gets smaller, with \( \alpha \) chosen by cross-validation.

Single trees are **high-variance**: small changes in the data can produce a completely different tree. This instability is exactly what ensembles fix.

> [!KEY]
> Depth is the capacity knob. A depth-\( D \) tree has at most \( 2^D \) leaves and can model interactions of up to \( D \) features. Too shallow underfits; fully grown memorises.

## Strengths and weaknesses

Strengths: interpretable; no feature scaling needed; handles mixed feature types and non-linear interactions; fast prediction; feature importance for free.

Weaknesses: high variance; axis-aligned boundaries approximate a diagonal line with a staircase; piecewise-constant predictions cannot extrapolate beyond the training range; greedy.

## Feature importance

> [!DEF] Permutation importance
> A model-agnostic measure of how much a model relies on a feature: randomly shuffle that feature's values in a validation set, breaking its link to the target, and measure how much the model's score drops.
> *Example:* accuracy falls from 0.90 to 0.72 when "income" is shuffled, so its permutation importance is 0.18.

Impurity-based importance: total gain contributed by each feature across all splits, normalised to sum to 1. Caveat: biased towards high-cardinality features (many unique values offer many split points). Permutation importance (shuffle a feature and measure the drop in validation score) is more reliable. The lesson "Interpreting models: feature importance, SHAP, partial dependence" goes deeper.

> [!PITFALL]
> - Reading an unpruned tree's 100% training accuracy as skill.
> - Trusting a single tree's structure as "the" explanation: resample the data and the top split may change.
> - Expecting a tree to extrapolate: a regression tree trained on house sizes up to 200 m² predicts the same value for 300 m² as for 200 m².
> - Using impurity importance to rank an ID-like feature: it offers many thresholds, so it looks important even when it is noise.

> [!INTERVIEW]
> Expect to compute Gini or entropy for a split by hand, and questions like "how does a tree decide where to split?", "why do trees overfit and how do you stop it?", and "do trees need feature scaling?" (no). A follow-up for strong candidates: "why Gini or entropy rather than misclassification rate for growing?" (they are strictly concave, so they reward any split that makes children purer; misclassification often shows zero gain).

> [!DEEP] What experts know about trees
> **Cost-complexity pruning** (Breiman et al., 1984). For a subtree \( T \) with \( |T| \) leaves and training error \( R(T) \), minimise \( R_\alpha(T) = R(T) + \alpha |T| \). As \( \alpha \) rises from 0, the optimal subtree shrinks through a *nested* sequence that can be computed exactly by "weakest-link" pruning: repeatedly collapse the internal node with the smallest \( \frac{R(\text{node as leaf}) - R(\text{subtree})}{|\text{subtree}| - 1} \). Choose \( \alpha \) by cross-validation (`cost_complexity_pruning_path` in scikit-learn). Pruning a fully grown tree beats early stopping because a weak split can enable a strong one below it (XOR is the classic case: no single split helps, two together are perfect).
>
> **Why concave impurities.** Gini and entropy are strictly concave in \( p \), so the weighted average of children's impurity is strictly below the parent's whenever the children's proportions differ (Jensen). Misclassification error is piecewise linear and can show zero gain. Gini is the expected error of a classifier that guesses labels at random according to the node's proportions; entropy-based gain is the mutual information between the split and the label, and equals the drop in training log loss of the leaf-probability model.
>
> **Cost of finding splits.** Sorting each feature once lets every threshold be scanned with running counts: \( O(n d \log n) \) for the root. Histogram methods (LightGBM, `HistGradientBoosting`) bin features into ~256 buckets and scan bins instead: \( O(n d) \) and cache-friendly. A categorical feature with \( q \) levels has \( 2^{q-1} - 1 \) binary partitions, but for binary classification and regression, sorting levels by their mean target and scanning gives the optimal partition in \( O(q \log q) \) (Fisher, 1958; Breiman et al.).
>
> **Missing values.** CART uses *surrogate splits* (backup features that mimic the primary split); XGBoost and LightGBM learn a default direction per node by trying both; scikit-learn trees (1.3+) also send NaNs to the side that improves the criterion.
>
> **Instability, quantified.** Because each split depends on all splits above it, a small perturbation near the root changes the entire subtree. This high variance is not a bug to fix within one tree; it is the raw material bagging averages away. Oblique trees (splits on linear combinations of features) and model trees (linear models in leaves) trade interpretability for smoother boundaries.
>
> **Optimal trees.** Mixed-integer and branch-and-bound methods (Bertsimas and Dunn, 2017; GOSDT, 2020) now find provably optimal sparse trees for moderate data. They help most when you need a small interpretable tree; for accuracy, ensembles of greedy trees still win.

> [!TRY] Gini by hand, then depth vs generalisation on iris
> ```python
> import numpy as np
> from sklearn.datasets import load_iris
> from sklearn.tree import DecisionTreeClassifier, export_text
> from sklearn.model_selection import train_test_split
>
> def gini(counts):
>     p = np.array(counts) / sum(counts)
>     return round(1 - np.sum(p ** 2), 3)
> print(gini([5, 5]), gini([4, 1]), gini([2, 5]), gini([3, 0]))   # 0.5 0.32 0.408 0.0
>
> X, y = load_iris(return_X_y=True)
> names = ["sepal_len", "sepal_wid", "petal_len", "petal_wid"]
> X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.3, random_state=0, stratify=y)
>
> for depth in [1, 2, 3, None]:                       # None = grow until pure
>     t = DecisionTreeClassifier(max_depth=depth, random_state=0).fit(X_tr, y_tr)
>     print(depth, "train", round(t.score(X_tr, y_tr), 3), "test", round(t.score(X_te, y_te), 3))
>
> tree = DecisionTreeClassifier(max_depth=2, random_state=0).fit(X_tr, y_tr)
> print(export_text(tree, feature_names=names))       # the learned flowchart
> print(dict(zip(names, tree.feature_importances_.round(3))))
>
> path = DecisionTreeClassifier(random_state=0).cost_complexity_pruning_path(X_tr, y_tr)
> print("candidate ccp_alphas:", path.ccp_alphas.round(4))   # pick one by cross-validation
> ```
> The depth-2 tree is the one drawn above (both splits use petal width). Then try `DecisionTreeRegressor` on `y = [1, 2, 9, 10]` with `x = [1, 2, 3, 4]` and check that the first split is between 2 and 3.

> [!REMEMBER]
> - A split is chosen greedily to maximise impurity reduction: Gini \( 1 - \sum p_k^2 \), entropy \( -\sum p_k \log_2 p_k \), or variance for regression.
> - Unrestricted trees memorise; control depth, leaf size, or prune with \( \alpha |T| \).
> - Trees need no scaling and capture interactions, but are high-variance and cannot extrapolate.

### Check yourself
- Compute the Gini impurity of a node with 6 of class A and 2 of class B. :: \( 1 - (0.75^2 + 0.25^2) = 1 - 0.625 = 0.375 \).
- What is information gain? :: Parent impurity minus the sample-weighted average impurity of the children.
- Why is tree building called greedy? :: It chooses the best split at each node without looking ahead to future splits.
- Name three hyperparameters that limit overfitting in a tree. :: `max_depth`, `min_samples_leaf`, `ccp_alpha` (also `max_leaf_nodes`, `min_samples_split`).
- What impurity do regression trees use, and what does a leaf predict? :: Variance / MSE; the mean target of the samples in the leaf.

### Flashcards
- Gini impurity :: \( 1 - \sum_k p_k^2 \); 0 for a pure node, 0.5 for a 50/50 binary node.
- Entropy (trees) :: \( -\sum_k p_k \log_2 p_k \); 0 pure, 1 bit for a 50/50 binary node.
- Information gain :: Impurity reduction from a split, weighting children by sample count.
- CART :: Greedy, recursive binary splitting on feature thresholds.
- Tree overfitting :: Unrestricted trees grow pure leaves and memorise; limit depth or leaf size, or prune.
- Trees and scaling :: No scaling needed; splits depend only on the order of values.
- Tree weakness :: High variance and unstable; cannot extrapolate beyond the training range.
- Impurity importance caveat :: Biased towards high-cardinality features; prefer permutation importance.
- Cost-complexity pruning :: Minimise \( R(T) + \alpha|T| \); choose \( \alpha \) by cross-validation.
- Regression split gain :: \( \frac{n_L n_R}{n}(\bar{y}_L - \bar{y}_R)^2 \): big groups with very different means.

# Ensembles 1: bagging and random forests
<!-- mins: 14 | tags: ensembles, bagging, random-forest, bootstrap, oob -->

> [!TLDR]
> Bagging trains many deep trees on bootstrap resamples of the data and averages them: each tree is noisy, the average is not. Averaging only helps as much as the trees disagree, so a **random forest** also shows each split a random subset of features, decorrelating the trees. The result is a strong, low-tuning default for tabular data, with a free out-of-bag validation score.

> [!DEF] Ensemble
> A model made of several trained models whose predictions are combined, by voting, averaging or adding, so that their individual errors partly cancel and the combination is more accurate than any single member.
> *Example:* averaging the predictions of 300 decision trees.

> [!DEF] Bootstrap sample
> A resampled dataset of the same size as the original, made by drawing rows at random with replacement, so some rows appear several times and about 37% do not appear at all.
> *Example:* from rows 0-9, a bootstrap might be [3, 7, 3, 0, 9, 5, 7, 1, 3, 8].

> [!DEF] Bagging (bootstrap aggregating)
> An ensemble method that trains many copies of the same kind of model, each on a different bootstrap sample of the training data, and combines them by majority vote or averaging; it mainly reduces variance.

> [!DEF] Random forest
> An ensemble of deep decision trees, each trained on a bootstrap sample and allowed to consider only a random subset of features at every split, with predictions combined by vote or average; the feature randomness makes the trees disagree more, so averaging cancels more of their errors.
> *Example:* 500 trees, each split choosing among a random 5 of 30 features.

## Why this exists

A single deep decision tree has low bias but very high variance: retrain it on slightly different data and you get a different tree. If you could average many such trees, the noise would cancel while the signal remains. That is bagging, and random forests add one trick that makes it work much better. Random forests are a robust, low-tuning default for tabular data.

## Wisdom of the crowd

Ask one person to guess the number of sweets in a jar and they may be far off. Average 500 independent guesses and the average is often remarkably close. Individual errors cancel, provided they are not all wrong in the same way.

> [!ANALOGY]
> Asking 500 strangers beats asking one, but asking 500 people who all read the same wrong newspaper article does not. Diversity of errors is what makes a crowd wise, and a random forest manufactures diversity on purpose.

The maths: averaging \( n \) models, each with variance \( \sigma^2 \) and pairwise correlation \( \rho \):

$$
\operatorname{Var}\!\left(\frac{1}{n}\sum_{b=1}^n f_b\right) = \rho\,\sigma^2 + \frac{1 - \rho}{n}\,\sigma^2
$$

As \( n \) grows, the second term vanishes, but the first term \( \rho\sigma^2 \) remains. So **averaging helps only as much as the models are decorrelated**. Ten copies of the same tree (\( \rho = 1 \)) give no benefit.

```diagram
{"type":"plot","title":"Variance of an average of n models (σ² = 1)","x":[1,100],"y":[0,1],"xlabel":"number of trees n","ylabel":"variance of the average",
 "series":[{"label":"ρ = 0.6 (bagged trees, strong feature)","fn":"0.6+0.4/x"},{"label":"ρ = 0.3","fn":"0.3+0.7/x"},{"label":"ρ = 0.1 (random forest)","fn":"0.1+0.9/x"},{"label":"ρ = 0 (independent)","fn":"1/x","style":"dashed"}],
 "marks":[{"y":0.1,"label":"floor ρσ²"}],
 "caption":"More trees only remove the (1 − ρ)/n term; the floor ρσ² is set by how correlated the trees are."}
```

> [!MATH] Deriving the variance of an average
> Let \( \bar{f} = \frac{1}{n}\sum_b f_b \) with \( \operatorname{Var}(f_b) = \sigma^2 \) and \( \operatorname{Cov}(f_b, f_c) = \rho\sigma^2 \) for \( b \ne c \). Then
> $$ \operatorname{Var}(\bar{f}) = \frac{1}{n^2}\Big(\sum_b \operatorname{Var}(f_b) + \sum_{b \ne c} \operatorname{Cov}(f_b, f_c)\Big) = \frac{1}{n^2}\big(n\sigma^2 + n(n-1)\rho\sigma^2\big) = \rho\sigma^2 + \frac{1-\rho}{n}\sigma^2 $$
> Averaging leaves the bias unchanged (the mean of identically distributed trees is the mean of one tree), so the whole gain is in variance.

## Bagging (bootstrap aggregating)

To get different trees from one dataset:

1. Draw a **bootstrap sample**: \( n \) samples drawn *with replacement* from the \( n \) training samples. Some appear multiple times, others not at all; on average about 63.2% of unique samples appear (\( 1 - 1/e \)).
2. Train a deep tree on it.
3. Repeat \( B \) times (e.g. 100–500 trees).
4. Predict by majority vote (classification) or average (regression).

```diagram
{"type":"flow","title":"Bagging","gap":[180,80],"nodes":[
 {"id":"d","label":"Training data","sub":"n rows","kind":"store","col":0,"row":1},
 {"id":"b1","label":"Bootstrap 1 → tree 1","col":1,"row":0},
 {"id":"b2","label":"Bootstrap 2 → tree 2","col":1,"row":1},
 {"id":"bB","label":"Bootstrap B → tree B","col":1,"row":2},
 {"id":"v","label":"Vote / average","sub":"prediction","col":2,"row":1,"hl":true}],
 "edges":[{"from":"d","to":"b1","label":"resample"},{"from":"d","to":"b2"},{"from":"d","to":"bB","style":"dashed"},{"from":"b1","to":"v"},{"from":"b2","to":"v"},{"from":"bB","to":"v","style":"dashed"}],
 "caption":"Trees are trained independently, so this parallelises perfectly across cores."}
```

```diagram
{"type":"array","title":"One bootstrap sample of 10 rows","rows":[{"label":"rows","cells":[0,1,2,3,4,5,6,7,8,9]},{"label":"drawn","cells":[3,7,3,0,9,5,7,1,3,8]}],
 "steps":[
  {"note":"Draw 10 row indices uniformly with replacement."},
  {"rows":[{"label":"rows","cells":[0,1,2,3,4,5,6,7,8,9],"ok":[0,1,3,5,7,8,9]},{"label":"drawn","cells":[3,7,3,0,9,5,7,1,3,8],"hl":[0,2,8]}],"note":"Row 3 appears three times and row 7 twice: 7 unique rows (70%, close to the 63.2% average)."},
  {"rows":[{"label":"rows","cells":[0,1,2,3,4,5,6,7,8,9],"ok":[0,1,3,5,7,8,9],"bad":[2,4,6]},{"label":"drawn","cells":[3,7,3,0,9,5,7,1,3,8]}],"note":"Rows 2, 4 and 6 were never drawn: they are out-of-bag for this tree and can validate it."}]}
```

> [!MATH] Why 63.2%
> A given row is missed by one draw with probability \( 1 - 1/n \), and by all \( n \) draws with probability \( (1 - 1/n)^n \to e^{-1} \approx 0.368 \). So a bootstrap contains about \( 1 - e^{-1} \approx 63.2\% \) of the distinct rows, and the other 36.8% are out-of-bag.

## Random forest = bagging + feature randomness

Plain bagged trees are still correlated: if one feature is very strong, every tree splits on it first and they all look alike. Random forests add: **at each split, consider only a random subset of features** (`max_features`, typically \( \sqrt{d} \) for classification, a fraction like \( 1/3 \) or all for regression in some libraries).

This forces trees to explore different features, lowers their correlation \( \rho \), and so lowers the variance of the average. Each individual tree gets slightly worse; the forest gets better.

> [!KEY]
> Random forests trade a little individual-tree accuracy for a lot of decorrelation. `max_features` is the dial: smaller means lower \( \rho \) but weaker trees.

## Out-of-bag (OOB) evaluation

> [!DEF] Out-of-bag estimate (OOB)
> A free validation score for bagged models: each training row is predicted using only the ensemble members whose bootstrap sample did not include it, and these predictions are scored against the true labels, with no separate hold-out set needed.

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

> [!PITFALL]
> - Expecting bagging to fix a high-bias model: averaging shallow stumps or linear models gives back roughly the same model.
> - Reading impurity importances as truth when features are correlated or high-cardinality.
> - Using OOB score after tuning on it heavily: it is then as optimistic as any reused validation set.
> - Time-series data: bootstrapping rows ignores temporal order, so OOB estimates leak the future.

> [!INTERVIEW]
> "How does a random forest work and why does it beat a single tree?", "what is the role of `max_features`?", "bagging vs boosting?", and "can a random forest overfit by adding more trees?" (no, though individual trees can be too deep for noisy data). Writing \( \rho\sigma^2 + (1 - \rho)\sigma^2/n \) and explaining that random feature subsets attack \( \rho \) is the answer that stands out.

> [!DEEP] What experts know about random forests
> **Bias-variance, precisely.** For squared loss, expected test error at \( x \) is \( \text{noise} + \text{bias}^2 + \text{variance} \) (derived in "Generalisation"). A forest's bias equals one randomised tree's bias (slightly higher than an unrandomised tree because each split sees fewer features). Its variance is \( \rho(x)\sigma^2(x) + (1-\rho(x))\sigma^2(x)/B \). Breiman (2001) also gave a margin bound for classification: generalisation error \( \le \bar{\rho}(1 - s^2)/s^2 \), with \( s \) the strength (expected margin) of individual trees: the same tension between strength and correlation.
>
> **Forests are adaptive nearest neighbours.** A forest prediction is a weighted average of training targets, \( \hat{f}(x) = \sum_i w_i(x)\,y_i \), where \( w_i(x) \) is the fraction of trees in which \( x_i \) shares a leaf with \( x \) (normalised by leaf size). Unlike kNN, the "neighbourhood" stretches along irrelevant features and shrinks along relevant ones (Lin and Jeon, 2006). This view gives **quantile regression forests** (Meinshausen, 2006): use the weights to form a full conditional distribution, not just a mean.
>
> **Extremely randomised trees** (Geurts et al., 2006) also draw the split *threshold* at random; more bias, less variance, faster. **Rotation forests** and **oblique forests** split on random projections, helping when the boundary is diagonal.
>
> **Importance biases.** Strobl et al. (2007) showed impurity importance favours continuous and high-cardinality features even when they are pure noise, because they offer more split points; it is also computed on training data, so it rewards overfitting. Permutation importance on held-out data fixes most of this, but with correlated features it measures the drop when a feature is broken *and* its partner still carries the signal, so both look unimportant. Conditional permutation, drop-column importance, or SHAP are the alternatives.
>
> **OOB caveats.** OOB error is nearly unbiased for a forest of about \( 0.37B \) trees, slightly pessimistic for the full forest when \( B \) is small. It is not a substitute for a test set when you tune on it.
>
> **Theory.** Consistency of the original algorithm resisted proof for a decade; Scornet, Biau and Vert (2015) proved it for additive models, and Wager and Athey (2018) built *honest* forests (separate samples to choose splits and to fill leaves) with asymptotic normality, the basis of causal forests for heterogeneous treatment effects.

> [!TRY] Single tree vs bagging vs forest, OOB, and the 63.2% rule
> ```python
> import numpy as np
> from sklearn.datasets import load_breast_cancer
> from sklearn.tree import DecisionTreeClassifier
> from sklearn.ensemble import RandomForestClassifier, BaggingClassifier
> from sklearn.model_selection import cross_val_score
>
> X, y = load_breast_cancer(return_X_y=True)          # 569 samples, 30 features
> models = {
>     "single deep tree": DecisionTreeClassifier(random_state=0),
>     "bagged trees":     BaggingClassifier(DecisionTreeClassifier(), n_estimators=200, random_state=0),
>     "random forest":    RandomForestClassifier(n_estimators=200, random_state=0, n_jobs=-1),
> }
> for name, m in models.items():
>     s = cross_val_score(m, X, y, cv=5)
>     print(f"{name:17s} {s.mean():.3f} ± {s.std():.3f}")
>
> rf = RandomForestClassifier(n_estimators=300, oob_score=True, random_state=0, n_jobs=-1).fit(X, y)
> print("OOB accuracy:", round(rf.oob_score_, 3))
>
> rng = np.random.default_rng(0)
> n = 10000
> print("unique fraction in a bootstrap:", len(np.unique(rng.integers(0, n, n))) / n)  # ~0.632
>
> from sklearn.model_selection import train_test_split
> X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.4, random_state=0)
> for mf in ["sqrt", None]:                          # None = consider all features = plain bagging
>     f = RandomForestClassifier(n_estimators=300, max_features=mf, random_state=0, n_jobs=-1).fit(X_tr, y_tr)
>     preds = np.stack([t.predict_proba(X_te)[:, 1] for t in f.estimators_])   # (300 trees, 228 samples)
>     c = np.corrcoef(preds)                                                  # (300, 300) tree-tree correlations
>     print(mf, "mean pairwise tree correlation:", round((c.sum() - len(c)) / (len(c) * (len(c) - 1)), 3))
> ```
> With all features available at every split, trees grab the same strong features and their correlation rises (about 0.79 vs 0.80 here; the gap is larger when one feature dominates).

> [!REMEMBER]
> - Variance of an average: \( \rho\sigma^2 + (1-\rho)\sigma^2/n \); more trees kill the second term, decorrelation lowers the first.
> - Random forest = bootstrap rows + random feature subset per split; more trees never hurts, `max_features` is the key knob.
> - About 63.2% of rows land in each bootstrap; the other 36.8% give a free out-of-bag estimate.

### Check yourself
- What is a bootstrap sample? :: n samples drawn with replacement from the n training samples.
- What fraction of unique samples does a bootstrap contain on average? :: About 63.2% (\( 1 - 1/e \)).
- What does a random forest add to bagging, and why? :: A random subset of features at each split, to decorrelate the trees and reduce the variance of their average.
- What is the OOB score? :: Accuracy measured on each sample using only the trees that did not see it in their bootstrap.
- Does bagging mainly reduce bias or variance? :: Variance.
- With σ² = 1 and ρ = 0.2, what variance does an infinite forest approach? :: \( \rho\sigma^2 = 0.2 \).

### Flashcards
- Bagging :: Train models on bootstrap samples and average or vote their predictions.
- Variance of an average of correlated models :: \( \rho\sigma^2 + (1-\rho)\sigma^2/n \); correlation limits the gain.
- Random forest :: Bagged deep trees with a random feature subset considered at each split.
- `max_features` :: Number of features tried per split; smaller means more decorrelated trees.
- Out-of-bag estimate :: Free validation using trees that did not train on each sample.
- Adding more trees to a forest :: Reduces variance and does not cause overfitting; only costs compute.
- Random forest extrapolation :: Cannot predict outside the range of training targets.
- Forest as adaptive kNN :: Prediction = weighted average of training targets that share leaves with x.

# Ensembles 2: boosting and gradient boosting
<!-- mins: 18 | tags: ensembles, boosting, gradient-boosting, xgboost, lightgbm, catboost -->

> [!TLDR]
> Boosting builds an ensemble **in sequence**: each small tree is fitted to what the current ensemble still gets wrong, then added with a small learning rate. For squared error "what we get wrong" is the residual; in general it is the **negative gradient of the loss**, so gradient boosting is gradient descent in function space. Tuned with a small learning rate and early stopping, gradient-boosted trees (XGBoost, LightGBM, CatBoost) are the default winners on tabular data.

> [!DEF] Boosting
> An ensemble method that trains models one after another, each new one focusing on the mistakes the ensemble so far still makes, and adds them together with weights; it turns many weak models into a strong one and mainly reduces bias.

> [!DEF] Weak learner
> A simple model that is only slightly better than random guessing on its own, used as a building block in boosting.
> *Example:* a decision stump, a tree with a single split such as "age > 40?".

> [!DEF] Gradient boosting
> A boosting method in which each new small tree is fitted to the negative gradient of the loss with respect to the current predictions (for squared error, simply the residuals), and then added to the ensemble scaled by a small learning rate; it is gradient descent where each step is a tree.
> *Example:* XGBoost, LightGBM and CatBoost are gradient-boosting libraries.

> [!DEF] Pseudo-residual
> In gradient boosting, the target each new tree is trained to predict: the negative gradient of the loss for each training example at the current prediction, i.e. the direction and amount each prediction should move.
> *Example:* for log loss it is \( y_i - p_i \); for label 1 and current probability 0.3 it is 0.7.

## Why this exists

On tabular data (rows and columns, like spreadsheets and database tables), gradient boosted trees are the most consistently winning method, in Kaggle competitions and in industry: credit scoring, fraud, ranking, demand forecasting. XGBoost, LightGBM and CatBoost are household names. Understanding boosting also deepens your grasp of gradient descent, because gradient boosting is gradient descent in "function space".

## Bagging vs boosting in one picture

```diagram
{"type":"compare","title":"Bagging vs boosting","cols":[
 {"title":"Bagging / random forest","points":["Many strong (deep) trees","Trained in parallel, independently","Each sees a bootstrap sample","Averaged or voted","More trees never overfits"],"verdict":"Reduces variance"},
 {"title":"Boosting","points":["Many weak (shallow) trees","Trained in sequence","Each fits the current errors","Summed with a learning rate","Too many rounds can overfit"],"verdict":"Reduces bias","hl":true}]}
```

> [!ANALOGY]
> Bagging is asking 500 people independently and averaging. Boosting is a study group where each new student focuses on exactly the questions the group still gets wrong.

## AdaBoost (the original, briefly)

> [!DEF] AdaBoost (adaptive boosting)
> The original practical boosting algorithm for classification: after each weak learner is trained, it increases the weights of the examples that learner got wrong, so the next one concentrates on them, and the final prediction is a weighted vote of all learners.

Train a weak learner (e.g. a one-split "stump"). Increase the weights of the samples it misclassified. Train the next learner on the reweighted data. Combine all learners with weights based on their accuracy. Each round concentrates on the hard cases.

> [!MATH] AdaBoost's weights
> With labels \( y_i \in \{-1, +1\} \) and sample weights \( w_i \) summing to 1, learner \( h_m \) has weighted error \( \varepsilon_m = \sum_i w_i\,\mathbb{1}[h_m(x_i) \ne y_i] \). It gets vote \( \alpha_m = \tfrac{1}{2}\ln\frac{1 - \varepsilon_m}{\varepsilon_m} \), then weights update as \( w_i \leftarrow w_i\,e^{-\alpha_m y_i h_m(x_i)} \) and are renormalised: misclassified points are multiplied by \( e^{\alpha_m} \), correct ones by \( e^{-\alpha_m} \). The final classifier is \( \operatorname{sign}\big(\sum_m \alpha_m h_m(x)\big) \). Example: \( \varepsilon = 0.2 \) gives \( \alpha = \tfrac12 \ln 4 \approx 0.69 \); a learner at chance (\( \varepsilon = 0.5 \)) gets zero vote.

## Gradient boosting: fit the residuals

For regression with squared error, the idea is beautifully simple:

```text
F0(x) = mean of y                         start with a constant
repeat for m = 1..M:
    r_i = y_i - F_{m-1}(x_i)              residuals: what we still get wrong
    fit a small tree h_m to predict r     learn the mistakes
    F_m(x) = F_{m-1}(x) + η * h_m(x)      add a damped correction (η = learning rate)
```

In symbols: \( F_m(x) = F_{m-1}(x) + \eta\,h_m(x) \), where \( h_m \) is a small tree fitted to the residuals \( r_i = y_i - F_{m-1}(x_i) \) and \( \eta \in (0, 1] \) is the learning rate (shrinkage).

```diagram
{"type":"flow","title":"One boosting round","gap":[180,84],"nodes":[
 {"id":"f","label":"Current model F","sub":"F₀ = mean","col":0,"row":0},
 {"id":"r","label":"Residuals","sub":"r = y − F(x)","col":1,"row":0},
 {"id":"h","label":"Fit small tree h","sub":"to r","col":2,"row":0,"hl":true},
 {"id":"u","label":"F ← F + η·h","sub":"damped step","col":1,"row":1}],
 "edges":[{"from":"f","to":"r"},{"from":"r","to":"h"},{"from":"h","to":"u"},{"from":"u","to":"f","label":"next round","style":"dashed"}],
 "caption":"Each round only fixes part of the remaining error; the learning rate stops any one tree from dominating."}
```

## Worked example by hand

Data: \( x = [1, 2, 3] \), \( y = [10, 20, 30] \). Trees are depth-1 stumps; learning rate \( \eta = 0.5 \).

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

```diagram
{"type":"plot","title":"Gradient boosting by hand: F after each round","x":[0.5,3.5],"y":[5,35],"xlabel":"x","ylabel":"y",
 "series":[{"label":"data y","points":[[1,10],[2,20],[3,30]]},{"label":"F₀ = 20","kind":"line","points":[[0.5,20],[3.5,20]]}],
 "steps":[
  {"note":"Round 0: predict the mean, 20. Residuals [−10, 0, 10], MSE 66.7."},
  {"series":[{"label":"data y","points":[[1,10],[2,20],[3,30]]},{"label":"F₁","kind":"line","points":[[0.5,17.5],[2.5,17.5],[2.5,25],[3.5,25]]}],"note":"Stump on residuals splits at x < 2.5 (leaves −5, +10); add half of it: F₁ = [17.5, 17.5, 25], MSE 29.2."},
  {"series":[{"label":"data y","points":[[1,10],[2,20],[3,30]]},{"label":"F₂","kind":"line","points":[[0.5,13.75],[1.5,13.75],[1.5,19.375],[2.5,19.375],[2.5,26.875],[3.5,26.875]]}],"note":"Residuals [−7.5, 2.5, 5]; stump splits at x < 1.5 (leaves −7.5, +3.75): F₂ = [13.75, 19.375, 26.875], MSE 8.1."},
  {"series":[{"label":"data y","points":[[1,10],[2,20],[3,30]]},{"label":"F₃","kind":"line","points":[[0.5,11.875],[1.5,11.875],[1.5,20.313],[2.5,20.313],[2.5,27.813],[3.5,27.813]]}],"note":"Residuals [−3.75, 0.625, 3.125]; split x < 1.5 again (−3.75, +1.875): F₃ = [11.88, 20.31, 27.81], MSE 2.8."}],
 "caption":"Each weak stump nudges the staircase towards the data; the sum of many nudges fits it closely."}
```

Each tree is weak, but the sum steadily approaches the targets.

## Why "gradient"?

For squared loss \( L = \tfrac{1}{2}(y - F)^2 \), the negative gradient with respect to the prediction \( F \) is exactly the residual \( y - F \). So "fit a tree to the residuals" is really "fit a tree to the **negative gradient** of the loss", and adding it is a gradient descent step taken in the space of functions.

That generalises to any differentiable loss: log loss for classification, Huber for robust regression, ranking losses for search. Each round, compute the negative gradient for every sample ("pseudo-residuals"), fit a tree to them, add it with a small learning rate.

> [!MATH] Boosting as functional gradient descent
> Treat the vector of predictions \( \mathbf{F} = (F(x_1), \dots, F(x_n)) \) as the parameter. The training loss is \( \mathcal{L}(\mathbf{F}) = \sum_i L(y_i, F(x_i)) \). Plain gradient descent would update \( \mathbf{F} \leftarrow \mathbf{F} - \eta \nabla_{\mathbf{F}}\mathcal{L} \), with components
> $$ g_i = \frac{\partial L(y_i, F(x_i))}{\partial F(x_i)} $$
> But that only moves predictions at the training points. Boosting instead fits a tree \( h \) to the **pseudo-residuals** \( -g_i \) (least squares), so the step generalises to new \( x \), then sets \( F \leftarrow F + \eta h \) (Friedman, 2001).
> - Squared loss \( \tfrac12 (y - F)^2 \): \( -g_i = y_i - F(x_i) \), the residual.
> - Log loss with \( F \) the logit and \( p = \sigma(F) \): \( -g_i = y_i - p_i \), "label minus predicted probability".
> - Absolute loss \( |y - F| \): \( -g_i = \operatorname{sign}(y_i - F(x_i)) \), robust to outliers.

> [!KEY]
> Gradient boosting = gradient descent where each "step direction" is a small tree that approximates the negative gradient. The learning rate is the step size; the number of trees is the number of steps.

## Key hyperparameters

| Hyperparameter | Typical | Effect |
|---|---|---|
| `learning_rate` (\( \eta \)) | 0.01–0.1 | Smaller = more trees needed, usually better generalisation |
| `n_estimators` | 100–5000 | More rounds; unlike random forests, too many **can overfit**: use early stopping |
| `max_depth` / `num_leaves` | 3–8 / 15–255 | Size of each tree; controls interaction order |
| `subsample` | 0.5–1.0 | Row sampling per round (stochastic gradient boosting); reduces variance |
| `colsample_bytree` | 0.5–1.0 | Feature sampling per tree |
| `min_child_weight` / `min_data_in_leaf` | | Minimum data per leaf |
| `reg_lambda`, `reg_alpha` | | L2 / L1 penalties on leaf values |

Practical recipe: set a small learning rate, a large `n_estimators`, and **early stopping** on a validation set to pick the number of rounds automatically.

```diagram
{"type":"plot","title":"Boosting rounds vs error (illustrative shape)","x":[0,1000],"y":[0,0.4],"xlabel":"boosting rounds","ylabel":"error",
 "series":[{"label":"training error","fn":"0.35*exp(-x/120)"},{"label":"validation error","fn":"0.06+0.29*exp(-x/120)+0.00008*x"}],
 "marks":[{"x":410,"label":"early stopping"}],
 "caption":"Training error keeps falling; validation error bottoms out and creeps up. Early stopping keeps the model at the bottom."}
```

## The big three libraries

- **XGBoost**: uses second-order (gradient and curvature) information, regularised objective, handles missing values by learning a default direction at each split, highly optimised.
- **LightGBM**: histogram-based splits (bins feature values for speed), **leaf-wise** growth (grows the leaf with the largest gain rather than level by level: faster, more accurate, needs `num_leaves` limits to avoid overfitting). Very fast on large data.
- **CatBoost**: native handling of categorical features with ordered target statistics (avoids target leakage), strong defaults.

scikit-learn's `HistGradientBoostingClassifier/Regressor` implements the LightGBM-style histogram approach and is a fine choice without extra installs.

> [!MATH] XGBoost's second-order split rule
> Expand the loss to second order around the current prediction: per sample \( g_i = \partial L/\partial F \), \( h_i = \partial^2 L/\partial F^2 \). For a tree with leaf values \( w_j \), \( T \) leaves and penalty \( \gamma T + \tfrac{\lambda}{2}\sum_j w_j^2 \), the objective splits per leaf. With \( G_j = \sum_{i \in j} g_i \), \( H_j = \sum_{i \in j} h_i \):
> $$ w_j^* = -\frac{G_j}{H_j + \lambda}, \qquad \text{Gain} = \frac{1}{2}\left[\frac{G_L^2}{H_L + \lambda} + \frac{G_R^2}{H_R + \lambda} - \frac{(G_L + G_R)^2}{H_L + H_R + \lambda}\right] - \gamma $$
> For log loss, \( g_i = p_i - y_i \) and \( h_i = p_i(1 - p_i) \): a Newton step per leaf. Example leaf: two positives with \( p = 0.5 \), \( \lambda = 1 \): \( G = -1 \), \( H = 0.5 \), \( w^* = 1/1.5 \approx 0.67 \) added to the logit. `min_child_weight` is a lower bound on \( H_j \) (Chen and Guestrin, 2016).

## Why boosted trees win on tabular data

- Tabular features are heterogeneous (age, income, category codes, counts), with different scales and meanings. Trees handle each feature by thresholds, so no scaling or careful normalisation is needed.
- They capture non-linearities and feature interactions automatically.
- They are robust to irrelevant features and monotonic transforms, and handle missing values natively.
- They are data-efficient: strong with thousands of rows, where deep networks overfit.
- Neural networks shine when the input has structure to exploit (pixels, tokens, audio) and huge data; typical tables have neither.

## Pitfalls

> [!PITFALL]
> - Too high a learning rate or too many rounds without early stopping: overfitting.
> - Leaf-wise growth (LightGBM) with no `num_leaves`/`min_data_in_leaf` limits overfits small data.
> - Trees cannot extrapolate: predicting a target beyond its training range (e.g. a rising trend) needs care (detrend, or add a linear component).
> - Sequential training: rounds cannot be parallelised (though each tree's construction is).
> - Early stopping on the test set, or on a random split for time-ordered data: the stopping round itself leaks.

> [!INTERVIEW]
> "Bagging vs boosting", "how does gradient boosting work?", "why does gradient boosting dominate tabular data?", "XGBoost vs LightGBM?" and "can gradient boosting overfit with more trees?" (yes, unlike random forests) are all common. Saying "each tree fits the negative gradient of the loss with respect to the current predictions; for log loss that is y − p" shows real understanding.

> [!DEEP] Boosting as functional gradient descent, and what experts know
> **The function-space view** (Mason et al., 1999; Friedman, 2001). Gradient descent on parameters moves \( \theta \) against \( \nabla_\theta \mathcal{L} \). Boosting has no fixed parameter vector: the "parameter" is the function \( F \) itself. The steepest-descent direction in function space at the training points is \( -\nabla_{\mathbf{F}}\mathcal{L} \), but a raw vector cannot be evaluated at new points, so we *project* it onto the weak-learner class by least squares: the tree \( h \) that best matches the pseudo-residuals. Friedman then does a line search for the step and, for trees, a separate optimal value per leaf (e.g. the median residual per leaf for absolute loss, a Newton step per leaf for log loss). XGBoost replaces the least-squares projection with the second-order expansion above.
>
> **AdaBoost is boosting on exponential loss.** Friedman, Hastie and Tibshirani (2000) showed AdaBoost is forward stagewise additive modelling with \( L = e^{-yF} \); its population minimiser is \( F^*(x) = \tfrac12 \log\frac{P(y = 1 \mid x)}{P(y = -1 \mid x)} \), half the log-odds. That explains both its power and its weakness: exponential loss punishes misclassified points exponentially, so AdaBoost is sensitive to label noise. LogitBoost / log-loss boosting grows only linearly in the margin.
>
> **Shrinkage is regularisation.** Small \( \eta \) with many trees traces a regularisation path similar to the lasso (Efron et al., 2004, "incremental forward stagewise"): each step adds only a little of the best direction, so correlated useful features share credit and noise is fitted late. This is why \( \eta = 0.05 \) with early stopping usually beats \( \eta = 0.5 \) with the "right" number of trees.
>
> **Bias and variance.** Each round lowers bias; variance grows with the number of rounds and tree size. Row subsampling (Friedman's *stochastic* gradient boosting, 2002), column subsampling, leaf penalties \( \lambda, \gamma \), minimum leaf weight and DART (dropping trees during training, Rashmi and Gilad-Bachrach, 2015) all fight that variance.
>
> **Practical power tools.** Monotone constraints (force predictions to rise with income) give safer, more explainable credit models. Custom objectives only need \( g \) and \( h \). Quantile, Tweedie, Poisson and ranking (LambdaMART) objectives cover most business targets. NGBoost (Duan et al., 2020) boosts the parameters of a full predictive distribution.
>
> **Trees vs deep learning on tables.** Grinsztajn et al. (NeurIPS 2022) benchmarked 45 datasets: tree ensembles stayed ahead at medium size, because tabular targets are often irregular functions of individual features, many features are uninformative, and rotating the feature space (which a neural net's first layer implicitly does) destroys the meaning of individual columns. Recent tabular foundation models such as TabPFN (Hollmann et al., 2025) are competitive on small tables, but GBDTs remain the default baseline.

> [!TRY] Boosting by hand, then a real comparison
> ```python
> import numpy as np
> from sklearn.datasets import load_breast_cancer
> from sklearn.ensemble import HistGradientBoostingClassifier, RandomForestClassifier
> from sklearn.model_selection import cross_val_score
> from sklearn.tree import DecisionTreeRegressor
>
> # Gradient boosting by hand for regression
> x = np.array([[1.0], [2.0], [3.0]]); y = np.array([10.0, 20.0, 30.0])
> F = np.full(3, y.mean()); lr = 0.5
> for m in range(5):
>     r = y - F                                            # residuals = negative gradient of 0.5*(y-F)^2
>     stump = DecisionTreeRegressor(max_depth=1).fit(x, r) # weak learner fitted to residuals
>     F = F + lr * stump.predict(x)
>     print(m + 1, F.round(3), "MSE", round(np.mean((y - F) ** 2), 2))
> # Round 1 has two equally good splits (x < 1.5 and x < 2.5); scikit-learn may pick the
> # other one than the hand example, so intermediate numbers can differ. The trend is the same.
>
> X, yb = load_breast_cancer(return_X_y=True)
> gb = HistGradientBoostingClassifier(learning_rate=0.1, max_iter=500,
>                                     early_stopping=True, validation_fraction=0.15, random_state=0)
> rf = RandomForestClassifier(n_estimators=300, random_state=0, n_jobs=-1)
> for name, m in [("grad boosting", gb), ("random forest", rf)]:
>     print(name, round(cross_val_score(m, X, yb, cv=5).mean(), 4))
> # With XGBoost (pip install xgboost):
> # from xgboost import XGBClassifier
> # XGBClassifier(n_estimators=1000, learning_rate=0.05, max_depth=4, early_stopping_rounds=50)
> ```
> Change `lr` to 1.0 and to 0.1 in the hand loop. After 5 rounds the MSE is about 0.07 with 1.0, 0.34 with 0.5, and still 30 with 0.1: big steps fit fast (and on real data would chase noise), small steps need many more rounds.

> [!REMEMBER]
> - Boosting adds small trees sequentially: \( F_m = F_{m-1} + \eta h_m \), each \( h_m \) fitted to the negative gradient (residuals for squared loss, \( y - p \) for log loss).
> - Boosting mainly reduces bias and can overfit with more rounds: small learning rate + early stopping.
> - GBDTs win on tables: no scaling, native missing values, automatic interactions, data efficiency.

### Check yourself
- In gradient boosting with squared loss, what does each new tree fit? :: The residuals \( y - F(x) \), which equal the negative gradient of the loss.
- Using the worked example, what is F1 for x = 3 if η = 1 instead of 0.5? :: \( 20 + 1 \cdot 10 = 30 \).
- Does boosting mainly reduce bias or variance, and bagging? :: Boosting mainly reduces bias; bagging mainly reduces variance.
- Why use a small learning rate with early stopping? :: Small steps generalise better; early stopping picks the number of rounds before overfitting.
- What is leaf-wise growth in LightGBM? :: Splitting the leaf with the largest loss reduction next, rather than growing level by level.
- For log-loss boosting, what are the pseudo-residuals? :: \( y_i - p_i \): the label minus the current predicted probability.

### Flashcards
- Boosting :: Sequentially add weak learners, each correcting the errors of the current ensemble.
- Gradient boosting update :: \( F_m = F_{m-1} + \eta h_m \), with \( h_m \) fitted to the negative gradient (pseudo-residuals).
- Why "gradient" boosting :: Fitting residuals is gradient descent on the loss in function space.
- Boosting and more trees :: Can overfit; use early stopping on validation data.
- XGBoost hallmarks :: Second-order gradients, regularised objective, learned missing-value directions.
- LightGBM hallmarks :: Histogram binning and leaf-wise tree growth; very fast.
- CatBoost hallmark :: Native categorical handling with ordered target statistics.
- Why GBDTs win on tables :: Heterogeneous features, no scaling, automatic interactions, missing-value handling, data efficiency.
- XGBoost leaf value :: \( w^* = -G/(H + \lambda) \): a regularised Newton step.
- AdaBoost loss :: Exponential loss \( e^{-yF} \); sensitive to label noise.

# Support vector machines and the kernel trick
<!-- mins: 16 | tags: svm, margin, kernel-trick, hinge-loss, dual -->

> [!TLDR]
> Among all lines that separate two classes, an SVM picks the one with the **widest margin**; only the closest points (support vectors) decide it. The soft-margin SVM is just **hinge loss + L2 regularisation**, with C setting the trade-off. Because the solution depends on data only through dot products, a **kernel** can swap in a similarity function that acts like a dot product in a huge feature space, giving curved boundaries while the optimisation stays that of a linear model.

> [!DEF] Support vector machine (SVM)
> A classifier that separates two classes with the boundary (line, plane or hyperplane) that leaves the widest possible gap, called the margin, to the nearest training points of either class; the soft-margin version tolerates some points inside the gap, trading margin width against errors.

> [!DEF] Support vector
> A training point that lies on the edge of an SVM's margin, inside it, or on the wrong side; these are the only points that determine where the boundary goes, so moving any other point (without crossing the margin) changes nothing.

> [!DEF] Kernel function
> A function \( k(x, z) \) that measures similarity between two inputs and equals the dot product of the two inputs after some (possibly huge or infinite) feature mapping \( \varphi \), \( k(x,z) = \varphi(x)\cdot\varphi(z) \), without ever computing that mapping.
> *Example:* \( k(x,z) = (x \cdot z)^2 \) equals the dot product of all pairwise products of features.

> [!DEF] Kernel trick
> Turning a linear method into a non-linear one by rewriting it so data appear only inside dot products, then replacing each dot product with a kernel function; the method then acts linearly in a rich feature space it never builds.
> *Example:* an SVM with an RBF kernel draws curved boundaries in the original features.

## Why this exists

When two classes can be separated by a line, infinitely many lines do it. Which one generalises best? SVMs answer: the one with the **widest margin**, the biggest gap to the nearest points of either class. And with the kernel trick, the same machinery draws curved boundaries without ever computing high-dimensional features. SVMs were the state of the art before deep learning, and the kernel trick remains a classic interview topic.

## Maximum margin intuition

```diagram
{"type":"plot","title":"The widest street between two classes","x":[0,6.5],"y":[0,6],"xlabel":"x1","ylabel":"x2",
 "series":[{"label":"class −1","points":[[2,3],[1,4],[1,2],[0.5,3.5],[2,1],[0.5,1]]},{"label":"class +1","points":[[4,3],[3,4],[5,4],[4.5,5],[6,2],[5.5,3.5]]},
 {"label":"decision boundary x1 + x2 = 6","fn":"6-x"},{"label":"margin edges (= 5 and = 7)","fn":"5-x","style":"dashed"},{"fn":"7-x","style":"dashed"}],
 "marks":[{"at":[2,3],"label":"SV"},{"at":[1,4],"label":"SV"},{"at":[3,4],"label":"SV"},{"at":[4,3],"label":"SV"}],
 "caption":"Only the points on the dashed edges (support vectors) fix the boundary; move any other point outside the street and nothing changes."}
```

Think of fitting the widest possible street between two neighbourhoods. The decision boundary is the centre line of the street. Only the houses on the edge of the street (the **support vectors**) determine where it goes; moving any other point (without crossing the edge) changes nothing.

A wide margin means small perturbations of new points are less likely to flip their classification: better generalisation.

> [!ANALOGY]
> Laying a plank between two rows of rocks so that it stays as far as possible from both rows. Only the rocks touching the plank's edges matter; the rocks further back could move freely without changing where the plank goes.

## The maths, plainly

Linear classifier: predict \( \operatorname{sign}(w \cdot x + b) \), with labels \( y \in \{-1, +1\} \), weight vector \( w \) and bias \( b \). Require every point to be on the correct side with a margin:

$$
y_i (w \cdot x_i + b) \ge 1 \quad \text{for all } i
$$

The width of the street is \( 2/\lVert w \rVert \). Maximising it is equivalent to minimising \( \tfrac{1}{2}\lVert w \rVert^2 \). That is the **hard-margin SVM**.

> [!MATH] Why the margin is 2 / ‖w‖
> The distance from a point \( x_0 \) to the hyperplane \( w \cdot x + b = 0 \) is \( |w \cdot x_0 + b| / \lVert w \rVert \). The two margin edges are \( w \cdot x + b = +1 \) and \( = -1 \), each at distance \( 1/\lVert w \rVert \) from the boundary, so the street is \( 2/\lVert w \rVert \) wide. In the diagram, \( w = (1, 1) \), \( b = -6 \): width \( 2/\sqrt{2} \approx 1.41 \). The constraint "\( \ge 1 \)" just fixes the scale of \( w \) (otherwise doubling \( w \) and \( b \) describes the same line).

## Soft margin and C

Real data overlaps, so allow violations with a penalty:

$$
\min_{w, b}\; \underbrace{\tfrac{1}{2}\lVert w \rVert^2}_{\text{wide margin}} + C \sum_{i=1}^n \underbrace{\max\big(0,\, 1 - y_i (w \cdot x_i + b)\big)}_{\text{hinge loss}}
$$

The hinge loss is zero for points safely outside the street, and grows linearly for points inside the street or misclassified. This is just "L2 regularisation plus hinge loss", the same recipe as before with a different loss.

```diagram
{"type":"plot","title":"Hinge loss vs other classification losses","x":[-2,3],"y":[0,3.2],"xlabel":"margin y·f(x) (positive = correct side)","ylabel":"loss",
 "series":[{"label":"0-1 loss","fn":"x<0 ? 1 : 0"},{"label":"hinge max(0, 1 − m)","fn":"max(0,1-x)"},{"label":"log loss (base 2)","fn":"log2(1+exp(-x))","style":"dashed"}],
 "marks":[{"x":1,"label":"m = 1: no penalty beyond here"}],
 "caption":"Hinge is exactly zero once a point is past the margin, which is why most points end up with no influence (sparsity); log loss never quite reaches zero."}
```

\( C \) controls the trade-off:

- **Large C**: violations are expensive; narrow margin that fits the training data tightly (low bias, high variance).
- **Small C**: violations are cheap; wide margin, more regularised (higher bias, lower variance).

> [!KEY]
> SVM = hinge loss + L2 penalty. \( C \) plays the role of \( 1/\lambda \): large C means weak regularisation.

## The kernel trick

Some data cannot be separated by a line. 1-D example:

| x | −3 | −2 | −1 | 0 | 1 | 2 | 3 |
|---|---|---|---|---|---|---|---|
| class | − | − | + | + | + | − | − |

No single threshold separates them. Map each point to 2-D with \( \varphi(x) = (x, x^2) \):

```diagram
{"type":"plot","title":"Lifting 1-D data with φ(x) = (x, x²)","x":[-3.5,3.5],"y":[-0.5,10],"xlabel":"x","ylabel":"x²",
 "series":[{"label":"+ class","points":[[-1,1],[0,0],[1,1]]},{"label":"− class","points":[[-3,9],[-2,4],[2,4],[3,9]]},{"label":"x² curve","fn":"x*x","style":"dashed"}],
 "marks":[{"y":2.5,"label":"x² = 2.5 separates them"}],
 "caption":"A straight line in the lifted space is the pair of thresholds x = ±1.58 back in the original 1-D space."}
```

Now the + points have \( x^2 \le 1 \) and the − points \( x^2 \ge 4 \): a straight line in the new space, a pair of thresholds back in the original space.

The trick: the SVM's optimisation and predictions depend on the data only through **dot products** \( x_i \cdot x_j \). So replace each dot product with a **kernel function** \( k(x, z) = \varphi(x) \cdot \varphi(z) \) that computes the dot product in the mapped space directly, without ever building \( \varphi(x) \). That allows enormous, even infinite-dimensional, feature spaces at the cost of evaluating \( k \).

> [!MATH] The dual problem, where the kernel appears
> Using Lagrange multipliers \( \alpha_i \ge 0 \), the soft-margin SVM becomes
> $$ \max_{\alpha}\; \sum_i \alpha_i - \frac{1}{2}\sum_{i,j} \alpha_i \alpha_j y_i y_j\, (x_i \cdot x_j) \quad \text{s.t. } 0 \le \alpha_i \le C,\; \sum_i \alpha_i y_i = 0 $$
> with \( w = \sum_i \alpha_i y_i x_i \), so predictions are \( f(x) = \sum_i \alpha_i y_i\,(x_i \cdot x) + b \). Data appear only inside dot products: replace each with \( k(x_i, x_j) \). The KKT conditions give \( \alpha_i = 0 \) for points strictly outside the margin, \( 0 < \alpha_i < C \) on the margin, \( \alpha_i = C \) inside or misclassified. Only points with \( \alpha_i > 0 \) (support vectors) appear in \( f \).

Common kernels:

| Kernel | Formula | Feature space |
|---|---|---|
| linear | \( k(x, z) = x \cdot z \) | the original features |
| polynomial | \( k(x, z) = (x \cdot z + c)^d \) | all feature products up to degree \( d \) |
| RBF / Gaussian | \( k(x, z) = \exp(-\gamma \lVert x - z \rVert^2) \) | infinite-dimensional; similarity decaying with distance |

> [!EXAMPLE] A polynomial kernel is a dot product in disguise
> For \( x, z \in \mathbb{R}^2 \) and \( k(x, z) = (x \cdot z)^2 \): \( (x_1 z_1 + x_2 z_2)^2 = x_1^2 z_1^2 + 2 x_1 x_2 z_1 z_2 + x_2^2 z_2^2 = \varphi(x)\cdot\varphi(z) \) with \( \varphi(x) = (x_1^2, \sqrt{2}x_1 x_2, x_2^2) \). With \( x = (1, 2) \), \( z = (3, 1) \): kernel \( (3 + 2)^2 = 25 \); features \( (1, 2\sqrt2, 4)\cdot(9, 3\sqrt2, 1) = 9 + 12 + 4 = 25 \). In \( d \) dimensions with degree \( p \), \( \varphi \) has \( O(d^p) \) entries, while \( k \) costs \( O(d) \).

The RBF kernel is the default.

> [!DEF] RBF kernel (Gaussian kernel)
> The kernel \( \exp(-\gamma \lVert x - z \rVert^2) \), whose similarity is 1 for identical points and decays smoothly towards 0 with distance; the parameter \( \gamma \) sets how quickly, i.e. how far each training point's influence reaches.
> *Example:* with \( \gamma = 2 \), points at distance 1 have similarity \( e^{-2} \approx 0.14 \).

It behaves like a smooth, weighted nearest-neighbour vote around support vectors. **γ (gamma)** sets the reach of each point: large γ means each point influences only a tiny neighbourhood (wiggly boundary, overfitting); small γ gives smooth boundaries.

```diagram
{"type":"plot","title":"RBF similarity vs distance for three γ","x":[0,3],"y":[0,1.05],"xlabel":"distance ‖x − z‖","ylabel":"k(x, z)",
 "series":[{"label":"γ = 0.3 (smooth, wide reach)","fn":"exp(-0.3*x*x)"},{"label":"γ = 2","fn":"exp(-2*x*x)"},{"label":"γ = 20 (wiggly, overfits)","fn":"exp(-20*x*x)"}],
 "caption":"Large γ makes every training point an island of influence; the model starts to memorise."}
```

## Practical notes

- **Scale features**: the margin and RBF distances depend on units.
- Tune \( C \) and \( \gamma \) together, on a log grid (e.g. \( C \) in 0.1..1000, \( \gamma \) in 0.001..1).
- Training cost is between \( O(n^2) \) and \( O(n^3) \) for kernel SVMs: great up to tens of thousands of samples, impractical for millions. Linear SVMs (`LinearSVC`) scale much better.
- Outputs are scores, not probabilities (`probability=True` adds a slow calibration step).
- For multi-class, libraries combine several binary SVMs (one-vs-one or one-vs-rest).

## Where SVMs stand today

Strong on small and medium datasets with clear margins, high-dimensional sparse data (text classification with linear SVMs). Mostly replaced by gradient boosting for tabular data and by neural networks for images, audio and text. The concepts (margins, hinge loss, kernels as similarity) remain influential; "Kernel methods beyond SVMs" shows how kernels power ridge regression, Gaussian processes and more.

> [!PITFALL]
> - Forgetting to scale features before an RBF SVM: one large-unit feature decides every distance.
> - Tuning C and γ on a linear grid, or one at a time: they interact; search both on a log grid.
> - Treating `decision_function` scores as probabilities.
> - Running a kernel SVM on a million rows: use `LinearSVC`, `SGDClassifier(loss="hinge")`, or approximate kernels (Nyström, random features).

> [!INTERVIEW]
> "What is the kernel trick?", "what are support vectors?", "what do C and gamma do?", and "why don't SVMs scale to large datasets?" are standard. Expressing the soft-margin SVM as "hinge loss plus L2 regularisation" shows depth, and knowing that only dot products appear in the dual (so kernels slot in) shows you understand *why* the trick works.

> [!DEEP] What experts know about SVMs
> **Why the RBF space is infinite.** \( e^{-\gamma\lVert x - z\rVert^2} = e^{-\gamma\lVert x\rVert^2} e^{-\gamma\lVert z\rVert^2} e^{2\gamma\, x\cdot z} \), and expanding \( e^{2\gamma\, x\cdot z} = \sum_{k \ge 0} \frac{(2\gamma)^k (x \cdot z)^k}{k!} \) gives polynomial kernels of every degree with decaying weights: an infinite feature map. **Mercer's theorem** says any symmetric \( k \) whose Gram matrices \( K_{ij} = k(x_i, x_j) \) are always positive semi-definite is a dot product in *some* feature space, so you can design kernels directly as similarity functions (strings, graphs, sets) without ever writing \( \varphi \).
>
> **Hinge loss and probabilities.** Hinge loss is classification-calibrated: its population minimiser is \( \operatorname{sign}(2P(y = 1 \mid x) - 1) \), the Bayes classifier, but it carries no information about the probability itself (Bartlett, Jordan and McAuliffe, 2006). That is why SVM scores need Platt scaling to become probabilities, whereas logistic regression's log loss estimates \( P(y \mid x) \) directly. In practice the two linear models give very similar boundaries; the SVM is sparser in support vectors, logistic regression gives probabilities.
>
> **Margin theory.** Generalisation bounds for large-margin classifiers depend on \( R^2/\rho^2 \) (data radius over margin squared) rather than on the dimension of the feature space (Vapnik; Bartlett and Shawe-Taylor, 1999). That is the theoretical licence for working in infinite-dimensional RBF spaces without overfitting automatically. The number of support vectors also bounds leave-one-out error: \( \text{LOO error} \le \frac{\#\text{SV}}{n} \).
>
> **Solvers.** SMO (Platt, 1998) solves the dual two \( \alpha \)s at a time analytically; it is what LIBSVM implements. Linear SVMs are solved in the primal by coordinate descent (LIBLINEAR) or SGD (Pegasos), in time linear in \( n \).
>
> **Relatives.** Support vector regression uses the \( \varepsilon \)-insensitive loss \( \max(0, |y - f(x)| - \varepsilon) \): errors inside a tube of width \( \varepsilon \) are free, giving sparsity again. The one-class SVM (Schölkopf et al., 2001) separates the data from the origin in feature space for novelty detection (see "Anomaly detection"). The representer theorem, the reason every kernel method's solution is \( \sum_i \alpha_i k(x_i, \cdot) \), is covered in "Kernel methods beyond SVMs".

> [!TRY] Kernels, gamma and support vectors
> ```python
> import numpy as np
> from sklearn.datasets import make_moons
> from sklearn.svm import SVC
> from sklearn.pipeline import make_pipeline
> from sklearn.preprocessing import StandardScaler
> from sklearn.model_selection import train_test_split
>
> X, y = make_moons(n_samples=400, noise=0.25, random_state=0)   # two interleaving half-circles
> X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.3, random_state=0)
>
> for kernel, params in [("linear", {}), ("poly", {"degree": 3}), ("rbf", {"gamma": 1.0})]:
>     clf = make_pipeline(StandardScaler(), SVC(kernel=kernel, C=1.0, **params)).fit(X_tr, y_tr)
>     print(f"{kernel:6s} test acc {clf.score(X_te, y_te):.3f}")
>
> for gamma in [0.1, 1, 10, 100]:                                  # large gamma overfits
>     clf = make_pipeline(StandardScaler(), SVC(kernel="rbf", C=1.0, gamma=gamma)).fit(X_tr, y_tr)
>     print(f"gamma {gamma:5}: train {clf.score(X_tr, y_tr):.3f} test {clf.score(X_te, y_te):.3f}")
>
> svc = SVC(kernel="linear", C=1.0).fit(X_tr, y_tr)
> print("support vectors per class:", svc.n_support_)
>
> x1 = np.array([-3, -2, -1, 0, 1, 2, 3.0]); lab = np.array([-1, -1, 1, 1, 1, -1, -1])
> phi = np.column_stack([x1, x1 ** 2])                             # explicit feature map
> print(SVC(kernel="linear").fit(phi, lab).score(phi, lab))        # 1.0: separable after mapping
>
> a, b = np.array([1.0, 2.0]), np.array([3.0, 1.0])                # kernel = dot product of features
> f = lambda v: np.array([v[0] ** 2, np.sqrt(2) * v[0] * v[1], v[1] ** 2])
> print((a @ b) ** 2, f(a) @ f(b))                                  # 25.0 25.0
> ```

> [!REMEMBER]
> - SVM maximises the margin \( 2/\lVert w \rVert \); soft margin = \( \tfrac12\lVert w\rVert^2 + C\sum \text{hinge} \). Large C = tight fit.
> - Support vectors (points on or inside the margin) alone determine the boundary.
> - Kernel trick: the dual uses only dot products, so swap in \( k(x, z) = \varphi(x)\cdot\varphi(z) \); RBF γ sets each point's reach. Scale features first.

### Check yourself
- What does an SVM maximise? :: The margin: the distance between the decision boundary and the nearest points of each class.
- What are support vectors? :: Training points on or inside the margin; they alone determine the boundary.
- What does a large C do? :: Penalises violations heavily: narrower margin, closer fit, higher variance.
- What is the kernel trick? :: Replacing dot products with a kernel \( k(x, z) = \varphi(x)\cdot\varphi(z) \) to work in a high-dimensional feature space without computing φ.
- What happens with a very large RBF gamma? :: Each point's influence is tiny, the boundary becomes wiggly, and the model overfits.
- For w = (1, 1), what is the margin width? :: \( 2/\lVert w \rVert = 2/\sqrt{2} \approx 1.41 \).

### Flashcards
- SVM objective (soft margin) :: \( \tfrac12\lVert w\rVert^2 + C\sum_i \max(0, 1 - y_i(w\cdot x_i + b)) \): L2 regularisation plus hinge loss.
- Margin width :: \( 2/\lVert w \rVert \)
- Support vectors :: Points on or within the margin that define the boundary.
- Kernel trick :: Compute dot products in a mapped space via a kernel function, never building the features.
- RBF kernel :: \( \exp(-\gamma\lVert x - z\rVert^2) \); γ controls each point's reach.
- C in SVMs :: Large C fits training data tightly; small C gives a wider, more regularised margin.
- SVM scaling limitation :: Kernel SVM training is roughly \( O(n^2) \) to \( O(n^3) \); impractical for millions of samples.
- Mercer condition :: A kernel is valid if every Gram matrix it produces is positive semi-definite.

# Kernel methods beyond SVMs
<!-- mins: 16 | tags: kernels, kernel-ridge, gaussian-process, rkhs, kernel-pca, random-features -->

> [!TLDR]
> A kernel \( k(x, z) \) is a similarity function that secretly equals a dot product in some (possibly infinite) feature space. Any linear method that touches data only through dot products can be **kernelised**: ridge regression, PCA, k-means, even Bayesian regression (Gaussian processes). The **representer theorem** says the answer is always a weighted sum of bumps centred on training points, \( f(x) = \sum_i \alpha_i k(x_i, x) \); the price is an \( n \times n \) matrix, which random features and Nyström approximations tame.

> [!DEF] Kernel method
> Any learning algorithm rewritten so that it uses the data only through a kernel function (similarities between pairs of points), which lets a linear method such as ridge regression or PCA learn non-linear patterns.
> *Example:* kernel ridge regression, Gaussian processes, kernel PCA and kernel SVMs.

> [!DEF] Representer theorem
> A result stating that for a broad class of regularised learning problems over a kernel's function space, the best function is always a weighted sum of kernel "bumps" centred on the training points, \( f(x) = \sum_i \alpha_i k(x_i, x) \), so an infinite search reduces to finding \( n \) numbers.

> [!DEF] Kernel ridge regression (KRR)
> Ridge regression with the kernel trick: it predicts \( \hat{f}(x) = \sum_i \alpha_i k(x_i, x) \) with weights \( \alpha = (K + \lambda I)^{-1} y \), where \( K \) holds the kernel similarities between all pairs of training points; it fits smooth non-linear functions in closed form.

> [!DEF] Gaussian process (GP)
> A probability distribution over functions in which the values at any set of inputs are jointly Gaussian, with their covariances given by a kernel; used for regression, it yields a prediction plus an uncertainty band that widens away from the data.
> *Example:* modelling an expensive experiment's outcome as a function of temperature, with error bars, from only 10 runs.

## The problem

Linear models are fast, convex and well understood, but they draw straight boundaries. The classic fix is to add features (\( x^2, x_1 x_2, \sin x, \dots \)), but the number of polynomial features of degree \( p \) in \( d \) dimensions grows like \( d^p \): degree 3 on 1000 features is about 170 million columns.

The SVM lesson showed a way out for classification. This lesson shows that the trick is general: it turns *any* dot-product algorithm into a non-linear one, and it gives a clean mathematical picture (the RKHS) of what "smooth function" means.

## The intuition

> [!ANALOGY]
> Predicting the temperature at your house from weather stations: take every station's reading, weight it by how similar (close) the station is to you, and add up. A kernel method does exactly that, except the weights \( \alpha_i \) are *learned* so the sum fits the training data, and "similar" is whatever the kernel says.

```diagram
{"type":"plot","title":"Kernel ridge regression = a sum of bumps on the training points","x":[-1,3],"y":[-0.6,1.3],"xlabel":"x","ylabel":"f(x)",
 "series":[{"label":"training data","points":[[0,0],[1,1],[2,0]]}],
 "steps":[
  {"note":"Three training points. Each will own one Gaussian bump k(xᵢ, x) = exp(−(x − xᵢ)²)."},
  {"series":[{"label":"training data","points":[[0,0],[1,1],[2,0]]},{"label":"α₁·k(1, x), α₁ = 1.166","fn":"1.166*exp(-((x-1)^2))"},{"label":"α₀·k(0, x), α₀ = −0.383","fn":"-0.383*exp(-x*x)","style":"dashed"},{"label":"α₂·k(2, x), α₂ = −0.383","fn":"-0.383*exp(-((x-2)^2))","style":"dashed"}],"note":"Solve (K + λI)α = y: the middle bump is positive, the outer two negative, to pull the ends down."},
  {"series":[{"label":"training data","points":[[0,0],[1,1],[2,0]]},{"label":"f(x) = Σ αᵢ k(xᵢ, x)","fn":"1.166*exp(-((x-1)^2))-0.383*exp(-x*x)-0.383*exp(-((x-2)^2))"}],"note":"Their sum is the fitted function: 0.04, 0.88, 0.04 at the training points (λ = 0.1 shrinks it slightly)."}],
 "caption":"Every kernel method's prediction has this form; only how the α's are chosen differs."}
```

## How it works

> [!DEF] Gram matrix
> The \( n \times n \) table of kernel values (or dot products) between every pair of \( n \) data points, \( K_{ij} = k(x_i, x_j) \); it is all a kernel method needs to know about the training data.
> *Example:* for points 0, 1, 2 with an RBF kernel, the entry for points 0 and 2 is \( e^{-4} \approx 0.018 \).

> [!DEF] Positive semi-definite matrix (PSD)
> A symmetric matrix \( K \) for which \( v^\top K v \ge 0 \) for every vector \( v \); equivalently, all its eigenvalues are zero or positive. It is the matrix version of "non-negative", and the condition a valid kernel's Gram matrices must satisfy.

**1. Kernels.** A function \( k(x, z) \) is a valid (positive semi-definite) kernel if, for any points \( x_1, \dots, x_n \), the **Gram matrix** \( K_{ij} = k(x_i, x_j) \) is symmetric positive semi-definite. Then there is a feature map \( \varphi \) with \( k(x, z) = \langle \varphi(x), \varphi(z) \rangle \) (Mercer / Moore–Aronszajn).

```diagram
{"type":"matrix","title":"Gram matrix K for x = [0, 1, 2], RBF γ = 1","rows":["x=0","x=1","x=2"],"cols":["x=0","x=1","x=2"],"scale":"heat","digits":3,
 "values":[[1,0.368,0.018],[0.368,1,0.368],[0.018,0.368,1]],"hl":[[0,2]],
 "caption":"Entry (i, j) = exp(−(xᵢ − xⱼ)²): 1 on the diagonal, decaying with distance. Points 2 apart are almost unrelated (0.018)."}
```

Building new kernels from old ones: if \( k_1, k_2 \) are kernels, so are \( k_1 + k_2 \), \( c\,k_1 \) (\( c > 0 \)), \( k_1 k_2 \), \( f(x) k_1(x, z) f(z) \), and \( \exp(k_1) \). This is how Gaussian-process practitioners compose "trend + seasonality + noise" kernels.

**2. The representer theorem.** For any loss \( L \) and penalty that grows with the function's norm, the minimiser of
$$
\sum_{i=1}^n L\big(y_i, f(x_i)\big) + \lambda \lVert f \rVert_{\mathcal{H}}^2
$$
over the kernel's function space \( \mathcal{H} \) has the form \( f(x) = \sum_{i=1}^n \alpha_i k(x_i, x) \). An infinite-dimensional search collapses to \( n \) numbers \( \alpha_i \).

**3. Kernel ridge regression (KRR).** Squared loss plus that penalty gives a closed form:

$$
\alpha = (K + \lambda I)^{-1} y, \qquad \hat{f}(x) = \sum_i \alpha_i\,k(x_i, x) = k_x^\top \alpha
$$

where \( K \) is the \( n \times n \) Gram matrix, \( \lambda > 0 \) the ridge strength, \( y \) the targets and \( k_x \) the vector of kernel values between \( x \) and each training point. Compare ordinary ridge, \( w = (X^\top X + \lambda I)^{-1} X^\top y \): KRR is the same model written in terms of \( XX^\top \) (replaced by \( K \)) instead of \( X^\top X \).

> [!MATH] From ridge to kernel ridge in three lines
> Ridge: \( w = (X^\top X + \lambda I_d)^{-1} X^\top y \). The push-through identity \( (X^\top X + \lambda I_d)^{-1} X^\top = X^\top (X X^\top + \lambda I_n)^{-1} \) gives
> $$ w = X^\top \alpha, \quad \alpha = (X X^\top + \lambda I_n)^{-1} y, \quad \hat{f}(x) = w^\top x = \sum_i \alpha_i\, (x_i \cdot x) $$
> Now \( (XX^\top)_{ij} = x_i \cdot x_j \): every appearance of the data is a dot product. Replace \( x_i \cdot x_j \) with \( k(x_i, x_j) \) and you have KRR. Cost moves from \( O(d^3) \) (invert \( d \times d \)) to \( O(n^3) \) (invert \( n \times n \)), which is a win when \( d \) is huge or infinite.

## Worked example

\( x = [0, 1, 2] \), \( y = [0, 1, 0] \), RBF kernel \( \gamma = 1 \), \( \lambda = 0.1 \).

1. Gram matrix (above): \( K = \begin{pmatrix} 1 & 0.368 & 0.018 \\ 0.368 & 1 & 0.368 \\ 0.018 & 0.368 & 1 \end{pmatrix} \).
2. Solve \( (K + 0.1 I)\alpha = y \): \( \alpha = (-0.383, 1.166, -0.383) \).
3. Predict at \( x = 0.5 \): \( k_x = (e^{-0.25}, e^{-0.25}, e^{-2.25}) = (0.779, 0.779, 0.105) \), so \( \hat{f}(0.5) = 0.779(-0.383) + 0.779(1.166) + 0.105(-0.383) \approx 0.569 \).

The fit at the training points is \( (0.04, 0.88, 0.04) \): \( \lambda \) trades exact interpolation for smoothness.

## The kernel family

```diagram
{"type":"mindmap","width":520,"center":"Kernels","branches":[
 {"label":"Supervised","items":["SVM / SVR","Kernel ridge","Kernel logistic regression"],"hl":true},
 {"label":"Bayesian","items":["Gaussian processes","Bayesian optimisation"]},
 {"label":"Unsupervised","items":["Kernel PCA","Spectral clustering","Kernel k-means"]},
 {"label":"Testing","items":["MMD two-sample test","HSIC independence"]},
 {"label":"Scaling","items":["Nyström","Random Fourier features"]}]}
```

**Gaussian processes (GPs).** Put a prior on functions: any finite set of values \( f(x_1), \dots, f(x_n) \) is jointly Gaussian with covariance \( K \). With Gaussian noise of variance \( \sigma^2 \), the posterior mean is *exactly* KRR with \( \lambda = \sigma^2 \), and you also get a variance:

$$
\mu(x) = k_x^\top (K + \sigma^2 I)^{-1} y, \qquad s^2(x) = k(x, x) - k_x^\top (K + \sigma^2 I)^{-1} k_x
$$

```diagram
{"type":"plot","title":"Gaussian process posterior (same data, σ² = 0.1)","x":[-1,3],"y":[-2.2,2.2],"xlabel":"x","ylabel":"f(x)",
 "series":[{"label":"data","points":[[0,0],[1,1],[2,0]]},
 {"label":"posterior mean (= KRR)","kind":"line","points":[[-1,-0.12],[-0.75,-0.164],[-0.5,-0.176],[-0.25,-0.118],[0,0.038],[0.25,0.286],[0.5,0.569],[0.75,0.796],[1,0.883],[1.25,0.796],[1.5,0.569],[1.75,0.286],[2,0.038],[2.25,-0.118],[2.5,-0.176],[2.75,-0.164],[3,-0.12]]},
 {"label":"mean ± 2 sd","kind":"line","style":"dashed","points":[[-1,1.74],[-0.75,1.487],[-0.5,1.122],[-0.25,0.743],[0,0.637],[0.25,0.998],[0.5,1.377],[0.75,1.502],[1,1.478],[1.25,1.502],[1.5,1.377],[1.75,0.998],[2,0.637],[2.25,0.743],[2.5,1.122],[2.75,1.487],[3,1.74]]},
 {"kind":"line","style":"dashed","points":[[-1,-1.979],[-0.75,-1.815],[-0.5,-1.475],[-0.25,-0.98],[0,-0.56],[0.25,-0.426],[0.5,-0.24],[0.75,0.09],[1,0.289],[1.25,0.09],[1.5,-0.24],[1.75,-0.426],[2,-0.56],[2.25,-0.98],[2.5,-1.475],[2.75,-1.815],[3,-1.979]]}],
 "caption":"The band is narrow near data and widens back to the prior far from it: the model knows where it is guessing. This is what Bayesian optimisation exploits."}
```

**Kernel PCA.** Centre the Gram matrix (\( \tilde{K} = HKH \), \( H = I - \tfrac{1}{n}\mathbf{1}\mathbf{1}^\top \)) and take its top eigenvectors: PCA in feature space, which can unroll curved structure that linear PCA cannot.

**Nadaraya–Watson smoothing.** The simplest kernel predictor, \( \hat{f}(x) = \frac{\sum_i k(x_i, x)\,y_i}{\sum_i k(x_i, x)} \): a similarity-weighted average with no fitting at all. It is the "soft kNN", and the same formula as attention in transformers (query–key similarities weighting values).

> [!KEY]
> Kernel = similarity = dot product in feature space. Kernelising a method means rewriting it so data only appear in dot products, then swapping in \( k \). The answer is always \( \sum_i \alpha_i k(x_i, \cdot) \).

## Scaling up

> [!DEF] Random Fourier features
> An approximation for shift-invariant kernels (those that depend only on the difference \( x - z \)), such as RBF: map each input to D random cosine features, \( \cos(\omega_j \cdot x + b_j) \) with frequencies drawn from a distribution set by the kernel, so that dot products of these features approximate the kernel and a plain linear model can replace the \( n \times n \) Gram matrix.

Exact kernel methods need the \( n \times n \) Gram matrix: \( O(n^2) \) memory and \( O(n^3) \) time. At \( n = 100{,}000 \) that is 80 GB in float64. Two standard approximations:

- **Nyström**: pick \( m \ll n \) landmark points, approximate \( K \approx K_{nm} K_{mm}^{-1} K_{mn} \). Cost \( O(nm^2) \).
- **Random Fourier features** (Rahimi and Recht, 2007): for shift-invariant kernels like RBF, draw \( \omega_j \sim \mathcal{N}(0, 2\gamma I) \), \( b_j \sim U[0, 2\pi] \) and use \( z(x) = \sqrt{2/D}\,[\cos(\omega_j \cdot x + b_j)]_{j=1}^{D} \); then \( z(x)\cdot z(x') \approx k(x, x') \). Train a plain *linear* model on \( z(x) \).

```diagram
{"type":"compare","title":"Same model, two ways to compute it","cols":[
 {"title":"Dual (exact kernel)","points":["n × n Gram matrix","O(n³) train, O(n) per prediction","Any valid kernel, even infinite features","Best below ~20k rows"],"verdict":"Small data"},
 {"title":"Primal (approximate features)","points":["n × D feature matrix","O(nD²) train, O(D) per prediction","Nyström or random Fourier features","Scales to millions with SGD"],"verdict":"Big data","hl":true}]}
```

## Pitfalls

> [!PITFALL]
> - Unscaled features with RBF kernels: one feature dominates every distance.
> - Choosing \( \gamma \) and \( \lambda \) separately or on a linear grid; tune both on a log grid by cross-validation (or by GP marginal likelihood).
> - Running exact kernel methods on 10^6 rows: memory explodes before time does.
> - Reading GP uncertainty as calibrated when the kernel is wrong (e.g. a smooth RBF on a function with jumps): the band is only as honest as the prior.
> - Kernel PCA has no exact inverse map: reconstructing inputs (pre-images) needs an extra approximation.

> [!INTERVIEW]
> "What is a kernel?" (a PSD similarity = dot product in some feature space), "name kernel methods besides SVMs" (kernel ridge, GPs, kernel PCA, spectral clustering), "how does kernel ridge relate to Gaussian processes?" (same mean, GP adds variance), and "how would you scale an RBF model to 10 million rows?" (random Fourier features or Nyström plus a linear model, or switch to boosting / neural nets).

> [!DEEP] RKHS intuition: what "smooth" means to a kernel
> **The space.** Start with the functions \( k(x_i, \cdot) \), bumps centred on points. Take all finite combinations \( f = \sum_i \alpha_i k(x_i, \cdot) \) and define the inner product \( \langle k(x, \cdot), k(z, \cdot) \rangle_{\mathcal{H}} = k(x, z) \). Completing this space gives the **reproducing kernel Hilbert space** \( \mathcal{H} \). The name comes from the **reproducing property**: \( \langle f, k(x, \cdot) \rangle_{\mathcal{H}} = f(x) \). Evaluating a function is taking a dot product with a bump, so \( \varphi(x) = k(x, \cdot) \) is the canonical (possibly infinite) feature map.
>
> **The norm is a smoothness measure.** For \( f = \sum_i \alpha_i k(x_i, \cdot) \), \( \lVert f \rVert_{\mathcal{H}}^2 = \alpha^\top K \alpha \). For the RBF kernel, in Fourier terms \( \lVert f \rVert_{\mathcal{H}}^2 \propto \int |\hat{f}(\omega)|^2 e^{\lVert\omega\rVert^2/(4\gamma)}\,d\omega \): high frequencies are penalised *exponentially*. So "ridge in the RKHS" means "fit the data with the least wiggly function the kernel can express", and \( \gamma \) sets how expensive wiggles are. By Cauchy–Schwarz, \( |f(x) - f(z)| \le \lVert f \rVert_{\mathcal{H}}\,\lVert k(x,\cdot) - k(z,\cdot) \rVert_{\mathcal{H}} \): small norm means nearby points get nearby predictions.
>
> **Representer theorem, proof sketch** (Kimeldorf and Wahba, 1971; Schölkopf, Herbrich and Smola, 2001). Split any \( f \in \mathcal{H} \) as \( f = f_\parallel + f_\perp \), with \( f_\parallel \) in the span of \( \{k(x_i, \cdot)\} \) and \( f_\perp \) orthogonal to it. By the reproducing property \( f(x_i) = \langle f, k(x_i, \cdot)\rangle = f_\parallel(x_i) \): \( f_\perp \) does not change any training prediction, so the loss ignores it, but it adds \( \lVert f_\perp \rVert^2 \) to the penalty. The optimum therefore has \( f_\perp = 0 \).
>
> **Mercer view.** A continuous PSD kernel has an eigen-expansion \( k(x, z) = \sum_j \lambda_j e_j(x) e_j(z) \), so \( \varphi(x) = (\sqrt{\lambda_j} e_j(x))_j \). The RKHS norm is \( \sum_j c_j^2/\lambda_j \) for \( f = \sum_j c_j e_j \): components along small-eigenvalue (usually high-frequency) directions are expensive. Kernel ridge shrinks each eigen-direction by \( \lambda_j/(\lambda_j + \lambda) \), the same spectral filter as ridge regression in feature space.
>
> **Bochner and random features.** A shift-invariant kernel \( k(x - z) \) is PSD iff it is the Fourier transform of a non-negative measure \( p(\omega) \) (Bochner). So \( k(x - z) = E_{\omega \sim p}[\cos(\omega\cdot(x - z))] \), and Monte Carlo sampling of \( \omega \) gives random Fourier features; the error falls like \( 1/\sqrt{D} \). For RBF, \( p \) is Gaussian.
>
> **Connections that matter today.** (1) Infinitely wide neural networks trained by gradient descent behave like kernel regression with the *neural tangent kernel* (Jacot et al., 2018), and like GPs at initialisation (Neal, 1996); finite nets beat kernels because they *learn* features. (2) Attention is a Nadaraya–Watson smoother with a learned, exponentiated dot-product kernel; "linear attention" papers approximate it with random features (Performer, 2021). (3) The **maximum mean discrepancy** \( \text{MMD}^2 = \lVert \mu_P - \mu_Q \rVert_{\mathcal{H}}^2 \) compares two distributions by their mean embeddings; it is a standard drift and two-sample test.

> [!TRY] Kernel ridge by hand, GP uncertainty, and random features
> ```python
> import numpy as np
> from sklearn.kernel_ridge import KernelRidge
> from sklearn.gaussian_process import GaussianProcessRegressor
> from sklearn.gaussian_process.kernels import RBF
> from sklearn.kernel_approximation import RBFSampler
> from sklearn.linear_model import Ridge
>
> x = np.array([0.0, 1.0, 2.0]); y = np.array([0.0, 1.0, 0.0])
> K = np.exp(-(x[:, None] - x[None, :]) ** 2)                # (3, 3) Gram matrix, gamma = 1
> alpha = np.linalg.solve(K + 0.1 * np.eye(3), y)
> kx = np.exp(-(0.5 - x) ** 2)                                # kernel between x = 0.5 and each training point
> print(alpha.round(3), round(kx @ alpha, 3))                 # [-0.383 1.166 -0.383] 0.569
>
> krr = KernelRidge(kernel="rbf", gamma=1.0, alpha=0.1).fit(x[:, None], y)   # sklearn's alpha = our lambda
> print(krr.predict([[0.5]]).round(3))                                    # [0.569]
>
> gp = GaussianProcessRegressor(RBF(length_scale=np.sqrt(0.5)), alpha=0.1, optimizer=None).fit(x[:, None], y)
> mu, sd = gp.predict(np.array([[0.5], [3.0]]), return_std=True)          # length_scale²·2 = 1/gamma
> print(mu.round(3), sd.round(3))                                         # same mean as KRR; sd larger far away
>
> rng = np.random.default_rng(0)                                          # random Fourier features at scale
> X = rng.uniform(-3, 3, (20000, 1)); t = np.sin(2 * X[:, 0]) + 0.1 * rng.normal(size=20000)
> Z = RBFSampler(gamma=1.0, n_components=300, random_state=0).fit_transform(X)   # (20000, 300)
> lin = Ridge(alpha=1e-3).fit(Z, t)
> print("R2 of a linear model on random features:", round(lin.score(Z, t), 3))
> ```

> [!REMEMBER]
> - A kernel is a PSD similarity equal to a dot product in some feature space; any dot-product algorithm can be kernelised.
> - Representer theorem: solutions are \( \sum_i \alpha_i k(x_i, \cdot) \); kernel ridge has \( \alpha = (K + \lambda I)^{-1} y \), and a GP gives the same mean plus uncertainty.
> - Exact kernels cost \( O(n^3) \); scale with Nyström or random Fourier features plus a linear model.

### Check yourself
- What property makes a function a valid kernel? :: Every Gram matrix it produces is symmetric positive semi-definite.
- State the representer theorem informally. :: The regularised minimiser over the RKHS is a weighted sum of kernel bumps on the training points, \( \sum_i \alpha_i k(x_i, \cdot) \).
- Write the kernel ridge regression solution. :: \( \alpha = (K + \lambda I)^{-1} y \), prediction \( \hat{f}(x) = \sum_i \alpha_i k(x_i, x) \).
- How does a Gaussian process relate to kernel ridge regression? :: Its posterior mean equals KRR with \( \lambda = \sigma^2 \); it also provides a predictive variance.
- How do random Fourier features make RBF methods scale? :: They map inputs to D random cosine features whose dot products approximate the kernel, so a linear model in D dimensions replaces the n × n Gram matrix.

### Flashcards
- Kernel (formal) :: Symmetric function with PSD Gram matrices; equals \( \langle \varphi(x), \varphi(z) \rangle \) for some feature map.
- Representer theorem :: Regularised RKHS solutions have the form \( \sum_i \alpha_i k(x_i, \cdot) \).
- Kernel ridge regression :: \( \alpha = (K + \lambda I)^{-1} y \); \( O(n^3) \) training.
- Reproducing property :: \( \langle f, k(x, \cdot) \rangle_{\mathcal{H}} = f(x) \).
- RKHS norm :: \( \lVert f \rVert^2 = \alpha^\top K \alpha \); measures wiggliness as seen by the kernel.
- Gaussian process :: Prior over functions with covariance k; posterior mean = KRR, plus predictive variance.
- Random Fourier features :: \( \cos(\omega \cdot x + b) \) with \( \omega \) from the kernel's spectrum; dot products approximate a shift-invariant kernel.
- Nadaraya–Watson :: \( \sum_i k(x_i, x) y_i / \sum_i k(x_i, x) \); soft kNN; same form as attention.

# Naive Bayes
<!-- mins: 12 | tags: naive-bayes, bayes, text-classification, generative -->

> [!TLDR]
> Naive Bayes applies Bayes' theorem with one bold shortcut: features are assumed **independent given the class**, so the likelihood factorises into a product of per-feature terms that are estimated by counting. It trains in one pass, works with tiny data and huge vocabularies, and is a strong text baseline. Its probabilities are overconfident because correlated evidence gets counted twice, but its *ranking* of classes is often right.

> [!DEF] Bayes' theorem
> The rule for reversing a conditional probability: \( P(A \mid B) = P(B \mid A)\,P(A) / P(B) \). In classification it turns "how likely is this evidence if the class is c" plus the class's base rate into "how likely is class c given this evidence".
> *Example:* if 40% of mail is spam and "free" appears in 50% of spam but 5% of normal mail, then \( P(\text{spam} \mid \text{"free"}) = 0.2/0.23 \approx 0.87 \).

> [!DEF] Conditional independence
> Two variables are independent given a third if, once you know the third, learning one tells you nothing more about the other: \( P(A, B \mid C) = P(A \mid C)\,P(B \mid C) \).
> *Example:* two words in an email treated as unrelated once you know whether the email is spam.

> [!DEF] Naive Bayes
> A family of probabilistic classifiers that apply Bayes' theorem under the simplifying assumption that all features are conditionally independent given the class, so each class's score is its prior times a product of per-feature probabilities estimated by counting.

> [!DEF] Laplace smoothing (additive smoothing)
> Adding a small constant \( \alpha \) (1 for Laplace) to every count before turning counts into probabilities, so that a feature never seen with a class gets a small non-zero probability instead of zero.
> *Example:* a word seen 0 times among 1,000 ham words with a 5,000-word vocabulary gets \( 1/6000 \) instead of 0.

## Why this exists

Naive Bayes is a fast, simple classifier that applies Bayes' theorem with one bold simplifying assumption. It trains in a single pass over the data, works with very little data, and was the classic spam filter. It is still a strong baseline for text classification and a common interview question because it tests Bayes' theorem and independence.

## The model

We want \( P(c \mid x_1, \dots, x_d) \) for class \( c \) and features \( x_j \). Bayes' theorem:

$$
P(c \mid x_1, \dots, x_d) \propto P(c)\,P(x_1, \dots, x_d \mid c)
$$

Estimating the joint \( P(x_1, \dots, x_d \mid c) \) is hopeless with many features (too many combinations). The **naive assumption**: features are conditionally independent given the class. Then the joint factorises:

$$
P(c \mid x) \propto P(c) \prod_{j=1}^d P(x_j \mid c), \qquad \hat{c} = \arg\max_c\; P(c) \prod_j P(x_j \mid c)
$$

"Naive" because it is almost never literally true (the words "machine" and "learning" are not independent). Yet the classifier often works well because it only needs the *ranking* of classes to be right, not the exact probabilities.

```diagram
{"type":"flow","title":"The naive Bayes assumption as a picture","gap":[150,90],"nodes":[
 {"id":"c","label":"Class c","sub":"spam / ham","col":1,"row":0,"hl":true},
 {"id":"x1","label":"\"free\"","col":0,"row":1},
 {"id":"x2","label":"\"meeting\"","col":1,"row":1},
 {"id":"x3","label":"\"prize\"","col":2,"row":1}],
 "edges":[{"from":"c","to":"x1"},{"from":"c","to":"x2"},{"from":"c","to":"x3"}],
 "caption":"The class generates each word independently; there are no arrows between words. Reality has them, the model ignores them."}
```

> [!ANALOGY]
> A detective who treats every clue as independent: "the suspect was in town" and "the suspect's car was in town" each multiply the odds of guilt, even though the second mostly repeats the first. The detective still usually points at the right suspect, but is far too sure of it.

## Worked spam example

From training data:

| Quantity | spam | ham |
|---|---|---|
| prior \( P(c) \) | 0.4 | 0.6 |
| \( P(\text{"free"} \mid c) \) | 0.5 | 0.05 |
| \( P(\text{"meeting"} \mid c) \) | 0.1 | 0.4 |

A new email contains "free" and "meeting":

- spam score: \( 0.4 \times 0.5 \times 0.1 = 0.020 \)
- ham score: \( 0.6 \times 0.05 \times 0.4 = 0.012 \)
- normalise: \( P(\text{spam} \mid \text{email}) = 0.020 / (0.020 + 0.012) = 0.625 \)

Predict spam, with probability 0.625. "Free" pushed strongly towards spam (10x more likely in spam), "meeting" pushed back towards ham (4x), and the prior favoured ham.

```diagram
{"type":"bars","title":"Updating P(class | words) one word at a time","items":[{"label":"P(spam)","value":0.4,"hl":true},{"label":"P(ham)","value":0.6}],
 "steps":[
  {"note":"Prior only: 40% spam."},
  {"items":[{"label":"P(spam)","value":0.87,"hl":true},{"label":"P(ham)","value":0.13}],"note":"After \"free\" (likelihood ratio 0.5 / 0.05 = 10): odds 0.67 → 6.7, so P(spam) = 0.87."},
  {"items":[{"label":"P(spam)","value":0.625,"hl":true},{"label":"P(ham)","value":0.375}],"note":"After \"meeting\" (ratio 0.1 / 0.4 = 1/4): odds 6.7 → 1.67, so P(spam) = 0.625."}]}
```

> [!MATH] Naive Bayes is a linear model in log-odds
> Divide the two class scores and take logs:
> $$ \log\frac{P(\text{spam} \mid x)}{P(\text{ham} \mid x)} = \underbrace{\log\frac{P(\text{spam})}{P(\text{ham})}}_{\text{bias}} + \sum_j \underbrace{\log\frac{P(x_j \mid \text{spam})}{P(x_j \mid \text{ham})}}_{\text{weight of word } j} $$
> Each word adds a fixed amount of evidence. Here: \( \log(0.4/0.6) = -0.405 \), \( \log 10 = 2.303 \), \( \log(1/4) = -1.386 \); total 0.511, and \( \sigma(0.511) = 0.625 \). So multinomial and Bernoulli NB have the same functional form as logistic regression; they just set the weights by counting instead of by optimising.

## Training is just counting

For text (multinomial Naive Bayes):

$$
P(c) = \frac{\#\text{docs in } c}{\#\text{docs}}, \qquad P(w \mid c) = \frac{\text{count}(w, c) + \alpha}{\sum_{w'} \text{count}(w', c) + \alpha V}
$$

where \( V \) is the vocabulary size and \( \alpha \) the smoothing constant (\( \alpha = 1 \): Laplace smoothing).

**Why smoothing**: if "unsubscribe" never appeared in ham during training, \( P(\text{"unsubscribe"} \mid \text{ham}) = 0 \), and one word would zero out the whole product regardless of all other evidence. Adding \( \alpha \) to every count prevents zeros. This is the same overconfidence issue as MLE with tiny data.

> [!EXAMPLE] Laplace smoothing by hand
> Ham has 1,000 word tokens, vocabulary \( V = 5{,}000 \), "unsubscribe" appeared 0 times in ham. Unsmoothed: \( 0/1000 = 0 \). With \( \alpha = 1 \): \( (0 + 1)/(1000 + 5000) = 1/6000 \approx 0.00017 \). Small, but no longer able to veto all other evidence.

## Log space

Multiplying hundreds of small probabilities underflows to 0.0 in floating point. Implementations sum logarithms instead:

$$
\text{score}(c) = \log P(c) + \sum_j \log P(x_j \mid c)
$$

The argmax is unchanged because log is increasing.

## Variants

| Variant | Features | Use |
|---|---|---|
| Multinomial NB | word counts | text classification |
| Bernoulli NB | binary present/absent | short texts, binary features |
| Gaussian NB | continuous, modelled as Gaussian per class | numeric features |
| Complement NB | counts | text with imbalanced classes |

Gaussian NB uses \( P(x_j \mid c) = \frac{1}{\sqrt{2\pi\sigma_{jc}^2}} \exp\!\left(-\frac{(x_j - \mu_{jc})^2}{2\sigma_{jc}^2}\right) \), with a mean \( \mu_{jc} \) and variance \( \sigma_{jc}^2 \) per feature per class.

## Strengths and weaknesses

Strengths: extremely fast training and prediction; works with small data; handles thousands of features; easy to update incrementally; good baseline for text.

Weaknesses: the independence assumption makes predicted probabilities poorly calibrated (often pushed towards 0 or 1, because correlated evidence is counted multiple times); cannot learn feature interactions; usually beaten by logistic regression or modern models given enough data.

> [!DEF] Generative model
> A model of how the data are produced: it learns the class prior \( P(c) \) and the distribution of the inputs within each class \( P(x \mid c) \), then classifies with Bayes' theorem (and can, in principle, generate new inputs).
> *Example:* Naive Bayes.

> [!DEF] Discriminative model
> A model that learns \( P(c \mid x) \) or the decision boundary directly from inputs to labels, without modelling how the inputs themselves are distributed.
> *Example:* logistic regression.

Generative vs discriminative: Naive Bayes is generative (models \( P(x \mid c) \) and \( P(c) \)), logistic regression is discriminative (models \( P(c \mid x) \) directly). With little data the generative model often wins; with more data the discriminative one usually does.

```diagram
{"type":"plot","title":"Generative vs discriminative: typical learning curves (Ng and Jordan, 2001)","x":[10,1000],"y":[0,0.5],"xlabel":"training examples","ylabel":"test error",
 "series":[{"label":"naive Bayes","fn":"0.17+0.3*exp(-x/40)"},{"label":"logistic regression","fn":"0.1+0.38*exp(-x/250)"}],
 "marks":[{"x":420,"label":"curves cross"}],
 "caption":"NB approaches its (higher) asymptotic error quickly; logistic regression starts worse but ends better. Shapes are illustrative."}
```

> [!PITFALL]
> - Forgetting smoothing: one unseen word zeroes a class.
> - Using NB probabilities as real risks: they are overconfident; calibrate (isotonic or Platt) if you need probabilities.
> - Feeding Gaussian NB heavily skewed features: transform (log) first or the per-class Gaussian is a poor fit.
> - Duplicated or near-duplicate features: each copy multiplies the evidence again.

> [!INTERVIEW]
> Expect "derive Naive Bayes from Bayes' theorem", "why naive?", "why smoothing?", "why logs?", and "generative vs discriminative?". A strong extra: "NB's log-odds are a linear function of the features, the same form as logistic regression, but with weights set by counting rather than by minimising log loss."

> [!DEEP] What experts know about Naive Bayes
> **Why it classifies well despite the wrong assumption.** Domingos and Pazzani (1997) showed NB is optimal under 0-1 loss for many distributions where independence fails badly: the argmax only needs the *sign* of the log-odds right, and errors from double-counting often push in the correct direction. Probability estimates are a different story: \( k \) perfectly correlated copies of a feature multiply its log-likelihood ratio by \( k \), driving outputs towards 0 or 1.
>
> **Ng and Jordan (2001).** For the generative/discriminative pair NB and logistic regression, NB reaches its asymptotic error with \( O(\log d) \) examples, logistic regression needs \( O(d) \); but logistic regression's asymptotic error is lower or equal, because it does not commit to a wrong model of \( P(x \mid c) \). Hence the crossing learning curves.
>
> **Smoothing is a Bayesian prior.** Laplace's \( +\alpha \) is the posterior mean of the word distribution under a symmetric Dirichlet(\( \alpha \)) prior; \( \alpha = 1 \) is uniform. In practice tune \( \alpha \) by cross-validation; values like 0.1 often beat 1 on large vocabularies.
>
> **Gaussian NB and LDA.** If all classes share the same per-feature variances, the quadratic terms cancel and the Gaussian NB boundary is linear, a diagonal-covariance version of linear discriminant analysis. Class-specific variances give a quadratic boundary.
>
> **Better text variants.** Complement NB (Rennie et al., 2003) estimates each class's parameters from all *other* classes, fixing skew from unbalanced training sizes, and adds TF-IDF and length normalisation. NB-SVM (Wang and Manning, 2012) uses NB log-count ratios as feature scalings for a linear SVM or logistic regression and was a very strong sentiment baseline before transformers.
>
> **Streaming.** Because training is counting, NB updates online in \( O(\text{tokens}) \) per document (`partial_fit`), and counts can be summed across machines: an embarrassingly parallel, mergeable model.

> [!TRY] Spam vs ham, by library and by hand
> ```python
> import numpy as np
> from sklearn.feature_extraction.text import CountVectorizer
> from sklearn.naive_bayes import MultinomialNB
> from sklearn.pipeline import make_pipeline
>
> texts = ["win free money now", "free prize claim now", "cheap pills free offer",
>          "meeting at noon tomorrow", "project meeting notes attached", "lunch tomorrow with the team"]
> labels = ["spam", "spam", "spam", "ham", "ham", "ham"]
>
> model = make_pipeline(CountVectorizer(), MultinomialNB(alpha=1.0))   # counts -> NB with Laplace smoothing
> model.fit(texts, labels)
> tests = ["free money meeting", "team meeting tomorrow", "claim your free prize"]
> for t, p in zip(tests, model.predict_proba(tests)):
>     print(f"{t:25s} P(ham)={p[0]:.2f} P(spam)={p[1]:.2f}")          # classes sorted: ham, spam
>
> # The worked example by hand, in log space
> log_spam = np.log(0.4) + np.log(0.5) + np.log(0.1)
> log_ham = np.log(0.6) + np.log(0.05) + np.log(0.4)
> p_spam = np.exp(log_spam) / (np.exp(log_spam) + np.exp(log_ham))
> print(round(p_spam, 3))                                              # 0.625
> print(round(1 / (1 + np.exp(-(log_spam - log_ham))), 3))             # same: sigmoid of the log-odds
> ```
> Then duplicate the word "free" in a test email ("free free money") and watch P(spam) jump: each copy counts as new evidence.

> [!REMEMBER]
> - \( P(c \mid x) \propto P(c)\prod_j P(x_j \mid c) \): independence given the class turns an impossible joint into counts.
> - Smooth the counts (\( +\alpha \)) and work in log space.
> - Good ranking, overconfident probabilities; generative NB wins with little data, discriminative logistic regression with more.

### Check yourself
- What is the naive assumption? :: Features are conditionally independent given the class.
- Write the Naive Bayes decision rule. :: Predict \( \arg\max_c P(c)\prod_j P(x_j \mid c) \) (sum of logs in practice).
- Why is Laplace smoothing needed? :: A word unseen in a class would get probability 0 and zero out the whole product.
- Why compute in log space? :: Products of many small probabilities underflow; sums of logs do not, and the argmax is unchanged.
- Why are Naive Bayes probabilities poorly calibrated? :: Correlated features are treated as independent evidence and counted multiple times, pushing probabilities to extremes.

### Flashcards
- Naive Bayes rule :: \( P(c \mid x) \propto P(c)\prod_j P(x_j \mid c) \)
- Naive assumption :: Conditional independence of features given the class.
- Laplace smoothing :: Add α (1) to every count so unseen features never get zero probability.
- Multinomial NB :: Word-count features; the classic text classifier.
- Gaussian NB :: Continuous features modelled as a Gaussian per class.
- Generative vs discriminative :: Generative models \( P(x \mid c)P(c) \) (NB); discriminative models \( P(c \mid x) \) (logistic regression).
- Naive Bayes strengths :: Very fast, works with little data and many features; strong text baseline.
- NB as a linear model :: Log-odds = log prior ratio + sum of per-feature log-likelihood ratios.

# Clustering: k-means, hierarchical, DBSCAN
<!-- mins: 17 | tags: unsupervised, clustering, kmeans, hierarchical, dbscan, gmm -->

> [!TLDR]
> Clustering groups unlabelled points so that points in a group are similar. **k-means** alternates "assign each point to the nearest centre" and "move each centre to the mean of its points"; it is fast but assumes round, similar-sized clusters and needs k. **Hierarchical** clustering builds a merge tree you can cut at any level; **DBSCAN** grows clusters through dense regions, finds arbitrary shapes, and labels outliers as noise.

> [!DEF] Clustering
> An unsupervised learning task: dividing unlabelled data points into groups (clusters) so that points in the same group are more similar to each other than to points in other groups.
> *Example:* grouping customers into segments by spending patterns.

> [!DEF] k-means
> A clustering algorithm that splits data into k groups by alternating two steps until nothing changes: assign each point to the nearest of k centre points (centroids), then move each centroid to the mean of its assigned points.
> *Example:* on 1, 2, 3, 10, 11, 12 with k = 2 it settles on centroids 2 and 11.

> [!DEF] Agglomerative clustering (hierarchical clustering)
> A clustering method that starts with every point as its own cluster and repeatedly merges the two closest clusters, recording the merges as a tree (a dendrogram) that can be cut at any height to get a chosen number of clusters.

> [!DEF] DBSCAN (density-based spatial clustering of applications with noise)
> A clustering algorithm that forms clusters from dense regions: points with at least `min_samples` neighbours within radius `eps` are core points, core points within `eps` of each other are chained into one cluster, and points near no core point are labelled noise.
> *Example:* separating two interleaved crescent-shaped groups that k-means would cut with a straight line.

## Why this exists

Often you have data but no labels: customers, documents, sensor readings. Clustering groups similar items so you can discover segments, summarise data, detect anomalies, or create pseudo-labels. k-means is the workhorse and a classic "implement it by hand" exercise; hierarchical clustering and DBSCAN cover cases where k-means fails.

> [!ANALOGY]
> Placing k ice-cream vans on a beach. Each sunbather walks to the nearest van (assign). Each van then drives to the middle of its customers (update). Repeat until no one switches van. That is k-means, and like the vans it can get stuck in a merely decent arrangement.

## k-means: the algorithm

Goal: split \( n \) points into \( k \) clusters so that each point is close to its cluster's centre (centroid).

```text
1. choose k initial centroids
2. ASSIGN: each point joins the cluster of its nearest centroid
3. UPDATE: each centroid moves to the mean of its assigned points
4. repeat 2-3 until assignments stop changing
```

> [!DEF] Inertia (within-cluster sum of squares)
> The quantity k-means minimises: the sum, over all points, of the squared distance from each point to the centroid of its cluster; lower means tighter clusters, but it always falls as k grows.
> *Example:* clusters {1, 2, 3} and {10, 11, 12} with centroids 2 and 11 have inertia \( (1+0+1)+(1+0+1) = 4 \).

Objective being minimised (inertia, within-cluster sum of squares), with \( \mu_c \) the centroid of cluster \( c \):

$$
J = \sum_{i=1}^n \lVert x_i - \mu_{c(i)} \rVert^2
$$

Each step can only lower \( J \), so the algorithm always converges, though possibly to a local optimum.

> [!MATH] Why each step lowers J
> **Assign** (centroids fixed): each term \( \lVert x_i - \mu_{c(i)}\rVert^2 \) is minimised separately by choosing the nearest centroid, so \( J \) cannot rise. **Update** (assignments fixed): \( \sum_{i \in c}\lVert x_i - \mu\rVert^2 \) is a convex quadratic in \( \mu \) with gradient \( -2\sum_{i \in c}(x_i - \mu) = 0 \Rightarrow \mu = \) the mean. So k-means is **coordinate descent** on \( J \). There are finitely many assignments and \( J \) never increases, so it terminates.

## Worked by hand

1-D points: \( 1, 2, 3, 10, 11, 12 \), \( k = 2 \). Deliberately poor initial centroids: \( c_1 = 1 \), \( c_2 = 2 \).

```diagram
{"type":"plot","title":"k-means on 1, 2, 3, 10, 11, 12 (k = 2)","x":[0,13],"y":[-1,1],"xlabel":"x","series":[{"label":"unassigned","points":[[1,0],[2,0],[3,0],[10,0],[11,0],[12,0]]}],
 "marks":[{"x":1,"label":"c₁ = 1"},{"x":2,"label":"c₂ = 2"}],
 "steps":[
  {"note":"Start: deliberately poor centroids c₁ = 1 and c₂ = 2."},
  {"series":[{"label":"cluster 1","points":[[1,0]]},{"label":"cluster 2","points":[[2,0],[3,0],[10,0],[11,0],[12,0]]}],"note":"Iteration 1, assign: only 1 is closer to c₁; everything else joins c₂."},
  {"series":[{"label":"cluster 1","points":[[1,0]]},{"label":"cluster 2","points":[[2,0],[3,0],[10,0],[11,0],[12,0]]}],"marks":[{"x":1,"label":"c₁ = 1"},{"x":7.6,"label":"c₂ = 7.6"}],"note":"Update: c₂ = (2 + 3 + 10 + 11 + 12)/5 = 7.6."},
  {"series":[{"label":"cluster 1","points":[[1,0],[2,0],[3,0]]},{"label":"cluster 2","points":[[10,0],[11,0],[12,0]]}],"marks":[{"x":1,"label":"c₁ = 1"},{"x":7.6,"label":"c₂ = 7.6"}],"note":"Iteration 2, assign: 2 (1 vs 5.6) and 3 (2 vs 4.6) switch to c₁."},
  {"series":[{"label":"cluster 1","points":[[1,0],[2,0],[3,0]]},{"label":"cluster 2","points":[[10,0],[11,0],[12,0]]}],"marks":[{"x":2,"label":"c₁ = 2"},{"x":11,"label":"c₂ = 11"}],"note":"Update: c₁ = 2, c₂ = 11. Iteration 3 changes nothing: converged with inertia 4."}]}
```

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

> [!DEF] k-means++
> A way of choosing k-means' starting centroids so they are spread out: the first is a random data point, and each next one is a data point chosen with probability proportional to its squared distance from the nearest centroid already chosen.

Bad starts can lead to bad local optima (e.g. two centroids inside one true cluster). **k-means++** picks initial centroids spread apart: the first at random, each next one with probability proportional to its squared distance from the nearest already-chosen centroid. scikit-learn uses it by default and also runs several initialisations (`n_init`), keeping the best inertia.

## Choosing k

> [!DEF] Silhouette score
> A clustering quality measure computed per point as \( (b - a)/\max(a, b) \), where \( a \) is the point's mean distance to its own cluster and \( b \) its mean distance to the nearest other cluster; it ranges from -1 to 1, and a higher average means tighter, better-separated clusters.
> *Example:* \( a = 1 \), \( b = 4 \) gives \( 3/4 = 0.75 \).

- **Elbow method**: plot inertia against \( k \). Inertia always falls as \( k \) grows; look for the "elbow" where improvement slows sharply.
- **Silhouette score**: for each point, compare the mean distance to its own cluster (\( a \)) with the mean distance to the nearest other cluster (\( b \)): \( s = \frac{b - a}{\max(a, b)} \), from −1 to 1. Pick the \( k \) with the highest average.
- **Domain needs**: often \( k \) is a business choice ("we can run 5 marketing campaigns").

```diagram
{"type":"plot","title":"Elbow and silhouette on 4 well-separated blobs (500 points)","x":[1,8],"y":[0,5200],"xlabel":"k","ylabel":"inertia",
 "series":[{"label":"inertia","kind":"line","points":[[1,5035],[2,2231],[3,1158],[4,603],[5,539],[6,484],[7,424],[8,377]]}],
 "marks":[{"at":[4,603],"label":"elbow at k = 4 (silhouette peaks: 0.583)"}],
 "caption":"Inertia keeps falling with k, so look for the bend; silhouette scores were 0.51, 0.53, 0.58, 0.51, 0.43 for k = 2…6."}
```

## k-means assumptions and failure modes

k-means implicitly assumes clusters are roughly spherical, similar in size, and similar in density, because it uses distance to a mean. It fails on two concentric rings, two crescent moons, or one huge cluster next to a tiny one.

```diagram
{"type":"plot","title":"Two moons: k-means vs DBSCAN (50 of 400 points shown)","x":[-1.2,2.2],"y":[-0.8,1.3],"xlabel":"x1","ylabel":"x2",
 "series":[{"label":"k-means cluster A","points":[[0.55,-0.42],[0.36,-0.35],[1.66,-0.15],[1.48,-0.37],[1.1,-0.51],[0.35,-0.21],[0.84,0.48],[1.21,-0.42],[0.83,0.59],[1.35,-0.48],[0.93,-0.56],[1.96,0.11],[1.38,-0.46],[1.09,-0.48],[0.95,-0.4],[0.91,0.45],[1.87,-0.08],[0.49,-0.38],[1.76,-0.11],[1.24,-0.45],[1.54,-0.31],[2.0,0.28],[1.94,0.01],[1.03,0.14]]},
 {"label":"k-means cluster B","points":[[0.05,0.2],[0.18,0.0],[0.72,0.72],[0.08,0.19],[-0.65,0.76],[0.29,-0.08],[0.01,0.33],[0.16,0.97],[-0.77,0.61],[0.77,0.79],[0.03,0.15],[0.03,0.07],[0.1,1.0],[-0.99,0.48],[0.22,-0.11],[-1.0,0.12],[0.75,0.75],[-0.29,0.98],[0.13,1.01],[-0.28,0.94],[-0.07,1.12],[0.56,0.81],[-1.03,0.38],[0.1,0.03],[-0.5,0.91],[-0.24,0.96]]}],
 "steps":[
  {"note":"k-means (k = 2) cuts the moons with a straight line: 76% agreement with the true moons."},
  {"series":[{"label":"DBSCAN cluster 1","points":[[0.72,0.72],[-0.65,0.76],[0.84,0.48],[0.83,0.59],[0.16,0.97],[-0.77,0.61],[0.77,0.79],[0.1,1.0],[-0.99,0.48],[0.91,0.45],[-1.0,0.12],[0.75,0.75],[-0.29,0.98],[0.13,1.01],[-0.28,0.94],[-0.07,1.12],[0.56,0.81],[-1.03,0.38],[1.03,0.14],[-0.5,0.91],[-0.24,0.96]]},
   {"label":"DBSCAN cluster 2","points":[[0.55,-0.42],[0.05,0.2],[0.36,-0.35],[0.18,0.0],[1.66,-0.15],[1.48,-0.37],[1.1,-0.51],[0.08,0.19],[0.35,-0.21],[1.21,-0.42],[0.29,-0.08],[1.35,-0.48],[0.01,0.33],[0.93,-0.56],[1.96,0.11],[1.38,-0.46],[0.03,0.15],[1.09,-0.48],[0.95,-0.4],[0.03,0.07],[0.22,-0.11],[1.87,-0.08],[0.49,-0.38],[1.76,-0.11],[1.24,-0.45],[1.54,-0.31],[2.0,0.28],[1.94,0.01],[0.1,0.03]]}],"note":"DBSCAN (eps 0.2, min_samples 5) follows the density along each moon: 100% agreement."}]}
```

Also: scale features first (distances), and it is sensitive to outliers (means get pulled).

## Hierarchical (agglomerative) clustering, briefly

Start with every point as its own cluster. Repeatedly merge the two closest clusters until one remains. The merge history is a tree called a **dendrogram**; cut it at a chosen height to get clusters.

```diagram
{"type":"tree","title":"A dendrogram, built bottom-up","root":{"id":"all","label":"all","children":[
  {"id":"abcd","label":"abcd","children":[{"id":"ab","label":"ab","children":[{"label":"a"},{"label":"b"}]},{"id":"cd","label":"cd","children":[{"label":"c"},{"label":"d"}]}]},
  {"id":"efg","label":"efg","children":[{"id":"ef","label":"ef","children":[{"label":"e"},{"label":"f"}]},{"label":"g"}]}]},
 "steps":[
  {"hl":["ab","cd","ef"],"dim":["abcd","efg","all"],"note":"First merges: the closest pairs a–b, c–d, e–f."},
  {"hl":["abcd","efg"],"dim":["all"],"note":"Next level: {ab, cd} merge, and g joins ef. Cutting here gives 2 clusters."},
  {"hl":["all"],"note":"Finally everything merges. Cut lower in the tree for more, smaller clusters."}]}
```

The **linkage** defines the distance between clusters: single (closest pair; finds chains), complete (farthest pair; compact clusters), average, and Ward (merge that least increases variance; similar to k-means). No need to choose \( k \) up front, but \( O(n^2) \) memory or worse, so it suits thousands of points, not millions.

## DBSCAN, briefly

Density-based clustering. Two parameters: radius `eps` and `min_samples`.

- **Core point**: has at least `min_samples` points within `eps`.
- **Border point**: within `eps` of a core point but not itself core.
- **Noise**: neither. Labelled −1.

Clusters grow by connecting core points that are within `eps` of each other. Advantages: finds arbitrarily shaped clusters (rings, moons), detects outliers, no \( k \). Disadvantages: sensitive to `eps`, struggles when clusters have very different densities, and needs scaled features.

```diagram
{"type":"compare","title":"Which clustering method?","cols":[
 {"title":"k-means","points":["Need k","Round, similar-size clusters","O(nkd) per iteration: millions of points","Every point gets a cluster"],"verdict":"Fast default","hl":true},
 {"title":"Agglomerative","points":["No k up front: cut the tree","Linkage sets cluster shape","O(n²) memory","Gives a hierarchy"],"verdict":"Small data, hierarchy"},
 {"title":"DBSCAN","points":["Needs eps, min_samples","Arbitrary shapes","Marks noise as −1","Struggles with mixed densities"],"verdict":"Shapes and outliers"}]}
```

## Evaluating clustering

Without labels, use internal measures (silhouette, inertia) and, above all, domain inspection: look at cluster members and summary statistics. If labels exist for a subset, external measures like the adjusted Rand index compare clusterings.

> [!PITFALL]
> - Not scaling features: the largest-unit feature decides every cluster.
> - Trusting a single k-means run: use k-means++ and `n_init` > 1.
> - Treating cluster ids as meaningful across runs: labels are arbitrary and can permute.
> - Picking k purely by silhouette when the business needs a specific granularity.
> - Running DBSCAN with one `eps` on data whose clusters have very different densities (use HDBSCAN).

> [!INTERVIEW]
> "Implement k-means" or "walk through k-means" is very common, along with "how do you choose k?", "when does k-means fail?", and "k-means vs DBSCAN?". Strong extras: k-means is coordinate descent on inertia (so it converges but to a local optimum), and it is a hard-assignment special case of a Gaussian mixture model.

> [!DEEP] What experts know about clustering
> **k-means as a special case of a GMM.** A Gaussian mixture model fits \( p(x) = \sum_c \pi_c\,\mathcal{N}(x \mid \mu_c, \Sigma_c) \) by EM: the E-step computes *soft* responsibilities \( r_{ic} \propto \pi_c \mathcal{N}(x_i \mid \mu_c, \Sigma_c) \), the M-step re-estimates weighted means, covariances and weights. With equal weights, shared spherical covariance \( \sigma^2 I \) and \( \sigma \to 0 \), responsibilities become 0/1 and EM *is* k-means. GMMs therefore handle elliptical, differently sized clusters, give probabilities, and can choose \( k \) by BIC.
>
> **Hardness and guarantees.** Minimising inertia exactly is NP-hard even for \( k = 2 \) in general dimension. Lloyd's algorithm can take exponentially many iterations in the worst case but is fast in practice (smoothed polynomial). k-means++ seeding alone is \( O(\log k) \)-competitive with the optimal inertia in expectation (Arthur and Vassilvitskii, 2007). Mini-batch k-means updates centroids from small batches for massive data; k-medoids (PAM) uses actual data points as centres and any distance, robust to outliers.
>
> **Linkage choices.** Single linkage equals the minimum spanning tree cut (fast, \( O(n^2) \), but "chains" through noise); Ward's criterion merges the pair that increases total within-cluster variance least, \( \Delta = \frac{n_A n_B}{n_A + n_B}\lVert \mu_A - \mu_B\rVert^2 \), the same quantity k-means minimises.
>
> **Density methods.** DBSCAN (Ester et al., 1996) costs \( O(n \log n) \) with a spatial index in low dimensions. Choose `eps` from the "knee" of the sorted distance-to-k-th-neighbour plot. **HDBSCAN** (Campello et al., 2013) runs DBSCAN over all `eps` values, builds a hierarchy of density levels, and keeps the most stable clusters: it handles varying densities and needs only a minimum cluster size; it is the default choice for embedding clustering.
>
> **Spectral clustering.** Build a similarity graph, take the bottom eigenvectors of its Laplacian \( L = D - W \), and run k-means in that embedding. It finds non-convex clusters (rings) by cutting the graph where few edges cross (a relaxation of normalised cut, Shi and Malik, 2000).
>
> **Validation.** Silhouette is \( O(n^2) \). The gap statistic compares inertia to that of uniform reference data. With partial labels, adjusted Rand index and normalised mutual information correct for chance. Most important: stability. Recluster bootstrap samples; clusters that do not reappear are artefacts. Kleinberg (2002) proved no clustering function can satisfy three natural axioms (scale invariance, richness, consistency) at once, a formal reason there is no universally "right" clustering.

> [!TRY] k-means from scratch, k selection, and the moons
> ```python
> import numpy as np
> from sklearn.cluster import KMeans, DBSCAN, AgglomerativeClustering
> from sklearn.datasets import make_blobs, make_moons
> from sklearn.metrics import silhouette_score
> from sklearn.mixture import GaussianMixture
>
> def kmeans_1d(x, c, iters=10):                       # tiny from-scratch k-means
>     for _ in range(iters):
>         assign = np.argmin(np.abs(x[:, None] - c[None, :]), axis=1)   # nearest centroid
>         new_c = np.array([x[assign == k].mean() for k in range(len(c))])
>         if np.allclose(new_c, c):
>             break
>         c = new_c
>     return c, assign
> print(kmeans_1d(np.array([1, 2, 3, 10, 11, 12.0]), np.array([1.0, 2.0])))  # centroids [2, 11]
>
> X, _ = make_blobs(n_samples=500, centers=4, cluster_std=0.8, random_state=0)
> for k in range(2, 7):
>     km = KMeans(n_clusters=k, n_init=10, random_state=0).fit(X)
>     print(k, "inertia", round(km.inertia_), "silhouette", round(silhouette_score(X, km.labels_), 3))
>
> Xm, ym = make_moons(n_samples=400, noise=0.05, random_state=0)
> km_labels = KMeans(n_clusters=2, n_init=10, random_state=0).fit_predict(Xm)
> db_labels = DBSCAN(eps=0.2, min_samples=5).fit_predict(Xm)
> agree = lambda a, b: max(np.mean(a == b), np.mean(a != b))   # label ids are arbitrary
> print("k-means on moons:", round(agree(km_labels, ym), 3))    # mediocre: cuts moons with a line
> print("DBSCAN on moons: ", round(agree(db_labels, ym), 3), "clusters:", set(db_labels))
> print("Ward:", AgglomerativeClustering(n_clusters=4).fit_predict(X)[:10])
>
> gmm = GaussianMixture(n_components=4, random_state=0).fit(X)   # soft k-means with covariances
> print("GMM BIC for k = 2..6:", [round(GaussianMixture(k, random_state=0).fit(X).bic(X)) for k in range(2, 7)])
> print("soft assignments of first point:", gmm.predict_proba(X[:1]).round(3))
> ```

> [!REMEMBER]
> - k-means = coordinate descent on inertia: assign to nearest centroid, move centroid to mean; use k-means++ and several restarts.
> - Choose k with elbow, silhouette, BIC (for GMMs) or business needs; scale features first.
> - k-means wants round, similar clusters; use DBSCAN/HDBSCAN for shapes and noise, agglomerative for hierarchies.

### Check yourself
- What are the two alternating steps of k-means? :: Assign each point to the nearest centroid; move each centroid to the mean of its points.
- Why is k-means guaranteed to converge? :: Each step does not increase the inertia, and there are finitely many assignments.
- What does k-means++ do? :: Chooses spread-out initial centroids, sampling proportional to squared distance from existing ones.
- Give two shapes of data where k-means fails. :: Non-spherical clusters such as concentric rings or crescent moons (also very different sizes/densities).
- What are DBSCAN's parameters and what does it label -1? :: `eps` and `min_samples`; -1 marks noise points.
- How is k-means related to a Gaussian mixture model? :: It is EM for a GMM with equal spherical covariances in the limit of hard (0/1) assignments.

### Flashcards
- k-means objective :: Minimise within-cluster sum of squared distances to centroids (inertia).
- k-means steps :: Assign to nearest centroid, recompute centroids as means, repeat until stable.
- k-means++ :: Initialisation that spreads starting centroids apart for better optima.
- Elbow method :: Plot inertia vs k and pick where improvements flatten.
- Silhouette score :: \( (b - a)/\max(a, b) \) per point; higher means better-separated clusters.
- Agglomerative clustering :: Repeatedly merge the closest clusters; dendrogram; linkage defines closeness.
- DBSCAN :: Density-based: core points within eps chain into clusters; finds arbitrary shapes and noise.
- k-means assumptions :: Spherical, similar-size, similar-density clusters; scaled features.
- Gaussian mixture model :: Soft clustering by EM with per-cluster means and covariances; choose k by BIC.
- HDBSCAN :: DBSCAN across all densities; keeps the most stable clusters; handles varying density.

# Dimensionality reduction: PCA, t-SNE, UMAP
<!-- mins: 16 | tags: unsupervised, pca, svd, tsne, umap -->

> [!TLDR]
> Most high-dimensional data varies along far fewer directions than it has columns. **PCA** finds the orthogonal directions of greatest variance (eigenvectors of the covariance matrix, or the SVD of the centred data) and projects onto the top k: linear, fast, invertible, and the right tool for compression and denoising. **t-SNE** and **UMAP** are non-linear maps built for 2-D visualisation of neighbourhoods; their cluster sizes and gaps are not to be read literally.

> [!DEF] Dimensionality reduction
> Transforming data with many features into a representation with far fewer features while keeping as much of the important structure (variation, neighbourhoods) as possible, for compression, denoising, faster models or plotting.
> *Example:* summarising 64 pixel values of a digit image with 20 numbers.

> [!DEF] Principal component analysis (PCA)
> A linear dimensionality-reduction method that finds perpendicular directions in feature space ordered by how much of the data's variance lies along them (the principal components), then represents each point by its coordinates along the first few.
> *Example:* points spread along the diagonal \( y = x \) are fully described by one number, their position along that diagonal.

> [!DEF] t-SNE (t-distributed stochastic neighbor embedding)
> A non-linear method for visualising high-dimensional data in 2-D or 3-D that places points so that each point's near neighbours in the original space stay near it in the map; local groupings are meaningful, but distances between groups and group sizes are not.

> [!DEF] UMAP (uniform manifold approximation and projection)
> A non-linear dimensionality-reduction method that builds a graph connecting each point to its nearest neighbours and then finds a low-dimensional layout preserving that graph; it is faster than t-SNE, keeps somewhat more global structure, and can map new points.

## Why this exists

Data often has many features: hundreds of sensor readings, 784 pixels, 768-dimensional embeddings. High dimensions make models slower, distances less meaningful (curse of dimensionality), and visualisation impossible. Yet much of the variation usually lives in far fewer directions. Dimensionality reduction finds a compact representation: for compression, denoising, speeding up models, or plotting data in 2-D.

## PCA intuition

Imagine a cloud of points shaped like a flattened rugby ball in 3-D. Most of the spread is along its long axis, some along the second axis, almost none along the thin third. PCA finds these axes in order of how much variance they capture, then lets you keep just the first few.

> [!ANALOGY]
> Photographing a long, thin fish. Shot from the side, the photo shows almost everything about it; shot head-on, you see a small blob. PCA chooses the camera angle that shows the most spread, then the next-best angle at right angles to it, and so on.

```diagram
{"type":"plot","title":"PCA on 12 correlated points","x":[-5,5],"y":[-4,3.94],"height":420,"xlabel":"x1","ylabel":"x2",
 "series":[{"label":"data","points":[[-2.69,-3.76],[-0.54,-0.79],[0.84,0.53],[3.51,2.66],[0.45,2.46],[-0.28,-0.44],[0.69,0.12],[1.92,1.28],[-0.75,-0.75],[-1.57,-1.38],[-0.52,0.56],[-0.77,-0.94]]}],
 "steps":[
  {"note":"A 2-D cloud stretched along a diagonal. Step 1: centre it (the mean is about (0.02, −0.04))."},
  {"series":[{"label":"data","points":[[-2.69,-3.76],[-0.54,-0.79],[0.84,0.53],[3.51,2.66],[0.45,2.46],[-0.28,-0.44],[0.69,0.12],[1.92,1.28],[-0.75,-0.75],[-1.57,-1.38],[-0.52,0.56],[-0.77,-0.94]]},{"label":"PC1 (93.8% of variance)","fn":"-0.037+1.0902*(x-0.024)"},{"label":"PC2 (6.2%)","fn":"-0.037-0.9172*(x-0.024)","style":"dashed"}],"note":"PC1 = (0.676, 0.737) points along the stretch; PC2 is perpendicular and carries little spread."},
  {"series":[{"label":"data","points":[[-2.69,-3.76],[-0.54,-0.79],[0.84,0.53],[3.51,2.66],[0.45,2.46],[-0.28,-0.44],[0.69,0.12],[1.92,1.28],[-0.75,-0.75],[-1.57,-1.38],[-0.52,0.56],[-0.77,-0.94]]},{"label":"PC1","fn":"-0.037+1.0902*(x-0.024)"},{"label":"projections onto PC1","points":[[-3.07,-3.41],[-0.61,-0.73],[0.68,0.68],[2.96,3.16],[1.46,1.53],[-0.32,-0.41],[0.41,0.38],[1.55,1.62],[-0.68,-0.81],[-1.37,-1.56],[0.07,0.02],[-0.79,-0.92]]}],"note":"Project each point onto PC1: one number per point (scores from −4.58 to 4.34) keeps 93.8% of the variance."}],
 "caption":"The thrown-away part is each point's perpendicular distance to the PC1 line: PCA chooses the line that makes those distances smallest."}
```

## PCA steps

> [!DEF] Covariance matrix
> A square table, one row and column per feature, whose diagonal entries are each feature's variance and whose off-diagonal entries are the covariances between pairs of features, i.e. how much they tend to move together.
> *Example:* for (height, weight), the off-diagonal entry is positive because taller people tend to weigh more.

> [!DEF] Eigenvector
> For a square matrix \( A \), a non-zero vector \( v \) whose direction the matrix does not change, only its length: \( A v = \lambda v \). The scale factor \( \lambda \) is the matching eigenvalue. For a covariance matrix, eigenvectors are the principal directions and eigenvalues the variance along each.
> *Example:* \( \begin{pmatrix} 2 & 0 \\ 0 & 1 \end{pmatrix} \) maps (1, 0) to (2, 0): eigenvector (1, 0) with eigenvalue 2.

> [!DEF] Singular value decomposition (SVD)
> A factorisation of any matrix \( X \) into \( U S V^\top \): two matrices with perpendicular unit-length columns (\( U \), \( V \)) and a diagonal matrix \( S \) of non-negative singular values; for centred data, the columns of \( V \) are the principal directions and \( s_j^2/(n-1) \) their variances.

```text
1. standardise features (or at least centre them: subtract the mean)
2. compute the directions of maximum variance:
   eigenvectors of the covariance matrix, or equivalently the SVD of the centred data
3. sort by variance explained (eigenvalues)
4. keep the top k directions V_k (shape (d, k))
5. project: Z = X_centred @ V_k   -> shape (n, k)
```

In symbols, with centred data \( X_c \) (\( n \times d \)), covariance \( \Sigma = \frac{1}{n-1}X_c^\top X_c \), eigen-decomposition \( \Sigma v_j = \lambda_j v_j \) with \( \lambda_1 \ge \lambda_2 \ge \dots \), and \( V_k = [v_1, \dots, v_k] \):

$$
Z = X_c V_k \quad (n \times k), \qquad \text{explained variance ratio}_j = \frac{\lambda_j}{\sum_{i=1}^d \lambda_i}
$$

The **explained variance ratio** of each component is its variance divided by the total. Choose \( k \) to keep, say, 95% of the variance, or 2–3 components for plotting.

Reconstruction: \( \hat{X} = Z V_k^\top + \bar{x} \). The reconstruction error is what was thrown away.

> [!MATH] Why the top eigenvector maximises variance
> The variance of the data projected onto a unit vector \( v \) is \( v^\top \Sigma v \). Maximise it subject to \( v^\top v = 1 \) with a Lagrange multiplier:
> $$ \mathcal{L} = v^\top \Sigma v - \lambda(v^\top v - 1), \qquad \nabla_v \mathcal{L} = 2\Sigma v - 2\lambda v = 0 \;\Rightarrow\; \Sigma v = \lambda v $$
> So \( v \) must be an eigenvector, and the projected variance is then \( v^\top\Sigma v = \lambda \): pick the largest eigenvalue. The next component maximises the same thing subject to being orthogonal to the first, giving the second eigenvector, and so on. With the SVD \( X_c = U S V^\top \), \( \Sigma = V \frac{S^2}{n-1} V^\top \): the right singular vectors are the principal directions and \( \lambda_j = s_j^2/(n-1) \). The total squared reconstruction error when keeping \( k \) components is \( (n-1)\sum_{j > k}\lambda_j \).

## Worked mini example

Points on the line \( y = x \): \( (-2,-2), (-1,-1), (1,1), (2,2) \) (see the math track). PC1 is \( [1, 1]/\sqrt{2} \) with 100% of the variance, PC2 \( [1, -1]/\sqrt{2} \) with 0%. Projecting onto PC1 gives \( [-2.83, -1.41, 1.41, 2.83] \): one number per point, no information lost.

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

On standardised iris the four ratios are 0.730, 0.229, 0.037, 0.005: two components keep 96% of the variance.

## How many components?

```diagram
{"type":"plot","title":"Cumulative explained variance, digits (64 pixel features)","x":[0,64],"y":[0,1],"xlabel":"number of components k","ylabel":"cumulative variance",
 "series":[{"label":"cumulative ratio","kind":"line","points":[[0,0],[1,0.149],[2,0.285],[5,0.545],[10,0.738],[20,0.894],[30,0.959],[40,0.988],[64,1]]}],
 "marks":[{"y":0.9,"label":"90%"},{"at":[21,0.9],"label":"k = 21"}],
 "caption":"21 of 64 directions hold 90% of the variance. Downstream accuracy (logistic regression, 3-fold CV): 0.77 at k = 5, 0.84 at 10, 0.90 at 20, 0.93 at 64."}
```

## What PCA is and is not

- **Linear**: it can only find flat subspaces. A curled "Swiss roll" cannot be unrolled by PCA.
- **Unsupervised**: it ignores labels. The direction with the most variance is not necessarily the most useful for prediction.
- **Deterministic and invertible** (approximately): it has a `transform` for new data and an `inverse_transform`.
- Components are mixtures of original features, so they are harder to interpret.
- Fit PCA on training data only (it is a preprocessing step; leakage rules apply).

> [!KEY]
> PCA answers "which k-dimensional flat subspace loses the least information (squared error) about my data?". Everything else (variance maximisation, eigenvectors, SVD) is the same answer written three ways.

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

```diagram
{"type":"compare","title":"PCA vs t-SNE vs UMAP","cols":[
 {"title":"PCA","points":["Linear projection","Keeps global variance","transform + inverse_transform","Seconds on millions of rows"],"verdict":"Compress, denoise, features","hl":true},
 {"title":"t-SNE","points":["Non-linear, local neighbourhoods","Perplexity and seed matter","No transform for new points","Slow beyond ~100k points"],"verdict":"2-D exploration"},
 {"title":"UMAP","points":["Graph-based, non-linear","More global structure than t-SNE","Can transform new points","Scales to millions"],"verdict":"Fast exploration"}]}
```

| Goal | Method |
|---|---|
| Compress or speed up a model, need transform for new data | PCA |
| Visualise clusters in 2-D (exploration only) | t-SNE or UMAP |
| Very large data, need speed or a transform | UMAP |
| Denoise, decorrelate features | PCA |

Modern deep learning also learns compact representations (autoencoders, embeddings), which you will meet later.

> [!PITFALL]
> - Running PCA on unstandardised features: the feature with the largest units becomes PC1.
> - Fitting PCA on the full dataset before splitting (leakage).
> - Assuming high-variance directions are the predictive ones; sometimes the signal lives in a small component.
> - Reading t-SNE cluster gaps, sizes or a single run's shapes as facts; vary perplexity and seed.
> - Feeding t-SNE coordinates into a model.

> [!INTERVIEW]
> "Explain PCA", "how do you choose the number of components?", "PCA vs t-SNE?", and "should you standardise before PCA?" are common. Mention that t-SNE cluster distances are not meaningful. Strong extras: PCA via SVD (why it is numerically preferable to forming \( X^\top X \)), and that PCA is the best rank-k reconstruction (Eckart–Young).

> [!DEEP] What experts know about dimensionality reduction
> **Two equivalent definitions.** Maximising projected variance and minimising squared reconstruction error give the same subspace, because for an orthonormal \( V_k \), \( \lVert X_c\rVert_F^2 = \lVert X_c V_k\rVert_F^2 + \lVert X_c - X_c V_k V_k^\top\rVert_F^2 \) (Pythagoras). The **Eckart–Young theorem** adds that the truncated SVD \( U_k S_k V_k^\top \) is the best rank-k approximation of \( X_c \) in Frobenius and spectral norm.
>
> **Numerics.** Compute PCA by SVD of \( X_c \), not by eigendecomposing \( X_c^\top X_c \): forming the product squares the condition number. For large \( n, d \) and small \( k \), randomized SVD (Halko, Martinsson and Tropp, 2011) costs about \( O(ndk) \); scikit-learn uses it automatically when \( k \) is small. Signs of components are arbitrary (\( v \) and \( -v \) are both eigenvectors), so never compare loadings across runs without aligning signs.
>
> **Probabilistic PCA** (Tipping and Bishop, 1999) models \( x = Wz + \mu + \varepsilon \), \( z \sim \mathcal{N}(0, I) \), \( \varepsilon \sim \mathcal{N}(0, \sigma^2 I) \); its maximum-likelihood \( W \) spans the PCA subspace, \( \sigma^2 \) is the average discarded eigenvalue, and it handles missing data via EM. Factor analysis allows per-feature noise. **Whitening** (\( Z \Lambda_k^{-1/2} \)) makes components unit-variance, useful before ICA or some neural nets.
>
> **Choosing k carefully.** Beyond "95% variance": scree plots, parallel analysis (keep components whose eigenvalues beat those of shuffled data), cross-validated reconstruction, or simply the downstream validation score. Random-matrix theory (Marchenko–Pastur) gives the eigenvalue range expected from pure noise when \( d/n \) is not small.
>
> **t-SNE mechanics** (van der Maaten and Hinton, 2008). High-dimensional affinities use Gaussians whose width per point is set so the perplexity \( 2^{H(P_i)} \) matches the user's value; low-dimensional affinities use a heavy-tailed Student-t, which lets moderately distant points sit far apart and fixes the "crowding problem". The loss \( \mathrm{KL}(P \Vert Q) \) heavily penalises putting true neighbours far apart but barely penalises putting non-neighbours close, which is why local structure is trustworthy and global layout is not. Barnes–Hut and FFT accelerations give \( O(n \log n) \). Practitioners reduce to ~50 dimensions with PCA first and use PCA initialisation for more stable global layout (Kobak and Berens, 2019).
>
> **UMAP** (McInnes et al., 2018) builds a weighted k-nearest-neighbour graph (fuzzy simplicial set), then optimises a low-dimensional layout with a cross-entropy objective that includes a repulsive term, using negative sampling. Much of its "better global structure" reputation comes from its spectral initialisation; with matched initialisation t-SNE and UMAP look more alike. Neither preserves density: UMAP's `densMAP` variant tries to.
>
> **Non-linear relatives.** Kernel PCA (see "Kernel methods beyond SVMs"), Isomap (geodesic distances on a kNN graph), locally linear embedding, and autoencoders, whose linear version with squared loss recovers the PCA subspace exactly.

> [!TRY] How many components do digits need?
> ```python
> import numpy as np
> from sklearn.datasets import load_digits
> from sklearn.decomposition import PCA
> from sklearn.manifold import TSNE
> from sklearn.linear_model import LogisticRegression
> from sklearn.model_selection import cross_val_score
> from sklearn.pipeline import make_pipeline
> from sklearn.preprocessing import StandardScaler
>
> X, y = load_digits(return_X_y=True)              # 1797 images of 8x8 = 64 features
> pca = PCA().fit(X)
> cum = np.cumsum(pca.explained_variance_ratio_)
> print("components for 90% variance:", np.argmax(cum >= 0.90) + 1, "of", X.shape[1])   # 21 of 64
>
> for k in [5, 10, 20, 64]:
>     pipe = make_pipeline(StandardScaler(), PCA(n_components=k), LogisticRegression(max_iter=2000))
>     print(k, "components -> CV acc", round(cross_val_score(pipe, X, y, cv=3).mean(), 3))
>
> Z = TSNE(n_components=2, perplexity=30, random_state=0).fit_transform(X[:500])
> print("t-SNE output shape:", Z.shape)            # (500, 2): plot with plt.scatter(Z[:,0], Z[:,1], c=y[:500])
>
> p10 = PCA(n_components=10).fit(X)                # reconstruction error = discarded variance
> err = np.mean(np.sum((X - p10.inverse_transform(p10.transform(X))) ** 2, axis=1))
> print(round(err, 1), round(pca.explained_variance_[10:].sum() * (len(X) - 1) / len(X), 1))   # equal
> ```

> [!REMEMBER]
> - PCA = project centred (usually standardised) data onto the top-k eigenvectors of the covariance (right singular vectors of \( X_c \)); eigenvalues are the variances.
> - Choose k by cumulative explained variance or downstream validation; fit PCA on training data only.
> - t-SNE/UMAP are for looking, not for features; their gaps and cluster sizes are not measurements.

### Check yourself
- What do the principal components represent? :: Orthogonal directions of maximum variance in the data, in decreasing order of variance.
- How do you choose the number of PCA components? :: Keep enough to reach a target cumulative explained variance (e.g. 95%), or use downstream validation performance.
- Why standardise before PCA? :: Otherwise features with large units dominate the variance.
- What can you not conclude from a t-SNE plot? :: Distances between clusters and relative cluster sizes.
- Name two advantages of UMAP over t-SNE. :: Faster and more scalable; preserves more global structure; can transform new data.
- Why does maximising variance lead to an eigenvector? :: Maximising \( v^\top\Sigma v \) subject to \( \lVert v\rVert = 1 \) gives \( \Sigma v = \lambda v \), and the variance equals λ.

### Flashcards
- PCA in one line :: Project centred data onto the top-k directions of maximum variance.
- PCA via SVD :: Rows of `Vt` from `svd(X_centred)` are the principal directions; \( s^2/(n-1) \) the variances.
- Explained variance ratio :: Fraction of total variance captured by each component.
- PCA limitation :: Linear only; ignores labels; components are hard to interpret.
- t-SNE :: Non-linear visualisation preserving local neighbourhoods; perplexity parameter; no transform.
- t-SNE caveat :: Inter-cluster distances and cluster sizes are not meaningful.
- UMAP :: Graph-based non-linear reduction; faster than t-SNE, keeps more global structure, can transform new points.
- Eckart–Young :: Truncated SVD is the best rank-k approximation; PCA minimises reconstruction error.

# Anomaly detection
<!-- mins: 16 | tags: anomaly-detection, outliers, isolation-forest, lof, mahalanobis, one-class-svm -->

> [!TLDR]
> Anomaly detection scores how unusual each point is, usually without labels, and flags the most unusual for review. The main families: **statistical** (robust z-scores, Mahalanobis distance), **distance/density** (kNN distance, LOF), **isolation** (Isolation Forest: anomalies are separated by few random splits), and **reconstruction** (PCA or autoencoder error). The hard parts are not the algorithms but choosing what "normal" means, setting a threshold from an alert budget, and evaluating with very few labels.

> [!DEF] Anomaly detection
> The task of scoring how unusual each data point is relative to the bulk of the data, usually with few or no labelled examples of anomalies, so the most unusual points can be flagged for review.
> *Example:* ranking today's card transactions by how unlike the customer's normal spending they are.

> [!DEF] Anomaly (outlier)
> A data point that deviates so much from the others that it was probably produced by a different process, such as an error, fraud or a fault, rather than ordinary variation.
> *Example:* a ₹9 lakh grocery bill on an account that usually spends ₹3,000.

> [!DEF] Isolation Forest
> An anomaly detector built from many random trees that split the data on random features at random thresholds until each point is alone; anomalies, being few and far from the crowd, are isolated in fewer splits, so a short average path means a high anomaly score.

> [!DEF] Mahalanobis distance
> A distance from a point to the centre of a dataset that accounts for each feature's spread and the correlations between features, \( \sqrt{(x-\mu)^\top \Sigma^{-1}(x-\mu)} \) with mean \( \mu \) and covariance matrix \( \Sigma \); it flags points that break the usual relationships even when each feature alone looks normal.
> *Example:* someone of average height and average weight is normal, but very tall and very light is far in Mahalanobis distance.

## The problem

A card network sees 10,000 transactions per second; a handful are fraud. A factory has 300 sensors; a bearing is about to fail. A server farm logs millions of requests; a few are an attack. In each case:

- Anomalies are **rare** (often < 0.1%) and **diverse**: tomorrow's fraud may look nothing like yesterday's.
- Labels are scarce, late or missing, so plain supervised classification is often impossible.
- Each alert costs human time, so the output is really a **ranked list** with a budget ("investigate the top 200 per day").

> [!KEY]
> If you have enough labelled anomalies, treat it as imbalanced classification (see "Imbalanced data and probability calibration"); it will usually win. Anomaly detection is for when you do not: model *normal* and flag what does not fit.

## The intuition

> [!ANALOGY]
> A bouncer who has never seen a troublemaker but has seen ten thousand ordinary guests. He does not know what trouble looks like; he knows what normal looks like, and he notices whoever does not fit: the person alone at 4am, the one wearing a ski mask in July. Every detector is a different definition of "does not fit".

```diagram
{"type":"mindmap","width":520,"center":"Scores","branches":[
 {"label":"Statistical","items":["Robust z / MAD","Mahalanobis","Forecast residuals"]},
 {"label":"Isolation","items":["Isolation Forest","Extended IF"],"hl":true},
 {"label":"Distance / density","items":["kNN distance","LOF","DBSCAN noise"]},
 {"label":"Reconstruction","items":["PCA error","Autoencoder error"]},
 {"label":"Boundary","items":["One-class SVM","Deep SVDD"]}]}
```

Three kinds of anomaly:

- **Point**: one value is extreme on its own (a ₹9 lakh grocery bill).
- **Contextual**: normal in one context, abnormal in another (30 °C is fine in May, alarming in January).
- **Collective**: each point looks fine, but the sequence does not (many small transfers just under a reporting limit).

> [!DEF] Novelty detection
> A form of anomaly detection in which the detector is trained only on data known to be normal and then flags new points that differ from it; in contrast, outlier detection scores a dataset that may already contain anomalies.

And three settings: **supervised** (labels for both: it is classification), **novelty detection** (train only on clean normal data, flag new points that differ), and **outlier detection** (the training data itself is contaminated and you score it in place).

## How it works

### 1. Robust statistics for one feature

> [!DEF] Median absolute deviation (MAD)
> A robust measure of spread: the median of the absolute distances of the values from their median. Unlike the standard deviation, a few extreme values barely change it.
> *Example:* for 1, 2, 3, 4, 100 the median is 3, the distances are 2, 1, 0, 1, 97, so MAD = 1.

The z-score \( z = (x - \bar{x})/s \) uses the mean \( \bar{x} \) and standard deviation \( s \), which the outliers themselves inflate (**masking**). Use the median and the **median absolute deviation** instead:

$$
\text{MAD} = \operatorname{median}_i\,|x_i - \operatorname{median}(x)|, \qquad z_{\text{robust}} = \frac{0.6745\,(x - \operatorname{median}(x))}{\text{MAD}}
$$

The constant 0.6745 makes \( z_{\text{robust}} \) comparable to an ordinary z-score for Gaussian data; flag \( |z_{\text{robust}}| > 3.5 \) (Iglewicz and Hoaglin).

> [!EXAMPLE] Masking, by hand
> Values \( 10, 11, 12, 12, 12, 13, 13, 14, 15, 102 \). Mean 22.4, standard deviation about 28.4 (dragged up by 102), so 102 has \( z \approx 2.84 \): **below** the usual cut-off of 3. Median 12.5; absolute deviations \( 2.5, 1.5, 0.5, 0.5, 0.5, 0.5, 0.5, 1.5, 2.5, 89.5 \) have median MAD = 1.0. Robust \( z = 0.6745 \times 89.5 / 1.0 \approx 60 \): unmistakable.

### 2. Mahalanobis distance for correlated features

Per-feature checks miss points that are normal on every axis but break a correlation (tall *and* light). With mean \( \mu \) and covariance \( \Sigma \):

$$
d_M^2(x) = (x - \mu)^\top \Sigma^{-1} (x - \mu)
$$

For Gaussian data \( d_M^2 \) follows a chi-squared distribution with \( d \) degrees of freedom, so a 1% false-alarm threshold in 2-D is \( \chi^2_{2,\,0.99} = 9.21 \).

```diagram
{"type":"plot","title":"Same Euclidean distance, very different Mahalanobis distance","x":[-3.5,3.5],"y":[-3.5,3.5],"xlabel":"x1 (standardised)","ylabel":"x2 (standardised)",
 "series":[{"label":"normal data (correlation 0.8)","points":[[-0.01,-0.34],[1.16,-0.38],[-2.07,-1.35],[0.06,0.55],[-0.09,-0.44],[-0.83,-1.03],[0.56,0.06],[-0.4,-0.46],[-0.33,-0.71],[0.16,-0.4],[-0.86,-0.74],[-0.44,-0.18],[0.71,1.21],[-1.43,-2.47],[2.12,1.16],[-0.84,-0.76],[-1.25,-0.79],[-0.29,-0.11],[-0.11,0.44],[1.21,0.94],[-0.8,0.34],[1.07,0.38],[0.23,0.84],[-0.2,0.64],[1.42,2.13],[-0.53,-1.43],[-0.53,0.24],[-0.4,0.23],[-2.34,-2.17],[0.51,0.02]]},
 {"label":"d² = 9.21 boundary (1% false alarms)","kind":"line","points":[[2.88,2.88],[3.03,2.53],[2.97,2.01],[2.71,1.36],[2.27,0.61],[1.67,-0.18],[0.96,-0.96],[0.18,-1.67],[-0.61,-2.27],[-1.36,-2.71],[-2.01,-2.97],[-2.53,-3.03],[-2.88,-2.88],[-3.03,-2.53],[-2.97,-2.01],[-2.71,-1.36],[-2.27,-0.61],[-1.67,0.18],[-0.96,0.96],[-0.18,1.67],[0.61,2.27],[1.36,2.71],[2.01,2.97],[2.53,3.03],[2.88,2.88]]}],
 "marks":[{"at":[1,1],"label":"(1, 1): d² = 1.1"},{"at":[1,-1],"label":"(1, −1): d² = 10"}],
 "caption":"Both marked points are √2 from the centre, but (1, −1) breaks the correlation and falls outside the ellipse."}
```

Worked: \( \Sigma = \begin{pmatrix} 1 & 0.8 \\ 0.8 & 1 \end{pmatrix} \), \( \Sigma^{-1} = \frac{1}{0.36}\begin{pmatrix} 1 & -0.8 \\ -0.8 & 1 \end{pmatrix} \). For \( (1, 1) \): \( (1 - 0.8 - 0.8 + 1)/0.36 = 1.11 \). For \( (1, -1) \): \( (1 + 0.8 + 0.8 + 1)/0.36 = 10 > 9.21 \): flagged.

### 3. Isolation Forest

Build many random trees: at each node pick a random feature and a random threshold between its min and max, until every point is alone. Anomalies are few and different, so they get **isolated in few splits**; normal points sit in dense regions and need many.

```diagram
{"type":"plot","title":"Isolating an anomaly vs a normal point with random splits","x":[2,10],"y":[1,7],"xlabel":"x1","ylabel":"x2",
 "series":[{"label":"normal","points":[[5.0,5.3],[4.8,4.2],[4.6,4.1],[5.1,6.2],[4.6,4.4],[5.4,5.3],[5.1,4.2],[5.0,5.6],[3.8,4.6],[3.3,3.8],[3.3,4.8],[3.9,5.2],[5.1,4.8],[2.7,4.5],[5.0,5.1],[3.6,4.6],[4.1,4.3],[6.0,4.3],[5.0,5.8],[4.5,4.9]]},{"label":"anomaly","points":[[9,1.5]]}],
 "steps":[
  {"note":"20 normal points and one anomaly at (9, 1.5)."},
  {"marks":[{"y":4,"label":"split 1: x2 < 4"}],"note":"Random split x2 < 4: the anomaly shares its side with only one normal point."},
  {"marks":[{"y":4,"label":"split 1"},{"x":6.8,"label":"split 2"}],"note":"Random split x1 > 6.8: the anomaly is alone. Path length 2."},
  {"marks":[{"x":4.7},{"x":5.25},{"y":4.95},{"y":5.45},{"y":5.2,"label":"5 splits"},{"at":[5.0,5.1],"label":"(5.0, 5.1)"}],"note":"Isolating the normal point (5.0, 5.1) takes 5 splits here and usually more: it sits among neighbours."}],
 "caption":"Averaged over many random trees, short paths mean anomalous. Lines are drawn full-width for simplicity; real splits only cut the current cell."}
```

The score normalises the average path length \( E[h(x)] \) by \( c(n) \), the average path length of an unsuccessful search in a binary search tree on \( n \) points:

$$
s(x) = 2^{-E[h(x)]/c(n)}, \qquad c(n) = 2H(n - 1) - \frac{2(n - 1)}{n}, \quad H(i) \approx \ln i + 0.5772
$$

\( s \to 1 \): anomaly; \( s \approx 0.5 \) everywhere: no clear anomalies; \( s \ll 0.5 \): normal. Trees are built on small subsamples (256 points by default), which makes it fast (\( O(n) \)) and avoids the masking that big samples cause (Liu, Ting and Zhou, 2008).

### 4. Distance, density and reconstruction

> [!DEF] Local outlier factor (LOF)
> An anomaly score that compares the density of points around a given point with the density around its nearest neighbours; a value near 1 means the point is as crowded as its neighbours, and much greater than 1 means it sits in a sparser spot, an outlier relative to its local area.

- **kNN distance**: score = distance to the k-th nearest neighbour. Simple and strong.
- **Local Outlier Factor (LOF)**: compares a point's local density to its neighbours' densities; LOF ≈ 1 is normal, ≫ 1 is an outlier. Handles clusters of different densities, where a global distance threshold fails.
- **Reconstruction error**: fit PCA (or an autoencoder) on normal data; a point the low-dimensional model cannot reconstruct, \( \lVert x - \hat{x} \rVert^2 \), is anomalous. Natural for high-dimensional sensors and images.
- **One-class SVM**: learns a boundary around the bulk of the data in an RBF feature space; \( \nu \) sets the expected outlier fraction.
- **Time series**: forecast the next value (seasonal model, gradient boosting, or a simple rolling median) and flag large residuals. This turns contextual anomalies into point anomalies.

## Worked example: from scores to alerts

```diagram
{"type":"flow","title":"An anomaly detection pipeline in production","gap":[180,84],"nodes":[
 {"id":"f","label":"Features","sub":"scaled, contextual","col":0,"row":0},
 {"id":"s","label":"Detector","sub":"anomaly score","col":1,"row":0},
 {"id":"t","label":"Threshold","sub":"top-k per day / FPR","col":2,"row":0,"hl":true},
 {"id":"r","label":"Analyst review","kind":"actor","col":2,"row":1},
 {"id":"l","label":"Labels","kind":"store","col":1,"row":1},
 {"id":"m","label":"Supervised model","sub":"once labels accumulate","col":0,"row":1}],
 "edges":[{"from":"f","to":"s"},{"from":"s","to":"t"},{"from":"t","to":"r","label":"alerts"},{"from":"r","to":"l","label":"confirmed / benign"},{"from":"l","to":"m"},{"from":"m","to":"s","style":"dashed","label":"combine"}],
 "caption":"Unsupervised scores bootstrap the labels that later train a supervised model; keep both, since new attack types appear unlabelled."}
```

Analysts can review 200 alerts per day out of 2 million events. Then the threshold is simply the 200th-highest score each day (an alert rate of 0.01%), not a magic constant. If 120 of the 200 are confirmed, precision@200 = 0.6; track it weekly.

## Pitfalls

> [!PITFALL]
> - Using mean and standard deviation on contaminated data: outliers mask themselves. Use median/MAD or robust covariance.
> - Forgetting to scale features for distance-based methods (kNN, LOF, one-class SVM).
> - Treating `contamination` in scikit-learn as harmless: it only sets the threshold, and guessing it wrong silently changes how many alerts you raise.
> - Evaluating on a test set with injected synthetic anomalies only: real anomalies are rarely that obvious.
> - Ignoring context (time of day, user history): many anomalies are only anomalous relative to the entity's own normal.
> - Never retraining: "normal" drifts (new products, seasons), and yesterday's normal model flags today's ordinary behaviour.

> [!INTERVIEW]
> Typical prompts: "detect fraud with almost no labels", "monitor 1,000 servers for failures", "how does Isolation Forest work?", "how would you evaluate an anomaly detector?". Strong answers separate the settings (supervised vs novelty vs outlier detection), start with simple robust baselines, explain path length in Isolation Forest, set thresholds from alert budgets, and close the loop with analyst feedback into a supervised model.

> [!DEEP] What experts know about anomaly detection
> **Robust covariance.** A Mahalanobis detector using the sample covariance is itself masked: outliers stretch \( \Sigma \). The Minimum Covariance Determinant estimator (Rousseeuw, 1984; fast algorithm 1999) fits \( \mu, \Sigma \) on the subset of \( h \approx (n + d + 1)/2 \) points with the smallest covariance determinant, tolerating up to ~50% contamination (`EllipticEnvelope` in scikit-learn).
>
> **A bound on z-scores.** With the sample standard deviation, no point can ever have \( |z| > (n - 1)/\sqrt{n} \) (Shiffler, 1988). For \( n = 10 \) that is 2.85, so the rule "\( |z| > 3 \)" can *never* fire on 10 points, whatever the data. The example above hit 2.84, almost the maximum.
>
> **LOF definition** (Breunig et al., 2000). Reachability distance \( \text{reach}_k(a, b) = \max(k\text{-dist}(b), d(a, b)) \); local reachability density \( \text{lrd}(a) = 1/\text{mean}_{b \in N_k(a)} \text{reach}_k(a, b) \); \( \text{LOF}(a) = \text{mean}_{b \in N_k(a)} \text{lrd}(b)/\text{lrd}(a) \). It is a ratio of densities, so it is scale-free across clusters.
>
> **Isolation Forest details.** \( c(n) \) is the expected path length of an unsuccessful BST search, used so scores are comparable across sample sizes; leaves that stop at a height limit add \( c(\text{leaf size}) \) as an estimate of the remaining depth. Axis-parallel cuts create artefacts (ghost regions of low score along axes); Extended Isolation Forest (Hariri et al., 2019) uses random hyperplanes.
>
> **One-class SVM's ν-property** (Schölkopf et al., 2001): \( \nu \) is an upper bound on the fraction of training points treated as outliers and a lower bound on the fraction of support vectors. SVDD (Tax and Duin, 2004) finds the smallest enclosing ball in feature space instead; with an RBF kernel the two are equivalent. Deep SVDD learns the feature map with a neural net.
>
> **Calibrated alarms with conformal prediction.** Turn any score into a p-value using a clean calibration set: \( p(x) = \frac{1 + \#\{i : s_i \ge s(x)\}}{1 + n_{\text{cal}}} \). Flagging \( p \le \alpha \) gives a guaranteed false-alarm rate of at most \( \alpha \) on exchangeable normal data, and Benjamini–Hochberg on these p-values controls the false discovery rate across many tests (Bates et al., 2023).
>
> **What works in benchmarks.** ADBench (Han et al., NeurIPS 2022, 57 datasets) found no unsupervised method dominates; Isolation Forest, kNN distance and simple ensembles are strong defaults, and *even a few labelled anomalies* (semi-supervised methods) beat the best unsupervised method. In time series, many published "breakthroughs" are matched by simple baselines once evaluation flaws (point-adjusted F1, trivial anomalies) are removed (Wu and Keogh, 2021). Lesson: start simple, and evaluate on realistic anomalies.

> [!TRY] Robust z, Mahalanobis, Isolation Forest and LOF side by side
> ```python
> import numpy as np
> from sklearn.ensemble import IsolationForest
> from sklearn.neighbors import LocalOutlierFactor
> from sklearn.covariance import EllipticEnvelope
> from sklearn.metrics import average_precision_score
>
> v = np.array([10, 11, 12, 12, 12, 13, 13, 14, 15, 102.0])
> z = (v - v.mean()) / v.std(ddof=1)
> med = np.median(v); mad = np.median(np.abs(v - med))
> print("plain z of 102:", round(z[-1], 2), " robust z:", round(0.6745 * (v[-1] - med) / mad, 1))  # 2.84 vs 60.4
>
> Sinv = np.linalg.inv([[1, 0.8], [0.8, 1]])
> for p in [np.array([1, 1]), np.array([1, -1])]:
>     print(p, "Mahalanobis d2 =", round(p @ Sinv @ p, 2))                    # 1.11 and 10.0
>
> rng = np.random.default_rng(0)                                              # 2000 normal + 20 anomalies
> normal = rng.multivariate_normal([0, 0], [[1, 0.8], [0.8, 1]], 2000)
> anomalies = rng.uniform(-4, 4, (20, 2))
> X = np.vstack([normal, anomalies]); y = np.r_[np.zeros(2000), np.ones(20)]
>
> scores = {
>     "IsolationForest": -IsolationForest(random_state=0).fit(X).score_samples(X),
>     "LOF (k=20)": -LocalOutlierFactor(n_neighbors=20).fit(X).negative_outlier_factor_,
>     "Robust Mahalanobis": -EllipticEnvelope(random_state=0).fit(X).score_samples(X),
> }
> for name, s in scores.items():                                              # higher = more anomalous
>     top = np.argsort(-s)[:20]
>     print(f"{name:19s} AP {average_precision_score(y, s):.3f}  precision@20 {y[top].mean():.2f}")
> ```
> Some uniform "anomalies" land inside the normal cloud and are genuinely undetectable: no method reaches precision 1.0, a realistic lesson in itself.

> [!REMEMBER]
> - Model normal, score deviation; with enough labels, switch to supervised imbalanced classification.
> - Use robust statistics (median/MAD, robust covariance) so outliers cannot hide themselves; Mahalanobis catches broken correlations.
> - Isolation Forest: anomalies have short average path lengths in random trees. Set thresholds from alert budgets; evaluate with precision@k on real labels.

### Check yourself
- Why can an ordinary z-score miss an outlier? :: The outlier inflates the mean and standard deviation it is measured against (masking).
- Compute the Mahalanobis \( d^2 \) of (1, −1) when \( \Sigma \) has unit variances and correlation 0.8. :: \( (1 + 0.8 + 0.8 + 1)/0.36 = 10 \).
- Why does Isolation Forest isolate anomalies in fewer splits? :: They are few and far from dense regions, so a random cut is likely to separate them early.
- What is the difference between novelty detection and outlier detection? :: Novelty detection trains on clean normal data and scores new points; outlier detection scores a contaminated dataset in place.
- How should you set an alerting threshold in practice? :: From the review budget or target false-alarm rate (e.g. top-k per day), validated with precision@k.

### Flashcards
- MAD :: Median absolute deviation; robust spread; robust z = 0.6745 (x − median)/MAD.
- Masking :: Outliers inflate mean/std (or covariance) so they no longer look extreme.
- Mahalanobis distance :: \( (x - \mu)^\top\Sigma^{-1}(x - \mu) \); χ² with d degrees of freedom for Gaussian data.
- Isolation Forest score :: \( 2^{-E[h(x)]/c(n)} \); near 1 = anomaly, short paths in random trees.
- LOF :: Ratio of neighbours' local density to the point's own; ≫ 1 means outlier.
- One-class SVM ν :: Upper bound on the outlier fraction, lower bound on the support-vector fraction.
- Reconstruction-error detector :: Fit PCA/autoencoder on normal data; large \( \lVert x - \hat{x}\rVert \) = anomaly.
- Anomaly threshold :: Set by alert budget or false-alarm rate, not a fixed constant.

# Feature engineering: encoding, missing values, outliers
<!-- mins: 18 | tags: feature-engineering, encoding, imputation, outliers -->

> [!TLDR]
> Models only see numbers, so every raw column (cities, dates, skewed amounts, blanks, typos) must become a sensible numeric feature. The core moves: scale and log-transform numbers, one-hot or target-encode categories, impute missing values (and record *that* they were missing), and treat outliers as errors or as signal depending on the cause. On tabular data, good features usually beat a fancier model, and every fitted step must live inside a Pipeline so it never sees validation or test data.

> [!DEF] Feature engineering
> The work of turning raw data columns into numeric inputs that a model can use well: encoding categories, transforming skewed numbers, filling missing values, handling outliers, and building new features such as ratios or date parts from domain knowledge.
> *Example:* creating "price per square metre" from price and area.

> [!DEF] Categorical feature
> A feature whose values are labels from a fixed set rather than quantities. Nominal categories have no order (city, colour); ordinal categories have a natural order but no meaningful distances (small < medium < large).

> [!DEF] Target encoding
> Replacing each category of a feature with the average target value of the training rows in that category, usually smoothed towards the overall average for rare categories; it must be computed out-of-fold, or it leaks the label.
> *Example:* replacing "Pune" with 0.385, its smoothed churn rate.

> [!DEF] Imputation
> Filling in missing values with estimates, such as the column's training median, the most frequent category, or a prediction from the other features, so models that cannot handle blanks can use the row.
> *Example:* filling a missing age with the training median age of 34.

## The problem

Models only see numbers. Real data has categories ("Pune", "Delhi"), missing entries, dates, free text, skewed amounts and outliers. How you turn raw columns into numeric features often matters more than which algorithm you choose, especially for classical ML on tabular data. "Better features beat fancier models" is a well-worn truth.

What breaks without care:

- A linear model reading `city = 0, 1, 2` believes Mumbai is "twice" Delhi.
- A single ₹1 crore income drags a mean-based scaler so far that everyone else looks identical.
- A NaN crashes most estimators; filling it naively can hide the fact that "missing" was the most predictive thing in the row.
- Computing any of this on the full dataset quietly leaks test information into training.

## The intuition

> [!ANALOGY]
> Feature engineering is translating a patient's paper file for a doctor who only reads numbers. You do not hand over "lives in Pune"; you hand over facts the doctor can compare ("distance to nearest hospital: 4 km"). A good translator also notes what is *absent* ("no blood test on file"), because the absence is itself a clue.

```diagram
{"type":"flow","title":"One raw table, a different recipe per column","gap":[180,84],"nodes":[
 {"id":"raw","label":"Raw DataFrame","sub":"mixed types","kind":"store","col":0,"row":1},
 {"id":"num","label":"Numeric","sub":"impute → log → scale","col":1,"row":0},
 {"id":"cat","label":"Nominal","sub":"impute → one-hot","col":1,"row":1,"hl":true},
 {"id":"ord","label":"Ordinal / dates","sub":"ordered ints, sin/cos","col":1,"row":2},
 {"id":"X","label":"Numeric matrix X","kind":"tensor","col":2,"row":1}],
 "edges":[{"from":"raw","to":"num"},{"from":"raw","to":"cat"},{"from":"raw","to":"ord"},
 {"from":"num","to":"X"},{"from":"cat","to":"X"},{"from":"ord","to":"X"}],
 "groups":[{"label":"ColumnTransformer (fitted on train only)","nodes":["num","cat","ord"]}],
 "caption":"Each column type gets its own recipe; all recipes are fitted on training rows only, then concatenated."}
```

> [!KEY]
> Ask of every column: what *kind* of thing is it (quantity, unordered label, ordered label, time, text), and what does the model family need (scaled inputs, no fake order, no NaN)? The answer picks the transform.

## How it works

### Numeric features

- **Scaling**: standardise for linear models, neural nets, kNN, SVMs (see the regularisation lesson). Trees do not care.
- **Log transform** for right-skewed positive values (income, prices, counts): \( x' = \log(1 + x) \) (`np.log1p`) compresses the long tail so a few huge values do not dominate. A model predicting \( \log(\text{price}) \) also turns multiplicative effects into additive ones.
- **Binning**: turn age into ranges (`18-25`, `26-35`, ...) when the effect is step-like or to make linear models non-linear. Loses information; trees do not need it.
- **Interactions and ratios**: `price_per_sqm = price / area`, `debt_to_income`. Domain knowledge shines here; a linear model cannot invent a ratio itself.
- **Polynomial features**: \( x^2 \), \( x_1 x_2 \) let linear models fit curves and interactions.

> [!PITFALL] Trees cannot easily build ratios either
> A tree approximates \( x_1 / x_2 \) with a staircase of many axis-aligned splits. Handing it the ratio directly is often worth more than another hundred trees.

### Categorical features

**Nominal** categories have no order (city, colour). **Ordinal** ones do (small < medium < large; education level).

**One-hot encoding**: one binary column per category.

```diagram
{"type":"matrix","title":"One-hot encoding of city","rows":["Pune","Delhi","Mumbai","Pune"],"cols":["city_Delhi","city_Mumbai","city_Pune"],
 "values":[[0,0,1],[1,0,0],[0,1,0],[0,0,1]],"hl":[[1,0]],
 "caption":"Each row has exactly one 1; no category is 'bigger' or 'closer' than another."}
```

Why not just map Pune=0, Delhi=1, Mumbai=2? That imposes a fake order and fake distances (Mumbai is "twice" Delhi) on a linear model. For nominal data, one-hot is the safe default for linear and distance-based models.

**Ordinal encoding**: map ordered categories to integers that respect the order (small=0, medium=1, large=2). Tree models can also use arbitrary integer codes for nominal data reasonably well, since they split on thresholds.

> [!DEF] Hashing trick (feature hashing)
> Encoding a category by passing its name through a hash function and using the result, modulo a fixed number D, as its column index; it needs no stored vocabulary and handles unseen categories, at the cost of occasional collisions where different categories share a column.

**High cardinality** (thousands of categories, like ZIP codes or product IDs): one-hot creates a huge sparse matrix. Options:

- Group rare categories into "other".
- **Target encoding**: replace each category with the mean target for that category. Powerful but **leaks** unless computed out-of-fold on training data only, with smoothing towards the global mean for rare categories.
- **Hashing**: hash categories into a fixed number of columns (collisions accepted).
- **Embeddings**: learn a dense vector per category.

Smoothed target encoding for category \( c \):

$$
\operatorname{TE}(c) = \frac{n_c\,\bar{y}_c + m\,\bar{y}}{n_c + m}
$$

Here \( n_c \) is the number of training rows with category \( c \), \( \bar{y}_c \) their mean target, \( \bar{y} \) the global mean target, and \( m \) a smoothing strength (a "prior sample size"). Rare categories are pulled towards \( \bar{y} \); frequent ones keep their own mean.

### Embeddings preview

An embedding is a learned lookup table: each category ID maps to a dense vector of, say, 16 numbers, trained along with the model so that categories that behave similarly end up with similar vectors. In PyTorch: `nn.Embedding(num_categories, 16)`. Words in an LLM are embedded exactly this way. One-hot times a weight matrix is mathematically the same as an embedding lookup, just far less efficient.

### Missing values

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

> [!KEY]
> Impute **and** add an indicator. The imputed value keeps the row usable; the indicator lets the model learn "missing means something" if it does.

### Outliers

> [!DEF] Interquartile range (IQR)
> A robust measure of spread: the distance between the 75th percentile (\( Q_3 \)) and the 25th percentile (\( Q_1 \)) of the data, i.e. the width of its middle half.
> *Example:* for values with \( Q_1 = 12 \) and \( Q_3 = 13.75 \), IQR = 1.75.

Detect:

- **IQR rule**: compute quartiles \( Q_1, Q_3 \) and \( \text{IQR} = Q_3 - Q_1 \); flag values below \( Q_1 - 1.5\,\text{IQR} \) or above \( Q_3 + 1.5\,\text{IQR} \).
- **z-score**: flag \( |x - \bar{x}| / s > 3 \) (but outliers inflate the standard deviation \( s \) itself; see the robust MAD version in "Anomaly detection").
- Plots: box plots, histograms, scatter plots.

> [!DEF] Winsorising (clipping)
> Replacing values beyond chosen percentiles with the values at those percentiles, so extreme points are kept but can no longer pull a mean, scaler or squared loss far.
> *Example:* clipping incomes at the 1st and 99th percentiles, so an income of ₹1 crore becomes the 99th-percentile value.

Handle:

- If it is a **data error** (age 999, negative price), fix or remove it.
- If it is **real but extreme**, consider clipping (winsorising) at a percentile, a log transform, robust losses (Huber, MAE), or tree models (robust to feature outliers).
- Never drop outliers blindly: in fraud detection, the outliers are the point.

### Dates, text and other types

- **Dates**: extract year, month, day of week, hour, is_weekend, days since an event. Cyclical features (hour, month) can be encoded as \( \sin \) and \( \cos \) so that 23:00 is close to 00:00.
- **Text**: bag-of-words counts or TF-IDF for classical models; embeddings from pretrained models for modern ones.
- **Geography**: distances to key points, region clusters.
- **Aggregates**: per-user counts and averages ("number of purchases in last 30 days"), computed strictly from past data to avoid time leakage.

Cyclical encoding of hour \( h \in \{0, \dots, 23\} \):

$$
h_{\sin} = \sin\!\left(\frac{2\pi h}{24}\right), \qquad h_{\cos} = \cos\!\left(\frac{2\pi h}{24}\right)
$$

Each hour becomes a point on the unit circle, so the Euclidean distance between neighbouring hours is the same everywhere, including across midnight.

```diagram
{"type":"plot","title":"Hours on a circle: 23:00 sits next to 00:00","x":[-1.4,1.4],"y":[-1.4,1.4],"xlabel":"sin(2πh/24)","ylabel":"cos(2πh/24)",
 "series":[{"label":"hours 0..23","kind":"scatter","points":[[0,1],[0.259,0.966],[0.5,0.866],[0.707,0.707],[0.866,0.5],[0.966,0.259],[1,0],[0.966,-0.259],[0.866,-0.5],[0.707,-0.707],[0.5,-0.866],[0.259,-0.966],[0,-1],[-0.259,-0.966],[-0.5,-0.866],[-0.707,-0.707],[-0.866,-0.5],[-0.966,-0.259],[-1,0],[-0.966,0.259],[-0.866,0.5],[-0.707,0.707],[-0.5,0.866],[-0.259,0.966]]}],
 "marks":[{"at":[0,1],"label":"0h"},{"at":[-0.259,0.966],"label":"23h"},{"at":[0,-1],"label":"12h"},{"at":[1,0],"label":"6h"}],
 "caption":"Raw hour puts 23 and 0 at distance 23; on the circle they are 0.26 apart, while 0 and 12 are 2 apart."}
```

### Doing it right in scikit-learn

`ColumnTransformer` applies different preprocessing to different columns, and goes inside a `Pipeline` so that everything is fitted on training data only and applied identically at prediction time.

## Worked example

**Outliers with the IQR rule.** Values `10, 11, 12, 12, 12, 13, 13, 14, 15, 102`. \( Q_1 = 12 \), \( Q_3 = 13.75 \), IQR = 1.75. Upper fence \( 13.75 + 2.625 = 16.4 \). 102 is an outlier.

```diagram
{"type":"array","title":"IQR fences on ten values","rows":[{"label":"sorted x","cells":[10,11,12,12,12,13,13,14,15,102]}],
 "steps":[
  {"rows":[{"label":"sorted x","cells":[10,11,12,12,12,13,13,14,15,102],"hl":[2]}],"note":"Q1 = 12 (25th percentile, linear interpolation)."},
  {"rows":[{"label":"sorted x","cells":[10,11,12,12,12,13,13,14,15,102],"hl":[2,6,7]}],"note":"Q3 = 13 + 0.75 × (14 − 13) = 13.75, so IQR = 1.75."},
  {"rows":[{"label":"sorted x","cells":[10,11,12,12,12,13,13,14,15,102],"ok":[0,1,2,3,4,5,6,7,8]}],"note":"Fences: 12 − 2.625 = 9.4 and 13.75 + 2.625 = 16.4. Nine values sit inside."},
  {"rows":[{"label":"sorted x","cells":[10,11,12,12,12,13,13,14,15,102],"ok":[0,1,2,3,4,5,6,7,8],"bad":[9]}],"note":"102 > 16.4: flagged. Now ask whether it is a typo (fix) or a real extreme (keep, clip or log)."}]}
```

> [!EXAMPLE] Smoothed target encoding by hand
> Churn data, global churn rate \( \bar{y} = 0.30 \), smoothing \( m = 10 \).
> - Pune: 3 rows, 2 churned (\( \bar{y}_c = 0.67 \)). \( \operatorname{TE} = (2 + 10 \times 0.3)/(3 + 10) = 5/13 = 0.385 \).
> - Nashik: 1 row, churned (\( \bar{y}_c = 1.0 \)). \( \operatorname{TE} = (1 + 3)/11 = 0.364 \), not 1.0.
> - Delhi: 400 rows, 100 churned. \( \operatorname{TE} = (100 + 3)/410 = 0.251 \), almost its raw 0.25.
>
> One lucky row no longer looks like a certain churner; big categories keep their evidence.

## In code

> [!TRY] A full ColumnTransformer on messy data
> ```python
> import numpy as np, pandas as pd
> from sklearn.compose import ColumnTransformer
> from sklearn.pipeline import make_pipeline
> from sklearn.preprocessing import OneHotEncoder, OrdinalEncoder, StandardScaler, FunctionTransformer
> from sklearn.impute import SimpleImputer
>
> df = pd.DataFrame({
>     "city":   ["Pune", "Delhi", np.nan, "Mumbai", "Pune"],
>     "size":   ["small", "large", "medium", "small", "large"],
>     "income": [30000, 120000, 45000, np.nan, 1_000_000],
>     "age":    [25, 40, np.nan, 31, 52],
> })
>
> pre = ColumnTransformer([
>     ("city", make_pipeline(SimpleImputer(strategy="constant", fill_value="missing"),
>                            OneHotEncoder(handle_unknown="ignore")), ["city"]),
>     ("size", OrdinalEncoder(categories=[["small", "medium", "large"]]), ["size"]),
>     ("income", make_pipeline(SimpleImputer(strategy="median", add_indicator=True),
>                              FunctionTransformer(np.log1p, feature_names_out="one-to-one"), StandardScaler()), ["income"]),
>     ("age", make_pipeline(SimpleImputer(strategy="median"), StandardScaler()), ["age"]),
> ], sparse_threshold=0)
>
> out = pre.fit_transform(df)
> print(pre.get_feature_names_out())
> print(np.round(out, 2))
>
> x = np.array([10, 11, 12, 12, 12, 13, 13, 14, 15, 102])
> q1, q3 = np.percentile(x, [25, 75]); iqr = q3 - q1
> print("fences:", q1 - 1.5 * iqr, q3 + 1.5 * iqr, "outliers:", x[(x < q1 - 1.5 * iqr) | (x > q3 + 1.5 * iqr)])
> ```
> Then add `from sklearn.preprocessing import TargetEncoder` (scikit-learn ≥ 1.3) to a pipeline and notice it cross-fits internally during `fit_transform`.

## Pitfalls

- Fitting encoders, imputers or target encoders on the full dataset (leakage).
- Unseen categories at prediction time crashing the encoder: use `OneHotEncoder(handle_unknown="ignore")`.
- Features computed with future information (time leakage).
- Different preprocessing code in training and serving (training/serving skew).

> [!PITFALL] In-fold target encoding looks brilliant and is useless
> If a category appears once, its in-sample target mean *is* that row's label. The model learns "copy the encoding" and scores near-perfectly on train, then collapses on new data. Always cross-fit: encode each training fold with statistics from the other folds.

> [!INTERVIEW] "How would you handle a categorical feature with 50,000 levels?"
> Start with the model: trees with native categorical support or target encoding (cross-fitted, smoothed); linear models with hashing or rare-level grouping; neural nets with embeddings. Name the leakage risk of target encoding and how you prevent it, and mention an "unknown" bucket for unseen levels.

> [!MATH] Why mean imputation distorts the data
> Replace a fraction \( p \) of values (missing completely at random) by the observed mean \( \mu \). The filled column's variance becomes roughly \( (1 - p)\,\sigma^2 \): a spike at \( \mu \) adds no spread. Its covariance with any other feature also shrinks by about \( (1 - p) \), so correlations are **attenuated** towards zero.
>
> Consequences: linear coefficients on that feature are biased, and confidence intervals are too narrow. Prediction often survives (especially with an indicator), but inference does not; that is why statisticians use multiple imputation.

> [!DEEP] What experts know about encodings and missing data
> **Missingness mechanisms (Rubin, 1976).** *MCAR*: missingness is independent of everything (a sensor randomly drops packets). *MAR*: it depends only on observed columns (older users skip the income field). *MNAR*: it depends on the missing value itself (high earners refuse to report income). Dropping rows is unbiased only under MCAR; imputation from other columns handles MAR; MNAR needs domain modelling, and the missing-indicator is your best practical tool because "refused to answer" is real signal.
>
> **Multiple imputation (MICE).** `IterativeImputer` regresses each feature on the others in rounds. Running it several times with sampled noise (`sample_posterior=True`) and pooling results (Rubin's rules) gives honest uncertainty for inference. For pure prediction, a single imputation plus indicators is usually enough, and gradient-boosted trees that route NaN to a learned side often beat any imputation.
>
> **Target encoding done right.** scikit-learn's `TargetEncoder` (1.3+) cross-fits during `fit_transform` and uses an empirical-Bayes shrinkage similar to the formula above. CatBoost (Prokhorenkova et al., 2018) uses *ordered target statistics*: rows are put in a random order and each row is encoded using only rows before it, which removes the target shift that plain cross-fitting still has.
>
> **The hashing trick (Weinberger et al., 2009).** Map category \( c \) to column \( h(c) \bmod D \), optionally with a random sign \( \pm 1 \) from a second hash so collisions cancel in expectation. With \( K \) active categories and \( D \) buckets, the expected fraction of categories that collide is about \( 1 - e^{-K/D} \). No vocabulary to store, unseen categories handled for free, but features are no longer interpretable.
>
> **The dummy-variable trap.** With an intercept and *all* one-hot columns, the columns sum to the intercept column: perfect collinearity, so unregularised OLS has no unique solution. Use `drop="first"` for unregularised linear models; with L2 regularisation (or trees) keeping all columns is fine and treats categories symmetrically.
>
> **Trees and categories.** One-hot features force a tree to peel off one category per split, which is slow and biased toward high-cardinality features. LightGBM and `HistGradientBoosting(categorical_features=...)` instead sort categories by their mean gradient and search contiguous splits, using Fisher's (1958) result that for squared loss the optimal binary partition of categories is contiguous in that order.
>
> **Beyond log.** Box-Cox (positive data) and Yeo-Johnson (any sign) fit a power \( \lambda \) to make a feature more Gaussian (`PowerTransformer`); `QuantileTransformer` maps any distribution to uniform or normal ranks, which also neutralises outliers. Splines (`SplineTransformer`) give linear models smooth, local non-linearity that behaves better at the edges than high-degree polynomials.

> [!REMEMBER]
> - Pick the transform from the column type and the model family: one-hot for nominal + linear, scaling for distance/gradient models, little for trees.
> - Impute *and* add a missing indicator; fit every imputer, scaler and encoder on training folds only (inside a Pipeline).
> - Outliers: fix errors, tame real extremes (log, clip, robust loss), and never delete the anomalies you are trying to predict.

### Interview angle

Expect "how do you handle categorical variables with many levels?", "how do you handle missing data?", "one-hot vs label encoding?", and "what is target encoding and its risk?" (leakage). Mentioning missing-indicator features and native NaN handling in boosted trees is a plus.

### Check yourself
- Why not encode nominal cities as 0, 1, 2 for a linear model? :: It imposes a fake order and fake distances between categories.
- What is target encoding's main risk and how do you mitigate it? :: Target leakage; compute it out-of-fold on training data with smoothing towards the global mean.
- When is a missing-indicator column useful? :: When the fact that a value is missing carries information about the target.
- State the IQR outlier rule. :: Flag values below \( Q_1 - 1.5\,\text{IQR} \) or above \( Q_3 + 1.5\,\text{IQR} \).
- How do you encode hour of day so 23 and 0 are close? :: As \( \sin(2\pi h/24) \) and \( \cos(2\pi h/24) \).

### Flashcards
- One-hot encoding :: One binary column per category; safe default for nominal data with linear models.
- Ordinal encoding :: Integers that respect a natural order (small < medium < large).
- Target encoding :: Replace a category with its (smoothed) mean target; must be out-of-fold to avoid leakage.
- Embedding :: Learned dense vector per category ID; `nn.Embedding`; equivalent to one-hot times a matrix.
- Log transform :: `log1p(x)` compresses right-skewed positive features.
- Median imputation :: Fill numeric NaNs with the training median; robust to outliers.
- `handle_unknown="ignore"` :: Lets OneHotEncoder accept unseen categories at prediction time.
- ColumnTransformer :: Applies different preprocessing to different columns inside a Pipeline.

# Hyperparameter tuning: grid, random, Bayesian
<!-- mins: 15 | tags: hyperparameters, grid-search, random-search, optuna -->

> [!TLDR]
> Hyperparameters are the knobs the training algorithm does not learn (depth, learning rate, regularisation strength). Tuning searches for good values by scoring trained models on validation folds: **grid search** is exhaustive but explodes combinatorially, **random search** wins at equal budget because few knobs matter, and **Bayesian optimisation** (e.g. Optuna's TPE) learns from past trials to pick the next. Sample scale parameters log-uniformly, kill bad trials early, and remember that the best validation score is optimistically biased: confirm on an untouched test set.

> [!DEF] Hyperparameter tuning
> The search for hyperparameter values that give the best validation performance: train and score the model under many candidate settings (on validation data or by cross-validation), then keep the best setting.

> [!DEF] Grid search
> A tuning method that tries every combination of a fixed list of values for each hyperparameter; simple and exhaustive, but its cost multiplies with each added hyperparameter.
> *Example:* 4 values of C × 4 values of gamma = 16 combinations.

> [!DEF] Random search
> A tuning method that samples hyperparameter combinations at random from chosen ranges or distributions for a fixed number of trials; with the same budget it tries many more distinct values of each hyperparameter than a grid does.

> [!DEF] Bayesian optimisation
> A tuning method for expensive trials that fits a cheap model (a surrogate) of validation score versus hyperparameters to the trials so far, including its uncertainty, and uses it to choose the most promising next trial, balancing exploring unknown regions against refining good ones.
> *Example:* Optuna's TPE sampler.

## The problem

Every model has knobs that are not learned: tree depth, learning rate, regularisation strength, number of neighbours. The right values can change performance dramatically, and they depend on the data. Tuning is the systematic search for good values, done without fooling yourself about the final score.

### Parameters vs hyperparameters (again)

Parameters are fitted by the training algorithm. Hyperparameters configure the algorithm and are chosen by evaluating trained models on validation data (or by cross-validation). The final test set is never used for tuning.

> [!KEY]
> Tuning is itself a learning algorithm whose "training data" is the validation score. Like any learner, it can overfit that data, so its output must be judged on data it never saw.

## The intuition

> [!ANALOGY]
> Tuning is like finding the best spot to pitch a tent on a foggy hillside with a limited number of steps. Grid search walks a rigid lattice; random search scatters your steps; Bayesian optimisation remembers where the ground felt high and walks toward promising, unexplored patches; successive halving sends scouts everywhere but only lets the ones on good ground keep walking.

Why random beats grid: usually only a few hyperparameters matter. A 3×3 grid tests only 3 distinct values of the important one; 9 random trials test 9 distinct values of it (Bergstra and Bengio, 2012).

```diagram
{"type":"plot","title":"9 trials: grid vs random","x":[0,1],"y":[0,1],"xlabel":"important hyperparameter","ylabel":"unimportant hyperparameter",
 "series":[{"label":"grid","kind":"scatter","points":[[0.2,0.2],[0.5,0.2],[0.8,0.2],[0.2,0.5],[0.5,0.5],[0.8,0.5],[0.2,0.8],[0.5,0.8],[0.8,0.8]]}],
 "steps":[
  {"series":[{"label":"grid","kind":"scatter","points":[[0.2,0.2],[0.5,0.2],[0.8,0.2],[0.2,0.5],[0.5,0.5],[0.8,0.5],[0.2,0.8],[0.5,0.8],[0.8,0.8]]}],"marks":[{"x":0.2},{"x":0.5},{"x":0.8}],"note":"Grid: 9 trials but only 3 distinct values of the hyperparameter that matters."},
  {"series":[{"label":"random","kind":"scatter","points":[[0.07,0.62],[0.18,0.11],[0.31,0.83],[0.42,0.35],[0.55,0.71],[0.63,0.08],[0.74,0.49],[0.86,0.92],[0.94,0.27]]}],"marks":[{"x":0.07},{"x":0.18},{"x":0.31},{"x":0.42},{"x":0.55},{"x":0.63},{"x":0.74},{"x":0.86},{"x":0.94}],"note":"Random: the same 9 trials probe 9 distinct values of the important axis."}],
 "caption":"Projected onto the axis that matters, random search covers far more ground for the same budget."}
```

## How it works

### Grid search

Try every combination from a list of values per hyperparameter.

```text
C:     [0.1, 1, 10, 100]
gamma: [0.001, 0.01, 0.1, 1]
-> 4 x 4 = 16 combinations; with 5-fold CV = 80 model fits
```

Simple and exhaustive, but the cost multiplies with each added hyperparameter: 5 hyperparameters with 5 values each is \( 5^5 = 3125 \) combinations. Grid search also wastes effort when some hyperparameters barely matter.

### Random search

Sample combinations at random from distributions, for a fixed budget of trials. A useful guarantee: if the "good" region is the top 5% of the search space, the chance that \( n \) random trials miss it entirely is \( 0.95^n \), so 60 trials hit it with probability \( 1 - 0.95^{60} \approx 0.95 \), regardless of how many hyperparameters there are.

> [!DEF] Log-uniform sampling
> Drawing random values so that their logarithm is uniformly distributed, which gives every order of magnitude (decade) equal chances; it suits settings such as learning rates and regularisation strengths whose plausible values span several powers of ten.
> *Example:* between \( 10^{-5} \) and \( 10^{-1} \), each of the four decades gets 25% of samples.

**Sample on the right scale**: learning rates and regularisation strengths span orders of magnitude, so sample them **log-uniformly**:

$$
\log_{10} \eta \sim \operatorname{Uniform}(-5, -1) \quad\Longleftrightarrow\quad \eta \in [10^{-5}, 10^{-1}] \text{ with each decade equally likely}
$$

Here \( \eta \) is the learning rate. Sampling \( \eta \) uniformly instead would put 90% of samples between 0.01 and 0.1 and almost never try \( 10^{-4} \).

> [!PITFALL] Linear ranges for scale parameters
> `uniform(0.0001, 1)` for `C` or `alpha` wastes nearly every trial on the top decade. Use `scipy.stats.loguniform` or Optuna's `log=True`. Integers like tree depth or `n_estimators` are fine on a linear (or log-int) scale.

### Bayesian optimisation

Each trial is expensive, so use previous results to choose the next trial smartly. A **surrogate model** (a Gaussian process, or tree-structured Parzen estimators in Optuna/Hyperopt) predicts the score for untried settings along with its uncertainty. An **acquisition function** picks the next point to balance exploitation (near the current best) and exploration (where uncertainty is high).

```diagram
{"type":"plot","title":"Surrogate after 4 trials: mean and uncertainty","x":[-4,0],"y":[0.6,1],"xlabel":"log10(C)","ylabel":"validation accuracy",
 "series":[
  {"label":"trials so far","kind":"scatter","points":[[-3.5,0.715],[-2.6,0.85],[-1.2,0.89],[-0.3,0.805]]},
  {"label":"surrogate mean","fn":"0.757 - 0.174*x - 0.0531*x**2"},
  {"label":"mean + 2·std (optimistic)","fn":"0.757 - 0.174*x - 0.0531*x**2 + 0.1*min(1, abs(x+3.5), abs(x+2.6), abs(x+1.2), abs(x+0.3))","style":"dashed"}],
 "marks":[{"x":-1.9,"label":"next trial"}],
 "caption":"The next trial goes where the optimistic bound is highest: near the best point but in a gap no trial has measured yet."}
```

> [!DEF] Acquisition function
> In Bayesian optimisation, the formula that scores each untried setting using the surrogate's predicted value and uncertainty, and whose maximum chooses the next trial; expected improvement, the expected amount by which a trial would beat the best score so far, is the standard choice.

A standard acquisition is **expected improvement**. With surrogate mean \( \mu(x) \), standard deviation \( \sigma(x) \), best score so far \( f^* \), and \( Z = (\mu(x) - f^*)/\sigma(x) \):

$$
\operatorname{EI}(x) = \big(\mu(x) - f^*\big)\,\Phi(Z) + \sigma(x)\,\phi(Z)
$$

\( \Phi \) and \( \phi \) are the standard normal CDF and density. The first term rewards a high predicted score (exploitation); the second rewards uncertainty (exploration).

Worth it when each trial takes minutes to hours and the budget is tens to hundreds of trials. Popular tool: **Optuna**.

### Early stopping of bad trials

> [!DEF] Successive halving
> A tuning strategy that gives many configurations a small training budget, keeps only the best fraction (e.g. half), increases the survivors' budget, and repeats, so poor configurations are discarded cheaply; Hyperband runs several such rounds with different starting budgets.

**Successive halving** and **Hyperband**: start many configurations with a small budget (few epochs or a data subset), keep the best half, double their budget, repeat. Bad configurations are killed early. scikit-learn has `HalvingGridSearchCV`; Optuna has pruners.

```diagram
{"type":"array","title":"Successive halving: 8 configs, budget doubles each round","rows":[{"label":"score","cells":[0.71,0.80,0.64,0.83,0.77,0.69,0.81,0.75],"marks":{"0":"A","1":"B","2":"C","3":"D","4":"E","5":"F","6":"G","7":"H"}}],
 "steps":[
  {"rows":[{"label":"1 epoch","cells":[0.71,0.80,0.64,0.83,0.77,0.69,0.81,0.75],"marks":{"0":"A","1":"B","2":"C","3":"D","4":"E","5":"F","6":"G","7":"H"}}],"note":"Round 1: all 8 configs train for 1 epoch (8 epoch-units of compute)."},
  {"rows":[{"label":"2 epochs","cells":[0.71,0.84,0.64,0.86,0.79,0.69,0.82,0.75],"marks":{"0":"A","1":"B","2":"C","3":"D","4":"E","5":"F","6":"G","7":"H"},"dim":[0,2,5,7]}],"note":"Keep the top 4 (B, D, E, G); give each 2 epochs (8 units again)."},
  {"rows":[{"label":"4 epochs","cells":[0.71,0.87,0.64,0.88,0.79,0.69,0.83,0.75],"marks":{"0":"A","1":"B","2":"C","3":"D","4":"E","5":"F","6":"G","7":"H"},"dim":[0,2,4,5,6,7]}],"note":"Keep the top 2 (B, D); 4 epochs each (8 units)."},
  {"rows":[{"label":"8 epochs","cells":[0.71,0.87,0.64,0.90,0.79,0.69,0.83,0.75],"marks":{"0":"A","1":"B","2":"C","3":"D","4":"E","5":"F","6":"G","7":"H"},"dim":[0,1,2,4,5,6,7],"ok":[3]}],"note":"D wins with 8 epochs. Total 32 units vs 64 for training all 8 fully."}]}
```

### Avoiding self-deception

- Tuning on a validation set makes that validation score optimistic (you picked the maximum of many noisy estimates). Report performance on an untouched **test set**.
- With small data, **nested cross-validation** gives an honest estimate: an inner CV loop tunes, an outer CV loop evaluates the whole tuning procedure.
- Put preprocessing inside the pipeline being tuned, so each CV fold refits it.
- Keep the search space sensible; a tiny improvement from a huge search is often noise.

```diagram
{"type":"flow","title":"Nested cross-validation","gap":[170,90],"nodes":[
 {"id":"d","label":"Training data","kind":"store","col":0,"row":0.5},
 {"id":"o","label":"Outer fold k","sub":"train part | test part","col":1,"row":0},
 {"id":"i","label":"Inner CV on train part","sub":"search picks hyperparams","col":1,"row":1,"hl":true},
 {"id":"s","label":"Score on outer test part","col":2,"row":0},
 {"id":"r","label":"Mean ± std over k","sub":"honest estimate","col":2,"row":1}],
 "edges":[{"from":"d","to":"o","label":"split k ways"},{"from":"o","to":"i"},{"from":"i","to":"s","label":"refit best"},{"from":"s","to":"r"}],
 "caption":"The outer test part never influences hyperparameter choice, so the outer scores evaluate the whole tuning procedure."}
```

### Practical order of attack

1. Start with library defaults and a solid validation setup.
2. Tune the most impactful hyperparameters first: learning rate (boosting, neural nets), regularisation strength, model capacity (depth, leaves, layers).
3. Use random search or Optuna with log-scaled ranges.
4. Narrow the range around good regions; re-run if needed.
5. Retrain the final configuration on train + validation data, evaluate once on test.

## Worked example

> [!EXAMPLE] How optimistic is "best of 100"?
> Suppose 100 configurations all have the same true accuracy, 0.85, and each 5-fold CV estimate has standard error 0.01. The expected maximum of 100 independent standard normal draws is about 2.5, so the winning configuration will report roughly \( 0.85 + 2.5 \times 0.01 = 0.875 \).
>
> Nothing improved; you selected noise. This is why the test set, touched once, is the number you report.

Cost arithmetic: the grid above is 16 combinations × 5 folds = 80 fits. Random search with `n_iter=16` costs the same 80 fits but tries 16 distinct values of `C` and of `gamma` instead of 4 each.

## In code

> [!TRY] Grid vs random search on the same budget
> ```python
> import numpy as np
> from scipy.stats import loguniform
> from sklearn.datasets import load_breast_cancer
> from sklearn.model_selection import GridSearchCV, RandomizedSearchCV, train_test_split
> from sklearn.pipeline import Pipeline
> from sklearn.preprocessing import StandardScaler
> from sklearn.svm import SVC
>
> X, y = load_breast_cancer(return_X_y=True)
> X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=0, stratify=y)
> pipe = Pipeline([("scale", StandardScaler()), ("svc", SVC())])  # step names prefix the params
>
> grid = GridSearchCV(pipe, {"svc__C": [0.1, 1, 10, 100], "svc__gamma": [0.001, 0.01, 0.1, 1]},
>                     cv=5, n_jobs=-1).fit(X_tr, y_tr)
> print("grid best:", grid.best_params_, round(grid.best_score_, 4))
>
> rand = RandomizedSearchCV(pipe, {"svc__C": loguniform(1e-2, 1e3), "svc__gamma": loguniform(1e-4, 1e0)},
>                           n_iter=16, cv=5, random_state=0, n_jobs=-1).fit(X_tr, y_tr)
> print("random best:", {k: round(v, 4) for k, v in rand.best_params_.items()}, round(rand.best_score_, 4))
>
> print("test accuracy of the tuned model:", round(rand.score(X_te, y_te), 4))  # evaluated once
>
> # Optuna sketch (pip install optuna):
> # def objective(trial):
> #     C = trial.suggest_float("C", 1e-2, 1e3, log=True)
> #     return cross_val_score(make_pipeline(StandardScaler(), SVC(C=C)), X_tr, y_tr, cv=5).mean()
> # optuna.create_study(direction="maximize").optimize(objective, n_trials=50)
> ```
> Then wrap the `RandomizedSearchCV` in `cross_val_score(rand, X, y, cv=5)` to get a nested-CV estimate and compare it with `rand.best_score_`.

## Pitfalls

> [!PITFALL] Tuning on the test set "just once more"
> Every time a test score influences a decision, the test set becomes a validation set. Keep a final holdout you look at once; if you must iterate, carve out a new holdout.

> [!PITFALL] Search space edges
> If the best value sits at the edge of your range (e.g. `C = 1000` when the range ends at 1000), the optimum is probably outside it. Widen the range and search again.

> [!INTERVIEW] "Grid or random search?"
> Random (or Bayesian) almost always, citing Bergstra and Bengio (2012): with low effective dimensionality, random search samples many more distinct values of the hyperparameters that matter. Mention log-uniform sampling, early stopping (Hyperband), keeping preprocessing in the pipeline, and nested CV or a held-out test set for an honest final number.

> [!MATH] The successive-halving budget
> Start with \( n \) configs at budget \( r \) each and keep a fraction \( 1/\eta \) each round while multiplying the budget by \( \eta \). Round \( k \) costs \( \frac{n}{\eta^k} \cdot r\eta^k = nr \): every round costs the same. With \( \log_\eta n \) rounds, the total is \( nr(\log_\eta n + 1) \).
>
> Training all \( n \) configs to the final budget \( R = r\,\eta^{\log_\eta n} = rn \) would cost \( n \cdot rn = n^2 r \). For \( n = 8, \eta = 2 \): \( 32r \) vs \( 64r \), and the gap grows as \( n / \log n \).

> [!DEEP] What experts know about tuning
> **Low effective dimensionality.** Bergstra and Bengio (JMLR 2012) showed that, across neural-net tasks, only one or two of many hyperparameters mattered per dataset, and *which* ones varied by dataset. That is the formal reason random search beats grid: it never wastes trials repeating a value on an important axis.
>
> **Surrogates.** Gaussian-process BO (Snoek, Larochelle and Adams, 2012, "Practical Bayesian Optimization") is sample-efficient in low dimensions with continuous parameters but scales cubically in the number of trials. TPE (Bergstra et al., 2011), the default in Optuna and Hyperopt, flips the problem: it splits past trials into "good" (top \( \gamma \), e.g. 15%) and "bad", fits densities \( \ell(x) \) and \( g(x) \) to each, and proposes the \( x \) maximising \( \ell(x)/g(x) \), which is proportional to expected improvement. TPE handles conditional spaces (e.g. "kernel = rbf, then gamma") naturally. SMAC uses random forests as the surrogate for the same reason.
>
> **Multi-fidelity.** Hyperband (Li et al., 2017) runs several successive-halving brackets with different trade-offs between "many configs, tiny budgets" and "few configs, big budgets", hedging against learning curves that cross. ASHA (Li et al., 2020) makes it asynchronous for clusters. BOHB (Falkner et al., 2018) replaces Hyperband's random sampling with a TPE-like model. The risk with all of them: early rankings can mislead for slow starters (e.g. small learning rates).
>
> **Population-based training** (Jaderberg et al., DeepMind, 2017) trains a population in parallel, periodically copying weights from strong members to weak ones and perturbing their hyperparameters, so it discovers *schedules* (e.g. a learning rate that changes over time), not just constants.
>
> **Overfitting the validation set** (Cawley and Talbot, JMLR 2010) is real and grows with the number of configurations and the variance of the CV estimate. Remedies: fewer, more meaningful knobs; repeated CV for the finalists; re-running the top few configs with new seeds (seed variance in boosting and deep nets can exceed the gap between configs); and nested CV, which estimates the *procedure*, not a single model.
>
> **Practical defaults that save most of the search.** Gradient boosting: tune learning rate with early stopping (so `n_estimators` is chosen for you), then `num_leaves`/depth, `min_child_samples`, subsampling, L2. Random forests: `max_features` and `min_samples_leaf` matter; more trees never hurt accuracy. Neural nets: learning rate first, by far; then batch size and weight decay.

> [!REMEMBER]
> - Prefer random search or Bayesian optimisation over grids, and sample scale parameters log-uniformly.
> - Tune inside a Pipeline with CV; stop bad trials early (successive halving / Hyperband / pruners).
> - The best validation score is biased upward; report a once-touched test score or a nested-CV estimate.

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
- Expected improvement :: Acquisition \( (\mu - f^*)\Phi(Z) + \sigma\phi(Z) \): rewards high predicted score and high uncertainty.

# Interpreting models: feature importance, SHAP, partial dependence
<!-- mins: 22 | tags: interpretability, shap, permutation-importance, partial-dependence, ice, explainability -->

> [!TLDR]
> Interpretation answers two different questions: **globally**, which features drive this model and how does the prediction change as a feature moves; **locally**, why did *this* row get *this* score. The workhorses: **permutation importance** (score drop when a column is shuffled), **partial dependence and ICE curves** (average and per-row response to one feature), and **SHAP** (Shapley values that split one prediction exactly into per-feature contributions). All of them explain the *model*, not the world: correlated features, extrapolation and the Rashomon effect can make a confident-looking explanation wrong.

> [!DEF] Interpretability (explainability)
> The degree to which people can understand why a model makes the predictions it does, either globally (which features drive it overall and how) or locally (why one particular input got its prediction).

> [!DEF] Partial dependence (PD)
> A global explanation that shows how a model's average prediction changes as one feature is set to each value in turn for every row, with all other features left as they are.
> *Example:* a curve showing average predicted default risk rising as debt-to-income goes from 0.1 to 0.6.

> [!DEF] Individual conditional expectation curve (ICE)
> For one row, the curve of the model's prediction as a single feature is varied while that row's other features stay fixed; the partial dependence curve is the average of all rows' ICE curves.

> [!DEF] SHAP (SHapley Additive exPlanations)
> A local explanation method that splits one prediction into per-feature contributions using Shapley values from game theory: each feature's average extra effect over all orders in which features could be added. The contributions plus the average prediction add up exactly to the prediction.
> *Example:* average 0.20, income +0.35, age +0.15, prediction 0.70.

## The problem

A gradient-boosted model scores loan applications with AUC 0.86. Before it ships, people ask:

- **The data scientist**: is it using a leaked column? Does it rely on something silly (an ID, a timestamp)?
- **The business**: what drives risk overall? Does risk really rise with debt-to-income, or does it wiggle?
- **The regulator and the customer**: why was *this* applicant declined? (Lending laws such as the US Equal Credit Opportunity Act require specific reasons; the EU GDPR and AI Act push for meaningful explanations.)
- **The scientist**: which inputs matter, so we can study them?

A single accuracy number answers none of these. Interpretation tools do, if you know what each one actually measures.

> [!KEY]
> Always say which question you are answering: **global vs local**, and **"what does the model use" vs "what is true in the world"**. Every tool here answers "what does the model use"; none of them proves causation.

## The intuition

> [!ANALOGY]
> A football team won 3–1; how much credit does each player deserve? **Permutation importance** asks "how much worse would the season have gone if we had replaced this player with a random substitute?" **Partial dependence** asks "how does the team's score change as we vary this player's fitness, averaged over all matches?" **SHAP** replays the match with every possible subset of players on the pitch and gives each player their average marginal contribution, so the credits add up exactly to the final margin.

```diagram
{"type":"mindmap","width":520,"center":"Interpretation","branches":[
 {"label":"Global importance","items":["Coefficients","Impurity (MDI)","Permutation","mean |SHAP|"]},
 {"label":"Global shape","items":["Partial dependence","ALE plots","SHAP dependence"]},
 {"label":"Local","items":["SHAP values","ICE curves","LIME","Counterfactuals"],"hl":true},
 {"label":"By design","items":["Linear / GLM","Shallow trees","GAMs / EBMs"]}]}
```

## How it works

### 1. Coefficients (interpretable by design)

For a linear or logistic model on **standardised** features, \( w_j \) is the change in prediction (or log-odds) per one-standard-deviation increase in feature \( j \), holding the others fixed. It is the cleanest explanation there is, with two caveats: "holding the others fixed" is fiction when features are correlated, and unscaled coefficients are not comparable across features.

### 2. Impurity-based importance (MDI)

> [!DEF] Impurity-based importance (MDI)
> A built-in feature importance for tree models: the total reduction in impurity (Gini, entropy or variance) achieved by all splits on a feature, averaged over the trees and normalised to sum to 1; also called mean decrease in impurity.

Tree ensembles report `feature_importances_`: the total impurity decrease from all splits on feature \( j \), averaged over trees (mean decrease in impurity). It is free to compute but flawed:

- It is computed on **training** data, so it rewards splits that only fit noise.
- It is **biased toward high-cardinality** features (continuous values, IDs) because they offer many candidate split points.

### 3. Permutation importance

Model-agnostic and computed on **held-out** data. Score the model on validation data (\( s \)); shuffle column \( j \) to break its link with the target, re-score (\( s_{k,j} \) on repeat \( k \)); the drop is the importance:

$$
I_j = s - \frac{1}{K} \sum_{k=1}^{K} s_{k,j}
$$

\( K \) is the number of shuffles (5 to 20), which also gives a standard deviation. \( I_j \approx 0 \) means the model does not need feature \( j \) on this data.

```diagram
{"type":"matrix","title":"Random forest: MDI vs permutation importance","rows":["x1 (signal)","sex (strong signal)","random_num (noise)","random_cat (noise)"],"cols":["MDI (train)","Permutation (test)"],"scale":"heat","digits":3,
 "values":[[0.388,0.024],[0.283,0.200],[0.298,-0.005],[0.030,-0.012]],"hl":[[2,0]],
 "caption":"MDI ranks a pure-noise continuous column above sex; permutation on held-out data correctly gives it about zero."}
```

> [!PITFALL] Permutation with correlated features
> If `height_cm` and `height_in` are both present, shuffling one leaves the other to carry the signal, so **both** look unimportant. Worse, shuffling creates impossible rows (a 190 cm person who is 60 inches tall) and the model is scored on data it never saw. Group correlated features and permute them together, or drop-and-refit.

### 4. Partial dependence (PD) and ICE

**Partial dependence** shows how the average prediction changes as feature \( S \) is set to a value \( x_S \) for everyone:

$$
\hat{f}_S(x_S) = \frac{1}{n} \sum_{i=1}^{n} \hat{f}\big(x_S, x_C^{(i)}\big)
$$

\( \hat{f} \) is the model, \( x_C^{(i)} \) are row \( i \)'s values for all *other* features. Each row gives one curve as \( x_S \) varies; that per-row curve is an **ICE** (individual conditional expectation) curve, and PD is the average of the ICE curves.

```diagram
{"type":"plot","title":"PD hides an interaction that ICE reveals","x":[-2,2],"y":[-10,10],"xlabel":"x1","ylabel":"prediction",
 "series":[
  {"label":"ICE, rows with x3 = 0","fn":"2.9*x - 0.5"},
  {"label":"ICE, rows with x3 = 1","fn":"4.8*x + 0.5"},
  {"label":"PD (average)","fn":"3.86*x","style":"dashed"}],
 "caption":"The PD slope 3.9 is an average of two populations with slopes 2.9 and 4.8: fanning ICE lines signal an interaction with x3."}
```

Read a PD plot as "what the model does, on average, as this feature moves". If the ICE curves are parallel, PD tells the whole story; if they fan out or cross, there is an interaction and PD alone misleads.

### 5. SHAP: Shapley values for one prediction

From cooperative game theory (Shapley, 1953), brought to ML by Lundberg and Lee (NeurIPS 2017). Treat features as players and the prediction as the payout. The **value** of a coalition \( S \) of features is the model's expected output when only those features are known:

$$
v(S) = \mathbb{E}\big[\hat{f}(x_S, X_C)\big]
$$

with the unknown features \( X_C \) drawn from a background dataset. Feature \( j \)'s Shapley value is its marginal contribution averaged over all orders in which features could join:

$$
\phi_j = \sum_{S \subseteq F \setminus \{j\}} \frac{|S|!\,(d - |S| - 1)!}{d!} \Big[ v(S \cup \{j\}) - v(S) \Big]
$$

\( F \) is the set of all \( d \) features; the weight is the fraction of orderings in which exactly the features in \( S \) come before \( j \). The key property is **additivity** (local accuracy):

$$
\hat{f}(x) = \phi_0 + \sum_{j=1}^{d} \phi_j, \qquad \phi_0 = v(\varnothing) = \mathbb{E}[\hat{f}(X)]
$$

So a SHAP explanation reads: "starting from the average prediction 0.20, income added +0.35, age added +0.15, giving 0.70."

> [!MATH] Why Shapley values, and only Shapley values
> Shapley (1953) proved that exactly one attribution rule satisfies all four axioms:
> - **Efficiency**: contributions sum to \( v(F) - v(\varnothing) \) (the prediction minus the baseline).
> - **Symmetry**: two features that add the same value to every coalition get equal credit.
> - **Dummy**: a feature that never changes any coalition's value gets 0.
> - **Additivity**: for a model that is a sum of two models, attributions add.
>
> Sanity check on a linear model \( \hat{f}(x) = b + \sum_j w_j x_j \) with independent features: \( v(S \cup \{j\}) - v(S) = w_j (x_j - \mathbb{E}[X_j]) \) for every \( S \), so \( \phi_j = w_j (x_j - \mathbb{E}[X_j]) \): coefficient times distance from the average, exactly what intuition says.

Computing \( \phi_j \) exactly needs \( 2^{d} \) coalitions. Practical algorithms:

- **TreeSHAP** (Lundberg et al., Nature Machine Intelligence 2020): exact for tree ensembles in polynomial time, \( O(T L D^2) \) for \( T \) trees with \( L \) leaves and depth \( D \). Built into XGBoost, LightGBM and CatBoost (`pred_contribs=True` / `pred_contrib=True`).
- **KernelSHAP**: model-agnostic; samples coalitions and solves a weighted linear regression whose solution is the Shapley values. Slow and approximate.
- **Linear / Deep / Gradient explainers** for linear models and neural networks.

Global summaries come from local values: mean \( |\phi_j| \) over rows is a global importance; plotting \( \phi_j \) against \( x_j \) (a SHAP dependence plot) shows shape and, via colour, interactions.

## Worked example

> [!EXAMPLE] Exact Shapley values for two features
> A credit model predicts default probability. Background average \( v(\varnothing) = 0.20 \). For one applicant, knowing only income gives \( v(\{\text{inc}\}) = 0.50 \); only age, \( v(\{\text{age}\}) = 0.30 \); both, the actual prediction \( v(\{\text{inc}, \text{age}\}) = 0.70 \).
>
> Two orderings, each with weight \( 1/2 \):
> - income first: income adds \( 0.50 - 0.20 = 0.30 \), then age adds \( 0.70 - 0.50 = 0.20 \).
> - age first: age adds \( 0.30 - 0.20 = 0.10 \), then income adds \( 0.70 - 0.30 = 0.40 \).
>
> \( \phi_{\text{inc}} = (0.30 + 0.40)/2 = 0.35 \), \( \phi_{\text{age}} = (0.20 + 0.10)/2 = 0.15 \). Check: \( 0.20 + 0.35 + 0.15 = 0.70 \).

```diagram
{"type":"array","title":"SHAP waterfall for one applicant","rows":[{"label":"running total","cells":["0.20","","",""],"marks":{"0":"base","1":"+ income","2":"+ age","3":"= f(x)"}}],
 "steps":[
  {"rows":[{"label":"running total","cells":["0.20","","",""],"marks":{"0":"base","1":"+ income","2":"+ age","3":"= f(x)"},"hl":[0]}],"note":"Start from the average prediction over the background data, φ0 = 0.20."},
  {"rows":[{"label":"running total","cells":["0.20","0.55","",""],"marks":{"0":"base","1":"+0.35 income","2":"+ age","3":"= f(x)"},"hl":[1]}],"note":"Income's Shapley value +0.35: its average marginal contribution over both orderings."},
  {"rows":[{"label":"running total","cells":["0.20","0.55","0.70",""],"marks":{"0":"base","1":"+0.35 income","2":"+0.15 age","3":"= f(x)"},"hl":[2]}],"note":"Age adds +0.15. Order on the chart is cosmetic; the values do not depend on it."},
  {"rows":[{"label":"running total","cells":["0.20","0.55","0.70","0.70"],"marks":{"0":"base","1":"+0.35 income","2":"+0.15 age","3":"= f(x)"},"ok":[3]}],"note":"Efficiency: base + contributions equals the model's actual output 0.70 exactly."}]}
```

Notice the interaction: income's contribution depends on whether age is known (0.30 vs 0.40). Shapley values split that interaction credit evenly; SHAP *interaction values* can report it separately.

## In code

> [!TRY] Permutation importance, PD/ICE and brute-force Shapley without extra libraries
> ```python
> import itertools, math
> import numpy as np
> from sklearn.ensemble import GradientBoostingRegressor
> from sklearn.inspection import permutation_importance, partial_dependence
> from sklearn.linear_model import LinearRegression
> from sklearn.model_selection import train_test_split
>
> rng = np.random.default_rng(0)
> n = 2000
> x1, x2 = rng.normal(size=n), rng.normal(size=n)
> x3 = rng.integers(0, 2, size=n)                         # binary switch that interacts with x1
> y = 3 * x1 + 1.5 * x2**2 + 2 * x3 * x1 + rng.normal(size=n)
> X = np.column_stack([x1, x2, x3])                       # (n, 3)
> X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.3, random_state=0)
> gbm = GradientBoostingRegressor(random_state=0).fit(X_tr, y_tr)
>
> # 1) permutation importance on HELD-OUT data (drop in R^2)
> pi = permutation_importance(gbm, X_te, y_te, n_repeats=10, random_state=0)
> print("perm importance:", np.round(pi.importances_mean, 3))      # ≈ [1.55 0.27 0.08]
>
> # 2) PD and ICE for x1: ICE slopes differ by x3 (the interaction)
> pdp = partial_dependence(gbm, X_te, [0], kind="both", grid_resolution=5)
> ice, grid = pdp["individual"][0], pdp["grid_values"][0]          # ice: (n_rows, 5)
> slopes = (ice[:, -1] - ice[:, 0]) / (grid[-1] - grid[0])
> print("ICE slope x3=0:", slopes[X_te[:, 2] == 0].mean().round(2), " x3=1:", slopes[X_te[:, 2] == 1].mean().round(2))
>
> # 3) exact interventional Shapley values by enumerating coalitions (fine for d <= ~10)
> def shapley(f, x, background):
>     d = len(x); phi = np.zeros(d)
>     def v(S):                                            # features in S fixed to x, others from background
>         Z = background.copy(); Z[:, list(S)] = x[list(S)]
>         return f(Z).mean()
>     for j in range(d):
>         others = [k for k in range(d) if k != j]
>         for r in range(d):
>             for S in itertools.combinations(others, r):
>                 w = math.factorial(r) * math.factorial(d - r - 1) / math.factorial(d)
>                 phi[j] += w * (v(S + (j,)) - v(S))
>     return phi, v(())
>
> x = np.array([1.0, 2.0, 1.0])
> phi, base = shapley(gbm.predict, x, X_tr[:200])
> print("base", base.round(2), "phi", phi.round(2), "sum", (base + phi.sum()).round(2), "f(x)", gbm.predict(x[None])[0].round(2))
>
> lin = LinearRegression().fit(X_tr, y_tr)                 # linear model: phi_j = w_j (x_j - mean_j)
> print(np.allclose(shapley(lin.predict, x, X_tr[:200])[0], lin.coef_ * (x - X_tr[:200].mean(axis=0))))
> ```
> With `pip install shap`, compare against `shap.TreeExplainer(gbm, X_tr[:200]).shap_values(x[None])`: the numbers match the brute force.

## Pitfalls

> [!PITFALL] Importance is not causation
> A high SHAP value for "number of hospital visits" in a mortality model means the model leans on it, not that visits cause death. Explanations describe the fitted function; causal claims need causal methods (experiments, causal inference).

> [!PITFALL] Explaining a bad model
> Interpret only a model that validates well. Importances from an overfit model describe its noise-fitting, and MDI happily reports importance for features the model memorised.

> [!DEF] Accumulated local effects plot (ALE)
> An alternative to partial dependence that measures how predictions change for small moves in a feature using only rows whose values are near that point, then adds up these local changes; because it avoids feeding the model impossible combinations, it stays reliable when features are correlated.

> [!PITFALL] PD plots in empty regions
> Setting `age = 20` for every row also creates 20-year-olds with 30 years of work experience. The PD curve then averages predictions on impossible inputs. Check the feature's distribution (rug plot) and prefer ALE plots when features are strongly correlated.

> [!INTERVIEW] "How would you explain a gradient-boosted model's decision to a customer?"
> Use TreeSHAP for that row: contributions relative to the average prediction that sum exactly to the score; report the top features pushing toward decline as reason codes. Mention caveats: correlated features share credit unpredictably, the baseline (background data) changes the numbers, and explanations are not causal. For global behaviour, add permutation importance on held-out data and PD/ICE plots; for regulated settings, consider an interpretable-by-design model (GAM/EBM, scorecard).

> [!DEEP] What experts know about interpretation
> **Interventional vs observational SHAP.** \( v(S) \) can be defined by *intervening* (sample the missing features independently of \( x_S \), as above) or *conditioning* (sample them from \( P(X_C \mid x_S) \)). Interventional SHAP is "true to the model": a feature the model never reads gets 0. Conditional SHAP is "true to the data": a feature correlated with an important one shares credit even if the model ignores it (Chen, Janizek, Lundberg and Lee, 2020; Janzing, Minorics and Blöbaum, 2020). TreeSHAP's `feature_perturbation="interventional"` vs `"tree_path_dependent"` is this choice. Neither is wrong; they answer different questions.
>
> **Correlation breaks most tools.** Permutation and interventional SHAP evaluate the model off the data manifold. Remedies: grouped permutation of correlated blocks; conditional permutation importance (Strobl et al., 2008); drop-column importance (refit without the feature: honest but costly, and it measures what the *data* can replace, not what the model uses); **ALE plots** (Apley and Zhu, 2020), which accumulate local finite differences within the data's conditional distribution and so avoid impossible points.
>
> **The Rashomon effect** (Breiman, 2001). Many models with almost identical accuracy rely on different features. An importance ranking is a property of *one* model; "model class reliance" (Fisher, Rudin and Dominici, JMLR 2019) bounds how much *any* good model in the class must rely on a feature, which is the robust statement. Retrain with a few seeds and check that your story survives.
>
> **LIME** (Ribeiro, Singh and Guestrin, 2016) fits a weighted linear model to perturbed samples around one point. It is fast and flexible but unstable: kernel width and sampling change the explanation, and it lacks SHAP's additivity guarantee. KernelSHAP is LIME with the specific kernel and loss that recover Shapley values.
>
> **Interpretable by design.** Rudin (Nature Machine Intelligence, 2019) argues that for high-stakes decisions you should use models that are interpretable themselves rather than explaining black boxes. On tabular data, **GAMs** \( g(\mathbb{E}[y]) = \beta_0 + \sum_j f_j(x_j) \) (plus a few pairwise terms) are often within a point of boosting: Explainable Boosting Machines (Lou, Caruana and Gehrke, 2012; InterpretML) learn each \( f_j \) with boosted shallow trees, and the shape functions *are* the explanation, exactly.
>
> **Counterfactual explanations** (Wachter, Mittelstadt and Russell, 2017) answer "what is the smallest change that flips the decision?" ("with income ₹8,000 higher, you would be approved"). Customers find them actionable; they must be constrained to feasible, actionable features (you cannot ask someone to be younger).
>
> **Using interpretation for debugging.** The highest-value use in practice: a top feature that should not be there (an ID, a timestamp, a post-outcome field) is the fastest leak detector there is; SHAP dependence plots expose wrong-signed or jumpy effects; comparing mean \( |\phi| \) between training and recent traffic reveals drift in what the model relies on.

> [!REMEMBER]
> - Name the question: global vs local, "what the model uses" vs "what is true"; no method here is causal.
> - Prefer permutation importance on held-out data over impurity importance; group correlated features.
> - SHAP gives additive per-row contributions (base + Σφ = prediction); PD/ICE show shape, and fanning ICE lines reveal interactions.

### Check yourself
- Why is impurity-based (MDI) importance unreliable? :: It is computed on training data and biased toward high-cardinality/continuous features, so noise columns can rank high.
- How is permutation importance computed and on which data? :: Shuffle one column in held-out data and measure the score drop, averaged over several shuffles.
- What does it mean when ICE curves fan out instead of running parallel? :: The feature interacts with others, so the partial dependence average hides heterogeneous effects.
- State SHAP's additivity property. :: The base value (average prediction) plus the per-feature SHAP values equals the model's output for that row.
- Two features are highly correlated; what happens to their permutation importances? :: Both can look small because each covers for the other; permute them as a group.

### Flashcards
- Global vs local explanation :: Global: how the model behaves overall; local: why one row got its prediction.
- Permutation importance :: Drop in held-out score after shuffling a feature; model-agnostic.
- Partial dependence :: Average prediction as one feature is set to each value for all rows.
- ICE curve :: One row's prediction as a single feature varies; PD is their average.
- Shapley value :: Average marginal contribution of a feature over all coalitions/orderings.
- SHAP efficiency :: \( \hat{f}(x) = \phi_0 + \sum_j \phi_j \) with \( \phi_0 \) the average prediction.
- TreeSHAP :: Exact, polynomial-time Shapley values for tree ensembles (Lundberg et al., 2020).
- ALE plot :: Accumulated local effects; a PD alternative that stays on the data distribution for correlated features.

# End-to-end project: Titanic with a scikit-learn Pipeline
<!-- mins: 20 | tags: project, pipeline, sklearn, workflow -->

> [!TLDR]
> A complete, leak-free tabular ML project in nine steps: frame the task and baseline, explore, split first, put all preprocessing in a `ColumnTransformer` inside a `Pipeline`, compare models by cross-validation (mean ± std), tune the promising one, touch the test set once, save the whole pipeline, then iterate with error analysis. Titanic (predict survival for 891 passengers) is the vehicle; the same template runs churn, fraud and credit models in industry.

> [!DEF] Exploratory data analysis (EDA)
> The first look at a dataset before modelling: checking its size, column types, missing values, distributions, label balance and simple relationships between features and the target, to find problems and ideas early.
> *Example:* discovering that 74% of female Titanic passengers survived versus 19% of males.

> [!DEF] ColumnTransformer
> A scikit-learn component that applies a different preprocessing recipe to different groups of columns (for example scale the numeric ones, one-hot encode the categorical ones) and joins the results into one feature matrix; it is usually placed inside a Pipeline.

> [!DEF] Training/serving skew
> A mismatch between how features are computed during training and how they are computed when the deployed model makes predictions, which silently degrades production accuracy.
> *Example:* training on standardised ages but feeding raw ages to the production model.

> [!DEF] Error analysis
> Systematically studying the examples a model gets wrong, often grouped by slice (such as class, region or category), to find patterns that suggest the next feature, data fix or model change.
> *Example:* finding that most mistakes are on third-class women and young boys.

## The problem

Individual techniques only become a skill when you chain them into a complete, leak-free workflow. This lesson walks through a full supervised learning project on the classic Titanic dataset (predict which passengers survived), in the order a professional would do it. The same template applies to churn, fraud, credit or any tabular problem.

What usually goes wrong in a first project is not the algorithm. It is a leaked column, a scaler fitted before the split, a test set peeked at twenty times, or a model saved without its preprocessing.

## The intuition

> [!ANALOGY]
> Think of the Pipeline as a sealed kitchen recipe card. Whoever cooks (a CV fold, the final fit, the production server) follows the identical card, measures ingredients only from their own pantry (training rows), and the dish is judged by tasters who never saw the kitchen (the test set).

```diagram
{"type":"flow","title":"The Titanic pipeline","gap":[175,88],"nodes":[
 {"id":"raw","label":"Raw DataFrame","sub":"8 feature columns","kind":"store","col":0,"row":0.5},
 {"id":"num","label":"Numeric","sub":"median impute + flag → scale","col":1,"row":0},
 {"id":"cat","label":"Categorical","sub":"mode impute → one-hot","col":1,"row":1},
 {"id":"m","label":"Model","sub":"logreg / forest / GBM","col":2,"row":0.5,"hl":true}],
 "edges":[{"from":"raw","to":"num","label":"Age, Fare, ..."},{"from":"raw","to":"cat","label":"Sex, Pclass, ..."},{"from":"num","to":"m"},{"from":"cat","to":"m"}],
 "groups":[{"label":"Pipeline: fit on train folds, saved as one object","nodes":["num","cat","m"]}],
 "caption":"Preprocessing and model are one object, so every CV fold and the production server apply exactly the same steps."}
```

> [!KEY]
> Split first, then let a single Pipeline own every step that learns from data. Compare models with CV on the training split; use the test split exactly once.

## How it works

### Step 1: frame the problem

- **Task**: binary classification. Input: passenger attributes. Output: probability of survival.
- **Label**: `Survived` (1/0). Known for 891 passengers.
- **Metric**: accuracy is acceptable here (about 38% positives, mild imbalance); we will also look at precision and recall.
- **Baseline**: always predict the majority class ("died"), about 62% accuracy. Any model must beat this.
- **Prediction-time availability**: only use information known before the outcome. The OpenML version of this dataset includes `boat` (lifeboat number) and `body` (body identification number): both are only known *because of* the outcome. Using them is target leakage and produces a near-perfect, useless model.

### Step 2: load and explore (EDA)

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

```diagram
{"type":"bars","title":"Survival rate by group (EDA)","unit":"","items":[
 {"label":"All passengers","value":0.384},
 {"label":"Female","value":0.742,"hl":true},
 {"label":"Male","value":0.189},
 {"label":"1st class","value":0.630},
 {"label":"2nd class","value":0.473},
 {"label":"3rd class","value":0.242}],
 "caption":"Sex and class alone separate survivors far better than the 0.38 base rate: these will dominate any model."}
```

Findings that shape the model: sex and class are hugely predictive ("women and children first", upper decks nearer lifeboats); age is missing for 20% of rows; cabin is mostly missing (drop it, or extract the deck letter as an extension); name and ticket are free text (drop for a first version).

### Step 3: features and split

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

### Step 4: preprocessing pipeline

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

### Step 5: compare models with cross-validation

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

```diagram
{"type":"bars","title":"5-fold CV accuracy on the training split","width":260,"unit":"","items":[
 {"label":"Majority baseline","value":0.617,"note":"floor"},
 {"label":"Logistic regression","value":0.796,"hl":true,"note":"± ~0.03"},
 {"label":"Random forest","value":0.789,"note":"± ~0.03"}],
 "caption":"Both real models beat the baseline by ~18 points; the 0.7-point gap between them is well inside the fold-to-fold noise."}
```

Note the standard deviations (about 0.02–0.05): differences of one or two points between models are within noise.

### Step 6: tune

```python
from sklearn.model_selection import GridSearchCV
pipe = Pipeline([("pre", pre), ("model", RandomForestClassifier(n_estimators=300, random_state=42))])
grid = GridSearchCV(pipe, {"model__max_depth": [4, 6, 8, None],
                           "model__min_samples_leaf": [1, 3, 5]}, cv=5, n_jobs=-1)
grid.fit(X_tr, y_tr)
print(grid.best_params_, grid.best_score_)              # e.g. depth 8, leaf 3, ≈ 0.82
```

### Step 7: final evaluation on the test set, once

```python
from sklearn.metrics import classification_report, confusion_matrix
best = grid.best_estimator_                              # refit on all training data
pred = best.predict(X_te)
print(confusion_matrix(y_te, pred))                      # ≈ [[102 8] [26 43]]
print(classification_report(y_te, pred, digits=3))       # accuracy ≈ 0.81
```

### Step 8: save and use

```python
import joblib
joblib.dump(best, "titanic_model.joblib")                # the WHOLE pipeline: preprocessing + model
model = joblib.load("titanic_model.joblib")
new = pd.DataFrame([{"Pclass": 3, "Sex": "male", "Age": 22, "SibSp": 0, "Parch": 0,
                     "Fare": 7.25, "Embarked": "S", "FamilySize": 1}])
print(model.predict_proba(new)[:, 1])                    # low survival probability
```

Saving the whole pipeline means production applies exactly the same preprocessing as training, preventing training/serving skew.

### Step 9: iterate

Ideas, each validated with CV on the training set: extract title from names (Mr, Mrs, Master, Miss), deck letter from cabin, ticket group sizes; try gradient boosting; calibrate probabilities; inspect errors to find patterns the model misses.

## Worked example

Reading the Step 7 result on the 179 test passengers:

```diagram
{"type":"matrix","title":"Test-set confusion matrix (tuned forest)","rows":["actual died","actual survived"],"cols":["pred died","pred survived"],"scale":"heat",
 "values":[[102,8],[26,43]],"hl":[[1,0]],
 "caption":"26 survivors predicted as died: recall for survivors is only 43 / 69 = 0.62."}
```

- Accuracy \( = (102 + 43)/179 = 0.81 \).
- Precision (survived) \( = 43/(43 + 8) = 0.84 \): when it says "survived", it is usually right.
- Recall (survived) \( = 43/(43 + 26) = 0.62 \): it misses about a third of survivors.

Precision for survivors is high (0.84) but recall is lower (0.62): the model misses about a third of survivors, typically men who survived or women in third class who did not. If recall mattered more, lower the decision threshold using `predict_proba`.

> [!MATH] How precise is a 179-row test score?
> A test accuracy \( \hat{p} \) on \( n \) independent rows has standard error
>
> $$
> \operatorname{SE} = \sqrt{\frac{\hat{p}(1 - \hat{p})}{n}} = \sqrt{\frac{0.81 \times 0.19}{179}} \approx 0.029
> $$
>
> so a 95% interval is roughly \( 0.81 \pm 0.057 \), i.e. 0.75 to 0.87. Two models 2 points apart on this test set are statistically indistinguishable. To compare two classifiers on the *same* test rows, use McNemar's test on the rows where they disagree.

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

## In code

> [!TRY] The condensed project with a Title feature
> Run the steps above in order in one Colab notebook (they share variables), or run this condensed version:
> ```python
> import pandas as pd
> from sklearn.model_selection import train_test_split, cross_val_score
> from sklearn.compose import ColumnTransformer
> from sklearn.pipeline import Pipeline
> from sklearn.impute import SimpleImputer
> from sklearn.preprocessing import OneHotEncoder, StandardScaler
> from sklearn.ensemble import HistGradientBoostingClassifier
> from sklearn.linear_model import LogisticRegression
>
> df = pd.read_csv("https://raw.githubusercontent.com/datasciencedojo/datasets/master/titanic.csv")
> df["FamilySize"] = df["SibSp"] + df["Parch"] + 1
> df["Title"] = df["Name"].str.extract(r",\s*([^\.]+)\.")[0]              # 'Mr', 'Mrs', 'Master', ...
> df["Title"] = df["Title"].where(df["Title"].isin(["Mr", "Mrs", "Miss", "Master"]), "Rare")
> y = df["Survived"]
> X = df[["Pclass", "Sex", "Age", "SibSp", "Parch", "Fare", "Embarked", "FamilySize", "Title"]]
> num, cat = ["Age", "SibSp", "Parch", "Fare", "FamilySize"], ["Pclass", "Sex", "Embarked", "Title"]
> X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, stratify=y, random_state=42)
>
> pre = ColumnTransformer([
>     ("num", Pipeline([("imp", SimpleImputer(strategy="median")), ("sc", StandardScaler())]), num),
>     ("cat", Pipeline([("imp", SimpleImputer(strategy="most_frequent")),
>                       ("oh", OneHotEncoder(handle_unknown="ignore", sparse_output=False))]), cat),
> ])
> for m in [LogisticRegression(max_iter=1000), HistGradientBoostingClassifier(max_depth=3, random_state=0)]:
>     pipe = Pipeline([("pre", pre), ("model", m)])
>     cv = cross_val_score(pipe, X_tr, y_tr, cv=5).mean()
>     test = pipe.fit(X_tr, y_tr).score(X_te, y_te)
>     print(f"{type(m).__name__:32s} CV {cv:.3f}  test {test:.3f}")
> ```
> Extension: print the 20 test passengers with the largest \( |y - \hat{p}| \) and look for a pattern before adding any feature.

## Pitfalls

> [!PITFALL] Leaky columns look like brilliant features
> `boat` and `body` (OpenML version) push accuracy to ~0.98. Any feature that is suspiciously strong deserves the question "would I know this at prediction time?"

> [!PITFALL] Group leakage through families and tickets
> Families share a ticket and largely share a fate. A random split puts some family members in train and others in test, and features like "ticket group survival rate" then leak labels across the split. Use `GroupKFold` by ticket when you build group features.

> [!PITFALL] Chasing the leaderboard
> Kaggle's public leaderboard scores a small slice of the test set; dozens of submissions overfit it. Honest Titanic models land around 0.77–0.82; perfect scores come from looking up the historical passenger list, not from ML.

> [!INTERVIEW] "You have 2 hours and a CSV. What do you do?"
> Frame (label, metric, baseline, leakage check), quick EDA, split, a Pipeline with a linear model and a boosted-tree model compared by CV, one round of tuning, a single test evaluation with a confusion matrix, then error analysis by slice. Say out loud what you would do next with more time; the process is what is being graded.

> [!DEEP] What a senior practitioner adds to this project
> **Why logistic regression ties the forest.** With 712 training rows and a signal dominated by two or three features (sex, class, age-via-title), the achievable accuracy is capped by irreducible noise: two third-class men of the same age and fare had different fates for reasons not in the data. When the Bayes error is high and \( n \) is small, flexible models have little extra signal to find and more variance to pay for. Gradient boosting usually wins on large tabular data, not on 712 rows.
>
> **Title is a compressed feature.** "Master" encodes *young boy*, which is exactly the interaction (male × child) a linear model cannot form on its own. It also gives a better Age imputation: impute the median age *per title* inside the pipeline instead of the global median.
>
> **Repeated CV for model selection.** Five-fold CV on 712 rows has fold-to-fold std around 0.03. `RepeatedStratifiedKFold(n_splits=5, n_repeats=10)` averages 50 fits, shrinking the standard error of the mean roughly threefold, so you can tell 1-point differences apart more reliably (they are still correlated, so do not treat the 50 scores as independent for a t-test; use corrected tests such as Nadeau and Bengio's).
>
> **Probabilities, not just labels.** If downstream decisions use the probability (e.g. prioritising), check calibration with a reliability plot and the Brier score; forests are typically under-confident at the extremes, and `CalibratedClassifierCV` fixes it (see "Imbalanced data and probability calibration").
>
> **Error analysis by slice.** Compute accuracy per (sex, class) cell on out-of-fold predictions (`cross_val_predict`). Typical finding: the model predicts "female survives, male dies" and is nearly always right for 1st/2nd-class women and adult men, wrong for third-class women and boys. That tells you which feature to engineer next (family size for third-class women, Title for boys).
>
> **Reproducibility.** Pin `random_state`, library versions (`sklearn.__version__`), and a hash of the data file next to the saved model; record CV mean ± std, test score and the confusion matrix in a short model card. A joblib file is only safe to load with the same scikit-learn version and from a trusted source (it executes pickled code).

> [!REMEMBER]
> - Frame first: label, metric, baseline, and "is this column known at prediction time?"
> - Split first; a Pipeline owns imputation, encoding, scaling and the model; compare by CV mean ± std.
> - Touch the test set once, read the confusion matrix, save the whole pipeline, then iterate via error analysis.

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
- Test-set standard error :: \( \sqrt{\hat{p}(1-\hat{p})/n} \); about ±0.03 for 179 rows at 81% accuracy.

# ML system design basics
<!-- mins: 20 | tags: system-design, mlops, monitoring, ab-testing, drift -->

> [!TLDR]
> A production ML system is a loop, not a model: frame the business goal as an ML task, build labelled data and consistent features, train a simple-first model, serve it within a latency budget, roll it out through shadow, canary and A/B tests, then monitor for skew and drift and retrain. Offline metrics (AUC, RMSE) gate a model; online metrics (revenue, fraud losses) decide. Most failures live around the model: leaked or delayed labels, training/serving skew, feedback loops and silent drift.

> [!DEF] Feature store
> A shared system that holds one definition of each model feature and serves its values both to training (as historical values correct for each past moment) and to the live model (with low latency), so the two always compute features the same way.

> [!DEF] A/B test
> A randomised controlled experiment on live traffic: users are randomly split between the current system (control) and a changed one (treatment), and a pre-chosen metric is compared with a statistical test to decide whether the change really helps.
> *Example:* 50% of users get the new ranking model, and their click-through rate is compared with the other 50%.

> [!DEF] Concept drift
> A change, after a model is deployed, in the relationship between inputs and the correct output, \( P(y \mid x) \), so patterns the model learned become wrong even if the inputs look the same.
> *Example:* fraudsters change tactics, so transaction patterns that used to be safe now signal fraud.

> [!DEF] Feedback loop
> A situation in which a deployed model's own decisions shape the data it will later be trained on, so it can reinforce its own blind spots.
> *Example:* a fraud model never learns whether blocked transactions were really fraud, because blocked transactions never get a label.

## The problem

A model in a notebook creates no value. A model in production meets a different world: live data that drifts, latency budgets, feature pipelines that can break, and business metrics that may not move even when offline metrics improve. ML system design interviews test whether you can think end to end. Most of the work in real ML systems is everything around the model.

> [!KEY]
> Design the loop: data → features → training → serving → monitoring → back to data. A great model inside a broken loop silently decays; a decent model inside a healthy loop keeps improving.

## The intuition

> [!ANALOGY]
> Shipping a model is like opening a restaurant, not cooking one great dinner. You need reliable suppliers (data pipelines), the same recipe in every kitchen (feature consistency), a soft opening before the big launch (shadow and canary), customer feedback (online metrics), and someone who notices when the suppliers quietly change the ingredients (drift monitoring).

```diagram
{"type":"flow","title":"The production ML loop","gap":[168,92],"nodes":[
 {"id":"src","label":"Event logs + labels","kind":"store","col":0,"row":0},
 {"id":"fs","label":"Feature store","sub":"one definition","kind":"store","col":1,"row":0,"hl":true},
 {"id":"tr","label":"Training + offline eval","col":2,"row":0},
 {"id":"reg","label":"Model registry","kind":"store","col":2,"row":1},
 {"id":"srv","label":"Serving","sub":"< 50 ms","col":1,"row":1},
 {"id":"mon","label":"Monitoring","sub":"drift, skew, KPIs","col":0,"row":1}],
 "edges":[{"from":"src","to":"fs"},{"from":"fs","to":"tr","label":"point-in-time"},{"from":"tr","to":"reg","label":"if gates pass"},
 {"from":"reg","to":"srv","label":"deploy"},{"from":"fs","to":"srv","label":"online features","style":"dashed"},{"from":"srv","to":"mon"},{"from":"mon","to":"src","label":"retrain trigger","style":"dashed"}],
 "caption":"The feature store feeds both training and serving with the same definitions; monitoring closes the loop by triggering retraining."}
```

## How it works

### Step 1: problem framing

Turn a vague business goal into an ML task.

```text
business goal:   "reduce fraud losses"
ML task:         binary classification per transaction: P(fraud)
label:           chargeback confirmed within 60 days (note the delay!)
decision:        block if P > t1; send to manual review if t2 < P < t1
constraints:     < 50 ms latency, 2,000 transactions/second, explainable declines
```

Questions to ask: Is ML needed, or would rules do? What is the label and how is it collected? How noisy and delayed is it? What happens on errors (cost of false positives vs negatives)? What is a non-ML baseline?

### Step 2: data

Sources, volume, freshness; how labels are obtained (logs, human annotation, implicit feedback such as clicks); sampling and class balance; privacy and consent; train/validation/test splits by **time** for anything that will predict the future.

Beware **feedback loops**: a recommender trained on clicks only sees items it already chose to show; a fraud model's blocked transactions never get a label.

### Step 3: features and the feature pipeline

Batch features (user's 30-day purchase count, computed daily) vs real-time features (transactions in the last 5 minutes, computed from a stream). A **feature store** keeps one definition of each feature and serves the same values to training (historical, point-in-time correct) and to serving (low latency).

### Step 4: model

Start simple (logistic regression, gradient boosted trees) and only add complexity when the gain is worth the cost in latency, maintenance and interpretability. Consider multi-stage designs for scale: a cheap model narrows millions of candidates to hundreds, an expensive model ranks those (the standard architecture of recommendation and search systems).

```diagram
{"type":"bars","title":"Multi-stage ranking funnel (items per request)","log":true,"width":220,"unit":"","items":[
 {"label":"Catalogue","value":10000000},
 {"label":"Retrieval (ANN)","value":1000,"note":"cheap"},
 {"label":"Ranking model","value":100,"hl":true,"note":"costly"},
 {"label":"Re-rank + rules","value":20},
 {"label":"Shown to user","value":10}],
 "caption":"Each stage spends more compute per item on fewer items, so the expensive model only ever scores hundreds."}
```

### Offline vs online metrics

**Offline metrics** are computed on held-out historical data: AUC, log loss, RMSE, precision@k. Fast and cheap.

**Online metrics** are measured on live users: click-through rate, conversion, revenue, fraud losses, retention, latency.

They often disagree. An offline AUC gain might not move revenue because the metric is a poor proxy, the historical data is biased by the old system, or the change affects only cases that do not matter commercially. Offline metrics gate a model; online experiments decide.

### Training/serving skew

The model sees different data in production than in training. Causes:

- Feature computed by different code paths (Python batch job vs Java service) with subtle differences.
- Preprocessing (scaler, encoder) not applied, or applied with different parameters, at serving time.
- Time travel in training data: features computed with information not yet available at prediction time.
- Missing-value handling that differs.

Prevention: shared feature code or a feature store, saving the full pipeline, logging the features actually used at serving time and training on those logs, and comparing feature distributions between training and serving.

### Drift

> [!DEF] Covariate drift (data drift)
> A change, after deployment, in the distribution of the model's inputs \( P(x) \), while the input-output relationship may stay the same; the model then sees regions of input space it was trained on rarely or never.
> *Example:* average transaction amounts rise with inflation.

The world changes after deployment.

```diagram
{"type":"compare","title":"Three kinds of drift","cols":[
 {"title":"Data (covariate) drift","points":["P(x) changes","New phone model, inflation","Rule may still hold"],"verdict":"Watch inputs"},
 {"title":"Label (prior) drift","points":["P(y) changes","Fraud doubles at Diwali","Thresholds / calibration shift"],"verdict":"Watch base rates"},
 {"title":"Concept drift","points":["P(y | x) changes","Fraudsters adapt","Old patterns now wrong"],"verdict":"Retrain","hl":true}]}
```

- **Data (covariate) drift**: the input distribution \( P(x) \) changes. New user demographics, a new phone model, inflation changing prices.
- **Label (prior) drift**: \( P(y) \) changes. Fraud rate doubles during holidays.
- **Concept drift**: the relationship \( P(y \mid x) \) changes. Fraudsters adapt; what used to be a safe pattern becomes risky.

Detect by monitoring distributions (population stability index, KS test, simple statistics per feature), prediction distributions, and performance once labels arrive. Respond by retraining on recent data (scheduled, or triggered by drift alerts).

> [!DEF] Population stability index (PSI)
> A drift score that compares how a feature's values are spread across bins at training time and in production, summing (production share − training share) × ln(production share / training share) over bins; 0 means identical, and above about 0.25 signals a significant shift.

The **population stability index** compares a feature's binned distribution at training time (\( e_b \), fraction of training rows in bin \( b \)) with production (\( a_b \)):

$$
\operatorname{PSI} = \sum_{b} (a_b - e_b)\,\ln\frac{a_b}{e_b}
$$

It is a symmetrised KL divergence. Rule of thumb: below 0.1 stable, 0.1 to 0.25 moderate shift, above 0.25 significant.

### Monitoring checklist

```text
system:      latency (p50, p99), throughput, errors, timeouts, resource use
data:        schema violations, missing rates, feature distributions vs training
predictions: score distribution, fraction of positives, confidence
performance: online metrics; offline metrics once delayed labels arrive
business:    the KPI the model is meant to move
```

Plus a fallback: if the model service fails, what happens? (A rule-based default, the previous model, or fail-open/fail-closed by policy.)

### Deployment and A/B testing

> [!DEF] Shadow mode (shadow deployment)
> Running a new model on live production traffic and logging its predictions without letting them affect any decision, to catch crashes, latency problems and feature skew safely before it goes live.

Before full rollout:

- **Shadow mode**: the new model receives live traffic and logs predictions, but its decisions are not used. Catches crashes, latency issues and skew safely.
- **Canary**: route a small percentage of traffic to the new model and watch for problems.
- **A/B test**: randomly assign users to control (old model) and treatment (new model); compare the primary online metric.

```diagram
{"type":"timeline","title":"A safe rollout of model v2","lanes":["v1 (current)","v2 (new)"],"unit":"days","max":21,"tick":3,"width":400,"spans":[
 {"lane":"v1 (current)","start":0,"end":21,"label":"serves decisions","kind":"work"},
 {"lane":"v2 (new)","start":0,"end":5,"label":"shadow","kind":"idle"},
 {"lane":"v2 (new)","start":5,"end":7,"label":"canary 1%","kind":"comm"},
 {"lane":"v2 (new)","start":7,"end":21,"label":"A/B test 50% of users","kind":"work","hl":true}],
 "markers":[{"at":5,"label":"no crashes, skew OK"},{"at":21,"label":"decide"}]}
```

A/B testing essentials:

- Randomise by the right unit (usually user, not request, so one user gets a consistent experience).
- Decide the primary metric, guardrail metrics (latency, complaints, revenue) and the minimum detectable effect **before** starting.
- Compute the required sample size; run for full weekly cycles; do not stop early when the result looks good ("peeking" inflates false positives).
- Use a significance test (p-value / confidence interval) to judge whether the difference is real.
- Watch for novelty effects and network effects (users influencing each other).

## Worked example

> [!EXAMPLE] Picking the fraud threshold from costs
> A missed fraud costs ₹5,000; wrongly blocking a good transaction costs about ₹100 (support call, annoyed customer). Block when the expected cost of allowing exceeds that of blocking: \( p \times 5000 > (1 - p) \times 100 \), i.e.
>
> \( p > \frac{100}{100 + 5000} \approx 0.02 \).
>
> So block at a calibrated 2% fraud probability, not 50%. This only works if the model's probabilities are calibrated, which is why calibration is a production concern.

> [!MATH] How many users does an A/B test need?
> For a conversion rate near \( p \), significance level \( \alpha \) and power \( 1 - \beta \), detecting an absolute lift \( \delta \) needs roughly, per arm,
>
> $$
> n \approx \frac{2\,(z_{1-\alpha/2} + z_{1-\beta})^2\, p(1 - p)}{\delta^2}
> $$
>
> where \( z_q \) is the standard normal quantile. With \( p = 0.05 \), \( \alpha = 0.05 \) (\( z = 1.96 \)), 80% power (\( z = 0.84 \)) and \( \delta = 0.0025 \) (a 5% relative lift): \( n \approx 2 \times 7.84 \times 0.0475 / 6.25\times10^{-6} \approx 119{,}000 \) users per arm. Halving \( \delta \) quadruples \( n \).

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

> [!INTERVIEW] "Design a fraud detection system"
> Walk the template aloud and say the non-obvious parts: labels are delayed (chargebacks take weeks), blocked transactions are never labelled (feedback loop; keep a small random holdout that is allowed through or reviewed), real-time velocity features need a streaming pipeline, thresholds come from costs and review capacity, and drift is adversarial (fraudsters adapt), so retrain frequently and monitor recall on fresh labels.

## In code

> [!TRY] Detect covariate drift with PSI and KS
> Simulate covariate drift detection with a simple distribution comparison:
> ```python
> import numpy as np
> from scipy.stats import ks_2samp
>
> rng = np.random.default_rng(0)
> train_amounts = rng.lognormal(mean=3.0, sigma=0.8, size=20_000)    # training-time feature
> live_same = rng.lognormal(mean=3.0, sigma=0.8, size=5_000)         # production, no drift
> live_drift = rng.lognormal(mean=3.3, sigma=0.8, size=5_000)        # production, prices rose
>
> def psi(expected, actual, bins=10):
>     edges = np.quantile(expected, np.linspace(0, 1, bins + 1))      # bins from training data
>     edges[0], edges[-1] = -np.inf, np.inf
>     e = np.histogram(expected, edges)[0] / len(expected)
>     a = np.histogram(actual, edges)[0] / len(actual)
>     e, a = np.clip(e, 1e-6, None), np.clip(a, 1e-6, None)
>     return np.sum((a - e) * np.log(a / e))                          # population stability index
>
> for name, live in [("no drift", live_same), ("drift", live_drift)]:
>     print(f"{name:9s} PSI={psi(train_amounts, live):.3f}  KS p-value={ks_2samp(train_amounts, live).pvalue:.3g}")
> # Rule of thumb: PSI < 0.1 stable, 0.1-0.25 moderate shift, > 0.25 significant shift
> ```
> Then try 500,000 live rows with a tiny shift (mean 3.02): the KS p-value becomes "significant" while PSI stays tiny. With big data, prefer effect-size measures like PSI over p-values for alerting.

## Pitfalls

> [!PITFALL] Point-in-time leakage in training data
> Joining today's value of "number of chargebacks on this card" onto a transaction from three months ago leaks the future. Training features must be reconstructed *as of* each event's timestamp (point-in-time joins), exactly as serving would have seen them.

> [!PITFALL] Peeking at the A/B test
> Checking daily and stopping the first time \( p < 0.05 \) can push the real false-positive rate above 20%. Fix the sample size in advance, or use a sequential test designed for continuous monitoring.

> [!DEEP] What experts know about production ML
> **Hidden technical debt.** Sculley et al. (NeurIPS 2015) observed that the model is a small box in a large system of data collection, feature extraction, configuration, serving and monitoring, and named the debts: *entanglement* (CACE: changing anything changes everything), undeclared consumers of predictions, unstable data dependencies, and glue code. Google's "Rules of ML" (Zinkevich) adds the practical corollary: launch a simple model with a solid pipeline first; most early gains come from features and data, not model class.
>
> **Feedback loops and counterfactual evaluation.** When the model decides what gets labelled (blocked transactions, items shown), naive retraining reinforces its own blind spots. Remedies: keep a small randomised exploration slice, log the *propensity* (probability the logging policy took each action) and evaluate new policies offline with inverse propensity scoring, \( \hat{V} = \frac{1}{n}\sum_i \frac{\pi_{\text{new}}(a_i \mid x_i)}{\pi_{\text{log}}(a_i \mid x_i)} r_i \). Without logged propensities, offline evaluation of a recommender is biased toward the old policy.
>
> **Delayed labels.** Fraud labels mature over 30 to 90 days; conversions within days. Monitor *proxy* signals immediately (score distribution, rule hit rates, manual review outcomes) and true performance only on matured cohorts; train with a label-maturity cut-off so recent "negatives" that are actually undiscovered positives do not poison the data.
>
> **Log-and-wait features.** The most reliable cure for skew is to log the exact feature vector the server used at prediction time, join the label when it arrives, and train on those logs. Training and serving then use the same bytes by construction.
>
> **Better experiments.** CUPED (Deng et al., Microsoft, 2013) subtracts the part of the metric predicted by pre-experiment behaviour, often cutting variance (and required sample size) by 30 to 50%. Always check for *sample ratio mismatch* (a 50/50 split that came out 50.8/49.2 on millions of users signals a bug, not luck). For rankers, *interleaving* (mixing both rankers' results in one list and counting clicks) detects differences with 10 to 100 times fewer users than A/B tests. Sequential tests (e.g. always-valid p-values, mSPRT) make continuous monitoring legitimate.
>
> **Latency engineering.** Options in rough order of effort: precompute predictions in batch when inputs are known in advance; cache by key; use a smaller model (distillation from a large teacher); quantise; split retrieval (two-tower embeddings with approximate nearest-neighbour search) from ranking. Always budget p99, not p50.

> [!REMEMBER]
> - Frame first: task, label (and its delay), decision rule from costs, offline and online metrics, a non-ML baseline.
> - Consistency beats cleverness: one feature definition, point-in-time training data, log served features, save the whole pipeline.
> - Roll out via shadow → canary → A/B with a pre-registered metric and sample size; monitor skew, drift and the business KPI, and retrain.

### Interview angle

Typical prompts: "design a fraud detection system", "design a news feed ranker", "design a product recommender". Interviewers look for framing, sensible metrics, data and label thinking, a simple-first model, skew and drift awareness, and a rollout plan with A/B testing.

### Check yourself
- Why can offline and online metrics disagree? :: Offline metrics are proxies on historical, system-biased data; the business outcome depends on user behaviour and on which cases change.
- What is training/serving skew and one way to prevent it? :: Production features differ from training features; prevent with shared feature code or a feature store and saving the full pipeline.
- Distinguish data drift from concept drift. :: Data drift: \( P(x) \) changes; concept drift: \( P(y \mid x) \), the relationship itself, changes.
- What is shadow mode? :: Running a new model on live traffic and logging its predictions without acting on them.
- Why is peeking at an A/B test and stopping early a problem? :: Repeated checking inflates the false-positive rate; decide sample size in advance.

### Flashcards
- Problem framing :: Map the business goal to an ML task, label, decision rule, metrics and constraints.
- Offline vs online metrics :: Offline: computed on held-out historical data (AUC); online: live business outcomes (CTR, revenue).
- Training/serving skew :: Mismatch between features at training time and at serving time.
- Feature store :: One definition of each feature, served consistently for training and low-latency inference.
- Covariate drift :: Input distribution \( P(x) \) shifts after deployment.
- Concept drift :: The mapping \( P(y \mid x) \) changes, e.g. fraudsters adapting.
- A/B test essentials :: Randomise by user, pre-register the metric and sample size, guardrails, no early peeking.
- Feedback loop :: The model's own decisions shape its future training data.

# Classic ML interview questions: rapid fire
<!-- mins: 16 | tags: interview, review, rapid-fire -->

> [!TLDR]
> The highest-frequency classical ML interview questions, each with a crisp, defensible answer: fundamentals (overfitting, bias-variance, leakage), models (linear, trees, ensembles, SVMs, kNN, k-means, PCA), optimisation, evaluation, practical data handling, and interpretation/probability. Answer aloud first, then check; every answer should survive the follow-up "why?".

> [!DEF] Mini-batch stochastic gradient descent (SGD)
> A version of gradient descent that estimates the gradient at each step from a small random subset (mini-batch) of the training data instead of the whole dataset, making each step far cheaper at the cost of some noise; one full pass over the data is an epoch.
> *Example:* 1,000,000 rows in mini-batches of 256 gives about 3,900 updates per epoch.

> [!DEF] Backpropagation
> The algorithm that computes the gradient of the loss with respect to every parameter of a model built from chained operations (such as a neural network) by applying the chain rule backwards from the loss, reusing each intermediate result, in roughly the cost of one forward pass.

> [!DEF] Perplexity
> A language-model metric equal to the exponential of the average cross-entropy (in natural logs) per token; it can be read as the effective number of equally likely choices the model is hesitating between at each step, so lower is better.
> *Example:* an average loss of \( \ln 20 \approx 3.0 \) per token is a perplexity of 20.

## How to use this lesson

These are short, high-frequency questions with crisp answers. Say each answer aloud before reading it. If you cannot explain one, revisit its lesson. Interviewers usually follow up with "why?" or "give an example", so know the reasoning, not just the phrase.

```diagram
{"type":"mindmap","width":520,"center":"Rapid fire","branches":[
 {"label":"Fundamentals","items":["Overfitting","Bias-variance","Leakage"]},
 {"label":"Models","items":["Linear / logistic","Trees + ensembles","SVM, kNN, k-means"]},
 {"label":"Optimisation","items":["Gradient descent","Mini-batches","Backprop"]},
 {"label":"Evaluation","items":["Precision / recall","ROC-AUC","Time-series CV"],"hl":true},
 {"label":"Practical","items":["Missing values","Categoricals","Offline vs online"]},
 {"label":"Probability + XAI","items":["MLE view","Calibration","SHAP"]}]}
```

> [!KEY] The answer pattern that impresses
> Definition in one sentence, then the mechanism (why it works), then a trade-off or failure mode, then a concrete example. Four short sentences beat one long paragraph.

> [!PITFALL] Reciting without reasoning
> Memorised phrases ("random forest reduces variance") collapse at the first "why?". For each answer, be ready to derive or illustrate it: a two-line formula, a tiny example, or the failure case.

## Fundamentals

**Q: Supervised vs unsupervised learning?**
Supervised learns a mapping from inputs to given labels (regression, classification). Unsupervised finds structure in unlabelled data (clustering, dimensionality reduction).

**Q: What is overfitting and how do you detect it?**
The model fits noise in the training data; training error is low while validation error is much higher. Detect with a held-out set or cross-validation and learning curves.

**Q: Explain the bias-variance trade-off.**
Expected error = bias² + variance + noise, i.e. \( \mathbb{E}[(y - \hat{f}(x))^2] = \operatorname{Bias}[\hat{f}(x)]^2 + \operatorname{Var}[\hat{f}(x)] + \sigma^2 \). Simple models err systematically (bias); flexible models are sensitive to the sample (variance). Choose complexity to minimise the sum.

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
Generative models learn \( P(x \mid y) \) and \( P(y) \) (Naive Bayes); discriminative models learn \( P(y \mid x) \) directly (logistic regression, most neural nets).

**Q: What is cross-entropy and why is it the loss for LLMs?**
\( -\log p_\theta(y \mid x) \), the negative log of the probability the model assigns to the correct class or token: the negative log-likelihood of a categorical distribution. Perplexity is its exponential.

## Probability and interpretation

**Q: Why is MSE the "right" loss for linear regression?**
Minimising MSE is maximum likelihood when the noise is Gaussian with constant variance; cross-entropy is maximum likelihood for Bernoulli labels. Change the noise model (counts, heavy tails) and the loss should change too (Poisson, Huber).

**Q: What is a generalized linear model?**
A linear predictor \( \eta = w^\top x \) passed through a link function to the mean of an exponential-family distribution: identity/Gaussian (linear regression), logit/Bernoulli (logistic), log/Poisson (counts).

**Q: What does it mean for a classifier to be calibrated, and how do you fix it?**
Among rows scored 0.8, about 80% are positive. Check with a reliability diagram or Brier score; fix with Platt scaling or isotonic regression fitted on held-out data.

**Q: Permutation importance vs impurity importance?**
Permutation: score drop on held-out data when a column is shuffled (model-agnostic, honest). Impurity (MDI): training-data split gains, biased toward high-cardinality features.

**Q: What is SHAP?**
Shapley values from game theory: each feature's average marginal contribution over all coalitions; per row they sum exactly to prediction minus the average prediction. TreeSHAP computes them exactly for tree ensembles.

**Q: How do you detect anomalies without labels?**
Model "normal" and score deviation: robust z-scores or Mahalanobis distance, Isolation Forest, LOF, or reconstruction error; set the threshold from the alert budget and validate on the few labelled cases.

## Try it

> [!TRY] Shuffle-quiz yourself
> Quiz yourself with a script that shuffles the questions:
> ```python
> import random
>
> qa = {
>     "Bias-variance decomposition": "E[err] = bias^2 + variance + noise",
>     "L1 vs L2": "L1 sparsity (exact zeros); L2 smooth shrinkage (weight decay)",
>     "ROC-AUC meaning": "P(random positive scored above random negative)",
>     "Gradient boosting fits": "negative gradient (residuals) with small trees, sequentially",
>     "Random forest adds to bagging": "random feature subset at each split",
>     "k-means steps": "assign to nearest centroid, update centroid to mean",
>     "Precision": "TP / (TP + FP)",
>     "Recall": "TP / (TP + FN)",
>     "Leakage example": "scaler fitted before split; target-derived feature",
>     "Why scale features for GD": "rounder loss surface, no zig-zag",
>     "SHAP additivity": "base value + sum of SHAP values = prediction",
>     "Calibration fix": "Platt or isotonic on held-out data",
> }
> items = list(qa.items())
> random.shuffle(items)
> for q, a in items[:5]:
>     input(f"Q: {q}  (press Enter to reveal)")   # in Colab, an input box appears
>     print("A:", a, "\n")
> ```

> [!DEEP] Follow-ups that separate seniors from juniors
> - **"Does adding trees to a random forest overfit?"** No in the sense that test error does not rise with more trees (it converges); yes in the sense that deep, unpruned trees can overfit noisy data, controlled by `min_samples_leaf` and `max_features`.
> - **"Why can't you just use accuracy and a 0.5 threshold?"** The threshold should come from costs and base rates: with miss cost \( C_{FN} \) and false-alarm cost \( C_{FP} \), predict positive when \( p > C_{FP}/(C_{FP} + C_{FN}) \), which assumes calibrated \( p \).
> - **"Is ROC-AUC good for imbalanced data?"** It is insensitive to the base rate, so it can look excellent while precision at any useful threshold is poor; PR-AUC reflects the rare class.
> - **"Why does L1 give sparsity, geometrically?"** The L1 ball has corners on the axes; the loss contours usually first touch it at a corner, where some coordinates are exactly zero.
> - **"Why do neural nets not dominate tabular data?"** Tabular features are heterogeneous and irregular (Grinsztajn et al., NeurIPS 2022): trees handle uninformative features and sharp, non-smooth target functions better, while nets are biased toward smooth functions.
> - **"Your offline AUC rose but the A/B test is flat. Now what?"** Check the A/B setup (sample ratio mismatch, power), then skew between offline features and served features, then whether the improved slice matters to the business metric.

> [!REMEMBER]
> - Answer in four beats: definition, mechanism, trade-off, example.
> - The recurring themes are generalisation (bias-variance, leakage, validation) and matching the metric and loss to the real goal.
> - Every "it depends" must be followed by what it depends on.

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
- Generative vs discriminative :: \( P(x \mid y)P(y) \) vs \( P(y \mid x) \).
- Cross-entropy for LLMs :: Negative log-probability of the correct next token; perplexity = exp(loss).
