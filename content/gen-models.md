# Generative models: the map
<!-- mins: 14 | tags: generative models, taxonomy, maximum likelihood, KL divergence, overview -->

> [!TLDR]
> A generative model learns a probability distribution from examples so it can **sample** new data (and sometimes **score** how likely a sample is). Every family in this track (autoregressive, VAE, GAN, flow, energy/score, diffusion, flow matching, consistency) is a different answer to one question: *how do you represent and train a distribution over millions of dimensions?* Learn the trade-offs once and every new paper slots into place.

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

## The problem

Latent variable models say data is generated in two steps: pick hidden factors \( z \sim p(z) \) (pose, lighting, identity), then render \( x \sim p_\theta(x \mid z) \). The likelihood of one image is

$$
p_\theta(x) = \int p_\theta(x \mid z)\, p(z)\, dz
$$

where \( p(z) = \mathcal{N}(0, I) \) is the prior and \( p_\theta(x \mid z) \) is the decoder network. This integral over all \( z \) has no closed form when the decoder is a neural net, and Monte Carlo with \( z \sim p(z) \) almost never hits a \( z \) that explains a specific \( x \).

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

**Posterior collapse.** With a powerful decoder (an autoregressive PixelCNN or LSTM), the model can reach a good likelihood while ignoring \( z \). Then \( q(z \mid x) = p(z) \), the KL is zero, and the latent carries no information. Bowman et al. ("Generating Sentences from a Continuous Space", 2016) hit this with LSTM text VAEs and introduced **KL annealing** (warm the KL weight from 0 to 1) and word dropout. **Free bits** (Kingma et al. 2016) only penalize KL above a floor of \( \lambda \) nats per latent group.

**β-VAE.** Higgins et al. (2017) weighted the KL by \( \beta > 1 \): \( \mathcal{L}_\beta = \mathbb{E}_q[\log p(x\mid z)] - \beta\,\mathrm{KL} \). Pressure toward the factorized prior encourages **disentangled** latents (one dimension per factor such as azimuth or scale) at the price of blurrier reconstructions. Locatello et al. (2019) proved unsupervised disentanglement is impossible without inductive biases, so treat it as a tendency, not a guarantee.

Latent diffusion uses the **opposite** setting: Stable Diffusion's autoencoder uses a tiny KL weight (about \( 10^{-6} \)) so the latent keeps almost everything needed for a sharp reconstruction, and the diffusion model, not the prior, handles generation.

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

**Mode collapse.** If the discriminator is held fixed, the generator's best response is to put all its mass on the single point \( D \) currently rates most real. Alternating updates can then chase each other around modes instead of covering them. Symptoms: many \( z \) map to near-identical outputs.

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

## The problem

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
