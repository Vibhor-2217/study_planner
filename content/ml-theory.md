# Learning theory and optimization: the map
<!-- mins: 10 | tags: learning-theory, optimization, overview -->

> [!TLDR]
> Every trained model is wrong for exactly three reasons: the model family cannot express the truth (**approximation error**), a finite sample misled you (**estimation error**), or the optimizer stopped short (**optimization error**). Learning theory studies the second, optimization theory the third, and modern deep-learning theory studies why huge networks somehow keep all three small at once. This track gives you the vocabulary and proofs to read papers about any of them.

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

<!-- APPEND-MARKER -->
