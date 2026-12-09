# Map: how a frontier LLM is actually built
<!-- mins: 12 | tags: overview, pipeline, compute budget, roadmap -->

> [!TLDR]
> A frontier model is not "a transformer trained on the internet". It is a pipeline: data engineering, a tokenizer, a months-long pretraining run with a curriculum, context extension, then a post-training stack of SFT, preference optimisation and RL. Pretraining eats most of the compute; data and post-training decide most of the differences between labs.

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

## The problem

In raw crawls a large share of documents are exact or near copies: syndicated news, license texts, product pages from one template, scraped forums. Training on them wastes compute and teaches the model to memorise and regurgitate.

Separately, the web contains emails, phone numbers and toxic content, and, crucially for your credibility, copies of benchmark test sets. If GSM8K test problems are in your data, your GSM8K score is a memory test.

## The intuition

To find near-duplicates among billions of documents you cannot compare every pair (\( 10^{18} \) comparisons). MinHash compresses each document into a short signature whose matches estimate similarity. LSH then hashes signatures into buckets so that similar documents tend to collide, and only colliding pairs are checked.

> [!ANALOGY]
> Fingerprints at a crime scene. You do not compare every suspect with every other suspect in full; you compare a few ridge patterns (MinHash values). If several patterns in one region agree (a band collides), you pull both files for a closer look.

## How it works

**Exact dedup.** Normalise (lowercase, collapse whitespace), hash with SHA-1 or similar, keep one document per hash. Line-level exact dedup removes boilerplate lines (cookie banners, footers) repeated across many pages.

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
