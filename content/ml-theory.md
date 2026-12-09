# Learning theory and optimization: the map
<!-- mins: 10 | tags: learning-theory, optimization, overview -->

> [!TLDR]
> Every trained model is wrong for exactly three reasons: the model family cannot express the truth (**approximation error**), a finite sample misled you (**estimation error**), or the optimizer stopped short (**optimization error**). Learning theory studies the second, optimization theory the third, and modern deep-learning theory studies why huge networks somehow keep all three small at once. This track gives you the vocabulary and proofs to read papers about any of them.

> [!DEF] Excess risk
> How much worse a trained model's expected error on new data is than the error of the best possible predictor. It splits exactly into approximation, estimation and optimization error.

> [!DEF] Approximation error
> The part of a model's error caused by the model family itself: the gap between the best predictor the family contains and the best predictor of all. Only a richer family reduces it.
> *Example:* no straight line can fit a sine wave, however much data you have.

> [!DEF] Estimation error
> The part of a model's error caused by learning from a finite, random training sample: the gap between the predictor chosen using the sample and the best predictor in the family. More data reduces it.

> [!DEF] Optimization error
> The part of a model's error caused by the training algorithm stopping before it reaches the minimizer of the training loss, for example after too few gradient steps.

## The problem

You already know how to train models. But ask "why does a network with 100x more parameters than data points not just memorise?" or "why does Adam need warmup?" or "why 20 tokens per parameter?" and the honest answer needs theory.

Papers answer those questions in a compact language: risks, hypothesis classes, "with probability at least \( 1-\delta \)", \( L \)-smooth, \( \mu \)-strongly convex, \( \tilde O(1/\sqrt{T}) \). This track teaches that language from scratch and then uses it on the questions people actually argue about.

## The intuition: three ways to miss the target

```diagram
{"type":"flow","title":"Where the error of a trained model comes from","gap":[180,92],"nodes":[
 {"id":"bayes","label":"Bayes optimum f*","sub":"best possible, irreducible noise","col":0,"row":0},
 {"id":"best","label":"Best in class h*","sub":"best function your model family has","col":1,"row":0},
 {"id":"erm","label":"ERM solution h_S","sub":"best on your n training points","col":2,"row":0},
 {"id":"out","label":"What you shipped","sub":"after T optimizer steps","col":2,"row":1,"hl":true}],
 "edges":[{"from":"bayes","to":"best","label":"approximation"},{"from":"best","to":"erm","label":"estimation"},{"from":"erm","to":"out","label":"optimization","hl":true}],
 "caption":"Excess risk = approximation + estimation + optimization error. Each part of this track attacks one arrow."}
```

> [!ANALOGY]
> You are throwing darts at a bullseye you cannot see. **Approximation**: your arm can only reach part of the board. **Estimation**: you aimed using a handful of noisy hints about where the bullseye is. **Optimization**: you stopped adjusting your aim before you were done.

## How it works: the decomposition

> [!DEF] Bayes optimal predictor
> The best possible predictor for a given data distribution and loss, chosen with full knowledge of the distribution. Its error (the Bayes risk) is the irreducible noise floor that no learner can beat.
> *Example:* for squared loss it predicts the true conditional average \( \mathbb{E}[y \mid x] \).

Write \( R(f) \) for the true (expected) error of a predictor \( f \) on new data. Let \( f^* \) be the best possible predictor of all, \( h^* \) the best one inside your model family \( \mathcal{H} \), \( h_S \) the one that minimises training error on sample \( S \), and \( \tilde h \) what your optimizer actually returned. Then, telescoping,

$$
R(\tilde h) - R(f^*) = \underbrace{R(h^*) - R(f^*)}_{\text{approximation}} + \underbrace{R(h_S) - R(h^*)}_{\text{estimation}} + \underbrace{R(\tilde h) - R(h_S)}_{\text{optimization}}
$$

The left side is the **excess risk**: how much worse you are than the best possible predictor. Bottou and Bousquet ("The Tradeoffs of Large Scale Learning", NeurIPS 2007) used this split to argue why SGD wins on big data.

| Lever | Approximation | Estimation | Optimization |
|---|---|---|---|
| Bigger model family | goes down | goes up (classically) | often harder |
| More data | no change | goes down | more compute per epoch |
| More optimizer steps | no change | no change | goes down |
| Regularization | goes up a little | goes down | usually easier |

> [!DEF] Capacity
> Informally, how rich a model family is: how many different patterns, including random ones, its members can fit. Learning theory makes it precise with measures such as the number of hypotheses, VC dimension or Rademacher complexity.

> [!KEY]
> Classical theory says the estimation term grows with **capacity** (how many patterns the family can fit), so you must balance it against approximation. Deep learning broke the naive version of this story; the second half of the track explains how.

## The map of this track

```diagram
{"type":"mindmap","width":540,"center":"ML theory","branches":[
 {"label":"Generalization","items":["Risk and ERM","PAC learning","VC dimension","Rademacher","No free lunch"],"hl":true},
 {"label":"Bias and capacity","items":["Bias-variance","Regularization as priors","MDL"]},
 {"label":"Convex optimization","items":["Convexity, Jensen","GD rates","KKT and duality"]},
 {"label":"Training dynamics","items":["SGD noise, batch size","Momentum, Adam","Newton, natural gradient"]},
 {"label":"Deep learning theory","items":["Double descent","Implicit bias","NTK vs features","Edge of stability"]},
 {"label":"Scaling","items":["Power laws","Kaplan vs Chinchilla","Compute-optimal"]}]}
```

## Reading a theorem: the anatomy

> [!DEF] Generalization bound
> A theorem guaranteeing that, with high probability over the random training sample, a model's true error is at most its training error plus a term that depends on the model family's capacity, the sample size and the confidence level.

Almost every generalization result in a paper has this shape:

$$
\Pr_{S \sim \mathcal{D}^m}\Big[\ \forall h \in \mathcal{H}:\ R(h) \le \hat R_S(h) + \underbrace{\varepsilon(\mathcal{H}, m, \delta)}_{\text{complexity term}}\ \Big] \ge 1 - \delta
$$

Read it slowly. \( S \sim \mathcal{D}^m \) means the training set is \( m \) independent draws from an unknown distribution \( \mathcal{D} \). The probability is over **which sample you happened to get**. \( \hat R_S(h) \) is training error. The statement holds **for every** \( h \) simultaneously, which is what lets you apply it to the \( h \) your algorithm picked. \( \delta \) is the chance the sample was unluckily unrepresentative.

| Symbol in papers | Meaning |
|---|---|
| \( O(\cdot), \Omega(\cdot), \Theta(\cdot) \) | upper bound, lower bound, both, up to constants |
| \( \tilde O(\cdot) \) | \( O \) ignoring log factors |
| \( a \lesssim b \) | \( a \le C b \) for a universal constant \( C \) |
| w.p. \( \ge 1-\delta \) | with probability at least \( 1-\delta \) over the sample |
| \( L \)-smooth | gradient is \( L \)-Lipschitz: curvature at most \( L \) |
| \( \mu \)-strongly convex | curvature at least \( \mu > 0 \) everywhere |
| \( \kappa = L/\mu \) | condition number: how stretched the bowl is |
| \( \sup, \inf \) | least upper bound, greatest lower bound (a max/min that may not be attained) |

## Worked example

Fit \( y = \sin(3x) + \text{noise} \) (noise variance 0.01) with cubic polynomials on 20 points, trained by 50 steps of gradient descent. The code below (seed 0) prints:

| Term | Value | Fix |
|---|---|---|
| Bayes risk (noise) | 0.0100 | none possible |
| Approximation (cubic vs sine) | 0.0030 | richer family |
| Estimation (20 points) | 0.0016 | more data, regularize |
| Optimization (50 GD steps) | 0.0725 | more steps, better optimizer |

Optimization dominates. The polynomial features \( 1, x, x^2, x^3 \) are nearly collinear on \( [-1, 1] \), so the loss bowl is badly stretched and gradient descent crawls along it. That is the condition number at work, a story told properly in the gradient descent lesson. Each knob changes **one** term; the code lets you see which.

> [!TRY] Measure the three errors yourself
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> f_true = lambda x: np.sin(3 * x)                  # the unknown target
> def sample(n):
>     x = rng.uniform(-1, 1, n)
>     return x, f_true(x) + 0.1 * rng.standard_normal(n)   # noise var 0.01 = Bayes risk
> def feats(x, d): return np.vander(x, d + 1, increasing=True)   # (n, d+1) polynomial features
> def risk(w, d, x, y): return np.mean((feats(x, d) @ w - y) ** 2)
>
> d = 3
> x_pop, y_pop = sample(200_000)                     # stand-in for the true distribution
> w_best = np.linalg.lstsq(feats(x_pop, d), y_pop, rcond=None)[0]   # h*: best cubic
> x_tr, y_tr = sample(20)
> Phi = feats(x_tr, d)                               # (20, 4)
> w_erm = np.linalg.lstsq(Phi, y_tr, rcond=None)[0]  # h_S: exact ERM
> w_gd = np.zeros(d + 1)
> for _ in range(50):                                # approximate ERM by gradient descent
>     w_gd -= 0.3 * 2 * Phi.T @ (Phi @ w_gd - y_tr) / len(y_tr)
>
> bayes = 0.01
> R_best, R_erm, R_gd = (risk(w, d, x_pop, y_pop) for w in (w_best, w_erm, w_gd))
> print(f"approximation {R_best - bayes:.4f}")
> print(f"estimation    {R_erm - R_best:.4f}")
> print(f"optimization  {R_gd - R_erm:.4f}")
> ```
> Change `d` to 7, then the sample size to 200, then the step count to 5000. Predict which line moves before each run. With `d = 7` and 500 to 5000 steps the optimization term usually goes **negative**: stopping early beat exact ERM, because exact ERM overfits the 20 points. That is a first glimpse of implicit regularization.

> [!PITFALL]
> "Low training loss means the theory says it generalizes." No. Training loss bounds nothing by itself; every bound needs a complexity term or a held-out sample. And most classical bounds are **vacuous** (greater than 1) for real deep networks; their value is in the shape of the dependence, not the number.

> [!DEEP] The large-scale tradeoff (Bottou and Bousquet, 2007)
> Treat the budget as fixed wall-clock time rather than fixed data. Then you choose the family \( \mathcal{H} \), the sample size \( n \), and the optimization tolerance \( \rho \) jointly, to minimise approximation + estimation + optimization subject to time \( \le T_{\max} \).
>
> **Small-scale regime** (data is the bottleneck): use all data and optimise to high precision; the usual statistics story.
>
> **Large-scale regime** (compute is the bottleneck): estimation error decays like roughly \( 1/n \) to \( 1/\sqrt{n} \), so it is wasteful to push optimization error far below it. An optimizer that is "bad" at precise minimisation but processes more examples per second wins. Their table shows SGD reaching a target excess risk \( \epsilon \) in time roughly \( 1/\epsilon \), independent of \( n \), while batch GD and even second-order methods pay for touching every example each step.
>
> This is the first principled argument for "do not optimise the training loss to death": optimization error only needs to match the statistical error. Scaling laws (later lesson) are the modern descendant of the same idea: choose model size, data and steps jointly for a fixed compute budget.

> [!REMEMBER]
> - Excess risk = approximation + estimation + optimization. Name which term a method attacks.
> - Generalization statements are probabilistic over the training sample and must hold uniformly over the class.
> - Optimization error only needs to be as small as the statistical error; beyond that, compute is wasted.

### Check yourself
- Name the three components of excess risk. :: Approximation (family too weak), estimation (finite sample), optimization (optimizer stopped short).
- Which component does collecting more data reduce? :: Estimation error; approximation and optimization are unchanged.
- In "w.p. \( \ge 1-\delta \)", what is random? :: The training sample \( S \) drawn from \( \mathcal{D}^m \).
- Why must a generalization bound hold for all \( h \in \mathcal{H} \) at once? :: The learner picks \( h \) after seeing the data, so a bound for one fixed \( h \) does not apply to the selected one.
- What does \( \kappa = L/\mu \) measure? :: The condition number: ratio of largest to smallest curvature, i.e. how elongated the loss bowl is.

### Flashcards
- Excess risk decomposition :: \( R(\tilde h) - R(f^*) \) = approximation \( (R(h^*) - R(f^*)) \) + estimation \( (R(h_S) - R(h^*)) \) + optimization \( (R(\tilde h) - R(h_S)) \).
- Bayes optimal predictor :: The best possible predictor given the true distribution; its risk is the irreducible noise floor.
- \( \tilde O(\cdot) \) :: Big-O that hides logarithmic factors.
- Bottou and Bousquet large-scale insight :: When compute is the bottleneck, optimise only to the level of statistical error; SGD wins.
- \( a \lesssim b \) :: \( a \le C b \) for some universal constant \( C \).

# What generalization means: risk, empirical risk and ERM
<!-- mins: 14 | tags: learning-theory, risk, erm, hoeffding, union-bound -->

> [!TLDR]
> You care about **risk**, the average loss on future data from an unknown distribution, but you can only measure **empirical risk** on your sample. Empirical risk minimisation (ERM) picks the hypothesis with the lowest training loss, and that very act of picking makes training loss an optimistic, biased estimate. Hoeffding plus a union bound gives the first honest fix: the gap shrinks like \( \sqrt{\log|\mathcal{H}| / m} \).

> [!DEF] Risk (expected risk)
> The average loss a predictor would incur on new examples drawn from the true, unknown data distribution. It is what you actually care about but cannot compute directly.

> [!DEF] Empirical risk
> The average loss of a predictor on the training sample. For a predictor fixed in advance it is an unbiased estimate of the risk.

> [!DEF] Empirical risk minimization (ERM)
> The learning rule that picks, from the allowed set of predictors, the one with the lowest average loss on the training data.

> [!DEF] Generalization gap
> The difference between a model's true risk and its training (empirical) risk. A large gap means the model looks better on training data than it really is.

## The problem

A model scores 99% on its training set. Is it good? You cannot tell. A lookup table that memorises every training example also scores 100% and knows nothing.

The question "will it work on new data?" needs a model of where data comes from. Learning theory's answer is the simplest one that still says something: every example, past and future, is an independent draw from the same fixed but unknown distribution.

## The intuition

```diagram
{"type":"plot","title":"The classical picture: training vs test error","x":[0,10],"y":[0,0.55],"xlabel":"model capacity","ylabel":"error","series":[
 {"label":"training error (empirical risk)","fn":"0.45*exp(-0.35*x)"},
 {"label":"test error (risk)","fn":"0.45*exp(-0.35*x)+0.06+0.0035*x^2"}],
 "marks":[{"x":4.5,"label":"sweet spot"},{"y":0.06,"label":"noise floor"}],
 "caption":"Training error always falls with capacity; the gap between the curves is the generalization gap, and it grows with capacity."}
```

> [!ANALOGY]
> A student who studies from 50 past exam questions. If the real exam reuses those questions, a perfect score proves nothing. If you pick the student who did best on those 50 questions out of 1,000 students who all guessed at random, the winner still looks brilliant. Choosing the best performer on the data you used to choose is **selection bias**, and ERM does exactly that.

## How it works

### The setup (used in every later lesson)

> [!DEF] Hypothesis class
> The set of candidate predictors a learning algorithm is allowed to choose from, fixed before seeing data; written \( \mathcal{H} \).
> *Example:* all linear classifiers in 10 dimensions, or all networks with one given architecture.

- Inputs \( x \in \mathcal{X} \), labels \( y \in \mathcal{Y} \), and an unknown distribution \( \mathcal{D} \) over pairs \( (x, y) \).
- A training sample \( S = ((x_1, y_1), \dots, (x_m, y_m)) \) of \( m \) i.i.d. (independent, identically distributed) draws from \( \mathcal{D} \).
- A **hypothesis class** \( \mathcal{H} \): the set of predictors you allow (all linear classifiers, all depth-3 trees, all networks of one architecture).
- A loss \( \ell(h(x), y) \ge 0 \), e.g. 0-1 loss \( \mathbf{1}[h(x) \ne y] \) or squared loss \( (h(x) - y)^2 \).

$$
R(h) = \mathbb{E}_{(x,y) \sim \mathcal{D}}\big[\ell(h(x), y)\big], \qquad \hat R_S(h) = \frac{1}{m} \sum_{i=1}^{m} \ell(h(x_i), y_i)
$$

\( R(h) \) is the **risk** (true or population error), \( \hat R_S(h) \) the **empirical risk** (training error). For a fixed \( h \), \( \hat R_S(h) \) is an unbiased estimate of \( R(h) \): its average over random samples equals \( R(h) \).

**ERM** returns \( h_S \in \arg\min_{h \in \mathcal{H}} \hat R_S(h) \). The **generalization gap** of what it returns is \( R(h_S) - \hat R_S(h_S) \).

### The best possible predictor

The **Bayes optimal** predictor minimises risk over all functions. For squared loss it is \( f^*(x) = \mathbb{E}[y \mid x] \). For 0-1 loss with labels \( \{0, 1\} \) it predicts 1 exactly when \( \eta(x) = \Pr(y = 1 \mid x) \ge 1/2 \). Its risk, the **Bayes risk**, is the noise floor no learner can beat.

### One hypothesis: Hoeffding

> [!DEF] Hoeffding's inequality
> A concentration inequality: the average of \( m \) independent random variables, each confined to an interval, is unlikely to stray far from its expected value, with the probability of a deviation larger than \( \varepsilon \) shrinking like \( e^{-2m\varepsilon^2} \) for values in \( [0,1] \).

If the loss lies in \( [0, 1] \) and \( h \) was fixed **before** seeing \( S \), Hoeffding's inequality says

$$
\Pr\big[\, |\hat R_S(h) - R(h)| > \varepsilon \,\big] \le 2 e^{-2 m \varepsilon^2}
$$

Each training loss is a bounded independent random variable, and averages of those concentrate exponentially fast. This is why a held-out test set works.

### Many hypotheses: the union bound

ERM's \( h_S \) depends on \( S \), so Hoeffding does not apply to it. Fix: demand that **every** \( h \) in a finite class is accurate at once. The chance that at least one is off by more than \( \varepsilon \) is at most the sum of the individual chances:

$$
\Pr\big[\, \exists h \in \mathcal{H}: |\hat R_S(h) - R(h)| > \varepsilon \,\big] \le 2 |\mathcal{H}| e^{-2 m \varepsilon^2}
$$

Set the right side to \( \delta \) and solve. With probability at least \( 1 - \delta \), for **all** \( h \in \mathcal{H} \):

$$
|R(h) - \hat R_S(h)| \le \sqrt{\frac{\ln(2|\mathcal{H}|/\delta)}{2m}}
$$

> [!DEF] Uniform convergence
> The property that, with high probability, the training error of every hypothesis in a class is close to its true error at the same time, not just for one hypothesis chosen in advance.

This property, all empirical risks close to their true risks simultaneously, is called **uniform convergence**.

> [!MATH] Why uniform convergence makes ERM work
> Let \( h^* \) be the best hypothesis in \( \mathcal{H} \) and \( \varepsilon \) the uniform deviation above. Then
> $$ R(h_S) \le \hat R_S(h_S) + \varepsilon \le \hat R_S(h^*) + \varepsilon \le R(h^*) + 2\varepsilon $$
> The first and last steps use uniform convergence; the middle step uses that \( h_S \) minimises empirical risk. So the **estimation error** is at most \( 2\sqrt{\ln(2|\mathcal{H}|/\delta)/(2m)} \).

> [!KEY]
> The price of choosing among \( |\mathcal{H}| \) hypotheses is only **logarithmic**: \( \ln|\mathcal{H}| \). A class described by \( b \) bits has \( |\mathcal{H}| \le 2^b \), so the gap scales like \( \sqrt{b/m} \): you need roughly as many examples as bits of model description.

## Worked example

Take \( |\mathcal{H}| = 1000 \) classifiers, \( m = 1000 \) examples, \( \delta = 0.05 \).

- \( \ln(2 \cdot 1000 / 0.05) = \ln 40000 \approx 10.60 \).
- \( \varepsilon = \sqrt{10.60 / 2000} = \sqrt{0.0053} \approx 0.073 \).

So every training error is within 7.3 points of its true error with 95% confidence, and ERM is within 14.6 points of the best in class. For \( \varepsilon = 0.02 \) you need \( m = 10.60 / (2 \cdot 0.0004) \approx 13{,}250 \) examples. Halving \( \varepsilon \) costs 4x data: the \( 1/\sqrt{m} \) rate.

> [!TRY] Selection bias in action
> 1,000 classifiers that guess at random (true accuracy exactly 50%). Pick the best on 100 training points.
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> m, H, trials = 100, 1000, 200
> best_train = []
> for _ in range(trials):
>     correct = rng.random((H, m)) < 0.5      # (H, m): did hypothesis j get example i right?
>     best_train.append(correct.mean(axis=1).max())   # ERM picks the max training accuracy
> best_train = np.array(best_train)
> eps = np.sqrt(np.log(2 * H / 0.05) / (2 * m))      # uniform-convergence bound, delta = 0.05
> print(f"true accuracy of every classifier: 0.500")
> print(f"ERM's training accuracy, average:  {best_train.mean():.3f}")
> print(f"union-bound allowance (eps):       {eps:.3f}")
> print(f"runs where gap exceeded eps:       {(best_train - 0.5 > eps).mean():.3f}")
> ```
> ERM's winner shows about 66% training accuracy while being a coin flip. The bound (0.23) is never exceeded and is loose by under 2x. Try `H = 10` and `H = 100000` and watch the optimism grow like \( \sqrt{\ln H} \).

> [!PITFALL] Reusing the test set
> A test set gives an honest estimate only for a model chosen **without** looking at it. Every time you tune on test results, you are doing ERM over your choices, and the test score becomes optimistic. Recht et al. ("Do ImageNet Classifiers Generalize to ImageNet?", 2019) rebuilt the ImageNet test set and found accuracies dropped by 11 to 14 points, mostly due to distribution shift, while the **ranking** of models was preserved.

> [!PITFALL] i.i.d. is an assumption, not a fact
> Time series, users who appear in both train and test, or a new country at deployment all break it. When it breaks, every bound in this track says nothing.

> [!DEEP] Proof sketch of Hoeffding, and why we minimise surrogates
> **Chernoff method.** For any \( t > 0 \), Markov's inequality on \( e^{t\sum Z_i} \) gives \( \Pr[\sum (Z_i - \mathbb{E}Z_i) \ge m\varepsilon] \le e^{-tm\varepsilon} \prod_i \mathbb{E}[e^{t(Z_i - \mathbb{E}Z_i)}] \). **Hoeffding's lemma** bounds each factor for \( Z_i \in [0, 1] \) by \( e^{t^2/8} \) (a bounded variable is at most as "spread" as a Gaussian with variance \( 1/4 \)). Optimising \( t = 4\varepsilon \) gives \( e^{-2m\varepsilon^2} \). Do the same for the lower tail and add: factor 2.
>
> **Bernstein is sharper near zero.** If the variance \( \sigma^2 \) of the loss is small (e.g. error rate near 0), Bernstein's inequality gives a deviation of order \( \sqrt{\sigma^2 \ln(1/\delta)/m} + \ln(1/\delta)/m \). This is why the realizable case (next lesson) gets \( 1/m \) instead of \( 1/\sqrt{m} \).
>
> **Why not minimise 0-1 loss directly?** ERM for 0-1 loss over halfspaces is NP-hard in the agnostic case, and the 0-1 loss has zero gradient almost everywhere. We minimise a convex **surrogate** (hinge, logistic, exponential). Bartlett, Jordan and McAuliffe (2006) showed when this is safe: a surrogate is **classification-calibrated** if minimising its risk also minimises 0-1 risk, and for margin losses \( \phi(yf(x)) \) convex \( \phi \) is calibrated iff it is differentiable at 0 with \( \phi'(0) < 0 \). Hinge and logistic both qualify.
>
> **Adaptive data analysis.** Dwork et al. ("The reusable holdout", Science 2015) show that answering adaptively chosen queries on a holdout set through a noise-adding mechanism keeps estimates valid for exponentially many queries, while naive reuse can overfit after roughly \( m \) adaptive queries. Kaggle leaderboards are the classic victim.

> [!REMEMBER]
> - Risk is expected loss on new data; empirical risk is training loss; ERM minimises the latter.
> - For a fixed model, Hoeffding gives \( |\hat R - R| \lesssim \sqrt{\ln(1/\delta)/m} \); for a chosen model you pay \( \ln|\mathcal{H}| \) extra.
> - Uniform convergence implies ERM is within \( 2\varepsilon \) of the best in class.

### Check yourself
- Why is training error a biased estimate of risk for the ERM hypothesis? :: Because the hypothesis was selected to have low error on that same sample (selection bias); unbiasedness holds only for a fixed hypothesis.
- What is the Bayes optimal predictor for squared loss? :: The conditional mean \( \mathbb{E}[y \mid x] \).
- State the finite-class uniform convergence bound. :: W.p. \( \ge 1-\delta \), for all \( h \in \mathcal{H} \): \( |R(h) - \hat R_S(h)| \le \sqrt{\ln(2|\mathcal{H}|/\delta)/(2m)} \).
- Prove ERM is within \( 2\varepsilon \) of the best in class. :: \( R(h_S) \le \hat R(h_S) + \varepsilon \le \hat R(h^*) + \varepsilon \le R(h^*) + 2\varepsilon \).
- How much more data to halve the gap? :: Four times as much, because the gap scales as \( 1/\sqrt{m} \).

### Flashcards
- Risk vs empirical risk :: \( R(h) = \mathbb{E}_{\mathcal{D}}[\ell] \) on the true distribution; \( \hat R_S(h) \) = average loss on the sample.
- Hoeffding's inequality (loss in [0,1]) :: \( \Pr[|\hat R_S(h) - R(h)| > \varepsilon] \le 2e^{-2m\varepsilon^2} \) for a fixed \( h \).
- Uniform convergence :: All empirical risks in the class are simultaneously close to their true risks, with high probability.
- Price of a finite class :: \( \ln|\mathcal{H}| \) inside the square root: \( \sqrt{\ln(2|\mathcal{H}|/\delta)/(2m)} \).
- Bayes optimal classifier (0-1 loss) :: Predict 1 iff \( \Pr(y=1 \mid x) \ge 1/2 \); its error is the irreducible Bayes risk.
- Classification-calibrated surrogate :: A loss whose risk minimiser also minimises 0-1 risk; convex margin loss is calibrated iff \( \phi'(0) < 0 \).
- Why test-set reuse is dangerous :: Tuning on the test set turns it into training data for your choices; scores become optimistic.

# PAC learning
<!-- mins: 14 | tags: learning-theory, pac, sample-complexity -->

> [!TLDR]
> **PAC** (Probably Approximately Correct, Valiant 1984) turns "learning works" into a contract: for any accuracy \( \varepsilon \) and confidence \( \delta \), there is a sample size \( m(\varepsilon, \delta) \) that guarantees error at most \( \varepsilon \) with probability at least \( 1 - \delta \), **whatever the distribution**. For a finite class, \( m \approx \ln(|\mathcal{H}|/\delta)/\varepsilon \) if some hypothesis is perfect, and \( \approx \ln(|\mathcal{H}|/\delta)/\varepsilon^2 \) if none is.

> [!DEF] Probably approximately correct learning (PAC learning)
> A formal definition of learnability: a model family is PAC learnable if some algorithm, given enough independent examples from any distribution, returns a predictor whose error is at most \( \varepsilon \) ("approximately correct") with probability at least \( 1-\delta \) ("probably").

> [!DEF] Sample complexity
> The number of training examples a learning algorithm needs to reach a target accuracy \( \varepsilon \) with confidence \( 1-\delta \), as a function of those two numbers and of the model family.

> [!DEF] Realizable setting
> The learning-theory assumption that some hypothesis in the class labels every example perfectly, so the best achievable error inside the class is zero.

> [!DEF] Agnostic learning
> Learning without assuming any hypothesis in the class is perfect: the goal is only to get within \( \varepsilon \) of the best hypothesis in the class, whatever the data distribution and noise.

## The problem

"More data helps" is not a theory. We want a quantitative answer to: **how many** examples are enough, for **which** model families, and is the answer independent of the unknown distribution? Without that, you cannot compare two learning problems or know whether a failure is a data problem or a model problem.

## The intuition

PAC is a game against an adversary who knows your algorithm.

```diagram
{"type":"sequence","title":"The PAC game","gap":170,"actors":["Adversary","Oracle","Learner"],"reveal":true,"messages":[
 {"from":"Learner","to":"Adversary","label":"announce algorithm A and m(ε, δ)","why":"You commit first. The guarantee must hold for every distribution, so the adversary may pick the worst one."},
 {"from":"Adversary","to":"Oracle","label":"choose distribution D","why":"In the realizable case D's labels also come from some target f in H; in the agnostic case D is arbitrary."},
 {"from":"Oracle","to":"Learner","label":"m i.i.d. examples","why":"The only access to D is through random samples."},
 {"from":"Learner","to":"Learner","label":"h = A(S)","hl":true,"why":"Any algorithm is allowed; ERM is the natural choice."},
 {"note":"Win if error(h) ≤ ε (realizable) or ≤ best-in-H + ε (agnostic), with probability ≥ 1 − δ over S","over":["Adversary","Learner"],"why":"Approximately correct (ε) and probably (1 − δ): hence the name."}]}
```

> [!ANALOGY]
> A quality inspector signs a guarantee: "batches I approve have at most 1% defects, and I am wrong about that at most 1 time in 20." The two numbers are \( \varepsilon \) and \( \delta \). The sample size is how many items the inspector must open, and it must work for any factory.

## How it works

> [!KEY] Definitions
> **Realizable PAC.** \( \mathcal{H} \) is PAC learnable if there are a function \( m_{\mathcal{H}}(\varepsilon, \delta) \) and an algorithm \( A \) such that for every \( \varepsilon, \delta \in (0,1) \), every distribution \( \mathcal{D} \) over \( \mathcal{X} \), and every target \( f \in \mathcal{H} \): given \( m \ge m_{\mathcal{H}}(\varepsilon, \delta) \) examples labelled by \( f \), with probability \( \ge 1 - \delta \), \( R(A(S)) \le \varepsilon \).
>
> **Agnostic PAC.** Drop the assumption that some \( f \in \mathcal{H} \) is perfect. Require \( R(A(S)) \le \min_{h \in \mathcal{H}} R(h) + \varepsilon \).

\( m_{\mathcal{H}}(\varepsilon, \delta) \), the smallest sample size that works, is the **sample complexity** of the class. Valiant's original definition also asks for an algorithm that runs in time polynomial in \( 1/\varepsilon, 1/\delta \) and the input size (**efficient** PAC).

### Finite class, realizable case: the \( 1/\varepsilon \) bound

Call \( h \) **bad** if \( R(h) > \varepsilon \). ERM fails only if it returns a bad \( h \) that nonetheless got every training example right.

1. A fixed bad \( h \) is right on one random example with probability \( < 1 - \varepsilon \).
2. Right on all \( m \) independent examples: \( < (1 - \varepsilon)^m \le e^{-\varepsilon m} \).
3. Union over at most \( |\mathcal{H}| \) bad hypotheses: failure probability \( \le |\mathcal{H}| e^{-\varepsilon m} \).

Set this \( \le \delta \):

$$
m \ge \frac{\ln |\mathcal{H}| + \ln(1/\delta)}{\varepsilon}
$$

### Finite class, agnostic case: the \( 1/\varepsilon^2 \) bound

From the last lesson, uniform convergence at accuracy \( \varepsilon/2 \) makes ERM \( \varepsilon \)-optimal, which needs

$$
m \ge \frac{2 \ln(2|\mathcal{H}|/\delta)}{\varepsilon^2}
$$

> [!WHY] Why realizable is so much cheaper
> To certify that an error rate is below 1% when it is actually 0, a few hundred clean examples suffice: one mistake would expose a bad hypothesis. To estimate an error near 30% to within 1 point, you fight the variance of a coin with \( p = 0.3 \), which needs on the order of \( 1/\varepsilon^2 \) samples. Low-variance targets concentrate faster.

```diagram
{"type":"plot","title":"Sample complexity for |H| = 1000, δ = 0.05","x":[0.01,0.2],"y":[1,6],"xlabel":"target error ε","ylabel":"log10 of examples needed","series":[
 {"label":"realizable: (ln|H| + ln(1/δ)) / ε","fn":"log10(9.9/x)"},
 {"label":"agnostic: 2 ln(2|H|/δ) / ε²","fn":"log10(21.2/(x*x))"}],
 "marks":[{"at":[0.01,3],"label":"~990"},{"at":[0.05,3.93],"label":"~8,500"}],
 "caption":"At ε = 1% the agnostic bound asks for about 200x more data than the realizable one."}
```

## Worked example

**Thresholds on a grid.** \( \mathcal{X} = \{0, 0.001, \dots, 0.999\} \), \( \mathcal{H} = \{ x \mapsto \mathbf{1}[x \ge t] \} \) for the 1000 grid values of \( t \). Realizable, \( \varepsilon = 0.01 \), \( \delta = 0.05 \):

$$
m \ge \frac{\ln 1000 + \ln 20}{0.01} = \frac{6.91 + 3.00}{0.01} \approx 991
$$

**Continuous thresholds.** Now let \( t \in [0, 1] \): \( |\mathcal{H}| = \infty \) and the bound is useless. Yet the class is clearly easy. Learner: output the smallest positive example as the threshold. It errs only on \( [t^*, \hat t) \), and that interval has mass \( > \varepsilon \) only if none of the \( m \) points landed in the first \( \varepsilon \) of mass above \( t^* \): probability \( (1 - \varepsilon)^m \le e^{-\varepsilon m} \). So \( m \ge \ln(1/\delta)/\varepsilon \approx 300 \) suffices. Counting hypotheses was the wrong measure of size; the next lesson fixes it with VC dimension.

> [!TRY] Check the threshold bound by simulation
> ```python
> import numpy as np
> rng = np.random.default_rng(1)
> t_star, eps, trials = 0.3, 0.02, 20000
> for m in (50, 100, 200, 400):
>     x = rng.uniform(0, 1, (trials, m))                # (trials, m) samples, uniform D
>     pos = np.where(x >= t_star, x, np.inf)            # positive examples only
>     t_hat = np.minimum(pos.min(axis=1), 1.0)          # tightest consistent threshold
>     err = t_hat - t_star                              # mass of [t*, t_hat) under uniform D
>     print(f"m={m:4d}  P(err > eps) = {(err > eps).mean():.4f}   "
>           f"exact (1-eps)^m = {(1 - eps) ** m:.4f}   bound e^(-eps m) = {np.exp(-eps * m):.4f}")
> ```
> The empirical failure rate matches \( (1-\varepsilon)^m \) and sits under \( e^{-\varepsilon m} \). Solve \( e^{-0.02 m} = 0.05 \) by hand (\( m \approx 150 \)) and check it against the printout.

> [!PITFALL]
> "PAC bounds are worst case, so they are useless in practice." They are worst case over distributions, which makes them loose for any **specific** benign distribution. Their lasting value is structural: they tell you which quantities (\( \ln|\mathcal{H}| \), VC dimension, \( 1/\varepsilon \) vs \( 1/\varepsilon^2 \)) control learning, and lower bounds tell you when no algorithm can do better.

> [!DEEP] Computation, Occam, and boosting
> **Occam's razor bound** (Blumer et al., 1987). If your learner outputs a hypothesis describable in \( b \) bits consistent with the data, then \( |\mathcal{H}| \le 2^b \) and the error is at most \( (b \ln 2 + \ln(1/\delta))/m \). Shorter consistent explanations generalize better: a theorem, not a slogan. This is the seed of the MDL view later in the track.
>
> **Proper vs improper learning.** A **proper** learner must output a member of \( \mathcal{H} \). Pitt and Valiant (1988) showed that learning 3-term DNF properly is NP-hard (unless RP = NP), yet the same concepts are efficiently learnable **improperly** by outputting a 3-CNF, a larger class. Moral: sometimes enlarging the hypothesis space makes the computation easy. Overparameterized networks are an extreme modern version of this trade.
>
> **Computational hardness is real.** Agnostic learning of halfspaces with proper ERM is NP-hard; under cryptographic assumptions some classes with small VC dimension are not efficiently learnable at all (Kearns and Valiant, 1994). Statistical learnability (enough data exists) and computational learnability (you can find the hypothesis in reasonable time) are different questions.
>
> **Weak = strong learning.** A weak learner does only slightly better than chance (\( \varepsilon = 1/2 - \gamma \)). Schapire (1990) proved any weak learner can be **boosted** into a strong PAC learner; AdaBoost (Freund and Schapire, 1997) made this practical. Its training error falls like \( e^{-2\gamma^2 T} \) after \( T \) rounds.

> [!REMEMBER]
> - PAC = for every distribution, with probability \( \ge 1-\delta \), error \( \le \varepsilon \) (or best-in-class \( + \varepsilon \)) once \( m \ge m_{\mathcal{H}}(\varepsilon, \delta) \).
> - Finite classes: realizable \( m \approx \ln(|\mathcal{H}|/\delta)/\varepsilon \); agnostic \( m \approx \ln(|\mathcal{H}|/\delta)/\varepsilon^2 \).
> - \( |\mathcal{H}| \) is the wrong size measure for infinite classes; VC dimension is the right one.

### Check yourself
- What do \( \varepsilon \) and \( \delta \) stand for in PAC? :: \( \varepsilon \) is the allowed error (approximately correct); \( \delta \) is the allowed probability that the sample is unrepresentative (probably).
- Derive the realizable finite-class sample complexity. :: A bad \( h \) survives \( m \) examples w.p. \( \le (1-\varepsilon)^m \le e^{-\varepsilon m} \); union over \( |\mathcal{H}| \): \( |\mathcal{H}|e^{-\varepsilon m} \le \delta \Rightarrow m \ge \ln(|\mathcal{H}|/\delta)/\varepsilon \).
- Why is the agnostic rate \( 1/\varepsilon^2 \) instead of \( 1/\varepsilon \)? :: Estimating an error rate away from 0 means fighting Bernoulli variance, which needs \( \sim 1/\varepsilon^2 \) samples; near 0 the variance is tiny.
- How does PAC handle continuous thresholds, where \( |\mathcal{H}| = \infty \)? :: The finite bound fails; a direct argument gives \( \ln(1/\delta)/\varepsilon \), motivating VC dimension as the right complexity measure.
- What is the difference between proper and improper learning? :: Proper learners must output a hypothesis in \( \mathcal{H} \); improper ones may output from a larger class, which can make learning computationally easier.

### Flashcards
- PAC (realizable) :: For all \( \mathcal{D} \) and targets in \( \mathcal{H} \), with prob. \( \ge 1-\delta \), \( R(A(S)) \le \varepsilon \) once \( m \ge m_{\mathcal{H}}(\varepsilon,\delta) \).
- Agnostic PAC :: \( R(A(S)) \le \min_{h \in \mathcal{H}} R(h) + \varepsilon \) with prob. \( \ge 1-\delta \); no perfect hypothesis assumed.
- Finite class, realizable sample complexity :: \( m \ge (\ln|\mathcal{H}| + \ln(1/\delta))/\varepsilon \).
- Finite class, agnostic sample complexity :: \( m \ge 2\ln(2|\mathcal{H}|/\delta)/\varepsilon^2 \).
- Occam bound :: A consistent \( b \)-bit hypothesis has error \( \le (b\ln 2 + \ln(1/\delta))/m \).
- Boosting theorem :: Weak learnability (slightly better than chance) implies strong PAC learnability (Schapire 1990).

# VC dimension and shattering
<!-- mins: 16 | tags: learning-theory, vc-dimension, shattering, sauer-shelah -->

> [!TLDR]
> The **VC dimension** of a class is the size of the largest point set it can label in **every** possible way (shatter). It replaces \( \ln|\mathcal{H}| \) for infinite classes: lines in the plane have VC dimension 3, so they generalize like a class with a handful of members, not infinitely many. The fundamental theorem of learning says a class is PAC learnable **if and only if** its VC dimension is finite, with sample complexity \( \Theta((d + \ln(1/\delta))/\varepsilon^2) \).

> [!DEF] Shattering
> A class of classifiers shatters a set of points if, for every one of the \( 2^m \) ways to label those \( m \) points with two classes, some classifier in the class produces exactly that labeling.

> [!DEF] VC dimension (Vapnik-Chervonenkis dimension)
> A capacity measure for a class of binary classifiers: the size of the largest set of points the class can shatter. It is infinite if arbitrarily large sets can be shattered.
> *Example:* straight lines in the plane have VC dimension 3.

> [!DEF] Growth function
> For a class of binary classifiers, the largest number of distinct labelings it can produce on any set of \( m \) points, written \( \Pi_{\mathcal{H}}(m) \). It equals \( 2^m \) while the class still shatters \( m \) points.

> [!DEF] Sauer-Shelah lemma
> A counting result: a class with VC dimension \( d \) can produce at most \( \sum_{i \le d} \binom{m}{i} \le (em/d)^d \) labelings of \( m \) points, so once \( m > d \) its growth is polynomial rather than exponential in \( m \).

## The problem

Continuous thresholds were learnable with about \( \ln(1/\delta)/\varepsilon \) examples even though there are infinitely many of them. Counting hypotheses is the wrong ruler. What matters is not how many functions you have, but how many **different behaviours** they can show on a finite sample.

On \( m \) points, any class of binary classifiers produces at most \( 2^m \) distinct labelings. If a class can only produce a polynomial number of them, it behaves like a finite class of polynomial size, and \( \ln(\text{poly}(m)) \) is small.

## The intuition

**Shattering**: a class shatters a set of points if, for every one of the \( 2^m \) ways to colour them, some hypothesis produces exactly that colouring. Step through how lines in the plane handle 3 points, then fail on 4.

```diagram
{"type":"plot","title":"Lines shatter 3 points","x":[0,5],"y":[0,5],"xlabel":"x1","ylabel":"x2",
 "series":[{"label":"+ class","points":[[1,1],[4,1],[2.5,3.5]],"kind":"scatter"},{"label":"− class","points":[[-9,-9]],"kind":"scatter"},{"label":"separator","fn":"0.3","style":"dashed"}],
 "steps":[
  {"series":[{"label":"+ class","points":[[1,1],[4,1],[2.5,3.5]],"kind":"scatter"},{"label":"− class","points":[[-9,-9]],"kind":"scatter"},{"label":"separator","fn":"0.3","style":"dashed"}],"note":"All three positive: put the line below everything. (All negative: flip the sides.)"},
  {"series":[{"label":"+ class","points":[[1,1]],"kind":"scatter"},{"label":"− class","points":[[4,1],[2.5,3.5]],"kind":"scatter"},{"label":"separator","fn":"3-x","style":"dashed"}],"note":"Isolate the bottom-left point with the line x1 + x2 = 3."},
  {"series":[{"label":"+ class","points":[[4,1]],"kind":"scatter"},{"label":"− class","points":[[1,1],[2.5,3.5]],"kind":"scatter"},{"label":"separator","fn":"x-2","style":"dashed"}],"note":"Isolate the bottom-right point with x2 = x1 − 2."},
  {"series":[{"label":"+ class","points":[[2.5,3.5]],"kind":"scatter"},{"label":"− class","points":[[1,1],[4,1]],"kind":"scatter"},{"label":"separator","fn":"2.2","style":"dashed"}],"note":"Isolate the top point with a horizontal line. The other 4 labelings are complements of these 4, so all 8 are achieved: shattered."},
  {"series":[{"label":"+ class","points":[[1,1],[4,4]],"kind":"scatter"},{"label":"− class","points":[[1,4],[4,1]],"kind":"scatter"}],"note":"4 points, XOR labeling: no line separates the diagonals. Every 4-point set has some labeling lines cannot make, so VC dimension = 3."}],
 "caption":"VC dimension of lines (halfspaces) in the plane is 3: some 3-point set is shattered, no 4-point set is."}
```

> [!ANALOGY]
> A class is a set of stencils. Shattering \( m \) points means that for any pattern of colours on those dots, you own a stencil that paints exactly that pattern. The VC dimension is the largest number of dots for which your stencil collection is "complete". Beyond it, your stencils can only paint a vanishing fraction of all patterns, and that limitation is exactly what forces generalization.

## How it works

> [!KEY] Definitions
> - **Restriction**: \( \mathcal{H}_C \) = the set of labelings \( (h(c_1), \dots, h(c_m)) \) that \( \mathcal{H} \) produces on points \( C \).
> - **Shatters**: \( \mathcal{H} \) shatters \( C \) if \( |\mathcal{H}_C| = 2^{|C|} \).
> - **VC dimension** \( d = \mathrm{VCdim}(\mathcal{H}) \): the size of the largest set \( \mathcal{H} \) shatters (\( \infty \) if arbitrarily large sets are shattered).
> - **Growth function** \( \Pi_{\mathcal{H}}(m) = \max_{|C| = m} |\mathcal{H}_C| \): the most labelings on any \( m \) points.

To prove \( \mathrm{VCdim} = d \) you need two halves: **exhibit one** set of size \( d \) that is shattered, and show **no** set of size \( d+1 \) is. People often forget the second half or think the first must hold for all sets.

| Class | VC dimension | Why |
|---|---|---|
| Thresholds \( \mathbf{1}[x \ge t] \) on \( \mathbb{R} \) | 1 | Two points: cannot label left 1, right 0 |
| Intervals \( \mathbf{1}[a \le x \le b] \) | 2 | Three points: cannot make 1, 0, 1 |
| Halfspaces in \( \mathbb{R}^n \) (with bias) | \( n + 1 \) | Radon's theorem rules out \( n+2 \) |
| Axis-aligned rectangles in \( \mathbb{R}^2 \) | 4 | A diamond of 4 points works; for 5, the inner point breaks it |
| Finite class | \( \le \log_2 |\mathcal{H}| \) | Shattering \( d \) points needs \( 2^d \) hypotheses |
| \( \mathbf{1}[\sin(\omega x) > 0] \) | \( \infty \) | One parameter, infinite VC: parameters are not capacity |
| ReLU nets, \( W \) weights, \( L \) layers | \( \Theta(W L \log W) \) | Bartlett, Harvey, Liaw, Mehrabian (2019) |

### Sauer–Shelah: from exponential to polynomial

If \( \mathrm{VCdim}(\mathcal{H}) = d \), then for all \( m \):

$$
\Pi_{\mathcal{H}}(m) \le \sum_{i=0}^{d} \binom{m}{i} \le \left(\frac{e m}{d}\right)^{d} \quad (m \ge d)
$$

Up to \( m = d \) the growth is \( 2^m \); after that it is only polynomial, of degree \( d \). That polynomial is what plays the role of \( |\mathcal{H}| \), so \( \ln|\mathcal{H}| \) becomes \( d \ln(em/d) \).

```diagram
{"type":"plot","title":"Growth function, VC dimension 3","x":[1,12],"y":[0,12],"xlabel":"number of points m","ylabel":"log2 of #labelings","series":[
 {"label":"all labelings: 2^m","fn":"x","style":"dashed"},
 {"label":"Sauer bound, d = 3","fn":"log2(1+x+x*(x-1)/2+x*(x-1)*(x-2)/6)"},
 {"label":"lines in the plane (exact, Cover 1965)","points":[[1,1],[2,2],[3,3],[4,3.81],[5,4.46],[6,5],[7,5.46],[8,5.86],[9,6.21],[10,6.52],[11,6.81],[12,7.07]],"kind":"line"}],
 "marks":[{"x":3,"label":"m = d"}],
 "caption":"Past m = d the number of achievable labelings grows polynomially, not exponentially. That gap is why finite VC dimension implies learning."}
```

### The bounds

> [!MATH] VC generalization bound (Mohri, Rostamizadeh and Talwalkar, Foundations of ML, Cor. 3.19)
> For binary classification with 0-1 loss and \( \mathrm{VCdim}(\mathcal{H}) = d \), with probability \( \ge 1 - \delta \), for all \( h \in \mathcal{H} \):
> $$ R(h) \le \hat R_S(h) + \sqrt{\frac{2 d \ln(e m / d)}{m}} + \sqrt{\frac{\ln(1/\delta)}{2m}} $$

> [!DEF] Fundamental theorem of statistical learning
> The result that, for binary classification with 0-1 loss, a hypothesis class is PAC learnable exactly when its VC dimension is finite, and then ERM learns it with sample complexity governed by that VC dimension.

**Fundamental theorem of statistical learning** (Shalev-Shwartz and Ben-David, Thm 6.8). For binary classification with 0-1 loss, these are equivalent: \( \mathcal{H} \) has uniform convergence; ERM is a successful agnostic PAC learner; \( \mathcal{H} \) is PAC learnable; \( \mathrm{VCdim}(\mathcal{H}) < \infty \). Quantitatively, for universal constants \( C_1, C_2 \):

$$
C_1 \frac{d + \ln(1/\delta)}{\varepsilon^2} \le m^{\text{agnostic}}_{\mathcal{H}}(\varepsilon, \delta) \le C_2 \frac{d + \ln(1/\delta)}{\varepsilon^2}
$$

and in the realizable case \( m \) is between \( C_1 (d + \ln(1/\delta))/\varepsilon \) and \( C_2 (d \ln(1/\varepsilon) + \ln(1/\delta))/\varepsilon \).

## Worked example

Linear classifier on 10 features: \( d = 11 \). Take \( m = 10{,}000 \), \( \delta = 0.05 \).

- \( em/d = 2.718 \cdot 10000 / 11 \approx 2471 \), \( \ln 2471 \approx 7.81 \).
- First term: \( \sqrt{2 \cdot 11 \cdot 7.81 / 10000} = \sqrt{0.0172} \approx 0.131 \).
- Second term: \( \sqrt{\ln 20 / 20000} = \sqrt{0.000150} \approx 0.012 \).

Training error 5% gives a guaranteed test error \( \le 5 + 13.1 + 1.2 \approx 19.3\% \). Loose, but finite and distribution-free. With 1,000 features (\( d = 1001 \)) at the same \( m \), the first term is \( \sqrt{2 \cdot 1001 \cdot \ln(27.2)/10000} \approx 0.81 \): nearly vacuous.

> [!TRY] Count the labelings lines can make
> An exact count, no optimizer needed: any separable labeling's line can be slid until it touches two points, so it is enough to try lines through every pair.
> ```python
> import numpy as np, itertools
> from math import comb
>
> def realizable_labelings(X):
>     """All +-1 labelings of points X (m, 2) that some line can produce."""
>     m = len(X)
>     found = {tuple([1] * m), tuple([-1] * m)}
>     for i, j in itertools.combinations(range(m), 2):
>         d = X[j] - X[i]
>         side = np.sign(d[0] * (X[:, 1] - X[i, 1]) - d[1] * (X[:, 0] - X[i, 0]))  # (m,) side of line ij
>         for c in (1, -1):                                    # either half-plane is "+"
>             for yi, yj in itertools.product((1, -1), repeat=2):
>                 lab = (c * side).astype(int)
>                 lab[i], lab[j] = yi, yj                      # wiggle the line to place i, j freely
>                 found.add(tuple(lab))
>     return found
>
> rng = np.random.default_rng(0)
> print(" m   2^m  lines  Sauer(d=3)  Cover")
> for m in range(1, 11):
>     X = rng.uniform(-1, 1, (m, 2))                           # random points: general position
>     sauer = sum(comb(m, i) for i in range(4))
>     cover = 2 * sum(comb(m - 1, k) for k in range(3))        # exact count for halfspaces in R^2
>     print(f"{m:2d} {2**m:5d} {len(realizable_labelings(X)):6d} {sauer:11d} {cover:6d}")
> ```
> Lines realise all \( 2^m \) labelings up to \( m = 3 \), then fall behind fast: 92 of 1024 at \( m = 10 \). The count matches Cover's formula exactly and stays under the Sauer bound.

> [!PITFALL] VC dimension is not the parameter count
> \( \mathbf{1}[\sin(\omega x) > 0] \) has one parameter and infinite VC dimension. Conversely, a class with many parameters can have small VC dimension if they are redundant. For linear models and many networks, VC roughly tracks parameters, which is why "parameters vs data" is a reasonable first heuristic and also why it fails for modern networks.

> [!PITFALL] VC bounds cannot explain deep learning
> A ResNet with \( 10^7 \) weights has VC dimension in the tens of millions or more, larger than ImageNet. The VC bound is vacuous, yet the network generalizes. VC theory is **not wrong**: it is a worst case over distributions and over all hypotheses in the class, while SGD on real data finds very special hypotheses. Later lessons chase what makes them special.

> [!DEEP] Proof sketches: Sauer–Shelah and symmetrization
> **Sauer–Shelah by induction** (Shalev-Shwartz and Ben-David, Lemma 6.10, in the stronger form "\( |\mathcal{H}_C| \le \) number of subsets of \( C \) shattered by \( \mathcal{H} \)"). Remove one point \( c_1 \). Labelings on \( C \) split into those on \( C' = C \setminus \{c_1\} \) (counted once) plus those patterns on \( C' \) that appear with **both** values at \( c_1 \). The first family shatters only subsets of \( C' \); the second shatters \( T \subseteq C' \) only if the full class shatters \( T \cup \{c_1\} \). Summing, every labeling is charged to a distinct shattered subset, and a class of VC dimension \( d \) shatters at most \( \sum_{i \le d} \binom{m}{i} \) subsets.
>
> **Symmetrization (the ghost sample).** We want \( \Pr[\sup_h |R(h) - \hat R_S(h)| > \varepsilon] \). \( R(h) \) depends on infinitely many points, so replace it by the error on an independent **ghost sample** \( S' \) of size \( m \): for \( m \varepsilon^2 \ge 2 \), the probability above is at most \( 2\Pr[\sup_h |\hat R_{S'}(h) - \hat R_S(h)| > \varepsilon/2] \). Now only the \( 2m \) points of \( S \cup S' \) matter, on which \( \mathcal{H} \) has at most \( \Pi_{\mathcal{H}}(2m) \) behaviours. Randomly swapping points between \( S \) and \( S' \) and applying Hoeffding plus a union bound over those behaviours gives \( 4 \Pi_{\mathcal{H}}(2m) e^{-m\varepsilon^2/8} \). That is the Vapnik–Chervonenkis (1971) theorem: \( \ln|\mathcal{H}| \) becomes \( \ln \Pi_{\mathcal{H}}(2m) \le d \ln(2em/d) \).
>
> **Lower bound idea.** Put the distribution uniformly on a shattered set of size \( d \). With fewer than about \( d/\varepsilon \) samples, many points are never seen, and since the class can label unseen points either way, any learner is wrong on a constant fraction of them for some target. This is the no-free-lunch argument in miniature (lesson after next).
>
> **Beyond binary.** Real-valued classes use the **pseudo-dimension** or **fat-shattering dimension** (shattering with a margin \( \gamma \)); multiclass uses the **Natarajan** or **DS dimension**. Brukhim, Carmon, Dinur, Moran and Yehudayoff (FOCS 2022) showed the DS dimension, not Natarajan, characterises multiclass learnability with infinitely many labels.

> [!REMEMBER]
> - Shatter = realise all \( 2^m \) labelings; VC dimension = largest shattered set (exhibit one, rule out all larger).
> - Sauer–Shelah: growth is \( \le (em/d)^d \), polynomial past \( d \), so \( \ln|\mathcal{H}| \to d \ln(em/d) \).
> - Finite VC \( \Leftrightarrow \) PAC learnable; agnostic sample complexity \( \Theta((d + \ln(1/\delta))/\varepsilon^2) \).

### Check yourself
- What two things must you show to prove \( \mathrm{VCdim}(\mathcal{H}) = d \)? :: Some set of size \( d \) is shattered, and no set of size \( d+1 \) is shattered.
- Why can intervals on the line not shatter 3 points? :: The labeling (1, 0, 1) would need an interval containing the outer points but not the middle one.
- What is the VC dimension of halfspaces with bias in \( \mathbb{R}^n \)? :: \( n + 1 \).
- What does Sauer–Shelah buy you in the generalization bound? :: It replaces \( \ln|\mathcal{H}| \) by \( \ln \Pi(2m) \le d\ln(2em/d) \), finite for infinite classes.
- Why do VC bounds fail to explain why large networks generalize? :: VC dimension of big networks exceeds the sample size, so the worst-case bound is vacuous; SGD finds special hypotheses the bound ignores.

### Flashcards
- Shattering :: \( \mathcal{H} \) shatters \( C \) if it realises all \( 2^{|C|} \) labelings of \( C \).
- VC dimension :: Size of the largest set shattered by \( \mathcal{H} \).
- Sauer–Shelah lemma :: \( \Pi_{\mathcal{H}}(m) \le \sum_{i \le d}\binom{m}{i} \le (em/d)^d \).
- VC of halfspaces in \( \mathbb{R}^n \) :: \( n+1 \) (with bias).
- Fundamental theorem of learning :: PAC learnable \( \Leftrightarrow \) uniform convergence \( \Leftrightarrow \) ERM works \( \Leftrightarrow \) finite VC dimension (binary, 0-1 loss).
- VC generalization gap :: \( \lesssim \sqrt{(d\ln(m/d) + \ln(1/\delta))/m} \).
- One-parameter class with infinite VC :: \( \mathbf{1}[\sin(\omega x) > 0] \).
- Symmetrization :: Replace true risk by error on a ghost sample, so only \( 2m \) points and \( \Pi(2m) \) behaviours matter.

# Rademacher complexity and uniform convergence
<!-- mins: 15 | tags: learning-theory, rademacher, margin-bounds, uniform-convergence -->

> [!TLDR]
> **Rademacher complexity** asks: on **your** inputs, how well can the class correlate with pure random \( \pm 1 \) noise? A class that can fit noise can fit anything, so it gets no generalization guarantee; a class that cannot fit noise must be learning signal. It gives data-dependent, often dimension-free bounds: for linear predictors with \( \|w\| \le B \) and \( \|x\| \le X \), the complexity is at most \( BX/\sqrt{m} \), however many features there are.

> [!DEF] Rademacher complexity
> A data-dependent capacity measure for a class of functions: the expected best correlation that any function in the class can achieve with a sequence of random \( \pm 1 \) signs (fair coin flips) attached to the sample points. High values mean the class can fit pure noise.

> [!DEF] Margin
> For a classifier that outputs a real-valued score \( f(x) \) and predicts its sign, the quantity \( y f(x) \) for a labelled example: positive when the prediction is right, and larger the more confidently right it is. For linear models it is proportional to the distance from the decision boundary.

> [!DEF] Lipschitz function
> A function whose output cannot change faster than a fixed rate: \( |\phi(a) - \phi(b)| \le \rho\,|a - b| \) for all inputs, where \( \rho \) is the Lipschitz constant.
> *Example:* \( |x| \) is 1-Lipschitz; \( x^2 \) on the whole real line is not Lipschitz.

## The problem

VC dimension is a worst case over all distributions and ignores scale: it treats a linear classifier with a huge margin the same as one that barely separates the data. It also only handles binary outputs.

SVMs in infinite-dimensional kernel spaces generalize well, which VC theory cannot explain (the VC dimension is infinite). We need a complexity measure that looks at the actual data and at norms and margins.

## The intuition

Flip a fair coin for each training input to get random labels \( \sigma_i \in \{-1, +1\} \). Ask the class for the function that agrees with the coins as much as possible. Average that best agreement over many coin sequences.

```diagram
{"type":"matrix","title":"Fitting noise: one draw of random signs, m = 6","rows":["σ (coins)","h1","h2","h3"],"cols":["x1","x2","x3","x4","x5","x6","corr"],
 "values":[["+1","−1","−1","+1","+1","−1",""],["+1","+1","−1","−1","+1","−1","0.33"],["+1","−1","−1","+1","−1","−1","0.67"],["−1","−1","+1","+1","+1","+1","0.00"]],
 "hl":[[2,0],[2,1],[2,2],[2,3],[2,5],[2,6]],
 "caption":"The sup picks h2, which agrees with 5 of 6 coins: correlation (5 − 1)/6 = 0.67. Average this best correlation over many coin draws to get the empirical Rademacher complexity."}
```

> [!ANALOGY]
> A fortune teller who can "explain" any sequence of coin flips after the fact has no predictive power. Rademacher complexity measures how good a post-hoc explainer your model family is. Zhang et al. ("Understanding deep learning requires rethinking generalization", ICLR 2017) showed standard CIFAR-10 networks reach zero training error on **random labels**: their Rademacher complexity on that data is essentially maximal.

## How it works

For a class \( \mathcal{F} \) of real-valued functions and sample \( S = (z_1, \dots, z_m) \), with i.i.d. uniform signs \( \sigma_i \in \{\pm 1\} \):

$$
\hat{\mathfrak{R}}_S(\mathcal{F}) = \mathbb{E}_{\sigma}\left[\sup_{f \in \mathcal{F}} \frac{1}{m} \sum_{i=1}^{m} \sigma_i f(z_i)\right], \qquad \mathfrak{R}_m(\mathcal{F}) = \mathbb{E}_{S \sim \mathcal{D}^m}\big[\hat{\mathfrak{R}}_S(\mathcal{F})\big]
$$

\( \hat{\mathfrak{R}}_S \) is the **empirical** Rademacher complexity (on your sample), \( \mathfrak{R}_m \) its average over samples. It is between 0 (a single function) and 1 (functions in \( [-1, 1] \) that can match any signs).

> [!MATH] The Rademacher generalization bound
> Let \( \mathcal{G} = \{ z \mapsto \ell(h(x), y) : h \in \mathcal{H} \} \) with losses in \( [0, 1] \). With probability \( \ge 1 - \delta \), for all \( h \in \mathcal{H} \):
> $$ R(h) \le \hat R_S(h) + 2\,\mathfrak{R}_m(\mathcal{G}) + \sqrt{\frac{\ln(1/\delta)}{2m}} $$
> and, fully computable from data: \( R(h) \le \hat R_S(h) + 2\hat{\mathfrak{R}}_S(\mathcal{G}) + 3\sqrt{\ln(2/\delta)/(2m)} \).

### Three tools that make it usable

1. **Linear classes are dimension-free.** For \( \mathcal{F} = \{ x \mapsto w^\top x : \|w\|_2 \le B \} \) and \( \|x_i\|_2 \le X \): by Cauchy–Schwarz the sup equals \( \frac{B}{m}\|\sum_i \sigma_i x_i\| \), and by Jensen \( \mathbb{E}\|\sum_i \sigma_i x_i\| \le \sqrt{\sum_i \|x_i\|^2} \), so \( \hat{\mathfrak{R}}_S(\mathcal{F}) \le BX/\sqrt{m} \). No dimension anywhere: this is why kernel methods work.
2. **Talagrand's contraction lemma.** If \( \phi \) is \( \rho \)-Lipschitz, \( \hat{\mathfrak{R}}_S(\phi \circ \mathcal{F}) \le \rho\, \hat{\mathfrak{R}}_S(\mathcal{F}) \). Passing predictions through a Lipschitz loss costs only its Lipschitz constant.
3. **Massart's lemma.** For a finite set of \( N \) vectors in \( \mathbb{R}^m \) with norm \( \le r \), the complexity is \( \le r\sqrt{2\ln N}/m \). Applied to a finite class, this recovers \( \sqrt{2\ln|\mathcal{H}|/m} \); applied via Sauer, it gives \( \mathfrak{R}_m \le \sqrt{2 d \ln(em/d)/m} \). Rademacher generalizes both previous lessons.

> [!KEY] The margin bound
> Use the **ramp loss** that is 1 for margin \( y f(x) \le 0 \), 0 for margin \( \ge \gamma \), linear between. It is \( 1/\gamma \)-Lipschitz and upper-bounds 0-1 loss. Contraction plus the linear bound gives, for \( \|w\| \le B \), \( \|x\| \le X \):
> $$ R_{0\text{-}1}(h) \le \hat R_{\gamma}(h) + \frac{2BX}{\gamma\sqrt{m}} + \sqrt{\frac{\ln(1/\delta)}{2m}} $$
> where \( \hat R_\gamma \) is the fraction of training points with margin below \( \gamma \). **Large margin relative to norm = good generalization**, in any dimension.

```diagram
{"type":"plot","title":"Two complexity terms vs sample size","x":[100,5000],"y":[0,1.4],"xlabel":"m (training examples)","ylabel":"complexity term","series":[
 {"label":"VC term, d = 50: sqrt(2d ln(em/d)/m)","fn":"sqrt(2*50*log(E*x/50)/x)"},
 {"label":"norm-bounded linear: 2BX/(γ√m), BX/γ = 2","fn":"4/sqrt(x)"}],
 "caption":"The norm-based term is independent of dimension; the VC term needs m well above d before it means anything."}
```

## Worked example

\( m = 400 \) inputs with \( \|x\| \le 1 \), linear predictors with \( \|w\| \le 1 \).

- Complexity: \( \hat{\mathfrak{R}}_S \le 1 \cdot 1 / \sqrt{400} = 0.05 \).
- Margin \( \gamma = 0.5 \): complexity term \( 2 \cdot 0.05 / 0.5 = 0.20 \). Add \( \sqrt{\ln 20 / 800} \approx 0.061 \). If 3% of points have margin below 0.5, test error \( \le 0.03 + 0.20 + 0.06 = 0.29 \).
- Margin \( \gamma = 0.1 \): complexity term \( 2 \cdot 0.05 / 0.1 = 1.0 \). Vacuous. Same data, same class; the margin decides.

> [!TRY] Estimate Rademacher complexity by Monte Carlo
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
>
> def rad_linear(X, B=1.0, draws=2000):
>     m = len(X)
>     sig = rng.choice([-1, 1], size=(draws, m))           # (draws, m) random signs
>     # sup over ||w|| <= B of (1/m) sum_i sig_i w.x_i  =  (B/m) ||sum_i sig_i x_i||   (Cauchy-Schwarz)
>     return (B / m * np.linalg.norm(sig @ X, axis=1)).mean()
>
> def rad_thresholds(m, draws=2000):
>     # class {x -> +-sign(x - t)} on m sorted points: try every cut
>     vals = []
>     for _ in range(draws):
>         s = rng.choice([-1, 1], size=m)
>         c = np.concatenate([[0], np.cumsum(s)])           # prefix sums, (m+1,)
>         corr = (c[-1] - 2 * c) / m                         # predict -1 left of cut k, +1 right
>         vals.append(np.abs(corr).max())                    # abs: both orientations
>     return np.mean(vals)
>
> print("   m   linear(d=20)  B*X/sqrt(m)  thresholds   any-function")
> for m in (25, 100, 400, 1600):
>     X = rng.normal(size=(m, 20))
>     X /= np.linalg.norm(X, axis=1, keepdims=True)          # ||x|| = 1
>     print(f"{m:5d}  {rad_linear(X):11.3f}  {1/np.sqrt(m):11.3f}  {rad_thresholds(m):10.3f}   1.000")
> ```
> Both shrink like \( 1/\sqrt{m} \) (quadruple \( m \), halve the value). The class of **all** functions stays at 1.0 forever: it can fit any noise, so it never generalizes. Try `X` with 2,000 features instead of 20: the linear column barely moves.

> [!PITFALL]
> "Rademacher bounds are always tighter than VC." They are data-dependent and can be much tighter, but only if you use the right class. For a deep network, the class "all weights reachable by SGD" is unknown, and bounds that use crude norm products are often still vacuous by orders of magnitude.

> [!DEEP] Proof of the bound, and norm-based bounds for deep nets
> **Step 1, concentration (McDiarmid).** Let \( \Phi(S) = \sup_{g \in \mathcal{G}} (\mathbb{E}g - \hat{\mathbb{E}}_S g) \). Changing one example changes \( \Phi \) by at most \( 1/m \), so McDiarmid's bounded-differences inequality gives \( \Phi(S) \le \mathbb{E}\Phi + \sqrt{\ln(1/\delta)/(2m)} \) w.p. \( \ge 1-\delta \).
>
> **Step 2, symmetrization.** Write \( \mathbb{E}g = \mathbb{E}_{S'}\hat{\mathbb{E}}_{S'}g \) for a ghost sample, pull the sup inside the expectation (Jensen), and note that swapping \( z_i \leftrightarrow z_i' \) does not change the distribution, so inserting random signs \( \sigma_i \) is free: \( \mathbb{E}\Phi \le \mathbb{E}\sup_g \frac{1}{m}\sum_i \sigma_i (g(z_i') - g(z_i)) \le 2\mathfrak{R}_m(\mathcal{G}) \). Done.
>
> **Deep networks.** Bartlett, Foster and Telgarsky ("Spectrally-normalized margin bounds", NeurIPS 2017) bound the complexity of a depth-\( L \) network by roughly \( \prod_{l} \|W_l\|_{\text{op}} \cdot \big(\sum_l (\|W_l^\top\|_{2,1}/\|W_l\|_{\text{op}})^{2/3}\big)^{3/2} / (\gamma\sqrt{m}) \), up to log factors. It tracks random-label vs true-label difficulty correctly (the bound is much larger for networks trained on random labels) but is still numerically vacuous. Neyshabur et al. (2017, "Exploring generalization in deep learning") and Jiang et al. ("Fantastic generalization measures and where to find them", ICLR 2020) tested dozens of such measures on thousands of networks: many norm-based measures **anti-correlate** with generalization, while sharpness-based and PAC-Bayes measures did best.
>
> **Open problem.** Nagarajan and Kolter ("Uniform convergence may be unable to explain generalization in deep learning", NeurIPS 2019) built overparameterized settings where SGD generalizes well, yet **any** two-sided uniform convergence bound over the set of hypotheses SGD could output is vacuous. If that picture holds for real networks, explanations must be algorithm- and data-specific (stability, PAC-Bayes with data-dependent priors, compression), not uniform over a class.

> [!REMEMBER]
> - Rademacher complexity = expected best correlation with random signs on your data.
> - Bound: \( R \le \hat R + 2\mathfrak{R}_m + \sqrt{\ln(1/\delta)/(2m)} \); linear classes with bounded norms give \( BX/\sqrt{m} \), independent of dimension.
> - Margin bounds: generalization depends on margin relative to weight norm, not on parameter count.

### Check yourself
- Define the empirical Rademacher complexity in words. :: The average over random \( \pm 1 \) sign vectors of the best correlation any function in the class achieves with those signs on the sample.
- Why is the complexity of norm-bounded linear predictors dimension-free? :: The sup equals \( (B/m)\|\sum \sigma_i x_i\| \), whose expectation is at most \( B\sqrt{\sum\|x_i\|^2}/m \le BX/\sqrt{m} \); dimension never appears.
- What does the contraction lemma let you do? :: Move from the complexity of predictions to that of a \( \rho \)-Lipschitz loss of predictions, paying only a factor \( \rho \).
- What did training on random labels show about Rademacher complexity of real networks? :: Networks can fit random labels, so their complexity over the full class is near maximal and class-based bounds are vacuous.
- What are the two steps of the Rademacher bound proof? :: McDiarmid concentration of the sup deviation, then symmetrization with a ghost sample and random signs to get \( 2\mathfrak{R}_m \).

### Flashcards
- Empirical Rademacher complexity :: \( \hat{\mathfrak{R}}_S(\mathcal{F}) = \mathbb{E}_\sigma \sup_{f} \frac{1}{m}\sum_i \sigma_i f(z_i) \).
- Rademacher generalization bound :: \( R(h) \le \hat R_S(h) + 2\mathfrak{R}_m(\ell \circ \mathcal{H}) + \sqrt{\ln(1/\delta)/(2m)} \).
- Linear class complexity :: \( \le BX/\sqrt{m} \) for \( \|w\| \le B, \|x\| \le X \); no dimension.
- Talagrand contraction :: \( \rho \)-Lipschitz \( \phi \): \( \hat{\mathfrak{R}}(\phi \circ \mathcal{F}) \le \rho\hat{\mathfrak{R}}(\mathcal{F}) \).
- Massart's lemma :: Finite set of \( N \) vectors, norm \( \le r \): complexity \( \le r\sqrt{2\ln N}/m \).
- Margin bound :: 0-1 risk \( \le \) margin-\( \gamma \) training error \( + 2BX/(\gamma\sqrt{m}) + \) confidence term.
- Nagarajan and Kolter 2019 :: Uniform convergence over SGD's output set can be vacuous even when SGD generalizes.

# The bias-variance decomposition, derived
<!-- mins: 14 | tags: learning-theory, bias-variance, shrinkage, ensembles -->

> [!TLDR]
> For squared loss, the expected test error of a learning algorithm at a point splits **exactly** into noise + bias² + variance. Bias is how far the **average** trained model is from the truth; variance is how much the trained model wobbles from one training set to another. Shrinking (regularizing) trades a little bias for a lot of variance, and averaging models (ensembles, bagging) attacks variance directly.

> [!DEF] Bias (of a learning algorithm)
> The error of the average model: the difference between the true function and the prediction you would get by averaging the models trained on many independent training sets of the same size.

> [!DEF] Variance (of a learning algorithm)
> How much the trained model's prediction changes from one random training set to another, measured as the average squared distance from the average model's prediction.

> [!DEF] Bias-variance decomposition
> An exact identity for squared loss: a learning algorithm's expected test error at a point equals irreducible noise plus squared bias plus variance.

## The problem

The VC and Rademacher lessons bound the gap between training and test error. But they do not tell you **why** a particular model is wrong, or which fix to try. The bias-variance view does: it treats the learning **algorithm** as a random process (random training set in, random model out) and asks how that randomness costs you.

## The intuition

```diagram
{"type":"plot","title":"The classical trade-off","x":[0,10],"y":[0,1.2],"xlabel":"model complexity","ylabel":"error","series":[
 {"label":"bias²","fn":"0.9*exp(-0.5*x)"},
 {"label":"variance","fn":"0.02*exp(0.33*x)"},
 {"label":"total = noise + bias² + variance","fn":"0.1+0.9*exp(-0.5*x)+0.02*exp(0.33*x)","style":"dashed"}],
 "marks":[{"y":0.1,"label":"noise σ²"},{"x":4.4,"label":"best"}],
 "caption":"Simple models are consistently wrong (bias); complex models are wrong in a different way on every training set (variance)."}
```

> [!ANALOGY]
> Four archers shoot at a target. One is **biased**: tight cluster, off-centre (a miscalibrated sight). One has **variance**: centred on average but scattered (shaky hands). Training a model is one shot; a different training set is a different shot. Bias-variance analysis is looking at the whole cluster, which you never see in practice because you only train once.

## How it works: the derivation

Assume \( y = f(x) + \varepsilon \) with \( \mathbb{E}[\varepsilon] = 0 \), \( \mathrm{Var}(\varepsilon) = \sigma^2 \), noise independent of the training set. Let \( \hat f_S \) be the model trained on random sample \( S \), and \( \bar f(x) = \mathbb{E}_S[\hat f_S(x)] \) the **average model** over training sets. Fix a test input \( x \).

> [!MATH] Three lines, two vanishing cross terms
> Step 1, peel off the noise: \( y - \hat f_S(x) = \varepsilon + (f(x) - \hat f_S(x)) \). Square and take expectations; the cross term is \( 2\,\mathbb{E}[\varepsilon]\,\mathbb{E}[f(x) - \hat f_S(x)] = 0 \) because the test noise is independent of \( S \) and has mean 0.
> $$ \mathbb{E}\big[(y - \hat f_S(x))^2\big] = \sigma^2 + \mathbb{E}_S\big[(f(x) - \hat f_S(x))^2\big] $$
> Step 2, add and subtract the average model: \( f - \hat f_S = (f - \bar f) + (\bar f - \hat f_S) \). The first part is a constant; the second has mean 0 over \( S \). So the cross term \( 2(f - \bar f)\,\mathbb{E}_S[\bar f - \hat f_S] = 0 \).
> $$ \mathbb{E}\big[(y - \hat f_S(x))^2\big] = \underbrace{\sigma^2}_{\text{noise}} + \underbrace{\big(f(x) - \bar f(x)\big)^2}_{\text{bias}^2} + \underbrace{\mathbb{E}_S\big[(\hat f_S(x) - \bar f(x))^2\big]}_{\text{variance}} $$

Average over test inputs \( x \) to get the decomposition of the full test error. Every term is non-negative, and each is about a different thing: noise is the data, bias is the model family plus the algorithm's preferences, variance is sensitivity to the particular sample.

> [!KEY]
> Bias and variance are properties of the **algorithm + sample size**, not of the model alone. The same architecture has lower variance with more data or more regularization.

```diagram
{"type":"compare","title":"Diagnosing from learning curves","cols":[
 {"title":"High bias (underfit)","points":["Train error high","Test error close to train","More data barely helps","Fix: bigger model, better features, less regularization"],"verdict":"Model too weak"},
 {"title":"High variance (overfit)","points":["Train error low","Large train-test gap","More data helps a lot","Fix: more data, regularize, ensemble, augment"],"verdict":"Model too sensitive","hl":true}]}
```

## Worked example: shrinkage beats unbiasedness

> [!DEF] Ridge regression
> Least-squares linear regression with an added penalty \( \lambda\lVert w \rVert^2 \) on the squared size of the weights, which shrinks them toward zero; \( \lambda \ge 0 \) sets the strength.

One feature, no intercept, fixed design with \( s = \sum_i x_i^2 = 10 \), true weight \( w = 2 \), noise \( \sigma^2 = 1 \). Ridge estimate \( \hat w_\lambda = \sum_i x_i y_i / (s + \lambda) \).

- Mean: \( \mathbb{E}\hat w_\lambda = s w/(s + \lambda) \), so **bias** \( = -\lambda w/(s + \lambda) \).
- **Variance**: \( \sigma^2 s/(s + \lambda)^2 \).

| \( \lambda \) | bias² | variance | MSE of \( \hat w \) |
|---|---|---|---|
| 0 (least squares) | 0 | 0.1000 | 0.1000 |
| 0.25 | 0.0024 | 0.0952 | 0.0976 |
| 0.5 | 0.0091 | 0.0907 | 0.0998 |
| 2 | 0.1111 | 0.0694 | 0.1806 |

Setting the derivative of \( (\lambda^2 w^2 + \sigma^2 s)/(s+\lambda)^2 \) to zero gives \( \lambda^* = \sigma^2/w^2 = 0.25 \). A little bias buys a bigger drop in variance. The unbiased estimator is **not** the best one.

> [!TRY] Measure bias² and variance over 500 training sets
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> f = lambda x: np.sin(2 * np.pi * x)                 # true function
> sigma, m, runs = 0.3, 25, 500
> x = np.linspace(0, 1, m)                             # fixed inputs; each training set gets fresh noise
> x_test = np.linspace(0, 1, 200)
>
> for deg in (1, 3, 5, 9, 16):
>     preds = np.empty((runs, x_test.size))            # (runs, 200): one row per training set
>     for r in range(runs):
>         y = f(x) + sigma * rng.standard_normal(m)
>         p = np.polynomial.Polynomial.fit(x, y, deg)  # least-squares fit (well-conditioned basis)
>         preds[r] = p(x_test)
>     avg = preds.mean(axis=0)                         # the "average model" f-bar
>     bias2 = np.mean((avg - f(x_test)) ** 2)
>     var = np.mean(preds.var(axis=0))
>     print(f"deg {deg:2d}  bias^2 {bias2:.4f}  variance {var:.4f}  total {sigma**2 + bias2 + var:.4f}")
> ```
> Bias² collapses by degree 5 and stays near zero; variance climbs steadily (0.007 at degree 1 to 0.20 at degree 16), so total error is lowest around degree 3 to 5. Try degree 20 (21 coefficients from 25 points): variance explodes. Then set `m = 200` and watch the variance column shrink and the best degree move up.

> [!PITFALL]
> "Bias-variance trade-off means bigger models always have more variance." In modern networks variance as a function of width often rises and then **falls** (Neal et al., "A modern take on the bias-variance tradeoff in neural networks", 2018; Yang et al., "Rethinking bias-variance trade-off for generalization of neural networks", ICML 2020). The decomposition is an identity and always holds; the U-shaped **trade-off** is an empirical pattern that can fail.

> [!DEEP] Stein's paradox, ensembles, and finer decompositions
> **Stein's paradox** (Stein 1956; James and Stein 1961). Estimate a mean vector \( \theta \in \mathbb{R}^d \) from one observation \( z \sim \mathcal{N}(\theta, I) \). The obvious \( \hat\theta = z \) is unbiased, yet for \( d \ge 3 \) the shrinkage estimator \( (1 - (d-2)/\|z\|^2) z \) has strictly lower total squared error for **every** \( \theta \). Unbiased estimators are inadmissible in high dimension; regularization is not a hack, it is the correct response to dimension.
>
> **Ensembles cut variance.** Average \( k \) models, each with variance \( v \) and pairwise correlation \( \rho \): \( \mathrm{Var} = \rho v + (1 - \rho) v / k \). Bias is unchanged. Bagging and random forests reduce \( \rho \) (bootstrap samples, random feature subsets) so the second term matters. Deep ensembles (Lakshminarayanan et al., 2017) get their gains largely from different random initialisations landing in different modes.
>
> **Which randomness?** For neural networks the "variance" has several sources: the training sample, the initialisation, the data order and label noise. Adlam and Pennington ("Understanding double descent requires a fine-grained bias-variance decomposition", NeurIPS 2020) split variance into these parts in random-feature models and showed the peak of double descent is driven by specific interaction terms, which ensembling over initialisations can partially remove.
>
> **Other losses.** For 0-1 loss there is no additive decomposition; Domingos (2000) and others give generalized versions where variance can **help** on points where the average model is wrong. Use the squared-loss identity for reasoning, not as a universal law.

> [!REMEMBER]
> - Expected squared error at \( x \) = \( \sigma^2 \) + \( (f - \bar f)^2 \) + \( \mathbb{E}(\hat f - \bar f)^2 \), exactly; both cross terms vanish.
> - Bias and variance belong to the algorithm and sample size; regularization trades bias for variance, ensembles cut variance.
> - The identity always holds; the U-shaped trade-off is an empirical pattern that modern overparameterized models can break.

### Check yourself
- What is \( \bar f(x) \) in the decomposition? :: The average prediction at \( x \) over all possible training sets, \( \mathbb{E}_S[\hat f_S(x)] \).
- Why does the cross term with the noise vanish? :: Test noise has mean zero and is independent of the training set, so the expectation of the product factorises to zero.
- In the 1-D ridge example, what \( \lambda \) minimises MSE of \( \hat w \)? :: \( \lambda^* = \sigma^2/w^2 \), here 0.25.
- What does averaging \( k \) models with correlation \( \rho \) do to variance? :: It becomes \( \rho v + (1-\rho)v/k \); bias is unchanged.
- State Stein's paradox in one line. :: For \( d \ge 3 \), shrinking the observation toward the origin beats the unbiased estimator in total squared error for every true mean.

### Flashcards
- Bias-variance identity (squared loss) :: \( \mathbb{E}(y - \hat f)^2 = \sigma^2 + (f - \bar f)^2 + \mathbb{E}(\hat f - \bar f)^2 \).
- Bias :: Error of the average trained model, \( f(x) - \mathbb{E}_S\hat f_S(x) \).
- Variance :: Spread of trained models across training sets, \( \mathbb{E}_S(\hat f_S(x) - \bar f(x))^2 \).
- Ridge bias and variance (1-D) :: Bias \( -\lambda w/(s+\lambda) \); variance \( \sigma^2 s/(s+\lambda)^2 \).
- Ensemble variance :: \( \rho v + (1-\rho)v/k \) for \( k \) models of variance \( v \) and correlation \( \rho \).
- James–Stein estimator :: \( (1 - (d-2)/\|z\|^2)z \) dominates \( z \) for \( d \ge 3 \).

# Regularization: priors and capacity control
<!-- mins: 15 | tags: regularization, map, ridge, lasso, weight-decay, stability -->

> [!TLDR]
> Regularization has three equivalent faces. **Bayesian**: a penalty is a negative log prior, so ridge is a Gaussian prior and lasso is a Laplace prior (MAP estimation). **Capacity**: a penalty is a Lagrange multiplier for a norm constraint, which shrinks Rademacher complexity. **Stability**: a strongly convex penalty makes the learned model insensitive to any single example, which directly bounds the generalization gap. Early stopping, dropout and data augmentation are regularizers in disguise.

> [!DEF] Regularization
> Any change to a learning procedure that steers it toward simpler or preferred solutions in order to reduce overfitting, most commonly by adding a penalty on the parameters to the training loss.

> [!DEF] Lasso (L1 regularization)
> Least-squares regression with an added penalty \( \lambda \sum_j |w_j| \) on the absolute values of the weights. Unlike ridge, it sets many weights exactly to zero, so it also selects features.

> [!DEF] Weight decay
> Shrinking every weight toward zero by a small fraction at each optimizer step, \( w \leftarrow w - \eta\lambda w \). For plain gradient descent it is equivalent to an L2 penalty; for adaptive optimizers such as Adam it is not.

> [!DEF] Uniform stability
> A property of a learning algorithm: replacing any one training example changes the loss of the learned model on any input by at most a small amount \( \beta \). Stable algorithms provably have a small expected generalization gap.

## The problem

ERM over a rich class overfits: the class can fit the noise. You could shrink the class (fewer features, smaller network), but that is coarse and discrete. Regularization lets you keep the expressive class and **steer** towards preferred solutions with one continuous knob \( \lambda \).

## The intuition

```diagram
{"type":"plot","title":"What each penalty does to one coefficient (orthonormal features, λ = 1)","x":[-3,3],"y":[-3,3],"xlabel":"least-squares coefficient z","ylabel":"regularized coefficient","series":[
 {"label":"no penalty","fn":"x","style":"dashed"},
 {"label":"ridge (L2): z / (1 + λ)","fn":"x/2"},
 {"label":"lasso (L1): soft threshold","fn":"sign(x)*max(abs(x)-1,0)"}],
 "marks":[{"x":1,"label":"λ"}],
 "caption":"Ridge scales every coefficient down; lasso subtracts a constant and snaps small coefficients to exactly zero."}
```

> [!ANALOGY]
> A prior is your skepticism before seeing evidence. A Gaussian prior says "large weights are increasingly unlikely, smoothly". A Laplace prior says "most weights are probably exactly irrelevant". A detective with the first prior blames everyone a little; with the second, a few suspects a lot.

## How it works

### Face 1: penalties are priors (MAP)

Put a prior \( p(w) \) on the weights. Bayes' rule says the posterior is \( p(w \mid S) \propto p(S \mid w)\, p(w) \). The **MAP** (maximum a posteriori) estimate maximises it, or equivalently minimises the negative log:

$$
\hat w_{\text{MAP}} = \arg\min_w \Big[ \underbrace{-\sum_{i=1}^m \log p(y_i \mid x_i, w)}_{\text{training loss}} \; \underbrace{- \log p(w)}_{\text{penalty}} \Big]
$$

- Gaussian noise \( y = w^\top x + \mathcal{N}(0, \sigma^2) \) makes the first term \( \frac{1}{2\sigma^2}\|y - Xw\|^2 \).
- Gaussian prior \( w \sim \mathcal{N}(0, \tau^2 I) \) makes the penalty \( \frac{1}{2\tau^2}\|w\|^2 \). Multiply by \( 2\sigma^2 \): ridge with \( \lambda = \sigma^2/\tau^2 \). Noisier data or a tighter prior means more regularization.
- Laplace prior \( p(w_j) \propto e^{-|w_j|/b} \) makes the penalty \( \|w\|_1/b \): lasso.

### Face 2: penalties are constraints (capacity)

Minimising \( \hat R(w) + \lambda\|w\|^2 \) gives the same solution as minimising \( \hat R(w) \) subject to \( \|w\| \le B \) for some \( B \) depending on \( \lambda \) (convex duality; see the KKT lesson). A smaller ball means smaller Rademacher complexity \( BX/\sqrt{m} \), so a tighter generalization bound. The L1 ball has corners on the axes, which is why lasso solutions land on sparse points.

### Face 3: penalties give stability

> [!KEY] Stability implies generalization
> An algorithm is **uniformly stable** with constant \( \beta \) if replacing one training example changes the loss of the output on any point by at most \( \beta \). Then the expected generalization gap is at most \( \beta \). For regularized ERM \( \min_w \hat R(w) + \lambda\|w\|^2 \) with a convex, \( \rho \)-Lipschitz loss, \( \beta \le 2\rho^2/(\lambda m) \) (Bousquet and Elisseeff, 2002; Shalev-Shwartz and Ben-David, ch. 13). Strong convexity from the penalty pins the minimiser down, so one example cannot drag it far.

This view needs no hypothesis-class size at all, which is why it is used for analysing SGD itself (Hardt, Recht and Singer, "Train faster, generalize better", ICML 2016: SGD run for few steps is stable).

### Regularizers in disguise

> [!DEF] Early stopping
> Halting iterative training before the training loss is minimized, usually when error on held-out validation data stops improving. It limits how far the weights can travel from their starting point and so acts like a penalty.

| Technique | Equivalent to (approximately) | Source |
|---|---|---|
| Early stopping of GD on least squares | ridge with \( \lambda \approx 1/(\eta t) \) | spectral filtering view; Ali, Kolter, Tibshirani 2019 |
| Dropout on a GLM | adaptive, data-dependent L2 | Wager, Wang, Liang 2013 |
| Input noise (variance \( s^2 \)) on linear regression | ridge with \( \lambda \propto s^2 \) | Bishop 1995 |
| Data augmentation | invariance prior: penalise output changes under transforms | |
| Weight decay in AdamW | shrink weights at a fixed rate, separate from the adaptive step | Loshchilov and Hutter 2019 |

## Worked example

Orthonormal features, least-squares coefficients \( z = (3, 0.8, -0.4, -2) \), \( \lambda = 1 \).

- **Ridge** \( z/(1+\lambda) \): \( (1.5, 0.4, -0.2, -1.0) \). All four survive, all halved.
- **Lasso** soft-threshold \( \operatorname{sign}(z_j)\max(|z_j| - \lambda, 0) \): \( (2, 0, 0, -1) \). Two features are eliminated; the large ones shrink by exactly 1.

Lasso also biases large coefficients by a constant \( \lambda \), which is why practitioners often refit least squares on the selected features ("relaxed lasso").

> [!TRY] Ridge equals the Bayesian posterior mean; lasso by proximal gradient
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> m, d, sigma, tau = 50, 20, 0.5, 1.0
> X = rng.standard_normal((m, d))                         # (m, d)
> w_true = np.zeros(d); w_true[:3] = [3.0, -2.0, 1.5]     # sparse truth
> y = X @ w_true + sigma * rng.standard_normal(m)
>
> # Ridge with lambda = sigma^2 / tau^2 ...
> lam = sigma**2 / tau**2
> w_ridge = np.linalg.solve(X.T @ X + lam * np.eye(d), X.T @ y)
> # ... is exactly the posterior mean under prior N(0, tau^2 I) and noise N(0, sigma^2)
> post_cov = np.linalg.inv(X.T @ X / sigma**2 + np.eye(d) / tau**2)
> w_post = post_cov @ X.T @ y / sigma**2
> print("ridge == posterior mean:", np.allclose(w_ridge, w_post))
>
> # Lasso: minimise 0.5||y - Xw||^2 + lam1 ||w||_1 by ISTA (gradient step, then soft-threshold)
> lam1 = 15.0
> L = np.linalg.eigvalsh(X.T @ X).max()                   # smoothness constant of the loss
> w = np.zeros(d)
> for _ in range(2000):
>     z = w - X.T @ (X @ w - y) / L                       # gradient step on the smooth part
>     w = np.sign(z) * np.maximum(np.abs(z) - lam1 / L, 0) # prox of the L1 penalty
> print("lasso nonzeros:", np.flatnonzero(np.abs(w) > 1e-8), "values:", np.round(w[:3], 2))
> print("ridge smallest |w| :", np.round(np.sort(np.abs(w_ridge))[:3], 3))
> ```
> Lasso keeps exactly the three true features and sets the other 17 to exactly zero, but shrinks the survivors (2.39, -1.64, 1.00 vs the true 3, -2, 1.5): the constant-\( \lambda \) bias. Ridge keeps all 20, small but nonzero. Set `lam1 = 5` and false positives appear; `lam1 = 60` drops a true feature.

> [!DEF] AdamW
> A variant of the Adam optimizer that applies weight decay directly to the weights, separately from Adam's per-parameter gradient scaling, instead of adding an L2 term to the loss (Loshchilov and Hutter 2019).

> [!PITFALL] L2 penalty is not weight decay in Adam
> Adding \( \lambda\|w\|^2 \) to the loss puts \( 2\lambda w \) into the gradient, which Adam then **divides by its per-parameter scale**: parameters with large gradient history get less decay. Decoupled weight decay (AdamW) shrinks \( w \leftarrow w - \eta\lambda w \) outside the adaptive step. For plain SGD the two are the same up to reparameterising \( \lambda \); for Adam they are different algorithms.

> [!DEEP] When "regularization" stops meaning capacity
> **MAP is not Bayesian inference.** The mode depends on the parameterisation (reparameterise \( w = g(u) \) and the density picks up a Jacobian, moving the mode), while the posterior mean or predictive distribution does not. Also, the MAP under a Laplace prior is sparse, but the posterior **mean** under the same prior is never exactly sparse. "Lasso is Bayesian" is true only of the mode.
>
> **Effective degrees of freedom.** For ridge with singular values \( s_i \) of \( X \), \( \mathrm{df}(\lambda) = \sum_i s_i^2/(s_i^2 + \lambda) \): each direction counts as a fraction of a parameter. Directions with small singular values (poorly determined by data) are switched off first. This "count only well-determined directions" idea reappears in the effective dimension used in NTK and double-descent analyses.
>
> **Weight decay with normalization layers.** If a layer is followed by BatchNorm or LayerNorm, the network output is invariant to scaling its weights: \( f(cW) = f(W) \). The penalty \( \|W\|^2 \) then cannot control capacity at all. What it does instead is keep \( \|W\| \) small, which **raises the effective learning rate** \( \eta/\|W\|^2 \) on the direction of \( W \) (van Laarhoven, 2017; Zhang, Wang, Xu and Grosse, "Three mechanisms of weight decay regularization", ICLR 2019). In modern LLM training, weight decay is best understood as an optimization-dynamics knob, interacting with the learning-rate schedule, not as a Gaussian prior.
>
> **Implicit regularization.** Gradient descent itself prefers certain solutions (minimum norm, maximum margin) even with no penalty. A later lesson shows this is a central piece of why overparameterized models generalize.

> [!REMEMBER]
> - Penalty = negative log prior: L2 is Gaussian (ridge, \( \lambda = \sigma^2/\tau^2 \)), L1 is Laplace (lasso, sparse via soft-thresholding).
> - Penalty = constraint on a norm ball, which lowers complexity; and penalty = strong convexity, which gives stability \( \beta \le 2\rho^2/(\lambda m) \).
> - In Adam, use decoupled weight decay; with normalization layers, weight decay mostly changes the effective learning rate.

### Check yourself
- Derive the ridge \( \lambda \) from a Bayesian model. :: Gaussian noise \( \sigma^2 \) and prior \( \mathcal{N}(0, \tau^2 I) \) give negative log posterior \( \|y - Xw\|^2/(2\sigma^2) + \|w\|^2/(2\tau^2) \), i.e. ridge with \( \lambda = \sigma^2/\tau^2 \).
- Why does lasso produce exact zeros and ridge does not? :: The L1 penalty's kink at zero gives soft-thresholding (small coefficients snap to 0); the smooth L2 penalty only rescales.
- What is uniform stability and why does it imply generalization? :: Replacing one example changes the output's loss by at most \( \beta \) anywhere; the expected generalization gap is then at most \( \beta \).
- Why is L2 regularization different from weight decay under Adam? :: The L2 gradient gets divided by Adam's per-parameter scale, so decay becomes non-uniform; AdamW applies decay outside the adaptive step.
- What does weight decay do to a scale-invariant layer? :: It cannot change the function class; it shrinks the weight norm, increasing the effective learning rate.

### Flashcards
- MAP estimate :: \( \arg\min_w [-\log p(S \mid w) - \log p(w)] \): loss plus negative log prior.
- Ridge as a prior :: Gaussian prior \( \mathcal{N}(0,\tau^2 I) \) with noise \( \sigma^2 \): \( \lambda = \sigma^2/\tau^2 \).
- Lasso as a prior :: Laplace prior; MAP is sparse via soft-thresholding \( \operatorname{sign}(z)\max(|z|-\lambda, 0) \).
- Uniform stability of regularized ERM :: \( \beta \le 2\rho^2/(\lambda m) \) for convex \( \rho \)-Lipschitz loss with \( \lambda\|w\|^2 \).
- Early stopping ≈ ridge :: For GD on least squares, stopping at step \( t \) acts like \( \lambda \approx 1/(\eta t) \).
- Ridge degrees of freedom :: \( \sum_i s_i^2/(s_i^2+\lambda) \).
- AdamW :: Adam with decoupled weight decay \( w \leftarrow w - \eta\lambda w \) applied outside the adaptive update.

# The no-free-lunch theorem
<!-- mins: 11 | tags: learning-theory, no-free-lunch, inductive-bias -->

> [!TLDR]
> No learning algorithm is better than any other when averaged over **all possible** labelings of unseen points: on data you have not seen, every learner is a coin flip unless it assumes something. Formally (Wolpert 1996; Shalev-Shwartz and Ben-David Thm 5.1), for any learner there is a distribution where it fails even though another learner succeeds. Learning is only possible with an **inductive bias**, an assumption that restricts or ranks hypotheses, and the art is choosing one that matches the world.

> [!DEF] No-free-lunch theorem
> A family of results showing that, averaged over all possible target functions, every learning algorithm has the same expected accuracy on unseen data; so for any learner there are problems where it fails although another learner succeeds.

> [!DEF] Inductive bias
> The assumptions a learning algorithm uses to generalize beyond its training data: how it restricts or ranks candidate hypotheses before seeing the labels it must predict.
> *Example:* "nearby inputs have similar labels" (nearest neighbours) or "the image class does not change when the object shifts" (convolutional networks).

## The problem

People sometimes ask "which is the best ML algorithm?" or hope for a universal learner that needs no assumptions. The no-free-lunch theorem says that question has no answer in the abstract: every success on some problems is paid for by failure on others.

## The intuition

Five inputs. You have seen labels for three. The two unseen inputs can be labelled in 4 ways, all consistent with your data.

```diagram
{"type":"matrix","title":"All targets consistent with the training data","rows":["target A","target B","target C","target D"],"cols":["x1","x2","x3","x4 ?","x5 ?","acc on x4, x5"],
 "values":[[1,0,1,1,1,"1.0"],[1,0,1,1,0,"0.5"],[1,0,1,0,1,"0.5"],[1,0,1,0,0,"0.0"]],
 "hl":[[0,3],[0,4],[1,3],[2,4]],
 "caption":"Whatever the learner predicts for x4 and x5 (here: 1, 1), averaged over the four equally possible targets its accuracy on unseen points is exactly 0.5."}
```

> [!ANALOGY]
> Continue the sequence 2, 4, 6, 8, ... Everyone says 10. But "2, 4, 6, 8, 2024" is generated by a perfectly valid rule. You answer 10 only because you **assume** simple rules are more likely. That assumption is your inductive bias; without one, no answer is better than another.

## How it works

> [!KEY] The theorem (Shalev-Shwartz and Ben-David, Theorem 5.1)
> Let \( A \) be any learning algorithm for binary classification with 0-1 loss over a domain \( \mathcal{X} \), and let the sample size be \( m < |\mathcal{X}|/2 \). Then there exists a distribution \( \mathcal{D} \) over \( \mathcal{X} \times \{0,1\} \) such that:
> 1. some function \( f \) has \( R_{\mathcal{D}}(f) = 0 \) (the problem is perfectly learnable by **someone**), and
> 2. with probability at least \( 1/7 \) over \( S \sim \mathcal{D}^m \), \( R_{\mathcal{D}}(A(S)) \ge 1/8 \).

**Proof sketch.** Pick \( C \subseteq \mathcal{X} \) of size \( 2m \). There are \( T = 2^{2m} \) labelings \( f_1, \dots, f_T \) of \( C \); let \( \mathcal{D}_j \) be uniform on \( C \) labelled by \( f_j \). A sample of \( m \) points sees at most half of \( C \). For any unseen point \( v \), the labelings pair up (\( f_j \) and \( f_{j'} \) differ only at \( v \)), and the learner's prediction at \( v \) is the same for both, so it is wrong for exactly one of each pair. Averaging, the expected error over \( j \) is at least \( 1/4 \), so some \( j \) has \( \mathbb{E}_S[R(A(S))] \ge 1/4 \). Since error is at most 1, a Markov-type argument converts that into \( \Pr[R \ge 1/8] \ge 1/7 \).

### Consequences

- **The class of all functions is not learnable** over an infinite domain: its VC dimension is infinite. You must restrict \( \mathcal{H} \) or put a prior over it.
- **The bias-complexity trade-off.** A small \( \mathcal{H} \) (strong bias) learns fast but may have large approximation error; a large \( \mathcal{H} \) has small approximation error but needs more data. NFL says you cannot escape the trade-off by being clever: only by knowing something about the problem.
- **Benchmarks measure fit between bias and world.** A model winning on images says CNN or ViT biases match natural images, not that it is universally better.

## Worked example

Domain of \( 2m = 20 \) points, uniform distribution, \( m = 10 \) samples drawn with replacement. The expected number of distinct points seen is \( 20(1 - (19/20)^{10}) \approx 20 \cdot 0.401 = 8.0 \). So about 12 of 20 points (60% of the mass) are unseen. Averaged over all labelings, the learner is right on half of those: expected error \( \approx 0.30 \), whatever it does. Only an assumption linking unseen labels to seen ones can do better.

> [!TRY] Every learner ties when averaged over all targets
> ```python
> import numpy as np, itertools
> n_pts, train_idx = 6, [0, 2, 4]                  # domain {0..5}; we see labels at 0, 2, 4
> test_idx = [1, 3, 5]
> targets = np.array(list(itertools.product([0, 1], repeat=n_pts)))   # all 64 labelings, (64, 6)
>
> def nearest_neighbour(y_tr):   # copy the label of the closest seen point to the left
>     return np.array([y_tr[0], y_tr[1], y_tr[2]])
> def majority(y_tr):            # predict the majority training label everywhere
>     return np.full(3, int(y_tr.mean() >= 0.5))
> def contrarian(y_tr):          # deliberately the opposite of nearest neighbour
>     return 1 - nearest_neighbour(y_tr)
>
> smooth = np.array([np.sum(t[1:] != t[:-1]) <= 1 for t in targets])  # targets with <= 1 label change
> for name, learner in [("nearest", nearest_neighbour), ("majority", majority), ("contrarian", contrarian)]:
>     acc = np.array([(learner(t[train_idx]) == t[test_idx]).mean() for t in targets])
>     print(f"{name:10s}  all targets: {acc.mean():.3f}   'smooth' targets only: {acc[smooth].mean():.3f}")
> ```
> All three score exactly 0.500 over all 64 targets. Restrict to "smooth" targets (an inductive bias that labels rarely change along the line) and the nearest-neighbour learner jumps ahead while the contrarian collapses. The prior, not the algorithm, did the work.

> [!PITFALL]
> "NFL means all algorithms are equally good in practice." No. Real problems are not drawn uniformly from all labelings; they have structure (smoothness, compositionality, symmetry). NFL says **matching that structure** is the whole game, not that the game is unwinnable.

> [!DEEP] Optimization NFL, simplicity priors, and why deep nets are not "assumption-free"
> **NFL for optimization** (Wolpert and Macready, 1997). Averaged over all objective functions on a finite domain, every black-box search algorithm that does not revisit points has the same performance distribution. Gradient methods win in practice because real losses are smooth, which is exactly the assumption NFL forbids you to get for free.
>
> **Universal priors.** Solomonoff induction weights each hypothesis by \( 2^{-K(h)} \), where \( K \) is Kolmogorov complexity (shortest program length). It provably predicts nearly as well as any computable predictor on any computable sequence, at the cost of being uncomputable. It escapes NFL only by assuming the world is generated by short programs, which is a bias, though an extremely broad one. The Occam bound from the PAC lesson is its finite, computable cousin.
>
> **Neural networks have strong, general biases.** Valle-Pérez, Camargo and Louis ("Deep learning generalizes because the parameter-function map is biased towards simple functions", ICLR 2019) showed that randomly sampled network weights produce low-complexity Boolean functions exponentially more often than complex ones. Goldblum, Finzi, Rowan and Wilson ("The no free lunch theorem, Kolmogorov complexity, and the role of inductive biases in machine learning", ICML 2024) argue that real-world data is low-complexity and that neural networks, even randomly initialized language models, prefer low-complexity sequences, which explains why a single architecture transfers across domains without contradicting NFL.
>
> **What "assumption" means in deep learning.** Convolutions assume translation equivariance and locality; attention assumes permutation structure fixed by positional encodings; SGD and architecture together prefer "simple" functions. Scaling laws can be read as measuring how efficiently a given bias converts data into reduced loss.

> [!REMEMBER]
> - Averaged over all possible labelings of unseen points, every learner has the same off-training-set accuracy.
> - For every learner there is a learnable distribution on which it fails (error \( \ge 1/8 \) with probability \( \ge 1/7 \) when \( m < |\mathcal{X}|/2 \)).
> - Generalization requires an inductive bias; good algorithms are good matches between bias and world.

### Check yourself
- What does the no-free-lunch theorem say in one sentence? :: Averaged over all target functions, no learner beats any other on unseen points; every learner fails on some learnable distribution.
- Why is the class of all functions on an infinite domain not PAC learnable? :: Its VC dimension is infinite; by NFL any learner fails on some distribution supported on a large enough finite set.
- What is the bias-complexity trade-off? :: Restricting \( \mathcal{H} \) lowers estimation error but raises approximation error; NFL says some restriction is mandatory.
- Why does NFL not contradict the success of deep learning? :: Real-world data is highly structured, and networks plus SGD have biases (e.g. toward simple functions) that match that structure.
- In the proof, why is the learner wrong on half of the targets at an unseen point? :: Targets pair up differing only at that point; the learner's prediction there is identical for both, so it is wrong for exactly one.

### Flashcards
- No-free-lunch (learning) :: For any learner and \( m < |\mathcal{X}|/2 \), some distribution with a perfect predictor makes it err \( \ge 1/8 \) w.p. \( \ge 1/7 \).
- Inductive bias :: Assumptions that make a learner prefer some hypotheses over others beyond consistency with data.
- Off-training-set error :: Error on points not in the training set; NFL says its average over all targets is the same for all learners.
- NFL for optimization :: Wolpert and Macready 1997: averaged over all objectives, all black-box search algorithms perform equally.
- Solomonoff prior :: Weight hypotheses by \( 2^{-K(h)} \); optimal for computable worlds but uncomputable.
- Simplicity bias of networks :: Random networks produce simple functions far more often than complex ones (Valle-Pérez et al. 2019).

# Convex sets, convex functions and Jensen's inequality
<!-- mins: 14 | tags: optimization, convexity, jensen, smoothness, strong-convexity -->

> [!TLDR]
> A function is **convex** if every chord lies above its graph. That single property makes every local minimum global, makes the tangent line a global under-estimator, and gives **Jensen's inequality** \( f(\mathbb{E}X) \le \mathbb{E}f(X) \), which proves \( \mathrm{KL} \ge 0 \), justifies the ELBO and underlies most bounds in ML. Two numbers, the minimum curvature \( \mu \) and the maximum curvature \( L \), then control how fast any first-order method converges.

> [!DEF] Convex set
> A set of points in which the straight segment between any two members lies entirely inside the set.
> *Example:* a disc or a half-plane is convex; a ring (annulus) is not.

> [!DEF] Convex function
> A function whose graph never rises above the straight chord joining any two of its points; equivalently, it curves upward or is flat everywhere. Every local minimum of a convex function is a global minimum.
> *Example:* \( x^2 \), \( |x| \) and the logistic loss.

> [!DEF] Strong convexity
> A stronger form of convexity in which the function curves upward at least as much as a quadratic with curvature \( \mu > 0 \) everywhere. It guarantees a unique minimizer and fast convergence of gradient methods.

> [!DEF] Smoothness (L-smooth function)
> A differentiable function whose gradient changes at most at rate \( L \) (the gradient is \( L \)-Lipschitz), so its curvature is at most \( L \) in every direction and the function lies below a quadratic touching it at any point.

## The problem

Training means minimising a function you can only probe locally (values and gradients). In general that is hopeless: a local probe cannot tell you whether a better valley exists elsewhere. Convexity is the condition under which local information is globally reliable, and it is the reference case against which all non-convex (deep learning) behaviour is measured.

## The intuition

```diagram
{"type":"plot","title":"Jensen: the chord lies above the curve","x":[-1.5,2.5],"y":[-0.5,5],"xlabel":"x","series":[
 {"label":"f(x) = x²","fn":"x*x"},
 {"label":"chord between X = −1 and X = 2","points":[[-1,1],[2,4]],"kind":"line"},
 {"label":"the two outcomes of X","points":[[-1,1],[2,4]],"kind":"scatter"}],
 "marks":[{"at":[0.5,0.25],"label":"f(E[X]) = 0.25"},{"at":[0.5,2.5],"label":"E[f(X)] = 2.5"},{"x":0.5}],
 "caption":"X is −1 or 2 with equal probability. The average of f (on the chord) is above f of the average (on the curve). The gap here is exactly Var(X) = 2.25."}
```

> [!ANALOGY]
> A convex function is a bowl with no dents. Drop a marble anywhere and it rolls to the one lowest region; there is no ledge to get stuck on. A non-convex loss is a mountain range, where "downhill" can lead into a valley that is not the deepest.

## How it works

> [!DEF] Hessian
> The square matrix of all second partial derivatives of a function of several variables. It describes the function's local curvature: its eigenvalues are the curvatures along its principal directions.

> [!KEY] Definitions
> - **Convex set** \( C \): for all \( x, y \in C \) and \( \theta \in [0, 1] \), \( \theta x + (1-\theta)y \in C \). The segment stays inside.
> - **Convex function**: \( f(\theta x + (1-\theta)y) \le \theta f(x) + (1-\theta) f(y) \). Equivalently its epigraph (the region above the graph) is a convex set.
> - **First-order condition** (differentiable \( f \)): \( f(y) \ge f(x) + \nabla f(x)^\top (y - x) \). The tangent plane is a global lower bound.
> - **Second-order condition** (twice differentiable): \( \nabla^2 f(x) \succeq 0 \), i.e. the Hessian is positive semidefinite: no direction curves down.

The first-order condition is the important one. If \( \nabla f(x) = 0 \), it says \( f(y) \ge f(x) \) for **every** \( y \): a stationary point is a global minimum. That is why convex problems are "solved".

### The two curvature constants

$$
f(x) + \nabla f(x)^\top (y-x) + \frac{\mu}{2}\|y-x\|^2 \;\le\; f(y) \;\le\; f(x) + \nabla f(x)^\top (y-x) + \frac{L}{2}\|y-x\|^2
$$

> [!DEF] Condition number
> For an optimization problem, the ratio \( \kappa = L/\mu \) of the largest to the smallest curvature of the loss. A large value means a long, narrow valley in which gradient methods converge slowly.

The left inequality is **\( \mu \)-strong convexity** (curvature at least \( \mu \), i.e. \( \nabla^2 f \succeq \mu I \)). The right one is **\( L \)-smoothness** (gradient is \( L \)-Lipschitz, curvature at most \( L \), i.e. \( \nabla^2 f \preceq L I \)). The function is sandwiched between two quadratics; their ratio \( \kappa = L/\mu \) is the **condition number**.

```diagram
{"type":"plot","title":"Smoothness: a quadratic upper bound (softplus, L = 1/4)","x":[-4,4],"y":[-1.5,4],"xlabel":"x","series":[
 {"label":"f(x) = log(1 + e^x)","fn":"softplus(x)"},
 {"label":"tangent at 0 (lower bound, convexity)","fn":"0.6931+0.5*x","style":"dashed"},
 {"label":"tangent + (L/2)x² (upper bound, smoothness)","fn":"0.6931+0.5*x+x*x/8","style":"dashed"}],
 "marks":[{"at":[0,0.6931],"label":"x0"}],
 "caption":"Softplus (the logistic loss) is convex and 1/4-smooth but not strongly convex: it flattens out, so no quadratic lower bound with μ > 0 holds globally."}
```

### What preserves convexity

- Non-negative weighted sums: \( \sum_i \ell_i(w) + \lambda\|w\|^2 \) is convex if each \( \ell_i \) is.
- Composition with an affine map: \( g(w) = f(Aw + b) \). So any convex loss of a **linear** model is convex in the weights: least squares, logistic regression, SVM hinge loss, softmax cross-entropy (log-sum-exp is convex).
- Pointwise maximum: \( \max_i f_i \) (hinge, ReLU, norms as \( \|x\| = \max_{\|u\|_* \le 1} u^\top x \)).

A neural network's loss is **not** convex in the weights. One-line proof: \( f(a, b) = (1 - ab)^2 \) (a two-layer linear "network" fitting the target 1) is 0 at \( (1, 1) \) and \( (-1, -1) \) but 1 at their midpoint \( (0, 0) \). Symmetries (sign flips, permuting hidden units) create multiple equivalent minima, and a convex function's minimisers always form a convex set.

### Jensen's inequality

> [!DEF] Jensen's inequality
> A rule linking averages and curved functions: for a convex function \( f \), the function of an average is at most the average of the function, \( f(\mathbb{E}X) \le \mathbb{E}f(X) \); for a concave function the inequality flips.

For convex \( f \) and any random variable \( X \): \( f(\mathbb{E}X) \le \mathbb{E}f(X) \). For concave \( f \) (like \( \log \)), the inequality flips.

| Use | Convex/concave \( f \) | Result |
|---|---|---|
| Variance \( \ge 0 \) | \( x^2 \) | \( (\mathbb{E}X)^2 \le \mathbb{E}X^2 \) |
| KL divergence \( \ge 0 \) (Gibbs) | \( -\log \) | \( \mathrm{KL}(p\|q) = \mathbb{E}_p[-\log(q/p)] \ge -\log \mathbb{E}_p[q/p] = 0 \) |
| ELBO in VAEs and EM | \( \log \) concave | \( \log p(x) = \log \mathbb{E}_q[p(x,z)/q(z)] \ge \mathbb{E}_q[\log(p(x,z)/q(z))] \) |
| AM-GM | \( \log \) concave | \( \sum_i \theta_i \log a_i \le \log \sum_i \theta_i a_i \) |
| Rademacher proofs | \( \sup \) is convex | pull \( \sup \) outside an expectation |

## Worked example

**KL is non-negative.** \( p = (0.5, 0.5) \), \( q = (0.9, 0.1) \).

$$
\mathrm{KL}(p \| q) = 0.5 \ln\frac{0.5}{0.9} + 0.5 \ln\frac{0.5}{0.1} = 0.5(-0.588) + 0.5(1.609) = 0.511 \text{ nats}
$$

The negative term is outweighed, as Jensen guarantees.

**Logistic regression is convex and smooth.** The Hessian of the mean logistic loss is \( \frac{1}{m}X^\top S X \) with \( S = \mathrm{diag}(p_i(1-p_i)) \). Since \( 0 \le p(1-p) \le 1/4 \), the Hessian is PSD (convex) and \( \preceq \frac{1}{4m}X^\top X \), so \( L = \lambda_{\max}(X^\top X)/(4m) \). With separable data \( p_i \to 0 \) or 1 at the optimum, the curvature vanishes and there is no \( \mu > 0 \): the minimiser is at infinity (the implicit-bias lesson uses exactly this).

> [!TRY] Test convexity numerically
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
>
> def chord_violations(f, dim, trials=20000, scale=3.0):
>     """Fraction of random chords where f(mid) > average of endpoints (convexity violated)."""
>     x, y = scale * rng.standard_normal((2, trials, dim))     # (trials, dim) each
>     t = rng.uniform(0, 1, (trials, 1))
>     lhs = f(t * x + (1 - t) * y)
>     rhs = t[:, 0] * f(x) + (1 - t[:, 0]) * f(y)
>     return np.mean(lhs > rhs + 1e-9)
>
> logsumexp = lambda z: np.log(np.exp(z).sum(axis=1))
> logistic  = lambda w: np.log1p(np.exp(-(w @ np.array([1.0, -2.0]))))  # loss of a linear model
> two_layer = lambda w: (1.0 - w[:, 0] * w[:, 1]) ** 2                  # tiny "deep" linear net
>
> for name, f, dim in [("log-sum-exp", logsumexp, 4), ("logistic loss", logistic, 2), ("(1 - ab)^2", two_layer, 2)]:
>     print(f"{name:14s} violations: {chord_violations(f, dim):.3f}")
>
> X = rng.standard_normal(1_000_000)                          # Jensen, convex case: f = exp
> print("exp(E X) =", round(np.exp(X.mean()), 3), "<= E exp(X) =", round(np.exp(X).mean(), 3), "(theory: 1 vs e^0.5 = 1.649)")
> Y = rng.exponential(size=1_000_000)                          # Jensen, concave case: f = log
> print("log E Y =", round(np.log(Y.mean()), 3), ">= E log Y =", round(np.log(Y).mean(), 3), "(theory: 0 vs -0.577)")
> ```
> The two convex functions never violate the chord condition; the two-layer product does on a noticeable fraction of chords. The last two lines show Jensen both ways: convex \( e^x \) (the gap is the log-normal mean \( e^{\sigma^2/2} \)) and concave \( \log \) (the gap is the Euler–Mascheroni constant).

> [!PITFALL]
> "Convex means easy, non-convex means hopeless." Convex problems can still be slow when \( \kappa \) is huge, and huge non-convex problems (deep nets, matrix factorisation) are routinely solved to near-zero training loss. Convexity is a **sufficient** condition for local-to-global reliability, not a necessary one.

> [!DEEP] Beyond convexity: subgradients, conjugates, PL and benign landscapes
> **Subgradients.** At a kink (hinge, \( |x| \), ReLU) there is no gradient, but any \( g \) with \( f(y) \ge f(x) + g^\top(y-x) \) for all \( y \) is a **subgradient**; the set of them is the subdifferential \( \partial f(x) \). For \( |x| \) at 0 it is \( [-1, 1] \). Optimality: \( 0 \in \partial f(x^*) \). The soft-threshold of the regularization lesson is exactly the solution of \( 0 \in (w - z) + \lambda\partial|w| \).
>
> **Convex conjugate.** \( f^*(u) = \sup_x (u^\top x - f(x)) \) is always convex, and \( f^{**} = f \) for closed convex \( f \). It turns constrained problems into dual ones (KKT lesson), maps the squared norm to itself, the \( \ell_1 \) norm to the indicator of the \( \ell_\infty \) ball, and log-sum-exp to negative entropy on the simplex. That last pair is why softmax and entropy regularization keep appearing together.
>
> **Polyak–Łojasiewicz (PL).** \( \frac{1}{2}\|\nabla f(x)\|^2 \ge \mu (f(x) - f^*) \). It does not require convexity, yet gives GD the same linear rate \( (1 - \mu/L)^k \) as strong convexity (Karimi, Nutini and Schmidt, 2016). Liu, Zhu and Belkin ("Loss landscapes and optimization in over-parameterized non-linear systems and neural networks", 2022) argue that sufficiently wide networks satisfy PL in a ball around initialisation, which is one explanation of why SGD drives training loss to zero.
>
> **Benign non-convexity.** Deep linear networks have no bad local minima, only saddles (Kawaguchi, 2016); many low-rank matrix problems have no spurious local minima (Ge, Lee and Ma, 2016). In high dimension most critical points with high loss are saddles, not minima (Dauphin et al., 2014), and perturbed GD escapes strict saddles with only polylogarithmic dependence on dimension (Jin et al., 2017). Independently trained networks are typically connected by low-loss paths (Garipov et al. 2018; Draxler et al. 2018).

> [!REMEMBER]
> - Convex: chord above graph, tangent below graph; any stationary point is a global minimum.
> - \( \mu \)-strong convexity and \( L \)-smoothness sandwich \( f \) between quadratics; \( \kappa = L/\mu \) controls optimization speed.
> - Jensen \( f(\mathbb{E}X) \le \mathbb{E}f(X) \) gives variance \( \ge 0 \), KL \( \ge 0 \), the ELBO and many proof steps.

### Check yourself
- Why is every stationary point of a differentiable convex function a global minimum? :: The first-order condition \( f(y) \ge f(x) + \nabla f(x)^\top(y-x) \) with \( \nabla f(x) = 0 \) gives \( f(y) \ge f(x) \) for all \( y \).
- Give a one-line proof that neural network losses are non-convex. :: \( (1-ab)^2 \) is 0 at \( (1,1) \) and \( (-1,-1) \) but 1 at the midpoint \( (0,0) \).
- What do \( \mu \) and \( L \) bound? :: The Hessian's eigenvalues from below (\( \mu I \preceq \nabla^2 f \)) and above (\( \nabla^2 f \preceq LI \)).
- Use Jensen to show KL \( \ge 0 \). :: \( \mathrm{KL} = \mathbb{E}_p[-\log(q/p)] \ge -\log\mathbb{E}_p[q/p] = -\log 1 = 0 \) since \( -\log \) is convex.
- Why is logistic loss on separable data not strongly convex at the optimum? :: Predicted probabilities saturate, so \( p(1-p) \to 0 \) and the curvature vanishes; the minimiser is at infinity.

### Flashcards
- Convex function :: \( f(\theta x + (1-\theta)y) \le \theta f(x) + (1-\theta)f(y) \); chord above graph.
- First-order convexity :: \( f(y) \ge f(x) + \nabla f(x)^\top(y-x) \): tangent is a global lower bound.
- \( L \)-smooth :: \( f(y) \le f(x) + \nabla f(x)^\top(y-x) + \frac{L}{2}\|y-x\|^2 \); Hessian \( \preceq LI \).
- \( \mu \)-strongly convex :: \( f(y) \ge f(x) + \nabla f(x)^\top(y-x) + \frac{\mu}{2}\|y-x\|^2 \); Hessian \( \succeq \mu I \).
- Jensen's inequality :: Convex \( f \): \( f(\mathbb{E}X) \le \mathbb{E}f(X) \); reversed for concave.
- PL condition :: \( \frac{1}{2}\|\nabla f\|^2 \ge \mu(f - f^*) \); gives linear GD rates without convexity.
- Subgradient :: \( g \) with \( f(y) \ge f(x) + g^\top(y-x) \) for all \( y \); optimality is \( 0 \in \partial f(x^*) \).
- Smoothness of logistic loss :: \( L = \lambda_{\max}(X^\top X)/(4m) \), because \( p(1-p) \le 1/4 \).

# Gradient descent: convergence rates and the condition number
<!-- mins: 16 | tags: optimization, gradient-descent, condition-number, convergence -->

> [!TLDR]
> With step size \( \eta = 1/L \), gradient descent decreases the loss by at least \( \|\nabla f\|^2/(2L) \) every step (the **descent lemma**). That gives error \( O(1/k) \) for smooth convex functions and a **linear** (geometric) rate \( (1 - 1/\kappa)^k \) for strongly convex ones, where \( \kappa = L/\mu \). Steps above \( 2/L \) diverge. A large condition number means a long, narrow valley where GD zigzags across and crawls along, which is why normalization and preconditioning matter so much.

> [!DEF] Gradient descent (GD)
> An iterative method for minimizing a function: compute the gradient (the direction of steepest increase) at the current point, take a small step in the opposite direction, and repeat.
> *Example:* to minimize \( f(w) = w^2 \) from \( w = 4 \) with step 0.1, the next point is \( 4 - 0.1 \cdot 8 = 3.2 \).

> [!DEF] Learning rate (step size)
> The multiplier \( \eta \) that sets how far each gradient step moves the parameters. Too small and training crawls; too large and it oscillates or diverges.

> [!DEF] Linear convergence
> Convergence in which the error shrinks by at least a constant factor every step, so it falls exponentially and looks like a straight line on a log scale. Slower, sublinear convergence shrinks error like \( 1/k \) instead.

> [!DEF] Descent lemma
> The guarantee that, for an \( L \)-smooth function, a gradient step of size \( 1/L \) lowers the function value by at least \( \|\nabla f\|^2/(2L) \).

## The problem

You have a loss and its gradient. Which step size? How many steps? Why does training sometimes explode and sometimes crawl? These are not hyperparameter folklore; for quadratics they have exact answers, and the answers transfer, approximately, to everything else.

## The intuition

Step through GD on \( f(x_1, x_2) = \frac{1}{2}(x_1^2 + 10 x_2^2) \): curvature 1 along \( x_1 \), 10 along \( x_2 \), so \( L = 10 \), \( \mu = 1 \), \( \kappa = 10 \), and the stability limit is \( \eta < 2/L = 0.2 \).

```diagram
{"type":"plot","title":"GD on an elongated bowl (κ = 10)","x":[-4.5,1.5],"y":[-3,3],"xlabel":"x1 (flat direction)","ylabel":"x2 (steep direction)",
 "series":[{"label":"GD iterates","points":[[-4,1.5],[-3.8,0.75],[-3.61,0.38],[-3.43,0.19],[-3.26,0.09],[-3.1,0.05],[-2.94,0.02],[-2.79,0.01],[-2.65,0.01],[-2.52,0],[-2.39,0],[-2.28,0],[-2.16,0]],"kind":"line"},
  {"fn":"sqrt((38.5-x*x)/10)","style":"dashed"},{"fn":"-sqrt((38.5-x*x)/10)","style":"dashed"},{"fn":"sqrt((8-x*x)/10)","style":"dashed"},{"fn":"-sqrt((8-x*x)/10)","style":"dashed"}],
 "marks":[{"at":[0,0],"label":"minimum"}],
 "steps":[
  {"series":[{"label":"GD iterates, η = 0.05","points":[[-4,1.5],[-3.8,0.75],[-3.61,0.38],[-3.43,0.19],[-3.26,0.09],[-3.1,0.05],[-2.94,0.02],[-2.79,0.01],[-2.65,0.01],[-2.52,0],[-2.39,0],[-2.28,0],[-2.16,0]],"kind":"line"},{"fn":"sqrt((38.5-x*x)/10)","style":"dashed"},{"fn":"-sqrt((38.5-x*x)/10)","style":"dashed"},{"fn":"sqrt((8-x*x)/10)","style":"dashed"},{"fn":"-sqrt((8-x*x)/10)","style":"dashed"}],"note":"η = 0.05: the steep coordinate shrinks by 1 − 0.05·10 = 0.5 per step and is gone fast, but the flat one only by 0.95. After 12 steps x1 is still at −2.16."},
  {"series":[{"label":"GD iterates, η = 0.18","points":[[-4,1.5],[-3.28,-1.2],[-2.69,0.96],[-2.21,-0.77],[-1.81,0.61],[-1.48,-0.49],[-1.22,0.39],[-1,-0.31],[-0.82,0.25],[-0.67,-0.2],[-0.55,0.16],[-0.45,-0.13],[-0.37,0.1]],"kind":"line"},{"fn":"sqrt((38.5-x*x)/10)","style":"dashed"},{"fn":"-sqrt((38.5-x*x)/10)","style":"dashed"},{"fn":"sqrt((8-x*x)/10)","style":"dashed"},{"fn":"-sqrt((8-x*x)/10)","style":"dashed"}],"note":"η = 0.18: the steep coordinate is multiplied by 1 − 1.8 = −0.8, so it zigzags, but the flat one now shrinks by 0.82. Much more progress overall."},
  {"series":[{"label":"GD iterates, η = 0.205","points":[[-4,1.5],[-3.18,-1.57],[-2.53,1.65],[-2.01,-1.74],[-1.6,1.82],[-1.27,-1.91],[-1.01,2.01],[-0.8,-2.11],[-0.64,2.22],[-0.51,-2.33],[-0.4,2.44],[-0.32,-2.57],[-0.25,2.69]],"kind":"line"},{"fn":"sqrt((38.5-x*x)/10)","style":"dashed"},{"fn":"-sqrt((38.5-x*x)/10)","style":"dashed"},{"fn":"sqrt((8-x*x)/10)","style":"dashed"},{"fn":"-sqrt((8-x*x)/10)","style":"dashed"}],"note":"η = 0.205 > 2/L: the steep factor is −1.05, so x2 grows every step while x1 still converges. Divergence starts in the sharpest direction."}],
 "caption":"The flat direction wants a big step, the steep direction caps it at 2/L. The condition number is the size of that conflict."}
```

> [!ANALOGY]
> Walking down a steep, narrow canyon that slopes gently toward the sea. Each step goes straight downhill, which mostly means toward the opposite canyon wall. Take big steps and you bounce wall to wall; take small steps and you barely move toward the sea.

## How it works

### Quadratics tell the whole story

For \( f(x) = \frac{1}{2}x^\top A x \) with eigenvalues \( \mu = \lambda_1 \le \dots \le \lambda_d = L \), the update \( x \leftarrow x - \eta A x \) acts independently on each eigen-direction:

$$
x^{(k)}_i = (1 - \eta \lambda_i)^k\, x^{(0)}_i
$$

- Convergence needs \( |1 - \eta\lambda_i| < 1 \) for all \( i \), i.e. \( 0 < \eta < 2/L \).
- The slowest factor is \( \max(|1 - \eta\mu|, |1 - \eta L|) \). With \( \eta = 1/L \) it is \( 1 - 1/\kappa \). The best constant step \( \eta = 2/(L + \mu) \) balances both ends and gives \( (\kappa - 1)/(\kappa + 1) \).
- To shrink the error by a factor \( \varepsilon \) you need about \( \kappa \ln(1/\varepsilon) \) steps.

### The general theorems

> [!MATH] The descent lemma and the rates
> \( L \)-smoothness gives \( f(x - \eta\nabla f(x)) \le f(x) - \eta\big(1 - \tfrac{L\eta}{2}\big)\|\nabla f(x)\|^2 \). With \( \eta = 1/L \) each step decreases \( f \) by at least \( \|\nabla f(x)\|^2/(2L) \). Combining with convexity or strong convexity:
> $$ \text{convex, } L\text{-smooth: } f(x_k) - f^* \le \frac{L\|x_0 - x^*\|^2}{2k} $$
> $$ \mu\text{-strongly convex, } L\text{-smooth: } \|x_k - x^*\|^2 \le \Big(1 - \frac{\mu}{L}\Big)^k \|x_0 - x^*\|^2 $$
> $$ \text{non-convex, } L\text{-smooth: } \min_{k < T}\|\nabla f(x_k)\|^2 \le \frac{2L(f(x_0) - f^*)}{T} $$

> [!DEF] Saddle point
> A point where the gradient is zero but which is neither a minimum nor a maximum: the function curves up in some directions and down in others, like the middle of a horse saddle.

Read them: the convex rate is **sublinear** (10x more steps, 10x smaller error), the strongly convex rate is **linear** (each step removes a constant fraction, so error falls exponentially), and the non-convex guarantee is only about reaching a point with small gradient, which could be a saddle.

```diagram
{"type":"plot","title":"Linear convergence: log10 of error vs steps","x":[0,200],"y":[-10,0],"xlabel":"step k","ylabel":"log10 (error ratio)","series":[
 {"label":"GD, κ = 10: (1 − 1/κ)^k","fn":"x*log10(0.9)"},
 {"label":"GD, κ = 100","fn":"x*log10(0.99)"},
 {"label":"GD, κ = 100, best step: ((κ−1)/(κ+1))^k","fn":"x*log10(99/101)","style":"dashed"}],
 "caption":"On a log scale linear convergence is a straight line; its slope is set by the condition number."}
```

## Worked example

Reduce the error by \( 10^{-6} \) (\( \ln 10^6 \approx 13.8 \)).

| \( \kappa \) | factor \( 1 - 1/\kappa \) | steps \( \approx 13.8/(-\ln(1 - 1/\kappa)) \) |
|---|---|---|
| 10 | 0.9 | \( 13.8/0.105 \approx 131 \) |
| 100 | 0.99 | \( 13.8/0.01005 \approx 1{,}375 \) |
| 1000 | 0.999 | \( \approx 13{,}800 \) |

Steps scale linearly with \( \kappa \). Standardising features (zero mean, unit variance) often cuts \( \kappa \) by orders of magnitude for linear models, which is why it is the first thing to do (LeCun, Bottou, Orr and Müller, "Efficient BackProp", 1998).

> [!TRY] Steps to converge vs condition number
> ```python
> import numpy as np
>
> def gd_steps(kappa, eta_mult, tol=1e-6):
>     lam = np.array([1.0, kappa])                # Hessian eigenvalues: mu = 1, L = kappa
>     x = np.array([1.0, 1.0])                    # start; work in the eigenbasis: f = 0.5 * sum(lam * x^2)
>     d0 = x @ x
>     eta = eta_mult / kappa                      # eta as a multiple of 1/L
>     for k in range(1, 200_000):
>         x = x - eta * lam * x                   # gradient of f is lam * x
>         if x @ x > 1e12 * d0: return "diverged"
>         if x @ x < tol * d0: return k           # squared distance to the minimum shrank by tol
>     return "not converged"
>
> print("kappa   eta=1/L   eta=2/(L+mu)   eta=2.05/L")
> for kappa in (10, 100, 1000):
>     best = 2 * kappa / (kappa + 1)              # 2/(L+mu) expressed as a multiple of 1/L
>     print(f"{kappa:5d}  {gd_steps(kappa, 1.0)!s:>8}  {gd_steps(kappa, best)!s:>12}  {gd_steps(kappa, 2.05)!s:>10}")
> ```
> The squared distance falls by \( (1-1/\kappa)^{2} \) per step in the flat direction, so expect about \( 6.9\kappa \) steps at \( \eta = 1/L \) and roughly half that at the best step \( 2/(L+\mu) \). Just past \( 2/L \) it diverges no matter how small the excess. Add a third eigenvalue between 1 and \( \kappa \): nothing changes, because only the extremes matter.

> [!PITFALL] "Use the largest learning rate that does not diverge"
> The fastest **stable** step is set by the sharpest direction, but the slowest progress is in the flattest one. Past the optimum \( 2/(L+\mu) \), a bigger step only makes the sharp direction oscillate more. In deep learning the picture is stranger: networks train **at** the stability edge, and the sharpness adapts to the learning rate (edge-of-stability lesson).

> [!DEEP] Lower bounds, proofs, and preconditioning
> **Proof of the convex \( O(1/k) \) rate (sketch).** From the descent lemma and convexity, \( f(x_{k+1}) \le f^* + \nabla f(x_k)^\top(x_k - x^*) - \frac{1}{2L}\|\nabla f(x_k)\|^2 \). With \( x_{k+1} = x_k - \frac{1}{L}\nabla f(x_k) \), the right side equals \( f^* + \frac{L}{2}(\|x_k - x^*\|^2 - \|x_{k+1} - x^*\|^2) \). Summing over \( k \) telescopes the distances, and since \( f(x_k) \) is non-increasing, \( f(x_k) - f^* \le L\|x_0 - x^*\|^2/(2k) \).
>
> **GD is not optimal.** Nesterov's lower bound: any method whose iterates lie in the span of past gradients needs \( \Omega(\sqrt{\kappa}\ln(1/\varepsilon)) \) steps on strongly convex quadratics and has error \( \Omega(L\|x_0 - x^*\|^2/k^2) \) on smooth convex functions. GD's \( \kappa \) and \( 1/k \) are worse; accelerated methods (next-but-one lesson) match the bounds.
>
> **Preconditioning is a change of coordinates.** Running GD on \( u = P^{1/2}x \) is the update \( x \leftarrow x - \eta P^{-1}\nabla f(x) \). If \( P \approx \nabla^2 f \), the bowl becomes round (\( \kappa \approx 1 \)) and one step suffices: that is Newton's method. Adam (diagonal \( P \)), Shampoo and K-FAC (Kronecker-factored \( P \)) are cheaper approximations. BatchNorm, LayerNorm and input whitening attack \( \kappa \) from the model side.
>
> **Continuous-time view.** As \( \eta \to 0 \), GD follows the gradient flow \( \dot x = -\nabla f(x) \), along which \( \frac{d}{dt}f = -\|\nabla f\|^2 \). Finite steps deviate: backward error analysis shows GD with step \( \eta \) approximately follows the flow of the **modified loss** \( f + \frac{\eta}{4}\|\nabla f\|^2 \) (Barrett and Dherin, "Implicit gradient regularization", ICLR 2021). Large steps implicitly penalise large gradients, a first hint that the step size regularizes.
>
> **Line search.** In practice for convex problems, backtracking (Armijo) line search picks \( \eta \) adaptively without knowing \( L \) and keeps the same rates up to constants.

> [!REMEMBER]
> - Stability needs \( \eta < 2/L \); \( \eta = 1/L \) guarantees decrease \( \ge \|\nabla f\|^2/(2L) \) per step.
> - Rates: convex \( O(L R^2/k) \); strongly convex linear \( (1 - 1/\kappa)^k \), i.e. \( O(\kappa\log(1/\varepsilon)) \) steps; non-convex \( \min\|\nabla f\|^2 = O(1/T) \).
> - Condition number = conflict between sharp and flat directions; normalization and preconditioning reduce it.

### Check yourself
- On a quadratic, what multiplies the \( i \)-th eigen-coordinate each GD step? :: \( 1 - \eta\lambda_i \), where \( \lambda_i \) is that eigenvalue of the Hessian.
- What step size range keeps GD stable on an \( L \)-smooth quadratic? :: \( 0 < \eta < 2/L \).
- How many steps to gain a factor \( \varepsilon \) with strong convexity at \( \eta = 1/L \)? :: About \( \kappa\ln(1/\varepsilon) \).
- What does the descent lemma say at \( \eta = 1/L \)? :: \( f(x_{k+1}) \le f(x_k) - \|\nabla f(x_k)\|^2/(2L) \).
- What does the non-convex GD guarantee actually promise? :: Only a point with small gradient norm (\( O(1/\sqrt{T}) \)), which may be a saddle, not a minimum.

### Flashcards
- GD stability limit :: \( \eta < 2/L \); beyond it the sharpest direction diverges.
- GD rate, strongly convex :: \( \|x_k - x^*\|^2 \le (1 - \mu/L)^k\|x_0 - x^*\|^2 \).
- GD rate, convex smooth :: \( f(x_k) - f^* \le L\|x_0 - x^*\|^2/(2k) \).
- Best constant step on a quadratic :: \( \eta = 2/(L+\mu) \), contraction \( (\kappa-1)/(\kappa+1) \).
- Descent lemma :: \( f(x - \eta\nabla f) \le f(x) - \eta(1 - L\eta/2)\|\nabla f\|^2 \).
- Nesterov lower bound :: First-order methods need \( \Omega(\sqrt{\kappa}\log(1/\varepsilon)) \) steps; GD's \( \kappa \) is suboptimal.
- Implicit gradient regularization :: GD with step \( \eta \) follows the flow of \( f + \frac{\eta}{4}\|\nabla f\|^2 \).

# Stochastic gradient descent: noise, learning rates and batch size
<!-- mins: 17 | tags: optimization, sgd, learning-rate, batch-size, gradient-noise-scale -->

> [!TLDR]
> SGD replaces the full gradient with an unbiased estimate from a mini-batch: each step is \( n/B \) times cheaper but noisy. With a constant learning rate SGD converges fast to a **noise ball** whose size scales with \( \eta \sigma^2 / B \); to go further you must decay \( \eta \) (rates \( O(1/\sqrt{T}) \) convex, \( O(1/T) \) strongly convex). Larger batches reduce noise, but only help up to the **critical batch size** set by the **gradient noise scale** \( B_{\text{noise}} \approx \mathrm{tr}(\Sigma)/\|G\|^2 \); beyond it you waste examples.

> [!DEF] Stochastic gradient descent (SGD)
> Gradient descent that, at each step, estimates the gradient from a small random subset of the training examples instead of the whole dataset. Each step is far cheaper but noisy; on average the estimate equals the true gradient.

> [!DEF] Mini-batch
> The small random subset of training examples, of size \( B \) (the batch size), used to compute one stochastic gradient estimate and one parameter update.

> [!DEF] Gradient noise scale
> A measure of how noisy per-example gradients are relative to the true gradient: roughly the total variance of per-example gradients divided by the squared length of the true gradient, \( \mathrm{tr}(\Sigma)/\|G\|^2 \). It predicts the useful batch size.

> [!DEF] Critical batch size
> The batch size beyond which larger batches stop meaningfully reducing the number of optimizer steps needed, so the extra examples per step are mostly wasted compute. It is approximately the gradient noise scale.

## The problem

Full-batch GD on a billion-token dataset computes a billion per-example gradients for **one** step. That is absurd when the first thousand examples already point roughly the right way. But using a sample makes each step random, and randomness changes everything: when to stop, how to set the learning rate, how big a batch to use, and even which minimum you land in.

## The intuition

```diagram
{"type":"plot","title":"The batch-size trade-off (McCandlish et al., 2018)","x":[-2,2],"y":[0,2.2],"xlabel":"log10 (B / B_noise)","ylabel":"log10 (cost / minimum cost)","series":[
 {"label":"optimizer steps needed: S/S_min = 1 + B_noise/B","fn":"log10(1+pow(10,-x))"},
 {"label":"examples processed: E/E_min = 1 + B/B_noise","fn":"log10(1+pow(10,x))"}],
 "marks":[{"x":0,"label":"B = B_noise (critical)"}],
 "caption":"Below the critical batch, doubling B halves the steps for free (perfect scaling). Above it, steps barely fall while data and compute keep rising."}
```

> [!ANALOGY]
> Asking a crowd for directions. Asking one random person (B = 1) is fast but noisy; you take small careful steps. Asking 100 people and averaging gives a reliable direction, so you can stride. Asking 100,000 people gives almost the same answer as asking 1,000, so the extra effort is wasted. The critical batch is where the crowd's average stops getting meaningfully better.

## How it works

### The model of stochastic gradients

Loss \( f(x) = \frac{1}{n}\sum_i f_i(x) \). A mini-batch gradient \( g = \frac{1}{B}\sum_{i \in \mathcal{B}} \nabla f_i(x) \) satisfies

$$
\mathbb{E}[g] = \nabla f(x) = G, \qquad \mathrm{Cov}(g) = \frac{\Sigma(x)}{B}
$$

where \( \Sigma \) is the covariance of the **per-example** gradients. Unbiased, with variance falling like \( 1/B \).

### What noise does to convergence

Run the descent lemma with \( g \) instead of \( G \). The noise adds a term \( \frac{L\eta^2}{2}\mathbb{E}\|g - G\|^2 = \frac{L\eta^2}{2}\frac{\mathrm{tr}\,\Sigma}{B} \) per step. For a \( \mu \)-strongly convex, \( L \)-smooth \( f \) and constant \( \eta \le 1/L \), with \( \sigma^2 = \mathrm{tr}\,\Sigma \):

$$
\mathbb{E}[f(x_t)] - f^* \le (1 - \eta\mu)^t\big(f(x_0) - f^*\big) + \frac{\eta L \sigma^2}{2\mu B}
$$

> [!DEF] Learning-rate decay
> A schedule that lowers the learning rate as training proceeds, so early large steps make fast progress and later small steps let the noisy iterates settle closer to a minimum.
> *Example:* cosine decay from \( 3\times10^{-4} \) to near 0 over a training run.

The first term is GD's linear convergence; the second is the **noise floor**. Halving \( \eta \) halves the floor but slows the approach. This is the whole logic of learning-rate decay: big steps to get close fast, then small steps to settle.

> [!KEY] The classic rates
> - Robbins–Monro (1951): \( \eta_t \to 0 \) with \( \sum_t \eta_t = \infty \) (can reach anywhere) and \( \sum_t \eta_t^2 < \infty \) (noise eventually averages out) guarantees convergence.
> - Convex, gradients bounded by \( G_{\max} \), domain radius \( R \): with \( \eta = R/(G_{\max}\sqrt{T}) \) and iterate averaging, \( \mathbb{E}f(\bar x_T) - f^* \le R G_{\max}/\sqrt{T} \).
> - \( \mu \)-strongly convex: \( \eta_t \propto 1/(\mu t) \) with suitable averaging gives \( O(G_{\max}^2/(\mu T)) \).
> - Non-convex, \( L \)-smooth (Ghadimi and Lan, 2013): \( \min_t \mathbb{E}\|\nabla f(x_t)\|^2 = O(1/\sqrt{T}) \).
>
> These are **minimax optimal** for first-order stochastic methods: no algorithm using only noisy gradients can beat them in the worst case (Nemirovski and Yudin, 1983).

### The gradient noise scale and critical batch size

McCandlish, Kaplan, Amodei et al. ("An Empirical Model of Large-Batch Training", 2018) analyse one step on a local quadratic model with Hessian \( H \). The best learning rate and the best loss improvement at batch size \( B \) are

$$
\eta_{\text{opt}}(B) = \frac{\eta_{\max}}{1 + B_{\text{noise}}/B}, \qquad \Delta L_{\text{opt}}(B) = \frac{\Delta L_{\max}}{1 + B_{\text{noise}}/B}, \qquad B_{\text{noise}} = \frac{\mathrm{tr}(H\Sigma)}{G^\top H G}
$$

Assuming \( H \) is roughly a multiple of the identity gives the measurable **simple noise scale** \( B_{\text{simple}} = \mathrm{tr}(\Sigma)/\|G\|^2 \): noise power over signal power. Integrating over training gives the trade-off curve in the plot, \( (S/S_{\min} - 1)(E/E_{\min} - 1) = 1 \), with the critical batch \( B_{\text{crit}} \approx B_{\text{noise}} \).

> [!DEF] Linear scaling rule
> The heuristic that when you multiply the batch size by \( k \), you should multiply the learning rate by \( k \) too, which keeps training dynamics roughly unchanged as long as the batch stays well below the critical batch size.

- For \( B \ll B_{\text{noise}} \): \( \eta_{\text{opt}} \propto B \), the **linear scaling rule** (Goyal et al., "Accurate, large minibatch SGD: training ImageNet in 1 hour", 2017).
- As loss falls, \( \|G\| \) shrinks faster than \( \Sigma \), so \( B_{\text{noise}} \) **grows during training**. This is why large-batch training increases the batch over time (and why LLM runs ramp batch size).

## Worked example

Measured at some point in training: per-example gradient variance \( \mathrm{tr}\,\Sigma = 100 \), true gradient \( \|G\|^2 = 0.5 \). Then \( B_{\text{noise}} \approx 100/0.5 = 200 \).

| Batch \( B \) | steps vs minimum \( 1 + 200/B \) | examples vs minimum \( 1 + B/200 \) |
|---|---|---|
| 20 | 11.0x | 1.1x |
| 200 | 2.0x | 2.0x |
| 2,000 | 1.1x | 11.0x |

Batch 20 is data-efficient but needs 11x the steps (slow wall-clock). Batch 2,000 finishes in nearly the minimum number of steps but burns 11x the data and compute. Batch around \( B_{\text{noise}} \) is the balanced choice.

> [!TRY] Measure the noise scale and find the critical batch
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> n, d = 4000, 50
> X = rng.standard_normal((n, d))                         # (n, d)
> y = X @ rng.standard_normal(d) + rng.standard_normal(n) # linear truth + unit label noise
> w_star = np.linalg.lstsq(X, y, rcond=None)[0]
> H = X.T @ X / n                                         # Hessian of 0.5 * mean squared error
> gap = lambda w: 0.5 * (w - w_star) @ H @ (w - w_star)   # f(w) - f*, exact for a quadratic
>
> def noise_scale(w):
>     g_i = X * (X @ w - y)[:, None]                      # (n, d) per-example gradients
>     G = g_i.mean(axis=0)
>     return g_i.var(axis=0).sum() / (G @ G)              # B_simple = tr(Sigma) / |G|^2
>
> def steps_to(target, B, lr, max_steps=5000):
>     w = np.zeros(d)
>     for t in range(1, max_steps + 1):
>         idx = rng.integers(0, n, B)
>         w -= lr * X[idx].T @ (X[idx] @ w - y[idx]) / B  # mini-batch SGD step
>         g = gap(w)
>         if not np.isfinite(g) or g > 1e6: return None   # diverged
>         if g < target: return t
>     return None
>
> print(f"B_simple at w=0: {noise_scale(np.zeros(d)):.0f}   near w*: {noise_scale(w_star + 0.05):.0f}")
> print("batch  best_lr  steps  examples")
> for B in (1, 4, 16, 64, 256, 1024):
>     runs = [(steps_to(0.25, B, lr) or 10**9, lr) for lr in 0.003 * 2.0 ** np.arange(10)]
>     steps, lr = min(runs)                               # tune the learning rate per batch size
>     print(f"{B:5d}  {lr:7.3f}  {steps:5d}  {steps * B:8d}")
> ```
> Steps fall about 4x per 4x batch at small \( B \) while examples stay nearly flat (perfect scaling; the best lr grows roughly linearly with \( B \)). Beyond roughly 64 to 256 the steps stop falling and examples explode. The noise scale is about 50 at initialisation and over 400 near the optimum: the critical batch grows as training proceeds, and a lower loss target would push it further.

> [!PITFALL] "Large batches generalize worse"
> Keskar et al. (2017) reported a generalization gap for large batches, but much of it disappears when the learning rate is scaled, warmup is used and training runs for the same number of **epochs** or long enough (Goyal et al., 2017; Hoffer, Hubara and Soudry, "Train longer, generalize better", 2017; Shallue et al., "Measuring the effects of data parallelism on neural network training", 2019). Past the critical batch the real cost is efficiency, not necessarily accuracy.

> [!DEEP] SDE view, temperature, and the implicit bias of noise
> **SGD as a stochastic differential equation.** For small \( \eta \), SGD is approximated by \( dx = -\nabla f(x)\,dt + \sqrt{\eta\,\Sigma(x)/B}\;dW_t \) (Li, Tai and E, 2017; Mandt, Hoffman and Blei, 2017). The noise strength is set by the **temperature** \( \eta/B \): doubling both \( \eta \) and \( B \) gives approximately the same dynamics per epoch, which is the linear scaling rule again. For Adam-like methods the analogous rule is closer to square-root scaling \( \eta \propto \sqrt{B} \) (Malladi, Lyu, Panigrahi and Arora, NeurIPS 2022).
>
> **Stationary distribution.** On a quadratic with isotropic noise, constant-step SGD samples from a Gaussian around the minimum with covariance roughly \( \frac{\eta}{2B}\Sigma H^{-1} \) (exactly solvable Ornstein–Uhlenbeck process). Mandt et al. used this to treat constant-step SGD as approximate Bayesian inference.
>
> **Implicit regularization of SGD.** Smith, Dherin, Barrett and De ("On the origin of implicit regularization in stochastic gradient descent", ICLR 2021) extend backward error analysis: SGD with small \( \eta \) follows the gradient flow of \( f(x) + \frac{\eta}{4m}\sum_{k}\|\nabla \hat f_k(x)\|^2 \) over the \( m \) mini-batches \( \hat f_k \) of an epoch, i.e. it penalises the **per-batch** gradient norms, which includes the gradient variance. Smaller batches (at fixed \( \eta \)) mean a stronger penalty, one mechanistic story for why noise can help generalization.
>
> **Noise is not Gaussian or isotropic.** Gradient noise in deep nets is concentrated in the top Hessian directions (\( \Sigma \approx \) a multiple of \( H \) near minima for log-likelihood losses, because the Fisher equals the Hessian of the expected negative log-likelihood at the optimum), and has heavy tails in some settings (Simsekli, Sagun and Gürbüzbalaban, 2019). The SDE picture is a useful approximation, not a theorem about large learning rates.
>
> **Variance reduction.** For finite sums, SVRG (Johnson and Zhang, 2013) and SAGA (Defazio, Bach, Lacoste-Julien, 2014) use stored or periodic full gradients to cancel noise and recover a linear rate with \( O((n + \kappa)\ln(1/\varepsilon)) \) gradient evaluations. They rarely help deep learning, where the noise also plays a regularizing role and data is effectively infinite.

> [!REMEMBER]
> - Constant-step SGD converges linearly to a noise floor \( \propto \eta\sigma^2/(\mu B) \); decay \( \eta \) to go below it.
> - Rates: \( O(1/\sqrt{T}) \) convex, \( O(1/T) \) strongly convex, \( O(1/\sqrt{T}) \) for \( \|\nabla f\|^2 \) non-convex, all minimax optimal.
> - Critical batch \( \approx B_{\text{noise}} = \mathrm{tr}(\Sigma)/\|G\|^2 \): below it scale \( \eta \propto B \) for free speedups; above it you waste compute. It grows as loss falls.

### Check yourself
- Why does constant-step SGD not converge to the exact minimum? :: The gradient noise keeps kicking the iterate; it settles into a noise ball of size proportional to \( \eta\sigma^2/B \).
- State the Robbins–Monro conditions and what each ensures. :: \( \sum\eta_t = \infty \) so the iterates can travel any distance; \( \sum\eta_t^2 < \infty \) so accumulated noise stays finite.
- What is the simple gradient noise scale? :: \( B_{\text{simple}} = \mathrm{tr}(\Sigma)/\|G\|^2 \), per-example gradient variance over squared true gradient.
- What happens to steps and examples when \( B \gg B_{\text{noise}} \)? :: Steps approach their minimum and stop falling; examples processed grow linearly with \( B \).
- Why does the critical batch size grow during training? :: As loss falls the true gradient shrinks faster than the per-example noise, so the noise-to-signal ratio rises.

### Flashcards
- Mini-batch gradient covariance :: \( \Sigma/B \): per-example covariance divided by batch size.
- SGD noise floor (strongly convex, constant \( \eta \)) :: \( \eta L\sigma^2/(2\mu B) \).
- SGD convex rate :: \( O(RG/\sqrt{T}) \) with averaging and \( \eta \propto 1/\sqrt{T} \).
- Gradient noise scale :: \( B_{\text{noise}} = \mathrm{tr}(H\Sigma)/(G^\top HG) \); simple version \( \mathrm{tr}\Sigma/\|G\|^2 \).
- Steps-examples trade-off :: \( (S/S_{\min} - 1)(E/E_{\min} - 1) = 1 \); critical batch \( \approx B_{\text{noise}} \).
- Linear scaling rule :: For \( B \ll B_{\text{noise}} \), scale learning rate proportionally to batch size (Goyal et al. 2017).
- SGD temperature :: \( \eta/B \) sets the noise strength in the SDE approximation.
- SGD implicit regularizer :: Penalises per-mini-batch gradient norms, \( \frac{\eta}{4m}\sum_k\|\nabla\hat f_k\|^2 \) (Smith et al. 2021).

# Momentum, Nesterov and Adam: what is guaranteed and what fails
<!-- mins: 18 | tags: optimization, momentum, nesterov, adam, adamw -->

> [!TLDR]
> Momentum reuses past gradients so progress accumulates along the flat valley floor while oscillations across it cancel. That cuts the step count from \( O(\kappa\log(1/\varepsilon)) \) to \( O(\sqrt{\kappa}\log(1/\varepsilon)) \), which is provably optimal (Polyak 1964 on quadratics, Nesterov 1983 for all smooth convex functions). **Adam** adds a per-coordinate step normalisation; it is the default for transformers, yet its original convergence proof was wrong, it can provably fail when \( \beta_2 \) is small, and plain L2 regularization inside it does not act like weight decay, which is why **AdamW** exists.

> [!DEF] Momentum (optimization)
> A modification of gradient descent that keeps a running "velocity", a decaying sum of past gradient steps, and moves along it, so consistent directions build up speed while back-and-forth oscillations cancel.

> [!DEF] Nesterov accelerated gradient (NAG)
> A momentum method that evaluates the gradient at the point the momentum is about to carry you to (a look-ahead), rather than at the current point. It achieves the fastest possible worst-case rate for smooth convex problems among gradient methods.

> [!DEF] Adam (optimizer)
> An adaptive optimizer that combines momentum (a running average of gradients) with a per-parameter step size set by dividing by the square root of a running average of squared gradients, plus a correction for the zero initialization of both averages.

## The problem

The gradient descent lesson ended with a gap: GD needs about \( \kappa\ln(1/\varepsilon) \) steps, but Nesterov's lower bound says a first-order method could need only about \( \sqrt{\kappa}\ln(1/\varepsilon) \). At \( \kappa = 10^4 \) that is the difference between 10,000 steps and 100.

Deep networks add a second problem: different parameters (embeddings, attention logits, layer norms) have gradients differing by orders of magnitude, so no single learning rate suits all of them. Momentum attacks the first problem; Adam attacks the second.

## The intuition

Step through 12 iterations on \( f = \frac{1}{2}(x_1^2 + 20x_2^2) \) (\( \kappa = 20 \)), all starting at \( (-4, 1.5) \).

```diagram
{"type":"plot","title":"12 steps on a κ = 20 bowl","x":[-4.5,0.5],"y":[-3,3],"xlabel":"x1 (flat direction)","ylabel":"x2 (steep direction)",
 "series":[{"label":"GD, η = 1/L","points":[[-4,1.5],[-3.8,0],[-3.61,0],[-3.43,0],[-3.26,0],[-3.1,0],[-2.94,0],[-2.79,0],[-2.65,0],[-2.52,0],[-2.39,0],[-2.28,0],[-2.16,0]],"kind":"line"},
  {"fn":"sqrt(max(0,(61-x*x)/20))","style":"dashed"},{"fn":"-sqrt(max(0,(61-x*x)/20))","style":"dashed"}],
 "marks":[{"at":[0,0],"label":"min"}],
 "steps":[
  {"series":[{"label":"GD, η = 1/L","points":[[-4,1.5],[-3.8,0],[-3.61,0],[-3.43,0],[-3.26,0],[-3.1,0],[-2.94,0],[-2.79,0],[-2.65,0],[-2.52,0],[-2.39,0],[-2.28,0],[-2.16,0]],"kind":"line"},{"fn":"sqrt(max(0,(61-x*x)/20))","style":"dashed"},{"fn":"-sqrt(max(0,(61-x*x)/20))","style":"dashed"}],"note":"GD with η = 1/L kills the steep coordinate in one step, then crawls: x1 shrinks by only 1 − 1/20 = 0.95 per step and is still at −2.16."},
  {"series":[{"label":"Nesterov, η = 1/L, β = 0.63","points":[[-4,1.5],[-3.8,0],[-3.49,0],[-3.13,0],[-2.75,0],[-2.39,0],[-2.05,0],[-1.74,0],[-1.47,0],[-1.24,0],[-1.03,0],[-0.86,0],[-0.71,0]],"kind":"line"},{"fn":"sqrt(max(0,(61-x*x)/20))","style":"dashed"},{"fn":"-sqrt(max(0,(61-x*x)/20))","style":"dashed"}],"note":"Nesterov: same step size, but velocity builds along the valley floor. After 12 steps x1 = −0.71, three times closer."},
  {"series":[{"label":"Heavy ball, tuned η and β","points":[[-4,1.5],[-3.47,-2.51],[-2.79,2.58],[-2.14,-2.26],[-1.6,1.83],[-1.16,-1.42],[-0.83,1.06],[-0.59,-0.77],[-0.41,0.55],[-0.29,-0.39],[-0.2,0.28],[-0.13,-0.19],[-0.09,0.13]],"kind":"line"},{"fn":"sqrt(max(0,(61-x*x)/20))","style":"dashed"},{"fn":"-sqrt(max(0,(61-x*x)/20))","style":"dashed"}],"note":"Polyak's heavy ball with the optimal quadratic tuning zigzags hard across the valley yet contracts every direction by (√κ − 1)/(√κ + 1) ≈ 0.63 per step. Fastest of the three."}],
 "caption":"Momentum trades a little overshoot in the steep direction for a large speed-up in the flat one."}
```

> [!ANALOGY]
> A heavy ball rolling down a narrow, gently sloping gutter. Pushes across the gutter alternate in sign and cancel in the ball's velocity; the small, consistent push along the gutter adds up step after step. GD is a ball with no mass: it goes exactly where the local slope says, every time.

## How it works

### Heavy ball (Polyak, 1964)

$$
x_{k+1} = x_k - \eta\nabla f(x_k) + \beta\,(x_k - x_{k-1})
$$

Here \( \eta \) is the step size and \( \beta \in [0, 1) \) the momentum: the fraction of the previous displacement carried forward. Equivalently, velocity \( v_{k+1} = \beta v_k - \eta\nabla f(x_k) \) and \( x_{k+1} = x_k + v_{k+1} \). Under a constant gradient the velocity saturates at \( \eta/(1-\beta) \) times the gradient, so \( \beta = 0.9 \) means an effective step 10x larger along consistent directions.

On a quadratic each eigen-direction with curvature \( \lambda \) follows a two-term recurrence with characteristic equation \( z^2 - (1 + \beta - \eta\lambda)z + \beta = 0 \). When its roots are complex they have modulus exactly \( \sqrt{\beta} \), whatever \( \lambda \) is. Choose \( \eta, \beta \) so that **every** \( \lambda \in [\mu, L] \) gives complex roots and every direction contracts at the same rate:

$$
\eta = \frac{4}{(\sqrt{L} + \sqrt{\mu})^2}, \qquad \beta = \Big(\frac{\sqrt{\kappa} - 1}{\sqrt{\kappa} + 1}\Big)^2, \qquad \text{rate } \sqrt{\beta} = \frac{\sqrt{\kappa} - 1}{\sqrt{\kappa} + 1} \approx 1 - \frac{2}{\sqrt{\kappa}}
$$

### Nesterov's accelerated gradient (1983)

Evaluate the gradient at the look-ahead point the momentum is about to carry you to:

$$
y_k = x_k + \beta_k (x_k - x_{k-1}), \qquad x_{k+1} = y_k - \tfrac{1}{L}\nabla f(y_k)
$$

- Smooth convex, \( \beta_k = \frac{k-1}{k+2} \): \( f(x_k) - f^* \le \frac{2L\|x_0 - x^*\|^2}{(k+1)^2} \), an \( O(1/k^2) \) rate versus GD's \( O(1/k) \).
- \( \mu \)-strongly convex, \( \beta = \frac{\sqrt{\kappa} - 1}{\sqrt{\kappa} + 1} \): error shrinks by \( (1 - 1/\sqrt{\kappa}) \) per step.

Both match the lower bounds up to constants. Unlike heavy ball, whose tuned guarantee is only for quadratics, Nesterov's holds for **every** smooth (strongly) convex function.

> [!KEY] Momentum buys \( \sqrt{\kappa} \), not magic
> Acceleration replaces \( \kappa \) by \( \sqrt{\kappa} \) in deterministic optimization. With noisy gradients the gain shrinks: once the noise floor dominates, momentum with effective step \( \eta/(1-\beta) \) behaves much like SGD with that larger step (Kidambi et al., ICLR 2018). In deep learning momentum matters most at large batch sizes, where the problem looks more deterministic (Shallue et al., JMLR 2019; Zhang et al., NeurIPS 2019).

### Adam (Kingma and Ba, ICLR 2015)

With gradient \( g_t \), decay rates \( \beta_1, \beta_2 \) (typically 0.9 and 0.95 to 0.999) and a small \( \epsilon \):

$$
m_t = \beta_1 m_{t-1} + (1 - \beta_1) g_t, \quad v_t = \beta_2 v_{t-1} + (1 - \beta_2) g_t^2, \quad \hat m_t = \frac{m_t}{1 - \beta_1^t}, \quad \hat v_t = \frac{v_t}{1 - \beta_2^t}
$$

$$
\theta_{t+1} = \theta_t - \eta\,\frac{\hat m_t}{\sqrt{\hat v_t} + \epsilon}
$$

> [!DEF] Preconditioning
> Rescaling or rotating the gradient by a matrix before taking a step, \( x \leftarrow x - \eta P^{-1}\nabla f(x) \), so that the loss looks more like a round bowl in the new coordinates and all directions converge at similar speed.

\( m \) is momentum (an average gradient), \( v \) an average **squared** gradient per coordinate, and the hats undo the bias of initialising both at zero. Three ways to read the update:

1. **Diagonal preconditioner**: divide each coordinate by its typical gradient size. Note it uses \( \sqrt{\mathbb{E}g^2} \), not the curvature; it is not a Newton method.
2. **Smoothed sign descent**: if the gradient is consistent, \( \hat m/\sqrt{\hat v} \approx \mathrm{sign}(g) \) and every coordinate moves by about \( \eta \). If it is noisy, the ratio is small and the step shrinks automatically.
3. **Per-coordinate trust region**: \( |\Delta\theta_i| \lesssim \eta \) roughly, whatever the gradient scale. That scale invariance is why one learning rate works for embeddings and layer norms at once.

### AdamW: decoupled weight decay (Loshchilov and Hutter, ICLR 2019)

Adding \( \frac{\lambda}{2}\|\theta\|^2 \) to the loss puts \( \lambda\theta \) into \( g \), which Adam then divides by \( \sqrt{\hat v} \): weights with large gradient history are barely regularized, the opposite of what a prior should do. AdamW applies the decay outside the normalisation:

$$
\theta_{t+1} = \theta_t - \eta\Big(\frac{\hat m_t}{\sqrt{\hat v_t} + \epsilon} + \lambda\theta_t\Big)
$$

For SGD the two are identical (up to rescaling \( \lambda \)); for Adam they are different algorithms.

```diagram
{"type":"compare","title":"L2 penalty inside Adam vs AdamW","cols":[
 {"title":"Adam + L2 (coupled)","points":["Gradient becomes g + λθ","Then divided by √v per coordinate","Large-gradient weights barely decay","Decay strength tied to gradient history"],"verdict":"Not a Gaussian prior"},
 {"title":"AdamW (decoupled)","points":["Normalised step uses g only","Then subtract ηλθ directly","Every weight shrinks by the same factor","Timescale of forgetting ≈ 1/(ηλ) steps"],"verdict":"Default for transformers","hl":true}]}
```

## Worked example

**Steps to shrink the error by \( 10^{-6} \)** (\( \ln 10^6 \approx 13.8 \)) at \( \kappa = 100 \):

| Method | Contraction per step | Steps \( \approx 13.8/(-\ln \text{rate}) \) |
|---|---|---|
| GD, \( \eta = 1/L \) | \( 0.99 \) | \( \approx 1{,}375 \) |
| Nesterov | \( 1 - 1/\sqrt{100} = 0.9 \) | \( \approx 131 \) |
| Heavy ball, tuned | \( 9/11 \approx 0.818 \) | \( \approx 69 \) |

**Why bias correction matters.** First step, \( \beta_1 = 0.9 \), \( \beta_2 = 0.999 \), gradient \( g \). Without correction \( m_1 = 0.1g \), \( v_1 = 0.001g^2 \), so \( m_1/\sqrt{v_1} = 0.1/0.0316 \approx 3.16\,\mathrm{sign}(g) \): a step 3x too large, at exactly the moment the estimates are least reliable. With correction \( \hat m_1 = g \), \( \hat v_1 = g^2 \) and the step is \( \eta\,\mathrm{sign}(g) \).

> [!TRY] Acceleration in numbers
> ```python
> import numpy as np
>
> def steps(kappa, method, tol=1e-6):
>     lam = np.array([1.0, kappa])                    # Hessian eigenvalues, mu = 1, L = kappa
>     x = prev = np.ones(2)
>     sk = np.sqrt(kappa)
>     for k in range(1, 10**6):
>         if method == "gd":
>             x, prev = x - lam * x / kappa, x
>         elif method == "nesterov":
>             y = x + (sk - 1) / (sk + 1) * (x - prev)  # look-ahead point
>             x, prev = y - lam * y / kappa, x
>         else:                                         # heavy ball, optimal quadratic tuning
>             eta, beta = 4 / (sk + 1) ** 2, ((sk - 1) / (sk + 1)) ** 2
>             x, prev = x - eta * lam * x + beta * (x - prev), x
>         if np.linalg.norm(x) < tol * np.sqrt(2): return k
>
> print("kappa      GD  Nesterov  HeavyBall  sqrt(kappa)")
> for kappa in (10, 100, 1000, 10000):
>     print(f"{kappa:5d} {steps(kappa,'gd'):7d} {steps(kappa,'nesterov'):9d} {steps(kappa,'hb'):10d} {np.sqrt(kappa):12.0f}")
> ```
> GD grows like \( \kappa \), both momentum methods like \( \sqrt{\kappa} \). Now perturb: add Gaussian noise of scale 0.01 to every gradient and watch the advantage disappear once the iterates hit the noise floor.

> [!DEF] AMSGrad
> A variant of Adam that never lets the running average of squared gradients decrease (it keeps the running maximum), so per-parameter steps cannot suddenly grow; this repairs Adam's known convergence counterexamples.

> [!TRY] Adam can converge to the worst point
> ```python
> import numpy as np
> # Online problem in the spirit of Reddi, Kale and Kumar (ICLR 2018), on x in [-1, 1]:
> # gradient is C on every 3rd step and -1 otherwise. Average loss (C - 2)/3 * x is minimised at x = -1.
> C = 10.0
> def run(beta2, amsgrad=False, T=30_000, lr=0.1, eps=1e-8):
>     x, v, vmax = 0.0, 0.0, 0.0
>     for t in range(1, T + 1):
>         g = C if t % 3 == 1 else -1.0
>         v = beta2 * v + (1 - beta2) * g * g          # second moment, beta1 = 0 for clarity
>         vmax = max(vmax, v)                           # AMSGrad: never let the denominator shrink
>         denom = np.sqrt(vmax if amsgrad else v) + eps
>         x = np.clip(x - lr / np.sqrt(t) * g / denom, -1, 1)
>     return x
> for b2 in (0.0, 0.01, 0.1, 0.3, 0.9, 0.999):
>     print(f"beta2={b2:<6} Adam x_T = {run(b2):+.3f}   AMSGrad x_T = {run(b2, True):+.3f}")
> ```
> With small \( \beta_2 \), \( v \) forgets the rare large gradient within a step or two, so that gradient gets normalised down to the same step as the frequent small ones and the wrong direction wins two votes to one: Adam ends at \( x = +1 \), the **maximum** of the average loss. AMSGrad's non-decreasing denominator fixes it, and so does a large \( \beta_2 \) on this problem.

> [!PITFALL] "Adam is just a better SGD; use the same weight decay and schedule"
> Adam's learning rate is in units of parameter change per step, SGD's in parameter change per unit gradient, so the numbers do not transfer. L2 regularization and weight decay differ under Adam. And Adam with the default \( \beta_2 = 0.999 \) on large transformers is prone to loss spikes; GPT-3 (Brown et al., 2020) and most LLM recipes since use \( \beta_2 = 0.95 \) so that \( v \) tracks sudden gradient growth faster.

> [!DEEP] Proofs, failures, and why transformers need Adam
> **The broken proof.** Kingma and Ba's regret analysis contained an error: it implicitly needs \( \sqrt{v_t}/\eta_t \) to be non-decreasing. Reddi, Kale and Kumar ("On the convergence of Adam and beyond", ICLR 2018, best paper) built online and stochastic problems where Adam converges to the worst point for **any** \( \beta_1 < \sqrt{\beta_2} \), by choosing the problem after the hyperparameters. AMSGrad keeps \( \hat v_t = \max(\hat v_{t-1}, v_t) \) and restores an \( O(\sqrt{T}) \) regret.
>
> **But the order of quantifiers matters.** Zhang, Chen, Shi, Sun and Luo ("Adam can converge without any modification on update rules", NeurIPS 2022) fix the problem first: for \( \beta_2 \) close enough to 1 (and \( \beta_1 < \sqrt{\beta_2} \)), Adam converges to a neighbourhood of a stationary point whose size depends on the gradient noise. Défossez, Bottou, Bach and Usunier (TMLR 2022) give a simple \( O(\ln T/\sqrt{T}) \) non-convex bound for Adam and Adagrad under bounded gradients. Practice uses \( \beta_2 \in [0.95, 0.999] \), the regime where these results apply.
>
> **Adagrad** (Duchi, Hazan and Singer, JMLR 2011) is the provable ancestor: \( v \) is the **sum** of squared gradients, giving regret bounds that adapt to sparse features. Its step size decays forever; RMSProp (Tieleman and Hinton, 2012) and Adam replace the sum by an exponential average.
>
> **Why Adam beats SGD on transformers.** Not mainly gradient noise: Kunstner et al. (ICLR 2023) show the gap persists in full-batch training and that sign descent with momentum closes most of it. Proposed causes include heavy-tailed class (token) imbalance, where rare tokens' gradients are tiny and per-coordinate normalisation rescues them (Kunstner et al., 2024), and block-heterogeneous Hessians across parameter types, which one global learning rate cannot fit (Zhang et al., "Why transformers need Adam: a Hessian perspective", 2024).
>
> **Warmup.** Early on, \( v \) is estimated from few samples and the loss is sharp; RAdam (Liu et al., ICLR 2020) attributes warmup's benefit to the variance of the adaptive learning rate, while Gilmer et al. (ICLR 2022) show warmup lets training move to flatter regions before taking large steps. Both stories agree on the advice.
>
> **Weight decay as a timescale.** With AdamW the weights are an exponential moving average of recent updates with time constant roughly \( 1/(\eta\lambda) \) steps; Wang and Aitchison (2024) argue this timescale, not \( \lambda \) itself, should be held fixed as model and data scale.
>
> **The frontier.** Lion (Chen et al., 2023) uses the sign of an interpolated momentum, halving optimizer memory. Muon (Jordan et al., 2024) orthogonalises the momentum of each weight matrix with a few Newton–Schulz iterations, i.e. replaces \( G = U S V^\top \) by \( U V^\top \); Moonshot used a stabilised variant for the 1T-parameter Kimi K2 (2025). Schedule-free AdamW (Defazio et al., 2024) removes the need to know the run length. In the AlgoPerf benchmark (2024), a Shampoo variant won the externally tuned track; the next lesson explains Shampoo.

> [!REMEMBER]
> - Momentum turns \( \kappa \) into \( \sqrt{\kappa} \): Nesterov is optimal for smooth convex problems; heavy ball's tuned rate is only guaranteed on quadratics.
> - Adam = momentum + per-coordinate normalisation by \( \sqrt{\mathbb{E}g^2} \) + bias correction; think "sign descent with a noise-aware brake".
> - Adam can provably fail with small \( \beta_2 \); with \( \beta_2 \) near 1 it converges to a neighbourhood. Use AdamW, not L2, for decay.

### Check yourself
- Why does momentum accelerate progress in a narrow valley? :: Gradient components along the valley floor are consistent and accumulate in the velocity, while across-valley components alternate in sign and cancel.
- What rates do GD and Nesterov achieve on smooth convex problems? :: GD \( O(1/k) \), Nesterov \( O(1/k^2) \), which matches the first-order lower bound.
- What does Adam's update look like when gradients are consistent and noise-free? :: \( \hat m/\sqrt{\hat v} \approx \mathrm{sign}(g) \), so each coordinate moves by about \( \eta \): sign descent.
- Why is L2 regularization inside Adam not weight decay? :: The penalty gradient \( \lambda\theta \) is divided by \( \sqrt{\hat v} \), so parameters with large gradients get almost no decay.
- How did Reddi et al. make Adam fail, and what fixes it? :: Rare large gradients are forgotten by a short \( v \) average so frequent small wrong-direction gradients dominate; AMSGrad's non-decreasing \( v \) or a larger \( \beta_2 \) fixes it.

### Flashcards
- Heavy ball update :: \( x_{k+1} = x_k - \eta\nabla f(x_k) + \beta(x_k - x_{k-1}) \).
- Nesterov update :: Gradient at the look-ahead \( y_k = x_k + \beta(x_k - x_{k-1}) \), then \( x_{k+1} = y_k - \eta\nabla f(y_k) \).
- Accelerated strongly convex rate :: \( (1 - 1/\sqrt{\kappa})^k \), i.e. \( O(\sqrt{\kappa}\log(1/\varepsilon)) \) steps.
- Momentum effective step :: \( \eta/(1-\beta) \) along a constant gradient; \( \beta = 0.9 \) gives 10x.
- Adam bias correction :: Divide \( m_t \) by \( 1-\beta_1^t \) and \( v_t \) by \( 1-\beta_2^t \) to undo zero initialisation.
- AdamW :: \( \theta \leftarrow \theta - \eta(\hat m/(\sqrt{\hat v}+\epsilon) + \lambda\theta) \): decay outside the normalisation.
- AMSGrad :: Adam with \( \hat v_t = \max(\hat v_{t-1}, v_t) \) so the per-coordinate step never grows.
- Typical LLM Adam betas :: \( \beta_1 = 0.9 \), \( \beta_2 = 0.95 \) for stability against loss spikes.

# Constrained optimization: Lagrangians, KKT and duality (with the SVM dual)
<!-- mins: 18 | tags: optimization, lagrangian, kkt, duality, svm, convex -->

> [!TLDR]
> To minimise \( f \) subject to constraints, add each constraint to the objective with a price \( \lambda_i \ge 0 \) (the **Lagrangian**). Minimising over \( x \) for fixed prices gives the **dual function**, which is always a lower bound on the optimum (**weak duality**); for convex problems with a strictly feasible point the best lower bound is exact (**strong duality**, Slater). The optimum is then characterised by the four **KKT conditions**. The SVM dual, the kernel trick, support vectors, the closed-form RLHF policy and the natural gradient all fall out of this one machine.

> [!DEF] Lagrangian
> A function that folds the constraints of an optimization problem into its objective by adding each constraint multiplied by a "price" variable (a Lagrange multiplier), so the constrained problem can be studied as an unconstrained one.

> [!DEF] Lagrange multiplier
> The price variable attached to one constraint in a Lagrangian. At the optimum it measures how much the best objective value would improve if that constraint were loosened by one unit (its shadow price).

> [!DEF] Dual problem (Lagrangian duality)
> The companion optimization problem obtained by minimizing the Lagrangian over the original variables and then maximizing over the multipliers. Its value is always a lower bound on the original (primal) minimum, and equals it under mild conditions for convex problems.

> [!DEF] Karush-Kuhn-Tucker conditions (KKT conditions)
> Four conditions that characterize an optimum of a constrained problem: zero gradient of the Lagrangian (stationarity), all constraints satisfied, non-negative multipliers for inequality constraints, and a zero multiplier on every constraint that is not tight (complementary slackness).

## The problem

Real objectives come with constraints: margins in an SVM, a KL budget in TRPO and RLHF, probabilities that must sum to 1 in maximum entropy, a trust region in second-order methods. Gradient descent alone does not know about them.

Duality also gives you something gradient descent never does: a **certificate**. A dual-feasible point proves "no solution can be better than this", so you know how far from optimal you are without knowing the optimum.

## The intuition

Minimise \( x^2 + y^2 \) (distance to the origin squared) subject to \( x + y \ge 1 \).

```diagram
{"type":"plot","title":"Minimise x² + y² subject to x + y ≥ 1","x":[-0.5,1.5],"y":[-0.5,1.5],"xlabel":"x","ylabel":"y",
 "series":[{"label":"constraint boundary x + y = 1","fn":"1-x"},
  {"label":"level set x² + y² = 0.5 (optimal)","fn":"sqrt(max(0,0.5-x*x))"},
  {"fn":"-sqrt(max(0,0.5-x*x))","style":"dashed"},
  {"label":"level set x² + y² = 0.2 (infeasible)","fn":"sqrt(max(0,0.2-x*x))","style":"dashed"},
  {"fn":"-sqrt(max(0,0.2-x*x))","style":"dashed"}],
 "marks":[{"at":[0.5,0.5],"label":"x* = (½, ½), λ* = 1"}],
 "caption":"Grow the level sets until one first touches the feasible region. At the touching point the objective's gradient is parallel to the constraint's normal: ∇f = λ ∇(x + y)."}
```

> [!ANALOGY]
> A constraint is a rule you may break for a fee. The multiplier \( \lambda \) is the fee per unit of violation. Set the fee too low and the unconstrained optimiser cheats; set it right and cheating stops paying. That "right fee" is the **shadow price**: how much the optimal value would improve if the rule were relaxed by one unit.

## How it works

### The Lagrangian and the dual

Standard form (Boyd and Vandenberghe, *Convex Optimization*, ch. 5):

$$
\min_x f_0(x) \quad \text{s.t.}\quad f_i(x) \le 0\ (i = 1..m), \qquad h_j(x) = 0\ (j = 1..p)
$$

$$
\mathcal{L}(x, \lambda, \nu) = f_0(x) + \sum_i \lambda_i f_i(x) + \sum_j \nu_j h_j(x), \qquad g(\lambda, \nu) = \inf_x \mathcal{L}(x, \lambda, \nu)
$$

\( f_0 \) is the objective, \( f_i \) inequality constraints, \( h_j \) equality constraints, \( \lambda_i \ge 0 \) and \( \nu_j \) (any sign) their multipliers, \( g \) the **dual function**. Let \( p^* \) be the primal optimum.

> [!DEF] Slater's condition
> A simple check that guarantees strong duality (no gap between primal and dual optima) for a convex problem: there exists a point that satisfies every non-affine inequality constraint strictly, with room to spare.

- **Weak duality**, always: for any feasible \( x \) and \( \lambda \ge 0 \), \( \mathcal{L}(x, \lambda, \nu) \le f_0(x) \) because the added terms are \( \le 0 \). So \( g(\lambda, \nu) \le p^* \), and the dual optimum \( d^* = \max_{\lambda \ge 0, \nu} g \le p^* \).
- \( g \) is **concave even if the problem is not convex**: it is a pointwise infimum of functions affine in \( (\lambda, \nu) \).
- **Strong duality** \( d^* = p^* \) holds for convex problems (convex \( f_0, f_i \), affine \( h_j \)) under **Slater's condition**: some \( x \) satisfies every non-affine inequality strictly.

```diagram
{"type":"flow","title":"From primal to dual","gap":[172,90],"nodes":[
 {"id":"p","label":"Primal","sub":"min f0 s.t. constraints","col":0,"row":0},
 {"id":"l","label":"Lagrangian","sub":"f0 + Σ λi fi + Σ νj hj","col":1,"row":0},
 {"id":"g","label":"Dual function g(λ, ν)","sub":"inf over x: concave","col":2,"row":0},
 {"id":"d","label":"Dual problem","sub":"max g s.t. λ ≥ 0","col":2,"row":1,"hl":true},
 {"id":"c","label":"Certificate","sub":"g(λ, ν) ≤ p* for any λ ≥ 0","col":1,"row":1}],
 "edges":[{"from":"p","to":"l","label":"price constraints"},{"from":"l","to":"g","label":"minimise x"},{"from":"g","to":"d","label":"best bound"},{"from":"d","to":"c","label":"weak duality","style":"dashed"}],
 "caption":"The dual is always a concave maximisation that lower-bounds the primal; Slater makes the bound tight."}
```

### The KKT conditions

If strong duality holds and \( x^*, (\lambda^*, \nu^*) \) are primal and dual optimal (differentiable case), then:

1. **Stationarity**: \( \nabla f_0(x^*) + \sum_i \lambda_i^* \nabla f_i(x^*) + \sum_j \nu_j^* \nabla h_j(x^*) = 0 \).
2. **Primal feasibility**: \( f_i(x^*) \le 0 \), \( h_j(x^*) = 0 \).
3. **Dual feasibility**: \( \lambda^* \ge 0 \).
4. **Complementary slackness**: \( \lambda_i^* f_i(x^*) = 0 \): a constraint that is not tight has zero price; a positive price means the constraint is tight.

For convex problems the KKT conditions are also **sufficient**: any point satisfying them is optimal. For non-convex problems they are necessary only under a constraint qualification, and only identify candidates.

> [!KEY]
> Stationarity says the objective's pull is balanced by the constraints' push. Complementary slackness says only the constraints that actually bind can push. Everything else about KKT is bookkeeping.

### The SVM dual

> [!DEF] Support vector machine (SVM)
> A linear classifier trained to separate two classes with the widest possible margin, allowing some points inside the margin at a cost \( C \) each (soft margin). The solution depends only on the few training points on or inside the margin, the support vectors.

Soft-margin SVM: \( \min_{w, b, \xi} \frac{1}{2}\|w\|^2 + C\sum_i \xi_i \) s.t. \( y_i(w^\top x_i + b) \ge 1 - \xi_i \), \( \xi_i \ge 0 \). Multipliers \( \alpha_i \) (margins) and \( \mu_i \) (slacks). Stationarity in \( w, b, \xi_i \):

$$
w = \sum_i \alpha_i y_i x_i, \qquad \sum_i \alpha_i y_i = 0, \qquad \alpha_i + \mu_i = C \Rightarrow 0 \le \alpha_i \le C
$$

Substituting back eliminates \( w \) and \( \xi \):

$$
\max_{\alpha}\ \sum_i \alpha_i - \frac{1}{2}\sum_{i,j}\alpha_i\alpha_j y_i y_j\, x_i^\top x_j \quad \text{s.t.}\quad 0 \le \alpha_i \le C,\ \ \sum_i \alpha_i y_i = 0
$$

> [!DEF] Kernel trick
> Replacing every inner product \( x_i^\top x_j \) in an algorithm by a kernel function \( k(x_i, x_j) \) that equals an inner product in some (possibly infinite-dimensional) feature space, so the algorithm becomes nonlinear without ever computing those features.
> *Example:* the RBF kernel \( e^{-\|x_i - x_j\|^2/2\ell^2} \).

The data appear only through inner products \( x_i^\top x_j \): replace them by a kernel \( k(x_i, x_j) \) and you get a nonlinear SVM for free. Complementary slackness sorts the points:

```diagram
{"type":"compare","title":"Complementary slackness sorts SVM training points","cols":[
 {"title":"α = 0","points":["Margin y·f(x) ≥ 1","Correct and outside the margin","Does not affect w at all"],"verdict":"Ignorable"},
 {"title":"0 < α < C","points":["Margin exactly 1","Sits on the margin boundary","Pins down w and b"],"verdict":"Support vector","hl":true},
 {"title":"α = C","points":["Margin ≤ 1 (slack > 0)","Inside the margin or misclassified","Pushes with maximum force"],"verdict":"Bounded SV"}]}
```

## Worked example

Minimise \( x^2 + y^2 \) s.t. \( 1 - x - y \le 0 \).

- Lagrangian: \( \mathcal{L} = x^2 + y^2 + \lambda(1 - x - y) \). Stationarity: \( 2x = \lambda \), \( 2y = \lambda \).
- Dual function: plug \( x = y = \lambda/2 \): \( g(\lambda) = \lambda^2/2 + \lambda(1 - \lambda) = \lambda - \lambda^2/2 \).
- Maximise: \( g'(\lambda) = 1 - \lambda = 0 \Rightarrow \lambda^* = 1 \), \( d^* = 1/2 \).
- Primal: \( x^* = y^* = 1/2 \), \( p^* = 1/2 = d^* \). Zero duality gap (Slater holds: \( (1, 1) \) is strictly feasible).
- Complementary slackness: \( \lambda^* = 1 > 0 \) and indeed \( x^* + y^* = 1 \) is tight.
- Shadow price: with constraint \( x + y \ge 1 + \delta \), \( p^*(\delta) = (1 + \delta)^2/2 \), so \( dp^*/d\delta|_0 = 1 = \lambda^* \).

Any \( \lambda \ge 0 \) certifies a bound: \( \lambda = 0.5 \) gives \( g = 0.375 \), so before solving anything you already know \( p^* \ge 0.375 \).

> [!TRY] Solve an SVM through its dual and check KKT
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> n = 60
> y = np.where(np.arange(n) < n // 2, 1.0, -1.0)
> X = rng.standard_normal((n, 2)) + 1.3 * y[:, None]   # (n, 2) two overlapping blobs
> X = np.hstack([X, np.ones((n, 1))])                 # (n, 3) absorb the bias into w, so the dual loses sum(alpha*y)=0
> C = 1.0
> Q = (y[:, None] * y[None, :]) * (X @ X.T)            # (n, n) Q_ij = y_i y_j x_i.x_j
> alpha = np.zeros(n)
> step = 1.0 / np.linalg.eigvalsh(Q)[-1]               # 1/L for the concave dual
> for _ in range(20_000):                              # projected gradient ascent on the box [0, C]
>     alpha = np.clip(alpha + step * (1 - Q @ alpha), 0, C)
>
> w = X.T @ (alpha * y)                                # stationarity: w = sum_i alpha_i y_i x_i
> margin = y * (X @ w)
> primal = 0.5 * w @ w + C * np.maximum(0, 1 - margin).sum()
> dual = alpha.sum() - 0.5 * alpha @ Q @ alpha
> print(f"primal {primal:.5f}  dual {dual:.5f}  gap {primal - dual:.2e}")
> tol = 1e-3
> zero, mid, top = alpha < tol, (alpha > tol) & (alpha < C - tol), alpha > C - tol
> print(f"alpha=0: {zero.sum():2d} points, min margin {margin[zero].min():.3f} (should be >= 1)")
> print(f"0<a<C : {mid.sum():2d} points, margins {np.round(margin[mid], 3)} (should be 1)")
> print(f"alpha=C: {top.sum():2d} points, max margin {margin[top].max():.3f} (should be <= 1)")
> ```
> The duality gap is the optimality certificate: it shrinks to about zero, and each group of points obeys its complementary-slackness rule. Set `C = 100` and watch most bounded support vectors disappear; set `C = 0.01` and almost every point becomes one.

> [!PITFALL] "KKT points are optimal"
> Only for convex problems (where they are also necessary under Slater). For non-convex problems KKT points include saddles and local maxima, and without a constraint qualification (for example LICQ: active constraint gradients linearly independent) the true optimum might not even satisfy KKT. And a zero duality gap is not automatic: non-convex problems typically have \( d^* < p^* \).

> [!DEEP] Conjugates, minimax, interior points, and duality in modern ML
> **Fenchel conjugate view.** \( f^*(y) = \sup_x\, (y^\top x - f(x)) \) is always convex. Dual problems are built from conjugates: for \( \min_x f(x) + g(Ax) \) the dual is \( \max_u -f^*(-A^\top u) - g^*(u) \). Examples: the conjugate of \( \frac{1}{2}\|x\|^2 \) is itself; the conjugate of a norm is the indicator of the dual-norm unit ball, which is why the lasso dual is a problem over an \( \ell_\infty \) ball.
>
> **Duality as a game.** \( p^* = \inf_x \sup_{\lambda \ge 0} \mathcal{L} \) (the sup is \( +\infty \) unless \( x \) is feasible) and \( d^* = \sup_{\lambda \ge 0}\inf_x \mathcal{L} \). Weak duality is the max-min inequality; strong duality says the order of play does not matter, i.e. a saddle point exists (Sion's minimax theorem gives conditions). GANs and adversarial training are minimax problems where this fails and the order matters.
>
> **Interior-point methods** replace \( f_i \le 0 \) by a log barrier: minimise \( t f_0(x) - \sum_i \log(-f_i(x)) \). The minimiser \( x^*(t) \) traces the **central path**, and \( \lambda_i = -1/(t f_i(x^*(t))) \) is dual feasible with duality gap exactly \( m/t \). Increasing \( t \) and warm-starting Newton gives polynomial-time algorithms for LPs, QPs and SDPs.
>
> **Augmented Lagrangian and ADMM.** Adding \( \frac{\rho}{2}\|h(x)\|^2 \) to the Lagrangian and alternating primal minimisation with dual ascent \( \nu \leftarrow \nu + \rho h(x) \) is robust without strict convexity; ADMM splits it across blocks of variables (Boyd et al., "Distributed optimization and statistical learning via ADMM", 2011).
>
> **Lagrangians all over ML.** Maximum entropy subject to moment constraints gives the exponential family \( p(x) \propto \exp(\sum_k \lambda_k \phi_k(x)) \), with multipliers as natural parameters. KL-regularized RL, \( \max_\pi \mathbb{E}_\pi[r] - \beta\,\mathrm{KL}(\pi\|\pi_{\text{ref}}) \), has optimum \( \pi^*(y|x) \propto \pi_{\text{ref}}(y|x)\exp(r(x,y)/\beta) \) from the KKT conditions with a normalisation multiplier; DPO (Rafailov et al., NeurIPS 2023) inverts this formula to express the reward through the policy. TRPO's KL-constrained step and the natural gradient (next lesson) are KKT solutions of a linearised objective under a quadratic constraint. Constrained RL with learned multipliers (Lagrangian PPO) does dual ascent on \( \lambda \) during training.

> [!REMEMBER]
> - Lagrangian = objective + priced constraints; the dual function is concave and always a lower bound (weak duality).
> - Convex + Slater gives strong duality, and then KKT (stationarity, feasibility, \( \lambda \ge 0 \), complementary slackness) characterises the optimum exactly.
> - \( \lambda^* \) is the shadow price: the sensitivity of the optimum to relaxing that constraint. In the SVM dual, \( \alpha_i > 0 \) marks the support vectors.

### Check yourself
- Why is the dual function concave even for non-convex problems? :: It is an infimum over \( x \) of functions that are affine in \( (\lambda, \nu) \), and a pointwise infimum of affine functions is concave.
- State Slater's condition. :: For a convex problem, there exists a point that satisfies all non-affine inequality constraints strictly (and all equalities).
- What does complementary slackness say? :: \( \lambda_i^* f_i(x^*) = 0 \): either the constraint is tight or its multiplier is zero.
- In the SVM dual, why can we use kernels? :: The data appear only through inner products \( x_i^\top x_j \), which a kernel \( k(x_i, x_j) \) can replace.
- What does \( \lambda^* = 1 \) mean in \( \min x^2 + y^2 \) s.t. \( x + y \ge 1 \)? :: Raising the right-hand side by \( \delta \) increases the optimal value by about \( 1\cdot\delta \): the shadow price.

### Flashcards
- Lagrangian :: \( \mathcal{L}(x, \lambda, \nu) = f_0(x) + \sum_i\lambda_i f_i(x) + \sum_j \nu_j h_j(x) \), with \( \lambda \ge 0 \).
- Weak duality :: \( d^* \le p^* \) always, because priced feasible constraints only lower the objective.
- Strong duality condition :: Convex problem plus Slater (a strictly feasible point) gives \( d^* = p^* \).
- KKT conditions :: Stationarity, primal feasibility, dual feasibility \( \lambda \ge 0 \), complementary slackness \( \lambda_i f_i = 0 \).
- SVM dual :: \( \max_\alpha \sum\alpha_i - \frac{1}{2}\sum\alpha_i\alpha_j y_i y_j x_i^\top x_j \) s.t. \( 0 \le \alpha_i \le C \), \( \sum\alpha_i y_i = 0 \).
- SVM weight vector from dual :: \( w = \sum_i \alpha_i y_i x_i \); only support vectors (\( \alpha_i > 0 \)) contribute.
- Log-barrier duality gap :: On the central path at parameter \( t \), the gap is exactly \( m/t \).
- KL-regularized RL optimum :: \( \pi^* \propto \pi_{\text{ref}}\exp(r/\beta) \), the starting point of DPO.

# Second-order methods and the natural gradient: Newton, Fisher, K-FAC, Shampoo
<!-- mins: 18 | tags: optimization, newton, natural-gradient, fisher, kfac, shampoo -->

> [!TLDR]
> Newton's method divides the gradient by the curvature, \( \Delta = -H^{-1}\nabla f \), which makes it immune to the condition number and to linear reparameterization and gives **quadratic** convergence near a minimum (correct digits double every step). The **natural gradient** \( -F^{-1}\nabla L \) does the same with the Fisher information, measuring step size by how much the model's predictions change (KL) instead of how far the parameters move. Exact versions cost \( O(d^3) \); K-FAC and Shampoo make them practical with Kronecker-factored, per-layer approximations, and Adam is the crudest (diagonal) member of the family.

> [!DEF] Newton's method
> A second-order optimization method that, at each step, fits a quadratic bowl to the loss using its gradient and Hessian (curvature matrix) and jumps to that bowl's minimum: \( x \leftarrow x - H^{-1}\nabla f \).

> [!DEF] Kullback-Leibler divergence (KL divergence)
> A measure of how different a probability distribution \( q \) is from another distribution \( p \): \( \mathrm{KL}(p \Vert q) = \mathbb{E}_p[\log p - \log q] \). It is never negative, is zero only when the two match, and is not symmetric.

> [!DEF] Fisher information
> For a probabilistic model, the expected outer product of the gradient of the log-probability, with outcomes drawn from the model itself. It measures how sensitive the model's predictions are to each parameter direction and is the local curvature of the KL divergence between nearby models.

> [!DEF] Natural gradient
> The steepest-descent direction when step size is measured by how much the model's predicted distribution changes (KL divergence) rather than by how far the parameters move; it equals the ordinary gradient multiplied by the inverse Fisher information.

## The problem

GD's speed depends on \( \kappa \), and \( \kappa \) depends on how you parameterize the model. Multiply one input feature by 100 and GD on logistic regression becomes thousands of times slower, though the set of functions it can represent is identical.

Gradients are also in the wrong units. A gradient is a rate (loss per unit parameter), but you add it to a parameter. Something must convert units; GD uses a scalar \( \eta \). Second-order methods use a matrix that knows the local geometry.

## The intuition

Newton fits a quadratic bowl to the loss at the current point and jumps to the bottom of that bowl. When the loss really is close to a bowl, one jump nearly finishes the job.

> [!DEF] Quadratic convergence
> Convergence in which the new error is proportional to the square of the old one, so near the optimum the number of correct digits roughly doubles every step.

```diagram
{"type":"plot","title":"Newton on f(x) = eˣ − 2x: log10 of error","x":[0,5],"y":[-14,0.5],"xlabel":"iteration","ylabel":"log10 |x − ln 2|",
 "series":[{"label":"Newton","points":[[0,-0.16],[1,-0.51],[2,-1.37],[3,-3.05],[4,-6.4],[5,-13.1]],"kind":"line"},
  {"label":"GD, η = 0.35 (linear rate |1 − 0.35·2| = 0.3)","fn":"-0.16+x*log10(0.3)","style":"dashed"}],
 "caption":"Quadratic convergence: the exponent of the error roughly doubles each step (−1.4, −3.0, −6.4, −13.1), while a linear rate only adds a constant."}
```

> [!ANALOGY]
> Parameter space is like a Mercator map: equal distances on the map are not equal distances on the globe. GD takes equal-sized steps on the map. The natural gradient measures steps on the globe, where "distance" means how differently the model behaves, so a step near the poles of the map (sensitive parameters) is automatically shortened.

## How it works

### Newton's method

$$
x_{k+1} = x_k - \big[\nabla^2 f(x_k)\big]^{-1}\nabla f(x_k)
$$

- **Affine invariance**: if \( x = Au \) for invertible \( A \), Newton's iterates in \( u \) map exactly to those in \( x \). Scaling features does nothing to it.
- **Local quadratic convergence**: if \( \nabla^2 f \succeq \mu I \) and the Hessian is \( M \)-Lipschitz, then \( \|x_{k+1} - x^*\| \le \frac{M}{2\mu}\|x_k - x^*\|^2 \).
- **Globally** it needs care: far from the optimum the quadratic model lies. Damped Newton with backtracking line search converges globally for strongly convex functions; for **self-concordant** functions (Nesterov and Nemirovski) the total step count is bounded by a constant times \( f(x_0) - p^* \) plus \( \log\log(1/\varepsilon) \), independent of conditioning (Boyd and Vandenberghe, ch. 9).
- **Non-convex** \( f \): \( H \) can be indefinite, and Newton then moves **toward** saddle points and maxima, because it heads for any stationary point of the quadratic model.

### Gauss–Newton and the Fisher

For a loss \( \ell(z, y) \) applied to network outputs \( z = f(x; \theta) \) with Jacobian \( J = \partial z/\partial\theta \):

$$
\nabla^2_\theta \ell = J^\top \big(\nabla_z^2 \ell\big) J + \sum_k \frac{\partial \ell}{\partial z_k}\nabla^2_\theta z_k
$$

> [!DEF] Generalized Gauss-Newton matrix (GGN)
> An approximation of a network's Hessian that keeps only the curvature of the loss with respect to the network's outputs, pulled back through the network's Jacobian: \( J^\top H_\ell J \). It is always positive semidefinite for convex losses.

Dropping the second term (small near a good fit) leaves the **generalized Gauss–Newton** matrix \( G = J^\top H_\ell J \), positive semidefinite whenever \( \ell \) is convex in \( z \).

The **Fisher information** of a model \( p_\theta(y \mid x) \) is

$$
F(\theta) = \mathbb{E}_{x \sim \text{data},\ y \sim p_\theta(\cdot\mid x)}\big[\nabla_\theta \log p_\theta(y\mid x)\,\nabla_\theta \log p_\theta(y\mid x)^\top\big]
$$

Note \( y \) is sampled **from the model**, not taken from the labels. For softmax cross-entropy, logistic and Gaussian regression (exponential families with canonical links), \( F = G \) exactly (Martens, "New insights and perspectives on the natural gradient method", JMLR 2020).

### The natural gradient (Amari, 1998)

Ask for the steepest descent direction when step length is measured by the change in the model's predictions:

$$
\min_\delta\ \nabla L^\top\delta \quad \text{s.t.}\quad \mathbb{E}_x\,\mathrm{KL}\big(p_\theta \,\|\, p_{\theta+\delta}\big) \approx \tfrac{1}{2}\delta^\top F\delta \le \varepsilon
$$

The KKT stationarity condition from the previous lesson gives \( \nabla L + \lambda F\delta = 0 \), so \( \delta \propto -F^{-1}\nabla L \). It is invariant to any smooth reparameterization (to first order), because KL between predictions does not care how you name the parameters. TRPO (Schulman et al., 2015) is exactly this step for a policy.

> [!KEY]
> Newton, Gauss–Newton, natural gradient, K-FAC, Shampoo and Adam all have the form \( \theta \leftarrow \theta - \eta P^{-1}\nabla L \). They differ only in which curvature matrix \( P \) approximates and how much structure they keep.

### Making it affordable

```diagram
{"type":"stack","title":"Preconditioners, from exact to cheap","layers":[
 {"label":"Newton: full Hessian H","sub":"O(d²) memory, O(d³) solve","tag":"exact"},
 {"label":"Gauss–Newton / Fisher F","sub":"PSD; equal for canonical losses"},
 {"label":"Hessian-free: CG with Hv products","sub":"never forms H"},
 {"label":"K-FAC / Shampoo: per layer A ⊗ G","sub":"two small matrices per layer","hl":true},
 {"label":"Adam / Adagrad: diagonal √(E g²)","sub":"O(d)"},
 {"label":"SGD: P = I / η","sub":"O(d)","tag":"cheap"}],
 "caption":"Moving down trades fidelity to the curvature for cost; Kronecker factorisation is the sweet spot for large layers."}
```

> [!DEF] Kronecker product
> An operation \( A \otimes G \) that builds a large block matrix from two smaller ones by multiplying every entry of \( A \) by the whole matrix \( G \). Its inverse is \( A^{-1} \otimes G^{-1} \), so a huge matrix with this structure can be inverted cheaply.

- **Hessian-free** (Martens, ICML 2010): solve \( Hv = -\nabla L \) by conjugate gradient, using Hessian-vector products that cost about two backward passes (Pearlmutter's trick).
- **K-FAC** (Martens and Grosse, ICML 2015): a linear layer \( s = Wa \) has gradient \( \nabla_W = g\,a^\top \), with \( g = \partial\ell/\partial s \). Its Fisher block is \( \mathbb{E}[aa^\top \otimes gg^\top] \approx A \otimes G \) with \( A = \mathbb{E}[aa^\top] \), \( G = \mathbb{E}[gg^\top] \). Since \( (A \otimes G)^{-1} = A^{-1} \otimes G^{-1} \), the update is \( \Delta W = -\eta\, G^{-1}\nabla_W A^{-1} \): invert a \( d_{\text{in}} \times d_{\text{in}} \) and a \( d_{\text{out}} \times d_{\text{out}} \) matrix instead of a \( (d_{\text{in}}d_{\text{out}})^2 \) one.
- **Shampoo** (Gupta, Koren and Singer, ICML 2018): accumulate \( L = \sum_t G_tG_t^\top \), \( R = \sum_t G_t^\top G_t \) and step \( -\eta L^{-1/4} G R^{-1/4} \). With no accumulation and SVD \( G = USV^\top \) this is exactly \( UV^\top \), the orthogonalised update Muon uses (Bernstein and Newhouse, 2024).

## Worked example

Minimise \( f(x) = e^x - 2x \) (minimum at \( x^* = \ln 2 \approx 0.693147 \)). Here \( f' = e^x - 2 \), \( f'' = e^x \), so Newton is \( x \leftarrow x - 1 + 2e^{-x} \). From \( x_0 = 0 \):

| \( k \) | \( x_k \) | error \( \lvert x_k - \ln 2 \rvert \) |
|---|---|---|
| 0 | 0 | \( 6.9 \times 10^{-1} \) |
| 1 | 1 | \( 3.1 \times 10^{-1} \) |
| 2 | 0.735759 | \( 4.3 \times 10^{-2} \) |
| 3 | 0.694042 | \( 9.0 \times 10^{-4} \) |
| 4 | 0.6931476 | \( 4.0 \times 10^{-7} \) |
| 5 | 0.69314718056 | \( 8.0 \times 10^{-14} \) |

Note step 1 **overshoots** (the quadratic model at 0 is poor); after that the error is roughly squared each time, as the theorem predicts with \( M/(2\mu) \approx 1/2 \) near \( x^* \).

> [!TRY] Reparameterize a feature: GD collapses, Newton does not notice
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> n = 500
> X0 = rng.standard_normal((n, 2))                                  # (n, 2)
> y = (rng.random(n) < 1 / (1 + np.exp(-X0 @ np.array([2.0, -1.0])))).astype(float)
> X0 = np.hstack([X0, np.ones((n, 1))])                             # (n, 3) with bias column
>
> def loss_grad_fisher(w, X):
>     p = 1 / (1 + np.exp(-X @ w))                                   # (n,) predicted probabilities
>     loss = -np.mean(y * np.log(p) + (1 - y) * np.log(1 - p))
>     g = X.T @ (p - y) / n                                          # (3,)
>     F = (X * (p * (1 - p))[:, None]).T @ X / n                     # (3, 3) Fisher = Hessian here
>     return loss, g, F
>
> def solve(X, method, tol=1e-6, max_iter=200_000):
>     w = np.zeros(X.shape[1])
>     L = np.linalg.eigvalsh(X.T @ X / n)[-1] / 4                    # smoothness constant of logistic loss
>     for k in range(max_iter):
>         loss, g, F = loss_grad_fisher(w, X)
>         if np.linalg.norm(g) < tol: return k, loss
>         w = w - (np.linalg.solve(F, g) if method == "newton" else g / L)
>     return max_iter, loss
>
> print("scale   GD steps   Newton steps   final loss")
> for scale in (1, 10, 100):
>     X = X0 * np.array([scale, 1, 1])                               # same model class, new units
>     (kg, lg), (kn, ln_) = solve(X, "gd"), solve(X, "newton")
>     print(f"{scale:5d}  {kg:9d}  {kn:13d}   {lg:.6f} / {ln_:.6f}")
> ```
> Newton needs the same handful of steps at every scale and reaches the same loss. GD's step count grows roughly with \( \text{scale}^2 \) (the condition number), and at scale 100 it may hit the iteration cap. For logistic regression the Hessian equals the Fisher, so the Newton line is also the natural gradient.

> [!PITFALL] The empirical Fisher is not the Fisher
> Replacing model-sampled \( y \) by the true labels gives the **empirical Fisher** \( \frac{1}{n}\sum_i \nabla\ell_i\nabla\ell_i^\top \), which is cheap but can point in badly wrong directions, especially far from the optimum (Kunstner, Balles and Hennig, "Limitations of the empirical Fisher approximation", NeurIPS 2019). Adam's \( v \) is a diagonal empirical Fisher, square-rooted; calling Adam "approximate natural gradient" is at best loose.

> [!DEEP] Saddles, damping, and where second-order methods stand in 2026
> **Saddles.** In high dimensions most critical points of non-convex losses are saddles (Dauphin et al., "Identifying and attacking the saddle point problem", NeurIPS 2014). Plain Newton is attracted to them; saddle-free Newton uses \( |H| \) (absolute eigenvalues). Cubic-regularized Newton (Nesterov and Polyak, 2006) minimises \( \nabla f^\top\delta + \frac{1}{2}\delta^\top H\delta + \frac{M}{6}\|\delta\|^3 \) and provably reaches approximate **second-order** stationary points in \( O(\varepsilon^{-3/2}) \) iterations, versus GD's \( O(\varepsilon^{-2}) \) for first-order ones.
>
> **Damping is a trust region.** \( (H + \lambda I)^{-1}\nabla f \) is the KKT solution of minimising the quadratic model inside a ball; \( \lambda \) is the multiplier. Levenberg–Marquardt adapts \( \lambda \) by comparing predicted and actual decrease. Every practical K-FAC or Shampoo implementation relies on damping, and the fourth root in Shampoo (rather than \( -1/2 \)) is a deliberate, conservative choice.
>
> **Stochastic curvature.** With mini-batches, curvature estimates are noisy and must be averaged (exponential moving averages of \( A, G \) or \( L, R \)) and recomputed only every few hundred steps to amortise the cubic cost. Natural gradient with noise still cannot beat the \( O(1/T) \) statistical rate, but improves the constant: asymptotically, natural-gradient SGD with \( \eta_t = 1/t \) is Fisher-efficient (Amari, 1998), matching the Cramér–Rao bound.
>
> **Practice.** Distributed Shampoo (Shi et al., 2023) won the externally tuned track of the MLCommons AlgoPerf benchmark (results 2024), about 28% faster than the NAdamW baseline on its workloads. SOAP (Vyas et al., 2024) runs Adam in Shampoo's eigenbasis. Muon, an orthogonalised-momentum method closely related to Shampoo, was used for large LLM pre-training in 2025. Second-order ideas are back, but in factored, damped, infrequently updated form, never as \( H^{-1} \).
>
> **Natural gradient and mirror descent.** For exponential families, natural gradient descent in natural parameters equals mirror descent in mean parameters (Raskutti and Mukherjee, 2015), linking this lesson to online learning.

> [!REMEMBER]
> - Newton: \( -H^{-1}\nabla f \); affine invariant, quadratic local convergence, attracted to saddles in non-convex problems.
> - Natural gradient: \( -F^{-1}\nabla L \), steepest descent in KL; \( F \) uses model-sampled labels and equals Gauss–Newton for canonical losses.
> - K-FAC approximates each layer's Fisher by \( A \otimes G \); Shampoo uses \( L^{-1/4}GR^{-1/4} \); both are damped and amortised in practice.

### Check yourself
- Why does rescaling a feature not affect Newton's method? :: Newton is affine invariant: the Hessian rescales in exactly the way that cancels the change of coordinates.
- What is quadratic convergence in plain words? :: The number of correct digits roughly doubles every step once close to the optimum.
- How does the true Fisher differ from the empirical Fisher? :: The Fisher averages gradient outer products with labels sampled from the model; the empirical Fisher uses the observed labels.
- Derive the natural gradient direction in one line. :: Minimise \( \nabla L^\top\delta \) subject to \( \frac{1}{2}\delta^\top F\delta \le \varepsilon \); stationarity gives \( \delta \propto -F^{-1}\nabla L \).
- Why does K-FAC's Kronecker structure make inversion cheap? :: \( (A \otimes G)^{-1} = A^{-1} \otimes G^{-1} \), so you invert two layer-sized matrices instead of one huge one.

### Flashcards
- Newton step :: \( \Delta = -[\nabla^2 f]^{-1}\nabla f \): jump to the minimum of the local quadratic model.
- Newton local rate :: \( \|x_{k+1} - x^*\| \le \frac{M}{2\mu}\|x_k - x^*\|^2 \).
- Generalized Gauss–Newton :: \( J^\top H_\ell J \): Hessian without the output-curvature term; PSD for convex losses.
- Fisher information :: \( \mathbb{E}[\nabla\log p_\theta(y|x)\nabla\log p_\theta(y|x)^\top] \) with \( y \sim p_\theta \).
- Natural gradient :: \( -F^{-1}\nabla L \); steepest descent when distance is KL between predictions (Amari 1998).
- K-FAC update for a linear layer :: \( \Delta W = -\eta\,G^{-1}\nabla_W A^{-1} \), \( A = \mathbb{E}[aa^\top] \), \( G = \mathbb{E}[gg^\top] \).
- Shampoo update :: \( -\eta L^{-1/4}GR^{-1/4} \) with \( L = \sum GG^\top \), \( R = \sum G^\top G \).
- Damping :: \( (H + \lambda I)^{-1}\nabla f \), the trust-region (Levenberg–Marquardt) version of Newton.

# Overparameterization, double descent and implicit regularization
<!-- mins: 18 | tags: deep-learning-theory, double-descent, implicit-bias, benign-overfitting -->

> [!TLDR]
> Classical theory predicts a U-shaped test error: too few parameters underfit, too many overfit. Modern models live far past the point where they can **interpolate** (fit training data exactly), and their test error comes back down: **double descent**, with a spike exactly at the interpolation threshold. The resolution is that when infinitely many solutions fit the data, the **training algorithm** chooses one, and GD's choice is a simple one: minimum norm for least squares, maximum margin for separable classification. Capacity alone does not decide generalization; capacity **plus the algorithm's implicit bias** does.

> [!DEF] Overparameterization
> Using a model with more adjustable parameters than training examples (or than needed to fit them), so that many different parameter settings fit the training data perfectly.

> [!DEF] Interpolation
> Fitting every training example exactly, reaching zero training error, even when the labels contain noise. The interpolation threshold is the model or sample size at which this first becomes possible.

> [!DEF] Double descent
> A test-error curve that first falls, then rises to a peak at the interpolation threshold, then falls again as model size (or training time) keeps growing, instead of following the classical U shape.

> [!DEF] Implicit regularization (implicit bias)
> The preference of a training algorithm, together with its initialization, for particular solutions among the many that fit the data, without any penalty written into the loss.
> *Example:* gradient descent from zero on least squares returns the smallest-norm solution.

## The problem

Zhang, Bengio, Hardt, Recht and Vinyals ("Understanding deep learning requires rethinking generalization", ICLR 2017) trained standard image networks on CIFAR-10 with the labels **replaced by random noise**. The networks reached zero training error anyway. The same architectures on the real labels generalize well.

So the hypothesis class is rich enough to memorise anything, and any bound that depends only on the class (VC dimension, Rademacher complexity of the whole class) must be vacuous for it. Whatever explains generalization depends on the data and the algorithm, not only the architecture.

## The intuition

A cleanly solvable case: linear regression with \( n \) samples and \( p \) isotropic Gaussian features, solved by the minimum-norm least-squares fit (what GD from zero converges to). Hastie, Montanari, Rosset and Tibshirani (Annals of Statistics, 2022) computed its exact test risk as \( n, p \to \infty \) with \( \gamma = p/n \) fixed.

```diagram
{"type":"plot","title":"Excess test risk of min-norm least squares (signal ‖β‖² = 5, noise σ² = 1)","x":[0.05,5],"y":[0,12],"xlabel":"γ = p / n (parameters per sample)","ylabel":"excess risk",
 "series":[{"label":"risk(γ)","fn":"x<1 ? min(x/(1-x),12) : min(5*(1-1/x)+1/(x-1),12)"}],
 "marks":[{"x":1,"label":"interpolation threshold p = n"},{"y":5,"label":"null predictor ŷ = 0"},{"at":[1.81,3.47],"label":"second minimum"}],
 "caption":"Error explodes where the model can just barely fit the data, then descends again as p grows past n."}
```

> [!ANALOGY]
> Draw a curve through 10 fixed dots. With exactly 10 knobs there is one curve that passes through them, and it must contort wildly to do so. With 1,000 knobs there are infinitely many curves through the dots; if you pick the **smoothest** one, it looks sensible. The spike is the "exactly enough knobs" case; the second descent is "many knobs, but a principled tie-breaker".

## How it works

### Why GD finds the minimum-norm interpolator

Least squares \( \min_w \frac{1}{2n}\|Xw - y\|^2 \) with \( p > n \) has infinitely many zero-loss solutions. GD from \( w_0 = 0 \) updates \( w \leftarrow w - \frac{\eta}{n}X^\top(Xw - y) \), and every update is a combination of the rows of \( X \). So \( w \) never leaves the row space of \( X \). The only interpolator inside the row space is

$$
w_{\text{mn}} = X^\top(XX^\top)^{-1}y = X^{+}y = \arg\min\{\|w\|_2 : Xw = y\}
$$

> [!DEF] Pseudo-inverse (Moore-Penrose inverse)
> A generalization of the matrix inverse to matrices that are not square or not invertible, written \( X^+ \). For a system \( Xw = y \) with many solutions, \( X^+ y \) is the solution with the smallest length.

where \( X^+ \) is the pseudo-inverse. No penalty term was written anywhere: the bias comes from the algorithm and the initialization. That is **implicit regularization**.

### The exact double-descent curve

For isotropic features, signal strength \( r^2 = \|\beta\|^2 \) and noise variance \( \sigma^2 \), the limiting excess risk of \( w_{\text{mn}} \) is

$$
R(\gamma) = \begin{cases} \sigma^2\,\dfrac{\gamma}{1 - \gamma}, & \gamma < 1 \\[2ex] r^2\Big(1 - \dfrac{1}{\gamma}\Big) + \dfrac{\sigma^2}{\gamma - 1}, & \gamma > 1 \end{cases}
$$

- \( \gamma < 1 \): pure variance; ordinary least squares, unbiased.
- \( \gamma \to 1 \): the smallest singular value of \( X \) goes to zero (Marchenko–Pastur), so \( X^+ \) amplifies the noise without bound.
- \( \gamma > 1 \): the noise is spread over \( p - n \) extra directions (variance \( \sigma^2/(\gamma - 1) \) falls), while the bias \( r^2(1 - 1/\gamma) \) rises because the fit only sees an \( n/p \) fraction of the signal's directions.

### The catalogue of implicit biases

| Setting | What GD (from small init) converges to | Source |
|---|---|---|
| Least squares, \( p > n \) | minimum \( \ell_2 \)-norm interpolator | classical |
| Logistic loss, separable data | direction of the **max-margin** SVM, \( \|w\| \sim \log t \) | Soudry et al., JMLR 2018 |
| Homogeneous deep nets, logistic loss | KKT point of a margin-maximisation problem | Lyu and Li, ICLR 2020; Ji and Telgarsky, 2020 |
| Matrix factorization \( UV^\top \) | low-rank (roughly low nuclear norm) solutions | Gunasekar et al., 2017; Arora et al., 2019 |
| Diagonal linear nets \( w = u \odot u - v \odot v \) | \( \ell_2 \)-like for large init, \( \ell_1 \)-like (sparse) for small init | Woodworth et al., COLT 2020 |
| SGD, finite step size | extra penalty on gradient norms; flatter minima | SGD and GD lessons |

> [!KEY]
> "How many parameters?" is the wrong capacity measure for overparameterized models. The right question is "which of the many fitting solutions does the algorithm pick, and how complex is **that** solution?" (its norm, margin, rank, or sharpness).

## Worked example

Read the formula as **fixing the truth (\( p = 100 \), \( r^2 = 5 \), \( \sigma^2 = 1 \)) and varying the number of samples \( n \)**:

| \( n \) | \( \gamma = p/n \) | excess risk |
|---|---|---|
| 200 | 0.5 | \( 1 \cdot 0.5/0.5 = 1.0 \) |
| 110 | 0.91 | \( 0.91/0.09 \approx 10 \) |
| 100 | 1.0 | \( \infty \) |
| 55 | 1.81 | \( 5(1 - 0.552) + 1/0.81 \approx 3.47 \) |
| 50 | 2.0 | \( 5 \cdot 0.5 + 1 = 3.5 \) |

Going from 55 to 100 samples makes the min-norm estimator **worse**, from 3.5 to infinity: more data can hurt (Nakkiran, "More data can hurt for linear regression: sample-wise double descent", 2019). Adding the optimal ridge penalty removes the spike entirely and makes risk monotone in \( n \) (Nakkiran, Venkat, Kakade and Ma, ICLR 2021).

> [!TRY] Model-wise double descent with random ReLU features
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> n, d, sigma = 100, 20, 0.5
> beta = rng.standard_normal(d) / np.sqrt(d)
> def data(m):
>     X = rng.standard_normal((m, d))                         # (m, d)
>     return X, X @ beta + sigma * rng.standard_normal(m)     # noise variance 0.25
> Xtr, ytr = data(n); Xte, yte = data(5000)
> W = rng.standard_normal((d, 2000)) / np.sqrt(d)             # fixed random first layer
> feat = lambda X, p: np.maximum(X @ W[:, :p], 0)             # (m, p) first p random ReLU features
>
> print("   p    p/n   min-norm MSE   ridge MSE")
> for p in (10, 50, 80, 95, 100, 105, 120, 200, 500, 2000):
>     Ptr, Pte = feat(Xtr, p), feat(Xte, p)
>     w_mn = np.linalg.pinv(Ptr) @ ytr                        # minimum-norm least squares
>     w_r = Ptr.T @ np.linalg.solve(Ptr @ Ptr.T + np.eye(n), ytr)   # ridge, lambda = 1 (dual form)
>     print(f"{p:5d}  {p/n:5.2f}  {np.mean((Pte@w_mn-yte)**2):12.3f}  {np.mean((Pte@w_r-yte)**2):10.3f}")
>
> P = feat(Xtr, 2000); w = np.zeros(2000)                     # now check the implicit bias of GD
> eta = n / np.linalg.norm(P, 2) ** 2                         # 1/L for the mean squared loss
> for _ in range(5000):
>     w -= eta * P.T @ (P @ w - ytr) / n
> print("relative distance GD-from-zero vs pinv:", np.linalg.norm(w - np.linalg.pinv(P) @ ytr) / np.linalg.norm(w))
> ```
> The min-norm column spikes by two orders of magnitude at \( p = n = 100 \), then falls below its underparameterized best (here the model is misspecified, so very wide wins). Ridge flattens the spike. GD from zero lands within a fraction of a percent of the pseudo-inverse solution. Change `w = np.zeros(2000)` to a random start and the agreement disappears: the implicit bias lives in the initialization too.

> [!PITFALL] "Double descent means bigger is always better" or "regularization is obsolete"
> The second descent is not guaranteed to beat the first minimum; in the well-specified isotropic model above it does not. The spike is an artefact of **unregularized** interpolation near \( p = n \); with tuned ridge or early stopping it shrinks or vanishes. What double descent really kills is the claim that parameter count alone measures overfitting.

> [!DEEP] Benign overfitting, deep double descent, and the limits of uniform convergence
> **Benign overfitting** (Bartlett, Long, Lugosi and Tsigler, PNAS 2020). For min-norm linear regression with covariance eigenvalues \( \lambda_1 \ge \lambda_2 \ge \dots \), interpolating noisy labels is nearly optimal iff the spectrum has a few large directions that carry the signal and a long **tail of many small directions** whose effective rank is much larger than \( n \). The tail soaks up the noise: each noisy label is fitted by a tiny spike spread across many unimportant directions, which barely affects predictions on new points. With few small directions, the noise has nowhere harmless to go and overfitting is catastrophic. Mallinar et al. (NeurIPS 2022) refine this into benign, **tempered** (finite but non-negligible harm) and catastrophic overfitting; ReLU networks and kernels are often tempered.
>
> **Deep double descent** (Nakkiran, Kaplun, Bansal, Yang, Barak and Sutskever, ICLR 2020). In ResNets and transformers the peak appears model-wise (vary width), **epoch-wise** (vary training time at fixed size) and sample-wise. They define effective model complexity as the largest \( n \) the training procedure can fit to near-zero error; the peak sits where it equals the dataset size. Label noise makes the peak much larger, which is the signature of variance from fitting noise. Belkin, Hsu, Ma and Mandal (PNAS 2019) named the phenomenon and showed it for random features and trees.
>
> **Can uniform convergence explain deep learning?** Nagarajan and Kolter (NeurIPS 2019, outstanding new directions paper) built overparameterized settings where GD generalizes well, yet **every** two-sided uniform convergence bound, even one restricted to the hypotheses GD actually outputs, is vacuous. This pushes theory toward algorithm-dependent tools: stability, PAC-Bayes around the trained weights, compression, and information-theoretic bounds (later lesson).
>
> **Margin and norm bounds.** Bartlett, Foster and Telgarsky (NeurIPS 2017) proved generalization bounds scaling with the product of layer spectral norms divided by the margin; they correlate with whether labels are real or random, but are numerically vacuous and grow with depth. Jiang et al. ("Fantastic generalization measures and where to find them", ICLR 2020) tested 40+ measures on 10,000 networks; norm products often correlated **negatively** with generalization, while some sharpness and PAC-Bayes measures did best.
>
> **Grokking** (Power et al., 2022): on small algorithmic tasks, networks first memorise, then, long after training accuracy hits 100%, suddenly generalize. Weight decay drives a slow shift from a high-norm memorising solution to a low-norm generalizing circuit (Nanda et al., ICLR 2023, reverse-engineered it as Fourier features for modular addition). It is implicit-plus-explicit norm bias playing out over time.
>
> **Open problems.** No theory yet predicts the test error of a real trained transformer from first principles. Implicit bias is characterised for linear, diagonal, homogeneous and two-layer models; for deep nets with normalisation layers, adaptive optimizers and finite learning rates it is largely open.

> [!REMEMBER]
> - Interpolation is not overfitting: past \( p = n \), test error can fall again (double descent); the spike at \( p \approx n \) is variance from an ill-conditioned fit.
> - GD from zero on least squares returns the minimum-norm interpolator; on separable logistic regression it converges in direction to the max-margin solution.
> - Generalization of overparameterized models depends on the algorithm's implicit bias and the data spectrum, not on parameter count.

### Check yourself
- What did the random-labels experiment of Zhang et al. (2017) show? :: Standard networks can fit random labels perfectly, so class-capacity bounds alone cannot explain why they generalize on real labels.
- Why does GD from zero find the minimum-norm least-squares solution? :: Every gradient lies in the row space of \( X \), so the iterates stay there, and the only interpolator in the row space is \( X^+y \).
- Why does test error spike at \( p = n \)? :: The smallest singular value of the design matrix approaches zero, so the pseudo-inverse amplifies label noise without bound.
- What does GD on logistic loss with separable data converge to? :: The weights grow like \( \log t \) and their direction converges to the hard-margin SVM solution.
- When is overfitting benign in linear regression? :: When the covariance has a long tail of many small-variance directions (high effective rank relative to \( n \)) that absorb the noise harmlessly.

### Flashcards
- Interpolation threshold :: The model size (or sample size) at which the model can just fit the training data exactly; where the double-descent peak sits.
- Min-norm interpolator :: \( w = X^\top(XX^\top)^{-1}y = X^+y \), the smallest-\( \ell_2 \) solution of \( Xw = y \).
- Isotropic min-norm risk, \( \gamma < 1 \) :: \( \sigma^2\gamma/(1-\gamma) \).
- Isotropic min-norm risk, \( \gamma > 1 \) :: \( r^2(1 - 1/\gamma) + \sigma^2/(\gamma - 1) \).
- Implicit bias, separable logistic regression :: Converges in direction to max-margin, at rate \( 1/\log t \) (Soudry et al. 2018).
- Sample-wise double descent :: More training data can increase the test error of an unregularized interpolating estimator.
- Benign overfitting :: Interpolating noisy data while staying near-optimal, possible when many low-variance directions absorb the noise.
- Nagarajan and Kolter (2019) :: Uniform convergence bounds can be provably vacuous even when GD generalizes well.

# Flat vs sharp minima, NTK vs feature learning, and the edge of stability
<!-- mins: 19 | tags: deep-learning-theory, sharpness, sam, ntk, mup, edge-of-stability -->

> [!TLDR]
> Three lenses on which solution training finds. **Sharpness** (top Hessian eigenvalue at the minimum): GD can only settle in minima with sharpness \( \le 2/\eta \), so the learning rate selects flatness; whether flatness causes generalization is genuinely contested. **NTK vs feature learning**: infinitely wide networks in the standard "NTK" scaling train like a fixed kernel (provable but too weak to explain deep learning); other scalings (mean-field, \( \mu \)P) keep features moving. **Edge of stability**: in real full-batch training, sharpness rises until it hits \( 2/\eta \) and then hovers there while the loss keeps falling non-monotonically, contradicting the classical step-size theory.

> [!DEF] Sharpness
> A measure of how steeply curved the loss is around a solution, usually the largest eigenvalue of the Hessian there. A sharp minimum is a narrow valley; a flat minimum is a wide one where small weight changes barely raise the loss.

> [!DEF] Edge of stability (EoS)
> The empirical regime in full-batch gradient descent where sharpness rises during training until it reaches about \( 2/\eta \), the classical stability limit, and then hovers there while the loss keeps decreasing, though not monotonically.

> [!DEF] Neural tangent kernel (NTK)
> The kernel \( \Theta(x, x') = \nabla_\theta f(x)^\top \nabla_\theta f(x') \) built from a network's parameter gradients at two inputs. In a particular infinite-width limit it stays fixed during training, so the network trains exactly like kernel regression with this kernel.

> [!DEF] Maximal update parameterization (muP)
> A rule for scaling initialization, layer multipliers and per-layer learning rates with network width so that every layer's features keep changing by a constant amount per step as width grows. It makes the best hyperparameters roughly width-independent.

## The problem

The previous lesson said "the algorithm picks among many solutions". Which one, and why does it generalize? The GD lesson said steps above \( 2/L \) diverge, yet practitioners routinely use learning rates where \( \eta \cdot \lambda_{\max} > 2 \) and training works. And people argue whether huge networks "just" act like kernel machines. These three questions are tightly linked, and each has a precise, testable formulation.

## The intuition

A toy with exactly this behaviour: two scalars, loss \( f(a, b) = \frac{1}{2}(ab - 1)^2 \). Every point with \( ab = 1 \) is a global minimum, and the sharpness there is \( a^2 + b^2 \): balanced minima (\( a = b = 1 \), sharpness 2) are flat, unbalanced ones (\( a = 4, b = 0.25 \), sharpness 16) are sharp. Start next to the sharp one at \( (4, 0.1) \) and run GD with different \( \eta \).

```diagram
{"type":"plot","title":"Where GD ends up: sharpness of the final minimum vs learning rate","x":[0.04,0.21],"y":[0,22],"xlabel":"learning rate η","ylabel":"sharpness",
 "series":[{"label":"stability limit 2/η","fn":"min(2/x,22)","style":"dashed"},
  {"label":"sharpness a² + b² of the minimum GD converged to","points":[[0.05,16.1],[0.1,16.03],[0.12,15.65],[0.13,14.17],[0.14,11.86],[0.15,9.44],[0.16,7.0],[0.18,2.8],[0.2,2.0]],"kind":"line"}],
 "marks":[{"y":2,"label":"flattest minimum (a = b = 1)"}],
 "caption":"While the nearby sharp minimum (16) is stable, GD takes it. Once 2/η drops below 16, GD is kicked out and lands in a minimum flat enough to be stable: the learning rate filters out sharp solutions."}
```

> [!ANALOGY]
> A marble on a vibrating tray with grooves of different widths. The stronger the shaking (learning rate), the narrower the grooves it cannot stay in. It ends up resting only in grooves wide enough to hold it at that shaking strength.

## How it works

### Linear stability selects flat minima

Near a minimum \( \theta^* \) with Hessian \( H \), GD is \( \theta - \theta^* \leftarrow (I - \eta H)(\theta - \theta^*) \). It converges to \( \theta^* \) only if \( \lambda_{\max}(H) \le 2/\eta \). A minimum sharper than \( 2/\eta \) is **dynamically unstable**: GD cannot converge to it, however close it starts. SGD adds a second filter: minima where the gradient noise is large relative to the curvature are unstable too (Wu, Ma and E, "How SGD selects the global minima", NeurIPS 2018).

### Flat minima and generalization: the honest status

> [!DEF] Sharpness-aware minimization (SAM)
> A training method that minimizes the worst-case loss within a small ball around the current weights, approximated by first stepping uphill along the gradient and then taking the descent step using the gradient at that perturbed point. It aims to find flat minima.

- **For**: Hochreiter and Schmidhuber (1997) argued flat minima need fewer bits to specify (an MDL argument). Keskar et al. (ICLR 2017) found large-batch training reaches sharper minima that generalize worse. PAC-Bayes makes it rigorous-ish: if you can add noise of scale \( s \) to the weights without raising the loss, the posterior can be wide, \( \mathrm{KL}(Q\|P) \) is small, and the bound is tight (Dziugaite and Roy, 2017). Jiang et al. (ICLR 2020) found sharpness-based measures among the best predictors of generalization.
- **Against**: Dinh, Pascanu, Bengio and Bengio ("Sharp minima can generalize for deep nets", ICML 2017): for ReLU nets, scaling one layer by \( \alpha \) and the next by \( 1/\alpha \) leaves the function unchanged but makes the Hessian arbitrarily sharp. Raw sharpness is not invariant, so it cannot be the cause by itself. Andriushchenko et al. (ICML 2023) found even reparameterization-invariant sharpness correlates poorly with generalization in modern settings (transformers, fine-tuning).
- **SAM** (Foret et al., ICLR 2021) minimises \( \max_{\|\epsilon\| \le \rho} L(\theta + \epsilon) \), approximated by one ascent step \( \epsilon = \rho\nabla L/\|\nabla L\| \) then a descent step at \( \theta + \epsilon \). It improves accuracy in many vision settings, but the improvement may come from mechanisms other than reaching flatter minima.

### The edge of stability

Cohen, Kaur, Li, Kolter and Talwalkar ("Gradient descent on neural networks typically occurs at the edge of stability", ICLR 2021) tracked \( \lambda_{\max}(H) \) during full-batch GD on real networks:

1. **Progressive sharpening**: sharpness rises steadily during training.
2. When it reaches \( 2/\eta \), it stops rising and **hovers at or just above \( 2/\eta \)**.
3. The loss keeps decreasing over long horizons, though non-monotonically (it oscillates along the top eigenvector).

The descent lemma assumes \( \eta < 2/L \) and promises monotone decrease; real training violates its assumption and still works. Damian, Nichani and Lee (ICLR 2023) explain the mechanism (**self-stabilization**): when the iterate oscillates along the sharpest direction, the third-order term of the loss produces a gradient component that **reduces** sharpness, pulling it back to \( 2/\eta \). For Adam the analogous quantity is the preconditioned sharpness \( \lambda_{\max}(P^{-1}H) \), which equilibrates near \( \frac{2 + 2\beta_1}{(1 - \beta_1)\eta} = 38/\eta \) for \( \beta_1 = 0.9 \) (Cohen et al., 2022).

### NTK vs feature learning

Linearise the network around initialization:

$$
f(x; \theta) \approx f(x; \theta_0) + \nabla_\theta f(x; \theta_0)^\top(\theta - \theta_0), \qquad \Theta(x, x') = \nabla_\theta f(x; \theta_0)^\top\nabla_\theta f(x'; \theta_0)
$$

\( \Theta \) is the **neural tangent kernel**. Jacot, Gabriel and Hongler (NeurIPS 2018) showed that in the infinite-width limit with "NTK parameterization" (each layer's output scaled by \( 1/\sqrt{\text{width}} \)), \( \Theta \) is deterministic and **constant during training**. GD on squared loss is then exactly kernel regression: on the training set, \( f_t - y = e^{-\eta\Theta t}(f_0 - y) \). This gives clean proofs that wide nets reach zero training loss (Du et al., ICLR 2019; Allen-Zhu, Li and Song, ICML 2019).

> [!DEF] Lazy training
> A training regime in which the weights move so little from their initial values that the network behaves like its first-order linear approximation, so its internal features stay essentially fixed.

> [!DEF] Feature learning
> The opposite of lazy training: a network's hidden representations change substantially during training to fit the task, rather than staying at their random initial values.

```diagram
{"type":"compare","title":"Two infinite-width limits","cols":[
 {"title":"Lazy / NTK regime","points":["Weights move O(1/√width) from init","Features (hidden activations) frozen","Equivalent to a fixed kernel machine","Provable convergence, clean theory","Cannot learn representations or transfer"],"verdict":"Too weak to explain deep learning"},
 {"title":"Rich / feature-learning regime","points":["Mean-field or μP scaling","Hidden features change by O(1)","Learns task-specific representations","Theory harder: PDEs over neuron distributions","Hyperparameters transfer across width (μTransfer)"],"verdict":"What real networks do","hl":true}]}
```

> [!KEY]
> The NTK result is true, but it describes a regime where networks do not learn features. Chizat, Oyallon and Bach (NeurIPS 2019) showed **lazy training** is a matter of scaling, not of neural nets: any model whose output scale is large relative to its parameter change behaves like its linearisation. Real networks earn their advantage by leaving it.

## Worked example

The toy above with \( \eta = 0.15 \) (\( 2/\eta = 13.3 \)), from \( (a, b) = (4, 0.1) \). The nearest minimum has sharpness about 16, which is unstable.

| step | loss | \( a^2 + b^2 \) |
|---|---|---|
| 0 | 0.18 | 16.0 |
| 2 | 0.71 | 15.6 |
| 4 | 2.14 | 14.4 |
| 6 | 2.65 | 11.6 |
| 8 | 0.43 | 9.4 |
| 10 | 0.014 | 9.4 |
| 12 | < 0.001 | 9.4 |

The loss rises 15-fold (a **catapult**, Lewkowycz et al., 2020) while sharpness falls from 16 to 9.4, below the limit 13.3; then GD converges normally. With \( \eta = 0.05 \) (limit 40) it simply converges to the sharp minimum with sharpness 16.1.

> [!TRY] Learning rate as a flatness filter
> ```python
> import numpy as np
> # f(a, b) = 0.5 (ab - 1)^2 ; at any minimum (ab = 1) the sharpness is a^2 + b^2
> def run(eta, a=4.0, b=0.1, T=3000):
>     max_loss = 0.0
>     for _ in range(T):
>         r = a * b - 1
>         max_loss = max(max_loss, 0.5 * r * r)
>         a, b = a - eta * r * b, b - eta * r * a        # simultaneous GD update
>     return a * a + b * b, 0.5 * (a * b - 1) ** 2, max_loss
>
> print("  eta   2/eta   final sharpness   final loss   peak loss")
> for eta in (0.05, 0.1, 0.12, 0.13, 0.14, 0.15, 0.16, 0.18, 0.2):
>     s, l, peak = run(eta)
>     print(f"{eta:5.2f} {2/eta:7.2f} {s:16.2f} {l:12.1e} {peak:10.2f}")
> ```
> Every final sharpness sits below \( 2/\eta \). Larger \( \eta \) means a bigger loss spike before settling and a flatter final minimum. Try starting at `a=1.2, b=0.8` (already balanced) and see that nothing dramatic happens.

> [!TRY] Wider means lazier
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> n, d = 20, 5
> X = rng.standard_normal((n, d)) / np.sqrt(d)                 # (n, d)
> y = np.sin(3 * X[:, 0]) + 0.5 * X[:, 1]                      # (n,)
>
> def ntk(W, a, m):                                            # empirical NTK, NTK parameterization
>     H = X @ W.T; S = (H > 0).astype(float); R = np.maximum(H, 0)   # (n, m)
>     return R @ R.T / m + ((S * a) @ (S * a).T) * (X @ X.T) / m      # (n, n): a-part + W-part
>
> for m in (10, 100, 1000, 10000):
>     W = rng.standard_normal((m, d)); a = rng.standard_normal(m)    # f(x) = a . relu(W x) / sqrt(m)
>     W0, K0 = W.copy(), ntk(W, a, m)
>     lr = n / np.linalg.eigvalsh(K0)[-1]                      # stable step for the linearised model
>     for t in range(20_000):
>         H = X @ W.T; R = np.maximum(H, 0)
>         r = R @ a / np.sqrt(m) - y                           # residuals (n,)
>         if np.mean(r ** 2) < 1e-4: break
>         ga = R.T @ r / (n * np.sqrt(m))
>         gW = ((r[:, None] * (H > 0)) * a).T @ X / (n * np.sqrt(m))
>         a -= lr * ga; W -= lr * gW
>     dW = np.linalg.norm(W - W0) / np.linalg.norm(W0)
>     dK = np.linalg.norm(ntk(W, a, m) - K0) / np.linalg.norm(K0)
>     print(f"width {m:6d}: fit in {t:5d} steps, weights moved {dW:.4f}, kernel moved {dK:.4f}")
> ```
> Each 10x in width cuts the relative weight movement by about \( \sqrt{10} \) and the kernel movement even faster: the network fits the data while barely changing its features. That is the NTK regime; it is a property of this \( 1/\sqrt{m} \) output scaling, not of width itself.

> [!PITFALL] "Flat minima generalize better, that is why SGD works"
> It is a hypothesis with real support and real counterexamples. Raw sharpness changes under reparameterizations that leave the function identical; and, as the toy shows, the learning rate alone sets an upper bound on sharpness regardless of generalization. When you cite flatness, cite which (invariant) measure and the evidence.

> [!DEEP] Parameterizations, μP, and what is still open
> **abc-parameterizations.** Yang and Hu ("Feature learning in infinite-width neural networks", ICML 2021) classify how initialization variance, layer multipliers and per-layer learning rates scale with width \( n \). Standard and NTK parameterizations either blow up or become lazy as \( n \to \infty \). The **maximal update parameterization (\( \mu \)P)** is the unique choice where every layer's features update by \( \Theta(1) \) per step: roughly, the output layer is scaled by \( 1/n \) instead of \( 1/\sqrt{n} \) and hidden-layer Adam learning rates by \( 1/n \). Consequence: optimal hyperparameters stop drifting with width, so you can tune a small proxy model and transfer (\( \mu \)Transfer, Yang et al., 2022). Mean-field analyses of two-layer nets (Mei, Montanari and Nguyen, PNAS 2018; Chizat and Bach, NeurIPS 2018) are the same limit seen as a gradient flow over the distribution of neurons.
>
> **Where kernels fail.** Kernels cannot efficiently learn functions that depend on a hidden low-dimensional projection, such as sparse parities or single-index models with high "information exponent", that gradient-trained networks learn by adapting features (Ghorbani et al., 2019; Abbe, Boix-Adserà and Misiakiewicz, 2022; Damian, Lee and Soltanolkotabi, 2022). Empirically, infinite-width CNN kernels reach about 77% on CIFAR-10 (Arora et al., NeurIPS 2019) while trained ResNets exceed 95%.
>
> **Edge of stability, more.** Progressive sharpening is not yet fully explained; it is weaker in wider networks (closer to the lazy regime), with more batch noise, and with cross-entropy late in training. Below the edge, SGD with small batches tends to stay further from \( 2/\eta \), because noise adds its own instability. Arora, Li and Panigrahi (ICML 2022) show that near the edge, normalized GD effectively follows a sharpness-reduction flow along the manifold of minima: another implicit regularizer. Warmup and learning-rate schedules can be read as managing sharpness: warmup lets sharpness fall before \( \eta \) gets large (Gilmer et al., 2022; Kalra and Barkeshli, NeurIPS 2024).
>
> **Mode connectivity and loss landscape.** Minima found by SGD from different seeds are typically connected by low-loss curves (Garipov et al., 2018; Draxler et al., 2018), and often linearly connected after accounting for permutation symmetry of neurons (Entezari et al., 2022; Ainsworth et al., "Git Re-Basin", ICLR 2023). The landscape of wide networks is far more benign than worst-case non-convex theory suggests.

> [!REMEMBER]
> - GD can only converge to minima with \( \lambda_{\max}(H) \le 2/\eta \); the learning rate selects flatness. Whether flatness causes generalization is contested (Dinh et al. 2017 vs PAC-Bayes evidence).
> - Edge of stability: in full-batch training sharpness rises to \( 2/\eta \) and hovers there while loss still falls; self-stabilization explains it. Adam's version is \( 38/\eta \) for \( \beta_1 = 0.9 \).
> - NTK: infinite width with \( 1/\sqrt{n} \) scaling gives a fixed kernel and lazy training; \( \mu \)P keeps feature learning at infinite width and makes hyperparameters transfer.

### Check yourself
- Why can GD not converge to a minimum with sharpness above \( 2/\eta \)? :: Near the minimum the error is multiplied by \( 1 - \eta\lambda_{\max} \), whose magnitude exceeds 1, so deviations along the top eigenvector grow.
- What is Dinh et al.'s objection to sharpness as a generalization measure? :: Rescaling consecutive ReLU layers by \( \alpha \) and \( 1/\alpha \) leaves the function unchanged but makes sharpness arbitrarily large, so raw sharpness is not invariant.
- Describe the edge-of-stability phenomenon. :: During full-batch GD the top Hessian eigenvalue rises until it reaches about \( 2/\eta \), then hovers there while the loss keeps decreasing non-monotonically.
- What does constant NTK mean for training dynamics? :: The network behaves like its linearisation, so GD on squared loss is kernel regression with a fixed kernel and features do not change.
- What problem does \( \mu \)P solve? :: It keeps feature learning at every width and makes optimal hyperparameters stable across width, so they can be tuned on small models and transferred.

### Flashcards
- Linear stability condition :: GD can converge to a minimum only if \( \lambda_{\max}(H) \le 2/\eta \).
- Progressive sharpening :: Sharpness increases during full-batch training until it reaches the stability limit \( 2/\eta \).
- Self-stabilization :: Oscillation along the top eigenvector creates, via third-order terms, a gradient that lowers sharpness back to \( 2/\eta \).
- Adam edge of stability :: Preconditioned sharpness settles near \( (2 + 2\beta_1)/((1 - \beta_1)\eta) = 38/\eta \).
- SAM :: Minimise \( \max_{\|\epsilon\| \le \rho} L(\theta + \epsilon) \) using \( \epsilon = \rho\nabla L/\|\nabla L\| \).
- Neural tangent kernel :: \( \Theta(x, x') = \nabla_\theta f(x)^\top\nabla_\theta f(x') \); constant during training in the NTK infinite-width limit.
- Lazy training :: Parameters move so little that the model equals its linearisation; a scaling effect (Chizat et al. 2019).
- \( \mu \)P :: Width scaling in which every layer learns features at \( \Theta(1) \) and hyperparameters transfer across width.

# Scaling laws: Kaplan vs Chinchilla and the compute-optimal derivation
<!-- mins: 18 | tags: scaling-laws, chinchilla, compute-optimal, llm -->

> [!TLDR]
> Language-model loss falls as a smooth **power law** in parameters \( N \), training tokens \( D \) and compute \( C \approx 6ND \), over many orders of magnitude. Given a compute budget, minimising the fitted law \( L = E + A/N^\alpha + B/D^\beta \) subject to \( 6ND = C \) is a two-line Lagrangian problem whose answer is \( N_{\text{opt}} \propto C^{\beta/(\alpha+\beta)} \). Kaplan et al. (2020) concluded "grow \( N \) much faster than \( D \)"; Hoffmann et al. (Chinchilla, 2022) found \( N \) and \( D \) should grow **equally**, about 20 tokens per parameter. The difference came from methodology, and today's models deliberately train far past that point because inference, not training, dominates cost.

> [!DEF] Scaling law
> An empirical formula, usually a power law, that predicts a model's loss from the resources used to train it, such as parameter count, number of training tokens and compute, and holds over many orders of magnitude.
> *Example:* \( L = E + A/N^\alpha + B/D^\beta \).

> [!DEF] Power law
> A relationship of the form \( y = c\,x^{-k} \): multiplying \( x \) by a fixed factor always multiplies \( y \) by the same factor, so it appears as a straight line on a log-log plot.

> [!DEF] Compute-optimal training
> Choosing model size and number of training tokens to reach the lowest loss for a fixed training compute budget, rather than fixing one and scaling only the other.

> [!DEF] FLOP (floating-point operation)
> One basic arithmetic operation, such as an addition or a multiplication, on floating-point numbers; training compute is counted in total FLOPs.
> *Example:* training a 70B-parameter model on 1.4T tokens costs about \( 6 \times 70\text{B} \times 1.4\text{T} \approx 5.9 \times 10^{23} \) FLOPs.

## The problem

You have \( 10^{24} \) FLOPs. A 1T-parameter model on 170B tokens, or a 70B model on 2.4T tokens, or a 10B model on 17T tokens? Each costs the same. Training even one is expensive, so you need to predict the winner from small experiments. Scaling laws are that prediction tool, and the first major LLM error they corrected (undertrained models like GPT-3 and Gopher) cost the field a lot of compute.

## The intuition

For a fixed compute budget, make the model bigger and you can afford fewer tokens. Too small a model underfits even with infinite data; too big a model never sees enough data. Each fixed budget gives a U-shaped curve, an **IsoFLOP** curve.

```diagram
{"type":"plot","title":"IsoFLOP curves from the Chinchilla fit L = 1.69 + 406.4/N^0.34 + 410.7/D^0.28","x":[8,12.5],"y":[1.7,3.2],"xlabel":"log10 N (parameters)","ylabel":"predicted loss (nats/token)",
 "series":[{"label":"C = 1e21 FLOPs","fn":"1.69+406.4*pow(10,-0.34*x)+410.7*pow(1e21/(6*pow(10,x)),-0.28)"},
  {"label":"C = 1e23","fn":"1.69+406.4*pow(10,-0.34*x)+410.7*pow(1e23/(6*pow(10,x)),-0.28)"},
  {"label":"C = 1e25","fn":"1.69+406.4*pow(10,-0.34*x)+410.7*pow(1e25/(6*pow(10,x)),-0.28)"}],
 "marks":[{"at":[9.26,2.33],"label":"1.8B"},{"at":[10.16,2.01],"label":"15B"},{"at":[11.07,1.85],"label":"117B"},{"y":1.69,"label":"E: irreducible loss"}],
 "caption":"Each budget has a best model size; 100x more compute moves the optimum about 0.9 decades right, i.e. N_opt grows about like C^0.45 under this fit."}
```

> [!ANALOGY]
> A fixed budget for a cooking school: more instructors (parameters) or more practice ingredients (tokens). A school with one genius instructor and no ingredients teaches nothing; a warehouse of ingredients with one trainee wastes them. The best ratio is found by balancing the marginal value of the next instructor against the next crate of ingredients.

## How it works

### Where \( C \approx 6ND \) comes from

A dense transformer does about one multiply-add (2 FLOPs) per parameter per token in the forward pass, and about twice that in the backward pass (gradients with respect to both activations and weights). So training costs \( \approx 2N + 4N = 6N \) FLOPs per token, ignoring the attention term \( \propto n_{\text{layer}}\, n_{\text{ctx}}\, d \), which is small unless the context is long relative to the width.

### Kaplan et al. (2020)

"Scaling laws for neural language models" fitted separate laws, each in the regime where the other resources are not the bottleneck:

$$
L(N) = \Big(\frac{N_c}{N}\Big)^{\alpha_N},\ \alpha_N \approx 0.076; \qquad L(D) = \Big(\frac{D_c}{D}\Big)^{\alpha_D},\ \alpha_D \approx 0.095
$$

Here \( N \) counts **non-embedding** parameters, and \( N_c, D_c \) are fitted constants. Their compute-efficient frontier gave \( N_{\text{opt}} \propto C^{0.73} \), \( D_{\text{opt}} \propto C^{0.27} \): spend most extra compute on size. GPT-3 (175B parameters, 300B tokens, 1.7 tokens per parameter) followed this advice.

### Chinchilla (Hoffmann et al., 2022)

> [!DEF] IsoFLOP curve
> A plot of final loss against model size for training runs that all use the same total compute, so smaller models see proportionally more tokens. Its minimum marks the compute-optimal model size for that budget.

"Training compute-optimal large language models" trained over 400 models from 70M to 16B parameters with the learning-rate schedule matched to each run's length, and estimated the optimum three ways: (1) the lowest loss envelope across runs, (2) the minima of IsoFLOP curves, (3) fitting

$$
L(N, D) = E + \frac{A}{N^\alpha} + \frac{B}{D^\beta}
$$

\( E \) is the irreducible loss (entropy of text); \( A/N^\alpha \) the loss from finite model size; \( B/D^\beta \) the loss from finite data. All three gave \( N_{\text{opt}} \propto C^{a} \) with \( a \approx 0.46 \) to \( 0.50 \): **scale parameters and tokens equally**, about 20 tokens per parameter at their budgets.

### The compute-optimal derivation

Substitute \( D = C/(6N) \) and set \( dL/dN = 0 \):

$$
-\alpha A N^{-\alpha - 1} + \beta B \Big(\frac{C}{6}\Big)^{-\beta} N^{\beta - 1} = 0 \quad\Longleftrightarrow\quad \alpha\,\frac{A}{N^\alpha} = \beta\,\frac{B}{D^\beta}
$$

At the optimum, the model-limited and data-limited loss terms stand in the fixed ratio \( \beta : \alpha \). Solving:

$$
N_{\text{opt}} = G\Big(\frac{C}{6}\Big)^{\frac{\beta}{\alpha + \beta}}, \qquad D_{\text{opt}} = G^{-1}\Big(\frac{C}{6}\Big)^{\frac{\alpha}{\alpha + \beta}}, \qquad G = \Big(\frac{\alpha A}{\beta B}\Big)^{\frac{1}{\alpha + \beta}}
$$

> [!KEY]
> The exponent of \( N_{\text{opt}} \) is \( \beta/(\alpha + \beta) \). If data helps as fast as parameters (\( \alpha = \beta \)), split compute equally in log space: \( N, D \propto \sqrt{C} \). Tokens per parameter is then a constant, which is where "20 tokens per parameter" comes from. If \( \alpha \ne \beta \), the ratio drifts with scale.

```diagram
{"type":"bars","title":"Training tokens per parameter (log scale)","log":true,"items":[
 {"label":"Gopher 280B","value":1.1},
 {"label":"GPT-3 175B","value":1.7},
 {"label":"Chinchilla 70B","value":20,"hl":true,"note":"optimal"},
 {"label":"Llama 2 70B","value":29},
 {"label":"Llama 3 70B","value":214},
 {"label":"Llama 3 8B","value":1875,"note":"15T tokens"}]}
```

## Worked example

Gopher (280B params, 300B tokens, \( C \approx 5.0 \times 10^{23} \)) vs Chinchilla (70B, 1.4T, \( C \approx 5.9 \times 10^{23} \)): similar compute, 4x fewer parameters. Predicted loss from the published fit: Gopher 1.967, Chinchilla 1.921. Chinchilla won on most benchmarks (MMLU 67.6% vs 60.0%) and is 4x cheaper to serve.

Now apply the formula at \( C = 5.76 \times 10^{23} \) (Gopher's budget) with two fits:

| Fit | \( N_{\text{opt}} \) exponent | \( N_{\text{opt}} \) | \( D_{\text{opt}} \) | tokens/param |
|---|---|---|---|---|
| Hoffmann et al. approach 3 (\( \alpha = 0.339, \beta = 0.285 \)) | 0.46 | 40B | 2.4T | 59 |
| Besiroglu et al. 2024 refit (\( \alpha = 0.348, \beta = 0.366 \)) | 0.51 | 72B | 1.3T | 18 |

Hoffmann et al.'s own parametric fit is **inconsistent** with their headline 70B/1.4T recommendation. Besiroglu, Erdil, Barnett and You ("Chinchilla scaling: a replication attempt", 2024) reconstructed the data from the paper's plots, found the published fit did not fit it well and had implausibly narrow confidence intervals, and refitted; the refit agrees with approaches 1 and 2 (about 20 tokens per parameter).

> [!TRY] Compute-optimal allocation, closed form vs brute force
> ```python
> import numpy as np
> fits = {"Hoffmann et al. 2022, approach 3": (1.6934, 406.4, 410.7, 0.3392, 0.2849),
>         "Besiroglu et al. 2024 refit": (1.8172, 482.01, 2085.43, 0.3478, 0.3658)}   # E, A, B, alpha, beta
> def loss(N, D, E, A, B, a, b): return E + A / N**a + B / D**b
> def optimum(C, E, A, B, a, b):
>     G = (a * A / (b * B)) ** (1 / (a + b))                  # from alpha*A/N^alpha = beta*B/D^beta
>     N = G * (C / 6) ** (b / (a + b))
>     return N, C / (6 * N)
>
> for name, p in fits.items():
>     print(f"{name}: N_opt ~ C^{p[4]/(p[3]+p[4]):.2f}, D_opt ~ C^{p[3]/(p[3]+p[4]):.2f}")
>     for C in (1e21, 5.76e23, 1e25):
>         N, D = optimum(C, *p)
>         Ns = np.logspace(8, 13, 20001)                       # brute force along the IsoFLOP curve
>         Ngrid = Ns[loss(Ns, C / (6 * Ns), *p).argmin()]
>         print(f"  C={C:.0e}: N*={N:.3g} (grid {Ngrid:.3g})  D*={D:.3g}  tokens/param={D/N:5.1f}  loss={loss(N, D, *p):.3f}")
>     print(f"  Gopher 280B on 300B: {loss(280e9, 300e9, *p):.3f}   Chinchilla 70B on 1.4T: {loss(70e9, 1.4e12, *p):.3f}")
>     C = 6 * 8e9 * 15e12                                      # an 8B model trained on 15T tokens
>     N, D = optimum(C, *p)
>     print(f"  8B on 15T tokens: {loss(8e9, 15e12, *p):.3f} vs compute-optimal {N:.3g} params: {loss(N, D, *p):.3f}")
> ```
> The closed form matches the grid exactly. Note how the tokens-per-parameter ratio drifts with \( C \) when \( \alpha \ne \beta \). The last line prices over-training: the 8B model on 15T tokens loses only about 0.03 to 0.05 nats against the compute-optimal model of 45B to 80B parameters, while being 5x to 10x cheaper per generated token.

> [!DEF] Over-training
> Training a model on many more tokens than the compute-optimal amount for its size, accepting slightly worse loss per training FLOP to get a smaller model that is cheaper to run at inference time.

> [!PITFALL] "Chinchilla-optimal is what you should train"
> Chinchilla minimises **training** compute for a target loss. If the model will serve trillions of tokens, a smaller model trained much longer minimises total cost (Sardana, Portes, Doubov and Frankle, "Beyond Chinchilla-optimal", ICML 2024). That is why Llama 3 8B saw about 1,900 tokens per parameter, and why its loss was still falling log-linearly at the end (Meta, 2024).

> [!DEEP] Why Kaplan and Chinchilla disagreed, and why power laws at all
> **Reconciling the two.** Three methodological differences explain most of the gap. (1) **Learning-rate schedules**: Kaplan et al. used one cosine schedule length for all runs and read losses off intermediate checkpoints, which overstates the loss of short runs and so undervalues data; Chinchilla matched the schedule to each run's token count. (2) **Parameter counting and scale**: Kaplan counted non-embedding parameters and fitted mostly small models; Pearce and Song ("Reconciling Kaplan and Chinchilla scaling laws", 2024) show that this choice plus small-scale fitting alone moves the exponent from about 0.5 toward 0.73. (3) **Other details**: Porian et al. (NeurIPS 2024) reproduce Kaplan's exponent and then remove it by accounting for the last layer's FLOPs, shortening warmup for small models and tuning AdamW (especially \( \beta_2 \) at small batch sizes) per scale.
>
> **Exponents are not comparable across forms.** Kaplan's \( L(N) = (N_c/N)^{0.076} \) has no irreducible term, so it fits the total loss; Chinchilla's \( A/N^{0.34} \) fits only the reducible part above \( E \). Different functional forms give different exponents for the same data.
>
> **Data limits.** Muennighoff et al. ("Scaling data-constrained language models", NeurIPS 2023): up to about 4 epochs of repeated data is nearly as good as fresh data; value decays toward zero after about 16 epochs. They fit a law where repeated tokens have exponentially decaying effective value.
>
> **Why power laws?** Proposed explanations: (a) **data manifold dimension**: if the model resolves a data manifold of intrinsic dimension \( d \) with a piecewise-smooth approximation, loss falls like \( N^{-4/d} \) for cross-entropy-like losses (Sharma and Kaplan, JMLR 2022); (b) **solvable linear/random-feature models** where a power-law spectrum of the data covariance produces power-law learning curves, with distinct variance-limited and resolution-limited regimes (Bahri, Dyer, Kaplan, Lee and Sharma, 2021; Maloney, Roberts and Sully, 2022); (c) the **quantization model**: knowledge comes in discrete chunks ("quanta") with Zipf-distributed usefulness, and learning them in order yields a power law in the loss (Michaud et al., NeurIPS 2023). None is settled.
>
> **Emergence.** Abilities that appear suddenly with scale often become smooth when measured with continuous metrics such as per-token log-likelihood instead of exact-match accuracy (Schaeffer, Miranda and Koyejo, NeurIPS 2023). The loss is predictable; thresholded downstream metrics can look discontinuous.
>
> **Other axes.** Scaling laws now exist for test-time compute (Snell et al., 2024), mixture-of-experts sparsity, precision (Kumar et al., "Scaling laws for precision", 2024) and transfer. The critical batch size also grows as loss falls (SGD lesson), so the optimal batch is part of the compute-optimal recipe.

> [!REMEMBER]
> - Training compute \( C \approx 6ND \); loss is a power law in \( N \), \( D \), \( C \) with an irreducible floor \( E \).
> - Minimising \( E + A/N^\alpha + B/D^\beta \) under \( 6ND = C \) gives \( \alpha A/N^\alpha = \beta B/D^\beta \) and \( N_{\text{opt}} \propto C^{\beta/(\alpha+\beta)} \approx C^{0.5} \): about 20 tokens per parameter.
> - Kaplan's 0.73 came from schedule and parameter-counting choices; modern models over-train past Chinchilla because inference cost dominates.

### Check yourself
- Why is training compute about \( 6ND \)? :: About 2 FLOPs per parameter per token forward and about 4 backward, ignoring the attention term.
- State the first-order condition for the compute-optimal split. :: \( \alpha A/N^\alpha = \beta B/D^\beta \): the model-limited and data-limited loss terms in ratio \( \beta : \alpha \).
- What exponent does \( N_{\text{opt}} \) scale with, and what is it for Chinchilla? :: \( \beta/(\alpha + \beta) \); roughly 0.5, so parameters and tokens grow equally.
- Name one reason Kaplan et al. got \( N_{\text{opt}} \propto C^{0.73} \). :: A fixed learning-rate schedule length that penalised short runs (or: non-embedding parameter counts and small-scale fits).
- Why are production models trained far past 20 tokens per parameter? :: A smaller model trained longer costs a bit more training loss per FLOP but is much cheaper to serve, and inference dominates total cost.

### Flashcards
- Chinchilla loss form :: \( L(N, D) = E + A/N^\alpha + B/D^\beta \), published fit \( E = 1.69, A = 406.4, B = 410.7, \alpha = 0.34, \beta = 0.28 \).
- Compute-optimal model size :: \( N_{\text{opt}} = G(C/6)^{\beta/(\alpha+\beta)} \), \( G = (\alpha A/(\beta B))^{1/(\alpha+\beta)} \).
- Chinchilla rule of thumb :: About 20 training tokens per parameter; Chinchilla itself was 70B on 1.4T tokens.
- Kaplan compute-optimal exponents :: \( N \propto C^{0.73} \), \( D \propto C^{0.27} \), later attributed to methodology.
- Besiroglu et al. (2024) :: Refit of Chinchilla approach 3 consistent with about 20 tokens per parameter; the published fit was not.
- Data-constrained scaling :: Up to about 4 epochs of repeated data is nearly as good as unique data (Muennighoff et al. 2023).
- Emergence as metric artefact :: Sudden jumps often vanish with continuous metrics (Schaeffer et al. 2023).
- Over-training rationale :: Minimise training plus inference cost, not training cost alone (Sardana et al. 2024).

# Information-theoretic views: MDL, PAC-Bayes and the information bottleneck (honest status)
<!-- mins: 17 | tags: learning-theory, mdl, compression, pac-bayes, information-bottleneck -->

> [!TLDR]
> A probabilistic model is a compressor: an outcome of probability \( p \) can be encoded in \( -\log_2 p \) bits, so log loss **is** code length. The **Minimum Description Length** principle picks the hypothesis that compresses the data best, counting the bits to describe the hypothesis itself; this yields rigorous Occam and **PAC-Bayes** generalization bounds, the only bounds known to be non-vacuous for real deep networks. The **information bottleneck** story ("networks generalize by compressing their representations") is a different, much weaker claim: its key empirical evidence did not survive scrutiny, and it should be cited as a hypothesis, not a result.

> [!DEF] Minimum description length principle (MDL)
> A model-selection rule that prefers the hypothesis giving the shortest total description of the data: the bits needed to describe the model plus the bits needed to describe the data with the model's help.

> [!DEF] PAC-Bayes bound
> A generalization bound for a randomized predictor, a distribution \( Q \) over weights chosen after seeing data, whose complexity term is the KL divergence from \( Q \) to a prior \( P \) fixed before seeing data.

> [!DEF] Mutual information
> The amount of information two random variables share: how much knowing one reduces uncertainty about the other, \( I(X; Y) = \mathrm{KL}(p(x,y) \Vert p(x)p(y)) \). It is zero exactly when they are independent.

> [!DEF] Information bottleneck (IB)
> An objective for learning a representation \( T \) of an input \( X \) that keeps as much information as possible about a target \( Y \) while discarding as much as possible about \( X \) itself, trading off the two mutual informations with a weight \( \beta \).

## The problem

"Simpler models generalize better" is folklore until you say what "simple" means. Parameter count fails (previous lessons). Information theory offers a precise currency, **bits**, for both simplicity and fit, and turns Occam's razor into theorems. It also produces some of the most over-claimed ideas in deep learning theory. You need to tell the two apart.

## The intuition

Imagine sending a dataset over an expensive line to a friend who already has the inputs \( x \). Option one: send the labels raw. Option two: send a rule, then only the corrections the rule gets wrong. If the rule is short and the corrections few, option two wins. The best rule is the one minimising **total** message length.

```diagram
{"type":"flow","title":"Two-part code: the MDL trade-off","gap":[180,92],"nodes":[
 {"id":"h","label":"L(H): bits for the model","sub":"grows with complexity","col":0,"row":0},
 {"id":"d","label":"L(D | H): bits for the data","sub":"= log loss; falls with fit","col":0,"row":1},
 {"id":"t","label":"Total code length","sub":"L(H) + L(D | H)","col":1,"row":0.5,"hl":true},
 {"id":"o","label":"MDL choice","sub":"min total = best compression","col":2,"row":0.5}],
 "edges":[{"from":"h","to":"t"},{"from":"d","to":"t"},{"from":"t","to":"o","label":"minimise"}],
 "caption":"A complex model shrinks the data term but pays in the model term; memorising costs as many bits as the raw labels."}
```

> [!ANALOGY]
> A good summary of a book is short **and** lets you reconstruct most of it. A one-word summary reconstructs nothing; a summary that copies the book verbatim is not a summary. MDL scores summaries by total length: summary plus everything you still have to spell out.

## How it works

### Codes are probabilities

> [!DEF] Prefix-free code
> A way of encoding symbols as bit strings in which no codeword is the start of another, so a stream of codewords can be decoded unambiguously without separators.
> *Example:* {0, 10, 110, 111}.

**Kraft inequality**: a prefix-free code with lengths \( \ell(z) \) exists iff \( \sum_z 2^{-\ell(z)} \le 1 \). So code lengths and (sub-)probability distributions are the same object: \( \ell(z) = -\log_2 p(z) \), and arithmetic coding achieves this to within 2 bits for a whole sequence. Consequences:

> [!DEF] Entropy (information theory)
> The average number of bits (or nats) needed to encode outcomes of a random variable with the best possible code, \( H(p) = \mathbb{E}_p[-\log p(z)] \); a measure of its unpredictability. Cross-entropy is the average code length when you use a model \( q \) instead of the true \( p \).

- Cross-entropy training loss is literally the average compressed size of the labels, in nats (divide by \( \ln 2 \) for bits).
- Minimising expected code length = minimising \( \mathbb{E}[-\log q] = H(p) + \mathrm{KL}(p\|q) \): you cannot beat the entropy, and every nat above it is model error.

### Two-part MDL and the Occam bound

Rissanen (1978): choose \( H \) minimising \( L(H) + L(D \mid H) \). The learning-theory version: fix, **before seeing data**, a prefix-free code of \( \ell(h) \) bits for each hypothesis. Hoeffding's inequality for each \( h \) at confidence \( \delta\,2^{-\ell(h)} \), plus a union bound (the confidences sum to \( \le \delta \) by Kraft), gives, with probability \( \ge 1 - \delta \) over \( m \) samples, for **all** \( h \):

$$
R(h) \le \hat R(h) + \sqrt{\frac{\ell(h)\ln 2 + \ln(1/\delta)}{2m}}
$$

\( R \) is true risk, \( \hat R \) training risk (0-1 loss). The finite-class PAC bound is the special case \( \ell(h) = \log_2|\mathcal{H}| \) for all \( h \). Here a hypothesis pays only for **its own** description, so a large class is harmless if the learned \( h \) is short.

### PAC-Bayes: bits measured by KL

Replace one hypothesis by a distribution \( Q \) over weights (the "posterior", any distribution you like) and the code by a data-independent prior \( P \). McAllester (1999), in Maurer's (2004) form: with probability \( \ge 1 - \delta \), for all \( Q \) simultaneously,

$$
\mathbb{E}_{h \sim Q} R(h) \le \mathbb{E}_{h \sim Q}\hat R(h) + \sqrt{\frac{\mathrm{KL}(Q\,\|\,P) + \ln(2\sqrt{m}/\delta)}{2m}}
$$

\( \mathrm{KL}(Q\|P) \) plays the role of \( \ell(h)\ln 2 \). A wide posterior that still fits (a **flat** minimum) has small KL, which is the rigorous form of the flat-minima argument. Dziugaite and Roy (UAI 2017) optimised \( Q \) directly and got the first **non-vacuous** bound for a deep net on MNIST; compression-based versions followed at ImageNet scale (Zhou et al., ICLR 2019) and for LLMs (Lotfi et al., ICML 2024).

### Prequential (online) MDL

> [!DEF] Prequential coding
> A way to measure how well a learner compresses a dataset: encode the examples one at a time, each using the model trained only on the examples before it, and add up the bits. Models that overfit pay through poor early predictions.

Encode the data one point at a time, each with the model trained on the points before it: \( L_{\text{preq}} = \sum_t -\log_2 p(y_t \mid x_t;\ \hat\theta(z_{<t})) \). No separate model cost is needed: an overfitting model pays through bad early predictions. Blier and Ollivier (NeurIPS 2018) showed deep nets are excellent prequential compressors of their training data, even though naive two-part or variational codes for their weights are huge.

> [!KEY]
> A single-epoch LLM training run **is** prequential coding: each batch is predicted before being trained on, so the area under the training-loss curve (in bits) is a code length for the dataset, and a receiver with the same code and seed could replay training to decode it. Better pre-training literally means better compression.

### The information bottleneck: claims and evidence

Tishby, Pereira and Bialek (1999) defined the optimal representation \( T \) of \( X \) for predicting \( Y \) as the solution of

$$
\min_{p(t \mid x)}\ I(X; T) - \beta\, I(T; Y)
$$

where \( I \) is mutual information: keep what predicts \( Y \), discard the rest. As an **objective** this is fine and useful; the variational IB (Alemi et al., ICLR 2017) trains stochastic encoders with it and gains robustness. The controversy is about IB as an **explanation** of deep learning.

```diagram
{"type":"compare","title":"Information bottleneck as a theory of deep learning","cols":[
 {"title":"The claim (Shwartz-Ziv and Tishby, 2017)","points":["Training has a fitting phase, then a compression phase","SGD noise drives compression of I(X;T)","Compression explains generalization"],"verdict":"Influential, widely repeated"},
 {"title":"The evidence since","points":["Compression came from tanh saturation; ReLU nets do not compress (Saxe et al., ICLR 2018)","Full-batch GD compresses too; generalization without compression exists","Deterministic nets: I(X;T) is infinite or constant, estimates depend on binning (Goldfeld et al. 2019; Kolchinsky et al. 2019)"],"verdict":"Not established","hl":true}]}
```

## Worked example

**Occam bound.** A classifier described in 1,000 bits (say, a small decision list under a fixed encoding), trained on \( m = 100{,}000 \) examples with training error 2%, \( \delta = 0.05 \):

$$
\sqrt{\frac{1000 \times 0.693 + \ln 20}{2 \times 100{,}000}} = \sqrt{\frac{696}{200{,}000}} \approx 0.059
$$

So test error \( \le 2\% + 5.9\% = 7.9\% \) with 95% confidence. With \( 10^6 \) bits (a modest network stored at 1 bit per weight) the bound is vacuous at this \( m \), which is why non-vacuous deep-net bounds rely on aggressive compression or wide posteriors.

**Loss as compression.** An LLM at 2.0 nats per token on text averaging 4 bytes per token codes at \( 2.0/\ln 2/4 \approx 0.72 \) bits per byte, about 9% of raw 8-bit size. Delétang et al. ("Language modeling is compression", ICLR 2024) found Chinchilla 70B compresses ImageNet patches to 43.4% and LibriSpeech audio to 16.4% of raw size, beating PNG (58.5%) and FLAC (30.3%), **if** the 70B-parameter model is not counted in the message. Count it, and on small datasets it loses badly: the two-part code matters.

> [!TRY] Model selection by compression
> ```python
> import numpy as np
> rng = np.random.default_rng(2)
> n, sigma = 60, 0.3
> x = rng.uniform(-1, 1, n)                                  # points arrive in random order
> y = 1 - 2 * x + 3 * x**3 + sigma * rng.standard_normal(n) # true degree is 3
> LOG2E = 1 / np.log(2)
> def gauss_bits(r, var): return 0.5 * np.log2(2 * np.pi * var) + 0.5 * r * r / var * LOG2E
>
> def prequential_bits(k, warm=12):
>     bits = sum(gauss_bits(y[t], 4.0) for t in range(warm))   # same fixed code for the first points
>     for t in range(warm, n):
>         V = np.vander(x[:t], k + 1)                           # (t, k+1): fit only on the past
>         w, *_ = np.linalg.lstsq(V, y[:t], rcond=None)
>         s2 = np.sum((V @ w - y[:t]) ** 2) / max(t - k - 1, 1)
>         v = np.vander(x[t:t+1], k + 1)[0]
>         lev = v @ np.linalg.pinv(V.T @ V) @ v                 # predictive variance grows when extrapolating
>         bits += gauss_bits(y[t] - v @ w, max(s2, 1e-3) * (1 + lev))
>     return bits
>
> print("deg  train NLL bits   two-part (BIC) bits   prequential bits")
> for k in range(10):
>     V = np.vander(x, k + 1)
>     w, *_ = np.linalg.lstsq(V, y, rcond=None)
>     nll = n * 0.5 * np.log2(2 * np.pi * np.e * np.mean((V @ w - y) ** 2))   # data bits at the MLE
>     print(f"{k:3d} {nll:15.1f} {nll + 0.5 * (k + 1) * np.log2(n):20.1f} {prequential_bits(k):18.1f}")
> ```
> Training NLL keeps falling with degree (more parameters always fit better). The two-part code adds about \( \frac{1}{2}\log_2 n \approx 3 \) bits per parameter (Rissanen's asymptotic cost, the same penalty as BIC) and the prequential code charges for poor early predictions; both bottom out at degree 3. Try `n = 20` and see how much harder the choice becomes.

```diagram
{"type":"plot","title":"Code length vs polynomial degree (the TRY above)","x":[0,9],"y":[0,95],"xlabel":"degree","ylabel":"bits",
 "series":[{"label":"training NLL (no model cost)","points":[[0,69.9],[1,61.3],[2,61.2],[3,13.7],[4,11.9],[5,10.4],[6,10.3],[7,9.8],[8,7.7],[9,7.4]],"kind":"line"},
  {"label":"two-part code (BIC)","points":[[0,72.9],[1,67.2],[2,70.1],[3,25.6],[4,26.7],[5,28.2],[6,31],[7,33.5],[8,34.2],[9,36.9]],"kind":"line"},
  {"label":"prequential code","points":[[0,86.2],[1,80.7],[2,91.1],[3,51.7],[4,52.9],[5,55.9],[6,59.9],[7,63.8],[8,67],[9,72.1]],"kind":"line"}],
 "marks":[{"x":3,"label":"true degree"}],
 "caption":"Fit alone always prefers more parameters; any honest code length turns back up past the true complexity."}
```

> [!PITFALL] "Generalization is compression, so smaller models generalize better"
> The bounds say the **description length of the learned hypothesis** (or KL to a prior) controls the gap, not the parameter count; a billion-parameter network can have a short description if its weights are compressible. And "compression of representations" (IB) is a different quantity from "compression of the hypothesis" (MDL, PAC-Bayes). Only the second has theorems behind it.

> [!DEEP] Mutual-information bounds, bits-back, and what is open
> **Information-theoretic generalization bounds.** Xu and Raginsky (NeurIPS 2017): if the loss is \( \sigma \)-sub-Gaussian, the expected generalization gap of a (possibly randomized) algorithm with output \( W \) satisfies \( |\mathbb{E}[R(W) - \hat R_S(W)]| \le \sqrt{2\sigma^2 I(S; W)/m} \). An algorithm that leaks little information about its particular sample cannot overfit it. Noisy iterative algorithms such as SGLD get explicit bounds by summing per-step information (Pensia, Jog and Loh, 2018). Steinke and Zakynthinou (COLT 2020) introduced **conditional mutual information** (CMI), always finite and recovering VC-type bounds. Caveat: for deterministic algorithms on continuous data, \( I(S; W) \) can be infinite, the same pathology that sinks IB measurements.
>
> **Bits-back and variational inference.** Hinton and van Camp (1993) proposed coding network weights with noise: send weights sampled from \( Q \), and recover \( H(Q) \) bits "back" because the receiver can decode the random bits used for sampling. The net cost is \( \mathrm{KL}(Q\|P) \) plus the expected data code: exactly the negative ELBO. Variational Bayes for neural nets, and PAC-Bayes, are MDL in disguise.
>
> **Kolmogorov complexity** \( K(x) \), the length of the shortest program printing \( x \), is the ideal, uncomputable code length. MDL restricts to computable model classes; Solomonoff induction weights every program by \( 2^{-\text{length}} \) and is optimal but uncomputable. Valle-Pérez, Camargo and Louis (ICLR 2019) argue randomly initialised networks are exponentially biased toward low-complexity functions (a "simplicity bias"), giving a PAC-Bayes explanation that does not rely on SGD at all.
>
> **Grokking and compression.** Several analyses track description length or weight norm during grokking: the transition to generalization coincides with a drop in effective complexity, consistent with MDL. Whether this is general beyond small algorithmic tasks is open.
>
> **Open problems.** (1) A bound that is non-vacuous for a large model **and** predicts which of two training recipes generalizes better. (2) A well-defined, estimator-independent notion of representation compression for deterministic networks. (3) Connecting the prequential code length of pre-training to downstream capability in a quantitative way.

> [!REMEMBER]
> - Log loss = code length: \( -\log_2 p \) bits; cross-entropy training is compression, and single-epoch training is prequential coding.
> - Occam: \( R(h) \le \hat R(h) + \sqrt{(\ell(h)\ln 2 + \ln(1/\delta))/(2m)} \); PAC-Bayes replaces \( \ell(h)\ln 2 \) by \( \mathrm{KL}(Q\|P) \) and gives the only non-vacuous deep-net bounds.
> - The information bottleneck is a fine objective but an unproven explanation: its compression phase depends on activations and MI estimators (Saxe et al. 2018).

### Check yourself
- Why is cross-entropy loss a code length? :: By Kraft and arithmetic coding, an outcome of model probability \( p \) can be encoded in about \( -\log_2 p \) bits, so average log loss is average compressed size.
- What does the Occam bound charge each hypothesis for? :: Its own description length \( \ell(h) \) under a code fixed before seeing data, via a union bound weighted by \( 2^{-\ell(h)} \).
- In PAC-Bayes, what replaces the description length? :: \( \mathrm{KL}(Q\|P) \) between the posterior over weights and a data-independent prior.
- Why does prequential coding not need a separate model-cost term? :: Each point is coded by a model trained only on earlier points, so complexity is paid for through poor early predictions.
- What did Saxe et al. (2018) find about the IB compression phase? :: It appears with double-sided saturating activations like tanh but not with ReLU, and generalization does not require it.

### Flashcards
- Kraft inequality :: A prefix code with lengths \( \ell(z) \) exists iff \( \sum_z 2^{-\ell(z)} \le 1 \); code lengths are \( -\log_2 \) probabilities.
- Two-part MDL :: Choose \( H \) minimising \( L(H) + L(D \mid H) \) (Rissanen 1978).
- Occam bound :: \( R(h) \le \hat R(h) + \sqrt{(\ell(h)\ln 2 + \ln(1/\delta))/(2m)} \) for all \( h \) at once.
- PAC-Bayes bound :: \( \mathbb{E}_Q R \le \mathbb{E}_Q\hat R + \sqrt{(\mathrm{KL}(Q\|P) + \ln(2\sqrt{m}/\delta))/(2m)} \).
- Prequential code length :: \( \sum_t -\log_2 p(y_t \mid x_t; \hat\theta(z_{<t})) \): predict each point before training on it.
- Information bottleneck objective :: \( \min_{p(t|x)} I(X;T) - \beta I(T;Y) \).
- Xu–Raginsky bound :: Expected generalization gap \( \le \sqrt{2\sigma^2 I(S;W)/m} \).
- Bits-back coding :: Net cost of coding noisy weights is \( \mathrm{KL}(Q\|P) \) plus expected data code, i.e. the negative ELBO.

# ML theory rapid-fire: questions you will get in the room
<!-- mins: 15 | tags: learning-theory, optimization, review, rapid-fire, interview -->

> [!TLDR]
> A review deck for the whole track: one-line answers to the theory and optimization questions that come up in research discussions, paper reading groups and interviews, plus a back-of-envelope calculator and a checklist for reading any theory paper. Answer each out loud in under 30 seconds before reading the answer.

> [!DEF] Vacuous bound
> A guarantee that is mathematically true but says nothing useful because its value is no better than a trivial answer, for example a bound on error probability that exceeds 1. A non-vacuous bound falls below that trivial value.

## How to use this lesson

Cover the answer, say yours, then compare. If you cannot produce the formula, go back to the lesson named in brackets. The goal is not recitation: every answer should contain one precise statement and one caveat.

```diagram
{"type":"mindmap","width":540,"center":"30-second answers","branches":[
 {"label":"Generalization","items":["ERM within 2ε","PAC, VC, Rademacher","No free lunch","Bias-variance"]},
 {"label":"Convex optimization","items":["η < 2/L","κ log(1/ε) vs √κ","KKT, duality"]},
 {"label":"Stochastic training","items":["Noise floor ∝ ησ²/B","Critical batch","Adam vs AdamW"],"hl":true},
 {"label":"Curvature","items":["Newton, Fisher","K-FAC, Shampoo","Edge of stability"]},
 {"label":"Deep learning theory","items":["Double descent","Implicit bias","NTK vs μP","Flat minima debate"]},
 {"label":"Scaling and information","items":["C ≈ 6ND","20 tokens/param","MDL, PAC-Bayes","IB status"]}]}
```

## The questions

**Generalization**
- **Why does ERM work at all?** If every empirical risk in the class is within \( \varepsilon \) of its true risk (uniform convergence), ERM is within \( 2\varepsilon \) of the best in class. [Risk and ERM]
- **What does VC dimension buy you?** A gap of order \( \sqrt{(d\ln(m/d) + \ln(1/\delta))/m} \) for infinite classes; caveat: vacuous for large networks. [VC dimension]
- **Why prefer Rademacher complexity?** It is data-dependent and dimension-free for norm-bounded classes (\( BX/\sqrt{m} \) for linear predictors). [Rademacher]
- **What does no-free-lunch really say?** Averaged over all target functions, every learner is equally bad off-sample; learning needs a prior or inductive bias. [No free lunch]
- **Is bias-variance dead?** No: the identity is exact for squared loss; what died is the assumption that variance grows monotonically with parameter count. [Bias-variance, double descent]

**Optimization**
- **Largest stable GD step?** \( \eta < 2/L \); \( \eta = 1/L \) guarantees decrease \( \ge \|\nabla f\|^2/(2L) \). [GD]
- **GD vs accelerated rates?** \( O(\kappa\log(1/\varepsilon)) \) vs \( O(\sqrt{\kappa}\log(1/\varepsilon)) \) steps; acceleration is optimal for first-order methods. [GD, momentum]
- **Why decay the learning rate in SGD?** Constant steps stall at a noise floor \( \propto \eta\sigma^2/B \). [SGD]
- **What is the critical batch size?** About the gradient noise scale \( \mathrm{tr}\Sigma/\|G\|^2 \); below it, doubling \( B \) halves steps; above it, compute is wasted. [SGD]
- **Why AdamW over Adam + L2?** Adam divides the L2 gradient by \( \sqrt{v} \), so decay becomes non-uniform; AdamW decays outside the normalisation. [Adam]
- **Does Adam converge?** Not always: it fails on constructed problems for small \( \beta_2 \) (Reddi et al. 2018), converges to a neighbourhood for \( \beta_2 \) near 1 (Zhang et al. 2022). [Adam]
- **What does KKT complementary slackness say?** \( \lambda_i f_i(x^*) = 0 \): only binding constraints carry a price; in SVMs, only support vectors have \( \alpha_i > 0 \). [KKT]
- **Natural gradient in one line?** \( -F^{-1}\nabla L \), steepest descent when distance is KL between predictions; equals Gauss–Newton for canonical losses. [Second-order]

**Deep learning theory and scaling**
- **Why does a network with more parameters than data generalize?** The algorithm's implicit bias (min norm, max margin, flatness) picks a simple interpolator among many. [Double descent]
- **What causes the double-descent peak?** Near \( p = n \) the design matrix is ill-conditioned and the min-norm fit amplifies label noise. [Double descent]
- **What is the edge of stability?** Full-batch GD drives sharpness up to about \( 2/\eta \), where it hovers while loss keeps falling. [Flat vs sharp]
- **Is the NTK how real networks learn?** No: it is the lazy regime with frozen features; real networks learn features (mean-field, \( \mu \)P). [NTK]
- **Chinchilla in one line?** Minimise \( E + A/N^\alpha + B/D^\beta \) under \( 6ND = C \): \( N, D \propto \sqrt{C} \), about 20 tokens per parameter. [Scaling laws]
- **Is "compression explains generalization" true?** For hypothesis description length (MDL, PAC-Bayes), yes, as theorems; for representation compression (IB), unproven. [Information]

## Worked example: a strong 30-second answer

"Why do LLMs use warmup?" **Statement**: early in training Adam's second-moment estimates are based on few samples and the loss is sharp, so large steps are unstable; warmup ramps \( \eta \) while sharpness falls and \( v \) stabilises. **Number**: typical warmups are hundreds to a few thousand steps. **Caveat**: there are two explanations (variance of the adaptive learning rate, Liu et al. 2020; curvature reduction, Gilmer et al. 2022; Kalra and Barkeshli 2024) and they agree on the advice, not the mechanism.

> [!TRY] Back-of-envelope theory calculator
> ```python
> import numpy as np
>
> def pac_realizable(H, eps, delta):  return np.ceil((np.log(H) + np.log(1 / delta)) / eps)
> def pac_agnostic(H, eps, delta):    return np.ceil(2 * np.log(2 * H / delta) / eps ** 2)
> def occam_gap(bits, m, delta):      return np.sqrt((bits * np.log(2) + np.log(1 / delta)) / (2 * m))
> def gd_steps(kappa, tol):           return np.ceil(kappa * np.log(1 / tol))
> def nesterov_steps(kappa, tol):     return np.ceil(np.sqrt(kappa) * np.log(1 / tol))
> def chinchilla(C):                  N = np.sqrt(C / 120); return N, 20 * N   # 6 * N * (20 N) = C
>
> print("samples, |H| = 2^20, eps = 0.01, delta = 0.05:",
>       f"realizable {pac_realizable(2**20, 0.01, 0.05):,.0f}, agnostic {pac_agnostic(2**20, 0.01, 0.05):,.0f}")
> print(f"Occam gap, 10,000-bit model, m = 1e6: {occam_gap(1e4, 1e6, 0.05):.3f}")
> for kappa in (1e2, 1e4, 1e6):
>     print(f"kappa {kappa:.0e}: GD {gd_steps(kappa, 1e-6):,.0f} steps, Nesterov {nesterov_steps(kappa, 1e-6):,.0f}")
> for C in (1e21, 5.76e23, 1e25):
>     N, D = chinchilla(C)
>     print(f"C = {C:.2e} FLOPs: about {N/1e9:,.1f}B params on {D/1e12:,.2f}T tokens")
> ```
> Predict each output before running it. The agnostic sample size is about 200 times the realizable one at \( \varepsilon = 0.01 \): that is the \( 1/\varepsilon \) vs \( 1/\varepsilon^2 \) gap (times a factor 2 from the constants). At Gopher's budget the 20-tokens rule returns about 69B parameters on 1.4T tokens, i.e. Chinchilla.

> [!PITFALL] Quoting a bound as if it were a prediction
> Most worst-case bounds are loose by orders of magnitude and some are vacuous at real scale. Quote them for their **dependence** ("the gap shrinks like \( 1/\sqrt{m} \)", "steps grow like \( \kappa \)") and say so explicitly. Saying "VC theory predicts this network overfits" is a misreading: it only fails to guarantee that it will not.

> [!DEEP] How to read a theory or optimization paper in 15 minutes
> 1. **Find the main theorem and rewrite it in words**: what is bounded, by what, with what probability, over what randomness.
> 2. **List the assumptions**: i.i.d. data? bounded loss? realizability? convexity, \( L \)-smoothness, bounded gradients, bounded variance? infinite width, small learning rate, or gradient flow instead of finite steps? Each one excludes part of practice; the edge of stability, for instance, violates "\( \eta < 2/L \)".
> 3. **Check the quantifiers**: "for every distribution there exists a sample size" is weaker than "there exists a sample size that works for every distribution". Lower-bound constructions (Adam's failure, no-free-lunch) choose the problem **after** the algorithm.
> 4. **Unpack the big-O**: what hides in \( \tilde O \) (log factors, dimension, \( 1/\delta \)), and how do constants scale with width, depth and dimension? A rate with a factor \( 2^{\text{depth}} \) is not a rate.
> 5. **Compare to the lower bound**: is the result tight (matches a known lower bound) or just an upper bound? Minimax-optimal rates are statements about the worst case, not about your data.
> 6. **Plug in numbers**: evaluate the bound at a realistic \( m \), \( d \), \( \kappa \). If it exceeds 1 (for a probability) or the trivial bound, the theorem is about shape only.
> 7. **For empirical claims**, ask whether each configuration had its learning rate tuned separately (many "X generalizes better" results vanish under per-config tuning), how many seeds were run, and whether the trend held across at least two orders of magnitude.
>
> **Phrases decoded.** "Benign" landscape: no spurious local minima under assumptions. "Implicit regularization": the algorithm, not the loss, selects the solution. "Mean-field": infinite-width limit with \( 1/n \) output scaling, features learn. "Lazy": the model equals its linearisation. "Non-vacuous": bound below the trivial value (e.g. < 1 for error). "Sample complexity": data needed for an \( (\varepsilon, \delta) \) guarantee. "Oracle complexity": number of gradient (or Hessian) evaluations, the currency of optimization lower bounds.

> [!REMEMBER]
> - Every strong answer has a precise statement (formula or number) and a caveat (assumption, regime, or contested evidence).
> - Know the five core numbers: \( 2\varepsilon \) for ERM, \( 2/L \) for stability, \( \sqrt{\kappa} \) for acceleration, \( \mathrm{tr}\Sigma/\|G\|^2 \) for the critical batch, and about 20 tokens per parameter.
> - Read theory papers assumptions-first and quantifiers-second; plug in numbers before believing any bound.

### Check yourself
- In one sentence, why can a network with 10x more parameters than examples generalize? :: The training algorithm's implicit bias picks a low-complexity interpolator (small norm, large margin, flat) among the many that fit.
- What two facts does Adam's convergence story combine? :: It can provably fail when \( \beta_2 \) is small relative to the problem, yet converges to a neighbourhood when \( \beta_2 \) is close to 1 for a fixed problem.
- Give the compute-optimal split with the 20-tokens rule for budget \( C \). :: \( N = \sqrt{C/120} \), \( D = 20N \), since \( C = 6ND = 120N^2 \).
- What is the difference between MDL and the information bottleneck? :: MDL measures the description length of the hypothesis and gives theorems; IB measures compression of internal representations and is an unproven explanation.
- What is the first thing to check in an optimization paper's main theorem? :: Its assumptions (convexity, smoothness, bounded gradients or variance, step-size regime) and whether practice satisfies them.

### Flashcards
- ERM guarantee from uniform convergence :: \( R(h_S) \le R(h^*) + 2\varepsilon \).
- Five core numbers of the track :: \( 2\varepsilon \) (ERM), \( 2/L \) (stability), \( \sqrt{\kappa} \) (acceleration), \( \mathrm{tr}\Sigma/\|G\|^2 \) (critical batch), about 20 (tokens per parameter).
- 20-tokens compute-optimal size :: \( N = \sqrt{C/120} \), \( D = 20N \).
- Agnostic vs realizable sample complexity :: \( 1/\varepsilon^2 \) vs \( 1/\varepsilon \), because estimating error rates away from 0 fights Bernoulli variance.
- Edge of stability in one line :: Sharpness rises to about \( 2/\eta \) and hovers there while the loss keeps decreasing.
- Lazy vs rich regime :: Lazy: model equals its linearisation, fixed kernel. Rich: features move \( \Theta(1) \), e.g. \( \mu \)P.
- Non-vacuous bound :: A generalization bound below the trivial value; for deep nets achieved only by PAC-Bayes or compression bounds.
- Reading-a-theorem order :: Statement in words, assumptions, quantifiers, hidden constants, lower bound, plug in numbers.

