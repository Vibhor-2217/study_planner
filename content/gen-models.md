# Generative models: the map
<!-- mins: 14 | tags: generative models, taxonomy, maximum likelihood, KL divergence, overview -->

> [!TLDR]
> A generative model learns a probability distribution from examples so it can **sample** new data (and sometimes **score** how likely a sample is). Every family in this track (autoregressive, VAE, GAN, flow, energy/score, diffusion, flow matching, consistency) is a different answer to one question: *how do you represent and train a distribution over millions of dimensions?* Learn the trade-offs once and every new paper slots into place.

> [!DEF] Generative model
> A model that learns the probability distribution behind a set of examples, so it can produce new samples that look like they came from the same source and, for some model types, score how likely a given sample is.
> *Example:* a model trained on face photos that outputs new, never-seen faces.

> [!DEF] Normalizing constant (partition function)
> The number \( Z \) you divide a positive "unnormalized" score function by so that its values add up (or integrate) to exactly 1 and become a valid probability distribution. In high dimensions it is a sum or integral over every possible input, which is usually impossible to compute.

> [!DEF] Maximum likelihood estimation (MLE)
> A way to fit a model's parameters: choose the values that make the observed training data as probable as possible under the model, in practice by maximising the average log-probability of the training examples.

> [!DEF] Kullback-Leibler divergence (KL divergence)
> A non-negative measure of how different one probability distribution \( p \) is from another \( q \): the expected extra log-probability \( \mathbb{E}_{p}[\log p - \log q] \). It is zero only when the two distributions are identical, and it is not symmetric, so \( \mathrm{KL}(p\|q) \neq \mathrm{KL}(q\|p) \) in general.

## The problem

You have samples \( x^{(1)}, \dots, x^{(N)} \) drawn from an unknown distribution \( p_{\text{data}}(x) \): photos, sentences, audio clips. You want a model \( p_\theta(x) \) with parameters \( \theta \) that does two jobs: **generate** fresh samples that look like the data, and (ideally) **evaluate** \( p_\theta(x) \) for any \( x \).

Both jobs are hard because \( x \) is huge. A 256×256 RGB image has 196,608 numbers. A probability density must be non-negative and integrate to one over that whole space, and the integral is impossible to compute directly.

> [!KEY] The normalizing constant is the enemy
> Any positive function \( \tilde p_\theta(x) \) becomes a distribution once you divide by \( Z_\theta = \int \tilde p_\theta(x)\,dx \). Computing \( Z_\theta \) in high dimensions is intractable. **Each model family is a trick for avoiding, bounding, or sidestepping \( Z_\theta \).**

## The intuition: five tricks for dodging Z

```diagram
{"type":"mindmap","center":"How to avoid Z","branches":[
 {"label":"Factorize it","items":["Autoregressive","PixelCNN, WaveNet","GPT-style LLMs"]},
 {"label":"Change variables","items":["Normalizing flows","RealNVP, Glow"]},
 {"label":"Bound it","items":["VAE (ELBO)","VQ-VAE tokenizers"]},
 {"label":"Never write p(x)","items":["GANs","implicit sampler"]},
 {"label":"Learn its gradient","items":["Score models","Diffusion","Flow matching"],"hl":true},
 {"label":"Distil a sampler","items":["Consistency","Adversarial distillation"]}]}
```

- **Factorize** (autoregressive): write \( p(x) = \prod_i p(x_i \mid x_{<i}) \); each factor is a small normalized softmax.
- **Change variables** (flows): push simple noise through an invertible map whose Jacobian determinant is cheap.
- **Bound** (VAEs): introduce latents, maximize a lower bound on \( \log p(x) \).
- **Skip the density** (GANs): learn a sampler directly, judged by a classifier.
- **Learn the gradient** (score, diffusion, flow matching): \( \nabla_x \log p(x) \) does not contain \( Z \); learn it (or a velocity field) and integrate it to move noise into data.

> [!ANALOGY] Five ways to describe a mountain range
> You can list every slope from west to east (autoregressive), stretch a flat sheet into the shape (flow), sketch it roughly with a guaranteed under-estimate of height (VAE), train a forger whose fakes fool a geologist (GAN), or record which way is uphill at every point and let hikers climb (score/diffusion).

```diagram
{"type":"compare","title":"The three things you want, and who gives them","cols":[
 {"title":"Likelihood-based","points":["AR, flows, VAEs","Exact or bounded log p(x)","Covers all modes","AR slow to sample; VAEs blurry"],"verdict":"Coverage + scores"},
 {"title":"Adversarial","points":["GANs","No likelihood","Sharp, 1-step sampling","Mode collapse, unstable"],"verdict":"Speed + sharpness"},
 {"title":"Diffusion / flow","points":["Score, DDPM, flow matching","Simple regression loss","Coverage and quality","Many steps unless distilled"],"verdict":"Quality + coverage","hl":true}],
 "caption":"Xiao et al. (2022) called this the generative learning trilemma: quality, coverage, speed; pick two, then engineer the third."}
```

## How it works: maximum likelihood is forward KL

Most families train by **maximum likelihood**: make the observed data as probable as possible under the model.

$$
\theta^\star = \arg\max_\theta \; \mathbb{E}_{x \sim p_{\text{data}}}\big[\log p_\theta(x)\big]
= \arg\min_\theta \; \mathrm{KL}\big(p_{\text{data}} \,\|\, p_\theta\big)
$$

Here \( \mathbb{E}_{x \sim p_{\text{data}}} \) is an average over training examples, and \( \mathrm{KL}(p \| q) = \mathbb{E}_{p}[\log p - \log q] \) is the Kullback-Leibler divergence. The two objectives differ only by the data entropy \( \mathbb{E}[\log p_{\text{data}}] \), which does not depend on \( \theta \).

Forward KL punishes the model heavily wherever data exists but \( p_\theta \approx 0 \) (because \( \log p_\theta \to -\infty \)). So it is **mode-covering**: it would rather smear mass over gaps than miss a mode. Reverse KL, \( \mathrm{KL}(p_\theta \| p_{\text{data}}) \), punishes mass where there is no data, so it is **mode-seeking**: it locks onto one mode. GANs behave more like the second; likelihood models like the first.

```diagram
{"type":"plot","title":"Fitting one Gaussian to two modes","x":[-5,5],"y":[0,0.9],"xlabel":"x","ylabel":"density",
 "series":[{"label":"data (two modes)","fn":"0.5*exp(-(x+2)*(x+2)/0.5)/sqrt(0.5*PI)+0.5*exp(-(x-2)*(x-2)/0.5)/sqrt(0.5*PI)"}],
 "steps":[
  {"series":[{"label":"data (two modes)","fn":"0.5*exp(-(x+2)*(x+2)/0.5)/sqrt(0.5*PI)+0.5*exp(-(x-2)*(x-2)/0.5)/sqrt(0.5*PI)"}],"note":"The data: equal mixture of N(-2, 0.5²) and N(+2, 0.5²), with a gap at 0."},
  {"series":[{"label":"data (two modes)","fn":"0.5*exp(-(x+2)*(x+2)/0.5)/sqrt(0.5*PI)+0.5*exp(-(x-2)*(x-2)/0.5)/sqrt(0.5*PI)"},{"label":"forward KL (MLE) fit","fn":"exp(-x*x/(2*2.06*2.06))/(2.06*sqrt(2*PI))","style":"dashed"}],"note":"Maximum likelihood (forward KL) covers both modes and puts density 0.19 in the empty gap."},
  {"series":[{"label":"data (two modes)","fn":"0.5*exp(-(x+2)*(x+2)/0.5)/sqrt(0.5*PI)+0.5*exp(-(x-2)*(x-2)/0.5)/sqrt(0.5*PI)"},{"label":"forward KL (MLE) fit","fn":"exp(-x*x/(2*2.06*2.06))/(2.06*sqrt(2*PI))","style":"dashed"},{"label":"reverse KL fit","fn":"exp(-(x+2)*(x+2)/0.5)/sqrt(0.5*PI)"}],"note":"Reverse KL picks one mode and fits it perfectly: sharp samples, but half the data is never generated."}],
 "caption":"The same model class gives blurry-but-complete or sharp-but-incomplete fits depending on which KL you minimize."}
```

## Worked example

Data: equal mixture of \( \mathcal{N}(-2, 0.5^2) \) and \( \mathcal{N}(2, 0.5^2) \). Model: a single Gaussian \( \mathcal{N}(\mu, \sigma^2) \).

1. **Forward KL / MLE.** For a Gaussian, MLE matches the data mean and variance: \( \mu = 0 \), \( \sigma^2 = 0.25 + 4 = 4.25 \), so \( \sigma \approx 2.06 \). The model's density at \( x = 0 \) is \( 1/(2.06\sqrt{2\pi}) \approx 0.194 \); the true density there is about 0.0003. Samples often land in the gap: "blurry" averages.
2. **Reverse KL.** The minimum is at \( \mu = \pm 2, \sigma = 0.5 \): every sample is realistic, but one whole mode is missing. This is mode collapse in miniature.

> [!TRY] Fit both KLs yourself
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> # data: equal mixture of N(-2, 0.5^2) and N(+2, 0.5^2)
> x = np.concatenate([rng.normal(-2, .5, 50_000), rng.normal(2, .5, 50_000)])
> def log_p(x):                       # exact data density, for scoring
>     n = lambda m: np.exp(-(x - m)**2 / (2 * .25)) / np.sqrt(2 * np.pi * .25)
>     return np.log(.5 * n(-2) + .5 * n(2))
> def log_q(x, mu, s): return -0.5 * np.log(2 * np.pi * s**2) - (x - mu)**2 / (2 * s**2)
>
> # forward KL (maximum likelihood): closed form = match mean and std
> mu_f, s_f = x.mean(), x.std()
> # reverse KL: KL(q || p) = E_q[log q - log p], grid search, estimated with samples from q
> z = rng.standard_normal(20_000)
> best = min(((np.mean(log_q(m + s*z, m, s) - log_p(m + s*z)), m, s)
>             for m in np.linspace(-3, 3, 61) for s in np.linspace(0.2, 3, 57)))
> print(f"forward KL (MLE) fit : mu={mu_f:+.2f} sigma={s_f:.2f}")
> print(f"reverse KL fit       : mu={best[1]:+.2f} sigma={best[2]:.2f}")
> print(f"density of MLE fit at x=0 (a gap in the data): {np.exp(log_q(0, mu_f, s_f)):.3f}  true: {np.exp(log_p(np.array(0.0))):.4f}")
> ```
> Expected: MLE gives \( \mu \approx 0, \sigma \approx 2.06 \); reverse KL gives \( \mu = \pm 2, \sigma = 0.5 \). Move the modes to \( \pm 1 \) and watch reverse KL start covering both.

## The track at a glance

```diagram
{"type":"flow","title":"How the ideas build on each other","gap":[180,80],"nodes":[
 {"id":"ar","label":"Autoregressive","sub":"exact likelihood","col":0,"row":0},
 {"id":"vae","label":"VAE","sub":"ELBO, latents","col":1,"row":0},
 {"id":"gan","label":"GAN","sub":"adversarial","col":2,"row":0},
 {"id":"flow","label":"Normalizing flows","sub":"change of variables","col":0,"row":1},
 {"id":"score","label":"Score / EBM","sub":"gradient of log p","col":1,"row":1},
 {"id":"ddpm","label":"Diffusion","sub":"DDPM, SDE, DDIM","col":1,"row":2,"hl":true},
 {"id":"fm","label":"Flow matching","sub":"straight paths","col":0,"row":3},
 {"id":"cm","label":"Consistency","sub":"1-4 steps","col":2,"row":3},
 {"id":"ldm","label":"Latent DiT","sub":"images, video, audio","col":1,"row":3}],
 "edges":[{"from":"vae","to":"ddpm","label":"hierarchical ELBO","style":"dashed"},{"from":"score","to":"ddpm"},{"from":"flow","to":"fm","label":"continuous flows","style":"dashed"},{"from":"ddpm","to":"fm"},{"from":"ddpm","to":"cm"},{"from":"ddpm","to":"ldm","hl":true},{"from":"vae","to":"ldm","label":"tokenizer","bend":40},{"from":"gan","to":"cm","label":"adv. distillation","style":"dashed"}],
 "caption":"Diffusion sits at the centre: it is a hierarchical VAE, a score model and a continuous flow at the same time."}
```

> [!PITFALL] "Higher likelihood means better samples"
> Theis, van den Oord and Bethge ("A note on the evaluation of generative models", 2016) showed likelihood and sample quality can be almost independent. A model can have excellent log-likelihood and poor samples (it spends capacity on imperceptible noise), or great samples and terrible likelihood (it memorized a few modes). Always report both kinds of metric.

> [!PITFALL] "GANs are dead"
> GANs lost the image-generation crown to diffusion around 2021, but adversarial losses are everywhere in 2026: inside the VAE/VQ tokenizers of latent diffusion models, in one-step distillation (SDXL-Turbo's adversarial diffusion distillation, DMD2), and in neural audio codecs.

> [!DEEP] Why maximum likelihood equals forward KL, and the bigger unification
> **Derivation.** \( \mathrm{KL}(p_{\text{data}} \| p_\theta) = \mathbb{E}_{p_{\text{data}}}[\log p_{\text{data}}(x)] - \mathbb{E}_{p_{\text{data}}}[\log p_\theta(x)] \). The first term is the negative data entropy, a constant. Minimizing KL is therefore maximizing the expected log-likelihood, which we estimate by the average over the training set. Cross-entropy loss for LLMs is exactly this objective, one token at a time.
>
> **Divergences pick behaviour.** f-GAN (Nowozin, Cseke, Tomioka, 2016) showed that GAN-style training can minimize any f-divergence \( D_f(p \| q) = \mathbb{E}_q[f(p/q)] \); the original GAN minimizes Jensen-Shannon, WGAN the Wasserstein-1 distance. Different divergences trade coverage for sharpness.
>
> **Transport view.** Flows, diffusion, flow matching and consistency models all learn a map that transports a simple distribution (Gaussian noise) to the data. Flows make the map a stack of invertible layers trained by likelihood; diffusion and flow matching make it the solution of an ODE whose velocity field is learned by regression; consistency models learn the ODE's endpoint map directly. Since 2022 "Gaussian probability paths" (Lipman et al. 2022; Albergo and Vanden-Eijnden 2022; Kingma and Gao 2023 "Understanding Diffusion Objectives as the ELBO with Simple Data Augmentation") showed DDPM, score SDEs and rectified flow are one family with different noise schedules and loss weightings.
>
> **The 2026 default stack.** Text: autoregressive Transformers. Images, video, 3D and much of audio: a VAE-style tokenizer (often trained with adversarial and perceptual losses) plus a Transformer trained with diffusion or flow matching in latent space, distilled to a few steps for deployment. Autoregressive image models (VAR, 2024; GPT-4o-style native image generation, 2025) are a serious second branch, and hybrids (Transfusion, 2024) mix next-token and diffusion losses in one network.

> [!REMEMBER]
> - Every generative family is a trick for avoiding the normalizing constant \( Z \).
> - Maximum likelihood = minimizing forward KL = mode-covering; reverse KL and GANs are mode-seeking.
> - The 2026 workhorse is latent diffusion / flow matching with a Transformer, distilled to few steps; LLMs remain autoregressive.

### Interview angle
- If asked "diffusion vs GAN vs VAE", answer with the trilemma (quality, coverage, speed), then name the 2026 resolution: diffusion for quality and coverage, distillation (consistency, adversarial) to recover speed.

### Check yourself
- Why is the normalizing constant \( Z_\theta \) the central obstacle? :: It is an integral over the whole data space (hundreds of thousands of dimensions) that you need for \( p_\theta(x) \) but cannot compute.
- Which KL does maximum likelihood minimize, and what does that do to multi-modal data? :: Forward KL \( \mathrm{KL}(p_{\text{data}} \| p_\theta) \); it is mode-covering, spreading mass over gaps rather than missing a mode.
- Which families give exact likelihoods? :: Autoregressive models and normalizing flows (and diffusion/flow-matching ODEs via the instantaneous change of variables, at high cost).
- Name the three corners of the generative trilemma. :: Sample quality, mode coverage (diversity), and sampling speed.

### Flashcards
- Generative model: two jobs :: Sample new \( x \sim p_\theta \) and (ideally) evaluate the density \( p_\theta(x) \).
- MLE equals which divergence? :: Forward KL, \( \mathrm{KL}(p_{\text{data}} \| p_\theta) \), up to the constant data entropy.
- Mode-covering vs mode-seeking :: Forward KL covers all modes (blurry); reverse KL locks onto one (sharp, collapse).
- Five tricks for avoiding Z :: Factorize (AR), change variables (flows), bound (VAE), skip the density (GAN), learn the gradient (score/diffusion).
- Generative learning trilemma (Xiao et al. 2022) :: Quality, coverage, speed: GANs lack coverage, VAEs quality, diffusion speed.
- Theis et al. 2016 lesson :: Log-likelihood and sample quality can disagree; report both kinds of metric.

# Autoregressive models: PixelCNN, WaveNet and why LLMs are autoregressive
<!-- mins: 15 | tags: autoregressive, PixelCNN, WaveNet, masked convolution, LLM, chain rule -->

> [!TLDR]
> The chain rule of probability writes any joint distribution as a product of one-dimensional conditionals: \( p(x) = \prod_i p(x_i \mid x_{<i}) \). Learn each conditional with a neural network that cannot peek at the future (masked convolutions, causal attention) and you get **exact likelihoods and simple training**, paid for with **slow, sequential sampling**. PixelCNN did it for pixels, WaveNet for audio samples, GPT for tokens.

> [!DEF] Autoregressive model (AR model)
> A generative model that produces data one piece at a time (a pixel, an audio sample, a token), where each piece is predicted from all the pieces generated before it. Its probability for a whole sample is the product of these step-by-step predictions.
> *Example:* GPT predicting the next word of a sentence given the words so far.

> [!DEF] Chain rule of probability
> The identity that any joint probability can be written as a product of conditional probabilities taken in some order: \( p(x_1,\dots,x_D) = p(x_1)\,p(x_2 \mid x_1)\cdots p(x_D \mid x_1,\dots,x_{D-1}) \). It is exact for every ordering and needs no assumptions.

> [!DEF] Masked convolution
> A convolution layer in which some kernel weights are forced to zero so that each output position can only see input positions that come earlier in a chosen order (for images, the pixels above and to the left). It lets a convolutional network act as an autoregressive model.

> [!DEF] Receptive field
> The set of input positions that can influence one output of a network. In a stack of convolutions it grows with depth, and with dilation (skipping inputs at a fixed spacing) it can grow exponentially with depth.

## The problem

We want a model that gives an exact, normalized \( p_\theta(x) \) for high-dimensional \( x \), and a stable maximum-likelihood loss. Normalizing a joint distribution over 196,608 pixels is impossible; normalizing a distribution over **one** pixel (256 values) is a softmax.

## The intuition

Generate one piece at a time, each piece conditioned on everything generated so far. The joint is never normalized directly; it is a product of normalized pieces, so it is automatically normalized.

> [!ANALOGY] Writing a story one word at a time
> You never pick the whole story at once. You pick the next word given the words so far. If every next-word choice is a proper probability, the whole story has a proper probability: multiply them.

```diagram
{"type":"array","title":"Raster-order generation of a 3×3 image","rows":[{"label":"pixels","cells":["?","?","?","?","?","?","?","?","?"]}],
 "steps":[
  {"rows":[{"label":"pixels","cells":["?","?","?","?","?","?","?","?","?"],"hl":[0]}],"note":"Sample x1 from p(x1): a 256-way softmax with no context."},
  {"rows":[{"label":"pixels","cells":[17,"?","?","?","?","?","?","?","?"],"ok":[0],"hl":[1]}],"note":"Sample x2 from p(x2 | x1). The network sees only x1."},
  {"rows":[{"label":"pixels","cells":[17,20,"?","?","?","?","?","?","?"],"ok":[0,1],"hl":[2]}],"note":"x3 from p(x3 | x1, x2). One network forward pass per pixel."},
  {"rows":[{"label":"pixels","cells":[17,20,22,15,"?","?","?","?","?"],"ok":[0,1,2,3],"hl":[4]}],"note":"Row 2 starts; the context is every earlier pixel in raster order."},
  {"rows":[{"label":"pixels","cells":[17,20,22,15,18,21,14,16,19],"ok":[0,1,2,3,4,5,6,7,8]}],"note":"9 pixels took 9 sequential passes. A 256×256×3 image takes 196,608."}],
 "caption":"Training is parallel (all conditionals at once with masking); sampling is sequential."}
```

## How it works

**Chain rule.** For any ordering of the dimensions,

$$
\log p_\theta(x) = \sum_{i=1}^{D} \log p_\theta(x_i \mid x_1, \dots, x_{i-1})
$$

where \( D \) is the number of dimensions (pixels × channels, audio samples, or tokens) and each conditional is a categorical distribution output by a softmax. The loss is cross-entropy summed over positions.

> [!DEF] Teacher forcing
> A way of training a sequence model in which the input at each step is the true previous data from the training set, not the model's own earlier predictions. It makes every step's target known in advance, so all steps can be trained at once.

**Parallel training via masking.** With teacher forcing, the true \( x_{<i} \) is known for every \( i \), so one forward pass can compute all \( D \) conditionals, provided output \( i \) never depends on input \( j \ge i \). Three ways to enforce that:

- **Masked convolutions** (PixelCNN, van den Oord et al. 2016, "Pixel Recurrent Neural Networks"): zero the kernel weights at and after the centre pixel. The first layer uses **mask A** (centre excluded); later layers use **mask B** (centre included, because the centre feature already only depends on the past).
- **Causal dilated convolutions** (WaveNet, van den Oord et al. 2016, "WaveNet: A Generative Model for Raw Audio"): 1-D convolutions that look only left, with dilation doubling each layer (1, 2, 4, ..., 512) so the receptive field grows exponentially with depth.
- **Causal self-attention** (Transformers): mask the attention matrix above the diagonal. Every position can see all earlier positions, not just a window.

```diagram
{"type":"matrix","title":"PixelCNN 5×5 masks (1 = weight allowed)","items":[
 {"label":"mask A (first layer)","values":[[1,1,1,1,1],[1,1,1,1,1],[1,1,0,0,0],[0,0,0,0,0],[0,0,0,0,0]],"hl":[[2,2]]},
 {"label":"mask B (later layers)","values":[[1,1,1,1,1],[1,1,1,1,1],[1,1,1,0,0],[0,0,0,0,0],[0,0,0,0,0]],"hl":[[2,2]]}],
 "caption":"The only difference is the centre: the first layer must not see the pixel it predicts."}
```

```diagram
{"type":"stack","title":"WaveNet: causal dilated convolutions","layers":[
 {"label":"output: softmax over 256 μ-law levels","tag":"out"},
 {"label":"dilation 8","sub":"sees 16 samples"},
 {"label":"dilation 4","sub":"sees 8"},
 {"label":"dilation 2","sub":"sees 4","hl":true},
 {"label":"dilation 1","sub":"sees 2"},
 {"label":"input waveform samples","tag":"in"}],
 "side":[{"label":"receptive field doubles per layer","from":1,"to":4}]}
```

**Why LLMs are autoregressive.** Text is discrete and sequential, the conditionals \( p(\text{token} \mid \text{prefix}) \) are exactly what a softmax models well, training parallelizes perfectly with causal attention, and the same model can **condition on a prompt** for free (the prompt is just a prefix). The KV cache makes each new token cost one forward pass over a single position.

## Worked example

**Bits per image on a toy.** Data: 2×2 binary images, half "top stripe" (1100) and half "bottom stripe" (0011), each pixel flipped with probability 0.1. An AR model that learns all four conditionals reaches the data entropy, about 2.8 bits per image. A model assuming independent pixels (each 50% on) needs exactly 4 bits. The 1.2-bit gap is the correlation the chain rule captures.

**WaveNet receptive field.** Kernel size 2, dilations \( 1, 2, \dots, 512 \) (10 layers), repeated in 3 stacks: receptive field \( = 1 + 3 \times (1 + 2 + \dots + 512) = 1 + 3 \times 1023 = 3070 \) samples, about 192 ms at 16 kHz. Thirty layers see 3070 samples; an undilated stack would need 3069 layers.

> [!TRY] The chain rule by counting, plus masks and receptive fields
> ```python
> import numpy as np
> from itertools import product
> rng = np.random.default_rng(0)
> # 2x2 binary images flattened in raster order: top stripe [1,1,0,0] or bottom [0,0,1,1], 10% pixel flips
> def sample_data(n):
>     top = rng.random(n) < 0.5
>     img = np.where(top[:, None], [1, 1, 0, 0], [0, 0, 1, 1])
>     return np.where(rng.random((n, 4)) < 0.1, 1 - img, img)    # (n, 4)
> X = sample_data(20_000)
>
> def cond_prob(prefix):                          # p(x_i = 1 | x_<i), a lookup table plays the network
>     k = len(prefix)
>     rows = X[np.all(X[:, :k] == prefix, axis=1)] if k else X
>     return (rows[:, k].sum() + 1) / (len(rows) + 2)             # Laplace smoothing
> def log2_lik(img):                              # log p(x) = sum_i log p(x_i | x_<i)
>     out = 0.0
>     for i in range(4):
>         p1 = cond_prob(img[:i]); out += np.log2(p1 if img[i] else 1 - p1)
>     return out
> def sample():                                   # ancestral sampling, one pixel at a time
>     img = []
>     for i in range(4): img.append(int(rng.random() < cond_prob(np.array(img, dtype=int))))
>     return img
>
> def true_p(img):                                # exact data distribution, for the entropy
>     p = 0
>     for clean in ([1, 1, 0, 0], [0, 0, 1, 1]):
>         p += 0.5 * np.prod([0.9 if a == b else 0.1 for a, b in zip(img, clean)])
>     return p
> H = -sum(true_p(im) * np.log2(true_p(im)) for im in product([0, 1], repeat=4))
> test = sample_data(2_000)
> print(f"AR model: {-np.mean([log2_lik(t) for t in test]):.3f} bits/image | true entropy {H:.3f} | independent pixels 4.000")
> print("samples:", [sample() for _ in range(6)])
>
> k = 5                                           # PixelCNN masks for a 5x5 kernel
> mask_B = np.ones((k, k), int); mask_B[k//2, k//2 + 1:] = 0; mask_B[k//2 + 1:] = 0
> mask_A = mask_B.copy(); mask_A[k//2, k//2] = 0
> print("mask A:\n", mask_A)
> dil = [2**i for i in range(10)] * 3             # WaveNet: kernel 2, dilations 1..512, 3 stacks
> print("receptive field:", 1 + sum(dil), "samples =", round((1 + sum(dil)) / 16), "ms at 16 kHz")
> ```
> The AR model matches the true entropy to within sampling noise. Change the flip rate to 0.3 and both numbers rise toward 4 bits.

> [!PITFALL] The blind spot
> Stacking masked 3×3 convolutions in the original PixelCNN leaves a triangular **blind spot** to the upper right that no layer can see. Gated PixelCNN (van den Oord et al. 2016, "Conditional Image Generation with PixelCNN Decoders") fixed it with separate vertical and horizontal stacks, and added gated activations \( \tanh(W_f * x) \odot \sigma(W_g * x) \) that WaveNet also uses.

> [!PITFALL] Exposure bias
> Training conditions on **true** prefixes; sampling conditions on the model's **own** outputs. Small early errors push the model into contexts it never saw in training. This is one reason long AR generations drift, and why LLM decoding uses temperature, top-p, and (for reasoning) RL fine-tuning on its own samples.

> [!DEEP] What experts know about autoregressive generative models
> **Ordering is a modelling choice.** Raster order is arbitrary for images; any permutation gives an exact model, but some orders are easier to learn. MADE (Germain et al. 2015) trains over random orderings with masked MLPs; XLNet used permutation language modelling. Next-scale prediction (VAR, Tian et al. 2024, "Visual Autoregressive Modeling", NeurIPS 2024 best paper) orders an image coarse-to-fine by resolution instead of by pixel, predicting a whole token map per step, and beat diffusion baselines on ImageNet 256 at much lower latency.
>
> **Discrete vs continuous outputs.** PixelCNN++ (Salimans et al. 2017) replaced the 256-way softmax with a discretized mixture of logistics, which shares statistical strength between neighbouring intensities. MAR (Li et al. 2024, "Autoregressive Image Generation without Vector Quantization") predicts continuous tokens by attaching a small **diffusion head** to each AR step, removing the need for a VQ codebook.
>
> **Tokens first.** Modern AR image and audio models do not model pixels or samples. They model short sequences of discrete codes from a learned tokenizer (VQ-VAE/VQGAN for images, SoundStream/EnCodec residual vector quantization for audio). A 256×256 image becomes 256 to 1,024 tokens instead of 196,608 values. Parti (2022), MusicGen (2023) and VALL-E (2023) all follow this recipe.
>
> **Likelihood strength.** AR models hold the best reported bits-per-dimension on natural images for most of their history (e.g. Sparse Transformers, Child et al. 2019, about 2.80 bits/dim on CIFAR-10), showing that exact likelihood is not what limits sample quality; diffusion models with learned variances later matched or beat them (VDM, Kingma et al. 2021).
>
> **Sampling cost.** Generating \( D \) tokens costs \( D \) sequential forward passes. Speed-ups: KV caching, speculative decoding (draft-then-verify, exact in distribution), multi-token prediction heads, and parallel decoders such as MaskGIT (Chang et al. 2022), which predicts many masked tokens per step and iteratively refines, trading exact likelihood for 8 to 16 steps per image.

> [!REMEMBER]
> - Chain rule: \( p(x) = \prod_i p(x_i \mid x_{<i}) \); each factor is a softmax, so the product is exactly normalized.
> - Training is parallel with masking (mask A/B, causal convs, causal attention); sampling is one step per dimension.
> - Modern AR models generate **tokens** from a learned tokenizer, not raw pixels or audio samples.

### Check yourself
- Why does an autoregressive model never need to compute a normalizing constant? :: Each conditional is a normalized softmax, and a product of normalized conditionals is a normalized joint by the chain rule.
- What is the difference between PixelCNN mask A and mask B? :: Mask A (first layer) excludes the centre pixel; mask B (later layers) includes it, since the centre feature already depends only on earlier pixels.
- How does WaveNet reach a 3,070-sample receptive field with 30 layers? :: Causal convolutions with dilations doubling 1 to 512, repeated three times: \( 1 + 3 \times 1023 \).
- Why is AR training fast but sampling slow? :: Training sees the true prefix for every position, so all conditionals are computed in one masked pass; sampling must feed each generated value back in, one pass per dimension.

### Flashcards
- Autoregressive factorization :: \( p(x) = \prod_{i} p(x_i \mid x_{<i}) \), exact for any ordering.
- PixelCNN (2016) :: Masked convolutions model each pixel given earlier pixels in raster order; exact likelihood, sequential sampling.
- WaveNet (2016) :: Causal dilated 1-D convolutions over raw audio with a 256-way μ-law softmax; receptive field grows exponentially.
- PixelCNN blind spot :: Stacked masked 3×3 convs miss an upper-right region; fixed by separate vertical and horizontal stacks (Gated PixelCNN).
- Exposure bias :: Train on true prefixes, sample from own outputs; early errors compound.
- VAR (2024) :: Next-scale prediction: autoregressive over resolutions, not pixels; NeurIPS 2024 best paper.
- Why are LLMs autoregressive? :: Text is discrete and sequential, softmax conditionals fit it, causal attention trains in parallel, and prompts are just prefixes.

# VAEs in depth: the ELBO, reparameterization, posterior collapse, β-VAE and VQ-VAE
<!-- mins: 22 | tags: VAE, ELBO, reparameterization, posterior collapse, beta-VAE, VQ-VAE, latent variables -->

> [!TLDR]
> A variational autoencoder explains each data point with a hidden code \( z \): sample \( z \) from a simple prior, decode it into \( x \). The true likelihood needs an impossible integral, so we maximize a lower bound, the **ELBO** = reconstruction quality minus a KL penalty that keeps codes close to the prior. The **reparameterization trick** makes the bound differentiable. Its failure modes (blur, posterior collapse) and variants (β-VAE, VQ-VAE) explain why every modern image, video and audio generator still starts with a VAE-style **tokenizer**.

> [!DEF] Variational autoencoder (VAE)
> A generative model made of two neural networks: an encoder that maps each data point to a probability distribution over a short hidden code, and a decoder that maps a code back to data. It is trained so codes drawn from a simple fixed distribution (usually a standard Gaussian) decode into realistic new samples.

> [!DEF] Latent variable
> A hidden quantity that is never observed in the data but is assumed to help generate it; the model infers it instead of measuring it.
> *Example:* the pose and lighting behind a face photo, captured as a 16-number code \( z \).

> [!DEF] Evidence lower bound (ELBO)
> A quantity that is always less than or equal to the log-probability of the data (the "evidence") and, unlike it, can be computed. For a VAE it equals reconstruction quality minus the KL divergence between the encoder's code distribution and the prior; raising it raises the true likelihood or tightens the bound.

> [!DEF] Reparameterization trick
> A rewriting of random sampling so gradients can flow through it: instead of drawing \( z \) directly from \( \mathcal{N}(\mu, \sigma^2) \), draw fixed noise \( \varepsilon \sim \mathcal{N}(0,1) \) and compute \( z = \mu + \sigma\varepsilon \). The randomness becomes an input, so \( \mu \) and \( \sigma \) receive ordinary backpropagation gradients.

## The problem

Latent variable models say data is generated in two steps: pick hidden factors \( z \sim p(z) \) (pose, lighting, identity), then render \( x \sim p_\theta(x \mid z) \). The likelihood of one image is

$$
p_\theta(x) = \int p_\theta(x \mid z)\, p(z)\, dz
$$

where \( p(z) = \mathcal{N}(0, I) \) is the prior and \( p_\theta(x \mid z) \) is the decoder network. This integral over all \( z \) has no closed form when the decoder is a neural net, and Monte Carlo with \( z \sim p(z) \) almost never hits a \( z \) that explains a specific \( x \).

> [!DEF] Posterior distribution
> In a latent variable model, the distribution \( p(z \mid x) \) over hidden codes given an observed data point: which codes plausibly produced this \( x \). By Bayes' rule it equals likelihood times prior divided by \( p(x) \).

We also want the **posterior** \( p_\theta(z \mid x) = p_\theta(x \mid z)p(z)/p_\theta(x) \), the codes that explain \( x \). It needs the same impossible \( p_\theta(x) \).

## The intuition

Train a second network, the **encoder** \( q_\phi(z \mid x) \), to guess which codes explain \( x \). Sample \( z \) from that guess, decode, and compare with \( x \). Add a penalty when the guesses drift away from the prior, so that at generation time, codes drawn from the prior decode into realistic data.

> [!ANALOGY] A courier with a phrasebook
> The encoder compresses a photo into a short description; the decoder redraws the photo from it. The KL term forces descriptions to use a shared, simple vocabulary (the prior), so that a random description from that vocabulary also produces a sensible photo.

```diagram
{"type":"flow","title":"VAE forward pass with the reparameterization trick","gap":[170,90],"nodes":[
 {"id":"x","label":"x","kind":"tensor","sub":"(B, 784)","col":0,"row":0},
 {"id":"enc","label":"Encoder q(z|x)","col":1,"row":0},
 {"id":"mu","label":"μ, log σ²","kind":"tensor","sub":"(B, d_z) each","col":2,"row":0},
 {"id":"eps","label":"ε ~ N(0, I)","kind":"external","col":2,"row":1},
 {"id":"z","label":"z = μ + σ ⊙ ε","col":1,"row":1,"hl":true},
 {"id":"dec","label":"Decoder p(x|z)","col":0,"row":1},
 {"id":"kl","label":"KL(q || N(0,I))","kind":"note","col":2,"row":2},
 {"id":"rec","label":"−log p(x|z)","kind":"note","col":0,"row":2}],
 "edges":[{"from":"x","to":"enc"},{"from":"enc","to":"mu"},{"from":"mu","to":"z"},{"from":"eps","to":"z","style":"dashed"},{"from":"z","to":"dec"},{"from":"mu","to":"kl","style":"dashed"},{"from":"dec","to":"rec","style":"dashed"}],
 "caption":"Randomness enters only through ε, so gradients flow from the loss back through z into μ and σ."}
```

## How it works

**The ELBO.** For any distribution \( q_\phi(z \mid x) \),

$$
\log p_\theta(x) \;\ge\; \mathcal{L}(\theta,\phi;x) = \underbrace{\mathbb{E}_{q_\phi(z\mid x)}\big[\log p_\theta(x \mid z)\big]}_{\text{reconstruction}} \;-\; \underbrace{\mathrm{KL}\big(q_\phi(z \mid x)\,\|\,p(z)\big)}_{\text{rate}}
$$

\( \mathcal{L} \) is the evidence lower bound, \( \theta \) the decoder weights, \( \phi \) the encoder weights. The bound is tight exactly when \( q_\phi(z \mid x) \) equals the true posterior, because

$$
\log p_\theta(x) = \mathcal{L}(\theta,\phi;x) + \mathrm{KL}\big(q_\phi(z\mid x)\,\|\,p_\theta(z \mid x)\big)
$$

and a KL is never negative. So maximizing the ELBO over \( \phi \) makes the encoder approximate the posterior, and over \( \theta \) pushes up the likelihood.

**Gaussian KL in closed form.** With \( q = \mathcal{N}(\mu, \operatorname{diag}\sigma^2) \) and prior \( \mathcal{N}(0, I) \),

$$
\mathrm{KL} = \tfrac12 \sum_{j=1}^{d_z} \big(\sigma_j^2 + \mu_j^2 - 1 - \log \sigma_j^2\big)
$$

where \( j \) runs over the \( d_z \) latent dimensions. It is zero only when \( \mu_j = 0 \) and \( \sigma_j = 1 \).

**Reparameterization.** We need \( \nabla_\phi \mathbb{E}_{q_\phi}[f(z)] \), but \( \phi \) controls the sampling distribution. Write \( z = \mu_\phi(x) + \sigma_\phi(x) \odot \varepsilon \) with \( \varepsilon \sim \mathcal{N}(0, I) \). Now the expectation is over a fixed \( \varepsilon \), so

$$
\nabla_\phi \mathbb{E}_{\varepsilon}\big[f(\mu_\phi + \sigma_\phi \odot \varepsilon)\big] = \mathbb{E}_{\varepsilon}\big[\nabla_\phi f(\mu_\phi + \sigma_\phi \odot \varepsilon)\big]
$$

which ordinary backprop estimates with one sample. Kingma and Welling ("Auto-Encoding Variational Bayes", 2013) and Rezende, Mohamed and Wierstra ("Stochastic Backpropagation and Approximate Inference in Deep Generative Models", 2014) introduced this independently.

> [!KEY] Read the ELBO as a trade
> Reconstruction wants \( q(z \mid x) \) to be narrow and specific (carry many bits about \( x \)). The KL wants it to look like the prior (carry few bits). The KL term is literally the **rate**: the average number of nats the code transmits about \( x \).

## Worked example: an ELBO you can check by hand

Take a 1-D linear-Gaussian model: \( p(z) = \mathcal{N}(0,1) \), \( p(x \mid z) = \mathcal{N}(z, 0.5) \). Then \( p(x) = \mathcal{N}(0, 1.5) \) exactly. Observe \( x = 1.5 \).

1. **True log-likelihood:** \( \log p(1.5) = -\tfrac12\log(2\pi \cdot 1.5) - \tfrac{1.5^2}{2 \cdot 1.5} = -1.1217 - 0.75 = -1.8717 \).
2. **True posterior:** Gaussian conjugacy gives \( p(z \mid x) = \mathcal{N}\big(x/1.5,\; 0.5/1.5\big) = \mathcal{N}(1.0,\; 0.333) \).
3. **ELBO with \( q \) = true posterior:** reconstruction \( -1.156 \), KL \( 0.716 \), ELBO \( -1.872 \): equal to \( \log p(x) \). The gap is zero.
4. **ELBO with a collapsed \( q = p(z) = \mathcal{N}(0,1) \):** KL is 0, but reconstruction drops to \( -3.821 \). The gap \( 1.949 \) equals \( \mathrm{KL}(q \,\|\, p(z\mid x)) \) exactly.

```diagram
{"type":"bars","title":"ELBO for different encoders (x = 1.5, log p(x) = −1.872)","unit":"nats below log p(x)","items":[
 {"label":"q = true posterior N(1.0, 0.33)","value":0.0001,"note":"gap 0.000","hl":true},
 {"label":"too narrow N(1.0, 0.05)","value":0.524,"note":"gap 0.524"},
 {"label":"wrong mean N(0.3, 0.33)","value":0.735,"note":"gap 0.735"},
 {"label":"collapsed q = prior N(0, 1)","value":1.949,"note":"gap 1.949"}],
 "caption":"Each gap equals KL(q || true posterior): the ELBO is tight only when the encoder is exact."}
```

> [!TRY] Verify the ELBO identity and the reparameterization advantage
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> # Linear-Gaussian "VAE" where everything is exact: p(z)=N(0,1), p(x|z)=N(z, s2)  =>  p(x)=N(0, 1+s2)
> s2, x = 0.5, 1.5
> log_px = -0.5 * np.log(2 * np.pi * (1 + s2)) - x**2 / (2 * (1 + s2))
> post_mu, post_var = x / (1 + s2), s2 / (1 + s2)             # true posterior p(z|x)
>
> def elbo(mu, var, n=200_000):
>     eps = rng.standard_normal(n)
>     z = mu + np.sqrt(var) * eps                              # reparameterization: z = mu + sigma * eps
>     log_lik = -0.5 * np.log(2 * np.pi * s2) - (x - z)**2 / (2 * s2)
>     kl = 0.5 * (var + mu**2 - 1 - np.log(var))              # KL(N(mu,var) || N(0,1)), closed form
>     return log_lik.mean() - kl, log_lik.mean(), kl
>
> print(f"log p(x) = {log_px:.4f}")
> for name, (m, v) in {"true posterior": (post_mu, post_var), "too narrow": (post_mu, 0.05),
>                      "wrong mean": (0.3, post_var), "prior (collapsed)": (0.0, 1.0)}.items():
>     e, rec, kl = elbo(m, v)
>     gap = 0.5 * (v / post_var + (m - post_mu)**2 / post_var - 1 - np.log(v / post_var))  # KL(q || p(z|x))
>     print(f"{name:18s} ELBO={e:.4f} recon={rec:.4f} KL={kl:.4f} | log p(x)-ELBO={log_px - e:.4f} vs KL(q||post)={gap:.4f}")
>
> # gradient of E_q[(z-2)^2] w.r.t. mu (true value 2*(mu-2)): reparameterization vs score-function (REINFORCE)
> mu, sd, n = 0.5, 1.0, 1000
> z = mu + sd * rng.standard_normal((500, n))                 # 500 repeated estimates, n samples each
> g_rep = (2 * (z - 2)).mean(1)                                # d/dmu f(mu + sd*eps)
> g_sf = ((z - 2)**2 * (z - mu) / sd**2).mean(1)               # f(z) * d/dmu log q(z)
> print(f"true {2*(mu-2):.2f} | reparam mean {g_rep.mean():.3f} std {g_rep.std():.3f} | score-fn mean {g_sf.mean():.3f} std {g_sf.std():.3f}")
> ```
> The last two columns match line by line (up to Monte Carlo error), and the reparameterized gradient has about 3.5× lower standard deviation than REINFORCE at the same sample count.

A PyTorch sketch of the standard VAE loss (Bernoulli decoder for binarized images):

```python
import torch, torch.nn as nn, torch.nn.functional as F

class VAE(nn.Module):
    def __init__(self, d_in=784, d_z=16, h=400):
        super().__init__()
        self.enc = nn.Sequential(nn.Linear(d_in, h), nn.ReLU(), nn.Linear(h, 2 * d_z))
        self.dec = nn.Sequential(nn.Linear(d_z, h), nn.ReLU(), nn.Linear(h, d_in))

    def loss(self, x, beta=1.0):                           # x: (B, 784), values in [0, 1]
        mu, logvar = self.enc(x).chunk(2, dim=-1)         # (B, d_z) each; predict log-variance for stability
        z = mu + torch.exp(0.5 * logvar) * torch.randn_like(mu)   # reparameterization, (B, d_z)
        logits = self.dec(z)                              # (B, 784) Bernoulli logits
        rec = F.binary_cross_entropy_with_logits(logits, x, reduction="none").sum(-1)  # -log p(x|z), (B,)
        kl = 0.5 * (mu.pow(2) + logvar.exp() - 1 - logvar).sum(-1)                      # KL(q || N(0,I)), (B,)
        return (rec + beta * kl).mean()                   # negative ELBO when beta = 1
```

## Failure modes and the variants they inspired

**Blurry samples.** A Gaussian decoder with fixed variance makes \( -\log p(x \mid z) \) a scaled MSE. When several images are plausible for one \( z \), the MSE-optimal output is their **average**, which looks blurry. Fixes: perceptual and adversarial losses (VQGAN), more expressive decoders, hierarchical latents.

> [!DEF] Posterior collapse
> A VAE failure in which the decoder learns to model the data without using the latent code, so the encoder outputs just the prior for every input, the KL term falls to zero and the code carries no information.

**Posterior collapse.** With a powerful decoder (an autoregressive PixelCNN or LSTM), the model can reach a good likelihood while ignoring \( z \). Then \( q(z \mid x) = p(z) \), the KL is zero, and the latent carries no information. Bowman et al. ("Generating Sentences from a Continuous Space", 2016) hit this with LSTM text VAEs and introduced **KL annealing** (warm the KL weight from 0 to 1) and word dropout. **Free bits** (Kingma et al. 2016) only penalize KL above a floor of \( \lambda \) nats per latent group.

**β-VAE.** Higgins et al. (2017) weighted the KL by \( \beta > 1 \): \( \mathcal{L}_\beta = \mathbb{E}_q[\log p(x\mid z)] - \beta\,\mathrm{KL} \). Pressure toward the factorized prior encourages **disentangled** latents (one dimension per factor such as azimuth or scale) at the price of blurrier reconstructions. Locatello et al. (2019) proved unsupervised disentanglement is impossible without inductive biases, so treat it as a tendency, not a guarantee.

Latent diffusion uses the **opposite** setting: Stable Diffusion's autoencoder uses a tiny KL weight (about \( 10^{-6} \)) so the latent keeps almost everything needed for a sharp reconstruction, and the diffusion model, not the prior, handles generation.

> [!DEF] Vector quantization (VQ)
> Replacing each continuous vector with the nearest entry from a fixed, learned list of vectors called a codebook, so the vector becomes a single integer index (a discrete token).
> *Example:* with a 1,024-entry codebook, each image patch's feature vector becomes one number from 0 to 1,023.

**VQ-VAE.** van den Oord, Vinyals and Kavukcuoglu ("Neural Discrete Representation Learning", 2017) replaced the Gaussian latent with a **codebook** \( \{e_k\}_{k=1}^K \). Each encoder output vector \( z_e \) snaps to its nearest code \( z_q = e_{k^\ast} \), \( k^\ast = \arg\min_k \|z_e - e_k\| \). The loss is

$$
\mathcal{L} = -\log p(x \mid z_q) + \big\|\operatorname{sg}[z_e] - e\big\|^2 + \beta\,\big\|z_e - \operatorname{sg}[e]\big\|^2
$$

where \( \operatorname{sg} \) is stop-gradient. The second term moves codes toward encoder outputs; the third (commitment, \( \beta = 0.25 \)) keeps the encoder from drifting. The argmin has no gradient, so the **straight-through estimator** copies the decoder's gradient from \( z_q \) to \( z_e \). A separate autoregressive prior (PixelCNN, later a Transformer) is trained over the discrete codes.

```diagram
{"type":"compare","title":"Three latent designs","cols":[
 {"title":"Gaussian VAE","points":["z continuous, prior N(0, I)","Sample: z from prior, decode","Risk: blur, posterior collapse"],"verdict":"Smooth latent space"},
 {"title":"β-VAE","points":["KL weight β > 1","Pushes toward factorized codes","Blurrier reconstructions"],"verdict":"Disentanglement"},
 {"title":"VQ-VAE","points":["Discrete codebook, K codes","Prior = AR model over codes","No posterior collapse"],"verdict":"Tokens for Transformers","hl":true}]}
```

> [!TRY] Quantize like VQ-VAE
> ```python
> import numpy as np
> codebook = np.array([[0., 0.], [1., 1.], [-1., 1.], [0., -1.5]])   # K=4 codes, dimension 2
> z_e = np.array([[0.9, 0.8], [-0.2, -1.1], [0.1, 0.2]])             # encoder outputs (B=3, d=2)
> d2 = ((z_e[:, None, :] - codebook[None])**2).sum(-1)              # (B, K) squared distances
> idx = d2.argmin(1)                                                 # nearest code per vector
> z_q = codebook[idx]                                                # (B, d) quantized
> print("codes:", idx, "\nz_q:\n", z_q)
> beta = 0.25
> codebook_loss = np.mean((z_q - z_e)**2)      # ||sg[z_e] - e||^2: gradient moves the codes
> commit_loss = beta * np.mean((z_e - z_q)**2) # ||z_e - sg[e]||^2: gradient moves the encoder
> print(f"codebook loss {codebook_loss:.4f}, commitment loss {commit_loss:.4f}")
> # Straight-through: forward uses z_q, backward copies dL/dz_q onto z_e. PyTorch: z_e + (z_q - z_e).detach()
> print("bits per code:", np.log2(len(codebook)))
> ```
> Codes come out as `[1 3 0]`. Numerically the two auxiliary losses are the same distance; they differ only in **which side the gradient flows to**.

> [!PITFALL] Codebook collapse
> In VQ-VAEs, many codes are never selected, receive no gradient and die, so effective vocabulary shrinks. Fixes: EMA codebook updates (VQ-VAE-2, Razavi et al. 2019), re-initializing dead codes from encoder outputs, lower-dimensional or l2-normalized lookups (ViT-VQGAN, 2021), or abandoning learned codebooks for **Finite Scalar Quantization** (Mentzer et al. 2023), which rounds each of a few dimensions to a small fixed grid and has no codebook to collapse.

> [!PITFALL] "The KL term is a regularizer you can tune freely"
> With \( \beta \neq 1 \) the objective is no longer a bound on \( \log p(x) \), so reported "ELBO" numbers stop being comparable likelihoods. That is fine for representation learning or tokenizers, but say so when comparing models.

> [!DEEP] Full derivations, the two gaps, and why diffusion is a deep VAE
> **ELBO via Jensen.** \( \log p_\theta(x) = \log \int q_\phi(z\mid x)\frac{p_\theta(x,z)}{q_\phi(z\mid x)}dz = \log \mathbb{E}_q\!\left[\frac{p_\theta(x,z)}{q_\phi(z\mid x)}\right] \ge \mathbb{E}_q\!\left[\log \frac{p_\theta(x,z)}{q_\phi(z\mid x)}\right] \), because \( \log \) is concave. Split \( p_\theta(x,z) = p_\theta(x\mid z)p(z) \) to get reconstruction minus KL.
>
> **ELBO via the KL identity (shows the gap).** \( \mathrm{KL}(q\,\|\,p_\theta(z\mid x)) = \mathbb{E}_q[\log q - \log p_\theta(x,z) + \log p_\theta(x)] = -\mathcal{L} + \log p_\theta(x) \). Rearranging gives \( \log p_\theta(x) = \mathcal{L} + \mathrm{KL}(q\,\|\,p_\theta(z\mid x)) \).
>
> **Gaussian KL.** For 1-D, \( \mathrm{KL}(\mathcal{N}(\mu,\sigma^2)\,\|\,\mathcal{N}(0,1)) = \mathbb{E}_q[-\tfrac12\log\sigma^2 - \tfrac{(z-\mu)^2}{2\sigma^2} + \tfrac{z^2}{2}] = -\tfrac12\log\sigma^2 - \tfrac12 + \tfrac12(\sigma^2 + \mu^2) \). Sum over independent dimensions.
>
> **Two gaps.** Cremer, Li and Duvenaud ("Inference Suboptimality in VAEs", 2018) split \( \log p(x) - \mathcal{L} \) into the **approximation gap** (the best Gaussian is still not the posterior) and the **amortization gap** (one encoder network serves all \( x \) and is not optimal per example). The amortization gap is often the larger one.
>
> **Tighter bounds.** IWAE (Burda, Grosse, Salakhutdinov, 2015) uses \( \mathcal{L}_K = \mathbb{E}\big[\log \tfrac1K \sum_{k=1}^K \tfrac{p(x,z_k)}{q(z_k\mid x)}\big] \), which increases monotonically to \( \log p(x) \) as \( K \to \infty \). Reported VAE test likelihoods are usually IWAE estimates with \( K \) in the thousands.
>
> **Rate-distortion view.** Alemi et al. ("Fixing a Broken ELBO", 2018) showed many (rate, distortion) pairs give the same ELBO; a powerful decoder can choose rate zero (posterior collapse). β-VAE moves along this curve.
>
> **Hierarchical VAEs and diffusion.** NVAE (Vahdat and Kautz, 2020) and VDVAE (Child, 2021) stack dozens of latent layers \( z_1, \dots, z_L \) and reach strong image likelihoods. A diffusion model is a hierarchical VAE with \( T \) latent layers \( x_1, \dots, x_T \) of the same size as \( x \), whose **encoder is fixed** (add Gaussian noise) instead of learned. That one decision removes posterior collapse and amortization problems, and the DDPM loss is this ELBO term by term (lesson on DDPM).
>
> **Modern tokenizers.** VQGAN (Esser, Rombach, Ommer, 2021, "Taming Transformers") added a patch discriminator and perceptual (LPIPS) loss to VQ-VAE; the KL-regularized autoencoder of latent diffusion uses the same adversarial-plus-perceptual recipe with a continuous latent. MAGVIT-v2 (Yu et al. 2023) introduced lookup-free quantization and argued "language model beats diffusion" given a good tokenizer. Video generators in 2025-26 (Wan, HunyuanVideo and successors) use causal 3-D VAEs that compress 4× in time and 8×8 in space.

> [!REMEMBER]
> - \( \log p(x) = \text{ELBO} + \mathrm{KL}(q(z\mid x)\,\|\,p(z\mid x)) \); ELBO = reconstruction − KL to prior.
> - Reparameterize \( z = \mu + \sigma \odot \varepsilon \) so gradients flow through sampling with low variance.
> - Posterior collapse = decoder ignores \( z \) (KL → 0); β trades rate for distortion; VQ-VAE gives discrete tokens via nearest-code lookup plus straight-through gradients.

### Check yourself
- Write \( \log p(x) \) in terms of the ELBO and one more term. :: \( \log p(x) = \mathcal{L} + \mathrm{KL}(q_\phi(z\mid x)\,\|\,p_\theta(z\mid x)) \), so the ELBO is tight when \( q \) equals the true posterior.
- Why can't you backprop through \( z \sim \mathcal{N}(\mu, \sigma^2) \) directly, and what fixes it? :: Sampling is not a differentiable function of \( \mu, \sigma \); write \( z = \mu + \sigma\varepsilon \) with \( \varepsilon \sim \mathcal{N}(0,1) \) so randomness is an input.
- What is posterior collapse and one fix? :: A powerful decoder models \( x \) without using \( z \), so \( q(z\mid x) = p(z) \) and KL is 0; fixes include KL annealing, free bits, or a weaker decoder.
- What do the codebook and commitment losses in VQ-VAE each update? :: Codebook loss \( \|\operatorname{sg}[z_e] - e\|^2 \) moves the codes; commitment \( \beta\|z_e - \operatorname{sg}[e]\|^2 \) moves the encoder.
- Why do Gaussian-decoder VAEs produce blurry images? :: Fixed-variance Gaussian likelihood is MSE, whose optimum is the average of all plausible images for a given code.

### Flashcards
- ELBO :: \( \mathbb{E}_{q(z\mid x)}[\log p(x\mid z)] - \mathrm{KL}(q(z\mid x)\,\|\,p(z)) \le \log p(x) \).
- Gaussian KL to N(0, I) :: \( \tfrac12\sum_j(\sigma_j^2 + \mu_j^2 - 1 - \log\sigma_j^2) \).
- Reparameterization trick :: \( z = \mu + \sigma\odot\varepsilon \), \( \varepsilon \sim \mathcal{N}(0,I) \); low-variance pathwise gradients (Kingma & Welling 2013).
- Posterior collapse :: Strong decoder ignores the latent; KL goes to 0. Fix: KL annealing (Bowman 2016), free bits.
- β-VAE (Higgins 2017) :: Weight KL by β > 1 for disentangled factors; worse reconstructions.
- VQ-VAE (2017) :: Nearest-codebook quantization, straight-through gradient, codebook + commitment (β = 0.25) losses, AR prior over codes.
- IWAE bound :: \( \mathbb{E}[\log\tfrac1K\sum_k p(x,z_k)/q(z_k\mid x)] \), tightens toward \( \log p(x) \) as K grows.
- Diffusion as a VAE :: Hierarchical VAE with T same-size latents and a fixed (noising) encoder.

# GANs in depth: the minimax game, the optimal discriminator, WGAN-GP and StyleGAN
<!-- mins: 22 | tags: GAN, minimax, Jensen-Shannon, mode collapse, WGAN, gradient penalty, StyleGAN -->

> [!TLDR]
> A GAN trains a **generator** to turn noise into samples and a **discriminator** to tell them from real data; each improves against the other. For a fixed generator the best discriminator is \( D^\ast = p_{\text{data}}/(p_{\text{data}}+p_g) \), and plugging it in shows the original GAN minimizes the **Jensen-Shannon divergence**. JSD saturates when distributions don't overlap, causing vanishing gradients and instability; **WGAN-GP** swaps in the Wasserstein distance with a gradient penalty. **StyleGAN** turned the recipe into photoreal faces with a style-modulated generator.

> [!DEF] Generative adversarial network (GAN)
> A generative model trained as a two-player game: a generator network turns random noise into samples, and a discriminator network (a classifier) tries to tell those samples from real data. The generator is trained to fool the discriminator, so it learns to sample realistic data without ever computing a probability.

> [!DEF] Jensen-Shannon divergence (JSD)
> A symmetric, bounded measure of the difference between two distributions: the average KL divergence of each one from their 50/50 mixture. It is 0 when they are identical and reaches its maximum, \( \log 2 \), when they do not overlap at all.

> [!DEF] Wasserstein distance (earth mover's distance)
> A distance between two probability distributions equal to the least total "work" (amount of probability mass times distance moved) needed to reshape one into the other. Unlike JSD, it keeps shrinking smoothly as two non-overlapping distributions move closer.
> *Example:* two single points at 0 and 3 are Wasserstein distance 3 apart; at 0 and 1, distance 1.

## The problem

Likelihood models must assign probability to every point, which forces blur or slow sampling. What if we skip the density entirely and only learn a **sampler** \( x = G_\theta(z) \), \( z \sim \mathcal{N}(0, I) \)? We then need a training signal that says "these samples do not look like the data" without ever computing \( p_\theta(x) \).

## The intuition

Use a classifier as a learned, adaptive loss. Goodfellow et al. ("Generative Adversarial Nets", 2014) framed it as a two-player game.

> [!ANALOGY] Forger and detective
> The forger (generator) prints banknotes; the detective (discriminator) inspects real and fake notes. Each mistake the detective catches teaches the forger what to fix, and each improvement in the forgeries forces the detective to look closer. At equilibrium the fakes are indistinguishable and the detective guesses 50/50.

```diagram
{"type":"flow","title":"One GAN training step","gap":[180,90],"nodes":[
 {"id":"z","label":"z ~ N(0, I)","kind":"external","col":0,"row":0},
 {"id":"g","label":"Generator G","col":1,"row":0,"hl":true},
 {"id":"fake","label":"fake x = G(z)","kind":"tensor","col":2,"row":0},
 {"id":"real","label":"real x ~ data","kind":"store","col":2,"row":2},
 {"id":"d","label":"Discriminator D","sub":"P(real)","col":2,"row":1},
 {"id":"loss","label":"BCE losses","kind":"note","col":1,"row":1}],
 "edges":[{"from":"z","to":"g"},{"from":"g","to":"fake"},{"from":"fake","to":"d"},{"from":"real","to":"d"},{"from":"d","to":"loss"},{"from":"loss","to":"g","label":"grad through D","style":"dashed","hl":true}],
 "caption":"The generator never sees real data; it learns only from gradients that pass back through the discriminator."}
```

## How it works

**The minimax objective.**

$$
\min_G \max_D \; V(D,G) = \mathbb{E}_{x\sim p_{\text{data}}}\big[\log D(x)\big] + \mathbb{E}_{z\sim p(z)}\big[\log\big(1 - D(G(z))\big)\big]
$$

\( D(x) \in (0,1) \) is the discriminator's probability that \( x \) is real; \( p_g \) denotes the distribution of \( G(z) \). The discriminator maximizes ordinary binary cross-entropy; the generator minimizes it.

**The optimal discriminator.** For fixed \( G \), write \( V \) as one integral over \( x \): \( \int p_{\text{data}}(x)\log D(x) + p_g(x)\log(1-D(x))\,dx \). Maximize the integrand pointwise: \( a\log y + b\log(1-y) \) peaks at \( y = a/(a+b) \). So

$$
D^\ast(x) = \frac{p_{\text{data}}(x)}{p_{\text{data}}(x) + p_g(x)}, \qquad V(D^\ast, G) = -\log 4 + 2\,\mathrm{JSD}\big(p_{\text{data}} \,\|\, p_g\big)
$$

where \( \mathrm{JSD}(p\|q) = \tfrac12\mathrm{KL}(p\|m) + \tfrac12\mathrm{KL}(q\|m) \) with \( m = \tfrac12(p+q) \). JSD is zero only when \( p_g = p_{\text{data}} \), so the global optimum is the data distribution with \( D^\ast = \tfrac12 \) everywhere.

**Non-saturating loss.** Early in training \( D(G(z)) \approx 0 \) and \( \log(1-D(G(z))) \) is flat, so the generator gets almost no gradient. In practice the generator instead **maximizes** \( \log D(G(z)) \). Same fixed point, much stronger gradients when the generator is losing.

> [!DEF] Mode collapse
> A failure of generative models, especially GANs, in which the generator produces only a few kinds of output (one or a few "modes" of the data) and ignores the rest, so samples look realistic but lack variety.

**Mode collapse.** If the discriminator is held fixed, the generator's best response is to put all its mass on the single point \( D \) currently rates most real. Alternating updates can then chase each other around modes instead of covering them. Symptoms: many \( z \) map to near-identical outputs.

> [!DEF] Gradient penalty
> An extra loss term that pushes the size (norm) of the discriminator's gradient with respect to its input toward a target (1 in WGAN-GP), measured at points between real and fake samples. It keeps the discriminator smooth instead of letting it become arbitrarily steep.

**WGAN and the gradient penalty.** Arjovsky, Chintala and Bottou ("Wasserstein GAN", 2017) replaced JSD with the Wasserstein-1 (earth mover's) distance, which stays informative even when the two distributions do not overlap. Its dual form (Kantorovich-Rubinstein) is

$$
W_1(p_{\text{data}}, p_g) = \sup_{\|f\|_L \le 1} \; \mathbb{E}_{x\sim p_{\text{data}}}[f(x)] - \mathbb{E}_{x\sim p_g}[f(x)]
$$

where the supremum is over **1-Lipschitz** critics \( f \) (slope at most 1 everywhere). WGAN enforced Lipschitzness by clipping weights, which is crude. Gulrajani et al. ("Improved Training of Wasserstein GANs", 2017) added a **gradient penalty**:

$$
\mathcal{L}_D = \mathbb{E}_{\tilde x\sim p_g}[D(\tilde x)] - \mathbb{E}_{x\sim p_{\text{data}}}[D(x)] + \lambda\,\mathbb{E}_{\hat x}\big[(\|\nabla_{\hat x} D(\hat x)\|_2 - 1)^2\big]
$$

with \( \hat x = \epsilon x + (1-\epsilon)\tilde x \), \( \epsilon \sim U[0,1] \) (random points on lines between real and fake samples) and \( \lambda = 10 \).

```diagram
{"type":"plot","title":"Two point masses distance θ apart: JSD vs Wasserstein","x":[-2,2],"y":[0,2.1],"xlabel":"θ (distance between real and fake)","ylabel":"divergence",
 "series":[{"label":"JSD","fn":"abs(x)<0.02 ? 0 : 0.693"}],
 "steps":[
  {"series":[{"label":"JSD","fn":"abs(x)<0.02 ? 0 : 0.693"}],"note":"JSD is log 2 for every θ ≠ 0: its gradient with respect to θ is zero, so the generator learns nothing."},
  {"series":[{"label":"JSD","fn":"abs(x)<0.02 ? 0 : 0.693"},{"label":"Wasserstein-1","fn":"abs(x)"}],"note":"W1 = |θ| shrinks smoothly as the fake moves toward the real one: a useful gradient everywhere."}],
 "caption":"Arjovsky et al.'s example: when supports do not overlap, JSD is constant and gives no signal."}
```

**StyleGAN.** Karras, Laine and Aila ("A Style-Based Generator Architecture for GANs", 2019) redesigned the generator:

- A **mapping network** (8-layer MLP) turns \( z \) into an intermediate latent \( w \) (512-D) that is less entangled than \( z \).
- The **synthesis network** starts from a learned constant 4×4 tensor; at every resolution, \( w \) sets per-channel scales and biases (AdaIN) on the feature maps. This is "style".
- **Per-pixel noise** inputs create stochastic detail (hair strands, freckles) without changing identity.
- **Style mixing** (different \( w \) at coarse vs fine layers) and the **truncation trick** \( w' = \bar w + \psi(w - \bar w) \), \( \psi < 1 \), trade diversity for quality.

StyleGAN2 (2020) replaced AdaIN with **weight demodulation** (removing "droplet" artifacts) and added path-length regularization; StyleGAN3 (2021, "Alias-Free GAN") fixed texture sticking during interpolation.

```diagram
{"type":"stack","title":"StyleGAN generator","layers":[
 {"label":"1024×1024 image","tag":"out"},
 {"label":"Conv blocks 64→1024 px","sub":"style w: fine (colour, texture)"},
 {"label":"Conv blocks 16→32 px","sub":"style w: middle (features)"},
 {"label":"Conv blocks 4→8 px","sub":"style w: coarse (pose, shape)","hl":true},
 {"label":"Learned constant 4×4×512","tag":"in"},
 {"label":"Mapping MLP: z → w (8 layers)","sub":"side input"}],
 "side":[{"label":"noise added per layer","from":1,"to":3}]}
```

## Worked example

Real data \( \mathcal{N}(0,1) \), generator output \( \mathcal{N}(\theta,1) \) with \( \theta = 1 \).

1. At \( x = 0 \): \( p_{\text{data}}(0) = 0.399 \), \( p_g(0) = 0.242 \), so \( D^\ast(0) = 0.399/0.641 = 0.622 \): slightly more likely real.
2. Numerically, \( \mathrm{JSD} = 0.111 \), so \( V(D^\ast, G) = -1.386 + 0.223 = -1.164 \).
3. At \( \theta = 6 \), JSD is 0.689, within 0.004 of its ceiling \( \log 2 = 0.693 \): moving \( \theta \) from 6 to 5.9 barely changes the loss. \( W_1 = |\theta| \) still falls by 0.1.
4. Saturation: if \( D(G(z)) = 0.01 \), the gradient of \( \log(1-D) \) with respect to the discriminator logit is \( -0.01 \); the non-saturating \( -\log D \) gives \( -0.99 \), 99× stronger.

> [!TRY] Verify V(D*, G) = −log 4 + 2·JSD, saturation, and why GAN dynamics rotate
> ```python
> import numpy as np
> x = np.linspace(-12, 12, 200_001); dx = x[1] - x[0]
> pdf = lambda m, s: np.exp(-(x - m)**2 / (2 * s * s)) / (s * np.sqrt(2 * np.pi))
> def kl(p, q): return np.sum(p * np.log((p + 1e-300) / (q + 1e-300))) * dx
> p_data = pdf(0, 1)
> for theta in [0.0, 1.0, 3.0, 6.0]:                       # generator = N(theta, 1)
>     p_g = pdf(theta, 1)
>     D = p_data / (p_data + p_g)                           # optimal discriminator
>     V = np.sum(p_data * np.log(D + 1e-300) + p_g * np.log(1 - D + 1e-300)) * dx
>     m = 0.5 * (p_data + p_g)
>     jsd = 0.5 * kl(p_data, m) + 0.5 * kl(p_g, m)
>     print(f"theta={theta:3.0f}  V(D*,G)={V:+.4f}  -log4+2JSD={-np.log(4) + 2*jsd:+.4f}  JSD={jsd:.4f}  W1={abs(theta):.0f}")
>
> for d in [0.5, 0.1, 0.01]:          # gradients w.r.t. the discriminator logit at a fake sample
>     print(f"D(G(z))={d:<5} minimax grad {-d:+.2f}   non-saturating grad {-(1 - d):+.2f}")
>
> # Simultaneous gradient steps on the bilinear game min_x max_y x*y spiral OUTWARD
> xg, yd, lr = 1.0, 1.0, 0.1
> for step in range(100):
>     xg, yd = xg - lr * yd, yd + lr * xg               # G descends, D ascends, both at once
> print(f"distance from the equilibrium (0,0) after 100 steps: {np.hypot(xg, yd):.2f} (started at 1.41)")
> ```
> The first two columns agree to four decimals. The last line shows why naive simultaneous updates can orbit or diverge instead of converging: each step multiplies the radius by \( \sqrt{1 + \eta^2} \).

> [!PITFALL] Reading the GAN loss curve
> Unlike supervised learning, GAN losses do not go down steadily and do not tell you sample quality. A discriminator loss near zero usually means the discriminator has won and the generator's gradients have vanished. Track FID on a fixed set of samples instead (evaluation lesson).

> [!PITFALL] "WGAN-GP solved GAN training"
> It removed the worst instabilities, but large-scale GANs (BigGAN, Brock et al. 2018; StyleGAN) mostly use the non-saturating loss with **spectral normalization** (Miyato et al. 2018) or an **R1 penalty** on real data (Mescheder et al. 2018, "Which Training Methods for GANs do actually Converge?"). Choice of regularizer matters more than choice of divergence.

> [!DEEP] What the theory says, and where GANs live in 2026
> **Why JSD gives no gradient.** Arjovsky and Bottou ("Towards Principled Methods for Training GANs", 2017) showed that when \( p_{\text{data}} \) and \( p_g \) live on low-dimensional manifolds that do not perfectly align (the typical case for images), a perfect discriminator exists, JSD equals \( \log 2 \), and the generator's gradient under the minimax loss vanishes. The non-saturating loss avoids vanishing but its gradient has unbounded variance near that regime.
>
> **Why the gradient penalty targets norm 1.** For the optimal coupling between \( p_{\text{data}} \) and \( p_g \), the optimal critic has gradient norm exactly 1 along the straight lines joining coupled pairs (Gulrajani et al. 2017, Proposition 1). Penalizing deviation from 1 on random interpolates is a soft version of that property. It is a penalty, not a hard constraint, so it is cheap to compute with one extra backward pass.
>
> **Game dynamics.** GAN training seeks a **Nash equilibrium**, not a minimum. Simultaneous gradient descent on \( \min_x\max_y xy \) has a purely rotational vector field and spirals out. Remedies: two time-scale update rule (TTUR, Heusel et al. 2017: give D a larger learning rate), extragradient/optimism, gradient penalties (which add damping), and EMA of generator weights for evaluation (used by every StyleGAN).
>
> **Mode collapse, more precisely.** The theory assumes \( D \) is optimized to convergence for each \( G \). In practice \( D \) takes a few steps, so \( G \) exploits its current weaknesses. Minibatch discrimination (Salimans et al. 2016) lets \( D \) look at sample diversity; unrolled GANs (Metz et al. 2016) let \( G \) anticipate \( D \)'s response; PacGAN feeds packed samples.
>
> **Conditional and large GANs.** BigGAN (2018) scaled class-conditional GANs to ImageNet 512 with orthogonal regularization and truncation. GigaGAN (Kang et al. 2023) scaled text-to-image GANs to 1B parameters with competitive FID and 0.13 s sampling. R3GAN (Huang et al., "The GAN is dead; long live the GAN! A Modern GAN Baseline", NeurIPS 2024) showed a relativistic loss with R1 + R2 penalties trains stably with modern ConvNet backbones and no tricks.
>
> **Where adversarial losses live now.** (1) Tokenizers: VQGAN/KL autoencoders for latent diffusion and causal video VAEs use a patch discriminator for sharp reconstructions. (2) Distillation: Adversarial Diffusion Distillation (Sauer et al. 2023, SDXL-Turbo), LADD (2024), DMD2 (Yin et al. 2024) and many 2025-26 few-step video models add a GAN loss to match the teacher's quality in 1-4 steps. (3) Audio: HiFi-GAN-style vocoders and neural codecs (SoundStream, EnCodec, DAC) all train with multi-scale discriminators.

> [!REMEMBER]
> - \( D^\ast = p_{\text{data}}/(p_{\text{data}} + p_g) \), and then \( V = -\log 4 + 2\,\mathrm{JSD} \): the original GAN minimizes Jensen-Shannon.
> - JSD saturates when supports don't overlap; Wasserstein-1 with a gradient penalty (λ = 10, on interpolates) gives usable gradients.
> - StyleGAN: mapping network z → w, styles modulate each resolution, noise for detail, truncation trades diversity for quality.

### Check yourself
- Derive the optimal discriminator for a fixed generator. :: Maximize \( p_{\text{data}}\log D + p_g\log(1-D) \) pointwise; the derivative is zero at \( D^\ast = p_{\text{data}}/(p_{\text{data}}+p_g) \).
- What divergence does the original GAN minimize, and what value does V take at the optimum? :: Jensen-Shannon: \( V(D^\ast,G) = -\log 4 + 2\,\mathrm{JSD} \), equal to \( -\log 4 \) when \( p_g = p_{\text{data}} \).
- Why does the non-saturating generator loss help? :: When D confidently rejects fakes, \( \log(1-D) \) is flat; \( -\log D \) has a large gradient there but the same fixed point.
- What does WGAN-GP penalize, and where? :: \( (\|\nabla D(\hat x)\| - 1)^2 \) at random interpolates between real and fake samples, weight λ = 10, as a soft 1-Lipschitz constraint.
- What does StyleGAN's truncation trick do? :: Pulls \( w \) toward the average \( \bar w \) by factor ψ < 1, improving typical quality at the cost of diversity.

### Flashcards
- GAN objective (2014) :: \( \min_G\max_D \mathbb{E}[\log D(x)] + \mathbb{E}[\log(1-D(G(z)))] \).
- Optimal discriminator :: \( D^\ast(x) = p_{\text{data}}(x)/(p_{\text{data}}(x)+p_g(x)) \).
- Value at optimal D :: \( -\log 4 + 2\,\mathrm{JSD}(p_{\text{data}}\|p_g) \).
- Non-saturating loss :: Generator maximizes \( \log D(G(z)) \) instead of minimizing \( \log(1-D(G(z))) \).
- Mode collapse :: Generator maps many z to few outputs, exploiting the current discriminator.
- Kantorovich-Rubinstein dual of W1 :: \( \sup_{\|f\|_L\le 1}\mathbb{E}_p[f] - \mathbb{E}_q[f] \).
- WGAN-GP :: Critic loss plus \( \lambda(\|\nabla D(\hat x)\|-1)^2 \) on real-fake interpolates, λ = 10.
- StyleGAN key ideas :: Mapping net z → w, style modulation per layer, per-pixel noise, style mixing, truncation ψ.

# Normalizing flows: change of variables, RealNVP and Glow
<!-- mins: 18 | tags: normalizing flows, change of variables, Jacobian, RealNVP, Glow, coupling layer -->

> [!TLDR]
> A normalizing flow builds a complicated density by pushing simple noise through a chain of **invertible** functions and tracking how each one stretches space. The **change-of-variables formula** gives an exact log-likelihood: base log-density plus the log-determinant of the Jacobian. Coupling layers (RealNVP) and invertible 1×1 convolutions (Glow) make that determinant cheap. Flows give exact likelihood and one-pass sampling, but invertibility constrains architecture; their continuous-time descendants became **flow matching**.

> [!DEF] Normalizing flow
> A generative model that turns simple random noise into data through a chain of invertible (exactly reversible) functions, so any data point can be mapped back to the noise that would produce it. This makes both one-pass sampling and exact likelihood computation possible.

> [!DEF] Jacobian determinant
> For a function from \( D \) numbers to \( D \) numbers, the determinant of its matrix of partial derivatives (the Jacobian). Its absolute value says how much the function locally stretches or shrinks volume near a point: 2 means a tiny region doubles in size.

> [!DEF] Change-of-variables formula
> The rule for the density of a transformed random variable: if \( z = f(x) \) with \( f \) invertible, then \( p_X(x) = p_Z(f(x)) \cdot |\det \partial f/\partial x| \). Probability mass is conserved, so density goes down wherever the map spreads points out and up wherever it squeezes them together.

> [!DEF] Coupling layer
> An invertible neural-network layer that leaves half of its input unchanged and uses that half to compute a simple, easily reversed transformation (such as scale and shift) of the other half. Its Jacobian is triangular, so the determinant is cheap.

## The problem

Autoregressive models have exact likelihoods but sample one dimension at a time. GANs sample in one pass but have no likelihood. We want both: \( x = g(z) \) in a single pass **and** an exact \( p(x) \).

If \( g \) is invertible and smooth, we can compute \( p(x) \) by asking where \( x \) came from, \( z = f(x) = g^{-1}(x) \), and correcting for how much \( g \) stretched or squeezed the neighbourhood.

## The intuition

> [!ANALOGY] Spreading dough
> Probability is a fixed amount of dough. If you roll a region out to twice its area, the dough there gets half as thick. A flow is a sequence of rolls and folds; the Jacobian determinant tracks how thick the dough ends up at every point.

```diagram
{"type":"plot","title":"z ~ N(0,1) pushed through x = exp(z)","x":[0.01,5],"y":[0,0.7],"xlabel":"value","ylabel":"density",
 "series":[{"label":"p_z(z), plotted for z > 0","fn":"exp(-x*x/2)/sqrt(2*PI)"}],
 "steps":[
  {"series":[{"label":"p_z(z), plotted for z > 0","fn":"exp(-x*x/2)/sqrt(2*PI)"}],"note":"Start with a standard normal (only the positive half is visible)."},
  {"series":[{"label":"p_z(z), plotted for z > 0","fn":"exp(-x*x/2)/sqrt(2*PI)","style":"dashed"},{"label":"p_x(x) = N(log x) / x","fn":"exp(-log(x)*log(x)/2)/sqrt(2*PI)/x"}],"marks":[{"x":1,"label":"z=0 maps to x=1"}],"note":"exp squeezes negative z into (0,1), piling up density there; it stretches positive z, thinning density out."}],
 "caption":"Density divides by the local stretch factor |dx/dz| = x: the log-normal distribution."}
```

## How it works

**Change of variables.** Let \( z = f(x) \) be invertible and differentiable, with base density \( p_Z \) (usually \( \mathcal{N}(0, I) \)). Then

$$
\log p_X(x) = \log p_Z\big(f(x)\big) + \log\left|\det \frac{\partial f(x)}{\partial x}\right|
$$

where \( \partial f/\partial x \) is the \( D \times D \) Jacobian matrix. A composition \( f = f_K \circ \dots \circ f_1 \) just adds the log-determinants of each layer, evaluated at that layer's input.

The catch: a general determinant costs \( O(D^3) \). For a 64×64×3 image (\( D = 12{,}288 \)) that is about \( 2 \times 10^{12} \) operations per layer per example. Flows are engineered so the Jacobian is **triangular**, whose determinant is just the product of the diagonal.

**Affine coupling (RealNVP).** Dinh, Sohl-Dickstein and Bengio ("Density estimation using Real NVP", 2016) split \( x \) into halves \( (x_a, x_b) \) and set

$$
y_a = x_a, \qquad y_b = x_b \odot \exp\big(s(x_a)\big) + t(x_a)
$$

where \( s \) and \( t \) are arbitrary neural networks (scale and shift). The Jacobian is lower block-triangular with identity on \( x_a \) and \( \operatorname{diag}(\exp s) \) on \( x_b \), so \( \log|\det| = \sum_j s_j(x_a) \). The inverse is \( x_b = (y_b - t(y_a)) \odot \exp(-s(y_a)) \): you never invert \( s \) or \( t \). Alternate which half passes through so every dimension gets transformed.

```diagram
{"type":"flow","title":"Affine coupling layer","gap":[160,90],"nodes":[
 {"id":"xa","label":"x_a","kind":"tensor","col":0,"row":0},
 {"id":"xb","label":"x_b","kind":"tensor","col":0,"row":1},
 {"id":"nn","label":"NN(x_a)","sub":"→ s, t","col":1,"row":0,"hl":true},
 {"id":"mul","label":"⊙ exp(s)","kind":"op","col":1,"row":1},
 {"id":"add","label":"+ t","kind":"op","col":2,"row":1},
 {"id":"ya","label":"y_a = x_a","kind":"tensor","col":2,"row":0},
 {"id":"ld","label":"log|det| = Σ s","kind":"note","col":2,"row":2}],
 "edges":[{"from":"xa","to":"nn"},{"from":"xa","to":"ya","bend":-40},{"from":"xb","to":"mul"},{"from":"nn","to":"mul","label":"s"},{"from":"mul","to":"add"},{"from":"nn","to":"add","label":"t","style":"dashed"},{"from":"mul","to":"ld","style":"dashed"}],
 "caption":"Half the input conditions an elementwise affine map of the other half: cheap determinant, exact inverse."}
```

**Glow.** Kingma and Dhariwal ("Glow: Generative Flow with Invertible 1×1 Convolutions", 2018) used steps of three layers, repeated \( K \) times per scale:

- **ActNorm:** per-channel scale and bias, initialized from data so activations start with zero mean and unit variance.
- **Invertible 1×1 convolution:** a learned \( C \times C \) matrix \( W \) mixing channels at every pixel (a learned generalization of the fixed permutation between couplings). Its log-determinant is \( H \cdot W_{\text{img}} \cdot \log|\det W| \), cheap via an LU decomposition.
- **Affine coupling** as above.

A **multi-scale** architecture squeezes 2×2 spatial blocks into channels and factors out half the dimensions after each scale, so later layers work on fewer variables.

```diagram
{"type":"stack","title":"Glow: one scale of the multi-scale flow","layers":[
 {"label":"Split: half the channels exit as z_i","sub":"rest continue","tag":"out"},
 {"label":"Affine coupling","sub":"log|det| = Σ s"},
 {"label":"Invertible 1×1 conv","sub":"H·W·log|det W|","hl":true},
 {"label":"ActNorm","sub":"H·W·Σ log|scale|"},
 {"label":"Squeeze: 2×2×C → 1×1×4C","tag":"in"}],
 "side":[{"label":"one flow step, repeated K times","from":1,"to":3}]}
```

## Worked example

**One coupling layer by hand.** Input \( x = (x_a, x_b) = (1.0, 2.0) \). Suppose the network outputs \( s(1.0) = 0.5 \), \( t(1.0) = -1.0 \).

1. Forward: \( y_a = 1.0 \), \( y_b = 2.0 \cdot e^{0.5} - 1.0 = 3.297 - 1.0 = 2.297 \).
2. Log-determinant: \( s = 0.5 \) (the layer stretched the \( x_b \) axis by \( e^{0.5} \approx 1.65 \)).
3. Likelihood with a standard-normal base: \( \log p(x) = \log \mathcal{N}(1.0) + \log \mathcal{N}(2.297) + 0.5 = -1.419 - 3.557 + 0.5 = -4.476 \).
4. Inverse check: \( (2.297 + 1.0) \cdot e^{-0.5} = 2.0 \). Exact.

**1-D sanity check.** For \( x = e^{z} \), at \( x = 2 \): \( z = \log 2 = 0.693 \), \( p_Z(0.693) = 0.314 \), stretch \( dx/dz = 2 \), so \( p_X(2) = 0.157 \). A histogram of a million samples agrees to within 1%.

> [!TRY] Check change of variables and a coupling layer numerically
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> # 1) z ~ N(0,1), x = exp(z). Predicted p(x) = N(log x) * |dz/dx| = N(log x) / x
> z = rng.standard_normal(1_000_000); x = np.exp(z)
> for a in [0.5, 1.0, 2.0]:
>     h = 0.01
>     emp = np.mean((x > a - h) & (x < a + h)) / (2 * h)
>     pred = np.exp(-np.log(a)**2 / 2) / np.sqrt(2 * np.pi) / a
>     print(f"p_x({a}) histogram={emp:.4f}  formula={pred:.4f}")
>
> # 2) One RealNVP affine coupling layer in 2-D
> W1, b1 = rng.normal(size=(1, 8)), rng.normal(size=8)
> Ws, Wt = rng.normal(size=(8, 1)) * 0.5, rng.normal(size=(8, 1))
> def st(x1):                                   # tiny MLP; it never needs to be inverted
>     h = np.tanh(x1 @ W1 + b1)                 # (N, 8)
>     return np.tanh(h @ Ws), h @ Wt            # log-scale s (N,1), bounded by tanh for stability; shift t (N,1)
> def forward(x):                               # x: (N, 2)
>     x1, x2 = x[:, :1], x[:, 1:]
>     s, t = st(x1)
>     return np.concatenate([x1, x2 * np.exp(s) + t], 1), s.sum(1)   # y, log|det J|
> def inverse(y):
>     y1, y2 = y[:, :1], y[:, 1:]
>     s, t = st(y1)
>     return np.concatenate([y1, (y2 - t) * np.exp(-s)], 1)
>
> x = rng.normal(size=(5, 2))
> y, logdet = forward(x)
> print("max inverse error:", np.abs(inverse(y) - x).max())
> eps = 1e-6; J = np.zeros((2, 2))               # finite-difference Jacobian at the first point
> for j in range(2):
>     d = np.zeros((1, 2)); d[0, j] = eps
>     J[:, j] = (forward(x[:1] + d)[0] - forward(x[:1] - d)[0])[0] / (2 * eps)
> print(f"log|det J| analytic={logdet[0]:.6f}  numeric={np.log(abs(np.linalg.det(J))):.6f}")
> ```
> The inverse is exact to machine precision and the cheap log-determinant matches the brute-force one.

> [!PITFALL] Continuous densities on discrete data
> Pixels are integers. A continuous model can put arbitrarily high density on 256 exact values and report infinite likelihood. Flows **dequantize**: add uniform noise \( u \sim U[0,1) \) to each integer pixel and model \( (x + u)/256 \). The result lower-bounds the discrete log-likelihood (Theis et al. 2016). Flow++ (Ho et al. 2019) learns the noise distribution (variational dequantization) for a tighter bound.

> [!PITFALL] Flows cannot change topology cheaply
> An invertible continuous map cannot tear one Gaussian blob into two disconnected islands; it can only stretch a thin bridge between them, which needs huge Jacobians. Flows also keep \( \dim z = \dim x \): no compression, so every layer runs at full data resolution. Both limits made flows parameter-hungry (Glow used roughly 200M parameters for 256×256 faces) and left them behind GANs and diffusion on sample quality.

> [!DEEP] Derivations, autoregressive flows, and the continuous-time limit
> **Why the formula holds.** In 1-D with \( f \) increasing, \( P(X \le x) = P(Z \le f(x)) \); differentiate: \( p_X(x) = p_Z(f(x))\,f'(x) \). For decreasing \( f \) you get \( -f'(x) \), hence the absolute value. In \( D \) dimensions, a tiny cube of volume \( dV \) around \( x \) maps to a parallelepiped of volume \( |\det J_f|\,dV \) around \( z \). Probability is conserved, so \( p_X(x)\,dV = p_Z(z)\,|\det J_f|\,dV \).
>
> **Triangular Jacobians.** If output \( i \) depends only on inputs \( \le i \), the Jacobian is triangular and \( \det = \prod_i \partial y_i/\partial x_i \). Coupling layers are the block version.
>
> **Autoregressive flows.** MAF (Papamakarios, Pavlakou, Murray, 2017) uses \( x_i = z_i \exp(\alpha_i(x_{<i})) + \mu_i(x_{<i}) \): density evaluation is one parallel pass (all \( x \) known), sampling is sequential. IAF (Kingma et al. 2016) conditions on \( z_{<i} \) instead: sampling is parallel, density of arbitrary \( x \) is sequential. Same equations, opposite speed trade-off. Parallel WaveNet (2017) distilled an AR WaveNet into an IAF for real-time speech.
>
> **Continuous normalizing flows.** Let \( dx/dt = v_\theta(x, t) \) (a Neural ODE, Chen et al. 2018). The **instantaneous change of variables** says \( \frac{d}{dt}\log p_t(x(t)) = -\operatorname{tr}\big(\partial v_\theta/\partial x\big) \). The trace is the divergence: how fast the flow spreads points apart. FFJORD (Grathwohl et al. 2018) estimated it cheaply with Hutchinson's trick \( \operatorname{tr}(A) = \mathbb{E}[\epsilon^\top A\epsilon] \). Any network works (no triangular structure needed), but training by maximum likelihood requires solving the ODE inside every training step, which is slow. Flow matching (2022) removed that: it trains the same kind of velocity field by **regression**, with no ODE solves during training. That lesson closes this loop.
>
> **The 2024-25 revival.** TarFlow (Zhai et al., Apple, "Normalizing Flows are Capable Generative Models", 2024) stacked Transformer-based autoregressive flow blocks over image patches, trained on slightly noised images and then denoised the samples, and reached sample quality competitive with diffusion models for the first time. STARFlow (2025) scaled the idea to text-to-image in a latent space. Flows remain attractive where **exact likelihood** or **invertibility** matters: lossless compression, physics simulation, Boltzmann generators for molecules, and variational inference.

> [!REMEMBER]
> - \( \log p_X(x) = \log p_Z(f(x)) + \log|\det \partial f/\partial x| \); summed over layers for a composition.
> - Coupling layers make the Jacobian triangular: \( \log|\det| = \sum s(x_a) \), inverse needs no network inversion.
> - Glow = ActNorm + invertible 1×1 conv + affine coupling, multi-scale; continuous flows lead directly to flow matching.

### Check yourself
- Why must every flow layer be invertible with a tractable Jacobian determinant? :: The likelihood needs \( f(x) \) (the inverse direction) and \( \log|\det J_f| \); a general determinant is \( O(D^3) \).
- What is the log-determinant of an affine coupling layer? :: The sum of the log-scales \( \sum_j s_j(x_a) \), because the Jacobian is triangular with \( \exp(s) \) on the diagonal.
- What does Glow's invertible 1×1 convolution replace, and what does its log-det cost? :: The fixed channel permutation between couplings; \( H\cdot W\cdot\log|\det W| \) for a \( C\times C \) matrix, cheap with LU.
- Why must flows dequantize image data? :: Pixels are discrete; without added noise a continuous density can spike on the integers and claim unbounded likelihood.

### Flashcards
- Change of variables :: \( \log p_X(x) = \log p_Z(f(x)) + \log|\det \partial f/\partial x| \).
- NICE (2014) / RealNVP (2016) :: Additive / affine coupling layers: half the input sets a shift (and scale) for the other half.
- Coupling log-det :: \( \sum_j s_j(x_a) \): cheap because the Jacobian is triangular.
- Glow (2018) :: ActNorm, invertible 1×1 conv (LU), affine coupling, multi-scale squeeze and split.
- MAF vs IAF :: MAF: fast density, slow sampling. IAF: fast sampling, slow density.
- Instantaneous change of variables :: \( \tfrac{d}{dt}\log p_t(x(t)) = -\operatorname{tr}(\partial v/\partial x) \) (Neural ODE, FFJORD).
- Main limitation of flows :: Invertibility forces dim z = dim x and limits architecture; topology changes need extreme Jacobians.

# Energy-based models and score functions
<!-- mins: 16 | tags: energy-based models, partition function, score function, score matching, Fisher divergence, contrastive divergence -->

> [!TLDR]
> An energy-based model lets **any** network output a scalar "energy" \( E_\theta(x) \), with \( p_\theta(x) = e^{-E_\theta(x)}/Z_\theta \). Total freedom, but \( Z_\theta \) is intractable and maximum-likelihood training needs samples from the model. The escape hatch is the **score** \( \nabla_x \log p(x) = -\nabla_x E(x) \): the normalizer vanishes when you take a gradient in \( x \). **Score matching** fits the score directly from data without ever touching \( Z \), and that single idea is the foundation of diffusion models.

> [!DEF] Energy-based model (EBM)
> A probabilistic model defined by a network that assigns each possible input a single number called its energy, where lower energy means more likely: \( p(x) \propto e^{-E(x)} \). The network can be any architecture, but turning energies into actual probabilities needs the usually intractable normalizing constant.

> [!DEF] Score function
> The gradient of the log-density with respect to the data point, \( \nabla_x \log p(x) \): at every location, an arrow pointing in the direction in which probability increases fastest. Because the normalizing constant does not depend on \( x \), it drops out of this gradient.
> *Example:* for a standard Gaussian the score is \( -x \), pointing back toward 0.

> [!DEF] Score matching
> A training method that fits a model's score function to the data's score function without ever computing the normalizing constant or drawing samples from the model, by minimising a rewritten form of their squared difference that needs only training data.

> [!DEF] Fisher divergence
> A measure of mismatch between two distributions: the average squared distance between their score functions, \( \tfrac12\mathbb{E}_p\|\nabla\log q - \nabla\log p\|^2 \), with the average taken over samples from \( p \).

## The problem

Flows and AR models restrict architecture to keep \( Z = 1 \) by construction. What if we let the network be completely free and only promise a positive, unnormalized density? We then need a way to **train** and **sample** without ever computing

$$
Z_\theta = \int e^{-E_\theta(x)}\,dx
$$

## The intuition

> [!ANALOGY] A landscape and a ball
> Energy is altitude. Likely data sits in valleys. \( Z \) is the total "volume of air" under the curve \( e^{-E} \), which you would have to measure over the whole planet. The **score** is the slope underfoot: which way is downhill toward likely data. You can know the slope everywhere without ever knowing the planet's total volume.

```diagram
{"type":"plot","title":"A two-well energy, its density and its score","x":[-3.2,3.2],"y":[-6,6],"xlabel":"x",
 "series":[{"label":"energy E(x) = (x² − 4)² / 4","fn":"(x*x-4)*(x*x-4)/4"}],
 "marks":[{"y":0}],
 "steps":[
  {"series":[{"label":"energy E(x) = (x² − 4)² / 4","fn":"(x*x-4)*(x*x-4)/4"}],"marks":[{"y":0}],"note":"Valleys at x = ±2 (energy 0), a hill at 0 (energy 4)."},
  {"series":[{"label":"energy E(x)","fn":"(x*x-4)*(x*x-4)/4","style":"dashed"},{"label":"density × 5 (needs Z = 1.896)","fn":"5*exp(-(x*x-4)*(x*x-4)/4)/1.8957"}],"marks":[{"y":0}],"note":"p(x) = exp(−E)/Z peaks at the valleys. Getting the height right needed Z."},
  {"series":[{"label":"density × 5","fn":"5*exp(-(x*x-4)*(x*x-4)/4)/1.8957","style":"dashed"},{"label":"score = −dE/dx","fn":"-x*(x*x-4)"}],"marks":[{"y":0}],"note":"The score is zero at the valleys and the hilltop, and points toward the nearest valley elsewhere. No Z in sight."}],
 "caption":"The score is a vector field that points toward high density, and it is computable without the normalizing constant."}
```

## How it works

**Energy-based model.**

$$
p_\theta(x) = \frac{\exp(-E_\theta(x))}{Z_\theta}
$$

with \( E_\theta \) any network mapping \( x \) to a real number. Low energy means high probability.

> [!DEF] Markov chain Monte Carlo (MCMC)
> A family of sampling methods that draw from a distribution known only up to a constant by running a random walk whose steps are designed so that, after many steps, the walker's position is distributed according to the target.

**Maximum likelihood needs model samples.** Differentiating the log-likelihood,

$$
\nabla_\theta \log p_\theta(x) = -\nabla_\theta E_\theta(x) + \mathbb{E}_{x' \sim p_\theta}\big[\nabla_\theta E_\theta(x')\big]
$$

The first term **lowers** energy on data; the second **raises** energy on the model's own samples (the gradient of \( \log Z_\theta \)). Estimating the second term needs MCMC samples from the model at every step. Hinton's **contrastive divergence** (2002) runs only a few MCMC steps starting from data; Du and Mordatch ("Implicit Generation and Generalization in Energy-Based Models", 2019) used short-run Langevin with a replay buffer.

**The score.**

$$
s(x) = \nabla_x \log p_\theta(x) = -\nabla_x E_\theta(x) - \underbrace{\nabla_x \log Z_\theta}_{=\,0}
$$

\( Z_\theta \) depends on \( \theta \) but not on \( x \), so it disappears. The score is a vector the same shape as \( x \).

**Score matching.** Hyvärinen ("Estimation of Non-Normalized Statistical Models by Score Matching", 2005) proposed minimizing the **Fisher divergence** between model and data scores, \( \tfrac12\mathbb{E}_{p_{\text{data}}}\|s_\theta(x) - \nabla_x\log p_{\text{data}}(x)\|^2 \). The data score is unknown, but integration by parts turns the objective into

$$
J(\theta) = \mathbb{E}_{p_{\text{data}}}\Big[\tfrac12\|s_\theta(x)\|^2 + \operatorname{tr}\big(\nabla_x s_\theta(x)\big)\Big] + \text{const}
$$

which uses only data samples and the model. \( \operatorname{tr}(\nabla_x s_\theta) \) is the divergence of the score field (the sum of \( \partial s_i/\partial x_i \)).

```diagram
{"type":"compare","title":"Two ways to train an energy model","cols":[
 {"title":"Maximum likelihood","points":["Needs samples from p_θ","MCMC inside every step","Biased if chains are short","Learns relative mode weights"],"verdict":"Accurate, slow"},
 {"title":"Score matching","points":["Only data samples","No Z, no MCMC","Trace term costs D backprops","Denoising version is cheap"],"verdict":"The diffusion route","hl":true}]}
```

## Worked example

**Score of the two-well model.** \( E(x) = (x^2 - 4)^2/4 \), so \( dE/dx = x(x^2-4) \) and \( s(x) = -x(x^2-4) \).

- At \( x = -1 \): \( s = -(-1)(1-4) = -3 \). Negative: move left, toward the valley at \( -2 \).
- At \( x = 0.5 \): \( s = -0.5(0.25-4) = 1.875 \). Positive: move right, toward \( +2 \).
- \( Z = \int e^{-E} dx \approx 1.896 \) (numerically). The score never needed it.

**Score matching recovers a Gaussian.** Model score \( s(x) = -(x-\mu)/v \), so \( s'(x) = -1/v \) and \( J(\mu, v) = \mathbb{E}\big[\tfrac{(x-\mu)^2}{2v^2}\big] - \tfrac1v \). Setting derivatives to zero gives \( \mu = \mathbb{E}[x] \) and \( v = \operatorname{Var}[x] \): the same answer as maximum likelihood, obtained without the Gaussian's normalizer.

> [!TRY] Scores without Z, and score matching on real samples
> ```python
> import numpy as np
> E = lambda x: (x**2 - 4)**2 / 4                            # two-well energy
> dE = lambda x: x * (x**2 - 4)
> xs = np.linspace(-6, 6, 120_001); dx = xs[1] - xs[0]
> Z = np.sum(np.exp(-E(xs))) * dx
> print(f"Z = {Z:.4f}  (needed for p(x), NOT needed for the score)")
> for x in [-2.0, -1.0, 0.5, 3.0]:
>     h = 1e-5
>     fd = (np.log(np.exp(-E(x + h)) / Z) - np.log(np.exp(-E(x - h)) / Z)) / (2 * h)
>     print(f"x={x:+.1f}  score = -dE/dx = {-dE(x):+.3f}   finite diff of log p = {fd:+.3f}")
>
> # Score matching (Hyvarinen 2005) on data from N(3, 0.5^2), model score s(x) = -(x - mu)/v
> rng = np.random.default_rng(0)
> data = rng.normal(3, 0.5, 10_000)
> def J(mu, v):                        # E[0.5 s(x)^2 + s'(x)] with s'(x) = -1/v. No Z anywhere.
>     s = -(data - mu) / v
>     return np.mean(0.5 * s**2 - 1 / v)
> _, m_hat, v_hat = min((J(m, v), m, v) for m in np.linspace(2, 4, 201) for v in np.linspace(0.05, 1, 191))
> print(f"score matching: mu={m_hat:.2f} var={v_hat:.3f} | sample mean={data.mean():.2f} var={data.var():.3f}")
> ```
> The analytic score equals the finite-difference gradient of the normalized log-density, and score matching recovers mean 3.00 and variance 0.25.

> [!PITFALL] The score cannot see mode weights across a gap
> Take \( p = 0.9\,\mathcal{N}(-5,1) + 0.1\,\mathcal{N}(5,1) \). Near each mode the score is essentially that one Gaussian's score; the 0.9 vs 0.1 weighting barely shows up anywhere data actually lives. A score learned only on data, followed by Langevin sampling, can get the mode proportions badly wrong (Song and Ermon 2019; demonstrated in the next lesson). The fix is to learn scores of **noise-blurred** versions of the data too.

> [!PITFALL] The trace term does not scale
> \( \operatorname{tr}(\nabla_x s_\theta) \) needs one backward pass per input dimension: 196,608 passes for a 256×256 image. Practical alternatives: sliced score matching (Song et al. 2019) projects onto random directions; **denoising score matching** (Vincent 2011) avoids the trace entirely and is what diffusion uses.

> [!DEEP] Derivations and the modern life of energies
> **Gradient of log Z.** \( \nabla_\theta \log Z_\theta = \frac{1}{Z_\theta}\int \nabla_\theta e^{-E_\theta(x)}dx = \int \frac{e^{-E_\theta(x)}}{Z_\theta}\big(-\nabla_\theta E_\theta(x)\big)dx = -\mathbb{E}_{p_\theta}[\nabla_\theta E_\theta] \). Combined with \( \log p_\theta = -E_\theta - \log Z_\theta \) this gives the two-term gradient above.
>
> **Hyvärinen's integration by parts (1-D).** Expand \( \tfrac12\mathbb{E}_p(s_\theta - s_p)^2 = \tfrac12\mathbb{E}_p s_\theta^2 - \mathbb{E}_p[s_\theta s_p] + \text{const} \). The cross term is \( \int p\, s_\theta\, \frac{p'}{p}dx = \int s_\theta\, p'\,dx = [s_\theta p]_{-\infty}^{\infty} - \int s_\theta'\,p\,dx = -\mathbb{E}_p[s_\theta'] \), assuming \( s_\theta p \to 0 \) at infinity. So the objective equals \( \mathbb{E}_p[\tfrac12 s_\theta^2 + s_\theta'] \) plus a constant. In \( D \) dimensions the derivative becomes the trace of the Jacobian.
>
> **Consistency.** Under mild conditions (support connected, model well-specified) the Fisher divergence is zero only when the scores match everywhere, and matching scores on a connected support means matching densities up to the constant, which normalization fixes. When support is disconnected, the relative weights of the components are unidentifiable from the score alone, the formal version of the pitfall above.
>
> **Classifiers are secretly EBMs.** Grathwohl et al. ("Your Classifier is Secretly an Energy Based Model", 2019) noted that softmax logits \( f_y(x) \) define \( p(x, y) \propto e^{f_y(x)} \) and \( E(x) = -\log\sum_y e^{f_y(x)} \). Classifier guidance in diffusion uses exactly this: the gradient of a classifier's log-probability is an extra score term.
>
> **Composition.** Energies add: \( E_1 + E_2 \) is a product of experts \( p_1 p_2 \) (logical AND of concepts). Scores add the same way, which is why diffusion models can be composed and guided by summing score estimates (Du et al. 2023, "Reduce, Reuse, Recycle"; Liu et al. 2022, "Compositional Visual Generation"). Classifier-free guidance is a special case.
>
> **Where EBMs went.** Directly trained EBMs remain hard to scale because MCMC is slow and biased. Their ideas survive in score-based diffusion (an EBM-free way to learn \( -\nabla_x E \) at many noise levels), in contrastive learning (InfoNCE is a ratio of energies), and in LeCun's joint-embedding predictive architectures, which he frames as energy-based.

> [!REMEMBER]
> - EBM: \( p_\theta(x) = e^{-E_\theta(x)}/Z_\theta \); the MLE gradient lowers energy on data and raises it on model samples (needs MCMC).
> - Score \( \nabla_x\log p(x) = -\nabla_x E(x) \): the normalizer disappears.
> - Score matching minimizes the Fisher divergence using only data: \( \mathbb{E}[\tfrac12\|s\|^2 + \operatorname{tr}\nabla_x s] \).

### Check yourself
- Why does the score not depend on the partition function? :: \( \log Z_\theta \) is constant in \( x \), so its gradient with respect to \( x \) is zero.
- What are the two terms of the EBM log-likelihood gradient, and what does each do? :: \( -\nabla_\theta E(x_{\text{data}}) \) lowers energy on data; \( +\mathbb{E}_{p_\theta}[\nabla_\theta E] \) raises energy where the model puts mass, which needs model samples.
- What trick turns the Fisher divergence into something computable? :: Integration by parts replaces the unknown data score with the trace of the model score's Jacobian.
- Why can a perfect score on the data still give wrong mode proportions? :: In low-density gaps between modes the data gives no information about the score, and near each mode the score barely reflects the mixture weights.

### Flashcards
- Energy-based model :: \( p_\theta(x) = \exp(-E_\theta(x))/Z_\theta \), any network for \( E \).
- Score function :: \( s(x) = \nabla_x\log p(x) \); for an EBM, \( -\nabla_x E(x) \), independent of Z.
- Gradient of log Z :: \( \nabla_\theta\log Z_\theta = -\mathbb{E}_{p_\theta}[\nabla_\theta E_\theta(x)] \).
- Contrastive divergence (Hinton 2002) :: Approximate the model expectation with a few MCMC steps started at data.
- Hyvärinen score matching (2005) :: Minimize \( \mathbb{E}[\tfrac12\|s_\theta\|^2 + \operatorname{tr}(\nabla_x s_\theta)] \); no Z, no samples from the model.
- Fisher divergence :: \( \tfrac12\mathbb{E}_p\|\nabla\log q - \nabla\log p\|^2 \).
- JEM (2019) :: A classifier's logits define an EBM: \( E(x) = -\log\sum_y e^{f_y(x)} \).

# Score matching and Langevin dynamics
<!-- mins: 18 | tags: Langevin dynamics, denoising score matching, NCSN, Tweedie, annealed Langevin, noise levels -->

> [!TLDR]
> **Langevin dynamics** turns a score into a sampler: take small steps uphill along \( \nabla_x \log p \) and add Gaussian noise, and the walkers settle into the distribution. **Denoising score matching** learns the score cheaply: corrupt data with noise and train a network to point back toward the clean data. Song and Ermon's NCSN (2019) combined them across many noise levels, large to small (**annealed Langevin**), and produced the first score-based image generator, the direct ancestor of diffusion models.

> [!DEF] Langevin dynamics
> An MCMC sampler that uses only the score: repeatedly take a small step in the direction of the score (toward higher probability) and add a little Gaussian noise. With small enough steps and enough iterations, the visited points are distributed according to the target distribution.

> [!DEF] Denoising score matching (DSM)
> A cheap form of score matching: add Gaussian noise of a known size to clean data, then train a network to predict the direction from the noisy point back toward the clean one. The network that does this best equals the score of the noise-blurred data distribution.

> [!DEF] Tweedie's formula
> A result for Gaussian noise stating that the best guess (posterior mean) of a clean value given a noisy observation equals the noisy observation plus the noise variance times the score of the noisy data: \( \mathbb{E}[x \mid \tilde x] = \tilde x + \sigma^2 \nabla \log q_\sigma(\tilde x) \). It makes "denoising" and "estimating the score" the same task.

> [!DEF] Annealed Langevin dynamics
> Langevin sampling run over a sequence of decreasing noise levels: start with the score of heavily blurred data (easy to move around in), then switch to scores of less and less blurred data, ending near the clean distribution.

## The problem

> [!DEF] Data manifold
> The thin, lower-dimensional surface inside the full input space near which real data actually lies. Almost all random points in pixel space are noise; real images occupy a tiny curved slice of it.

The last lesson gave us scores without \( Z \). Two gaps remain:

1. **Sampling.** A score is a vector field, not a sampler. How do we turn "which way is uphill" into samples with the right frequencies?
2. **Learning in high dimensions.** Hyvärinen's trace term is too expensive, and real data sits near a thin manifold where the score is undefined off it and unlearnable in empty regions.

## The intuition

> [!ANALOGY] Hikers in fog
> Drop hikers at random spots. Each step, they walk a little uphill (toward likely data) and also stagger randomly. Pure uphill walking would pile everyone on the peaks; the stagger spreads them out exactly in proportion to the terrain. **Annealing** starts with the terrain heavily blurred (one smooth hill everyone can find), then sharpens it gradually so hikers sort themselves into the right valleys before the ridges between them appear.

## How it works

**Langevin dynamics.** With step size \( \epsilon \) and \( z_k \sim \mathcal{N}(0, I) \),

$$
x_{k+1} = x_k + \frac{\epsilon}{2}\,\nabla_x \log p(x_k) + \sqrt{\epsilon}\; z_k
$$

As \( \epsilon \to 0 \) and \( k \to \infty \), the distribution of \( x_k \) converges to \( p \) (under regularity conditions). The drift term climbs log-density; the noise term prevents collapse to the mode. Only the score is needed.

**Denoising score matching** (Vincent, "A Connection Between Score Matching and Denoising Autoencoders", 2011). Corrupt each data point: \( \tilde x = x + \sigma\varepsilon \), \( \varepsilon \sim \mathcal{N}(0, I) \). The score of the corruption kernel is known in closed form, \( \nabla_{\tilde x}\log q(\tilde x \mid x) = -(\tilde x - x)/\sigma^2 = -\varepsilon/\sigma \). Train

$$
\mathcal{L}_{\text{DSM}}(\theta) = \mathbb{E}_{x,\varepsilon}\Big\|\, s_\theta(x + \sigma\varepsilon) + \frac{\varepsilon}{\sigma} \Big\|^2
$$

The minimizer is the score of the **noisy** data distribution \( q_\sigma(\tilde x) = \int q(\tilde x\mid x)p_{\text{data}}(x)dx \), not of the clean data. Predicting the score is equivalent to predicting the noise: \( s_\theta = -\hat\varepsilon_\theta/\sigma \).

**Tweedie's formula** links the score to denoising:

$$
\mathbb{E}[x \mid \tilde x] = \tilde x + \sigma^2\,\nabla_{\tilde x}\log q_\sigma(\tilde x)
$$

The optimal denoiser is "noisy input plus \( \sigma^2 \) times the score". Learn one, you have the other.

**NCSN** (Song and Ermon, "Generative Modeling by Estimating Gradients of the Data Distribution", 2019). Train one network \( s_\theta(x, \sigma) \) on a geometric sequence of noise levels \( \sigma_1 > \sigma_2 > \dots > \sigma_L \), with loss weight \( \lambda(\sigma) = \sigma^2 \) so all levels contribute equally. Large \( \sigma \) fills the whole space with data (scores are well-defined and learnable everywhere, and modes are connected); small \( \sigma \) gives detail. Sample with **annealed Langevin**: run a few Langevin steps at \( \sigma_1 \), use the result to start \( \sigma_2 \), and so on, with step sizes proportional to \( \sigma_i^2 \).

```diagram
{"type":"plot","title":"Annealed Langevin: 30 walkers, data = 0.8·N(−4,1) + 0.2·N(4,1)","x":[-13,13],"y":[0,0.36],"xlabel":"x","ylabel":"density",
 "series":[{"label":"data density","fn":"0.8*exp(-(x+4)*(x+4)/2)/sqrt(2*PI)+0.2*exp(-(x-4)*(x-4)/2)/sqrt(2*PI)","style":"dashed"},{"label":"walkers","kind":"scatter","points":[[-6.63,0.051],[-4.21,0.025],[4.82,0.012],[1.31,0.034],[-6.49,0.028],[-1.07,0.058],[-0.34,0.053],[-5.44,0.031],[3.75,0.026],[-6.18,0.015],[-1.74,0.055],[0.27,0.058],[-1.11,0.029],[1.39,0.041],[3.81,0.057],[7.3,0.04],[-3.45,0.048],[2.38,0.066],[3.14,0.02],[-3.32,0.011],[-7.98,0.024],[7.58,0.069],[-3.23,0.033],[-2.98,0.036],[6.27,0.061],[1.36,0.065],[-0.46,0.068],[4.37,0.033],[-7.51,0.011],[3.31,0.02]]}],
 "steps":[
  {"note":"Start: 30 walkers spread uniformly on [−8, 8]. Half of them begin on the right, where only 20% of the data lives."},
  {"series":[{"label":"density blurred at σ = 3.9","fn":"0.8*exp(-(x+4)*(x+4)/31.8)/sqrt(31.8*PI)+0.2*exp(-(x-4)*(x-4)/31.8)/sqrt(31.8*PI)","style":"dashed"},{"label":"walkers","kind":"scatter","points":[[-8.87,0.051],[3.55,0.025],[-4.95,0.012],[-1.48,0.034],[-0.52,0.028],[-4.65,0.058],[8.23,0.053],[-4.47,0.031],[-4.63,0.026],[-1.9,0.015],[-3.42,0.055],[0.43,0.058],[-4.48,0.029],[-3.7,0.041],[-2.78,0.057],[-8.93,0.04],[-2.99,0.048],[-8.54,0.066],[1.86,0.02],[-1.45,0.011],[-3.91,0.024],[-12.46,0.069],[-7.13,0.033],[-0.02,0.036],[-4.18,0.061],[10.57,0.065],[2.2,0.068],[-10.25,0.033],[-8.66,0.011],[6.36,0.02]]}],"note":"After 10 noise levels (σ ≈ 3.9): the blurred density is one wide hill tilted left, so walkers drift left and mix freely across the old gap."},
  {"series":[{"label":"density blurred at σ = 0.62","fn":"0.8*exp(-(x+4)*(x+4)/2.774)/sqrt(2.774*PI)+0.2*exp(-(x-4)*(x-4)/2.774)/sqrt(2.774*PI)","style":"dashed"},{"label":"walkers","kind":"scatter","points":[[-2.46,0.051],[-4.68,0.025],[-4.5,0.012],[-5.09,0.034],[-3.43,0.028],[4.32,0.058],[-4.01,0.053],[-4.77,0.031],[-5.29,0.026],[-2.83,0.015],[-4.91,0.055],[4.59,0.058],[-3.74,0.029],[-4.32,0.041],[2.65,0.057],[3.78,0.04],[-3.37,0.048],[-2.94,0.066],[-4.38,0.02],[-6.69,0.011],[-4.06,0.024],[2.66,0.069],[-3.63,0.033],[4.13,0.036],[-3.8,0.061],[-3.68,0.065],[-2.91,0.068],[-4.3,0.033],[-6.4,0.011],[-2.89,0.02]]}],"note":"After 20 levels (σ ≈ 0.62): two modes have formed and walkers are already split roughly 24 to 6."},
  {"series":[{"label":"data density","fn":"0.8*exp(-(x+4)*(x+4)/2)/sqrt(2*PI)+0.2*exp(-(x-4)*(x-4)/2)/sqrt(2*PI)","style":"dashed"},{"label":"walkers","kind":"scatter","points":[[-4.31,0.051],[-4.12,0.025],[-3.1,0.012],[-3.67,0.034],[-3.87,0.028],[2.49,0.058],[-4.75,0.053],[-3.33,0.031],[-2.35,0.026],[-3.43,0.015],[-4.53,0.055],[5.7,0.058],[-5.32,0.029],[-5.31,0.041],[4.53,0.057],[4.31,0.04],[-4.29,0.048],[-4.83,0.066],[-5.42,0.02],[-6.05,0.011],[-5.27,0.024],[5.97,0.069],[-3.73,0.033],[4.18,0.036],[-5.82,0.061],[-3.6,0.065],[-4.68,0.068],[-1.25,0.033],[-3.12,0.011],[-3.74,0.02]]}],"note":"Final level (σ = 0.1): 24 walkers left, 6 right, exactly the 80/20 split. Plain Langevin from the same start leaves about half on each side."}],
 "caption":"Large noise first lets walkers cross between modes in the right proportions; small noise then adds detail."}
```

## Worked example

1. **DSM target.** Clean \( x = 1.0 \), \( \sigma = 0.5 \), noise draw \( \varepsilon = 0.6 \). Then \( \tilde x = 1.3 \), and the regression target is \( -\varepsilon/\sigma = -1.2 \) (equivalently \( -(\tilde x - x)/\sigma^2 = -0.3/0.25 \)). The network is asked to point back toward the clean point.
2. **Tweedie.** Data \( \mathcal{N}(2, 1) \), \( \sigma = 0.5 \): the noisy marginal is \( \mathcal{N}(2, 1.25) \) with score \( -(\tilde x - 2)/1.25 \). At \( \tilde x = 3 \) the score is \( -0.8 \), so \( \mathbb{E}[x\mid\tilde x = 3] = 3 + 0.25 \times (-0.8) = 2.8 \), which matches the Gaussian posterior mean \( 2 + \tfrac{1}{1.25}(3 - 2) = 2.8 \).
3. **One Langevin step** on the two-well model of the previous lesson. At \( x = 0.5 \) the score is 1.875. With \( \epsilon = 0.1 \) and noise draw \( z = -0.4 \): \( x' = 0.5 + 0.05 \times 1.875 + 0.316 \times (-0.4) = 0.5 + 0.094 - 0.126 = 0.467 \). The noise won this time; on average the drift moves walkers toward \( +2 \).

> [!TRY] Plain vs annealed Langevin, and DSM learning the noisy score
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> # Data: 0.8 N(-4, 1) + 0.2 N(+4, 1). The score of the data blurred by noise level sigma is exact here:
> w, m = np.array([0.8, 0.2]), np.array([-4.0, 4.0])
> def score(x, sigma):                         # d/dx log sum_k w_k N(x; m_k, 1 + sigma^2)
>     v = 1 + sigma**2
>     logp = np.log(w) - (x[:, None] - m)**2 / (2 * v)        # (N, 2)
>     r = np.exp(logp - logp.max(1, keepdims=True)); r /= r.sum(1, keepdims=True)  # responsibilities
>     return (r * (m - x[:, None]) / v).sum(1)
> def langevin(x, sigma, eps, n):
>     for _ in range(n):
>         x = x + 0.5 * eps * score(x, sigma) + np.sqrt(eps) * rng.standard_normal(x.shape)
>     return x
>
> x0 = rng.uniform(-8, 8, 10_000)              # start from a broad uniform
> plain = langevin(x0.copy(), 0.0, 0.1, 1000)  # 1000 steps on the clean score
> x = x0.copy()
> for s in np.geomspace(20, 0.1, 30):          # annealed: large noise first (Song & Ermon 2019)
>     x = langevin(x, s, 0.1 * (1 + s**2), 100)   # step size proportional to the blurred variance
> print("true weight of right mode: 0.20")
> print(f"plain Langevin           : {np.mean(plain > 0):.2f}")
> print(f"annealed Langevin        : {np.mean(x > 0):.2f}")
>
> # Denoising score matching: fit a linear score s(x~) = a x~ + b from (clean, noisy) pairs
> data = rng.normal(2.0, 1.0, 200_000); sig = 0.5
> noisy = data + sig * rng.standard_normal(data.shape)
> target = -(noisy - data) / sig**2                         # score of q(x~ | x): the DSM target
> a, b = np.linalg.lstsq(np.stack([noisy, np.ones_like(noisy)], 1), target, rcond=None)[0]
> print(f"DSM fit a={a:.3f} b={b:.3f} | score of N(2, 1.25): a={-1/1.25:.3f} b={2/1.25:.3f}")
> ```
> Plain Langevin leaves about 48% of walkers in the small mode (it cannot cross the gap in 1,000 steps); annealing gives about 21%. The DSM regression lands on the score of the **noisy** distribution \( \mathcal{N}(2, 1.25) \), not the clean one.

> [!PITFALL] DSM learns the noisy score, not the clean one
> At any fixed \( \sigma \), DSM's optimum is \( \nabla\log q_\sigma \). Sampling with a single small \( \sigma \) is accurate but mixes badly; a single large \( \sigma \) mixes well but gives blurry samples. You need the whole ladder of noise levels, which is exactly what diffusion's timestep \( t \) provides.

> [!PITFALL] Step size and noise must match
> Langevin's drift \( \tfrac{\epsilon}{2}\nabla\log p \) and noise \( \sqrt\epsilon\,z \) are tied together. Shrinking the noise "for cleaner samples" without changing the drift turns the sampler into noisy gradient ascent that over-concentrates on modes. NCSN implementations that tune a separate noise scale are making a deliberate quality-diversity trade.

> [!DEEP] Why Langevin works, why DSM equals score matching, and Tweedie's proof
> **Langevin as an SDE.** The update is the Euler-Maruyama discretization of \( dx = \nabla_x\log p(x)\,dt + \sqrt2\,dW_t \) with \( dt = \epsilon/2 \). Its Fokker-Planck equation is \( \partial_t\rho = -\nabla\cdot(\rho\nabla\log p) + \Delta\rho = \nabla\cdot\big(\rho\,\nabla\log(\rho/p)\big) \), which is zero when \( \rho = p \). So \( p \) is the stationary distribution, and the flow is a gradient flow of \( \mathrm{KL}(\rho\|p) \) in Wasserstein space (Jordan, Kinderlehrer, Otto 1998). Discretization bias at finite \( \epsilon \) can be removed by a Metropolis accept/reject step (MALA).
>
> **DSM = explicit score matching + constant.** Expand \( \mathbb{E}_{q_\sigma(\tilde x)}\|s_\theta(\tilde x) - \nabla\log q_\sigma(\tilde x)\|^2 \). The cross term is \( \int q_\sigma(\tilde x)\,s_\theta^\top\nabla\log q_\sigma\,d\tilde x = \int s_\theta^\top\nabla q_\sigma\,d\tilde x \). Since \( q_\sigma(\tilde x) = \int q(\tilde x\mid x)p(x)dx \), \( \nabla q_\sigma = \int p(x)\,q(\tilde x\mid x)\nabla\log q(\tilde x\mid x)dx \), so the cross term equals \( \mathbb{E}_{p(x)q(\tilde x\mid x)}[s_\theta^\top\nabla\log q(\tilde x\mid x)] \). The squared-\( s_\theta \) terms agree, so the two objectives differ by a constant in \( \theta \) (Vincent 2011).
>
> **Tweedie's formula.** \( q_\sigma(\tilde x) = \int \mathcal{N}(\tilde x; x, \sigma^2 I)p(x)dx \). Differentiate: \( \nabla q_\sigma = \int \frac{x - \tilde x}{\sigma^2}\mathcal{N}(\tilde x; x,\sigma^2 I)p(x)dx \). Divide by \( q_\sigma \): \( \nabla\log q_\sigma(\tilde x) = \frac{\mathbb{E}[x\mid\tilde x] - \tilde x}{\sigma^2} \). Rearranged, that is Tweedie (Robbins 1956; Efron 2011). A denoiser trained with MSE is therefore a score estimator, which is why "predict the noise" and "predict the score" are the same task.
>
> **Practical recipe (Song and Ermon 2020, "Improved Techniques for Training Score-Based Generative Models").** Choose \( \sigma_1 \) about as large as the maximum pairwise distance between training points (so the largest level connects all modes); space levels geometrically so consecutive noisy distributions overlap; condition the network on \( \sigma \) by dividing its output by \( \sigma \); keep an EMA of weights. NCSN's discrete ladder becomes the continuous variance-exploding SDE in the SDE lesson, and DDPM's ladder is its variance-preserving cousin.

> [!REMEMBER]
> - Langevin: \( x \leftarrow x + \tfrac\epsilon2\nabla\log p(x) + \sqrt\epsilon\,z \) samples \( p \) using only the score.
> - DSM: regress \( s_\theta(x + \sigma\varepsilon) \) onto \( -\varepsilon/\sigma \); the optimum is the score of the noisy data, and Tweedie turns it into a denoiser.
> - Many noise levels, large to small (annealed Langevin), fix poor mixing and wrong mode weights.

### Check yourself
- Write one Langevin update and say what each term does. :: \( x_{k+1} = x_k + \tfrac\epsilon2\nabla\log p(x_k) + \sqrt\epsilon z_k \): drift climbs log-density, noise keeps the distribution spread correctly.
- What is the DSM regression target for noise level σ? :: \( -(\tilde x - x)/\sigma^2 = -\varepsilon/\sigma \), the score of the Gaussian corruption kernel.
- State Tweedie's formula. :: \( \mathbb{E}[x\mid\tilde x] = \tilde x + \sigma^2\nabla\log q_\sigma(\tilde x) \): the optimal denoiser is the noisy input plus σ² times the score.
- Why does NCSN use many noise levels? :: Large noise makes scores learnable everywhere and connects modes so Langevin mixes with correct weights; small noise recovers detail.

### Flashcards
- Langevin update :: \( x \leftarrow x + \tfrac\epsilon2\nabla_x\log p(x) + \sqrt\epsilon\,z \), \( z\sim\mathcal{N}(0,I) \).
- Denoising score matching (Vincent 2011) :: \( \mathbb{E}\|s_\theta(x+\sigma\varepsilon) + \varepsilon/\sigma\|^2 \); learns the score of the noised data.
- Noise prediction vs score :: \( s_\theta(\tilde x) = -\hat\varepsilon_\theta(\tilde x)/\sigma \).
- Tweedie's formula :: \( \mathbb{E}[x\mid\tilde x] = \tilde x + \sigma^2\nabla\log q_\sigma(\tilde x) \).
- NCSN (Song & Ermon 2019) :: Noise-conditional score network over geometric σ levels, λ(σ) = σ², sampled with annealed Langevin.
- Annealed Langevin step size :: Proportional to \( \sigma_i^2 \) at each level.
- Three problems NCSN fixes :: Undefined score off the data manifold, bad score estimates in low-density regions, slow mixing / wrong mode weights.

# Denoising diffusion (DDPM): add noise, learn to remove it
<!-- mins: 22 | tags: diffusion, DDPM, forward process, noise schedule, epsilon prediction, ELBO, ancestral sampling -->

> [!TLDR]
> A diffusion model destroys data with a fixed recipe of small Gaussian noise steps until only noise is left, then trains a network to undo **one small step at a time**. Ho, Jain and Abbeel ("Denoising Diffusion Probabilistic Models", 2020) showed the whole variational bound collapses to one line: **predict the noise that was added**, a plain regression. Sampling runs the learned denoiser from pure noise back to data over many steps.

> [!DEF] Diffusion model
> A generative model that learns to reverse a fixed, gradual noising process: data is corrupted by many small Gaussian noise steps until it becomes pure noise, and a neural network is trained to undo one step at a time. New samples are made by starting from random noise and applying the learned denoising steps.

> [!DEF] Forward process (noising process)
> In a diffusion model, the fixed, untrained procedure that turns a data point into noise by repeatedly shrinking it slightly and adding a little Gaussian noise, over \( T \) steps.

> [!DEF] Reverse process (denoising process)
> In a diffusion model, the learned procedure that runs the noising steps backwards: starting from pure noise, a network repeatedly predicts and removes a little noise until a clean sample remains.

> [!DEF] Noise schedule
> The list of noise amounts \( \beta_1,\dots,\beta_T \) (or, equivalently, how much of the original signal survives) at each step of a diffusion model's forward process. It controls how fast data is destroyed and strongly affects sample quality.
> *Example:* DDPM's linear schedule raises \( \beta_t \) from 0.0001 to 0.02 over 1,000 steps.

## The problem

Score models (previous lesson) already turned "denoise at many noise levels" into a generator, but the pieces were hand-tuned: a ladder of \( \sigma \)'s, Langevin step sizes, how many steps per level. There was no single objective that said "this is the model of \( p(x) \) and here is its likelihood".

Sohl-Dickstein et al. ("Deep Unsupervised Learning using Nonequilibrium Thermodynamics", 2015) had proposed the principled version: a latent-variable model whose latents are progressively noisier copies of the data, trained with an ELBO. It worked, but samples were weak. DDPM (2020) found the parameterization and loss weighting that made it state of the art.

> [!KEY] One fixed encoder, one learned decoder
> DDPM is a hierarchical VAE with \( T = 1000 \) latent layers where the **encoder is fixed** (add noise) and only the **decoder is learned** (remove noise). Because the encoder is fixed and Gaussian, every term of the ELBO is a closed-form Gaussian KL.

## The intuition

> [!ANALOGY] A drop of ink, filmed backwards
> Drop ink in water and film it. Frame by frame it spreads until the glass is uniformly grey; nobody needs to learn that direction. Played backwards, each frame-to-frame change is tiny and almost predictable: "the ink here came from slightly over there". Learn that tiny reverse change and you can start from grey water and assemble a drop. Diffusion learns the reverse film one frame at a time.

```diagram
{"type":"flow","title":"Forward process q (fixed) and reverse process p_θ (learned)","gap":[132,90],"nodes":[
 {"id":"x0","label":"x₀","sub":"data","col":0,"row":0},
 {"id":"x1","label":"x₁","sub":"a little noise","col":1,"row":0},
 {"id":"xt","label":"x_t","sub":"…","col":2,"row":0,"hl":true},
 {"id":"xT","label":"x_T","sub":"≈ N(0, I)","col":3,"row":0},
 {"id":"n","label":"q(x_t | x₀) jumps straight to any t","kind":"note","col":1.5,"row":1}],
 "edges":[{"from":"x0","to":"x1","label":"q"},{"from":"x1","to":"xt","label":"q"},{"from":"xt","to":"xT","label":"q"},
 {"from":"xT","to":"xt","label":"p_θ","bend":-40,"hl":true},{"from":"xt","to":"x1","label":"p_θ","bend":-40,"hl":true},{"from":"x1","to":"x0","label":"p_θ","bend":-40,"hl":true}],
 "caption":"Training only ever needs the shortcut q(x_t | x₀); sampling walks the learned reverse chain right to left."}
```

## How it works

**Forward process.** Pick a variance schedule \( \beta_1, \dots, \beta_T \) (DDPM: linear from \( 10^{-4} \) to \( 0.02 \), \( T = 1000 \)). Each step shrinks the signal slightly and adds a little noise:

$$
q(x_t \mid x_{t-1}) = \mathcal{N}\!\big(x_t;\ \sqrt{1-\beta_t}\,x_{t-1},\ \beta_t I\big)
$$

Here \( x_t \) is the noisy sample at step \( t \), \( \beta_t \) is that step's noise variance, and \( I \) is the identity (independent noise per pixel). The \( \sqrt{1-\beta_t} \) shrink keeps the total variance at 1 if the data has variance 1: this is the **variance-preserving** design.

> [!DEF] Signal-to-noise ratio (SNR)
> In diffusion, the ratio of how much original-data variance remains in a noisy sample to how much noise variance has been added: \( \bar\alpha_t/(1-\bar\alpha_t) \). High SNR means nearly clean; SNR near 0 means nearly pure noise.

**The closed form.** Write \( \alpha_t = 1 - \beta_t \) and \( \bar\alpha_t = \prod_{s=1}^{t}\alpha_s \). Stacking Gaussian steps gives one Gaussian:

$$
q(x_t \mid x_0) = \mathcal{N}\!\big(x_t;\ \sqrt{\bar\alpha_t}\,x_0,\ (1-\bar\alpha_t) I\big)
\quad\Longleftrightarrow\quad
x_t = \sqrt{\bar\alpha_t}\,x_0 + \sqrt{1-\bar\alpha_t}\,\varepsilon,\ \ \varepsilon \sim \mathcal{N}(0, I)
$$

\( \sqrt{\bar\alpha_t} \) is how much signal survives and \( \sqrt{1-\bar\alpha_t} \) how much noise has accumulated. Their ratio squared, \( \mathrm{SNR}(t) = \bar\alpha_t/(1-\bar\alpha_t) \), is the **signal-to-noise ratio**; it falls monotonically from about \( 10^4 \) at \( t = 1 \) to \( 4\times10^{-5} \) at \( t = 1000 \). Training never simulates the chain: it jumps straight to a random \( t \).

```diagram
{"type":"plot","title":"How much signal survives: ᾱ_t for two schedules (T = 1000)","x":[0,1000],"y":[0,1],"xlabel":"timestep t","ylabel":"ᾱ_t",
 "series":[{"label":"linear β (Ho et al. 2020)","fn":"exp(-(0.0001*x + 0.0199*x*x/2000))"},
 {"label":"cosine (Nichol & Dhariwal 2021)","fn":"(cos((x/1000+0.008)/1.008*PI/2)/cos(0.008/1.008*PI/2))**2","style":"dashed"}],
 "marks":[{"x":500,"label":"t = 500"}],
 "caption":"The linear schedule destroys signal early: ᾱ = 0.08 at t = 500, so the last few hundred steps are nearly pure noise. The cosine schedule spends steps more evenly."}
```

**The reverse step we want.** Given a clean \( x_0 \), the step backwards is also Gaussian (Bayes' rule on Gaussians):

$$
q(x_{t-1} \mid x_t, x_0) = \mathcal{N}\big(x_{t-1};\ \tilde\mu_t,\ \tilde\beta_t I\big),\quad
\tilde\mu_t = \frac{\sqrt{\bar\alpha_{t-1}}\,\beta_t}{1-\bar\alpha_t}\,x_0 + \frac{\sqrt{\alpha_t}\,(1-\bar\alpha_{t-1})}{1-\bar\alpha_t}\,x_t,\quad
\tilde\beta_t = \frac{1-\bar\alpha_{t-1}}{1-\bar\alpha_t}\,\beta_t
$$

The posterior mean \( \tilde\mu_t \) is a weighted blend of the clean image and the current noisy one; \( \tilde\beta_t \) is its variance. At sampling time we do not know \( x_0 \), so a network must stand in for it.

**The noise-prediction parameterization.** Substitute \( x_0 = (x_t - \sqrt{1-\bar\alpha_t}\,\varepsilon)/\sqrt{\bar\alpha_t} \) into \( \tilde\mu_t \) and simplify:

$$
\tilde\mu_t = \frac{1}{\sqrt{\alpha_t}}\Big(x_t - \frac{\beta_t}{\sqrt{1-\bar\alpha_t}}\,\varepsilon\Big)
\qquad\Rightarrow\qquad
\mu_\theta(x_t, t) = \frac{1}{\sqrt{\alpha_t}}\Big(x_t - \frac{\beta_t}{\sqrt{1-\bar\alpha_t}}\,\varepsilon_\theta(x_t, t)\Big)
$$

So the network \( \varepsilon_\theta(x_t, t) \) only has to guess **which noise was added**. The ELBO's per-step KL becomes a weighted squared error on that guess, and DDPM drops the weights:

$$
\mathcal{L}_{\text{simple}}(\theta) = \mathbb{E}_{x_0,\ t \sim \mathcal{U}\{1..T\},\ \varepsilon \sim \mathcal{N}(0,I)}
\Big\|\ \varepsilon - \varepsilon_\theta\big(\sqrt{\bar\alpha_t}\,x_0 + \sqrt{1-\bar\alpha_t}\,\varepsilon,\ t\big)\Big\|^2
$$

> [!KEY] Training is four lines
> Sample a data point, a timestep and a noise vector; build \( x_t \) in one shot; ask the network for the noise; take the squared error. No adversary, no sampling during training, no normalizing constant.

**Sampling (ancestral).** Start from \( x_T \sim \mathcal{N}(0, I) \) and for \( t = T, \dots, 1 \):

$$
x_{t-1} = \frac{1}{\sqrt{\alpha_t}}\Big(x_t - \frac{\beta_t}{\sqrt{1-\bar\alpha_t}}\,\varepsilon_\theta(x_t, t)\Big) + \sigma_t\, z,\qquad z \sim \mathcal{N}(0, I)
$$

with \( z = 0 \) at the last step and \( \sigma_t^2 = \beta_t \) or \( \tilde\beta_t \) (Ho et al. found both work equally well; they are the exact choices when the data is pure noise and when it is a single point, respectively). That is 1,000 network evaluations per sample, which the next lessons cut to 1 to 50.

```diagram
{"type":"plot","title":"DDPM sampling: 6 paths, data 0.7·N(−1, 0.15²) + 0.3·N(1.5, 0.15²)","x":[0,1000],"y":[-3,3],"xlabel":"timestep t (sampling runs right to left)","ylabel":"x_t","series":[{"kind":"line","points":[[1000,0.35]]},{"kind":"line","points":[[1000,0.82]]},{"kind":"line","points":[[1000,0.33]]},{"kind":"line","points":[[1000,-1.3]]},{"kind":"line","points":[[1000,0.91]]},{"kind":"line","points":[[1000,0.45]]}],"marks":[{"y":-1,"label":"mode −1"},{"y":1.5,"label":"mode +1.5"}],"steps":[{"series":[{"kind":"line","points":[[1000,0.35]]},{"kind":"line","points":[[1000,0.82]]},{"kind":"line","points":[[1000,0.33]]},{"kind":"line","points":[[1000,-1.3]]},{"kind":"line","points":[[1000,0.91]]},{"kind":"line","points":[[1000,0.45]]}],"note":"t = 1000: six samples start as pure noise, x_T ~ N(0, 1)."},{"series":[{"kind":"line","points":[[1000,0.35],[950,-0.4],[900,-0.69],[850,-0.93],[800,-0.55],[750,-0.65],[700,-0.72]]},{"kind":"line","points":[[1000,0.82],[950,-0.66],[900,0.4],[850,0.06],[800,-0.68],[750,-0.91],[700,-0.31]]},{"kind":"line","points":[[1000,0.33],[950,-2.5],[900,-2.39],[850,-1.76],[800,-1.62],[750,-0.67],[700,-0.95]]},{"kind":"line","points":[[1000,-1.3],[950,0.63],[900,1.66],[850,1.38],[800,0.54],[750,-0.27],[700,-0.1]]},{"kind":"line","points":[[1000,0.91],[950,0.86],[900,1.56],[850,0.04],[800,0.8],[750,1.0],[700,1.33]]},{"kind":"line","points":[[1000,0.45],[950,-0.97],[900,-1.33],[850,-1.84],[800,-2.18],[750,-0.95],[700,0.19]]}],"note":"t = 700: only 8% of the signal survives (√ᾱ = 0.08), so the paths wander like random walks."},{"series":[{"kind":"line","points":[[1000,0.35],[950,-0.4],[900,-0.69],[850,-0.93],[800,-0.55],[750,-0.65],[700,-0.72],[650,0.64],[600,-0.25],[550,-0.19],[500,0.76],[450,0.96],[400,0.27]]},{"kind":"line","points":[[1000,0.82],[950,-0.66],[900,0.4],[850,0.06],[800,-0.68],[750,-0.91],[700,-0.31],[650,-0.02],[600,0.15],[550,0.58],[500,0.15],[450,-0.89],[400,-1.19]]},{"kind":"line","points":[[1000,0.33],[950,-2.5],[900,-2.39],[850,-1.76],[800,-1.62],[750,-0.67],[700,-0.95],[650,-1.0],[600,-1.21],[550,-0.2],[500,0.07],[450,-0.92],[400,-1.27]]},{"kind":"line","points":[[1000,-1.3],[950,0.63],[900,1.66],[850,1.38],[800,0.54],[750,-0.27],[700,-0.1],[650,-0.17],[600,-0.52],[550,0.15],[500,0.09],[450,0.46],[400,1.38]]},{"kind":"line","points":[[1000,0.91],[950,0.86],[900,1.56],[850,0.04],[800,0.8],[750,1.0],[700,1.33],[650,1.85],[600,1.3],[550,1.11],[500,1.27],[450,1.9],[400,1.79]]},{"kind":"line","points":[[1000,0.45],[950,-0.97],[900,-1.33],[850,-1.84],[800,-2.18],[750,-0.95],[700,0.19],[650,1.29],[600,1.02],[550,0.34],[500,-0.32],[450,0.09],[400,-1.44]]}],"note":"t = 400: √ᾱ = 0.44; five paths hover near a mode, one still sits in the gap."},{"series":[{"kind":"line","points":[[1000,0.35],[950,-0.4],[900,-0.69],[850,-0.93],[800,-0.55],[750,-0.65],[700,-0.72],[650,0.64],[600,-0.25],[550,-0.19],[500,0.76],[450,0.96],[400,0.27],[350,-0.44],[300,-0.31],[250,-0.11],[200,-0.46]]},{"kind":"line","points":[[1000,0.82],[950,-0.66],[900,0.4],[850,0.06],[800,-0.68],[750,-0.91],[700,-0.31],[650,-0.02],[600,0.15],[550,0.58],[500,0.15],[450,-0.89],[400,-1.19],[350,-0.55],[300,-0.47],[250,-1.51],[200,-1.11]]},{"kind":"line","points":[[1000,0.33],[950,-2.5],[900,-2.39],[850,-1.76],[800,-1.62],[750,-0.67],[700,-0.95],[650,-1.0],[600,-1.21],[550,-0.2],[500,0.07],[450,-0.92],[400,-1.27],[350,-1.12],[300,-0.98],[250,-0.48],[200,-0.21]]},{"kind":"line","points":[[1000,-1.3],[950,0.63],[900,1.66],[850,1.38],[800,0.54],[750,-0.27],[700,-0.1],[650,-0.17],[600,-0.52],[550,0.15],[500,0.09],[450,0.46],[400,1.38],[350,1.47],[300,1.34],[250,1.64],[200,1.0]]},{"kind":"line","points":[[1000,0.91],[950,0.86],[900,1.56],[850,0.04],[800,0.8],[750,1.0],[700,1.33],[650,1.85],[600,1.3],[550,1.11],[500,1.27],[450,1.9],[400,1.79],[350,0.71],[300,0.91],[250,0.54],[200,0.28]]},{"kind":"line","points":[[1000,0.45],[950,-0.97],[900,-1.33],[850,-1.84],[800,-2.18],[750,-0.95],[700,0.19],[650,1.29],[600,1.02],[550,0.34],[500,-0.32],[450,0.09],[400,-1.44],[350,-1.11],[300,-1.33],[250,-1.2],[200,-1.46]]}],"note":"t = 200: noise std is still 0.6, so a path near 0.3 can still end at +1.5; decisions firm up late."},{"series":[{"kind":"line","points":[[1000,0.35],[950,-0.4],[900,-0.69],[850,-0.93],[800,-0.55],[750,-0.65],[700,-0.72],[650,0.64],[600,-0.25],[550,-0.19],[500,0.76],[450,0.96],[400,0.27],[350,-0.44],[300,-0.31],[250,-0.11],[200,-0.46],[150,-1.66],[100,-1.13],[50,-0.67],[0,-0.74]]},{"kind":"line","points":[[1000,0.82],[950,-0.66],[900,0.4],[850,0.06],[800,-0.68],[750,-0.91],[700,-0.31],[650,-0.02],[600,0.15],[550,0.58],[500,0.15],[450,-0.89],[400,-1.19],[350,-0.55],[300,-0.47],[250,-1.51],[200,-1.11],[150,-1.77],[100,-1.55],[50,-1.6],[0,-1.24]]},{"kind":"line","points":[[1000,0.33],[950,-2.5],[900,-2.39],[850,-1.76],[800,-1.62],[750,-0.67],[700,-0.95],[650,-1.0],[600,-1.21],[550,-0.2],[500,0.07],[450,-0.92],[400,-1.27],[350,-1.12],[300,-0.98],[250,-0.48],[200,-0.21],[150,-0.53],[100,-0.92],[50,-0.91],[0,-0.93]]},{"kind":"line","points":[[1000,-1.3],[950,0.63],[900,1.66],[850,1.38],[800,0.54],[750,-0.27],[700,-0.1],[650,-0.17],[600,-0.52],[550,0.15],[500,0.09],[450,0.46],[400,1.38],[350,1.47],[300,1.34],[250,1.64],[200,1.0],[150,1.39],[100,1.29],[50,1.58],[0,1.49]]},{"kind":"line","points":[[1000,0.91],[950,0.86],[900,1.56],[850,0.04],[800,0.8],[750,1.0],[700,1.33],[650,1.85],[600,1.3],[550,1.11],[500,1.27],[450,1.9],[400,1.79],[350,0.71],[300,0.91],[250,0.54],[200,0.28],[150,0.27],[100,0.96],[50,1.51],[0,1.59]]},{"kind":"line","points":[[1000,0.45],[950,-0.97],[900,-1.33],[850,-1.84],[800,-2.18],[750,-0.95],[700,0.19],[650,1.29],[600,1.02],[550,0.34],[500,-0.32],[450,0.09],[400,-1.44],[350,-1.11],[300,-1.33],[250,-1.2],[200,-1.46],[150,-2.02],[100,-1.29],[50,-1.25],[0,-1.1]]}],"note":"t = 0: four samples near −1 and two near +1.5, matching the 70/30 split."}],"caption":"Each step removes predicted noise and adds a little fresh noise; the end points reproduce the mode weights."}
```

## Worked example

1-D, one data point \( x_0 = 2.0 \). Take a step with \( \bar\alpha_t = 0.64 \) and \( \beta_t = 0.04 \), so \( \alpha_t = 0.96 \) and \( \bar\alpha_{t-1} = 0.64/0.96 = 0.667 \).

1. **Noise it.** Draw \( \varepsilon = -0.5 \). Then \( x_t = 0.8 \times 2.0 + 0.6 \times (-0.5) = 1.6 - 0.3 = 1.3 \). The training target is \( \varepsilon = -0.5 \).
2. **A perfect network** outputs \( \hat\varepsilon = -0.5 \). Its implied clean guess is \( \hat x_0 = (1.3 - 0.6 \times (-0.5))/0.8 = 2.0 \). Correct.
3. **Posterior mean, blend form.** Coefficients: \( \sqrt{0.667}\times0.04/0.36 = 0.0907 \) on \( x_0 \), and \( \sqrt{0.96}\times0.333/0.36 = 0.9072 \) on \( x_t \). So \( \tilde\mu = 0.0907\times2.0 + 0.9072\times1.3 = 1.361 \).
4. **Same thing, noise form.** \( (1.3 - \tfrac{0.04}{0.6}\times(-0.5))/\sqrt{0.96} = 1.3333/0.9798 = 1.361 \). The two parameterizations agree, as they must.
5. **Sample.** \( \tilde\beta = 0.333/0.36\times0.04 = 0.0370 \), so \( \sigma = 0.192 \). With \( z = 0.5 \): \( x_{t-1} = 1.361 + 0.096 = 1.457 \). One small step from 1.3 back toward 2.0, plus fresh jitter.

> [!TRY] Train a 1-D DDPM by least squares and sample it
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> T = 1000
> beta = np.linspace(1e-4, 0.02, T)            # Ho et al. (2020) linear schedule beta_1..beta_T
> alpha = 1 - beta
> abar = np.cumprod(alpha)                     # abar[t-1] = alpha_1 * ... * alpha_t
>
> # 1) Closed form: 500 small noising steps == one Gaussian jump
> x = np.full(200_000, 2.0)
> for t in range(500):
>     x = np.sqrt(alpha[t]) * x + np.sqrt(beta[t]) * rng.standard_normal(x.shape)
> print(f"500 chained steps: mean={x.mean():.3f} var={x.var():.3f}")
> print(f"closed form      : mean={2*np.sqrt(abar[499]):.3f} var={1-abar[499]:.3f}")
>
> # 2) Train eps_theta(x_t, t) with L_simple. The "network": one linear model on RBF features of x
> #    per block of 10 timesteps (100 blocks). Training is plain least-squares regression onto eps.
> def data(n):                                  # 70% near -1, 30% near +1.5
>     return np.where(rng.random(n) < 0.7, rng.normal(-1.0, 0.15, n), rng.normal(1.5, 0.15, n))
> cx = np.linspace(-4, 4, 41)
> def feats(x):                                 # (N, 43): 41 bumps + linear term + bias
>     bumps = np.exp(-(x[:, None] - cx) ** 2 / (2 * 0.2 ** 2))       # local detail
>     return np.hstack([bumps, x[:, None], np.ones((x.size, 1))])   # linear part extrapolates safely
> W = np.zeros((100, cx.size + 2))
> for blk in range(100):
>     n = 10_000
>     x0 = data(n)
>     t = rng.integers(10 * blk + 1, 10 * blk + 11, n)                 # t in this block
>     eps = rng.standard_normal(n)
>     xt = np.sqrt(abar[t - 1]) * x0 + np.sqrt(1 - abar[t - 1]) * eps  # one-shot noising
>     F = feats(xt)
>     W[blk] = np.linalg.solve(F.T @ F + 1e-3 * np.eye(cx.size + 2), F.T @ eps)  # min ||F w - eps||^2
>
> # 3) Ancestral sampling (Algorithm 2 in Ho et al. 2020), sigma_t^2 = beta_t
> x = rng.standard_normal(10_000)               # x_T ~ N(0, 1)
> for t in range(T, 0, -1):
>     eps_hat = feats(x) @ W[(t - 1) // 10]
>     mean = (x - beta[t - 1] / np.sqrt(1 - abar[t - 1]) * eps_hat) / np.sqrt(alpha[t - 1])
>     x = mean + (np.sqrt(beta[t - 1]) * rng.standard_normal(x.size) if t > 1 else 0.0)
> r = x > 0.25
> print(f"right-mode fraction {r.mean():.2f} (true 0.30)")
> print(f"mode means {x[~r].mean():+.2f} {x[r].mean():+.2f} (true -1.00 +1.50); stds {x[~r].std():.2f} {x[r].std():.2f} (true 0.15)")
> ```
> Expected: the chain and the closed form agree (mean 0.56, variance 0.92), and sampling recovers the 30% weight, both means and the 0.15 widths. Remove the linear feature and watch samples that start beyond ±4 explode: the denoiser must be sensible everywhere the sampler can wander.

> [!PITFALL] "The network predicts the clean image"
> In DDPM it predicts the **noise**. The three common targets, \( \varepsilon \), \( x_0 \) and velocity \( v = \sqrt{\bar\alpha_t}\,\varepsilon - \sqrt{1-\bar\alpha_t}\,x_0 \), are interchangeable given \( x_t \), but they weight errors differently across noise levels. \( \varepsilon \)-prediction is poor at very high noise (predicting noise from almost pure noise is trivial, so \( x_0 \) error is amplified); \( v \)-prediction (Salimans and Ho, 2022) is balanced.

> [!PITFALL] Noise schedules that never reach pure noise
> With the linear schedule \( \bar\alpha_T \approx 4\times10^{-5} \), not 0, and Stable Diffusion's schedule leaves \( \sqrt{\bar\alpha_T} \approx 0.07 \). Training always sees a little signal at \( t = T \), but sampling starts from pure noise: a train-test mismatch. Lin et al. ("Common Diffusion Noise Schedules and Sample Steps are Flawed", 2024) showed it is why SD 1.x/2.x could not make very dark or very bright images, and fixed it with zero terminal SNR plus \( v \)-prediction.

> [!DEEP] The full derivation: closed form, posterior, ELBO, and why the weights were dropped
> **1. Closed form.** \( x_t = \sqrt{\alpha_t}x_{t-1} + \sqrt{1-\alpha_t}\,\varepsilon_t \). Substitute \( x_{t-1} = \sqrt{\alpha_{t-1}}x_{t-2} + \sqrt{1-\alpha_{t-1}}\,\varepsilon_{t-1} \): \( x_t = \sqrt{\alpha_t\alpha_{t-1}}x_{t-2} + \sqrt{\alpha_t(1-\alpha_{t-1})}\,\varepsilon_{t-1} + \sqrt{1-\alpha_t}\,\varepsilon_t \). The two independent noises sum to one Gaussian with variance \( \alpha_t - \alpha_t\alpha_{t-1} + 1 - \alpha_t = 1 - \alpha_t\alpha_{t-1} \). Induction gives \( x_t = \sqrt{\bar\alpha_t}x_0 + \sqrt{1-\bar\alpha_t}\,\varepsilon \).
>
> **2. Posterior.** By Bayes, \( q(x_{t-1}\mid x_t, x_0) \propto q(x_t\mid x_{t-1})\,q(x_{t-1}\mid x_0) \) (Markov property). In the exponent, collect terms in \( x_{t-1} \): precision \( \alpha_t/\beta_t + 1/(1-\bar\alpha_{t-1}) = (1-\bar\alpha_t)/(\beta_t(1-\bar\alpha_{t-1})) \), giving \( \tilde\beta_t \); linear coefficient \( \sqrt{\alpha_t}x_t/\beta_t + \sqrt{\bar\alpha_{t-1}}x_0/(1-\bar\alpha_{t-1}) \); multiply by \( \tilde\beta_t \) to get \( \tilde\mu_t \). This is "complete the square".
>
> **3. ELBO.** With latents \( x_{1:T} \) and encoder \( q(x_{1:T}\mid x_0) \), the usual bound \( -\log p_\theta(x_0) \le \mathbb{E}_q[-\log p_\theta(x_{0:T}) + \log q(x_{1:T}\mid x_0)] \) rearranges (rewrite \( q(x_t\mid x_{t-1}) \) via Bayes as \( q(x_{t-1}\mid x_t,x_0)\,q(x_t\mid x_0)/q(x_{t-1}\mid x_0) \), and the ratios telescope) into
> \( L = \underbrace{\mathrm{KL}(q(x_T\mid x_0)\,\|\,p(x_T))}_{L_T\text{, no parameters}} + \sum_{t=2}^{T}\underbrace{\mathbb{E}_q\,\mathrm{KL}(q(x_{t-1}\mid x_t,x_0)\,\|\,p_\theta(x_{t-1}\mid x_t))}_{L_{t-1}} \underbrace{- \mathbb{E}_q\log p_\theta(x_0\mid x_1)}_{L_0} \).
>
> **4. Each KL is an MSE.** Two Gaussians with the same fixed variance \( \sigma_t^2 I \): \( L_{t-1} = \frac{1}{2\sigma_t^2}\|\tilde\mu_t - \mu_\theta\|^2 + C \). Plug in both noise forms of the mean: \( \tilde\mu_t - \mu_\theta = \frac{\beta_t}{\sqrt{\alpha_t}\sqrt{1-\bar\alpha_t}}(\varepsilon_\theta - \varepsilon) \), so \( L_{t-1} = \frac{\beta_t^2}{2\sigma_t^2\alpha_t(1-\bar\alpha_t)}\|\varepsilon - \varepsilon_\theta\|^2 \). DDPM sets this weight to 1. The true ELBO weight is large at small \( t \) (low noise), so dropping it **down-weights easy, imperceptible fine-detail steps** and spends capacity on the perceptually important middle noise levels. Result: better FID, slightly worse likelihood. Ho et al. reported FID 3.17 on CIFAR-10.
>
> **5. It is denoising score matching.** Since \( \nabla_{x_t}\log q(x_t\mid x_0) = -\varepsilon/\sqrt{1-\bar\alpha_t} \), the optimal network satisfies \( \varepsilon_\theta^\star(x_t,t) = -\sqrt{1-\bar\alpha_t}\,\nabla_{x_t}\log q_t(x_t) \). \( \mathcal{L}_{\text{simple}} \) is NCSN's loss with \( \lambda(t) = 1-\bar\alpha_t \), and the sampler is annealed Langevin with exactly one step per level and a principled step size. The SDE lesson makes this unification exact.
>
> **6. Weighting is the real design knob.** Kingma, Salimans, Poole and Ho ("Variational Diffusion Models", 2021) showed that in continuous time the ELBO depends on the schedule only through its SNR endpoints, and every loss is \( \int w(\lambda)\,\|\varepsilon - \hat\varepsilon\|^2\,d\lambda \) with \( \lambda = \log\mathrm{SNR} \). Kingma and Gao (2023) showed common weightings are ELBOs with data augmentation. Practical descendants: learned variances (Nichol and Dhariwal, "Improved DDPM", 2021) for fewer-step sampling with likelihood, Min-SNR-\( \gamma \) weighting (Hang et al., 2023) to stop low-noise steps dominating gradients, and EDM's log-normal noise sampling (Karras et al., 2022).

> [!REMEMBER]
> - Forward: \( x_t = \sqrt{\bar\alpha_t}\,x_0 + \sqrt{1-\bar\alpha_t}\,\varepsilon \), one shot to any \( t \); SNR \( = \bar\alpha_t/(1-\bar\alpha_t) \) decreases with \( t \).
> - Loss: \( \|\varepsilon - \varepsilon_\theta(x_t, t)\|^2 \), the ELBO with its per-step weights dropped; the optimum is a scaled score.
> - Sample: \( x_{t-1} = \frac{1}{\sqrt{\alpha_t}}(x_t - \frac{\beta_t}{\sqrt{1-\bar\alpha_t}}\varepsilon_\theta) + \sigma_t z \), for \( T \) steps.

### Check yourself
- Why can training skip simulating the forward chain? :: Gaussian steps compose: \( q(x_t\mid x_0) = \mathcal{N}(\sqrt{\bar\alpha_t}x_0, (1-\bar\alpha_t)I) \), so any \( x_t \) is one noise draw away from \( x_0 \).
- With \( \bar\alpha_t = 0.36 \), \( x_0 = 1 \), \( \varepsilon = 0.5 \), what is \( x_t \) and the training target? :: \( x_t = 0.6\times1 + 0.8\times0.5 = 1.0 \); the target is \( \varepsilon = 0.5 \).
- What does DDPM's \( \mathcal{L}_{\text{simple}} \) change relative to the true ELBO? :: It drops the per-timestep weight \( \beta_t^2/(2\sigma_t^2\alpha_t(1-\bar\alpha_t)) \), down-weighting low-noise steps; better samples, slightly worse likelihood.
- How is the optimal noise predictor related to the score? :: \( \varepsilon^\star(x_t,t) = -\sqrt{1-\bar\alpha_t}\,\nabla_{x_t}\log q_t(x_t) \).
- Why does a schedule with \( \bar\alpha_T > 0 \) cause problems? :: Training never sees pure noise at \( t = T \) but sampling starts from it, which biases images toward mid-brightness (Lin et al. 2024).

### Flashcards
- DDPM paper :: Ho, Jain, Abbeel, "Denoising Diffusion Probabilistic Models" (2020); built on Sohl-Dickstein et al. (2015).
- Forward step :: \( q(x_t\mid x_{t-1}) = \mathcal{N}(\sqrt{1-\beta_t}\,x_{t-1}, \beta_t I) \), linear \( \beta \) from \( 10^{-4} \) to 0.02, \( T = 1000 \).
- Closed-form noising :: \( x_t = \sqrt{\bar\alpha_t}\,x_0 + \sqrt{1-\bar\alpha_t}\,\varepsilon \), \( \bar\alpha_t = \prod_s(1-\beta_s) \).
- \( \mathcal{L}_{\text{simple}} \) :: \( \mathbb{E}\|\varepsilon - \varepsilon_\theta(x_t, t)\|^2 \) with \( t \) uniform.
- Reverse mean from \( \varepsilon_\theta \) :: \( \mu_\theta = \frac{1}{\sqrt{\alpha_t}}\big(x_t - \frac{\beta_t}{\sqrt{1-\bar\alpha_t}}\varepsilon_\theta\big) \).
- SNR(t) :: \( \bar\alpha_t/(1-\bar\alpha_t) \); in continuous time the ELBO depends on the schedule only through its endpoints (VDM 2021).
- v-prediction :: \( v = \sqrt{\bar\alpha_t}\,\varepsilon - \sqrt{1-\bar\alpha_t}\,x_0 \) (Salimans & Ho 2022); balanced across noise levels.
- Cosine schedule :: Nichol & Dhariwal (2021); destroys signal more evenly than linear β.

# The SDE view of diffusion and the probability-flow ODE
<!-- mins: 20 | tags: diffusion, SDE, Fokker-Planck, reverse-time SDE, probability flow ODE, VP, VE, likelihood -->

> [!TLDR]
> Let the number of noise steps go to infinity and both DDPM and NCSN become **stochastic differential equations** that gradually turn data into noise. Song et al. ("Score-Based Generative Modeling through Stochastic Differential Equations", ICLR 2021) showed that each such SDE has a **reverse-time SDE** that needs only the score, and a **deterministic ODE with exactly the same marginals**, the probability-flow ODE. The ODE gives exact likelihoods, a reversible data-to-noise encoder, and access to fast numerical solvers.

> [!DEF] Ordinary differential equation (ODE)
> An equation that gives the rate of change of a quantity as a function of its current value and time, \( dx/dt = v(x, t) \). Starting from a given point, following it (numerically, in small steps) traces one fixed, deterministic path.

> [!DEF] Stochastic differential equation (SDE)
> An ODE with a random kick added at every instant: \( dx = f(x,t)\,dt + g(t)\,dW_t \), where \( f \) is a deterministic push (the drift), \( g \) sets the noise strength and \( dW_t \) is a tiny Gaussian random increment. The same starting point gives a different random path each run.

> [!DEF] Reverse-time SDE
> The SDE that runs a diffusion process backwards in time, from noise to data. For a forward SDE it exists in closed form and needs only one unknown ingredient, the score of the noisy data at each time.

> [!DEF] Probability-flow ODE (PF-ODE)
> A deterministic ODE, derived from a diffusion SDE, whose moving cloud of points has exactly the same distribution at every time as the SDE's, even though each individual point follows a smooth, noise-free path. It turns diffusion sampling into ODE solving and makes the noise-to-data map invertible.

## The problem

By now we have two "noise then denoise" recipes that look different: NCSN adds noise without shrinking (\( x + \sigma\varepsilon \)), DDPM shrinks then adds (\( \sqrt{\bar\alpha}\,x + \sqrt{1-\bar\alpha}\,\varepsilon \)). Both use a fixed discrete ladder chosen at training time, and both sample stochastically in hundreds of steps.

We want one framework that explains both, lets us pick the number and placement of steps **after** training, and gives a real likelihood \( \log p_\theta(x) \).

## The intuition

> [!ANALOGY] A crowd versus a fluid
> Picture the data distribution as a crowd of particles. The SDE moves each particle with a small push plus random jostling; the **ODE** moves the same crowd like a smoothly flowing liquid, each particle on a fixed streamline. Watched from above, the two crowds have the **same density at every moment**, even though individual particles take different routes. Densities are all a generative model needs.

```diagram
{"type":"plot","title":"Same 5 noise draws, two samplers (VP, data 0.7·N(−1) + 0.3·N(1.5))","x":[0,1],"y":[-3,3],"xlabel":"time t (sampling runs from t = 1 to t = 0)","ylabel":"x_t","series":[{"kind":"line","points":[[1.0,-0.8],[0.95,-1.19],[0.9,-1.58],[0.85,0.72],[0.8,0.71],[0.75,0.56],[0.7,0.64],[0.65,-0.18],[0.6,1.24],[0.55,0.33],[0.5,0.73],[0.45,0.42],[0.4,0.38],[0.35,0.31],[0.3,-0.38],[0.25,-0.26],[0.2,-0.08],[0.15,-0.67],[0.1,-1.37],[0.05,-1.26],[0.0,-1.16]],"label":"reverse SDE"},{"kind":"line","points":[[1.0,0.24],[0.95,0.5],[0.9,2.02],[0.85,1.81],[0.8,0.39],[0.75,0.59],[0.7,0.06],[0.65,-0.76],[0.6,-0.83],[0.55,-1.62],[0.5,-0.54],[0.45,-0.61],[0.4,-0.51],[0.35,-0.32],[0.3,0.05],[0.25,0.13],[0.2,1.09],[0.15,1.35],[0.1,1.55],[0.05,1.79],[0.0,1.66]]},{"kind":"line","points":[[1.0,-1.66],[0.95,-0.97],[0.9,-0.97],[0.85,-0.79],[0.8,-1.82],[0.75,-2.16],[0.7,-1.1],[0.65,-1.07],[0.6,-0.74],[0.55,-0.39],[0.5,-0.01],[0.45,-1.2],[0.4,-0.63],[0.35,-1.11],[0.3,-1.48],[0.25,-1.53],[0.2,-1.01],[0.15,-0.67],[0.1,-0.87],[0.05,-1.08],[0.0,-1.05]]},{"kind":"line","points":[[1.0,0.66],[0.95,-0.19],[0.9,-0.29],[0.85,-0.89],[0.8,0.44],[0.75,1.25],[0.7,2.1],[0.65,2.05],[0.6,2.46],[0.55,1.91],[0.5,1.36],[0.45,0.85],[0.4,-0.09],[0.35,-1.08],[0.3,-0.64],[0.25,-0.79],[0.2,-0.95],[0.15,-0.48],[0.1,-0.89],[0.05,-0.86],[0.0,-1.1]]},{"kind":"line","points":[[1.0,1.14],[0.95,1.26],[0.9,0.58],[0.85,-0.49],[0.8,0.27],[0.75,-0.58],[0.7,0.48],[0.65,0.5],[0.6,-0.06],[0.55,0.46],[0.5,0.76],[0.45,-0.15],[0.4,-0.22],[0.35,-1.46],[0.3,-1.3],[0.25,-1.2],[0.2,-0.78],[0.15,-0.46],[0.1,-0.59],[0.05,-1.03],[0.0,-0.99]]}],"marks":[{"y":-1},{"y":1.5}],"steps":[{"series":[{"kind":"line","points":[[1.0,-0.8],[0.95,-1.19],[0.9,-1.58],[0.85,0.72],[0.8,0.71],[0.75,0.56],[0.7,0.64],[0.65,-0.18],[0.6,1.24],[0.55,0.33],[0.5,0.73],[0.45,0.42],[0.4,0.38],[0.35,0.31],[0.3,-0.38],[0.25,-0.26],[0.2,-0.08],[0.15,-0.67],[0.1,-1.37],[0.05,-1.26],[0.0,-1.16]],"label":"reverse SDE"},{"kind":"line","points":[[1.0,0.24],[0.95,0.5],[0.9,2.02],[0.85,1.81],[0.8,0.39],[0.75,0.59],[0.7,0.06],[0.65,-0.76],[0.6,-0.83],[0.55,-1.62],[0.5,-0.54],[0.45,-0.61],[0.4,-0.51],[0.35,-0.32],[0.3,0.05],[0.25,0.13],[0.2,1.09],[0.15,1.35],[0.1,1.55],[0.05,1.79],[0.0,1.66]]},{"kind":"line","points":[[1.0,-1.66],[0.95,-0.97],[0.9,-0.97],[0.85,-0.79],[0.8,-1.82],[0.75,-2.16],[0.7,-1.1],[0.65,-1.07],[0.6,-0.74],[0.55,-0.39],[0.5,-0.01],[0.45,-1.2],[0.4,-0.63],[0.35,-1.11],[0.3,-1.48],[0.25,-1.53],[0.2,-1.01],[0.15,-0.67],[0.1,-0.87],[0.05,-1.08],[0.0,-1.05]]},{"kind":"line","points":[[1.0,0.66],[0.95,-0.19],[0.9,-0.29],[0.85,-0.89],[0.8,0.44],[0.75,1.25],[0.7,2.1],[0.65,2.05],[0.6,2.46],[0.55,1.91],[0.5,1.36],[0.45,0.85],[0.4,-0.09],[0.35,-1.08],[0.3,-0.64],[0.25,-0.79],[0.2,-0.95],[0.15,-0.48],[0.1,-0.89],[0.05,-0.86],[0.0,-1.1]]},{"kind":"line","points":[[1.0,1.14],[0.95,1.26],[0.9,0.58],[0.85,-0.49],[0.8,0.27],[0.75,-0.58],[0.7,0.48],[0.65,0.5],[0.6,-0.06],[0.55,0.46],[0.5,0.76],[0.45,-0.15],[0.4,-0.22],[0.35,-1.46],[0.3,-1.3],[0.25,-1.2],[0.2,-0.78],[0.15,-0.46],[0.1,-0.59],[0.05,-1.03],[0.0,-0.99]]}],"note":"Reverse SDE: each path jitters, and the same start can end in either mode on a different run."},{"series":[{"kind":"line","points":[[1.0,-0.8],[0.95,-0.8],[0.9,-0.81],[0.85,-0.81],[0.8,-0.81],[0.75,-0.82],[0.7,-0.82],[0.65,-0.83],[0.6,-0.85],[0.55,-0.86],[0.5,-0.88],[0.45,-0.91],[0.4,-0.95],[0.35,-0.99],[0.3,-1.04],[0.25,-1.09],[0.2,-1.12],[0.15,-1.14],[0.1,-1.13],[0.05,-1.1],[0.0,-1.08]],"label":"probability-flow ODE","style":"dashed"},{"kind":"line","points":[[1.0,0.24],[0.95,0.24],[0.9,0.24],[0.85,0.24],[0.8,0.23],[0.75,0.23],[0.7,0.22],[0.65,0.22],[0.6,0.2],[0.55,0.19],[0.5,0.17],[0.45,0.15],[0.4,0.12],[0.35,0.08],[0.3,0.03],[0.25,-0.05],[0.2,-0.19],[0.15,-0.38],[0.1,-0.58],[0.05,-0.75],[0.0,-0.84]],"style":"dashed"},{"kind":"line","points":[[1.0,-1.66],[0.95,-1.66],[0.9,-1.66],[0.85,-1.66],[0.8,-1.67],[0.75,-1.67],[0.7,-1.68],[0.65,-1.69],[0.6,-1.7],[0.55,-1.72],[0.5,-1.74],[0.45,-1.76],[0.4,-1.78],[0.35,-1.79],[0.3,-1.79],[0.25,-1.76],[0.2,-1.69],[0.15,-1.6],[0.1,-1.47],[0.05,-1.32],[0.0,-1.22]],"style":"dashed"},{"kind":"line","points":[[1.0,0.66],[0.95,0.66],[0.9,0.65],[0.85,0.65],[0.8,0.65],[0.75,0.64],[0.7,0.64],[0.65,0.63],[0.6,0.62],[0.55,0.61],[0.5,0.59],[0.45,0.58],[0.4,0.56],[0.35,0.55],[0.3,0.54],[0.25,0.56],[0.2,0.64],[0.15,0.83],[0.1,1.05],[0.05,1.24],[0.0,1.34]],"style":"dashed"},{"kind":"line","points":[[1.0,1.14],[0.95,1.14],[0.9,1.14],[0.85,1.14],[0.8,1.14],[0.75,1.13],[0.7,1.13],[0.65,1.12],[0.6,1.11],[0.55,1.1],[0.5,1.09],[0.45,1.09],[0.4,1.09],[0.35,1.11],[0.3,1.15],[0.25,1.24],[0.2,1.34],[0.15,1.43],[0.1,1.49],[0.05,1.52],[0.0,1.53]],"style":"dashed"}],"note":"Probability-flow ODE from the same starts: smooth, deterministic paths that never cross."},{"series":[{"kind":"line","points":[[1.0,-0.8],[0.95,-1.19],[0.9,-1.58],[0.85,0.72],[0.8,0.71],[0.75,0.56],[0.7,0.64],[0.65,-0.18],[0.6,1.24],[0.55,0.33],[0.5,0.73],[0.45,0.42],[0.4,0.38],[0.35,0.31],[0.3,-0.38],[0.25,-0.26],[0.2,-0.08],[0.15,-0.67],[0.1,-1.37],[0.05,-1.26],[0.0,-1.16]],"label":"reverse SDE"},{"kind":"line","points":[[1.0,0.24],[0.95,0.5],[0.9,2.02],[0.85,1.81],[0.8,0.39],[0.75,0.59],[0.7,0.06],[0.65,-0.76],[0.6,-0.83],[0.55,-1.62],[0.5,-0.54],[0.45,-0.61],[0.4,-0.51],[0.35,-0.32],[0.3,0.05],[0.25,0.13],[0.2,1.09],[0.15,1.35],[0.1,1.55],[0.05,1.79],[0.0,1.66]]},{"kind":"line","points":[[1.0,-1.66],[0.95,-0.97],[0.9,-0.97],[0.85,-0.79],[0.8,-1.82],[0.75,-2.16],[0.7,-1.1],[0.65,-1.07],[0.6,-0.74],[0.55,-0.39],[0.5,-0.01],[0.45,-1.2],[0.4,-0.63],[0.35,-1.11],[0.3,-1.48],[0.25,-1.53],[0.2,-1.01],[0.15,-0.67],[0.1,-0.87],[0.05,-1.08],[0.0,-1.05]]},{"kind":"line","points":[[1.0,0.66],[0.95,-0.19],[0.9,-0.29],[0.85,-0.89],[0.8,0.44],[0.75,1.25],[0.7,2.1],[0.65,2.05],[0.6,2.46],[0.55,1.91],[0.5,1.36],[0.45,0.85],[0.4,-0.09],[0.35,-1.08],[0.3,-0.64],[0.25,-0.79],[0.2,-0.95],[0.15,-0.48],[0.1,-0.89],[0.05,-0.86],[0.0,-1.1]]},{"kind":"line","points":[[1.0,1.14],[0.95,1.26],[0.9,0.58],[0.85,-0.49],[0.8,0.27],[0.75,-0.58],[0.7,0.48],[0.65,0.5],[0.6,-0.06],[0.55,0.46],[0.5,0.76],[0.45,-0.15],[0.4,-0.22],[0.35,-1.46],[0.3,-1.3],[0.25,-1.2],[0.2,-0.78],[0.15,-0.46],[0.1,-0.59],[0.05,-1.03],[0.0,-0.99]]},{"kind":"line","points":[[1.0,-0.8],[0.95,-0.8],[0.9,-0.81],[0.85,-0.81],[0.8,-0.81],[0.75,-0.82],[0.7,-0.82],[0.65,-0.83],[0.6,-0.85],[0.55,-0.86],[0.5,-0.88],[0.45,-0.91],[0.4,-0.95],[0.35,-0.99],[0.3,-1.04],[0.25,-1.09],[0.2,-1.12],[0.15,-1.14],[0.1,-1.13],[0.05,-1.1],[0.0,-1.08]],"label":"probability-flow ODE","style":"dashed"},{"kind":"line","points":[[1.0,0.24],[0.95,0.24],[0.9,0.24],[0.85,0.24],[0.8,0.23],[0.75,0.23],[0.7,0.22],[0.65,0.22],[0.6,0.2],[0.55,0.19],[0.5,0.17],[0.45,0.15],[0.4,0.12],[0.35,0.08],[0.3,0.03],[0.25,-0.05],[0.2,-0.19],[0.15,-0.38],[0.1,-0.58],[0.05,-0.75],[0.0,-0.84]],"style":"dashed"},{"kind":"line","points":[[1.0,-1.66],[0.95,-1.66],[0.9,-1.66],[0.85,-1.66],[0.8,-1.67],[0.75,-1.67],[0.7,-1.68],[0.65,-1.69],[0.6,-1.7],[0.55,-1.72],[0.5,-1.74],[0.45,-1.76],[0.4,-1.78],[0.35,-1.79],[0.3,-1.79],[0.25,-1.76],[0.2,-1.69],[0.15,-1.6],[0.1,-1.47],[0.05,-1.32],[0.0,-1.22]],"style":"dashed"},{"kind":"line","points":[[1.0,0.66],[0.95,0.66],[0.9,0.65],[0.85,0.65],[0.8,0.65],[0.75,0.64],[0.7,0.64],[0.65,0.63],[0.6,0.62],[0.55,0.61],[0.5,0.59],[0.45,0.58],[0.4,0.56],[0.35,0.55],[0.3,0.54],[0.25,0.56],[0.2,0.64],[0.15,0.83],[0.1,1.05],[0.05,1.24],[0.0,1.34]],"style":"dashed"},{"kind":"line","points":[[1.0,1.14],[0.95,1.14],[0.9,1.14],[0.85,1.14],[0.8,1.14],[0.75,1.13],[0.7,1.13],[0.65,1.12],[0.6,1.11],[0.55,1.1],[0.5,1.09],[0.45,1.09],[0.4,1.09],[0.35,1.11],[0.3,1.15],[0.25,1.24],[0.2,1.34],[0.15,1.43],[0.1,1.49],[0.05,1.52],[0.0,1.53]],"style":"dashed"}],"note":"Different paths, identical marginals at every t: both end with 70% of mass at −1 and 30% at +1.5."}],"caption":"The ODE is a deterministic transport map; the SDE is a stochastic one. Both reproduce p_t at every time."}
```

## How it works

**Forward SDE.** A diffusion is written

$$
dx = f(x, t)\,dt + g(t)\,dW_t,\qquad t \in [0, T]
$$

> [!DEF] Brownian motion (Wiener process)
> A continuous-time random walk: a path that starts at 0 and whose change over any short time interval of length \( dt \) is an independent Gaussian with mean 0 and variance \( dt \). It is the standard model of pure random jitter.

\( f \) is the **drift** (deterministic push), \( g \) the **diffusion coefficient** (noise strength), and \( dW_t \) an increment of Brownian motion (Gaussian with variance \( dt \)). Two choices recover the earlier models:

```diagram
{"type":"compare","title":"Two forward SDEs (Song et al. 2021)","cols":[
 {"title":"Variance exploding (VE)","points":["f = 0, g = √(dσ²/dt)","x_t = x₀ + σ(t)·ε","Variance grows to σ_max² (≈ data diameter²)","Continuum limit of NCSN / SMLD"],"verdict":"Add noise only"},
 {"title":"Variance preserving (VP)","points":["f = −½β(t)x, g = √β(t)","x_t = e^{−½B(t)}x₀ + √(1−e^{−B(t)})·ε","Total variance stays ≈ 1","Continuum limit of DDPM (β_i = β(t)Δt)"],"verdict":"Shrink and add","hl":true}],
 "caption":"B(t) = ∫₀ᵗ β(s) ds plays the role of −log ᾱ_t; the common VP choice is β(t) linear from 0.1 to 20 on t ∈ [0, 1]."}
```

> [!DEF] Marginal distribution
> The distribution of a random quantity on its own, averaging over everything else. In diffusion, \( p_t \) is the marginal at time \( t \): the distribution of all noisy samples at that noise level, regardless of which clean image or which noise path produced them.

**Reverse-time SDE.** Anderson ("Reverse-time diffusion equation models", 1982) proved that the time-reversed process is again a diffusion:

$$
dx = \big[f(x,t) - g(t)^2\,\nabla_x \log p_t(x)\big]\,dt + g(t)\,d\bar W_t
$$

Here time runs backward from \( T \) to 0, \( d\bar W_t \) is backward Brownian motion, and \( p_t \) is the marginal density of the forward process at time \( t \). The only unknown is the **score** \( \nabla_x\log p_t \), which we learn by denoising score matching across all \( t \), exactly as in DDPM: \( s_\theta(x, t) = -\varepsilon_\theta(x, t)/\sigma_t \), with \( \sigma_t \) the noise std at time \( t \).

**Probability-flow ODE.** The deterministic process

$$
\frac{dx}{dt} = f(x,t) - \tfrac12\,g(t)^2\,\nabla_x \log p_t(x)
$$

has the same marginals \( p_t \) for every \( t \). Note the \( \tfrac12 \): half the score push, and no noise. Sample \( x_T \sim \mathcal{N}(0, I) \), integrate the ODE backward with any solver, and you get an exact sample of \( p_0 \) (up to score and discretization error).

> [!KEY] Train once, choose the sampler later
> The network learns one thing: the score at every noise level. Reverse SDE (Euler-Maruyama is essentially DDPM's ancestral sampler), predictor-corrector (an SDE step plus a few Langevin steps), or any ODE solver can then use it, with any number of steps.

**Exact likelihood.** Because the ODE is an invertible continuous flow, the instantaneous change of variables (Chen et al., "Neural Ordinary Differential Equations", 2018) gives

$$
\log p_0(x_0) = \log p_T(x_T) + \int_0^T \nabla_x\!\cdot v(x_t, t)\,dt,\qquad v = f - \tfrac12 g^2 s_\theta
$$

where \( x_t \) is the ODE path starting at \( x_0 \) and \( \nabla\cdot v \) is the divergence (trace of the Jacobian), estimated in high dimensions with Hutchinson's trick \( \mathbb{E}_{u}[u^\top (\partial v/\partial x)\, u] \) (as in FFJORD, Grathwohl et al. 2019). Song et al. reported 2.99 bits/dim on CIFAR-10, a record at the time, alongside FID 2.20.

## Worked example

Data \( \mathcal{N}(2, 0.5^2) \), VP SDE with \( \beta(t) = 0.1 + 19.9t \). Pick the time \( t \approx 0.207 \) where \( e^{-B(t)} = 0.64 \) (like \( \bar\alpha = 0.64 \)); there \( \beta \approx 4.22 \).

1. **Marginal.** \( p_t = \mathcal{N}(0.8\times2,\ 0.64\times0.25 + 0.36) = \mathcal{N}(1.6,\ 0.52) \).
2. **Score at \( x = 1.0 \).** \( -(1.0 - 1.6)/0.52 = +1.154 \): uphill is to the right.
3. **Drifts.** \( f = -\tfrac12\times4.22\times1.0 = -2.11 \). Reverse SDE drift \( f - g^2 s = -2.11 - 4.22\times1.154 = -6.97 \). ODE velocity \( f - \tfrac12 g^2 s = -2.11 - 2.43 = -4.54 \).
4. **One backward ODE step** with \( \Delta t = -0.01 \): \( x \leftarrow 1.0 - 4.54\times(-0.01) = 1.045 \), moving toward the marginal mean.
5. **The whole ODE path, in closed form.** For Gaussian data the ODE keeps the z-score fixed: \( z = (1.0 - 1.6)/\sqrt{0.52} = -0.832 \), so it lands at \( x_0 = 2 + 0.5\times(-0.832) = 1.584 \). The ODE maps noise **quantiles** to data quantiles; the SDE from the same start lands anywhere.

> [!TRY] Reverse SDE vs probability-flow ODE, encoding, and exact likelihood
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> # VP SDE of Song et al. (2021): dx = -0.5 beta(t) x dt + sqrt(beta(t)) dW, beta(t) = 0.1 + 19.9 t, t in [0, 1]
> beta = lambda t: 0.1 + 19.9 * t
> B = lambda t: 0.1 * t + 9.95 * t**2            # integral of beta from 0 to t
> w, m, s = np.array([0.7, 0.3]), np.array([-1.0, 1.5]), np.array([0.15, 0.15])   # data mixture
>
> def marginal(x, t):                           # p_t is still a Gaussian mixture: return log p_t(x), score
>     a = np.exp(-0.5 * B(t)); v = a**2 * s**2 + 1 - a**2          # mean scale a, per-component variance v
>     lp = np.log(w) - 0.5 * np.log(2 * np.pi * v) - (x[:, None] - a * m)**2 / (2 * v)   # (N, 2)
>     mx = lp.max(1, keepdims=True); r = np.exp(lp - mx); tot = r.sum(1, keepdims=True)
>     return (mx + np.log(tot))[:, 0], ((r / tot) * (a * m - x[:, None]) / v).sum(1)
>
> def ode_v(x, t):                              # probability-flow velocity: f - 0.5 g^2 score
>     return -0.5 * beta(t) * x - 0.5 * beta(t) * marginal(x, t)[1]
>
> N, K = 20_000, 1000; dt = 1.0 / K
> xT = rng.standard_normal(N)                  # p_1 is N(0, 1) to within 1e-4
>
> # (1) Reverse SDE, Euler-Maruyama, from t = 1 down to 0: x <- x - [f - g^2 score] dt + g sqrt(dt) z
> x = xT.copy()
> for k in range(K, 0, -1):
>     t = k * dt
>     drift = -0.5 * beta(t) * x - beta(t) * marginal(x, t)[1]
>     x = x - drift * dt + np.sqrt(beta(t) * dt) * rng.standard_normal(N)
> x_sde = x
>
> # (2) Probability-flow ODE, RK4 with 100 steps, same starting noise
> def ode_solve(x, t0, t1, n=100):
>     h = (t1 - t0) / n; t = t0
>     for _ in range(n):
>         k1 = ode_v(x, t); k2 = ode_v(x + h/2*k1, t + h/2); k3 = ode_v(x + h/2*k2, t + h/2); k4 = ode_v(x + h*k3, t + h)
>         x = x + h/6 * (k1 + 2*k2 + 2*k3 + k4); t += h
>     return x
> x_ode = ode_solve(xT.copy(), 1.0, 0.0)
> for name, xs in [("reverse SDE", x_sde), ("PF-ODE", x_ode)]:
>     r = xs > 0.25
>     print(f"{name:11s}: right-mode fraction {r.mean():.3f} (true 0.300), std in left mode {xs[~r].std():.3f} (true 0.150)")
>
> # (3) The ODE is a deterministic, invertible map: encode data to noise and decode back
> x0 = np.array([-1.2, -1.0, 1.6])
> z = ode_solve(x0, 0.0, 1.0); back = ode_solve(z, 1.0, 0.0)
> print("encode:", np.round(z, 3), " decode:", np.round(back, 4))
>
> # (4) Exact log-likelihood: log p_0(x0) = log N(x_1; 0, 1) + integral_0^1 div v(x_t, t) dt along the ODE path
> def loglik(x0, n=400):
>     h = 1.0 / n; x, t, acc = x0.copy(), 0.0, 0.0
>     div = lambda x, t: (ode_v(x + 1e-4, t) - ode_v(x - 1e-4, t)) / 2e-4     # 1-D divergence = dv/dx
>     for _ in range(n):                                                    # midpoint rule for path + integral
>         xm = x + h/2 * ode_v(x, t); acc = acc + h * div(xm, t + h/2)
>         x = x + h * ode_v(xm, t + h/2); t += h
>     return -0.5 * x**2 - 0.5 * np.log(2 * np.pi) + acc
> x0 = np.array([-1.0, 0.0, 1.5])                   # 0.0 sits in the empty gap between modes
> print("ODE log-lik :", np.round(loglik(x0), 3))
> print("true log p  :", np.round(marginal(x0, 0.0)[0], 3))
> ```
> Expected: both samplers give a 0.30 right-mode fraction and 0.15 widths; the encode-decode round trip is exact to 4 decimals; ODE log-likelihoods match the true log-density (0.62, about −21.6, −0.23). Now compare at a tiny budget: `ode_solve(xT, 1.0, 0.0, n=5)` (20 network calls) gives mode widths about 0.18, while a 20-step reverse SDE gives about 0.24 (true 0.15). Deterministic solvers win when steps are scarce.

> [!PITFALL] "The ODE and the SDE give the same samples"
> They give the same **distribution**, not the same samples. From a fixed \( x_T \), the ODE output is deterministic; the SDE output is random. With a learned, imperfect score they also differ in quality: SDE noise partly corrects accumulated errors (it is contracting toward the true marginals), while the ODE needs fewer steps but carries errors along. Karras et al. ("Elucidating the Design Space of Diffusion-Based Generative Models", 2022) found the best results mix the two with a small, tuned amount of stochasticity ("churn").

> [!PITFALL] Likelihood from the ODE is the model's, not the training objective's
> The ODE likelihood is exact for the flow defined by \( s_\theta \), but \( s_\theta \) was trained with a weighted DSM loss, not maximum likelihood, and its probability-flow ODE is not guaranteed to have the same marginals as its reverse SDE once the score is imperfect. Reported bits/dim also depend on dequantization and the truncation time \( \epsilon \) near \( t = 0 \).

> [!DEEP] Derivations: Fokker-Planck, the ODE, the reverse SDE, and DDPM as a discretization
> **Fokker-Planck.** The density of \( dx = f\,dt + g\,dW \) evolves as \( \partial_t p = -\nabla\cdot(f p) + \tfrac12 g^2 \Delta p \). Using \( \Delta p = \nabla\cdot(\nabla p) = \nabla\cdot(p\,\nabla\log p) \), rewrite it as a pure transport (continuity) equation:
> \( \partial_t p = -\nabla\cdot\big[(f - \tfrac12 g^2\nabla\log p)\,p\big] \).
> A continuity equation \( \partial_t p = -\nabla\cdot(v p) \) is exactly what particles following \( dx/dt = v \) obey. So the ODE with \( v = f - \tfrac12 g^2\nabla\log p_t \) has the same \( p_t \). That is the whole proof of the probability-flow ODE.
>
> **A family of samplers.** Add and subtract \( \tfrac{\lambda^2}{2} g^2 \Delta p \): for any \( \lambda \ge 0 \), \( dx = [f - \tfrac{1+\lambda^2}{2} g^2\nabla\log p_t]\,dt + \lambda g\,dW \) has the same marginals. \( \lambda = 0 \) is the ODE, \( \lambda = 1 \) the reverse SDE; DDIM's \( \eta \) (next lesson) is the discrete version of this dial.
>
> **Reverse SDE.** Let \( \tau = T - t \) and \( q_\tau = p_{T-\tau} \). Then \( \partial_\tau q = \nabla\cdot(f q) - \tfrac12 g^2\Delta q \). Write \( -\tfrac12 g^2\Delta q = -g^2\Delta q + \tfrac12 g^2\Delta q = -\nabla\cdot(g^2 q\nabla\log q) + \tfrac12 g^2 \Delta q \). So \( \partial_\tau q = -\nabla\cdot[(-f + g^2\nabla\log q)\,q] + \tfrac12 g^2\Delta q \): a forward-in-\( \tau \) diffusion with drift \( -f + g^2\nabla\log p \) and the same noise \( g \). Converting back to \( t \) gives Anderson's equation.
>
> **DDPM is Euler-Maruyama on the VP SDE.** \( x_i = \sqrt{1-\beta_i}\,x_{i-1} + \sqrt{\beta_i}\,z \approx x_{i-1} - \tfrac12\beta_i x_{i-1} + \sqrt{\beta_i}\,z \) for small \( \beta_i \). With \( \beta_i = \beta(t)\Delta t \) this is \( dx = -\tfrac12\beta x\,dt + \sqrt\beta\,dW \). The VP marginal follows from the linear SDE: mean \( e^{-\frac12 B(t)}x_0 \), variance \( 1 - e^{-B(t)} \) (solve \( d\,\mathbb{E}x = -\tfrac12\beta\,\mathbb{E}x\,dt \) and \( d\,\mathrm{Var} = (-\beta\,\mathrm{Var} + \beta)\,dt \)). NCSN's \( x_i = x_{i-1} + \sqrt{\sigma_i^2 - \sigma_{i-1}^2}\,z \) is the VE SDE.
>
> **Why the Gaussian example keeps z-scores.** For data \( \mathcal{N}(\mu, s^2) \) under VP, \( p_t = \mathcal{N}(a_t\mu, v_t) \) with \( a_t = e^{-B/2} \), \( v_t = a_t^2 s^2 + 1 - a_t^2 \). The ODE velocity is affine in \( x \), and \( z = (x - a_t\mu)/\sqrt{v_t} \) has \( dz/dt = 0 \) (differentiate and substitute \( \dot a = -\tfrac12\beta a \), \( \dot v = \beta(1 - v) \)). Hence the ODE map is the monotone (optimal-transport) map between Gaussians.
>
> **Practical design (EDM, Karras et al. 2022).** Reparameterize everything by the noise level \( \sigma \): \( x = x_0 + \sigma\varepsilon \), ODE \( dx/d\sigma = (x - D_\theta(x;\sigma))/\sigma \) with \( D_\theta \) the denoiser. They show the choice of time-steps (\( \sigma_i \) spaced as \( \sigma^{1/\rho} \) with \( \rho = 7 \)), the solver (Heun, 2nd order), input/output preconditioning and stochastic churn are independent of training, and reached FID 1.79 on class-conditional CIFAR-10 with 35 network evaluations.

> [!REMEMBER]
> - Forward SDE \( dx = f\,dt + g\,dW \); VE (NCSN) and VP (DDPM) are two choices of \( f, g \).
> - Reverse SDE drift \( f - g^2\nabla\log p_t \); probability-flow ODE velocity \( f - \tfrac12 g^2\nabla\log p_t \), no noise, same marginals.
> - The ODE gives a deterministic, invertible noise-to-data map, exact likelihoods via \( \int\nabla\cdot v\,dt \), and lets you use any ODE solver.

### Check yourself
- Why does the probability-flow ODE have the same marginals as the SDE? :: Fokker-Planck can be rewritten as a continuity equation with velocity \( f - \tfrac12 g^2\nabla\log p_t \), which is exactly the ODE's velocity.
- Which forward SDE is DDPM's continuum limit, and which is NCSN's? :: DDPM: variance preserving, \( dx = -\tfrac12\beta x\,dt + \sqrt\beta\,dW \). NCSN: variance exploding, \( dx = \sqrt{d\sigma^2/dt}\,dW \).
- What is the only unknown in the reverse SDE, and how is it learned? :: The score \( \nabla_x\log p_t(x) \), learned by denoising score matching (noise prediction) across all \( t \).
- How do you compute an exact log-likelihood with a diffusion model? :: Integrate the ODE from \( x_0 \) to \( x_T \), adding \( \int\nabla\cdot v\,dt \) (Hutchinson estimator) to \( \log p_T(x_T) \).

### Flashcards
- Score SDE paper :: Song, Sohl-Dickstein, Kingma, Kumar, Ermon, Poole, "Score-Based Generative Modeling through SDEs" (ICLR 2021).
- Reverse-time SDE (Anderson 1982) :: \( dx = [f - g^2\nabla_x\log p_t]\,dt + g\,d\bar W \), integrated from \( T \) to 0.
- Probability-flow ODE :: \( dx/dt = f - \tfrac12 g^2\nabla_x\log p_t \); deterministic, same marginals as the SDE.
- VP SDE :: \( dx = -\tfrac12\beta(t)x\,dt + \sqrt{\beta(t)}\,dW \); DDPM's limit; \( \beta \) linear 0.1 to 20.
- VE SDE :: \( dx = \sqrt{d\sigma^2(t)/dt}\,dW \); NCSN's limit; variance grows to \( \sigma_{\max}^2 \).
- Instantaneous change of variables :: \( d\log p(x_t)/dt = -\nabla\cdot v(x_t, t) \) (Chen et al. 2018).
- Predictor-corrector sampler :: Reverse-SDE (or ODE) step, then a few Langevin steps at the new noise level.
- EDM (Karras et al. 2022) :: σ-parameterized ODE \( dx/d\sigma = (x - D(x;\sigma))/\sigma \), Heun solver, ρ = 7 step spacing; FID 1.79 on conditional CIFAR-10.

# DDIM and fast diffusion samplers
<!-- mins: 20 | tags: diffusion, DDIM, ODE solvers, DPM-Solver, Heun, timestep schedule, inversion, NFE -->

> [!TLDR]
> DDPM needs 1,000 network calls per sample. **DDIM** (Song, Meng and Ermon, "Denoising Diffusion Implicit Models", ICLR 2021) keeps the trained network but changes the sampler: predict the clean image, then jump straight to a much lower noise level, reusing the predicted noise. With \( \eta = 0 \) it is deterministic and is exactly an Euler solver for the probability-flow ODE, so 50 steps work. Higher-order ODE solvers (Heun in EDM, DPM-Solver++, UniPC) bring good samples to 10 to 25 calls.

> [!DEF] Denoising diffusion implicit models (DDIM)
> A faster, optionally deterministic sampler for an already-trained diffusion model: at each step it predicts the clean sample, then jumps directly to a much lower noise level by re-adding the same predicted noise, so 20 to 50 steps replace 1,000.

> [!DEF] Number of function evaluations (NFE)
> The number of times a sampler calls the neural network to produce one sample. It is the main cost measure for diffusion sampling, because each call is a full forward pass of a large network.

> [!DEF] ODE solver
> A numerical method that follows an ODE's path in discrete steps. A first-order solver (Euler) uses one slope per step and its error halves when the step halves; higher-order solvers (Heun, DPM-Solver++) combine several slopes and their error shrinks much faster, so they need fewer steps.

## The problem

Sampling cost is (number of network evaluations, **NFE**) × (cost of one evaluation). A Stable-Diffusion-sized U-Net costs tens of milliseconds per call on a datacenter GPU; 1,000 calls is far too slow for interactive use.

Naively skipping DDPM steps fails. Each DDPM reverse step assumes the step is **small**, so that the true reverse conditional is close to Gaussian. Jump from \( t = 1000 \) to \( t = 800 \) with the same formula and the Gaussian assumption is badly wrong.

## The intuition

> [!ANALOGY] Navigating with a destination estimate
> At each step DDPM looks at the road one metre ahead and steps one metre, with a random wobble. DDIM instead asks "where do I think I will end up?" (the clean estimate \( \hat x_0 \)), then places itself where a traveller headed to that destination **would be** at the next checkpoint, keeping the same direction of travel (the same noise \( \hat\varepsilon \)). Because the destination estimate changes slowly, the checkpoints can be far apart.

```diagram
{"type":"matrix","title":"DDIM (η = 0), 6 steps, one sample starting at x_T = −0.30","rows":["t=1000","t=800","t=600","t=401","t=201","t=1"],"cols":["ᾱ_t","x_t","x̂₀","ε̂","x_next"],"values":[["0.00004","-0.30","-0.25","-0.30","-0.31"],[null,null,null,null,null],[null,null,null,null,null],[null,null,null,null,null],[null,null,null,null,null],[null,null,null,null,null]],"hl":[[0,2]],"steps":[{"values":[["0.00004","-0.30","-0.25","-0.30","-0.31"],[null,null,null,null,null],[null,null,null,null,null],[null,null,null,null,null],[null,null,null,null,null],[null,null,null,null,null]],"hl":[[0,2]],"note":"t = 1000: pure noise. The best guess x̂₀ is the data mean (−0.25); keep ε̂ and jump to t = 800."},{"values":[["0.00004","-0.30","-0.25","-0.30","-0.31"],["0.002","-0.31","-0.27","-0.30","-0.34"],[null,null,null,null,null],[null,null,null,null,null],[null,null,null,null,null],[null,null,null,null,null]],"hl":[[1,2]],"note":"t = 800: ᾱ = 0.002, still almost no signal, so x̂₀ barely moves. No fresh noise is drawn (η = 0)."},{"values":[["0.00004","-0.30","-0.25","-0.30","-0.31"],["0.002","-0.31","-0.27","-0.30","-0.34"],["0.026","-0.34","-0.34","-0.29","-0.41"],[null,null,null,null,null],[null,null,null,null,null],[null,null,null,null,null]],"hl":[[2,2]],"note":"t = 600: x̂₀ starts leaning left (−0.34)."},{"values":[["0.00004","-0.30","-0.25","-0.30","-0.31"],["0.002","-0.31","-0.27","-0.30","-0.34"],["0.026","-0.34","-0.34","-0.29","-0.41"],["0.194","-0.41","-0.57","-0.17","-0.56"],[null,null,null,null,null],[null,null,null,null,null]],"hl":[[3,2]],"note":"t = 401: ᾱ = 0.19 and x̂₀ = −0.57: the sample is heading for the big mode."},{"values":[["0.00004","-0.30","-0.25","-0.30","-0.31"],["0.002","-0.31","-0.27","-0.30","-0.34"],["0.026","-0.34","-0.34","-0.29","-0.41"],["0.194","-0.41","-0.57","-0.17","-0.56"],["0.656","-0.56","-0.90","0.29","-0.90"],[null,null,null,null,null]],"hl":[[4,2]],"note":"t = 201: x̂₀ = −0.90, committed. The next jump goes all the way to t = 1."},{"values":[["0.00004","-0.30","-0.25","-0.30","-0.31"],["0.002","-0.31","-0.27","-0.30","-0.34"],["0.026","-0.34","-0.34","-0.29","-0.41"],["0.194","-0.41","-0.57","-0.17","-0.56"],["0.656","-0.56","-0.90","0.29","-0.90"],["1.000","-0.90","-0.90","0.01","-0.90"]],"hl":[[5,2]],"note":"t = 1: ᾱ ≈ 1, so x̂₀ is the sample: −0.90 after 6 calls (a 4,000-step solve from the same noise gives −0.95)."}],"caption":"Each row: predict the clean point x̂₀, then jump to the next noise level using the same predicted noise."}
```

## How it works

**The DDIM update.** At noise level \( \bar\alpha_t \), with network output \( \hat\varepsilon = \varepsilon_\theta(x_t, t) \), first estimate the clean sample, then move to any earlier level \( \bar\alpha_{s} \) (\( s < t \)):

$$
\hat x_0 = \frac{x_t - \sqrt{1-\bar\alpha_t}\,\hat\varepsilon}{\sqrt{\bar\alpha_t}},\qquad
x_{s} = \sqrt{\bar\alpha_{s}}\,\hat x_0 + \sqrt{1-\bar\alpha_{s}-\sigma^2}\;\hat\varepsilon + \sigma\, z
$$

\( \hat x_0 \) is the denoised guess; the second formula re-noises it to level \( s \) using mostly the **same** predicted noise \( \hat\varepsilon \), plus optional fresh noise \( z \sim \mathcal{N}(0, I) \) with std \( \sigma \). The dial \( \eta \in [0, 1] \) sets

$$
\sigma = \eta\,\sqrt{\frac{1-\bar\alpha_{s}}{1-\bar\alpha_t}}\,\sqrt{1-\frac{\bar\alpha_t}{\bar\alpha_{s}}}
$$

\( \eta = 1 \) reproduces DDPM's ancestral sampler; \( \eta = 0 \) is **DDIM**: no fresh noise, a deterministic map from \( x_T \) to \( x_0 \).

> [!KEY] Same training, new sampler
> DDIM's generative process has the same marginals \( q(x_t \mid x_0) \) as DDPM, and \( \mathcal{L}_{\text{simple}} \) only depends on those marginals. So **any trained DDPM can be sampled with DDIM**, on any sub-sequence of timesteps, without retraining.

**Why big steps work: it is Euler on the ODE.** Rescale to \( \bar x = x/\sqrt{\bar\alpha} \) and \( \sigma_t = \sqrt{(1-\bar\alpha_t)/\bar\alpha_t} \) (the noise-to-signal ratio). The \( \eta = 0 \) update becomes

$$
\bar x_{s} = \bar x_t + (\sigma_{s} - \sigma_t)\,\hat\varepsilon(x_t, t)
$$

which is one Euler step of \( d\bar x/d\sigma = \hat\varepsilon \), the probability-flow ODE written in the variance-exploding coordinates of EDM. In these coordinates the trajectory is close to a straight line (\( \hat\varepsilon \) changes slowly), so Euler's error is small even for large steps.

**Higher-order solvers.** Euler is first order: halving the step halves the error. Second-order methods use two slope estimates per step (Heun, used by EDM) or reuse the previous step's estimate (multistep, no extra calls):

- **DPM-Solver** (Lu et al., NeurIPS 2022) solves the linear part of the VP ODE exactly and Taylor-expands only the network term in \( \lambda = \log(\alpha_t/\sigma_t) \) (half the log-SNR). Its first-order case is DDIM.
- **DPM-Solver++** (Lu et al., 2022) does the same with the \( \hat x_0 \) prediction, which stays bounded under strong guidance; **2M** (second-order multistep) is the default in many Stable Diffusion front-ends.
- **UniPC** (Zhao et al., 2023) adds a corrector that reuses the next evaluation; good samples in 5 to 10 calls.

```diagram
{"type":"bars","title":"Typical network calls for good image samples","unit":"NFE","log":true,"items":[
 {"label":"DDPM (2020)","value":1000},
 {"label":"DDIM η = 0 (2021)","value":50},
 {"label":"EDM Heun (2022)","value":35},
 {"label":"DPM-Solver++ 2M","value":20,"hl":true},
 {"label":"Distilled (CM, DMD)","value":4}],
 "caption":"Rough 2022–2026 practice; exact counts depend on model, resolution and guidance. Distillation (two lessons on) needs extra training."}
```

**Where to put the steps matters too.** The timestep schedule is a free choice at sampling time. EDM spaces noise levels as \( \sigma_i^{1/\rho} \) linear with \( \rho = 7 \) (dense near clean data); DPM-Solver uses uniform \( \lambda \); "Align Your Steps" (Sabour et al., 2024) optimizes the schedule per model.

## Worked example

One DDIM step, 1-D, using the numbers from the DDPM lesson: \( x_t = 1.3 \) at \( \bar\alpha_t = 0.64 \), network output \( \hat\varepsilon = -0.5 \).

1. **Clean estimate.** \( \hat x_0 = (1.3 - 0.6\times(-0.5))/0.8 = 1.6/0.8 = 2.0 \).
2. **Jump far** to \( \bar\alpha_s = 0.9 \) with \( \eta = 0 \): \( x_s = \sqrt{0.9}\times2.0 + \sqrt{0.1}\times(-0.5) = 1.897 - 0.158 = 1.739 \). DDPM with \( \beta = 0.04 \) per step would need about eight steps to cover this gap.
3. **With \( \eta = 1 \)** instead: \( \sigma = \sqrt{0.1/0.36}\times\sqrt{1 - 0.64/0.9} = 0.527\times0.537 = 0.283 \). The deterministic coefficient shrinks to \( \sqrt{0.1 - 0.080} = 0.140 \), so \( x_s = 1.897 - 0.070 + 0.283z \). Fresh noise replaces most of the remembered noise.
4. **Check the Euler view.** \( \bar x_t = 1.3/0.8 = 1.625 \), \( \sigma_t = 0.6/0.8 = 0.75 \), \( \sigma_s = \sqrt{0.1/0.9} = 0.333 \). Euler: \( \bar x_s = 1.625 + (0.333 - 0.75)(-0.5) = 1.833 \), and \( x_s = \sqrt{0.9}\times1.833 = 1.739 \). Same number.

> [!TRY] Error vs number of calls: DDIM is first order, DPM-Solver++(2M) second order
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> w, m, s = np.array([0.7, 0.3]), np.array([-1.0, 1.5]), 0.4        # data: 0.7 N(-1, .4^2) + 0.3 N(1.5, .4^2)
> def x0_hat(x, ab):                    # exact E[x0 | x_t] for x_t = sqrt(ab) x0 + sqrt(1-ab) eps; stands in for the network
>     a, v = np.sqrt(ab), ab * s**2 + 1 - ab
>     lp = np.log(w) - (x[:, None] - a * m)**2 / (2 * v)             # (N, 2) component log-weights
>     r = np.exp(lp - lp.max(1, keepdims=True)); r /= r.sum(1, keepdims=True)
>     return (r * (m + a * s**2 / v * (x[:, None] - a * m))).sum(1)
>
> T = 1000; abar_ddpm = np.cumprod(1 - np.linspace(1e-4, 0.02, T))
> def grid(n, spacing):                 # noise levels visited (as abar), noisy -> clean
>     if spacing == "uniform-t":        # every (1000/n)-th step of DDPM's linear schedule
>         return abar_ddpm[np.linspace(T - 1, 0, n).round().astype(int)]
>     lam = np.linspace(-np.log(80.0), -np.log(0.002), n)           # uniform in lambda = log(alpha/sigma)
>     return 1 / (1 + np.exp(-2 * lam))
>
> def sample(z, n, spacing, order):     # n network calls
>     ab = grid(n, spacing); x = z.copy(); D_prev = h_prev = None
>     for i in range(n):
>         a_s, s_s = np.sqrt(ab[i]), np.sqrt(1 - ab[i])
>         D = x0_hat(x, ab[i])                                         # the one network call per step
>         if i == n - 1:
>             return D                                                 # last step jumps to sigma = 0
>         a_t, s_t = np.sqrt(ab[i + 1]), np.sqrt(1 - ab[i + 1])
>         h = np.log(a_t / s_t) - np.log(a_s / s_s)                    # step length in log-SNR units
>         Dm = D
>         if order == 2 and D_prev is not None:                        # DPM-Solver++(2M): extrapolate D linearly in lambda
>             Dm = D + h / (2 * h_prev) * (D - D_prev)
>         x = (s_t / s_s) * x - a_t * np.expm1(-h) * Dm                # with order 1 this line IS the DDIM update
>         D_prev, h_prev = D, h
>
> z = rng.standard_normal(20_000)                                      # x_T for every sampler
> ref = sample(z, 4000, "log-SNR", 2)                                  # near-exact ODE solution
> err = lambda x: np.sqrt(np.mean((x - ref) ** 2))
> print(f"{'calls':>5s} {'DDIM uniform-t':>15s} {'DDIM log-SNR':>13s} {'DPM-Solver++(2M)':>17s}")
> for n in [5, 10, 20, 40, 80]:
>     print(f"{n:5d} {err(sample(z, n, 'uniform-t', 1)):15.4f} {err(sample(z, n, 'log-SNR', 1)):13.4f} {err(sample(z, n, 'log-SNR', 2)):17.4f}")
>
> # One DDIM step by hand (the worked example): x_t = 1.3 at abar 0.64, eps_hat = -0.5, jump to abar 0.9
> x0 = (1.3 - np.sqrt(0.36) * -0.5) / np.sqrt(0.64)
> print(f"x0_hat = {x0:.3f}, x_next = {np.sqrt(0.9) * x0 + np.sqrt(0.1) * -0.5:.3f}")
> ```
> Expected: doubling the calls roughly **halves** DDIM's error (first order: 0.093, 0.049, 0.027 for 20, 40, 80 calls) but **quarters** DPM-Solver++(2M)'s (0.029, 0.007, 0.002). Spacing alone changes DDIM's error by about 1.5×. At 5 calls everything is poor on this sharp two-mode toy: below about 10 steps you need distillation, not a better solver.

> [!PITFALL] Adding noise (η > 0) at low step counts
> Stochastic sampling helps with many steps (noise corrects accumulated error), but with 10 to 20 steps each injection is large and not yet "absorbed", so quality drops. Use \( \eta = 0 \) or an ODE solver for few-step sampling; reserve stochasticity (EDM's churn, \( \eta = 1 \)) for long schedules.

> [!PITFALL] Timestep spacing bugs
> Stable Diffusion's original DDIM configuration used "leading" spacing that starts at \( t = 981 \), not \( t = 1000 \), so the first step sees a signal level it was not given. Lin et al. (2024) recommend "trailing" spacing that always includes \( t = T \). Off-by-one schedule choices visibly change brightness and detail.

> [!DEEP] Derivations: DDIM's non-Markovian process, its ODE limit, and the exponential integrator
> **Non-Markovian forward process.** Define \( q_\sigma(x_{s}\mid x_t, x_0) = \mathcal{N}\big(\sqrt{\bar\alpha_s}\,x_0 + \sqrt{1-\bar\alpha_s-\sigma^2}\,\tfrac{x_t - \sqrt{\bar\alpha_t}x_0}{\sqrt{1-\bar\alpha_t}},\ \sigma^2 I\big) \). If \( x_t = \sqrt{\bar\alpha_t}x_0 + \sqrt{1-\bar\alpha_t}\,\varepsilon \), the fraction is exactly \( \varepsilon \), so \( x_s = \sqrt{\bar\alpha_s}x_0 + \sqrt{1-\bar\alpha_s-\sigma^2}\,\varepsilon + \sigma z \), whose variance around \( \sqrt{\bar\alpha_s}x_0 \) is \( (1-\bar\alpha_s-\sigma^2) + \sigma^2 = 1-\bar\alpha_s \). The marginals match DDPM's for **every** \( \sigma \). The ELBO for each \( q_\sigma \) is a reweighted \( \mathcal{L}_{\text{simple}} \), and with per-\( t \) independent networks the optimum does not depend on the weights, so one trained \( \varepsilon_\theta \) serves the whole family. Plugging \( \hat x_0 \) for \( x_0 \) gives the update; \( \sigma^2 = \tilde\beta \) (posterior variance) recovers DDPM, which is the \( \eta = 1 \) formula.
>
> **ODE limit.** Divide the \( \eta = 0 \) update by \( \sqrt{\bar\alpha_s} \): \( x_s/\sqrt{\bar\alpha_s} = x_t/\sqrt{\bar\alpha_t} + \big(\sqrt{(1-\bar\alpha_s)/\bar\alpha_s} - \sqrt{(1-\bar\alpha_t)/\bar\alpha_t}\big)\hat\varepsilon \). As steps shrink, \( d\bar x = \hat\varepsilon\,d\sigma \): the probability-flow ODE in VE form, \( dx/d\sigma = (x - D(x;\sigma))/\sigma \), since \( \hat\varepsilon = (\bar x - \hat x_0)/\sigma \). DDIM inversion runs this ODE forward from a real image to recover its latent noise; it underpins editing methods such as null-text inversion (Mokady et al., 2023).
>
> **Exponential integrator (DPM-Solver).** The VP ODE in \( \varepsilon \) form is semi-linear: \( dx/dt = f(t)x + \tfrac{g^2(t)}{2\sigma_t}\hat\varepsilon(x, t) \). Variation of constants solves the linear part exactly; changing variables to \( \lambda_t = \log(\alpha_t/\sigma_t) \) gives \( x_t = \tfrac{\alpha_t}{\alpha_s}x_s - \alpha_t\int_{\lambda_s}^{\lambda_t} e^{-\lambda}\hat\varepsilon(x_\lambda,\lambda)\,d\lambda \). In data-prediction form (DPM-Solver++), \( x_t = \tfrac{\sigma_t}{\sigma_s}x_s + \sigma_t\int_{\lambda_s}^{\lambda_t} e^{\lambda}\hat x_0(x_\lambda,\lambda)\,d\lambda \). Freeze \( \hat x_0 \) at its start value and the integral is \( \sigma_t(e^{\lambda_t} - e^{\lambda_s})\hat x_0 = \alpha_t(1 - e^{-h})\hat x_0 \) with \( h = \lambda_t - \lambda_s \): that is DDIM, and the line in the code. Expanding \( \hat x_0 \) linearly in \( \lambda \), with the slope from the previous step, gives 2M: \( D = \hat x_0^{(i)} + \tfrac{h_i}{2h_{i-1}}(\hat x_0^{(i)} - \hat x_0^{(i-1)}) \). Local error is \( O(h^{k+1}) \), global \( O(h^k) \) for order \( k \).
>
> **Why data prediction under guidance.** Classifier-free guidance (next lesson) extrapolates \( \hat\varepsilon \); at large scales \( \hat x_0 \) leaves the data range and high-order \( \varepsilon \)-solvers amplify it. Solving in \( \hat x_0 \) space keeps the integrand bounded and allows clipping or dynamic thresholding (Saharia et al., Imagen, 2022).
>
> **The floor.** Every ODE solver needs the trajectory to be smooth on the scale of its step. Real diffusion ODE paths curve most near the data (where the denoiser commits to a mode), which is why sub-10-step sampling needs a different idea: straighten the paths (flow matching and rectified flow) or learn the jump directly (consistency models and distillation).

> [!REMEMBER]
> - DDIM: \( \hat x_0 = (x_t - \sqrt{1-\bar\alpha_t}\hat\varepsilon)/\sqrt{\bar\alpha_t} \), then \( x_s = \sqrt{\bar\alpha_s}\hat x_0 + \sqrt{1-\bar\alpha_s}\hat\varepsilon \); no retraining, any sub-sequence of steps.
> - \( \eta \) interpolates DDIM (0, deterministic ODE) and DDPM (1, ancestral SDE); DDIM is Euler on the probability-flow ODE.
> - Higher-order solvers (Heun, DPM-Solver++, UniPC) and good step spacing get to 10 to 25 calls; below that, distil.

### Check yourself
- Why can a DDPM-trained network be sampled with DDIM without retraining? :: DDIM's non-Markovian process has the same marginals \( q(x_t\mid x_0) \), and the training loss depends only on those marginals.
- What does \( \eta \) control? :: The std of fresh noise per step: \( \eta = 0 \) gives deterministic DDIM, \( \eta = 1 \) gives DDPM's ancestral sampler.
- From \( x_t = 0.5 \), \( \bar\alpha_t = 0.25 \), \( \hat\varepsilon = 0.2 \), what is \( \hat x_0 \)? :: \( (0.5 - \sqrt{0.75}\times0.2)/0.5 = (0.5 - 0.173)/0.5 = 0.654 \).
- Why does DPM-Solver++(2M) need no extra network calls for second order? :: It is multistep: it reuses the previous step's \( \hat x_0 \) to estimate the slope in \( \lambda \).
- What is the first-order special case of DPM-Solver? :: DDIM (η = 0).

### Flashcards
- DDIM paper :: Song, Meng, Ermon, "Denoising Diffusion Implicit Models" (ICLR 2021).
- DDIM update (η = 0) :: \( x_s = \sqrt{\bar\alpha_s}\,\hat x_0 + \sqrt{1-\bar\alpha_s}\,\hat\varepsilon \), with \( \hat x_0 = (x_t - \sqrt{1-\bar\alpha_t}\hat\varepsilon)/\sqrt{\bar\alpha_t} \).
- DDIM as an ODE solver :: Euler on \( d\bar x/d\sigma = \hat\varepsilon \), with \( \bar x = x/\sqrt{\bar\alpha} \), \( \sigma = \sqrt{(1-\bar\alpha)/\bar\alpha} \).
- η in DDIM :: 0 = deterministic DDIM, 1 = DDPM ancestral; intermediate values blend.
- DPM-Solver (Lu et al. 2022) :: Exponential integrator: exact linear part, Taylor expansion of the network term in λ = log(α/σ).
- DPM-Solver++(2M) :: Second-order multistep in \( \hat x_0 \) form; stable under CFG; about 15 to 25 steps.
- DDIM inversion :: Run the deterministic ODE forward from a real image to get its noise; basis of many editing methods.
- NFE :: Number of function (network) evaluations; the true cost unit of a sampler.

# Classifier guidance and classifier-free guidance
<!-- mins: 20 | tags: diffusion, guidance, classifier guidance, classifier-free guidance, CFG, conditioning, negative prompts -->

> [!TLDR]
> A conditional diffusion model sampled honestly follows prompts only loosely. **Guidance** turns up the conditioning: Bayes' rule says the conditional score is the unconditional score plus the gradient of a classifier, so scale that second term. **Classifier guidance** (Dhariwal and Nichol, 2021) uses a separate noisy-image classifier; **classifier-free guidance** (CFG; Ho and Salimans, 2021/2022) gets the same effect from one network trained with and without the condition: \( \tilde\varepsilon = \varepsilon_\varnothing + w(\varepsilon_c - \varepsilon_\varnothing) \). It is why text-to-image works, and why too much of it oversaturates.

> [!DEF] Guidance (diffusion guidance)
> A sampling-time technique for conditional diffusion models that strengthens the influence of the condition (a class label or text prompt) by exaggerating the part of each denoising step that comes from the condition. It makes samples match the condition more closely at the cost of diversity.

> [!DEF] Classifier guidance
> Guidance that uses a separate classifier trained on noisy images: at each sampling step, the gradient of the classifier's log-probability for the desired class is scaled up and added to the diffusion model's score, nudging the sample toward images the classifier recognises as that class.

> [!DEF] Classifier-free guidance (CFG)
> Guidance without a separate classifier: one diffusion network is trained both with and without the condition, and at each sampling step the prediction is pushed from the unconditional output past the conditional one, \( \tilde\varepsilon = \varepsilon_\varnothing + w(\varepsilon_c - \varepsilon_\varnothing) \).

> [!DEF] Guidance scale
> The number \( w \) that sets how strongly guidance is applied: 0 ignores the condition, 1 is plain conditional sampling, and values above 1 exaggerate the condition.
> *Example:* Stable Diffusion 1.x uses \( w = 7.5 \) by default.

## The problem

Train \( \varepsilon_\theta(x_t, t, c) \) on image-caption pairs and sample with the condition \( c \). The samples are diverse, but many only weakly match the caption: web captions are noisy, and maximum-likelihood training spreads probability over everything loosely compatible with \( c \).

GANs had a knob for this, the truncation trick (BigGAN, Brock et al., 2019): sample latents closer to the mean for more typical, less diverse images. Diffusion needed an equivalent dial between **fidelity to the condition** and **diversity**.

## The intuition

> [!ANALOGY] A caricaturist
> A caricaturist starts from what an average face looks like, notes how this person's face **differs** from average, and exaggerates the difference. CFG does the same: the unconditional prediction is the "average image", the conditional prediction minus the unconditional one is "what is distinctive about this prompt", and the guidance scale \( w \) is how much to exaggerate. A little exaggeration makes the likeness unmistakable; too much makes a cartoon.

```diagram
{"type":"plot","title":"CFG toward class B: samples from 100-step DDIM, 200k draws","x":[-3,4],"y":[0,1.8],"xlabel":"x","ylabel":"density","series":[{"label":"true p(x | B)","fn":"exp(-(x-1)*(x-1)/0.5)/sqrt(0.5*PI)","style":"dashed"},{"label":"samples, w = 0 (unconditional)","kind":"line","points":[[-2.95,0.0],[-2.85,0.0],[-2.75,0.001],[-2.65,0.001],[-2.55,0.003],[-2.45,0.006],[-2.35,0.01],[-2.25,0.016],[-2.15,0.026],[-2.05,0.041],[-1.95,0.061],[-1.85,0.089],[-1.75,0.124],[-1.65,0.166],[-1.55,0.214],[-1.45,0.265],[-1.35,0.312],[-1.25,0.352],[-1.15,0.38],[-1.05,0.396],[-0.95,0.398],[-0.85,0.383],[-0.75,0.352],[-0.65,0.314],[-0.55,0.271],[-0.45,0.227],[-0.35,0.189],[-0.25,0.155],[-0.15,0.131],[-0.05,0.119],[0.05,0.117],[0.15,0.128],[0.25,0.151],[0.35,0.184],[0.45,0.225],[0.55,0.271],[0.65,0.318],[0.75,0.356],[0.85,0.385],[0.95,0.402],[1.05,0.402],[1.15,0.383],[1.25,0.351],[1.35,0.307],[1.45,0.26],[1.55,0.214],[1.65,0.167],[1.75,0.124],[1.85,0.089],[1.95,0.062],[2.05,0.041],[2.15,0.026],[2.25,0.016],[2.35,0.009],[2.45,0.005],[2.55,0.003],[2.65,0.001],[2.75,0.001],[2.85,0.0],[2.95,0.0],[3.05,0.0],[3.15,0.0],[3.25,0.0],[3.35,0.0],[3.45,0.0],[3.55,0.0],[3.65,0.0],[3.75,0.0],[3.85,0.0],[3.95,0.0]]}],"steps":[{"series":[{"label":"true p(x | B)","fn":"exp(-(x-1)*(x-1)/0.5)/sqrt(0.5*PI)","style":"dashed"},{"label":"samples, w = 0 (unconditional)","kind":"line","points":[[-2.95,0.0],[-2.85,0.0],[-2.75,0.001],[-2.65,0.001],[-2.55,0.003],[-2.45,0.006],[-2.35,0.01],[-2.25,0.016],[-2.15,0.026],[-2.05,0.041],[-1.95,0.061],[-1.85,0.089],[-1.75,0.124],[-1.65,0.166],[-1.55,0.214],[-1.45,0.265],[-1.35,0.312],[-1.25,0.352],[-1.15,0.38],[-1.05,0.396],[-0.95,0.398],[-0.85,0.383],[-0.75,0.352],[-0.65,0.314],[-0.55,0.271],[-0.45,0.227],[-0.35,0.189],[-0.25,0.155],[-0.15,0.131],[-0.05,0.119],[0.05,0.117],[0.15,0.128],[0.25,0.151],[0.35,0.184],[0.45,0.225],[0.55,0.271],[0.65,0.318],[0.75,0.356],[0.85,0.385],[0.95,0.402],[1.05,0.402],[1.15,0.383],[1.25,0.351],[1.35,0.307],[1.45,0.26],[1.55,0.214],[1.65,0.167],[1.75,0.124],[1.85,0.089],[1.95,0.062],[2.05,0.041],[2.15,0.026],[2.25,0.016],[2.35,0.009],[2.45,0.005],[2.55,0.003],[2.65,0.001],[2.75,0.001],[2.85,0.0],[2.95,0.0],[3.05,0.0],[3.15,0.0],[3.25,0.0],[3.35,0.0],[3.45,0.0],[3.55,0.0],[3.65,0.0],[3.75,0.0],[3.85,0.0],[3.95,0.0]]}],"note":"w = 0: the unconditional model, half the mass at each class (A at −1, B at +1, std 0.5)."},{"series":[{"label":"true p(x | B)","fn":"exp(-(x-1)*(x-1)/0.5)/sqrt(0.5*PI)","style":"dashed"},{"label":"samples, w = 1 (conditional)","kind":"line","points":[[-2.95,0.0],[-2.85,0.0],[-2.75,0.0],[-2.65,0.0],[-2.55,0.0],[-2.45,0.0],[-2.35,0.0],[-2.25,0.0],[-2.15,0.0],[-2.05,0.0],[-1.95,0.0],[-1.85,0.0],[-1.75,0.0],[-1.65,0.0],[-1.55,0.0],[-1.45,0.0],[-1.35,0.0],[-1.25,0.0],[-1.15,0.0],[-1.05,0.0],[-0.95,0.0],[-0.85,0.001],[-0.75,0.001],[-0.65,0.003],[-0.55,0.006],[-0.45,0.011],[-0.35,0.02],[-0.25,0.033],[-0.15,0.053],[-0.05,0.085],[0.05,0.128],[0.15,0.184],[0.25,0.255],[0.35,0.342],[0.45,0.439],[0.55,0.537],[0.65,0.63],[0.75,0.714],[0.85,0.776],[0.95,0.804],[1.05,0.799],[1.15,0.767],[1.25,0.71],[1.35,0.63],[1.45,0.535],[1.55,0.434],[1.65,0.338],[1.75,0.252],[1.85,0.18],[1.95,0.124],[2.05,0.083],[2.15,0.053],[2.25,0.031],[2.35,0.017],[2.45,0.01],[2.55,0.006],[2.65,0.003],[2.75,0.001],[2.85,0.001],[2.95,0.0],[3.05,0.0],[3.15,0.0],[3.25,0.0],[3.35,0.0],[3.45,0.0],[3.55,0.0],[3.65,0.0],[3.75,0.0],[3.85,0.0],[3.95,0.0]]}],"note":"w = 1: plain conditional sampling reproduces p(x|B) = N(1, 0.5²)."},{"series":[{"label":"true p(x | B)","fn":"exp(-(x-1)*(x-1)/0.5)/sqrt(0.5*PI)","style":"dashed"},{"label":"samples, w = 2","kind":"line","points":[[-2.95,0.0],[-2.85,0.0],[-2.75,0.0],[-2.65,0.0],[-2.55,0.0],[-2.45,0.0],[-2.35,0.0],[-2.25,0.0],[-2.15,0.0],[-2.05,0.0],[-1.95,0.0],[-1.85,0.0],[-1.75,0.0],[-1.65,0.0],[-1.55,0.0],[-1.45,0.0],[-1.35,0.0],[-1.25,0.0],[-1.15,0.0],[-1.05,0.0],[-0.95,0.0],[-0.85,0.0],[-0.75,0.0],[-0.65,0.0],[-0.55,0.0],[-0.45,0.0],[-0.35,0.0],[-0.25,0.0],[-0.15,0.0],[-0.05,0.0],[0.05,0.0],[0.15,0.0],[0.25,0.0],[0.35,0.001],[0.45,0.008],[0.55,0.04],[0.65,0.134],[0.75,0.321],[0.85,0.573],[0.95,0.824],[1.05,1.017],[1.15,1.122],[1.25,1.126],[1.35,1.051],[1.45,0.927],[1.55,0.776],[1.65,0.621],[1.75,0.474],[1.85,0.344],[1.95,0.239],[2.05,0.159],[2.15,0.101],[2.25,0.063],[2.35,0.037],[2.45,0.02],[2.55,0.011],[2.65,0.006],[2.75,0.003],[2.85,0.001],[2.95,0.001],[3.05,0.0],[3.15,0.0],[3.25,0.0],[3.35,0.0],[3.45,0.0],[3.55,0.0],[3.65,0.0],[3.75,0.0],[3.85,0.0],[3.95,0.0]]}],"note":"w = 2: mean 1.32, std 0.35. Samples move away from class A and narrow."},{"series":[{"label":"true p(x | B)","fn":"exp(-(x-1)*(x-1)/0.5)/sqrt(0.5*PI)","style":"dashed"},{"label":"samples, w = 4","kind":"line","points":[[-2.95,0.0],[-2.85,0.0],[-2.75,0.0],[-2.65,0.0],[-2.55,0.0],[-2.45,0.0],[-2.35,0.0],[-2.25,0.0],[-2.15,0.0],[-2.05,0.0],[-1.95,0.0],[-1.85,0.0],[-1.75,0.0],[-1.65,0.0],[-1.55,0.0],[-1.45,0.0],[-1.35,0.0],[-1.25,0.0],[-1.15,0.0],[-1.05,0.0],[-0.95,0.0],[-0.85,0.0],[-0.75,0.0],[-0.65,0.0],[-0.55,0.0],[-0.45,0.0],[-0.35,0.0],[-0.25,0.0],[-0.15,0.0],[-0.05,0.0],[0.05,0.0],[0.15,0.0],[0.25,0.0],[0.35,0.0],[0.45,0.0],[0.55,0.0],[0.65,0.0],[0.75,0.0],[0.85,0.0],[0.95,0.004],[1.05,0.044],[1.15,0.205],[1.25,0.541],[1.35,0.96],[1.45,1.294],[1.55,1.433],[1.65,1.378],[1.75,1.19],[1.85,0.947],[1.95,0.707],[2.05,0.498],[2.15,0.328],[2.25,0.203],[2.35,0.12],[2.45,0.07],[2.55,0.039],[2.65,0.02],[2.75,0.01],[2.85,0.005],[2.95,0.002],[3.05,0.001],[3.15,0.0],[3.25,0.0],[3.35,0.0],[3.45,0.0],[3.55,0.0],[3.65,0.0],[3.75,0.0],[3.85,0.0],[3.95,0.0]]}],"note":"w = 4: mean 1.67, std 0.28. More 'B-like' than any typical B, less diverse."},{"series":[{"label":"true p(x | B)","fn":"exp(-(x-1)*(x-1)/0.5)/sqrt(0.5*PI)","style":"dashed"},{"label":"samples, w = 8","kind":"line","points":[[-2.95,0.0],[-2.85,0.0],[-2.75,0.0],[-2.65,0.0],[-2.55,0.0],[-2.45,0.0],[-2.35,0.0],[-2.25,0.0],[-2.15,0.0],[-2.05,0.0],[-1.95,0.0],[-1.85,0.0],[-1.75,0.0],[-1.65,0.0],[-1.55,0.0],[-1.45,0.0],[-1.35,0.0],[-1.25,0.0],[-1.15,0.0],[-1.05,0.0],[-0.95,0.0],[-0.85,0.0],[-0.75,0.0],[-0.65,0.0],[-0.55,0.0],[-0.45,0.0],[-0.35,0.0],[-0.25,0.0],[-0.15,0.0],[-0.05,0.0],[0.05,0.0],[0.15,0.0],[0.25,0.0],[0.35,0.0],[0.45,0.0],[0.55,0.0],[0.65,0.0],[0.75,0.0],[0.85,0.0],[0.95,0.0],[1.05,0.0],[1.15,0.0],[1.25,0.0],[1.35,0.0],[1.45,0.003],[1.55,0.042],[1.65,0.22],[1.75,0.625],[1.85,1.151],[1.95,1.549],[2.05,1.657],[2.15,1.489],[2.25,1.173],[2.35,0.836],[2.45,0.544],[2.55,0.326],[2.65,0.187],[2.75,0.103],[2.85,0.052],[2.95,0.024],[3.05,0.01],[3.15,0.004],[3.25,0.002],[3.35,0.001],[3.45,0.0],[3.55,0.0],[3.65,0.0],[3.75,0.0],[3.85,0.0],[3.95,0.0]]}],"note":"w = 8: mean 2.1, std 0.24: pushed past the data. In images this is oversaturation and caricature."}],"caption":"Guidance trades diversity for class-typicality, and overshoots the data at high w."}
```

## How it works

**Bayes' rule for scores.** Since \( p(x \mid c) = p(c \mid x)\,p(x)/p(c) \) and \( p(c) \) does not depend on \( x \):

$$
\nabla_x \log p_t(x \mid c) = \nabla_x \log p_t(x) + \nabla_x \log p_t(c \mid x)
$$

The conditional score is the unconditional score plus the gradient of a **noisy-input classifier** \( p_t(c \mid x_t) \). Guidance multiplies the classifier term by a scale \( s > 1 \), which (ideally) targets the sharpened distribution \( \tilde p(x \mid c) \propto p(x)\,p(c \mid x)^{s} \).

**Classifier guidance** (Dhariwal and Nichol, "Diffusion Models Beat GANs on Image Synthesis", 2021). Train a classifier \( p_\phi(c \mid x_t, t) \) on noisy images, then shift the noise prediction:

$$
\tilde\varepsilon = \varepsilon_\theta(x_t, t) - s\,\sqrt{1-\bar\alpha_t}\;\nabla_{x_t}\log p_\phi(c \mid x_t, t)
$$

(using \( \varepsilon = -\sqrt{1-\bar\alpha_t}\times \)score). Their guided ADM reached FID 4.59 on ImageNet 256×256, beating BigGAN. Drawbacks: an extra classifier trained on noisy data, and its gradients can be adversarial (they improve the classifier's opinion without improving the image).

**Classifier-free guidance** (Ho and Salimans, NeurIPS 2021 workshop; arXiv 2022). Train **one** network, replacing \( c \) with a null token \( \varnothing \) for a random 10 to 20% of examples, so it learns both \( \varepsilon_\theta(x_t, c) \) and \( \varepsilon_\theta(x_t, \varnothing) \). At sampling time:

$$
\tilde\varepsilon = \varepsilon_\theta(x_t, \varnothing) + w\,\big(\varepsilon_\theta(x_t, c) - \varepsilon_\theta(x_t, \varnothing)\big)
$$

\( w \) is the **guidance scale**: \( w = 0 \) is unconditional, \( w = 1 \) is plain conditional, \( w > 1 \) extrapolates past the conditional prediction. (Ho and Salimans wrote it as \( (1+w)\varepsilon_c - w\varepsilon_\varnothing \); same thing with \( w \) shifted by one. Stable Diffusion 1.x's default "7.5" uses the form above.) The difference \( \varepsilon_c - \varepsilon_\varnothing \) is proportional to \( -\nabla\log p(c \mid x_t) \): an **implicit classifier** built from the generative model itself.

```diagram
{"type":"flow","title":"One CFG sampling step","gap":[168,80],"nodes":[
 {"id":"x","label":"x_t, t","kind":"tensor","col":0,"row":0.5},
 {"id":"c","label":"ε_θ(x_t, c)","sub":"with the prompt","col":1,"row":0},
 {"id":"u","label":"ε_θ(x_t, ∅)","sub":"empty or negative prompt","col":1,"row":1},
 {"id":"g","label":"ε̃ = ε_∅ + w (ε_c − ε_∅)","sub":"extrapolate","col":2,"row":0.5,"hl":true},
 {"id":"s","label":"solver step","sub":"DDIM / DPM-Solver++","col":2,"row":1.6}],
 "edges":[{"from":"x","to":"c"},{"from":"x","to":"u"},{"from":"c","to":"g"},{"from":"u","to":"g"},{"from":"g","to":"s"},{"from":"s","to":"x","label":"x_{t−1}","style":"dashed","bend":40}],
 "caption":"Two forward passes per step (batched together), so CFG doubles sampling cost."}
```

> [!DEF] Negative prompt
> Text describing what an image should NOT contain, used in place of the empty prompt in classifier-free guidance so each step is pushed toward the prompt and away from the negative description.

> [!KEY] Negative prompts are just a different "unconditional" branch
> Replace \( \varnothing \) by the embedding of a negative prompt ("blurry, extra fingers"). The guidance direction becomes "toward the prompt **and away from** the negative prompt".

**Typical scales.** SD 1.x defaults to \( w = 7.5 \) and SDXL is usually run at about 5 to 7. FLUX.1 [dev] (Black Forest Labs, 2024) is **guidance-distilled**: the guidance scale is an input, and one pass imitates the two-pass CFG output, default 3.5 (the idea of Meng et al., "On Distillation of Guided Diffusion Models", 2023).

## Worked example

1. **One guided prediction.** At \( \bar\alpha_t = 0.64 \), \( x_t = 1.3 \), suppose \( \varepsilon_\varnothing = 0.20 \) and \( \varepsilon_c = -0.40 \). With \( w = 3 \): \( \tilde\varepsilon = 0.20 + 3\times(-0.60) = -1.60 \). Clean estimates: unconditional \( (1.3 - 0.6\times0.2)/0.8 = 1.475 \); conditional \( (1.3 + 0.24)/0.8 = 1.925 \); guided \( (1.3 + 0.96)/0.8 = 2.825 \). Guidance moves \( \hat x_0 \) three times as far as conditioning alone did.
2. **The ideal target for Gaussians.** Let \( p(x) = \mathcal{N}(0, 2) \) and \( p(x \mid c) = \mathcal{N}(1, 1) \). The tilted target \( p(x)\,p(c\mid x)^{w} \propto p(x\mid c)^{w}\,p(x)^{1-w} \) is Gaussian with precision \( w/1 + (1-w)/2 \). For \( w = 3 \): precision \( 3 - 1 = 2 \) (variance 0.5), mean \( 0.5\times(3\times1) = 1.5 \). Pushed away from the unconditional mean and narrower: more "\( c \)-like", less diverse.
3. **Reality differs.** In the stepper, \( w = 4 \) gives samples with mean 1.67 and std 0.28, while the ideal tilt of that two-class toy has mean 1.06 and std 0.45. CFG does **not** sample the tilted distribution; it overshoots (see Deep).

> [!TRY] Guidance scale vs diversity, and CFG vs the "ideal" tilted target
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> mu, sd = np.array([-1.0, 1.0]), 0.5          # class A ~ N(-1, 0.5^2), class B ~ N(+1, 0.5^2), equal priors
> def eps(x, ab, cls=None):                    # exact noise predictor; cls=None -> unconditional (both classes)
>     a, v = np.sqrt(ab), ab * sd**2 + 1 - ab  # x_t | class k ~ N(a mu_k, v)
>     ks = [0, 1] if cls is None else [cls]
>     lp = np.stack([-(x - a * mu[k])**2 / (2 * v) for k in ks], 1)          # (N, K)
>     r = np.exp(lp - lp.max(1, keepdims=True)); r /= r.sum(1, keepdims=True)
>     score = (r * np.stack([(a * mu[k] - x) / v for k in ks], 1)).sum(1)   # grad log p_t(x [| c])
>     return -np.sqrt(1 - ab) * score                                         # eps = -sqrt(1-ab) * score
>
> abar = np.cumprod(1 - np.linspace(1e-4, 0.02, 1000))
> ts = np.linspace(999, 0, 100).round().astype(int)
> def sample(w, n=20_000):                     # DDIM (eta = 0), 100 steps, CFG on class B
>     x = rng.standard_normal(n)
>     for i, t in enumerate(ts):
>         ab, nxt = abar[t], (abar[ts[i + 1]] if i + 1 < len(ts) else 1.0)
>         e_u, e_c = eps(x, ab), eps(x, ab, cls=1)
>         e = e_u + w * (e_c - e_u)            # classifier-free guidance; w = 1 is plain conditional sampling
>         x0 = (x - np.sqrt(1 - ab) * e) / np.sqrt(ab)
>         x = np.sqrt(nxt) * x0 + np.sqrt(1 - nxt) * e
>     return x
>
> g = np.linspace(-6, 8, 20001)                # the "ideal" tilted target p(x|B)^w p(x)^(1-w), on a grid
> pB = np.exp(-(g - 1)**2 / (2 * sd**2)); pX = 0.5 * pB + 0.5 * np.exp(-(g + 1)**2 / (2 * sd**2))
> print(" w | sample mean  std  P(looks like A) | tilted-target mean  std")
> for w in [0, 1, 2, 4, 8]:
>     x = sample(w)
>     tilt = pB**w * pX**(1 - w); tilt /= tilt.sum(); tm = (g * tilt).sum(); ts_ = np.sqrt(((g - tm)**2 * tilt).sum())
>     print(f"{w:2d} | {x.mean():11.3f} {x.std():5.3f} {np.mean(x < 0):15.3f} | {tm:18.3f} {ts_:5.3f}")
> ```
> Expected: \( w = 1 \) reproduces \( \mathcal{N}(1, 0.5^2) \) (about 2% of samples fall on A's side, as for the true class); larger \( w \) removes those, raises the mean (1.32, 1.67, 2.11) and shrinks the std (0.35, 0.28, 0.24), far beyond the tilted target (mean about 1.04 to 1.09). Then try applying guidance only when \( 0.1 < \bar\alpha_t < 0.9 \) (a guidance interval) and compare.

> [!PITFALL] "Higher guidance = better"
> FID typically improves from \( w = 1 \) to a small optimum (often around 1.1 to 2 on ImageNet) and then worsens, while prompt adherence (CLIP score) keeps rising and diversity keeps falling. Text-to-image defaults sit well past the FID optimum because people prefer adherence. At large \( w \), \( \hat x_0 \) leaves the data range: oversaturated colours, burnt contrast, repeated "typical" compositions. Fixes: dynamic thresholding (Imagen, 2022), CFG rescale (Lin et al., 2024), guidance intervals, adaptive projected guidance (Sadat et al., 2024).

> [!PITFALL] Forgetting the condition dropout
> CFG needs the unconditional branch to be trained. A model fine-tuned without dropping \( c \) (or a LoRA trained only on captions) can silently break \( \varepsilon_\theta(x_t, \varnothing) \), and guidance then extrapolates from garbage.

> [!DEEP] What guidance really does, and the 2024 refinements
> **The implicit classifier.** If \( \varepsilon_\theta(\cdot, c) \) and \( \varepsilon_\theta(\cdot, \varnothing) \) are optimal, \( \varepsilon_c - \varepsilon_\varnothing = -\sqrt{1-\bar\alpha_t}\,\big(\nabla\log p_t(x\mid c) - \nabla\log p_t(x)\big) = -\sqrt{1-\bar\alpha_t}\,\nabla\log p_t(c\mid x) \). So CFG's score is \( \nabla\log p_t(x) + w\,\nabla\log p_t(c\mid x) \), the classifier-guidance form with the classifier replaced by Bayes' rule on the generative model. No adversarial gradients, because there is no separate classifier to fool.
>
> **It is not the score of any diffused distribution.** The ideal target is \( \tilde p_0 \propto p_0(x)p_0(c\mid x)^w \), whose noised version at time \( t \) has score \( \nabla\log(\tilde p_0 * \mathcal{N}_t) \). But \( p_t(x)\,p_t(c\mid x)^w \ne \tilde p_0 * \mathcal{N}_t \) for \( w \ne 1 \), because noising does not commute with powers. Guided sampling therefore follows a family of distributions that is not a diffusion of anything, and the endpoint is not \( \tilde p_0 \). Chidambaram et al. ("What does guidance do? A fine-grained analysis in a simple setting", 2024) proved that for mixtures with compact support, guidance pushes samples toward the extremes of the class's support, away from other classes, exactly the overshoot in the toy. Bradley and Nakkiran ("Classifier-Free Guidance is a Predictor-Corrector", 2024) showed CFG in the SDE limit equals a DDIM step on one distribution plus Langevin correction toward a sharpened \( p_t(x\mid c)^{w}p_t(x)^{1-w} \).
>
> **Where guidance helps.** At high noise, guidance makes every sample commit early to the most typical layout (diversity collapse). At low noise it barely matters (the condition is already determined). Kynkäänniemi et al. ("Applying Guidance in a Limited Interval Improves Sample and Distribution Quality in Diffusion Models", 2024) applied CFG only at middle noise levels and improved the ImageNet-512 FID record from 1.81 to 1.40 with EDM2-XXL, also saving compute.
>
> **Autoguidance.** Karras et al. ("Guiding a Diffusion Model with a Bad Version of Itself", 2024) replaced the unconditional branch with a **smaller, less-trained** version of the same conditional model: \( D_1 + w(D_1 - D_0) \). The difference isolates "what the good model knows that the bad one does not" (mostly quality, not class), so it improves images without collapsing diversity: FID 1.25 on ImageNet-512 and 1.01 on ImageNet-64, and it works for unconditional models too (EDM2-S unconditional 11.67 to 3.86).
>
> **Cost.** CFG doubles NFE. Remedies: guidance distillation (Meng et al., 2023) into a single pass with \( w \) as input; guidance only in an interval; caching the unconditional branch across steps.

> [!REMEMBER]
> - Bayes for scores: \( \nabla\log p(x\mid c) = \nabla\log p(x) + \nabla\log p(c\mid x) \); guidance scales the classifier term.
> - CFG: train with condition dropout, sample with \( \tilde\varepsilon = \varepsilon_\varnothing + w(\varepsilon_c - \varepsilon_\varnothing) \); 2× cost; negative prompts replace \( \varnothing \).
> - Guidance trades diversity for adherence and overshoots the data at high \( w \); interval guidance and autoguidance are the 2024 fixes.

### Check yourself
- Why does classifier guidance need a classifier trained on noisy images? :: The guidance gradient is evaluated at noisy \( x_t \) at every step; a clean-image classifier gives meaningless gradients there.
- With \( \varepsilon_\varnothing = 0.1 \), \( \varepsilon_c = 0.3 \), \( w = 5 \), what is \( \tilde\varepsilon \)? :: \( 0.1 + 5\times0.2 = 1.1 \).
- How is the unconditional model obtained in CFG? :: The same network, trained with the condition replaced by a null token for about 10 to 20% of examples.
- Does CFG sample exactly from \( p(x)\,p(c\mid x)^w \)? :: No; noising does not commute with the power, so guided scores are not scores of a diffused distribution, and samples overshoot.
- Why apply guidance only at middle noise levels? :: At high noise it collapses diversity (early commitment), at low noise it does little; the interval keeps the benefit (Kynkäänniemi et al. 2024).

### Flashcards
- Score form of Bayes' rule :: \( \nabla\log p(x\mid c) = \nabla\log p(x) + \nabla\log p(c\mid x) \).
- Classifier guidance (Dhariwal & Nichol 2021) :: \( \tilde\varepsilon = \varepsilon_\theta - s\sqrt{1-\bar\alpha_t}\,\nabla\log p_\phi(c\mid x_t) \); needs a noisy-image classifier; ADM-G FID 4.59 ImageNet 256.
- Classifier-free guidance (Ho & Salimans) :: \( \tilde\varepsilon = \varepsilon_\varnothing + w(\varepsilon_c - \varepsilon_\varnothing) \), one network trained with condition dropout.
- Implicit classifier :: \( \varepsilon_c - \varepsilon_\varnothing \propto -\nabla\log p_t(c\mid x_t) \).
- Negative prompt :: Use the negative prompt's embedding in place of the null condition in CFG.
- Guidance interval (2024) :: Apply CFG only at middle noise levels; ImageNet-512 FID 1.81 to 1.40.
- Autoguidance (Karras et al. 2024) :: Guide with a weaker version of the same model instead of the unconditional one; better quality without diversity loss.
- Guidance distillation :: Train a one-pass model that takes \( w \) as input and matches two-pass CFG (Meng et al. 2023; FLUX.1 dev).

# Latent diffusion (Stable Diffusion) and U-Net vs DiT backbones
<!-- mins: 22 | tags: latent diffusion, Stable Diffusion, VAE, U-Net, DiT, cross-attention, adaLN-Zero, MM-DiT -->

> [!TLDR]
> Pixel-space diffusion spends most of its compute on imperceptible detail. **Latent diffusion** (Rombach et al., "High-Resolution Image Synthesis with Latent Diffusion Models", CVPR 2022) first trains an autoencoder that compresses images about 48× into a latent grid, then runs diffusion there, conditioning on text through cross-attention. That is Stable Diffusion. The denoising network began as a convolutional **U-Net**; since **DiT** (Peebles and Xie, ICCV 2023) the field has moved to **Transformers on latent patches**, which scale predictably and power SD3, FLUX and today's video models.

> [!DEF] Latent diffusion model (LDM)
> A diffusion model that runs in the compressed latent space of a separately trained autoencoder instead of on raw pixels: images are encoded into a small grid of latent values, diffusion generates such a grid, and the decoder turns it back into an image once at the end.
> *Example:* Stable Diffusion turns a 512×512×3 image into a 64×64×4 latent.

> [!DEF] U-Net
> A convolutional network shaped like a "U": an encoder path repeatedly halves the spatial resolution, a decoder path doubles it back, and skip connections copy features from each encoder level directly to the matching decoder level so fine detail is not lost.

> [!DEF] Diffusion Transformer (DiT)
> A diffusion denoiser built from a standard Transformer: the (latent) image is cut into small square patches, each patch becomes a token, the Transformer processes the token sequence, and the outputs are reassembled into an image-shaped prediction.

> [!DEF] Cross-attention
> An attention layer in which one sequence supplies the queries and a different sequence supplies the keys and values, so each element of the first (for example, each image location) gathers information from the second (for example, the prompt's word vectors).

## The problem

A 512×512 RGB image has 786,432 numbers, and a diffusion model evaluates its network on the full image at every step, for every sample, during both training and sampling. Pixel-space models (ADM, Imagen's base model) worked, but needed cascades of super-resolution models and huge compute.

Rombach et al. observed that likelihood-trained models spend most of their bits on **imperceptible** high-frequency detail (perceptual compression) and comparatively few on layout and meaning (semantic compression). Only the second needs the expensive, iterative generative model.

## The intuition

> [!ANALOGY] Architect and builder
> An architect designs on a compact blueprint, not brick by brick; a builder turns blueprints into walls using fixed, well-practised rules. In latent diffusion the **decoder** is the builder (trained once, it knows how textures and edges look) and the **diffusion model** is the architect, working on a 64×64 blueprint where every cell means something.

```diagram
{"type":"flow","title":"Latent diffusion: train the autoencoder once, diffuse in its latent space","gap":[172,92],"nodes":[
 {"id":"x","label":"image x","sub":"512×512×3","col":0,"row":0},
 {"id":"e","label":"encoder E","sub":"frozen after stage 1","col":1,"row":0},
 {"id":"z","label":"latent z","sub":"64×64×4","kind":"tensor","col":2,"row":0},
 {"id":"txt","label":"text encoder","sub":"CLIP / T5, frozen","col":0,"row":1},
 {"id":"net","label":"denoiser ε_θ(z_t, t, text)","sub":"U-Net or DiT","col":1,"row":1,"hl":true},
 {"id":"zt","label":"z_t = √ᾱ z + √(1−ᾱ) ε","kind":"tensor","col":2,"row":1},
 {"id":"d","label":"decoder D","sub":"latent → pixels","col":1,"row":2},
 {"id":"out","label":"image","sub":"after sampling","col":2,"row":2}],
 "edges":[{"from":"x","to":"e"},{"from":"e","to":"z"},{"from":"z","to":"zt","label":"noise"},{"from":"zt","to":"net"},{"from":"txt","to":"net","label":"cross-attn"},{"from":"net","to":"d","label":"sampled z₀","style":"dashed"},{"from":"d","to":"out"}],
 "caption":"Stage 1 trains E and D; stage 2 trains only the denoiser on latents. Sampling never touches the encoder."}
```

## How it works

**Stage 1: the autoencoder.** An encoder \( E \) maps \( x \in \mathbb{R}^{H\times W\times 3} \) to \( z = E(x) \in \mathbb{R}^{H/f \times W/f \times c} \), and a decoder \( D \) reconstructs \( \hat x = D(z) \). \( f \) is the downsampling factor (8 in Stable Diffusion) and \( c \) the latent channels (4 in SD 1.x and SDXL; 16 in SD3 and FLUX). The loss mixes pixel L1, a perceptual LPIPS loss, a patch-GAN adversarial loss (for crisp textures) and a **tiny** KL penalty toward \( \mathcal{N}(0, I) \) (weight about \( 10^{-6} \)) so the latent stays well-scaled without becoming a blurry VAE.

**Stage 2: diffusion on latents.** Everything from the DDPM lesson applies with \( x_0 \) replaced by \( z \), scaled to roughly unit variance (SD 1.x multiplies by 0.18215):

$$
\mathcal{L} = \mathbb{E}_{z = E(x),\ \varepsilon,\ t}\ \big\|\varepsilon - \varepsilon_\theta(z_t, t, \tau(y))\big\|^2
$$

Here \( y \) is the caption and \( \tau \) a frozen text encoder producing a sequence of token vectors. Sampling denoises a random latent, then decodes once: \( x = D(z_0) \).

**Text conditioning by cross-attention.** Inside the denoiser, the spatial features act as queries and the text tokens as keys and values:

$$
\mathrm{CrossAttn}(h, \tau) = \operatorname{softmax}\!\Big(\frac{(hW_Q)(\tau W_K)^\top}{\sqrt{d}}\Big)\,\tau W_V
$$

\( h \in \mathbb{R}^{N\times d_h} \) holds the \( N \) spatial positions, \( \tau \in \mathbb{R}^{77\times 768} \) the CLIP token vectors (SD 1.x), and the \( N\times77 \) attention map says which words each location listens to. Prompt-to-Prompt editing (Hertz et al., 2022) works by editing exactly these maps.

**Backbone 1: the U-Net.** Inherited from DDPM and ADM: a convolutional encoder that halves resolution several times, a decoder that doubles it back, and **skip connections** that pass fine detail across. Residual blocks receive the timestep embedding (sinusoidal features through an MLP) as a per-channel scale and shift; self- and cross-attention layers sit at the lower resolutions. SD 1.5's U-Net has 860M parameters; SDXL's (Podell et al., 2023) 2.6B with two text encoders.

> [!DEF] Adaptive layer normalization (adaLN)
> A layer normalization whose per-channel scale and shift are not fixed learned constants but are computed from a conditioning input (such as the timestep or class) by a small network, so the condition modulates every layer.

**Backbone 2: the Diffusion Transformer (DiT).** Cut the latent into \( p\times p \) patches, linearly embed each as a token, add positional embeddings, and run a stack of standard Transformer blocks; a final linear layer maps tokens back to patches. Conditioning (timestep, class or pooled text) enters through **adaLN-Zero**:

$$
h = x + \alpha \odot \mathrm{Sublayer}\big(\mathrm{LN}(x)\odot(1+\gamma) + \beta\big),\qquad (\gamma, \beta, \alpha) = \mathrm{MLP}(c)
$$

\( \gamma, \beta \) are a per-channel scale and shift of the LayerNorm output, and \( \alpha \) a gate on the residual branch. The MLP is initialized to output zeros, so \( \alpha = 0 \) and **every block starts as the identity**, which stabilizes training of deep stacks.

```diagram
{"type":"stack","title":"DiT block with adaLN-Zero","layers":[
 {"label":"x + α₂ ⊙ MLP(…)","sub":"gated residual","tag":"out"},
 {"label":"Pointwise MLP","sub":"4× width"},
 {"label":"LayerNorm, then scale γ₂ and shift β₂"},
 {"label":"x + α₁ ⊙ Attention(…)","sub":"gated residual","hl":true},
 {"label":"Multi-head self-attention over patches"},
 {"label":"LayerNorm, then scale γ₁ and shift β₁","tag":"in"}],
 "side":[{"label":"MLP sublayer","from":0,"to":2},{"label":"Attention sublayer","from":3,"to":5}],
 "caption":"Six vectors (γ, β, α for each sublayer) come from the timestep and condition embedding; α starts at zero."}
```

> [!KEY] Why DiT won
> Peebles and Xie showed FID falls smoothly as network compute (Gflops) grows, whether by more depth, more width or smaller patches. DiT-XL/2 (675M parameters, about 119 Gflops) reached FID 2.27 on ImageNet 256×256 with CFG. Transformers also handle variable resolutions and aspect ratios, video (patches in time too) and multimodal sequences with one recipe that the LLM world had already optimized.

**MM-DiT** (Esser et al., "Scaling Rectified Flow Transformers for High-Resolution Image Synthesis", SD3, 2024) treats text tokens as first-class: separate weights for the text and image streams, but **one joint attention** over the concatenated sequence, so text representations update too. FLUX.1 (Black Forest Labs, August 2024; 12B parameters) uses the same idea with rotary position embeddings, and both are trained with rectified flow (two lessons on).

```diagram
{"type":"compare","title":"U-Net vs DiT as the denoiser","cols":[
 {"title":"U-Net (SD 1.x, SDXL)","points":["Convs at many resolutions + skips","Strong locality bias: data-efficient","Text via cross-attention layers","Scaling rules irregular, fixed-ish resolution"],"verdict":"2020–2023 default"},
 {"title":"DiT / MM-DiT (SD3, FLUX, video)","points":["Patches → tokens → Transformer","Weak bias: needs data and compute","Conditioning via adaLN or joint attention","FID improves smoothly with Gflops"],"verdict":"2024– default","hl":true}],
 "caption":"Same diffusion objective, different function approximator; the loss and samplers do not change."}
```

## Worked example

1. **Compression.** 512×512×3 = 786,432 values become 64×64×4 = 16,384: **48× fewer**. Every one of, say, 30 sampling steps runs on the small tensor; the decoder runs once.
2. **DiT sequence length.** With patch size \( p = 2 \): \( (64/2)^2 = 1{,}024 \) tokens. Each token carries \( 2\times2\times4 = 16 \) latent values.
3. **Resolution scaling.** At 1024×1024 the latent is 128×128 and \( p = 2 \) gives 4,096 tokens: 4× the tokens and, for self-attention (cost \( \propto N^2 \)), **16×** the attention compute. This is why high-resolution models use \( f = 16 \) or 32 autoencoders, or larger patches.
4. **Pixel space for contrast.** DiT on raw 512×512 pixels with \( p = 2 \) would have 65,536 tokens: 4,096× the attention cost of the latent version.

> [!TRY] Patchify, adaLN-Zero, cross-attention and the token budget
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
>
> # 1) Patchify a latent into DiT tokens and back (Peebles & Xie 2023 use p = 2 on SD-VAE latents)
> def patchify(z, p):                       # z: (C, H, W) -> tokens (H/p * W/p, p*p*C)
>     C, H, W = z.shape
>     t = z.reshape(C, H // p, p, W // p, p).transpose(1, 3, 2, 4, 0)   # (H/p, W/p, p, p, C)
>     return t.reshape((H // p) * (W // p), p * p * C)
> def unpatchify(tok, C, H, W, p):
>     t = tok.reshape(H // p, W // p, p, p, C).transpose(4, 0, 2, 1, 3)  # (C, H/p, p, W/p, p)
>     return t.reshape(C, H, W)
> z = rng.standard_normal((4, 64, 64))       # SD 1.x latent for a 512x512 image: (4, 64, 64)
> tok = patchify(z, 2)
> print("latent", z.shape, "-> tokens", tok.shape, "| round trip exact:", np.array_equal(unpatchify(tok, 4, 64, 64, 2), z))
>
> # 2) adaLN-Zero: conditioning regresses (shift, scale, gate); gate starts at 0 so every block starts as identity
> d = 16
> def layernorm(x): return (x - x.mean(-1, keepdims=True)) / np.sqrt(x.var(-1, keepdims=True) + 1e-6)
> W_mlp = rng.standard_normal((d, d)) / np.sqrt(d)              # stand-in for attention / MLP sublayer
> W_ada = np.zeros((d, 3 * d))                                  # adaLN-Zero: modulation projection initialised to zero
> def dit_sublayer(x, c):                                       # x: (N, d) tokens, c: (d,) timestep+class embedding
>     shift, scale, gate = np.split(c @ W_ada, 3)               # each (d,)
>     h = layernorm(x) * (1 + scale) + shift                    # adaptive LayerNorm
>     return x + gate * np.tanh(h @ W_mlp)                      # gated residual
> x = rng.standard_normal((1024, d)); c = rng.standard_normal(d)
> print("block is identity at init:", np.allclose(dit_sublayer(x, c), x))
> W_ada = rng.standard_normal((d, 3 * d)) * 0.02                # after some training the gate opens
> print("after training, mean |change|:", np.abs(dit_sublayer(x, c) - x).mean().round(4))
>
> # 3) Cross-attention: image tokens query text tokens (SD 1.x: 77 CLIP tokens of width 768)
> def cross_attention(img, txt, Wq, Wk, Wv):
>     Q, K, V = img @ Wq, txt @ Wk, txt @ Wv                    # (N, dk), (77, dk), (77, dk)
>     A = Q @ K.T / np.sqrt(Q.shape[1])                         # (N, 77) image-to-word scores
>     A = np.exp(A - A.max(1, keepdims=True)); A /= A.sum(1, keepdims=True)
>     return A @ V, A                                           # (N, dk): each pixel gets a mix of word vectors
> img, txt = rng.standard_normal((4096, 320)), rng.standard_normal((77, 768))
> out, A = cross_attention(img, txt, *(rng.standard_normal(s) / 30 for s in [(320, 64), (768, 64), (768, 64)]))
> print("cross-attn out", out.shape, "| attention map", A.shape, "| rows sum to 1:", np.allclose(A.sum(1), 1))
>
> # 4) Latent scale factor: rescale latents to unit variance before diffusion (SD 1.x uses 0.18215)
> raw = 5.49 * rng.standard_normal(1_000_000)                   # pretend encoder outputs with std ~5.5
> print("scale factor = 1/std =", round(1 / raw.std(), 5))
>
> # 5) Sequence length and self-attention cost: pixels vs latents
> print(f"{'setting':34s} {'tokens':>7s} {'attn cost vs SD1 latent':>24s}")
> for name, H, f, p in [("512px pixels, patch 2", 512, 1, 2), ("512px latent f=8, patch 2", 512, 8, 2),
>                       ("1024px latent f=8, patch 2", 1024, 8, 2), ("1024px latent f=16, patch 1", 1024, 16, 1),
>                       ("256px pixels, patch 16 (JiT 2025)", 256, 1, 16)]:
>     n = (H // f // p) ** 2
>     print(f"{name:34s} {n:7d} {n**2 / 1024**2:24.2f}")
> ```
> Expected: 1,024 tokens of width 16 with an exact round trip; the adaLN-Zero block is exactly the identity at initialization; a 4,096×77 attention map whose rows sum to 1; a scale factor near 0.182; and a 4,096× attention-cost gap between pixel and latent tokens.

> [!PITFALL] Forgetting the latent scale factor
> Diffusion schedules assume data of roughly unit variance. Feed raw SD-VAE latents (std about 5.5) and the noise at every step is effectively 5× too small relative to the signal: the model trains on a different SNR curve than the sampler uses. Every latent-diffusion codebase multiplies by a per-autoencoder constant (0.18215 for SD 1.x, 0.13025 for SDXL), and newer ones also subtract a shift.

> [!PITFALL] "Better reconstruction means a better generator"
> More latent channels or less compression improve reconstruction but make the latent harder to model: the diffusion model must now generate more information. SD3 moved from 4 to 16 channels and needed a bigger model to benefit. Yao et al. ("Reconstruction vs. Generation: Taming Optimization Dilemma in Latent Diffusion Models", 2025) call this the reconstruction-generation dilemma and align the latent with a pretrained vision model to resolve it.

> [!DEEP] Design notes an expert should know
> **Why tiny KL and a GAN loss.** A plain VAE with a full-weight KL blurs (it averages over posterior uncertainty), which caps image quality at the decoder. LDM's KL weight of about \( 10^{-6} \) only prevents arbitrary latent scales; the adversarial and LPIPS terms (as in VQGAN, Esser et al., 2021) make the decoder hallucinate plausible high-frequency texture. The decoder is therefore itself a (conditional) generative model, and its failure modes (garbled small text, faces at low resolution) are inherited by every sample.
>
> **adaLN-Zero, precisely.** DiT compared in-context conditioning (append \( c \) as tokens), cross-attention, adaLN and adaLN-Zero; adaLN-Zero gave the best FID at the lowest cost. Zero-initializing \( \alpha \) makes each residual block the identity at step 0 (the same trick as zero-initializing the last layer of a ResNet branch, Goyal et al. 2017), so gradients flow through a deep stack cleanly and the network learns to use conditioning gradually. In text-to-image DiTs the pooled text vector drives adaLN while the token sequence enters via cross- or joint attention.
>
> **Compute accounting.** DiT Gflops scale as \( \approx L\cdot(24 N d^2 + 4 N^2 d) \) for \( L \) blocks, \( N \) tokens and width \( d \): the \( N^2 \) attention term dominates at high resolution. Patch size trades tokens for per-token detail: halving \( p \) quadruples \( N \). Peebles and Xie found smaller patches improved FID at fixed parameters precisely because compute grew. Video multiplies \( N \) by the number of latent frames, which is why video autoencoders compress time 4× as well.
>
> **Joint attention (MM-DiT).** Concatenate image tokens \( X \) and text tokens \( C \), each with its own QKV weights and MLPs, then run attention over \( [X; C] \). Image-to-text attention gives cross-attention's effect, text-to-image attention lets the text representation adapt to the picture being drawn, and text-to-text refines the prompt. SD3 combined three text encoders (two CLIP models for pooled style signals and T5-XXL for long, compositional prompts and legible text rendering).
>
> **2024-2025 counter-currents.** *REPA* (Yu et al., "Representation Alignment for Generation", ICLR 2025) adds a loss aligning intermediate DiT features with frozen DINOv2 features and speeds training by over 17×. *Representation autoencoders* (Zheng, Ma, Tong, Xie, October 2025) replace the VAE encoder with a frozen DINOv2-style encoder plus a trained decoder, reaching FID 1.51 on ImageNet 256 without guidance and 1.13 with it. *JiT* (Li and He, "Back to Basics: Let Denoising Generative Models Denoise", November 2025) goes back to pixels with plain ViTs on 16×16 or 32×32 patches, arguing that predicting the clean image (\( x \)-prediction) rather than noise is what makes very high-dimensional patches learnable. The tokenizer is now an active research axis, not a solved stage.

> [!REMEMBER]
> - Latent diffusion = autoencoder (f = 8, perceptual + adversarial loss, tiny KL) + diffusion on scaled latents + decode once; about 48× less data per step at 512².
> - Text enters through cross-attention (U-Net) or joint attention (MM-DiT); timestep and pooled conditions through scale/shift (adaLN-Zero in DiT).
> - DiT: patchify, Transformer, unpatchify; quality scales with Gflops; tokens grow with resolution², attention with tokens².

### Check yourself
- What two kinds of compression does the LDM paper separate, and which does diffusion handle? :: Perceptual (imperceptible detail, handled by the autoencoder) and semantic (layout and meaning, handled by the diffusion model in latent space).
- How many DiT tokens does a 768×768 image give with f = 8 and p = 2? :: Latent 96×96, so \( (96/2)^2 = 2{,}304 \) tokens.
- What does the "Zero" in adaLN-Zero do? :: Initializes the residual gate α to zero so every block starts as the identity, stabilizing training.
- In cross-attention for Stable Diffusion, what are the queries and what are the keys/values? :: Queries come from the spatial image features; keys and values come from the text-encoder token vectors.
- Why do latents get multiplied by a constant like 0.18215? :: To give them roughly unit variance so the noise schedule's SNR matches what it was designed for.

### Flashcards
- LDM paper :: Rombach, Blattmann, Lorenz, Esser, Ommer, "High-Resolution Image Synthesis with Latent Diffusion Models" (CVPR 2022).
- SD 1.x latent :: f = 8, 4 channels: 512×512×3 → 64×64×4 (48× fewer values); scale 0.18215.
- Autoencoder losses in LDM :: L1 + LPIPS perceptual + patch-GAN adversarial + tiny KL (≈1e-6) or VQ.
- DiT (Peebles & Xie, ICCV 2023) :: Transformer on latent patches with adaLN-Zero; DiT-XL/2 FID 2.27 ImageNet 256; FID scales with Gflops.
- adaLN-Zero :: Condition → (γ, β, α) per sublayer; LN(x)(1+γ)+β; residual gated by α initialized to 0.
- MM-DiT (SD3, 2024) :: Separate weights for text and image tokens, one joint attention over both; trained with rectified flow.
- Token count :: \( N = (H/(f p))\cdot(W/(f p)) \); attention cost ∝ \( N^2 \).
- Reconstruction-generation dilemma :: Richer latents reconstruct better but are harder to generate; fixes align latents with pretrained features (VA-VAE, REPA, RAE).

# Flow matching and rectified flow
<!-- mins: 22 | tags: flow matching, rectified flow, continuous normalizing flows, optimal transport, reflow, velocity field, SD3 -->

> [!TLDR]
> **Flow matching** trains a continuous normalizing flow without ever simulating it: pick a path from noise to data for each training pair (usually a straight line), and regress a network onto that path's velocity. The averaged velocity field transports the whole noise distribution to the data distribution. Lipman et al. ("Flow Matching for Generative Modeling", ICLR 2023) and Liu, Gong and Liu ("Flow Straight and Fast: Learning to Generate and Transfer Data with Rectified Flow", ICLR 2023) introduced it; SD3, FLUX and most 2025-2026 image, video and speech generators are trained this way. **Reflow** straightens the learned paths so one or two steps suffice.

> [!DEF] Continuous normalizing flow (CNF)
> A normalizing flow defined by an ODE, \( dx/dt = v_\theta(x, t) \): a network gives a velocity at every point and time, and following it from \( t = 0 \) to \( t = 1 \) carries noise samples to data samples. Because ODE paths are reversible, the map is invertible.

> [!DEF] Velocity field
> A function that assigns a velocity vector (direction and speed of motion) to every point in space at every time. In flow matching it is what the network outputs, and integrating it moves samples from noise to data.

> [!DEF] Flow matching
> A simulation-free way to train a continuous normalizing flow: pick a simple path from a noise sample to a data sample for each training pair, and train the network by plain regression to output that path's velocity at random points along it. The averaged velocity field transports the whole noise distribution to the data distribution.

> [!DEF] Rectified flow
> Flow matching with straight-line paths: each training point is \( x_t = (1-t)\,x_0 + t\,x_1 \) between noise \( x_0 \) and data \( x_1 \), and the regression target is the constant velocity \( x_1 - x_0 \).

## The problem

Continuous normalizing flows (CNFs: an ODE \( dx/dt = v_\theta(x, t) \) transports noise to data) are flexible and give likelihoods, but training them by maximum likelihood means solving the ODE inside every training step: slow and unstable.

Diffusion solved the training problem by fixing a noising process and regressing a denoiser, but it arrived at an ODE only indirectly (via scores and the probability-flow ODE), with paths shaped by an SDE we never chose for sampling efficiency. We want: **simulation-free regression training, directly on a velocity field, with paths we design.**

## The intuition

> [!ANALOGY] Commuters and traffic flow
> Each commuter (a noise sample) is assigned a destination (a data point) and drives in a straight line. Many routes cross. Now ask a traffic engineer for one velocity at every location and time that moves the whole crowd correctly: at a crossing, the best single answer is the **average** of the commuters' velocities there. That averaged field moves the crowd's density exactly right, but individual streamlines bend around each other. Reflow then reassigns destinations so nobody's route crosses: every streamline becomes straight.

```diagram
{"type":"plot","title":"Rectified flow: straight training paths, curved marginal flow, reflow","x":[0,1],"y":[-3,3],"xlabel":"t (0 = noise, 1 = data)","ylabel":"x","series":[{"kind":"line","points":[[0,-1.9],[1,1.3]],"label":"training pairs (straight, cross)"},{"kind":"line","points":[[0,-1.2],[1,-0.7]]},{"kind":"line","points":[[0,-0.6],[1,1.7]]},{"kind":"line","points":[[0,-0.1],[1,-1.2]]},{"kind":"line","points":[[0,0.4],[1,-1.4]]},{"kind":"line","points":[[0,0.9],[1,-0.9]]},{"kind":"line","points":[[0,1.6],[1,-0.5]]}],"marks":[{"y":-1},{"y":1.5}],"steps":[{"series":[{"kind":"line","points":[[0,-1.9],[1,1.3]],"label":"training pairs (straight, cross)"},{"kind":"line","points":[[0,-1.2],[1,-0.7]]},{"kind":"line","points":[[0,-0.6],[1,1.7]]},{"kind":"line","points":[[0,-0.1],[1,-1.2]]},{"kind":"line","points":[[0,0.4],[1,-1.4]]},{"kind":"line","points":[[0,0.9],[1,-0.9]]},{"kind":"line","points":[[0,1.6],[1,-0.5]]}],"note":"Training: each noise draw is paired with a random data point by a straight line. Lines cross, so at a crossing the target velocity is ambiguous."},{"series":[{"kind":"line","points":[[0,-1.9],[0.05,-1.82],[0.1,-1.75],[0.15,-1.69],[0.2,-1.63],[0.25,-1.58],[0.3,-1.54],[0.35,-1.51],[0.4,-1.48],[0.45,-1.46],[0.5,-1.44],[0.55,-1.42],[0.6,-1.41],[0.65,-1.41],[0.7,-1.41],[0.75,-1.43],[0.8,-1.46],[0.85,-1.5],[0.9,-1.55],[0.95,-1.62],[1.0,-1.69]],"label":"marginal ODE (curved)"},{"kind":"line","points":[[0,-1.2],[0.05,-1.15],[0.1,-1.11],[0.15,-1.08],[0.2,-1.05],[0.25,-1.03],[0.3,-1.02],[0.35,-1.01],[0.4,-1.01],[0.45,-1.02],[0.5,-1.03],[0.55,-1.04],[0.6,-1.06],[0.65,-1.08],[0.7,-1.1],[0.75,-1.13],[0.8,-1.17],[0.85,-1.21],[0.9,-1.26],[0.95,-1.32],[1.0,-1.39]]},{"kind":"line","points":[[0,-0.6],[0.05,-0.58],[0.1,-0.57],[0.15,-0.56],[0.2,-0.55],[0.25,-0.55],[0.3,-0.56],[0.35,-0.57],[0.4,-0.59],[0.45,-0.62],[0.5,-0.65],[0.55,-0.69],[0.6,-0.73],[0.65,-0.77],[0.7,-0.81],[0.75,-0.86],[0.8,-0.9],[0.85,-0.95],[0.9,-1.0],[0.95,-1.05],[1.0,-1.11]]},{"kind":"line","points":[[0,-0.1],[0.05,-0.11],[0.1,-0.12],[0.15,-0.13],[0.2,-0.14],[0.25,-0.15],[0.3,-0.17],[0.35,-0.19],[0.4,-0.22],[0.45,-0.25],[0.5,-0.3],[0.55,-0.35],[0.6,-0.41],[0.65,-0.47],[0.7,-0.53],[0.75,-0.59],[0.8,-0.65],[0.85,-0.7],[0.9,-0.75],[0.95,-0.79],[1.0,-0.84]]},{"kind":"line","points":[[0,0.4],[0.05,0.37],[0.1,0.34],[0.15,0.31],[0.2,0.28],[0.25,0.26],[0.3,0.23],[0.35,0.21],[0.4,0.19],[0.45,0.16],[0.5,0.14],[0.55,0.1],[0.6,0.06],[0.65,-0.0],[0.7,-0.08],[0.75,-0.15],[0.8,-0.22],[0.85,-0.28],[0.9,-0.33],[0.95,-0.37],[1.0,-0.39]]},{"kind":"line","points":[[0,0.9],[0.05,0.84],[0.1,0.79],[0.15,0.74],[0.2,0.7],[0.25,0.67],[0.3,0.64],[0.35,0.62],[0.4,0.61],[0.45,0.62],[0.5,0.65],[0.55,0.7],[0.6,0.77],[0.65,0.85],[0.7,0.93],[0.75,1.01],[0.8,1.09],[0.85,1.17],[0.9,1.24],[0.95,1.31],[1.0,1.38]]},{"kind":"line","points":[[0,1.6],[0.05,1.51],[0.1,1.43],[0.15,1.35],[0.2,1.29],[0.25,1.24],[0.3,1.21],[0.35,1.19],[0.4,1.19],[0.45,1.21],[0.5,1.24],[0.55,1.28],[0.6,1.32],[0.65,1.37],[0.7,1.42],[0.75,1.48],[0.8,1.54],[0.85,1.61],[0.9,1.69],[0.95,1.77],[1.0,1.86]]}],"note":"The learned velocity averages the targets, E[x₁ − x₀ | x_t]. Its ODE paths cannot cross, so they bend: all first head toward the data mean, then split."},{"series":[{"kind":"line","points":[[0,-1.9],[0.05,-1.82],[0.1,-1.75],[0.15,-1.69],[0.2,-1.63],[0.25,-1.58],[0.3,-1.54],[0.35,-1.51],[0.4,-1.48],[0.45,-1.46],[0.5,-1.44],[0.55,-1.42],[0.6,-1.41],[0.65,-1.41],[0.7,-1.41],[0.75,-1.43],[0.8,-1.46],[0.85,-1.5],[0.9,-1.55],[0.95,-1.62],[1.0,-1.69]],"label":"marginal ODE (curved)"},{"kind":"line","points":[[0,-1.2],[0.05,-1.15],[0.1,-1.11],[0.15,-1.08],[0.2,-1.05],[0.25,-1.03],[0.3,-1.02],[0.35,-1.01],[0.4,-1.01],[0.45,-1.02],[0.5,-1.03],[0.55,-1.04],[0.6,-1.06],[0.65,-1.08],[0.7,-1.1],[0.75,-1.13],[0.8,-1.17],[0.85,-1.21],[0.9,-1.26],[0.95,-1.32],[1.0,-1.39]]},{"kind":"line","points":[[0,-0.6],[0.05,-0.58],[0.1,-0.57],[0.15,-0.56],[0.2,-0.55],[0.25,-0.55],[0.3,-0.56],[0.35,-0.57],[0.4,-0.59],[0.45,-0.62],[0.5,-0.65],[0.55,-0.69],[0.6,-0.73],[0.65,-0.77],[0.7,-0.81],[0.75,-0.86],[0.8,-0.9],[0.85,-0.95],[0.9,-1.0],[0.95,-1.05],[1.0,-1.11]]},{"kind":"line","points":[[0,-0.1],[0.05,-0.11],[0.1,-0.12],[0.15,-0.13],[0.2,-0.14],[0.25,-0.15],[0.3,-0.17],[0.35,-0.19],[0.4,-0.22],[0.45,-0.25],[0.5,-0.3],[0.55,-0.35],[0.6,-0.41],[0.65,-0.47],[0.7,-0.53],[0.75,-0.59],[0.8,-0.65],[0.85,-0.7],[0.9,-0.75],[0.95,-0.79],[1.0,-0.84]]},{"kind":"line","points":[[0,0.4],[0.05,0.37],[0.1,0.34],[0.15,0.31],[0.2,0.28],[0.25,0.26],[0.3,0.23],[0.35,0.21],[0.4,0.19],[0.45,0.16],[0.5,0.14],[0.55,0.1],[0.6,0.06],[0.65,-0.0],[0.7,-0.08],[0.75,-0.15],[0.8,-0.22],[0.85,-0.28],[0.9,-0.33],[0.95,-0.37],[1.0,-0.39]]},{"kind":"line","points":[[0,0.9],[0.05,0.84],[0.1,0.79],[0.15,0.74],[0.2,0.7],[0.25,0.67],[0.3,0.64],[0.35,0.62],[0.4,0.61],[0.45,0.62],[0.5,0.65],[0.55,0.7],[0.6,0.77],[0.65,0.85],[0.7,0.93],[0.75,1.01],[0.8,1.09],[0.85,1.17],[0.9,1.24],[0.95,1.31],[1.0,1.38]]},{"kind":"line","points":[[0,1.6],[0.05,1.51],[0.1,1.43],[0.15,1.35],[0.2,1.29],[0.25,1.24],[0.3,1.21],[0.35,1.19],[0.4,1.19],[0.45,1.21],[0.5,1.24],[0.55,1.28],[0.6,1.32],[0.65,1.37],[0.7,1.42],[0.75,1.48],[0.8,1.54],[0.85,1.61],[0.9,1.69],[0.95,1.77],[1.0,1.86]]},{"kind":"line","style":"dashed","points":[[0,-1.9],[1,-1.69]],"label":"after reflow (straight)"},{"kind":"line","style":"dashed","points":[[0,-1.2],[1,-1.39]]},{"kind":"line","style":"dashed","points":[[0,-0.6],[1,-1.11]]},{"kind":"line","style":"dashed","points":[[0,-0.1],[1,-0.84]]},{"kind":"line","style":"dashed","points":[[0,0.4],[1,-0.39]]},{"kind":"line","style":"dashed","points":[[0,0.9],[1,1.38]]},{"kind":"line","style":"dashed","points":[[0,1.6],[1,1.86]]}],"note":"Reflow pairs each noise with its own ODE endpoint (dashed). These new pairs never cross, so the next flow is straight."},{"series":[{"kind":"line","style":"dashed","points":[[0,-1.9],[1,-1.69]],"label":"after reflow (straight)"},{"kind":"line","style":"dashed","points":[[0,-1.2],[1,-1.39]]},{"kind":"line","style":"dashed","points":[[0,-0.6],[1,-1.11]]},{"kind":"line","style":"dashed","points":[[0,-0.1],[1,-0.84]]},{"kind":"line","style":"dashed","points":[[0,0.4],[1,-0.39]]},{"kind":"line","style":"dashed","points":[[0,0.9],[1,1.38]]},{"kind":"line","style":"dashed","points":[[0,1.6],[1,1.86]]}],"note":"2-rectified flow: straight paths, so a single Euler step x₁ = x₀ + v(x₀, 0) lands exactly on the endpoint."}],"caption":"Straight conditional paths do not make the marginal flow straight; reflow does."}
```

## How it works

**Paths for single pairs.** Draw noise \( x_0 \sim \mathcal{N}(0, I) \) and data \( x_1 \sim p_{\text{data}} \). The rectified-flow (linear) path is

$$
x_t = (1-t)\,x_0 + t\,x_1,\qquad \frac{dx_t}{dt} = x_1 - x_0,\qquad t \in [0, 1]
$$

(Here \( t = 0 \) is noise and \( t = 1 \) data, as in Lipman et al.; SD3's paper uses the reverse.) The conditional velocity \( x_1 - x_0 \) is constant along the line.

**The conditional flow matching loss.**

$$
\mathcal{L}_{\text{CFM}}(\theta) = \mathbb{E}_{t \sim \mathcal{U}[0,1],\ x_0,\ x_1}\ \big\| v_\theta(x_t, t) - (x_1 - x_0) \big\|^2
$$

\( v_\theta \) is the network (a DiT, typically). Its optimum is the **marginal velocity**

$$
v^\star(x, t) = \mathbb{E}\big[x_1 - x_0 \,\big|\, x_t = x\big]
$$

the average of all straight-line velocities passing through \( x \) at time \( t \). Lipman et al. proved that this regression has the same gradients as regressing onto the (unknown) marginal field, and that the ODE \( dx/dt = v^\star(x,t) \) started from \( \mathcal{N}(0, I) \) produces exactly \( p_{\text{data}} \) at \( t = 1 \).

> [!KEY] Training in four lines, again
> Sample noise, data and a time; mix them linearly; ask the network for the velocity; take the squared error against \( x_1 - x_0 \). Sampling: integrate \( dx/dt = v_\theta \) from \( t = 0 \) to 1 with Euler or any ODE solver.

**General Gaussian paths.** Any \( x_t = \alpha_t x_1 + \sigma_t x_0 \) with \( \alpha_0 = 0, \sigma_0 = 1, \alpha_1 = 1, \sigma_1 = 0 \) works, with target \( \dot\alpha_t x_1 + \dot\sigma_t x_0 \). Choosing \( \alpha_t = \sqrt{\bar\alpha} \), \( \sigma_t = \sqrt{1-\bar\alpha} \) gives back the variance-preserving diffusion and its probability-flow ODE. **Diffusion and flow matching are the same family**; they differ in the path (schedule) and in how errors are weighted across time.

> [!DEF] Reflow
> A procedure that straightens a trained flow: generate (noise, output) pairs by running the trained ODE, then train a new flow on those pairs. Because ODE paths never cross, the new straight-line training paths rarely cross either, so the new flow's paths are nearly straight and need far fewer steps.

**Reflow** (Liu et al. 2022). The marginal ODE is curved because training pairs were random. After training, generate pairs \( (x_0, \hat x_1 = \mathrm{ODE}(x_0)) \) and train a new flow on **those** pairs. ODE paths never cross, so the new pairs' straight lines do not cross either, and the new flow is (nearly) straight. Liu et al. proved the reflowed coupling never increases any convex transport cost \( \mathbb{E}[c(x_1 - x_0)] \). A straight flow can be sampled in one Euler step.

**At scale.** Esser et al. ("Scaling Rectified Flow Transformers for High-Resolution Image Synthesis", SD3, 2024) compared dozens of diffusion and flow formulations and found rectified flow with **logit-normal** time sampling (\( t = \mathrm{sigmoid}(n),\ n \sim \mathcal{N}(0,1) \), which concentrates training on intermediate times) the best overall, plus a resolution-dependent shift of the time schedule toward more noise for larger images. FLUX.1, Wan 2.1 (2025) and Meta's Movie Gen (2024) also train with flow matching; Voicebox (2023) and F5-TTS (2024) do so for speech.

## Worked example

Data \( \mathcal{N}(2, 0.5^2) \), one pair \( x_0 = -0.5 \) (noise), \( x_1 = 2.0 \) (data), time \( t = 0.3 \).

1. **Training input and target.** \( x_t = 0.7\times(-0.5) + 0.3\times2.0 = 0.25 \); target \( x_1 - x_0 = 2.5 \).
2. **What the optimal network outputs there.** For Gaussian data the marginal velocity is \( v^\star = m + \frac{t s^2 - (1-t)}{t^2 s^2 + (1-t)^2}(x - t m) \) with \( m = 2, s = 0.5 \). Denominator \( 0.0225 + 0.49 = 0.5125 \); slope \( (0.075 - 0.7)/0.5125 = -1.220 \); so \( v^\star(0.25) = 2 + (-1.220)(0.25 - 0.6) = 2.427 \). Not 2.5: it averages over every pair whose line passes through 0.25 at \( t = 0.3 \).
3. **One Euler step** of \( \Delta t = 0.1 \): \( x \leftarrow 0.25 + 0.1\times2.427 = 0.493 \).
4. **The one-step trap.** At \( t = 0 \), \( x_t = x_0 \) tells you nothing about \( x_1 \), so \( v^\star(x, 0) = \mathbb{E}[x_1] - x \). A single Euler step from \( t = 0 \) gives \( x + (\mathbb{E}[x_1] - x) = \mathbb{E}[x_1] \): **every sample becomes the data mean**. Straight training paths do not make a one-step sampler; reflow or distillation does.
5. **Converting to a score.** For the linear path, \( \nabla_x\log p_t(x) = (t\,v^\star(x,t) - x)/(1-t) \). At our point: \( (0.3\times2.427 - 0.25)/0.7 = 0.683 \), pointing toward the data.

> [!TRY] Flow matching by least squares, the one-step trap, and reflow
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> w, m, s = np.array([0.7, 0.3]), np.array([-1.0, 1.5]), 0.4          # data: 0.7 N(-1, .4^2) + 0.3 N(1.5, .4^2)
> def data(n): return np.where(rng.random(n) < 0.7, rng.normal(-1, s, n), rng.normal(1.5, s, n))
> truth = np.sort(data(400_000))
> def W1(x): return np.abs(np.sort(x) - truth[((np.arange(x.size) + .5) / x.size * truth.size).astype(int)]).mean()
>
> # Linear path x_t = (1 - t) x0 + t x1, x0 ~ N(0,1) at t = 0, x1 ~ data at t = 1. Conditional velocity: x1 - x0.
> def v_exact(x, t):                    # marginal velocity E[x1 - x0 | x_t = x], exact for Gaussian-mixture data
>     V = t**2 * s**2 + (1 - t)**2                                     # Var(x_t | component)
>     lp = np.log(w) - 0.5 * np.log(V) - (x[:, None] - t * m)**2 / (2 * V)
>     r = np.exp(lp - lp.max(1, keepdims=True)); r /= r.sum(1, keepdims=True)
>     cond = m + (t * s**2 - (1 - t)) / V * (x[:, None] - t * m)       # E[x1 - x0 | x_t, component]
>     return (r * cond).sum(1)
> def euler(v, z, n):                   # integrate dx/dt = v(x, t) from t = 0 to 1 in n equal steps
>     x = z.copy()
>     for i in range(n): x = x + v(x, i / n) / n
>     return x
>
> z = rng.standard_normal(20_000)
> print("exact 1-RF velocity, Euler steps -> W1 to data:",
>       {n: round(float(W1(euler(v_exact, z, n))), 3) for n in [1, 2, 4, 8, 32, 256]})
> print("one Euler step sends every sample to:", np.unique(euler(v_exact, z[:5], 1).round(3)), "= data mean", w @ m)
>
> # Conditional flow matching with a learned model: regress v(x_t, t) onto x1 - x0 (per time bin, RBF features)
> cx = np.linspace(-4, 4, 41)
> def feats(x): return np.hstack([np.exp(-(x[:, None] - cx)**2 / 0.08), x[:, None], np.ones((x.size, 1))])   # (N, 43)
> def fit(x0, x1, bins=50):
>     Wt = []
>     for k in range(bins):
>         t = rng.uniform(k / bins, (k + 1) / bins, x0.size)
>         xt = (1 - t) * x0 + t * x1                                   # point on the straight conditional path
>         F = feats(xt); Wt.append(np.linalg.solve(F.T @ F + 1e-3 * np.eye(F.shape[1]), F.T @ (x1 - x0)))
>     return lambda x, t: feats(x) @ Wt[min(int(t * bins), bins - 1)]
> n = 100_000
> v1 = fit(rng.standard_normal(n), data(n))                            # 1-rectified flow: independent (noise, data) pairs
> zz = rng.standard_normal(n); paired = euler(v1, zz, 100)             # reflow: pair each noise with ITS ODE output
> v2 = fit(zz, paired)                                                 # 2-rectified flow on the straightened coupling
> print("learned flow, W1 to data:  1 step  4 steps  100 steps")
> for name, v in [("1-rectified", v1), ("2-rectified (reflow)", v2)]:
>     print(f"{name:22s} {W1(euler(v, z, 1)):7.3f} {W1(euler(v, z, 4)):8.3f} {W1(euler(v, z, 100)):10.3f}")
> ```
> Expected: with the exact 1-RF field, Euler error falls from 1.06 (1 step, everything collapsed onto −0.25) to 0.016 (256 steps). The learned 1-rectified flow behaves the same (1.04 at one step, 0.013 at 100). After one reflow, **one step** gives 0.031: nearly as good as 100 steps of the original.

> [!PITFALL] "Flow matching paths are straight, so it samples in one step"
> Only the per-pair (conditional) paths are straight. The marginal ODE that you actually integrate is curved wherever training lines crossed, and one Euler step from pure noise lands on the data mean (blurry average images). Few-step sampling needs reflow, minibatch optimal-transport pairing, or distillation.

> [!PITFALL] Mixing up time conventions
> Lipman et al. and this lesson: \( t = 0 \) noise, \( t = 1 \) data, velocity \( x_1 - x_0 \) points toward data. SD3, FLUX and many codebases: \( t = 0 \) data, \( t = 1 \) noise, so the network predicts \( \varepsilon - x_0 \) and samplers integrate from 1 to 0. Porting a sampler or a timestep shift across conventions without flipping signs is a classic silent bug.

> [!DEEP] Proofs and connections
> **Marginal velocity generates the marginal path.** Define \( p_t(x) = \int p_t(x\mid x_1)q(x_1)dx_1 \), where each conditional path satisfies the continuity equation \( \partial_t p_t(x\mid x_1) = -\nabla\cdot\big(u_t(x\mid x_1)\,p_t(x\mid x_1)\big) \). Integrate over \( x_1 \): \( \partial_t p_t = -\nabla\cdot\int u_t(x\mid x_1)p_t(x\mid x_1)q(x_1)dx_1 = -\nabla\cdot\big(u_t(x)p_t(x)\big) \) with \( u_t(x) = \mathbb{E}[u_t(x\mid x_1)\mid x_t = x] \). So the averaged field transports \( p_0 \) to \( p_1 \).
>
> **CFM has the FM gradient.** Expand \( \|v_\theta - u_t(x)\|^2 \) and \( \|v_\theta - u_t(x\mid x_1)\|^2 \). The \( \|v_\theta\|^2 \) terms have the same expectation. Cross terms: \( \mathbb{E}_{p_t(x)}[v_\theta\cdot u_t(x)] = \mathbb{E}_{p_t(x)}[v_\theta\cdot\mathbb{E}[u_t(x\mid x_1)\mid x]] = \mathbb{E}_{q(x_1)p_t(x\mid x_1)}[v_\theta\cdot u_t(x\mid x_1)] \) by the tower property. The rest does not depend on \( \theta \). Hence identical gradients, and the CFM minimizer is the conditional expectation (the usual MSE fact).
>
> **Relation to diffusion parameterizations.** On the linear path, with \( x_0 \) the noise, \( \hat x_0 = x_t - t\,\hat v \) and \( \hat x_1 = x_t + (1-t)\hat v \). So \( \|v - \hat v\|^2 = \|x_0 - \hat x_0\|^2/t^2 \): the velocity loss is noise-prediction loss reweighted by \( 1/t^2 \) (very heavy near pure noise). The score is \( \nabla\log p_t(x) = -\mathbb{E}[x_0\mid x_t]/(1-t) = (t\,v^\star - x)/(1-t) \). Every diffusion sampler (DDIM, DPM-Solver, guidance) carries over, and CFG is applied to \( v \) exactly as to \( \varepsilon \).
>
> **Reflow theory.** Liu et al. show the rectified coupling \( (X_0, Z_1) \), with \( Z_1 \) the ODE output, has the same marginals as the original and satisfies \( \mathbb{E}[c(Z_1 - X_0)] \le \mathbb{E}[c(X_1 - X_0)] \) for every convex \( c \). Iterating converges toward straight couplings (not necessarily the optimal-transport one). Each reflow costs a data-generation pass plus retraining and accumulates error, so in practice one reflow plus distillation is used: InstaFlow (Liu et al., 2023) turned Stable Diffusion into a one-step generator this way.
>
> **Straighter couplings without reflow.** Minibatch optimal transport (Tong et al., "Improving and Generalizing Flow-Based Generative Models with Minibatch Optimal Transport", 2023; Pooladian et al., "Multisample Flow Matching", 2023) re-pairs noise and data inside each batch by solving a small assignment problem, giving lower-curvature fields at no sampling cost; the effect fades in very high dimensions with small batches.
>
> **Beyond Gaussians.** Nothing requires \( x_0 \) to be noise: flow matching between two data distributions gives image-to-image translation; Riemannian flow matching (Chen and Lipman, 2023) works on manifolds (protein backbones, rotations); discrete flow matching (Gat et al., 2024) extends it to tokens. Stochastic interpolants (Albergo, Boffi, Vanden-Eijnden, 2023) unify ODE and SDE versions of the same construction.

> [!REMEMBER]
> - Rectified flow: \( x_t = (1-t)x_0 + t x_1 \), regress \( v_\theta(x_t, t) \) onto \( x_1 - x_0 \); the optimum is \( \mathbb{E}[x_1 - x_0\mid x_t] \); sample by integrating the ODE.
> - Conditional paths are straight, marginal paths curve; one Euler step from noise gives the data mean. Reflow (or OT pairing, or distillation) straightens.
> - Flow matching and diffusion are one family of Gaussian paths; SD3, FLUX and most 2025-2026 image, video and speech models use rectified flow with logit-normal time sampling.

### Check yourself
- What is the regression target in rectified-flow training? :: The constant velocity \( x_1 - x_0 \) of the straight line from the noise sample to the data sample, evaluated at \( x_t = (1-t)x_0 + t x_1 \).
- Why are the learned ODE paths curved even though every training path is straight? :: The network learns the average velocity \( \mathbb{E}[x_1 - x_0\mid x_t] \) over all crossing lines, and ODE paths cannot cross, so they bend.
- What does one Euler step from \( t = 0 \) produce with a 1-rectified flow? :: The data mean, because \( v^\star(x, 0) = \mathbb{E}[x_1] - x \).
- What does reflow do? :: Re-pairs each noise with its own ODE output and retrains; the new pairs do not cross, so the new flow is nearly straight and few-step sampling works.
- With \( x_0 = 1 \), \( x_1 = -1 \), \( t = 0.25 \), what are \( x_t \) and the target? :: \( x_t = 0.75 - 0.25 = 0.5 \); target \( x_1 - x_0 = -2 \).

### Flashcards
- Flow matching (Lipman et al., ICLR 2023) :: Simulation-free CNF training by regressing \( v_\theta \) onto conditional path velocities.
- Rectified flow (Liu, Gong, Liu, ICLR 2023) :: Linear path \( x_t = (1-t)x_0 + t x_1 \), target \( x_1 - x_0 \), plus reflow to straighten.
- Marginal velocity :: \( v^\star(x,t) = \mathbb{E}[x_1 - x_0\mid x_t = x] \); its ODE maps the noise distribution to the data distribution.
- CFM = FM gradients :: The cross term matches by the tower property, so regressing on conditional velocities trains the marginal field.
- Reflow :: Train on (noise, ODE output) pairs; straightens paths; never increases convex transport costs.
- Logit-normal timestep sampling (SD3, 2024) :: \( t = \mathrm{sigmoid}(n), n\sim\mathcal{N}(0,1) \); emphasizes intermediate noise levels.
- Score from velocity (linear path, t = 0 noise) :: \( \nabla\log p_t(x) = (t\,v - x)/(1-t) \).
- Minibatch OT flow matching :: Pair noise and data within a batch by optimal assignment to straighten flows without reflow.

# Consistency models and few-step distillation
<!-- mins: 22 | tags: consistency models, distillation, LCM, progressive distillation, adversarial distillation, DMD, MeanFlow, one-step generation -->

> [!TLDR]
> Good ODE solvers still need 10 to 25 network calls. **Consistency models** (Song, Dhariwal, Chen and Sutskever, "Consistency Models", ICML 2023) learn the ODE's **endpoint map** directly: any noisy point on a trajectory goes straight to that trajectory's clean start, in one call, with optional extra calls to refine. Around them sits a family of few-step methods: progressive distillation, reflow, adversarial distillation (SDXL-Turbo), distribution matching (DMD) and average-velocity models (MeanFlow). Most deployed real-time image generators in 2026 use one of them.

> [!DEF] Consistency model
> A generative network trained to map any point on a probability-flow ODE path, at any noise level, directly to that path's clean endpoint in a single call. It gives one-step sampling, and extra calls (re-noise, then map again) can refine the result.

> [!DEF] Knowledge distillation (distillation)
> Training a smaller or faster "student" model to reproduce the outputs of a larger or slower "teacher" model. In diffusion, the student learns to do in 1 to 4 network calls what the teacher does in tens or hundreds of steps.

> [!DEF] Self-consistency (consistency models)
> The property that every point on the same ODE trajectory is mapped to the same output. A consistency model is trained to satisfy it, by making its outputs agree for neighbouring points on one path.

## The problem

An ODE solver approximates a curved path with straight segments; with only 1 to 4 segments the error is large (the DDIM lesson showed 5-step samples landing between modes). Training a network to predict the denoised mean \( \mathbb{E}[x_0 \mid x_t] \) in one call does not help either: from pure noise, that mean is the **average** of all images, a grey blur.

What we want is the map \( x_T \mapsto \mathrm{ODE}(x_T) \): deterministic, sharp, and one network call. Learning it from (noise, ODE output) pairs works but needs an expensive dataset of full ODE solves. Consistency models get the same map from **local** information.

## The intuition

> [!ANALOGY] Where did this river start?
> Drop a toy boat anywhere on a river and ask where the river's spring is. Every point on the same river has the same answer. A diffusion model knows only "which way is upstream from here" (the local velocity); a consistency model memorizes, for every point, **the spring itself**. It can learn this by checking neighbours: two points a short way apart on the same river must name the same spring.

```diagram
{"type":"plot","title":"A consistency function maps every point on a path to its start","x":[0,4],"y":[-6.5,6.5],"xlabel":"noise level σ","ylabel":"x","series":[{"fn":"-1.5*sqrt(1+x*x)","style":"dashed","label":"PF-ODE paths, data N(0, 1)"},{"fn":"-0.75*sqrt(1+x*x)","style":"dashed"},{"fn":"0.75*sqrt(1+x*x)","style":"dashed"},{"fn":"1.5*sqrt(1+x*x)","style":"dashed"},{"label":"the path through A","fn":"1.0*sqrt(1+x*x)"}],"steps":[{"series":[{"fn":"-1.5*sqrt(1+x*x)","style":"dashed","label":"PF-ODE paths, data N(0, 1)"},{"fn":"-0.75*sqrt(1+x*x)","style":"dashed"},{"fn":"0.75*sqrt(1+x*x)","style":"dashed"},{"fn":"1.5*sqrt(1+x*x)","style":"dashed"},{"label":"the path through A","fn":"1.0*sqrt(1+x*x)"}],"note":"For data N(0, 1) with x = x₀ + σε, PF-ODE paths are x(σ) = x(0)·√(1 + σ²): sampling moves right to left along them."},{"series":[{"fn":"-1.5*sqrt(1+x*x)","style":"dashed","label":"PF-ODE paths, data N(0, 1)"},{"fn":"-0.75*sqrt(1+x*x)","style":"dashed"},{"fn":"0.75*sqrt(1+x*x)","style":"dashed"},{"fn":"1.5*sqrt(1+x*x)","style":"dashed"},{"label":"the path through A","fn":"1.0*sqrt(1+x*x)"}],"marks":[{"at":[3,3.162],"label":"A: σ = 3, x = 3.16"},{"at":[1,1.414],"label":"B: σ = 1"}],"note":"A and B lie on the same path."},{"series":[{"fn":"-1.5*sqrt(1+x*x)","style":"dashed","label":"PF-ODE paths, data N(0, 1)"},{"fn":"-0.75*sqrt(1+x*x)","style":"dashed"},{"fn":"0.75*sqrt(1+x*x)","style":"dashed"},{"fn":"1.5*sqrt(1+x*x)","style":"dashed"},{"label":"the path through A","fn":"1.0*sqrt(1+x*x)"}],"marks":[{"at":[3,3.162],"label":"A"},{"at":[1,1.414],"label":"B"},{"at":[0,1.0],"label":"f(A) = f(B) = 1.00"}],"note":"Self-consistency: f(x, σ) = x/√(1 + σ²) sends both A and B to the same endpoint 1.00 in one call."},{"series":[{"fn":"-1.5*sqrt(1+x*x)","style":"dashed","label":"PF-ODE paths, data N(0, 1)"},{"fn":"-0.75*sqrt(1+x*x)","style":"dashed"},{"fn":"0.75*sqrt(1+x*x)","style":"dashed"},{"fn":"1.5*sqrt(1+x*x)","style":"dashed"},{"label":"the path through A","fn":"1.0*sqrt(1+x*x)"}],"marks":[{"at":[3,3.162],"label":"A"},{"at":[0,1.0],"label":"f(A) = 1.00"},{"at":[0,0.316],"label":"denoiser D(A) = 0.32"}],"note":"Contrast: the denoiser returns the posterior mean E[x₀ | A] = 0.32, an average over many possible endpoints, not a sample."},{"series":[{"fn":"-1.5*sqrt(1+x*x)","style":"dashed","label":"PF-ODE paths, data N(0, 1)"},{"fn":"-0.75*sqrt(1+x*x)","style":"dashed"},{"fn":"0.75*sqrt(1+x*x)","style":"dashed"},{"fn":"1.5*sqrt(1+x*x)","style":"dashed"},{"label":"the path through A","fn":"1.0*sqrt(1+x*x)"}],"marks":[{"at":[0,1.0],"label":"1st sample 1.00"},{"at":[1,1.8],"label":"re-noised to σ = 1"},{"at":[0,1.273],"label":"2nd call: 1.27"}],"note":"Multistep sampling: add fresh noise (σ = 1, z = 0.8) to the first output and map again; each extra call refines the sample."}],"caption":"Consistency models learn the endpoint map of the ODE, not the next small step."}
```

## How it works

**Consistency function.** For a probability-flow ODE trajectory \( \{x_\sigma\}_{\sigma \in [\sigma_{\min}, \sigma_{\max}]} \) (EDM form, \( x_\sigma = x_0 + \sigma\varepsilon \)), define

$$
f(x_\sigma, \sigma) = x_{\sigma_{\min}}\quad\text{for every } \sigma,\qquad f(x, \sigma_{\min}) = x
$$

Two properties: **self-consistency** (all points on one trajectory share an output) and the **boundary condition** (at the smallest noise level it is the identity). The network enforces the boundary by construction:

$$
f_\theta(x, \sigma) = c_{\text{skip}}(\sigma)\,x + c_{\text{out}}(\sigma)\,F_\theta(x, \sigma),\qquad c_{\text{skip}}(\sigma_{\min}) = 1,\ c_{\text{out}}(\sigma_{\min}) = 0
$$

\( F_\theta \) is a free-form network (U-Net or DiT); \( c_{\text{skip}} = \sigma_d^2/((\sigma - \sigma_{\min})^2 + \sigma_d^2) \) and \( c_{\text{out}} = \sigma_d(\sigma - \sigma_{\min})/\sqrt{\sigma_d^2 + \sigma^2} \) with \( \sigma_d \) the data std.

**Consistency distillation (CD).** Discretize noise levels \( \sigma_1 < \dots < \sigma_N \). Take data \( x_0 \), noise it to \( x_{n+1} = x_0 + \sigma_{n+1}\varepsilon \), take **one** teacher ODE step to get \( \hat x_n \), and require the student to agree on both points:

$$
\mathcal{L}_{\text{CD}} = \mathbb{E}\Big[\lambda(\sigma_n)\, d\big(f_\theta(x_{n+1}, \sigma_{n+1}),\ f_{\theta^-}(\hat x_n, \sigma_n)\big)\Big]
$$

\( d \) is a distance (L2, LPIPS, or pseudo-Huber), \( \lambda \) a weight, and \( \theta^- \) a stop-gradient copy (originally an EMA) that makes the target stable. The boundary condition anchors the chain: level 1 is exact, so level 2 learns from level 1, and so on up to pure noise.

**Consistency training (CT).** No teacher: use the **same** \( \varepsilon \) at both levels, \( \hat x_n = x_0 + \sigma_n\varepsilon \). This is a one-sample estimate of the teacher step (the clean \( x_0 \) gives an unbiased score estimate), so CT trains consistency models from scratch. Improved CT (Song and Dhariwal, 2023) made it competitive with pseudo-Huber loss, no EMA in the target, log-normal noise sampling and a curriculum that grows \( N \).

**Sampling.** One call: \( x = f_\theta(\sigma_{\max} z, \sigma_{\max}) \). Multistep: alternate "jump to clean" and "re-noise to a smaller \( \sigma \)": \( x \leftarrow f_\theta(x + \sqrt{\sigma_k^2 - \sigma_{\min}^2}\,z_k, \sigma_k) \). Each extra call trades speed for quality.

> [!KEY] Results that made the field take notice
> CM (2023): one-step FID 3.55 on CIFAR-10 by distillation. iCT (2023): 2.51 one-step from scratch. sCM (Lu and Song, "Simplifying, Stabilizing and Scaling Continuous-Time Consistency Models", 2024): **two-step** FID 2.06 on CIFAR-10, 1.48 on ImageNet 64 and 1.88 on ImageNet 512 with 1.5B parameters, within 10% of the best multi-step diffusion models. Latent Consistency Models (Luo et al., 2023) brought 2 to 4 step sampling to Stable Diffusion, and LCM-LoRA made it a plug-in adapter.

**The wider few-step toolbox.**

```diagram
{"type":"mindmap","center":"Few-step generation","branches":[
 {"label":"Consistency","items":["CD / CT (2023)","iCT, ECT","LCM, LCM-LoRA","sCM (2024)"],"hl":true},
 {"label":"Trajectory shortcuts","items":["Progressive distillation","Reflow + distill (InstaFlow)","Shortcut models","MeanFlow (2025)"]},
 {"label":"Distribution matching","items":["DMD (2024)","DMD2","score-difference gradient"]},
 {"label":"Adversarial","items":["ADD: SDXL-Turbo","LADD: SD3-Turbo","GAN loss on student"]},
 {"label":"Guidance","items":["CFG distillation","w as an input"]}]}
```

- **Progressive distillation** (Salimans and Ho, ICLR 2022): a student learns to match two teacher DDIM steps in one; repeat, halving the step count each round (for example from 1,024 steps down to 4).
- **Adversarial diffusion distillation** (Sauer et al., 2023, SDXL-Turbo): a 1 to 4 step student trained with a GAN loss (discriminator on frozen DINOv2 features) plus a distillation loss from the teacher; LADD (2024) moved the discriminator into latent space for SD3-Turbo.
- **Distribution matching distillation** (Yin et al., "One-step Diffusion with Distribution Matching Distillation", CVPR 2024; DMD2, NeurIPS 2024): push the student's output distribution toward the teacher's using the **difference of two scores** (teacher's and one fitted to the student's samples). DMD2 reported one-step FID 1.28 on ImageNet 64.
- **MeanFlow** (Geng et al., 2025): learn the **average** velocity over an interval, \( u(z, r, t) \), so one step \( z_r = z_t - (t - r)\,u \) is exact if \( u \) is; 1-NFE FID 3.43 on ImageNet 256 trained from scratch.

## Worked example

Data \( \mathcal{N}(0, 1) \), EDM form \( x_\sigma = x_0 + \sigma\varepsilon \).

1. **The denoiser** is \( D(x; \sigma) = x/(1 + \sigma^2) \) (Gaussian posterior mean).
2. **The ODE** \( dx/d\sigma = (x - D)/\sigma = x\,\sigma/(1 + \sigma^2) \) integrates to \( x(\sigma) = x(0)\sqrt{1 + \sigma^2} \). So the consistency function is \( f(x, \sigma) = x/\sqrt{1 + \sigma^2} \) (taking \( \sigma_{\min} \approx 0 \)).
3. **Point A**: \( \sigma = 3 \), \( x = 6 \). \( f = 6/\sqrt{10} = 1.897 \). On the same path at \( \sigma = 1 \) the point is \( 1.897\sqrt2 = 2.683 \), and \( f(2.683, 1) = 2.683/\sqrt2 = 1.897 \). Self-consistent.
4. **Denoiser vs consistency.** \( D(6; 3) = 0.6 \): the posterior mean, an average over all clean points that could have produced \( x = 6 \). The consistency output 1.897 is one specific, typical sample. Averages blur; endpoints do not.
5. **A CD training pair.** Take \( x_{n+1} = 6 \) at \( \sigma_{n+1} = 3 \) and a teacher Euler step to \( \sigma_n = 2.8 \): slope \( 6\times3/10 = 1.8 \), so \( \hat x_n = 6 - 0.2\times1.8 = 5.64 \). Target \( f_{\theta^-}(5.64, 2.8) \); the true value \( 5.64/\sqrt{8.84} = 1.897 \). The loss asks the student at \( (6, 3) \) to say the same.

> [!TRY] Consistency distillation in 1-D, level by level
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> w, m, s = np.array([0.7, 0.3]), np.array([-1.0, 1.5]), 0.4          # data: 0.7 N(-1, .4^2) + 0.3 N(1.5, .4^2)
> def data(n): return np.where(rng.random(n) < 0.7, rng.normal(-1, s, n), rng.normal(1.5, s, n))
> truth = np.sort(data(400_000))
> def W1(x): return np.abs(np.sort(x) - truth[((np.arange(x.size) + .5) / x.size * truth.size).astype(int)]).mean()
> def D(x, sig):                        # teacher: exact denoiser E[x0 | x0 + sig*eps = x] (EDM / VE form)
>     V = s**2 + sig**2
>     lp = np.log(w) - (x[:, None] - m)**2 / (2 * V)
>     r = np.exp(lp - lp.max(1, keepdims=True)); r /= r.sum(1, keepdims=True)
>     return (r * (m + s**2 / V * (x[:, None] - m))).sum(1)
> def heun(x, s0, s1):                  # one PF-ODE step dx/dsig = (x - D)/sig, from s0 down to s1 (Karras et al. 2022)
>     d0 = (x - D(x, s0)) / s0; x1 = x + (s1 - s0) * d0
>     return x + (s1 - s0) * 0.5 * (d0 + (x1 - D(x1, s1)) / s1)
>
> N, smin, smax, sd = 40, 0.002, 80.0, 0.5
> sig = (smin ** (1/7) + np.arange(N) / (N - 1) * (smax ** (1/7) - smin ** (1/7))) ** 7   # rho = 7 grid, small -> large
> c_skip = lambda g: sd**2 / ((g - smin)**2 + sd**2)                  # boundary condition: f(x, smin) = x exactly
> c_out = lambda g: sd * (g - smin) / np.sqrt(sd**2 + g**2)
> cu = np.linspace(-4, 4, 33)
> def feats(x, g):                      # features of the normalised input x / sqrt(sig^2 + sd^2)
>     u = x / np.sqrt(g**2 + sd**2)
>     return np.hstack([np.exp(-(u[:, None] - cu)**2 / 0.08), u[:, None], np.ones((u.size, 1))])
>
> # Consistency distillation, solved level by level: f_n(x_n) must equal f_{n-1}(teacher step x_n -> sig_{n-1})
> Wf = [None]
> def f(x, n):
>     return x if n == 0 else c_skip(sig[n]) * x + c_out(sig[n]) * feats(x, sig[n]) @ Wf[n]
> for n in range(1, N):
>     x0 = data(20_000); xn = x0 + sig[n] * rng.standard_normal(x0.size)     # noisy training point
>     target = f(heun(xn, sig[n], sig[n - 1]), n - 1)                        # one teacher ODE step, then previous f
>     F = feats(xn, sig[n]); y = (target - c_skip(sig[n]) * xn) / c_out(sig[n])
>     Wf.append(np.linalg.solve(F.T @ F + 1e-4 * np.eye(F.shape[1]), F.T @ y))
>
> z = rng.standard_normal(20_000)
> one = f(smax * z, N - 1)                                             # 1 network call
> k = np.searchsorted(sig, 1.0)                                         # multistep: re-noise to sigma ~ 1 and map again
> two = f(one + np.sqrt(sig[k]**2 - smin**2) * rng.standard_normal(z.size), k)
> x = smax * z                                                          # teacher ODE for reference
> for i in range(N - 1, 0, -1): x = heun(x, sig[i], sig[i - 1])
> print(f"consistency model, 1 call : W1 = {W1(one):.3f}   right-mode fraction {np.mean(one > .25):.3f} (true 0.300)")
> print(f"consistency model, 2 calls: W1 = {W1(two):.3f}")
> print(f"teacher Heun ODE, {2*(N-1)-1} calls: W1 = {W1(x):.3f}")
> print(f"denoiser D(x, 80) in 1 call: W1 = {W1(D(smax * z, smax)):.3f}  <- posterior mean, collapses to the data mean")
> print(f"1-call CM vs teacher, same noise: RMS gap {np.sqrt(np.mean((one - x)**2)):.3f}")
>
> # Analytic check for Gaussian data N(0, 1): f(x, sigma) = x / sqrt(1 + sigma^2) is constant along ODE paths
> fx = lambda x, g: x / np.sqrt(1 + g**2)
> print("Gaussian case: f(6, 3) =", round(fx(6, 3), 3), "| same path at sigma 1:", round(fx(6 * np.sqrt(2 / 10), 1), 3), "| denoiser D:", 6 / 10)
> ```
> Expected: the one-call consistency model reaches W1 about 0.05 with the right 30% mode weight, two calls about 0.03, close to the 77-call teacher (0.016); a one-call denoiser collapses to the mean (W1 about 1.04). Here each level is solved exactly in sequence; real CD trains all levels at once with SGD and a stop-gradient target, which is where the instabilities come from.

> [!PITFALL] Distilled models are not free
> Adversarial and distribution-matching students minimize mode-seeking objectives (reverse-KL-like), so diversity drops: different seeds give more similar images. Most distill a fixed CFG scale into the weights, so guidance and negative prompts lose their effect or need special handling. Always compare diversity (recall, or seed-to-seed similarity), not only FID or preference scores.

> [!PITFALL] One step is not always the sweet spot
> One-step consistency samples are typically softer than two- to four-step ones; the second call fixes most of the error, and beyond about four calls quality usually plateaus or degrades because re-noising destroys detail the model cannot restore. Benchmark at 1, 2 and 4 calls.

> [!DEEP] Why CD works, the continuous-time limit, and the score-difference gradient
> **Error accumulation.** If the teacher solver has local error \( O(\Delta\sigma^{p+1}) \) and \( f_\theta \) is Lipschitz and satisfies the CD equation exactly on the grid, then \( \sup|f_\theta(x, \sigma_n) - f(x, \sigma_n)| = O(\Delta\sigma^{p}) \) (Song et al. 2023, Theorem 1): the student inherits the teacher solver's global accuracy, because the boundary condition anchors the induction from \( \sigma_{\min} \) upward. In practice the stop-gradient target lags, and errors propagate slowly up the noise ladder; curricula that start with coarse grids (few, far-apart levels) and refine them help.
>
> **Why CT needs no teacher.** One Euler step of the PF-ODE uses the score \( \nabla\log p_\sigma(x) \). Replacing it with the single-sample estimate \( -(x - x_0)/\sigma^2 \) (unbiased by Tweedie) turns \( \hat x_n \) into \( x_0 + \sigma_n\varepsilon \). Song et al. showed the CT objective equals CD with the exact score up to \( O(\Delta\sigma) \) terms, which vanish as the grid refines.
>
> **Continuous time.** As \( \Delta\sigma \to 0 \), self-consistency becomes \( \frac{d}{d\sigma}f_\theta(x_\sigma, \sigma) = \partial_x f_\theta\,\frac{dx}{d\sigma} + \partial_\sigma f_\theta = 0 \) along ODE paths. The loss gradient then needs a Jacobian-vector product (the "tangent"), computable with forward-mode autodiff. sCM made this stable with the TrigFlow parameterization (\( x_t = \cos t\,x_0 + \sin t\,z \)), tangent normalization and adaptive weighting, and showed sCD scales with model size like its teacher.
>
> **MeanFlow identity.** Define the average velocity \( u(z_t, r, t) = \frac{1}{t - r}\int_r^t v(z_\tau, \tau)\,d\tau \). Differentiating \( (t - r)\,u = \int_r^t v\,d\tau \) in \( t \) gives \( u = v(z_t, t) - (t - r)\frac{d}{dt}u \), with \( \frac{d}{dt}u = v\,\partial_z u + \partial_t u \) (one JVP). Training \( u_\theta \) to satisfy this, with the instantaneous \( v \) replaced by the conditional flow-matching target, needs no teacher and no consistency heuristics; \( r = t \) recovers flow matching.
>
> **DMD's gradient.** Let \( p_{\text{fake},t} \) be the student's output distribution diffused to time \( t \), and \( p_{\text{real},t} \) the teacher's. For \( x = G_\theta(z) \) noised to \( x_t \), \( \nabla_\theta\,\mathrm{KL}(p_{\text{fake},t}\,\|\,p_{\text{real},t}) = \mathbb{E}\big[(s_{\text{fake}}(x_t) - s_{\text{real}}(x_t))^\top \tfrac{\partial x_t}{\partial\theta}\big] \) (the entropy term's score-function part has zero mean). The teacher supplies \( s_{\text{real}} \); a second diffusion model, trained online on student samples, supplies \( s_{\text{fake}} \). This is the same gradient as score distillation sampling in 3D generation (next lesson) with the fake score replacing the injected noise, which removes SDS's over-saturation. Reverse KL is mode-seeking, hence DMD's regression loss (DMD) or GAN loss (DMD2) to keep coverage.
>
> **Adversarial distillation.** ADD's student \( G \) minimizes \( \mathcal{L}_{\text{adv}}(G) + \lambda\,\mathbb{E}\|G(x_s) - \mathrm{teacher}(\mathrm{renoise}(G(x_s)))\|^2 \): the GAN term supplies sharpness at 1 step (where the regression-only student is blurry), the distillation term keeps composition faithful to the teacher. GANs never died; they became the last-mile loss.

> [!REMEMBER]
> - Consistency function: \( f(x_\sigma, \sigma) = x_{\sigma_{\min}} \) for all points on a PF-ODE path; boundary \( f(x, \sigma_{\min}) = x \) built in via \( c_{\text{skip}}, c_{\text{out}} \).
> - CD: one teacher ODE step between adjacent noise levels, then match outputs (stop-gradient target); CT uses \( x_0 + \sigma\varepsilon \) at both levels instead of a teacher. Sample in 1 call, refine by re-noising.
> - Other few-step routes: progressive distillation, reflow, adversarial (SDXL-Turbo), distribution matching (DMD2), MeanFlow; all trade some diversity or flexibility for 10 to 100× speed.

### Check yourself
- What two properties define a consistency function? :: Self-consistency (same output for all points on one PF-ODE trajectory) and the boundary condition \( f(x, \sigma_{\min}) = x \).
- Why does a one-call denoiser \( D(x;\sigma_{\max}) \) not work as a one-step generator? :: It returns the posterior mean, which at maximal noise is the data mean: a blurry average, not a sample.
- How does consistency training avoid a teacher? :: It uses the same noise at both levels, \( x_0 + \sigma_n\varepsilon \) and \( x_0 + \sigma_{n+1}\varepsilon \), a one-sample unbiased stand-in for the teacher's ODE step.
- For data N(0, 1), what is \( f(4, \sqrt3) \)? :: \( 4/\sqrt{1 + 3} = 2 \).
- What signal does DMD use to update the student? :: The difference between the score of the student's (diffused) samples and the teacher's score at those samples.

### Flashcards
- Consistency models (Song et al., ICML 2023) :: Learn \( f(x_\sigma, \sigma) = x_{\sigma_{\min}} \) along PF-ODE paths; 1-step sampling, multistep refinement.
- c_skip, c_out :: Skip/output scalings with \( c_{\text{skip}}(\sigma_{\min}) = 1, c_{\text{out}}(\sigma_{\min}) = 0 \) so the boundary condition holds exactly.
- Consistency distillation loss :: \( d(f_\theta(x_{n+1}, \sigma_{n+1}), f_{\theta^-}(\hat x_n, \sigma_n)) \), \( \hat x_n \) from one teacher ODE step.
- sCM (Lu & Song 2024) :: Continuous-time CMs with TrigFlow; 2-step FID 1.88 ImageNet 512 at 1.5B parameters.
- LCM (Luo et al. 2023) :: Consistency distillation in Stable Diffusion's latent space; 2 to 4 steps; LCM-LoRA adapter.
- Progressive distillation (Salimans & Ho 2022) :: Student matches two teacher steps in one; repeat to halve steps.
- ADD / SDXL-Turbo (Sauer et al. 2023) :: Adversarial loss with a DINOv2-feature discriminator plus teacher distillation; 1 to 4 steps.
- MeanFlow (Geng et al. 2025) :: Learn average velocity \( u(z, r, t) \) via \( u = v - (t - r)\,du/dt \); 1-NFE FID 3.43 ImageNet 256.

# Video, audio and 3D generation: the late-2026 landscape
<!-- mins: 22 | tags: video generation, audio generation, TTS, music, 3D generation, SDS, world models, neural codecs, 2026 -->

> [!TLDR]
> The image recipe (compress with an autoencoder, then train a Transformer with diffusion or flow matching in latent space) now generates **video**, much of **audio**, and **3D assets**. What changes per modality is the tokenizer (3D causal VAEs for video, neural codecs or mel-spectrogram latents for audio, sparse voxel latents for 3D) and the sequence length, which explodes for video. Speech and music also keep a strong autoregressive branch over codec tokens. This lesson gives the shared architecture, the numbers, and a dated snapshot (as of December 2026); product names churn fast, the architecture much less.

> [!DEF] Tokenizer (for generative models)
> A learned encoder-decoder that converts raw data (pixels, video frames, audio waveforms, 3D shapes) into a much shorter sequence or grid of tokens, discrete codes or continuous latent vectors, that a Transformer can model, and converts generated tokens back into raw data.

> [!DEF] Causal video autoencoder (3D causal VAE)
> A video autoencoder that compresses both space and time, built so each latent frame depends only on the current and earlier video frames, never later ones. The first frame is encoded on its own, so a single image is just a one-frame video.

> [!DEF] Neural audio codec
> A neural network that compresses an audio waveform into a few parallel streams of discrete tokens at a low frame rate and decodes them back to audio, used as the tokenizer for autoregressive audio models.
> *Example:* Mimi turns 10 seconds of speech into 1,000 tokens.

> [!DEF] Score distillation sampling (SDS)
> A way to use a frozen 2D text-to-image diffusion model as a critic for something else, such as a 3D scene: render an image, add noise, ask the diffusion model to predict the noise, and nudge the scene's parameters in the direction that makes the rendering look more likely to the model.

## The problem

Each modality breaks something in the image recipe:

- **Video**: a 5-second 720p clip at 16 fps is 81 frames, about 224 million raw values. Frames must agree with each other (object permanence, physics) over seconds, and attention cost grows with the square of the sequence length.
- **Audio**: 24,000 samples per second, structure at every timescale from waveform cycles (under a millisecond) to song form (minutes), and listeners notice tiny artifacts.
- **3D**: far less training data than images (millions of assets versus billions of images), many incompatible representations (meshes, point clouds, NeRFs, Gaussian splats, voxels), and outputs must look right from every viewpoint.

## The intuition

> [!ANALOGY] Same factory, different loading docks
> Think of a latent diffusion Transformer as a factory that only accepts standard containers (token grids). Each modality needs its own **loading dock**: a video autoencoder that packs space and time, an audio codec that packs waveforms, a 3D autoencoder that packs geometry and materials. Once packed, the factory runs the same machinery: noise, denoise, guide, distil.

```diagram
{"type":"flow","title":"A 2025-2026 text-to-video model (Wan 2.1-style)","gap":[178,88],"nodes":[
 {"id":"v","label":"video","sub":"81 × 480 × 832 × 3","col":0,"row":0},
 {"id":"vae","label":"3D causal VAE","sub":"4× time, 8×8 space","col":1,"row":0},
 {"id":"lat","label":"latent","sub":"21 × 60 × 104 × 16","kind":"tensor","col":2,"row":0},
 {"id":"txt","label":"text encoder","sub":"umT5 / T5 / LLM","col":0,"row":1},
 {"id":"dit","label":"DiT, full 3D attention","sub":"1×2×2 patches: 32,760 tokens","col":1,"row":1,"hl":true},
 {"id":"fm","label":"flow matching","sub":"velocity loss, CFG","col":2,"row":1},
 {"id":"dec","label":"VAE decoder","sub":"(+ audio branch in Veo 3-class models)","col":1,"row":2}],
 "edges":[{"from":"v","to":"vae"},{"from":"vae","to":"lat"},{"from":"lat","to":"fm","label":"noise"},{"from":"fm","to":"dit"},{"from":"txt","to":"dit","label":"cross-attn"},{"from":"dit","to":"dec","label":"sampled latent","style":"dashed"}],
 "caption":"Identical to latent image diffusion except the autoencoder compresses time too and the Transformer attends across frames."}
```

## How it works

**Video.** Three ingredients made 2024-2026 video models work.

1. **Space-time autoencoders.** A 3D **causal** VAE compresses time 4× and space 8×8 (Wan-VAE, 16 channels) or 8×8×8 (Movie Gen's TAE). "Causal" means each latent frame depends only on current and past frames, so the first frame is encoded alone and an image is just a one-frame video: one model trains on both.
2. **Spacetime patches + full attention.** OpenAI's Sora report ("Video generation models as world simulators", February 2024) popularized cutting the latent into spacetime patches and running a DiT with attention across all of them, at any duration, resolution and aspect ratio. Full 3D attention beat factorized (spatial-then-temporal) attention once compute allowed it.
3. **Flow matching at scale.** Movie Gen (Meta, October 2024; a 30B Transformer, about 73K tokens for 16 s at 16 fps) and Wan 2.1 (Alibaba, February 2025; 1.3B and 14B, open weights) both train with flow matching, use T5-family text encoders, and are pretrained on images then videos with progressively longer, larger clips.

The token count \( N \) for \( F \) frames at \( H\times W \), temporal factor \( f_t \), spatial factor \( f_s \) and patch \( (p_t, p_h, p_w) \) is

$$
N = \frac{1 + (F-1)/f_t}{p_t}\cdot\frac{H}{f_s\,p_h}\cdot\frac{W}{f_s\,p_w}
$$

and self-attention costs grow as \( N^2 \). That single formula explains most video-model engineering: higher compression, sparse or windowed attention, sequence parallelism across GPUs, and distillation to few steps.

**Long and interactive video.** Bidirectional models generate a fixed-length clip all at once. To stream, **autoregressive video diffusion** denoises chunk by chunk conditioned on earlier chunks: Diffusion Forcing (Chen et al., 2024) trains with independent noise levels per frame; CausVid (Yin et al., 2024) distils a bidirectional teacher into a causal student with DMD; Self Forcing (Huang et al., June 2025) trains on the model's own rollouts to cure exposure bias and reports real-time 17 fps on one H100. DeepMind's Genie 3 (announced August 2025) generates navigable worlds in real time at 720p and 24 fps, consistent for a few minutes: the "world model" direction.

> [!DEF] Residual vector quantization (RVQ)
> Vector quantization applied in stages: the first codebook encodes a vector coarsely, the next codebook encodes what is left over (the residual), and so on, so each frame becomes a short stack of tokens that together give a precise reconstruction.

**Audio.** Two families coexist.

- **Autoregressive over codec tokens.** Neural audio codecs (SoundStream 2021, EnCodec 2022, DAC 2023) quantize audio into a few parallel streams of discrete tokens with residual vector quantization; a Transformer then predicts tokens like an LLM. VALL-E (2023) did zero-shot TTS from a 3-second prompt; MusicGen (Copet et al., 2023) generated music from EnCodec tokens; Moshi (Kyutai, 2024) runs full-duplex spoken dialogue on its 12.5 Hz Mimi codec.
- **Diffusion / flow matching over continuous latents.** AudioLDM (2023) and Stable Audio Open (2024) apply latent diffusion to audio latents; Voicebox (Meta, 2023), E2 TTS (2024) and F5-TTS (October 2024; a 336M flow-matching DiT trained on 100K hours) generate speech non-autoregressively by infilling masked mel-spectrograms. Hybrids are common: CosyVoice predicts semantic tokens autoregressively, then renders them with flow matching.

Joint audio-video generation arrived in products with Google's **Veo 3** (May 2025: dialogue, effects and music generated with the pixels); Movie Gen had a separate 13B video-to-audio model.

> [!DEF] Neural radiance field (NeRF)
> A 3D scene representation in which a small neural network maps any 3D point (and viewing direction) to a colour and a density; images from any camera are produced by accumulating these values along each pixel's ray.

**3D.** Three generations of ideas.

1. **Lift a 2D model (2022-2023).** DreamFusion (Poole et al., 2022) optimizes a NeRF so that its renders score well under a frozen text-to-image model, using **score distillation sampling (SDS)**: \( \nabla_\theta\mathcal{L} = \mathbb{E}_{t,\varepsilon}\big[w(t)\,(\hat\varepsilon(x_t; y, t) - \varepsilon)\,\partial x/\partial\theta\big] \), where \( x = g(\theta) \) is a rendering and \( x_t \) its noised version. Slow (an optimization per asset), over-saturated and mode-seeking.
2. **Multi-view and feed-forward reconstruction (2023-2024).** Fine-tune image models to output consistent multi-view images (Zero-1-to-3, MVDream), then reconstruct 3D with a large reconstruction model (LRM, 2023) in seconds; 3D Gaussian splatting (Kerbl et al., 2023) became the fast, renderable representation.
3. **Native 3D latents (2024-2026).** Train a 3D autoencoder on asset datasets and run flow-matching DiTs in its latent space, exactly like images: TRELLIS (Microsoft, December 2024; structured sparse-voxel latents decodable to Gaussians, radiance fields or meshes), Hunyuan3D 2.x (Tencent, 2025; shape DiT plus a texture-painting stage), and TRELLIS.2 (December 2025; 4B parameters, PBR materials, a 1024³ asset in about 9.6K latent tokens).

```diagram
{"type":"compare","title":"Milestones by modality (verified, dated)","cols":[
 {"title":"Video","points":["Feb 2024: Sora report, spacetime patches","Oct 2024: Movie Gen 30B, flow matching","Feb 2025: Wan 2.1 open weights","May 2025: Veo 3 native audio","Aug 2025: Genie 3 real-time world model","Sep 2025: Sora 2; API shut down Sep 2026"],"hl":true},
 {"title":"Audio","points":["2022: EnCodec codec tokens","Jan 2023: VALL-E codec-LM TTS","2023: MusicGen, Voicebox (flow matching)","2024: Moshi full-duplex, Stable Audio Open","Oct 2024: F5-TTS flow-matching DiT"]},
 {"title":"3D","points":["2022: DreamFusion, SDS","2023: Gaussian splatting, LRM","Dec 2024: TRELLIS structured latents","2025: Hunyuan3D 2.x","Dec 2025: TRELLIS.2, 4B, PBR"]}],
 "caption":"The common thread: a modality-specific autoencoder plus a latent Transformer trained with diffusion or flow matching."}
```

> [!KEY] December 2026 snapshot (dated; expect churn)
> OpenAI discontinued the Sora app in April 2026 and the Sora 2 API on 24 September 2026. Google's Veo 3.1 (October 2025) remains a reference for short clips with native audio, while third-party comparisons in late 2026 rank ByteDance's Seedance and Kuaishou's Kling lines highest for longer clips with sound. Open weights are led by Alibaba's Wan family (Wan 2.2, Apache 2.0, added a mixture of experts that splits high-noise and low-noise denoising) and Lightricks' LTX models. In 3D, TRELLIS.2 (MIT licence) and Hunyuan3D are the open references. Commercial music systems (Suno, Google's Lyria) do not publish their architectures.

```diagram
{"type":"bars","title":"Tokens per sample (log scale)","unit":"tokens","log":true,"width":250,"items":[
 {"label":"10 s speech (Mimi)","value":1000},
 {"label":"1024² image","value":4096},
 {"label":"3D asset (TRELLIS.2)","value":9600},
 {"label":"5 s 480p (Wan)","value":32760,"hl":true},
 {"label":"16 s (Movie Gen)","value":73000},
 {"label":"10 s 720p","value":219600}],
 "caption":"Video sequences are 10 to 50× longer than images, and attention cost grows with the square."}
```

## Worked example

1. **A 5-second 480p clip** (81 frames at 480×832, Wan-VAE): latent \( 21\times60\times104 \) with 16 channels (time \( 1 + 80/4 = 21 \)). Patches \( 1\times2\times2 \) give \( 21\times30\times52 = 32{,}760 \) tokens, 8× a 1024² image, so about **64×** the attention compute per layer.
2. **The same clip at 720p**: \( 21\times45\times80 = 75{,}600 \) tokens, about 341× the image's attention cost. Double the duration at 24 fps and it is about 2,900×. This is why 2026 products cap clips at roughly 5 to 30 seconds and extend them chunk by chunk.
3. **Audio budgets.** 10 s at 24 kHz is 240,000 samples. EnCodec at 75 frames/s with 8 codebooks is 6,000 tokens (6 kbps); Mimi at 12.5 frames/s with 8 codebooks is 1,000 tokens. A lower frame rate is what makes real-time spoken dialogue feasible for an LLM-sized model.
4. **One SDS step by hand.** Rendering value \( \theta = 0.5 \), \( \bar\alpha_t = 0.64 \), noise \( \varepsilon = 0.3 \): \( x_t = 0.8\times0.5 + 0.6\times0.3 = 0.58 \). If the frozen model predicts \( \hat\varepsilon = 0.9 \), the update direction is \( w(t)(0.9 - 0.3) = 0.6\,w(t) \): the model "sees more noise than was added", so it pushes \( \theta \) down toward a likelier image.

> [!TRY] Token budgets, and what score distillation actually optimizes
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
>
> # 1) Token budgets: why video needs a space-time autoencoder (Wan-VAE style: 4x in time, 8x8 in space, patch 1x2x2)
> def video_tokens(frames, H, W, ft=4, fs=8, patch=(1, 2, 2)):
>     t, h, w = 1 + (frames - 1) // ft, H // fs, W // fs                 # first frame is encoded on its own
>     return (t // patch[0]) * (h // patch[1]) * (w // patch[2]), (t, h, w)
> for name, (f, H, W) in {"image 1024x1024": (1, 1024, 1024), "5 s 480p @16 fps": (81, 480, 832),
>                         "5 s 720p @16 fps": (81, 720, 1280), "10 s 720p @24 fps": (241, 720, 1280)}.items():
>     n, lat = video_tokens(f, H, W)
>     print(f"{name:18s} latent {str(lat):15s} tokens {n:7d}   attention cost vs the image: x{(n / 4096)**2:7.1f}")
> print(f"10 s of 24 kHz audio: {24_000*10} samples | EnCodec 75 Hz x 8 codebooks: {75*8*10} tokens | Mimi 12.5 Hz x 8: {int(12.5*8*10)} tokens")
>
> # 2) Score distillation sampling (DreamFusion 2022) with a 1-D "scene": the parameter IS the rendered value
> w_, m_, s_ = np.array([0.7, 0.3]), np.array([-1.0, 1.5]), 0.4     # frozen 2-D prior stand-in: 0.7 N(-1, .4^2) + 0.3 N(1.5, .4^2)
> abar = np.cumprod(1 - np.linspace(1e-4, 0.02, 1000))
> def eps_hat(x, ab):                                                  # frozen diffusion model (exact here); ab: (N,)
>     a, v = np.sqrt(ab)[:, None], (ab * s_**2 + 1 - ab)[:, None]      # (N, 1) per-sample noise level
>     lp = np.log(w_) - (x[:, None] - a * m_)**2 / (2 * v)             # (N, 2)
>     r = np.exp(lp - lp.max(1, keepdims=True)); r /= r.sum(1, keepdims=True)
>     return -np.sqrt(1 - ab) * (r * (a * m_ - x[:, None]) / v).sum(1)  # eps = -sqrt(1 - ab) * score
> def sds(t_max, steps=3000, lr=0.02):
>     theta = rng.uniform(-3, 3, 2000)                                 # 2000 independent "scenes", random init
>     for _ in range(steps):
>         t = rng.integers(20, t_max, theta.size); ab = abar[t]
>         eps = rng.standard_normal(theta.size)
>         x_t = np.sqrt(ab) * theta + np.sqrt(1 - ab) * eps             # noise the rendering
>         theta -= lr * (1 - ab) * (eps_hat(x_t, ab) - eps)            # SDS: w(t) (eps_hat - eps) * d render / d theta
>     return theta
> for t_max in [980, 200]:
>     th = sds(t_max); groups = [th[th < 0.25], th[th >= 0.25]]
>     desc = ", ".join(f"{g.size / th.size:.0%} at {g.mean():+.2f} (std {g.std():.3f})" for g in groups if g.size)
>     print(f"SDS with t up to {t_max}: {desc}")
> print("samples from the prior: 70% around -1.00 and 30% around +1.50, each with std 0.400")
> ```
> Expected: 32,760 and 75,600 tokens for the 480p and 720p clips (64× and 341× the image's attention cost). SDS with the full range of noise levels drives **every** scene to one compromise value (about −0.43, between the modes, spread 0.05); restricted to low noise it finds the modes (about −0.95 and +1.31) but with spread 0.03 to 0.05 instead of 0.4. SDS finds modes of a blurred prior, not samples: the toy version of DreamFusion's over-smoothed, over-saturated assets and its need for a huge guidance scale.

> [!PITFALL] "Video models simulate physics"
> They learn statistical regularities of video, which often look physical. Systematic failures persist in 2026 models: objects appearing or merging, hands and liquids, counting, and cause-and-effect over long horizons. Physics-focused benchmarks (for example Physics-IQ, Motamed et al., 2025) find that visual realism and physical correctness are only weakly related.

> [!PITFALL] Comparing models by announcement demos
> Release reels are curated from many samples. For video use standard prompts and blind human preference (or VBench-style multi-axis benchmarks, Huang et al., 2024); for TTS report word error rate from an ASR model plus speaker similarity; for 3D render from many viewpoints. Exact product versions and rankings change monthly, so date every claim.

> [!DEEP] What experts know about each modality
> **Video autoencoders are the bottleneck.** Reconstruction quality at 4× temporal compression limits fine motion (fast hands, flickering lights), and every generated frame inherits decoder artifacts. Causal encoders with feature caches let decoding stream chunk by chunk; Wan 2.1's paper reports its VAE encodes and decodes unlimited-length 1080p video this way. Movie Gen's TAE compresses 8× in time and space, trading detail for a shorter sequence.
>
> **Mixture of experts over noise levels.** Wan 2.2 (July 2025) uses two experts, one for high-noise steps (layout, motion) and one for low-noise steps (detail), switching at a set signal-to-noise ratio. Total parameters double while per-step compute does not: an architectural use of the observation that different noise levels are different tasks (the same motivation as guidance intervals).
>
> **Why audio stayed partly autoregressive.** Codec tokens are short (75 or 12.5 frames per second), natural for streaming and for conditioning on text tokens in one LLM, and sampling temperature gives a useful knob for prosody. Flow-matching TTS is non-autoregressive and faster at long outputs but needs the total duration in advance (F5-TTS estimates it from text length). Residual vector quantization stacks \( K \) codebooks, each coding the previous ones' residual; MusicGen's "delay pattern" offsets codebooks in time so one Transformer step predicts all \( K \) without a second model.
>
> **SDS is a mode-seeking objective.** Poole et al. showed SDS is the gradient of a weighted sum over \( t \) of \( \mathrm{KL}\big(q(x_t\mid g(\theta))\,\|\,p_\phi(x_t; y)\big) \), dropping the U-Net Jacobian. Reverse KL to a blurred prior is minimized at a sharp mode of the blurred density, which at high noise is a compromise between modes (the toy's −0.43). DreamFusion compensated with CFG around 100, which over-saturates; ProlificDreamer's variational score distillation (Wang et al., 2023) replaces \( \varepsilon \) with a learned "particle" score, the same fix as DMD in the distillation lesson.
>
> **Native 3D latents changed the data equation.** Objaverse (2023) and Objaverse-XL (about 10M objects) made 3D-native training possible; structured latents (sparse voxels carrying local features) give a DiT a regular token grid while the decoder chooses the output format. TRELLIS.2's 16× spatial compression puts a 1024³ textured asset into about 9.6K tokens, comparable to a 1.5-megapixel image.
>
> **World models.** Action-conditioned video generators (Genie 2 and 3, game-engine models such as GameNGen 2024) are trained to predict the next frames given user inputs; they are evaluated by consistency over minutes and controllability, and they connect generative modelling to robotics and agent training. The modelling tools (latent diffusion, causal chunking, distillation for real-time) are exactly those of this track.

> [!REMEMBER]
> - Same recipe everywhere: modality autoencoder (3D causal VAE, audio codec, sparse-voxel VAE) + latent DiT + diffusion or flow matching + distillation.
> - Video cost is dominated by sequence length: \( N \propto \) frames × area / compression, attention \( \propto N^2 \); audio keeps a strong codec-token autoregressive branch; 3D moved from SDS optimization to native 3D latents.
> - Date every product claim: e.g. Veo 3 (May 2025) native audio, Sora 2 (Sept 2025) API shut down Sept 2026, TRELLIS.2 (Dec 2025).

### Check yourself
- Why do video VAEs use causal temporal compression? :: So the first frame is encoded alone and each latent frame depends only on the past: images become one-frame videos and decoding can stream.
- How many tokens does an 81-frame 720p clip give with 4× time, 8×8 space and 1×2×2 patches? :: \( 21\times45\times80 = 75{,}600 \).
- What are the two main families of audio generators? :: Autoregressive Transformers over neural-codec tokens (VALL-E, MusicGen, Moshi) and diffusion or flow matching over continuous latents or mel-spectrograms (Stable Audio, Voicebox, F5-TTS).
- What does SDS optimize, and why are its results over-smoothed? :: A reverse-KL-like objective pulling renders toward modes of the noised 2D prior; at high noise those modes are compromises, so assets are averaged and need huge guidance.
- What makes TRELLIS-style 3D generation "native"? :: It trains a 3D autoencoder on 3D assets and runs a flow-matching DiT in that latent space, instead of distilling a 2D image model per asset.

### Flashcards
- Spacetime patches :: Sora report (Feb 2024): cut a video latent into space-time patches and run a DiT over all of them.
- Wan-VAE compression :: 3D causal VAE, 4× time and 8×8 space, 16 channels; first frame encoded alone.
- Movie Gen (Meta, Oct 2024) :: 30B flow-matching Transformer for video plus a 13B video-to-audio model.
- Veo 3 (Google, May 2025) :: Video generation with native synchronized audio (dialogue, effects, music).
- Self Forcing (2025) :: Autoregressive video diffusion trained on its own rollouts; real-time streaming on one GPU.
- Neural audio codec :: Encoder + residual vector quantization + decoder (SoundStream, EnCodec, DAC, Mimi); turns audio into a few token streams.
- F5-TTS (Oct 2024) :: Non-autoregressive flow-matching DiT for zero-shot TTS, trained on 100K hours.
- Score distillation sampling :: \( \nabla_\theta = \mathbb{E}[w(t)(\hat\varepsilon(x_t; y, t) - \varepsilon)\,\partial x/\partial\theta] \); DreamFusion 2022; mode-seeking.

# Evaluating generative models: FID, IS, CLIP score and their flaws
<!-- mins: 22 | tags: evaluation, FID, Inception score, KID, precision and recall, CLIP score, human preference, memorization, benchmarks -->

> [!TLDR]
> There is no single number for "how good is a generator". **FID** compares Gaussians fitted to deep features of real and generated images (lower is better); **IS** rewards confident, varied class predictions; **precision and recall** separate realism from coverage; **CLIP score** measures text-image agreement; **human preference** (arenas, reward models) is the final judge for text-to-image and video. Every metric has known failure modes: sample-size bias, implementation details, ImageNet-class leakage, blindness to memorization. Experts report several metrics, fix the protocol, and look at samples.

> [!DEF] Fréchet Inception Distance (FID)
> A score for a set of generated images: pass real and generated images through a fixed pretrained image network (Inception-v3), fit a Gaussian (mean and covariance) to each set's features, and measure the distance between the two Gaussians. Lower is better; 0 means the feature statistics match.

> [!DEF] Inception Score (IS)
> A score for generated images computed with a pretrained ImageNet classifier: it is high when each image is classified confidently as one class and the images, taken together, spread evenly over many classes. It never compares against real images.

> [!DEF] Precision and recall (for generative models)
> Two complementary scores computed in a feature space: precision is the fraction of generated samples that fall near real data (realism), and recall is the fraction of real data that falls near some generated sample (coverage, or diversity).

> [!DEF] CLIP score
> A text-image agreement score: embed the image and its prompt with CLIP (a model trained to place matching images and captions close together) and take the cosine similarity of the two embeddings. It measures prompt adherence, not image quality.

## The problem

For classifiers, accuracy on a held-out set settles most arguments. For generators we want samples that are **realistic** (fidelity), **varied** (diversity and coverage of all modes), **faithful to the condition** (prompt adherence), and **new** (not copies of training data). Likelihood is unavailable for GANs, expensive for diffusion, and correlates poorly with what people see (Theis et al., "A note on the evaluation of generative models", 2016).

So the field compares distributions through a **feature extractor**: embed real and generated images with a pretrained network and measure how different the two clouds of embeddings are.

## The intuition

> [!ANALOGY] Judging a forger's whole portfolio
> A single convincing forgery proves little. A good judge looks at the whole portfolio: do the forgeries look real (precision), do they cover every style the master painted (recall), are they genuinely new or traced copies (memorization)? FID is a judge who only measures the portfolio's average colour and spread of colours: quick and often right, but easy to fool.

```diagram
{"type":"flow","title":"How FID is computed","gap":[174,86],"nodes":[
 {"id":"r","label":"real images","sub":"e.g. 50k","col":0,"row":0},
 {"id":"g","label":"generated images","sub":"50k","col":0,"row":1},
 {"id":"inc","label":"Inception-v3","sub":"pool features, 2048-d","col":1,"row":0.5},
 {"id":"fit","label":"fit two Gaussians","sub":"(μ_r, Σ_r), (μ_g, Σ_g)","col":2,"row":0},
 {"id":"fd","label":"Fréchet distance","sub":"lower is better","col":2,"row":1,"hl":true}],
 "edges":[{"from":"r","to":"inc"},{"from":"g","to":"inc"},{"from":"inc","to":"fit"},{"from":"fit","to":"fd"}],
 "caption":"Everything downstream depends on the feature extractor and on fitting only a mean and a covariance."}
```

## How it works

**Fréchet Inception Distance** (Heusel et al., "GANs Trained by a Two Time-Scale Update Rule Converge to a Local Nash Equilibrium", 2017). Fit Gaussians to Inception-v3 pool features of real and generated images and compute the Fréchet (2-Wasserstein) distance between them:

$$
\mathrm{FID} = \|\mu_r - \mu_g\|^2 + \operatorname{Tr}\!\Big(\Sigma_r + \Sigma_g - 2\big(\Sigma_r\Sigma_g\big)^{1/2}\Big)
$$

\( \mu \) are feature means, \( \Sigma \) feature covariances, and \( (\cdot)^{1/2} \) the matrix square root. The first term catches a shifted distribution; the trace term catches wrong spread or correlation, including lost diversity. Standard protocol: 50,000 generated images against the training set statistics. 2025 ImageNet 256×256 leaders sit around FID 1.1 to 1.5; FID 2 to 3 was state of the art in 2021-2022.

**Inception Score** (Salimans et al., "Improved Techniques for Training GANs", 2016). With an ImageNet classifier's prediction \( p(y \mid x) \) and its average over samples \( p(y) = \mathbb{E}_x\,p(y\mid x) \):

$$
\mathrm{IS} = \exp\Big(\mathbb{E}_{x\sim p_g}\,\mathrm{KL}\big(p(y\mid x)\,\|\,p(y)\big)\Big)
$$

High when each image is confidently one class (sharp \( p(y\mid x) \)) and classes are evenly used (flat \( p(y) \)). The maximum is the number of classes (1,000). IS never looks at real data, so it cannot tell whether images look like the dataset.

**Precision and recall** (Sajjadi et al., 2018; Kynkäänniemi et al., "Improved Precision and Recall Metric for Assessing Generative Models", 2019). Approximate each feature manifold by balls around every point with radius equal to the distance to its \( k \)-th nearest neighbour (\( k = 3 \)). **Precision** is the fraction of generated points inside the real manifold (realism); **recall** is the fraction of real points inside the generated manifold (coverage). Density and coverage (Naeem et al., 2020) are outlier-robust variants.

```diagram
{"type":"plot","title":"Precision = realism, recall = coverage (2-D toy, k = 3)","x":[-3.5,3.5],"y":[-1.5,3.8],"xlabel":"feature 1","ylabel":"feature 2","series":[{"label":"real","kind":"scatter","points":[[2.1,-0.26],[2.08,0.59],[2.4,-0.59],[0.01,2.08],[-0.16,2.87],[1.49,0.46],[0.24,2.12],[-1.79,-0.16],[1.88,-0.13],[-1.32,0.17],[2.11,0.34],[-0.2,2.9],[2.09,-0.3],[1.95,0.15],[0.06,3.06],[-1.58,0.2],[-2.08,0.23],[0.1,2.56],[-0.36,2.13],[-0.18,1.93],[-0.33,2.3],[2.32,-0.08],[0.75,3.31],[0.05,2.72],[-2.0,0.06],[2.18,0.26],[1.91,-0.31],[0.44,2.05],[-1.59,0.91],[0.01,2.59],[-0.14,1.98],[1.86,-0.59],[2.24,-0.15],[0.28,2.33],[1.75,0.29],[2.39,-0.32],[0.19,3.22],[1.48,0.15],[-0.17,2.58],[0.31,2.46],[-0.47,2.78],[-2.0,0.67],[2.23,-0.0],[0.24,2.89],[-0.46,2.25]]},{"label":"generated: good","kind":"scatter","points":[[2.17,0.2],[0.38,2.32],[-0.67,2.11],[0.6,2.3],[2.16,0.15],[2.51,-0.01],[2.38,0.46],[-2.2,-0.11],[-2.0,-0.22],[-1.97,-0.05],[0.54,2.68],[2.36,0.54],[2.7,-0.21],[0.53,3.12],[1.77,-0.62],[-1.87,-0.97],[-1.96,-0.14],[-1.81,-0.34],[-0.06,2.39],[-2.41,0.2],[0.2,2.85],[-2.36,0.02],[-2.97,-0.26],[-2.09,0.3],[-1.85,0.87],[-0.18,2.33],[0.05,3.11],[-0.21,2.58],[0.19,2.5],[-0.44,2.52],[1.79,-0.48],[2.13,0.12],[-1.64,-0.29],[-0.32,2.85],[-1.89,-0.27],[-2.3,0.2],[1.39,0.27],[1.78,-0.3],[-1.11,0.68],[-0.74,1.97],[-1.94,0.32],[1.94,-0.32],[-0.08,2.51],[-2.53,-0.57],[-2.73,0.45]]}],"steps":[{"series":[{"label":"real","kind":"scatter","points":[[2.1,-0.26],[2.08,0.59],[2.4,-0.59],[0.01,2.08],[-0.16,2.87],[1.49,0.46],[0.24,2.12],[-1.79,-0.16],[1.88,-0.13],[-1.32,0.17],[2.11,0.34],[-0.2,2.9],[2.09,-0.3],[1.95,0.15],[0.06,3.06],[-1.58,0.2],[-2.08,0.23],[0.1,2.56],[-0.36,2.13],[-0.18,1.93],[-0.33,2.3],[2.32,-0.08],[0.75,3.31],[0.05,2.72],[-2.0,0.06],[2.18,0.26],[1.91,-0.31],[0.44,2.05],[-1.59,0.91],[0.01,2.59],[-0.14,1.98],[1.86,-0.59],[2.24,-0.15],[0.28,2.33],[1.75,0.29],[2.39,-0.32],[0.19,3.22],[1.48,0.15],[-0.17,2.58],[0.31,2.46],[-0.47,2.78],[-2.0,0.67],[2.23,-0.0],[0.24,2.89],[-0.46,2.25]]},{"label":"generated: good","kind":"scatter","points":[[2.17,0.2],[0.38,2.32],[-0.67,2.11],[0.6,2.3],[2.16,0.15],[2.51,-0.01],[2.38,0.46],[-2.2,-0.11],[-2.0,-0.22],[-1.97,-0.05],[0.54,2.68],[2.36,0.54],[2.7,-0.21],[0.53,3.12],[1.77,-0.62],[-1.87,-0.97],[-1.96,-0.14],[-1.81,-0.34],[-0.06,2.39],[-2.41,0.2],[0.2,2.85],[-2.36,0.02],[-2.97,-0.26],[-2.09,0.3],[-1.85,0.87],[-0.18,2.33],[0.05,3.11],[-0.21,2.58],[0.19,2.5],[-0.44,2.52],[1.79,-0.48],[2.13,0.12],[-1.64,-0.29],[-0.32,2.85],[-1.89,-0.27],[-2.3,0.2],[1.39,0.27],[1.78,-0.3],[-1.11,0.68],[-0.74,1.97],[-1.94,0.32],[1.94,-0.32],[-0.08,2.51],[-2.53,-0.57],[-2.73,0.45]]}],"note":"Good generator: precision 0.98, recall 0.98, FID 0.00."},{"series":[{"label":"real","kind":"scatter","points":[[2.1,-0.26],[2.08,0.59],[2.4,-0.59],[0.01,2.08],[-0.16,2.87],[1.49,0.46],[0.24,2.12],[-1.79,-0.16],[1.88,-0.13],[-1.32,0.17],[2.11,0.34],[-0.2,2.9],[2.09,-0.3],[1.95,0.15],[0.06,3.06],[-1.58,0.2],[-2.08,0.23],[0.1,2.56],[-0.36,2.13],[-0.18,1.93],[-0.33,2.3],[2.32,-0.08],[0.75,3.31],[0.05,2.72],[-2.0,0.06],[2.18,0.26],[1.91,-0.31],[0.44,2.05],[-1.59,0.91],[0.01,2.59],[-0.14,1.98],[1.86,-0.59],[2.24,-0.15],[0.28,2.33],[1.75,0.29],[2.39,-0.32],[0.19,3.22],[1.48,0.15],[-0.17,2.58],[0.31,2.46],[-0.47,2.78],[-2.0,0.67],[2.23,-0.0],[0.24,2.89],[-0.46,2.25]]},{"label":"generated: drops a mode","kind":"scatter","points":[[2.28,-0.37],[2.16,0.01],[2.05,0.1],[1.22,-0.29],[-1.94,0.11],[-1.28,0.28],[2.84,-0.46],[-1.64,0.84],[-1.56,0.3],[-1.88,0.46],[-2.06,-0.52],[1.55,-1.06],[-2.12,0.03],[-2.91,0.5],[2.0,-0.42],[1.58,-0.25],[-1.65,0.25],[-1.99,0.1],[-2.21,-0.23],[2.18,0.06],[-1.88,-0.06],[2.43,0.24],[1.95,0.54],[1.53,-0.76],[-2.91,0.17],[2.1,0.05],[2.79,-0.0],[1.55,0.49],[-2.49,-0.4],[3.03,0.19],[-2.05,0.2],[-2.36,0.54],[-2.39,0.08],[-2.75,0.1],[2.27,0.71],[2.43,-0.11],[-2.0,0.08],[-2.16,-0.28],[-2.01,0.51],[-2.56,0.02],[-1.47,-0.37],[-2.83,0.07],[1.26,0.16],[1.85,0.11],[1.47,-0.64]]}],"note":"Drops the top cluster: precision 0.97, recall 0.64, FID 1.64. Every fake looks real, but a third of reality is never produced."},{"series":[{"label":"real","kind":"scatter","points":[[2.1,-0.26],[2.08,0.59],[2.4,-0.59],[0.01,2.08],[-0.16,2.87],[1.49,0.46],[0.24,2.12],[-1.79,-0.16],[1.88,-0.13],[-1.32,0.17],[2.11,0.34],[-0.2,2.9],[2.09,-0.3],[1.95,0.15],[0.06,3.06],[-1.58,0.2],[-2.08,0.23],[0.1,2.56],[-0.36,2.13],[-0.18,1.93],[-0.33,2.3],[2.32,-0.08],[0.75,3.31],[0.05,2.72],[-2.0,0.06],[2.18,0.26],[1.91,-0.31],[0.44,2.05],[-1.59,0.91],[0.01,2.59],[-0.14,1.98],[1.86,-0.59],[2.24,-0.15],[0.28,2.33],[1.75,0.29],[2.39,-0.32],[0.19,3.22],[1.48,0.15],[-0.17,2.58],[0.31,2.46],[-0.47,2.78],[-2.0,0.67],[2.23,-0.0],[0.24,2.89],[-0.46,2.25]]},{"label":"generated: averages two real points","kind":"scatter","points":[[-0.66,1.14],[-2.2,-0.32],[-1.96,-0.12],[0.08,2.1],[1.36,1.68],[1.62,0.08],[-0.44,-0.42],[-0.15,-0.19],[1.55,0.05],[-0.8,1.09],[0.14,0.02],[-0.9,1.1],[-0.49,1.5],[1.3,0.08],[-2.21,0.44],[-1.02,1.4],[-1.67,1.38],[-0.38,0.08],[-1.41,0.1],[0.05,-0.3],[1.23,1.04],[-0.61,1.16],[-0.18,2.32],[-0.64,0.93],[-0.97,0.95],[-1.27,1.79],[-0.81,0.77],[0.25,-0.03],[-0.07,0.32],[0.33,2.71],[-0.05,-0.51],[-1.0,0.88],[0.31,-0.52],[2.13,0.01],[1.3,1.49],[1.7,1.35],[0.88,1.02],[0.74,1.44],[-1.21,1.39],[1.02,1.68],[1.5,-0.08],[0.24,2.8],[0.52,-0.15],[-1.02,1.25],[0.87,0.31]]}],"note":"'Blurry' generator that averages pairs of real points: precision 0.74, recall 0.91, FID 0.35. A quarter of fakes leave the real manifold, yet FID, which only compares means and covariances, barely moves."}],"caption":"FID mixes both failure modes into one number; precision and recall separate them."}
```

> [!DEF] Kernel Inception Distance (KID)
> An alternative to FID that compares real and generated feature sets with a kernel-based distance (maximum mean discrepancy) instead of fitting Gaussians. Its estimate is unbiased, so it stays comparable across different sample sizes.

**KID** (Bińkowski et al., "Demystifying MMD GANs", 2018): the squared maximum mean discrepancy between feature sets with a cubic polynomial kernel. Unbiased, so usable with small sample sizes and comparable across them.

**CLIP score** (Hessel et al., "CLIPScore", 2021, introduced for captioning; widely used for text-to-image). Embed image and prompt with CLIP and take the cosine similarity \( \cos(E_I, E_T) \), reported as \( 2.5\max(\cos, 0) \) or \( 100\cos \). It measures prompt adherence, not quality, and inherits CLIP's weaknesses: counting, spatial relations, negation, attribute binding. Compositional benchmarks probe exactly those: GenEval (Ghosh et al., 2023) checks objects, counts, colours and positions with a detector; T2I-CompBench (Huang et al., 2023) covers attribute binding and relations.

> [!DEF] Reward model (preference model)
> A neural network trained on human comparisons ("which of these two outputs is better?") to output a single score predicting how much people will like a given output. It stands in for human raters in evaluation and fine-tuning.

**Human preference.** Pairwise votes aggregated into Elo or Bradley-Terry ratings (public text-to-image and video arenas), and reward models trained on such votes: ImageReward (Xu et al., 2023), PickScore (Kirstain et al., 2023), HPS v2 (Wu et al., 2023). These are the headline numbers for products and the training signal for preference fine-tuning, so they can be over-optimized ("reward hacking").

```diagram
{"type":"compare","title":"What each metric sees","cols":[
 {"title":"Distribution distance","points":["FID, KID, FD-DINOv2, CMMD","Need real reference set","One number: realism + diversity mixed","Biased by N, features, resizing"],"verdict":"Model development"},
 {"title":"Fidelity vs coverage","points":["Precision / recall, density / coverage","Separates blur from mode dropping","k-NN in feature space","Sensitive to outliers and k"],"verdict":"Diagnosis","hl":true},
 {"title":"Conditioning and people","points":["CLIP score, GenEval, VQA-based scores","Arena Elo, ImageReward, PickScore","Matches what users want","Gameable, rater-dependent"],"verdict":"Text-to-image, video"}],
 "caption":"Report at least one from each column, with the exact protocol."}
```

**Beyond images.** Video: FVD (Unterthiner et al., 2018; FID with I3D video features) and VBench (Huang et al., CVPR 2024; 16 dimensions such as subject consistency, motion smoothness and temporal flicker). Audio: Fréchet Audio Distance, and for speech the word error rate of an ASR model plus speaker similarity. Likelihood models: **bits per dimension**, \( \mathrm{NLL}/(D\ln 2) \) for \( D \) dimensions.

## Worked example

1. **FID in 1-D.** Real \( \mathcal{N}(0, 1) \), generated \( \mathcal{N}(0.5, 1.5^2) \): \( (0.5)^2 + (1 + 2.25 - 2\sqrt{1\times2.25}) = 0.25 + 0.25 = 0.5 \). Shrinking the generated std to 1 halves it to 0.25: both the mean and the spread matter.
2. **IS with two classes.** Two images with \( p(y\mid x_1) = (0.9, 0.1) \) and \( p(y\mid x_2) = (0.1, 0.9) \): \( p(y) = (0.5, 0.5) \), each KL \( = 0.9\ln1.8 + 0.1\ln0.2 = 0.529 - 0.161 = 0.368 \), so IS \( = e^{0.368} = 1.44 \) out of a maximum of 2. If both images were class 1, \( p(y) = (0.9, 0.1) \), every KL is 0 and IS = 1: perfect confidence, no diversity.
3. **CLIP score.** Cosine 0.31 between image and caption embeddings gives CLIPScore \( 2.5\times0.31 = 0.78 \) (or "31" in the \( 100\cos \) convention). Always state the convention and the CLIP model.
4. **Sample-size bias.** In the toy below, a **perfect** generator scores FID 1.88 with 500 samples, 0.29 with 2,000 and 0.10 with 10,000. FIDs computed with different N are not comparable.

> [!TRY] FID, IS, precision/recall and a memorizer on synthetic features
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> D, K = 16, 10                                    # feature dim (Inception uses 2048), number of "classes"
> centers = rng.normal(0, 3, (K, D))
> def real(n):                                     # "real image features": 10 equally likely clusters
>     return centers[rng.integers(0, K, n)] + rng.normal(0, 1, (n, D))
>
> def fid(a, b):                                   # Frechet distance between Gaussians fitted to two feature sets
>     m1, m2 = a.mean(0), b.mean(0); S1, S2 = np.cov(a, rowvar=False), np.cov(b, rowvar=False)
>     w, V = np.linalg.eigh(S1); r1 = V @ np.diag(np.sqrt(np.clip(w, 0, None))) @ V.T      # S1^(1/2)
>     ev = np.linalg.eigvalsh(r1 @ S2 @ r1)                                               # spectrum of (S1 S2)^(1/2) squared
>     return float(((m1 - m2)**2).sum() + np.trace(S1) + np.trace(S2) - 2 * np.sqrt(np.clip(ev, 0, None)).sum())
>
> def prec_recall(r, g, k=3):                      # Kynkaanniemi et al. 2019: k-NN balls around each set
>     def radii(x): d = np.sqrt(((x[:, None] - x[None]) ** 2).sum(-1)); return np.sort(d, 1)[:, k]
>     def covered(x, ref, rad): d = np.sqrt(((x[:, None] - ref[None]) ** 2).sum(-1)); return (d <= rad[None]).any(1).mean()
>     return covered(g, r, radii(r)), covered(r, g, radii(g))       # precision: fakes inside real manifold; recall: reverse
>
> def inception_score(x):                          # "classifier" = softmax over negative distances to class centres
>     logits = -((x[:, None] - centers[None]) ** 2).sum(-1) / 2
>     p = np.exp(logits - logits.max(1, keepdims=True)); p /= p.sum(1, keepdims=True)    # p(y | x), (N, K)
>     py = p.mean(0)
>     return float(np.exp((p * (np.log(p + 1e-12) - np.log(py + 1e-12))).sum(1).mean()))
>
> train = real(2000)
> gens = {"perfect": lambda n: real(n),
>         "drops 5 of 10 modes": lambda n: centers[rng.integers(0, 5, n)] + rng.normal(0, 1, (n, D)),
>         "blurry (shrunk to mean)": lambda n: 0.6 * real(n) + 0.4 * centers.mean(0),
>         "memorizer (copies train)": lambda n: train[rng.integers(0, len(train), n)]}
> ref = real(2000)
> print(f"{'generator':26s} {'FID':>7s} {'IS':>6s} {'prec':>5s} {'recall':>6s} {'NN-dist to train':>16s}")
> for name, gen in gens.items():
>     g = gen(2000)
>     p, r = prec_recall(ref, g)
>     nn = np.sqrt(((g[:300, None] - train[None]) ** 2).sum(-1)).min(1).mean()          # memorization check
>     print(f"{name:26s} {fid(ref, g):7.2f} {inception_score(g):6.2f} {p:5.2f} {r:6.2f} {nn:16.2f}")
> print(f"IS upper bound = number of classes = {K}")
>
> # FID is biased upward at finite sample size, even for a perfect generator
> for n in [500, 2000, 10000]:
>     print(f"perfect generator, N = {n:5d}: FID = {np.mean([fid(real(n), real(n)) for _ in range(3)]):.3f}")
> ```
> Expected: dropping half the modes gives FID about 42, IS about 5 and recall 0.39 with precision unchanged (0.80); the shrunk "blurry" generator keeps a perfect-looking IS (9.97) while recall falls to 0 and precision to 0.42; the **memorizer** matches the perfect generator on FID (0.41) and IS, and only the nearest-neighbour distance to the training set (0.00 instead of about 3.3) exposes it.

> [!PITFALL] Comparing FIDs across protocols
> FID depends on the number of samples (biased upward; Chong and Forsyth, "Effectively Unbiased FID and Inception Score and where to find them", 2020), on the reference set (train vs validation statistics), on the Inception weights, and even on the image-resizing code: Parmar, Zhang and Zhu ("On Aliased Resizing and Surprising Subtleties in GAN Evaluation", 2022) showed aliased resizing and JPEG compression shift FID by more than many claimed improvements, and released clean-fid. A difference of 0.1 between papers is usually noise.

> [!PITFALL] "Lower FID means better images"
> Kynkäänniemi et al. ("The Role of ImageNet Classes in Fréchet Inception Distance", 2023) showed Inception features mostly encode ImageNet class information, so FID can be improved by matching the class histogram without improving images. Stein et al. ("Exposing flaws of generative model evaluation metrics and their unfair treatment of diffusion models", 2023) ran large human studies: no Inception-based metric tracked human judgments of diffusion models well, and DINOv2 features (FD-DINOv2) did much better. Jayasumana et al. ("Rethinking FID", 2024) proposed CMMD: CLIP features with an unbiased kernel MMD and no Gaussian assumption.

> [!DEEP] Derivations and what a careful evaluation looks like
> **FID is the 2-Wasserstein distance between Gaussians.** For \( \mathcal{N}(\mu_1, \Sigma_1) \) and \( \mathcal{N}(\mu_2, \Sigma_2) \), \( W_2^2 = \|\mu_1 - \mu_2\|^2 + \operatorname{Tr}(\Sigma_1 + \Sigma_2 - 2(\Sigma_1^{1/2}\Sigma_2\Sigma_1^{1/2})^{1/2}) \), and \( \operatorname{Tr}(\Sigma_1^{1/2}\Sigma_2\Sigma_1^{1/2})^{1/2} = \operatorname{Tr}(\Sigma_1\Sigma_2)^{1/2} \) (same eigenvalues). The code uses the symmetric form, which is numerically safer than a general matrix square root. In 1-D it reduces to \( (\mu_1 - \mu_2)^2 + (\sigma_1 - \sigma_2)^2 \). Real feature distributions are far from Gaussian (multi-modal), which is why the blurry toy fools it.
>
> **Why the bias.** Estimating a 2048×2048 covariance from \( N \) samples adds noise whose contribution to the trace term is positive in expectation and shrinks roughly as \( 1/N \). Chong and Forsyth fit FID against \( 1/N \) and extrapolate to \( N \to \infty \) (FID\( _\infty \)); KID avoids the issue by being an unbiased U-statistic.
>
> **IS as mutual information.** \( \log\mathrm{IS} = \mathbb{E}_x\mathrm{KL}(p(y\mid x)\|p(y)) = I(x; y) = H(y) - H(y\mid x) \): label entropy minus conditional entropy, at most \( \log K \). Barratt and Sharma ("A Note on the Inception Score", 2018) showed it is sensitive to classifier weights, can be gamed by adversarial-looking images, and ignores within-class diversity: one perfect image per class scores the maximum.
>
> **Memorization is invisible to distribution metrics.** A model that reproduces its training set scores like the true distribution on FID, IS and precision/recall when the reference is the training set. Carlini et al. ("Extracting Training Data from Diffusion Models", 2023) extracted near-identical copies of training images from Stable Diffusion (and over a thousand training examples across the models they studied) by sampling many times from captions of heavily duplicated training images; Somepalli et al. (2023) found replicated content using copy-detection features. Checks: nearest-neighbour distances to training data in a copy-detection embedding, held-out reference sets, and generalization gap tests.
>
> **A careful protocol.** Fix the reference set, sample count, resizing (clean-fid) and feature network; report FID with a second feature space (FD-DINOv2 or CMMD), precision/recall, and for text-to-image a compositional benchmark (GenEval) plus a blind human study with confidence intervals. State the guidance scale and number of sampling steps, since both move every metric. For video add VBench dimensions and long-horizon consistency; for any metric used as a training reward, evaluate on a different one to detect reward hacking.

> [!REMEMBER]
> - FID \( = \|\mu_r - \mu_g\|^2 + \operatorname{Tr}(\Sigma_r + \Sigma_g - 2(\Sigma_r\Sigma_g)^{1/2}) \) on Inception features; lower is better; biased by N and sensitive to protocol and ImageNet classes.
> - IS rewards confident, varied class predictions but never compares to real data; precision = realism, recall = coverage; CLIP score = prompt adherence, not quality.
> - None of them detects memorization; report several metrics with a fixed protocol, plus human preference and nearest-neighbour checks.

### Check yourself
- Compute FID between 1-D Gaussians N(1, 1) and N(0, 4). :: \( (1-0)^2 + (1 + 4 - 2\sqrt{4}) = 1 + 1 = 2 \).
- Why can a model have excellent IS and poor FID? :: IS ignores the real data: confident, class-balanced images that do not look like the dataset score well on IS but have shifted feature statistics.
- A model drops modes but every sample looks perfect. Which of precision and recall falls? :: Recall falls (real modes not covered); precision stays high.
- Why are FIDs from papers using 10k and 50k samples not comparable? :: FID is biased upward at finite sample size, so smaller N gives larger FID for the same model.
- Which common metric would catch a model that copies training images? :: None of FID, IS, precision/recall or CLIP score; you need nearest-neighbour or copy-detection checks against the training set.

### Flashcards
- FID formula :: \( \|\mu_r - \mu_g\|^2 + \operatorname{Tr}(\Sigma_r + \Sigma_g - 2(\Sigma_r\Sigma_g)^{1/2}) \) on Inception-v3 pool features (Heusel et al. 2017).
- Inception Score :: \( \exp\mathbb{E}_x\mathrm{KL}(p(y\mid x)\|p(y)) \) (Salimans et al. 2016); max = number of classes; ignores real data.
- KID :: Unbiased squared MMD with a cubic polynomial kernel on Inception features (Bińkowski et al. 2018).
- Precision / recall (Kynkäänniemi 2019) :: k-NN manifold estimates: fraction of fakes in the real manifold / fraction of reals in the fake manifold.
- CLIPScore (Hessel et al. 2021) :: \( 2.5\max(\cos(E_I, E_T), 0) \); prompt adherence, weak on counting and relations.
- clean-fid (Parmar et al. 2022) :: Resizing and compression details shift FID; use a fixed, anti-aliased pipeline.
- FD-DINOv2 / CMMD :: Fréchet distance on DINOv2 features (Stein et al. 2023); CLIP-feature MMD without a Gaussian assumption (Jayasumana et al. 2024).
- Memorization check :: Nearest-neighbour or copy-detection distance from samples to training data (Carlini et al. 2023).

# Generative models rapid-fire
<!-- mins: 15 | tags: review, rapid-fire, interview, diffusion, flow matching, GAN, VAE, evaluation -->

> [!TLDR]
> A fast retrieval drill over the whole track: one-line answers to the questions experts get asked, the numbers worth knowing, and the conversions that connect every diffusion and flow parameterization. Answer each question aloud **before** reading the answer; the struggle to recall is what makes it stick.

> [!DEF] Generative learning trilemma
> The observation (Xiao et al., 2022) that generative model families tend to deliver only two of three goals at once: high sample quality, full mode coverage (diversity), and fast sampling. GANs miss coverage, VAEs and flows miss quality, and diffusion misses speed unless distilled.

## How to use this drill

> [!ANALOGY] Scales, not sheet music
> Musicians practise scales so that, in performance, the fingers already know the moves. These questions are scales: short, repeated, timed. Do one round a day; mark the ones you miss and revisit only those.

```diagram
{"type":"matrix","title":"The families at a glance","rows":["Autoregressive","VAE","GAN","Normalizing flow","Diffusion","Flow matching","Distilled"],"cols":["log p(x)","1 step","stable","2026 role"],
 "values":[["exact","no","yes","LLMs, audio"],["bound","yes","yes","tokenizers"],["none","yes","fragile","losses"],["exact","yes","yes","niche"],["via ODE","no","yes","image, video"],["via ODE","no","yes","video, TTS"],["no","yes","medium","real-time"]],
 "hl":[[5,3]],"caption":"No family wins every column, which is why 2026 systems combine them (GANs live on as distillation and codec losses)."}
```

## Round 1: foundations

1. **What does every generative family try to avoid?** Computing the normalizing constant \( Z_\theta = \int\tilde p_\theta(x)\,dx \).
2. **Maximum likelihood minimizes which divergence?** Forward \( \mathrm{KL}(p_{\text{data}}\,\|\,p_\theta) \): mode-covering.
3. **Why are GANs mode-seeking?** Their objectives behave like reverse KL or JS: the generator is not penalized for ignoring modes the discriminator cannot exploit.
4. **What makes a VAE blurry?** A factorized Gaussian decoder averages over posterior uncertainty, and the ELBO's KL term limits how much information the latent can carry.
5. **Why can flows not use arbitrary networks?** They must be invertible with a tractable Jacobian determinant.
6. **Why is the score free of \( Z \)?** \( \nabla_x\log(\tilde p/Z) = \nabla_x\log\tilde p \): the constant's gradient is zero.

## Round 2: diffusion mechanics

1. **DDPM closed form?** \( x_t = \sqrt{\bar\alpha_t}\,x_0 + \sqrt{1-\bar\alpha_t}\,\varepsilon \).
2. **DDPM loss?** \( \|\varepsilon - \varepsilon_\theta(x_t, t)\|^2 \): the ELBO with per-step weights dropped.
3. **Noise prediction vs score?** \( s_\theta = -\varepsilon_\theta/\sqrt{1-\bar\alpha_t} \).
4. **Tweedie?** \( \mathbb{E}[x_0\mid x_t] = (x_t + (1-\bar\alpha_t)\nabla\log p_t(x_t))/\sqrt{\bar\alpha_t} \).
5. **Reverse SDE vs probability-flow ODE drift?** \( f - g^2\nabla\log p_t \) vs \( f - \tfrac12 g^2\nabla\log p_t \) (no noise, same marginals).
6. **VP vs VE?** VP shrinks and adds noise (DDPM); VE only adds noise (NCSN, EDM).
7. **Why many noise levels?** Large noise makes scores learnable everywhere and connects modes; small noise gives detail.
8. **What was wrong with SD 1.x's schedule?** Non-zero terminal SNR: training never saw pure noise, so it struggled with very dark or bright images (Lin et al. 2024).

## Round 3: samplers, guidance, speed

1. **Why can DDIM skip steps without retraining?** Its non-Markovian process has DDPM's marginals; the loss depends only on those.
2. **What is DDIM, as an ODE solver?** Euler on \( d\bar x/d\sigma = \hat\varepsilon \).
3. **What does DPM-Solver exploit?** The VP ODE is semi-linear: solve the linear part exactly, Taylor-expand the network term in log-SNR.
4. **CFG formula?** \( \tilde\varepsilon = \varepsilon_\varnothing + w(\varepsilon_c - \varepsilon_\varnothing) \); costs two passes per step.
5. **What does CFG trade?** Diversity for prompt adherence; overshoots and oversaturates at high \( w \).
6. **Guidance interval?** Apply CFG only at middle noise levels (Kynkäänniemi et al. 2024).
7. **Rectified-flow target?** \( x_1 - x_0 \) at \( x_t = (1-t)x_0 + t x_1 \).
8. **Why does one Euler step of a 1-rectified flow give blur?** \( v^\star(x, 0) = \mathbb{E}[x_1] - x \), so the step lands on the data mean.
9. **Consistency model in one line?** Learn \( f(x_\sigma, \sigma) = x_{\sigma_{\min}} \) along ODE paths, with \( f(x, \sigma_{\min}) = x \) built in.
10. **Name four routes to 1 to 4 steps.** Consistency (LCM, sCM), progressive distillation or reflow, adversarial (SDXL-Turbo), distribution matching (DMD2); also MeanFlow.

## Round 4: architectures and modalities

1. **Why latent diffusion?** The autoencoder handles perceptual detail once; diffusion runs on a 48× smaller latent (512² SD).
2. **adaLN-Zero?** Condition-dependent LayerNorm scale and shift plus a residual gate initialized to zero.
3. **MM-DiT?** Separate weights for text and image tokens, one joint attention (SD3).
4. **Video token count?** \( (1 + (F-1)/4)\times(H/16)\times(W/16) \) for a 4× time, 8× space VAE with 1×2×2 patches; attention cost grows with its square.
5. **Two audio families?** Autoregressive over codec tokens (VALL-E, MusicGen, Moshi) and flow matching or diffusion over continuous latents (Voicebox, F5-TTS, Stable Audio).
6. **Score distillation's flaw?** Mode-seeking toward a blurred prior: over-smoothed, over-saturated 3D, needs huge guidance.

## Round 5: evaluation

1. **FID formula?** \( \|\mu_r - \mu_g\|^2 + \operatorname{Tr}(\Sigma_r + \Sigma_g - 2(\Sigma_r\Sigma_g)^{1/2}) \) on Inception features.
2. **FID's biggest traps?** Sample-size bias, resizing and protocol details, ImageNet-class leakage, Gaussian assumption.
3. **Precision vs recall?** Realism (fakes inside the real manifold) vs coverage (reals inside the fake manifold).
4. **What does CLIP score miss?** Image quality, counting, spatial relations, negation.
5. **What catches memorization?** Nearest-neighbour or copy-detection distance to training data, not FID or IS.

## Worked example: the numbers to compute in your head

With \( \bar\alpha = 0.36 \), \( x_0 = 1 \), \( \varepsilon = 0.5 \): \( x_t = 0.6 + 0.8\times0.5 = 1.0 \). A perfect \( \hat\varepsilon = 0.5 \) gives \( \hat x_0 = (1.0 - 0.4)/0.6 = 1.0 \); a DDIM jump to \( \bar\alpha = 0.81 \) gives \( 0.9\times1.0 + \sqrt{0.19}\times0.5 = 1.118 \). The score there is \( -0.5/0.8 = -0.625 \). CFG with \( \varepsilon_\varnothing = 0.1 \), \( \varepsilon_c = 0.3 \), \( w = 5 \) gives 1.1. A 768² image with \( f = 8 \) and patch 2 is 2,304 DiT tokens.

> [!TRY] The numeric drill
> ```python
> import numpy as np
> # Rapid-fire numeric drill: predict each answer, then run to check. Every line is a formula from this track.
> abar, x0, eps = 0.36, 1.0, 0.5
> xt = np.sqrt(abar) * x0 + np.sqrt(1 - abar) * eps
> print(f"1  DDPM noising  x_t = sqrt(abar) x0 + sqrt(1-abar) eps            -> {xt:.3f}")
> eps_hat = 0.5
> x0_hat = (xt - np.sqrt(1 - abar) * eps_hat) / np.sqrt(abar)
> print(f"2  clean estimate from eps_hat                                       -> {x0_hat:.3f}")
> ab_next = 0.81
> print(f"3  DDIM jump to abar = 0.81                                          -> {np.sqrt(ab_next) * x0_hat + np.sqrt(1 - ab_next) * eps_hat:.3f}")
> print(f"4  score from eps_hat: -eps_hat / sqrt(1 - abar)                     -> {-eps_hat / np.sqrt(1 - abar):.3f}")
> v = np.sqrt(abar) * eps - np.sqrt(1 - abar) * x0
> print(f"5  v-target  sqrt(abar) eps - sqrt(1-abar) x0                       -> {v:.3f}  (check x0 = sqrt(abar) x_t - sqrt(1-abar) v: {np.sqrt(abar)*xt - np.sqrt(1-abar)*v:.3f})")
> e_u, e_c, w = 0.1, 0.3, 5.0
> print(f"6  CFG  eps_u + w (eps_c - eps_u), w = 5                             -> {e_u + w * (e_c - e_u):.3f}")
> z, x1, t = 1.0, -1.0, 0.25
> print(f"7  rectified flow: x_t = (1-t) x0 + t x1 and target x1 - x0          -> x_t = {(1-t)*z + t*x1:.3f}, target = {x1 - z:.3f}")
> print(f"8  consistency fn, data N(0,1): f(4, sqrt 3) = 4 / sqrt(1 + 3)       -> {4 / np.sqrt(4):.3f}")
> m1, s1, m2, s2 = 1.0, 1.0, 0.0, 2.0
> print(f"9  1-D FID between N(1, 1) and N(0, 4)                               -> {(m1 - m2)**2 + (s1 - s2)**2:.3f}")
> p = np.array([[0.9, 0.1], [0.1, 0.9]]); py = p.mean(0)
> print(f"10 Inception Score of two opposite confident images                  -> {np.exp((p * np.log(p / py)).sum(1).mean()):.3f}")
> print(f"11 DiT tokens: 768x768, f = 8, patch 2                               -> {(768 // 8 // 2) ** 2}")
> print(f"12 video tokens: 81 frames 480x832, 4x time, 8x8 space, 1x2x2 patch -> {(1 + 80 // 4) * (480 // 16) * (832 // 16)}")
> print(f"13 bits/dim of NLL 3000 nats for a 32x32x3 image                     -> {3000 / (32 * 32 * 3 * np.log(2)):.3f}")
> ```
> Cover the output, write your 13 answers, then run. Expected: 1.000, 1.000, 1.118, −0.625, −0.500, 1.100, (0.500, −2.000), 2.000, 2.000, 1.445, 2304, 32760, 1.409.

> [!KEY] The one sentence that ties the track together
> Diffusion, score models, flow matching and consistency models all learn something about one family of Gaussian probability paths from noise to data; they differ in the path (schedule), the prediction target, the loss weighting, and how many steps the sampler takes. GANs and autoregressive models remain, as distillation losses, tokenizers and codec language models.

> [!PITFALL] Interview traps
> - "Diffusion models predict the clean image": DDPM predicts noise; modern models often predict \( v \) or velocity; all are interchangeable given \( x_t \).
> - "Flow matching is straight, so it is one-step": only the conditional paths are straight.
> - "CFG samples \( p(x)p(c\mid x)^w \)": it does not; guided scores are not scores of any diffused distribution.
> - "FID 1.9 beats FID 2.0": not without identical protocol and sample count.
> - "The ODE and SDE give the same samples": same marginals, different samples.

> [!DEEP] Conversion table for Gaussian paths
> Write \( x_t = \alpha_t x_0 + \sigma_t\varepsilon \) with \( x_0 \) data and \( \varepsilon \sim \mathcal{N}(0, I) \) (DDPM: \( \alpha = \sqrt{\bar\alpha} \), \( \sigma = \sqrt{1-\bar\alpha} \); rectified flow with SD3's convention: \( \alpha = 1 - t \), \( \sigma = t \)). Given the network's prediction of any one quantity at \( (x_t, t) \), every other follows:
>
> - **Clean data from noise:** \( \hat x_0 = (x_t - \sigma_t\hat\varepsilon)/\alpha_t \).
> - **Score:** \( \nabla\log p_t(x_t) = -\hat\varepsilon/\sigma_t = (\alpha_t\hat x_0 - x_t)/\sigma_t^2 \) (Tweedie).
> - **v-prediction** (VP, \( \alpha^2 + \sigma^2 = 1 \)): \( v = \alpha_t\varepsilon - \sigma_t x_0 \), so \( \hat x_0 = \alpha_t x_t - \sigma_t\hat v \) and \( \hat\varepsilon = \sigma_t x_t + \alpha_t\hat v \).
> - **Flow velocity:** \( u = \dot\alpha_t x_0 + \dot\sigma_t\varepsilon \); for rectified flow (\( t = 1 \) noise) \( u = \varepsilon - x_0 \), so \( \hat x_0 = x_t - t\hat u \) and \( \hat\varepsilon = x_t + (1-t)\hat u \).
> - **Probability-flow ODE:** \( dx/dt = \hat u(x_t, t) = \dot\alpha_t\hat x_0 + \dot\sigma_t\hat\varepsilon \): DDIM is the special case that holds \( \hat x_0, \hat\varepsilon \) fixed over a step in the right coordinates.
> - **Losses as weightings:** with \( \lambda = \log(\alpha^2/\sigma^2) \), every objective above equals \( \mathbb{E}_{t}\,w(\lambda_t)\,\|\varepsilon - \hat\varepsilon\|^2 \) for some weight \( w \) (Kingma and Gao, 2023). Choosing \( \varepsilon \), \( x_0 \), \( v \) or \( u \) as the target is choosing \( w \) and the network's output scaling.
>
> **Five papers to have read** (in order): Ho et al. 2020 (DDPM); Song et al. 2021 (score SDEs); Karras et al. 2022 (EDM, the design space); Lipman et al. 2023 / Liu et al. 2023 (flow matching, rectified flow); Song et al. 2023 (consistency models). Then Rombach et al. 2022 and Peebles and Xie 2023 for systems, Ho and Salimans for guidance, and Stein et al. 2023 for evaluation.

> [!REMEMBER]
> - Recite the core formulas: closed-form noising, \( \|\varepsilon - \hat\varepsilon\|^2 \), DDIM update, CFG, rectified-flow target, consistency boundary condition, FID.
> - Every diffusion-style model is a choice of path, target, weighting and sampler on Gaussian probability paths; convert freely between \( \varepsilon \), \( x_0 \), \( v \), score and velocity.
> - Be precise about what metrics and sampling tricks do and do not guarantee.

### Check yourself
- State the DDIM (η = 0) update in two equations. :: \( \hat x_0 = (x_t - \sqrt{1-\bar\alpha_t}\hat\varepsilon)/\sqrt{\bar\alpha_t} \); \( x_s = \sqrt{\bar\alpha_s}\hat x_0 + \sqrt{1-\bar\alpha_s}\hat\varepsilon \).
- Convert a v-prediction to \( \hat x_0 \) in a VP model. :: \( \hat x_0 = \alpha_t x_t - \sigma_t\hat v \) with \( \alpha_t = \sqrt{\bar\alpha_t} \), \( \sigma_t = \sqrt{1-\bar\alpha_t} \).
- Why does the probability-flow ODE have the same marginals as the reverse SDE? :: Fokker-Planck can be rewritten as a continuity equation whose velocity is \( f - \tfrac12 g^2\nabla\log p_t \).
- Name one metric for each: realism, coverage, prompt adherence, memorization. :: Precision; recall; CLIP score or GenEval; nearest-neighbour distance to training data.
- What do distilled one-step generators usually give up? :: Some diversity (mode-seeking objectives) and flexibility (fixed guidance, weaker negative prompts).

### Flashcards
- Diffusion in one line :: Learn to denoise at every noise level; sample by integrating from noise to data.
- Score from noise prediction :: \( \nabla\log p_t = -\hat\varepsilon/\sigma_t \).
- PF-ODE velocity :: \( f - \tfrac12 g^2\nabla\log p_t \).
- CFG :: \( \varepsilon_\varnothing + w(\varepsilon_c - \varepsilon_\varnothing) \).
- Rectified-flow pair :: \( x_t = (1-t)x_0 + t x_1 \), target \( x_1 - x_0 \).
- Consistency boundary condition :: \( f(x, \sigma_{\min}) = x \) via \( c_{\text{skip}}, c_{\text{out}} \).
- FID in 1-D :: \( (\mu_1 - \mu_2)^2 + (\sigma_1 - \sigma_2)^2 \).
- 2026 default image/video stack :: VAE tokenizer + DiT/MM-DiT + rectified flow + CFG, distilled to a few steps.
