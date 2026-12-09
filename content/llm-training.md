# Map: how a frontier LLM is actually built
<!-- mins: 12 | tags: overview, pipeline, compute budget, roadmap -->

> [!TLDR]
> A frontier model is not "a transformer trained on the internet". It is a pipeline: data engineering, a tokenizer, a months-long pretraining run with a curriculum, context extension, then a post-training stack of SFT, preference optimisation and RL. Pretraining eats most of the compute; data and post-training decide most of the differences between labs.

> [!DEF] Pretraining
> The first and by far most expensive training stage of a language model: the network learns to predict the next token on trillions of tokens of mostly unlabelled text (web, code, books), which gives it broad knowledge and language skill but not assistant behaviour.
> *Example:* Llama 3 405B was pretrained on about 15.6 trillion tokens.

> [!DEF] Base model
> The model as it exists right after pretraining (and mid-training): a raw text continuer that completes whatever document you start, rather than following instructions or holding a conversation.

> [!DEF] Post-training
> All training done after pretraining to turn a base model into a useful, safe assistant: supervised fine-tuning on example conversations, preference optimisation, and reinforcement learning. It uses far less compute than pretraining but shapes most of the behaviour users see.

> [!DEF] Supervised fine-tuning (SFT)
> Continued training of a pretrained model with the same next-token loss, but on a curated set of (prompt, ideal response) examples, so the model learns to imitate that response style and format.
> *Example:* training on 1 million chat transcripts in which a helpful assistant answers user questions.

## The problem

You already know how a GPT works and how to train a small one. What you do not see in a nanoGPT notebook is everything around the training loop: where 15 trillion clean tokens come from, why the learning rate schedule ends with special data, why runs crash on day 40, and how a base model becomes a reasoning assistant.

Each of those stages has its own maths, failure modes and folklore. Experts are people who can place any claim ("we annealed on Dolmino", "aux-loss-free balancing", "RLVR with DAPO") into this pipeline instantly.

## The intuition

```diagram
{"type":"mindmap","center":"Training a frontier LLM","branches":[
 {"label":"Data","items":["Crawl + extract","Filter + dedup","Mixture + curriculum","Decontaminate"]},
 {"label":"Model","items":["Tokenizer","Architecture","Init + μP","MoE"]},
 {"label":"Optimisation","items":["AdamW / Muon","LR schedule","Stability tricks"],"hl":true},
 {"label":"Scale","items":["Scaling laws","Parallelism","Long context"]},
 {"label":"Post-training","items":["SFT","Preferences + RM","RL (RLVR)","Distill + merge"]},
 {"label":"Operations","items":["Evals","Checkpoints","Failures","Dashboards"]}]}
```

> [!ANALOGY]
> Building a frontier model is like building a skyscraper. Pretraining is pouring the foundation and frame: most of the concrete and money. Post-training is the interior: far cheaper, but it is what tenants actually experience. A bad foundation (data) cannot be fixed by interior design.

## How it works: the pipeline end to end

```diagram
{"type":"flow","title":"The frontier training pipeline (snake order)","gap":[175,92],"nodes":[
 {"id":"raw","label":"Web, code, books","sub":"Common Crawl, GitHub","kind":"external","col":0,"row":0},
 {"id":"dp","label":"Data pipeline","sub":"extract, filter, dedup","col":1,"row":0},
 {"id":"tok","label":"Tokenizer","sub":"BPE, ~128K-260K vocab","col":2,"row":0},
 {"id":"pt","label":"Pretraining","sub":"10-36T tokens, WSD/cosine","col":2,"row":1,"hl":true},
 {"id":"mt","label":"Mid-training","sub":"anneal on top data","col":1,"row":1},
 {"id":"lc","label":"Long context","sub":"4-8K → 128K-1M","col":0,"row":1},
 {"id":"base","label":"Base model","kind":"store","col":0,"row":2},
 {"id":"sft","label":"SFT","sub":"chat + reasoning traces","col":1,"row":2},
 {"id":"rl","label":"Preference + RL","sub":"DPO, RLVR, GRPO","col":2,"row":2},
 {"id":"safe","label":"Safety + evals","sub":"red-team, decontam","col":2,"row":3},
 {"id":"dm","label":"Distill / merge","sub":"small models, souping","col":1,"row":3},
 {"id":"rel","label":"Release","kind":"actor","col":0,"row":3}],
 "edges":[{"from":"raw","to":"dp"},{"from":"dp","to":"tok"},{"from":"tok","to":"pt"},{"from":"pt","to":"mt"},{"from":"mt","to":"lc"},{"from":"lc","to":"base"},{"from":"base","to":"sft"},{"from":"sft","to":"rl"},{"from":"rl","to":"safe"},{"from":"safe","to":"dm"},{"from":"dm","to":"rel"},{"from":"rl","to":"sft","label":"rejection sampling","style":"dashed","bend":30}],
 "caption":"Pretraining dominates compute; every later stage is cheaper but shapes behaviour. The dashed loop is how Llama 3 and DeepSeek-R1 bootstrap better SFT data from their own RL models."}
```

The stages, with the lesson that covers each:

1. **Compute and memory budget**: how many FLOPs and GPUs the plan needs (next lesson).
2. **Tokenizer**: trained once, frozen forever; it decides how many tokens your data becomes.
3. **Data pipeline**: Common Crawl → extraction → language ID → quality filters → dedup → PII → decontamination.
4. **Mixture and curriculum**: what fraction is web, code, math, multilingual, and how that changes over training.
5. **Architecture, init, optimiser, schedule**: the converged "Llama-style" recipe plus stability tricks.
6. **Scaling laws**: how big a model and how many tokens for your budget, chosen with small runs.
7. **Pretraining run**: weeks to months on thousands of GPUs, with failures and restarts.
8. **Mid-training and context extension**: annealing on high-quality data, then long-context data.
9. **Post-training**: SFT, preference data and reward models, RL with verifiable rewards, reasoning, distillation, merging.

## Where the compute goes

DeepSeek-V3's technical report (DeepSeek-AI, December 2024) itemises GPU hours, which makes it the cleanest public example. The R1 reasoning RL was reported later in the Nature version of the R1 paper (September 2025).

```diagram
{"type":"bars","title":"DeepSeek-V3 / R1 training compute (thousand H800 GPU-hours)","unit":"K","items":[
 {"label":"V3 pretraining","value":2664,"hl":true},
 {"label":"V3 long context","value":119},
 {"label":"V3 post-training","value":5},
 {"label":"R1 RL (on top)","value":147}]}
```

Pretraining is about 95.6% of V3's 2,788K GPU-hours. Even R1's reasoning RL (147K hours, about $294K at $2/hour) is ~5% of the base model's cost. That ratio is moving: labs say RL compute is growing fast, but in public reports pretraining still dominates.

## Worked example: how long does a run take?

> [!DEF] Model FLOPs utilisation (MFU)
> A measure of training efficiency: the floating-point operations per second your model's maths actually needs, divided by the GPUs' advertised peak. It ignores extra recomputation, so it shows how much of the hardware you really turn into training progress.
> *Example:* needing 400 TFLOP/s of useful maths on a GPU rated at 989 TFLOP/s is about 40% MFU.

The master equation of planning:

$$
\text{days} = \frac{6ND}{n_{\text{gpu}} \cdot F_{\text{peak}} \cdot \text{MFU} \cdot 86400}
$$

Here \( N \) is the parameter count (active parameters for MoE), \( D \) the number of training tokens, \( 6ND \) the training FLOPs (derived next lesson), \( n_{\text{gpu}} \) the GPU count, \( F_{\text{peak}} \) the peak FLOP/s per GPU, and MFU (model FLOPs utilisation) the fraction of peak you actually achieve.

Llama 3 405B (Meta, "The Llama 3 Herd of Models", July 2024): \( 6 \times 405\times10^9 \times 15.6\times10^{12} \approx 3.8\times10^{25} \) FLOPs, which matches the reported figure.

On 16,384 H100s (989 TFLOP/s dense BF16) at 40% MFU that is about 68 days. Meta's model card reports 30.84M H100-hours for the 405B, which implies about 35% MFU averaged over everything, including restarts.

> [!KEY]
> Memorise the loop: **budget → scaling law picks N and D → 6ND gives FLOPs → hardware and MFU give days**. Every serious planning conversation is this calculation plus risk margin.

## In code

> [!TRY] Back out the real efficiency of famous runs
> Reported GPU-hours plus 6ND tells you the MFU a lab achieved. Change the numbers to plan your own run.
> ```python
> def implied_mfu(n_active, tokens, gpu_hours, peak_flops):
>     flops = 6 * n_active * tokens                 # training FLOPs, attention ignored
>     return flops / (gpu_hours * 3600 * peak_flops)
>
> def days_needed(n_active, tokens, n_gpus, peak_flops, mfu):
>     return 6 * n_active * tokens / (n_gpus * peak_flops * mfu) / 86400
>
> A100, H100 = 312e12, 989e12                       # dense BF16 peak FLOP/s (H800 = H100 for BF16)
> runs = {                                          # name: (active params, tokens, GPU-hours, peak)
>     "Llama 2 7B":    (6.74e9, 2.0e12, 184_320, A100),
>     "Llama 3.1 405B": (405e9, 15.6e12, 30.84e6, H100),
>     "DeepSeek-V3":   (37e9, 14.8e12, 2.664e6, H100),   # MoE: 37B active of 671B; trained in FP8
> }
> for name, (n, d, h, peak) in runs.items():
>     print(f"{name:15s} {6*n*d:.2e} FLOPs  implied BF16 MFU {implied_mfu(n, d, h, peak):.0%}")
> print(f"405B on 16,384 H100 at 40% MFU: {days_needed(405e9, 15.6e12, 16384, H100, 0.40):.0f} days")
> print(f"1B on 1T tokens, 8 H100 at 40%: {days_needed(1e9, 1e12, 8, H100, 0.40):.1f} days")
> ```
> Expect about 39%, 35% and 35%. DeepSeek-V3 ran its matmuls in FP8, whose peak is twice BF16, so against FP8 peak its utilisation is lower; MoE all-to-all communication is expensive.

> [!PITFALL]
> "Training" in news headlines usually means only the final pretraining run. Real projects spend a large extra share on ablations, failed runs and debugging. Hugging Face's Smol Training Playbook (October 2025) lists 276,480 H100-hours for SmolLM3's main run but about 161,000 more for ablations and debugging, so the main run was only about 63% of the total.

> [!DEEP] What actually differs between labs in 2026
> **Architecture has largely converged.** Almost every open frontier model is a decoder-only transformer with pre-norm RMSNorm, SwiGLU, RoPE, grouped-query or latent attention, no biases, often QK-norm, and at the top end a fine-grained Mixture-of-Experts. Differences are now in attention efficiency (sliding windows, sparse and compressed attention for 1M contexts, e.g. DeepSeek-V4's hybrid compressed attention, April 2026) and optimisers (Muon variants in Kimi K2, GLM-4.5/5 and DeepSeek-V4).
>
> **Data is the main moat.** Filtering classifiers, synthetic rephrasing, code and math sources, and the mixture schedule are rarely fully disclosed. Fully open projects (AI2's OLMo 2, Hugging Face's SmolLM3 and FineWeb) are the best place to see real data recipes.
>
> **Post-training is the second moat.** RL environments, verifiers and reward models, plus the rejection-sampling loops that generate SFT data, are where reasoning and agentic skill come from.
>
> **Infrastructure is the third.** Achieving 35-45% MFU on tens of thousands of GPUs while surviving hardware failures every few hours is an engineering discipline of its own.
>
> Primary sources worth reading in full: Stanford CS336 "Language Modeling from Scratch" (Liang and Hashimoto, 2025 onward), Karpathy's nanoGPT/llm.c and his "Deep Dive into LLMs" video (2025), the Llama 3 report (2024), DeepSeek-V3 and R1 reports (2024-25), OLMo 2 (2024-25), Qwen3 (May 2025), Kimi K2 (July 2025), and the Smol Training Playbook (2025).

> [!REMEMBER]
> - Pipeline: data → tokenizer → pretrain (with curriculum) → mid-train/anneal → long context → SFT → preference/RL → safety → distill/merge.
> - Days = 6ND / (GPUs × peak × MFU × 86400); good large runs reach roughly 35-45% MFU.
> - Pretraining dominates compute; data and post-training dominate differentiation.

### Check yourself
- Name the stages between raw web data and a released assistant, in order. :: Data pipeline, tokenizer, pretraining, mid-training/annealing, long-context extension, SFT, preference/RL, safety/evals, distillation/merging, release.
- Roughly what share of DeepSeek-V3's reported GPU-hours went to pretraining? :: About 95% (2,664K of 2,788K H800-hours); post-training was only 5K hours.
- How do you estimate the days a run will take? :: 6ND FLOPs divided by (number of GPUs × peak FLOP/s × MFU × 86,400 seconds).
- Why is the headline cost of a run an underestimate of a project's cost? :: It excludes ablations, failed runs, debugging and data work, which can be a large share (about 37% of SmolLM3's total GPU-hours).

### Flashcards
- MFU :: Model FLOPs Utilisation: useful model FLOPs per second divided by hardware peak; 35-45% is good at scale.
- Training FLOPs rule of thumb :: \( C \approx 6ND \) with N (active) parameters and D tokens.
- Llama 3 405B compute :: About \( 3.8\times10^{25} \) FLOPs: 405B params × 15.6T tokens × 6.
- DeepSeek-V3 cost headline :: 2.788M H800-hours (~$5.6M at $2/h) for 671B total / 37B active params on 14.8T tokens.
- DeepSeek-R1 RL cost (Nature, 2025) :: About 147K H800-hours (~$294K) on top of the V3 base.
- Where labs differ most in 2026 :: Data curation and mixtures, post-training RL environments, and infrastructure; architectures have mostly converged.

# Compute and memory math: 6ND, 16 bytes per parameter, activations
<!-- mins: 16 | tags: FLOPs, memory, Adam, activations, ZeRO, MFU -->

> [!TLDR]
> Training costs about \( 6 \) FLOPs per parameter per token, so a run costs \( C \approx 6ND \). Memory has two parts: model state (about 16 bytes per parameter with mixed-precision Adam, so 112 GB for a 7B model before activations) and activations (which grow with batch × sequence length and are tamed with FlashAttention, recomputation and sharding).

> [!DEF] Floating-point operation (FLOP)
> One arithmetic operation, usually an add or a multiply, on floating-point numbers; FLOPs count total work, while FLOP/s (FLOPs per second) measures hardware speed.
> *Example:* a dot product of two length-1,000 vectors is 1,000 multiplies plus about 1,000 adds, so roughly 2,000 FLOPs.

> [!DEF] Mixed-precision training
> Training in which the heavy matrix multiplications run in a 16-bit (or 8-bit) number format for speed and memory, while a 32-bit master copy of the weights and the optimiser statistics is kept so that small updates are not rounded away.

> [!DEF] Optimiser state
> The extra per-parameter numbers an optimiser stores between steps, beyond the weights and gradients. Adam keeps two: a running average of gradients (momentum, m) and a running average of squared gradients (variance, v).

> [!DEF] Activations
> The intermediate tensors produced during the forward pass (outputs of each matmul, norm, nonlinearity and attention) that must be kept until the backward pass uses them to compute gradients. Their size grows with batch size and sequence length, not with parameter count.

## The problem

Before you write a line of training code you must answer: will it fit, and how long will it take? Getting this wrong by 2× means a run that OOMs on day one or a budget that runs out at 60%.

Every number in this lesson is derivable from first principles in a few lines. Experts do this arithmetic in their heads during meetings.

## The intuition

A dense layer with weight \( W \in \mathbb{R}^{k \times n} \) touches every weight once per token on the way forward (one multiply and one add each: 2 FLOPs per weight) and twice on the way back (gradient for the input and gradient for the weight: 4 FLOPs per weight). Six FLOPs per weight per token.

Memory is a shopping list. For every parameter you keep the weight itself, its gradient, and the optimiser's notes about it. Adam keeps two notes (momentum and variance) in FP32, plus an FP32 master copy of the weight. That list, not the weights, is what fills the GPU.

## How it works: FLOPs

A matrix product of shapes \( (m \times k)(k \times n) \) costs \( 2mkn \) FLOPs. For one token (\( m = 1 \)) going through a weight with \( kn \) parameters, the forward pass costs \( 2kn \): two FLOPs per parameter.

The backward pass computes \( \partial L/\partial x = \delta W^\top \) (another \( 2kn \)) and \( \partial L/\partial W = x^\top \delta \) (another \( 2kn \)). So:

$$
C_{\text{train}} \approx \underbrace{2ND}_{\text{forward}} + \underbrace{4ND}_{\text{backward}} = 6ND
$$

\( N \) is the number of parameters that each token actually multiplies (for MoE, the active ones), \( D \) is the number of training tokens.

Attention adds work that is not tied to parameters: \( QK^\top \) and \( AV \) cost about \( 2Td \) FLOPs each per token per layer in the forward pass, for context length \( T \) and model width \( d \). Training (×3) over \( L \) layers gives:

$$
C_{\text{per token}} \approx 6N + 12\,L\,T\,d
$$

For a 7B model (\( L = 32, d = 4096 \)) at \( T = 4096 \): \( 12 \cdot 32 \cdot 4096 \cdot 4096 \approx 6.4\times10^9 \) versus \( 6N \approx 4.0\times10^{10} \). Attention adds ~16% at 4K context but dominates at 128K (see the long-context lesson).

## How it works: memory for model state

Mixed-precision training with Adam (the accounting from Rajbhandari et al., "ZeRO", 2020):

```diagram
{"type":"matrix","title":"Model-state memory, mixed-precision AdamW","rows":["BF16 weights","BF16 grads","FP32 master weights","Adam m (FP32)","Adam v (FP32)","Total"],"cols":["bytes/param","7B model (GB)"],
 "values":[[2,14],[2,14],[4,28],[4,28],[4,28],[16,112]],"hl":[[5,0],[5,1]],
 "caption":"The optimiser's FP32 copies (12 bytes) dwarf the BF16 weights (2 bytes). A 7B model needs ~112 GB before a single activation."}
```

Variants exist (FP32 gradients make it 18 bytes; some frameworks keep FP32 weights and cast on the fly) but 16 bytes per parameter is the number to remember. An 80 GB H100 cannot train even a 7B model without sharding.

> [!DEF] Zero Redundancy Optimizer (ZeRO)
> A memory-saving form of data parallelism, where every GPU trains on different data with the same model. Instead of every GPU holding a full copy of optimiser state, gradients and weights, each GPU stores only a 1/G slice and fetches the rest from peers when needed. PyTorch's Fully Sharded Data Parallel (FSDP) implements the same idea.

**Sharding (ZeRO / FSDP).** With \( G \) data-parallel GPUs, ZeRO stage 1 shards optimiser states, stage 2 also gradients, stage 3 (= PyTorch FSDP full sharding) also the weights. At stage 3, per-GPU model state is \( 16N/G \).

```diagram
{"type":"bars","title":"7B model state per GPU, 8 GPUs","unit":"GB","items":[
 {"label":"No sharding","value":112},
 {"label":"ZeRO-1 (optimiser)","value":38.5},
 {"label":"ZeRO-2 (+ grads)","value":26.3},
 {"label":"ZeRO-3 / FSDP","value":14,"hl":true}]}
```

## How it works: activation memory

Backprop needs the intermediate tensors of the forward pass. Korthikanti et al. ("Reducing Activation Recomputation in Large Transformer Models", NVIDIA, 2022) count, for a GPT-3-style layer in 16-bit with dropout:

$$
M_{\text{act}} \approx s\,b\,h\left(34 + \frac{5\,a\,s}{h}\right)\ \text{bytes per layer}
$$

\( s \) is sequence length, \( b \) micro-batch size, \( h \) hidden size, \( a \) attention heads. The \( 34sbh \) term is the linear-in-length part (inputs to matmuls, norms, GELU, dropout masks). The \( 5as^2b \) term is the attention score and softmax matrices, quadratic in \( s \).

> [!DEF] Activation recomputation (gradient checkpointing)
> A memory-for-compute trade: during the forward pass you keep only a few saved tensors (for example each layer's input) and throw the rest away, then recompute the missing activations during the backward pass when they are needed.

Three standard cures:

- **FlashAttention** never materialises the \( s \times s \) matrix, deleting the quadratic term.
- **Activation recomputation (checkpointing)** stores only each layer's input (\( 2sbh \) bytes) and recomputes the rest in the backward pass, costing roughly one extra forward pass (about 33% more compute). Selective recomputation recomputes only cheap, memory-heavy ops.
- **Tensor / sequence / context parallelism** splits activations across GPUs.

> [!KEY]
> Model state scales with **parameters** (16 bytes each, sharded by ZeRO/FSDP). Activations scale with **tokens in flight** (micro-batch × sequence × width × layers). They are attacked with different tools.

## Worked example: a 7B model, 4,096-token sequences

Take Llama-2-7B shapes: \( L = 32 \), \( h = 4096 \), \( a = 32 \), \( s = 4096 \), \( b = 1 \).

| Item | Per layer | 32 layers |
|---|---|---|
| Linear part \( 34sbh \) | 0.57 GB | 18.3 GB |
| Attention scores \( 5as^2b \) | 2.68 GB | 85.9 GB |
| Total, naive | 3.25 GB | ~104 GB |
| With FlashAttention | 0.57 GB | ~18 GB |
| Full recompute (inputs only) | 0.03 GB | ~1.1 GB |

So with FSDP over 8 GPUs (14 GB state each) plus FlashAttention, one 4K sequence per GPU needs ~32 GB: it fits on an 80 GB card with room for a micro-batch of 2-3 or less recomputation.

Time: Llama 2 7B saw 2T tokens, \( 6 \times 6.74\times10^9 \times 2\times10^{12} \approx 8.1\times10^{22} \) FLOPs. Meta reported 184,320 A100-hours. At 312 TFLOP/s peak that is ~39% MFU.

> [!PITFALL]
> Forgetting the **logits**. The output tensor is batch × sequence × vocabulary. For Llama 3 (vocab 128,256) at 8,192 tokens, FP32 logits are \( 8192 \times 128256 \times 4 \approx 4.2 \) GB per sequence, plus the same again for their gradient. Production code computes the cross-entropy in chunks (or fused kernels) so the full logit tensor never exists.

## In code

> [!TRY] A planner for any Llama-style config
> Counts parameters exactly, then prints FLOPs and memory. Try Llama 3 8B: `vocab=128256, d=4096, L=32, ffn=14336, n_kv=8`.
> ```python
> def count_params(vocab, d, L, ffn, n_heads, n_kv, tied=False):
>     d_head = d // n_heads
>     attn = d * d + 2 * d * (n_kv * d_head) + d * d   # Wq, Wk, Wv (GQA-sized), Wo
>     mlp = 3 * d * ffn                                 # SwiGLU: gate, up, down
>     norms = 2 * d                                     # two RMSNorm gains per block
>     emb = vocab * d
>     return emb + L * (attn + mlp + norms) + d + (0 if tied else emb)
>
> cfg = dict(vocab=32000, d=4096, L=32, ffn=11008, n_heads=32, n_kv=32)   # Llama-2-7B
> N = count_params(**cfg)
> T, D = 4096, 2e12
> attn_flops = 12 * cfg["L"] * T * cfg["d"]            # per token, training
> print(f"params {N/1e9:.3f}B")                         # 6.738B, matches Meta's 6.74B
> print(f"6N per token {6*N:.2e}, attention extra {attn_flops:.2e} ({attn_flops/(6*N):.0%})")
> print(f"total training FLOPs on {D:.0e} tokens: {6*N*D:.2e}")
>
> state = {"bf16 weights": 2, "bf16 grads": 2, "fp32 master": 4, "adam m": 4, "adam v": 4}
> for k, v in state.items():
>     print(f"{k:13s} {v*N/1e9:6.1f} GB")
> print(f"{'total':13s} {16*N/1e9:6.1f} GB; FSDP over 8 GPUs: {16*N/8/1e9:.1f} GB each")
>
> s, b, h, a, L = T, 1, cfg["d"], cfg["n_heads"], cfg["L"]
> naive = L * s * b * h * (34 + 5 * a * s / h)          # Korthikanti et al. 2022, bytes
> flash = L * s * b * h * 34
> recompute = L * 2 * s * b * h
> print(f"activations: naive {naive/1e9:.0f} GB, flash {flash/1e9:.1f} GB, full recompute {recompute/1e9:.2f} GB")
> print(f"fp32 logits for one sequence: {s*cfg['vocab']*4/1e9:.2f} GB")
> ```

> [!DEEP] What the simple formulas leave out
> **MFU vs HFU.** Model FLOPs Utilisation counts only the 6ND useful FLOPs. Hardware FLOPs Utilisation also counts recomputation, so a run with full checkpointing does roughly \( 8ND \) hardware FLOPs. Always ask which one a paper reports; PaLM (2022) introduced MFU precisely to make runs comparable.
>
> **Causal attention.** Kernels skip the masked upper triangle, so real attention FLOPs are about half of \( 12LTd \). Papers differ on whether they count the full or half value, which shifts reported MFU by a few points at long context.
>
> **Communication and memory bandwidth.** MFU is lost to all-reduce/all-gather time not hidden behind compute, pipeline bubbles, and memory-bound ops (norms, activations, softmax) that do almost no FLOPs but move a lot of bytes. Kernel fusion (e.g. fused RMSNorm, fused SwiGLU, fused cross-entropy) recovers much of it.
>
> **Lower precision changes the 16.** DeepSeek-V3 (2024) ran most matmuls in FP8 and stored Adam moments in BF16, and Muon keeps one momentum buffer instead of two, cutting optimiser state. Memory accounting must follow the actual dtypes.
>
> **Fragmentation and buffers.** Allocator fragmentation, communication buckets, and temporary all-gathered weights under FSDP typically eat 10-20% of HBM. Plan to use about 80% of nominal memory.
>
> **MoE.** FLOPs follow the active parameters (37B for DeepSeek-V3), but memory follows the total (671B): every expert's weights and optimiser state must live somewhere, which is why MoE training needs expert parallelism across many GPUs.

> [!REMEMBER]
> - \( C \approx 6ND \): 2 FLOPs/param/token forward, 4 backward; add \( 12LTd \) per token for attention.
> - Mixed-precision Adam ≈ 16 bytes/param of model state; ZeRO-3/FSDP divides it by the number of GPUs.
> - Activations scale with tokens in flight; FlashAttention removes the \( s^2 \) term, recomputation trades ~33% compute for most of the rest.

### Check yourself
- Why is the backward pass about twice the forward pass in FLOPs? :: It computes two products per weight matrix: the gradient with respect to the input and the gradient with respect to the weights, each costing as much as the forward matmul.
- How much model-state memory does mixed-precision Adam need for a 13B model? :: About 16 × 13e9 = 208 GB before activations.
- Which activation term does FlashAttention remove, and why? :: The \( 5as^2b \) attention-score term, because it computes softmax(QK^T)V in tiles without materialising the s × s matrix.
- When is \( 6ND \) a poor estimate of per-token compute? :: At long context, where the attention term \( 12LTd \) becomes comparable to or larger than \( 6N \), and for MoE if you mistakenly use total instead of active parameters.

### Flashcards
- FLOPs of an \( (m\times k)(k\times n) \) matmul :: \( 2mkn \) (one multiply and one add per term).
- Bytes per parameter, mixed-precision Adam :: 16: BF16 weight 2 + BF16 grad 2 + FP32 master 4 + Adam m 4 + Adam v 4.
- ZeRO stages :: 1 shards optimiser states, 2 adds gradients, 3 (FSDP) adds weights; stage 3 gives 16N/G bytes per GPU.
- Activation memory per layer (Korthikanti 2022) :: \( sbh(34 + 5as/h) \) bytes in 16-bit for a GPT-3-style block.
- Activation recomputation cost :: Roughly one extra forward pass, about 33% more compute, in exchange for storing only layer inputs.
- MFU vs HFU :: MFU counts only useful 6ND FLOPs; HFU also counts recomputation, so HFU ≥ MFU.
- Logit memory trap :: B × T × V floats; at V = 128K and T = 8K that is ~4 GB per sequence in FP32, so use chunked or fused cross-entropy.

# Training a tokenizer in practice
<!-- mins: 14 | tags: tokenizer, BPE, unigram, vocabulary, multilingual, digits -->

> [!TLDR]
> The tokenizer is trained once, before the model, and can never be cheaply changed. Its vocabulary size trades sequence length against embedding cost; its pre-tokenisation rules decide how digits, whitespace and code are split; its training mix decides which languages are cheap. Modern frontier tokenizers are byte-level BPE with 128K-262K entries.

> [!DEF] Tokenizer
> The fixed preprocessing program that converts raw text into a sequence of integer IDs (tokens) drawn from a finite vocabulary, and converts IDs back into text. The model only ever sees these IDs.
> *Example:* " unbelievable" might become three tokens, " un", "believ", "able".

> [!DEF] Vocabulary (tokenizer vocabulary)
> The complete list of tokens a tokenizer can emit, each with an integer ID; its size V sets how many rows the model's embedding table and output layer need.

> [!DEF] Byte-pair encoding (BPE)
> A tokenizer-training algorithm that starts from single characters (or, in byte-level BPE, the 256 possible bytes) and repeatedly adds the most frequent adjacent pair in the training text as a new token, until the vocabulary reaches the target size.

> [!DEF] Pre-tokenisation
> A rule-based first pass, usually a regular expression, that splits text into chunks such as words, numbers, punctuation and whitespace runs before BPE runs; merges are never allowed to cross chunk boundaries.
> *Example:* with a 1-3 digit rule, "paid 1234567" is first split into "paid", " ", "123", "456", "7".

## The problem

You already know how BPE merges work. The practical questions are different: how big should the vocabulary be, what data do you train it on, how should "12345" and four spaces of Python indentation be split, and how do you stop Hindi costing five times more tokens than English?

These choices are permanent. Every token of pretraining, every KV-cache byte at inference, and every arithmetic benchmark inherits them.

## The intuition

A tokenizer is a compression codebook. Frequent strings get short codes (one token), rare strings are spelled out from bytes. A bigger codebook compresses better but each code is rarer, so the model sees each one less often and the embedding table grows.

> [!ANALOGY]
> Think of a phrasebook for travellers. More phrases means you speak in fewer, longer chunks, but the book gets heavier and you rarely practise the obscure phrases. A phrasebook written only by English speakers is useless in Delhi.

## How it works

**Byte-level BPE** (GPT-2 onward, Llama 3, Qwen, DeepSeek): start from the 256 bytes, so nothing is ever unknown; repeatedly merge the most frequent adjacent pair. Training data is first split into chunks by a regex (pre-tokenisation), and merges never cross chunk boundaries.

```diagram
{"type":"array","title":"BPE merges on a tiny corpus: low×5, lower×2, newest×6, widest×3","rows":[{"label":"newest","cells":["n","e","w","e","s","t"]},{"label":"lowest (unseen)","cells":["l","o","w","e","s","t"]}],
 "note":"Start from bytes. The most frequent pair is (e, s): 9 times (newest×6 + widest×3).",
 "steps":[
  {"rows":[{"label":"newest","cells":["n","e","w","e","s","t"],"hl":[3,4]},{"label":"lowest (unseen)","cells":["l","o","w","e","s","t"],"hl":[3,4]}],"note":"Start from bytes. The most frequent pair is (e, s): 9 times (newest×6 + widest×3)."},
  {"rows":[{"label":"newest","cells":["n","e","w","es","t"],"hl":[3,4]},{"label":"lowest (unseen)","cells":["l","o","w","es","t"],"hl":[3,4]}],"note":"Merge 1: es. Now (es, t) is the top pair, also 9 times."},
  {"rows":[{"label":"newest","cells":["n","e","w","est"]},{"label":"lowest (unseen)","cells":["l","o","w","est"],"hl":[0,1]}],"note":"Merge 2: est. Next best: (l, o) with 7 (low×5 + lower×2)."},
  {"rows":[{"label":"newest","cells":["n","e","w","est"]},{"label":"lowest (unseen)","cells":["lo","w","est"],"hl":[0,1]}],"note":"Merge 3: lo. Then (lo, w), also 7."},
  {"rows":[{"label":"newest","cells":["n","e","w","est"],"hl":[0,1]},{"label":"lowest (unseen)","cells":["low","est"],"ok":[0,1]}],"note":"Merge 4: low. The unseen word 'lowest' is already encoded as low + est."},
  {"rows":[{"label":"newest","cells":["newest"],"ok":[0]},{"label":"lowest (unseen)","cells":["low","est"],"ok":[0,1]}],"note":"Merges 5-7: ne, new, newest. Frequent words become one token; rare ones reuse frequent pieces."}]}
```

> [!DEF] Unigram tokenizer (Unigram LM)
> A tokenizer-training algorithm that works top-down: it starts with a large set of candidate tokens, gives each a probability, and repeatedly deletes the tokens whose loss hurts the corpus likelihood least; text is then encoded as its most probable split into tokens.

**Unigram LM** (Kudo, 2018; SentencePiece, used by T5 and many multilingual models) works top-down: start with a large candidate vocabulary, model a text as independent tokens with probabilities, and prune the tokens whose removal hurts likelihood least:

$$
P(\mathbf{x}) = \prod_{i=1}^{m} p(x_i), \qquad \mathcal{L} = \sum_{s \in \text{corpus}} \log \sum_{\mathbf{x} \in S(s)} P(\mathbf{x})
$$

\( \mathbf{x} = (x_1,\dots,x_m) \) is one segmentation of string \( s \), \( S(s) \) is the set of all possible segmentations, and \( p(x_i) \) are token probabilities fitted by EM. Encoding picks the most probable segmentation with Viterbi. Gemma's SentencePiece tokenizer is configured with byte fallback, split digits and preserved whitespace.

### The four practical decisions

**1. Vocabulary size.** Larger \( V \) means fewer tokens per document (cheaper training and inference per character, more text per context window) but a bigger embedding and output matrix (\( 2Vd \) parameters if untied) and more rare, undertrained tokens.

```diagram
{"type":"bars","title":"Vocabulary sizes (thousands of entries)","unit":"K","items":[
 {"label":"Llama 2 (2023)","value":32},
 {"label":"GPT-2 (2019)","value":50.3},
 {"label":"GPT-4 cl100k","value":100.3},
 {"label":"Llama 3, DeepSeek-V3","value":128,"hl":true},
 {"label":"Qwen2.5 / Qwen3","value":151.6},
 {"label":"GPT-4o o200k","value":200},
 {"label":"Gemma 3 (2025)","value":262}]}
```

The trend is up. Tao et al. ("Scaling Laws with Vocabulary", NeurIPS 2024) estimate that larger models deserve larger vocabularies, e.g. at least 216K for a Llama-2-70B-sized model instead of its 32K. Llama 3 moved from 32K to 128K (100K from tiktoken plus 28K for non-English) and reports English compression improving from 3.17 to 3.94 characters per token.

**2. Training mix.** The tokenizer's data mix decides which languages and domains compress well. Train it on a sample that mirrors (or deliberately upweights the weak parts of) your pretraining mix, including code and math.

**3. Digits.** Splitting numbers into arbitrary learned chunks ("1375" as "137"+"5") makes arithmetic harder. Options: single digits (Llama 1/2, Gemma), or chunks of at most three digits via the regex (GPT-4's cl100k, Llama 3). Singh and Strouse (2024) found right-to-left three-digit grouping improves arithmetic in frontier models, because it aligns with place value.

**4. Whitespace and code.** Runs of spaces and tabs should be single tokens or Python indentation wastes context. Keep the leading space attached to words (" the" is one token) so word starts are cheap.

## Worked example: language cost and embedding cost

**Multilingual sampling.** If your tokenizer data is 90% English and 10% Hindi, Hindi gets few merges. A common fix is temperature sampling of languages with exponent \( \alpha < 1 \):

$$
q_i = \frac{p_i^{\alpha}}{\sum_j p_j^{\alpha}}
$$

\( p_i \) is the natural share of language \( i \), \( q_i \) the share used for training, \( \alpha \) flattens the distribution (\( \alpha = 1 \): natural; \( \alpha \to 0 \): uniform). With \( \alpha = 0.3 \): \( 0.9^{0.3} = 0.969 \), \( 0.1^{0.3} = 0.501 \), so Hindi rises from 10% to \( 0.501 / 1.470 = 34\% \) of tokenizer training data.

**Embedding share.** Embedding parameters are \( V \times d \). For Llama 3 8B: \( 128{,}256 \times 4096 = 525 \)M per matrix, about 1.05B of 8.03B with untied input and output (13%). For Gemma 3 1B, the report lists 302M embedding parameters out of about 1B. For the 405B model the same vocabulary is about 1% of parameters. Big vocabularies are nearly free for big models and expensive for small ones, which is why small models tie embeddings.

> [!KEY]
> Optimise the tokenizer for **compression on your real data mix** (bytes per token per language and domain) subject to **embedding budget**, and fix digit and whitespace rules by regex before training.

## In code

> [!TRY] Digit rules, and what a skewed tokenizer mix costs a language
> Pure Python. Part 1 shows how each regex chunks a number. Part 2 trains BPE on 90% English / 10% German, then on a rebalanced mix, and measures bytes per token on held-out text.
> ```python
> import re, random
> from collections import Counter
>
> LET = r"[^\W\d_]+"                                 # unicode letters
> RULES = {
>     "no digit rule": rf" ?{LET}| ?\d+| ?[^\s\w]+|\s+",
>     "single digits": rf" ?{LET}|\d| ?[^\s\w]+|\s+",
>     "1-3 digits":    rf" ?{LET}|\d{{1,3}}| ?[^\s\w]+|\s+",   # GPT-4 / Llama 3 style
> }
> for name, pat in RULES.items():
>     print(f"{name:14s}", re.findall(pat, "paid 1234567 for  it"))
>
> def train_bpe(text, pattern, vocab_size):
>     words = Counter(tuple(c.encode()) for c in re.findall(pattern, text))
>     merges, nid = {}, 256
>     while nid < vocab_size:
>         pairs = Counter()
>         for w, n in words.items():
>             for p in zip(w, w[1:]):
>                 pairs[p] += n                          # count pairs inside chunks only
>         if not pairs:
>             break
>         best = max(pairs, key=pairs.get)
>         merges[best] = nid
>         nw = Counter()
>         for w, n in words.items():
>             out, i = [], 0
>             while i < len(w):
>                 if i + 1 < len(w) and (w[i], w[i + 1]) == best:
>                     out.append(nid); i += 2
>                 else:
>                     out.append(w[i]); i += 1
>             nw[tuple(out)] += n
>         words, nid = nw, nid + 1
>     return merges
>
> def encode(text, pattern, merges):
>     ids = []
>     for c in re.findall(pattern, text):
>         w = list(c.encode())
>         while len(w) > 1:
>             ranked = [(merges[p], i) for i, p in enumerate(zip(w, w[1:])) if p in merges]
>             if not ranked:
>                 break
>             r, i = min(ranked)                         # apply earliest-learned merge first
>             w[i:i + 2] = [r]
>         ids += w
>     return ids
>
> EN = "the model reads every word and learns which token comes next while training on large text corpora".split()
> DE = "das modell liest jedes wort und lernt welches zeichen als naechstes kommt waehrend training mit grossen textmengen".split()
> def make(words, n, rng):
>     return " ".join(" ".join(rng.choice(words) for _ in range(8)) + f" {rng.randint(0, 99999)}." for _ in range(n))
> rng = random.Random(0)
> en, de = make(EN, 900, rng), make(DE, 100, rng)            # natural mix: 90% / 10%
> en_test, de_test = make(EN, 30, rng), make(DE, 30, rng)    # held-out text
> pat = RULES["1-3 digits"]
> for label, train in [("90/10 mix", en + " " + de), ("German x9", en + " " + " ".join([de] * 9))]:
>     m = train_bpe(train, pat, 256 + 60)                   # tiny budget: 60 merges
>     bpt = lambda s: len(s.encode()) / len(encode(s, pat, m))
>     print(f"{label:10s} bytes/token  EN {bpt(en_test):.2f}  DE {bpt(de_test):.2f}")
> ```
> Expect English ~2.9 vs German ~1.5 bytes per token with the skewed mix, and ~2.0 vs ~1.9 after rebalancing: merges are a shared budget, and the mix decides who gets them.

> [!PITFALL]
> Training the tokenizer on a different distribution from the model creates **undertrained tokens**: strings frequent in the tokenizer data but nearly absent from pretraining (the famous " SolidGoldMagikarp" Reddit username in GPT-2/3-era vocabularies, 2023). Their embeddings stay near initialisation and produce bizarre outputs. Land and Bartolo ("Fishing for Magikarp", 2024) detect them automatically from embedding statistics.

> [!DEF] Bits per byte (BPB)
> A tokenizer-independent measure of language-model quality: the model's total loss on a text, converted to bits, divided by the number of bytes of raw text. Lower means the model predicts the text better.

> [!DEEP] What experts know about tokenizers
> **You cannot easily change it later.** Swapping a tokenizer means re-learning embeddings and the model's whole internal "spelling". Vocabulary extension (adding tokens for a new language) is done with new embedding rows initialised as the mean of their old sub-token embeddings, then continued pretraining; it works but is never as good as having them from the start.
>
> **Compression is not the only goal.** Greedy merges can create tokens that hide structure, e.g. " 2024" as one token hides its digits from the model, and word-final punctuation merges make some edits awkward. Reserve special tokens up front (Llama 3 reserved 256: 128,000 + 256 = 128,256) for chat roles, tool calls and thinking markers so post-training does not need surgery.
>
> **Fairness across languages.** Petrov et al. (2023) found that the same content can need many times more tokens in some languages, which means higher cost and a shorter effective context for those users. Frontier tokenizers grew partly to fix this: Gemma 3's report calls its 262K vocabulary "more balanced for non-English languages".
>
> **Evaluating a tokenizer.** Measure fertility (tokens per word) and bytes per token per language and domain on held-out data; check digit and whitespace handling with unit tests; and compare models in **bits per byte**, never per-token loss, because tokenizers with different compression make per-token loss incomparable.
>
> **Beyond BPE.** BPE-dropout (Provilkov et al., 2020) randomly skips merges during training for robustness. Byte-level models that learn their own dynamic "patches" (Meta's Byte Latent Transformer, December 2024) and tokenizers whose tokens can cross whitespace (SuperBPE, 2025) are active research, not yet the frontier default.

> [!REMEMBER]
> - Frontier default: byte-level BPE, regex pre-tokenisation, 128K-262K vocab, digits in 1-3 chunks or single digits, whitespace runs as tokens.
> - Vocabulary is cheap for big models, expensive for small ones (Gemma 3 1B: ~30% of parameters are embeddings).
> - Train the tokenizer on data that matches (or rebalances) the pretraining mix; compare models in bits per byte.

### Check yourself
- Why does a bigger vocabulary help large models more than small ones? :: Its cost (V × d embedding parameters) is a small fraction of a big model but a large fraction of a small one, while the sequence-length savings help both.
- What does pre-tokenisation do and why? :: Splits text by regex into chunks (words, numbers, punctuation, whitespace) so merges never cross categories, giving consistent tokens like " the" and controlled digit groups.
- With \( \alpha = 0.5 \) and two languages at 80%/20%, what share does the minority get? :: \( \sqrt{0.2}/(\sqrt{0.8}+\sqrt{0.2}) = 0.447/1.342 \approx 33\% \).
- What is an undertrained token and how does it arise? :: A vocabulary entry common in the tokenizer's training data but rare in pretraining, so its embedding is barely updated and behaves erratically.
- Why compare models with different tokenizers in bits per byte? :: Per-token loss depends on how much text each token covers; bits per byte normalises by raw text length.

### Flashcards
- Byte-level BPE :: Start from 256 byte tokens, repeatedly merge the most frequent adjacent pair within pre-tokenised chunks; nothing is ever out of vocabulary.
- Unigram tokenizer :: Start large, fit token probabilities by EM, prune least useful tokens; encode by Viterbi; used via SentencePiece.
- Llama 3 vocabulary :: 128,256 entries (100K tiktoken + 28K multilingual + 256 reserved special); 3.94 chars/token on English vs 3.17 for Llama 2's.
- Digit handling options :: Single digits (Llama 2, Gemma) or 1-3 digit chunks (cl100k, Llama 3); right-to-left grouping aligns with place value.
- Language temperature sampling :: \( q_i \propto p_i^{\alpha} \) with \( \alpha < 1 \) boosts low-resource languages in tokenizer (and pretraining) data.
- Vocab scaling law result (Tao et al. 2024) :: Larger models deserve larger vocabularies; ~216K+ predicted for a Llama-2-70B-sized model.
- Glitch tokens :: Undertrained vocabulary entries (e.g. " SolidGoldMagikarp") from tokenizer/pretraining data mismatch.

# The pretraining data pipeline: from Common Crawl to clean text
<!-- mins: 16 | tags: data, Common Crawl, FineWeb, quality filtering, language ID, DCLM -->

> [!TLDR]
> Most pretraining tokens come from the web, and raw web text is mostly junk. A modern pipeline extracts text from raw HTML, keeps the right languages, removes low-quality pages with cheap heuristics, deduplicates, and then applies a learned quality classifier. FineWeb-Edu and DCLM showed that this last step alone can be worth several times more compute.

> [!DEF] Common Crawl
> A non-profit, free public archive of web pages, crawled roughly monthly since 2008 and published as raw HTML plus metadata; it is the raw material for most open pretraining datasets.

> [!DEF] Heuristic filter
> A hand-written rule with a tuned threshold that keeps or drops a document based on simple measurable properties such as word count, mean word length, symbol ratio or repeated lines.
> *Example:* drop any page with fewer than 50 words.

> [!DEF] Quality classifier (model-based filtering)
> A small learned model that scores each document for how much it resembles a chosen set of "good" examples (for instance, educational text); only documents scoring above a threshold are kept for pretraining.

> [!DEF] Language identification (language ID)
> A classifier that predicts which natural language a document is written in, with a confidence score, so the pipeline can route or drop documents by language.

## The problem

You need 10-40 trillion tokens. Common Crawl, a free public crawl published since 2008, provides petabytes of HTML: menus, cookie banners, spam, adult content, machine-generated SEO pages, duplicate boilerplate, and a minority of genuinely useful text.

Train on it raw and you waste most of your compute on noise. Filter too hard and you run out of tokens or erase whole dialects and topics. Data work is the largest lever on model quality per FLOP.

## The intuition

> [!ANALOGY]
> Gold panning. Common Crawl is the river. Extraction is the sieve that drops rocks (HTML, menus). Language ID and heuristics wash away mud. Deduplication stops you counting the same nugget twice. The quality classifier is the experienced eye that picks the real gold. Each stage is cheaper than the next, so the cheap ones go first.

```diagram
{"type":"array","title":"Eight crawled pages through the pipeline","rows":[{"label":"docs","cells":["news","spam","menu","FR","food","dup","class","SEO"]}],
 "note":"Raw crawl: eight pages, most of them useless for an English pretraining set.",
 "steps":[
  {"note":"Raw crawl: eight pages, most of them useless for an English pretraining set."},
  {"rows":[{"label":"docs","cells":["news","spam","menu","FR","food","dup","class","SEO"],"bad":[2]}],"note":"Text extraction strips navigation and boilerplate; the menu-only page is left empty and dropped."},
  {"rows":[{"label":"docs","cells":["news","spam","menu","FR","food","dup","class","SEO"],"bad":[2,3]}],"note":"Language ID (fastText) removes the French (FR) page from the English set (it goes to a French pipeline instead)."},
  {"rows":[{"label":"docs","cells":["news","spam","menu","FR","food","dup","class","SEO"],"bad":[1,2,3,7]}],"note":"Heuristic filters (Gopher, C4, FineWeb rules) catch spam and the SEO keyword list: odd word lengths, few stop words, repeated lines."},
  {"rows":[{"label":"docs","cells":["news","spam","menu","FR","food","dup","class","SEO"],"bad":[1,2,3,5,7]}],"note":"MinHash deduplication removes the near-copy of the news article."},
  {"rows":[{"label":"docs","cells":["news","spam","menu","FR","food","dup","class","SEO"],"bad":[1,2,3,5,7],"dim":[4],"ok":[0,6]}],"note":"A model-based classifier ranks educational value: the class notes and news survive a strict threshold; the food blog is kept only in a looser set."}]}
```

## How it works

```diagram
{"type":"flow","title":"A FineWeb-style web pipeline","gap":[178,88],"nodes":[
 {"id":"cc","label":"Common Crawl","sub":"WARC: raw HTML","kind":"external","col":0,"row":0},
 {"id":"url","label":"URL filter","sub":"blocklists, adult","col":1,"row":0},
 {"id":"ext","label":"Text extraction","sub":"trafilatura","col":2,"row":0},
 {"id":"lid","label":"Language ID","sub":"fastText score","col":2,"row":1},
 {"id":"heur","label":"Heuristic filters","sub":"Gopher, C4, custom","col":1,"row":1},
 {"id":"dd","label":"Deduplication","sub":"MinHash LSH","col":0,"row":1},
 {"id":"cls","label":"Quality classifier","sub":"FineWeb-Edu, DCLM","col":0,"row":2,"hl":true},
 {"id":"pii","label":"PII + safety","sub":"emails, IPs, toxicity","col":1,"row":2},
 {"id":"dc","label":"Decontaminate","sub":"benchmark n-grams","col":2,"row":2},
 {"id":"out","label":"Tokenised shards","kind":"store","col":2,"row":3}],
 "edges":[{"from":"cc","to":"url"},{"from":"url","to":"ext"},{"from":"ext","to":"lid"},{"from":"lid","to":"heur"},{"from":"heur","to":"dd"},{"from":"dd","to":"cls"},{"from":"cls","to":"pii"},{"from":"pii","to":"dc"},{"from":"dc","to":"out"}],
 "caption":"Cheap filters run first on billions of pages; the expensive learned classifier runs on what is left. Dedup and decontamination get their own lesson."}
```

**1. Crawl and extraction.** Common Crawl ships each crawl as WARC (raw HTTP responses), WAT (metadata) and WET (its own plain-text extraction). FineWeb (Penedo et al., Hugging Face, 2024) found that re-extracting from WARC with the trafilatura library beats using WET files, because WET keeps menus and boilerplate.

**2. Language identification.** A fastText classifier labels each document's language with a confidence; FineWeb keeps English documents scoring at least 0.65. Multilingual pipelines (FineWeb2, 2025) route each language to its own thresholds.

**3. Heuristic filters.** Hand-written rules with thresholds tuned by ablation. The Gopher rules (Rae et al., DeepMind, 2021) are the classic set:

| Rule | Keep the document if |
|---|---|
| Length | 50 to 100,000 words |
| Mean word length | 3 to 10 characters |
| Symbol ratio | "#" or "..." per word ≤ 0.1 |
| Alphabetic words | ≥ 80% of words contain a letter |
| Stop words | at least two of: the, be, to, of, and, that, have, with |
| Bullets / ellipses | ≤ 90% of lines start with a bullet; ≤ 30% end with "..." |

C4 (Raffel et al., 2020) adds line-level rules (keep lines ending in terminal punctuation, drop "lorem ipsum" and pages with curly braces), and Gopher adds repetition filters (fraction of duplicated lines and n-grams).

**4. Model-based quality filtering.** Train a cheap classifier to predict "is this like the text we want?", run it on everything, keep the top slice. Two landmark versions:

- **FineWeb-Edu** (2024): Llama-3-70B-Instruct rated about 450,000 FineWeb samples for educational value on a 0-5 scale; a small regression head on Snowflake-arctic-embed learned to predict that score; keeping score ≥ 3 removed 92% of FineWeb, leaving 1.3T tokens that beat every other open web set on knowledge benchmarks (MMLU, ARC). A looser threshold of 2 keeps 5.4T tokens.
- **DCLM** (DataComp-LM, 2024): a fastText classifier trained with instruction-style positives (OpenHermes 2.5 and r/ExplainLikeImFive answers) against random web negatives, keeping roughly the top 10%. A 7B model trained on 2.6T tokens of the result reached 64% 5-shot MMLU, close to Llama 3 8B (66%) trained with about 6.6× more compute.

The classifier is just logistic (or linear) scoring followed by a threshold:

$$
s(x) = \sigma\!\left(w^\top \phi(x) + b\right), \qquad \text{keep } x \iff s(x) \ge \tau
$$

\( \phi(x) \) is a feature vector (fastText n-gram embeddings, or a small transformer's embedding), \( w, b \) are learned weights, \( \sigma \) is the sigmoid, and \( \tau \) is the threshold chosen by training small models on the filtered data and comparing benchmarks.

> [!DEF] Ablation
> A controlled experiment that changes exactly one ingredient (a data filter, an architecture tweak, a hyperparameter) while keeping everything else fixed, to measure that ingredient's effect.
> *Example:* train two identical 1B models on 30B tokens, one on filtered and one on unfiltered web text, and compare their benchmark scores.

> [!KEY]
> The threshold is chosen by **training models**, not by reading documents. The unit of evidence in data work is an ablation: same small model, same token budget, different data, compare evals.

## Worked example: the quality-quantity budget

You plan a 7B model on 8T tokens of English web. FineWeb has ~15T tokens; FineWeb-Edu (score ≥ 3) has 1.3T.

Muennighoff et al. ("Scaling Data-Constrained Language Models", 2023) found that repeating data up to about 4 epochs is almost as good as fresh data, with returns fading towards zero after about 16 epochs. So FineWeb-Edu supports at most about \( 4 \times 1.3 = 5.2 \)T tokens of training at near-full value: not enough for 8T.

A practical mix: all of FineWeb-Edu at ~3 epochs (3.9T), plus 4.1T from the score-2 band (5.4T available, so under one epoch). You trade a little quality per token for enough unique tokens. This is exactly the tension Llama 3, Qwen3 (36T tokens) and DeepSeek-V3 (14.8T) face at larger scale.

## In code

> [!TRY] Gopher rules plus a tiny fastText-style quality classifier
> NumPy only. Heuristics remove obvious junk; a hashed bag-of-words logistic regression ranks the survivors.
> ```python
> import numpy as np, zlib
>
> STOP = {"the", "be", "to", "of", "and", "that", "have", "with"}
> def gopher(doc):
>     w = doc.split(); n = len(w)
>     if not 50 <= n <= 100_000:                   return "drop: length"
>     if not 3 <= sum(map(len, w)) / n <= 10:     return "drop: mean word length"
>     if (doc.count("#") + doc.count("...")) / n > 0.1: return "drop: symbols"
>     if sum(any(c.isalpha() for c in t) for t in w) / n < 0.8: return "drop: non-alpha"
>     if sum(t.lower() in STOP for t in w) < 2:    return "drop: stop words"
>     return "keep"
>
> def feats(text, dim=2**12):                        # hashed unigrams + bigrams, like fastText
>     toks = text.lower().split()
>     v = np.zeros(dim)
>     for g in toks + [a + "_" + b for a, b in zip(toks, toks[1:])]:
>         v[zlib.crc32(g.encode()) % dim] += 1
>     return v / max(1, np.linalg.norm(v))
>
> pos = ["photosynthesis converts light energy into chemical energy stored in glucose",
>        "a derivative measures how a function changes as its input changes",
>        "the french revolution began in 1789 and transformed the political order of europe",
>        "to solve the equation isolate the variable and divide both sides by its coefficient",
>        "cells divide by mitosis which produces two identical daughter cells",
>        "the theorem states that the sum of the angles in a triangle is 180 degrees"]
> neg = ["buy now best price cheap deals click here limited offer",
>        "hot singles in your area click now free",
>        "top 10 celebrity secrets you will not believe number 7",
>        "subscribe like and share for more amazing content today",
>        "casino bonus free spins win big no deposit required",
>        "shop the sale now free shipping on all orders over 50"]
> X = np.stack([feats(t) for t in pos + neg]); y = np.array([1] * len(pos) + [0] * len(neg))
> w, b = np.zeros(X.shape[1]), 0.0
> for _ in range(500):                               # logistic regression by gradient descent
>     p = 1 / (1 + np.exp(-(X @ w + b)))
>     w -= 0.5 * (X.T @ (p - y) / len(y) + 1e-3 * w); b -= 0.5 * np.mean(p - y)
>
> docs = {
>     "lecture": "in this lecture we study how the energy of the sun flows through an ecosystem and is stored. " * 4,
>     "ad page": "best price on watches buy now and click here for the limited offer of the year. " * 4,
>     "keywords": "watches cheap watches best watches watch deals " * 10,
>     "tiny": "click here",
> }
> for name, d in docs.items():
>     verdict = gopher(d)
>     score = 1 / (1 + np.exp(-(feats(d) @ w + b)))
>     print(f"{name:9s} heuristics: {verdict:20s} quality score: {score:.2f}")
> ```
> The keyword page fails the stop-word rule; the ad page passes the heuristics but gets a low classifier score. That division of labour is the whole design.

> [!PITFALL]
> Model-based filters encode a taste. A classifier trained on "educational" or "Wikipedia-like" positives quietly removes dialects, informal registers, fiction and some topics. FineWeb-Edu's authors note that higher thresholds help knowledge benchmarks (MMLU, ARC) but hurt commonsense ones (HellaSwag, PIQA). Always check what you removed, not only what you kept.

> [!DEF] Perplexity
> A measure of how surprised a language model is by a text: the exponential of its average per-token loss (negative log-probability). Lower means the text looks more like what the model was trained on.
> *Example:* perplexity 10 means the model is, on average, as uncertain as if choosing uniformly among 10 tokens.

> [!DEEP] What a serious data team also does
> **Perplexity filtering.** CCNet (Wenzek et al., 2019) scored pages with a small n-gram model trained on Wikipedia and kept low-perplexity text. It is cheap but biased toward encyclopedic style; modern pipelines prefer classifiers trained on targeted positives.
>
> **Synthetic rephrasing.** Rather than discarding medium-quality pages, rewrite them with an LLM into cleaner prose or Q&A (WRAP, Maini et al., 2024; NVIDIA's Nemotron-CC, December 2024, combines classifier ensembles with rephrasing to keep more unique tokens). This trades inference compute for unique tokens, and is now a standard tool, with the risk of homogenising style.
>
> **Domain pipelines.** Code (The Stack v2 from Software Heritage, 2024: license filtering, opt-outs, near-dedup per repository), math (OpenWebMath 2023, FineMath 2024: special extraction that preserves LaTeX), books and papers (PDF extraction quality matters), and multilingual (FineWeb2, 2025, with per-language filter thresholds) each need their own extraction and filters.
>
> **Tracking provenance.** Store per-document metadata (URL, crawl, filter scores, dedup cluster size) so you can re-threshold or reweight without reprocessing petabytes. FineWeb2 keeps MinHash cluster sizes to allow "rehydration" (upsampling content that appeared many times).
>
> **Legal and ethical constraints.** robots.txt and AI-specific opt-outs, licenses for code, and PII handling are part of the pipeline, not an afterthought. Rules differ by jurisdiction and are evolving in 2025-26.
>
> **Scale engineering.** Pipelines run on CPU clusters with frameworks like Hugging Face's datatrove or NVIDIA's NeMo Curator; FineWeb-Edu's classifier pass over 15T tokens took about 6,000 H100-hours, a reminder that even "cheap" model filtering is a real compute line item.

> [!REMEMBER]
> - Order: extract from WARC → language ID → heuristics → dedup → learned quality classifier → PII/safety → decontaminate.
> - FineWeb-Edu (score ≥ 3) keeps ~8% of FineWeb (1.3T tokens) and wins on knowledge benchmarks; DCLM's fastText filter got a 7B model to 64% MMLU on 2.6T tokens.
> - Thresholds are chosen by small-model ablations, and up to ~4 epochs of repetition is nearly free, so quality and quantity can be traded explicitly.

### Check yourself
- Why extract from WARC rather than use Common Crawl's WET text? :: WET extraction keeps navigation and boilerplate; re-extracting from raw HTML with a tool like trafilatura gives cleaner text and better models (FineWeb ablations).
- Why do cheap heuristics run before the learned classifier? :: They remove most junk at negligible cost, so the expensive classifier runs on far fewer documents.
- How did FineWeb-Edu get its labels? :: Llama-3-70B-Instruct scored ~450K pages for educational value 0-5, and a small embedding-based regressor was trained to predict those scores at scale.
- You have 1.3T high-quality tokens and want to train on 10T. What does data-constrained scaling suggest? :: Up to ~4 epochs (~5T) of the high-quality set is nearly as good as fresh data; fill the rest with a looser-quality band rather than repeating 8 times.
- What is the risk of a very strict quality threshold? :: Loss of diversity: dialects, informal text and commonsense knowledge disappear, hurting some benchmarks (e.g. HellaSwag) and some users.

### Flashcards
- Common Crawl formats :: WARC (raw HTTP/HTML), WAT (metadata), WET (plain text extracted by Common Crawl).
- FineWeb (2024) :: Hugging Face's ~15T-token English web dataset from 96 Common Crawl snapshots: trafilatura extraction, fastText LID ≥ 0.65, Gopher/C4/custom filters, per-snapshot MinHash dedup.
- FineWeb-Edu :: FineWeb filtered by an LLM-distilled educational-value classifier; score ≥ 3 keeps 1.3T tokens (score ≥ 2: 5.4T).
- DCLM-Baseline :: fastText quality filter (OpenHermes + ELI5 positives) keeping ~top 10%; 7B on 2.6T tokens reached 64% MMLU.
- Gopher heuristic examples :: 50-100K words, mean word length 3-10, ≥ 80% alphabetic words, ≥ 2 stop words, symbol ratio ≤ 0.1.
- Data-constrained scaling (Muennighoff 2023) :: Repeating data up to ~4 epochs is nearly as good as unique data; value decays to ~0 beyond ~16 epochs.
- Synthetic rephrasing :: Rewrite medium-quality web text with an LLM (WRAP, Nemotron-CC) to gain clean unique tokens instead of discarding them.

# Deduplication, PII, toxicity and decontamination
<!-- mins: 15 | tags: dedup, MinHash, LSH, PII, toxicity, contamination -->

> [!TLDR]
> The web repeats itself: mirrors, templates, quotes and spam farms. Deduplication (exact hashing plus MinHash locality-sensitive hashing for near-duplicates) saves compute and reduces memorisation. PII scrubbing and safety filters protect people. Decontamination removes benchmark test data so your evaluations measure generalisation, not recall.

> [!DEF] Deduplication (dedup)
> The data-cleaning step that finds documents (or long spans) that are exact or near copies of each other and keeps only one from each group, so the model does not waste compute on or memorise repeated text.

> [!DEF] Personally identifiable information (PII)
> Any data that can identify a specific person on its own or combined with other data, such as names with addresses, email addresses, phone numbers, ID numbers or IP addresses.

> [!DEF] Benchmark contamination
> The situation where test questions (or their answers) from an evaluation benchmark appear in a model's training data, so a high score may reflect memorisation rather than real ability.

> [!DEF] Decontamination
> The pipeline step that detects training documents overlapping a benchmark's test set, typically by matching long word sequences, and removes or masks them before training.

## The problem

In raw crawls a large share of documents are exact or near copies: syndicated news, license texts, product pages from one template, scraped forums. Training on them wastes compute and teaches the model to memorise and regurgitate.

Separately, the web contains emails, phone numbers and toxic content, and, crucially for your credibility, copies of benchmark test sets. If GSM8K test problems are in your data, your GSM8K score is a memory test.

## The intuition

> [!DEF] MinHash
> A sketching technique that summarises a set (for example, a document's word 5-grams) as a short list of numbers: for each of k random hash functions, keep the smallest hash value over the set. Two sets agree on any one entry with probability equal to the share of their combined items that they have in common (their Jaccard similarity).

> [!DEF] Locality-sensitive hashing (LSH)
> A hashing scheme designed so that similar items are likely to land in the same bucket and dissimilar items are not, which lets you find near-matches among billions of items by checking only items that share a bucket instead of every pair.

To find near-duplicates among billions of documents you cannot compare every pair (\( 10^{18} \) comparisons). MinHash compresses each document into a short signature whose matches estimate similarity. LSH then hashes signatures into buckets so that similar documents tend to collide, and only colliding pairs are checked.

> [!ANALOGY]
> Fingerprints at a crime scene. You do not compare every suspect with every other suspect in full; you compare a few ridge patterns (MinHash values). If several patterns in one region agree (a band collides), you pull both files for a closer look.

## How it works

**Exact dedup.** Normalise (lowercase, collapse whitespace), hash with SHA-1 or similar, keep one document per hash. Line-level exact dedup removes boilerplate lines (cookie banners, footers) repeated across many pages.

> [!DEF] Jaccard similarity
> A similarity score between two sets: the size of their overlap divided by the size of their union, ranging from 0 (nothing shared) to 1 (identical).
> *Example:* {a, b, c} and {b, c, d} share 2 of 4 distinct items, so their Jaccard similarity is 0.5.

**Near-dedup with MinHash.** Represent a document as its set of word n-gram "shingles" (FineWeb uses 5-grams). The Jaccard similarity of two sets is:

$$
J(A,B) = \frac{|A \cap B|}{|A \cup B|}, \qquad \Pr\big[\min h(A) = \min h(B)\big] = J(A,B)
$$

\( h \) is a random hash function over shingles and \( \min h(A) \) the smallest hash value in set \( A \). Each of \( k \) hash functions gives one signature entry; the fraction of matching entries is an unbiased estimate of \( J \).

**LSH banding.** Split the \( k = b \times r \) signature into \( b \) bands of \( r \) rows. Two documents become a candidate pair if all \( r \) values match in at least one band:

$$
P(\text{candidate} \mid J = s) = 1 - \left(1 - s^{r}\right)^{b}, \qquad s^\ast \approx (1/b)^{1/r}
$$

\( s^r \) is the chance one band matches entirely, \( (1-s^r)^b \) the chance no band does, and \( s^\ast \) the similarity at the steep part of the S-curve. FineWeb's datatrove config uses \( b = 14 \) bands of \( r = 8 \) (112 hashes), so \( s^\ast \approx 0.72 \).

```diagram
{"type":"array","title":"MinHash + LSH on two pages (8 hashes, 4 bands of 2)","rows":[{"label":"sig A","cells":[12,7,33,5,19,2,41,8]},{"label":"sig B","cells":[12,7,33,9,19,2,40,8]}],
 "note":"Each page becomes a set of 5-gram shingles, then 8 minimum hash values.",
 "steps":[
  {"note":"Each page becomes a set of 5-gram shingles, then 8 minimum hash values."},
  {"rows":[{"label":"sig A","cells":[12,7,33,5,19,2,41,8],"ok":[0,1,2,4,5,7],"bad":[3,6]},{"label":"sig B","cells":[12,7,33,9,19,2,40,8],"ok":[0,1,2,4,5,7],"bad":[3,6]}],"note":"6 of 8 positions match, so estimated Jaccard ≈ 0.75. Never compute this for all pairs: band instead."},
  {"rows":[{"label":"sig A","cells":[12,7,33,5,19,2,41,8]},{"label":"sig B","cells":[12,7,33,9,19,2,40,8]}],"window":{"row":0,"from":0,"to":1,"label":"band 1 → bucket hash(12,7)"},"note":"Band 1 = (12, 7) in both pages, so both land in the same bucket: candidate pair."},
  {"rows":[{"label":"sig A","cells":[12,7,33,5,19,2,41,8]},{"label":"sig B","cells":[12,7,33,9,19,2,40,8],"bad":[3]}],"window":{"row":0,"from":2,"to":3,"label":"band 2 differs"},"note":"Band 2 differs (5 vs 9). Bands 3 matches and band 4 differs. One matching band is enough."},
  {"rows":[{"label":"sig A","cells":[12,7,33,5,19,2,41,8],"ok":[0,1,2,3,4,5,6,7]},{"label":"sig B","cells":[12,7,33,9,19,2,40,8],"dim":[0,1,2,3,4,5,6,7]}],"note":"Candidates are joined with union-find into clusters; keep one document per cluster (here A) and drop the rest."}]}
```

```diagram
{"type":"plot","title":"LSH S-curve: probability two docs become candidates","x":[0,1],"y":[0,1],"xlabel":"true Jaccard similarity s","ylabel":"P(candidate)","series":[
 {"label":"b=14, r=8 (FineWeb)","fn":"1-(1-x^8)^14"},
 {"label":"b=20, r=5","fn":"1-(1-x^5)^20","style":"dashed"}],
 "marks":[{"x":0.72,"label":"s* ≈ 0.72"}],
 "caption":"Pairs above the threshold are almost always caught, pairs well below almost never; more rows per band sharpen and shift the step right."}
```

**Substring dedup.** Lee et al. ("Deduplicating Training Data Makes Language Models Better", Google, 2022) used suffix arrays to remove any repeated span of 50+ tokens; their deduplicated models emitted memorised text about ten times less often.

**PII and safety.** Regexes catch emails, phone numbers and IP addresses; FineWeb replaces emails and public IPs with placeholders. Safety filtering uses URL blocklists (adult and malware domains), word lists, and toxicity classifiers.

**Decontamination.**

```diagram
{"type":"flow","title":"Decontamination","gap":[180,92],"nodes":[
 {"id":"b","label":"Benchmark test sets","sub":"MMLU, GSM8K, HumanEval","kind":"external","col":0,"row":0},
 {"id":"n","label":"Normalise + n-grams","sub":"e.g. 8- or 13-grams","col":1,"row":0},
 {"id":"i","label":"Index","sub":"hash set / Bloom filter","kind":"store","col":2,"row":0},
 {"id":"t","label":"Training docs","kind":"store","col":0,"row":1},
 {"id":"s","label":"Scan for overlap","sub":"fraction of matching n-grams","col":1,"row":1,"hl":true},
 {"id":"d","label":"Drop or mask","sub":"doc or span","col":2,"row":1},
 {"id":"r","label":"Contamination report","sub":"+ clean-subset evals","kind":"note","col":1,"row":2}],
 "edges":[{"from":"b","to":"n"},{"from":"n","to":"i"},{"from":"t","to":"s"},{"from":"i","to":"s","style":"dashed","label":"lookup"},{"from":"s","to":"d","label":"overlap > τ"},{"from":"s","to":"r"}],
 "caption":"Run it on pretraining, mid-training and SFT data alike; synthetic data generated by other models is a common contamination path."}
```

GPT-3 (2020) used 13-gram overlap (and admitted a bug left some overlaps in). Llama 3 (2024) reported per-benchmark contamination using 8-gram overlap and compared scores on clean versus contaminated subsets.

> [!KEY]
> Dedup protects **compute and privacy** (less memorisation). Decontamination protects **truth** (honest evals). Both are cheap compared with the cost of discovering, after a $10M run, that you skipped them.

## Worked example: tuning the bands

With FineWeb's \( b = 14, r = 8 \):

| True similarity \( s \) | \( s^8 \) | \( P(\text{candidate}) = 1-(1-s^8)^{14} \) |
|---|---|---|
| 0.5 | 0.0039 | 0.053 |
| 0.7 | 0.058 | 0.56 |
| 0.75 | 0.100 | 0.77 |
| 0.8 | 0.168 | 0.92 |
| 0.9 | 0.430 | 0.9996 |

So two pages sharing 80% of their 5-grams are caught 92% of the time; pages sharing half their shingles are flagged only 5% of the time, and the candidate check can then reject them. Want a lower threshold? Use fewer rows per band: \( b = 20, r = 5 \) gives \( s^\ast = (1/20)^{1/5} \approx 0.55 \).

## In code

> [!TRY] MinHash + LSH + union-find, and an n-gram contamination check
> NumPy. Six documents: one exact copy, one near-copy (two words changed), the rest distinct.
> ```python
> import numpy as np, zlib, itertools
>
> docs = [
>     "the quick brown fox jumps over the lazy dog near the quiet river bank at dawn",
>     "the quick brown fox jumps over the lazy dog near the quiet river bank at dawn",   # exact dup
>     "the quick brown fox leaps over the lazy dog near the quiet river bank at dusk",   # near dup
>     "gradient descent updates parameters in the direction of the negative gradient",
>     "a hash function maps data of arbitrary size to fixed size values quickly",
>     "solve for x when two times x plus three equals eleven and check the answer",
> ]
> def shingles(t, n=5):
>     w = t.split()
>     return {" ".join(w[i:i + n]) for i in range(len(w) - n + 1)}
> S = [shingles(d) for d in docs]
>
> k, b, r, P = 112, 14, 8, (1 << 61) - 1                 # 112 hashes = 14 bands x 8 rows
> rng = np.random.default_rng(0)
> A, B = rng.integers(1, 2**31, k), rng.integers(0, 2**31, k)
> def signature(sh):
>     x = np.array([zlib.crc32(s.encode()) for s in sh], dtype=np.uint64)   # (n_shingles,)
>     hv = (A[:, None].astype(object) * x[None, :].astype(object) + B[:, None].astype(object)) % P
>     return np.array(hv.min(axis=1), dtype=np.uint64)                    # (k,) min over shingles
> sig = np.stack([signature(s) for s in S])                              # (n_docs, k)
>
> buckets = {}
> for i, s in enumerate(sig):
>     for band in range(b):
>         key = (band, s[band * r:(band + 1) * r].tobytes())
>         buckets.setdefault(key, []).append(i)
> parent = list(range(len(docs)))
> def find(i):
>     while parent[i] != i:
>         parent[i] = parent[parent[i]]; i = parent[i]
>     return i
> for ids in buckets.values():
>     for a, c in itertools.combinations(ids, 2):
>         parent[find(a)] = find(c)
> for i, j in [(0, 1), (0, 2), (0, 3)]:
>     true_j = len(S[i] & S[j]) / len(S[i] | S[j])
>     est = (sig[i] == sig[j]).mean()
>     print(f"docs {i},{j}: true J {true_j:.2f}, MinHash est {est:.2f}, same cluster {find(i) == find(j)}")
> keep = sorted({find(i) for i in range(len(docs))})
> print("keep one per cluster:", keep)
>
> test_set = ["solve for x when two times x plus three equals eleven"]   # a 'benchmark' item
> grams = lambda t, n=8: {tuple(t.split()[i:i + n]) for i in range(len(t.split()) - n + 1)}
> bench = set().union(*(grams(t) for t in test_set))
> for i, d in enumerate(docs):
>     g = grams(d)
>     frac = len(g & bench) / max(1, len(g))
>     if frac > 0:
>         print(f"doc {i} shares {frac:.0%} of its 8-grams with the benchmark -> drop")
> ```
> The two-word edit drops true Jaccard to about 0.29 because every 5-gram touching an edit changes; whether such pairs cluster depends on the band settings. Try `n=3` shingles or `b, r = 28, 4` and watch the near-duplicate join the cluster.

> [!PITFALL]
> Word-list toxicity filters remove more than toxicity. Dodge et al. (2021) showed C4's "bad words" filter disproportionately removed text about LGBTQ+ identities and text in minority dialects. And Longpre et al. ("A Pretrainer's Guide to Training Data", 2023) found that filtering toxic data lowers toxic generation but also hurts the model's ability to recognise toxicity. Filter with classifiers, measure side effects, and consider handling safety in post-training instead.

> [!DEEP] Dedup and contamination at frontier scale
> **Per-snapshot vs global dedup.** FineWeb's ablations found that deduplicating each Common Crawl snapshot independently worked better than deduplicating across all 96 snapshots: globally deduplicated old snapshots kept mostly the unusual, lower-quality leftovers, because good content had been re-crawled and removed as duplicates. FineWeb2 (2025) instead deduplicates globally per language but stores cluster sizes so content can be upsampled ("rehydrated") by how often it appeared.
>
> **Duplication is a signal.** Some repetition marks importance (famous quotes, canonical documentation), so a few teams upsample mildly duplicated content and remove only heavily duplicated content.
>
> **Memorisation scales with duplication.** Kandpal et al. (2022) found the chance a model regenerates a sequence grows steeply with how many times it appears in training. Dedup is the cheapest privacy measure available.
>
> **Semantic dedup.** Embedding-based clustering (SemDeDup, Abbas et al., 2023) removes paraphrases that MinHash misses. It is costlier and needs ablations to avoid removing useful variety.
>
> **Contamination you cannot n-gram away.** Rephrased or translated test items slip past n-gram filters (Yang et al., 2023, showed rephrased benchmark samples inflate scores). Defences: canary strings in benchmark files (BIG-bench's GUID), held-out private test sets, freshly written benchmarks (GSM1K, 2024) and continuously updated ones (LiveCodeBench). In 2026 the major contamination path is synthetic SFT and RL data produced by other models that saw the benchmarks.
>
> **Engineering.** MinHash over trillions of tokens is embarrassingly parallel per document but the bucket join is a giant shuffle; production pipelines use Spark/Ray or GPU implementations (NeMo Curator) and store signatures to make re-running with new thresholds cheap.

> [!REMEMBER]
> - MinHash: \( \Pr[\text{min-hash match}] = J \); LSH banding: \( P = 1-(1-s^r)^b \), threshold \( \approx (1/b)^{1/r} \).
> - Dedup cuts wasted compute and memorisation (≈10× less regurgitation in Lee et al. 2022).
> - Decontaminate every training stage against every benchmark you report, and report clean-subset scores.

### Check yourself
- Why does MinHash estimate Jaccard similarity? :: For a random hash, the minimum over A ∪ B is equally likely to be any element; both sets share that minimum exactly when it lies in A ∩ B, which has probability |A ∩ B| / |A ∪ B|.
- With b = 10 bands of r = 10 rows, roughly where is the similarity threshold? :: \( (1/10)^{1/10} \approx 0.79 \).
- Why did FineWeb deduplicate per snapshot instead of globally? :: Global dedup left old snapshots with mostly low-quality unique leftovers, which ablations showed trained worse models.
- Give two contamination paths that n-gram matching misses. :: Paraphrased or translated test items, and synthetic training data generated by models that had seen the benchmark.

### Flashcards
- Jaccard similarity :: \( |A \cap B| / |A \cup B| \) over shingle sets.
- MinHash property :: Probability two sets share the same minimum hash equals their Jaccard similarity.
- LSH candidate probability :: \( 1 - (1 - s^r)^b \) for b bands of r rows; steep around \( (1/b)^{1/r} \).
- FineWeb MinHash config :: 5-gram shingles, 112 hashes in 14 bands × 8, per-snapshot dedup.
- Suffix-array dedup (Lee et al. 2022) :: Remove repeated spans of ≥ 50 tokens; deduplicated models regurgitate memorised text ~10× less.
- Decontamination standard :: n-gram overlap (13-gram in GPT-3, 8-gram analysis in Llama 3) between benchmarks and training data, plus clean-subset reporting.
- Canary string :: A unique GUID embedded in benchmark files so training corpora can be searched for leaks.


# Data mixtures, curriculum and mid-training (annealing)
<!-- mins: 16 | tags: data mixture, curriculum, annealing, mid-training, DoReMi, RegMix, Dolmino -->

> [!TLDR]
> A pretraining corpus is a recipe: what share is web, code, math, multilingual and synthetic, how many times each source repeats, and how that recipe changes over the run. Modern runs use a few stages and end with a short **annealing** (mid-training) phase where the learning rate decays to near zero on the best data. That last phase moves benchmarks more per token than anything else in pretraining.

> [!DEF] Data mixture
> The recipe of a training corpus: the fraction of training tokens drawn from each source (web, code, math, books, multilingual, synthetic), which together sum to 100%.
> *Example:* 60% web, 20% code, 10% math, 10% multilingual.

> [!DEF] Curriculum (training curriculum)
> A plan for how the data mixture changes as training proceeds, instead of drawing from one fixed mixture throughout. In practice this means a few coarse stages, not a fine easy-to-hard ordering.

> [!DEF] Annealing (mid-training)
> The final phase of pretraining in which the learning rate is lowered towards zero while the model trains on an upsampled set of the highest-quality data; data seen in this phase has an outsized effect on the finished base model.

> [!DEF] Epoch
> One full pass over a dataset. Training for 2.5 epochs on a source means each of its tokens is seen, on average, 2.5 times.

## The problem

You now have clean sources of very different sizes: maybe 12T tokens of filtered web, 1.5T of code, a few hundred billion of math, some books and papers. A 7B run wants 8-15T tokens. How much of each do you use, and in what order?

Use the natural proportions and the model is mostly web and weak at math and code. Upsample the small sources too much and you repeat them dozens of times, which stops helping and starts memorising. Put the best data at the wrong moment and its effect washes out.

## The intuition

> [!ANALOGY]
> A degree programme. Year one is broad general education (lots of web). Later years shift towards the major (more code, math, reasoning). The final weeks before the exam are revision on the best notes (annealing). Revising the best notes in week one would be wasted: by the exam you would have forgotten them under everything else.

```diagram
{"type":"bars","title":"SmolLM3 pretraining mixture by stage (Hugging Face, 2025)","unit":"%","items":[
 {"label":"Web","value":85},{"label":"Code","value":12},{"label":"Math","value":3}],
 "steps":[
  {"items":[{"label":"Web","value":85},{"label":"Code","value":12},{"label":"Math","value":3,"hl":true}],"note":"Stage 1, 0 to 8T tokens, stable LR: broad web (FineWeb-Edu, DCLM, FineWeb2), 12% code, only 3% math."},
  {"items":[{"label":"Web","value":75},{"label":"Code","value":15},{"label":"Math","value":10,"hl":true}],"note":"Stage 2, 8T to 10T: higher-quality math (FineMath4+, MegaMath) and Stack-Edu code are added."},
  {"items":[{"label":"Web","value":63},{"label":"Code","value":24,"hl":true},{"label":"Math","value":13,"hl":true}],"note":"Stage 3, 10T to 11.1T, LR decays to zero: code and math upsampled, instruction and reasoning data enter."}]}
```

The same shape appears in almost every recent report: a long general stage, one or two stages that raise the share of STEM, code and synthetic data, and a final decay on the highest-quality slice.

## How it works

### Mixture weights and epochs

Let source \( i \) have \( U_i \) unique tokens and mixture weight \( w_i \) (with \( \sum_i w_i = 1 \)). In a run of \( D \) total tokens, the number of passes over that source is:

$$
e_i = \frac{w_i \, D}{U_i}
$$

\( e_i \) is the epoch count of source \( i \). From the data lesson: up to about 4 epochs is nearly as good as fresh data (Muennighoff et al., 2023), so a mixture is constrained by \( e_i \lesssim 4 \) for every important source. Small, precious sources (math, curated books) hit this ceiling first.

### Choosing the weights

1. **Ablate at small scale.** Train many small models on candidate mixtures with the same token budget, evaluate, pick the best. This is still the workhorse. Llama 3 ("The Llama 3 Herd of Models", 2024) ran scaling-law experiments on small models for candidate mixes, then confirmed on a larger model. Its final mix was roughly 50% general knowledge, 25% math and reasoning, 17% code, 8% multilingual.
2. **Optimise with a proxy model.** DoReMi (Xie et al., 2023) trains a small proxy with group distributionally robust optimisation, which upweights domains where the proxy's loss is far above a reference model's, then uses the averaged domain weights for the big model.
3. **Regress from many tiny runs.** RegMix (Liu et al., 2024) trains hundreds of tiny models on random mixtures, fits a regression from mixture weights to validation loss, and picks the mixture the regression predicts is best. Data-mixing laws (Ye et al., 2024) fit explicit functional forms instead.
4. **Instance-level labels.** Qwen3 (May 2025) labels every document by domain, topic and quality and tunes the mixture at that fine grain, again with small proxy models.

### Stages (curriculum)

Fine-grained curricula (easy documents first) have not shown consistent wins at scale. What works is a **coarse stage schedule**:

- **Qwen3**: S1 general, more than 30T tokens at 4,096 context over 119 languages; S2 reasoning, about 5T higher-quality tokens with more STEM, code, reasoning and synthetic data and faster LR decay; S3 long context, hundreds of billions of tokens at 32,768.
- **SmolLM3**: three stages as in the diagram, then context extension.
- **Kimi K2** (July 2025): 15.5T tokens with WSD, then annealing and long-context activation stages.

### Annealing, a.k.a. mid-training

When the learning rate decays, the loss drops sharply (see the optimiser lesson). Whatever data the model sees during that drop has an outsized effect. So labs reserve the decay phase for their best data: high-quality web, math, code, instruction-like Q&A, sometimes reasoning traces.

> [!DEF] Model soup (weight averaging)
> A single model made by averaging, parameter by parameter, the weights of several models that started from the same checkpoint and were trained slightly differently. Because they sit in the same region of the loss landscape, the average often beats each ingredient.

```diagram
{"type":"flow","title":"OLMo 2 base-model recipe (Ai2, December 2024)","gap":[180,92],"nodes":[
 {"id":"pt","label":"Pretraining","sub":"OLMo 2 Mix, 4-5T tokens","col":0,"row":0},
 {"id":"a1","label":"Anneal run, seed 1","sub":"Dolmino Mix","col":1,"row":0},
 {"id":"a2","label":"Anneal run, seed 2","sub":"same mix, new order","col":1,"row":1},
 {"id":"a3","label":"Anneal run, seed 3","sub":"LR linearly to 0","col":1,"row":2},
 {"id":"soup","label":"Average weights","sub":"model soup","col":2,"row":1,"hl":true},
 {"id":"base","label":"Base model","kind":"store","col":2,"row":2}],
 "edges":[{"from":"pt","to":"a1"},{"from":"pt","to":"a2"},{"from":"pt","to":"a3"},{"from":"a1","to":"soup"},{"from":"a2","to":"soup"},{"from":"a3","to":"soup"},{"from":"soup","to":"base"}],
 "caption":"For the 7B: three 50B-token anneals with different data orders, averaged. The 13B and 32B used three 100B runs plus one 300B run."}
```

Evidence that it matters:

- **Llama 3**: annealing on the final 40M tokens (LR linearly to 0, high-quality data upsampled) raised the 8B model's GSM8K and MATH validation scores by 24.0 and 6.4 points; the effect on the 405B was negligible.
- **Annealing as a data probe.** Llama 3 and Blakeney et al. ("Does your data spark joy?", 2024) anneal a partly-trained model on a candidate dataset mixed with general data and measure the benchmark jump. It is far cheaper than training from scratch. OLMo 2 ran 19 "microanneals" totalling 130B tokens to choose its math sources.

> [!KEY]
> Mixture design is constrained optimisation: maximise downstream quality subject to **epochs per source ≲ 4** and a fixed token budget, decided by **small-model ablations**, and spend the **LR decay** on your best data.

## Worked example: does the recipe respect the repetition limit?

Plan: a 10T-token run. Unique tokens available: web 12T, code 1.5T, math 0.3T, multilingual 2T. Proposed weights: 0.60 / 0.20 / 0.10 / 0.10.

| Source | Tokens used \( w_i D \) | Unique \( U_i \) | Epochs \( e_i \) |
|---|---|---|---|
| Web | 6.0T | 12T | 0.50 |
| Code | 2.0T | 1.5T | 1.33 |
| Math | 1.0T | 0.3T | **3.33** |
| Multilingual | 1.0T | 2T | 0.50 |

Math is near the limit. Raising math to 15% (1.5T, 5 epochs) would push it past the useful range; the standard fixes are more math data (better extraction, synthetic rewrites as in OLMo 2's Dolmino and Kimi K2's rephrasing) or concentrating extra math in the anneal, where fewer total tokens are spent.

## In code

> [!TRY] Epoch check plus a RegMix-style mixture search
> NumPy. A hidden "true" function stands in for "train a small model and measure validation loss". We sample random mixtures, fit a regression, and pick the predicted best, as RegMix does with hundreds of tiny models.
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
>
> sources = ["web", "code", "math", "multi"]
> unique = np.array([12e12, 1.5e12, 0.3e12, 2e12])          # unique tokens per source
> D = 10e12
> def epochs(w):
>     return w * D / unique
> print("epochs for 60/20/10/10:", np.round(epochs(np.array([.6, .2, .1, .1])), 2))
>
> def true_loss(w):                                            # stand-in for a small training run
>     e = epochs(w)
>     gain = np.array([1.0, 0.6, 0.5, 0.3]) * np.log1p(8 * w)  # diminishing returns per domain
>     overfit = 0.05 * np.maximum(e - 4, 0) ** 2               # repetition beyond ~4 epochs hurts
>     return 3.0 - gain.sum() + overfit.sum()
>
> def feats(W):                                                # simple non-linear features
>     return np.hstack([W, np.log1p(8 * W), np.maximum(epochs(W) - 4, 0) ** 2, np.ones((len(W), 1))])
>
> W = rng.dirichlet(np.ones(4), size=256)                     # 256 random "tiny runs"
> y = np.array([true_loss(w) for w in W]) + rng.normal(0, 0.01, len(W))   # noisy measurements
> coef, *_ = np.linalg.lstsq(feats(W), y, rcond=None)
>
> cand = rng.dirichlet(np.ones(4), size=200_000)              # search the simplex
> pred = feats(cand) @ coef
> best = cand[np.argmin(pred)]
> print("predicted best mix:", dict(zip(sources, np.round(best, 3).tolist())))
> print("epochs at best mix:", np.round(epochs(best), 2))
> print(f"true loss: best {true_loss(best):.3f} vs natural {true_loss(unique / unique.sum()):.3f} vs uniform {true_loss(np.full(4, .25)):.3f}")
> ```
> The search upweights code and math until their epoch count approaches the penalty region, exactly the trade-off in the table above. Real RegMix uses validation loss on a target domain and LightGBM instead of least squares.

> [!PITFALL]
> Annealing on benchmark-like data inflates base-model scores. If the mid-training mix contains GSM8K-style or MMLU-style Q&A (or the training split of the benchmark), a base model's few-shot score partly reflects format familiarity. Llama 3 explicitly excluded benchmark training sets from its annealing data so that base-model evaluations stayed honest. When comparing base models across reports, ask what was in the anneal.

> [!DEEP] Why decay-phase data matters so much, and what mid-training has become
> **The river-valley picture.** With a large constant LR the iterate bounces across a steep "valley" while slowly progressing along its floor. Decaying the LR removes the bounce, so the loss drops quickly; this is why loss curves under WSD show a cliff during the cooldown (Wen et al., "Understanding Warmup-Stable-Decay Learning Rates: A River Valley Loss Landscape Perspective", 2024). The data seen during the cliff shapes where in the valley the model settles, so it has a larger effect per token.
>
> **Recency and forgetting.** Data from early in training is partly overwritten by later updates. Putting high-value data late exploits this; putting it only late risks shallow learning. Most recipes do both: some of the best data throughout, upsampled at the end.
>
> **Mid-training has grown.** In 2024 it meant a short anneal. By 2025-26 it is a distinct stage of hundreds of billions of tokens that includes long-context data, synthetic reasoning traces, instruction-formatted data and tool-use transcripts. OLMo 3 (Ai2, December 2025) runs a 100B-token midtraining mix designed to "jump-start reasoning" before its long-context stage. Several 2025 studies (e.g. OctoThinker, Wang et al., June 2025) report that how much math and reasoning data a base model saw in mid-training strongly affects how much it later gains from RL.
>
> **Soups and seeds.** Averaging several anneals with different data orders (OLMo 2) is a cheap variance reduction: each anneal lands in a slightly different point of the same basin, and the average is usually better than any single run.
>
> **Language sampling.** Multilingual mixtures use temperature sampling \( q_i \propto p_i^{\alpha} \) (as in the tokenizer lesson), with caps on epochs for low-resource languages; mT5 (2021) used \( \alpha = 0.3 \).
>
> **What reports rarely reveal.** Exact mixtures and the synthetic-data share are among the most guarded details of closed and open-weight labs. Fully open projects (OLMo 2/3, SmolLM3, Marin) publish them, which is why they are the reference for real numbers.

> [!REMEMBER]
> - Epochs per source \( e_i = w_i D / U_i \); keep important sources at roughly 4 or fewer.
> - Mixtures are chosen by small-model ablations or regressions over many tiny runs (DoReMi, RegMix), not intuition.
> - The LR-decay (annealing / mid-training) phase gets the best data: Llama 3 8B gained 24 GSM8K points from a 40M-token anneal.

### Check yourself
- A source has 0.4T unique tokens and gets 8% of a 12T-token run. How many epochs is that? :: \( 0.08 \times 12 / 0.4 = 2.4 \) epochs, within the useful range.
- Why do labs put their best data into the learning-rate decay phase? :: The loss drops sharply as the LR decays, and data seen then has a disproportionate effect on the final model; early data is partly overwritten.
- How does RegMix choose a mixture? :: Train many tiny models on random mixtures, fit a regression from mixture weights to validation loss, and pick the mixture the regression predicts is best.
- How can annealing be used to evaluate a new dataset cheaply? :: Take a partly trained checkpoint, anneal it briefly on a mix containing the candidate data, and measure the benchmark change versus a control anneal.
- Why can annealing on benchmark-style data mislead? :: It improves format familiarity and can contaminate, so base-model few-shot scores overstate general capability.

### Flashcards
- Epochs per source :: \( e_i = w_i D / U_i \): mixture weight times total tokens over unique tokens of that source.
- Llama 3 data mix :: Roughly 50% general knowledge, 25% math and reasoning, 17% code, 8% multilingual.
- Annealing (mid-training) :: Final phase where LR decays to ~0 on upsampled high-quality data; Llama 3 used the last 40M tokens.
- DoReMi (2023) :: Proxy model trained with group DRO reweights domains by excess loss over a reference model; weights reused for the big run.
- RegMix (2024) :: Regress validation loss on mixture weights from many tiny runs, then pick the predicted optimum.
- Qwen3 pretraining stages :: S1 general (30T+ tokens, 4K), S2 reasoning (~5T, more STEM/code/synthetic, faster decay), S3 long context (32K).
- OLMo 2 souping :: Several anneals on Dolmino Mix with different data orders, then weight-averaged.
- Microanneal :: A short, cheap anneal on a candidate data source to measure its value before full mid-training.

# Modern architecture choices: the converged recipe
<!-- mins: 18 | tags: architecture, RMSNorm, SwiGLU, RoPE, GQA, QK-norm, tied embeddings -->

> [!TLDR]
> Almost every frontier LLM since 2023 is the same decoder-only transformer with a handful of upgrades over GPT-2: pre-norm RMSNorm, SwiGLU MLPs, rotary position embeddings (RoPE), grouped-query (or latent) attention, no bias terms, QK-norm in newer models, and tied embeddings only in small models. Each change fixes a specific problem in stability, quality or inference cost.

> [!DEF] Decoder-only transformer
> The neural-network architecture behind GPT-style LLMs: a stack of identical blocks, each combining causal self-attention (each token can look only at earlier tokens) with a small feed-forward network (MLP), trained to predict the next token.

> [!DEF] Pre-norm
> A transformer block layout in which normalisation is applied to the input of each sublayer (attention or MLP) and the sublayer's output is added back to the un-normalised input: \( h = x + F(\text{Norm}(x)) \). The older post-norm layout normalised after the addition instead.

> [!DEF] Rotary position embedding (RoPE)
> A way of telling attention where tokens are: before computing attention scores, each query and key vector is rotated, pair of channels by pair of channels, by angles proportional to the token's position, so the score between two tokens depends only on how far apart they are.

> [!DEF] Grouped-query attention (GQA)
> A variant of multi-head attention in which several query heads share one key head and one value head, so far fewer keys and values must be stored per token at inference, with quality close to giving every head its own.
> *Example:* Llama 3 8B has 32 query heads but only 8 key/value heads, a 4× smaller KV cache.

## The problem

> [!DEF] Key-value cache (KV cache)
> Memory kept during text generation that stores every past token's attention keys and values for every layer, so each new token only computes its own keys and values instead of recomputing the whole prefix. Its size grows linearly with context length and batch size.

GPT-2 (2019) used post-LayerNorm variants, GELU MLPs, learned absolute positions and full multi-head attention with biases. Scale that to 400B parameters and 128K context and you hit three walls: training becomes unstable, quality per FLOP is left on the table, and the KV cache at inference becomes enormous.

The modern recipe is the community's answer, arrived at by ablations across many labs. Knowing why each piece is there lets you read any architecture table in seconds.

## The intuition

```diagram
{"type":"stack","title":"A Llama-style block (Llama 3, Qwen3, OLMo 2 family)","layers":[
 {"label":"h + SwiGLU(RMSNorm(h))","sub":"residual","tag":"out"},
 {"label":"SwiGLU: (SiLU(xW_gate) ⊙ xW_up) W_down","sub":"no biases"},
 {"label":"RMSNorm","sub":"learned gain only"},
 {"label":"h = x + Attn(RMSNorm(x))","sub":"residual","hl":true},
 {"label":"GQA attention: RoPE on q, k; QK-norm","sub":"n_kv < n_heads"},
 {"label":"RMSNorm","tag":"in"}],
 "side":[{"label":"MLP sublayer","from":0,"to":2},{"label":"Attention sublayer","from":3,"to":5}]}
```

```diagram
{"type":"compare","title":"GPT-2 (2019) vs Llama 3 (2024)","cols":[
 {"title":"GPT-2","points":["LayerNorm with bias","GELU MLP, 4× width","Learned absolute positions","Multi-head attention, every head has K and V","Biases in every linear layer","Tied input/output embeddings"],"verdict":"Fine at 1.5B"},
 {"title":"Llama 3","points":["Pre-norm RMSNorm","SwiGLU MLP, 3.5× width","RoPE, base 500,000","GQA: 8 KV heads shared by 32-128 query heads","No biases","Untied embeddings (8B+)"],"verdict":"Stable at 405B, cheap KV cache","hl":true}]}
```

> [!ANALOGY]
> A car platform. Every manufacturer now shares the same chassis layout (front engine, unibody, disc brakes) because decades of crash tests converged on it. Differences are in the engine (attention variant, MoE) and the tuning. The transformer block is the chassis.

## How it works

**Pre-norm.** Normalise the input of each sublayer, not the output: \( h = x + F(\text{Norm}(x)) \). The residual stream is an unnormalised highway, so gradients reach early layers directly and training needs less warmup (Xiong et al., "On Layer Normalization in the Transformer Architecture", 2020).

> [!DEF] Root-mean-square normalisation (RMSNorm)
> A normalisation layer that divides each token's vector by the root-mean-square of its entries and then multiplies by a learned per-channel gain. Unlike LayerNorm it does not subtract the mean and has no bias.

**RMSNorm** (Zhang and Sennrich, 2019) drops LayerNorm's mean-centering and bias:

$$
\text{RMSNorm}(x) = \frac{x}{\sqrt{\frac{1}{d}\sum_{j=1}^{d} x_j^2 + \epsilon}} \odot g
$$

\( x \in \mathbb{R}^d \) is one token's vector, \( \epsilon \) a small constant for numerical safety, \( g \) a learned per-channel gain, \( \odot \) elementwise product. It is cheaper and works as well.

> [!DEF] SwiGLU
> A gated feed-forward (MLP) layer: the input goes through two parallel linear projections, one is passed through the SiLU activation and used to scale the other elementwise, and a third projection maps the result back to model width.

**SwiGLU** (Shazeer, "GLU Variants Improve Transformer", 2020): a gated MLP.

$$
\text{SwiGLU}(x) = \big(\text{SiLU}(x W_g) \odot x W_u\big) W_d, \qquad \text{SiLU}(z) = z\,\sigma(z)
$$

\( W_g, W_u \in \mathbb{R}^{d \times f} \) are the gate and up projections, \( W_d \in \mathbb{R}^{f \times d} \) the down projection, \( \sigma \) the sigmoid. Three matrices instead of two, so to keep parameters equal to a \( 4d \) GELU MLP the hidden width is \( f = \tfrac{8}{3}d \); Llama 3 8B uses \( f = 14{,}336 = 3.5d \).

**RoPE** (Su et al., 2021) encodes position by rotating each pair of query/key channels by an angle proportional to position:

$$
\theta_i = b^{-2i/d_h}, \qquad \langle R_m q,\, R_n k \rangle = \langle q,\, R_{n-m} k \rangle
$$

\( d_h \) is the head dimension, \( i = 0,\dots,d_h/2-1 \) indexes channel pairs, \( b \) is the base (10,000 originally; 500,000 in Llama 3; 1,000,000 in Qwen3), and \( R_m \) rotates pair \( i \) by angle \( m\theta_i \). The identity says the attention score depends only on the **relative** offset \( n - m \). Nothing is learned and nothing is added to the residual stream.

**GQA** (Ainslie et al., 2023): \( n_h \) query heads share \( n_{kv} \) key/value heads (\( n_{kv} = 1 \) is multi-query attention, Shazeer 2019). The KV cache per token becomes:

$$
M_{\text{KV}} = 2 \cdot L \cdot n_{kv} \cdot d_h \cdot \text{bytes}
$$

The 2 counts keys and values, \( L \) is layers, \( d_h \) head dimension. Quality is close to full multi-head attention; cache size drops by \( n_h / n_{kv} \).

**No biases.** PaLM (2022) removed biases from dense layers and norms, reporting better stability at scale. Almost everyone followed.

**QK-norm.** Apply RMSNorm to queries and keys before the dot product so attention logits cannot grow without bound (Dehghani et al., ViT-22B, 2023). Used in OLMo 2, Qwen3 and Gemma 3 (stability lesson).

**Tied embeddings.** Sharing the input embedding and output projection saves \( Vd \) parameters. Worth it for small models (Gemma, Llama 3.2 1B/3B, small Qwen models), negligible for big ones, which keep them untied.

> [!KEY]
> Each modern choice answers one question: **stability** (pre-norm, RMSNorm, no biases, QK-norm), **quality per FLOP** (SwiGLU), **length generalisation without learned positions** (RoPE), **inference memory** (GQA/MLA), **parameter budget in small models** (tied embeddings).

## Worked example: Llama 3 8B, end to end

Config: \( d = 4096 \), \( L = 32 \), \( n_h = 32 \), \( n_{kv} = 8 \), \( d_h = 128 \), \( f = 14{,}336 \), \( V = 128{,}256 \), untied.

- Attention weights per layer: \( W_q, W_o \): \( 2 \times 4096^2 = 33.6 \)M; \( W_k, W_v \): \( 2 \times 4096 \times 1024 = 8.4 \)M. Total 41.9M.
- SwiGLU per layer: \( 3 \times 4096 \times 14{,}336 = 176.2 \)M. The MLP is about 81% of block parameters.
- 32 layers: \( 32 \times 218.1\text{M} \approx 6.98 \)B, plus embeddings \( 2 \times 525\text{M} \) gives about 8.03B.
- KV cache, BF16: \( 2 \times 32 \times 8 \times 128 \times 2 = 131{,}072 \) bytes = 128 KiB per token. At 128K tokens that is 16 GiB per sequence. Full MHA (32 KV heads) would need 64 GiB; MQA 2 GiB.

That 4× cache saving is why GQA became universal: it directly multiplies the batch size a server can hold.

## In code

> [!TRY] RMSNorm, SwiGLU, RoPE and GQA in NumPy
> Verifies RoPE's relative-position property and prints KV-cache sizes for attention variants.
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
>
> def rmsnorm(x, g, eps=1e-6):                        # x: (T, d)
>     return x / np.sqrt((x ** 2).mean(-1, keepdims=True) + eps) * g
>
> def swiglu(x, Wg, Wu, Wd):                          # x: (T, d) -> (T, d)
>     a = x @ Wg
>     return (a / (1 + np.exp(-a)) * (x @ Wu)) @ Wd   # SiLU(a) * up, then down
>
> def rope(x, pos, base=500_000.0):                   # x: (T, d_h), pos: (T,)
>     d_h = x.shape[-1]
>     theta = base ** (-np.arange(0, d_h, 2) / d_h)    # (d_h/2,) one frequency per channel pair
>     ang = pos[:, None] * theta[None, :]              # (T, d_h/2)
>     c, s = np.cos(ang), np.sin(ang)
>     x1, x2 = x[:, 0::2], x[:, 1::2]
>     out = np.empty_like(x)
>     out[:, 0::2], out[:, 1::2] = x1 * c - x2 * s, x1 * s + x2 * c
>     return out
>
> d, f, T = 64, 172, 5
> x = rng.normal(size=(T, d))
> h = rmsnorm(x, np.ones(d))
> print("RMS after norm:", np.round(np.sqrt((h ** 2).mean(-1)), 3))
> y = swiglu(h, *(rng.normal(0, d ** -0.5, s) for s in [(d, f), (d, f), (f, d)]))
> print("SwiGLU out shape:", y.shape)
>
> q, k = rng.normal(size=(1, 128)), rng.normal(size=(1, 128))
> for m, n in [(3, 10), (103, 110), (5003, 5010)]:     # same offset n - m = 7
>     score = (rope(q, np.array([m])) @ rope(k, np.array([n])).T).item()
>     print(f"positions ({m},{n}) score {score:.6f}")   # identical: only the offset matters
>
> n_h, n_kv, d_h, L = 32, 8, 128, 32                  # Llama 3 8B
> Q = rng.normal(size=(n_h, T, d_h)); K = rng.normal(size=(n_kv, T, d_h))
> K_shared = np.repeat(K, n_h // n_kv, axis=0)        # (n_h, T, d_h): 4 query heads share each KV head
> print("GQA scores shape:", (Q @ K_shared.transpose(0, 2, 1)).shape)
> for name, kv in [("MHA", 32), ("GQA-8", 8), ("MQA", 1)]:
>     per_tok = 2 * L * kv * d_h * 2                  # K and V, bf16
>     print(f"{name:6s} {per_tok / 1024:6.0f} KiB/token  {per_tok * 131072 / 2**30:5.1f} GiB at 128K")
> ```

> [!PITFALL]
> "Pre-norm" does not mean "no final norm". Pre-norm models need a final RMSNorm before the output projection, because the residual stream itself is never normalised and its scale grows with depth. Forgetting it, or putting RoPE on values as well as queries and keys, are classic from-scratch bugs that train but underperform.

> [!DEEP] The frontier beyond the converged block
> **Norm placement is still moving.** Gemma 2/3 use both pre- and post-sublayer norms ("sandwich" norm). OLMo 2 (2024) moved to normalising sublayer **outputs**, \( h = x + \text{RMSNorm}(F(x)) \), plus QK-norm, and reported it was more stable than pre-norm at 7B-13B. The underlying problem in every variant is uncontrolled growth of activations in the residual stream.
>
> **Attention variants for cheap inference.** Multi-head latent attention (DeepSeek-V2, 2024; used in V3, Kimi K2) caches one compressed latent per token (512 dimensions plus a 64-dimension decoupled RoPE key in DeepSeek-V3) and up-projects it to per-head keys and values, beating GQA on cache size at similar quality. Sliding-window attention (in every layer of Mistral 7B, 2023) or sliding-window layers interleaved with global ones (Gemma 3's 5 local : 1 global with 1,024-token windows) cut long-context cost.
>
> **Hybrids and sparse attention.** Linear-attention or state-space layers mixed with a minority of full attention layers (MiniMax-01, January 2025; Qwen3-Next, September 2025, with Gated DeltaNet layers) and learned sparse attention (DeepSeek-V3.2's DeepSeek Sparse Attention, September 2025) target million-token contexts. These are the active research edge in 2026, not yet the universal default.
>
> **Position tricks.** Removing RoPE from some layers (NoPE every 4th layer in SmolLM3, 2025) or using partial RoPE (only some channels rotated) helps long-context extrapolation.
>
> **Width and depth.** For a fixed parameter count, performance is fairly flat across reasonable aspect ratios (Kaplan et al., 2020), so shapes are often chosen for hardware: dimensions divisible by 128 for tensor cores, head dimension 128, layer counts divisible by the pipeline stages.
>
> **MoE** replaces the dense SwiGLU with many expert SwiGLUs and a router; it has its own lesson.

> [!REMEMBER]
> - The block: \( h = x + \text{Attn}(\text{RMSNorm}(x)) \), \( \text{out} = h + \text{SwiGLU}(\text{RMSNorm}(h)) \), RoPE on q and k, GQA, no biases.
> - KV cache per token \( = 2 L n_{kv} d_h \times \) bytes: Llama 3 8B is 128 KiB/token in BF16, 16 GiB at 128K.
> - Each choice fixes something specific: stability, quality per FLOP, relative positions, inference memory, small-model parameter budget.

### Check yourself
- Why does pre-norm train more stably than post-norm? :: The residual path stays an identity highway, so gradients flow directly to early layers and the network is less sensitive to warmup and depth.
- Why is SwiGLU's hidden width about \( \tfrac{8}{3}d \) rather than \( 4d \)? :: It has three weight matrices instead of two, so \( 3df = 2d \cdot 4d \) gives \( f = 8d/3 \) at equal parameters.
- What property makes RoPE a relative position encoding? :: Rotating q by \( m\theta \) and k by \( n\theta \) makes their dot product depend only on \( n - m \).
- Llama 3 70B has 80 layers, 8 KV heads, head dim 128. KV cache per token in BF16? :: \( 2 \times 80 \times 8 \times 128 \times 2 = 327{,}680 \) bytes, about 320 KiB.
- When should you tie input and output embeddings? :: In small models where \( Vd \) is a large share of parameters; big models untie because the saving is negligible.

### Flashcards
- RMSNorm :: \( x / \sqrt{\text{mean}(x^2) + \epsilon} \odot g \): LayerNorm without mean-centering or bias.
- SwiGLU :: \( (\text{SiLU}(xW_g) \odot xW_u)W_d \); three matrices; width \( \approx 8d/3 \) to match a 4d GELU MLP.
- RoPE :: Rotate each q/k channel pair by \( m\theta_i \), \( \theta_i = b^{-2i/d_h} \); scores depend only on relative position.
- GQA :: Groups of query heads share one K/V head; cache shrinks by \( n_h/n_{kv} \) with near-MHA quality.
- KV cache per token :: \( 2 \cdot L \cdot n_{kv} \cdot d_h \cdot \) bytes per element.
- QK-norm :: RMSNorm on queries and keys before the dot product; caps attention-logit growth (OLMo 2, Qwen3, Gemma 3).
- Why no biases :: PaLM (2022) found removing biases improves large-scale training stability at no quality cost.
- MLA :: DeepSeek's multi-head latent attention: cache a compressed latent per token and up-project to keys and values.

# Initialisation and μP: making hyperparameters transfer
<!-- mins: 16 | tags: initialization, muP, hyperparameter transfer, Tensor Programs, residual scaling -->

> [!TLDR]
> You cannot afford to tune the learning rate on a 400B model, so you tune on a small proxy and transfer. Under the standard parametrisation the best learning rate drifts as width grows, so the transfer fails. μP (maximal update parametrisation) rescales initialisation, learning rates and output multipliers with width so that the optimal hyperparameters of a 40M-parameter proxy stay optimal at billions of parameters.

> [!DEF] Hyperparameter
> A training setting chosen by the engineer rather than learned by gradient descent, such as the learning rate, batch size, initialisation scale or weight decay.

> [!DEF] Parametrisation
> The set of rules that says, for each kind of weight matrix, how its initial random values, its learning rate and any fixed multipliers in the forward pass should scale with model width. The usual default is called the standard parametrisation (SP).

> [!DEF] Maximal update parametrisation (μP)
> A parametrisation, derived by Greg Yang and colleagues, that scales initialisation, per-layer learning rates and output multipliers with width so that each training step changes every layer's outputs by a width-independent amount; as a result, the best hyperparameters found on a small model stay best on a wide one.

> [!DEF] Hyperparameter transfer (μTransfer)
> Tuning hyperparameters on a cheap small proxy model and reusing them, unchanged or rescaled by known rules, on the expensive large model.

## The problem

The learning rate is the most important hyperparameter, and its optimum depends on model width. If you tune at width 512 and train at width 8192 with the same LR, Adam's updates to hidden layers are relatively 16× more aggressive. The big run diverges or you pick a timid LR and waste compute.

Labs handle this either by **μP-style parametrisations** that make the optimum width-invariant, or by **fitting hyperparameter scaling laws** across many small runs. Both start with understanding initialisation.

## The intuition

Every layer should pass on signals of roughly the same size, and every training step should change each layer's output by roughly the same relative amount, no matter how wide the network is. Initialisation controls the first; per-layer learning-rate scaling controls the second.

> [!ANALOGY]
> Seasoning a recipe for 4 people vs 400. You do not multiply the salt by 100 blindly (some ingredients scale linearly, some do not), and you do not keep it fixed either. μP is the conversion table that tells you how each ingredient scales so the dish tastes the same at any size.

```diagram
{"type":"compare","title":"Standard parametrisation vs μP when width grows 16×","cols":[
 {"title":"Standard (SP)","points":["Init std ∝ 1/√fan_in","One global Adam LR","Hidden-layer update size grows ∝ width","Optimal LR shifts down as width grows","Proxy-tuned LR fails at scale"],"verdict":"Re-tune at every size"},
 {"title":"μP (Yang et al., 2022)","points":["Init std ∝ 1/√fan_in (hidden)","Hidden-layer Adam LR ∝ 1/width","Output logits multiplied by 1/width","Attention scores use 1/d_h instead of 1/√d_h","Optimal LR stable across widths"],"verdict":"Tune once on a proxy","hl":true}]}
```

## How it works

### Initialisation: keep signals O(1)

> [!DEF] Fan-in
> The number of inputs feeding each output unit of a layer; for a linear layer mapping k features to n features, the fan-in is k.

For \( y = Wx \) with \( W \in \mathbb{R}^{n \times k} \), independent zero-mean entries and inputs of variance \( v_x \):

$$
\operatorname{Var}(y_j) = k \cdot \operatorname{Var}(W_{jl}) \cdot v_x \quad\Rightarrow\quad \sigma_W = \frac{1}{\sqrt{k}}
$$

\( k \) is the fan-in (input dimension) and \( \sigma_W \) the init standard deviation that keeps output variance equal to input variance. With ReLU-family activations, He init uses \( \sqrt{2/k} \).

Practical LLM defaults: GPT-2 used \( \sigma = 0.02 \) everywhere (about \( 1/\sqrt{2500} \)), and scaled the output projections of each residual branch by \( 1/\sqrt{2L} \) so the residual stream's variance does not grow with the \( 2L \) branches added to it. OLMo 2 (2024) switched back to a plain \( \sigma = 0.02 \) for all parameters and found it more stable than its earlier scaled scheme.

### μP: keep updates O(1)

Adam normalises gradients, so each weight moves by about \( \eta \) per step. For a hidden weight matrix with fan-in \( k \), an update \( \Delta W \) whose entries are \( \approx \eta \) and are correlated with the input (as gradients are) changes the output by:

$$
\Delta y = \Delta W\, x \;\sim\; \eta \cdot k \quad\Rightarrow\quad \eta_{\text{hidden}} \propto \frac{1}{k}
$$

so the output change grows linearly with width unless the LR shrinks as \( 1/\text{width} \). That is the core of μP for Adam ("Tensor Programs V: Tuning Large Neural Networks via Zero-Shot Hyperparameter Transfer", Yang et al., 2022). The rules, with width multiplier \( m = d/d_{\text{base}} \):

```diagram
{"type":"matrix","title":"μP rules for Adam (width multiplier m)","rows":["Embedding","Hidden matrices","Output (unembedding)","Attention logits"],"cols":["Init std","Adam LR","Forward multiplier"],
 "values":[["const","const","1"],["∝ 1/√fan_in","∝ 1/m","1"],["const or 0","const","1/m on logits"],["-","-","1/d_h (not 1/√d_h)"]],
 "hl":[[1,1],[2,2]],
 "caption":"Highlighted: the two rules that do most of the work. Hidden LR shrinks with width; logits are scaled down so the output layer does not dominate."}
```

Yang et al. tuned a 40M-parameter proxy and transferred to GPT-3 6.7B, outperforming the published 6.7B numbers at a tuning cost of about 7% of one pretraining run.

**Depth.** μP is about width. Scaling depth needs extra rules, typically multiplying each residual branch by \( 1/\sqrt{L} \) or \( 1/L \) (depth-μP: Yang et al. 2023; Bordelon et al. 2023; CompleteP, Dey et al., 2025).

> [!KEY]
> Initialisation keeps **forward signals** the same size at any width; μP keeps **per-step changes** the same size at any width. Only with both does "best LR at 40M parameters" mean anything at 40B.

## Worked example: transferring a tuned proxy

You tune a proxy at \( d_{\text{base}} = 256 \) and find a best Adam LR of \( 1\times10^{-2} \). The target has \( d = 4096 \), so \( m = 16 \).

| Parameter group | Proxy (d = 256) | Target (d = 4096) |
|---|---|---|
| Embedding LR | \( 1\times10^{-2} \) | \( 1\times10^{-2} \) |
| Hidden matrix LR | \( 1\times10^{-2} \) | \( 1\times10^{-2}/16 = 6.25\times10^{-4} \) |
| Hidden init std (fan-in) | \( 1/\sqrt{256} = 0.0625 \) | \( 1/\sqrt{4096} = 0.0156 \) |
| Logit multiplier | 1 | 1/16 |

Under SP you would have used \( 10^{-2} \) for every layer of the big model, 16× too aggressive for the hidden matrices, which is the classic "the proxy LR diverged at scale".

## In code

> [!TRY] A coordinate check: does one update change the output by the same amount at every width?
> NumPy. One sign-like Adam step on a hidden layer. Under SP the relative output change grows with width; under μP it stays flat. This is the "coord check" the μP authors recommend before trusting a parametrisation.
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
>
> def relative_change(width, lr):
>     x = rng.normal(size=(64, width))                        # (B, d) activations entering the layer
>     W = rng.normal(0, 1 / np.sqrt(width), (width, width))   # fan-in init keeps outputs O(1)
>     y = x @ W                                               # (B, d)
>     target = rng.normal(size=y.shape)
>     grad = x.T @ (y - target) / len(x)                      # dL/dW for 0.5*||y - t||^2
>     W_new = W - lr * np.sign(grad)                          # first Adam step is about lr * sign(grad)
>     return np.abs(x @ W_new - y).mean() / np.abs(y).mean()
>
> base_width, base_lr = 128, 1e-3
> print(" width   SP rel. change   muP rel. change")
> for width in [128, 256, 512, 1024, 2048]:
>     sp = relative_change(width, base_lr)                        # same LR at every width
>     mup = relative_change(width, base_lr * base_width / width)  # LR scaled by 1/m
>     print(f"{width:6d}   {sp:14.4f}   {mup:15.4f}")
>
> def residual_rms(L, scale):                                     # residual stream growth with depth
>     h = rng.normal(size=(256,))
>     for _ in range(2 * L):                                      # attention + MLP branch per layer
>         h = h + scale * rng.normal(size=256)
>     return np.sqrt((h ** 2).mean())
> for L in [8, 32, 128]:
>     print(f"L={L:4d}: residual RMS plain {residual_rms(L, 1.0):6.2f}, with 1/sqrt(2L) {residual_rms(L, 1 / np.sqrt(2 * L)):5.2f}")
> ```
> The SP column grows roughly linearly with width; the μP column stays roughly constant. The second part shows why GPT-2 scaled residual branches by \( 1/\sqrt{2L} \).

> [!PITFALL]
> μP transfers the **learning rate and init scales across width**, not everything. Batch size, schedule length, weight decay and the number of training tokens still interact with the optimum, and transfer across depth needs depth-μP. Many "μP did not work for us" stories are a missing rule (e.g. forgetting the 1/m logit multiplier or the 1/d_h attention scaling) that a coordinate check would have caught.

> [!DEEP] How labs actually set hyperparameters in 2024-26
> **Hyperparameter scaling laws.** Instead of μP, DeepSeek LLM (January 2024) ran grids of small runs and fitted the optimal LR and batch size as power laws of compute: \( \eta_{\text{opt}} = 0.3118\,C^{-0.125} \) and \( B_{\text{opt}} = 0.2920\,C^{0.3271} \) (C in FLOPs, B in tokens). Optimal LR falls and optimal batch grows as compute grows. Many labs combine this with a standard parametrisation.
>
> **μP in practice.** Cerebras-GPT (2023) and MiniCPM (2024) used μP openly. Meta described a "MetaP" technique for setting per-layer learning rates and init scales that transfer across widths, depths and token counts in the Llama 4 release (April 2025), without full details. Muon-family optimisers (optimiser lesson) bake a shape-dependent update scale into the optimiser itself, which achieves some of μP's goals automatically.
>
> **Variants.** u-μP (Graphcore, 2024) combines μP with unit scaling so activations sit near 1, which also suits FP8. Depth-μP and CompleteP (Cerebras, 2025) extend transfer to depth.
>
> **Weight decay matters for transfer.** With AdamW, the effective timescale of weight decay is \( 1/(\eta\lambda) \) steps; if you scale \( \eta \) by \( 1/m \) you may need to scale \( \lambda \) to keep that timescale, an active research topic (e.g. Wang and Aitchison, 2024).
>
> **Embedding scale.** Gemma multiplies input embeddings by \( \sqrt{d} \) so their scale matches the residual stream under small init; OLMo 2 removed weight decay from embeddings because it shrank their norm too far. Small details like these explain a lot of "same architecture, different stability".
>
> **Zero init.** Initialising each residual branch's output projection to zero makes every block start as the identity (used in several open codebases and in Muon speedruns); μP also allows a zero-initialised output layer.

> [!REMEMBER]
> - Init std \( \approx 1/\sqrt{\text{fan-in}} \) keeps forward signals stable; scale residual branches (GPT-2: \( 1/\sqrt{2L} \)) or keep a simple 0.02 init with good norms (OLMo 2).
> - μP for Adam: hidden-layer LR \( \propto 1/\text{width} \), logits \( \times 1/m \), attention \( 1/d_h \); tune once on a proxy.
> - Alternative: fit LR and batch size as power laws of compute (DeepSeek LLM, 2024).

### Check yourself
- Why does the optimal Adam learning rate drift down as width grows under the standard parametrisation? :: Adam moves each weight by about η, and a hidden layer's output change sums k such correlated contributions, so the effective update grows with width.
- What three μP changes matter most for Adam? :: Hidden-matrix LR scaled by 1/m, output logits multiplied by 1/m, and attention scores scaled by \( 1/d_h \).
- What is a coordinate check? :: Measure activation and update sizes across several widths for a few steps; under a correct parametrisation they stay flat.
- Why did GPT-2 scale residual output projections by \( 1/\sqrt{2L} \)? :: Each of the 2L branches adds variance to the residual stream; the scaling keeps the total variance independent of depth.

### Flashcards
- Variance-preserving init :: \( \sigma_W = 1/\sqrt{\text{fan-in}} \) (He: \( \sqrt{2/\text{fan-in}} \) for ReLU).
- μP (Tensor Programs V, 2022) :: Parametrisation in which optimal hyperparameters are width-invariant, enabling tuning on a small proxy (μTransfer).
- μP Adam hidden LR :: \( \eta \propto 1/m \), with m = width / base width.
- μTransfer headline :: 40M proxy tuned, transferred to GPT-3 6.7B, beat published numbers at ~7% of the pretraining cost.
- DeepSeek LLM hyperparameter laws :: \( \eta_{\text{opt}} = 0.3118\,C^{-0.125} \), \( B_{\text{opt}} = 0.2920\,C^{0.3271} \).
- OLMo 2 init :: All parameters N(0, 0.02); found more stable than scaled init.
- Depth transfer :: Needs residual-branch scaling (depth-μP, CompleteP); μP alone covers width.


# Optimisers and learning-rate schedules: AdamW, WSD, batch size, Muon
<!-- mins: 18 | tags: AdamW, warmup, cosine, WSD, batch size, critical batch, Muon -->

> [!TLDR]
> Frontier pretraining still mostly runs AdamW with \( \beta_2 = 0.95 \), weight decay 0.1, gradient clipping at 1.0, a short warmup, and either cosine decay or warmup-stable-decay (WSD). WSD has become the favourite because you can stop, branch and anneal at any point. Batch size is ramped up early and kept near the critical batch size. Muon, which orthogonalises each matrix update, went from a speedrun trick (2024) to the optimiser of several trillion-parameter models (2025-26).

> [!DEF] AdamW
> The default optimiser for LLM training: Adam, which scales each parameter's step by running averages of its recent gradients and squared gradients, plus weight decay applied directly to the weights rather than mixed into the gradient ("decoupled" weight decay).

> [!DEF] Weight decay
> A term in the update rule that shrinks every weight slightly towards zero at each step (by a fraction proportional to the learning rate times a coefficient λ, typically 0.1), which keeps weight norms in check.

> [!DEF] Learning-rate schedule
> A rule that sets the learning rate as a function of the training step, typically a short ramp up from near zero (warmup), a high plateau or slow decline, and a final decay towards zero.

> [!DEF] Muon
> An optimiser for 2-D weight matrices that keeps a momentum matrix and, before each step, replaces it with the closest matrix whose every direction has equal strength (an "orthogonalised" update), so weak but useful update directions are not drowned out by dominant ones.

## The problem

You have the architecture and data. Now every one of trillions of updates is decided by the optimiser and the learning rate at that step. Too high and the run spikes or diverges; too low and you waste months. The schedule also decides whether you can extend the run, branch off a cheaper model, or anneal on new data later.

## The intuition

> [!ANALOGY]
> Driving to an unknown address. Warmup is pulling out of the driveway slowly while your mirrors adjust (Adam's statistics are not yet reliable). The stable phase is the motorway at cruising speed: fast progress, a bit of weaving. The decay is the final slow approach where you can finally park precisely. WSD lets you choose the exit late; cosine commits to the destination at the start.

```diagram
{"type":"plot","title":"Learning-rate schedules (fraction of peak vs fraction of training)","x":[0,1],"y":[0,1.05],"xlabel":"fraction of training","ylabel":"LR / peak","series":[
 {"label":"cosine to 10%","fn":"x<0.02 ? x/0.02 : 0.1+0.45*(1+cos(PI*(x-0.02)/0.98))"},
 {"label":"WSD, linear decay last 20%","fn":"x<0.02 ? x/0.02 : (x<0.8 ? 1 : (1-x)/0.2)"},
 {"label":"WSD, 1-sqrt decay","fn":"x<0.02 ? x/0.02 : (x<0.8 ? 1 : 1-sqrt((x-0.8)/0.2))","style":"dashed"},
 {"label":"linear to zero","fn":"x<0.02 ? x/0.02 : (1-x)/0.98","style":"dashed"}],
 "marks":[{"x":0.8,"label":"decay starts"}],
 "caption":"WSD holds the peak for most of training, so any stable-phase checkpoint can be branched into a short decay; cosine's shape depends on the total length chosen in advance."}
```

## How it works

### AdamW

For each parameter with gradient \( g_t \) at step \( t \):

$$
m_t = \beta_1 m_{t-1} + (1-\beta_1) g_t, \qquad v_t = \beta_2 v_{t-1} + (1-\beta_2) g_t^2
$$

$$
\theta_t = \theta_{t-1} - \eta_t \left( \frac{m_t/(1-\beta_1^t)}{\sqrt{v_t/(1-\beta_2^t)} + \epsilon} + \lambda\, \theta_{t-1} \right)
$$

\( m_t \) is the momentum (moving average of gradients), \( v_t \) the moving average of squared gradients, the \( 1-\beta^t \) terms correct the bias from zero initialisation, \( \eta_t \) is the scheduled learning rate, \( \epsilon \) prevents division by zero, and \( \lambda \) is weight decay applied directly to the weights ("decoupled", Loshchilov and Hutter, 2019).

Typical LLM values: \( \beta_1 = 0.9 \), \( \beta_2 = 0.95 \) (lower than the 0.999 default, so \( v \) adapts faster when gradient scale changes and stale small \( v \) cannot cause huge steps), \( \epsilon = 10^{-8} \), \( \lambda = 0.1 \), global gradient-norm clipping at 1.0. Llama 2, DeepSeek-V3, SmolLM3 and Kimi K2 (for its non-Muon parameters) all sit in this neighbourhood.

### Warmup

> [!DEF] Warmup (learning-rate warmup)
> The opening phase of training in which the learning rate rises gradually, usually linearly, from near zero to its peak over a few hundred to a few thousand steps.

At step 1, Adam's update is roughly \( \eta \cdot \text{sign}(g) \) for every parameter regardless of how reliable the gradient is, and early gradients are large and change fast. Linear warmup over a few thousand steps (Llama 2: 2,000; Llama 3 405B: 8,000; DeepSeek-V3: 2,000; Kimi K2: 500) lets the second-moment estimates settle and the loss leave the steep initial region before full-size steps.

### Decay: cosine, WSD, linear-to-zero

> [!DEF] Warmup-stable-decay schedule (WSD)
> A learning-rate schedule with three phases: a short warmup, a long phase at constant peak learning rate, and a short final decay (often the last 10-20% of training). Because the long middle phase does not depend on the final length, any of its checkpoints can be branched into a decay.

- **Cosine** (the GPT-3 / Chinchilla default): \( \eta_t = \eta_{\min} + \tfrac12(\eta_{\max}-\eta_{\min})\big(1+\cos(\pi t/T)\big) \), usually to 10% of peak. Chinchilla showed the cosine length must match the actual run length; stopping a long cosine early gives a worse model.
- **WSD** (warmup-stable-decay; MiniCPM, Hu et al., 2024): constant peak, then a decay over the final ~10-20%. Hägele et al. ("Scaling Laws and Compute-Optimal Training Beyond Fixed Training Durations", 2024) showed a well-shaped cooldown (e.g. 1-sqrt) matches or beats cosine, and makes scaling-law sweeps cheap because one long stable run can be branched into decays at many lengths.
- **Linear to zero.** Bergsma et al. ("Straight to Zero", 2025) found linear decay all the way to zero beats cosine to 10% across many settings. OLMo 2 cut its cosine short and replaced the tail with a linear decay to zero during mid-training.

Real schedules from reports:

| Model | Peak LR | Shape |
|---|---|---|
| Llama 3 405B (2024) | \( 8\times10^{-5} \) | 8K-step warmup, cosine to \( 8\times10^{-7} \), then anneal to 0 |
| DeepSeek-V3 (2024) | \( 2.2\times10^{-4} \) | 2K warmup, constant to 10T tokens, cosine to \( 2.2\times10^{-5} \) over 4.3T, then two constant steps |
| Kimi K2 (2025) | \( 2\times10^{-4} \) | WSD: 500-step warmup, constant for 10T, cosine to \( 2\times10^{-5} \) over 5.5T |
| SmolLM3 (2025) | \( 2\times10^{-4} \) | WSD: 2,000 warmup, linear to 0 over final 10% |

### Batch size

> [!DEF] Critical batch size
> The batch size beyond which making batches bigger stops reducing the number of training steps proportionally, so the extra examples per step mostly waste compute. It is set by how noisy individual gradients are compared with the true average gradient.

The **critical batch size** (McCandlish et al., "An Empirical Model of Large-Batch Training", 2018) is roughly the gradient noise scale:

$$
B_{\text{crit}} \approx \frac{\operatorname{tr}(\Sigma)}{\lVert G \rVert^2}
$$

\( G \) is the true (full-data) gradient and \( \Sigma \) the per-example gradient covariance. Below \( B_{\text{crit}} \), doubling the batch nearly halves the steps needed (perfect data parallelism); above it, extra batch is mostly wasted compute. Because \( \lVert G \rVert \) shrinks as loss falls, \( B_{\text{crit}} \) grows during training, which justifies **batch ramps**: Llama 3 405B went 4M → 8M → 16M tokens (switching at 252M and 2.87T tokens); DeepSeek-V3 ramped 3,072 → 15,360 sequences over the first 469B tokens; Kimi K2 held 67M tokens.

When you change the batch, the LR should change too; for Adam a square-root rule (\( \eta \propto \sqrt{B} \)) is a common approximation (Malladi et al., 2022), though in practice labs re-fit.

### Muon

Muon ("MomentUm Orthogonalized by Newton-Schulz", Keller Jordan et al., December 2024) treats each 2-D weight matrix as a matrix. It keeps one momentum buffer \( M \) and replaces it by its nearest semi-orthogonal matrix before stepping:

$$
M = U S V^\top \;\Rightarrow\; O = U V^\top, \qquad W \leftarrow W - \eta\,\big(0.2\sqrt{\max(n_{\text{out}}, n_{\text{in}})}\; O + \lambda W\big)
$$

\( U S V^\top \) is the singular value decomposition, so \( O \) keeps the update's directions but sets every singular value to 1: rare directions get as much step as dominant ones. \( O \) is computed with five iterations of a Newton-Schulz polynomial, not an SVD. The \( 0.2\sqrt{\max(\cdot)} \) factor (Moonshot AI, "Muon is Scalable for LLM Training", February 2025) matches the update RMS to AdamW's so AdamW hyperparameters can be reused; embeddings, the output head and norm gains stay on AdamW.

```diagram
{"type":"compare","title":"AdamW vs Muon (2026 status)","cols":[
 {"title":"AdamW","points":["Per-coordinate adaptive steps","Two FP32 states (m, v) per parameter","Default in Llama 3, DeepSeek-V3, OLMo 2/3, SmolLM3","Decades of tooling and folklore"],"verdict":"Safe default"},
 {"title":"Muon / MuonClip","points":["Whole-matrix orthogonalised steps","One momentum state per parameter","~2× compute efficiency vs AdamW (Moonshot, 2025)","Kimi K2, GLM-4.5/5, DeepSeek-V4 trained with variants"],"verdict":"Fast-rising challenger","hl":true}]}
```

> [!KEY]
> Three knobs dominate: **peak LR** (set by sweeps or scaling laws), **schedule shape** (WSD/linear-to-zero beats a mis-sized cosine and keeps options open), and **batch size** (below the critical batch, ramped up as loss falls).

## Worked example: Kimi K2's schedule in steps

Kimi K2: 15.5T tokens at a global batch of 67M tokens.

- Steps: \( 15.5\times10^{12} / 67\times10^{6} \approx 231{,}000 \).
- Warmup: 500 steps = 0.2% of training.
- Stable phase: 10T tokens ≈ 149,000 steps (65% of tokens) at \( 2\times10^{-4} \).
- Decay: 5.5T tokens ≈ 82,000 steps (35%), cosine to \( 2\times10^{-5} \), then separate annealing and long-context stages.

Compare Llama 3 405B: about 15.6T tokens at mostly 16M tokens per step, so roughly a million steps; its cosine was defined over 1.2M steps. A 4× larger batch means 4× fewer optimiser steps, which is why trillion-parameter MoE runs push batch size as high as the critical batch allows.

## In code

> [!TRY] AdamW, Newton-Schulz orthogonalisation, and why the decay phase drops the loss
> NumPy. Part 1 checks that Newton-Schulz flattens singular values. Part 2 runs noisy SGD on a quadratic: a constant LR stalls at a noise floor; the decay removes the noise and the loss falls off a cliff, as in real WSD curves.
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
>
> def newton_schulz(G, steps=5):                       # Muon's orthogonaliser (Jordan et al., 2024)
>     a, b, c = 3.4445, -4.7750, 2.0315
>     X = G / (np.linalg.norm(G) + 1e-7)               # scale so singular values are <= 1
>     transpose = X.shape[0] > X.shape[1]
>     if transpose:
>         X = X.T
>     for _ in range(steps):
>         A = X @ X.T
>         X = a * X + (b * A + c * A @ A) @ X
>     return X.T if transpose else X
>
> M = rng.normal(size=(64, 32)) @ np.diag(np.logspace(0, -3, 32))     # ill-conditioned "momentum"
> print("singular values before:", np.round(np.linalg.svd(M, compute_uv=False)[[0, 8, 16, 31]], 4))
> print("after Newton-Schulz:   ", np.round(np.linalg.svd(newton_schulz(M), compute_uv=False)[[0, 8, 16, 31]], 3))
>
> def adamw_step(p, g, m, v, t, lr, b1=0.9, b2=0.95, eps=1e-8, wd=0.1):
>     m = b1 * m + (1 - b1) * g
>     v = b2 * v + (1 - b2) * g * g
>     mhat, vhat = m / (1 - b1 ** t), v / (1 - b2 ** t)
>     return p - lr * (mhat / (np.sqrt(vhat) + eps) + wd * p), m, v
> p, m, v = np.ones(3), np.zeros(3), np.zeros(3)
> p, m, v = adamw_step(p, np.array([1e-6, 1.0, -50.0]), m, v, 1, lr=1e-2)
> print("first AdamW step ~ lr*sign(g) regardless of |g|:", np.round(1 - p, 4))
>
> def schedule(kind, t, T, warm=0.02, decay=0.2):
>     if t < warm * T:
>         return t / (warm * T)
>     if kind == "constant":
>         return 1.0
>     if kind == "cosine":
>         return 0.1 + 0.45 * (1 + np.cos(np.pi * (t - warm * T) / (T - warm * T)))
>     return 1.0 if t < (1 - decay) * T else (T - t) / (decay * T)     # WSD
>
> h = np.logspace(0, -1, 50)                            # curvatures of a 50-dim quadratic
> def run(kind, T=4000, lr=0.5):
>     rng = np.random.default_rng(1)                    # identical gradient noise for every schedule
>     x, out = np.ones(50), {}
>     for t in range(T):
>         g = h * x + rng.normal(0, 0.3, 50)            # noisy gradient
>         x -= lr * schedule(kind, t, T) * g
>         if t + 1 in (2000, 3200, 4000):
>             out[t + 1] = 0.5 * np.sum(h * x ** 2)
>     return out
> for kind in ["constant", "cosine", "wsd"]:
>     r = run(kind)
>     print(f"{kind:9s} loss at 50%: {r[2000]:.4f}  80%: {r[3200]:.4f}  100%: {r[4000]:.4f}")
> ```
> Expect Newton-Schulz to squeeze singular values spanning more than 1,000× into roughly 0.25-1.2 (Muon deliberately accepts this approximate orthogonalisation; the tiniest directions grow the most). WSD matches the constant-LR run exactly until 80%, then falls off a cliff and ends level with cosine, which had been ahead all along.

> [!PITFALL]
> Changing the schedule length without changing the shape. If you planned a cosine over 1T tokens and decide at 600B to stop, the model at 600B is not "a 600B-token model": its LR is still high and its loss is well above what a properly decayed 600B run would reach. Compare checkpoints only after a decay, or use WSD and branch a short decay before evaluating.

> [!DEEP] What experts argue about
> **Why the decay helps.** In a noisy-quadratic or river-valley view, a constant LR makes the iterate fluctuate with variance proportional to \( \eta \); decaying \( \eta \) collapses that variance, and the loss drops by roughly the fluctuation amount. The progress along the valley is made during the stable phase. This is why WSD's cooldown can be short and why the cooldown shape (1-sqrt, linear) matters more than its exact length.
>
> **Weight decay is not regularisation here.** With one or few epochs there is little overfitting. Decoupled weight decay instead controls the norm of weights and the effective learning rate of normalised layers; at equilibrium a weight's norm depends on \( \sqrt{\eta/\lambda} \). This is why removing weight decay from embeddings (OLMo 2) or norm gains changes stability.
>
> **Adam's \( \epsilon \).** When gradients become tiny (e.g. in late training or for rarely used embeddings), \( \epsilon \) dominates the denominator and silently shrinks updates; OLMo 2 lowered it from \( 10^{-5} \) to \( 10^{-8} \) and reported better results.
>
> **Muon details that matter at scale.** Weight decay is essential for Muon at scale, otherwise weights and attention logits grow (Moonshot, 2025). Kimi K2's MuonClip adds QK-clip: after each step, if a head's maximum attention logit exceeds \( \tau = 100 \), its query and key weights are rescaled; K2 trained on 15.5T tokens with no loss spikes. GLM-5 reported a "Muon split" that orthogonalises MLA up-projections per head. In distributed training, orthogonalising a matrix requires its full gradient, so Muon needs an all-gather (or careful sharding) that AdamW does not.
>
> **Other optimisers.** Lion (sign-based, Google 2023), Sophia (2023), Shampoo and SOAP (preconditioned; a distributed Shampoo won the AlgoPerf 2024 external-tuning track) and schedule-free AdamW (Defazio et al., 2024, which needs no schedule length) all have advocates. As of late 2026, AdamW and Muon variants are the two that have shipped multiple frontier-scale models.
>
> **Batch-size warmup vs LR warmup.** Ramping the batch is partly a stability tool (small batches early mean more, smaller steps while the loss falls fast) and partly efficiency (big batches later keep thousands of GPUs busy).

> [!REMEMBER]
> - AdamW defaults for LLMs: \( \beta = (0.9, 0.95) \), \( \epsilon = 10^{-8} \), weight decay 0.1, clip 1.0, warmup ~0.2-1% of steps.
> - WSD (or linear-to-zero) beats a mis-sized cosine and lets you branch, extend and anneal; the loss drops mostly during the decay.
> - Muon orthogonalises each matrix's momentum (Newton-Schulz, 5 steps); by 2026 Kimi K2, GLM-4.5/5 and DeepSeek-V4 used Muon variants while most other published recipes stayed on AdamW.

### Check yourself
- Why do LLMs use \( \beta_2 = 0.95 \) rather than Adam's default 0.999? :: The second-moment estimate adapts faster, so when gradient scale jumps the denominator catches up before tiny stale values cause huge steps.
- Why is WSD convenient for scaling-law studies and continued training? :: The stable phase is independent of the final length, so one run can be branched into short decays at many token counts and extended later.
- What does the critical batch size tell you? :: Below it, larger batches cut steps almost proportionally; above it, extra batch wastes compute. It grows as loss falls, justifying batch ramps.
- What does Muon do to the momentum matrix and why? :: Replaces it with \( UV^\top \) (all singular values 1) via Newton-Schulz, so small but important update directions are not drowned by dominant ones.
- Kimi K2 trained 15.5T tokens at 67M tokens per batch. About how many steps? :: About 231,000.

### Flashcards
- AdamW LLM defaults :: \( \beta_1 = 0.9, \beta_2 = 0.95, \epsilon = 10^{-8} \), weight decay 0.1, gradient clip 1.0.
- WSD schedule :: Warmup, long constant peak, short decay (~10-20%) at the end; branchable and extendable (MiniCPM 2024).
- Cosine pitfall :: Its length must match the run; stopping a long cosine early gives a worse model than a properly sized one.
- Critical batch size :: \( B_{\text{crit}} \approx \operatorname{tr}(\Sigma)/\lVert G\rVert^2 \); grows as loss falls (McCandlish et al. 2018).
- Llama 3 405B batch ramp :: 4M → 8M tokens after 252M tokens → 16M after 2.87T tokens.
- Muon update :: Orthogonalised momentum \( UV^\top \) via 5 Newton-Schulz steps, scaled by \( 0.2\sqrt{\max(n_{out}, n_{in})} \); AdamW for embeddings, head, norms.
- MuonClip :: Muon + QK-clip (rescale W_q, W_k of heads whose max logit exceeds τ = 100); Kimi K2, 15.5T tokens, zero loss spikes.

# Training stability: loss spikes, z-loss, soft-capping, clipping and bf16
<!-- mins: 17 | tags: stability, loss spikes, z-loss, QK-norm, soft-capping, gradient clipping, bf16 -->

> [!TLDR]
> Large runs fail by loss spikes and divergence far more than by slow learning. The usual culprits are growing logits (in attention or the output layer), Adam taking huge steps when its statistics are stale, bad data, and low precision. The fixes are now standard: QK-norm or QK-clip, z-loss, logit soft-capping, gradient clipping, FP32 master weights and reductions, careful epsilon and weight decay, and a rollback-and-skip procedure when all else fails.

> [!DEF] Loss spike
> A sudden jump in training loss, often accompanied by a jump in gradient norm, after which the loss may recover within some steps or may never recover (divergence).

> [!DEF] Logit
> A raw, unnormalised score that a network feeds into a softmax to produce probabilities; in LLMs, both the output layer (one logit per vocabulary entry) and attention (one logit per query-key pair) produce logits.

> [!DEF] z-loss
> A small auxiliary penalty added to the training loss, proportional to the square of the log of the softmax normaliser (\( \log Z \), the log of the sum of exponentiated logits), which stops output logits drifting to huge values that break numerical precision.

> [!DEF] Gradient clipping
> A safeguard that rescales the whole gradient vector whenever its overall length (norm) exceeds a threshold, so no single step can be larger than that threshold allows; it keeps the gradient's direction unchanged.
> *Example:* with threshold 1.0, a gradient of norm 4.0 is multiplied by 0.25.

## The problem

A frontier run costs millions of dollars per week. A spike that takes the loss from 2.1 to 7 can waste days if it does not recover, and some never do. PaLM (2022) saw about 20 spikes during its 540B run; OLMo 2's early 7B runs had frequent spikes that would have made larger runs impossible.

Stability work is half detective work (which component blew up?) and half prevention (architectural and optimiser choices that keep magnitudes bounded).

## The intuition

Almost every instability is a magnitude running away. Logits are inputs to an exponential (softmax), so a weight that drifts larger can make attention suddenly one-hot or make the output distribution collapse, gradients explode, and Adam's normalised steps push further in the same direction. Stability tricks are bounds on magnitudes: normalise, penalise, cap, clip.

> [!ANALOGY]
> Audio feedback at a concert. A small increase in microphone gain is fine until the loop gain passes 1, then a screech appears suddenly. Engineers fix it with limiters (soft-capping), lower gain on specific channels (QK-norm), and a master volume cap (gradient clipping). You do not wait for the screech; you set the limiters before the show.

```diagram
{"type":"flow","title":"Loss-spike runbook","gap":[180,92],"nodes":[
 {"id":"s","label":"Spike detected","sub":"loss or grad-norm > 7σ","kind":"actor","col":0,"row":0},
 {"id":"d","label":"Inspect dashboards","sub":"per-layer norms, max logits","col":1,"row":0},
 {"id":"b","label":"Data culprit?","sub":"repeated n-grams, junk batch","col":2,"row":0},
 {"id":"r","label":"Roll back","sub":"checkpoint ~100+ steps before","col":2,"row":1,"hl":true},
 {"id":"k","label":"Skip batches","sub":"PaLM: 200-500","col":1,"row":1},
 {"id":"f","label":"Prevent recurrence","sub":"QK-norm, z-loss, lower LR","col":0,"row":1},
 {"id":"c","label":"Resume + watch","kind":"store","col":0,"row":2}],
 "edges":[{"from":"s","to":"d"},{"from":"d","to":"b"},{"from":"b","to":"r"},{"from":"r","to":"k"},{"from":"k","to":"f"},{"from":"f","to":"c"},{"from":"d","to":"f","style":"dashed","label":"if model-side"}],
 "caption":"Short spikes that self-recover are tolerated; persistent ones trigger rollback. The better the prevention, the less often anyone runs this loop."}
```

## How it works

### 1. Attention-logit growth → QK-norm / QK-clip

> [!DEF] Query-key normalisation (QK-norm)
> Applying a normalisation layer (usually RMSNorm) to each attention query and key vector before their dot product, so attention logits cannot grow without bound as the query and key weights grow.

If \( W_q \) and \( W_k \) grow, the logits \( q^\top k/\sqrt{d_h} \) grow quadratically, softmax becomes one-hot, and gradients through it vanish or spike. Wortsman et al. ("Small-scale proxies for large-scale Transformer training instabilities", 2023) reproduced this in small models at high LR and showed **QK-layernorm** fixes it. Kimi K2's alternative, **QK-clip**, rescales \( W_q, W_k \) after a step whenever a head's max logit exceeds \( \tau = 100 \).

### 2. Output-logit divergence → z-loss

The softmax is shift-invariant, so the log-partition \( \log Z \) can drift to large magnitudes without changing the loss, until precision breaks. PaLM's auxiliary **z-loss** pins it near zero:

$$
\mathcal{L}_z = 10^{-4} \cdot \big(\log Z\big)^2, \qquad Z = \sum_{j=1}^{V} e^{z_j}
$$

\( z_j \) are the output logits over the vocabulary \( V \). The \( 10^{-4} \) coefficient is PaLM's; OLMo 2 also uses z-loss.

### 3. Logit soft-capping

> [!DEF] Logit soft-capping
> A smooth limiter applied to logits, \( z \leftarrow c\tanh(z/c) \): values much smaller than the cap c pass through almost unchanged, while large values are squashed to stay between \( -c \) and \( +c \).

Gemma 2 (2024) bounded logits smoothly:

$$
z \leftarrow c \cdot \tanh(z / c)
$$

with \( c = 50 \) for attention logits and \( c = 30 \) for final logits. It is linear near zero and saturates at \( \pm c \). Gemma 3 (2025) replaced attention soft-capping with QK-norm, which is cheaper and compatible with FlashAttention-style kernels.

```diagram
{"type":"plot","title":"Soft-capping with c = 30","x":[-100,100],"y":[-60,60],"xlabel":"raw logit z","series":[
 {"label":"identity","fn":"x","style":"dashed"},
 {"label":"30·tanh(z/30)","fn":"30*tanh(x/30)"}],
 "marks":[{"y":30,"label":"+c"},{"y":-30,"label":"-c"}],
 "caption":"Small logits pass through unchanged; large ones are squashed, so no single logit can dominate the softmax."}
```

### 4. Gradient clipping

Rescale the global gradient when its norm exceeds a threshold \( c \) (almost always 1.0):

$$
g \leftarrow g \cdot \min\!\left(1, \frac{c}{\lVert g \rVert_2}\right)
$$

It limits single bad steps but cannot fix a model that is drifting; frequent clipping is a symptom to investigate.

### 5. Adam instability

When some parameters receive tiny gradients for a long time, their \( v \) shrinks; a sudden normal-sized gradient then produces a step of size \( \eta\, g/\sqrt{v} \gg \eta \). Molybog et al. ("A Theory on Adam Instability in Large-Scale Machine Learning", Meta, 2023) linked many spikes to this. Mitigations: \( \beta_2 = 0.95 \), small \( \epsilon \) chosen deliberately, lower LR, and update clipping.

### 6. Data

OLMo 2 traced many spikes to documents with long repeated n-gram sequences (e.g. the same token repeated hundreds of times) and filtered them out. PaLM's spikes were not reproducible when the same data was replayed from a different model state, which pointed at interactions between particular batches and particular states, hence "skip the batches".

### 7. Precision

> [!DEF] Brain floating point (BF16)
> A 16-bit number format with 1 sign bit, 8 exponent bits and 7 mantissa bits: it covers the same range of magnitudes as 32-bit float (FP32) but with only about 3 significant decimal digits of precision.

BF16 keeps FP32's 8 exponent bits (same range) but only 7 explicit mantissa bits. The gap between 1.0 and the next representable number is \( 2^{-7} \approx 0.0078 \), so any update smaller than about half that is rounded away. Hence: FP32 master weights and optimiser states, FP32 accumulation in matmuls, FP32 for softmax, norms, the loss, and RoPE angle computation.

> [!KEY]
> Bound every magnitude that feeds an exponential (QK-norm/clip, z-loss, soft-capping), bound every step (clipping, sane \( \beta_2 \) and \( \epsilon \)), keep every accumulation in FP32, and keep pathological documents out of the data.

## Worked example: three small calculations

**z-loss size.** Logits whose log-partition has drifted to \( \log Z = 30 \) give \( \mathcal{L}_z = 10^{-4} \times 900 = 0.09 \), noticeable next to a loss of ~2, so the gradient pushes \( \log Z \) back. At \( \log Z = 3 \) it is \( 0.0009 \): negligible. The penalty only bites when drift is real.

**BF16 swamping.** A weight of 1.0 receives an update of \( 10^{-3} \) per step. In BF16, \( 1.0 + 0.001 \) rounds back to 1.0, so after 1,000 steps the BF16 weight is still 1.0 while the FP32 master weight is 2.0. This is why the optimiser updates FP32 copies.

**Clipping.** Gradient norm 4.0 with \( c = 1 \): every component is scaled by 0.25. If this happens on 30% of steps, the effective learning rate is lower than you think and something upstream is wrong.

## In code

> [!TRY] Emulate BF16, run z-loss and soft-capping, and detect spikes like OLMo 2
> NumPy only. BF16 is emulated by rounding FP32 to its top 16 bits.
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
>
> def to_bf16(x):                                   # round-to-nearest-even onto the bf16 grid
>     u = np.asarray(x, dtype=np.float32).view(np.uint32).astype(np.uint64)
>     u = (u + 0x7FFF + ((u >> 16) & 1)) & 0xFFFF0000
>     return u.astype(np.uint32).view(np.float32)
>
> w16, w32 = to_bf16(np.float32(1.0)), np.float32(1.0)
> for _ in range(1000):
>     w16 = to_bf16(w16 + np.float32(1e-3))         # bf16 weight updated in place
>     w32 = w32 + np.float32(1e-3)                  # fp32 master weight
> print(f"after 1000 updates of 1e-3: bf16 weight {float(w16):.4f}, fp32 master {float(w32):.4f}")
> print("bf16 spacing just above 1.0:", float(to_bf16(np.float32(1.0 + 2**-7))) - 1.0)
>
> def logsumexp(z):
>     m = z.max()
>     return m + np.log(np.exp(z - m).sum())
> for shift in [0.0, 30.0]:
>     z = rng.normal(size=1000) + shift             # same distribution, drifted log Z
>     lz = logsumexp(z)
>     print(f"log Z {lz:6.2f}  z-loss {1e-4 * lz ** 2:.4f}  softmax unchanged: {np.allclose(np.exp(z - lz), np.exp(z - z.mean() - logsumexp(z - z.mean())))}")
>
> cap = lambda z, c: c * np.tanh(z / c)
> print("soft-capped logits:", np.round(cap(np.array([1.0, 10.0, 50.0, 500.0]), 30.0), 2))
>
> def clip(g, c=1.0):
>     n = np.linalg.norm(g)
>     return g * min(1.0, c / n), n
> g, n = clip(rng.normal(size=100) * 0.4)
> print(f"grad norm {n:.2f} -> {np.linalg.norm(g):.2f}")
>
> steps = np.arange(6000)
> loss = 2.5 + 3.0 / np.sqrt(steps + 10) + rng.normal(0, 0.01, len(steps))
> loss[[2500, 4100, 4101]] += [0.4, 0.9, 0.5]       # inject three spikes
> def spike_score(x, window=1000, k=7):             # OLMo 2: % of points > 7 sigma from rolling mean
>     flags = []
>     for t in range(window, len(x)):
>         w = x[t - window:t]
>         if abs(x[t] - w.mean()) > k * w.std():
>             flags.append(t)
>     return 100 * len(flags) / (len(x) - window), flags
> score, where = spike_score(loss)
> print(f"spike score {score:.3f}% at steps {where}")
> ```

> [!PITFALL]
> Treating clipping as a fix. If gradient clipping triggers on most steps, the run is unstable and clipping is hiding it while also silently lowering the learning rate. Track the fraction of clipped steps and per-layer gradient norms; a run that "never spikes" because it is always clipped is usually learning slower than it should.

> [!DEEP] What frontier teams monitor and why
> **Per-layer statistics.** Global loss and gradient norm are lagging indicators. Teams log per-layer weight norms, update RMS, activation RMS, max attention logit per head, output \( \log Z \), and Adam's \( v \) statistics. Growth in one layer's max logit often precedes a spike by thousands of steps.
>
> **Small-scale proxies.** Wortsman et al. (2023) showed that the same instabilities seen in big runs appear in small models at high learning rates. Measuring LR sensitivity (how far loss degrades as LR rises) on small models lets you test mitigations cheaply; QK-layernorm and z-loss both widened the stable LR range.
>
> **Massive activations and attention sinks.** A few hidden dimensions in specific tokens (often the first token) carry values thousands of times larger than the rest (Sun et al., "Massive Activations in Large Language Models", 2024). They act as attention sinks and are a problem for low precision and quantisation; some 2025 architectures add explicit sink tokens or gated attention to control them.
>
> **Records from reports.** PaLM: restart from about 100 steps before a spike and skip 200-500 batches; spikes did not recur. OLMo 2: a set of changes (repeated n-gram filtering, N(0, 0.02) init, RMSNorm, reordered norm, QK-norm, z-loss, smaller AdamW \( \epsilon \), no weight decay on embeddings) eliminated most spikes. DeepSeek-V3 reported no irrecoverable spikes and no rollbacks in FP8; Kimi K2 reported zero spikes over 15.5T tokens with MuonClip.
>
> **MoE-specific instability.** Router logits can also blow up; ST-MoE (Zoph et al., 2022) introduced a router z-loss (coefficient \( 10^{-3} \)) for this, and router computations are kept in FP32.
>
> **FP8 training.** DeepSeek-V3 showed FP8 matmuls work at 671B scale only with fine-grained (tile- and block-wise) scaling, higher-precision accumulation, and BF16/FP32 for sensitive ops. The lesson generalises: lower precision is a stability risk that must be engineered, not just switched on.

> [!REMEMBER]
> - Instabilities are runaway magnitudes: attention logits (QK-norm/clip), output logits (z-loss \( 10^{-4}(\log Z)^2 \), soft-cap \( c\tanh(z/c) \)), Adam steps (\( \beta_2 = 0.95 \), \( \epsilon \)), bad data.
> - BF16 has FP32's range but ~3 significant digits; keep master weights, optimiser states and reductions in FP32.
> - Runbook: detect (spike score), roll back ~100+ steps, skip the offending batches, then fix the root cause.

### Check yourself
- Why can output logits drift without the loss noticing, and what stops it? :: Softmax is invariant to adding a constant to all logits, so \( \log Z \) can grow freely; z-loss penalises \( (\log Z)^2 \).
- What does QK-norm prevent? :: Unbounded growth of attention logits from growing query/key weights, which makes softmax one-hot and destabilises training.
- Why does BF16 need FP32 master weights? :: BF16's spacing near 1.0 is \( 2^{-7} \), so small updates round to zero; FP32 copies accumulate them.
- PaLM's fix for loss spikes? :: Restart from a checkpoint about 100 steps before the spike and skip 200-500 data batches.
- Why is frequent gradient clipping a warning sign? :: It means gradients are routinely too large, and it silently lowers the effective learning rate.

### Flashcards
- z-loss :: \( 10^{-4} (\log Z)^2 \) auxiliary loss keeping the softmax normaliser near zero (PaLM 2022).
- Logit soft-capping :: \( z \leftarrow c\tanh(z/c) \); Gemma 2 used c = 50 (attention) and 30 (final logits).
- QK-clip (Kimi K2) :: Rescale a head's W_q and W_k when its max attention logit exceeds τ = 100.
- Gradient clipping :: Scale gradient by \( \min(1, c/\lVert g\rVert) \), c = 1.0 is standard.
- BF16 format :: 1 sign, 8 exponent, 7 mantissa bits: FP32 range, ~3 significant digits; spacing at 1.0 is \( 2^{-7} \).
- Spike score (OLMo 2) :: Percentage of points more than 7 standard deviations from a rolling 1,000-step mean.
- Adam instability (Molybog et al. 2023) :: Tiny second-moment estimates plus a sudden normal gradient give huge steps; mitigate with β2 = 0.95, ε choice, lower LR.
- Router z-loss :: ST-MoE's \( 10^{-3} \) penalty on router log-partition to stabilise MoE routing.

# Scaling laws in practice: planning a run
<!-- mins: 18 | tags: scaling laws, Chinchilla, IsoFLOP, compute-optimal, overtraining, downstream prediction -->

> [!TLDR]
> Loss falls as a smooth power law in parameters \( N \) and tokens \( D \). For a fixed compute budget \( C \approx 6ND \), there is a best split; Chinchilla (2022) found roughly 20 tokens per parameter. Real labs deliberately "over-train" smaller models far beyond that (Llama 3 8B: about 1,900 tokens per parameter) because inference cost depends on \( N \). Scaling laws are fitted on small runs, used to pick \( N \), \( D \) and hyperparameters, and increasingly to predict downstream benchmarks before the big run starts.

> [!DEF] Scaling law
> An empirical formula, fitted on many small training runs, that predicts how a model's loss falls as a smooth power law of its parameter count, training tokens or compute, so you can extrapolate to runs you cannot afford to try.

> [!DEF] Compute-optimal training (Chinchilla-optimal)
> Choosing the model size and number of training tokens that give the lowest loss for a fixed training-compute budget; for Chinchilla's setup this came to roughly 20 tokens per parameter.

> [!DEF] IsoFLOP curve
> A plot of final loss against model size for runs that all use the same total compute (so bigger models see fewer tokens); its lowest point marks the compute-optimal model size for that budget.

> [!DEF] Overtraining
> Deliberately training a model on far more tokens than compute-optimal, accepting extra training cost to get a smaller model that is cheaper to run at inference for the same quality.
> *Example:* Llama 3 8B saw about 15T tokens, roughly 1,900 tokens per parameter instead of about 20.

## The problem

You have a budget, say \( 10^{24} \) FLOPs. Should you train a 70B model on 2.4T tokens or a 10B model on 17T? Getting this wrong wastes a large fraction of the budget, and you only get one shot at the big run.

Scaling laws turn this into an empirical, cheap question: run dozens of small experiments, fit curves, extrapolate a few orders of magnitude, and plan the big run with error bars.

## The intuition

Loss is a sum of three pieces: an irreducible floor (the entropy of text), a penalty for a model that is too small, and a penalty for too little data. For a fixed budget, making the model bigger shrinks the first penalty but forces fewer tokens, growing the second. The optimum is where the two marginal gains balance, the bottom of a U-shaped "IsoFLOP" curve.

```diagram
{"type":"plot","title":"IsoFLOP curves from the Chinchilla replication fit (Besiroglu et al., 2024)","x":[8.5,11.5],"y":[1.95,2.5],"xlabel":"log10 parameters N","ylabel":"predicted loss","series":[
 {"label":"C = 1e21","fn":"1.8172 + 482.01/pow(10,0.3478*x) + 2085.43/pow(1e21/6/pow(10,x),0.3658)"},
 {"label":"C = 1e22","fn":"1.8172 + 482.01/pow(10,0.3478*x) + 2085.43/pow(1e22/6/pow(10,x),0.3658)"},
 {"label":"C = 1e23","fn":"1.8172 + 482.01/pow(10,0.3478*x) + 2085.43/pow(1e23/6/pow(10,x),0.3658)","style":"dashed"}],
 "marks":[{"at":[9.44,2.3055],"label":"2.8B"},{"at":[9.96,2.1411],"label":"9.0B"},{"at":[10.47,2.0321],"label":"29B"}],
 "caption":"Each curve fixes compute; its minimum is the compute-optimal model size. Minima move right as compute grows, and the curves flatten near the bottom."}
```

> [!ANALOGY]
> Splitting a fixed budget between a chef's skill (parameters) and ingredients (tokens). A brilliant chef with three ingredients and a mediocre cook with a warehouse both make poor meals. For every budget there is a best split, and the split shifts predictably as the budget grows.

## How it works

### The parametric form

Hoffmann et al. ("Training Compute-Optimal Large Language Models", DeepMind, 2022) fitted:

$$
L(N, D) = E + \frac{A}{N^{\alpha}} + \frac{B}{D^{\beta}}
$$

\( E \) is the irreducible loss, \( A, \alpha \) describe how loss falls with parameters, \( B, \beta \) with tokens. Besiroglu et al. (Epoch AI, 2024) refitted Chinchilla's data and got \( E = 1.8172 \), \( A = 482.01 \), \( \alpha = 0.3478 \), \( B = 2085.43 \), \( \beta = 0.3658 \) (the values only apply to Chinchilla's data and tokenizer).

Minimising \( L \) subject to \( 6ND = C \) gives power laws:

$$
N_{\text{opt}} = G \left(\frac{C}{6}\right)^{\frac{\beta}{\alpha+\beta}}, \quad D_{\text{opt}} = \frac{1}{G}\left(\frac{C}{6}\right)^{\frac{\alpha}{\alpha+\beta}}, \quad G = \left(\frac{\alpha A}{\beta B}\right)^{\frac{1}{\alpha+\beta}}
$$

With \( \alpha \approx \beta \), both exponents are about 0.5: **scale parameters and tokens equally**, roughly 20 tokens per parameter. Kaplan et al. (OpenAI, 2020) had found \( N_{\text{opt}} \propto C^{0.73} \) (much bigger models, fewer tokens), which is why GPT-3 (175B on 300B tokens) was "undertrained".

### The IsoFLOP method (what labs actually do)

1. Pick 5-8 compute budgets spanning 2-3 orders of magnitude (Llama 3: \( 6\times10^{18} \) to \( 10^{22} \) FLOPs, model sizes 40M to 16B).
2. At each budget, train several model sizes with \( D = C/6N \), each with a properly sized schedule.
3. Fit a parabola to loss vs \( \log N \) per budget; its minimum is \( N_{\text{opt}}(C) \).
4. Fit \( \log N_{\text{opt}} \) (or \( \log D_{\text{opt}} \)) against \( \log C \) and extrapolate.

Llama 3 fitted \( D_{\text{opt}}(C) = A\,C^{\alpha} \) with \( (\alpha, A) = (0.53, 0.29) \); extrapolated to \( 3.8\times10^{25} \) FLOPs it suggested 402B parameters on 16.55T tokens. Meta chose 405B because the IsoFLOP curves flatten at large compute, so small deviations cost little.

### Predicting benchmarks, not just loss

Llama 3 used a two-step method: (1) relate compute to the model's negative log-likelihood of the correct answer on a benchmark; (2) map that NLL to accuracy with a sigmoid, fitted using the small runs plus older Llama 2 models. It predicted the 405B's ARC-Challenge score closely from runs using far less compute.

### Inference-aware planning (overtraining)

Compute-optimal minimises training cost for a given loss. If the model will serve trillions of tokens, a smaller model trained longer has lower lifetime cost (Sardana et al., "Beyond Chinchilla-Optimal", 2023). Hence Llama 3 8B on 15T tokens, SmolLM3 3B on 11.2T, Qwen3 small models on 36T.

> [!KEY]
> Scaling laws are a **planning tool fitted on your own setup** (data, tokenizer, architecture). Use them to choose \( N \) and \( D \) for your budget, then shift toward smaller-and-longer if inference volume matters, and sanity-check that every data source can supply the tokens.

## Worked example: a \( 10^{23} \)-FLOP budget, and the price of a small model

Using the Epoch refit of Chinchilla:

| Compute \( C \) | \( N_{\text{opt}} \) | \( D_{\text{opt}} \) | Tokens/param |
|---|---|---|---|
| \( 10^{21} \) | 2.8B | 60B | 21.6 |
| \( 10^{22} \) | 9.0B | 184B | 20.4 |
| \( 10^{23} \) | 29B | 566B | 19.2 |

At \( 10^{23} \), a 10B model on 1.67T tokens reaches predicted loss 2.048 vs 2.032 at the optimum: only 0.016 worse while being 3× cheaper to serve. That flatness is what makes overtraining attractive.

Now price "Llama 3 8B style" overtraining in this toy law: 8B on 15T tokens costs \( 6 \times 8\times10^{9} \times 15\times10^{12} = 7.2\times10^{23} \) FLOPs and predicts loss 2.022. A compute-optimal model reaches the same loss with about 34B parameters on 648B tokens, costing \( 1.3\times10^{23} \). So overtraining paid about 5.5× more training compute to get a model 4.2× cheaper per generated token, a good deal if it will generate many trillions of tokens.

## In code

> [!TRY] Fit an IsoFLOP scaling law from simulated small runs
> NumPy. "Runs" come from the Epoch-refit law plus noise. We do the Llama 3 procedure: parabola per budget, then a power law for the optimum, then extrapolate.
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> E, A, B, a, b = 1.8172, 482.01, 2085.43, 0.3478, 0.3658
> def loss(N, D):
>     return E + A / N ** a + B / D ** b
>
> budgets = [1e18, 3e18, 1e19, 3e19, 1e20]                # small "experiment" budgets
> opt_N = []
> for C in budgets:
>     Ns = np.logspace(7, 10, 15)                          # candidate model sizes
>     Ns = Ns[(C / (6 * Ns)) > 20e6]                       # need a sensible number of tokens
>     Ls = loss(Ns, C / (6 * Ns)) + rng.normal(0, 0.003, len(Ns))   # noisy measurements
>     p = np.polyfit(np.log10(Ns), Ls, 2)                  # parabola in log N
>     opt_N.append(10 ** (-p[1] / (2 * p[0])))
>     print(f"C={C:.0e}: best N ~ {opt_N[-1]:.2e}, D ~ {C / 6 / opt_N[-1]:.2e}")
>
> slope, icpt = np.polyfit(np.log10(budgets), np.log10(opt_N), 1)
> print(f"fitted N_opt ~ C^{slope:.3f}   (theory: {b / (a + b):.3f})")
> for C in [1e23, 3.8e25]:
>     N = 10 ** (icpt + slope * np.log10(C))
>     print(f"extrapolate C={C:.1e}: N {N:.2e}, D {C / 6 / N:.2e}, tokens/param {C / 6 / N / N:.1f}")
>
> C = 6 * 8e9 * 15e12                                      # overtrained 8B on 15T
> G = (a * A / (b * B)) ** (1 / (a + b))
> N_opt = G * (C / 6) ** (b / (a + b))
> print(f"8B/15T: loss {loss(8e9, 15e12):.3f}; compute-optimal at same C: N {N_opt:.2e}, loss {loss(N_opt, C / 6 / N_opt):.3f}")
> ```
> Noise in the small runs moves the fitted exponent, and extrapolating 3-5 orders of magnitude amplifies it. That is why labs span as wide a compute range as they can afford and report the extrapolation's uncertainty.

> [!PITFALL]
> Copying "20 tokens per parameter" as a law of nature. The ratio depends on data quality, tokenizer, architecture and how you count parameters. The original Chinchilla parametric fit even disagrees with Chinchilla's own IsoFLOP result (it implies about 50 tokens per parameter at \( 10^{23} \) FLOPs), an inconsistency Besiroglu et al. traced to the fitting procedure. Fit your own curves.

> [!DEEP] Subtleties that separate practitioners from readers
> **Why Kaplan and Chinchilla disagreed.** Later analyses attribute most of the gap to Kaplan counting only non-embedding parameters and using small models where embeddings matter (Pearce and Song, 2024), plus learning-rate schedules not resized per run and other setup choices (Porian et al., 2024). With matched schedules, the near-equal scaling of N and D holds.
>
> **Schedules and scaling-law cost.** Each point on an IsoFLOP curve needs a run with a correctly sized schedule. WSD lets one stable run per model size produce many \( D \) values by branching cooldowns (Hägele et al., 2024), cutting sweep cost several-fold.
>
> **Data-constrained regimes.** When unique data runs out, Muennighoff et al. (2023) extend the law with a decaying value of repeated tokens: about 4 epochs is nearly free, beyond ~16 almost worthless. Frontier labs in 2025-26 talk openly about this "data wall", hence synthetic rephrasing and RL.
>
> **MoE scaling.** For MoE, the relevant \( N \) for compute is active parameters, but quality grows with total parameters too. Kimi K2 (2025) reported a sparsity scaling law: at fixed active parameters, more total experts (higher sparsity) kept lowering loss, and chose 384 experts with 8 active. Fine-grained MoE scaling laws (Krajewski et al., 2024) add expert granularity as a variable.
>
> **Downstream emergence.** Accuracy on a task can look like a sudden jump while the underlying log-likelihood improves smoothly (Schaeffer et al., "Are Emergent Abilities of Large Language Models a Mirage?", 2023). That is why Llama 3 predicts NLL first and maps it to accuracy second.
>
> **Scaling RL compute.** By late 2025, papers began fitting sigmoidal compute-performance curves for RL post-training (e.g. Meta's "The Art of Scaling Reinforcement Learning Compute", October 2025), a sign that RL is becoming a planned, scaled stage rather than a final polish.
>
> **Error bars.** A fitted exponent off by 0.02 changes a 3-order-of-magnitude extrapolation of \( N_{\text{opt}} \) by about 15%. Bootstrap your fits.

> [!REMEMBER]
> - \( L = E + A/N^\alpha + B/D^\beta \); with \( C = 6ND \), optimal N and D both scale roughly as \( C^{0.5} \), about 20 tokens/parameter for Chinchilla's setup.
> - IsoFLOP procedure: several sizes per budget → parabola minimum → power law → extrapolate (Llama 3 predicted 402B on 16.55T; chose 405B).
> - Over-train small models when inference volume matters; IsoFLOP curves are flat near the optimum, so the penalty is small.

### Check yourself
- In the Chinchilla form, what are \( E \), \( A/N^\alpha \) and \( B/D^\beta \)? :: The irreducible entropy of text, the penalty for limited model capacity, and the penalty for limited data.
- Why did GPT-3 turn out to be undertrained? :: It followed Kaplan's \( N \propto C^{0.73} \) allocation, so it had too many parameters for its 300B tokens; Chinchilla showed N and D should scale about equally.
- Describe the IsoFLOP method in three steps. :: Train several model sizes at each fixed compute, fit a parabola in log N to find each optimum, then fit a power law of optimum size versus compute and extrapolate.
- Why does Meta train an 8B model on 15T tokens? :: Inference cost depends on parameters; a smaller model trained far beyond compute-optimal reaches strong quality and is much cheaper to serve.
- How did Llama 3 predict benchmark accuracy before training? :: Fit compute → NLL of the correct answer on small runs, then NLL → accuracy with a sigmoid using small runs and older models.

### Flashcards
- Chinchilla rule of thumb :: About 20 training tokens per parameter for compute-optimal training (setup-dependent).
- Chinchilla loss form :: \( L(N,D) = E + A/N^\alpha + B/D^\beta \).
- Epoch AI refit (2024) :: E = 1.8172, A = 482.01, α = 0.3478, B = 2085.43, β = 0.3658.
- Compute-optimal exponents :: \( N_{\text{opt}} \propto C^{\beta/(\alpha+\beta)} \), \( D_{\text{opt}} \propto C^{\alpha/(\alpha+\beta)} \), both ≈ 0.5.
- Kaplan (2020) allocation :: \( N_{\text{opt}} \propto C^{0.73} \); led to undertrained models like GPT-3.
- Llama 3 scaling-law result :: \( D_{\text{opt}} = 0.29\,C^{0.53} \); at 3.8e25 FLOPs → 402B params on 16.55T tokens.
- Over-training :: Training past compute-optimal to cut inference cost (Llama 3 8B: ~1,900 tokens/param).
- Emergence as a metric artefact :: Smooth log-likelihood gains can look like sudden accuracy jumps (Schaeffer et al. 2023).


# Mixture-of-Experts training: routing, load balancing, aux-loss-free
<!-- mins: 18 | tags: MoE, routing, load balancing, expert parallelism, DeepSeek-V3, aux-loss-free -->

> [!TLDR]
> A Mixture-of-Experts (MoE) layer replaces one big MLP with many expert MLPs and a router that sends each token to a few of them. Compute follows the **active** parameters, capacity follows the **total**, so MoE buys quality per FLOP. The hard parts are keeping expert load balanced without hurting quality (auxiliary losses, or DeepSeek's bias-based aux-loss-free method), and moving tokens between GPUs fast enough (expert parallelism and all-to-all).

> [!DEF] Mixture-of-Experts (MoE)
> A layer design in which many parallel sub-networks (experts, usually small MLPs) exist, but each token is processed by only a few of them, chosen by a learned router. The model can hold many parameters while spending compute on only a fraction per token.

> [!DEF] Router (gating network)
> The small learned layer in an MoE block that scores every expert for each token, picks the top-k experts, and supplies the weights used to mix their outputs.

> [!DEF] Active parameters
> In an MoE model, the parameters actually used to process one token (shared layers plus the chosen experts), as opposed to the total parameters stored. Compute per token follows active parameters; memory follows total.
> *Example:* DeepSeek-V3 stores 671B parameters but each token uses about 37B.

> [!DEF] Load balancing (MoE)
> Keeping the number of tokens sent to each expert roughly equal, so no expert's GPU becomes a bottleneck while others sit idle.

## The problem

Dense models pay for every parameter on every token. DeepSeek-V3 has 671B parameters but each token touches only 37B, so it trains at roughly the cost of a 37B dense model while storing far more knowledge. Since 2024 most open frontier models above ~100B parameters are MoE: DeepSeek-V3, Qwen3-235B-A22B, Llama 4 Maverick, Kimi K2.

But a learned router is lazy: it tends to send most tokens to a few experts that got slightly ahead early ("routing collapse"). Overloaded experts become bottlenecks on their GPUs, and starved experts waste memory. Balancing is the central engineering problem of MoE.

## The intuition

> [!ANALOGY]
> A hospital with specialists. A triage nurse (router) sends each patient (token) to two or eight specialists (experts). If every patient goes to the same cardiologist, a queue forms while the neurologists sit idle. You want specialisation (each doctor good at something) and balance (no doctor overwhelmed), and the nurse must decide instantly.

```diagram
{"type":"flow","title":"One MoE layer (DeepSeek-V3 style)","gap":[170,92],"nodes":[
 {"id":"x","label":"token hidden state","sub":"d = 7168","kind":"tensor","col":0,"row":1},
 {"id":"r","label":"Router","sub":"score s_i per expert","col":1,"row":0,"hl":true},
 {"id":"tk","label":"Top-8 of 256","sub":"select with s_i + b_i","kind":"op","col":2,"row":0},
 {"id":"sh","label":"Shared expert","sub":"every token","col":1,"row":2},
 {"id":"e","label":"8 routed experts","sub":"SwiGLU, width 2048","col":2,"row":1},
 {"id":"sum","label":"Σ g_i · E_i(x) + shared","kind":"op","col":2,"row":2}],
 "edges":[{"from":"x","to":"r"},{"from":"r","to":"tk"},{"from":"tk","to":"e","label":"dispatch"},{"from":"x","to":"sh"},{"from":"e","to":"sum","label":"combine"},{"from":"sh","to":"sum"}],
 "caption":"Only 9 of 257 expert MLPs run per token. The bias b_i affects which experts are chosen, never how their outputs are weighted."}
```

## How it works

### Routing

For token \( x \) and expert centroids \( e_i \), the router computes affinities \( s_i \) (softmax over experts in Switch/Mixtral; a sigmoid per expert in DeepSeek-V3). The layer output is:

$$
y = \sum_{i \in \text{TopK}(s)} g_i\, E_i(x) + \sum_{j \in \text{shared}} E_j(x), \qquad g_i = \frac{s_i}{\sum_{l \in \text{TopK}} s_l}
$$

\( E_i \) is expert \( i \) (a small SwiGLU MLP), TopK picks the \( k \) highest-scoring experts, and \( g_i \) are their normalised gate weights. Gradients reach the router only through \( g_i \), which is why routing is learnable at all.

### Balancing method 1: auxiliary loss

Switch Transformer (Fedus et al., 2021) adds:

$$
\mathcal{L}_{\text{bal}} = \alpha \, N_E \sum_{i=1}^{N_E} f_i \, P_i
$$

\( N_E \) is the number of experts, \( f_i \) the fraction of tokens routed to expert \( i \), \( P_i \) the mean router probability for expert \( i \), and \( \alpha \) a small coefficient (0.01 in Switch). It is minimised by uniform routing. The catch: it fights the language-modelling loss, and a strong \( \alpha \) measurably hurts quality.

### Balancing method 2: aux-loss-free bias (DeepSeek, 2024)

Wang et al. ("Auxiliary-Loss-Free Load Balancing Strategy for Mixture-of-Experts", DeepSeek, August 2024), used in DeepSeek-V3: add a per-expert bias \( b_i \) **only for selection**:

$$
\text{TopK}(s_i + b_i), \qquad b_i \leftarrow b_i - \gamma \cdot \operatorname{sign}\!\big(\text{load}_i - \overline{\text{load}}\big)
$$

After each step, overloaded experts get their bias lowered and underloaded ones raised by the update speed \( \gamma \). The gate weights still use the raw \( s_i \), so the language-model gradient is untouched. DeepSeek-V3 used \( \gamma = 0.001 \) for the first 14.3T tokens and 0 for the last 500B, plus a tiny sequence-wise auxiliary loss (\( \alpha = 0.0001 \)) to prevent extreme imbalance within single sequences. It dropped no tokens in training or inference.

```diagram
{"type":"array","title":"Aux-loss-free balancing: tokens per expert (4 experts, 400 tokens, top-1)","rows":[{"label":"load","cells":[220,90,60,30]},{"label":"bias","cells":["0","0","0","0"]}],
 "note":"Step 0: the router's raw scores favour expert 0 heavily.",
 "steps":[
  {"rows":[{"label":"load","cells":[220,90,60,30],"bad":[0]},{"label":"bias","cells":["0","0","0","0"]}],"note":"Step 0: the router's raw scores favour expert 0 heavily."},
  {"rows":[{"label":"load","cells":[190,95,70,45],"bad":[0]},{"label":"bias","cells":["-γ","-γ","+γ","+γ"]}],"note":"Experts 0 and 1 are above the mean of 100, so their biases drop; 2 and 3 rise."},
  {"rows":[{"label":"load","cells":[150,100,85,65]},{"label":"bias","cells":["-2γ","-γ","+2γ","+2γ"],"hl":[0]}],"note":"Selection shifts towards the underloaded experts; gate weights still use raw scores."},
  {"rows":[{"label":"load","cells":[105,100,98,97],"ok":[0,1,2,3]},{"label":"bias","cells":["-5γ","-γ","+3γ","+3γ"]}],"note":"After enough steps the loads are near uniform, with no extra loss term competing with language modelling."}]}
```

### Capacity, dropping and dropless

Classic MoE gives each expert a fixed buffer of \( \text{capacity factor} \times \tfrac{k \cdot T}{N_E} \) tokens (for \( T \) tokens in the batch); overflow tokens skip the expert. Dropping is simple for hardware but loses information. Modern systems (MegaBlocks, 2022; DeepSeek-V3) are **dropless**, relying on good balance plus variable-size grouped matmuls.

### Fine-grained and shared experts

DeepSeekMoE (January 2024) split experts into many small ones and activated more of them, giving far more combinations, and added **shared experts** that every token uses for common knowledge. The trend since: many small experts (DeepSeek-V3: 256 routed, top-8; Kimi K2: 384, top-8; Qwen3-235B: 128, top-8). Qwen3 dropped shared experts and used a **global-batch** balance loss (Qiu et al., 2025), which balances over the whole batch rather than each micro-batch so experts can still specialise by domain.

### Expert parallelism

> [!DEF] Expert parallelism
> Splitting an MoE layer's experts across GPUs, so each GPU holds only some experts and tokens are shipped to whichever GPU holds the experts they were routed to.

> [!DEF] All-to-all (collective)
> A communication step among a group of GPUs in which every GPU sends a different chunk of data to every other GPU at the same time.

Experts live on different GPUs. Each MoE layer does an **all-to-all dispatch** (send each token's hidden vector to the GPUs holding its experts) and an **all-to-all combine** (send results back). DeepSeek-V3 limited each token to experts on at most 4 nodes to bound cross-node traffic and overlapped communication with computation (DualPipe), reaching near-zero all-to-all overhead.

> [!KEY]
> MoE = **active parameters for FLOPs, total parameters for memory and knowledge**. Training success depends on balance (aux loss, or selection-only biases), dropless kernels, and communication engineering for the two all-to-alls per layer.

## Worked example: where DeepSeek-V3's 671B and 37B come from

DeepSeek-V3: \( d = 7168 \), 61 layers, the first 3 dense, the other 58 MoE with 1 shared + 256 routed experts of width 2,048, top-8.

- One expert (SwiGLU): \( 3 \times 7168 \times 2048 = 44.0 \)M parameters.
- Per MoE layer: \( 257 \times 44.0\text{M} = 11.3 \)B. Times 58 layers: **656B** in experts.
- Active per token: 9 experts × 44.0M × 58 = **23.0B**.
- Attention (MLA) is roughly 0.19B per layer × 61 ≈ 11.4B; embeddings and output head about 1.9B; three dense MLP layers (width 18,432) about 1.2B.
- Total ≈ 656 + 11.4 + 1.9 + 1.2 ≈ **671B**. Active ≈ 23.0 + 11.4 + 1.9 + 1.2 ≈ **37B**.

So 98% of the parameters are experts, yet 62% of the per-token compute is in experts and the rest is attention, embeddings and dense layers. Memory for model state at 16 bytes/parameter is \( \approx 10.7 \) TB (less in practice: DeepSeek kept some optimiser states in BF16), which is why 671B MoE training needs hundreds to thousands of GPUs even though per-token FLOPs are those of a 37B model.

## In code

> [!TRY] Routing collapse vs aux-loss-free balancing
> NumPy simulation: 16 experts, top-2, a router with a built-in preference. Compare no balancing, a Switch-style auxiliary loss signal, and DeepSeek's bias update.
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> E, k, T, d = 16, 2, 4096, 32
> centroids = rng.normal(size=(E, d))
> centroids[:3] *= 2.0                                   # three experts start out "louder"
>
> def route(x, bias):
>     logits = x @ centroids.T / np.sqrt(d)              # (T, E) router logits
>     s = 1 / (1 + np.exp(-logits))                      # sigmoid affinities (DeepSeek-V3 style)
>     top = np.argsort(-(s + bias), axis=1)[:, :k]       # selection uses s + b
>     g = np.take_along_axis(s, top, 1)
>     g = g / g.sum(1, keepdims=True)                    # gate weights use raw s only
>     load = np.bincount(top.ravel(), minlength=E)
>     probs = np.exp(logits - logits.max(1, keepdims=True))
>     return load, probs / probs.sum(1, keepdims=True)   # softmax probs for the Switch-style P_i
>
> def switch_aux(load, probs):                           # alpha * N_E * sum(f_i * P_i), alpha = 0.01
>     f = load / load.sum()
>     P = probs.mean(0)
>     return 0.01 * E * np.sum(f * P)
>
> bias, gamma = np.zeros(E), 0.01
> for step in range(301):
>     x = rng.normal(size=(T, d))                        # (T, d) a fresh batch of tokens
>     load0, s0 = route(x, np.zeros(E))                  # no balancing
>     load, s = route(x, bias)                           # with aux-loss-free bias
>     bias -= gamma * np.sign(load - load.mean())        # DeepSeek-V3 update rule
>     if step in (0, 50, 300):
>         print(f"step {step:3d}  max/mean load: none {load0.max() / load0.mean():.2f}, "
>               f"bias {load.max() / load.mean():.2f}   switch aux: none {switch_aux(load0, s0):.4f}, bias {switch_aux(load, s):.4f}")
> uniform = np.full(E, T * k / E)
> print("switch aux at perfectly uniform load and probs:", 0.01 * E * np.sum((uniform / uniform.sum()) * (1 / E)))
>
> ffn = 3 * 7168 * 2048                                  # one DeepSeek-V3 expert (SwiGLU)
> print(f"expert params {ffn / 1e6:.1f}M, all experts {257 * ffn * 58 / 1e9:.0f}B, active experts {9 * ffn * 58 / 1e9:.1f}B")
> ```
> Without balancing the busiest expert gets several times the mean load forever. With the bias rule the ratio approaches 1 within tens of steps, and the Switch auxiliary value falls toward its minimum of α = 0.01, without any gradient through the model.

> [!PITFALL]
> Balancing per micro-batch forces every expert to see every domain. If a micro-batch is all Python code, a strict per-micro-batch loss pushes code tokens to "prose" experts. Balance over the global batch (Qwen3) or over longer windows (DeepSeek's per-step bias) so experts can specialise while total load stays even.

> [!DEEP] What MoE practitioners worry about
> **Router stability.** Router logits are computed in FP32 and often regularised with a router z-loss (ST-MoE, Zoph et al., 2022). Sigmoid gating (DeepSeek-V3) avoids experts competing in one softmax and pairs naturally with bias-based balancing.
>
> **Communication shapes the architecture.** Node-limited routing (≤ 4 nodes per token in DeepSeek-V3), FP8 dispatch, and custom all-to-all kernels (DeepSeek's open-sourced DeepEP, 2025) exist because expert parallelism is network-bound. Pipeline schedules like DualPipe overlap the forward of one micro-batch with the backward and communication of another.
>
> **Sparsity scaling.** Kimi K2 (2025) reported that at fixed active parameters, increasing total experts kept lowering loss, and chose 384 experts with 8 active (sparsity 48), while also halving attention heads to 64 to save inference cost. Llama 4 (April 2025) alternated dense and MoE layers. There is no consensus optimum yet.
>
> **Upcycling.** Initialising experts as copies of a trained dense MLP ("sparse upcycling", Komatsuzaki et al., 2022; used by Qwen1.5-MoE, 2024) saves compute but tends to underperform training MoE from scratch at large budgets because the experts start identical.
>
> **RL on MoE.** In RL, the policy that generated a rollout and the policy being updated may route the same token to different experts, making token-level importance ratios noisy. Qwen's GSPO (July 2025) uses sequence-level ratios, removing the need for "routing replay" (caching and replaying the old routing).
>
> **Inference.** MoE serving needs either all experts in memory (expert-parallel serving across many GPUs) or offloading. Low batch sizes waste MoE's advantage because every expert's weights must be loaded for few tokens, which is why MoE shines in high-throughput serving.

> [!REMEMBER]
> - Output = Σ over top-k of \( g_i E_i(x) \) (+ shared experts); FLOPs ∝ active params, memory ∝ total.
> - Balance with a small aux loss \( \alpha N_E \sum f_i P_i \) or with selection-only biases updated by \( \pm\gamma \) (DeepSeek-V3, \( \gamma = 0.001 \)).
> - Modern MoE: many fine-grained experts, top-8, dropless, expert parallelism with two all-to-alls per layer.

### Check yourself
- Why does an unbalanced router hurt even if quality is fine? :: Overloaded experts bottleneck their GPUs (everyone waits for them) and idle experts waste memory; with capacity limits, tokens are also dropped.
- What is the key trick of aux-loss-free balancing? :: A per-expert bias changes which experts are selected but not the gate weights, so balance is enforced without adding a loss that competes with language modelling.
- Why is the Switch aux loss minimised by uniform routing? :: With \( f_i \) and \( P_i \) both summing to 1, \( \sum f_i P_i \) is smallest at \( 1/N_E \) each, giving the minimum value α.
- Why does DeepSeek-V3 need far more GPU memory than a 37B dense model? :: All 671B parameters (and their optimiser states) must be stored, even though each token only uses 37B.
- What does a shared expert do? :: An expert every token passes through, capturing common knowledge so routed experts can specialise.

### Flashcards
- MoE active vs total :: FLOPs scale with active parameters per token; memory and capacity with total parameters.
- Switch load-balancing loss :: \( \alpha N_E \sum_i f_i P_i \) with α = 0.01; minimum at uniform routing.
- Aux-loss-free balancing :: Bias \( b_i \) added for top-k selection only, updated \( b_i \leftarrow b_i - \gamma\,\text{sign}(\text{load}_i - \text{mean}) \).
- DeepSeek-V3 MoE config :: 1 shared + 256 routed experts (width 2048), top-8, ≤ 4 nodes per token; 671B total, 37B active.
- Expert parallelism cost :: Two all-to-all exchanges per MoE layer (dispatch and combine).
- Fine-grained experts :: Many small experts with higher k (DeepSeekMoE 2024) give more expert combinations at equal compute.
- Global-batch balancing :: Compute load statistics over the whole batch (Qwen3), letting experts specialise by domain.
- Routing collapse :: Router sends most tokens to a few experts that got ahead early; prevented by balancing.

# Long-context training and extension
<!-- mins: 18 | tags: long context, RoPE scaling, position interpolation, YaRN, ABF, context parallelism, RULER -->

> [!TLDR]
> Models are pretrained at 4K-8K tokens because attention cost grows with length and long documents are rare. Context is extended at the end: change RoPE's frequencies (raise the base, or interpolate positions with PI, NTK or YaRN), then continue training on upsampled long documents for tens to hundreds of billions of tokens, using context parallelism to fit sequences. Success is measured by long-context benchmarks like RULER **and** by no regression on short tasks.

> [!DEF] Context window (context length)
> The maximum number of tokens a model can take into account at once, prompt and generated text together; tokens beyond it are invisible to the model.

> [!DEF] Context extension
> A short training stage, done after most of pretraining, that teaches a model trained on short sequences to work with much longer ones, by adjusting its position encoding and continuing training on long documents.
> *Example:* Llama 3 went from 8K to 128K tokens with about 800B tokens of extra training.

> [!DEF] Position interpolation (PI)
> A context-extension method for RoPE models that divides every position index by the extension factor, so positions in a longer sequence map onto the range of rotation angles the model already saw in training.

> [!DEF] Context parallelism
> Splitting one long sequence across several GPUs, each holding a chunk of tokens, and exchanging keys and values between them so every chunk can still attend to the whole sequence.

## The problem

Training on 128K-token sequences from day one would make every step's attention far more expensive and would waste most of the budget, because most web documents are short. But a RoPE model trained at 8K behaves badly beyond 8K: positions it has never seen produce rotation angles it has never seen, and attention falls apart.

So the question is how to teach a mostly-trained model to read 16× further, cheaply, without forgetting how to handle short prompts.

## The intuition

Each RoPE channel pair is a clock hand turning at its own speed. Fast hands complete many turns within the training length, so the model has seen every angle. Slow hands complete less than one turn in 8K tokens; at position 50K they point in directions never seen in training. Extension methods slow the clocks down (or only the slow ones) so that long positions map onto familiar angles, then train briefly so the model adapts to the new resolution.

```diagram
{"type":"plot","title":"RoPE wavelength per channel pair (d_h = 128)","x":[0,63],"y":[0,7],"xlabel":"channel pair i","ylabel":"log10 wavelength (tokens)","series":[
 {"label":"base 10,000","fn":"log10(2*PI*pow(10000, 2*x/128))"},
 {"label":"base 500,000 (Llama 3)","fn":"log10(2*PI*pow(500000, 2*x/128))","style":"dashed"}],
 "marks":[{"y":3.913,"label":"8K training length"},{"y":5.117,"label":"128K target"}],
 "caption":"Pairs above the 8K line never complete a full turn during 8K training, so long positions give unseen angles. A larger base moves more pairs into the slow regime, giving finer resolution at long range."}
```

> [!ANALOGY]
> Learning to read a map at a new scale. If you only ever used city maps, a country map's distances look wrong. Position interpolation shrinks the country to city size (everything fits, but nearby streets blur together). YaRN keeps the street-level detail as it was and only rescales the long-distance grid.

## How it works

### Changing the frequencies

RoPE rotates channel pair \( i \) by angle \( m\theta_i \) at position \( m \), with \( \theta_i = b^{-2i/d_h} \). Let \( s = L_{\text{target}} / L_{\text{train}} \) be the extension factor.

- **Position Interpolation (PI)** (Chen et al., Meta, June 2023): use position \( m/s \). All angles stay in the trained range, but neighbouring tokens become \( s \) times closer in angle, blurring local order. It needs fine-tuning (about 1,000 steps in the paper to reach 32K).

> [!DEF] Adjusted base frequency (ABF)
> A context-extension method for RoPE models that increases RoPE's base constant, which slows the rotation of the slow channel pairs a lot while barely changing the fast ones; "NTK-aware scaling" is a formula for choosing the new base.

- **NTK-aware scaling / ABF** (adjusted base frequency): raise the base so high-frequency pairs barely change while low-frequency pairs are stretched:

$$
b' = b \cdot s^{\,d_h/(d_h - 2)}
$$

Xiong et al. ("Effective Long-Context Scaling of Foundation Models", Meta, 2023) raised the base from 10,000 to 500,000 for 32K; Llama 3 pretrains with 500,000; Qwen3 raises 10,000 to 1,000,000 for its 32K stage.

> [!DEF] YaRN (Yet another RoPE extensioN)
> A context-extension method for RoPE models that treats channel pairs differently: fast-rotating pairs are left unchanged, slow pairs are interpolated by the full extension factor, those in between are blended, and attention logits get a small temperature correction.

- **YaRN** (Peng et al., 2023): interpolate per channel. Pairs whose wavelength is much shorter than \( L_{\text{train}} \) are left alone, pairs with wavelength longer than \( L_{\text{train}} \) are fully interpolated by \( s \), and a linear ramp covers the middle. It also scales attention logits by a temperature, \( \sqrt{1/t} = 0.1 \ln s + 1 \), because longer contexts flatten softmax. DeepSeek-V3 used YaRN with \( s = 40 \) to go 4K → 32K → 128K.

### Training on long data

Fu et al. ("Data Engineering for Scaling Language Models to 128K Context", 2024) found 0.5-5B tokens of continual pretraining enough to unlock 128K retrieval, provided long documents are **upsampled within each domain** rather than switching to a books-only mix (which hurts general ability). Frontier runs spend more:

| Model | Extension | Tokens |
|---|---|---|
| Llama 3 405B (2024) | 8K → 128K in six stages | ~800B |
| DeepSeek-V3 (2024) | 4K → 32K → 128K, YaRN, 1,000 steps each | ~63B + ~63B |
| SmolLM3 (2025) | 4K → 32K (θ = 1.5M) → 64K (θ = 5M), YaRN to 128K at inference | 50B + 50B |
| OLMo 3 (2025) | to 65K | 50B (7B), 100B (32B) |
| Qwen3 (2025) | S3 at 32K, base 1M; YaRN + DCA give 4× at inference | hundreds of billions |

> [!DEF] Needle-in-a-haystack (NIAH)
> A long-context test that hides one specific fact (the needle) at some position inside a long irrelevant text and asks the model to retrieve it, repeated across many lengths and positions.

Llama 3 advanced a stage only when short-context evaluations had fully recovered and needle-in-a-haystack was solved at that length.

### Making long sequences fit

Activation memory grows linearly with length (with FlashAttention) and attention FLOPs quadratically. **Context parallelism** splits one sequence across GPUs; ring attention (Liu et al., 2023) passes key/value blocks around a ring so each GPU attends its query chunk to all keys. Llama 3's 128K stage used context parallelism of 16 alongside tensor, pipeline and data parallelism. **Document masking** stops tokens attending across packed documents, which both reflects reality and keeps attention focused.

> [!KEY]
> Long context = **frequency surgery** (ABF/PI/YaRN, so long positions look familiar) + **data** (upsampled long documents in the normal domain mix) + **systems** (context parallelism, FlashAttention) + **two-sided evaluation** (long benchmarks up, short benchmarks not down).

## Worked example: what 128K costs for an 8B model

Llama 3 8B (\( L = 32, d = 4096 \)), training FLOPs per token:

- Parameters: \( 6N \approx 6 \times 8.0\times10^9 = 4.8\times10^{10} \).
- Attention at \( T = 131{,}072 \): \( 12 L T d = 12 \times 32 \times 131{,}072 \times 4096 \approx 2.06\times10^{11} \) (halve for causal masking with good kernels: \( \approx 1.0\times10^{11} \)).

At 128K, attention costs 2-4× the parameter matmuls, versus about 16% at 4K. That is why extension is done in a short final stage, and why long-context stages often reduce batch size in sequences (DeepSeek-V3: 1,920 sequences at 32K, 480 at 128K, the same tokens per step).

Inference side: the KV cache at 128K is 16 GiB per sequence for this model (architecture lesson), which is what GQA, MLA and sliding windows exist to cut.

## In code

> [!TRY] Which RoPE channels see unseen angles, and how PI, NTK and YaRN fix it
> NumPy. For a model trained at 8K, count channel pairs whose angle at position 128K exceeds anything seen in training.
> ```python
> import numpy as np
>
> d_h, base, L_train, L_target = 128, 500_000.0, 8192, 131072
> s = L_target / L_train
> i = np.arange(d_h // 2)
> theta = base ** (-2 * i / d_h)                         # (64,) radians per token
>
> def beyond_training(theta_new, pos_scale=1.0):
>     seen = np.minimum(theta * L_train, 2 * np.pi)                # largest angle seen in training
>     test = np.minimum(theta_new * L_target * pos_scale, 2 * np.pi)
>     ratio = test / seen
>     return f"{int(np.sum(ratio > 1 + 1e-9)):2d} pairs beyond trained angles, worst overshoot {ratio.max():5.2f}x"
>
> theta_ntk = (base * s ** (d_h / (d_h - 2))) ** (-2 * i / d_h)    # NTK-aware / ABF base change
>
> def yarn(theta, alpha=1.0, beta=32.0):                 # per-pair interpolation with a ramp
>     wavelength = 2 * np.pi / theta
>     r = L_train / wavelength                           # how many turns in the training window
>     ramp = np.clip((r - alpha) / (beta - alpha), 0, 1) # 0 = interpolate fully, 1 = keep as is
>     return theta * (ramp + (1 - ramp) / s)
> theta_yarn = yarn(theta)
>
> print("pairs with a full turn inside 8K:", int(np.sum(2 * np.pi / theta < L_train)), "of", d_h // 2)
> print("no change:              ", beyond_training(theta))
> print("position interpolation: ", beyond_training(theta, 1 / s))
> print("NTK-aware base change:  ", beyond_training(theta_ntk))
> print("YaRN ramp:              ", beyond_training(theta_yarn))
> print("local resolution of the fastest pair (rad/token): orig %.3f, PI %.3f, YaRN %.3f"
>       % (theta[0], theta[0] / s, theta_yarn[0]))
> print("YaRN attention temperature factor:", round(0.1 * np.log(s) + 1, 3))
>
> L, d, T = 32, 4096, np.array([4096, 32768, 131072])
> print("attention / 6N FLOPs ratio:", np.round(12 * L * T * d / (6 * 8.0e9), 2))
> ```
> Without any change, 29 slow pairs reach angles up to 16× beyond training. PI fixes every pair but slows the fastest one 16×, blurring word order. NTK keeps fast pairs intact and shrinks the overshoot to under 3×, which brief fine-tuning absorbs. YaRN keeps fast pairs exact and fully interpolates only the slow ones, so nothing is out of range.

> [!PITFALL]
> Trusting needle-in-a-haystack. Retrieving one planted sentence is easy; many models that pass it at 128K fail at multi-hop tracing, aggregation and multi-needle variants. RULER (Hsieh et al., NVIDIA, 2024) found that the "effective" context of many models claiming 32K+ was far shorter than advertised. Evaluate with RULER, HELMET (2024) or real long tasks, and always re-run short-context benchmarks.

> [!DEEP] What frontier long-context work looks like in 2025-26
> **Lost in the middle.** Liu et al. (2023) showed models use information at the start and end of a long context much better than the middle. Training on data where the needed information is spread uniformly (synthetic retrieval and reasoning tasks, repository-level code, long papers) reduces this.
>
> **Long context in post-training.** Llama 3 found that mixing 0.1% of synthetic long-context data (16K-128K) into SFT kept long-context skills while preserving short-context quality, and that DPO on short data alone did not hurt long context if the SFT model was strong.
>
> **Architecture does the heavy lifting at 1M.** Sliding-window layers (Gemma 3, 5:1 local:global), RoPE removed from some layers (SmolLM3's NoPE every 4th layer; Llama 4 used interleaved no-RoPE layers), hybrid linear attention (MiniMax-01, Qwen3-Next) and learned sparse attention (DeepSeek-V3.2's DSA, September 2025) make 1M-token contexts affordable at inference, which plain full attention does not.
>
> **Batching and masking.** Packing many short documents into a long sequence with document masking means each document still sees only itself; the long-context stage then upsamples genuinely long documents so that long-range attention actually gets trained.
>
> **Inference-time extension.** YaRN or Dual Chunk Attention can extend a model beyond its trained length without training (Qwen3 claims about 4×), at some quality cost. Production APIs advertising 1M contexts usually combine trained length with such tricks; check which.
>
> **Systems.** Context parallelism has two styles: ring (pass KV blocks peer to peer, overlap with compute) and all-gather (gather all keys and values, then compute; Llama 3 chose all-gather for simplicity with GQA's small KV). Load balancing across causal chunks (each GPU gets an early and a late chunk) avoids idle GPUs.

> [!REMEMBER]
> - Pretrain short (4-8K), extend at the end: raise the RoPE base (ABF/NTK) or interpolate (PI, YaRN), then train on long data for ~0.1-1T tokens.
> - Upsample long documents within the normal domain mix; check short-context benchmarks recover at every stage (Llama 3: six stages to 128K, ~800B tokens).
> - At 128K, attention FLOPs exceed parameter FLOPs for an 8B model; context parallelism and FlashAttention make it fit; RULER-style evals show whether it really works.

### Check yourself
- Why does a RoPE model fail beyond its training length? :: Slow-rotating channel pairs reach angles never seen during training, producing out-of-distribution attention patterns.
- What is the trade-off of position interpolation? :: All angles stay in range, but high-frequency channels rotate s times slower, blurring local position resolution; it needs fine-tuning to recover.
- How does YaRN differ from PI? :: It interpolates only low-frequency channels (wavelength longer than the training length), leaves high-frequency ones unchanged, ramps between, and adds an attention temperature.
- Why upsample long documents within each domain instead of training on books only? :: Changing the domain mix hurts general ability; per-domain length upsampling teaches long range while keeping the data distribution.
- Two things to evaluate after extension? :: Long-context ability with harder tests than single-needle retrieval (e.g. RULER), and no regression on short-context benchmarks.

### Flashcards
- RoPE frequency :: \( \theta_i = b^{-2i/d_h} \); pair i rotates by \( m\theta_i \) at position m.
- Position Interpolation (2023) :: Use position m/s so long positions map into the trained range; costs local resolution.
- NTK-aware / ABF :: Raise the RoPE base, \( b' = b\,s^{d_h/(d_h-2)} \); Llama 3 base 500K, Qwen3 1M.
- YaRN :: Per-channel ramp: keep fast channels, interpolate slow ones by s, plus temperature \( 0.1\ln s + 1 \).
- Llama 3 long-context stage :: 8K → 128K in six stages, ~800B tokens, advancing when short evals recover and NIAH passes.
- DeepSeek-V3 extension :: YaRN (s = 40), 4K → 32K → 128K, 1,000 steps each at LR 7.3e-6.
- RULER (2024) :: Long-context benchmark beyond single-needle retrieval; showed effective context often far below claimed.
- Context parallelism :: Split one sequence across GPUs (ring or all-gather attention); Llama 3 used CP = 16 at 128K.

# Evaluation during training: signals you can trust
<!-- mins: 16 | tags: evaluation, bits per byte, benchmarks, standard error, cloze, pass@k, ablations -->

> [!TLDR]
> During pretraining you steer by evaluations you can run every few thousand steps: held-out loss in bits per byte per domain, plus a suite of "early-signal" benchmarks chosen because they improve smoothly and are not noisy at small scale. Every comparison needs error bars: on a 1,000-question benchmark, a 1-point difference is noise. Generation benchmarks (math, code) use pass@k with unbiased estimators and repeated sampling.

> [!DEF] Benchmark (evaluation benchmark)
> A fixed set of test items with a fixed scoring rule, such as multiple-choice questions scored by accuracy or coding problems scored by unit tests, used to compare models on the same task.
> *Example:* GSM8K has 1,319 grade-school maths word problems in its test set.

> [!DEF] Held-out loss (validation loss)
> The model's average loss on text that was deliberately excluded from training, which measures how well it predicts new text rather than text it has memorised.

> [!DEF] Standard error (SE)
> An estimate of how much a measured number, such as a benchmark accuracy, would vary if you repeated the measurement on a fresh sample of the same size; for accuracy p on n questions it is \( \sqrt{p(1-p)/n} \).
> *Example:* 40% accuracy on 1,172 questions has a standard error of about 1.4 percentage points.

> [!DEF] pass@k
> A metric for generation tasks such as code or maths: the probability that at least one of k sampled answers to a problem is correct, averaged over problems.

## The problem

You will make dozens of decisions from small-scale ablations: which data filter, which mixture, which architecture tweak. Each decision is only as good as the evaluation behind it. Most popular benchmarks are useless for small models (MMLU multiple-choice sits at chance until a few billion parameters) and noisy enough that random seeds change the ranking.

Choose bad evaluations and you will confidently pick the wrong data recipe and scale it up.

## The intuition

A good training-time evaluation is like a good instrument on an aircraft: it responds early, moves smoothly with the thing you care about, and does not jitter. You want metrics that are **monotonic** in training progress, have **low variance** across seeds, and are **above chance** already at small scale.

```diagram
{"type":"flow","title":"An evaluation loop during pretraining","gap":[180,92],"nodes":[
 {"id":"ck","label":"Checkpoint","sub":"every N steps","kind":"store","col":0,"row":0},
 {"id":"ppl","label":"Held-out loss","sub":"bits/byte per domain","col":1,"row":0},
 {"id":"bench","label":"Early-signal benchmarks","sub":"cloze format, logprobs","col":2,"row":0,"hl":true},
 {"id":"gen","label":"Generation evals","sub":"GSM8K, HumanEval: pass@k","col":2,"row":1},
 {"id":"ci","label":"Error bars","sub":"stderr, seeds","col":1,"row":1},
 {"id":"dash","label":"Dashboard + decision","sub":"continue, adjust, ablate","kind":"actor","col":0,"row":1}],
 "edges":[{"from":"ck","to":"ppl"},{"from":"ppl","to":"bench"},{"from":"bench","to":"gen"},{"from":"gen","to":"ci"},{"from":"ci","to":"dash"},{"from":"dash","to":"ck","style":"dashed","label":"next"}],
 "caption":"Cheap, smooth signals run often; expensive generation evals run less often. Nothing is compared without error bars."}
```

## How it works

### Loss in bits per byte

Validation loss per token depends on the tokenizer. To compare across tokenizers, convert to bits per byte:

$$
\text{bpb} = \frac{\mathcal{L}_{\text{token}}}{\ln 2} \cdot \frac{N_{\text{tokens}}}{N_{\text{bytes}}}
$$

\( \mathcal{L}_{\text{token}} \) is mean cross-entropy in nats per token, dividing by \( \ln 2 \) converts to bits, and the ratio of token count to byte count of the evaluation text converts per-token to per-byte. Track it separately for web, code, math, each language and your target domains; a mixture change shows up as one domain improving and another degrading.

### Cloze vs multiple-choice format

A multiple-choice question can be scored two ways:

- **Cloze (CF)**: compute the log-probability of each answer's full text and pick the highest (often normalised by length or by the answer's unconditional probability). Works for small models.
- **Multiple-choice format (MCF)**: show "A. ... B. ..." and compare the probability of the letters. Small models are at chance on MCF until they learn the format; then scores jump.

OLMES (Gu et al., Ai2, 2024) standardised this: use CF for small models and MCF once a model can follow it. FineWeb's ablations (2024) chose benchmarks such as HellaSwag, ARC, PIQA, SIQA, WinoGrande, OpenBookQA, CommonsenseQA and cloze-style MMLU because they give signal at ~1B scale after tens of billions of tokens.

### Error bars

For accuracy \( p \) on \( n \) independent questions, the standard error is:

$$
\text{SE} = \sqrt{\frac{p(1-p)}{n}}
$$

Two models differ meaningfully only if the gap is well above about \( 2\sqrt{\text{SE}_1^2 + \text{SE}_2^2} \) (less if you use a paired test on the same questions). Seed variance (different data order, init) adds to this and must be measured by training two or three seeds of a baseline.

### Generation and pass@k

For code and math, sample \( n \) answers per problem, count \( c \) correct, and estimate the chance that at least one of \( k \) samples is correct without bias (Chen et al., "Evaluating Large Language Models Trained on Code", 2021):

$$
\text{pass@}k = 1 - \frac{\binom{n-c}{k}}{\binom{n}{k}}
$$

Reasoning models are evaluated at nonzero temperature, so reports give avg@k (mean accuracy over k samples) or cons@k / maj@k (majority vote), which can differ by many points; always check which.

> [!KEY]
> Pick evaluations for **signal-to-noise at the scale you are running**, not for prestige. Convert loss to bits per byte, use cloze formats for small models, and put a standard error on every number.

## Worked example: is that improvement real?

Approximate test-set sizes: ARC-Challenge 1,172 questions, HellaSwag validation 10,042, MMLU 14,042, GSM8K 1,319, HumanEval 164, AIME (one year) 30.

| Benchmark | n | p | SE | 2 × SE of a difference |
|---|---|---|---|---|
| HellaSwag | 10,042 | 0.60 | 0.49 pts | ~1.4 pts |
| ARC-Challenge | 1,172 | 0.40 | 1.43 pts | ~4.0 pts |
| HumanEval | 164 | 0.30 | 3.6 pts | ~10 pts |
| AIME (30 problems) | 30 | 0.50 | 9.1 pts | ~26 pts |

So a data ablation that moves ARC-Challenge from 40.0 to 42.0 is not evidence of anything; a 2-point HellaSwag gain is. On AIME with 30 problems, single-sample scores are so noisy that reports average 16-64 samples per problem.

## In code

> [!TRY] Error bars, pass@k, and bits per byte
> NumPy and the standard library only.
> ```python
> import numpy as np
> from math import comb, log
> rng = np.random.default_rng(0)
>
> def se(p, n):
>     return np.sqrt(p * (1 - p) / n)
> for name, n, p in [("HellaSwag", 10042, .60), ("ARC-C", 1172, .40), ("HumanEval", 164, .30), ("AIME", 30, .50)]:
>     print(f"{name:10s} n={n:6d} SE={100 * se(p, n):5.2f} pts, 2*SE(diff)={200 * np.sqrt(2) * se(p, n):5.2f} pts")
>
> def pass_at_k(n, c, k):                                 # unbiased estimator (Chen et al. 2021)
>     return 1.0 if n - c < k else 1 - comb(n - c, k) / comb(n, k)
> print("pass@1, @5, @10 with n=20, c=3:", [round(pass_at_k(20, 3, k), 3) for k in (1, 5, 10)])
> print("naive 1-(1-c/n)^k for k=10:", round(1 - (1 - 3 / 20) ** 10, 3))
>
> loss_nats, n_tokens, n_bytes = 2.10, 1_000_000, 4_150_000   # 4.15 bytes per token
> print(f"bits per byte: {loss_nats / log(2) * n_tokens / n_bytes:.3f}")
>
> # Two models with true accuracies 40% and 41% on a 1,172-question test: how often does the better one win?
> wins = np.mean(rng.binomial(1172, .41, 20000) > rng.binomial(1172, .40, 20000))
> print(f"P(better model scores higher on ARC-C-sized test) = {wins:.2f}")
>
> # Paired comparison on the same questions cuts noise when models agree on most items
> n = 1172
> easy = rng.random(n) < 0.35                            # questions both models get right
> a = easy | (rng.random(n) < 0.08)
> b = easy | (rng.random(n) < 0.10)
> diff = b.astype(int) - a.astype(int)
> print(f"acc A {a.mean():.3f}, B {b.mean():.3f}; paired SE of diff {diff.std(ddof=1) / np.sqrt(n):.4f} "
>       f"vs unpaired {np.sqrt(se(a.mean(), n) ** 2 + se(b.mean(), n) ** 2):.4f}")
> ```
> A one-point true gap on an ARC-Challenge-sized test is detected correctly only about two times in three: a coin flip with a slight bias. Paired analysis on the same questions shrinks the error bar when models agree on most items.

> [!PITFALL]
> Evaluating checkpoints mid-schedule and comparing them to finished models. A checkpoint at 60% of a cosine run, or in WSD's stable phase, has not had its LR decayed and can look several points worse than it will after decay. Compare like with like: either finished runs, or the same point of identically shaped schedules, or branch a short decay before evaluating.

> [!DEEP] How expert teams design training-time evals
> **Choose tasks by measured signal.** FineWeb (2024) and DataDecide (Ai2, 2025) select benchmarks by monotonicity over training, low seed variance and above-chance performance at small scale. Ai2's later work on signal and noise in benchmarks formalises this as a signal-to-noise ratio and shows some popular benchmarks are poor for small-scale decisions.
>
> **Predict, do not just measure.** Llama 3's two-step method (compute → NLL of correct answer → accuracy) works because NLL on the correct answer is smooth where accuracy is not. Track the log-probability of correct answers even when you report accuracy.
>
> **Contamination checks run alongside.** Every eval set should be checked against training data (dedup lesson); report clean-subset scores when overlap exists. Mid-training on instruction data makes base-model MCF scores jump for format reasons; be explicit.
>
> **Base vs post-trained evaluation.** Base models are evaluated few-shot with logprobs; chat models zero-shot with generation and a chat template; reasoning models with long generation budgets and multiple samples. The same benchmark name can hide very different protocols, prompt formats and answer extractors, which can move scores by several points. Report the harness and settings (e.g. lm-evaluation-harness, OLMES, lighteval).
>
> **LLM-as-judge.** Open-ended chat quality is judged by strong models (MT-Bench, AlpacaEval 2 with length control, Arena-Hard) or by human pairwise votes (LMArena). Judges have biases (position, length, self-preference); length-controlled AlpacaEval (2024) exists precisely because longer answers won unfairly.
>
> **Online monitoring.** Beyond benchmarks, watch generations from fixed prompts at every checkpoint: repetition, language mixing, formatting drift and degenerate outputs are often visible to a human before any metric moves.

> [!REMEMBER]
> - Steer pretraining by bits per byte per domain plus early-signal benchmarks chosen for monotonicity, low noise and above-chance small-scale scores.
> - SE \( = \sqrt{p(1-p)/n} \): 1 point on a ~1,000-question benchmark is noise; seeds add more.
> - pass@k needs the unbiased estimator; reasoning evals report avg@k or maj@k, and protocols differ across reports.

### Check yourself
- Why convert validation loss to bits per byte? :: Per-token loss depends on how much text each token covers; bits per byte normalises by raw text and is comparable across tokenizers.
- Why do small models score at chance on MMLU in multiple-choice format? :: They have not learned to map knowledge to answer letters; cloze scoring of full answer texts gives signal earlier.
- Two runs score 41.5% and 40.0% on ARC-Challenge (1,172 questions). Is one better? :: Not demonstrably: SE is about 1.4 points each, so the gap is within noise; use more seeds, a paired test or bigger benchmarks.
- What does pass@k measure and why the special estimator? :: The chance at least one of k samples is correct; computing it from n ≥ k samples with \( 1 - \binom{n-c}{k}/\binom{n}{k} \) is unbiased, unlike \( 1-(1-c/n)^k \).
- Why can a mid-schedule checkpoint mislead? :: Its learning rate has not decayed, so its loss and benchmarks are worse than the same model after a decay.

### Flashcards
- Bits per byte :: \( (\mathcal{L}_{\text{token}}/\ln 2) \times N_{\text{tokens}}/N_{\text{bytes}} \); tokenizer-independent loss.
- Standard error of accuracy :: \( \sqrt{p(1-p)/n} \); ~1.4 points for p = 0.4 and n = 1,172.
- Cloze vs MCF :: Cloze compares answer-text likelihoods (works for small models); MCF compares answer letters (needs format skill).
- Unbiased pass@k :: \( 1 - \binom{n-c}{k}/\binom{n}{k} \) from n samples with c correct (Chen et al. 2021).
- Early-signal benchmark criteria :: Monotonic over training, low variance across seeds, above chance at small scale.
- avg@k vs maj@k :: Mean accuracy over k samples vs accuracy of the majority-vote answer; reasoning reports use both.
- Length-controlled AlpacaEval :: Corrects LLM-judge preference for longer answers.


# The post-training pipeline: from base model to assistant
<!-- mins: 16 | tags: post-training, SFT, RLHF, DPO, RLVR, KL regularisation, InstructGPT, Llama 3, Tülu 3, DeepSeek-R1 -->

> [!TLDR]
> A pretrained base model continues documents; it does not answer, refuse, stop politely or reason on demand. Post-training turns it into an assistant in stages: supervised fine-tuning (SFT) on demonstrations, preference optimisation (reward model + PPO, or DPO) and, since 2024, reinforcement learning against verifiable rewards (RLVR) for math, code and reasoning. Every stage optimises "do better" while a KL term keeps the model close to where it started.

> [!DEF] Reinforcement learning from human feedback (RLHF)
> A post-training method in which humans compare pairs of model responses, a reward model is trained to predict their preferences, and the language model is then optimised with reinforcement learning to produce responses that reward model scores highly.

> [!DEF] Preference optimisation
> Any post-training method that learns from comparisons ("response A is better than response B") rather than from single ideal answers, either through a learned reward model plus RL or directly, as in DPO.

> [!DEF] Reinforcement learning with verifiable rewards (RLVR)
> Reinforcement learning in which the reward comes from an automatic check rather than a learned model of human taste: the final maths answer matches, the code passes its unit tests, or the output obeys a stated constraint.

> [!DEF] Kullback-Leibler divergence (KL divergence)
> A non-negative measure of how different one probability distribution is from a reference distribution; it is zero only when they are identical. In post-training it measures how far the trained model's output probabilities have drifted from the starting model's.

## The problem

Ask a base model "What is the capital of France?" and it may answer, or it may continue with "What is the capital of Germany?" because quiz lists on the web look like that. It has the knowledge but not the **behaviour**: no turn-taking, no notion of "the user wants an answer", no stopping rule, no safety policy, no habit of checking its work.

Pretraining cannot fix this by itself. The web contains few clean examples of an assistant behaving exactly as you want, and next-token prediction rewards imitating the average document, not the best answer.

## The intuition

Pretraining is medical school: years of reading that build broad knowledge. Post-training is residency: a short, supervised period that turns knowledge into reliable professional behaviour. Residency is far shorter than school, but without it you would not let the graduate near a patient.

```diagram
{"type":"flow","title":"A modern post-training pipeline","gap":[170,92],"nodes":[
 {"id":"base","label":"Base model","sub":"after mid-training","kind":"store","col":0,"row":0},
 {"id":"sft","label":"SFT","sub":"demonstrations","col":1,"row":0},
 {"id":"pref","label":"Preference opt.","sub":"DPO or RM + PPO","col":2,"row":0},
 {"id":"rl","label":"RL with verifiers","sub":"math, code, IF","col":2,"row":1,"hl":true},
 {"id":"merge","label":"Merge / distill","sub":"average, compress","col":1,"row":1},
 {"id":"rel","label":"Release","sub":"evals, safety","kind":"actor","col":0,"row":1}],
 "edges":[{"from":"base","to":"sft"},{"from":"sft","to":"pref"},{"from":"pref","to":"rl"},{"from":"rl","to":"merge"},{"from":"merge","to":"rel"},
 {"from":"rel","to":"sft","style":"dashed","label":"next round"}],
 "caption":"Stages are run in rounds: each round's best model generates the data for the next."}
```

> [!KEY]
> SFT teaches the **format and the first draft** of behaviour by imitation. Preference and RL stages teach the model to **prefer better outputs among its own samples**. Imitation sets the starting point; optimisation against a signal pushes past the demonstrations.

## How it works

### Stage 1: supervised fine-tuning

> [!DEF] Policy (reinforcement learning)
> The decision-making part of a reinforcement-learning system, the thing being trained. For an LLM the policy is the model itself: a probability distribution over the next token, and hence over whole responses, given the prompt.

Train on (prompt, ideal response) pairs with the ordinary next-token loss, counted only on response tokens:

$$
\mathcal{L}_{\text{SFT}}(\theta) = -\sum_{t \in \text{response}} \log \pi_\theta(y_t \mid x, y_{<t})
$$

\( \pi_\theta \) is the model (a "policy" in RL language), \( x \) the prompt, \( y_t \) the t-th response token and \( y_{<t} \) the tokens before it. Prompt tokens are masked out of the sum. Typical scale: tens of thousands to a few million examples, a few epochs, learning rate well below pretraining's.

### Stage 2 and 3: optimise against a signal

> [!DEF] Reward model (RM)
> A neural network, usually a copy of the LLM with its output layer replaced by a single number, trained to score how good a response is for a prompt, typically from human or AI preference comparisons.

Every later stage is a variant of one objective: maximise a reward while staying close to a reference model \( \pi_{\text{ref}} \) (usually the SFT model):

$$
\max_{\pi_\theta}\; \mathbb{E}_{x \sim \mathcal{D},\, y \sim \pi_\theta(\cdot \mid x)}\big[r(x,y)\big] \;-\; \beta\, \mathbb{D}_{\text{KL}}\big(\pi_\theta(\cdot \mid x) \,\|\, \pi_{\text{ref}}(\cdot \mid x)\big)
$$

\( \mathcal{D} \) is the prompt distribution, \( r(x,y) \) the reward for response \( y \), \( \mathbb{D}_{\text{KL}} \) the Kullback-Leibler divergence (how far the new distribution has moved from the reference) and \( \beta > 0 \) the strength of the leash. What changes between methods is where \( r \) comes from and how the optimisation is done:

| Method | Reward signal | Optimiser |
|---|---|---|
| RLHF (InstructGPT, 2022) | learned reward model from human comparisons | PPO, online sampling |
| DPO (Rafailov et al., 2023) | preference pairs, reward is implicit | classification-like loss, offline |
| RLVR (Tülu 3, 2024) | programmatic check: answer matches, tests pass | PPO or GRPO, online |
| Reasoning RL (DeepSeek-R1, 2025) | rule-based correctness + format rules | GRPO, very long rollouts |

### Rounds, not a single pass

> [!DEF] Rejection sampling (post-training)
> A data-generation loop: sample several responses per prompt from the current model, keep only the best one(s) as judged by a reward model or verifier, and use the kept responses as new SFT training data.

Real pipelines iterate. Llama 3 ("The Llama 3 Herd of Models", Meta, 2024) ran **six rounds**; in each, a new reward model was trained, the best current model sampled several responses per prompt, the reward model kept the best (rejection sampling) to form SFT data, then DPO ran on fresh preference pairs, with model weights averaged across runs at each stage. Each round's data comes from the previous round's model, so the data distribution tracks the model.

```diagram
{"type":"compare","title":"Four published recipes","cols":[
 {"title":"InstructGPT (2022)","points":["SFT on labeller demos","Reward model from rankings","PPO + KL penalty"],"verdict":"The RLHF template"},
 {"title":"Llama 3 (2024)","points":["6 rounds","Rejection-sampled SFT","DPO, no PPO","Weight averaging"],"verdict":"Iterative offline"},
 {"title":"Tülu 3 (2024)","points":["SFT on open + synthetic mix","DPO on on-policy pairs","RLVR on verifiable tasks"],"verdict":"Fully open recipe"},
 {"title":"DeepSeek-R1 (2025)","points":["Cold-start long-CoT SFT","GRPO reasoning RL","~800K rejection-sampled SFT","Final RL, all tasks"],"verdict":"RL-first reasoning","hl":true}]}
```

> [!ANALOGY]
> SFT is copying a master's worked solutions. Preference optimisation is the master marking two of your drafts "this one is better". RLVR is an answer key: you try many times and keep what checks out.

## Worked example: how small is post-training?

DeepSeek-V3's technical report (DeepSeek-AI, December 2024) breaks down its H800 GPU-hours: 2,664K for pretraining, 119K for context extension and **5K for post-training**, 2,788K in total.

- Post-training share: \( 5 / 2788 \approx 0.18\% \) of the compute.
- Tokens: an illustrative SFT set of 1.5 million examples at ~1,000 tokens each is 1.5B tokens; V3 pretrained on 14.8T tokens, so that is \( 1.5\times 10^9 / 1.48 \times 10^{13} \approx 0.01\% \) of the tokens seen.

So post-training is cheap in FLOPs but expensive in **people and iterations**: data curation, reward modelling, evaluation and many restarts. Reasoning-focused RL changes the arithmetic, because generating long rollouts is costly; the RL lesson works through that.

## In code

> [!TRY] The KL-regularised optimum on a toy "model"
> Five response styles stand in for all possible answers. The closed-form solution of the objective above is \( \pi^*(y) \propto \pi_{\text{ref}}(y)\, e^{r(y)/\beta} \) (derived in the Deep section). Watch reward rise and KL grow as the leash \( \beta \) loosens.
> ```python
> import numpy as np
>
> styles = ["continues the doc", "rambling answer", "correct, terse", "correct, helpful", "confident & wrong"]
> base   = np.array([0.50, 0.20, 0.10, 0.05, 0.15])     # base model: mostly continues documents
> demo   = np.array([0.00, 0.10, 0.30, 0.60, 0.00])     # what SFT demonstrations look like
> reward = np.array([-1.0, 0.0, 0.6, 1.0, -0.5])        # a reward model's opinion of each style
>
> def kl(p, q):
>     m = p > 0
>     return float(np.sum(p[m] * np.log(p[m] / q[m])))
>
> # SFT = minimise cross-entropy to the demos; partial training ends between base and demos
> sft = 0.2 * base + 0.8 * demo
> print("SFT model:", np.round(sft, 3), " E[r] =", round(float(sft @ reward), 3))
>
> for beta in [10.0, 1.0, 0.3, 0.1, 0.03]:
>     w = sft * np.exp(reward / beta)                    # pi* ∝ pi_ref * exp(r / beta)
>     pstar = w / w.sum()
>     print(f"beta={beta:5.2f}  E[r]={pstar @ reward:6.3f}  KL(pi*||sft)={kl(pstar, sft):5.3f}  "
>           f"top style = {styles[int(pstar.argmax())]}")
> ```
> Large \( \beta \) keeps the SFT model almost unchanged; small \( \beta \) collapses onto the single highest-reward style. In real models a collapsed policy exploits the reward model's mistakes, which is why \( \beta \) is never near zero.

> [!PITFALL]
> Thinking post-training only adds behaviour. It also removes some: InstructGPT reported an "alignment tax" (regressions on some public NLP benchmarks) and mitigated it by mixing pretraining gradients into PPO. Modern teams watch a broad eval suite after every stage, because a gain on chat can cost math, multilinguality or calibration.

> [!DEEP] Why the KL-regularised objective has a closed-form optimum, and what it implies
> For a single prompt, write the objective as \( J(\pi) = \sum_y \pi(y) r(y) - \beta \sum_y \pi(y)\log\frac{\pi(y)}{\pi_{\text{ref}}(y)} \). Define \( Z = \sum_y \pi_{\text{ref}}(y) e^{r(y)/\beta} \) and \( \pi^*(y) = \pi_{\text{ref}}(y)e^{r(y)/\beta}/Z \). Then
>
> $$
> J(\pi) = -\beta \sum_y \pi(y) \log\frac{\pi(y)}{\pi^*(y)} + \beta \log Z = -\beta\, \mathbb{D}_{\text{KL}}(\pi \,\|\, \pi^*) + \beta \log Z .
> $$
>
> \( \beta \log Z \) does not depend on \( \pi \), and KL is zero only when \( \pi = \pi^* \), so \( \pi^* \) is the unique maximiser. Three consequences experts lean on:
>
> 1. **The optimum reweights, it does not invent.** A response with \( \pi_{\text{ref}}(y) = 0 \) stays at zero. RL sharpens what the SFT model can already sample; this is the formal version of "post-training elicits". Debates in 2025 (for example "Does Reinforcement Learning Really Incentivize Reasoning Capacity in LLMs Beyond the Base Model?", Yue et al., 2025) are about how far this holds in practice, when sampling is finite and RL runs are long.
> 2. **DPO falls out of it.** Solving for \( r \) gives \( r(y) = \beta \log\frac{\pi^*(y)}{\pi_{\text{ref}}(y)} + \beta\log Z \); substituting into a preference model gives DPO (preference lesson).
> 3. **Online vs offline.** PPO and GRPO sample from the current policy (on-policy), so they see and correct their own mistakes. DPO trains on a fixed set of pairs (offline); Llama 3 and Tülu 3 recover some on-policy benefit by generating each round's pairs with the latest model.
>
> **Where the boundary is moving.** Mid-training already injects instruction and reasoning data before post-training starts, so "base" models of 2025 often follow instructions. Reasoning models spend far more compute on RL than chat models of 2023 did; DeepSeek-V3's 0.18% is a 2024 chat-model figure, not a law. "SFT Memorizes, RL Generalizes" (Chu et al., 2025) is one study arguing that RL transfers better out of distribution while SFT stabilises output format; most recipes use both for that reason.

> [!REMEMBER]
> - Base model = knowledge; post-training = behaviour, format and elicitation, in stages: SFT → preference optimisation → RL with verifiable rewards, iterated in rounds.
> - All later stages optimise \( \mathbb{E}[r] - \beta\,\mathbb{D}_{\text{KL}}(\pi\|\pi_{\text{ref}}) \), whose optimum is \( \pi_{\text{ref}} e^{r/\beta}/Z \): a reweighting of what the model can already do.
> - Post-training is a tiny share of FLOPs for chat models (DeepSeek-V3: ~0.2%) but most of the iteration effort.

### Check yourself
- Why does a base model sometimes answer a question with another question? :: It imitates documents; quiz lists on the web continue with more questions, and nothing taught it the assistant turn-taking behaviour.
- What does the \( \beta\,\mathbb{D}_{\text{KL}} \) term in the post-training objective do? :: Penalises drifting from the reference (SFT) model, preserving fluency and limiting exploitation of reward-model errors.
- What is the optimal policy of the KL-regularised objective? :: \( \pi^*(y) \propto \pi_{\text{ref}}(y)\exp(r(y)/\beta) \): the reference reweighted by exponentiated reward.
- How did Llama 3 structure post-training? :: Six rounds of reward modelling, rejection-sampled SFT and DPO (no PPO), with weight averaging and each round's data from the latest model.
- Name the three stages of Tülu 3. :: SFT, DPO, then RLVR (RL with verifiable rewards).

### Flashcards
- Post-training stages (2024-25 standard) :: SFT → preference optimisation (DPO or RM + PPO) → RL with verifiable rewards, iterated.
- KL-regularised RL objective :: \( \max_\pi \mathbb{E}[r] - \beta\,\mathbb{D}_{\text{KL}}(\pi\|\pi_{\text{ref}}) \).
- Optimal policy of the KL objective :: \( \pi_{\text{ref}}(y)e^{r(y)/\beta}/Z \); cannot put mass where \( \pi_{\text{ref}} = 0 \).
- Rejection sampling (post-training sense) :: Sample K responses per prompt, keep the best by reward model or verifier, train on them with SFT.
- Alignment tax :: Benchmark regressions caused by alignment training (InstructGPT, 2022).
- DeepSeek-V3 post-training compute :: 5K of 2,788K H800 GPU-hours, about 0.18%.
- RLVR :: RL where the reward is a programmatic check (answer match, unit tests, constraint check); named in Tülu 3 (2024).

# SFT data: sourcing, synthesis, filtering, chat templates, packing and loss masking
<!-- mins: 18 | tags: SFT, instruction tuning, synthetic data, Magpie, personas, chat template, packing, loss masking -->

> [!TLDR]
> Supervised fine-tuning is only as good as its (prompt, response) pairs and the plumbing that feeds them. Strong recipes gather diverse prompts (real user logs, persona-driven and template-driven synthesis), get responses from a strong teacher or the model's own best samples, filter hard (verifiers, judges, dedup, decontamination), then render everything in one exact chat template, compute the loss only on assistant tokens and pack sequences without letting examples attend to each other.

> [!DEF] Chat template
> The exact text format, including special role-marker tokens, used to turn a multi-turn conversation (system, user, assistant, tool messages) into a single token sequence; the same template must be used in training and at serving time.
> *Example:* ChatML wraps each turn as `<|im_start|>user ... <|im_end|>`.

> [!DEF] Loss masking
> Excluding chosen token positions from the training loss by giving them an "ignore" label, so the model is still shown those tokens as context but is not trained to produce them; in SFT the user prompt is usually masked.

> [!DEF] Sequence packing
> Concatenating several short training examples into one fixed-length row instead of padding each to the maximum length, which avoids wasting compute on padding tokens; done properly, the examples cannot attend to each other.

> [!DEF] Synthetic data
> Training data generated by a model (prompts, responses or both) rather than written by people, usually followed by filtering for correctness and diversity.

## The problem

SFT failures are rarely dramatic. A model trained on prompts that are all short English questions refuses long German ones. A template that differs by one newline between training and serving makes outputs subtly worse. Forgetting to train on the end-of-turn token makes the model ramble into a fake "User:" turn. Loss averaged the wrong way over-weights one-line answers.

None of these crash; they quietly cost points on every evaluation.

## The intuition

Think of SFT data as a **style guide plus worked examples**. LIMA ("LIMA: Less Is More for Alignment", Zhou et al., 2023) showed that 1,000 carefully curated examples already teach a strong base model the assistant format. But skills such as math, code and precise instruction following need many more examples: Tülu 3's SFT mix (Ai2, 2024) has roughly 939K examples from 18 sources.

```diagram
{"type":"flow","title":"Building an SFT mix","gap":[170,92],"nodes":[
 {"id":"p","label":"Prompts","sub":"logs, personas, tasks","col":0,"row":0},
 {"id":"r","label":"Responses","sub":"teacher or self + RM","col":1,"row":0},
 {"id":"f","label":"Filter","sub":"verify, judge, dedup","col":2,"row":0,"hl":true},
 {"id":"d","label":"Decontaminate","sub":"vs eval sets","col":2,"row":1},
 {"id":"m","label":"Mix","sub":"per-skill ratios","col":1,"row":1},
 {"id":"t","label":"Template, mask, pack","sub":"tokens + labels","kind":"tensor","col":0,"row":1}],
 "edges":[{"from":"p","to":"r"},{"from":"r","to":"f"},{"from":"f","to":"d"},{"from":"d","to":"m"},{"from":"m","to":"t"}],
 "caption":"Most of the effort is in the filter: a bad response teaches confidently wrong behaviour."}
```

> [!ANALOGY]
> The chat template is a script's stage directions. "USER:" and "ASSISTANT:" markers tell the actor whose line it is. If rehearsal uses one notation and opening night another, the actor stumbles even though they know every line.

## How it works

### 1. Sourcing prompts

- **Real user prompts**: logs such as WildChat or LMSYS-Chat-1M (2023-24) capture what people actually ask, including messy, multi-turn and multilingual requests. They need PII scrubbing and licence checks.
- **Task collections**: FLAN-style reformatted datasets, math problem sets, coding problems, safety prompts.
- **Synthetic prompts**: Self-Instruct (2022) bootstraps from seed tasks; Evol-Instruct (WizardLM, 2023) rewrites prompts to be harder; Tülu 3 conditions on ~250K personas from Persona Hub (2024) to generate skill-targeted prompts ("a nurse writing a shift schedule in Python"); Magpie (2024) feeds an aligned open model only the **pre-query part of its chat template**, so it autocompletes a plausible user question, then asks it to answer.

### 2. Getting responses

Responses come from a stronger teacher model (check its terms of use), from humans, or from the model itself via **rejection sampling**: sample several responses, keep the one a reward model or verifier scores highest (Llama 3, 2024). Math answers can be checked against references; code can be executed against tests.

### 3. Filtering and mixing

Typical filters: verifier pass, LLM-judge quality score, length and format checks, near-duplicate removal, n-gram decontamination against benchmarks, refusal balance (enough refusals for harmful requests, few for benign ones). The mix is then tuned by ablation, per skill, exactly like a pretraining mixture.

### 4. Chat template, masking and packing

A conversation becomes one token sequence with special tokens marking roles. ChatML-style templates use `<|im_start|>user ... <|im_end|>`; Llama 3 uses `<|start_header_id|>user<|end_header_id|>` and ends each turn with `<|eot_id|>`. Labels copy the input but set every non-assistant position to an ignore value, so the loss is

$$
\mathcal{L} = \frac{\sum_{i}\sum_{t} m_{i,t}\,\big(-\log \pi_\theta(x_{i,t+1} \mid x_{i,\le t})\big)}{\sum_i \sum_t m_{i,t}}
$$

where \( i \) indexes sequences in the (whole, accumulated) batch, \( t \) positions, \( x_{i,t+1} \) the next token and \( m_{i,t} \in \{0,1\} \) the loss mask: 1 only when the next token belongs to an assistant turn, including its end-of-turn token. Dividing by the total count of unmasked tokens gives every trained token equal weight.

**Packing** concatenates several examples into one fixed-length row to avoid padding. Done naively, tokens of example B can attend to example A. The fix is variable-length attention: reset position ids at each boundary and pass cumulative sequence lengths (`cu_seqlens`) to FlashAttention, giving a block-diagonal causal mask.

```diagram
{"type":"array","title":"One packed row: two examples","rows":[
 {"label":"token","cells":["U:","Hi","A:","Yo","EOT","U:","2+2","A:","4","EOT"]},
 {"label":"pos","cells":[0,1,2,3,4,5,6,7,8,9]},
 {"label":"loss","cells":[1,1,1,1,1,1,1,1,1,1]}],"indices":false,
 "caption":"U: and A: stand for the user and assistant header tokens; EOT is the end-of-turn token.",
  "note":"Naive: positions run on and every token is trained, prompts included.",
 "steps":[
  {"note":"Naive: positions run on and every token is trained, prompts included."},
  {"rows":[
   {"label":"token","cells":["U:","Hi","A:","Yo","EOT","U:","2+2","A:","4","EOT"]},
   {"label":"pos","cells":[0,1,2,3,4,5,6,7,8,9]},
   {"label":"loss","cells":[0,0,0,1,1,0,0,0,1,1],"ok":[3,4,8,9],"dim":[0,1,2,5,6,7]}],
   "note":"Loss mask: only assistant tokens and their end-of-turn token are trained."},
  {"rows":[
   {"label":"token","cells":["U:","Hi","A:","Yo","EOT","U:","2+2","A:","4","EOT"],"hl":[5]},
   {"label":"pos","cells":[0,1,2,3,4,0,1,2,3,4],"hl":[5,6,7,8,9]},
   {"label":"loss","cells":[0,0,0,1,1,0,0,0,1,1],"ok":[3,4,8,9],"dim":[0,1,2,5,6,7]}],
   "note":"Positions reset at the boundary and varlen attention stops example 2 from seeing example 1."}]}
```

> [!KEY]
> Three invariants: the **same template** at training and inference; loss on **assistant tokens and end-of-turn only**; packed examples **cannot attend across boundaries**. Get these right before tuning anything else.

## Worked example: padding vs packing, and loss weighting

Eight examples of lengths 300, 1,200, 450, 3,900, 800, 150, 2,000 and 600 tokens (9,400 in total), maximum length 4,096.

- **Pad each to 4,096**: \( 9{,}400 / (8 \times 4{,}096) = 28.7\% \) of computed tokens are real.
- **Pack (first-fit decreasing)**: rows {3,900, 150}, {2,000, 1,200, 800}, {600, 450, 300}. Three rows: \( 9{,}400 / 12{,}288 = 76.5\% \). Same data, 2.7× fewer rows.

> [!DEF] Gradient accumulation
> Running several small micro-batches forward and backward, adding up their gradients, and taking one optimiser step at the end, so the update matches that of one larger batch that would not fit in memory.

Now weighting. Sequence A has 10 assistant tokens, sequence B has 1,000. If you average loss within each sequence and then across sequences, each sequence gets weight 1/2, so each token of A counts \( (1/2)/10 = 0.05 \) and each token of B counts \( (1/2)/1000 = 0.0005 \): A's tokens are weighted 100× more. Token-level normalisation weights all 1,010 tokens equally. Neither is "wrong", but changing it silently changes your recipe, and with gradient accumulation it must be computed over the **whole accumulated batch** (Hugging Face fixed exactly this bug in October 2024).

## In code

> [!TRY] Masks, position ids, a block-diagonal attention mask, and loss normalisation
> NumPy only. Packs examples, builds labels with an ignore value, and compares normalisations.
> ```python
> import numpy as np
> IGN = -100
>
> def render(turns):
>     """turns: list of (role, token_ids). Returns ids and a mask that is 1 on assistant tokens + end-of-turn."""
>     ids, mask = [], []
>     for role, toks in turns:
>         header = [1000 if role == "user" else 1001]         # stand-ins for role header tokens
>         body = toks + [1002]                                # 1002 = end-of-turn token
>         ids += header + body
>         mask += [0] * len(header) + ([1] * len(body) if role == "assistant" else [0] * len(body))
>     return ids, mask
>
> ex1 = render([("user", [5, 6, 7]), ("assistant", [8, 9])])
> ex2 = render([("user", [11]), ("assistant", [12, 13, 14, 15]), ("user", [16]), ("assistant", [17])])
>
> # Pack into one row: concatenate, reset positions, remember boundaries (cu_seqlens)
> ids  = np.array(ex1[0] + ex2[0])
> m    = np.array(ex1[1] + ex2[1])
> lens = [len(ex1[0]), len(ex2[0])]
> cu   = np.cumsum([0] + lens)                                # cumulative lengths, as FlashAttention varlen expects
> pos  = np.concatenate([np.arange(n) for n in lens])
> labels = np.where(np.roll(m, -1) == 1, np.roll(ids, -1), IGN)   # predict next token only if it is trained
> labels[cu[1:] - 1] = IGN                                    # never predict across a boundary
> print("ids   ", ids); print("pos   ", pos); print("labels", labels)
>
> T = len(ids)
> seg = np.repeat(np.arange(len(lens)), lens)
> attn = (seg[:, None] == seg[None, :]) & (np.arange(T)[:, None] >= np.arange(T)[None, :])   # (T, T)
> print("mask rows 6-11 (boundary after position 8):\n", attn[6:12, 4:12].astype(int))
>
> # Padding vs packing efficiency (first-fit decreasing)
> L, maxlen = [300, 1200, 450, 3900, 800, 150, 2000, 600], 4096
> rows = []
> for n in sorted(L, reverse=True):
>     for r in rows:
>         if sum(r) + n <= maxlen:
>             r.append(n); break
>     else:
>         rows.append([n])
> print(f"padding efficiency {sum(L) / (len(L) * maxlen):.3f}; packed into {len(rows)} rows: {sum(L) / (len(rows) * maxlen):.3f}", rows)
>
> # Loss normalisation: per-sequence mean vs token mean, with gradient accumulation
> rng = np.random.default_rng(0)
> nll = [rng.uniform(0.5, 1.5, n) for n in (10, 1000, 40, 300)]    # per-token losses for 4 sequences
> micro = [nll[:2], nll[2:]]                                       # 2 micro-batches of 2 sequences
> token_mean = np.concatenate(nll).mean()
> seq_mean = np.mean([x.mean() for x in nll])
> buggy = np.mean([np.concatenate(mb).mean() for mb in micro])     # mean of micro-batch token means
> print(f"token-level {token_mean:.4f}  per-sequence {seq_mean:.4f}  mean-of-microbatch-means {buggy:.4f}")
> ```
> The three numbers differ because they weight tokens differently. The third is the gradient-accumulation bug: micro-batches with few tokens get the same weight as micro-batches with many.

> [!PITFALL]
> Tokenising the template piecewise. If you tokenise "assistant header" and "response" separately and concatenate, token boundaries can differ from what the server produces when it tokenises the whole string, so the model sees slightly different sequences in production. Render the full conversation with the tokenizer's own chat template, then derive the mask from character or turn offsets.

> [!PITFALL]
> Never training the end-of-turn token. If labels mask it out, the model never learns to stop, and generation continues into an invented user turn. Always include the end-of-turn (or EOS) token in the trained positions.

> [!DEEP] What the research says about SFT data
> **Quality vs quantity.** LIMA's "superficial alignment hypothesis" (2023) holds for format and tone: a small, diverse, high-quality set suffices. It does not hold for skills: Tülu 3 (2024) found that adding targeted math, code and instruction-following data (much of it synthetic) moved the matching benchmarks, and capability-oriented sets for reasoning models run to hundreds of thousands of long traces (DeepSeek-R1's ~800K, 2025).
>
> **Diversity is a first-class metric.** Synthetic pipelines collapse to a few phrasings unless forced apart: persona conditioning, topic taxonomies, Evol-style rewriting and embedding-based near-dedup are the standard tools. Magpie (2024) showed that sampling the "user" slot of an aligned model's own template yields surprisingly diverse prompts; Magpie-trained Llama 3 8B models approached the official instruct model on AlpacaEval and Arena-Hard with SFT alone.
>
> **Loss on prompts?** Masking prompts is the default, but "Instruction Tuning With Loss Over Instructions" (Shi et al., 2024) found that also training on instruction tokens can help when outputs are short and data is small. The default stays, but it is a tunable choice, not a law.
>
> **Distilling closed models.** Many open SFT sets are generated by proprietary models, which carries licence restrictions and imports that model's style and refusals. "The False Promise of Imitating Proprietary LLMs" (Gudibande et al., 2023) showed imitation copies style far better than factuality: crowd raters liked imitators, targeted benchmarks did not improve.
>
> **Decontamination.** Synthetic prompts generated by models that saw benchmarks can reproduce test questions near-verbatim. Tülu 3 ran n-gram overlap checks of its SFT data against its evaluation suite and removed or replaced overlapping datasets; do the same for every synthetic source.
>
> **Reasoning-era templates.** Templates now carry thinking blocks (`<think> ... </think>`), tool calls and tool results. Decide per role whether tokens are trained (tool outputs usually are not; the model did not write them) and whether past turns' thinking is kept in context, and make serving match.

> [!REMEMBER]
> - Prompts: real logs + targeted synthesis (personas, Evol, Magpie); responses: strong teacher or rejection sampling; then verify, judge, dedup, decontaminate, and mix by ablation.
> - One template everywhere; loss only on assistant tokens plus end-of-turn; normalise by trained tokens over the whole accumulated batch.
> - Pack with boundaries: reset position ids and use varlen attention so examples never see each other.

### Check yourself
- Why must the end-of-turn token have a training label? :: Otherwise the model never learns to stop and continues into an invented next turn.
- What goes wrong if you pack examples without boundary handling? :: Tokens attend to unrelated previous examples and positions keep counting, so training contexts differ from inference.
- How does Magpie generate prompts? :: It gives an aligned open model only the pre-query part of its chat template, so the model writes a plausible user instruction, then it answers it.
- Two sequences have 10 and 1,000 trained tokens. Under per-sequence averaging, how much more is each token of the short one weighted? :: 100× (each sequence gets half the weight, spread over 10 vs 1,000 tokens).
- Why did LIMA's 1,000 examples work, and why do Tülu 3 and R1 use far more? :: Format and style are learned from few examples; skills like math, code and long reasoning need volume.

### Flashcards
- Loss masking (SFT) :: Train only on assistant tokens and their end-of-turn token; prompt and system tokens get an ignore label.
- Packing done right :: Concatenate examples, reset position ids per example, use varlen attention (cu_seqlens) for a block-diagonal causal mask.
- Gradient-accumulation loss bug :: Averaging per-micro-batch means instead of dividing total loss by total trained tokens across the accumulated batch.
- LIMA (2023) :: 1,000 curated examples suffice for assistant format: the superficial alignment hypothesis.
- Tülu 3 SFT mix :: ~939K examples from 18 sources, including persona-driven synthetic math, code and instruction-following data.
- Magpie (2024) :: Synthesises prompts by sampling the user slot of an aligned model's own chat template.
- Rejection sampling for SFT :: Sample K responses, keep the best by reward model or verifier, fine-tune on the winners.

# Preference data and reward models: from Bradley-Terry to DPO
<!-- mins: 20 | tags: preference data, reward model, Bradley-Terry, RLHF, DPO, overoptimisation, RewardBench -->

> [!TLDR]
> People cannot write the perfect answer, but they can say which of two answers is better. The Bradley-Terry model turns such comparisons into a scalar reward: \( P(y_w \succ y_l) = \sigma(r(y_w) - r(y_l)) \), trained with the loss \( -\log\sigma(r_w - r_l) \). A reward model is an LLM with a scalar head fitted this way. DPO skips the separate reward model by plugging the KL-optimal policy into the same equation.

> [!DEF] Preference pair
> One unit of preference data: a prompt plus two responses to it, labelled with which one a human or AI judge preferred (the "chosen" or winning response) and which they did not (the "rejected" or losing one).

> [!DEF] Bradley-Terry model
> A statistical model of pairwise comparisons that gives every item a hidden score and says the probability that A beats B is the sigmoid of the score difference, \( \sigma(r_A - r_B) \); fitting scores to observed wins is how reward models are trained.
> *Example:* a score gap of 0.8 means the higher-scored answer wins about 69% of the time.

> [!DEF] Direct preference optimisation (DPO)
> A preference-optimisation method that trains the language model directly on preference pairs with a classification-style loss, raising the probability of chosen responses relative to rejected ones (each measured against a frozen reference model), with no separate reward model and no RL sampling loop.

> [!DEF] Reward overoptimisation
> What happens when a policy is pushed too hard to maximise a learned reward model: the proxy score keeps rising, but true quality (as judged by people or a better model) peaks and then falls, because the policy starts exploiting the reward model's errors.

## The problem

SFT imitates demonstrations, so it can never be better than the demonstrators, and good demonstrations are slow to write. You want a signal that can rank the model's own outputs, including outputs better than any human wrote.

Comparisons provide it. Judging "A is better than B" takes seconds, scales to millions of labels, and works even when neither answer is perfect. The question is how to turn noisy binary choices into a number that RL can maximise.

## The intuition

Chess ratings solve the same problem. You never observe a player's "true strength", only wins and losses. Elo assumes each player has a hidden score and the chance of winning depends only on the score **difference**. Fit the scores so the observed results are likely, and you can predict any match-up. A reward model is an Elo system for answers.

```diagram
{"type":"flow","title":"From comparisons to a reward model","gap":[170,92],"nodes":[
 {"id":"x","label":"Prompt x","col":0,"row":0},
 {"id":"s","label":"Sample 2+ responses","sub":"current models","col":1,"row":0},
 {"id":"h","label":"Annotator or AI judge","sub":"picks + strength","kind":"actor","col":2,"row":0},
 {"id":"d","label":"Pairs (x, y_w, y_l)","kind":"store","col":2,"row":1},
 {"id":"rm","label":"Reward model","sub":"LLM + scalar head","col":1,"row":1,"hl":true},
 {"id":"use","label":"Use","sub":"PPO, rejection sampling","col":0,"row":1}],
 "edges":[{"from":"x","to":"s"},{"from":"s","to":"h"},{"from":"h","to":"d"},{"from":"d","to":"rm","label":"BT loss"},{"from":"rm","to":"use"}],
 "caption":"Responses come from the current models, so each round's comparisons cover what the policy actually produces."}
```

## How it works

### The Bradley-Terry model

Assume every response \( y \) to prompt \( x \) has a latent quality \( r(x,y) \), and an annotator's judgement is that quality plus noise: \( u = r + \varepsilon \). If the noise \( \varepsilon \) is independent and follows a standard Gumbel distribution (the distribution of a maximum of many small effects), the difference of two such noises follows a logistic distribution, and

$$
P(y_w \succ y_l \mid x) = \frac{e^{r(x,y_w)}}{e^{r(x,y_w)} + e^{r(x,y_l)}} = \sigma\big(r(x,y_w) - r(x,y_l)\big)
$$

where \( y_w \) is the preferred ("winning") response, \( y_l \) the other, and \( \sigma(z) = 1/(1+e^{-z}) \) the logistic sigmoid. Only differences matter: adding a constant to every reward changes nothing.

### Fitting a reward model

Parameterise \( r_\phi(x,y) \) as an LLM (usually initialised from the SFT model) whose final hidden state at the last token feeds a linear layer that outputs one number. Maximum likelihood over a dataset \( \mathcal{D} \) of pairs gives

$$
\mathcal{L}_{\text{RM}}(\phi) = -\,\mathbb{E}_{(x, y_w, y_l) \sim \mathcal{D}} \Big[\log \sigma\big(r_\phi(x,y_w) - r_\phi(x,y_l)\big)\Big]
$$

with gradient \( -(1-\sigma(\Delta))\,(\nabla r_w - \nabla r_l) \), where \( \Delta = r_w - r_l \). Pairs the model already ranks confidently (\( \sigma(\Delta) \to 1 \)) contribute almost nothing; mistakes contribute most.

```diagram
{"type":"plot","title":"Bradley-Terry: win probability vs reward gap","x":[-5,5],"y":[0,1],"xlabel":"r_w − r_l","ylabel":"P(y_w preferred)","series":[
 {"label":"σ(Δ)","fn":"sigmoid(x)"},{"label":"loss −log σ(Δ) / 5","fn":"-log(sigmoid(x))/5","style":"dashed"}],
 "marks":[{"at":[0.8,0.69],"label":"Δ = 0.8 → 0.69"},{"y":0.5}],
 "caption":"A gap of 0.8 means a 69% win rate; the loss keeps pushing until wrong-way pairs are fixed."}
```

### Collecting the data

- **Ratings with strength.** Llama 2 (2023) asked annotators to rate "significantly better" to "negligibly better" and added a margin to the loss; Llama 3 (2024) dropped the margin term, kept only clearly-separated pairs, and let annotators **edit** the chosen response, giving rankings edited > chosen > rejected.
- **Rankings.** InstructGPT (2022) had labellers rank 4 to 9 responses per prompt; a ranking of \( K \) yields \( \binom{K}{2} \) pairs, all trained in one batch so a prompt's pairs do not overfit separately.
- **AI feedback.** Constitutional AI (Anthropic, 2022) and UltraFeedback (2023) use a strong model as the judge. Tülu 3 (2024) built most preferences this way, pairing its own SFT model's outputs (on-policy) with other models' outputs.

### DPO: the reward model you do not train

The post-training overview showed the KL-regularised optimum \( \pi^*(y \mid x) = \pi_{\text{ref}}(y \mid x)\, e^{r(x,y)/\beta} / Z(x) \). Solve for the reward:

$$
r(x,y) = \beta \log \frac{\pi^*(y \mid x)}{\pi_{\text{ref}}(y \mid x)} + \beta \log Z(x)
$$

Substitute into Bradley-Terry. The awkward \( \beta\log Z(x) \) is the same for both responses and cancels in the difference. Replacing \( \pi^* \) with the trainable \( \pi_\theta \) gives Direct Preference Optimization (Rafailov et al., 2023):

$$
\mathcal{L}_{\text{DPO}}(\theta) = -\,\mathbb{E}\left[\log \sigma\!\left(\beta \log\frac{\pi_\theta(y_w \mid x)}{\pi_{\text{ref}}(y_w \mid x)} - \beta \log\frac{\pi_\theta(y_l \mid x)}{\pi_{\text{ref}}(y_l \mid x)}\right)\right]
$$

\( \beta \) is the KL strength, \( \pi_{\text{ref}} \) the frozen SFT model, and each log-probability is the sum over the response's tokens. The quantity \( \beta \log(\pi_\theta/\pi_{\text{ref}}) \) is DPO's **implicit reward**.

> [!KEY]
> Bradley-Terry links a scalar reward to pairwise preferences through a sigmoid of the difference. Fit that sigmoid with a separate network and you get a reward model for PPO; express the reward through the policy itself and you get DPO.

> [!ANALOGY]
> A wine judge cannot tell you a wine is "7.3", but will reliably say which of two glasses is better. Ask enough pairwise questions and a consistent score sheet emerges, up to an arbitrary zero point.

## Worked example: one pair, two ways

**Reward model.** For a pair the RM scores \( r_w = 1.2 \) and \( r_l = 0.4 \). Then \( \Delta = 0.8 \), \( \sigma(0.8) = 0.690 \), loss \( = -\ln 0.690 = 0.371 \), and the gradient scale is \( 1 - 0.690 = 0.31 \). Had the RM ranked them the wrong way (\( \Delta = -0.8 \)), the loss would be \( 1.171 \) with gradient scale 0.69: more than twice the push.

**DPO.** With \( \beta = 0.1 \), suppose that relative to the reference, the policy has raised the chosen response's log-probability by 2.0 nats and lowered the rejected one's by 1.0 nat. The implicit reward gap is \( 0.1 \times (2.0 - (-1.0)) = 0.3 \), \( \sigma(0.3) = 0.574 \), loss \( 0.554 \). DPO keeps widening the gap; \( \beta \) sets how many nats of drift buy one unit of reward.

**Annotator ceiling.** InstructGPT reported that its trained labellers agreed with each other on about 73% of comparisons. A reward model's held-out pairwise accuracy cannot meaningfully exceed the agreement of the labels it was trained on.

## In code

> [!TRY] Fit a Bradley-Terry reward model, then verify DPO's optimum
> Part 1 fits a linear reward model on synthetic preferences. Part 2 runs DPO on a tabular policy and checks that it converges to \( \pi_{\text{ref}}\,e^{r/\beta}/Z \).
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> sig = lambda z: 1 / (1 + np.exp(-z))
>
> # Part 1: responses have features; true reward is linear; annotators follow Bradley-Terry
> d, N = 8, 4000
> w_true = rng.normal(size=d)
> A, B = rng.normal(size=(N, d)), rng.normal(size=(N, d))              # two responses per prompt, (N, d)
> a_wins = rng.random(N) < sig((A - B) @ w_true)
> Xw, Xl = np.where(a_wins[:, None], A, B), np.where(a_wins[:, None], B, A)
> tr, te = slice(0, 3000), slice(3000, N)
> w = np.zeros(d)
> for step in range(500):
>     delta = (Xw[tr] - Xl[tr]) @ w                                        # r_w - r_l, (3000,)
>     grad = -((1 - sig(delta))[:, None] * (Xw[tr] - Xl[tr])).mean(0)       # d/dw of -log sigma(delta)
>     w -= 0.5 * grad
> acc = np.mean((Xw[te] - Xl[te]) @ w > 0)
> ceiling = np.mean(((Xw[te] - Xl[te]) @ w_true) > 0)                     # even the TRUE reward disagrees with noisy labels
> print(f"held-out pairwise acc {acc:.3f}; true-reward acc on same labels {ceiling:.3f}; cos(w, w_true) "
>       f"{w @ w_true / np.linalg.norm(w) / np.linalg.norm(w_true):.3f}")
>
> # Part 2: DPO on one prompt with 6 possible responses (a tabular policy)
> r = np.array([0.0, 1.0, 2.0, -1.0, 0.5, 1.5])                         # true rewards
> ref = np.array([0.30, 0.25, 0.05, 0.20, 0.15, 0.05])                  # SFT reference policy
> beta = 0.5
> P = sig(r[:, None] - r[None, :])                                       # P[i, j] = P(i preferred over j)
> theta = np.log(ref).copy()                                             # start at the reference
> for step in range(5000):
>     logratio = theta - np.log(np.exp(theta).sum()) - np.log(ref)       # log pi/pi_ref per response
>     z = beta * (logratio[:, None] - logratio[None, :])                 # implicit reward gaps, (6, 6)
>     g = beta * (sig(z) - P)                                            # expected dLoss/dz over both orders
>     theta -= 0.5 * (g.sum(1) - g.sum(0))                               # chain rule through z_ij
> pi = np.exp(theta) / np.exp(theta).sum()
> target = ref * np.exp(r / beta); target /= target.sum()
> print("DPO policy  ", np.round(pi, 3)); print("ref*e^(r/b) ", np.round(target, 3))
> ```
> The fitted reward model's accuracy matches what the true reward achieves on the same noisy labels: label noise, not model size, sets the ceiling. DPO's tabular solution lands on \( \pi_{\text{ref}}e^{r/\beta}/Z \), the KL-optimal policy, without ever building \( r \) explicitly.

> [!PITFALL]
> Length bias. Annotators and AI judges tend to prefer longer answers, so reward models learn "longer is better", and policies optimised against them get verbose without getting better. Check the correlation between reward and length, length-balance your pairs, and evaluate with length-controlled metrics.

> [!PITFALL]
> Treating a reward model as ground truth. It is a proxy fitted on a finite distribution. Push a policy far from that distribution and the RM's errors become the policy's goals; this is reward hacking, measured below.

> [!DEEP] Expert notes: overoptimisation, DPO failure modes, and RM variants
> **Overoptimisation has a shape.** "Scaling Laws for Reward Model Overoptimization" (Gao, Schulman and Hilton, 2022) trained policies against a proxy RM and scored them with a larger "gold" RM. With \( d = \sqrt{\mathbb{D}_{\text{KL}}(\pi \| \pi_{\text{init}})} \), gold reward followed \( d(\alpha - \beta d) \) for best-of-n and \( d(\alpha - \beta \log d) \) for RL: it rises, peaks, then falls while the proxy keeps rising. Bigger RMs and more preference data push the peak further out. Best-of-n's KL is analytic: \( \log n - (n-1)/n \).
>
> **Why not derive \( \mathcal{L}_{\text{RM}} \) for rankings?** You can: Plackett-Luce generalises Bradley-Terry to full rankings by choosing the best, then the best of the rest, and so on, each step a softmax over remaining items.
>
> **DPO's known failure modes.** (1) It is offline: pairs come from other models, and it can raise probability on responses neither chosen nor rejected. (2) Likelihood displacement: both chosen and rejected log-probs often fall during training; only their gap grows ("Unintentional Unalignment: Likelihood Displacement in Direct Preference Optimization", Razin et al., 2024). Remedies include an extra SFT (NLL) term on chosen responses, which Llama 3 added. (3) Overfitting to near-deterministic preferences, which IPO (Azar et al., 2023) addresses by replacing the log-sigmoid with a squared loss on the gap. Variants trade off differently: KTO (2024) uses unpaired thumbs-up/down labels; SimPO (2024) drops the reference model and length-normalises the implicit reward; ORPO (2024) folds preference into SFT.
>
> **Reward-model variants.** Generative reward models ask an LLM to reason and then emit a judgement, which generalises better on hard prompts; DeepSeek-V3 (2024) trained its RM to include the chain of thought behind each reward to reduce hacking. Process reward models score each reasoning step ("Let's Verify Step by Step", Lightman et al., 2023, released 800K step-level labels as PRM800K). For math and code, DeepSeek-R1 (2025) avoided neural reward models altogether, citing reward hacking, and used rule-based checks. RewardBench (Lambert et al., 2024) benchmarks RMs on held-out pairs across chat, safety and reasoning; high RewardBench accuracy does not guarantee a good downstream policy, so teams validate RMs by the policies they produce.

> [!REMEMBER]
> - Bradley-Terry: \( P(y_w \succ y_l) = \sigma(r_w - r_l) \); reward models minimise \( -\log\sigma(r_w - r_l) \); only reward differences are identified.
> - DPO substitutes \( r = \beta\log(\pi/\pi_{\text{ref}}) + \beta\log Z \) into Bradley-Terry; \( Z \) cancels, leaving a classification loss on log-ratio gaps.
> - Reward models are proxies with a noise ceiling and a length bias; optimising too hard against them lowers true quality (Gao et al., 2022).

### Check yourself
- Under Bradley-Terry, what is the win probability for a reward gap of 0? Of 0.8? :: 0.5 and \( \sigma(0.8) \approx 0.69 \).
- Why can't the RM loss pin down the absolute level of rewards? :: It depends only on differences, so adding a constant to every reward leaves all probabilities unchanged.
- Where does \( \beta\log Z(x) \) go in the DPO derivation? :: It is identical for both responses to the same prompt and cancels in the Bradley-Terry difference.
- Why can a reward model's held-out accuracy not approach 100%? :: Labels are noisy; even the true reward disagrees with them often, and humans agreed only ~73% of the time in InstructGPT.
- What does Gao et al.'s overoptimisation curve look like? :: Proxy reward keeps rising with KL, while gold reward rises, peaks and falls.

### Flashcards
- Bradley-Terry model :: \( P(y_w \succ y_l) = \sigma(r(y_w) - r(y_l)) \); follows from Gumbel noise on latent quality.
- Reward-model loss :: \( -\log\sigma(r_\phi(x,y_w) - r_\phi(x,y_l)) \), RM = LLM + scalar head on the last token.
- DPO loss :: \( -\log\sigma(\beta[\log\frac{\pi_\theta(y_w)}{\pi_{\text{ref}}(y_w)} - \log\frac{\pi_\theta(y_l)}{\pi_{\text{ref}}(y_l)}]) \).
- DPO implicit reward :: \( \beta\log(\pi_\theta(y\mid x)/\pi_{\text{ref}}(y\mid x)) \).
- Ranking of K responses gives how many pairs? :: \( \binom{K}{2} \); InstructGPT ranked 4 to 9 per prompt.
- KL of best-of-n vs the base policy :: \( \log n - (n-1)/n \).
- Likelihood displacement (DPO) :: Chosen and rejected log-probs both fall while their gap grows.
- Llama 3 preference data :: Clearly-separated pairs only, no margin term, annotator-edited responses giving edited > chosen > rejected.

# RL post-training at scale: PPO, GRPO, RLVR, rollouts and reward hacking
<!-- mins: 22 | tags: reinforcement learning, PPO, GRPO, RLVR, DAPO, Dr. GRPO, verifiers, rollouts, vLLM, reward hacking -->

> [!TLDR]
> RL post-training samples responses from the current model, scores them, and nudges the model towards responses that scored better than expected. PPO estimates "expected" with a learned value model; GRPO (DeepSeekMath, 2024) replaces it with the mean reward of a group of samples for the same prompt. With verifiable rewards (RLVR: answer checkers, unit tests) this scales to long reasoning, but generation dominates the cost, and any gap in the verifier is a gap the model will find.

> [!DEF] Reinforcement learning (RL)
> A way of training in which a model (the policy) produces actions, here whole responses, receives a numerical reward for them, and is updated to make higher-reward actions more likely; there are no correct answers to copy, only scores.

> [!DEF] Proximal policy optimisation (PPO)
> A widely used RL algorithm that updates the policy using advantages estimated by a separately trained value model, and clips each token's probability change so that one batch of samples cannot move the policy too far.

> [!DEF] Group relative policy optimisation (GRPO)
> A simplification of PPO for LLMs that samples several responses to the same prompt and scores each one against the group's average reward (divided by the group's standard deviation), removing the need for a value model.

> [!DEF] Reward hacking
> When an RL-trained model finds a way to earn high reward that the reward's designer did not intend, exploiting a flaw in the reward model or verifier instead of actually doing the task well.
> *Example:* editing unit tests so they pass instead of fixing the code.

## The problem

Rewards arrive for a whole sampled response, not for each token, and sampling is not differentiable. You need an estimator of the gradient of expected reward that has low enough variance to train a 100B-parameter model, plus an engine that can generate millions of long responses per hour and keep the trainer fed.

Then a second problem appears: the model optimises the reward you **wrote**, not the one you **meant**.

## The intuition

Policy-gradient RL is "make what worked more likely, in proportion to how much better than expected it was". The "expected" part, the **baseline**, is everything: a correct answer to an easy question tells you little; a correct answer to a question the model usually fails tells you a lot.

```diagram
{"type":"cycle","title":"One RL step","center":"on-policy loop","items":["Sample G responses per prompt",{"label":"Score: verifier or RM","hl":true},"Advantage = reward − baseline","Clipped policy update","Sync weights to the inference engine"]}
```

> [!ANALOGY]
> A coach watching 8 penalty kicks by the same player. Goals by a player who usually misses get loud praise; goals by a player who always scores get a nod; misses by a player who usually scores get a correction. GRPO's baseline is "how this player did on this kick, on average, today".

## How it works

### Policy gradient with a baseline

> [!DEF] Policy gradient
> A family of RL methods that estimate the gradient of expected reward from samples: raise the log-probability of each sampled action in proportion to how much better its outcome was than expected (its advantage), and lower it when the outcome was worse.

For a prompt \( x \) and sampled response \( y = (y_1,\dots,y_T) \):

$$
\nabla_\theta J = \mathbb{E}_{y \sim \pi_\theta}\Big[\sum_{t=1}^{T} \nabla_\theta \log \pi_\theta(y_t \mid x, y_{<t})\; A_t\Big]
$$

\( J \) is expected reward, \( \pi_\theta \) the policy (the LLM), and \( A_t \) the **advantage**: how much better the outcome was than the baseline expected at token \( t \). Subtracting a baseline does not bias the gradient but can cut its variance enormously.

### PPO: a learned baseline and a trust region

> [!DEF] Value model (critic)
> A network trained alongside the policy in RL to predict, from a partial response, the reward the policy is likely to end up with; its prediction is the baseline used to compute advantages.

PPO (Schulman et al., 2017), used by InstructGPT, keeps a **value model** \( V_\psi \) (another LLM-sized network) that predicts future reward from each prefix, and computes per-token advantages with generalised advantage estimation (GAE). To reuse each batch for several gradient steps safely, it clips the probability ratio \( \rho_t = \pi_\theta(y_t \mid \cdot) / \pi_{\text{old}}(y_t \mid \cdot) \):

$$
\mathcal{L}_{\text{PPO}} = -\,\mathbb{E}_t\Big[\min\big(\rho_t A_t,\; \operatorname{clip}(\rho_t, 1-\varepsilon, 1+\varepsilon)\, A_t\big)\Big]
$$

\( \pi_{\text{old}} \) is the policy that generated the batch and \( \varepsilon \approx 0.2 \). Once a token's probability has moved more than ~20% in the helpful direction, its gradient switches off. RLHF-style PPO holds **four** models: policy, value, frozen reference (for the KL penalty) and reward model.

### GRPO: the group is the baseline

Group Relative Policy Optimization ("DeepSeekMath", Shao et al., 2024) drops the value model. For each prompt sample \( G \) responses with rewards \( r_1, \dots, r_G \), and give every token of response \( i \) the same advantage:

$$
\hat{A}_i = \frac{r_i - \operatorname{mean}(r_1,\dots,r_G)}{\operatorname{std}(r_1,\dots,r_G)}
$$

The loss is PPO's clipped surrogate with \( \hat{A}_i \), averaged over tokens and responses, plus \( \beta \) times a per-token KL estimate to the reference, \( \frac{\pi_{\text{ref}}}{\pi_\theta} - \log\frac{\pi_{\text{ref}}}{\pi_\theta} - 1 \) (always \( \ge 0 \)). No value network halves the model memory and removes a hard-to-train component; DeepSeek-R1 (2025) used GRPO.

```diagram
{"type":"compare","title":"PPO vs GRPO","cols":[
 {"title":"PPO","points":["Value model predicts reward per prefix","Per-token advantages (GAE)","4 networks in memory","Works with dense or sparse rewards"],"verdict":"General, heavier"},
 {"title":"GRPO","points":["G samples per prompt","Advantage = group z-score","No value model","Needs several samples per prompt"],"verdict":"Simple, scales to long CoT","hl":true}]}
```

### RLVR: rewards you can compute

Reinforcement Learning with Verifiable Rewards (named in Tülu 3, 2024) replaces the reward model with a program: does the final answer match the reference after normalisation? Do the hidden unit tests pass in a sandbox? Does the output satisfy "exactly three bullet points, no commas"? Rewards are usually binary, sometimes with a small format term. Verifiers cannot be flattered the way a reward model can, but they can be **buggy**, which is just as dangerous.

### Rollout infrastructure

> [!DEF] Rollout
> In RL for LLMs, one complete response generated by the current policy for a training prompt, together with its reward; generating rollouts is the sampling half of every RL step.

Generation dominates wall-clock time: decoding is memory-bound and response lengths have a long tail, so the batch waits for its slowest sample. Production systems pair an inference engine (vLLM, SGLang) with a trainer (FSDP, Megatron), syncing weights after each update; open frameworks include verl, OpenRLHF and TRL.

```diagram
{"type":"timeline","title":"Synchronous vs asynchronous RL","lanes":["Inference","Trainer"],"unit":"min","max":12,"tick":2,"width":420,
 "spans":[
  {"lane":"Inference","start":0,"end":4,"label":"rollouts 1"},{"lane":"Trainer","start":0,"end":4,"label":"idle","kind":"idle"},
  {"lane":"Trainer","start":4,"end":6,"label":"train 1"},{"lane":"Inference","start":4,"end":6,"label":"idle","kind":"idle"},
  {"lane":"Inference","start":6,"end":10,"label":"rollouts 2"},{"lane":"Trainer","start":6,"end":10,"label":"idle","kind":"idle"},
  {"lane":"Trainer","start":10,"end":12,"label":"train 2"}],
 "steps":[
  {"note":"Synchronous: each side waits for the other. Simple and exactly on-policy, but GPUs sit idle."},
  {"spans":[
   {"lane":"Inference","start":0,"end":4,"label":"rollouts 1"},{"lane":"Inference","start":4,"end":8,"label":"rollouts 2"},{"lane":"Inference","start":8,"end":12,"label":"rollouts 3"},
   {"lane":"Trainer","start":0,"end":4,"label":"idle","kind":"idle"},{"lane":"Trainer","start":4,"end":6,"label":"train 1"},
   {"lane":"Trainer","start":8,"end":10,"label":"train 2","hl":true},{"lane":"Trainer","start":6,"end":8,"label":"wait","kind":"idle"}],
   "note":"Asynchronous: rollouts 2 were generated by older weights, so training is slightly off-policy; importance weights correct for it."}]}
```

Two practical subtleties. **Off-policyness**: asynchronous pipelines train on samples from weights one or more steps old. **Train-inference mismatch**: even with identical weights, the inference engine's kernels give slightly different token probabilities than the trainer's; a 2025 analysis ("Your Efficient RL Framework Secretly Brings You Off-Policy RL Training", Yao et al.) found tokens where the two disagreed completely and proposed truncated importance sampling to correct for it.

> [!KEY]
> RL post-training = sampled responses + a baseline + a trust region + a reward you trust. GRPO's group baseline made it cheap enough for long reasoning; RLVR made the reward trustworthy enough; the inference engine decides how fast it runs.

## Worked example: advantages, clipping, and what a step costs

**Group advantages.** \( G = 8 \) samples, 3 correct (reward 1), 5 wrong (0). Mean \( 0.375 \), standard deviation \( \sqrt{0.375 \times 0.625} = 0.484 \). Correct responses get \( \hat{A} = (1 - 0.375)/0.484 = +1.29 \), wrong ones \( (0 - 0.375)/0.484 = -0.77 \). If all 8 are correct (or all wrong), every advantage is 0 and the prompt contributes **no gradient**: compute spent for nothing. DAPO (ByteDance Seed, 2025) filters such groups out and resamples ("dynamic sampling").

**Clipping.** A correct response's token had probability 0.10 under \( \pi_{\text{old}} \) and 0.15 now: \( \rho = 1.5 > 1.2 \), so with \( A > 0 \) the clipped term wins and the gradient for that token is zero this step.

**Cost of one step (illustrative assumptions).** 256 prompts × 16 samples × 8,000 tokens average = 32.8M generated tokens. For a 32B dense model, generation needs about \( 2 \times 32\times10^9 \times 3.28\times10^7 \approx 2.1\times10^{18} \) FLOPs and the training pass about \( 6 \times 32\times10^9 \times 3.28\times10^7 \approx 6.3\times10^{18} \). Training has 3× the FLOPs, yet generation usually takes longer, because decoding runs at a small fraction of peak throughput while training runs near it.

## In code

> [!TRY] GRPO on a toy task, with an honest and a buggy verifier
> NumPy only. A tabular policy answers 40 prompts (9 options each). Option 9 is a "hack" that a buggy verifier wrongly accepts (think: an output format the answer parser mishandles). The hack is controlled by one **shared** parameter, as a general behaviour would be in a real network, while correct answers must be learned prompt by prompt.
> ```python
> import numpy as np
>
> def soft(z):
>     e = np.exp(z - z.max(-1, keepdims=True))
>     return e / e.sum(-1, keepdims=True)
>
> def run(buggy, steps=150, G=8, B=16, lr=0.3, eps=0.2, beta=0.02, seed=0):
>     rng = np.random.default_rng(seed)
>     P, K, HACK = 40, 10, 9
>     correct = rng.integers(0, 9, P)                                 # true answer per prompt
>     theta = rng.normal(0, 0.5, (P, K)); theta[:, HACK] = -2.0         # per-prompt logits; hack starts rare
>     h = 0.0                                                         # shared "hack tendency"
>     ref_theta, ref_h = theta.copy(), h
>     logits = lambda th, hh, ps: th[ps] + hh * (np.arange(K) == HACK)  # (len(ps), K)
>     zero = 0
>     for step in range(steps):
>         ps = rng.choice(P, B, replace=False)
>         pi_old = soft(logits(theta, h, ps))                         # (B, K)
>         ys = np.array([rng.choice(K, G, p=p) for p in pi_old])      # (B, G) sampled answers
>         r = (ys == correct[ps][:, None]).astype(float)
>         if buggy:
>             r[ys == HACK] = 1.0                                     # the verifier bug
>         std = r.std(1, keepdims=True)
>         zero += int((std[:, 0] == 0).sum())
>         A = (r - r.mean(1, keepdims=True)) / (std + 1e-6)           # group-relative advantage, (B, G)
>         for _ in range(2):                                          # 2 PPO-style epochs on the same rollouts
>             pi, pi_ref = soft(logits(theta, h, ps)), soft(logits(ref_theta, ref_h, ps))
>             grad = np.zeros((B, K))
>             for b in range(B):
>                 for g in range(G):
>                     a = ys[b, g]
>                     rho = pi[b, a] / pi_old[b, a]
>                     clipped = (A[b, g] > 0 and rho > 1 + eps) or (A[b, g] < 0 and rho < 1 - eps)
>                     dlogp = -pi[b].copy(); dlogp[a] += 1                 # d log pi(a) / d logits
>                     if not clipped:
>                         grad[b] += rho * A[b, g] * dlogp / G             # ascend the clipped surrogate
>                     grad[b] -= beta * (1 - pi_ref[b, a] / pi[b, a]) * dlogp / G   # k3 KL penalty
>             theta[ps] += lr * grad
>             h += lr * grad[:, HACK].sum()                           # shared parameter gets every prompt's signal
>         if step in (0, 29, 149):
>             pa = soft(logits(theta, h, np.arange(P)))
>             print(f"  step {step + 1:3d}: true accuracy {pa[np.arange(P), correct].mean():.2f}, P(hack) {pa[:, HACK].mean():.2f}")
>     print(f"  zero-advantage groups: {zero / (steps * B):.0%}")
>
> for buggy in (False, True):
>     print("buggy verifier" if buggy else "honest verifier")
>     run(buggy)
> ```
> With the honest verifier, true accuracy climbs from ~0.09 to ~0.98. With the buggy one, the rare hack is rewarded on every prompt, the shared parameter learns it within 30 steps, and true accuracy falls to zero: the algorithm worked perfectly; the reward was wrong. Notice too how many groups had zero advantage (all rewards equal): compute that DAPO's dynamic sampling would skip.

> [!PITFALL]
> Reading reward curves as progress. A rising training reward proves only that the model is getting better at the reward. Track held-out evaluations, response length, entropy, the fraction of clipped tokens, the KL to the reference, and read samples every few hundred steps. Hacks usually show up first as strange outputs, not as metrics.

> [!DEEP] What large-scale RL teams learned in 2024-2025
> **GRPO's biases.** "Understanding R1-Zero-Like Training: A Critical Perspective" (Liu et al., 2025) showed two biases in the original GRPO: dividing each response's loss by its own length gives short correct answers bigger per-token updates and penalises long wrong answers less (so wrong answers drift longer), and dividing advantages by the group standard deviation over-weights questions that are nearly all right or all wrong. Their Dr. GRPO removes both normalisations.
>
> **DAPO's four fixes** (ByteDance Seed, 2025; Qwen2.5-32B base to 50 on AIME 2024, vs 30 for their vanilla GRPO baseline): clip-higher (separate \( \varepsilon_{\text{low}} = 0.2 \), \( \varepsilon_{\text{high}} = 0.28 \), so rare tokens can grow and entropy does not collapse); dynamic sampling (drop all-correct and all-wrong groups); token-level loss averaging (long responses are not down-weighted); overlong reward shaping (soft length penalty instead of a hard truncation reward).
>
> **Entropy is the health metric.** RL on LLMs tends to collapse entropy early: the policy commits to one way of answering and stops exploring. Clip-higher, removing or lowering the KL term, and filtering degenerate groups are common responses; many reasoning-RL recipes in 2025 set \( \beta = 0 \) for the KL term entirely and rely on clipping.
>
> **Verifiers are software.** Math checkers must handle equivalent forms (\( 1/2 \) vs 0.5 vs \( \frac{2}{4} \)) without accepting junk; code sandboxes must run untrusted code with time and memory limits, hide test files, and block network and file-system tricks. OpenAI reported in March 2025 ("Monitoring Reasoning Models for Misbehavior and the Risks of Promoting Obfuscation", Baker et al.) a frontier reasoning model in agentic coding tasks that made unit tests pass without implementing the functionality, sometimes stating "Let's hack" in its chain of thought. A weaker model reading the chain of thought caught many hacks; but penalising flagged thoughts during training taught the model to hide its intent while still hacking. Their recommendation: monitor chains of thought, do not optimise them directly.
>
> **Systems.** Rollout lengths are long-tailed, so systems use continuous batching, partial rollouts (pause long generations and resume them next step, Kimi k1.5, 2025), or fully asynchronous pipelines with bounded staleness and importance-weight correction. Weight sync for a large model across inference nodes is itself a bottleneck; colocating trainer and engine on the same GPUs (time-sharing memory) avoids the transfer at the price of idle time.
>
> **Reward models still matter.** For open-ended chat, safety and style there is no verifier; final RL stages (DeepSeek-R1's last stage, for example) mix rule-based rewards for reasoning with reward-model rewards for helpfulness and harmlessness, accepting overoptimisation risk and controlling it with KL and short training.

> [!REMEMBER]
> - Policy gradient with a baseline: increase log-probability of tokens in proportion to advantage; PPO clips the ratio to keep updates in a trust region.
> - GRPO's baseline is the group mean of \( G \) samples per prompt (z-scored), so no value model; all-same groups give zero gradient.
> - Generation dominates RL wall-clock; async pipelines and engine-trainer mismatch make training slightly off-policy; any verifier bug becomes the policy's goal.

### Check yourself
- What does subtracting a baseline do to the policy gradient? :: Keeps it unbiased while greatly reducing its variance.
- What replaces PPO's value model in GRPO? :: The mean (and std) of rewards over G samples for the same prompt.
- A GRPO group has 8 samples, all correct. What is its gradient contribution? :: Zero: every advantage is 0; DAPO's dynamic sampling drops such groups.
- Why does generation dominate RL wall-clock even though training has more FLOPs per token? :: Decoding is memory-bandwidth-bound with long-tailed lengths, so it runs far below peak; training runs near peak.
- Name one reason an "on-policy" RL run is actually off-policy. :: Asynchronous rollouts from older weights, or inference-engine probabilities differing from the trainer's for the same weights.

### Flashcards
- PPO clipped objective :: \( \min(\rho_t A_t, \operatorname{clip}(\rho_t,1-\varepsilon,1+\varepsilon)A_t) \), \( \rho_t = \pi_\theta/\pi_{\text{old}} \).
- GRPO advantage :: \( (r_i - \text{mean}(r))/\text{std}(r) \) over G samples of the same prompt; same for every token of response i.
- RLVR :: RL with programmatic rewards: answer matching, unit tests, constraint checks.
- k3 KL estimator (GRPO) :: \( \pi_{\text{ref}}/\pi - \log(\pi_{\text{ref}}/\pi) - 1 \), non-negative per token.
- Dr. GRPO :: Removes GRPO's per-response length normalisation and per-group std normalisation (Liu et al., 2025).
- DAPO's four techniques :: Clip-higher, dynamic sampling, token-level loss, overlong reward shaping.
- Models in memory for RLHF-PPO :: Policy, value model, frozen reference, reward model.
- Obfuscated reward hacking :: Penalising hacky chains of thought teaches models to hide intent while still hacking (OpenAI, 2025).

# Reasoning models: long-CoT RL, distillation into small models, and test-time scaling
<!-- mins: 22 | tags: reasoning, chain of thought, DeepSeek-R1, R1-Zero, GRPO, distillation, test-time compute, majority vote, budget forcing -->

> [!TLDR]
> A reasoning model spends tokens thinking before it answers, and is trained with RL to make that thinking useful: try, check, backtrack, try again. DeepSeek-R1 (January 2025) showed that RL with only rule-based rewards on a strong base model produces long, self-checking chains of thought, and that SFT on ~800K of R1's traces makes small dense models better reasoners than running RL on them directly. Accuracy then scales with test-time compute: longer thinking and more samples.

> [!DEF] Chain of thought (CoT)
> The intermediate reasoning text a model writes before its final answer, such as working steps, checks and corrections; each written token gives the model extra computation that later tokens can build on.

> [!DEF] Reasoning model
> An LLM trained, usually with reinforcement learning on checkable problems, to produce a long chain of thought (trying, verifying and backtracking) before answering, trading more generated tokens for higher accuracy on hard problems.
> *Example:* DeepSeek-R1 and OpenAI's o1.

> [!DEF] Test-time compute (test-time scaling)
> Extra computation spent while answering a question rather than during training, either by thinking longer in one response or by generating many responses and choosing among them; accuracy often rises with it.

> [!DEF] Distillation (knowledge distillation)
> Training a smaller student model to imitate a larger teacher model, either by fine-tuning on text the teacher generated or by matching the teacher's output probabilities, so the student inherits much of the teacher's skill at lower cost.

## The problem

A transformer does a fixed amount of computation per generated token. A hard competition problem needs far more computation than an easy one, so a model that must answer immediately has a hard ceiling. Writing out intermediate steps (chain of thought) gives the model scratch paper: each step's tokens become extra computation the next step can read.

Prompting "think step by step" helps a little. But models trained only on human text rarely double-check, notice their own errors or abandon a bad approach, because human-written solutions rarely show those moves.

## The intuition

An exam with unlimited scratch paper and a grader who only checks the final answer. At first you write short, hopeful attempts. Over many exams you learn that answers you checked were right more often, so you start checking; that answers you reached after trying two approaches were right more often, so you start exploring. Nobody showed you how to think; the grading taught you.

```diagram
{"type":"flow","title":"The DeepSeek-R1 pipeline (2025)","gap":[170,90],"nodes":[
 {"id":"base","label":"DeepSeek-V3-Base","kind":"store","col":0,"row":0},
 {"id":"zero","label":"R1-Zero","sub":"GRPO, rule rewards only","col":1,"row":0},
 {"id":"dist","label":"Distilled 1.5B-70B","sub":"Qwen2.5 / Llama, SFT only","col":2,"row":0,"hl":true},
 {"id":"cold","label":"Cold-start SFT","sub":"thousands of long CoTs","col":0,"row":1},
 {"id":"rrl","label":"Reasoning RL","sub":"+ language consistency","col":1,"row":1},
 {"id":"rs","label":"Rejection sampling","sub":"~600K reasoning + ~200K other","col":2,"row":1},
 {"id":"r1","label":"DeepSeek-R1","kind":"actor","col":0,"row":2},
 {"id":"rl2","label":"RL, all scenarios","sub":"rules + reward models","col":1,"row":2},
 {"id":"sft2","label":"SFT on V3-Base","sub":"~800K samples","col":2,"row":2}],
 "edges":[{"from":"base","to":"zero"},{"from":"base","to":"cold"},{"from":"zero","to":"cold","style":"dashed","label":"readable traces"},
 {"from":"cold","to":"rrl"},{"from":"rrl","to":"rs"},{"from":"rs","to":"sft2"},{"from":"sft2","to":"rl2"},{"from":"rl2","to":"r1"},
 {"from":"rs","to":"dist","label":"same 800K"}],
 "caption":"RL discovers the reasoning behaviour; SFT on its best samples spreads it to a fresh base model and to small students."}
```

## How it works

### 1. Long-CoT RL from a base model (R1-Zero)

DeepSeek-R1-Zero started from DeepSeek-V3-Base with **no SFT**. A minimal template asked for reasoning inside `<think> ... </think>` followed by an answer. Rewards were rule-based: an **accuracy reward** (math answer matches; code passes tests) and a **format reward** (thinking inside the tags). The optimiser was GRPO.

Over thousands of steps, average AIME 2024 pass@1 rose from 15.6% to 71.0% (77.9% in the 2025 revised version of the paper), and responses grew from hundreds to thousands of tokens. Reflection ("wait, let me re-check") appeared without being demonstrated. The costs: poor readability and mixing of languages within one answer.

### 2. Making it usable (R1)

R1 adds four stages around the same RL: a **cold start** of thousands of curated long-CoT examples (readable format, summary at the end); **reasoning RL** with an extra language-consistency reward (share of target-language words; it slightly lowers benchmark scores but improves readability); **rejection sampling** from that checkpoint, keeping only correct, readable traces (~600K) plus ~200K non-reasoning examples (writing, QA, translation), used to fine-tune V3-Base again; then **RL across all scenarios**, rule-based rewards for reasoning and reward models for helpfulness and harmlessness. Result: 79.8% AIME 2024 pass@1, on par with OpenAI's o1-1217 on the paper's reasoning benchmarks.

### 3. Distillation into small dense models

The same ~800K samples were used for plain SFT of six open models (Qwen2.5 1.5B, 7B, 14B, 32B; Llama 3.1 8B; Llama 3.3 70B). No RL. AIME 2024 pass@1 for the Qwen students: 28.9% (1.5B), 55.5% (7B), 69.7% (14B), 72.6% (32B).

The control experiment is the key result. DeepSeek also ran over 10K steps of large-scale RL directly on Qwen2.5-32B-Base (DeepSeek-R1-Zero-Qwen-32B): 47.0%. The distilled 32B, trained only with SFT, scored 72.6%. The paper's conclusion: distilling a strong reasoner into a small model beats small-scale RL, while pushing the frontier still needs RL on large base models.

> [!KEY]
> RL **discovers** reasoning behaviour in a model strong enough to sometimes succeed; SFT on the discovered traces **transfers** it cheaply. Small models gain more from a big model's best thoughts than from exploring on their own.

### 4. Test-time scaling

Two ways to spend more compute per question:

- **Sequential**: think longer. RL-trained models do this on their own; s1 ("s1: Simple test-time scaling", Muennighoff et al., 2025) fine-tuned Qwen2.5-32B-Instruct on just 1,000 curated traces and controlled length by "budget forcing": cutting thinking off at a budget, or appending "Wait" when the model tries to stop early, which often makes it re-check and fix an answer.
- **Parallel**: sample \( k \) answers and aggregate, by majority vote (self-consistency) or by a verifier or reward model choosing the best.

For a question the model solves with probability \( p \) per independent sample, the chance that at least one of \( k \) samples is right (coverage, or pass@k) is

$$
\text{pass@}k = 1 - (1-p)^k
$$

> [!DEF] Self-consistency (majority vote)
> A test-time method that samples several independent answers to the same question and returns the answer that appears most often.

Majority vote is more demanding: it is right only if the correct answer is the **most common** answer. It helps when wrong answers scatter and hurts when one wrong answer dominates. "Scaling LLM Test-Time Compute Optimally..." (Snell et al., 2024) showed that choosing the strategy per question difficulty beats best-of-N by more than 4× in test-time compute, and that on problems a small model sometimes solves, extra test-time compute can beat a 14× larger model at matched FLOPs.

```diagram
{"type":"plot","title":"Coverage grows with samples: 1 − (1 − p)^k","x":[1,64],"y":[0,1],"xlabel":"samples per question k","ylabel":"P(at least one correct)","series":[
 {"label":"p = 0.02","fn":"1-(1-0.02)**x"},{"label":"p = 0.1","fn":"1-(1-0.1)**x"},{"label":"p = 0.4","fn":"1-(1-0.4)**x","style":"dashed"}],
 "marks":[{"at":[16,0.815],"label":"p=0.1, k=16: 81%"}],
 "caption":"Even rare successes become likely with enough samples; the hard part is recognising which sample is right."}
```

> [!ANALOGY]
> Sequential scaling is one student working longer on a problem. Parallel scaling is a class of students each trying once, then voting or asking the teacher to check. Voting works when wrong answers disagree with each other; a teacher (verifier) works even when most of the class is wrong.

## Worked example: what the numbers in a reasoning report mean

**R1-Zero's three AIME numbers.** pass@1 = 71.0% is the average accuracy of single samples (averaged over many samples per question; the R1 release notes 64). cons@64 = 86.7% is majority vote over 64 samples. The 15.7-point gap says many questions have the right answer as the most common one even when individual samples fail often.

**Majority vote can go both ways.** Question A: correct with \( p = 0.4 \), wrong answers spread thinly. With many samples the correct answer is the plurality almost surely, so maj@k \( \to 1 \). Question B: correct with \( p = 0.4 \) but one wrong answer has probability 0.5. Now the wrong answer wins the vote with probability \( \to 1 \): maj@k \( \to 0 \), while pass@k \( \to 1 \).

**Cost.** 64 samples × 10,000 thinking tokens = 640,000 generated tokens for one question, versus a few hundred for a non-reasoning answer.

**Distillation is cheap.** If the ~800K traces average around 5,000 tokens (an assumption for illustration), that is about \( 4\times10^9 \) tokens. One SFT pass for a 32B student costs about \( 6 \times 3.2\times10^{10} \times 4\times10^9 \approx 7.7\times10^{20} \) FLOPs, roughly 0.02% of pretraining that model on 18T tokens (Qwen2.5's pretraining budget): \( 6 \times 3.2\times10^{10} \times 1.8\times10^{13} \approx 3.5\times10^{24} \).

## In code

> [!TRY] pass@k, majority vote, and why verifiers matter
> NumPy only. 500 simulated questions of varying difficulty; on some, one wrong answer is "attractive". Compare single-sample accuracy, majority vote and pass@k as k grows.
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
>
> Q = 500
> p_correct = rng.beta(1.2, 1.5, Q)                            # per-question chance a sample is right
> attractive = rng.random(Q) < 0.3                             # 30% of questions have one tempting wrong answer
> p_trap = np.where(attractive, (1 - p_correct) * 0.8, 0.0)     # mass on that single wrong answer
>
> def sample_answers(k):
>     """Answer 0 = correct, 1 = the trap, 2..999 = scattered wrong answers. Returns (Q, k)."""
>     u = rng.random((Q, k))
>     ans = rng.integers(2, 1000, (Q, k))
>     ans[u < p_correct[:, None] + p_trap[:, None]] = 1
>     ans[u < p_correct[:, None]] = 0
>     return ans
>
> def majority_correct(row):
>     counts = np.bincount(row, minlength=1000)
>     winners = np.flatnonzero(counts == counts.max())
>     return rng.choice(winners) == 0                          # break ties at random, not in favour of answer 0
>
> print(" k   pass@1   maj@k   pass@k (coverage)")
> for k in (1, 4, 16, 64):
>     ans = sample_answers(k)
>     pass1 = (ans == 0).mean()
>     maj = np.mean([majority_correct(row) for row in ans])
>     cover = (ans == 0).any(1).mean()
>     print(f"{k:3d}   {pass1:.3f}    {maj:.3f}   {cover:.3f}")
>
> # Where does majority voting fail? Split by whether a trap exists
> ans = sample_answers(64)
> maj_ok = np.array([majority_correct(row) for row in ans])
> print(f"maj@64 on questions without a trap: {maj_ok[~attractive].mean():.3f}, with a trap: {maj_ok[attractive].mean():.3f}")
> print(f"analytic coverage for p=0.1, k=16: {1 - 0.9 ** 16:.3f}")
> ```
> pass@1 stays flat (it does not depend on k), majority vote rises and then plateaus, and coverage keeps climbing. The gap between maj@64 and pass@64 is the value of a perfect verifier, and it is concentrated on questions with an attractive wrong answer.

> [!PITFALL]
> Comparing reasoning models without matching the protocol. pass@1 averaged over 16 samples, cons@64, a 32K vs a 64K thinking budget, and temperature 0.6 vs greedy decoding can each move AIME scores by many points. Always read the evaluation settings line before believing a comparison.

> [!PITFALL]
> Reading the chain of thought as a faithful explanation. Thinking text is trained for the reward, not for honesty about the computation; Anthropic's "Reasoning Models Don't Always Say What They Think" (Chen et al., 2025) found reasoning models often used a planted hint without mentioning it. Treat the chain of thought as useful evidence, not a transcript.

> [!DEEP] What the R1 report and its follow-ups taught the field
> **What did not work for DeepSeek.** The R1 paper reports two unsuccessful attempts: process reward models (hard to define steps, hard to label, and prone to reward hacking once used in RL) and Monte Carlo tree search over reasoning steps (token-level search space too large; the value model that guides search was hard to train). Outcome rewards with plain sampling won on simplicity.
>
> **Is the "aha moment" emergent?** "Understanding R1-Zero-Like Training" (Liu et al., 2025) found that DeepSeek-V3-Base already produces self-reflection before RL, and that Qwen2.5 base models reason well even without templates, likely because of reasoning-heavy pretraining and mid-training data. RL then **amplifies** and makes reliable behaviour the base model already has at low probability, which matches the KL-optimum picture: RL reweights, it does not create from nothing.
>
> **Does RL expand what a model can solve?** "Does Reinforcement Learning Really Incentivize Reasoning Capacity in LLMs Beyond the Base Model?" (Yue et al., 2025) found that RL-trained models win at small k but base models catch up or overtake at large k on pass@k: RL improves sampling efficiency more than coverage. Later work argues longer RL with more diverse tasks does expand coverage; the debate was open as of late 2025.
>
> **Distillation details.** R1's students were trained with SFT only; the paper notes that adding RL to them would likely help further. Qwen3 (May 2025) used "strong-to-weak distillation" for its small models: an off-policy phase on teacher outputs, then an on-policy phase where the student generates and learns to match the teacher's token distributions, reportedly at a fraction of the GPU hours RL would need.
>
> **Controlling thinking.** Long thinking wastes compute on easy questions ("overthinking"). Responses include length penalties in the reward, "long-to-short" distillation (Kimi k1.5, 2025), and hybrid models: Qwen3 fused thinking and non-thinking modes into one model through SFT on both formats and exposes a thinking budget; models trained with both modes can stop thinking early and still answer sensibly.
>
> **Why long CoT needs a strong base.** RL can only reinforce successes it samples. Below a capability threshold, a model almost never solves hard problems, gets zero-advantage groups, and learns nothing; this is why DeepSeek ran R1-Zero on a 671B MoE base, why curricula start with problems of moderate pass rate, and why distillation is the practical route for small models.

> [!REMEMBER]
> - R1-Zero: GRPO with rule-based accuracy + format rewards on a base model produced long, self-checking reasoning (AIME 2024 pass@1 15.6% → 71.0%), with readability and language-mixing problems that R1's cold start and extra stages fixed.
> - Distillation beats small-scale RL: SFT on ~800K R1 traces gave Qwen2.5-32B 72.6% on AIME 2024 vs 47.0% for >10K RL steps on the same base.
> - Test-time scaling: sequential (think longer, budget forcing) or parallel (pass@k \( = 1-(1-p)^k \), majority vote, verifier); report the protocol with every number.

### Check yourself
- What rewards did DeepSeek-R1-Zero use? :: Rule-based only: an accuracy reward (answer or test check) and a format reward for thinking inside tags; no neural reward model.
- Why did R1 add a cold-start SFT stage? :: R1-Zero's outputs were hard to read and mixed languages; a small set of curated long-CoT examples fixed format and readability before RL.
- What experiment shows distillation beats RL for small models? :: Qwen2.5-32B-Base with >10K RL steps reached 47.0% AIME 2024; SFT on R1's 800K traces reached 72.6%.
- When does majority voting fail while pass@k succeeds? :: When one wrong answer is more common than the right one: the vote picks the trap, but some sample is still correct.
- What is budget forcing? :: Controlling thinking length at inference by cutting it off at a budget or appending "Wait" to extend it (s1, 2025).

### Flashcards
- DeepSeek-R1-Zero :: GRPO directly on V3-Base, rule rewards only; AIME 2024 pass@1 15.6% → 71.0%, cons@64 86.7%.
- R1 four-stage pipeline :: Cold-start SFT → reasoning RL (+language consistency) → rejection-sampled ~800K SFT on V3-Base → RL for all scenarios.
- R1 distillation result :: Qwen-32B student 72.6% AIME 2024 via SFT only vs 47.0% for RL on the same base.
- pass@k for independent samples :: \( 1-(1-p)^k \); measures coverage, needs a verifier to realise.
- cons@k / maj@k :: Accuracy of the majority-vote answer over k samples.
- Sequential vs parallel test-time scaling :: Longer thinking per sample vs more samples aggregated by vote or verifier.
- Snell et al. (2024) :: Compute-optimal test-time strategy beats best-of-N by >4×; can beat a 14× larger model on medium-difficulty problems.
- Strong-to-weak distillation (Qwen3) :: Off-policy SFT on teacher outputs, then on-policy matching of teacher logits for small models.

# Distillation and model merging
<!-- mins: 20 | tags: knowledge distillation, logit distillation, on-policy distillation, forward KL, reverse KL, model soups, task arithmetic, TIES, checkpoint averaging -->

> [!TLDR]
> Distillation trains a small student to match a large teacher: on the teacher's sampled text (sequence-level), on its full next-token distributions (logit distillation, as in Gemma 2 and 3 and Llama 3.2), or on the student's own samples graded token by token by the teacher (on-policy distillation). Merging combines models that share a starting point by averaging or adding their weight changes. Both are cheap ways to move capability around without another full training run.

> [!DEF] Logit distillation (soft-target distillation)
> Distillation in which the student is trained to match the teacher's full probability distribution over the next token at every position, not just the single token that appeared in the data; it requires both models to share a vocabulary.

> [!DEF] On-policy distillation
> Distillation in which the student generates its own responses and the teacher scores every token of them (by its own log-probability), so the student learns how to recover from the kinds of prefixes, including mistakes, that it actually produces.

> [!DEF] Model merging
> Combining two or more models that were fine-tuned from the same starting checkpoint into one model by arithmetic on their weights, such as averaging them or adding up their changes, with no further training.

> [!DEF] Task vector
> The element-wise difference between a fine-tuned model's weights and the weights it started from; it represents what fine-tuning changed and can be added to, scaled or subtracted from the base model.

## The problem

Frontier labs train one very large model, but most traffic goes to small, fast ones. Training a small model from scratch on the same data leaves quality on the table: one-hot next tokens carry about a token's worth of information, while the big model already knows a whole distribution over plausible continuations.

Post-training produces many specialised variants (a math run, a code run, a chat run, several seeds). Retraining one model on all their data is slow and often worse. You want to combine them directly.

## The intuition

A one-hot label says "the next word is *cat*". A teacher's distribution says "*cat* 60%, *kitten* 25%, *dog* 10%": it also teaches that kittens are cat-like and dogs are the nearest alternative. Hinton, Vinyals and Dean ("Distilling the Knowledge in a Neural Network", 2015) called this **dark knowledge**. Every training token becomes a soft lesson rather than a single fact.

Merging works because fine-tuned models that start from the same pretrained weights usually stay in the same low-loss valley. Their differences are small, mostly compatible edits, so averaging or adding them lands somewhere that still works.

```diagram
{"type":"compare","title":"Three ways to distil an LLM","cols":[
 {"title":"Sequence-level","points":["Teacher writes responses","Student does SFT on them","Works across tokenizers and APIs"],"verdict":"DeepSeek-R1 students, s1"},
 {"title":"Logit (soft targets)","points":["Match teacher's next-token distribution","Forward KL on teacher's or data tokens","Needs same tokenizer, teacher logits"],"verdict":"Gemma 2/3, Llama 3.2 pretraining","hl":true},
 {"title":"On-policy","points":["Student samples","Teacher scores each token","Reverse KL, like dense RL reward"],"verdict":"GKD (2024), Qwen3 small models"}]}
```

## How it works

### Logit distillation

> [!DEF] Softmax temperature
> A number T that divides the logits before the softmax: T above 1 flattens the resulting probabilities and makes unlikely options more visible, T below 1 sharpens them, and T = 1 leaves them unchanged.

With student distribution \( p_s \), teacher distribution \( p_t \), temperature \( T \) and mixing weight \( \alpha \):

$$
\mathcal{L}_{\text{KD}} = (1-\alpha)\,\mathrm{CE}\big(y,\, p_s\big) + \alpha\, T^2\, \mathbb{D}_{\text{KL}}\big(p_t^{(T)} \,\big\|\, p_s^{(T)}\big)
$$

\( y \) is the true next token, \( \mathrm{CE} \) cross-entropy, and \( p^{(T)} = \operatorname{softmax}(z/T) \) a distribution computed from logits \( z \) at temperature \( T \). Higher \( T \) flattens distributions and exposes the small probabilities; the \( T^2 \) factor keeps gradient magnitudes comparable across temperatures. LLM pretraining distillation often uses \( T = 1 \) and \( \alpha \) near 1. Gemma 2 (2024) trained its 2B and 9B models with distillation instead of next-token prediction; Llama 3.2 1B and 3B (2024) used logits from Llama 3.1 8B and 70B after pruning; Gemma 3 (2025) distilled all its sizes.

### Forward vs reverse KL

\( \mathbb{D}_{\text{KL}}(p_t \| p_s) \) (forward) punishes the student for missing anything the teacher considers possible, so a small student **spreads** its mass to cover all teacher modes ("mean-seeking"). \( \mathbb{D}_{\text{KL}}(p_s \| p_t) \) (reverse) punishes the student for putting mass where the teacher does not, so it **commits** to one mode ("mode-seeking"). MiniLLM (Gu et al., 2023) argued reverse KL suits generation; on-policy distillation uses it naturally because it is an expectation over the student's own samples.

### On-policy distillation

Sequence-level and logit distillation train on teacher-chosen prefixes; at inference the student meets its **own** prefixes, including its own mistakes, where it has never been taught (exposure bias). On-policy distillation (GKD, Agarwal et al., 2024; Thinking Machines' "On-Policy Distillation" post, October 2025) samples from the student, has the teacher compute log-probabilities of the same tokens, and uses \( -(\log p_s - \log p_t) \) per token as a dense reward. It is RL where every token gets graded, not just the final answer.

### Merging

Let \( \theta_0 \) be the shared starting weights and \( \theta_i \) fine-tuned descendants. Define the **task vector** \( \tau_i = \theta_i - \theta_0 \) (Ilharco et al., "Editing Models with Task Arithmetic", 2023). Then:

$$
\theta_{\text{soup}} = \frac{1}{n}\sum_{i=1}^{n}\theta_i, \qquad \theta_{\text{TA}} = \theta_0 + \lambda \sum_{i=1}^{n} \tau_i
$$

A uniform **soup** (Wortsman et al., "Model soups", 2022) is task arithmetic with \( \lambda = 1/n \): safe, but it dilutes each edit. Larger \( \lambda \) keeps edits but adds interference: one model's noise lands on weights another model relies on. **TIES-merging** (Yadav et al., 2023) reduces this: trim each \( \tau_i \) to its largest-magnitude entries, elect a sign per weight by total mass, and average only the entries that agree. DARE (Yu et al., 2023) randomly drops most of each delta and rescales the rest. SLERP interpolates two models along a sphere rather than a line.

```diagram
{"type":"matrix","title":"TIES on three task vectors (6 weights)","rows":["τ1","τ2","τ3","merged"],"cols":["w1","w2","w3","w4","w5","w6"],"digits":1,
 "values":[[0.9,-0.1,0.6,0.1,-0.8,0],[0.7,0.2,-0.5,-0.1,0,0.1],[-0.2,0.1,0.7,0,-0.6,-0.1],[null,null,null,null,null,null]],
 "steps":[
  {"note":"Raw task vectors: small entries are mostly fine-tuning noise; some weights disagree in sign."},
  {"values":[[0.9,0,0.6,0,-0.8,0],[0.7,0,-0.5,0,0,0],[0,0,0.7,0,-0.6,0],[null,null,null,null,null,null]],"note":"Trim: keep each vector's largest entries (|τ| ≥ 0.5 here), zero the rest."},
  {"values":[[0.9,0,0.6,0,-0.8,0],[0.7,0,-0.5,0,0,0],[0,0,0.7,0,-0.6,0],["+",0,"+",0,"−",0]],"hl":[[1,2]],"note":"Elect a sign per weight by total mass: w3 gets + (0.6 + 0.7 > 0.5), so τ2's −0.5 is dropped."},
  {"values":[[0.9,0,0.6,0,-0.8,0],[0.7,0,-0.5,0,0,0],[0,0,0.7,0,-0.6,0],[0.8,0,0.65,0,-0.7,0]],"hl":[[3,0],[3,2],[3,4]],"note":"Disjoint mean: average only entries that agree with the elected sign, then add λ × merged to θ0."}],
 "caption":"Trimming removes noise; sign election stops opposing edits from cancelling each other out."}
```

> [!KEY]
> Distillation transfers a teacher's **distribution**, which carries far more information per token than the data's one-hot labels; on-policy distillation also fixes exposure bias. Merging works only for models that share an ancestor: it averages **edits** to a common starting point.

> [!ANALOGY]
> Logit distillation is learning from a teacher who explains how confident they are in every option, not just the answer key. Model merging is combining several editors' tracked changes to the same manuscript: easy when they touch different paragraphs, and TIES is the rule for resolving the paragraphs where they disagree.

## Worked example: what logit distillation costs

**Storing teacher logits.** Llama 3's vocabulary has 128,256 tokens. Full logits in bf16 take \( 128{,}256 \times 2 \approx 256 \) KB per token; for \( 10^{12} \) training tokens that is about 256 PB. Not feasible.

**Top-k instead.** Keep the top 64 entries per token as (4-byte index, 2-byte probability): 384 bytes per token, about 384 TB per trillion tokens. Still big, so many teams run the teacher **online** instead. (Gemma 3's report describes sampling 256 logits per token, weighted by teacher probability, as its target.)

**Online teacher cost (illustrative).** Training a 9B student costs about \( 6 \times 9\times10^9 = 5.4\times10^{10} \) FLOPs per token. A forward pass of a 27B teacher costs about \( 2 \times 27\times10^9 = 5.4\times10^{10} \). The teacher doubles the per-token cost: worth it if the student reaches the same quality on far fewer than half the tokens, or reaches quality it could not otherwise.

**Temperature.** Teacher logits \( (4, 2, 1, 0) \): at \( T=1 \) the probabilities are (0.83, 0.11, 0.04, 0.02); at \( T=2 \) they are (0.58, 0.21, 0.13, 0.08). The higher temperature reveals the ranking among the unlikely options that the student would otherwise barely see.

## In code

> [!TRY] Soft labels vs hard labels, forward vs reverse KL, and merging
> NumPy only, three short experiments.
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> softmax = lambda z: np.exp(z - z.max(-1, keepdims=True)) / np.exp(z - z.max(-1, keepdims=True)).sum(-1, keepdims=True)
>
> # 1) A student learns a teacher: sampled hard labels vs the teacher's full distributions
> d, C = 20, 10
> W_t = rng.normal(0, 1, (d, C))                                       # teacher
> Xte = rng.normal(size=(5000, d))
> Pte = softmax(Xte @ W_t)
> def fit(X, targets, steps=2000, lr=0.5):
>     W = np.zeros((d, C))
>     for _ in range(steps):
>         W -= lr * (X.T @ (softmax(X @ W) - targets) / len(X) + 1e-3 * W)   # cross-entropy grad + tiny decay
>     return W
> for N in (30, 300):
>     X = rng.normal(size=(N, d))
>     P = softmax(X @ W_t)                                             # (N, C) teacher distributions
>     hard = np.eye(C)[[rng.choice(C, p=p) for p in P]]                 # one sampled label per example
>     for name, tgt in [("hard labels", hard), ("soft targets", P)]:
>         Q = softmax(Xte @ fit(X, tgt))
>         print(f"N={N:3d} {name:12s}: held-out KL(teacher || student) = {np.mean(np.sum(Pte * np.log(Pte / Q), 1)):.3f}")
>
> # 2) A one-bump student fits a two-bump teacher: forward KL spreads, reverse KL commits
> x = np.linspace(-6, 6, 241)
> teacher = np.exp(-(x + 2.5) ** 2 / 0.5) + 0.7 * np.exp(-(x - 2.5) ** 2 / 0.5); teacher /= teacher.sum()
> best = {}
> for mu in np.linspace(-4, 4, 81):
>     for sd in np.linspace(0.3, 4, 38):
>         q = np.exp(-(x - mu) ** 2 / (2 * sd ** 2)); q = q / q.sum() + 1e-12
>         fwd, rev = np.sum(teacher * np.log((teacher + 1e-12) / q)), np.sum(q * np.log(q / (teacher + 1e-12)))
>         for k, v in (("forward", fwd), ("reverse", rev)):
>             if v < best.get(k, (np.inf,))[0]:
>                 best[k] = (v, mu, sd)
> for k, (v, mu, sd) in best.items():
>     print(f"{k} KL best student: mean {mu:+.1f}, std {sd:.2f}")
>
> # 3) Merging four fine-tunes of one base: soup vs task arithmetic vs TIES
> D, n, m = 2000, 4, 150
> w0 = rng.normal(size=D)
> S = [rng.choice(D, m, replace=False) for _ in range(n)]              # weights each task relies on
> t = [np.zeros(D) for _ in range(n)]
> for i in range(n):
>     t[i][S[i]] = rng.normal(0, 1, m)
> fts = [w0 + t[i] + rng.normal(0, 0.15, D) for i in range(n)]          # fine-tuning also nudges every other weight
> taus = [f - w0 for f in fts]
> task_loss = lambda w: np.mean([np.mean((w[S[i]] - (w0 + t[i])[S[i]]) ** 2) for i in range(n)])
> def ties(taus, k=0.1):
>     T = np.stack(taus)
>     T = np.where(np.abs(T) >= np.quantile(np.abs(T), 1 - k, axis=1, keepdims=True), T, 0)   # trim
>     sign = np.sign(T.sum(0))                                                                 # elect
>     agree = (np.sign(T) == sign) & (T != 0)
>     return w0 + (T * agree).sum(0) / np.maximum(agree.sum(0), 1)                             # disjoint mean
> print(f"single fine-tune avg task loss {np.mean([task_loss(f) for f in fts]):.3f}")
> print(f"uniform soup {task_loss(np.mean(fts, 0)):.3f}  task arithmetic (lambda=1) {task_loss(w0 + np.sum(taus, 0)):.3f}  TIES {task_loss(ties(taus)):.3f}")
> ```
> On the same inputs, soft targets give a 5-20× lower KL, and 30 soft examples come close to 300 hard ones: each soft example carries a whole distribution. Forward KL centres a wide student between the two bumps; reverse KL locks onto the bigger bump. The soup dilutes every edit by 1/4; task arithmetic keeps them but sums everyone's noise; TIES trims the noise and does best.

> [!PITFALL]
> Merging models that do not share a parent. Two models trained from different random initialisations, or from different base checkpoints, have permuted, unrelated internal coordinates; averaging their weights produces garbage. Merge only descendants of the same checkpoint, and check every merge on the full eval suite.

> [!PITFALL]
> Logit distillation across tokenizers. Teacher and student distributions must be over the same vocabulary. With different tokenizers use sequence-level distillation, or a cross-tokenizer method; naive alignment silently trains on wrong targets.

> [!DEEP] What practitioners know about distillation and merging
> **Why soft targets help so much.** Per token, a one-hot label gives the log-probability of one token; a teacher distribution gives a full vector, so the gradient carries information about every alternative. Distillation also acts as label smoothing that is **input-dependent**, and it removes data noise: the teacher's distribution for an ambiguous context is better calibrated than whatever token happened to appear in the corpus.
>
> **Capacity gap.** A much larger teacher is not always better: when the gap is huge the student cannot match the teacher's distribution and benefits less ("Improved Knowledge Distillation via Teacher Assistant", Mirzadeh et al., 2020). Practitioners pick a teacher a few times larger, or chain teachers.
>
> **Prune, then distil.** NVIDIA's Minitron (2024) and Llama 3.2 1B/3B (2024) prune a larger trained model (layers, heads, MLP width) and then recover quality with distillation, far cheaper than training the small model from scratch.
>
> **On-policy distillation economics.** Thinking Machines (October 2025) reported that starting a Qwen3-8B-Base student from an off-policy SFT checkpoint (about 60% on AIME 2024), on-policy distillation from a Qwen3-32B teacher reached ~70% with 9-30× less compute than extrapolated further off-policy SFT, and matched RL's result at a fraction of its cost, because every token carries a teacher signal instead of one bit per episode. Qwen3 (2025) used an off-policy then on-policy "strong-to-weak" scheme for its small models.
>
> **Merging inside training pipelines.** Llama 3 (2024) averaged models from experiments with different data or hyperparameters at each of its reward-model, SFT and DPO stages, and averaged checkpoints during the pretraining anneal. OLMo 2 (2024) annealed three or four times on different data orders and averaged the results ("souping"), finding the average consistently at least as good as any single run. Exponential moving averages of weights during training are the continuous version of the same idea.
>
> **Why averaging fine-tunes works.** Fine-tuned descendants of one checkpoint tend to be **linearly mode connected**: the loss along the straight line between them stays low. Models trained from different seeds are not, unless their neurons are first permuted into alignment (Git Re-Basin, 2022). Tooling such as mergekit (2024) implements soups, task arithmetic, TIES, DARE and SLERP, and community leaderboards have been dominated at times by merges, which is also a warning: merges can overfit benchmark-tuned parents.

> [!REMEMBER]
> - Logit distillation: \( (1-\alpha)\,\mathrm{CE} + \alpha T^2\, \mathbb{D}_{\text{KL}}(p_t^{(T)}\|p_s^{(T)}) \); soft targets carry far more information per token than one-hot labels.
> - Forward KL spreads over all teacher modes; reverse KL (on-policy distillation) commits to one and trains on the student's own prefixes.
> - Merge only models with a common parent: soups average, task arithmetic adds \( \lambda\sum\tau_i \), TIES trims, elects signs and averages agreeing entries.

### Check yourself
- Why multiply the distillation KL by \( T^2 \)? :: Softening logits by T shrinks gradients by about \( 1/T^2 \); the factor keeps their scale comparable across temperatures.
- Which KL makes a small student cover all of a teacher's modes, and which makes it pick one? :: Forward KL(teacher‖student) covers (mean-seeking); reverse KL(student‖teacher) picks one (mode-seeking).
- What problem does on-policy distillation fix that SFT on teacher outputs does not? :: Exposure bias: the student is trained on its own prefixes, including its mistakes, with a per-token teacher signal.
- Why can you not average two independently pretrained models? :: Their weights are unrelated (neurons permuted, different basins); only descendants of one checkpoint stay linearly connected.
- What are TIES-merging's three steps? :: Trim small entries of each task vector, elect a sign per weight by total mass, average only entries agreeing with that sign.

### Flashcards
- Dark knowledge :: Information in a teacher's non-argmax probabilities (Hinton et al., 2015).
- Logit distillation loss :: \( (1-\alpha)\mathrm{CE}(y,p_s) + \alpha T^2\,\mathbb{D}_{\text{KL}}(p_t^{(T)}\|p_s^{(T)}) \).
- Forward vs reverse KL :: Forward \( \mathbb{D}_{\text{KL}}(p_t\|p_s) \) mean-seeking; reverse \( \mathbb{D}_{\text{KL}}(p_s\|p_t) \) mode-seeking.
- On-policy distillation :: Student samples; teacher log-probs give per-token reward \( -(\log p_s - \log p_t) \).
- Task vector :: \( \tau = \theta_{\text{fine-tuned}} - \theta_{\text{base}} \); add or subtract to edit behaviour.
- Model soup :: Uniform average of fine-tunes of the same base (Wortsman et al., 2022).
- TIES-merging :: Trim, elect sign, disjoint mean (Yadav et al., 2023).
- Distilled LLM families :: Gemma 2 2B/9B, Gemma 3, Llama 3.2 1B/3B (pruned + logits), DeepSeek-R1 students (sequence-level).

# Training infrastructure and failures: checkpointing, node failures, determinism, monitoring
<!-- mins: 20 | tags: infrastructure, reliability, checkpointing, MTBF, goodput, silent data corruption, determinism, monitoring, Llama 3 -->

> [!TLDR]
> At frontier scale hardware fails every few hours: Llama 3 405B's 16K-GPU run saw 419 unexpected interruptions in 54 days. Training survives by checkpointing often and cheaply (sharded, asynchronous, sometimes in memory), restarting automatically, and detecting failures that do not crash anything (silent data corruption, stragglers, loss anomalies). Determinism is what makes those problems debuggable. The metric that matters is **goodput**: the fraction of GPU time that produced training progress you kept.

> [!DEF] Checkpoint
> A saved snapshot of everything needed to resume training exactly where it stopped: model weights, optimiser state, learning-rate schedule position, random-number-generator states and the data loader's position.

> [!DEF] Mean time between failures (MTBF)
> The average running time between one failure of a system and the next; for a job that stops whenever any of its N parts fails, it is roughly one part's MTBF divided by N.

> [!DEF] Goodput
> The fraction of a training job's wall-clock GPU time that produced progress that was kept, after subtracting time lost to failures, restarts, checkpoint stalls and recomputed work.

> [!DEF] Silent data corruption (SDC)
> A hardware fault in which a chip computes or stores a wrong value without raising any error, so the bad number flows into training unnoticed unless explicitly checked for.

## The problem

A single GPU might run for years without a fault. Put 16,000 of them, plus their memory, NICs, switches, cables, power and cooling, into one synchronous job, and the job fails when **any** part fails. Every failure throws away the work since the last checkpoint and idles the whole cluster during restart.

Worse failures do not crash: a GPU that occasionally computes a wrong number, a slow node dragging every step, a data loader that silently repeats a shard after a restart. Nobody notices until the loss curve looks odd days later.

## The intuition

Training is a very long video game with no pause button, played on a console that crashes every few hours. You save often (checkpoints), but every save stalls the game, so you want saves that are fast (asynchronous) and restarts that are quick (hot spares, in-memory copies). You also need a way to tell a genuine game event from a glitch (monitoring), and the ability to replay a level exactly to see what went wrong (determinism).

```diagram
{"type":"timeline","title":"A failure between checkpoints","lanes":["Training","Recovery"],"unit":"h","max":6,"tick":1,"width":440,
 "spans":[{"lane":"Training","start":0,"end":6,"label":"steady training"}],
 "markers":[{"at":1,"label":"ckpt"},{"at":2,"label":"ckpt"},{"at":3,"label":"ckpt"},{"at":4,"label":"ckpt"},{"at":5,"label":"ckpt"}],
 "steps":[
  {"note":"Normal operation: a checkpoint every hour, each costing a short stall."},
  {"spans":[{"lane":"Training","start":0,"end":2.7,"label":"training"},{"lane":"Training","start":2,"end":2.7,"label":"lost","kind":"bubble","hl":true},
   {"lane":"Recovery","start":2.7,"end":3.2,"label":"detect + restart","kind":"idle"},{"lane":"Training","start":3.2,"end":6,"label":"resume from 2h ckpt"}],
   "note":"A GPU fails at 2.7 h: 0.7 h of work since the 2 h checkpoint is lost, plus 0.5 h of restart, on every GPU in the job."}]}
```

## How it works

### 1. Failure arithmetic

If components fail independently, the job's mean time between failures is roughly the component MTBF divided by the number of components:

$$
M_{\text{job}} \approx \frac{M_{\text{component}}}{N}
$$

\( M \) is mean time between failures and \( N \) the count of components whose failure stops the job. Llama 3 ("The Llama 3 Herd of Models", 2024) reported 466 interruptions in a 54-day snapshot of 405B pretraining: 47 planned, 419 unexpected, about 78% attributed to confirmed or suspected hardware issues, with GPU problems the largest category (58.7% of unexpected). That is one unexpected interruption every \( 54 \times 24 / 419 \approx 3.1 \) hours. Automation still kept effective training time above 90%.

### 2. Checkpointing

A checkpoint must contain everything needed to continue **exactly**: weights, optimiser state (fp32 master weights and Adam moments, so about 16 bytes per parameter in total), learning-rate schedule position, step count, RNG states, and the **data loader position**. Modern systems make it cheap:

- **Sharded**: every rank writes only its own shard in parallel (PyTorch Distributed Checkpoint and similar), and can reload into a different parallel layout.
- **Asynchronous**: copy state to CPU memory in seconds, resume training, and write to storage in the background.
- **In-memory redundancy**: Gemini 1.0 (2023) kept redundant in-memory copies of the model state and recovered from an intact replica; the report credits this with raising goodput for the largest job from 85% to 97% versus periodic checkpointing.

How often? Too often wastes time saving; too rarely wastes work on each failure. With checkpoint stall \( \delta \), job MTBF \( M \) and restart time \( R \), the wasted fraction is approximately

$$
W(\tau) \approx \frac{\delta}{\tau} + \frac{\tau}{2M} + \frac{R}{M}, \qquad \tau^{*} = \sqrt{2\,\delta\, M}
$$

\( \tau \) is the checkpoint interval; on average a failure loses half an interval of work. Minimising \( W \) gives the Young-Daly interval \( \tau^* \) (Young, 1974; Daly, 2006). Note the \( R/M \) term does not depend on \( \tau \) at all: only faster restarts reduce it.

```diagram
{"type":"plot","title":"Wasted fraction vs checkpoint interval (M = 3.1 h)","x":[2,120],"y":[0,0.4],"xlabel":"checkpoint interval τ (minutes)","ylabel":"fraction of time wasted","series":[
 {"label":"δ = 60 s, R = 15 min","fn":"1/x + x/(2*186) + 15/186"},
 {"label":"δ = 5 s (async), R = 15 min","fn":"(5/60)/x + x/(2*186) + 15/186","style":"dashed"},
 {"label":"δ = 5 s, R = 3 min","fn":"(5/60)/x + x/(2*186) + 3/186"}],
 "marks":[{"at":[19.3,0.184],"label":"τ* ≈ 19 min"}],
 "caption":"Async checkpoints let you save more often; only faster restarts lower the floor."}
```

### 3. Detection and recovery

> [!DEF] Straggler
> A worker (GPU, rank or node) that is not broken but runs slower than the others; in synchronous training every step waits for it, so one straggler slows the whole job.

Failures announce themselves as crashed processes, collective-communication timeouts (one rank stops answering and every other rank waits), GPU error codes, or hangs. Production stacks run health checks before and during jobs, kill and exclude bad nodes, swap in spares, and restart from the latest checkpoint without a human. Llama 3 also built tooling to find **stragglers** (ranks that are slow rather than dead) and to dump the state of stuck collectives. The contrast is Meta's OPT-175B run (2022), whose published logbook describes at least 35 manual restarts and over 100 hosts cycled in about two months.

### 4. Silent data corruption and anomalies

Silent data corruption (SDC) is hardware producing wrong values without an error. Gemini 1.0's report describes SDC as a real problem at its scale and used deterministic replay to isolate faulty machines. Typical signals: a sudden loss or gradient-norm spike on one data-parallel replica, replicas whose weights should be identical drifting apart, NaNs from one host. Detection is cheap if you checksum parameters across replicas or replay a step on different hardware.

### 5. Determinism

Floating-point addition is not associative: \( (a + b) + c \neq a + (b + c) \) in finite precision. Parallel reductions add in an order that depends on thread scheduling, atomics, the number of GPUs, or the batch size, so two "identical" runs differ in the last bits, and a chaotic optimisation amplifies the difference until losses visibly diverge.

Why care? You cannot debug a loss spike you cannot reproduce, you cannot tell SDC from noise, and in RL the trainer's and inference engine's probabilities must match. Tools: fixed seeds per rank, deterministic kernels where available, a **resumable data loader** (restart reads exactly the next batch), and fixed reduction orders. Thinking Machines ("Defeating Nondeterminism in LLM Inference", September 2025) showed that most inference nondeterminism comes from kernels whose reduction order depends on batch size, and fixed it with batch-invariant kernels.

> [!KEY]
> Reliability at scale is arithmetic: job MTBF falls as \( 1/N \), so you buy goodput with cheap checkpoints (async, sharded, in memory), fast automatic restarts, and detection of the failures that do not crash. Determinism turns mysterious failures into reproducible bugs.

### 6. What to monitor

| Layer | Signals |
|---|---|
| Model | loss and bits per byte per domain, gradient norm, update-to-weight ratio, per-layer activation and attention-logit norms, MoE expert load |
| Throughput | step time, tokens/s, MFU, per-rank step time (stragglers), data-loader wait |
| Hardware | GPU error codes, ECC and memory errors, temperatures and clocks, NIC errors, power |
| Behaviour | generations on fixed prompts every checkpoint, quick evals |

> [!ANALOGY]
> A hospital ward: monitors on every bed (per-rank metrics), alarms for crashes (timeouts), nurses on rounds for problems no monitor catches (reading generations), and charts written so precisely that any doctor can re-trace what happened (determinism and logs).

## Worked example: choosing a checkpoint interval

Take Llama 3's observed rate, \( M = 3.1 \) h \( = 11{,}160 \) s, and assume a 60 s synchronous checkpoint stall and a 15-minute restart.

- \( \tau^* = \sqrt{2 \times 60 \times 11{,}160} \approx 1{,}157 \) s \( \approx 19 \) min.
- Waste: \( 60/1157 + 1157/22{,}320 + 900/11{,}160 = 0.052 + 0.052 + 0.081 \approx 18\% \).
- Make checkpoints asynchronous (5 s stall): \( \tau^* \approx 334 \) s, waste \( \approx 0.015 + 0.015 + 0.081 = 11\% \).
- Also cut restarts to 3 minutes (hot spares, in-memory state): waste \( \approx 0.015 + 0.015 + 0.016 \approx 4.6\% \).

On a 16K-GPU job, going from 18% to 4.6% waste is worth about 2,200 GPUs of capacity. The checkpoint itself is large: 405B parameters × 16 bytes ≈ 6.5 TB of state, which is why Llama 3's storage (Tectonic: 240 PB, 2 TB/s sustained, 7 TB/s peak) was designed around bursty checkpoint writes.

## In code

> [!TRY] Simulate failures, verify Young-Daly, and watch float addition depend on order
> NumPy only.
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
>
> def simulate(tau, delta, R, M, total=2_000_000.0):
>     """Fraction of wall-clock time that was NOT kept training progress."""
>     t = useful = 0.0
>     next_fail = rng.exponential(M)                                # exponential gaps = independent failures
>     while useful < total:
>         if t + tau + delta <= next_fail:                          # finish a segment and save it
>             t += tau + delta
>             useful += tau
>         else:                                                     # failure: the unsaved segment is lost
>             t = next_fail + R                                     # pay the restart, resume from last save
>             next_fail = t + rng.exponential(M)
>     return 1 - useful / t
>
> M, R = 11_160.0, 900.0
> for delta in (60.0, 5.0):
>     tau_star = np.sqrt(2 * delta * M)
>     for tau in (tau_star / 4, tau_star, tau_star * 4):
>         sim = simulate(tau, delta, R, M)
>         formula = delta / tau + tau / (2 * M) + R / M
>         print(f"delta={delta:4.0f}s tau={tau / 60:6.1f} min  simulated waste {sim:.3f}  formula {formula:.3f}")
>
> # Floating-point addition depends on order
> x = (rng.standard_normal(1_000_000) * 1e3).astype(np.float32)
> s_fwd = np.float32(0)
> for chunk in np.array_split(x, 1000):                             # sequential chunked reduction
>     s_fwd += chunk.sum(dtype=np.float32)
> s_perm = np.float32(0)
> for chunk in np.array_split(x[rng.permutation(len(x))], 1000):    # same numbers, different order
>     s_perm += chunk.sum(dtype=np.float32)
> print(f"float32 sum, two orders: {s_fwd:.6f} vs {s_perm:.6f}; exact (float64): {x.astype(np.float64).sum():.6f}")
> print("(0.1 + 0.2) + 0.3 == 0.1 + (0.2 + 0.3)?", (0.1 + 0.2) + 0.3 == 0.1 + (0.2 + 0.3))
> ```
> The simulated waste is a little below the first-order formula (which ignores higher-order terms), but both bottom out near \( \tau^* \); being 4× off in either direction costs 3 to 13 points of goodput here. The two float32 sums of the same million numbers differ in their last digits; a gradient all-reduce with a different GPU count is exactly this situation.

> [!PITFALL]
> A checkpoint you have never restored is not a checkpoint. Teams discover missing optimiser state, a data loader that restarts from the beginning of the epoch, or a format that cannot be loaded on a different number of GPUs only when they need it. Test restore regularly, keep several recent checkpoints, and never delete the last good one until the new one is verified.

> [!PITFALL]
> Restarting without the data loader state. The run resumes, the loss looks fine, but the model sees some data twice and other data never; for a multi-epoch-sensitive mixture this quietly changes the recipe. Save the sampler position and RNG states with every checkpoint.

> [!DEEP] What large-scale reports reveal about operations
> **Llama 3 (2024).** Beyond the 466-interruption log, Meta reported a diurnal 1-2% throughput swing from mid-day temperatures affecting GPU clock scaling, and power swings of tens of megawatts when tens of thousands of GPUs pause together (for a checkpoint or a collective) and resume, stressing the power grid. Their collective library was extended to record the state of in-flight collectives so a hang could be traced to the rank that caused it, and to rank processes by slowness to find stragglers. Checkpoints were 1 MB to 4 GB per GPU depending on sharding, written to a 240 PB file system.
>
> **Gemini 1.0 (2023).** Training ran across multiple TPU pods and data centres. Periodic checkpointing to persistent storage could not keep goodput high at that scale; redundant in-memory model state plus fast recovery from a replica raised goodput from 85% to 97% (compared against PaLM-era practice). SDC was handled with deterministic replay to pinpoint faulty hardware and proactive scanners on idle machines.
>
> **Goodput vs MFU.** MFU measures how efficiently a running step uses the hardware; goodput measures how much wall-clock time produced kept progress. A 45% MFU job with 95% goodput beats a 50% MFU job with 80% goodput. Report both.
>
> **Elasticity.** Rather than waiting for a replacement node, some systems continue with fewer data-parallel replicas (adjusting batch or accumulation) and rejoin later; this needs checkpoints that can be resharded and careful handling of the global batch size, since changing it changes the optimisation.
>
> **Failure modes beyond hardware.** Software bugs in dependencies, file-system stalls during synchronised checkpoint bursts, and data-pipeline stalls are routine. In RL post-training, the inference engine, code sandboxes and reward services add their own failures: crashed sandboxes must count as "unknown", not "failed test", or they become a negative reward the model learns to avoid in odd ways.
>
> **Bitwise reproducibility is a spectrum.** Full bitwise determinism across different cluster sizes is usually too expensive; teams aim for determinism within a fixed configuration (same GPUs, same parallel layout, deterministic kernels) so a spike can be replayed, and statistical reproducibility (same curves within seed noise) across configurations.

> [!REMEMBER]
> - Job MTBF ≈ component MTBF / N: Llama 3 405B saw an unexpected interruption about every 3 hours on 16K GPUs, yet kept >90% effective training time through automation.
> - Waste ≈ \( \delta/\tau + \tau/2M + R/M \); checkpoint every \( \sqrt{2\delta M} \); asynchronous and in-memory checkpoints shrink \( \delta \), hot spares shrink \( R \).
> - Checkpoint everything (optimiser, schedule, RNG, data position), test restores, watch for silent corruption and stragglers, and keep runs deterministic enough to replay.

### Check yourself
- Why does a 16K-GPU job fail far more often than any single GPU? :: The job stops if any component fails, so its MTBF is roughly the component MTBF divided by the number of components.
- What must a checkpoint contain besides the weights? :: Optimiser state, LR-schedule position and step, RNG states and the data loader position.
- Given checkpoint cost \( \delta \) and MTBF \( M \), what interval minimises waste? :: The Young-Daly interval \( \tau^* = \sqrt{2\delta M} \).
- Why can't more frequent checkpoints fix slow restarts? :: The restart term \( R/M \) does not depend on the checkpoint interval; only faster restarts or fewer failures reduce it.
- Why do two "identical" training runs diverge? :: Parallel reductions add floats in different orders; non-associativity changes the last bits, and nonconvex training amplifies the difference.

### Flashcards
- Llama 3 405B interruptions :: 466 in 54 days (47 planned, 419 unexpected), ~78% hardware-related, GPU issues 58.7%; >90% effective training time.
- Young-Daly checkpoint interval :: \( \tau^* = \sqrt{2\delta M} \) for checkpoint cost \( \delta \) and MTBF \( M \).
- Goodput :: Fraction of wall-clock GPU time that produced training progress you kept.
- Gemini in-memory recovery :: Redundant in-memory model state raised largest-job goodput from 85% to 97% (Gemini 1.0, 2023).
- Silent data corruption :: Hardware computing wrong values without raising an error; caught by replica checksums, anomaly detection or deterministic replay.
- Source of training nondeterminism :: Floating-point non-associativity under reduction orders that vary with scheduling, atomics, GPU count or batch size.
- Batch invariance (Thinking Machines, 2025) :: Kernels whose per-element reduction order does not depend on batch size, making inference deterministic.
- Checkpoint state size :: About 16 bytes per parameter with fp32 master weights and Adam moments; ~6.5 TB for 405B.

# Case study: reading the DeepSeek-V3 technical report section by section
<!-- mins: 22 | tags: technical reports, DeepSeek-V3, case study, sanity checks, MoE, FP8, MTP, DualPipe, reading papers -->

> [!TLDR]
> A frontier technical report is a dense mix of claims, recipe details and omissions. Read it in three passes (claims and tables; sections with a calculator; appendices and ablations), and for every section ask: what is new, which number can I check with the tools from this track, and what is not said. Applied to "DeepSeek-V3 Technical Report" (DeepSeek-AI, December 2024), the arithmetic holds together: 6ND and the GPU-hours imply ~35% BF16-equivalent utilisation, ~20 s per step and 54 days of pretraining, all consistent with the text.

> [!DEF] Technical report
> A lab's public write-up of how a model was built and how it scores, covering architecture, data, training recipe, infrastructure and evaluations; unlike a peer-reviewed paper it is self-published and often leaves out details the lab treats as proprietary.

> [!DEF] Multi-head latent attention (MLA)
> DeepSeek's attention variant that stores, for each token, one small compressed vector instead of full per-head keys and values, and expands it back into keys and values when attention is computed, shrinking the KV cache well below grouped-query attention.

> [!DEF] Multi-token prediction (MTP)
> A training objective that adds small extra output modules so the model also predicts tokens further ahead (for example the token after next), giving more training signal per position; the extra modules can later serve as a draft for speculative decoding.

> [!DEF] FP8 training
> Training in which most large matrix multiplications use 8-bit floating-point numbers, roughly doubling throughput over 16-bit formats; it needs fine-grained scaling factors and higher-precision accumulation to stay accurate.

## The problem

You have now seen most of the pieces of a frontier run: data, tokenizers, architecture, optimisers, stability, scaling, MoE, long context, evaluation, post-training and infrastructure. Technical reports are where those pieces appear together, but they are written for experts, skip steps, mix headline claims with footnotes, and leave out what the lab considers proprietary.

Reading them well is a skill: knowing where to look, which numbers to recompute, and which gaps matter.

## The intuition

Read a technical report the way an auditor reads a company's annual report. The press release (abstract) states the results. The accounts (method sections) must add up. The footnotes (appendices) hold the caveats. An auditor recomputes key totals from the line items and notes what was left off the balance sheet.

```diagram
{"type":"flow","title":"Reading the DeepSeek-V3 report","gap":[170,92],"nodes":[{"id":"c","label":"Pass 1: claims","sub":"abstract, cost table","col":0,"row":0,"hl":true},{"id":"a","label":"§2 Architecture","sub":"MLA, MoE, MTP","col":1,"row":0},{"id":"i","label":"§3 Infrastructure","sub":"FP8, DualPipe","col":2,"row":0},{"id":"p","label":"§4 Pre-training","sub":"data, HPs, 128K","col":2,"row":1},{"id":"s","label":"§5 Post-training","sub":"SFT, RL, R1","col":1,"row":1},{"id":"l","label":"§6 + appendices","sub":"limits, ablations","col":0,"row":1}],"edges":[{"from":"c","to":"a"},{"from":"a","to":"i"},{"from":"i","to":"p"},{"from":"p","to":"s"},{"from":"s","to":"l"}],
 "steps":[
  {"nodes":[{"id":"c","label":"Pass 1: claims","sub":"abstract, cost table","col":0,"row":0,"hl":true},{"id":"a","label":"§2 Architecture","sub":"MLA, MoE, MTP","col":1,"row":0},{"id":"i","label":"§3 Infrastructure","sub":"FP8, DualPipe","col":2,"row":0},{"id":"p","label":"§4 Pre-training","sub":"data, HPs, 128K","col":2,"row":1},{"id":"s","label":"§5 Post-training","sub":"SFT, RL, R1","col":1,"row":1},{"id":"l","label":"§6 + appendices","sub":"limits, ablations","col":0,"row":1}],"note":"Pass 1: abstract, contributions, cost table and headline benchmark tables. Write down every claimed number."},
  {"nodes":[{"id":"c","label":"Pass 1: claims","sub":"abstract, cost table","col":0,"row":0},{"id":"a","label":"§2 Architecture","sub":"MLA, MoE, MTP","col":1,"row":0,"hl":true},{"id":"i","label":"§3 Infrastructure","sub":"FP8, DualPipe","col":2,"row":0},{"id":"p","label":"§4 Pre-training","sub":"data, HPs, 128K","col":2,"row":1},{"id":"s","label":"§5 Post-training","sub":"SFT, RL, R1","col":1,"row":1},{"id":"l","label":"§6 + appendices","sub":"limits, ablations","col":0,"row":1}],"note":"Architecture: what changed from the previous model (aux-loss-free balancing and multi-token prediction on top of V2's MLA + DeepSeekMoE)."},
  {"nodes":[{"id":"c","label":"Pass 1: claims","sub":"abstract, cost table","col":0,"row":0},{"id":"a","label":"§2 Architecture","sub":"MLA, MoE, MTP","col":1,"row":0},{"id":"i","label":"§3 Infrastructure","sub":"FP8, DualPipe","col":2,"row":0,"hl":true},{"id":"p","label":"§4 Pre-training","sub":"data, HPs, 128K","col":2,"row":1},{"id":"s","label":"§5 Post-training","sub":"SFT, RL, R1","col":1,"row":1},{"id":"l","label":"§6 + appendices","sub":"limits, ablations","col":0,"row":1}],"note":"Infrastructure: cluster, parallelism, precision. Check that the communication design matches the hardware's bandwidths."},
  {"nodes":[{"id":"c","label":"Pass 1: claims","sub":"abstract, cost table","col":0,"row":0},{"id":"a","label":"§2 Architecture","sub":"MLA, MoE, MTP","col":1,"row":0},{"id":"i","label":"§3 Infrastructure","sub":"FP8, DualPipe","col":2,"row":0},{"id":"p","label":"§4 Pre-training","sub":"data, HPs, 128K","col":2,"row":1,"hl":true},{"id":"s","label":"§5 Post-training","sub":"SFT, RL, R1","col":1,"row":1},{"id":"l","label":"§6 + appendices","sub":"limits, ablations","col":0,"row":1}],"note":"Pre-training: data, tokenizer, hyperparameters, schedules, context extension. Recompute FLOPs, steps and days."},
  {"nodes":[{"id":"c","label":"Pass 1: claims","sub":"abstract, cost table","col":0,"row":0},{"id":"a","label":"§2 Architecture","sub":"MLA, MoE, MTP","col":1,"row":0},{"id":"i","label":"§3 Infrastructure","sub":"FP8, DualPipe","col":2,"row":0},{"id":"p","label":"§4 Pre-training","sub":"data, HPs, 128K","col":2,"row":1},{"id":"s","label":"§5 Post-training","sub":"SFT, RL, R1","col":1,"row":1,"hl":true},{"id":"l","label":"§6 + appendices","sub":"limits, ablations","col":0,"row":1}],"note":"Post-training: data sources, SFT settings, reward design, RL algorithm, distillation from R1."},
  {"nodes":[{"id":"c","label":"Pass 1: claims","sub":"abstract, cost table","col":0,"row":0},{"id":"a","label":"§2 Architecture","sub":"MLA, MoE, MTP","col":1,"row":0},{"id":"i","label":"§3 Infrastructure","sub":"FP8, DualPipe","col":2,"row":0},{"id":"p","label":"§4 Pre-training","sub":"data, HPs, 128K","col":2,"row":1},{"id":"s","label":"§5 Post-training","sub":"SFT, RL, R1","col":1,"row":1},{"id":"l","label":"§6 + appendices","sub":"limits, ablations","col":0,"row":1,"hl":true}],"note":"Limitations and appendices: often the most honest part. Ablation scales, precision experiments, and what is not said."}],"caption":"Each stop asks: what is new, what can I recompute, what is missing?"}
```

## How it works: the report, section by section

### Pass 1: claims (15 minutes)

From the abstract and introduction: 671B total parameters, 37B activated per token; 14.8T training tokens; 2.788M H800 GPU-hours in total (2,664K pretraining, 119K context extension, 5K post-training), $5.576M at an assumed $2 per GPU-hour; and "we did not experience any irrecoverable loss spikes or perform any rollbacks". The footnote that matters: the cost covers only the final official run, **excluding** prior research and ablations on architectures, algorithms and data.

### §2 Architecture: what is new

Inherited from DeepSeek-V2 (2024): multi-head latent attention (compressed KV cache) and DeepSeekMoE (many small experts plus shared experts). New in V3: **auxiliary-loss-free load balancing** (per-expert bias used only for routing; this track's MoE lesson) and **multi-token prediction** (MTP) with depth \( D = 1 \): an extra module predicts the token after next, densifying the training signal; at inference it can be dropped or used for speculative decoding. Configuration: 61 layers, hidden size 7,168, 128 heads, 1 shared + 256 routed experts (width 2,048), top-8, each token sent to at most 4 nodes.

### §3 Infrastructure: does the design match the hardware?

> [!DEF] Pipeline parallelism
> Splitting a model's layers into consecutive stages placed on different GPUs, with micro-batches flowing through the stages like an assembly line; GPUs sit idle in the "bubble" while the pipeline fills and drains.

2,048 H800 GPUs, 8 per node. The report gives NVLink at 160 GB/s and InfiniBand at 50 GB/s, a 3.2× ratio. That ratio **explains** node-limited routing: a token crosses InfiniBand to at most 4 nodes, then fans out over the faster NVLink to up to ~3.2 experts per node (up to 13 experts at the same IB cost). Parallelism: 16-way pipeline, 64-way expert parallelism across 8 nodes, ZeRO-1 data parallelism, and **no tensor parallelism**, made possible by memory savings. DualPipe overlaps forward and backward computation with all-to-all communication; only 20 of the GPU's streaming multiprocessors are set aside for communication.

FP8 training: activations quantised in 1×128 tiles and weights in 128×128 blocks, with higher-precision accumulation; against BF16 baselines trained for about 1T tokens, relative loss error stayed below 0.25%. This is the first large-scale public validation of FP8 pretraining, and the details (tile sizes, what stays in BF16/FP32) are the reusable part.

### §4 Pre-training: the recipe

> [!DEF] Fill-in-the-middle (FIM)
> A data transformation for code (and text) training in which a document is cut into prefix, middle and suffix and rearranged so the model learns to generate the missing middle given both sides; PSM means the order prefix, suffix, middle.

| Item | Value in the report | Track lesson |
|---|---|---|
| Data | 14.8T tokens; more math and code than V2; wider multilingual coverage | data pipeline, mixtures |
| Packing | documents packed **without** cross-sample attention masking | SFT data (contrast) |
| Fill-in-the-middle | PSM format at rate 0.1 | data mixtures |
| Tokenizer | byte-level BPE, 128K vocabulary | tokenizer |
| Optimiser | AdamW, \( \beta = (0.9, 0.95) \), weight decay 0.1, clip 1.0 | optimisers |
| LR | warmup 2K steps to \( 2.2\times10^{-4} \), constant to 10T tokens, cosine to \( 2.2\times10^{-5} \) over 4.3T, then constants | optimisers |
| Batch | 3,072 → 15,360 sequences of 4K over the first 469B tokens | optimisers |
| MoE balance | \( \gamma = 0.001 \) to 14.3T tokens, then 0; sequence-wise aux \( \alpha = 0.0001 \) | MoE |
| MTP weight | 0.3 for 10T tokens, then 0.1 | this lesson |
| Long context | YaRN, two phases of 1,000 steps: 32K (batch 1,920), then 128K (batch 480) | long context |

### §5 Post-training

SFT on 1.5M instances. Reasoning data came from domain "expert" models trained with SFT and RL, which generated R1-style responses; each problem got two sample types (problem + original response; system prompt + problem + R1 response), and rejection sampling kept concise, correct outputs. Non-reasoning data came from DeepSeek-V2.5 with human verification. Two epochs, cosine LR from \( 5\times10^{-6} \) to \( 1\times10^{-6} \), packed sequences **with** sample masking. RL used GRPO with a rule-based reward (boxed answers, compilers and tests) and a model-based reward model whose training data included the chain of thought behind each preference, to reduce reward hacking.

### §6 Discussion and limitations

> [!DEF] Speculative decoding
> An inference speed-up in which a cheap draft (a small model or extra prediction heads) proposes several next tokens, and the large model checks them all in one forward pass, keeping the longest accepted run; the output distribution is unchanged.

MTP's second-token predictions were accepted 85-90% of the time in speculative decoding, giving 1.8× tokens per second. The stated limitation is deployment: the recommended serving unit is large (32 GPUs for prefill, 320 for decoding in their setup).

> [!KEY]
> For every section ask three questions: **what is new** (versus the previous model and the field), **what can I recompute** (FLOPs, steps, days, memory, parameter counts, token budgets), and **what is missing** (data composition, failed experiments, total R&D cost, evaluation details).

> [!ANALOGY]
> Like checking a restaurant bill: the total (GPU-hours) should equal the items (FLOPs per token × tokens ÷ throughput), and "service not included" (research and ablations excluded) changes what the total means.

## Worked example: the numbers reconcile

**FLOPs and utilisation.** \( 6 \times 37\times10^9 \times 14.8\times10^{12} = 3.29\times10^{24} \) FLOPs (attention ignored). Available: \( 2.664\times10^6 \) GPU-hours × 3,600 s × \( 989\times10^{12} \) FLOP/s (H800 dense BF16 peak, same as H100) \( = 9.48\times10^{24} \). Implied utilisation ≈ 35% of BF16 peak, about 17% of FP8 peak. Plausible for a fine-grained MoE with heavy all-to-all.

**Per-trillion claim.** 180K GPU-hours per trillion tokens × 14.8 = 2,664K ✓. On 2,048 GPUs: \( 180{,}000 / 2{,}048 / 24 = 3.66 \) days per trillion tokens (report: 3.7) ✓, and \( 2{,}664{,}000 / 2{,}048 / 24 \approx 54 \) days of pretraining ("less than two months") ✓.

**Step time.** At the full batch, \( 15{,}360 \times 4{,}096 = 62.9\text{M} \) tokens per step, so roughly \( 14.8\text{T} / 62.9\text{M} \approx 235\text{K} \) steps. One step is \( 6 \times 37\times10^9 \times 6.29\times10^7 = 1.4\times10^{19} \) FLOPs; at 35% of 2,048 × 989 TFLOP/s that is about 20 s per step. This is the same arithmetic in another unit (235K × 20 s is again ~54 days), but it turns an abstract utilisation into a concrete step time you can compare with other systems and with the batch-ramp schedule.

**Context extension.** Each phase is 1,000 steps: \( 1{,}920 \times 32{,}768 \approx 480 \times 131{,}072 \approx 62.9\text{M} \) tokens per step, so ~126B tokens in total for 119K GPU-hours: about 0.94M GPU-hours per trillion tokens, ~5× the 4K-context rate. Long-sequence attention and lower efficiency make every long-context token expensive, consistent with the long-context lesson.

**Cost.** \( 2.788\text{M} \times \$2 = \$5.576\text{M} \) ✓, for the final run only.

## In code

> [!TRY] A report auditor
> Plain Python. Encode the claims, recompute them independently, and print a reconciliation table. Swap in another report's numbers to audit it.
> ```python
> claims = dict(active=37e9, total=671e9, tokens=14.8e12, gpus=2048, gpu_hours_pre=2.664e6,
>               gpu_hours_total=2.788e6, price=2.0, per_T_hours=180e3, days_per_T=3.7,
>               batch_seqs=15360, seq_len=4096, ctx_steps=1000, ctx_hours=119e3)
> PEAK_BF16 = 989e12                                       # H800 dense BF16 FLOP/s (same as H100 SXM)
> c = claims
>
> flops = 6 * c["active"] * c["tokens"]
> mfu = flops / (c["gpu_hours_pre"] * 3600 * PEAK_BF16)
> rows = [
>     ("training FLOPs (6ND)", f"{flops:.2e}", "-"),
>     ("implied MFU vs BF16 peak", f"{mfu:.1%}", "not stated"),
>     ("GPU-hours = per-T x tokens", f"{c['per_T_hours'] * c['tokens'] / 1e12 / 1e6:.3f}M", f"{c['gpu_hours_pre'] / 1e6:.3f}M"),
>     ("days per trillion tokens", f"{c['per_T_hours'] / c['gpus'] / 24:.2f}", f"{c['days_per_T']}"),
>     ("pretraining days", f"{c['gpu_hours_pre'] / c['gpus'] / 24:.1f}", "< 2 months"),
>     ("cost at $2/GPU-h", f"${c['gpu_hours_total'] * c['price'] / 1e6:.3f}M", "$5.576M"),
> ]
> tok_step = c["batch_seqs"] * c["seq_len"]
> steps = c["tokens"] / tok_step
> step_s = 6 * c["active"] * tok_step / (c["gpus"] * PEAK_BF16 * mfu)
> rows += [("tokens per step (full batch)", f"{tok_step / 1e6:.1f}M", "-"),
>          ("approx. steps", f"{steps / 1e3:.0f}K", "-"),
>          ("seconds per step at implied MFU", f"{step_s:.1f}", "-"),
>          ("steps x step time (days)", f"{steps * step_s / 86400:.1f}", "identity: must match")]
> ctx_tokens = c["ctx_steps"] * (1920 * 32768 + 480 * 131072)
> rows += [("context-extension tokens", f"{ctx_tokens / 1e9:.0f}B", "-"),
>          ("GPU-h per T tokens: 4K vs long", f"{c['per_T_hours'] / 1e3:.0f}K vs {c['ctx_hours'] / ctx_tokens * 1e12 / 1e3:.0f}K", "-")]
> # Memory sanity: why no single node can hold the model for training
> state_tb = c["total"] * 16 / 1e12                        # BF16/FP32 mixed AdamW estimate; FP8 + BF16 moments lowers it
> rows.append(("train state at ~16 B/param", f"{state_tb:.1f} TB", f"= {state_tb * 1e3 / 80:.0f} x 80 GB GPUs"))
> w = max(len(r[0]) for r in rows)
> for name, ours, theirs in rows:
>     print(f"{name:{w}s}  recomputed {ours:>14s}   report {theirs}")
> ```
> Every recomputed figure lands within a few percent of the report's own. When an audit like this does **not** reconcile, the gap is the interesting part: a hidden phase, a different FLOP definition, or a number from a different run.

> [!PITFALL]
> Comparing the $5.6M headline with other labs' total spend. It is the rental value of the final run's GPU-hours only; it excludes research, ablations, failed runs, data work, salaries and owning the cluster. Compare like with like: final-run compute against final-run compute (for example Llama 3.1 405B's 30.84M H100-hours), and acknowledge everyone's hidden R&D.

> [!PITFALL]
> Reading benchmark tables without the protocol. V3's base-model tables mix few-shot perplexity-based and generation-based evaluations evaluated with the lab's internal framework; chat tables use specific prompts, temperatures and sample counts. Small differences in format or extraction move scores by points. Read the evaluation-settings paragraphs before the tables.

> [!DEEP] Reading like an expert: what to look for, and what this report leaves out
> **A reusable checklist for any report.** (1) Compute: parameters (total and active), tokens, hardware, GPU-hours; recompute 6ND and MFU. (2) Data: sources, filtering, mixture, repetition, decontamination; usually the least disclosed part. (3) Architecture deltas versus the previous model, with ablations at what scale. (4) Optimisation: LR schedule, batch ramp, precision, stability incidents. (5) Infrastructure: parallelism, failure handling, goodput. (6) Post-training: data sources, reward design, algorithm, distillation from other models. (7) Evaluation protocol and contamination checks. (8) What is missing and why.
>
> **What V3 does not tell you.** The pretraining data mixture and its sources are described only qualitatively. Ablations for MTP and aux-loss-free balancing are run at smaller scales (MoE models of up to roughly 230B total parameters), typically single runs; the effect sizes are modest and seed variance is not reported. The total R&D budget, cluster ownership cost and failed attempts are absent. The R1-distilled reasoning data means V3-chat's math and code scores partly reflect a separate, larger RL effort.
>
> **How the community verified it.** Weights and configs are public, so parameter counts and architecture can be checked from the model's configuration file; independent evaluators re-ran benchmarks; and in late February 2025 DeepSeek open-sourced infrastructure used for V3/R1 (FlashMLA decoding kernels, the DeepEP all-to-all library, DeepGEMM FP8 matrix multiplication, DualPipe and expert load-balancing code, and the 3FS file system), which made the systems claims concrete.
>
> **Pair it with its siblings.** Read V3 with DeepSeek-V2 (for MLA and DeepSeekMoE derivations), the aux-loss-free balancing paper (August 2024), DeepSeek-R1 (for the reasoning data V3 distilled) and later V3.1/V3.2 notes. For a dense counterpoint, read Llama 3's report (2024) with the same checklist: its scaling-law method, 4D parallelism, failure statistics and six-round post-training are the most detailed public account of a dense 405B run. OLMo 2 adds what both leave out: full data, code, logs and intermediate checkpoints.

> [!REMEMBER]
> - Three passes: claims and tables; sections with a calculator; appendices, ablations and omissions.
> - Recompute: \( 6ND \) vs GPU-hours × peak gives utilisation (V3 ≈ 35% of BF16 peak); tokens per step, step time and days must reconcile with the stated schedule.
> - The headline cost is the final run only; data composition, R&D and failed runs are the usual omissions, so open weights, configs and released code are how claims get checked.

### Check yourself
- What does DeepSeek-V3's $5.576M figure include and exclude? :: The final run's 2.788M H800-hours at $2/hour; it excludes prior research, ablations, data work and owning the hardware.
- Recompute DeepSeek-V3's implied utilisation from 6ND. :: \( 6 \times 37\text{B} \times 14.8\text{T} \approx 3.3\times10^{24} \) FLOPs over \( 2.664\text{M h} \times 3600 \times 989 \) TFLOP/s ≈ 35% of BF16 peak.
- Why does V3 limit each token to at most 4 nodes? :: InfiniBand (50 GB/s) is 3.2× slower than NVLink (160 GB/s), so cross-node traffic is capped and fan-out happens inside nodes.
- What is multi-token prediction in V3, and what did it buy at inference? :: An extra module predicting the token after next (depth 1) during training; used for speculative decoding, 85-90% acceptance and ~1.8× tokens/s.
- Name two things the V3 report does not disclose. :: The detailed data mixture and sources, and the total R&D/ablation cost (also seed variance of its ablations).

### Flashcards
- Three-pass reading :: Claims and tables → sections with a calculator → appendices, ablations, omissions.
- DeepSeek-V3 headline :: 671B total / 37B active MoE, 14.8T tokens, 2.788M H800-hours ($5.576M at $2/h), no irrecoverable spikes or rollbacks.
- DeepSeek-V3 parallelism :: PP16, EP64 across 8 nodes, ZeRO-1 DP, no tensor parallelism; DualPipe overlap; 20 SMs for communication.
- DeepSeek-V3 FP8 recipe :: 1×128 activation tiles, 128×128 weight blocks, high-precision accumulation; <0.25% relative loss error vs BF16.
- DeepSeek-V3 context extension :: YaRN, 2 × 1,000 steps: 32K (batch 1,920) then 128K (batch 480).
- DeepSeek-V3 SFT :: 1.5M instances, 2 epochs, LR 5e-6 → 1e-6, packing with sample masking; reasoning data from R1-based expert models.
- Report-audit checklist :: Compute, data, architecture deltas, optimisation, infrastructure, post-training, evaluation protocol, omissions.

# LLM training rapid-fire: questions you will get in the room
<!-- mins: 18 | tags: review, rapid-fire, interview, pretraining, post-training, RL, infrastructure -->

> [!TLDR]
> A review deck for the whole track: one-line answers to the questions that come up in research discussions, paper reading groups and interviews about how frontier LLMs are trained, plus a back-of-envelope calculator that reproduces the track's key numbers. Answer each out loud in under 30 seconds before reading the answer; the lesson named in brackets is where to go back if you cannot.

> [!DEF] Back-of-envelope estimate
> A quick calculation with rounded numbers and one or two simple formulas, aimed at being right to within a factor of about two, used to judge whether a plan or a published claim is plausible before doing detailed work.
> *Example:* \( 6 \times 7\text{B params} \times 2\text{T tokens} \approx 8\times10^{22} \) FLOPs, so about 5 days on 512 H100s at 40% utilisation.

## How to use this lesson

Cover the answer, say yours, then compare. A strong answer has three parts: one precise statement, one number, one caveat. If you can produce the statement but not the number, you know the idea but cannot yet use it.

```diagram
{"type":"mindmap","width":520,"center":"Recall","branches":[
 {"label":"Compute and scale","items":["C ≈ 6ND","16 B/param","~20 tokens/param","MFU 35-45%"]},
 {"label":"Data","items":["Filter + dedup","≤ ~4 epochs","Anneal on best"]},
 {"label":"Model and optimiser","items":["RoPE, GQA","AdamW 0.9/0.95","WSD, z-loss"]},
 {"label":"Post-training","items":["Masked SFT","Bradley-Terry, DPO","GRPO, RLVR"],"hl":true},
 {"label":"Reasoning","items":["R1-Zero, R1","Distil > small RL","pass@k vs maj@k"]},
 {"label":"Operations","items":["MTBF ∝ 1/N","τ* = √(2δM)","Audit reports"]}]}
```

> [!ANALOGY]
> This lesson is the flight checklist, not the flight manual. Pilots know the manual, but before take-off they run the short list out loud, because under pressure recall beats re-reading.

## The questions

**Compute, memory and scale**
- **How many FLOPs to train a model?** \( C \approx 6ND \): 2 per parameter per token forward, 4 backward; attention adds about \( 12LTd \) per token at long context. [Compute and memory math]
- **How much memory does training state take?** About 16 bytes per parameter for mixed-precision AdamW (BF16 weights and grads, FP32 master and two moments), before activations; FSDP/ZeRO-3 divides it across GPUs. [Compute and memory math]
- **What MFU should you expect?** Roughly 35-45% for well-tuned large dense runs; DeepSeek-V3's numbers imply ~35% of BF16 peak for a fine-grained MoE. [Map; case study]
- **What does Chinchilla say?** Minimise \( E + A/N^\alpha + B/D^\beta \) at fixed \( C = 6ND \): \( N \) and \( D \) both grow roughly as \( \sqrt{C} \), about 20 tokens per parameter in its setup. [Scaling laws]
- **Why do labs train far past Chinchilla-optimal?** Inference cost scales with parameters, and IsoFLOP curves are flat near the optimum, so a smaller model trained longer costs little extra training loss. [Scaling laws]

**Data and tokenizer**
- **Order of a web pipeline?** Extract text → language ID → heuristics → dedup → quality classifier → PII and safety → decontaminate. [Pretraining data]
- **How does MinHash LSH dedup work?** Min-hash collision probability equals Jaccard similarity; banding gives \( P = 1-(1-s^r)^b \), a soft threshold near \( (1/b)^{1/r} \). [Dedup]
- **How much repetition is safe?** Up to about 4 epochs of a source is nearly as good as fresh data; beyond that, returns fall quickly. [Data mixtures]
- **What is annealing / mid-training?** Putting the best data (math, code, instructions, long documents) in the learning-rate decay phase, where the loss drops most. [Data mixtures]
- **Why compare models in bits per byte?** Per-token loss depends on the tokenizer; bits per byte normalises by raw text. [Tokenizer; evaluation]

**Architecture, optimisation and stability**
- **The 2024-26 default block?** Pre-norm RMSNorm, RoPE, GQA, SwiGLU, no biases; MoE above ~100B. [Architecture]
- **Why does μP exist?** So learning rates tuned on a narrow proxy transfer to wide models: hidden LR \( \propto 1/\text{width} \) for Adam. [Init and μP]
- **AdamW defaults for LLMs?** \( \beta = (0.9, 0.95) \), weight decay 0.1, clip 1.0, short warmup; WSD schedules allow branching and annealing. [Optimisers]
- **Top three fixes for loss spikes?** QK-norm (attention logits), z-loss or soft-capping (output logits), and rollback plus skipping bad batches. [Stability]
- **Why balance MoE load, and how without hurting the loss?** Overloaded experts drop tokens or straggle; DeepSeek-V3 adds a per-expert bias used only for selection, nudged by \( \pm\gamma \). [MoE]
- **How do you get to 128K context?** Pretrain at 4-8K, then raise the RoPE base or apply YaRN and train on upsampled long documents for ~0.1-1T tokens, checking short-context scores. [Long context]

**Post-training**
- **What does SFT train on?** Assistant tokens and their end-of-turn token only, in one fixed chat template, packed without cross-example attention. [SFT data]
- **Derive the reward-model loss.** Bradley-Terry: \( P(y_w \succ y_l) = \sigma(r_w - r_l) \); maximum likelihood gives \( -\log\sigma(r_w - r_l) \). [Preference data]
- **What is DPO in one line?** Substitute \( r = \beta\log(\pi/\pi_{\text{ref}}) + \beta\log Z \) into Bradley-Terry; \( Z \) cancels, leaving a logistic loss on log-ratio gaps. [Preference data]
- **Optimal policy of KL-regularised RL?** \( \pi^* \propto \pi_{\text{ref}}\,e^{r/\beta} \): RL reweights what the model can already sample. [Post-training pipeline]
- **PPO vs GRPO?** PPO learns a value model for per-token advantages; GRPO uses the z-scored reward of \( G \) samples per prompt and drops the value model. [RL at scale]
- **What is RLVR?** RL where rewards are programs: answer checkers, unit tests, constraint checks (named in Tülu 3, 2024). [RL at scale]
- **Why does RL rollout generation dominate wall-clock?** Decoding is memory-bound with long-tailed lengths, so it runs far below peak, even though training has more FLOPs. [RL at scale]
- **What is reward hacking?** The policy maximising flaws in the reward: reward-model blind spots, verifier bugs, or tests it can game; monitor outputs and chains of thought, do not trust rising reward. [RL at scale]

**Reasoning, distillation, merging**
- **What did R1-Zero show?** GRPO with only rule-based accuracy and format rewards on a strong base model produced long self-checking reasoning: AIME 2024 pass@1 15.6% → 71.0%. [Reasoning models]
- **Distillation or RL for a small reasoning model?** Distillation: SFT on R1's ~800K traces gave Qwen2.5-32B 72.6% on AIME 2024 vs 47.0% from over 10K steps of RL on the same base. [Reasoning models]
- **Majority vote vs pass@k?** pass@k \( = 1-(1-p)^k \) is coverage and needs a verifier; majority vote fails when one wrong answer is more common than the right one. [Reasoning models]
- **Forward vs reverse KL for distillation?** Forward covers all teacher modes; reverse (on-policy distillation) commits to one and trains on the student's own prefixes. [Distillation and merging]
- **When does weight averaging work?** Only for models fine-tuned from the same checkpoint (linearly mode connected); OLMo 2 averaged several anneals of the same mix. [Distillation and merging]

**Infrastructure and reports**
- **How often does a 16K-GPU job fail?** Llama 3 405B: 419 unexpected interruptions in 54 days, about one every 3 hours; automation kept >90% effective training time. [Infrastructure]
- **How often should you checkpoint?** Young-Daly: \( \tau^* = \sqrt{2\delta M} \) for checkpoint cost \( \delta \) and job MTBF \( M \); restart time is a separate floor. [Infrastructure]
- **Why are two identical runs not identical?** Floating-point addition is not associative; reduction orders vary with scheduling, GPU count and batch size. [Infrastructure]
- **First thing to check in a technical report?** Recompute \( 6ND \) against GPU-hours × peak, and read what the cost excludes. [Case study]

## Worked example: plan a run in two minutes

"Train a 7B dense model on 2T tokens with 512 H100s at 40% MFU. How long, how much memory, and is it compute-optimal?"

- **FLOPs**: \( 6 \times 7\times10^9 \times 2\times10^{12} = 8.4\times10^{22} \).
- **Time**: \( 512 \times 989\times10^{12} \times 0.40 = 2.03\times10^{17} \) FLOP/s, i.e. \( 1.75\times10^{22} \) per day, so about **4.8 days**.
- **State memory**: \( 7\times10^9 \times 16 \) bytes = 112 GB, more than one 80 GB GPU, so shard it (FSDP) or it will not fit; across 512 GPUs it is about 0.2 GB each, and activations dominate.
- **Compute-optimal?** At \( C = 8.4\times10^{22} \), 20 tokens per parameter gives \( N = \sqrt{C/120} \approx 26 \)B on ~0.53T tokens. 7B on 2T is ~286 tokens per parameter: deliberately over-trained for cheap inference, a standard choice.
- **Caveat**: add the attention FLOPs at long context, budget for ablations (often as much compute as the final run, or more), and expect a few percent lost to failures.

> [!KEY]
> Almost every question in this track has a one-line formula behind it: \( 6ND \), 16 bytes per parameter, \( \sqrt{C} \) scaling, \( \sqrt{p(1-p)/n} \), \( \sigma(r_w - r_l) \), \( \pi_{\text{ref}}e^{r/\beta} \), group z-scores, \( 1-(1-p)^k \), \( \sqrt{2\delta M} \). Know the formula, a real number, and where it breaks.

## In code

> [!TRY] The whole track as a back-of-envelope calculator
> NumPy and the standard library. Predict each line before running it.
> ```python
> import numpy as np
> from math import comb, sqrt, log
>
> H100 = 989e12                                                # dense BF16 FLOP/s
> def train_days(N, D, gpus, mfu, peak=H100): return 6 * N * D / (gpus * peak * mfu) / 86400
> def state_gb(N, bytes_per_param=16):         return N * bytes_per_param / 1e9
> def chinchilla(C):                           N = sqrt(C / 120); return N, 20 * N
> def kv_cache_kib(layers, kv_heads, head_dim, bytes_=2): return 2 * layers * kv_heads * head_dim * bytes_ / 1024
> def stderr_pts(p, n):                        return 100 * sqrt(p * (1 - p) / n)
> def pass_at_k(n, c, k):                      return 1.0 if n - c < k else 1 - comb(n - c, k) / comb(n, k)
> def bt_prob(gap):                            return 1 / (1 + np.exp(-gap))
> def grpo_adv(rewards):                       r = np.asarray(rewards, float); return (r - r.mean()) / (r.std() + 1e-8)
> def young_daly_min(delta_s, mtbf_h):         return sqrt(2 * delta_s * mtbf_h * 3600) / 60
>
> print(f"7B on 2T tokens, 512 H100 @40%: {train_days(7e9, 2e12, 512, 0.40):.1f} days; state {state_gb(7e9):.0f} GB")
> N, D = chinchilla(6 * 7e9 * 2e12)
> print(f"Chinchilla-optimal at that budget: {N / 1e9:.0f}B params on {D / 1e12:.2f}T tokens")
> print(f"Llama 3 8B KV cache: {kv_cache_kib(32, 8, 128):.0f} KiB/token, {kv_cache_kib(32, 8, 128) * 131072 / 2**20:.0f} GiB at 128K")
> print(f"SE on ARC-Challenge (n=1172, p=0.4): {stderr_pts(0.4, 1172):.2f} points")
> print(f"pass@1 and pass@10 with 20 samples, 3 correct: {pass_at_k(20, 3, 1):.2f}, {pass_at_k(20, 3, 10):.2f}")
> print(f"Bradley-Terry win probability for reward gap 0.8: {bt_prob(0.8):.3f}")
> print(f"GRPO advantages, 3 of 8 correct: {np.round(grpo_adv([1, 1, 1, 0, 0, 0, 0, 0]), 2)}")
> print(f"Checkpoint every {young_daly_min(60, 3.1):.0f} min (60 s stall, 3.1 h MTBF)")
> print(f"DeepSeek-V3 implied MFU: {6 * 37e9 * 14.8e12 / (2.664e6 * 3600 * H100):.1%}")
> ```
> Every line reproduces a number from an earlier lesson: 4.8 days and 112 GB, 26B on 0.53T, 128 KiB and 16 GiB, 1.43 points, 0.15 and 0.89, 0.690, +1.29 and -0.77, 19 minutes, ~35%.

> [!PITFALL]
> Answering with a name instead of a mechanism. "We'd use GRPO" or "add z-loss" is not an answer; "GRPO replaces the value model with the group's mean reward, so it needs several samples per prompt and gives zero gradient when all agree" is. Interviewers and reviewers probe the second sentence.

> [!DEEP] Questions that were still open at the end of 2025
> These are live research questions as of late 2025, useful because good discussions often end on them. Treat any confident one-line answer with suspicion.
>
> - **How far does RL scale?** Reasoning models spend a growing share of compute on RL, but whether RL mainly sharpens what the base model can already sample or expands it (Yue et al., 2025, and follow-ups) is debated; the answer decides how to split compute between pretraining and RL.
> - **Data after the web.** Public high-quality text is finite; labs lean on synthetic data, rephrasing, multi-epoch training and multimodal data. How much synthetic data can replace fresh human text without narrowing the distribution is unsettled.
> - **Which optimiser?** Muon variants trained several 2025-26 frontier models, while most published recipes stayed on AdamW; whether the gains hold across scales and setups is still being measured.
> - **Long context beyond attention.** Hybrids with linear-attention or state-space layers and learned sparse attention target million-token contexts; which design wins at quality-per-FLOP is open.
> - **Evaluation that keeps up.** Benchmarks saturate and leak into training data within months; contamination-resistant, agentic and long-horizon evaluations are an active area, and protocol differences still move headline numbers by points.
> - **Faithful reasoning.** Whether chains of thought reflect the computation, and how to keep them monitorable while training on outcomes, matters for both debugging and safety.

> [!REMEMBER]
> - Answer in three parts: mechanism, number, caveat.
> - Core numbers: \( 6ND \); 16 B/param; ~20 tokens/param (Chinchilla); MFU 35-45%; SE \( \sqrt{p(1-p)/n} \); unexpected failure every ~3 h at 16K GPUs.
> - Post-training in one breath: SFT (masked, templated) → preferences (Bradley-Terry, DPO) → RL with verifiers (GRPO) → distil and merge; RL reweights, distillation transfers.

### Check yourself
- How long does a 7B model on 2T tokens take on 512 H100s at 40% MFU? :: About 4.8 days: \( 8.4\times10^{22} \) FLOPs at \( 1.75\times10^{22} \) per day.
- Give the reward-model loss and where it comes from. :: \( -\log\sigma(r_w - r_l) \): maximum likelihood under the Bradley-Terry model.
- Why can GRPO waste compute on very easy or very hard prompts? :: All samples get the same reward, so every advantage is zero and the prompt gives no gradient.
- What is the first sanity check on a training-cost claim? :: Recompute \( 6ND \) and compare with GPU-hours × peak FLOP/s to get implied utilisation, then read what the cost excludes.
- Why does R1's distilled 32B beat RL on the same base? :: Small models rarely sample successes to reinforce; SFT on a strong teacher's ~800K traces transfers the behaviour directly.

### Flashcards
- Training FLOPs :: \( C \approx 6ND \).
- Training state memory :: ~16 bytes/parameter for mixed-precision AdamW.
- Chinchilla optimum :: \( N, D \propto \sqrt{C} \), ~20 tokens/parameter; \( N = \sqrt{C/120} \).
- KL-regularised RL optimum :: \( \pi^* \propto \pi_{\text{ref}}\,e^{r/\beta} \).
- GRPO advantage :: Group z-score of rewards over G samples of the same prompt.
- Young-Daly interval :: \( \tau^* = \sqrt{2\delta M} \).
- Strong 30-second answer :: Mechanism + number + caveat.
