# Probabilistic ML: the map
<!-- mins: 8 | tags: overview, bayesian, inference, map -->

> [!TLDR]
> Probabilistic ML treats every unknown (parameters, hidden causes, future data) as a random variable and answers questions with probability distributions instead of single numbers. Almost every method in this track is one of three ways to compute or approximate one object: the posterior \( p(z \mid x) \).

## The problem

A standard neural network says "cat, 0.97". It cannot tell you whether that 0.97 is trustworthy, whether the input looks like anything it has seen, or how its answer would change with more data.

Probabilistic ML gives you a language for those questions. It also unifies a zoo of methods you have already met (linear regression, k-means, PCA, VAEs, diffusion, Kalman filters, HMMs) as special cases of one recipe.

## The intuition

Write down a story of how the data was generated (a **generative model**). Then run the story backwards: given what you observed, which hidden settings of the story are plausible? That backward step is **inference**, and Bayes' rule is its only law.

```diagram
{"type":"mindmap","center":"Probabilistic ML","branches":[
 {"label":"Foundations","items":["Bayes rule","MLE / MAP / full Bayes","Conjugate priors","Exponential family"]},
 {"label":"Latent variables","items":["Mixtures (GMM)","EM","HMMs","Kalman / SSMs"]},
 {"label":"Approximate inference","items":["Variational (ELBO)","Monte Carlo","MCMC / HMC"],"hl":true},
 {"label":"Function priors","items":["Bayesian linear regression","Gaussian processes"]},
 {"label":"Structure and cause","items":["Bayesian networks","MRFs","d-separation","do-calculus"]},
 {"label":"Practice","items":["Uncertainty in deep nets","Calibration","PyMC / NumPyro"]}]}
```

## How it works: one equation, three strategies

$$
p(z \mid x) = \frac{p(x \mid z)\, p(z)}{p(x)}, \qquad p(x) = \int p(x \mid z)\, p(z)\, dz
$$

Here \( x \) is what you observe, \( z \) is everything you do not observe (parameters, cluster labels, hidden states), \( p(z) \) is the **prior**, \( p(x \mid z) \) the **likelihood**, \( p(z \mid x) \) the **posterior**, and \( p(x) \) the **evidence** (marginal likelihood).

The numerator is easy to evaluate. The denominator is an integral over every possible \( z \), and that integral is the whole difficulty of the field. You either get lucky (closed form), optimize an approximation, or sample.

```diagram
{"type":"flow","title":"How every method in this track computes the posterior","nodes":[
 {"id":"m","label":"Model p(x, z)","sub":"prior x likelihood","col":1,"row":0},
 {"id":"e","label":"Exact","sub":"conjugate, GP, Kalman, HMM","col":0,"row":1},
 {"id":"o","label":"Optimize","sub":"MAP, EM, VI, Laplace","col":1,"row":1,"hl":true},
 {"id":"s","label":"Sample","sub":"MC, importance, MCMC, HMC","col":2,"row":1},
 {"id":"p","label":"Posterior p(z | x)","sub":"predict, decide, explain","col":1,"row":2}],
 "edges":[{"from":"m","to":"e","label":"lucky algebra"},{"from":"m","to":"o"},{"from":"m","to":"s","label":"no closed form"},
 {"from":"e","to":"p"},{"from":"o","to":"p","label":"approximate q(z)"},{"from":"s","to":"p","label":"samples"}],
 "caption":"Exact inference when the algebra allows; otherwise trade bias (optimize) against compute (sample)."}
```

## Worked example: the same recipe, four disguises

| Method you know | Hidden \( z \) | Inference used |
|---|---|---|
| Ridge regression | weights \( w \) | MAP with a Gaussian prior |
| k-means | cluster labels | hard-assignment limit of EM on a GMM |
| Kalman filter | true position over time | exact Gaussian posterior, recursively |
| VAE | latent code per image | amortized variational inference |

Each row is "write the generative story, then invert it". Once you see this, new papers become easier: ask "what is \( z \), what is the model, and how do they approximate the posterior?"

> [!KEY]
> The three questions to ask of any probabilistic method: What is the generative model? What is latent? How is the posterior computed or approximated?

> [!TRY]
> Run this to see why the evidence integral is hard: grid integration cost explodes with dimension.
>
> ```python
> import numpy as np
> # Evidence p(x) = integral of p(x|z)p(z) dz. On a grid with 50 points per axis:
> for d in [1, 2, 5, 10, 20]:
>     print(f"d={d:2d}: grid points needed = {50.0**d:.3e}")
> # d=20 needs ~1e34 likelihood evaluations. This is why we need EM, VI and MCMC.
> ```

> [!PITFALL]
> "Bayesian" does not mean "uses Bayes' rule once". Every classifier that outputs \( p(y \mid x) \) uses conditional probability. Bayesian methods put distributions over the **parameters or latent variables** and average over them.

> [!DEEP] The three integrals behind everything
> Nearly every computational problem in probabilistic ML is one of: **normalization** (\( p(x) = \int p(x, z)\,dz \)), **marginalization** (\( p(z_1 \mid x) = \int p(z_1, z_2 \mid x)\, dz_2 \)), or **expectation** (\( \mathbb{E}_{p(z \mid x)}[f(z)] \), which covers prediction, decisions and gradients).
>
> Exact methods exploit structure: conjugacy makes the integral a ratio of known normalizers; Gaussians are closed under conditioning and marginalization (GPs, Kalman filters); chain-structured discrete models allow dynamic programming (HMM forward-backward, belief propagation on trees).
>
> When structure runs out, the two families trade off differently. Variational methods turn integration into optimization, are fast and scale with SGD, but are biased (they find the best member of a restricted family). MCMC is asymptotically exact but slow, hard to diagnose, and awkward on GPUs. Modern practice mixes them: amortized VI in VAEs and diffusion models, HMC/NUTS in Stan and PyMC for scientific models, Laplace approximations for cheap uncertainty in deep nets.
>
> Canonical references for this whole track: Bishop, *Pattern Recognition and Machine Learning* (2006); Murphy, *Probabilistic Machine Learning: An Introduction* (2022) and *Advanced Topics* (2023); Koller and Friedman, *Probabilistic Graphical Models* (2009).

> [!REMEMBER]
> - Probabilistic ML = generative story + inference (run the story backwards with Bayes' rule).
> - The evidence integral \( p(x) \) is the bottleneck; methods differ in how they dodge it.
> - Exact when structure allows (conjugate, Gaussian, chains); otherwise optimize (VI/EM) or sample (MCMC).

### Check yourself
- What are the prior, likelihood, posterior and evidence in Bayes' rule? :: \( p(z) \), \( p(x \mid z) \), \( p(z \mid x) \), and \( p(x)=\int p(x\mid z)p(z)\,dz \) respectively.
- Why is the posterior hard to compute in general? :: The evidence is an integral over all latent configurations, exponential in dimension for grids and intractable in general.
- Name the three families of inference strategies. :: Exact (closed form), optimization-based approximations (MAP, EM, VI, Laplace), and sampling (Monte Carlo, MCMC).
- k-means is a special case of what? :: EM for a Gaussian mixture with shared isotropic covariance in the limit of zero variance (hard assignments).

### Flashcards
- Posterior :: \( p(z \mid x) \propto p(x \mid z)\,p(z) \): belief about unknowns after seeing data.
- Evidence (marginal likelihood) :: \( p(x)=\int p(x\mid z)p(z)\,dz \); normalizer of the posterior and score for comparing models.
- Three questions for any probabilistic method :: What is the generative model, what is latent, and how is the posterior computed or approximated?
- VI vs MCMC in one line :: VI optimizes a biased approximation fast; MCMC samples the exact posterior asymptotically but slowly.
- Gaussians are closed under... :: Marginalization, conditioning and linear maps; this makes GPs and Kalman filters exact.

# The Bayesian view: priors, likelihoods, posteriors
<!-- mins: 14 | tags: bayes, MLE, MAP, posterior predictive, coin -->

> [!TLDR]
> MLE picks the parameter that makes the data most likely; MAP adds a prior and picks the posterior's peak; full Bayes keeps the whole posterior and averages predictions over it. With little data they disagree sharply, and full Bayes is the one that stays honest.

## The problem

You flip a new coin 3 times and get 3 heads. MLE says the coin lands heads with probability 1, so it predicts tails is impossible. Nobody believes that. Something is missing: what you knew about coins before flipping.

## The intuition

Think of a detective. The **prior** is the suspect list before evidence. The **likelihood** scores how well each suspect explains the clue. The **posterior** is the updated list: prior times fit, renormalized. A suspect with zero prior can never become guilty, however good the fit.

```diagram
{"type":"plot","title":"Coin after 3 heads in 3 flips","x":[0,1],"y":[0,4.2],"xlabel":"theta = P(heads)","ylabel":"density","series":[
 {"label":"prior Beta(2,2)","fn":"6*x*(1-x)","style":"dashed"},
 {"label":"likelihood theta^3 (scaled)","fn":"4*x^3"},
 {"label":"posterior Beta(5,2)","fn":"30*x^4*(1-x)"}],
 "marks":[{"x":0.8,"label":"MAP 0.8"},{"x":0.714,"label":"mean 0.71"}],
 "caption":"The posterior is prior times likelihood: pulled toward 1 by the data, held back by the prior. MLE sits at the far right edge, theta = 1."}
```

## How it works

**Bayes' rule for parameters.** For data \( \mathcal{D} \) and parameters \( \theta \):

$$
p(\theta \mid \mathcal{D}) = \frac{p(\mathcal{D} \mid \theta)\, p(\theta)}{p(\mathcal{D})} \;\propto\; p(\mathcal{D} \mid \theta)\, p(\theta)
$$

\( p(\theta) \) is the prior, \( p(\mathcal{D} \mid \theta) \) the likelihood (a function of \( \theta \), not a distribution over it), and \( \propto \) means "equal up to a constant that does not depend on \( \theta \)".

**Three ways to use it.**

$$
\hat\theta_{\text{MLE}} = \arg\max_\theta \log p(\mathcal{D} \mid \theta), \qquad
\hat\theta_{\text{MAP}} = \arg\max_\theta \big[\log p(\mathcal{D} \mid \theta) + \log p(\theta)\big]
$$

$$
p(x_* \mid \mathcal{D}) = \int p(x_* \mid \theta)\, p(\theta \mid \mathcal{D})\, d\theta
$$

The last line is the **posterior predictive**: the probability of a new point \( x_* \), averaged over every parameter value weighted by how plausible it is. MLE and MAP instead plug in one \( \hat\theta \) ("plug-in prediction").

> [!KEY] MAP is regularized MLE
> A Gaussian prior \( w \sim \mathcal{N}(0, \tau^2 I) \) adds \( -\tfrac{1}{2\tau^2}\lVert w\rVert^2 \) to the log-likelihood: that is L2 / weight decay. A Laplace prior gives L1 (lasso). Every regularizer you have used is a prior in disguise.

```diagram
{"type":"compare","title":"Three levels of being Bayesian","cols":[
 {"title":"MLE","points":["Maximize likelihood only","No prior","Overfits small data"],"verdict":"theta = 1.0"},
 {"title":"MAP","points":["Maximize likelihood x prior","Prior = regularizer","Still one point"],"verdict":"theta = 0.8"},
 {"title":"Full Bayes","points":["Keep the whole posterior","Average predictions","Uncertainty for free"],"verdict":"P(H) = 0.714","hl":true}]}
```

## Worked example

Prior \( \theta \sim \text{Beta}(2, 2) \), density \( 6\theta(1-\theta) \): a mild belief that coins are roughly fair. Data: 3 heads, 0 tails, likelihood \( \theta^3 \).

1. Posterior \( \propto \theta^3 \cdot \theta(1-\theta) = \theta^4 (1-\theta) \), which is \( \text{Beta}(5, 2) \), density \( 30\,\theta^4(1-\theta) \).
2. MLE: maximize \( \theta^3 \) on \( [0,1] \): \( \hat\theta = 1 \).
3. MAP: mode of Beta(5,2) \( = \frac{5-1}{5+2-2} = 0.8 \).
4. Posterior mean \( = \frac{5}{7} \approx 0.714 \). This is also the posterior predictive \( P(\text{next is H}) \).
5. P(next two both heads): full Bayes gives \( \mathbb{E}[\theta^2] = \frac{5 \cdot 6}{7 \cdot 8} \approx 0.536 \); plug-in MAP gives \( 0.8^2 = 0.64 \); plug-in MLE gives \( 1 \).

Full Bayes is more cautious because it remembers that \( \theta \) might be 0.5 as well as 0.9.

> [!TRY]
> Grid posterior: works for any 1-D prior and likelihood.
>
> ```python
> import numpy as np
> theta = np.linspace(0, 1, 100001)            # grid over the parameter
> prior = 6 * theta * (1 - theta)              # Beta(2,2) density
> lik = theta**3                               # 3 heads, 0 tails
> post = prior * lik
> post /= np.trapezoid(post, theta)            # normalize: divide by the evidence
> print("MLE  :", theta[np.argmax(lik)])                       # 1.0
> print("MAP  :", round(theta[np.argmax(post)], 4))            # 0.8
> print("mean :", round(np.trapezoid(theta * post, theta), 4)) # 0.7143
> print("P(HH) full Bayes:", round(np.trapezoid(theta**2 * post, theta), 4))  # 0.5357
> # Evidence p(D): the normalizer we divided by
> print("p(D) :", round(np.trapezoid(prior * lik, theta), 4))  # 0.2 = 6 * B(5,2) = 6/30
> ```

> [!ANALOGY]
> MLE is a student who memorizes three exam questions and concludes the course has only those. MAP is a student with some common sense. Full Bayes is a student who answers "probably, but here is how sure I am".

## Pitfalls

> [!PITFALL] MAP is not invariant to reparameterization
> The MLE of \( \theta \) and of \( \log\theta \) correspond. The MAP does not: a density changes by a Jacobian factor when you change variables, so its peak moves. The posterior mean and full posterior are the coherent objects; the mode is a convenience.

> [!PITFALL] A zero prior is forever
> If \( p(\theta) = 0 \) somewhere, no data can make the posterior positive there (Cromwell's rule). Use priors with full support unless the value is truly impossible.

> [!DEEP] What experts know about posteriors
> **Bernstein-von Mises.** For regular finite-dimensional models with a prior that is positive near the truth, as \( n \to \infty \) the posterior approaches \( \mathcal{N}\big(\hat\theta_{\text{MLE}},\, (n I(\theta_0))^{-1}\big) \), where \( I \) is the Fisher information. The prior washes out at rate \( 1/n \); Bayesian and frequentist intervals agree asymptotically. It can fail in high dimensions, for non-identifiable models (mixtures, neural nets) and at parameter boundaries.
>
> **Decision theory picks the point estimate.** Under squared loss the Bayes-optimal point is the posterior mean; under absolute loss, the median; under 0-1 loss (discrete), the mode. "MAP vs mean" is really "which loss do you care about".
>
> **Modes can be atypical.** In high dimension, almost no probability mass sits near the mode (the typical set of a \( d \)-dim standard Gaussian lies at radius \( \approx\sqrt{d} \)). This is why MAP estimates of high-dimensional latents can look unlike samples, and why sampling-based methods target mass, not peaks.
>
> **The evidence scores models.** \( p(\mathcal{D} \mid \mathcal{M}) = \int p(\mathcal{D}\mid\theta,\mathcal{M})p(\theta\mid\mathcal{M})d\theta \) automatically penalizes complexity: a flexible model spreads its prior over many datasets, so it assigns less to the one observed (the "Bayesian Occam's razor", MacKay 1992). The ratio of evidences is the Bayes factor. It is sensitive to prior width in a way the posterior is not, so vague priors can make Bayes factors meaningless.
>
> **Interpretations.** Frequentists treat \( \theta \) as fixed and data as random; a 95% confidence interval covers the truth in 95% of repeated experiments. Bayesians condition on the observed data; a 95% credible interval contains \( \theta \) with 95% posterior probability. Both are useful; the confusion between them is a classic interview probe.

> [!REMEMBER]
> - Posterior \( \propto \) likelihood \( \times \) prior; MAP = regularized MLE (Gaussian prior = L2, Laplace prior = L1).
> - Full Bayes predicts by averaging over the posterior: \( p(x_*\mid\mathcal{D}) = \int p(x_*\mid\theta)p(\theta\mid\mathcal{D})d\theta \).
> - With little data the three disagree; with lots of data they converge (Bernstein-von Mises).

### Check yourself
- After 3 heads in 3 flips with a Beta(2,2) prior, what are the MLE, MAP and posterior mean? :: 1.0, 0.8, and 5/7 ≈ 0.714.
- Which prior turns MAP into ridge regression? :: A zero-mean Gaussian prior on the weights; the L2 strength is \( \lambda = \sigma^2/\tau^2 \) (noise variance over prior variance).
- Why is the posterior predictive more cautious than a plug-in prediction? :: It averages over all plausible parameters, so uncertainty about \( \theta \) widens the predictive distribution.
- Which point estimate minimizes expected squared error under the posterior? :: The posterior mean.
- Why is MAP not invariant to reparameterization? :: Densities pick up a Jacobian factor under a change of variables, which moves the mode.

### Flashcards
- MLE :: \( \arg\max_\theta \log p(\mathcal{D}\mid\theta) \); ignores the prior.
- MAP :: \( \arg\max_\theta [\log p(\mathcal{D}\mid\theta) + \log p(\theta)] \); the posterior mode; regularized MLE.
- Posterior predictive :: \( p(x_*\mid\mathcal{D})=\int p(x_*\mid\theta)\,p(\theta\mid\mathcal{D})\,d\theta \).
- Gaussian prior on weights equals... :: L2 regularization (weight decay); Laplace prior equals L1.
- Bernstein-von Mises :: With lots of data the posterior becomes Gaussian around the MLE with covariance \( (nI)^{-1} \); the prior washes out.
- Cromwell's rule :: Never give zero prior probability to something possible; no data can revive it.
- Credible vs confidence interval :: Credible: 95% posterior probability \( \theta \) is inside. Confidence: procedure covers fixed \( \theta \) in 95% of repetitions.

# Conjugate priors: Beta-Binomial and Normal-Normal
<!-- mins: 13 | tags: conjugacy, beta, binomial, gaussian, sequential updating, thompson sampling -->

> [!TLDR]
> A prior is conjugate to a likelihood when the posterior has the same family as the prior, so updating is just adding counts or precisions. Beta-Binomial and Normal-Normal are the two you must know cold; they power A/B testing, bandits, smoothing and the Kalman filter.

## The problem

The posterior integral is usually intractable. But for some prior-likelihood pairs, the algebra closes: the posterior is a known distribution with updated parameters. No integrals, no sampling, just arithmetic. That is what makes online updating cheap.

## The intuition

A Beta(\( a, b \)) prior behaves like having already seen \( a \) heads and \( b \) tails ("pseudo-counts"). Each real flip adds one to the right counter. The curve narrows as counts grow, and it does not care whether you process flips one at a time or all at once.

```diagram
{"type":"plot","title":"Sequential updating: Beta posterior over P(heads), true p = 0.7","x":[0,1],"y":[0,7],"xlabel":"theta","ylabel":"density","series":[{"label":"Beta(1,1): no data","fn":"1+0*x"}],
 "marks":[{"x":0.7,"label":"true 0.7"}],
 "steps":[
  {"series":[{"label":"Beta(1,1): no data","fn":"1+0*x"}],"note":"Uniform prior: every bias equally plausible. Pseudo-counts a = 1, b = 1."},
  {"series":[{"label":"Beta(2,1): after H","fn":"2*x"}],"note":"One head: add 1 to a. Density now leans right, but theta near 0.2 is still plausible."},
  {"series":[{"label":"Beta(3,2): after H T H","fn":"12*x^2*(1-x)"}],"note":"Three flips (2H, 1T). Mode at 2/3; still very wide."},
  {"series":[{"label":"Beta(8,4): 7H 3T","fn":"1320*x^7*(1-x)^3"}],"note":"Ten flips. Mean 8/12 = 0.67. Width shrinks like 1/sqrt(n)."},
  {"series":[{"label":"Beta(36,16): 35H 15T","fn":"exp(32.374146+35*log(x)+15*log(1-x))"}],"note":"Fifty flips. Posterior sd about 0.06, concentrated near the truth. Same result as one batch update."}]}
```

## How it works

**Beta-Binomial.** Prior \( \theta \sim \text{Beta}(a, b) \) with density \( \propto \theta^{a-1}(1-\theta)^{b-1} \). Observe \( h \) heads and \( t \) tails, likelihood \( \propto \theta^h (1-\theta)^t \). Multiply:

$$
p(\theta \mid h, t) \propto \theta^{a+h-1}(1-\theta)^{b+t-1} \;\Rightarrow\; \theta \mid \mathcal{D} \sim \text{Beta}(a+h,\; b+t)
$$

Posterior mean \( \frac{a+h}{a+b+n} \) with \( n = h + t \): a weighted average of the prior mean \( \frac{a}{a+b} \) and the data frequency \( \frac{h}{n} \), with weights \( a+b \) and \( n \). The prior "counts as" \( a+b \) observations.

**Normal-Normal (known noise).** Prior on an unknown mean \( \mu \sim \mathcal{N}(\mu_0, \tau_0^2) \); data \( x_i \sim \mathcal{N}(\mu, \sigma^2) \) with \( \sigma \) known. Then \( \mu \mid \mathcal{D} \sim \mathcal{N}(\mu_n, \tau_n^2) \) with

$$
\frac{1}{\tau_n^2} = \frac{1}{\tau_0^2} + \frac{n}{\sigma^2}, \qquad
\mu_n = \tau_n^2 \left( \frac{\mu_0}{\tau_0^2} + \frac{\sum_i x_i}{\sigma^2} \right)
$$

In words: **precisions add** (precision = 1/variance), and the posterior mean is the **precision-weighted average** of the prior mean and the data. This single fact is the heart of the Kalman filter.

| Likelihood | Conjugate prior | Posterior update |
|---|---|---|
| Bernoulli / Binomial \( (\theta) \) | Beta\( (a,b) \) | \( a \mathrel{+}= h,\ b \mathrel{+}= t \) |
| Categorical / Multinomial | Dirichlet\( (\alpha) \) | \( \alpha_k \mathrel{+}= n_k \) |
| Poisson \( (\lambda) \) | Gamma\( (\alpha, \beta) \) | \( \alpha \mathrel{+}= \sum x_i,\ \beta \mathrel{+}= n \) |
| Normal, known \( \sigma \) | Normal | precisions add |
| Normal, unknown \( \mu, \sigma^2 \) | Normal-Inverse-Gamma | predictive is Student-t |

## Worked example: Normal-Normal

A sensor reads temperature with noise sd \( \sigma = 5 \). Prior on the true value: \( \mathcal{N}(70, 10^2) \). Readings: 82, 78, 85 (sum 245, mean 81.67).

1. Prior precision \( 1/100 = 0.01 \); data precision \( 3/25 = 0.12 \); posterior precision \( 0.13 \), so \( \tau_n^2 = 7.69 \), \( \tau_n = 2.77 \).
2. \( \mu_n = 7.69 \times (70/100 + 245/25) = 7.69 \times (0.7 + 9.8) = 80.77 \).
3. The data carries 12/13 of the weight, the prior 1/13. Result: \( \mathcal{N}(80.77, 2.77^2) \).

> [!TRY]
> Sequential updating equals batch updating; and Thompson sampling uses the Beta posterior to run an A/B test.
>
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> flips = rng.random(50) < 0.7                 # true P(heads) = 0.7
> a, b = 1, 1
> for f in flips:                              # one flip at a time
>     a, b = a + f, b + (1 - f)
> print("sequential:", a, b, " batch:", 1 + flips.sum(), 1 + (~flips).sum())
>
> # Normal-Normal update from the worked example
> mu0, tau0, sigma, x = 70.0, 10.0, 5.0, np.array([82, 78, 85.0])
> prec = 1 / tau0**2 + len(x) / sigma**2
> print("posterior:", round((mu0 / tau0**2 + x.sum() / sigma**2) / prec, 2), round(prec**-0.5, 2))
>
> # Thompson sampling: two variants with true conversion 4% and 5%
> p_true, A, B = np.array([0.04, 0.05]), np.ones(2), np.ones(2)
> for _ in range(20000):
>     k = np.argmax(rng.beta(A, B))            # sample a plausible rate per arm, play the best
>     r = rng.random() < p_true[k]
>     A[k] += r; B[k] += 1 - r
> print("plays per arm:", (A + B - 2).astype(int), "posterior means:", np.round(A / (A + B), 4))
> ```

> [!PITFALL]
> Conjugacy is a computational convenience, not a modelling argument. Choose the prior that encodes what you believe; if it is not conjugate, use MCMC or VI. Also, Beta(1,1) is "uniform", not "uninformative": it is worth two pseudo-observations, which matters when \( n \) is tiny.

> [!ANALOGY]
> A conjugate prior is a running tally on a whiteboard. Each new observation adds to the tally; you never need to re-read old data.

> [!DEEP] Why conjugacy exists, and where it pays off
> **Origin.** If the likelihood, viewed as a function of \( \theta \), has the form \( \exp(\eta(\theta)^\top T(x) - A(\theta)) \) (an exponential family, next lesson), then a prior \( \propto \exp(\eta(\theta)^\top \chi - \nu A(\theta)) \) multiplies into the same form with \( \chi \mathrel{+}= \sum T(x_i) \), \( \nu \mathrel{+}= n \). Conjugate priors are exactly "fake data summarized by sufficient statistics". Outside exponential families, finite-dimensional conjugate priors generally do not exist.
>
> **Smoothing is a Dirichlet posterior.** Add-one (Laplace) smoothing in Naive Bayes or n-gram language models is the posterior mean under a Dirichlet(1,...,1) prior: \( \hat p_k = \frac{n_k + 1}{n + K} \). Add-\( \alpha \) smoothing is Dirichlet(\( \alpha \)).
>
> **Bandits.** Thompson sampling (Thompson 1933) samples \( \theta_k \) from each arm's posterior and plays the argmax. It is asymptotically optimal for Bernoulli bandits (Agrawal and Goyal 2012; Kaufmann et al. 2012) and is the default in many production experimentation systems because it shifts traffic away from losing variants automatically.
>
> **Unknown variance.** With a Normal-Inverse-Gamma prior on \( (\mu, \sigma^2) \), the marginal posterior of \( \mu \) and the posterior predictive are Student-t: heavier tails because you are uncertain about the noise level. This is the Bayesian reason the t-test uses a t distribution.
>
> **Empirical Bayes.** Fit the prior hyperparameters \( (a, b) \) by maximizing the evidence across many groups (for example batting averages across players, click rates across ads). Estimates for small groups are shrunk toward the population mean. This is the James-Stein phenomenon in Bayesian clothing and the gateway to hierarchical models.

> [!REMEMBER]
> - Beta(\( a,b \)) + \( h \) heads, \( t \) tails \( \to \) Beta(\( a+h, b+t \)); the prior is worth \( a+b \) pseudo-observations.
> - Normal-Normal: precisions add; posterior mean is the precision-weighted average.
> - Sequential and batch updating give identical posteriors; the posterior after today is the prior for tomorrow.

### Check yourself
- Prior Beta(2,2), observe 7 heads and 3 tails. Posterior and its mean? :: Beta(9,5); mean 9/14 ≈ 0.643.
- In the Normal-Normal model, what happens to the posterior variance as \( n \to \infty \)? :: \( \tau_n^2 = 1/(1/\tau_0^2 + n/\sigma^2) \to \sigma^2/n \to 0 \), the prior's influence vanishes.
- What prior makes add-one smoothing a posterior mean? :: A symmetric Dirichlet(1,...,1) prior on the categorical probabilities.
- How does Thompson sampling choose an arm? :: Draw one sample from each arm's posterior and play the arm whose sample is largest.

### Flashcards
- Conjugate prior :: A prior whose posterior (for a given likelihood) is in the same family, so updating is parameter arithmetic.
- Beta-Binomial update :: Beta\( (a,b) \to \) Beta\( (a+h,\,b+t) \).
- Normal-Normal update :: \( 1/\tau_n^2 = 1/\tau_0^2 + n/\sigma^2 \); \( \mu_n = \tau_n^2(\mu_0/\tau_0^2 + \sum x_i/\sigma^2) \).
- Gamma-Poisson update :: Gamma\( (\alpha,\beta) \to \) Gamma\( (\alpha + \sum x_i,\ \beta + n) \).
- Dirichlet-Multinomial update :: \( \alpha_k \to \alpha_k + n_k \); posterior mean \( (n_k+\alpha_k)/(n+\sum\alpha) \).
- Thompson sampling :: Sample from each arm's posterior, play the argmax; Beta-Bernoulli makes it a few lines of code.
- Unknown-variance Gaussian predictive :: Student-t (Normal-Inverse-Gamma prior), heavier tails from noise uncertainty.

# Bayesian linear regression and predictive uncertainty
<!-- mins: 15 | tags: linear regression, gaussian posterior, predictive variance, epistemic, aleatoric -->

> [!TLDR]
> Put a Gaussian prior on the weights of a linear model and the posterior over weights is Gaussian in closed form. Its predictions come with error bars that are narrow near the data and widen away from it: the cleanest example of a model knowing what it does not know.

## The problem

Ordinary least squares returns one line. Ask it to predict at \( x = 4 \), far outside the training range \( [-1.5, 2] \), and it answers with the same confidence as inside the range. For decisions (dosing, pricing, robot control, active learning) you need to know where the model is guessing.

## The intuition

Instead of one line, imagine every line that is consistent with the data, each weighted by its posterior probability. Near the data the lines agree, so the spread is small. Far away, small disagreements in slope fan out, so the spread grows. The error band is the width of that fan, plus the irreducible noise.

```diagram
{"type":"plot","title":"Bayesian linear regression: mean and 95% predictive band","x":[-5,5],"y":[-5,6],"xlabel":"x","ylabel":"y","series":[
 {"label":"posterior mean","fn":"0.5162+0.7199*x"},
 {"label":"mean + 2 sd","fn":"0.5162+0.7199*x+2*sqrt(0.3002-0.0182*x+0.03184*x^2)","style":"dashed"},
 {"label":"mean - 2 sd","fn":"0.5162+0.7199*x-2*sqrt(0.3002-0.0182*x+0.03184*x^2)","style":"dashed"},
 {"label":"data","points":[[-1.5,-0.64],[-0.5,0.03],[0.3,1.06],[1.2,1.51],[2.0,1.83]]}],
 "marks":[{"x":4,"label":"sd 0.86 here"}],
 "caption":"The band is narrowest over the data (sd 0.55 at x = 0) and widens away from it (sd 0.86 at x = 4): epistemic uncertainty grows, aleatoric noise stays constant."}
```

## How it works

**Model.** Features \( \phi(x) \in \mathbb{R}^M \) (for a line, \( \phi(x) = [1, x] \)), weights \( w \), Gaussian noise with precision \( \beta \) (variance \( 1/\beta \)), prior precision \( \alpha \):

$$
y = w^\top \phi(x) + \varepsilon,\quad \varepsilon \sim \mathcal{N}(0, \beta^{-1}), \qquad w \sim \mathcal{N}(0, \alpha^{-1} I)
$$

**Posterior.** Stack the features into the design matrix \( \Phi \in \mathbb{R}^{N \times M} \) (one row per data point). Gaussian prior times Gaussian likelihood is Gaussian:

$$
p(w \mid \mathcal{D}) = \mathcal{N}(w \mid m_N, S_N), \qquad S_N^{-1} = \alpha I + \beta \Phi^\top \Phi, \qquad m_N = \beta S_N \Phi^\top y
$$

\( S_N \) is the posterior covariance (how unsure each weight is and how weights co-vary); \( m_N \) is the posterior mean, identical to the ridge solution with \( \lambda = \alpha / \beta \).

**Predictive distribution.** Integrating the weights out:

$$
p(y_* \mid x_*, \mathcal{D}) = \mathcal{N}\big(m_N^\top \phi_*,\; \underbrace{\beta^{-1}}_{\text{aleatoric}} + \underbrace{\phi_*^\top S_N \phi_*}_{\text{epistemic}}\big)
$$

\( \phi_* = \phi(x_*) \). The first variance term is noise in the data (it never shrinks). The second is uncertainty about \( w \); it shrinks as \( N \) grows and is large where \( \phi_* \) points in directions the data did not constrain.

> [!KEY]
> Aleatoric uncertainty is in the world (noise); epistemic uncertainty is in the model (lack of data). Only epistemic uncertainty goes away with more data, and only it tells you "I have not seen this before".

## Worked example

Five points \( x = [-1.5, -0.5, 0.3, 1.2, 2.0] \), \( y = [-0.64, 0.03, 1.06, 1.51, 1.83] \), \( \alpha = 1 \), \( \beta = 4 \) (noise sd 0.5).

1. \( \Phi^\top \Phi = \begin{bmatrix} 5 & 1.5 \\ 1.5 & 8.03 \end{bmatrix} \), \( \Phi^\top y = [3.79,\ 6.735] \).
2. \( S_N^{-1} = I + 4\Phi^\top\Phi = \begin{bmatrix} 21 & 6 \\ 6 & 33.12 \end{bmatrix} \), determinant 659.52, so \( S_N = \begin{bmatrix} 0.0502 & -0.0091 \\ -0.0091 & 0.0318 \end{bmatrix} \).
3. \( m_N = 4 S_N \Phi^\top y = [0.516,\ 0.720] \). OLS gives \( [0.536,\ 0.739] \): the prior shrinks the weights slightly toward 0.
4. Predictive variance \( 0.25 + 0.0502 - 0.0182x + 0.0318x^2 \): at \( x=0 \), sd 0.548; at \( x=4 \), sd 0.858.

> [!TRY]
> Closed-form Bayesian linear regression, plus sampled lines from the posterior.
>
> ```python
> import numpy as np
> x = np.array([-1.5, -0.5, 0.3, 1.2, 2.0]); y = np.array([-0.64, 0.03, 1.06, 1.51, 1.83])
> alpha, beta = 1.0, 4.0
> Phi = np.c_[np.ones_like(x), x]                       # (N, M) design matrix, M = 2
> S_N = np.linalg.inv(alpha * np.eye(2) + beta * Phi.T @ Phi)   # (M, M) posterior covariance
> m_N = beta * S_N @ Phi.T @ y                          # (M,) posterior mean = ridge, lambda = alpha/beta
> print("m_N", m_N.round(3), "\nS_N", S_N.round(4))
> for xs in [0.0, 4.0, 10.0]:
>     phi = np.array([1.0, xs])
>     epi, ale = phi @ S_N @ phi, 1 / beta
>     print(f"x={xs:4}: mean={phi @ m_N:6.3f}  epistemic var={epi:.3f}  aleatoric var={ale:.3f}")
> # Each posterior sample is a whole line; their spread IS the epistemic band
> W = np.random.default_rng(0).multivariate_normal(m_N, S_N, size=5)   # (5, M)
> print("predictions at x=4 from 5 sampled lines:", (W @ [1, 4.0]).round(2))
> ```

> [!PITFALL]
> The band is only as honest as the features. With \( \phi(x) = [1, x] \), the model is certain the truth is a line; if the truth curves, the band confidently misses it. Bayesian does not mean "robust to a wrong model class".

> [!ANALOGY]
> A ruler pinned at a few points: near the pins it barely wobbles; at the far end the same small wobble becomes a large swing.

> [!DEEP] Evidence, kernels and the last layer
> **Learning \( \alpha, \beta \) without validation data.** The evidence \( p(y \mid \alpha, \beta) = \mathcal{N}(y \mid 0,\ \beta^{-1}I + \alpha^{-1}\Phi\Phi^\top) \) is available in closed form. Maximizing it ("type-II maximum likelihood" or "evidence approximation", MacKay 1992; Bishop PRML 3.5) gives fixed-point updates \( \alpha = \gamma / m_N^\top m_N \) and \( 1/\beta = \lVert y - \Phi m_N\rVert^2 / (N - \gamma) \), where \( \gamma = \sum_i \frac{\lambda_i}{\alpha + \lambda_i} \) (with \( \lambda_i \) the eigenvalues of \( \beta\Phi^\top\Phi \)) counts the "effectively well-determined" parameters. Automatic relevance determination (ARD) gives each weight its own \( \alpha_i \); irrelevant features get \( \alpha_i \to \infty \) and switch off (the relevance vector machine, Tipping 2001).
>
> **It is already a Gaussian process.** The function \( f(x) = w^\top\phi(x) \) with \( w \sim \mathcal{N}(0, \alpha^{-1}I) \) is a GP with kernel \( k(x,x') = \alpha^{-1}\phi(x)^\top\phi(x') \). The weight-space view inverts an \( M\times M \) matrix; the function-space view (GPs) inverts \( N\times N \). Choose whichever is smaller (the Woodbury identity converts between them).
>
> **Why the band widens.** \( \phi_*^\top S_N \phi_* \) is a quadratic form; with \( \phi = [1, x] \) it is a parabola in \( x \) whose minimum sits near the data's centre of mass. Polynomial features make the band explode at the edges; localized features (RBF bumps) make it revert to the prior away from the data, which is the better behaviour and the GP default.
>
> **Neural linear / Bayesian last layer.** Train a deep net normally, freeze it, and do exact Bayesian linear regression on the last hidden layer's features (Snoek et al. 2015). Cheap, closed-form, and surprisingly strong for Bayesian optimization and active learning; the limitation is that the feature extractor's own uncertainty is ignored.
>
> **Sequential form.** Because the posterior is Gaussian and conjugate, you can update one point at a time: \( S_{n}^{-1} = S_{n-1}^{-1} + \beta\phi_n\phi_n^\top \). This is recursive least squares, and adding a drift step to the weights turns it into a Kalman filter.

> [!REMEMBER]
> - Posterior: \( S_N^{-1} = \alpha I + \beta\Phi^\top\Phi \), \( m_N = \beta S_N\Phi^\top y \); the mean is ridge with \( \lambda = \alpha/\beta \).
> - Predictive variance = \( 1/\beta \) (aleatoric) + \( \phi_*^\top S_N\phi_* \) (epistemic).
> - Error bars widen away from the data, but only within the assumed feature space.

### Check yourself
- Write the posterior covariance for Bayesian linear regression. :: \( S_N = (\alpha I + \beta\Phi^\top\Phi)^{-1} \).
- Which part of the predictive variance shrinks with more data? :: The epistemic term \( \phi_*^\top S_N \phi_* \); the aleatoric \( 1/\beta \) does not.
- What ridge penalty corresponds to prior precision \( \alpha \) and noise precision \( \beta \)? :: \( \lambda = \alpha/\beta \).
- How can you set \( \alpha \) and \( \beta \) without a validation set? :: Maximize the closed-form marginal likelihood (evidence approximation / type-II ML).
- Why can the error band be confidently wrong? :: It assumes the feature space is correct; model misspecification is not captured.

### Flashcards
- BLR posterior :: \( \mathcal{N}(m_N, S_N) \), \( S_N^{-1}=\alpha I+\beta\Phi^\top\Phi \), \( m_N=\beta S_N\Phi^\top y \).
- BLR predictive variance :: \( 1/\beta + \phi_*^\top S_N\phi_* \) (aleatoric + epistemic).
- Aleatoric vs epistemic :: Aleatoric = noise in data, irreducible; epistemic = model's ignorance, shrinks with data.
- Evidence approximation :: Choose hyperparameters by maximizing the marginal likelihood \( p(y\mid\alpha,\beta) \) (type-II ML).
- BLR as a GP :: Kernel \( k(x,x')=\alpha^{-1}\phi(x)^\top\phi(x') \).
- Neural linear model :: Exact Bayesian linear regression on a trained network's last-layer features.

# The exponential family and sufficient statistics
<!-- mins: 13 | tags: exponential family, sufficient statistics, log partition, GLM, moment matching -->

> [!TLDR]
> Bernoulli, Gaussian, Poisson, categorical, Gamma, Beta and Dirichlet are all one formula: \( p(x \mid \eta) = h(x)\exp(\eta^\top T(x) - A(\eta)) \). From that one shape you get sufficient statistics, conjugate priors, MLE by moment matching, and why sigmoid and softmax appear everywhere.

## The problem

Every distribution seems to come with its own derivations: its own MLE, its own conjugate prior, its own gradient. That is a lot to memorize, and it hides the pattern that explains why logistic regression's gradient looks exactly like linear regression's.

## The intuition

Any member of the family "sees" the data only through a fixed-size summary \( T(x) \). A million coin flips compress to two numbers (heads, total) without losing any information about \( \theta \). The log-normalizer \( A(\eta) \) is a machine that turns natural parameters into moments: its derivative is the mean.

```diagram
{"type":"plot","title":"Bernoulli: log-partition and its derivative","x":[-6,6],"y":[-0.2,6],"xlabel":"natural parameter eta = log(p / (1 - p))","series":[
 {"label":"A(eta) = log(1 + e^eta)","fn":"softplus(x)"},
 {"label":"A'(eta) = sigmoid(eta) = mean","fn":"sigmoid(x)"},
 {"label":"A''(eta) = variance","fn":"sigmoid(x)*(1-sigmoid(x))","style":"dashed"}],
 "marks":[{"x":0,"label":"p = 0.5"}],
 "caption":"Differentiate the log-partition once for the mean, twice for the variance. The sigmoid is not a design choice; it is the Bernoulli's mean map."}
```

## How it works

**Definition.** A distribution is in the exponential family if

$$
p(x \mid \eta) = h(x)\, \exp\!\big(\eta^\top T(x) - A(\eta)\big), \qquad A(\eta) = \log \int h(x) \exp(\eta^\top T(x))\, dx
$$

\( \eta \) are the **natural parameters**, \( T(x) \) the **sufficient statistics**, \( h(x) \) the base measure, and \( A(\eta) \) the **log-partition** (log-normalizer) that makes it integrate to 1.

**The moment property.** Differentiating \( A \) generates cumulants:

$$
\nabla A(\eta) = \mathbb{E}[T(x)], \qquad \nabla^2 A(\eta) = \operatorname{Cov}[T(x)] \succeq 0
$$

So \( A \) is convex, and the log-likelihood \( \sum_i \eta^\top T(x_i) - nA(\eta) \) is concave in \( \eta \): MLE has a unique optimum.

**MLE = moment matching.** Set the gradient to zero:

$$
\nabla A(\hat\eta) = \frac{1}{n}\sum_{i=1}^n T(x_i)
$$

The fitted model's expected sufficient statistics equal the empirical ones. Data enters only through \( \sum_i T(x_i) \) and \( n \).

| Distribution | \( T(x) \) | \( \eta \) | \( A(\eta) \) | mean map \( \nabla A \) |
|---|---|---|---|---|
| Bernoulli\( (p) \) | \( x \) | \( \log\frac{p}{1-p} \) | \( \log(1+e^\eta) \) | sigmoid |
| Categorical\( (\pi) \) | one-hot \( x \) | \( \log \pi_k \) | \( \log\sum_k e^{\eta_k} \) | softmax |
| Poisson\( (\lambda) \) | \( x \) | \( \log\lambda \) | \( e^\eta \) | exp |
| Gaussian\( (\mu,\sigma^2) \) | \( (x, x^2) \) | \( (\frac{\mu}{\sigma^2}, -\frac{1}{2\sigma^2}) \) | \( -\frac{\eta_1^2}{4\eta_2} - \frac{1}{2}\log(-2\eta_2) \) | \( (\mu, \mu^2+\sigma^2) \) |

```diagram
{"type":"flow","title":"Sufficient statistics compress the data","nodes":[
 {"id":"d","label":"n raw observations","sub":"x1 ... xn","col":0,"row":0},
 {"id":"t","label":"sum T(xi), n","sub":"fixed size","col":1,"row":0,"hl":true},
 {"id":"m","label":"MLE","sub":"grad A(eta) = mean of T","col":2,"row":0},
 {"id":"c","label":"Conjugate posterior","sub":"prior counts + sum T","col":2,"row":1}],
 "edges":[{"from":"d","to":"t","label":"no information lost"},{"from":"t","to":"m"},{"from":"t","to":"c"}],
 "caption":"Everything the likelihood knows about eta is in the sufficient statistics."}
```

## Worked example

Counts of server errors per minute: \( [2, 0, 3, 1, 4] \). Poisson: \( T(x) = x \), \( \sum T = 10 \), \( n = 5 \).

1. Moment matching: \( \nabla A(\hat\eta) = e^{\hat\eta} = 10/5 = 2 \), so \( \hat\eta = \log 2 \approx 0.693 \) and \( \hat\lambda = 2 \).
2. Any other dataset of 5 minutes with total 10 errors (for example \( [10,0,0,0,0] \)) gives exactly the same likelihood function of \( \lambda \), up to a constant. That is sufficiency.
3. Variance of \( T \) at the optimum \( = A''(\hat\eta) = e^{\hat\eta} = 2 \), and the Fisher information for \( n \) points is \( n A'' = 10 \), so the standard error of \( \hat\eta \) is \( 1/\sqrt{10} \approx 0.32 \).

> [!KEY] Why every GLM gradient looks the same
> For a GLM with canonical link, \( \eta = w^\top x \), the negative log-likelihood gradient is \( \sum_i (\nabla A(\eta_i) - T(y_i))\, x_i \) = (prediction minus target) times input. Linear regression (Gaussian), logistic regression (Bernoulli), softmax regression (categorical) and Poisson regression all share it.

> [!TRY]
> Check the moment property numerically and see sufficiency in action.
>
> ```python
> import numpy as np
> A = lambda eta: np.log1p(np.exp(eta))          # Bernoulli log-partition
> eta, h = 0.8, 1e-5
> p = 1 / (1 + np.exp(-eta))
> print("A'(eta) =", (A(eta + h) - A(eta - h)) / (2 * h), " mean p =", p)
> print("A''(eta)=", (A(eta + h) - 2 * A(eta) + A(eta - h)) / h**2, " var p(1-p) =", p * (1 - p))
>
> # Sufficiency: two Poisson datasets with the same sum give log-likelihoods differing by a constant
> from scipy.stats import poisson
> lam = np.linspace(0.5, 5, 6)
> ll1 = np.array([poisson.logpmf([2, 0, 3, 1, 4], l).sum() for l in lam])
> ll2 = np.array([poisson.logpmf([10, 0, 0, 0, 0], l).sum() for l in lam])
> print("difference (constant in lambda):", (ll1 - ll2).round(6))
> print("MLE lambda by moment matching:", np.mean([2, 0, 3, 1, 4]))
> ```

> [!PITFALL]
> Not everything is in the family. Uniform\( (0, \theta) \) (support depends on \( \theta \)), Student-t, Cauchy and mixtures (including GMMs) are not. Mixtures are the important one: that is exactly why GMMs need EM.

> [!ANALOGY]
> \( T(x) \) is a receipt: the shop does not need every item you picked up and put back, only the totals. \( A(\eta) \) is the till that converts the totals into the bill.

> [!DEEP] The family's deeper structure
> **Maximum entropy.** Among all distributions with \( \mathbb{E}[T(x)] = \mu \), the one with maximum entropy (relative to \( h \)) is the exponential family member with that mean (Jaynes 1957). Gaussian = max-ent given mean and variance; exponential = max-ent on \( [0,\infty) \) given the mean; categorical with softmax = max-ent given expected features. So these distributions are the "least committal" choice given the moments you match.
>
> **Pitman-Koopman-Darmois.** Among families whose support does not depend on the parameter, only exponential families admit sufficient statistics of fixed dimension as \( n \) grows. Outside the family, "summarize the data in a few numbers" is impossible in general.
>
> **Duality and geometry.** The map \( \eta \mapsto \mu = \nabla A(\eta) \) is a bijection for minimal families; the convex conjugate \( A^*(\mu) = \sup_\eta [\eta^\top\mu - A(\eta)] \) is the negative entropy. KL between two members equals the Bregman divergence of \( A \): \( \mathrm{KL}(p_{\eta_1}\Vert p_{\eta_2}) = A(\eta_2) - A(\eta_1) - \nabla A(\eta_1)^\top(\eta_2-\eta_1) \). The Fisher information is \( \nabla^2 A \), which makes natural-gradient descent tractable in this family (Amari 1998). Wainwright and Jordan (2008) build all of variational inference on this duality.
>
> **Why it matters later.** Conjugate priors exist (previous lesson). EM's M-step for exponential family complete-data models is moment matching with expected sufficient statistics. Mean-field VI updates for conjugate-exponential models are closed form. Expectation propagation matches moments of exponential-family approximations. The softmax output layer and cross-entropy loss of every LLM are a categorical GLM on top of learned features.

> [!REMEMBER]
> - \( p(x\mid\eta) = h(x)\exp(\eta^\top T(x) - A(\eta)) \); data enters only through \( \sum_i T(x_i) \).
> - \( \nabla A = \) mean of \( T \), \( \nabla^2 A = \) covariance; MLE matches empirical and model moments.
> - Sigmoid and softmax are the mean maps of Bernoulli and categorical; GLM gradients are (prediction - target) x input.

### Check yourself
- What are \( T(x) \), \( \eta \) and \( A(\eta) \) for the Bernoulli? :: \( T=x \), \( \eta=\log\frac{p}{1-p} \), \( A=\log(1+e^\eta) \).
- State the MLE condition for an exponential family. :: \( \nabla A(\hat\eta) = \frac{1}{n}\sum_i T(x_i) \): model moments equal empirical moments.
- Why is the exponential family log-likelihood concave in \( \eta \)? :: \( A \) is convex because its Hessian is a covariance matrix, and the rest is linear in \( \eta \).
- Name a common model that is NOT in the exponential family and the consequence. :: A Gaussian mixture; no closed-form MLE, so we use EM.

### Flashcards
- Exponential family form :: \( h(x)\exp(\eta^\top T(x) - A(\eta)) \).
- Sufficient statistic :: A summary \( T \) such that the likelihood depends on the data only through \( T \).
- Derivatives of the log-partition :: \( \nabla A=\mathbb{E}[T] \), \( \nabla^2 A=\operatorname{Cov}[T] \).
- Exponential-family MLE :: Moment matching: \( \nabla A(\hat\eta)=\bar T \).
- Canonical-link GLM gradient :: \( \sum_i(\hat\mu_i - y_i)x_i \) for linear, logistic, softmax and Poisson regression alike.
- Max-ent connection :: The exponential family is the maximum-entropy distribution subject to matching \( \mathbb{E}[T] \).
- KL within an exponential family :: A Bregman divergence of the log-partition \( A \).

# Latent variable models and Gaussian mixtures
<!-- mins: 13 | tags: latent variables, GMM, mixture models, responsibilities -->

> [!TLDR]
> A latent variable model explains data with hidden causes \( z \) that you never observe. A Gaussian mixture says each point came from one of \( K \) Gaussian "clusters"; inferring which one gives soft cluster assignments called responsibilities. The price of the hidden variable is a log of a sum, which has no closed-form maximizer.

## The problem

Real data is lumpy: heights of a mixed adult population, customer segments, speaker voices. A single Gaussian smears all lumps into one blob. You want a model that says "there are a few kinds of thing here" without anyone labelling which point is which kind.

## The intuition

Tell a two-step story for each point: roll a weighted \( K \)-sided die to pick a cluster \( z \), then draw \( x \) from that cluster's Gaussian. Seeing only \( x \), you reason backwards: "a point at 0 is far more likely to have come from the wide right-hand cluster". That backward reasoning is a posterior over \( z \).

```diagram
{"type":"plot","title":"1-D mixture: 0.3 N(-2, 0.8^2) + 0.7 N(1.5, 1)","x":[-5,5],"y":[0,0.32],"xlabel":"x","ylabel":"density","series":[
 {"label":"component 1 (weighted)","fn":"0.1496*exp(0-(x+2)^2/1.28)","style":"dashed"},
 {"label":"component 2 (weighted)","fn":"0.2793*exp(0-(x-1.5)^2/2)","style":"dashed"},
 {"label":"mixture p(x)","fn":"0.1496*exp(0-(x+2)^2/1.28)+0.2793*exp(0-(x-1.5)^2/2)"}],
 "marks":[{"x":0,"label":"x = 0: 93% from comp. 2"}],
 "caption":"The mixture density is the sum of the weighted components. Responsibility at x is each dashed curve's share of the solid one."}
```

```diagram
{"type":"graph","title":"GMM as a directed graphical model","nodes":[
 {"id":"pi","label":"pi","x":0,"y":0},{"id":"z","label":"z_n","x":1.5,"y":0},{"id":"x","label":"x_n","x":3,"y":0},
 {"id":"th","label":"mu_k, Sigma_k","x":3,"y":1.4}],
 "edges":[{"from":"pi","to":"z","directed":true},{"from":"z","to":"x","directed":true,"hl":true},{"from":"th","to":"x","directed":true}],
 "hl":["z"],"caption":"z_n is hidden (highlighted); x_n is observed; repeated for n = 1..N."}
```

## How it works

**Generative model.** Mixing weights \( \pi_k \ge 0 \), \( \sum_k \pi_k = 1 \):

$$
z_n \sim \text{Categorical}(\pi), \qquad x_n \mid z_n = k \sim \mathcal{N}(\mu_k, \Sigma_k)
$$

**Marginal likelihood.** Sum out the hidden label:

$$
p(x_n) = \sum_{k=1}^K \pi_k\, \mathcal{N}(x_n \mid \mu_k, \Sigma_k), \qquad
\log p(X) = \sum_{n=1}^N \log \sum_{k=1}^K \pi_k\, \mathcal{N}(x_n \mid \mu_k, \Sigma_k)
$$

The **log of a sum** couples all components; setting derivatives to zero gives equations where each parameter depends on all the others. No closed form.

**Responsibilities** (Bayes' rule for \( z \)):

$$
r_{nk} = p(z_n = k \mid x_n) = \frac{\pi_k\, \mathcal{N}(x_n \mid \mu_k, \Sigma_k)}{\sum_j \pi_j\, \mathcal{N}(x_n \mid \mu_j, \Sigma_j)}
$$

\( r_{nk} \) is how much point \( n \) "belongs" to cluster \( k \); each row sums to 1. If you knew the \( r_{nk} \), fitting each Gaussian would be a weighted average. If you knew the Gaussians, computing \( r_{nk} \) is one line. That chicken-and-egg structure is what EM (next lesson) exploits.

## Worked example

Mixture above, point \( x = 0 \).

1. Component 1: \( 0.3 \cdot \mathcal{N}(0 \mid -2, 0.8^2) = 0.3 \times 0.0219 = 0.00657 \).
2. Component 2: \( 0.7 \cdot \mathcal{N}(0 \mid 1.5, 1) = 0.7 \times 0.1295 = 0.0907 \).
3. Responsibilities: \( 0.00657 / 0.0973 = 0.068 \) and \( 0.932 \). Even though 0 is "between" the means, the wide, heavy component 2 explains it far better.

> [!TRY]
> Sample from a GMM, compute responsibilities and the log-likelihood stably with logsumexp, and watch the singularity.
>
> ```python
> import numpy as np
> from scipy.stats import norm
> from scipy.special import logsumexp
> rng = np.random.default_rng(0)
> pi, mu, sd = np.array([0.3, 0.7]), np.array([-2.0, 1.5]), np.array([0.8, 1.0])
> z = rng.choice(2, size=500, p=pi)                    # hidden labels: we will throw these away
> x = rng.normal(mu[z], sd[z])                         # observed data, shape (500,)
> logp = np.log(pi) + norm.logpdf(x[:, None], mu, sd)  # (N, K): log pi_k + log N(x_n | k)
> R = np.exp(logp - logsumexp(logp, axis=1, keepdims=True))   # (N, K) responsibilities
> print("log-likelihood:", logsumexp(logp, axis=1).sum().round(2))
> l0 = np.log(pi) + norm.logpdf(0.0, mu, sd)          # (K,) for the single point x = 0
> print("r at x=0:", np.exp(l0 - logsumexp(l0)).round(3))   # [0.068 0.932]
> print("hard-label accuracy vs hidden z:", np.mean(R.argmax(1) == z).round(3))
> # Singularity: component 1 sits on one data point, component 2 covers everything; shrink sd 1
> for s in [1e-3, 1e-30, 1e-100, 1e-300]:
>     with np.errstate(over="ignore"):                 # far points overflow to -inf log-density: fine
>         lp = np.log(pi) + norm.logpdf(x[:, None], [x[0], x.mean()], [s, x.std()])
>     print(f"sd={s:g}: log-lik = {logsumexp(lp, axis=1).sum():.1f}")   # grows like log(1/sd), beats the true model
> ```

> [!PITFALL] The likelihood is unbounded
> Centre a component on one data point and shrink its variance to 0: that point's density goes to infinity and so does the total likelihood. MLE for GMMs is ill-posed; in practice add a variance floor (`reg_covar` in scikit-learn) or a prior (MAP), and restart from several initializations.

> [!PITFALL] Label switching
> Permuting the cluster labels gives the same likelihood, so there are \( K! \) equivalent optima. Harmless for EM; a real problem for MCMC, where chains hop between labellings and per-cluster averages become meaningless.

> [!ANALOGY]
> A party where you hear voices through a wall. You do not know who spoke each sentence (latent), but from pitch you can say "70% chance that was Alice". The mixture model is the guest list plus what each voice sounds like.

> [!DEEP] The wider family of latent variable models
> **Continuous latents.** Factor analysis and probabilistic PCA (Tipping and Bishop 1999) use \( z \sim \mathcal{N}(0, I) \), \( x = Wz + \mu + \varepsilon \). PPCA's MLE is closed form: \( W \) spans the top principal components, scaled by \( (\lambda_i - \sigma^2)^{1/2} \), with \( \sigma^2 \) the mean of the discarded eigenvalues. Replace the linear map with a neural net and you get the VAE decoder.
>
> **Sequences and documents.** An HMM is a mixture whose label follows a Markov chain. LDA (Blei, Ng, Jordan 2003) is a mixture of topics per document with a Dirichlet prior on the mixing weights.
>
> **Choosing K.** Likelihood always increases with \( K \). Use held-out likelihood, BIC \( = -2\log \hat L + p \log N \) (with \( p \) the number of free parameters), or go nonparametric with a Dirichlet process mixture that infers the number of clusters (the "Chinese restaurant process" prior).
>
> **k-means is a limit.** With shared covariance \( \sigma^2 I \) and \( \sigma \to 0 \), responsibilities become one-hot (nearest mean) and EM becomes Lloyd's k-means. So k-means implicitly assumes spherical, equal-size, equal-weight clusters, which explains its failures on elongated or unbalanced clusters.
>
> **Conditional mixtures.** Mixture density networks (Bishop 1994) let a network output \( \pi_k(x), \mu_k(x), \sigma_k(x) \) to model multimodal targets (for example inverse kinematics, handwriting). Mixture-of-experts layers in modern LLMs share the "gate times expert" shape, but their router is a learned, usually sparse top-k selector trained by backprop, not a posterior over a generative latent.
>
> **Universal approximation.** With enough components, Gaussian mixtures approximate any smooth density arbitrarily well, which is why they remain the default density model inside larger systems (speaker verification i-vectors, background models, flow and diffusion baselines).

> [!REMEMBER]
> - Mixture: \( p(x) = \sum_k \pi_k\,\mathcal{N}(x\mid\mu_k,\Sigma_k) \); the hidden label makes the log-likelihood a log of a sum.
> - Responsibilities \( r_{nk} = p(z_n=k\mid x_n) \) are Bayes' rule on the label.
> - GMM MLE is unbounded (collapsing variances) and has \( K! \) symmetric optima.

### Check yourself
- Write the GMM marginal density. :: \( p(x)=\sum_k \pi_k\,\mathcal{N}(x\mid\mu_k,\Sigma_k) \).
- Why is there no closed-form MLE for a GMM? :: The log-likelihood contains a log of a sum over components, coupling all parameters.
- What is a responsibility? :: The posterior probability \( p(z_n=k\mid x_n) \) that cluster \( k \) generated point \( n \).
- Why can the GMM likelihood go to infinity? :: A component centred on one point with variance shrinking to zero has unbounded density there.
- What GMM assumptions does k-means silently make? :: Shared spherical covariance, equal weights, and the zero-variance limit (hard assignments).

### Flashcards
- Latent variable model :: \( p(x)=\sum_z p(x\mid z)p(z) \) or \( \int p(x\mid z)p(z)\,dz \) with \( z \) never observed.
- GMM generative story :: \( z\sim\text{Cat}(\pi) \), then \( x\mid z=k\sim\mathcal{N}(\mu_k,\Sigma_k) \).
- Responsibility :: \( r_{nk}=\pi_k\mathcal{N}(x_n\mid k)/\sum_j\pi_j\mathcal{N}(x_n\mid j) \).
- GMM degeneracies :: Unbounded likelihood from collapsing variance; \( K! \) label-switching symmetric optima.
- PPCA :: \( x=Wz+\mu+\varepsilon \), \( z\sim\mathcal{N}(0,I) \); closed-form MLE from the top eigenvectors.
- Choosing K :: Held-out likelihood, BIC, or a Dirichlet process mixture.

# Expectation-Maximization: the ELBO view
<!-- mins: 16 | tags: EM, ELBO, Jensen, GMM, coordinate ascent -->

> [!TLDR]
> EM maximizes a likelihood with hidden variables by alternating two easy steps: guess a distribution over the hidden variables (E-step), then refit the parameters as if those guesses were data (M-step). Jensen's inequality turns the log-likelihood into a lower bound (the ELBO) that each step pushes up, so the likelihood never decreases.

## The problem

The GMM log-likelihood \( \sum_n \log \sum_k \pi_k \mathcal{N}(x_n \mid \mu_k, \Sigma_k) \) has a log of a sum: no closed-form maximizer. Gradient ascent works, but must respect constraints (\( \pi \) on the simplex, \( \Sigma \) positive definite) and needs a learning rate. If only we knew the labels, every parameter would be a weighted average.

## The intuition

Fill in the missing labels with your current best soft guess, fit as if that were the truth, then re-guess. Geometrically: at the current parameters, build a lower bound that touches the log-likelihood (E-step), then climb to the top of that bound (M-step). The touching point can only move up.

```diagram
{"type":"cycle","title":"EM as alternating bound-building and bound-climbing","center":"log p(X) never decreases","items":[
 {"label":"E-step: q(z) = p(z | x, theta_old)","hl":true},"Bound touches log-likelihood (KL = 0)","M-step: maximize E_q[log p(x, z | theta)]","New theta: likelihood up by at least the bound's gain"]}
```

## How it works

**Step 1: the bound.** For any distribution \( q(z) \) over the hidden variables, multiply and divide by it, then apply Jensen's inequality (\( \log \) is concave, so \( \log \mathbb{E}[Y] \ge \mathbb{E}[\log Y] \)):

$$
\log p(x \mid \theta) = \log \sum_z q(z) \frac{p(x, z \mid \theta)}{q(z)} \;\ge\; \sum_z q(z) \log \frac{p(x, z \mid \theta)}{q(z)} =: \mathcal{L}(q, \theta)
$$

\( \mathcal{L} \) is the **evidence lower bound (ELBO)**.

**Step 2: the exact gap.** Writing \( p(x,z \mid \theta) = p(z \mid x, \theta)\,p(x \mid \theta) \):

$$
\log p(x \mid \theta) = \mathcal{L}(q, \theta) + \mathrm{KL}\big(q(z) \,\Vert\, p(z \mid x, \theta)\big)
$$

The gap between log-likelihood and bound is exactly the KL divergence from \( q \) to the true posterior. KL \( \ge 0 \), with equality iff \( q \) equals the posterior.

**Step 3: coordinate ascent on \( \mathcal{L} \).**

- **E-step:** with \( \theta \) fixed, maximize over \( q \): set \( q(z) = p(z \mid x, \theta^{\text{old}}) \). The KL vanishes; the bound touches.
- **M-step:** with \( q \) fixed, maximize over \( \theta \). Since \( \mathcal{L} = \mathbb{E}_q[\log p(x,z\mid\theta)] + H(q) \) and the entropy \( H(q) \) does not depend on \( \theta \), maximize the expected complete-data log-likelihood \( Q(\theta, \theta^{\text{old}}) = \mathbb{E}_{q}[\log p(x, z \mid \theta)] \).

Monotonicity: \( \log p(x\mid\theta^{\text{new}}) \ge \mathcal{L}(q, \theta^{\text{new}}) \ge \mathcal{L}(q, \theta^{\text{old}}) = \log p(x\mid\theta^{\text{old}}) \).

**GMM updates.** E-step computes responsibilities \( r_{nk} \). With \( N_k = \sum_n r_{nk} \), the M-step is weighted MLE:

$$
\mu_k = \frac{1}{N_k}\sum_n r_{nk}\, x_n, \quad
\Sigma_k = \frac{1}{N_k}\sum_n r_{nk}(x_n - \mu_k)(x_n - \mu_k)^\top, \quad
\pi_k = \frac{N_k}{N}
$$

```diagram
{"type":"plot","title":"EM on a 2-D, 2-component GMM (bad initialization)","x":[-3.5,3.5],"y":[-1.5,3],"xlabel":"x1","ylabel":"x2",
 "series":[{"label":"r1 > 0.8","points":[[-2.08,2.43]]},{"label":"r1 < 0.2","points":[[-0.48,-0.81],[-1.37,0.29],[1.69,-0.74],[1.97,-0.72],[1.41,0.33],[1.73,-0.9],[1.29,-0.28],[2.56,-0.76],[1.25,0.0],[0.87,-0.78]]},{"label":"uncertain","points":[[-1.85,0.48],[-2.71,0.47],[-1.48,0.41],[-1.75,0.23],[-2.18,0.39]]}],
 "marks":[{"at":[-2.2,2.2],"label":"mu1"},{"at":[-0.6,-0.4],"label":"mu2"}],
 "steps":[
  {"note":"Iteration 0, log-lik -65.8. mu1 starts top-left, mu2 near the centre, so cluster 2 claims most points and five are split."},
  {"series":[{"label":"r1 > 0.8","points":[[-2.71,0.47],[-2.08,2.43],[-2.18,0.39]]},{"label":"r1 < 0.2","points":[[-0.48,-0.81],[1.69,-0.74],[1.97,-0.72],[1.41,0.33],[1.73,-0.9],[1.29,-0.28],[2.56,-0.76],[1.25,0.0],[0.87,-0.78]]},{"label":"uncertain","points":[[-1.37,0.29],[-1.85,0.48],[-1.48,0.41],[-1.75,0.23]]}],"marks":[{"at":[-2.1,1.03],"label":"mu1"},{"at":[0.45,-0.26],"label":"mu2"}],"note":"Iteration 1, log-lik -50.1. M-step pulled mu1 down toward its weighted points; mu2 moved right."},
  {"series":[{"label":"r1 > 0.8","points":[[-1.37,0.29],[-1.85,0.48],[-2.71,0.47],[-2.08,2.43],[-1.48,0.41],[-1.75,0.23],[-2.18,0.39]]},{"label":"r1 < 0.2","points":[[-0.48,-0.81],[1.69,-0.74],[1.97,-0.72],[1.41,0.33],[1.73,-0.9],[1.29,-0.28],[2.56,-0.76],[1.25,0.0],[0.87,-0.78]]},{"label":"uncertain","points":[]}],"marks":[{"at":[-2.0,0.75],"label":"mu1"},{"at":[0.88,-0.36],"label":"mu2"}],"note":"Iteration 2, log-lik -45.3. The left group is now confidently cluster 1. The point at (-0.48, -0.81) is still claimed by the wide cluster 2."},
  {"series":[{"label":"r1 > 0.8","points":[[-1.37,0.29],[-1.85,0.48],[-2.71,0.47],[-2.08,2.43],[-1.48,0.41],[-1.75,0.23],[-2.18,0.39]]},{"label":"r1 < 0.2","points":[[1.69,-0.74],[1.97,-0.72],[1.41,0.33],[1.73,-0.9],[1.29,-0.28],[2.56,-0.76],[1.25,0.0],[0.87,-0.78]]},{"label":"uncertain","points":[[-0.48,-0.81]]}],"marks":[{"at":[-1.88,0.63],"label":"mu1"},{"at":[1.41,-0.51],"label":"mu2"}],"note":"Iteration 5, log-lik -40.4. As mu2 moves right and cluster 2 tightens, the boundary point becomes uncertain (r1 = 0.40)."},
  {"series":[{"label":"r1 > 0.8","points":[[-0.48,-0.81],[-1.37,0.29],[-1.85,0.48],[-2.71,0.47],[-2.08,2.43],[-1.48,0.41],[-1.75,0.23],[-2.18,0.39]]},{"label":"r1 < 0.2","points":[[1.69,-0.74],[1.97,-0.72],[1.41,0.33],[1.73,-0.9],[1.29,-0.28],[2.56,-0.76],[1.25,0.0],[0.87,-0.78]]},{"label":"uncertain","points":[]}],"marks":[{"at":[-1.78,0.53],"label":"mu1"},{"at":[1.53,-0.49],"label":"mu2"}],"note":"Iteration 7, log-lik -39.2. The boundary point flips to cluster 1 (r1 = 0.97)."},
  {"series":[{"label":"r1 > 0.8","points":[[-0.48,-0.81],[-1.37,0.29],[-1.85,0.48],[-2.71,0.47],[-2.08,2.43],[-1.48,0.41],[-1.75,0.23],[-2.18,0.39]]},{"label":"r1 < 0.2","points":[[1.69,-0.74],[1.97,-0.72],[1.41,0.33],[1.73,-0.9],[1.29,-0.28],[2.56,-0.76],[1.25,0.0],[0.87,-0.78]]},{"label":"uncertain","points":[]}],"marks":[{"at":[-1.74,0.49],"label":"mu1"},{"at":[1.6,-0.48],"label":"mu2"}],"note":"Converged, log-lik -38.85. The log-likelihood rose at every iteration, as the ELBO argument guarantees."}]}
```

## Worked example: one EM iteration by hand

Data \( x = [0, 1, 5, 6] \), two 1-D components with fixed \( \sigma = 1 \), \( \pi = (0.5, 0.5) \), initial means \( \mu = (1, 4) \).

1. **E-step** for \( x = 1 \): unnormalized \( e^{-(1-1)^2/2} = 1 \) and \( e^{-(1-4)^2/2} = e^{-4.5} = 0.0111 \). So \( r = (0.989, 0.011) \). Likewise \( x=0 \): \( (0.99945, 0.00055) \); \( x=5 \): \( (0.00055, 0.99945) \); \( x=6 \): \( (0.00003, 0.99997) \).
2. **M-step:** \( N_1 = 1.989 \), \( \mu_1 = (0 \cdot 0.99945 + 1 \cdot 0.989 + 5 \cdot 0.00055 + 6 \cdot 0.00003)/1.989 = 0.499 \).
3. \( N_2 = 2.011 \), \( \mu_2 = (1 \cdot 0.011 + 5 \cdot 0.99945 + 6 \cdot 0.99997)/2.011 = 5.474 \).
4. One iteration moved the means from \( (1, 4) \) to \( (0.50, 5.47) \), close to the cluster centres 0.5 and 5.5.

> [!TRY]
> A full EM for a 1-D GMM in NumPy. Check that the log-likelihood never decreases.
>
> ```python
> import numpy as np
> from scipy.stats import norm
> from scipy.special import logsumexp
> rng = np.random.default_rng(1)
> x = np.r_[rng.normal(-2, 0.8, 150), rng.normal(1.5, 1.0, 350)]    # (N,)
> pi, mu, sd = np.array([0.5, 0.5]), np.array([-0.5, 0.5]), np.array([2.0, 2.0])  # poor init
> prev = -np.inf
> for it in range(200):
>     logp = np.log(pi) + norm.logpdf(x[:, None], mu, sd)      # (N, K)
>     ll = logsumexp(logp, axis=1).sum()
>     assert ll >= prev - 1e-9, "EM must not decrease the likelihood"
>     if ll - prev < 1e-8: break
>     prev = ll
>     R = np.exp(logp - logsumexp(logp, axis=1, keepdims=True))   # E-step: (N, K)
>     Nk = R.sum(0)                                               # M-step: weighted MLE
>     mu = (R * x[:, None]).sum(0) / Nk
>     sd = np.sqrt((R * (x[:, None] - mu) ** 2).sum(0) / Nk + 1e-6)   # variance floor
>     pi = Nk / len(x)
> print(f"iters={it} ll={ll:.2f} pi={pi.round(3)} mu={mu.round(3)} sd={sd.round(3)}")
> ```

> [!PITFALL]
> EM finds a local optimum, not the global one, and it can converge to a degenerate collapsed component. Use several restarts (k-means++ initialization is standard), a variance floor or prior, and compare final likelihoods.

> [!ANALOGY]
> Grading group projects without knowing who did what. Guess each student's share of each project (E-step), estimate each student's skill from those shares (M-step), and repeat. The guesses sharpen as the skill estimates do.

> [!DEEP] EM in the wild, and its limits
> **It is coordinate ascent on one objective.** Neal and Hinton (1998) showed EM maximizes \( \mathcal{L}(q,\theta) \) (the negative variational free energy) alternately in \( q \) and \( \theta \). This licenses partial E-steps (incremental/online EM: update \( r_{nk} \) for a minibatch) and partial M-steps (generalized EM: any \( \theta \) that increases \( Q \); ECM does conditional maximizations one block at a time).
>
> **Convergence speed.** EM converges linearly, with rate equal to the largest eigenvalue of the "fraction of missing information" \( I_{\text{complete}}^{-1} I_{\text{missing}} \) (Dempster, Laird and Rubin 1977). When clusters overlap heavily, most information is missing and EM crawls; quasi-Newton or gradient methods on the marginal likelihood can be much faster near the optimum.
>
> **When the E-step is intractable.** If \( p(z\mid x,\theta) \) cannot be computed (deep decoders, loopy models), restrict \( q \) to a tractable family: variational EM. Use Monte Carlo samples for the expectation: Monte Carlo EM or stochastic EM. Amortize \( q \) with an encoder network and optimize both steps jointly by SGD: that is the VAE.
>
> **Famous instances.** Baum-Welch for HMMs (forward-backward is the E-step), Kalman smoother EM for linear dynamical systems, PPCA and factor analysis, missing-data imputation, the Dawid-Skene model for noisy crowd labels, and IBM translation models 1-2 for word alignment.
>
> **MAP-EM.** Add \( \log p(\theta) \) to the M-step objective. With a Wishart/inverse-Wishart prior on \( \Sigma_k \), the update adds a constant matrix to the scatter, which is the principled form of scikit-learn's `reg_covar` and removes the collapse singularity.

> [!REMEMBER]
> - \( \log p(x\mid\theta) = \text{ELBO}(q,\theta) + \mathrm{KL}(q \Vert p(z\mid x,\theta)) \); Jensen gives the bound, KL is the gap.
> - E-step sets \( q \) to the exact posterior (gap 0); M-step maximizes expected complete-data log-likelihood.
> - Monotone but local: restart, regularize, and watch for collapsing components.

### Check yourself
- Which inequality gives the ELBO, and why does it apply? :: Jensen's: log is concave, so \( \log\mathbb{E}_q[Y] \ge \mathbb{E}_q[\log Y] \).
- What is the exact gap between the log-likelihood and the ELBO? :: \( \mathrm{KL}(q(z)\,\Vert\,p(z\mid x,\theta)) \).
- What does the M-step maximize? :: The expected complete-data log-likelihood \( \mathbb{E}_{q}[\log p(x,z\mid\theta)] \).
- Why can EM never decrease the likelihood? :: The E-step makes the bound tight at \( \theta^{\text{old}} \); the M-step raises the bound, which lower-bounds the new likelihood.
- Give the GMM mean update. :: \( \mu_k = \sum_n r_{nk}x_n / \sum_n r_{nk} \).

### Flashcards
- ELBO :: \( \mathcal{L}(q,\theta)=\mathbb{E}_q[\log p(x,z\mid\theta)] + H(q) \le \log p(x\mid\theta) \).
- EM decomposition :: \( \log p(x\mid\theta)=\mathcal{L}(q,\theta)+\mathrm{KL}(q\,\Vert\,p(z\mid x,\theta)) \).
- E-step :: Set \( q(z)=p(z\mid x,\theta^{\text{old}}) \) (for GMMs: compute responsibilities).
- M-step :: Maximize \( Q(\theta)=\mathbb{E}_q[\log p(x,z\mid\theta)] \) (for GMMs: weighted means, covariances, weights).
- EM convergence rate :: Linear; slow when the fraction of missing information is large (overlapping clusters).
- EM for HMMs :: Baum-Welch: forward-backward E-step, count-normalizing M-step.
- Neal-Hinton view :: EM is coordinate ascent on the ELBO (negative free energy), allowing partial and incremental steps.

# Variational inference: ELBO, KL direction, reparameterization
<!-- mins: 18 | tags: variational inference, ELBO, KL divergence, mean-field, reparameterization, VAE -->

> [!TLDR]
> Variational inference replaces "compute the posterior" with "find the closest simple distribution to it" by maximizing the ELBO. Minimizing \( \mathrm{KL}(q\Vert p) \) makes \( q \) mode-seeking and overconfident; the reparameterization trick makes the optimization a normal SGD problem, which is exactly how VAEs are trained.

## The problem

EM needs the exact posterior in its E-step. For most interesting models (Bayesian neural nets, deep latent variable models, large hierarchical models) the posterior has no closed form, and MCMC is too slow for millions of data points.

## The intuition

Pick a family of easy distributions, say all Gaussians \( q_\phi(z) = \mathcal{N}(\mu, \sigma^2) \). Slide and stretch \( q \) until it best matches the true posterior. "Best" needs a distance, and the choice of distance changes the answer dramatically when the posterior has several modes.

```diagram
{"type":"plot","title":"Fitting one Gaussian to a bimodal p: the KL direction matters","x":[-5,5],"y":[0,0.7],"xlabel":"z","series":[
 {"label":"target p (two modes)","fn":"0.3324*exp(0-(x+2)^2/0.72)+0.3324*exp(0-(x-2)^2/0.72)"},
 {"label":"min KL(q||p): mode-seeking","fn":"0.6594*exp(0-(x-2)^2/0.7317)"},
 {"label":"min KL(p||q): mass-covering","fn":"0.1911*exp(0-x^2/8.72)","style":"dashed"}],
 "caption":"Reverse KL locks onto one mode (sd 0.60). Forward KL matches mean and variance (sd 2.09), putting most mass where p has almost none."}
```

## How it works

**The objective.** For a model \( p(x, z) \) and variational family \( q_\phi(z) \):

$$
\mathcal{L}(\phi) = \mathbb{E}_{q_\phi(z)}\big[\log p(x, z) - \log q_\phi(z)\big] = \log p(x) - \mathrm{KL}\big(q_\phi(z) \,\Vert\, p(z \mid x)\big)
$$

\( \log p(x) \) does not depend on \( \phi \), so maximizing the ELBO \( \mathcal{L} \) is minimizing the reverse KL to the posterior, and we never need \( p(x) \) itself. Same identity as EM, but \( q \) is restricted, so the gap is usually not zero.

**Why reverse KL is mode-seeking.** \( \mathrm{KL}(q\Vert p) = \int q \log \frac{q}{p} \): wherever \( p \approx 0 \) but \( q > 0 \), the integrand explodes. So \( q \) avoids regions of low \( p \) ("zero-forcing") and squeezes into one mode. Forward KL \( \int p \log\frac{p}{q} \) explodes where \( p > 0 \) but \( q \approx 0 \), so \( q \) must cover all of \( p \)'s mass ("zero-avoiding"); for Gaussian \( q \) the optimum simply matches \( p \)'s mean and covariance.

**Mean-field.** Assume \( q(z) = \prod_j q_j(z_j) \). Coordinate ascent VI (CAVI) has the update

$$
\log q_j^*(z_j) = \mathbb{E}_{q_{-j}}\big[\log p(x, z)\big] + \text{const}
$$

where \( \mathbb{E}_{q_{-j}} \) averages over all other factors. For conjugate-exponential models each update is closed form.

**Reparameterization.** To use SGD we need \( \nabla_\phi \mathbb{E}_{q_\phi}[f(z)] \). Write the sample as a deterministic function of noise: \( z = \mu + \sigma \odot \varepsilon \), \( \varepsilon \sim \mathcal{N}(0, I) \). Then

$$
\nabla_\phi\, \mathbb{E}_{q_\phi}[f(z)] = \mathbb{E}_{\varepsilon}\big[\nabla_\phi f(\mu + \sigma \odot \varepsilon)\big]
$$

and backprop flows through the sample. The alternative score-function (REINFORCE) estimator \( \mathbb{E}_q[f(z)\nabla_\phi \log q_\phi(z)] \) works for discrete \( z \) but has far higher variance.

```diagram
{"type":"flow","title":"Bridge to VAEs: amortized, reparameterized VI","nodes":[
 {"id":"x","label":"x","kind":"tensor","col":0,"row":0},
 {"id":"enc","label":"Encoder q_phi(z | x)","sub":"outputs mu, sigma","col":1,"row":0},
 {"id":"eps","label":"eps ~ N(0, I)","kind":"external","col":1,"row":1},
 {"id":"z","label":"z = mu + sigma * eps","col":2,"row":0,"hl":true},
 {"id":"dec","label":"Decoder p_theta(x | z)","sub":"reconstruction","col":2,"row":1}],
 "edges":[{"from":"x","to":"enc"},{"from":"enc","to":"z"},{"from":"eps","to":"z","style":"dashed","label":"noise"},{"from":"z","to":"dec"}],
 "caption":"Noise enters from the side, so gradients reach mu and sigma. Loss = -E[log p(x|z)] + KL(q(z|x) || N(0, I))."}
```

The VAE (Kingma and Welling 2013; Rezende, Mohamed and Wierstra 2014) maximizes, per data point,

$$
\mathcal{L}(x) = \mathbb{E}_{q_\phi(z\mid x)}\big[\log p_\theta(x \mid z)\big] - \mathrm{KL}\big(q_\phi(z \mid x) \,\Vert\, \mathcal{N}(0, I)\big)
$$

and for diagonal Gaussian \( q \) the KL term is \( \tfrac{1}{2}\sum_j (\mu_j^2 + \sigma_j^2 - 1 - \log\sigma_j^2) \). "Amortized" means one encoder network outputs \( q \) for every \( x \) instead of optimizing separate parameters per point.

## Worked example: mean-field underestimates variance

True posterior: 2-D Gaussian, zero mean, unit variances, correlation \( \rho = 0.9 \). Its precision matrix is \( \Lambda = \Sigma^{-1} = \frac{1}{0.19}\begin{bmatrix} 1 & -0.9 \\ -0.9 & 1 \end{bmatrix} \), so \( \Lambda_{11} = 5.26 \).

1. Mean-field reverse-KL optimum: \( q_j = \mathcal{N}(0, 1/\Lambda_{jj}) = \mathcal{N}(0, 0.19) \), sd 0.436.
2. True marginal sd: 1.0. Mean-field reports less than half the true uncertainty.
3. Reason: \( 1/\Lambda_{jj} \) is the **conditional** variance of \( z_j \) given the other coordinate. A factorized \( q \) cannot express correlation, so reverse KL shrinks it to fit inside the narrow diagonal ridge.

> [!TRY]
> Fit a Gaussian to the bimodal target by stochastic gradient ascent on the ELBO with the reparameterization trick.
>
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> def grad_log_p(z):                              # d/dz log p(z), p = 0.5 N(-2,.6^2) + 0.5 N(2,.6^2)
>     a, b = np.exp(-(z + 2)**2 / 0.72), np.exp(-(z - 2)**2 / 0.72)
>     return (a * -(z + 2) / 0.36 + b * -(z - 2) / 0.36) / (a + b)
> zz = np.linspace(-10, 10, 20001)                # grid only to REPORT KL(q||p), not to fit
> p = (np.exp(-(zz + 2)**2 / 0.72) + np.exp(-(zz - 2)**2 / 0.72)) / (2 * 0.6 * np.sqrt(2 * np.pi))
> for mu0, s0 in [(0.5, 0.5), (-0.3, 0.5), (0.5, 2.0)]:
>     mu, log_s = mu0, np.log(s0)
>     for step in range(4000):
>         eps = rng.normal(size=64)                # (S,) Monte Carlo noise
>         s = np.exp(log_s); z = mu + s * eps      # reparameterized samples
>         g = grad_log_p(z)
>         mu += 0.01 * g.mean()                    # dELBO/dmu = E[d log p/dz]
>         log_s += 0.01 * ((g * s * eps).mean() + 1.0)   # +1 from the entropy term log sigma
>     s = np.exp(log_s); q = np.exp(-(zz - mu)**2 / (2 * s * s)) / (s * np.sqrt(2 * np.pi))
>     kl = np.trapezoid(q * (np.log(q + 1e-300) - np.log(p + 1e-300)), zz)
>     print(f"init N({mu0:+.1f}, {s0}^2) -> q = N({mu:+.3f}, {s:.3f}^2)  KL(q||p) = {kl:.3f}")
> # Narrow inits find a mode (KL ~ log 2 = 0.693); the wide init sticks at a worse local optimum (KL ~ 1.14)
> print("forward-KL (moment matching) fit: N(0, %.3f^2)" % np.sqrt(0.36 + 4))
> ```

> [!PITFALL]
> A higher ELBO does not always mean a better posterior approximation for your downstream question. Reverse KL can give excellent means with badly underestimated variances. If uncertainty matters, check against MCMC on a subset, or use diagnostics such as Pareto-\( \hat k \) importance sampling (Yao et al. 2018). The ELBO is also non-convex: in the TRY above, a wide initialization gets stuck straddling both modes (KL 1.14) while narrow ones settle on a mode (KL 0.69, which is \( \log 2 \)).

> [!ANALOGY]
> Reverse KL is a cautious tenant who rents one room it is sure about. Forward KL is a tenant who must cover every room someone might use, so it rents the whole corridor, including the empty part.

> [!DEEP] Beyond vanilla VI
> **Black-box and stochastic VI.** Hoffman et al. (2013) made VI scale to huge datasets with minibatch natural gradients (SVI); Ranganath, Gerrish and Blei (2014) made it model-agnostic with score-function gradients plus control variates (BBVI); Kucukelbir et al. (2017) automated it (ADVI, in Stan and PyMC) by transforming constrained parameters to \( \mathbb{R}^d \) and fitting a Gaussian.
>
> **Richer families.** Full-rank Gaussians capture correlations at \( O(d^2) \) cost. Normalizing flows (Rezende and Mohamed 2015) push a simple base density through invertible maps with tractable Jacobians to get arbitrarily flexible \( q \). Mixtures of Gaussians can cover several modes.
>
> **Tighter bounds.** The importance-weighted bound \( \mathbb{E}\big[\log \frac{1}{K}\sum_k \frac{p(x,z_k)}{q(z_k)}\big] \) (IWAE, Burda et al. 2016) increases monotonically to \( \log p(x) \) as \( K \) grows, and implicitly fits a more mass-covering \( q \).
>
> **Other divergences.** Expectation propagation (Minka 2001) locally minimizes forward KL by moment matching. Renyi/alpha-divergence VI interpolates between mode-seeking and mass-covering. Stein variational gradient descent moves a set of particles, a deterministic cousin of MCMC.
>
> **Failure modes in VAEs.** *Posterior collapse*: a strong decoder (for example autoregressive) ignores \( z \), and \( q(z\mid x) \) collapses to the prior, giving KL = 0. Fixes: KL annealing/warm-up, free bits, weaker decoders. *Amortization gap*: the encoder's \( q(z\mid x) \) is worse than per-point optimized \( q \) (Cremer et al. 2018). *Blurry samples* come partly from the Gaussian likelihood and the mass-covering behaviour of the reconstruction term.
>
> **Everywhere in generative AI.** Diffusion models are trained on a (reweighted) ELBO of a deep hierarchical latent variable model (Ho et al. 2020); latent diffusion uses a VAE to compress images first; the "free energy" language comes from statistical physics, where \( -\mathcal{L} \) is the variational free energy.

> [!REMEMBER]
> - Maximize ELBO \( = \log p(x) - \mathrm{KL}(q\Vert p(z\mid x)) \); no need to compute \( p(x) \).
> - Reverse KL \( (q\Vert p) \) is mode-seeking and underestimates variance; forward KL \( (p\Vert q) \) is mass-covering and moment-matching.
> - Reparameterize \( z = \mu + \sigma\varepsilon \) for low-variance gradients; amortize with an encoder and you have a VAE.

### Check yourself
- Why does maximizing the ELBO minimize KL to the posterior? :: \( \text{ELBO} = \log p(x) - \mathrm{KL}(q\Vert p(z\mid x)) \), and \( \log p(x) \) is constant in \( \phi \).
- Which KL direction is mode-seeking and why? :: Reverse \( \mathrm{KL}(q\Vert p) \): its integrand blows up wherever \( q>0 \) but \( p\approx 0 \), so \( q \) hides inside one mode.
- Mean-field on a 2-D Gaussian with correlation 0.9: what variance does it report? :: The conditional variance \( 1-\rho^2 = 0.19 \) instead of the true marginal variance 1.
- What problem does the reparameterization trick solve? :: It moves randomness into a parameter-free noise variable, so gradients flow through samples with low variance.
- What is posterior collapse in a VAE? :: The decoder ignores \( z \), the encoder outputs the prior, and the KL term goes to zero.

### Flashcards
- VI objective :: Maximize \( \mathbb{E}_q[\log p(x,z)-\log q(z)] \), equivalently minimize \( \mathrm{KL}(q\Vert p(z\mid x)) \).
- Reverse vs forward KL :: \( \mathrm{KL}(q\Vert p) \) mode-seeking, zero-forcing; \( \mathrm{KL}(p\Vert q) \) mass-covering, moment-matching.
- CAVI update :: \( \log q_j^*(z_j)=\mathbb{E}_{q_{-j}}[\log p(x,z)]+\text{const} \).
- Reparameterization trick :: \( z=\mu+\sigma\odot\varepsilon \), \( \varepsilon\sim\mathcal{N}(0,I) \); gradient \( \mathbb{E}_\varepsilon[\nabla_\phi f(z)] \).
- VAE loss :: \( -\mathbb{E}_{q(z\mid x)}[\log p(x\mid z)] + \mathrm{KL}(q(z\mid x)\Vert\mathcal{N}(0,I)) \).
- Gaussian KL to standard normal :: \( \tfrac12\sum_j(\mu_j^2+\sigma_j^2-1-\log\sigma_j^2) \).
- IWAE bound :: \( \mathbb{E}[\log\frac1K\sum_k p(x,z_k)/q(z_k)] \); tightens to \( \log p(x) \) as \( K \) grows.
- Mean-field variance bias :: Reports conditional variances \( 1/\Lambda_{jj} \), underestimating marginal uncertainty.

# Sampling: Monte Carlo, importance and rejection sampling
<!-- mins: 15 | tags: monte carlo, importance sampling, rejection sampling, ESS, speculative decoding -->

> [!TLDR]
> If you can draw samples, you can approximate any expectation by an average, with error shrinking as \( 1/\sqrt{S} \) regardless of dimension. Importance sampling reweights samples from an easier distribution; rejection sampling filters them. Both break down in high dimensions, which motivates MCMC.

## The problem

Predictions, decisions and gradients under a posterior are all expectations \( \mathbb{E}_p[f(z)] = \int f(z)p(z)\,dz \). Grids die in high dimension. But expectations do not need the whole density, only representative samples.

## The intuition

To estimate the fraction of a dartboard that is red, throw random darts and count. You never compute an area. The answer's accuracy depends on the number of darts, not on how complicated the shape is.

```diagram
{"type":"plot","title":"Rejection sampling: target under an envelope","x":[0,1],"y":[0,2.1],"xlabel":"x","series":[
 {"label":"target p(x) = 12 x^2 (1 - x)","fn":"12*x^2*(1-x)"},
 {"label":"envelope M q(x), M = 16/9","fn":"1.7778+0*x","style":"dashed"}],
 "marks":[{"at":[0.6667,1.7778],"label":"peak 16/9 at x = 2/3"}],
 "caption":"Draw x from q = Uniform(0,1) and u uniformly up to the envelope; keep x if u falls under p. The fraction kept is 1/M = 56%."}
```

## How it works

**Plain Monte Carlo.** With \( z_s \sim p \) independently:

$$
\hat\mu_S = \frac{1}{S}\sum_{s=1}^S f(z_s), \qquad \mathbb{E}[\hat\mu_S] = \mathbb{E}_p[f], \qquad \operatorname{sd}(\hat\mu_S) = \frac{\sigma_f}{\sqrt{S}}
$$

\( \sigma_f \) is the standard deviation of \( f(z) \). Unbiased, and the error rate \( 1/\sqrt{S} \) has no \( d \) in it; but \( \sigma_f \) can be huge, for example for rare events.

**Importance sampling (IS).** Sample from a proposal \( q \) instead, and reweight:

$$
\mathbb{E}_p[f] = \mathbb{E}_q\!\left[f(z)\,\frac{p(z)}{q(z)}\right] \approx \frac{1}{S}\sum_s w_s f(z_s), \qquad w_s = \frac{p(z_s)}{q(z_s)}
$$

If \( p \) is only known up to a constant (a posterior!), use **self-normalized** IS: \( \sum_s \tilde w_s f(z_s) / \sum_s \tilde w_s \) (slightly biased, consistent). Quality check: the effective sample size

$$
\text{ESS} = \frac{(\sum_s w_s)^2}{\sum_s w_s^2} \in [1, S]
$$

If one weight dominates, ESS \( \approx 1 \) and the estimate is noise. The proposal must have **heavier tails** than \( p \), or the variance can be infinite.

**Rejection sampling.** Find \( q \) and \( M \) with \( \tilde p(x) \le M q(x) \) everywhere. Draw \( x \sim q \), \( u \sim \text{U}(0, 1) \); accept if \( u < \tilde p(x)/(M q(x)) \). Accepted points are exact samples from \( p \). Acceptance rate \( = Z_p / M \) (just \( 1/M \) when \( \tilde p \) is normalized).

> [!KEY] The curse of dimensionality strikes both
> For a \( d \)-dimensional Gaussian target and a proposal only 10% wider per axis, the rejection constant \( M \) and the IS weight variance grow exponentially in \( d \). That is why high-dimensional inference uses MCMC, which proposes locally instead of globally.

## Worked example: a rare event

Estimate \( P(X > 3) \) for \( X \sim \mathcal{N}(0, 1) \); the truth is 0.00135.

1. Plain MC with \( S = 1000 \): expect 1.35 hits. Relative standard error \( \sqrt{(1-p)/(pS)} \approx 86\% \). Useless.
2. IS with \( q = \mathcal{N}(3.5, 1) \): about 69% of samples land above 3, each weighted by \( w = e^{-3.5z + 6.125} \) (the ratio of the two Gaussian densities). With the same 1000 samples the relative standard error drops to about 6%, a 14x improvement (worth roughly 200x more plain samples).
3. Rejection sampling for the Beta-shaped target in the plot: \( M = 16/9 \), so 56% of proposals are accepted; each accepted point is an exact draw.

> [!TRY]
> Compare plain MC and importance sampling on a rare event, then run a rejection sampler.
>
> ```python
> import numpy as np
> from scipy import stats
> rng = np.random.default_rng(0); S = 1000; truth = stats.norm.sf(3)
> naive = (rng.normal(size=(200, S)) > 3).mean(1)            # 200 repeats of plain MC
> z = rng.normal(3.5, 1, size=(200, S))
> w = stats.norm.pdf(z) / stats.norm.pdf(z, 3.5, 1)          # importance weights p/q
> isw = (w * (z > 3)).mean(1)
> print(f"truth {truth:.5f} | plain MC mean {naive.mean():.5f} sd {naive.std():.5f}"
>       f" | IS mean {isw.mean():.5f} sd {isw.std():.6f}")
>
> # Rejection sampling for p(x) = 12 x^2 (1-x) on [0,1] with a uniform proposal
> M = 16 / 9
> x = rng.random(100_000); u = rng.random(100_000)
> keep = x[u * M < 12 * x**2 * (1 - x)]
> print("acceptance:", round(len(keep) / len(x), 3), "(theory 1/M =", round(1 / M, 3), ")")
> print("sample mean:", keep.mean().round(4), "(Beta(3,2) mean = 0.6)")
> ```

> [!PITFALL]
> An importance sampler with too-light-tailed \( q \) can look fine for thousands of samples and then hit one point with an enormous weight. Always report ESS (or the Pareto-\( \hat k \) diagnostic) alongside the estimate.

> [!ANALOGY]
> Importance sampling is polling a convenient crowd and reweighting by demographics. It works if your crowd contains every demographic; if a group is missing, no reweighting can recover it.

> [!DEEP] Where sampling shows up in modern ML
> **Off-policy RL.** The policy-gradient ratio \( \pi_\theta(a\mid s)/\pi_{\text{old}}(a\mid s) \) in PPO and GRPO is an importance weight: the data was sampled from the old policy. Clipping the ratio is a crude variance control for exactly the weight explosion described above.
>
> **Speculative decoding is rejection sampling.** A small draft model proposes tokens from \( q \); the large model accepts each with probability \( \min(1, p(x)/q(x)) \) and otherwise resamples from the normalized residual \( \max(0, p - q) \). The output distribution is exactly the large model's \( p \) (Leviathan et al. 2023; Chen et al. 2023); the speedup depends on how often \( q \) agrees with \( p \).
>
> **Evidence estimation.** \( p(x) = \mathbb{E}_{q}[p(x,z)/q(z)] \) is an IS estimate of the marginal likelihood; the IWAE bound is its log. Annealed importance sampling (Neal 2001) bridges from prior to posterior through intermediate distributions and is a standard way to evaluate generative model likelihoods.
>
> **Sequential Monte Carlo.** Particle filters run IS over time with resampling to fight weight degeneracy; they are the nonlinear, non-Gaussian generalization of the Kalman filter.
>
> **Exact sampling tricks.** Inverse-CDF: if \( U \sim \text{U}(0,1) \), then \( F^{-1}(U) \sim F \). Gumbel-max: \( \arg\max_k(\log\pi_k + g_k) \) with \( g_k \) i.i.d. Gumbel is a categorical sample; its softmax relaxation (Gumbel-softmax, Jang et al. 2017; Maddison et al. 2017) gives reparameterized gradients for discrete latents. Variance reduction: control variates, antithetic sampling, stratification and quasi-Monte Carlo (low-discrepancy sequences achieve close to \( 1/S \) error in moderate dimension).

> [!REMEMBER]
> - Monte Carlo error \( \sigma_f/\sqrt{S} \), independent of dimension; the hard part is drawing samples.
> - IS: \( w = p/q \); use heavier-tailed \( q \); check ESS \( = (\sum w)^2/\sum w^2 \).
> - Rejection: need \( \tilde p \le Mq \); acceptance \( 1/M \) collapses exponentially with dimension.

### Check yourself
- What is the standard error of a plain Monte Carlo mean with S samples? :: \( \sigma_f/\sqrt{S} \), where \( \sigma_f \) is the standard deviation of \( f(z) \).
- Why must an importance proposal have heavier tails than the target? :: Otherwise \( p/q \) is unbounded in the tails and the weight variance can be infinite.
- What is the acceptance rate of rejection sampling with a normalized target? :: \( 1/M \).
- How is speculative decoding related to rejection sampling? :: Draft tokens are accepted with probability \( \min(1,p/q) \) and otherwise resampled from the residual, giving exact samples from the large model.

### Flashcards
- Monte Carlo estimator :: \( \frac1S\sum_s f(z_s) \), unbiased, error \( \sigma_f/\sqrt S \).
- Importance sampling identity :: \( \mathbb{E}_p[f]=\mathbb{E}_q[f\,p/q] \).
- Self-normalized IS :: \( \sum \tilde w_s f(z_s)/\sum \tilde w_s \); works with unnormalized \( p \); biased but consistent.
- Effective sample size :: \( (\sum w)^2/\sum w^2 \).
- Rejection sampling rule :: Draw \( x\sim q \), accept with probability \( \tilde p(x)/(Mq(x)) \).
- PPO ratio :: An importance weight between new and old policy probabilities.
- Gumbel-max trick :: \( \arg\max_k(\log\pi_k+g_k) \) with Gumbel noise samples a categorical.

# MCMC: Metropolis-Hastings, Gibbs and Hamiltonian Monte Carlo
<!-- mins: 18 | tags: MCMC, metropolis-hastings, gibbs, HMC, NUTS, diagnostics, R-hat -->

> [!TLDR]
> MCMC builds a random walk whose long-run visiting frequencies equal the posterior, using only an unnormalized density. Metropolis-Hastings proposes and accepts or rejects; Gibbs updates one variable at a time from its conditional; Hamiltonian Monte Carlo uses gradients to glide far across the posterior. It is the gold standard for scientific Bayesian inference, and its diagnostics are what separates users from experts.

## The problem

Importance and rejection sampling need a global proposal close to the posterior, which is hopeless in 50 dimensions. We can evaluate \( \tilde p(z) = p(x, z) \) (the posterior up to its unknown normalizer) at any point we like. Can we turn local evaluations into samples?

## The intuition

A hiker explores a mountain range at night with an altimeter. At each step she proposes a nearby spot; uphill moves are always taken, downhill moves only sometimes, in proportion to how much lower the spot is. Over a long night, the time she spends at each altitude is proportional to the height of the terrain there. The terrain is the posterior; her diary is the sample.

```diagram
{"type":"plot","title":"Random-walk Metropolis on N(0,1), started at -3: the step size matters","x":[0,59],"y":[-3.5,3],"xlabel":"iteration","ylabel":"x",
 "series":[{"label":"step 0.1: accept 90%, crawls","points":[[0,-3.0],[1,-2.97],[2,-2.93],[3,-2.84],[4,-2.9],[5,-2.86],[6,-2.86],[7,-2.93],[8,-2.98],[9,-2.97],[10,-3.05],[11,-3.05],[12,-2.92],[13,-2.92],[14,-2.94],[15,-2.92],[16,-2.93],[17,-2.93],[18,-2.73],[19,-2.66],[20,-2.82],[21,-2.81],[22,-2.88],[23,-2.98],[24,-2.97],[25,-3.02],[26,-2.93],[27,-2.93],[28,-2.98],[29,-2.98],[30,-2.98],[31,-3.01],[32,-2.98],[33,-3.1],[34,-3.14],[35,-3.07],[36,-3.04],[37,-3.07],[38,-3.0],[39,-2.91],[40,-2.91],[41,-2.95],[42,-2.93],[43,-3.05],[44,-2.98],[45,-2.98],[46,-2.94],[47,-2.91],[48,-2.94],[49,-2.94],[50,-2.93],[51,-2.9],[52,-2.81],[53,-2.75],[54,-2.71],[55,-2.86],[56,-2.87],[57,-2.86],[58,-2.77],[59,-2.77]],"kind":"line"}],
 "marks":[{"y":0}],
 "steps":[
  {"note":"Tiny steps are almost always accepted, but the chain is still stuck near its start after 60 iterations: high autocorrelation, tiny ESS."},
  {"series":[{"label":"step 2.5: accept 44%, mixes","points":[[0,-3.0],[1,2.1],[2,2.1],[3,0.97],[4,0.97],[5,-1.19],[6,-0.63],[7,-0.63],[8,-0.63],[9,0.58],[10,0.58],[11,0.58],[12,0.58],[13,0.12],[14,0.12],[15,-0.49],[16,-0.49],[17,1.72],[18,1.95],[19,1.95],[20,-0.45],[21,0.24],[22,-0.87],[23,-0.81],[24,-0.81],[25,-0.32],[26,-0.84],[27,0.62],[28,0.09],[29,0.66],[30,0.66],[31,0.66],[32,0.66],[33,0.66],[34,0.66],[35,0.66],[36,1.48],[37,1.48],[38,1.48],[39,1.48],[40,0.55],[41,0.55],[42,0.55],[43,0.55],[44,0.55],[45,0.55],[46,-0.94],[47,-0.38],[48,-0.38],[49,-0.39],[50,-0.39],[51,-1.19],[52,-1.79],[53,-1.79],[54,-1.79],[55,-1.23],[56,-1.23],[57,-1.23],[58,-1.23],[59,-1.23]],"kind":"line"}],"note":"A well-tuned step: the chain forgets its start in one move and explores the whole bulk of N(0,1). This is the 'hairy caterpillar' trace you want."},
  {"series":[{"label":"step 10: accept 12%, sticky","points":[[0,-3.0],[1,-3.0],[2,1.18],[3,1.18],[4,1.18],[5,1.18],[6,1.18],[7,1.18],[8,1.18],[9,1.18],[10,1.18],[11,1.18],[12,1.18],[13,-0.65],[14,-0.65],[15,-0.65],[16,-0.65],[17,-0.65],[18,0.27],[19,0.27],[20,0.27],[21,0.27],[22,0.27],[23,0.53],[24,0.53],[25,0.53],[26,0.53],[27,0.53],[28,0.53],[29,0.53],[30,0.53],[31,0.53],[32,0.53],[33,0.53],[34,0.53],[35,0.53],[36,0.53],[37,0.53],[38,0.53],[39,0.53],[40,0.53],[41,0.53],[42,0.53],[43,0.53],[44,0.53],[45,0.53],[46,0.53],[47,0.53],[48,0.53],[49,0.48],[50,0.48],[51,-2.69],[52,-2.69],[53,-2.69],[54,-2.69],[55,-0.44],[56,-0.44],[57,-0.44],[58,-0.44],[59,-0.44]],"kind":"line"}],"note":"Huge steps mostly propose absurd points that get rejected, so the chain sits still for long flat stretches. Also inefficient."}]}
```

## How it works

**The guarantee.** A Markov chain with transition kernel \( T(z' \mid z) \) leaves \( p \) invariant if it satisfies **detailed balance**:

$$
p(z)\, T(z' \mid z) = p(z')\, T(z \mid z')
$$

i.e. at equilibrium, flow from \( z \) to \( z' \) equals flow back. If the chain can also reach everywhere (irreducible) and does not cycle (aperiodic), its samples converge in distribution to \( p \) from any start.

**Metropolis-Hastings** (Metropolis et al. 1953; Hastings 1970). From the current \( z \), propose \( z' \sim q(z' \mid z) \), accept with probability

$$
\alpha(z \to z') = \min\!\left(1,\; \frac{\tilde p(z')\, q(z \mid z')}{\tilde p(z)\, q(z' \mid z)}\right)
$$

otherwise stay at \( z \) (and record \( z \) again). The unknown normalizer cancels in the ratio. For a symmetric proposal (random walk) the \( q \) terms cancel too.

**Gibbs sampling** (Geman and Geman 1984). Cycle through coordinates and draw each from its full conditional \( p(z_j \mid z_{-j}, x) \). It is MH with acceptance probability exactly 1. It shines when conditionals are conjugate (LDA, hierarchical models) and struggles when variables are strongly correlated: it can only move along the axes.

```diagram
{"type":"plot","title":"Gibbs on a correlated Gaussian (rho = 0.9): axis-aligned staircase","x":[-3,3],"y":[-1,3],"xlabel":"z1","ylabel":"z2","series":[
 {"label":"Gibbs path","points":[[-2.5,2.0],[1.88,2.0],[1.88,1.47],[1.14,1.47],[1.14,-0.04],[0.75,-0.04],[0.75,1.17],[0.91,1.17],[0.91,1.16],[1.17,1.16],[1.17,0.81],[1.15,0.81],[1.15,0.9],[0.67,0.9],[0.67,0.26],[0.43,0.26],[0.43,0.34],[0.55,0.34],[0.55,0.23],[0.26,0.23],[0.26,-0.15],[0.23,-0.15],[0.23,0.29],[0.4,0.29],[0.4,0.54]],"kind":"line"},
 {"label":"ridge z1 = z2","fn":"x","style":"dashed"}],
 "marks":[{"at":[-2.5,2.0],"label":"start"}],
 "caption":"Each conditional z1 | z2 has sd sqrt(1 - 0.81) = 0.44, so moves along the long diagonal are tiny. Stronger correlation means slower mixing."}
```

**Hamiltonian Monte Carlo** (Duane et al. 1987; Neal 2011). Treat \( U(z) = -\log\tilde p(z) \) as a potential-energy landscape. Give the particle a random momentum \( r \sim \mathcal{N}(0, M) \) and simulate frictionless physics with total energy

$$
H(z, r) = U(z) + \tfrac{1}{2} r^\top M^{-1} r
$$

using \( L \) **leapfrog** steps of size \( \varepsilon \) (half-step momentum by \( -\tfrac{\varepsilon}{2}\nabla U \), full-step position, half-step momentum). Accept the endpoint with probability \( \min(1, e^{-\Delta H}) \). Exact physics conserves \( H \), so the MH correction only fixes small integration error: proposals travel far and are still accepted. **NUTS** (Hoffman and Gelman 2014) picks \( L \) automatically by running until the path starts to double back (a "U-turn").

```diagram
{"type":"compare","title":"Three samplers, one target","cols":[
 {"title":"Random-walk MH","points":["Needs only p up to a constant","Proposals blind to shape","Mixing time grows like d"],"verdict":"Simple, slow"},
 {"title":"Gibbs","points":["Needs full conditionals","Always accepts","Stalls on correlations"],"verdict":"Great if conjugate"},
 {"title":"HMC / NUTS","points":["Needs gradients of log p","Long, guided moves","Cost per sample grows like d^(1/4)"],"verdict":"Default in Stan, PyMC","hl":true}]}
```

## Worked example

Target \( \mathcal{N}(0,1) \), so \( \log\tilde p(z) = -z^2/2 \). Random-walk proposal.

1. Current \( z = 1.0 \), propose \( z' = 2.0 \): ratio \( e^{-2 + 0.5} = e^{-1.5} = 0.223 \). Draw \( u = 0.6 \): \( u > 0.223 \), **reject**; record 1.0 again.
2. Next proposal \( z' = 0.5 \): ratio \( e^{-0.125 + 0.5} = 1.45 > 1 \): **accept**; record 0.5.
3. Gibbs, bivariate normal with \( \rho = 0.9 \): \( z_1 \mid z_2 \sim \mathcal{N}(0.9 z_2,\ 0.19) \). From \( z_2 = 2 \), \( z_1 \) is drawn around 1.8 with sd 0.44, which is why the staircase above takes tiny steps.

> [!TRY]
> Random-walk MH versus HMC on a strongly correlated 2-D Gaussian. Compare effective sample sizes.
>
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> Sig = np.array([[1, 0.95], [0.95, 1]]); P = np.linalg.inv(Sig)   # target N(0, Sig)
> U = lambda z: 0.5 * z @ P @ z                   # potential = -log p (up to a constant)
> gradU = lambda z: P @ z
> def ess(x):                                     # ESS from autocorrelations, stop at first negative
>     x = x - x.mean(); n = len(x); ac = np.correlate(x, x, "full")[n - 1:] / (x @ x)
>     k = np.argmax(ac < 0) if np.any(ac < 0) else n
>     return n / (1 + 2 * ac[1:k].sum())
> def rwm(n, step):
>     z, out, acc = np.zeros(2), [], 0
>     for _ in range(n):
>         zp = z + step * rng.normal(size=2)
>         if np.log(rng.random()) < U(z) - U(zp): z, acc = zp, acc + 1
>         out.append(z)
>     return np.array(out), acc / n
> def hmc(n, eps, L):
>     z, out, acc = np.zeros(2), [], 0
>     for _ in range(n):
>         r = rng.normal(size=2); zn, rn = z.copy(), r - 0.5 * eps * gradU(z)   # half momentum step
>         for i in range(L):
>             zn = zn + eps * rn                                              # full position step
>             if i < L - 1: rn = rn - eps * gradU(zn)
>         rn = rn - 0.5 * eps * gradU(zn)                                     # final half step
>         dH = (U(zn) + rn @ rn / 2) - (U(z) + r @ r / 2)
>         if np.log(rng.random()) < -dH: z, acc = zn, acc + 1
>         out.append(z)
>     return np.array(out), acc / n
> for name, (s, a) in {"RWM": rwm(5000, 1.0), "HMC": hmc(5000, 0.15, 10)}.items():
>     print(f"{name}: accept {a:.2f}  ESS(z1) {ess(s[:, 0]):6.0f} / 5000  cov {np.cov(s.T)[0, 1]:.2f} (true 0.95)")
> # Typical: RWM accept ~0.23, ESS ~50-100; HMC accept ~0.98, ESS ~1500+: same number of draws, 15-30x more information (HMC pays 10 gradient evaluations per draw).
> ```

> [!PITFALL] Diagnostics are not optional
> Run at least 4 chains from dispersed starts. Discard warmup. Check the rank-normalized split \( \hat R < 1.01 \) and bulk/tail ESS above about 400 (Vehtari et al. 2021). In HMC, **any** divergent transitions mean the sampler could not follow the geometry; the results are biased even if the traces look fine.

> [!ANALOGY]
> Random-walk MH is a blindfolded walker taking cautious steps. HMC is a skateboarder on the same terrain: momentum carries her across a valley and up the other side in one smooth glide.

> [!DEEP] What experts know about MCMC
> **Scaling with dimension.** For product-form targets, optimal random-walk MH needs step size \( \propto d^{-1/2} \), \( O(d) \) steps to mix, and has optimal acceptance 0.234 (Roberts, Gelman and Gilks 1997). Langevin (MALA) improves to \( O(d^{1/3}) \) with optimal acceptance 0.574; HMC to \( O(d^{1/4}) \) with optimal acceptance around 0.65 (Beskos et al. 2013). Stan and PyMC default to NUTS with target acceptance 0.8, raised to 0.9 to 0.99 for difficult posteriors.
>
> **Why leapfrog.** It is time-reversible and volume-preserving (symplectic), so the proposal's Jacobian is 1 and the MH ratio stays simple; its energy error stays bounded over long trajectories rather than drifting. Betancourt (2017, "A Conceptual Introduction to Hamiltonian Monte Carlo") is the reference for the geometry.
>
> **Divergences and funnels.** Hierarchical models such as \( \theta_j \sim \mathcal{N}(\mu, \tau^2) \) create Neal's funnel: as \( \tau \to 0 \), the \( \theta_j \) are squeezed into a tiny neck where a fixed step size explodes. The fix is reparameterization, not more samples: the non-centered form \( \theta_j = \mu + \tau\,\eta_j \), \( \eta_j \sim \mathcal{N}(0,1) \).
>
> **Multimodality.** Local samplers rarely cross deep valleys between modes. Parallel tempering runs chains at flattened "temperatures" \( \tilde p^{1/T} \) and swaps states; sequential Monte Carlo anneals from prior to posterior. Label-switching modes in mixtures are usually handled by ordering constraints instead.
>
> **Big data and links to generative models.** Stochastic gradient Langevin dynamics (Welling and Teh 2011) adds Gaussian noise to minibatch SGD steps, \( z \leftarrow z + \tfrac{\varepsilon}{2}\nabla\log\tilde p(z) + \sqrt{\varepsilon}\,\xi \), and samples approximately as \( \varepsilon \to 0 \). The same Langevin update driven by a learned score \( \nabla_z \log p(z) \) is how score-based generative models sample (Song and Ermon 2019), the bridge to diffusion models.

> [!REMEMBER]
> - MH accepts with \( \min(1, \frac{\tilde p(z')q(z\mid z')}{\tilde p(z)q(z'\mid z)}) \); the normalizer cancels; rejected steps repeat the old sample.
> - Gibbs = MH with acceptance 1 using full conditionals; stalls when variables are correlated.
> - HMC uses \( \nabla\log p \) and leapfrog physics for long accepted moves; trust results only with \( \hat R<1.01 \), enough ESS and zero divergences.

### Check yourself
- Why does MH not need the posterior's normalizing constant? :: It appears in both numerator and denominator of the acceptance ratio and cancels.
- What does a random-walk MH chain do when a proposal is rejected? :: It stays put and records the current state again; dropping repeats would bias the sample.
- Why is Gibbs slow on highly correlated posteriors? :: It moves one coordinate at a time with conditional variance \( 1-\rho^2 \), so it inches along the diagonal ridge.
- What does the MH step in HMC correct for? :: The energy error introduced by discretizing Hamiltonian dynamics with leapfrog steps.
- What does a divergent transition in NUTS indicate and what is the usual fix? :: High-curvature geometry the integrator cannot follow (often a funnel); reparameterize (non-centered) or raise target acceptance.

### Flashcards
- Detailed balance :: \( p(z)T(z'\mid z)=p(z')T(z\mid z') \); sufficient for \( p \) to be stationary.
- MH acceptance :: \( \min\big(1,\tilde p(z')q(z\mid z')/[\tilde p(z)q(z'\mid z)]\big) \).
- Gibbs sampling :: Draw each variable from its full conditional; MH with acceptance 1.
- HMC Hamiltonian :: \( H(z,r)=-\log\tilde p(z)+\frac12 r^\top M^{-1}r \), simulated with leapfrog.
- NUTS :: HMC that picks the trajectory length automatically by stopping at a U-turn.
- Optimal acceptance rates :: RWM 0.234, MALA 0.574, HMC about 0.65 (NUTS default target 0.8).
- Convergence diagnostics :: 4+ chains, split \( \hat R<1.01 \), ESS > ~400, zero divergences.
- Non-centered parameterization :: \( \theta=\mu+\tau\eta \), \( \eta\sim\mathcal{N}(0,1) \); removes the hierarchical funnel.

# Gaussian processes: kernels, posterior, hyperparameters
<!-- mins: 17 | tags: gaussian process, kernels, RBF, marginal likelihood, bayesian optimization -->

> [!TLDR]
> A Gaussian process is a prior directly over functions: any finite set of function values is jointly Gaussian, with covariance given by a kernel that encodes smoothness. Conditioning on data is exact linear algebra, giving a posterior mean and calibrated error bars; the marginal likelihood picks the kernel's hyperparameters.

## The problem

Bayesian linear regression needs you to choose features, and its uncertainty is limited by them. What if you could say only "the function is smooth, varying on a length scale of about 1" and let the data do the rest, with honest uncertainty everywhere?

## The intuition

Think of a function as an infinitely long vector, one entry per input. A GP says: entries at nearby inputs are strongly correlated, entries far apart are nearly independent. Pin the function down at a few observed points and the correlations drag nearby values along, while far-away values stay free (back to the prior mean, with prior-sized uncertainty).

```diagram
{"type":"plot","title":"GP posterior (RBF kernel, noise sd 0.1) as the length scale changes","x":[-5,5],"y":[-2.5,2.5],"xlabel":"x","ylabel":"f(x)",
 "series":[
  {"label":"mean","points":[[-5.0,0.58],[-4.75,0.7],[-4.5,0.79],[-4.25,0.81],[-4.0,0.75],[-3.75,0.61],[-3.5,0.39],[-3.25,0.13],[-3.0,-0.14],[-2.75,-0.39],[-2.5,-0.59],[-2.25,-0.73],[-2.0,-0.81],[-1.75,-0.84],[-1.5,-0.84],[-1.25,-0.81],[-1.0,-0.74],[-0.75,-0.63],[-0.5,-0.47],[-0.25,-0.26],[0.0,-0.02],[0.25,0.25],[0.5,0.5],[0.75,0.7],[1.0,0.83],[1.25,0.87],[1.5,0.84],[1.75,0.74],[2.0,0.61],[2.25,0.47],[2.5,0.33],[2.75,0.22],[3.0,0.14],[3.25,0.08],[3.5,0.04],[3.75,0.02],[4.0,0.01],[4.25,0.0],[4.5,0.0],[4.75,0.0],[5.0,0.0]],"kind":"line"},
  {"label":"mean + 2 sd","points":[[-5.0,2.14],[-4.75,1.98],[-4.5,1.69],[-4.25,1.3],[-4.0,0.95],[-3.75,1.03],[-3.5,1.06],[-3.25,0.88],[-3.0,0.52],[-2.75,0.03],[-2.5,-0.39],[-2.25,-0.27],[-2.0,-0.01],[-1.75,0.2],[-1.5,0.29],[-1.25,0.24],[-1.0,0.06],[-0.75,-0.17],[-0.5,-0.27],[-0.25,0.15],[0.0,0.64],[0.25,1.0],[0.5,1.16],[0.75,1.12],[1.0,1.03],[1.25,1.33],[1.5,1.65],[1.75,1.81],[2.0,1.78],[2.25,1.56],[2.5,1.19],[2.75,0.72],[3.0,0.34],[3.25,0.6],[3.5,0.99],[3.75,1.33],[4.0,1.6],[4.25,1.78],[4.5,1.89],[4.75,1.95],[5.0,1.98]],"kind":"line","style":"dashed"},
  {"label":"mean - 2 sd","points":[[-5.0,-0.98],[-4.75,-0.57],[-4.5,-0.12],[-4.25,0.32],[-4.0,0.55],[-3.75,0.18],[-3.5,-0.28],[-3.25,-0.63],[-3.0,-0.81],[-2.75,-0.81],[-2.5,-0.79],[-2.25,-1.19],[-2.0,-1.61],[-1.75,-1.89],[-1.5,-1.97],[-1.25,-1.85],[-1.0,-1.54],[-0.75,-1.09],[-0.5,-0.67],[-0.25,-0.68],[0.0,-0.68],[0.25,-0.5],[0.5,-0.16],[0.75,0.28],[1.0,0.63],[1.25,0.41],[1.5,0.03],[1.75,-0.32],[2.0,-0.55],[2.25,-0.62],[2.5,-0.52],[2.75,-0.27],[3.0,-0.06],[3.25,-0.44],[3.5,-0.9],[3.75,-1.29],[4.0,-1.58],[4.25,-1.77],[4.5,-1.89],[4.75,-1.95],[5.0,-1.98]],"kind":"line","style":"dashed"},
  {"label":"data","points":[[-4,0.76],[-2.5,-0.6],[-0.5,-0.48],[1,0.84],[3,0.14]]}],
 "steps":[
  {"note":"Length scale 1.0, log marginal likelihood -5.74. Smooth interpolation; the band pinches at data and opens to the prior (sd 1) beyond x = 4."},
  {"series":[
   {"label":"mean","points":[[-5.0,0.03],[-4.75,0.13],[-4.5,0.34],[-4.25,0.62],[-4.0,0.75],[-3.75,0.61],[-3.5,0.32],[-3.25,0.03],[-3.0,-0.24],[-2.75,-0.48],[-2.5,-0.59],[-2.25,-0.49],[-2.0,-0.27],[-1.75,-0.11],[-1.5,-0.05],[-1.25,-0.09],[-1.0,-0.22],[-0.75,-0.39],[-0.5,-0.48],[-0.25,-0.39],[0.0,-0.18],[0.25,0.06],[0.5,0.36],[0.75,0.68],[1.0,0.83],[1.25,0.68],[1.5,0.38],[1.75,0.14],[2.0,0.04],[2.25,0.03],[2.5,0.06],[2.75,0.11],[3.0,0.14],[3.25,0.11],[3.5,0.06],[3.75,0.02],[4.0,0.01],[4.25,0.0],[4.5,0.0],[4.75,0.0],[5.0,0.0]],"kind":"line"},
   {"label":"mean + 2 sd","points":[[-5.0,2.03],[-4.75,2.1],[-4.5,2.13],[-4.25,1.77],[-4.0,0.95],[-3.75,1.76],[-3.5,2.1],[-3.25,1.97],[-3.0,1.54],[-2.75,0.67],[-2.5,-0.4],[-2.25,0.66],[-2.0,1.51],[-1.75,1.86],[-1.5,1.95],[-1.25,1.88],[-1.0,1.56],[-0.75,0.76],[-0.5,-0.28],[-0.25,0.76],[0.0,1.6],[0.25,2.0],[0.5,2.14],[0.75,1.83],[1.0,1.03],[1.25,1.83],[1.5,2.16],[1.75,2.11],[2.0,2.04],[2.25,2.0],[2.5,1.84],[2.75,1.26],[3.0,0.34],[3.25,1.26],[3.5,1.84],[3.75,1.99],[4.0,2.0],[4.25,2.0],[4.5,2.0],[4.75,2.0],[5.0,2.0]],"kind":"line","style":"dashed"},
   {"label":"mean - 2 sd","points":[[-5.0,-1.97],[-4.75,-1.84],[-4.5,-1.44],[-4.25,-0.53],[-4.0,0.55],[-3.75,-0.53],[-3.5,-1.46],[-3.25,-1.91],[-3.0,-2.02],[-2.75,-1.63],[-2.5,-0.79],[-2.25,-1.64],[-2.0,-2.05],[-1.75,-2.08],[-1.5,-2.04],[-1.25,-2.06],[-1.0,-2.0],[-0.75,-1.54],[-0.5,-0.67],[-0.25,-1.53],[0.0,-1.96],[0.25,-1.88],[0.5,-1.42],[0.75,-0.47],[1.0,0.63],[1.25,-0.46],[1.5,-1.4],[1.75,-1.83],[2.0,-1.95],[2.25,-1.94],[2.5,-1.72],[2.75,-1.03],[3.0,-0.06],[3.25,-1.04],[3.5,-1.72],[3.75,-1.95],[4.0,-1.99],[4.25,-2.0],[4.5,-2.0],[4.75,-2.0],[5.0,-2.0]],"kind":"line","style":"dashed"},
   {"label":"data","points":[[-4,0.76],[-2.5,-0.6],[-0.5,-0.48],[1,0.84],[3,0.14]]}],
   "note":"Length scale 0.4, log marginal likelihood -5.56. Correlations die within about 1 unit, so between points the mean sags back to 0 and the band reopens fully."},
  {"series":[
   {"label":"mean","points":[[-5.0,1.59],[-4.75,1.39],[-4.5,1.18],[-4.25,0.94],[-4.0,0.7],[-3.75,0.45],[-3.5,0.2],[-3.25,-0.03],[-3.0,-0.24],[-2.75,-0.42],[-2.5,-0.57],[-2.25,-0.68],[-2.0,-0.75],[-1.75,-0.78],[-1.5,-0.76],[-1.25,-0.7],[-1.0,-0.6],[-0.75,-0.47],[-0.5,-0.32],[-0.25,-0.15],[0.0,0.03],[0.25,0.2],[0.5,0.36],[0.75,0.51],[1.0,0.62],[1.25,0.71],[1.5,0.76],[1.75,0.76],[2.0,0.73],[2.25,0.65],[2.5,0.54],[2.75,0.4],[3.0,0.23],[3.25,0.04],[3.5,-0.16],[3.75,-0.37],[4.0,-0.58],[4.25,-0.78],[4.5,-0.97],[4.75,-1.13],[5.0,-1.28]],"kind":"line"},
   {"label":"mean + 2 sd","points":[[-5.0,2.03],[-4.75,1.75],[-4.5,1.47],[-4.25,1.17],[-4.0,0.89],[-3.75,0.62],[-3.5,0.36],[-3.25,0.13],[-3.0,-0.07],[-2.75,-0.25],[-2.5,-0.4],[-2.25,-0.51],[-2.0,-0.58],[-1.75,-0.6],[-1.5,-0.58],[-1.25,-0.53],[-1.0,-0.43],[-0.75,-0.31],[-0.5,-0.16],[-0.25,0.01],[0.0,0.18],[0.25,0.36],[0.5,0.52],[0.75,0.67],[1.0,0.8],[1.25,0.89],[1.5,0.94],[1.75,0.95],[2.0,0.91],[2.25,0.84],[2.5,0.72],[2.75,0.58],[3.0,0.42],[3.25,0.27],[3.5,0.12],[3.75,-0.01],[4.0,-0.13],[4.25,-0.24],[4.5,-0.31],[4.75,-0.37],[5.0,-0.4]],"kind":"line","style":"dashed"},
   {"label":"mean - 2 sd","points":[[-5.0,1.14],[-4.75,1.03],[-4.5,0.89],[-4.25,0.71],[-4.0,0.51],[-3.75,0.28],[-3.5,0.04],[-3.25,-0.19],[-3.0,-0.4],[-2.75,-0.59],[-2.5,-0.75],[-2.25,-0.86],[-2.0,-0.93],[-1.75,-0.96],[-1.5,-0.94],[-1.25,-0.88],[-1.0,-0.77],[-0.75,-0.64],[-0.5,-0.48],[-0.25,-0.31],[0.0,-0.13],[0.25,0.04],[0.5,0.2],[0.75,0.34],[1.0,0.45],[1.25,0.53],[1.5,0.57],[1.75,0.57],[2.0,0.54],[2.25,0.47],[2.5,0.36],[2.75,0.22],[3.0,0.03],[3.25,-0.19],[3.5,-0.45],[3.75,-0.73],[4.0,-1.03],[4.25,-1.33],[4.5,-1.62],[4.75,-1.9],[5.0,-2.15]],"kind":"line","style":"dashed"},
   {"label":"data","points":[[-4,0.76],[-2.5,-0.6],[-0.5,-0.48],[1,0.84],[3,0.14]]}],
   "note":"Length scale 3.0, log marginal likelihood -16.69. Too stiff to pass near the data, yet the band is narrow: confidently wrong. The evidence rejects it by 11 nats."}]}
```

## How it works

**Definition.** \( f \sim \mathcal{GP}(m, k) \) means that for any inputs \( x_1, \dots, x_n \), the vector \( [f(x_1), \dots, f(x_n)] \sim \mathcal{N}(m, K) \) with \( K_{ij} = k(x_i, x_j) \). The **kernel** \( k \) must make every such \( K \) positive semidefinite. The workhorse is the RBF (squared exponential) kernel

$$
k(x, x') = s^2 \exp\!\left(-\frac{\lVert x - x' \rVert^2}{2\ell^2}\right)
$$

\( s^2 \) is the signal variance (vertical scale) and \( \ell \) the length scale (how far you move before the function "forgets").

**Posterior.** Observations \( y = f(X) + \varepsilon \), \( \varepsilon \sim \mathcal{N}(0, \sigma_n^2 I) \), zero prior mean. Write \( K = k(X, X) \), \( k_* = k(X, x_*) \). Conditioning a joint Gaussian gives

$$
\mu_* = k_*^\top (K + \sigma_n^2 I)^{-1} y, \qquad
\sigma_*^2 = k(x_*, x_*) - k_*^\top (K + \sigma_n^2 I)^{-1} k_*
$$

The mean is a weighted sum of training targets; the variance is the prior variance minus what the data explains.

**Hyperparameters.** Choose \( \theta = (s, \ell, \sigma_n) \) by maximizing the log marginal likelihood, with \( K_y = K + \sigma_n^2 I \):

$$
\log p(y \mid X, \theta) = \underbrace{-\tfrac{1}{2} y^\top K_y^{-1} y}_{\text{data fit}} \;\underbrace{-\, \tfrac{1}{2} \log\lvert K_y\rvert}_{\text{complexity penalty}} \;-\; \tfrac{n}{2}\log 2\pi
$$

Short length scales fit anything but pay a large log-determinant penalty; long ones are simple but fit badly. This is the Bayesian Occam's razor in action.

> [!KEY]
> The kernel is the model. Its form says what kind of functions you expect (smooth, periodic, linear trend, rough), and kernels add and multiply: RBF + periodic models a seasonal pattern on a slow trend.

| Kernel | Formula (1-D, \( r = \lvert x-x'\rvert \)) | Functions look like |
|---|---|---|
| RBF | \( s^2 e^{-r^2/2\ell^2} \) | infinitely smooth |
| Matern 5/2 | \( s^2(1 + \frac{\sqrt5 r}{\ell} + \frac{5r^2}{3\ell^2})e^{-\sqrt5 r/\ell} \) | twice differentiable; realistic default |
| Periodic | \( s^2 \exp(-2\sin^2(\pi r/p)/\ell^2) \) | repeating with period \( p \) |
| Linear | \( s^2 x x' \) | straight lines (Bayesian linear regression) |

## Worked example

One observation \( (x, y) = (0, 1) \); predict at \( x_* = 1 \); RBF with \( s = 1, \ell = 1 \); \( \sigma_n = 0.1 \).

1. \( K + \sigma_n^2 = 1 + 0.01 = 1.01 \); \( k_* = e^{-1/2} = 0.6065 \).
2. Mean \( \mu_* = 0.6065 \times 1/1.01 = 0.600 \): the prediction is pulled 60% of the way toward the observed value.
3. Variance \( \sigma_*^2 = 1 - 0.6065^2/1.01 = 0.636 \): about a third of the prior variance is explained away. At \( x_* = 3 \), \( k_* = e^{-4.5} = 0.011 \) and the posterior is essentially the prior.

> [!TRY]
> GP regression from scratch with a Cholesky solve, then fit the length scale and noise by maximizing the marginal likelihood.
>
> ```python
> import numpy as np
> from scipy.optimize import minimize
> def rbf(a, b, ell, s=1.0):
>     return s**2 * np.exp(-0.5 * (a[:, None] - b[None, :])**2 / ell**2)   # (len(a), len(b))
> def fit(X, y, ell, sn):
>     L = np.linalg.cholesky(rbf(X, X, ell) + sn**2 * np.eye(len(X)))   # never invert K_y directly
>     alpha = np.linalg.solve(L.T, np.linalg.solve(L, y))                # K_y^{-1} y
>     lml = -0.5 * y @ alpha - np.log(np.diag(L)).sum() - 0.5 * len(X) * np.log(2 * np.pi)
>     return L, alpha, lml
> def predict(X, y, Xs, ell, sn):
>     L, alpha, _ = fit(X, y, ell, sn)
>     Ks = rbf(X, Xs, ell)                                               # (n, m)
>     v = np.linalg.solve(L, Ks)
>     return Ks.T @ alpha, 1.0 - (v**2).sum(0)                           # mean, variance
> X = np.array([-4, -2.5, -0.5, 1.0, 3.0]); y = np.sin(X).round(2)       # the 5 points in the plot
> for ell in [0.4, 1.0, 3.0]:
>     print(f"5 points, ell={ell}: log marginal likelihood = {fit(X, y, ell, 0.1)[2]:.2f}")
> # With 5 points the evidence barely separates 0.4 from 1.0. With 25 noisy points it decides clearly:
> rng = np.random.default_rng(0)
> X2 = np.sort(rng.uniform(-4, 3, 25)); y2 = np.sin(X2) + rng.normal(0, 0.1, 25)
> best = minimize(lambda t: -fit(X2, y2, *np.exp(t))[2], np.log([1.0, 0.3]),
>                 method="L-BFGS-B", bounds=[(-3, 3), (-6, 1)])     # optimize in log space
> ell, sn = np.exp(best.x)
> mu, var = predict(X2, y2, np.array([0.0, 6.0]), ell, sn)
> print(f"fitted ell={ell:.2f}, noise sd={sn:.3f} (true 0.1)")
> print(f"x=0: {mu[0]:.2f} +- {2*np.sqrt(var[0]):.2f} (sin 0 = 0) | x=6, far from data: +- {2*np.sqrt(var[1]):.2f}")
> ```

> [!PITFALL]
> Exact GPs cost \( O(n^3) \) time and \( O(n^2) \) memory, so they stall around \( 10^4 \) points without approximations. Also, never invert \( K_y \) explicitly: use a Cholesky factorization and add a small "jitter" to the diagonal for numerical stability.

> [!ANALOGY]
> A GP is a rubber sheet pinned at the data points. The length scale is the sheet's stiffness: stiff sheets make broad smooth bulges, floppy ones only bend right next to a pin.

> [!DEEP] Scaling, deep connections and Bayesian optimization
> **Scalable GPs.** Inducing-point methods summarize the data with \( m \ll n \) pseudo-inputs: the variational sparse GP (Titsias 2009) and its stochastic version SVGP (Hensman, Fusi and Lawrence 2013) cost \( O(nm^2) \) or \( O(m^3) \) per minibatch. Random Fourier features (Rahimi and Recht 2007) approximate shift-invariant kernels with explicit features, turning the GP into Bayesian linear regression. GPyTorch (Gardner et al. 2018) uses conjugate gradients and Lanczos on GPUs (BBMM) to scale exact GPs to around a million points.
>
> **Neural networks become GPs.** A one-hidden-layer network with i.i.d. random weights converges to a GP as width goes to infinity (Neal 1996); the same holds for deep nets (Lee et al. 2018; Matthews et al. 2018: the NNGP kernel). The neural tangent kernel (Jacot et al. 2018) describes gradient-descent training of infinitely wide nets as kernel regression. Real finite networks learn features, which these limits do not capture, so treat them as theory tools.
>
> **Bayesian optimization.** To tune an expensive black box (hyperparameters, chemistry, A/B configurations), fit a GP to the evaluations so far and pick the next point by an acquisition function that trades mean against uncertainty: expected improvement, GP-UCB \( \mu + \beta^{1/2}\sigma \) (with regret guarantees, Srinivas et al. 2010), or Thompson sampling. Matern 5/2 with ARD length scales is the standard kernel (Snoek, Larochelle and Adams 2012).
>
> **Beyond regression.** GP classification has a non-Gaussian likelihood and needs Laplace, EP or VI. Multi-output GPs share information between tasks. Deep kernel learning feeds network features into a GP kernel. Kriging in geostatistics is the same mathematics, developed independently in the 1950s and 60s.

> [!REMEMBER]
> - Any finite set of GP values is jointly Gaussian with covariance \( k(x_i, x_j) \); the kernel encodes your assumptions.
> - Posterior: \( \mu_* = k_*^\top K_y^{-1}y \), \( \sigma_*^2 = k_{**} - k_*^\top K_y^{-1}k_* \).
> - Tune hyperparameters by the marginal likelihood (fit minus log-determinant); exact cost is \( O(n^3) \).

### Check yourself
- What does the RBF length scale control? :: How quickly correlation between function values decays with distance; small \( \ell \) gives wiggly functions.
- Write the GP posterior mean and variance at a test point. :: \( \mu_*=k_*^\top(K+\sigma_n^2I)^{-1}y \), \( \sigma_*^2=k(x_*,x_*)-k_*^\top(K+\sigma_n^2I)^{-1}k_* \).
- What two terms compete in the log marginal likelihood? :: The data-fit term \( -\frac12 y^\top K_y^{-1}y \) and the complexity penalty \( -\frac12\log\lvert K_y\rvert \).
- What happens to the GP posterior far from all data with an RBF kernel? :: It reverts to the prior mean with the prior variance \( s^2 \).
- Why are exact GPs limited to roughly ten thousand points? :: Training needs an \( O(n^3) \) factorization and \( O(n^2) \) memory for the kernel matrix.

### Flashcards
- Gaussian process :: A distribution over functions where any finite set of values is jointly Gaussian with kernel covariance.
- RBF kernel :: \( s^2\exp(-\lVert x-x'\rVert^2/2\ell^2) \); \( s \) vertical scale, \( \ell \) length scale.
- GP posterior mean :: \( k_*^\top(K+\sigma_n^2I)^{-1}y \).
- GP posterior variance :: \( k_{**}-k_*^\top(K+\sigma_n^2I)^{-1}k_* \).
- GP marginal likelihood :: \( -\frac12y^\top K_y^{-1}y-\frac12\log\lvert K_y\rvert-\frac n2\log2\pi \).
- Infinite-width neural network :: Converges to a GP with the NNGP kernel (Neal 1996; Lee et al. 2018).
- Sparse GP :: Inducing points summarize the data; \( O(nm^2) \) instead of \( O(n^3) \).
- Bayesian optimization :: GP surrogate plus an acquisition function (EI, UCB, Thompson) to choose the next expensive evaluation.

# Graphical models: Bayesian networks, d-separation, Markov random fields
<!-- mins: 17 | tags: bayesian networks, d-separation, explaining away, MRF, factor graphs, belief propagation -->

> [!TLDR]
> Graphical models draw a joint distribution as a graph: nodes are variables, missing edges are independence assumptions. Directed graphs (Bayesian networks) factor into local conditionals; undirected graphs (Markov random fields) into potentials. d-separation reads every conditional independence straight off the picture, including the counterintuitive "explaining away".

## The problem

A joint distribution over 30 binary variables has \( 2^{30} - 1 \approx 10^9 \) free numbers. You cannot store it, estimate it, or reason with it. Real systems are sparse: each variable directly depends on only a few others. We need a language that makes those sparse dependencies explicit and exploitable.

## The intuition

Draw an arrow from each cause to its direct effects. The joint distribution is then the product of "each variable given its direct causes". Information flows along paths in the graph, and observing a variable can either block a path (it screens off) or, surprisingly, open one.

```diagram
{"type":"graph","title":"d-separation on a 4-node network","nodes":[
 {"id":"R","label":"Rain","x":0,"y":0},{"id":"S","label":"Sprinkler","x":3,"y":0},
 {"id":"W","label":"Wet grass","x":1.5,"y":1.2},{"id":"L","label":"Slippery","x":1.5,"y":2.4}],
 "edges":[{"from":"R","to":"W","directed":true},{"from":"S","to":"W","directed":true},{"from":"W","to":"L","directed":true}],
 "steps":[
  {"hlEdges":[["R","W"],["W","L"]],"note":"Chain R -> W -> L. Nothing observed: knowing it rained changes your belief about slipperiness. Path open."},
  {"hl":["W"],"dim":["L"],"notes":{"W":"observed"},"note":"Observe W (grass is wet). Now R tells you nothing more about L: the chain is blocked. R and L are independent given W."},
  {"hlEdges":[],"dim":["L"],"notes":{"W":"unobserved"},"note":"Collider R -> W <- S with W unobserved: rain and sprinkler are independent causes. Path blocked."},
  {"hl":["W"],"hlEdges":[["R","W"],["S","W"]],"notes":{"W":"observed"},"note":"Observe W: the collider OPENS the path. If the grass is wet and the sprinkler was on, rain becomes less likely (explaining away)."},
  {"hl":["L"],"hlEdges":[["R","W"],["S","W"],["W","L"]],"notes":{"L":"observed"},"note":"Observing a descendant of the collider (Slippery) also opens it, more weakly."}]}
```

## How it works

**Bayesian networks.** For a DAG with parents \( \text{pa}(i) \):

$$
p(x_1, \dots, x_n) = \prod_{i=1}^n p\big(x_i \mid x_{\text{pa}(i)}\big)
$$

Each factor is a small conditional probability table. With at most \( k \) binary parents, storage is \( O(n 2^k) \) instead of \( O(2^n) \).

**Three building blocks.** Every path is a sequence of these triples, with middle node \( B \):

| Structure | Shape | \( A \perp C \)? | \( A \perp C \mid B \)? |
|---|---|---|---|
| Chain | \( A \to B \to C \) | no | **yes** (B blocks) |
| Fork (common cause) | \( A \leftarrow B \to C \) | no | **yes** (B blocks) |
| Collider (common effect) | \( A \to B \leftarrow C \) | **yes** | no (B or its descendants open it) |

**d-separation.** Sets \( A \) and \( C \) are independent given \( Z \) if every path between them is blocked, i.e. contains a chain or fork whose middle node is in \( Z \), or a collider whose middle node and all its descendants are **not** in \( Z \).

**Markov random fields.** For an undirected graph with cliques \( C \) and non-negative potentials \( \psi_C \):

$$
p(x) = \frac{1}{Z} \prod_{C} \psi_C(x_C), \qquad Z = \sum_x \prod_C \psi_C(x_C)
$$

\( Z \) is the partition function. Independence is plain graph separation: \( A \perp C \mid B \) if removing \( B \) disconnects them. MRFs suit symmetric relations (neighbouring pixels, spins in the Ising model); they cannot express the collider pattern, and BNs cannot express some cyclic symmetric ones, so neither family contains the other.

```diagram
{"type":"graph","title":"A 2x3 grid MRF (Ising-style image model)","nodes":[
 {"id":"a","label":"x1","x":0,"y":0},{"id":"b","label":"x2","x":1.5,"y":0},{"id":"c","label":"x3","x":3,"y":0},
 {"id":"d","label":"x4","x":0,"y":1.3},{"id":"e","label":"x5","x":1.5,"y":1.3},{"id":"f","label":"x6","x":3,"y":1.3}],
 "edges":[{"from":"a","to":"b"},{"from":"b","to":"c"},{"from":"d","to":"e"},{"from":"e","to":"f"},{"from":"a","to":"d"},{"from":"b","to":"e","hl":true},{"from":"c","to":"f"}],
 "hl":["a","c","e"],"caption":"The Markov blanket of x2 is its neighbours x1, x3, x5: given them, x2 is independent of everything else."}
```

## Worked example: explaining away

\( P(R) = 0.2 \), \( P(S) = 0.3 \), independent. \( P(W \mid R, S) \): 0.01 if neither, 0.8 rain only, 0.9 sprinkler only, 0.99 both.

1. \( P(W) = 0.8 \cdot 0.7 \cdot 0.01 + 0.8 \cdot 0.3 \cdot 0.9 + 0.2 \cdot 0.7 \cdot 0.8 + 0.2 \cdot 0.3 \cdot 0.99 = 0.0056 + 0.216 + 0.112 + 0.0594 = 0.393 \).
2. \( P(R \mid W) = (0.112 + 0.0594)/0.393 = 0.436 \). Wet grass makes rain more than twice as likely as its prior 0.2.
3. Now also learn the sprinkler was on: \( P(R \mid W, S) = 0.0594 / (0.216 + 0.0594) = 0.216 \). Rain drops back to almost its prior: the sprinkler **explains away** the wet grass.
4. R and S were independent a priori, yet conditioning on their common effect made them dependent (negatively).

> [!TRY]
> Build the joint by enumeration and verify explaining away and d-separation numerically.
>
> ```python
> import itertools, numpy as np
> pR, pS, pL = 0.2, 0.3, {1: 0.7, 0: 0.05}                # P(Slippery=1 | W)
> pW = {(0, 0): 0.01, (0, 1): 0.9, (1, 0): 0.8, (1, 1): 0.99}
> J = {}
> for r, s, w, l in itertools.product([0, 1], repeat=4):  # joint = product of local CPTs
>     pw = pW[(r, s)] if w else 1 - pW[(r, s)]
>     J[(r, s, w, l)] = (pR if r else 1 - pR) * (pS if s else 1 - pS) * pw * (pL[w] if l else 1 - pL[w])
> P = lambda f: sum(p for k, p in J.items() if f(*k))      # probability of an event
> print("P(R)        =", round(P(lambda r, s, w, l: r), 3))
> print("P(R|W)      =", round(P(lambda r, s, w, l: r and w) / P(lambda r, s, w, l: w), 3))
> print("P(R|W,S)    =", round(P(lambda r, s, w, l: r and w and s) / P(lambda r, s, w, l: w and s), 3))
> print("P(R|S)      =", round(P(lambda r, s, w, l: r and s) / P(lambda r, s, w, l: s), 3), "(collider closed: = prior)")
> print("P(R|L,S)    =", round(P(lambda r, s, w, l: r and l and s) / P(lambda r, s, w, l: l and s), 3),
>       "vs P(R|L) =", round(P(lambda r, s, w, l: r and l) / P(lambda r, s, w, l: l), 3), "(descendant opens it)")
> print("P(L|W,R)    =", round(P(lambda r, s, w, l: l and w and r) / P(lambda r, s, w, l: w and r), 3),
>       "= P(L|W) =", round(P(lambda r, s, w, l: l and w) / P(lambda r, s, w, l: w), 3), "(chain blocked by W)")
> ```

> [!PITFALL] Conditioning on a collider creates fake correlations
> Selecting data on a common effect induces dependence between its causes (Berkson's paradox). Among hospitalized patients, two diseases can look negatively correlated purely because either one gets you admitted. Among famous actors, talent and looks can appear anti-correlated. Never "control for" a variable that is caused by both treatment and outcome.

> [!ANALOGY]
> A chain is a rumour passed person to person: if you hear it from the middle person directly, the first person adds nothing. A collider is two suspects and one crime: unrelated until the crime happens, then clearing one implicates the other.

> [!DEEP] Inference, equivalence and learning structure
> **Exact inference.** Variable elimination and the junction tree algorithm cost exponential in the graph's treewidth, not its size. On trees, belief propagation (sum-product message passing, Pearl 1988) computes all marginals in two sweeps; max-product gives the MAP assignment. HMM forward-backward and the Kalman smoother are BP on a chain. Exact inference in general graphs is NP-hard (Cooper 1990), as is approximate inference to fixed accuracy.
>
> **Approximate inference.** Loopy BP runs the same messages on graphs with cycles; it often works well (turbo codes and LDPC decoding are loopy BP) but can fail to converge. Mean-field VI, Gibbs sampling and generalized BP/Bethe approximations are the other workhorses.
>
> **Markov blanket.** In a BN: parents, children and the children's other parents (co-parents). Gibbs sampling a node needs only its blanket. Converting a BN to an MRF requires "moralization": marry co-parents and drop arrow directions, which can hide independences.
>
> **Markov equivalence.** Two DAGs encode the same independences iff they have the same skeleton and the same v-structures (colliders with unlinked parents) (Verma and Pearl 1990). So \( A \to B \to C \), \( A \leftarrow B \leftarrow C \) and \( A \leftarrow B \to C \) are indistinguishable from observational data; only colliders reveal direction. Structure-learning algorithms (PC, GES) therefore recover an equivalence class, and causal direction needs interventions or extra assumptions (next lessons).
>
> **Discriminative and energy-based cousins.** Conditional random fields (Lafferty, McCallum and Pereira 2001) model \( p(y\mid x) \) as an MRF over labels and dominated NER and segmentation before deep learning (and survive as CRF heads on BiLSTMs). Boltzmann machines and RBMs are MRFs with latent units; energy-based models \( p(x) \propto e^{-E_\theta(x)} \) are their modern, intractable-\( Z \) descendants.

> [!REMEMBER]
> - BN joint = product of each node given its parents; MRF joint = normalized product of clique potentials.
> - Chains and forks are blocked by observing the middle; colliders are blocked unless the middle (or a descendant) is observed.
> - Explaining away: independent causes become dependent once you observe their common effect.

### Check yourself
- Write the factorization of a Bayesian network. :: \( p(x)=\prod_i p(x_i\mid x_{\text{pa}(i)}) \).
- In \( A \to B \leftarrow C \), are A and C independent? Given B? :: Independent marginally; dependent given B (or any descendant of B).
- In the sprinkler example, why does P(Rain) fall when we learn the sprinkler was on? :: The sprinkler already explains the wet grass, so rain is no longer needed as an explanation (explaining away).
- What is the Markov blanket of a node in a BN? :: Its parents, its children, and its children's other parents.
- Why can't observational data orient every edge of a DAG? :: Markov-equivalent DAGs share skeleton and v-structures and imply identical independences.

### Flashcards
- Bayesian network factorization :: \( \prod_i p(x_i\mid\text{pa}(x_i)) \).
- MRF factorization :: \( \frac1Z\prod_C\psi_C(x_C) \), \( Z \) the partition function.
- Chain / fork rule :: Observing the middle node blocks the path.
- Collider rule :: Path blocked unless the collider or one of its descendants is observed.
- Explaining away (Berkson) :: Conditioning on a common effect makes independent causes dependent.
- Markov equivalence :: Same skeleton and same v-structures imply the same conditional independences.
- Belief propagation :: Message passing that is exact on trees; loopy BP is an approximation on graphs with cycles.
- Exact inference cost :: Exponential in treewidth; NP-hard in general.
