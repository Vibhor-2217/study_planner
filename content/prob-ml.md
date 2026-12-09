# Probabilistic ML: the map
<!-- mins: 8 | tags: overview, bayesian, inference, map -->

> [!TLDR]
> Probabilistic ML treats every unknown (parameters, hidden causes, future data) as a random variable and answers questions with probability distributions instead of single numbers. Almost every method in this track is one of three ways to compute or approximate one object: the posterior \( p(z \mid x) \).

> [!DEF] Probabilistic machine learning
> An approach to machine learning that treats every unknown quantity (model parameters, hidden causes, future data) as a random variable with a probability distribution, and answers questions by computing distributions instead of single best guesses.
> *Example:* instead of "the coin's heads rate is 0.7", say "the heads rate is probably between 0.5 and 0.9".

> [!DEF] Generative model
> A probabilistic story of how the data could have been produced, written as a joint distribution \( p(x, z) \) over the observed variables \( x \) and the hidden (latent) variables \( z \).
> *Example:* "pick one of 3 clusters at random, then draw a point from that cluster's bell curve".

> [!DEF] Posterior distribution
> The probability distribution over the unknowns after seeing the data, \( p(z \mid x) \). Bayes' rule gives it: multiply your belief before the data (the prior) by how well each value explains the data (the likelihood), then rescale so it sums to 1.

> [!DEF] Probabilistic inference
> The computation that runs a generative model backwards: given observed data, work out the posterior over the hidden variables, or quantities derived from it such as predictions and averages.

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

> [!DEF] Evidence (marginal likelihood)
> The probability a model assigns to the observed data once every possible value of the unknowns has been averaged out, weighted by the prior: \( p(x) = \int p(x \mid z)\,p(z)\,dz \). It is the normalizing constant of the posterior and a score for comparing models.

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

> [!DEF] Prior distribution
> The probability distribution that encodes what you believe about an unknown parameter before seeing the data, written \( p(\theta) \).
> *Example:* Beta(2,2) for a coin's heads rate says "probably near 0.5, but anything in (0,1) is possible".

> [!DEF] Likelihood
> A function of the parameters that scores how probable the observed data would be under each parameter value, \( p(\mathcal{D} \mid \theta) \). It is not a probability distribution over \( \theta \): it need not integrate to 1.
> *Example:* after 3 heads in 3 flips the likelihood is \( \theta^3 \).

> [!DEF] Maximum likelihood estimation (MLE)
> A way to fit parameters by choosing the single value that makes the observed data most probable, ignoring any prior belief.

> [!DEF] Maximum a posteriori estimation (MAP)
> A way to fit parameters by choosing the single value with the highest posterior probability (likelihood times prior). It equals MLE plus a penalty term coming from the prior.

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

> [!DEF] Posterior predictive distribution
> The distribution of a new, not-yet-seen data point given the data so far, computed by averaging the model's prediction over all parameter values weighted by their posterior probability.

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

> [!DEF] Conjugate prior
> A prior distribution chosen so that, for a given likelihood, the posterior belongs to the same family of distributions as the prior. Updating then reduces to simple arithmetic on the prior's parameters instead of an integral.
> *Example:* a Beta prior on a coin's heads rate stays a Beta after any number of flips.

> [!DEF] Beta distribution
> A probability distribution over a number between 0 and 1, with two positive shape parameters \( a \) and \( b \) and density proportional to \( \theta^{a-1}(1-\theta)^{b-1} \). It is the standard way to express belief about an unknown probability or rate.
> *Example:* Beta(1,1) is flat on [0,1]; Beta(20,20) is sharply peaked at 0.5.

> [!DEF] Precision
> The reciprocal of a variance, \( 1/\sigma^2 \). High precision means a tight, confident distribution; for Gaussians, precisions of independent pieces of evidence add.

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

> [!DEF] Thompson sampling
> A strategy for the multi-armed bandit problem (repeatedly choosing among options with unknown payoff rates while learning from the results): keep a posterior for each option's rate, draw one random sample from each posterior, and pick the option whose sample is highest.
> *Example:* in an A/B test, variant B gets more traffic as its Beta posterior moves above A's.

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

> [!DEF] Bayesian linear regression
> Linear regression in which the weights get a prior distribution (usually Gaussian) instead of being fitted to a single value. The result is a full posterior over weights and, from it, a predictive distribution with error bars for every input.

> [!DEF] Aleatoric uncertainty
> Uncertainty caused by randomness in the data itself, such as sensor noise or genuinely unpredictable outcomes. More data does not reduce it.

> [!DEF] Epistemic uncertainty
> Uncertainty caused by the model's lack of knowledge, for example about its parameters or about inputs unlike anything in training. It shrinks as relevant data is collected.
> *Example:* predicting far outside the training range of \( x \).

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

> [!DEF] Exponential family
> A broad class of probability distributions whose density can be written as \( h(x)\exp(\eta^\top T(x) - A(\eta)) \): the log-density is linear in a fixed summary \( T(x) \) of the data, up to normalizing terms. Most textbook distributions belong to it.
> *Example:* Bernoulli, Gaussian, Poisson, categorical, Gamma, Beta and Dirichlet.

> [!DEF] Sufficient statistic
> A summary of the data, \( T(x) \), that keeps every bit of information the data carries about the parameter: once you know the summary, the raw data tells you nothing more about the parameter.
> *Example:* for coin flips, the number of heads and the number of flips.

> [!DEF] Natural parameter
> The parameter \( \eta \) of an exponential family written in its standard form, the one that multiplies the sufficient statistic inside the exponent. It is often a transformed version of the familiar parameter.
> *Example:* for a Bernoulli with heads rate \( p \), \( \eta = \log\frac{p}{1-p} \) (the log-odds).

> [!DEF] Log-partition function
> The term \( A(\eta) \) in an exponential family: the logarithm of the normalizing constant that makes the density integrate to 1. Its derivatives give the mean and covariance of the sufficient statistics.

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

> [!DEF] Generalized linear model (GLM)
> A regression model that predicts the mean of an exponential-family distribution from a linear score \( w^\top x \) passed through a fixed function. With the canonical link, the linear score is the natural parameter itself.
> *Example:* logistic regression is the Bernoulli GLM: \( p(y=1 \mid x) = \text{sigmoid}(w^\top x) \).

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

> [!DEF] Latent variable
> A random variable in a model that is never observed directly but is assumed to influence what is observed; its value must be inferred from the data.
> *Example:* which cluster a customer belongs to, or a speaker's identity behind an audio clip.

> [!DEF] Latent variable model
> A probabilistic model that explains the observed data \( x \) through hidden variables \( z \), defining \( p(x) \) by summing or integrating \( p(x \mid z)\,p(z) \) over all values of \( z \).

> [!DEF] Gaussian mixture model (GMM)
> A latent variable model in which each data point is generated by first picking one of \( K \) clusters at random with probabilities \( \pi_k \), then drawing the point from that cluster's own Gaussian (bell-shaped) distribution.

> [!DEF] Responsibility
> In a mixture model, the posterior probability that a particular component generated a particular data point, \( r_{nk} = p(z_n = k \mid x_n) \). The responsibilities of one point sum to 1 and act as soft cluster assignments.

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

> [!DEF] Expectation-maximization (EM)
> An iterative algorithm for maximum-likelihood fitting of models with hidden variables. It alternates an E-step (compute the posterior over the hidden variables under the current parameters) and an M-step (refit the parameters as if those soft guesses were observed data).

> [!DEF] Kullback-Leibler divergence (KL divergence)
> A measure of how different one probability distribution \( q \) is from another \( p \): \( \mathrm{KL}(q \Vert p) = \mathbb{E}_q[\log q(z) - \log p(z)] \). It is never negative, is zero only when the two are equal, and is not symmetric, so it is not a true distance.

> [!DEF] Jensen's inequality
> A rule about averages and curved functions: for a concave function such as \( \log \), the function of an average is at least the average of the function, \( \log \mathbb{E}[Y] \ge \mathbb{E}[\log Y] \). For a convex function the inequality flips.

> [!DEF] Evidence lower bound (ELBO)
> A quantity that is always less than or equal to the log-evidence \( \log p(x) \), built from any chosen distribution \( q(z) \) over the hidden variables: \( \mathbb{E}_q[\log p(x,z) - \log q(z)] \). The gap to \( \log p(x) \) is the KL divergence from \( q \) to the true posterior.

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

> [!DEF] Variational inference (VI)
> A family of approximate inference methods that turn computing a posterior into an optimization problem: choose a set of simple distributions, then find the member that is closest to the true posterior by maximizing the ELBO.

> [!DEF] Variational family
> The restricted set of easy-to-handle distributions \( q_\phi(z) \), indexed by adjustable parameters \( \phi \), from which variational inference picks its approximation.
> *Example:* all Gaussians with diagonal covariance, indexed by their means and variances.

> [!DEF] Mean-field approximation
> A variational family that assumes the hidden variables are independent under \( q \), so \( q(z) = \prod_j q_j(z_j) \). It is cheap but cannot represent correlations between variables.

> [!DEF] Reparameterization trick
> A way to get low-variance gradients through random sampling: write a sample as a deterministic, differentiable function of the parameters and some fixed noise, for example \( z = \mu + \sigma \varepsilon \) with \( \varepsilon \sim \mathcal{N}(0,1) \), so backpropagation can flow into \( \mu \) and \( \sigma \).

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

> [!DEF] Variational autoencoder (VAE)
> A deep generative model trained with amortized variational inference: an encoder network maps each input to a distribution over a latent code, a decoder network maps latent codes back to data, and both are trained together by maximizing the ELBO with the reparameterization trick.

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

> [!DEF] Monte Carlo method
> A way to approximate an expectation (an average over a probability distribution) by drawing random samples from the distribution and averaging a function over them. Its error shrinks like \( 1/\sqrt{S} \) in the number of samples \( S \), whatever the dimension.
> *Example:* estimate \( \pi \) by throwing random points into a square and counting how many land inside the inscribed circle.

> [!DEF] Importance sampling (IS)
> A Monte Carlo method that draws samples from an easier proposal distribution \( q \) instead of the target \( p \), then corrects for the mismatch by weighting each sample by \( p(z)/q(z) \).

> [!DEF] Rejection sampling
> A method for drawing exact samples from a target distribution: propose points from an easier distribution that, scaled by a constant, lies above the target everywhere, then keep each point with probability equal to the target's height divided by the scaled proposal's height.

> [!DEF] Effective sample size (ESS)
> The number of independent, exact samples that would give an estimate as precise as the correlated or weighted samples you actually have. It falls toward 1 when a single importance weight dominates.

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

> [!DEF] Curse of dimensionality
> The collection of problems that appear as the number of dimensions grows: volume grows exponentially, so grids, random guesses and global proposals cover a vanishing fraction of the space that matters.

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

> [!DEF] Markov chain
> A random process that moves from state to state where the next state depends only on the current one, not on how the process got there.
> *Example:* tomorrow's weather drawn from a table that looks only at today's weather.

> [!DEF] Markov chain Monte Carlo (MCMC)
> A family of sampling methods that build a Markov chain whose long-run distribution of visited states equals the target distribution (usually a posterior), so the chain's states can be used as approximate samples. It needs the target only up to a constant factor.

> [!DEF] Metropolis-Hastings algorithm (MH)
> An MCMC method that, at each step, proposes a new state from a proposal distribution and accepts it with a probability based on the ratio of target densities (corrected for proposal asymmetry); if rejected, the chain stays and records the current state again.

> [!DEF] Hamiltonian Monte Carlo (HMC)
> An MCMC method that uses the gradient of the log-density to simulate a frictionless particle sliding over the negative log-density surface for several steps, producing distant proposals that are still accepted with high probability.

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

> [!DEF] Detailed balance
> A condition on a Markov chain's transition rule: for every pair of states, the long-run probability flow from the first to the second equals the flow back. It guarantees the target distribution is the chain's stationary (unchanging) distribution.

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

> [!DEF] Gibbs sampling
> An MCMC method for multi-variable targets that updates one variable (or block) at a time by drawing it from its distribution conditioned on the current values of all the others; every draw is accepted.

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

> [!DEF] R-hat (potential scale reduction factor)
> A convergence diagnostic for MCMC that compares the spread of samples between several independent chains with the spread within each chain. Values near 1 mean the chains agree; values clearly above 1 mean they have not yet converged to the same distribution.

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

> [!DEF] Gaussian process (GP)
> A probability distribution over functions in which the function's values at any finite set of inputs are jointly Gaussian, with a mean function and a covariance given by a kernel. It lets you put a prior directly on "what the function looks like" instead of on weights.

> [!DEF] Kernel (covariance function)
> A function \( k(x, x') \) that says how strongly the outputs at two inputs are correlated, usually high for nearby inputs and low for distant ones. It must produce a valid (positive semidefinite) covariance matrix for any set of inputs.
> *Example:* the RBF kernel \( e^{-(x-x')^2/2\ell^2} \).

> [!DEF] Length scale
> A kernel hyperparameter \( \ell \) that sets how far apart two inputs must be before their function values become nearly uncorrelated. Small values give wiggly functions; large values give smooth, slowly varying ones.

> [!DEF] Hyperparameter
> A setting that controls the model or the prior rather than being one of the quantities the model directly fits to individual data points.
> *Example:* a GP's length scale and noise level, or a prior's variance.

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

> [!DEF] Probabilistic graphical model
> A way to describe a joint probability distribution over many variables with a graph: each node is a variable, and edges show direct dependencies, so a missing edge states an independence assumption.

> [!DEF] Conditional independence
> Two variables \( A \) and \( C \) are conditionally independent given \( B \) when, once \( B \) is known, learning \( A \) tells you nothing more about \( C \): \( p(A, C \mid B) = p(A \mid B)\,p(C \mid B) \).
> *Example:* given that the grass is wet, whether it rained says nothing extra about whether the grass is slippery.

> [!DEF] Bayesian network (BN)
> A graphical model drawn as a directed acyclic graph (DAG: arrows with no loops) in which each variable has a probability table conditioned on its parents, and the joint distribution is the product of those tables.

> [!DEF] Markov random field (MRF)
> A graphical model drawn as an undirected graph in which the joint distribution is a normalized product of non-negative "compatibility" functions (potentials), one per group of mutually connected nodes. It suits symmetric relations such as neighbouring pixels.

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

> [!DEF] Collider
> On a path in a directed graph, a node that both neighbouring arrows point into (\( A \to B \leftarrow C \)): a common effect of two variables. Unlike other nodes, it blocks the path when unobserved and opens it when observed.

**Three building blocks.** Every path is a sequence of these triples, with middle node \( B \):

| Structure | Shape | \( A \perp C \)? | \( A \perp C \mid B \)? |
|---|---|---|---|
| Chain | \( A \to B \to C \) | no | **yes** (B blocks) |
| Fork (common cause) | \( A \leftarrow B \to C \) | no | **yes** (B blocks) |
| Collider (common effect) | \( A \to B \leftarrow C \) | **yes** | no (B or its descendants open it) |

> [!DEF] d-separation
> A graphical test on a Bayesian network that decides whether two sets of variables are conditionally independent given a third set, by checking whether every path between them is blocked.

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

> [!DEF] Explaining away
> A reasoning pattern in which two independent causes of an observed effect become dependent once the effect is observed: confirming one cause makes the other less likely.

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

# Hidden Markov models: forward-backward and Viterbi
<!-- mins: 18 | tags: HMM, forward algorithm, backward algorithm, Viterbi, Baum-Welch, dynamic programming -->

> [!TLDR]
> An HMM is a hidden discrete state that hops according to a Markov chain and emits a noisy observation at each step. Dynamic programming over the "trellis" answers every question in \( O(TK^2) \) instead of \( O(K^T) \): the forward algorithm gives the likelihood and filtered beliefs, forward-backward gives smoothed beliefs, Viterbi gives the single best path, and Baum-Welch (EM) learns the parameters.

> [!DEF] Hidden Markov model (HMM)
> A probabilistic model of a sequence in which an unobserved discrete state changes over time according to a Markov chain, and at each step the current state randomly produces an observation.
> *Example:* hidden weather (Rain or Dry) each day, observed only through whether a colleague carries an umbrella.

> [!DEF] Forward algorithm
> A dynamic-programming method for an HMM that computes, step by step, the probability of the observations so far together with each possible current state, by summing over all predecessor states. It yields the sequence likelihood in \( O(TK^2) \) time.

> [!DEF] Forward-backward algorithm
> An HMM method that combines a forward pass (evidence from the past) with a backward pass (evidence from the future) to get the posterior probability of every hidden state at every time step given the whole sequence.

> [!DEF] Viterbi algorithm
> A dynamic-programming method that finds the single most probable sequence of hidden states in an HMM, by keeping, for each state at each step, only the best path that reaches it and a pointer to where that path came from.

## The problem

You see a sequence of noisy symbols (audio frames, DNA bases, a colleague carrying an umbrella or not) and want the hidden sequence that produced them (phonemes, gene regions, weather).

With \( K \) hidden states and \( T \) steps there are \( K^T \) possible hidden paths. For 2 weather states over 100 days that is \( 2^{100} \approx 10^{30} \) paths. Enumerating them is hopeless, yet speech recognizers decoded thousands of states per second in the 1990s. The trick is that the Markov property lets you reuse partial sums.

## The intuition

Lay the states out as a grid: one column per time step, one row per state. Every hidden path is a route through this **trellis**. The probability of a route is a product of hops (transitions) and stamps (emissions) along the way.

Because the future depends on the past only through the current state, every route that arrives at "Rain on day 2" can be merged into one number before moving on. Summing those merged routes gives the forward algorithm; keeping only the best one gives Viterbi.

> [!ANALOGY]
> You are locked in a windowless office and only see whether your colleague brings an umbrella. Each morning you update your belief about the weather using (a) how weather tends to persist and (b) how umbrella-carrying depends on rain. That daily update is the forward algorithm.

```diagram
{"type":"graph","title":"Viterbi on the trellis (umbrella, umbrella, none)","nodes":[
 {"id":"R1","label":"Rain t1","x":0,"y":0},{"id":"D1","label":"Dry t1","x":0,"y":1.5},
 {"id":"R2","label":"Rain t2","x":2,"y":0},{"id":"D2","label":"Dry t2","x":2,"y":1.5},
 {"id":"R3","label":"Rain t3","x":4,"y":0},{"id":"D3","label":"Dry t3","x":4,"y":1.5}],
 "edges":[{"from":"R1","to":"R2","directed":true},{"from":"R1","to":"D2","directed":true},{"from":"D1","to":"R2","directed":true},{"from":"D1","to":"D2","directed":true},
 {"from":"R2","to":"R3","directed":true},{"from":"R2","to":"D3","directed":true},{"from":"D2","to":"R3","directed":true},{"from":"D2","to":"D3","directed":true}],
 "steps":[
  {"hl":["R1","D1"],"notes":{"R1":"0.45","D1":"0.10"},"note":"t=1, umbrella seen. delta = prior x emission: Rain 0.5 x 0.9 = 0.45, Dry 0.5 x 0.2 = 0.10."},
  {"hl":["R2","D2"],"hlEdges":[["R1","R2"],["R1","D2"]],"notes":{"R1":"0.45","D1":"0.10","R2":"0.2835","D2":"0.027"},"note":"t=2, umbrella. Rain: max(0.45x0.7, 0.10x0.3) x 0.9 = 0.2835. Dry: max(0.45x0.3, 0.10x0.7) x 0.2 = 0.027. Both backpointers go to Rain."},
  {"hl":["R3","D3"],"hlEdges":[["R1","R2"],["R1","D2"],["R2","R3"],["R2","D3"]],"notes":{"R1":"0.45","D1":"0.10","R2":"0.2835","D2":"0.027","R3":"0.0198","D3":"0.0680"},"note":"t=3, no umbrella. Rain: 0.2835x0.7x0.1 = 0.0198. Dry: 0.2835x0.3x0.8 = 0.0680. Again both best predecessors are Rain."},
  {"hl":["D3"],"done":["R1","R2","D3"],"dim":["D1","D2","R3"],"hlEdges":[["R1","R2"],["R2","D3"]],"notes":{"R1":"0.45","R2":"0.2835","D3":"0.0680"},"note":"Best final cell is Dry (0.068). Follow backpointers: Dry <- Rain <- Rain. Viterbi path = Rain, Rain, Dry."}]}
```

## How it works

**The model.** Hidden states \( z_t \in \{1,\dots,K\} \), observations \( x_t \). Three parameter sets: initial distribution \( \pi_i = p(z_1 = i) \), transition matrix \( A_{ij} = p(z_t = j \mid z_{t-1} = i) \) (rows sum to 1), and emission probabilities \( B_j(x) = p(x_t = x \mid z_t = j) \). The joint factorizes along the chain:

$$
p(z_{1:T}, x_{1:T}) = \pi_{z_1} B_{z_1}(x_1) \prod_{t=2}^{T} A_{z_{t-1} z_t}\, B_{z_t}(x_t)
$$

Read it as: pick a start state, stamp an observation, then repeatedly hop and stamp. Emissions can be any distribution: a table for symbols, a Gaussian or GMM for continuous features.

> [!DEF] Filtering
> In a sequence model, estimating the current hidden state using only the observations up to now, \( p(z_t \mid x_{1:t}) \). It can run online as each new observation arrives.

**Forward pass (filtering and likelihood).** Define \( \alpha_t(j) = p(x_{1:t}, z_t = j) \), the probability of the observations so far and ending in state \( j \):

$$
\alpha_1(j) = \pi_j B_j(x_1), \qquad \alpha_t(j) = B_j(x_t) \sum_{i=1}^K \alpha_{t-1}(i)\, A_{ij}
$$

The sum merges every route into \( j \); the emission stamps the new observation. At the end \( p(x_{1:T}) = \sum_j \alpha_T(j) \), and the filtered belief is \( p(z_t = j \mid x_{1:t}) = \alpha_t(j) / \sum_k \alpha_t(k) \).

**Backward pass (the future's evidence).** Define \( \beta_t(i) = p(x_{t+1:T} \mid z_t = i) \), with \( \beta_T(i) = 1 \):

$$
\beta_t(i) = \sum_{j=1}^K A_{ij}\, B_j(x_{t+1})\, \beta_{t+1}(j)
$$

> [!DEF] Smoothing
> In a sequence model, estimating a past hidden state using all observations, including those that came after it, \( p(z_t \mid x_{1:T}) \). It is more accurate than filtering but needs the full sequence.

**Smoothing.** Combine past and future evidence at each time step:

$$
\gamma_t(i) = p(z_t = i \mid x_{1:T}) = \frac{\alpha_t(i)\, \beta_t(i)}{p(x_{1:T})}, \qquad
\xi_t(i,j) = \frac{\alpha_t(i)\, A_{ij}\, B_j(x_{t+1})\, \beta_{t+1}(j)}{p(x_{1:T})}
$$

\( \gamma_t(i) \) is the posterior that the state at time \( t \) was \( i \); \( \xi_t(i,j) \) is the posterior that a hop \( i \to j \) happened between \( t \) and \( t+1 \).

**Viterbi (best single path).** Replace the sum with a max and remember which predecessor won:

$$
\delta_t(j) = B_j(x_t) \max_i \delta_{t-1}(i)\, A_{ij}, \qquad \psi_t(j) = \arg\max_i \delta_{t-1}(i)\, A_{ij}
$$

Pick \( \arg\max_j \delta_T(j) \) and follow the backpointers \( \psi \) from right to left.

> [!DEF] Baum-Welch algorithm
> The expectation-maximization algorithm for learning HMM parameters from unlabelled sequences: forward-backward supplies expected state and transition counts (E-step), which are normalized into new probabilities (M-step).

**Learning (Baum-Welch = EM).** The E-step runs forward-backward to get \( \gamma, \xi \). The M-step re-estimates by expected counts:

$$
\pi_i = \gamma_1(i), \qquad A_{ij} = \frac{\sum_{t=1}^{T-1} \xi_t(i,j)}{\sum_{t=1}^{T-1} \gamma_t(i)}, \qquad B_j(v) = \frac{\sum_{t:\, x_t = v} \gamma_t(j)}{\sum_t \gamma_t(j)}
$$

This is exactly the EM recipe from the EM lesson, with the chain structure making the E-step tractable.

> [!KEY]
> Forward, backward, Viterbi and Baum-Welch are one dynamic program on the trellis. Each step costs \( K^2 \) (every state to every state), so the whole thing is \( O(TK^2) \) time and \( O(TK) \) memory.

## Worked example

Umbrella world: states Rain (R) and Dry (D), \( \pi = (0.5, 0.5) \), stay probability 0.7, \( p(\text{umbrella} \mid R) = 0.9 \), \( p(\text{umbrella} \mid D) = 0.2 \). Observations: umbrella, umbrella, none.

1. **Forward.** \( \alpha_1 = (0.45, 0.10) \). \( \alpha_2(R) = (0.45 \cdot 0.7 + 0.10 \cdot 0.3) \cdot 0.9 = 0.3105 \), \( \alpha_2(D) = (0.45 \cdot 0.3 + 0.10 \cdot 0.7) \cdot 0.2 = 0.041 \). \( \alpha_3(R) = (0.3105 \cdot 0.7 + 0.041 \cdot 0.3) \cdot 0.1 = 0.0230 \), \( \alpha_3(D) = (0.3105 \cdot 0.3 + 0.041 \cdot 0.7) \cdot 0.8 = 0.0975 \).
2. **Likelihood.** \( p(x_{1:3}) = 0.0230 + 0.0975 = 0.1204 \).
3. **Filtering.** On day 2, \( p(R \mid x_{1:2}) = 0.3105 / 0.3515 = 0.883 \).
4. **Backward.** \( \beta_3 = (1, 1) \). \( \beta_2(R) = 0.7 \cdot 0.1 + 0.3 \cdot 0.8 = 0.31 \), \( \beta_2(D) = 0.3 \cdot 0.1 + 0.7 \cdot 0.8 = 0.59 \).
5. **Smoothing.** \( \gamma_2(R) = 0.3105 \cdot 0.31 / 0.1204 = 0.799 \). Knowing that day 3 had no umbrella lowers our belief in rain on day 2 from 0.883 to 0.799, because weather persists.
6. **Viterbi** (stepper above): best path Rain, Rain, Dry with joint probability 0.068, i.e. \( 0.068 / 0.1204 = 56\% \) of all posterior mass sits on that one path.

```diagram
{"type":"matrix","title":"Forward and backward tables (rows: Rain, Dry)","items":[
 {"label":"alpha","rows":["R","D"],"cols":["t1","t2","t3"],"values":[[0.45,0.3105,0.023],[0.1,0.041,0.0975]],"digits":4},
 {"label":"beta","rows":["R","D"],"cols":["t1","t2","t3"],"values":[[0.2307,0.31,1],[0.1663,0.59,1]],"digits":4},
 {"label":"gamma","rows":["R","D"],"cols":["t1","t2","t3"],"values":[[0.862,0.799,0.191],[0.138,0.201,0.809]],"digits":3,"hl":[[0,1]]}],
 "caption":"gamma = alpha x beta / p(x): each column of gamma sums to 1. The highlighted cell is the smoothed belief 0.799."}
```

> [!TRY]
> Implement scaled forward-backward and log-space Viterbi, then check both against brute-force enumeration of all \( K^T \) paths.
>
> ```python
> import itertools, numpy as np
> pi = np.array([0.5, 0.5])                    # (K,)  states: 0 = Rain, 1 = Dry
> A = np.array([[0.7, 0.3], [0.3, 0.7]])       # (K, K) A[i, j] = p(z_t=j | z_{t-1}=i)
> B = np.array([[0.1, 0.9], [0.8, 0.2]])       # (K, V) B[j, v] = p(x=v | z=j); v: 0=none, 1=umbrella
> x = [1, 1, 0]
> T, K = len(x), len(pi)
>
> # Forward with per-step normalisation: avoids underflow on long sequences.
> alpha, c = np.zeros((T, K)), np.zeros(T)     # alpha[t] = p(z_t | x_{1:t}) after scaling
> a = pi * B[:, x[0]]
> for t in range(T):
>     if t > 0:
>         a = B[:, x[t]] * (alpha[t - 1] @ A)  # sum over predecessors, then stamp emission
>     c[t] = a.sum(); alpha[t] = a / c[t]
> loglik = np.log(c).sum()                     # log p(x) = sum of log normalisers
>
> beta = np.ones((T, K))
> for t in range(T - 2, -1, -1):
>     beta[t] = A @ (B[:, x[t + 1]] * beta[t + 1]) / c[t + 1]  # same scaling keeps it O(1)
> gamma = alpha * beta                         # (T, K) smoothed marginals, rows sum to 1
>
> # Viterbi in log space: products become sums, max stays max.
> lA, lB = np.log(A), np.log(B)
> d = np.log(pi) + lB[:, x[0]]; back = []
> for t in range(1, T):
>     scores = d[:, None] + lA                 # (K, K): from state i to state j
>     back.append(scores.argmax(0)); d = scores.max(0) + lB[:, x[t]]
> path = [int(d.argmax())]
> for bp in reversed(back):
>     path.append(int(bp[path[-1]]))
> path = path[::-1]
>
> # Brute force over all K^T paths for verification.
> def joint(z):
>     p = pi[z[0]] * B[z[0], x[0]]
>     for t in range(1, T):
>         p *= A[z[t - 1], z[t]] * B[z[t], x[t]]
>     return p
> paths = list(itertools.product(range(K), repeat=T))
> probs = np.array([joint(z) for z in paths])
> print("p(x)      forward:", round(np.exp(loglik), 5), " brute:", round(probs.sum(), 5))
> print("gamma[1]  forward-backward:", gamma[1].round(3))
> print("          brute:", round(sum(p for z, p in zip(paths, probs) if z[1] == 0) / probs.sum(), 3))
> print("Viterbi path:", ["RD"[s] for s in path], " brute best:", ["RD"[s] for s in paths[probs.argmax()]])
> ```

> [!PITFALL] Underflow and the "best path" confusion
> Raw \( \alpha \) values shrink geometrically: 1000 steps of probabilities around 0.1 give \( 10^{-1000} \), which is 0.0 in float64. Always normalise each step (and sum log normalisers) or work in log space with logsumexp.
>
> Also, the Viterbi path is the most probable **joint** sequence. The sequence of per-step most probable states (\( \arg\max_i \gamma_t(i) \) at each \( t \)) can differ and can even contain a transition with probability zero.

> [!DEEP] Semirings, durations, and where HMMs live on
> **One algorithm, many semirings.** Forward uses \( (+, \times) \); Viterbi uses \( (\max, \times) \); in log space they become \( (\text{logsumexp}, +) \) and \( (\max, +) \). The code is identical up to the operator pair. This is sum-product and max-product belief propagation on a chain, the same messages as in the graphical models lesson. Swapping in a "\( k \)-best" semiring gives n-best lists; replacing max with a softmax at temperature \( \tau \) gives a differentiable Viterbi.
>
> **Scaling vs log space.** Scaled forward-backward (normalise \( \alpha_t \) by \( c_t \), divide \( \beta_t \) by the same \( c_{t+1} \)) is faster than logsumexp and numerically fine for discrete HMMs. Log space is safer for very peaked emissions (high-dimensional Gaussians).
>
> **Baum-Welch caveats.** It is EM, so it climbs to a local optimum; initialise from k-means clusters or several random restarts. With Gaussian emissions, guard against a state collapsing onto one point (variance to zero), exactly as in GMMs. The hidden labels are identifiable only up to permutation.
>
> **Geometric durations.** The probability of staying exactly \( d \) steps in state \( i \) is \( A_{ii}^{d-1}(1 - A_{ii}) \): always most likely to leave immediately. Real phonemes and gene exons have peaked durations, which motivates hidden semi-Markov models (explicit duration distributions) or chains of tied sub-states (the 3-state left-to-right phone models in speech).
>
> **History and descendants.** Rabiner's 1989 tutorial framed the three problems (evaluation, decoding, learning). GMM-HMMs ran speech recognition for two decades; hybrid DNN-HMMs (Hinton et al. 2012) swapped the GMM emission for a neural net and cut error rates sharply. CTC (Graves et al. 2006) is forward-backward over monotonic alignments with a blank symbol, and the RNN-T loss uses a 2-D trellis. Profile HMMs (HMMER, Pfam) still align protein families. Conditional random fields are the discriminative cousin: same trellis, but they model \( p(z \mid x) \) with arbitrary overlapping features of \( x \).
>
> **HMM vs RNN memory.** In an HMM the future depends on the past only through the current hidden state, one of \( K \) values, so at most \( \log_2 K \) bits of information about the past can influence what comes next. A vector-state RNN or SSM can carry far more, which is one reason neural sequence models displaced HMMs once data was plentiful.

> [!REMEMBER]
> - HMM = Markov chain over hidden states + per-step emissions; parameters \( \pi, A, B \).
> - Forward sums over predecessors (likelihood, filtering); backward adds the future (smoothing); Viterbi maxes (best path); Baum-Welch is EM with forward-backward as the E-step.
> - Everything is \( O(TK^2) \); normalise or use logs to avoid underflow.

### Check yourself
- What does \( \alpha_t(j) \) represent, and what is its recursion? :: \( p(x_{1:t}, z_t=j) \); \( \alpha_t(j) = B_j(x_t)\sum_i \alpha_{t-1}(i)A_{ij} \).
- How do you get the smoothed marginal at time \( t \)? :: \( \gamma_t(i) = \alpha_t(i)\beta_t(i)/p(x_{1:T}) \).
- What single change turns the forward algorithm into Viterbi? :: Replace the sum over predecessors with a max and store the argmax as a backpointer.
- Why is the HMM's implied state duration a weakness? :: Durations are geometric, so the most likely stay is always one step; real segments have peaked durations (fix: semi-Markov models).
- What are the E-step and M-step of Baum-Welch? :: E: forward-backward gives \( \gamma, \xi \); M: re-estimate \( \pi, A, B \) as normalised expected counts.

### Flashcards
- HMM parameters :: Initial distribution \( \pi \), transition matrix \( A \), emission distributions \( B \).
- Forward recursion :: \( \alpha_t(j) = B_j(x_t)\sum_i \alpha_{t-1}(i)A_{ij} \); likelihood \( = \sum_j \alpha_T(j) \).
- Backward recursion :: \( \beta_t(i) = \sum_j A_{ij}B_j(x_{t+1})\beta_{t+1}(j) \), with \( \beta_T = 1 \).
- Viterbi :: Max-product dynamic program with backpointers; finds the most probable joint hidden path.
- Cost of HMM inference :: \( O(TK^2) \) time instead of \( O(K^T) \) enumeration.
- Baum-Welch :: EM for HMMs: forward-backward E-step, expected-count M-step.
- Viterbi path vs per-step argmax :: Joint best path vs individually best states; they can differ.

# Kalman filters and state-space models (and the road to Mamba)
<!-- mins: 18 | tags: Kalman filter, state-space models, linear Gaussian, RTS smoother, EKF, particle filter, S4, Mamba -->

> [!TLDR]
> A linear-Gaussian state-space model is an HMM whose hidden state is a continuous vector. Because Gaussians stay Gaussian under linear maps and conditioning, the exact posterior is a mean and a covariance, updated in two moves per step: **predict** (push the belief through the dynamics, uncertainty grows) and **update** (blend in the measurement with the Kalman gain, uncertainty shrinks). Deep SSM layers such as S4 and Mamba reuse the same linear recurrence, but as learned deterministic feature extractors rather than Bayesian filters.

> [!DEF] State-space model (SSM)
> A model of a sequence in which a hidden state vector evolves over time by a dynamics rule and each observation is a (noisy) function of the current state. In deep learning the term also names layers built on the same linear recurrence.

> [!DEF] Kalman filter
> An algorithm that computes the exact posterior (a mean and a covariance) of the hidden state of a linear state-space model with Gaussian noise, updating it recursively at every time step with a predict step and an update step.
> *Example:* fusing noisy GPS fixes with a motion model to track a car's position and speed.

> [!DEF] Kalman gain
> The matrix in a Kalman filter that decides how far to move the state estimate toward a new measurement: large when the prediction is uncertain and the sensor is precise, small in the opposite case.

## The problem

A GPS gives your position every second with about 5 m of noise. A wheel odometer tells you how far you moved, but its errors accumulate. Neither alone is good enough. You want the best estimate of where you are right now, updated in real time, with an honest error bar, and without storing the whole history.

The HMM lesson solved this for discrete states. Here the state (position, velocity) is continuous, so the forward "sum over predecessors" becomes an integral. For linear dynamics and Gaussian noise that integral has a closed form.

## The intuition

Your belief is a Gaussian blob. **Predict:** move the blob where the physics says it should go; it smears out because the world is noisy. **Update:** a measurement arrives as a second blob; multiply the two and you get a tighter blob in between, pulled towards whichever was more certain.

> [!ANALOGY]
> Two witnesses describe where a car is. One is confident, one is vague. You do not average them equally; you weight each by how sure they are. The Kalman gain is that weight, recomputed every step as confidences change.

```diagram
{"type":"cycle","title":"The Kalman filter loop","center":"belief N(mu, P)","items":[{"label":"Predict: mu- = A mu, P- = A P A^T + Q","hl":true},"Measure x_t","Gain: K = P- C^T S^-1","Update: mu = mu- + K (x_t - C mu-)"]}
```

## How it works

**The model.** Hidden state \( z_t \in \mathbb{R}^d \), observation \( x_t \in \mathbb{R}^m \):

$$
z_t = A z_{t-1} + w_t,\quad w_t \sim \mathcal{N}(0, Q); \qquad x_t = C z_t + v_t,\quad v_t \sim \mathcal{N}(0, R)
$$

\( A \) is the dynamics matrix (how the state evolves), \( Q \) the process noise covariance (how unpredictable the world is), \( C \) the observation matrix (which parts of the state the sensor sees), and \( R \) the measurement noise covariance (how bad the sensor is). Control inputs \( B u_t \) can be added to the dynamics.

**Predict.** Given the filtered belief \( \mathcal{N}(\mu_{t-1}, P_{t-1}) \):

$$
\mu_t^- = A \mu_{t-1}, \qquad P_t^- = A P_{t-1} A^\top + Q
$$

The mean moves with the dynamics; the covariance is transformed and then inflated by \( Q \).

> [!DEF] Innovation
> In a Kalman filter, the difference between the measurement that actually arrived and the measurement the filter predicted from its current belief; the "surprise" that drives the update.

**Update.** With innovation (surprise) \( r_t = x_t - C\mu_t^- \) and its covariance \( S_t = C P_t^- C^\top + R \):

$$
K_t = P_t^- C^\top S_t^{-1}, \qquad \mu_t = \mu_t^- + K_t r_t, \qquad P_t = (I - K_t C) P_t^-
$$

\( K_t \) is the Kalman gain: how many units of state correction per unit of surprise. If the sensor is perfect (\( R \to 0 \)) the gain trusts the measurement completely; if the prior is perfect (\( P^- \to 0 \)) the gain is zero.

**1-D version.** With \( A = C = 1 \): \( K = P^-/(P^- + R) \) and \( \mu = (1-K)\mu^- + K x \). That is the precision-weighted average from the Normal-Normal conjugate lesson. A Kalman filter is sequential conjugate updating with a dynamics step between updates.

```diagram
{"type":"plot","title":"One update step: prior x likelihood = posterior","x":[-6,8],"y":[0,0.3],"xlabel":"position","series":[
 {"label":"prior N(0, 5)","fn":"exp(-0.5*(x-0)^2/5)/sqrt(2*PI*5)"}],
 "steps":[
  {"series":[{"label":"prior N(0, 5)","fn":"exp(-0.5*(x-0)^2/5)/sqrt(2*PI*5)"}],"note":"After predict: mean 0, variance 5 (4 from before + 1 process noise)."},
  {"series":[{"label":"prior N(0, 5)","fn":"exp(-0.5*(x-0)^2/5)/sqrt(2*PI*5)"},{"label":"measurement N(2, 4)","fn":"exp(-0.5*(x-2)^2/4)/sqrt(2*PI*4)","style":"dashed"}],"note":"A measurement x = 2 arrives with noise variance R = 4: slightly more certain than the prior."},
  {"series":[{"label":"prior N(0, 5)","fn":"exp(-0.5*(x-0)^2/5)/sqrt(2*PI*5)"},{"label":"measurement N(2, 4)","fn":"exp(-0.5*(x-2)^2/4)/sqrt(2*PI*4)","style":"dashed"},{"label":"posterior N(1.11, 2.22)","fn":"exp(-0.5*(x-1.111)^2/2.222)/sqrt(2*PI*2.222)"}],"marks":[{"x":1.111,"label":"K = 5/9"}],"note":"Posterior: K = 5/9, mean 1.11, variance 2.22. Narrower than either input: two noisy sources beat one."}]}
```

## Worked example

Random walk: \( A = C = 1 \), \( Q = 1 \), \( R = 4 \), start belief \( \mathcal{N}(0, 4) \), measurements \( x_1 = 2 \), \( x_2 = 3 \).

1. **Predict 1.** \( \mu^- = 0 \), \( P^- = 4 + 1 = 5 \).
2. **Update 1.** \( K = 5/9 = 0.556 \). \( \mu = 0 + 0.556 \cdot 2 = 1.111 \). \( P = (1 - 0.556) \cdot 5 = 2.222 \).
3. **Predict 2.** \( \mu^- = 1.111 \), \( P^- = 3.222 \).
4. **Update 2.** \( K = 3.222/7.222 = 0.446 \). \( \mu = 1.111 + 0.446 \cdot (3 - 1.111) = 1.954 \). \( P = 1.785 \).
5. **Steady state.** The covariance recursion does not depend on the data, so \( P \) converges. Solving \( P = (P+1) \cdot 4/(P+5) \) gives \( P^2 + P - 4 = 0 \), \( P_\infty = 1.56 \), and a steady gain \( K_\infty = 0.39 \). The filter becomes an exponential moving average with smoothing factor 0.39, which tells you an EMA is the optimal filter for exactly this model.

> [!KEY]
> Uncertainty grows by \( Q \) in predict and shrinks in update. The gain balances the two, and for a time-invariant model it converges to a constant, after which the filter is a fixed linear recurrence.

> [!TRY]
> Track a moving object (state = position and velocity) from noisy position readings and compare errors.
>
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> dt, T = 1.0, 60
> A = np.array([[1, dt], [0, 1]])              # (2, 2) constant-velocity physics
> C = np.array([[1.0, 0.0]])                   # (1, 2) we only measure position
> Q = 0.05 * np.array([[dt**3 / 3, dt**2 / 2], [dt**2 / 2, dt]])  # random acceleration noise
> R = np.array([[9.0]])                        # sensor std = 3 m
>
> z, zs, xs = np.array([0.0, 1.0]), [], []     # true state: start at 0 m, 1 m/s
> for _ in range(T):
>     z = A @ z + rng.multivariate_normal([0, 0], Q)
>     zs.append(z); xs.append(C @ z + rng.normal(0, 3, 1))
> zs, xs = np.array(zs), np.array(xs)          # (T, 2), (T, 1)
>
> mu, P, est = np.zeros(2), 100 * np.eye(2), []  # vague initial belief
> for x in xs:
>     mu, P = A @ mu, A @ P @ A.T + Q                     # predict: belief spreads
>     S = C @ P @ C.T + R                                  # (1, 1) innovation covariance
>     K = P @ C.T @ np.linalg.inv(S)                       # (2, 1) Kalman gain
>     mu = mu + (K @ (x - C @ mu)).ravel()                 # correct by gain x surprise
>     P = (np.eye(2) - K @ C) @ P                          # belief tightens
>     est.append(mu)
> est = np.array(est)
> rmse = lambda e: np.sqrt(np.mean(e**2))
> print("raw sensor position RMSE:", round(rmse(xs[:, 0] - zs[:, 0]), 2))
> print("Kalman position RMSE:    ", round(rmse(est[10:, 0] - zs[10:, 0]), 2), "(after 10-step burn-in)")
> print("Kalman velocity RMSE:    ", round(rmse(est[10:, 1] - zs[10:, 1]), 2), "(never measured directly!)")
> print("final gain K:", K.ravel().round(3))
> ```

## From Kalman to S4 and Mamba

> [!DEF] Mamba
> A neural sequence-model layer (Gu and Dao, 2023) built on a learned linear state-space recurrence whose parameters depend on the current input ("selection"), letting it decide what to keep in its fixed-size state. It processes sequences in time linear in their length, unlike attention.

Deep-learning state-space layers start from a continuous-time linear system \( h'(t) = A h(t) + B x(t) \), \( y(t) = C h(t) \), discretize it with step \( \Delta \) (zero-order hold gives \( \bar A = e^{\Delta A} \), \( \bar B = (\Delta A)^{-1}(e^{\Delta A} - I)\,\Delta B \)), and run

$$
h_t = \bar A\, h_{t-1} + \bar B\, x_t, \qquad y_t = C\, h_t + D\, x_t
$$

This is the Kalman predict equation without noise and without a covariance. S4 (Gu, Goel and Ré, 2021) learned fixed \( A, B, C \) with a special initialization (HiPPO) so the state compresses long histories. Mamba (Gu and Dao, 2023) made \( B, C \) and the step \( \Delta \) functions of the current input, so the layer can choose what to remember or forget, much as a Kalman gain decides how much to trust each new measurement. Mamba-2 (Dao and Gu, 2024) restricted \( A \) to a scalar times identity, which exposes a duality with linear attention and lets training run as matrix multiplies.

```diagram
{"type":"compare","title":"Same recurrence, different job","cols":[
 {"title":"Kalman filter","points":["State is a belief: mean + covariance","Parameters A, C, Q, R come from physics or EM","Gain computed from uncertainties","Exact Bayesian posterior for linear-Gaussian models"],"verdict":"Inference"},
 {"title":"S4 / Mamba layer","points":["State is a deterministic feature vector","Parameters learned by backprop","Mamba: input-dependent B, C, step size (selection)","Stacked with MLPs; trained as a sequence model"],"verdict":"Representation","hl":true}]}
```

> [!PITFALL] "Mamba is a Kalman filter" is wrong
> Both are linear recurrences, and both can be computed with a parallel associative scan, but a Mamba layer carries no covariance, has no noise model and computes no posterior. The honest statement: SSM layers borrow the control-theory state-space form, and their input-dependent gating plays a role loosely similar to an adaptive gain.

> [!DEEP] Derivation, smoothing, nonlinear filters and engineering practice
> **Gain from Gaussian conditioning.** Before seeing \( x_t \), the pair \( (z_t, x_t) \) is jointly Gaussian with \( \operatorname{Cov}(z_t, x_t) = P^- C^\top \) and \( \operatorname{Var}(x_t) = C P^- C^\top + R = S \). The Gaussian conditioning formula \( \mathbb{E}[z \mid x] = \mu_z + \Sigma_{zx}\Sigma_{xx}^{-1}(x - \mu_x) \) gives the update directly, with \( K = \Sigma_{zx}\Sigma_{xx}^{-1} \). Without the Gaussian assumption the same filter is still the best **linear** estimator in mean-squared error (Kalman 1960).
>
> **Smoothing.** The Rauch-Tung-Striebel smoother (1965) runs a backward pass over the stored filtered beliefs to compute \( p(z_t \mid x_{1:T}) \), the continuous analogue of forward-backward. Learning \( A, C, Q, R \) uses EM with the RTS smoother as the E-step (Shumway and Stoffer 1982) or direct gradient ascent on the innovations log-likelihood \( \sum_t \log \mathcal{N}(r_t; 0, S_t) \).
>
> **Numerics.** \( P = (I - KC)P^- \) can lose symmetry and positive definiteness in float32. The Joseph form \( P = (I-KC)P^-(I-KC)^\top + KRK^\top \) or square-root filters (propagating a Cholesky factor) are standard in flight software. Tune \( Q \) and \( R \) by checking that innovations are white and that the normalised innovation squared \( r^\top S^{-1} r \) averages to \( m \).
>
> **Nonlinear systems.** The extended Kalman filter linearizes \( f \) and \( h \) with Jacobians at the current mean (used in Apollo-era navigation and countless robots). The unscented filter (Julier and Uhlmann 1997) pushes \( 2d+1 \) sigma points through the nonlinearity and refits a Gaussian, usually more accurate with no Jacobians. Particle filters (Gordon, Salmond and Smith 1993) represent the belief by weighted samples and resample: they handle multimodal beliefs but need particles exponential in effective dimension.
>
> **Parallel time.** Filtering looks inherently sequential, but the predict-update map composes associatively, so Kalman filtering and RTS smoothing can run in \( O(\log T) \) parallel depth (Särkkä and García-Fernández 2021). Mamba's selective scan uses the same associative-scan idea for its (simpler, deterministic) recurrence.
>
> **Learned filters.** Deep Kalman filters (Krishnan, Shalit and Sontag 2015) and Kalman VAEs put neural networks in the emission or transition and train with an ELBO, merging this lesson with variational inference.

> [!REMEMBER]
> - Linear dynamics + Gaussian noise makes the posterior exactly Gaussian: track only \( \mu \) and \( P \).
> - Predict inflates uncertainty by \( Q \); update shrinks it, moving the mean by gain x innovation.
> - S4/Mamba share the linear recurrence but are deterministic learned layers, not Bayesian filters.

### Check yourself
- Write the predict step for mean and covariance. :: \( \mu^- = A\mu \), \( P^- = APA^\top + Q \).
- What is the Kalman gain and what happens as \( R \to 0 \)? :: \( K = P^-C^\top(CP^-C^\top+R)^{-1} \); with a perfect sensor the update trusts the measurement completely.
- In 1-D with \( P^- = 5, R = 4 \), prior mean 0 and measurement 2, what is the posterior? :: \( K = 5/9 \), mean 1.11, variance 2.22.
- How does a Mamba layer differ from a Kalman filter? :: It runs a learned deterministic linear recurrence with input-dependent parameters; no covariance, noise model or posterior.
- What do you use when dynamics are nonlinear? :: EKF (linearize), UKF (sigma points) or particle filters (weighted samples).

### Flashcards
- Linear-Gaussian SSM :: \( z_t = Az_{t-1}+w_t \), \( x_t = Cz_t + v_t \), with Gaussian noises \( Q \) and \( R \).
- Kalman update :: \( \mu = \mu^- + K(x - C\mu^-) \), \( P = (I-KC)P^- \).
- Kalman gain intuition :: Weight on the measurement: prior uncertainty divided by total uncertainty (1-D: \( P^-/(P^-+R) \)).
- Steady-state Kalman filter :: For time-invariant models the gain converges; the filter becomes a fixed exponential smoother.
- RTS smoother :: Backward pass giving \( p(z_t \mid x_{1:T}) \); continuous analogue of forward-backward.
- EKF vs UKF vs particle filter :: Jacobian linearization vs sigma points vs weighted samples with resampling.
- Mamba's selection mechanism :: \( B \), \( C \) and step size \( \Delta \) depend on the input, so the recurrence chooses what to keep.

# Bayesian deep learning and uncertainty: MC dropout, ensembles, calibration
<!-- mins: 18 | tags: uncertainty, epistemic, aleatoric, MC dropout, deep ensembles, Laplace, calibration, temperature scaling, conformal -->

> [!TLDR]
> A network's softmax score is not a trustworthy probability: modern nets are overconfident and say nothing about inputs unlike their training data. Bayesian deep learning averages predictions over plausible weights to capture **epistemic** uncertainty (what the model does not know), on top of **aleatoric** noise (what cannot be known). In practice: deep ensembles are the strong baseline, MC dropout and Laplace are cheap approximations, temperature scaling fixes calibration, and conformal prediction gives guaranteed coverage.

> [!DEF] Bayesian neural network (BNN)
> A neural network whose weights are treated as random variables with a prior, so training yields a posterior over weights and predictions are averaged over many plausible weight settings instead of coming from one.

> [!DEF] Calibration
> The property that a model's stated confidence matches how often it is right: among all predictions made with 80% confidence, about 80% should be correct.

> [!DEF] Deep ensemble
> A set of neural networks with the same architecture trained independently from different random initializations (and data orderings), whose predictions are averaged; their disagreement measures epistemic uncertainty.

> [!DEF] Monte Carlo dropout (MC dropout)
> A cheap uncertainty method that keeps dropout (randomly zeroing units) switched on at test time and averages many stochastic forward passes, treating the spread of their outputs as uncertainty.

## The problem

A skin-lesion classifier says "benign, 0.98" on a photo taken with a new camera. Should a doctor trust it? Guo et al. (2017) showed that deep nets like ResNets are systematically overconfident: among predictions made with 0.95 confidence, far fewer than 95% are correct. Worse, a single network trained by SGD reports high confidence even far from its training data, because nothing in maximum likelihood penalizes it for that.

Decisions need both a good guess and a calibrated sense of when the guess is unreliable: deferral to humans, active learning, safe RL exploration, out-of-distribution detection.

## The intuition

Many different weight settings fit the training data almost equally well. On inputs near the training data they agree; far away they disagree wildly. The disagreement is the epistemic uncertainty. A single trained net is one arbitrary member of that crowd, so it cannot see the disagreement.

```diagram
{"type":"plot","title":"Plausible functions agree on data, diverge away from it","x":[-3,3],"y":[-3,3],"xlabel":"input x","series":[
 {"label":"model 1","fn":"sin(2*x)"},
 {"label":"model 2","fn":"sin(2*x)+0.5*max(0,abs(x)-1)^2"},
 {"label":"model 3","fn":"sin(2*x)-0.4*max(0,x-1)^2+0.6*max(0,-x-1)^2","style":"dashed"}],
 "marks":[{"x":-1,"label":"data"},{"x":1,"label":"data"}],
 "caption":"Inside [-1, 1] every model fits the data; outside, the spread between them is the epistemic uncertainty a single net hides."}
```

> [!ANALOGY]
> Ask one expert and you get one confident answer. Ask a panel: when they agree you can relax; when they disagree you have learned that the question is outside their shared experience. Aleatoric uncertainty is when every expert agrees the answer is a coin flip.

## How it works

**The Bayesian predictive.** With weights \( w \), data \( \mathcal{D} \) and test input \( x \):

$$
p(y \mid x, \mathcal{D}) = \int p(y \mid x, w)\, p(w \mid \mathcal{D})\, dw \;\approx\; \frac{1}{M} \sum_{m=1}^{M} p(y \mid x, w_m), \quad w_m \sim q(w)
$$

\( p(w \mid \mathcal{D}) \) is the weight posterior (intractable for millions of weights) and \( q(w) \) is whatever approximation we can sample from. Every method below is a choice of \( q \).

**Splitting the uncertainty.** The entropy of the averaged prediction decomposes exactly:

$$
\underbrace{\mathbb{H}\big[\bar p(y \mid x)\big]}_{\text{total}} = \underbrace{\mathbb{E}_{q(w)}\, \mathbb{H}\big[p(y \mid x, w)\big]}_{\text{aleatoric}} + \underbrace{\mathbb{I}\big[y; w \mid x, \mathcal{D}\big]}_{\text{epistemic}}
$$

\( \mathbb{H} \) is entropy and \( \bar p \) the averaged predictive. Aleatoric is the average uncertainty each member admits; epistemic is the mutual information between the label and the weights, i.e. how much members disagree. Epistemic shrinks with more data; aleatoric does not.

> [!DEF] Laplace approximation
> A way to approximate a posterior by a Gaussian centred at its peak (the MAP estimate), with covariance equal to the inverse of the curvature (Hessian) of the negative log posterior there.

**The methods.**

- **Deep ensembles** (Lakshminarayanan, Pritzel and Blundell 2017): train \( M \approx 5 \) nets from different random inits. Each lands in a different basin, giving genuinely different functions.
- **MC dropout** (Gal and Ghahramani 2016): keep dropout on at test time and average \( T \) stochastic forward passes. Interpreted as variational inference with a Bernoulli \( q(w) \).
- **Laplace approximation** (MacKay 1992; "Laplace Redux", Daxberger et al. 2021): fit a Gaussian at the trained weights, \( q(w) = \mathcal{N}(w_{\text{MAP}}, H^{-1}) \), where \( H \) is the Hessian of the negative log posterior (usually a Kronecker-factored or last-layer approximation). Post hoc: no retraining.
- **Variational BNNs** (Bayes by Backprop, Blundell et al. 2015) and **SWAG** (Maddox et al. 2019, a Gaussian fitted to the SGD trajectory).

> [!DEF] Expected calibration error (ECE)
> A summary number for miscalibration: group predictions into bins by confidence, take the gap between average confidence and accuracy in each bin, and average those gaps weighted by bin size.

**Calibration.** A model is calibrated if, among predictions with confidence \( c \), a fraction \( c \) are correct. Bin predictions by confidence and measure the gap:

$$
\text{ECE} = \sum_{b=1}^{B} \frac{n_b}{n}\, \big|\text{acc}(b) - \text{conf}(b)\big|
$$

> [!DEF] Temperature scaling
> A post-training calibration fix for classifiers: divide all output logits by one scalar \( T \) fitted on validation data, which softens (\( T > 1 \)) or sharpens (\( T < 1 \)) the probabilities without changing which class is predicted.

\( n_b \) is the number of predictions in bin \( b \), \( \text{acc}(b) \) their accuracy and \( \text{conf}(b) \) their mean confidence. **Temperature scaling** (Guo et al. 2017) fixes most of it: divide logits by a single scalar \( T > 0 \), \( \operatorname{softmax}(z/T) \), and fit \( T \) by minimizing NLL on a validation set. Accuracy is unchanged because the argmax is unchanged.

```diagram
{"type":"compare","title":"Practical uncertainty methods","cols":[
 {"title":"Deep ensemble","points":["M full trainings","Best under dataset shift","Captures multiple modes"],"verdict":"Gold standard","hl":true},
 {"title":"MC dropout","points":["One training, T passes","Needs dropout in the net","Often underestimates spread"],"verdict":"Cheap"},
 {"title":"Laplace","points":["Post hoc on a trained net","Gaussian around one mode","Last-layer version is fast"],"verdict":"Retrofit"}]}
```

## Worked example

**Decomposition.** Three ensemble members give \( p(y=1 \mid x) = 0.9, 0.5, 0.1 \). The average is 0.5, so total entropy is \( \mathbb{H}(0.5) = \ln 2 = 0.693 \) nats. Member entropies: \( \mathbb{H}(0.9) = \mathbb{H}(0.1) = 0.325 \) and \( \mathbb{H}(0.5) = 0.693 \), mean 0.448. Aleatoric = 0.448, epistemic = 0.693 - 0.448 = 0.245 nats.

If instead all three said 0.5, total would still be 0.693, but aleatoric would be 0.693 and epistemic 0. Same predictive, opposite meaning: the first case says "collect more data here", the second says "this label is genuinely noisy".

**ECE.** 100 predictions in three bins: 50 at mean confidence 0.95 with accuracy 0.80; 30 at 0.75 with accuracy 0.70; 20 at 0.55 with accuracy 0.55. ECE = 0.5 x 0.15 + 0.3 x 0.05 + 0.2 x 0 = 0.09. The model is overconfident at the top end, the usual pattern.

```diagram
{"type":"plot","title":"Reliability diagram for the example","x":[0.5,1],"y":[0.5,1],"xlabel":"confidence","ylabel":"accuracy","series":[
 {"label":"perfect calibration","fn":"x","style":"dashed"},
 {"label":"model","points":[[0.55,0.55],[0.75,0.7],[0.95,0.8]],"kind":"line"}],
 "marks":[{"at":[0.95,0.8],"label":"gap 0.15"}],
 "caption":"Points below the diagonal mean overconfidence; temperature scaling with T > 1 pulls them towards it."}
```

> [!TRY]
> An ensemble of bootstrap fits shows epistemic uncertainty exploding outside the training range.
>
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> x = rng.uniform(-1, 1, 40); y = np.sin(3 * x) + rng.normal(0, 0.1, 40)  # data only in [-1, 1]
> members = []
> for m in range(10):                          # 10 members, each on a bootstrap resample
>     idx = rng.integers(0, 40, 40)
>     members.append(np.polyfit(x[idx], y[idx], deg=5))
> for x0 in [0.0, 0.9, 1.5, 2.5]:
>     preds = np.array([np.polyval(c, x0) for c in members])
>     print(f"x={x0:4.1f}  mean={preds.mean():7.2f}  ensemble std={preds.std():7.2f}")
> # Inside the data the members agree (std ~ noise level); outside they disagree by orders of magnitude.
> ```

> [!TRY]
> Temperature scaling on simulated overconfident logits: ECE drops, accuracy does not change.
>
> ```python
> import numpy as np
> rng = np.random.default_rng(1)
> n, k = 5000, 10
> true_logits = rng.normal(0, 1.5, (n, k))                       # (n, k) the "real" uncertainty
> p_true = np.exp(true_logits); p_true /= p_true.sum(1, keepdims=True)
> y = np.array([rng.choice(k, p=p) for p in p_true])             # labels drawn from it
> logits = 2.5 * true_logits                                     # an overconfident model
>
> def softmax(z): e = np.exp(z - z.max(1, keepdims=True)); return e / e.sum(1, keepdims=True)
> def nll(z): return -np.log(softmax(z)[np.arange(n), y]).mean()
> def ece(p, bins=15):
>     conf, pred = p.max(1), p.argmax(1); acc = pred == y; out = 0.0
>     for lo in np.linspace(0, 1, bins, endpoint=False):
>         m = (conf > lo) & (conf <= lo + 1 / bins)
>         if m.any(): out += m.mean() * abs(acc[m].mean() - conf[m].mean())
>     return out
>
> val, test = slice(0, 2500), slice(2500, n)   # fit T on validation only
> Ts = np.linspace(0.5, 5, 91)
> T = Ts[np.argmin([-np.log(softmax(logits[val] / t)[np.arange(2500), y[val]]).mean() for t in Ts])]
> for name, z in [("before", logits), (f"after T={T:.2f}", logits / T)]:
>     p = softmax(z)
>     print(f"{name:14s} NLL={nll(z):.3f}  ECE={ece(p):.3f}  acc={(p.argmax(1) == y).mean():.3f}")
> ```

> [!PITFALL] Three common mistakes
> 1. Treating max-softmax probability as epistemic uncertainty. A single net can be confidently wrong on far out-of-distribution inputs; ReLU nets provably become arbitrarily confident far from the data (Hein et al. 2019).
> 2. Reporting only ECE. It depends on binning, can be gamed (always predict the base rate), and is not a proper scoring rule. Report NLL or Brier score alongside it.
> 3. Calibrating on the test set, or assuming calibration survives distribution shift. Ovadia et al. (2019) found every method degrades under shift; ensembles degrade least.

> [!DEEP] What experts argue about
> **Why ensembles win.** Fort, Hu and Lakshminarayanan (2019) showed that independently initialized nets land in different modes whose functions disagree substantially, while samples around one mode (dropout, Laplace, SWAG) explore a much narrower function set. So ensembles approximate a multimodal posterior better than any single-mode method, even though they are not "Bayesian" by construction. MultiSWAG (Wilson and Izmailov 2020) combines both: an ensemble of local Gaussians.
>
> **MC dropout critique.** The implied approximate posterior has a fixed dropout rate, so its spread does not shrink properly as data grows (Osband 2016 called this conflating risk and uncertainty). It is still useful as a cheap signal, but tune the rate and do not read its variances literally.
>
> **The cold posterior effect.** Wenzel et al. (2020) found that Bayesian neural nets predict better when the posterior is sharpened, \( p(w \mid \mathcal{D})^{1/T} \) with \( T < 1 \), which suggests misspecified priors (an isotropic Gaussian on weights is not a sensible prior over functions) or that data augmentation breaks the likelihood. Full-batch HMC on ResNets (Izmailov et al. 2021) gives strong accuracy and calibration in-distribution but is extremely costly and can be brittle under shift.
>
> **Distance-aware single models.** SNGP (Liu et al. 2020) adds spectral normalization and a GP output layer so uncertainty grows with distance from the training data, approaching ensemble quality in one forward pass. Evidential deep learning predicts Dirichlet parameters directly but has been criticized for not producing genuine epistemic uncertainty.
>
> **Conformal prediction.** A distribution-free wrapper: on a held-out calibration set compute nonconformity scores (e.g. \( 1 - p_\theta(y_i \mid x_i) \)), take the \( \lceil (n+1)(1-\alpha) \rceil / n \) quantile \( \hat q \), and output every label with score \( \le \hat q \). If calibration and test data are exchangeable, the set contains the true label with probability at least \( 1 - \alpha \), for any model (Vovk et al. 2005; Angelopoulos and Bates 2021). The guarantee is marginal, not per-input.
>
> **LLMs.** Pretrained LLMs are fairly well calibrated on multiple-choice token probabilities, and RLHF-style post-training tends to hurt that (OpenAI GPT-4 technical report, 2023; Kadavath et al. 2022 "Language models (mostly) know what they know"). For free-form answers, token probabilities measure phrasing rather than meaning; semantic entropy (Kuhn, Gal and Farquhar 2023; Farquhar et al., Nature 2024) samples several answers, clusters them by meaning, and uses entropy over clusters to flag likely confabulations. This is the ensemble idea applied to samples instead of weights.

> [!REMEMBER]
> - Predictive = average over plausible weights; disagreement between them is epistemic uncertainty, the average member entropy is aleatoric.
> - Deep ensembles are the strong baseline; MC dropout and Laplace are cheap approximations around one mode.
> - Calibrate with temperature scaling on validation data; report NLL/Brier with ECE; use conformal prediction when you need a guarantee.

### Check yourself
- Distinguish aleatoric and epistemic uncertainty. :: Aleatoric is irreducible noise in the labels; epistemic is uncertainty about the model, which shrinks with more data.
- How do you compute epistemic uncertainty from an ensemble? :: Entropy of the mean prediction minus the mean of member entropies (the mutual information between label and weights).
- Why does temperature scaling not change accuracy? :: Dividing all logits by the same positive \( T \) preserves their order, so the argmax is unchanged.
- Why do deep ensembles usually beat MC dropout? :: Independent inits reach different modes with different functions; dropout samples only around one mode.
- What does split conformal prediction guarantee? :: Prediction sets containing the true label with probability at least \( 1-\alpha \), marginally, assuming exchangeability.

### Flashcards
- Bayesian predictive :: \( p(y\mid x,\mathcal{D}) = \int p(y\mid x,w)p(w\mid\mathcal{D})dw \approx \frac1M\sum_m p(y\mid x,w_m) \).
- Uncertainty decomposition :: Total entropy = expected member entropy (aleatoric) + mutual information \( \mathbb{I}[y;w] \) (epistemic).
- MC dropout :: Keep dropout on at test time and average many stochastic passes (Gal and Ghahramani 2016).
- Deep ensembles :: Train about 5 nets from different seeds and average; strongest practical baseline, best under shift.
- Laplace approximation :: \( \mathcal{N}(w_{\text{MAP}}, H^{-1}) \) around trained weights; post hoc, often last-layer only.
- ECE :: \( \sum_b \frac{n_b}{n}|\text{acc}(b)-\text{conf}(b)| \); binned calibration gap.
- Temperature scaling :: \( \operatorname{softmax}(z/T) \) with one \( T \) fitted by validation NLL; fixes overconfidence, keeps accuracy.
- Semantic entropy :: Entropy over meaning-clusters of sampled LLM answers; flags confabulation.

# Probabilistic programming: PyMC and NumPyro
<!-- mins: 17 | tags: probabilistic programming, PyMC, NumPyro, NUTS, hierarchical models, eight schools, diagnostics, Bayesian workflow -->

> [!TLDR]
> A probabilistic programming language (PPL) lets you write the generative story as ordinary code and get inference for free: NUTS for accurate posteriors, variational inference for speed. Your job shifts from deriving updates to building and criticizing models: priors, parameterization (centered vs non-centered), and diagnostics (R-hat, effective sample size, divergences, posterior predictive checks).

> [!DEF] Probabilistic programming language (PPL)
> A programming language or library in which you write a probabilistic model as ordinary code (draw these hidden values, then observe this data), and a general-purpose engine performs inference on it automatically.
> *Example:* PyMC, NumPyro, Pyro and Stan.

> [!DEF] Hierarchical model
> A Bayesian model with several levels in which group-specific parameters are themselves drawn from a shared population distribution whose parameters are also learned, so groups inform one another.
> *Example:* each school's true coaching effect drawn from a common distribution across schools.

> [!DEF] Partial pooling (shrinkage)
> The effect of a hierarchical model in which each group's estimate is a compromise between its own data and the population average, with noisier or smaller groups pulled more strongly toward the average.

> [!DEF] Non-centered parameterization
> A rewrite of a hierarchical model that samples standardized effects \( \eta_j \sim \mathcal{N}(0,1) \) and computes \( \theta_j = \mu + \tau\eta_j \), instead of sampling \( \theta_j \sim \mathcal{N}(\mu, \tau^2) \) directly. It defines the same model but gives samplers a much easier shape to explore.

## The problem

Every lesson so far derived inference by hand: conjugate updates, EM steps, Kalman equations. Change the model slightly (a Student-t likelihood, one more level of hierarchy, a missing-data mechanism) and the derivation breaks. Scientists, analysts and ML engineers need to iterate on models in minutes, not re-derive math for days.

## The intuition

Separate **what** from **how**. The model is a program that samples latent variables and scores observed data. An inference engine runs that program many times in special modes: recording the random choices, swapping them for proposals, or computing gradients of the log joint through them.

```diagram
{"type":"flow","title":"What a PPL does with your model","nodes":[
 {"id":"m","label":"Model program","sub":"sample(...) and obs=...","col":0,"row":0},
 {"id":"lj","label":"log p(x, z)","sub":"traced + autodiff","col":1,"row":0,"hl":true},
 {"id":"n","label":"NUTS / HMC","sub":"accurate, slower","col":2,"row":0},
 {"id":"v","label":"SVI / ADVI","sub":"fast, approximate","col":2,"row":1},
 {"id":"s","label":"Posterior samples","col":1,"row":1},
 {"id":"d","label":"Diagnostics + PPC","sub":"R-hat, ESS, divergences","col":0,"row":1}],
 "edges":[{"from":"m","to":"lj","label":"interpret"},{"from":"lj","to":"n","label":"gradients"},{"from":"lj","to":"v"},
 {"from":"n","to":"s"},{"from":"v","to":"s","style":"dashed"},{"from":"s","to":"d"},{"from":"d","to":"m","label":"revise","style":"dashed"}],
 "caption":"You write the model once; the engine turns it into a differentiable log density and runs inference on it."}
```

> [!ANALOGY]
> SQL lets you declare what rows you want and leaves the query plan to the database. A PPL lets you declare the generative story and leaves the inference plan to the engine. Like SQL, you still need to know enough about the engine to avoid slow or wrong plans.

## How it works

**The running example: eight schools** (Rubin 1981). Eight schools ran the same coaching program; each reports an estimated effect \( y_j \) with known standard error \( \sigma_j \):

| School | A | B | C | D | E | F | G | H |
|---|---|---|---|---|---|---|---|---|
| \( y_j \) | 28 | 8 | -3 | 7 | -1 | 1 | 18 | 12 |
| \( \sigma_j \) | 15 | 10 | 16 | 11 | 9 | 11 | 10 | 18 |

**The hierarchical model.** Each school has a true effect \( \theta_j \); the true effects share a population distribution:

$$
y_j \sim \mathcal{N}(\theta_j, \sigma_j^2), \qquad \theta_j \sim \mathcal{N}(\mu, \tau^2), \qquad \mu \sim \mathcal{N}(0, 5^2), \qquad \tau \sim \text{HalfCauchy}(5)
$$

\( \mu \) is the average effect across schools and \( \tau \) the between-school spread. \( \tau = 0 \) means "all schools identical" (complete pooling); \( \tau \to \infty \) means "schools unrelated" (no pooling). The data decide where between the two to land.

**Shrinkage.** Given \( \mu \) and \( \tau \), each school's posterior mean is a precision-weighted compromise:

$$
\mathbb{E}[\theta_j \mid \mu, \tau, y_j] = \frac{y_j/\sigma_j^2 + \mu/\tau^2}{1/\sigma_j^2 + 1/\tau^2}
$$

Noisy schools (large \( \sigma_j \)) are pulled hardest towards \( \mu \). This is partial pooling, and it is why hierarchical models beat both extremes.

> [!DEF] Divergent transition (divergence)
> A warning from Hamiltonian Monte Carlo that a simulated trajectory's energy error blew up, meaning the sampler met curvature too sharp for its step size and failed to explore that region; results may be biased.

**The funnel.** When \( \tau \) is small, all \( \theta_j \) must sit in a narrow band around \( \mu \); when \( \tau \) is large, they spread widely. The posterior over \( (\log\tau, \theta_j) \) is a funnel: a step size that suits the mouth is far too big for the neck. HMC reports **divergences** when its simulated trajectory blows up in the neck, and its samples are then biased.

**Non-centered fix.** Sample a standardized effect and scale it:

$$
\eta_j \sim \mathcal{N}(0, 1), \qquad \theta_j = \mu + \tau\, \eta_j
$$

Same model, but the sampler now explores independent unit Gaussians, and the funnel moves into a deterministic transform.

```diagram
{"type":"plot","title":"Why the centered posterior is a funnel","x":[-3,2.5],"y":[-25,25],"xlabel":"log tau","ylabel":"theta_j - mu","series":[
 {"label":"+2 tau","fn":"2*exp(x)"},{"label":"-2 tau","fn":"-2*exp(x)"}],
 "marks":[{"at":[-2.5,0],"label":"neck: tiny steps needed"},{"at":[1.8,0],"label":"mouth"}],
 "caption":"theta_j lives within about 2 tau of mu, so the plausible width shrinks exponentially as log tau decreases."}
```

> [!DEF] Effect handler
> A program wrapper that intercepts the random-choice statements of a model (such as `sample`) and decides what they do on a given run: record them, fix them to given values, rescore them or rewrite them. PPLs like Pyro and NumPyro build all inference from such handlers.

**The two leading Python PPLs.**

- **PyMC** (v5, PyTensor backend): context-manager model syntax, NUTS by default, ADVI, SMC, and tight ArviZ integration. The natural choice for applied statistics.
- **NumPyro** (JAX backend, from the Pyro team at Uber AI): models are plain Python functions; inference is composable effect handlers (trace, condition, substitute, reparam); JIT-compiled NUTS is very fast and vectorizes chains. Pyro (PyTorch) focuses on SVI with neural guides. Stan remains the reference for careful HMC.

## Worked example

Fitting the model with NumPyro NUTS (4 chains x 2000 draws), checked against an exact grid computation:

1. **Complete pooling** (\( \tau = 0 \)): precision-weighted mean of all eight, \( 7.7 \pm 4.1 \).
2. **No pooling** (\( \tau = \infty \)): school A's effect is its raw \( 28 \pm 15 \).
3. **Partial pooling** (posterior means): \( \mu \approx 4.4 \), \( \tau \approx 3.6 \), \( \theta_A \approx 6.3 \). School A's eye-catching 28 is mostly noise; its estimate is shrunk almost all the way to the group. (The \( \mathcal{N}(0, 5^2) \) prior on \( \mu \) pulls the group mean below 7.7; with a flat prior on \( \mu \) you get \( \theta_A \approx 9.3 \).)
4. **Diagnostics.** Centered parameterization: 243 divergent transitions out of 8000 draws, a red flag even though the means look plausible. Non-centered: 0 divergences, R-hat 1.00, effective sample sizes above 7000 for every parameter.

> [!KEY]
> Divergences mean "the sampler could not explore part of the posterior", not "add more samples". The fix is almost always reparameterization (non-centering), stronger priors, or a higher target acceptance rate.

## In code

NumPyro (tested with numpyro 0.22 / JAX 0.12; `pip install numpyro`):

```python
import numpy as np, jax, numpyro, numpyro.distributions as dist
from numpyro.infer import MCMC, NUTS
from numpyro.infer.reparam import LocScaleReparam

y = np.array([28., 8., -3., 7., -1., 1., 18., 12.])
sigma = np.array([15., 10., 16., 11., 9., 11., 10., 18.])

def model(sigma, y=None):
    mu = numpyro.sample("mu", dist.Normal(0, 5))
    tau = numpyro.sample("tau", dist.HalfCauchy(5))
    with numpyro.plate("school", len(sigma)):          # 8 conditionally independent schools
        theta = numpyro.sample("theta", dist.Normal(mu, tau))
        numpyro.sample("obs", dist.Normal(theta, sigma), obs=y)   # obs= marks data

# Non-centering without rewriting the model: an effect handler rewrites the site.
nc_model = numpyro.handlers.reparam(model, config={"theta": LocScaleReparam(centered=0)})
mcmc = MCMC(NUTS(nc_model, target_accept_prob=0.9), num_warmup=1000, num_samples=2000, num_chains=4)
mcmc.run(jax.random.PRNGKey(0), sigma, y=y)
mcmc.print_summary()                                   # mean, sd, n_eff, r_hat per parameter
```

PyMC equivalent, written non-centered by hand (`pip install pymc`):

```python
import numpy as np, pymc as pm, arviz as az

y = np.array([28., 8., -3., 7., -1., 1., 18., 12.])
sigma = np.array([15., 10., 16., 11., 9., 11., 10., 18.])

with pm.Model() as eight_schools:
    mu = pm.Normal("mu", mu=0, sigma=5)
    tau = pm.HalfCauchy("tau", beta=5)
    eta = pm.Normal("eta", mu=0, sigma=1, shape=8)
    theta = pm.Deterministic("theta", mu + tau * eta)  # theta_j = mu + tau * eta_j
    pm.Normal("obs", mu=theta, sigma=sigma, observed=y)
    idata = pm.sample(2000, tune=1000, chains=4, target_accept=0.9)
    idata.extend(pm.sample_posterior_predictive(idata))  # for posterior predictive checks

print(az.summary(idata, var_names=["mu", "tau", "theta"]))
```

> [!TRY]
> What a PPL does under the hood, in 25 lines: an effect handler intercepts `sample` calls. Latent sites draw from the prior; observed sites add their log-likelihood to a weight. That is likelihood-weighted importance sampling, compared here with the exact Beta posterior.
>
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
>
> class Handler:                               # decides what sample() means on this run
>     def __init__(self): self.trace, self.log_w = {}, 0.0
>     def sample(self, name, dist, obs=None):
>         if obs is None:                      # latent: draw a value and record it
>             v = dist["draw"](); self.trace[name] = v; return v
>         self.log_w += dist["logp"](obs)      # observed: score the data
>         return obs
>
> def Beta(a, b): return {"draw": lambda: rng.beta(a, b)}
> def Bernoulli(p): return {"logp": lambda x: np.log(p if x else 1 - p)}
>
> def model(h, data):                          # the generative story, as plain code
>     p = h.sample("p", Beta(2, 2))
>     for i, x in enumerate(data):
>         h.sample(f"x{i}", Bernoulli(p), obs=x)
>
> data = [1, 1, 1, 0, 1, 1, 0, 1]              # 6 heads, 2 tails
> N = 20000; ps, lw = np.empty(N), np.empty(N)
> for n in range(N):
>     h = Handler(); model(h, data); ps[n], lw[n] = h.trace["p"], h.log_w
> w = np.exp(lw - lw.max()); w /= w.sum()      # self-normalised importance weights
> print("PPL posterior mean of p :", round((w * ps).sum(), 4))
> print("exact Beta(8, 4) mean   :", round(8 / 12, 4))
> print("effective sample size   :", round(1 / (w ** 2).sum()), "of", N)
> ```

> [!TRY]
> Verify the NumPyro numbers without a PPL: the eight-schools posterior over \( (\mu, \tau) \) is 2-D, so a brute-force grid is exact enough.
>
> ```python
> import numpy as np
> y = np.array([28., 8., -3., 7., -1., 1., 18., 12.])
> s = np.array([15., 10., 16., 11., 9., 11., 10., 18.])
> mu = np.linspace(-20, 30, 501)[:, None]      # (501, 1)
> tau = np.linspace(0.01, 40, 800)[None, :]    # (1, 800)
> v = s[:, None, None] ** 2 + tau ** 2         # (8, 1, 800): theta_j integrated out
> loglik = (-0.5 * np.log(v) - 0.5 * (y[:, None, None] - mu) ** 2 / v).sum(0)  # (501, 800)
> logprior = -0.5 * (mu / 5) ** 2 - np.log1p((tau / 5) ** 2)   # N(0,5^2) and HalfCauchy(5)
> post = np.exp(loglik + logprior - (loglik + logprior).max()); post /= post.sum()
> shrunk_A = (y[0] / s[0] ** 2 + mu / tau ** 2) / (1 / s[0] ** 2 + 1 / tau ** 2)  # E[theta_A | mu, tau]
> print("E[mu]      =", round((post * mu).sum(), 2))
> print("E[tau]     =", round((post * tau).sum(), 2))
> print("E[theta_A] =", round((post * shrunk_A).sum(), 2), " (raw estimate was 28)")
> ```

> [!DEF] Posterior predictive check (PPC)
> A model check that simulates new datasets from the fitted model, using parameters drawn from the posterior, and compares them with the real data; systematic differences reveal what the model gets wrong.

> [!PITFALL] Trusting a run that "finished"
> NUTS almost always returns numbers. Before reading them, check: R-hat below 1.01 for every parameter (Vehtari et al. 2021), bulk and tail ESS in the hundreds at least, zero (or a handful of explained) divergences, and a posterior predictive check showing simulated data that look like the real data. Also run a prior predictive check: priors like \( \mathcal{N}(0, 100^2) \) on a logistic-regression coefficient imply absurd data.

> [!DEEP] Engines, workflow and amortization
> **How NUTS works in one paragraph.** HMC simulates a particle sliding on the surface \( -\log p(z \mid x) \) with random momentum, using leapfrog steps, then accepts with Metropolis. NUTS (Hoffman and Gelman 2014) chooses the trajectory length automatically by doubling it until the path starts to turn back on itself, and warmup adapts the step size (dual averaging to a target acceptance, default 0.8) and a diagonal mass matrix (the inverse posterior variances). A divergence is a leapfrog step whose energy error explodes, which happens where curvature changes faster than the step size can handle.
>
> **What the engine needs.** Gradient-based samplers need a differentiable log density over unconstrained reals. PPLs automatically transform constrained parameters (log for positive scales, logit for probabilities, stick-breaking for simplices) and add the log-Jacobian. Discrete latents cannot be handled by HMC: PyMC uses compound steps (Gibbs/Metropolis for the discrete part), while NumPyro and Stan prefer to marginalize them out by enumeration (sum over cluster labels in a mixture), which is also statistically more efficient (Rao-Blackwellization).
>
> **Effect handlers.** NumPyro and Pyro implement inference as a stack of handlers around the model: `seed` supplies randomness, `trace` records sites, `condition` fixes values, `substitute` injects parameters, `reparam` rewrites sites, `block` hides them. SVI, NUTS, predictive sampling and enumeration are all built from these pieces, which is why the TRY above captures the real architecture.
>
> **Variational options.** `AutoNormal` / ADVI (Kucukelbir et al. 2017) fit a mean-field Gaussian in unconstrained space; `AutoMultivariateNormal` adds correlations; normalizing-flow guides go further. VI underestimates posterior variance (see the VI lesson) but scales to millions of data points with minibatching. Pathfinder (Zhang et al. 2022) is a quasi-Newton variational method often used to initialize NUTS.
>
> **The Bayesian workflow** (Gelman et al. 2020): prior predictive checks, fit, computational diagnostics, posterior predictive checks, model comparison with PSIS-LOO (Vehtari, Gelman and Gabry 2017, which also flags influential points via Pareto \( \hat k > 0.7 \)), then expand the model. Simulation-based calibration (Talts et al. 2018) tests that the whole inference pipeline recovers known parameters.
>
> **Where this meets deep learning.** Amortized inference (VAEs) is a PPL pattern with a neural guide; Pyro was built for exactly that. Simulation-based inference (neural posterior estimation) trains a network to map simulated data to posteriors when the likelihood is only available as a simulator, as in particle physics and cosmology. Industry uses include marketing-mix models (Google's Meridian, PyMC-Marketing) and A/B-test analysis with hierarchical shrinkage across experiments.

> [!REMEMBER]
> - A PPL turns a generative program into a differentiable log density; NUTS or VI then does inference.
> - Hierarchical models partially pool: noisy groups shrink towards the population mean.
> - Divergences signal a geometry problem (often a funnel); non-center, then check R-hat, ESS and posterior predictive checks before believing results.

### Check yourself
- What do latent and observed `sample` sites do differently? :: Latent sites draw or receive values from the inference engine; observed sites (with `obs=`) add their log-likelihood to the joint.
- Why does the centered eight-schools model produce divergences? :: The posterior is a funnel in \( (\log\tau, \theta) \); a step size tuned for the wide part fails in the narrow neck.
- Write the non-centered parameterization. :: \( \eta_j \sim \mathcal{N}(0,1) \), \( \theta_j = \mu + \tau\eta_j \).
- What does partial pooling do to school A's estimate of 28? :: Shrinks it heavily towards the group mean (to about 6 to 9 depending on the prior on \( \mu \)) because its standard error is large.
- Name four diagnostics to check before trusting MCMC output. :: R-hat < 1.01, adequate bulk/tail ESS, no divergences, and posterior (plus prior) predictive checks.

### Flashcards
- Probabilistic programming :: Write the generative model as code; a generic engine (NUTS, VI) performs inference.
- PyMC vs NumPyro :: PyMC: PyTensor backend, context-manager models, ArviZ-centric; NumPyro: JAX, effect handlers, fast JIT NUTS.
- Partial pooling :: \( \mathbb{E}[\theta_j] \) is a precision-weighted mix of \( y_j \) and \( \mu \); noisy groups shrink most.
- Funnel geometry :: Hierarchical scale \( \tau \) controls the width of group effects, creating a neck HMC cannot step through.
- Non-centered parameterization :: \( \theta = \mu + \tau\eta \), \( \eta \sim \mathcal{N}(0,1) \); removes the funnel from the sampled space.
- Divergence (HMC) :: A leapfrog trajectory whose energy error blows up; indicates biased exploration.
- R-hat :: Between-chain vs within-chain variance ratio; want < 1.01.
- NUTS :: HMC that picks trajectory length by doubling until the path U-turns; adapts step size and mass matrix in warmup.

# Causal inference basics: DAGs, confounders, do-calculus, A/B tests vs observational data
<!-- mins: 20 | tags: causal inference, do-calculus, confounding, backdoor, Simpson's paradox, propensity score, IPW, A/B testing -->

> [!TLDR]
> Probabilistic models answer "what do I expect to see if I observe X?"; decisions need "what happens if I **do** X?". The two differ whenever something causes both treatment and outcome (a confounder). Causal DAGs plus Pearl's do-operator say exactly when and how observational data can answer the interventional question (backdoor adjustment, do-calculus); randomized A/B tests answer it by design.

> [!DEF] Causal inference
> The study of how to estimate what would happen if we intervened on a system (changed a treatment, launched a feature), as opposed to what we merely expect to observe alongside it, using data plus explicit assumptions about cause and effect.

> [!DEF] Confounder
> A variable that causes both the treatment and the outcome, creating an association between them that is not due to the treatment's effect.
> *Example:* disease severity influences both which treatment a doctor picks and whether the patient recovers.

> [!DEF] do-operator (intervention)
> Pearl's notation \( \text{do}(T = t) \) for setting a variable to a value by outside action, rather than observing it at that value. In a causal graph it means deleting every arrow into \( T \) and fixing \( T = t \).

> [!DEF] A/B test (randomized controlled trial)
> An experiment that assigns units (users, patients) to treatment or control by chance, so treatment is independent of every other cause of the outcome and a simple difference in average outcomes estimates the causal effect.

## The problem

Patients who received treatment A recovered 78% of the time; patients who received B recovered 83%. Should hospitals switch to B? A recommender's clicks went up after a launch; did the launch cause it? Users who enable a feature churn less; should we force-enable it?

Each question asks about an **intervention**, but the data are **observations** of a system where people chose their treatments for reasons. Any model trained on that data, however accurate, learns \( p(y \mid x) \), which can point the wrong way.

## The intuition

Draw who-causes-what as a DAG. Observing \( T = t \) filters the population to people who happened to get \( t \), dragging along whatever made them get it. **Doing** \( T = t \) reaches into the system and sets it for everyone, cutting every arrow into \( T \). The causal effect is what flows from \( T \) to \( Y \) along forward paths only; backdoor paths (into \( T \)) carry spurious association.

```diagram
{"type":"graph","title":"Seeing vs doing: graph surgery","nodes":[
 {"id":"Z","label":"Stone size","x":1.5,"y":0},{"id":"T","label":"Treatment","x":0,"y":1.5},{"id":"Y","label":"Recovery","x":3,"y":1.5}],
 "edges":[{"from":"Z","to":"T","directed":true},{"from":"Z","to":"Y","directed":true},{"from":"T","to":"Y","directed":true}],
 "steps":[
  {"hlEdges":[["T","Y"]],"note":"Causal path T -> Y: the effect we want."},
  {"hl":["Z"],"hlEdges":[["Z","T"],["Z","Y"]],"note":"Backdoor path T <- Z -> Y: doctors give A to large stones, and large stones recover less. This mixes into p(Y | T)."},
  {"edges":[{"from":"Z","to":"T","directed":true,"dim":true,"style":"dashed"},{"from":"Z","to":"Y","directed":true},{"from":"T","to":"Y","directed":true,"hl":true}],"note":"do(T = t) deletes every arrow into T. Randomization does this physically; the adjustment formula does it mathematically."}]}
```

> [!ANALOGY]
> A barometer reading predicts storms perfectly, but forcing the needle down with your finger does not make the weather fine. Seeing the needle low and setting it low are different events; that difference is the do-operator.

## How it works

**Structural causal model.** Each variable is a function of its parents and independent noise, \( X_i = f_i(\text{pa}_i, U_i) \). The intervention \( \text{do}(T = t) \) replaces \( T \)'s equation with the constant \( t \) and leaves every other mechanism unchanged. The **average treatment effect** is

$$
\text{ATE} = \mathbb{E}[Y \mid \text{do}(T=1)] - \mathbb{E}[Y \mid \text{do}(T=0)]
$$

> [!DEF] Backdoor criterion
> A graphical rule for choosing which variables to adjust for: a set of variables is valid if none of them is caused by the treatment and together they block every non-causal path that enters the treatment through an arrow pointing into it.

**Backdoor criterion.** A set \( Z \) is a valid adjustment set for \( T \to Y \) if (1) no node in \( Z \) is a descendant of \( T \), and (2) \( Z \) blocks every path between \( T \) and \( Y \) that starts with an arrow into \( T \). Then

$$
p(y \mid \text{do}(t)) = \sum_{z} p(y \mid t, z)\, p(z)
$$

Compare with plain conditioning, \( p(y \mid t) = \sum_z p(y \mid t, z)\, p(z \mid t) \). The only difference is \( p(z) \) versus \( p(z \mid t) \): adjustment averages the stratum-specific effects over the **whole** population instead of over the people who happened to choose \( t \).

> [!DEF] Propensity score
> The probability that a unit receives the treatment given its pre-treatment characteristics, \( e(z) = p(T = 1 \mid z) \). Weighting or matching on it balances the treated and untreated groups on those characteristics.

**Inverse propensity weighting (IPW).** With propensity \( e(z) = p(T = 1 \mid z) \), the same quantity is

$$
\mathbb{E}[Y \mid \text{do}(T=1)] = \mathbb{E}\!\left[\frac{T\, Y}{e(Z)}\right], \qquad \mathbb{E}[Y \mid \text{do}(T=0)] = \mathbb{E}\!\left[\frac{(1-T)\, Y}{1-e(Z)}\right]
$$

Each treated unit is up-weighted by how unlikely its treatment was, recreating a pseudo-population where treatment is independent of \( Z \). Requires **positivity**: \( 0 < e(z) < 1 \) for every \( z \).

**Why A/B tests work.** Randomizing \( T \) (a coin, not a person, decides) removes every arrow into \( T \), measured or not. So \( p(y \mid \text{do}(t)) = p(y \mid t) \) and a difference in means is unbiased. Observational methods need the stronger, untestable assumption that **all** confounders are measured (no unmeasured confounding, a.k.a. ignorability).

```diagram
{"type":"compare","title":"Good and bad controls","cols":[
 {"title":"Confounder: T <- Z -> Y","points":["Causes both treatment and outcome","Opens a backdoor path","Adjust for it"],"verdict":"Control","hl":true},
 {"title":"Mediator: T -> M -> Y","points":["Lies on the causal path","Adjusting removes part of the effect","Only for direct-effect questions"],"verdict":"Usually not"},
 {"title":"Collider: T -> C <- Y","points":["Caused by both","Conditioning opens a spurious path","Includes selection on C"],"verdict":"Never"}]}
```

## Worked example: Simpson's paradox in kidney stones

> [!DEF] Simpson's paradox
> A pattern in data where a trend that holds within every subgroup reverses or disappears when the subgroups are combined, usually because a confounder is distributed unevenly across the groups being compared.

Charig et al. (1986), the 700 patients who received open surgery or percutaneous nephrolithotomy:

| | Treatment A (open surgery) | Treatment B (PCNL) |
|---|---|---|
| Small stones | 81/87 = 93.1% | 234/270 = 86.7% |
| Large stones | 192/263 = 73.0% | 55/80 = 68.8% |
| All | 273/350 = 78.0% | **289/350 = 82.6%** |

A wins in **both** strata but loses overall. Stone size is a confounder: large stones are harder to treat and doctors gave them A.

1. Population stone mix: \( p(\text{small}) = 357/700 = 0.51 \), \( p(\text{large}) = 0.49 \).
2. \( p(\text{recover} \mid \text{do}(A)) = 0.931 \cdot 0.51 + 0.730 \cdot 0.49 = 0.833 \).
3. \( p(\text{recover} \mid \text{do}(B)) = 0.867 \cdot 0.51 + 0.688 \cdot 0.49 = 0.779 \).
4. Causal effect of A over B: about +5.4 points, the opposite sign of the naive -4.6.

The adjustment is valid only because stone size is a pre-treatment cause of both and (by assumption) the only one. If the third variable had been a **consequence** of treatment, the aggregated numbers would be the right ones. The data alone cannot tell you which; the DAG can.

```diagram
{"type":"bars","title":"Recovery rate: naive vs adjusted","unit":"%","items":[
 {"label":"A observed","value":78.0},{"label":"B observed","value":82.6},
 {"label":"A, do(A) adjusted","value":83.3,"hl":true},{"label":"B, do(B) adjusted","value":77.9}]}
```

> [!TRY]
> Simulate a confounded world with a known effect (+0.10) and compare estimators.
>
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> n = 200_000
> z = rng.random(n) < 0.5                            # severity (confounder)
> t = rng.random(n) < np.where(z, 0.8, 0.2)          # severe patients get treated more
> y = rng.random(n) < 0.3 + 0.10 * t + 0.4 * (~z)    # true effect of t is +0.10; severity hurts
>
> naive = y[t].mean() - y[~t].mean()
> adj = sum((y[t & (z == v)].mean() - y[~t & (z == v)].mean()) * (z == v).mean() for v in [0, 1])
> e = np.where(z, t[z].mean(), t[~z].mean())         # propensity p(T=1 | z), estimated
> ipw = np.mean(t * y / e) - np.mean((1 - t) * y / (1 - e))
> t_rct = rng.random(n) < 0.5                        # randomized: coin decides treatment
> y_rct = rng.random(n) < 0.3 + 0.10 * t_rct + 0.4 * (~z)
> rct = y_rct[t_rct].mean() - y_rct[~t_rct].mean()
> for name, v in [("naive difference", naive), ("backdoor adjustment", adj), ("IPW", ipw), ("randomized trial", rct)]:
>     print(f"{name:20s} {v:+.3f}")
> # The naive estimate even has the wrong sign; adjustment, IPW and the RCT recover +0.10.
> ```

> [!PITFALL] Controlling for everything
> "Add every available variable as a control" is wrong. Adjusting for a mediator erases part of the effect you want; adjusting for a collider (or selecting your sample on one, such as "users who were still active") manufactures a spurious association (Berkson's paradox from the graphical models lesson). Choose controls from the DAG, not from the spreadsheet.

> [!KEY]
> Correlation is \( p(y \mid t) \); causation is \( p(y \mid \text{do}(t)) \). They coincide when there are no open backdoor paths, which randomization guarantees and observational studies can only argue for.

> [!DEEP] do-calculus, identification and the modern toolbox
> **The three rules** (Pearl 1995). Let \( G_{\overline{X}} \) delete arrows into \( X \) and \( G_{\underline{Z}} \) delete arrows out of \( Z \).
> 1. Insert/delete observations: \( p(y \mid \text{do}(x), z, w) = p(y \mid \text{do}(x), w) \) if \( Y \perp Z \mid X, W \) in \( G_{\overline{X}} \).
> 2. Exchange action and observation: \( p(y \mid \text{do}(x), \text{do}(z), w) = p(y \mid \text{do}(x), z, w) \) if \( Y \perp Z \mid X, W \) in \( G_{\overline{X}\underline{Z}} \).
> 3. Insert/delete actions: \( p(y \mid \text{do}(x), \text{do}(z), w) = p(y \mid \text{do}(x), w) \) if \( Y \perp Z \mid X, W \) in \( G_{\overline{X}\,\overline{Z(W)}} \), where \( Z(W) \) are the \( Z \)-nodes that are not ancestors of any \( W \)-node in \( G_{\overline{X}} \).
>
> An effect is **identifiable** if repeated rule use removes every do. The rules are complete: if they cannot, no method can without extra assumptions (Shpitser and Pearl 2006; Huang and Valtorta 2006).
>
> **Front-door.** If an unmeasured \( U \) confounds \( X \) and \( Y \) but \( X \) affects \( Y \) only through a fully observed mediator \( M \) that \( U \) does not touch: \( p(y \mid \text{do}(x)) = \sum_m p(m \mid x) \sum_{x'} p(y \mid m, x')\, p(x') \). Backdoor adjustment is impossible here, yet the effect is identified.
>
> **Potential outcomes** (Neyman 1923, Rubin 1974) phrase the same ideas as \( Y(1), Y(0) \) per unit, with SUTVA (no interference, one version of treatment), ignorability \( Y(t) \perp T \mid Z \), and positivity. The fundamental problem: you never see both outcomes for one unit. Pearl's SCMs and Rubin's framework are logically equivalent for most purposes; DAGs make assumptions visible, potential outcomes make estimands precise.
>
> **Estimation toolbox.** Outcome regression, IPW and matching each fail when their one model is wrong; doubly robust estimators (AIPW) are consistent if either the propensity or the outcome model is right. Double/debiased ML (Chernozhukov et al. 2018) plugs flexible ML models into an orthogonalized score with cross-fitting to keep valid confidence intervals. For heterogeneous effects (CATE, uplift): S-, T-, X-learners (Künzel et al. 2019) and causal forests (Wager and Athey 2018).
>
> **When confounders are unmeasured.** Instrumental variables (a variable that moves \( T \) but affects \( Y \) only through \( T \)), difference-in-differences (parallel trends), regression discontinuity (treatment assigned by a threshold), and synthetic control. Each trades the unmeasured-confounding assumption for a different, argued one. Sensitivity analysis (E-values) asks how strong an unmeasured confounder would need to be to explain the effect away.
>
> **A/B testing in practice.** CUPED (Deng et al. 2013) subtracts a pre-experiment covariate \( \theta X \) from the metric, cutting variance by the factor \( 1 - \rho^2 \) without bias. Check for sample ratio mismatch (assignment bugs), avoid peeking at fixed-horizon p-values (use sequential tests), and watch for interference in marketplaces and social networks (switchback or cluster randomization).
>
> **The ladder of causation and ML.** Pearl's three rungs: association (\( p(y \mid x) \)), intervention (\( p(y \mid \text{do}(x)) \)), counterfactuals ("would this patient have recovered without treatment?", computed by abduction, action, prediction on an SCM). Standard ML lives on rung one, which is why models latch onto spurious features (the background of a cow photo) and fail under distribution shift. Causal discovery (PC, GES, NOTEARS by Zheng et al. 2018) recovers DAGs only up to Markov equivalence without interventions.

> [!REMEMBER]
> - \( p(y \mid \text{do}(t)) \neq p(y \mid t) \) when a backdoor path is open; do means "cut arrows into T".
> - Backdoor adjustment: \( \sum_z p(y \mid t, z)p(z) \) with a pre-treatment set \( Z \) blocking all backdoor paths; IPW is the weighting equivalent.
> - Randomization closes every backdoor, measured or not; observational studies must assume no unmeasured confounding. Never control for colliders or (usually) mediators.

### Check yourself
- What does the do-operator do to the causal graph? :: Removes every arrow into the intervened variable and fixes its value, leaving other mechanisms unchanged.
- State the backdoor adjustment formula and its conditions. :: \( p(y\mid\text{do}(t))=\sum_z p(y\mid t,z)p(z) \), where \( Z \) has no descendants of \( T \) and blocks all backdoor paths.
- In the kidney stone data, why does B look better overall? :: B was mostly given to easy small stones; stone size confounds the comparison and adjustment shows A is better.
- Why is an A/B test unbiased without measuring confounders? :: Random assignment makes treatment independent of all causes of the outcome, closing every backdoor path.
- Why not control for a collider? :: Conditioning on a common effect opens a non-causal path between treatment and outcome, creating spurious association.

### Flashcards
- do-operator :: \( \text{do}(T=t) \): set \( T \) by intervention, deleting arrows into \( T \).
- Backdoor adjustment :: \( p(y\mid\text{do}(t))=\sum_z p(y\mid t,z)\,p(z) \).
- Confounder vs mediator vs collider :: Common cause (adjust) vs on the causal path (usually not) vs common effect (never).
- IPW estimator :: \( \mathbb{E}[TY/e(Z)] - \mathbb{E}[(1-T)Y/(1-e(Z))] \), with propensity \( e(z)=p(T=1\mid z) \).
- Simpson's paradox :: A trend in every subgroup reverses in the aggregate because of a confounder.
- Positivity :: Every stratum must have both treated and untreated units: \( 0<e(z)<1 \).
- CUPED :: Variance reduction for A/B tests using a pre-period covariate; variance shrinks by \( 1-\rho^2 \).
- Front-door criterion :: Identifies effects through a fully observed mediator even with an unmeasured confounder.

# Probabilistic ML rapid-fire: questions you will get in the room
<!-- mins: 15 | tags: interview, rapid-fire, review, bayesian, inference -->

> [!TLDR]
> A spoken-answer review of the whole track. For each question give the one-line answer first, then one equation or number, then the caveat. If you can do that for every item below, you can hold your own with a Bayesian statistician, a robotics engineer and an ML researcher in the same meeting.

> [!DEF] Stationary distribution
> A probability distribution over a Markov chain's states that the chain's transition rule leaves unchanged: if the current state is drawn from it, the next state is too. MCMC is designed so that this distribution is the target posterior.

## How to use this lesson

Cover the answer, say yours out loud in under 30 seconds, then compare. The strongest answers name the assumption that makes a method work and the failure mode when it does not.

```diagram
{"type":"compare","title":"Which inference tool, when","cols":[
 {"title":"Exact","points":["Conjugate pairs","Gaussian: GP, Kalman","Discrete chains: HMM"],"verdict":"Use when structure allows"},
 {"title":"Optimize","points":["MAP, Laplace","EM for latent variables","VI / amortized VI"],"verdict":"Fast, biased","hl":true},
 {"title":"Sample","points":["Importance sampling","Gibbs, MH","HMC / NUTS"],"verdict":"Slow, asymptotically exact"}]}
```

## Foundations

- **MLE vs MAP vs full Bayes?** MLE maximizes \( p(\mathcal{D} \mid \theta) \); MAP adds a log prior (a regularizer: Gaussian prior = L2, Laplace prior = L1); full Bayes keeps the whole posterior and averages predictions over it. Caveat: MAP is not invariant to reparameterization; the posterior mode moves under nonlinear transforms.
- **Why is the posterior hard?** The evidence \( p(x) = \int p(x \mid z)p(z)\,dz \) is a high-dimensional integral.
- **What is a conjugate prior?** One whose posterior stays in the same family, so updating is adding sufficient statistics to prior pseudo-counts (Beta-Binomial: \( \alpha + \text{heads}, \beta + \text{tails} \)).
- **Why does Bayesian linear regression give wider error bars far from data?** Predictive variance is \( \sigma^2 + \phi(x)^\top S_N \phi(x) \); the second (epistemic) term grows where the features are poorly constrained by data.
- **What makes the exponential family special?** Fixed-size sufficient statistics, conjugate priors, convex log-partition whose gradient gives the mean, and MLE equals moment matching.

## Latent variables and approximate inference

- **What does EM maximize and why does it never decrease the likelihood?** The ELBO; the E-step makes the bound tight by setting \( q(z) = p(z \mid x, \theta) \), the M-step raises the bound, so the likelihood cannot drop.
- **ELBO in one line?** \( \log p(x) = \text{ELBO}(q) + \text{KL}(q \,\|\, p(z \mid x)) \), with \( \text{ELBO} = \mathbb{E}_q[\log p(x,z)] + \mathbb{H}[q] \).
- **Why does standard VI underestimate variance?** It minimizes reverse KL \( \text{KL}(q \| p) \), which is mode-seeking: \( q \) is punished for putting mass where \( p \) has little, so it hugs one mode and shrinks.
- **What is the reparameterization trick?** Write \( z = \mu + \sigma \epsilon \), \( \epsilon \sim \mathcal{N}(0, I) \), so gradients flow through \( \mu, \sigma \); lower variance than the score-function (REINFORCE) estimator.
- **When does importance sampling fail?** When the proposal has lighter tails than the target; weights become dominated by a few samples. Check effective sample size \( (\sum w)^2 / \sum w^2 \).
- **Why does MCMC work?** The chain is built to have the posterior as its stationary distribution (detailed balance), and only needs the unnormalized density, so the evidence cancels.
- **Why HMC over random-walk MH?** Gradients let it make long, distant moves with high acceptance; random-walk cost scales badly with dimension.
- **Gibbs sampling weakness?** Highly correlated variables make it crawl, since it moves one coordinate at a time.

## Functions, structure and time

- **GP in one sentence?** A prior directly over functions where any finite set of values is jointly Gaussian with covariance given by a kernel; the posterior is exact but costs \( O(n^3) \).
- **How do you choose GP hyperparameters?** Maximize the log marginal likelihood, which balances data fit against a complexity penalty \( -\tfrac12 \log|K| \).
- **Collider vs chain?** Observing the middle of a chain or fork blocks the path; observing a collider (or its descendant) opens it (explaining away).
- **HMM complexity and the three problems?** \( O(TK^2) \): evaluation (forward), decoding (Viterbi), learning (Baum-Welch).
- **Kalman gain in one line?** The weight on the innovation, \( K = P^-C^\top(CP^-C^\top + R)^{-1} \): prior uncertainty over total uncertainty.
- **Is Mamba a Kalman filter?** No: it shares the linear recurrence form but is a learned deterministic layer with input-dependent parameters, no covariance and no posterior.

## Practice and causality

- **Epistemic vs aleatoric?** Model uncertainty (shrinks with data, seen as ensemble disagreement) vs data noise (irreducible, seen as each member's own entropy).
- **Best practical uncertainty baseline?** Deep ensembles of about 5 independently initialized nets; most robust under dataset shift.
- **How do you fix an overconfident classifier?** Temperature scaling on a validation set; it does not change accuracy.
- **What do divergences in NUTS mean?** The sampler cannot explore a high-curvature region (often a hierarchical funnel); non-center the model rather than drawing more samples.
- **Correlation vs causation, formally?** \( p(y \mid t) \) vs \( p(y \mid \text{do}(t)) \); equal when no backdoor path is open.
- **Why does an A/B test identify causal effects?** Randomization removes every arrow into treatment, measured or unmeasured.
- **What is Simpson's paradox?** A relationship that holds in every subgroup reverses in the aggregate because a confounder is unevenly distributed across treatments.

> [!INTERVIEW] The questions to ask back
> - "What is latent here, and how is the posterior approximated?"
> - "Is that uncertainty calibrated on held-out data, and under shift?"
> - "Which way is the KL, and does the approximation over- or under-cover?"
> - "Did the sampler converge: R-hat, ESS, divergences?"
> - "Is this effect observational? What is the DAG, and what could confound it?"

> [!REMEMBER]
> - Every method is a choice of model plus a way to approximate \( p(z \mid x) \): exact, optimize, or sample.
> - Name the assumption and the failure mode: reverse KL under-covers, importance weights degenerate, Gibbs crawls on correlations, HMC diverges in funnels.
> - Uncertainty and causality are where probabilistic thinking beats pure prediction.

### Check yourself
- What are the three families of inference and their trade-off? :: Exact (when structure allows), optimization (fast, biased), sampling (slow, asymptotically exact).
- Why does reverse-KL VI under-cover the posterior? :: It penalizes \( q \) for mass where \( p \) is small, so \( q \) becomes mode-seeking and too narrow.
- What do forward-backward and the RTS smoother have in common? :: Both are a forward filtering pass plus a backward pass that adds future evidence to get \( p(z_t \mid x_{1:T}) \).
- How do you separate epistemic from aleatoric uncertainty with an ensemble? :: Epistemic = entropy of the mean prediction minus the mean member entropy; aleatoric = mean member entropy.
- When does \( p(y\mid t) \) equal \( p(y\mid\text{do}(t)) \)? :: When no backdoor path between treatment and outcome is open, e.g. under randomization.

### Flashcards
- MAP as regularization :: Gaussian prior = L2 (ridge); Laplace prior = L1 (lasso).
- ELBO identity :: \( \log p(x) = \text{ELBO}(q) + \text{KL}(q\,\|\,p(z\mid x)) \).
- Forward vs reverse KL :: Forward \( \text{KL}(p\|q) \) is mass-covering; reverse \( \text{KL}(q\|p) \) is mode-seeking.
- Importance sampling ESS :: \( (\sum_i w_i)^2 / \sum_i w_i^2 \); small ESS means a bad proposal.
- GP cost :: \( O(n^3) \) time, \( O(n^2) \) memory for exact inference; sparse/inducing points reduce it.
- HMM vs Kalman :: Same chain structure; discrete states with sums vs continuous Gaussian states with closed-form updates.
- Deep ensembles vs MC dropout :: Ensembles span multiple modes and are more reliable; dropout is cheaper but narrower.
- Randomization :: Closes all backdoor paths, so the difference in means is an unbiased causal effect.
