# LLM systems: the map of the territory
<!-- mins: 10 | tags: gpu, ml systems, overview, map -->

> [!TLDR]
> Every ML-systems question reduces to four budgets: **FLOPs** (tensor-core math), **bytes** (memory traffic), **communication** (bytes between chips) and **overhead** (time spent not doing either). This track teaches you to estimate each from first principles, then shows how kernels, parallelism schemes and serving systems trade one budget for another.

## The problem

You can train or serve a model with a library call. But when a run is 3× slower than it should be, or a serving bill is 5× too high, the library cannot tell you why.

The people who fix these problems do not guess. They write down how many FLOPs and bytes the work needs, divide by what the hardware can deliver, and compare with what they measured. The gap tells them where to look.

## The intuition

Think of a GPU as a kitchen. The **chefs** (tensor cores) are absurdly fast. The **pantry** (HBM memory) is down a corridor. The **other kitchens** (other GPUs) are across a street. And the **head waiter** (Python, the CPU, the framework) hands out orders one at a time.

A dish is slow because the chefs are busy (compute-bound), because they wait for ingredients (memory-bound), because they wait for another kitchen (communication-bound), or because the waiter is slow (overhead-bound). Each lesson in this track is about one of those waits.

```diagram
{"type":"mindmap","width":520,"center":"LLM systems","branches":[
 {"label":"Hardware","items":["SMs, warps","Tensor cores","HBM, SRAM","NVLink, IB"]},
 {"label":"Performance model","items":["Roofline","3 regimes","Arithmetic intensity","MFU"],"hl":true},
 {"label":"Kernels","items":["CUDA","Triton","Fusion","FlashAttention"]},
 {"label":"Numerics","items":["bf16, fp8, fp4","Loss scaling","Quantization"]},
 {"label":"Training at scale","items":["DP, ZeRO, FSDP","Tensor parallel","Pipeline","Context, expert"]},
 {"label":"Serving","items":["Prefill vs decode","Paged KV cache","Batching","Speculation"]}],
 "caption":"Everything hangs off the performance model: learn to estimate first, then every technique is a way to move a bottleneck."}
```

## How it works: one equation for everything

A useful first-order model of any step (a kernel, a layer, a training iteration) is:

$$
t \;\approx\; \max\!\left(\frac{F}{\pi},\; \frac{B}{\beta},\; \frac{C}{\beta_{\text{net}}}\right) + t_{\text{overhead}}
$$

Here \( F \) is the FLOPs the step needs, \( \pi \) the peak FLOP/s of the hardware, \( B \) the bytes moved to and from memory, \( \beta \) the memory bandwidth, \( C \) the bytes exchanged with other GPUs and \( \beta_{\text{net}} \) the interconnect bandwidth. The \( \max \) assumes the three can overlap perfectly; the overhead term is what cannot be hidden.

> [!KEY]
> Optimisation is moving work from the slowest term to a faster one: fewer bytes per FLOP (fusion, tiling, FlashAttention), fewer FLOPs per useful token (MoE, speculation), more overlap (pipelining, async collectives), or less overhead (CUDA graphs, compilers).

```diagram
{"type":"stack","title":"The stack, from silicon to a served token","layers":[
 {"label":"Serving: scheduler, KV cache","sub":"vLLM, SGLang","tag":"top"},
 {"label":"Parallelism: DP TP PP CP EP","sub":"Megatron, FSDP"},
 {"label":"Framework + compiler","sub":"PyTorch, JAX"},
 {"label":"Kernels","sub":"cuBLAS, FlashAttn, Triton","hl":true},
 {"label":"Collectives","sub":"NCCL: NVLink, IB"},
 {"label":"GPU: SMs, SRAM, HBM","sub":"H100, B200","tag":"bottom"}],
 "side":[{"label":"Systems","from":0,"to":1},{"label":"Software","from":2,"to":4},{"label":"Hardware","from":5,"to":5}],
 "caption":"Most wins come from the kernel layer and the parallelism layer, because that is where bytes and communication are decided."}
```

## Worked example: is one decode step fast or slow?

A 70B-parameter model in bf16 has 140 GB of weights. Generating one token for one user multiplies every weight once: about \( 2 \times 70\text{B} = 140 \) GFLOP.

Spread over 4 H100 SXM GPUs (989 TFLOP/s dense bf16 and 3.35 TB/s HBM each, NVIDIA datasheet), compute time is \( 140\text{e9} / (4 \times 989\text{e12}) \approx 0.035 \) ms. Memory time is \( 140\text{e9} / (4 \times 3.35\text{e12}) \approx 10.4 \) ms.

Memory wins by a factor of about 300. So a single-user decode step is memory-bound, and the fix is not faster math: it is batching many users so each weight byte is used many times (lesson on inference fundamentals).

## In code

> [!TRY] A 6-line performance model
> ```python
> def step_time(flops, bytes_mem, bytes_net=0, peak=989e12, bw=3.35e12, net=450e9, overhead=0):
>     # first-order model: perfect overlap of compute, memory and network, plus fixed overhead
>     parts = {"compute": flops / peak, "memory": bytes_mem / bw, "network": bytes_net / net}
>     bound = max(parts, key=parts.get)
>     return max(parts.values()) + overhead, bound
>
> print(step_time(flops=2 * 70e9 / 4, bytes_mem=140e9 / 4))   # (~0.0104 s, 'memory')
> ```
> Change `flops` to a batch of 256 users (multiply by 256) and watch the bound flip toward compute.

## Pitfalls

> [!PITFALL] "GPU utilisation 100%" means nothing here
> `nvidia-smi` utilisation is the fraction of time *any* kernel was running. A memory-bound kernel using 2% of the tensor cores shows as 100%. Use achieved FLOP/s and bandwidth (MFU, roofline), not that number.

> [!PITFALL] Peak numbers come with asterisks
> Datasheets often quote sparse throughput (2× dense, needs 2:4 structured sparsity). H100 SXM is 1,979 TFLOP/s bf16 *with sparsity*, 989 dense. Always use dense numbers for estimates.

> [!DEEP] Where the field's knowledge lives (and how to read it)
> The best single resources, roughly in reading order:
> - Horace He, *Making Deep Learning Go Brrrr From First Principles* (2022): the three regimes, the clearest mental model.
> - Austin et al., *How to Scale Your Model* (Google DeepMind, 2025): rooflines for TPUs and GPUs, sharding notation, the transformer FLOP/byte budget, worked inference and training plans.
> - Stanford CS336 *Language Modeling from Scratch* (2024 onward), lectures on GPUs, kernels and parallelism.
> - NVIDIA *CUDA C++ Programming Guide* and the Hopper/Blackwell tuning guides.
> - Papers: Megatron-LM (2019, 2021), ZeRO (2019), GPipe (2018), FlashAttention 1–4 (2022–2026), vLLM/PagedAttention (SOSP 2023), SGLang (2023), Sarathi-Serve and DistServe (OSDI 2024), speculative decoding (Leviathan et al., 2023), GPTQ (2022), AWQ (2023), SmoothQuant (2022).
>
> Read papers for the *accounting*: how they count FLOPs, bytes and communication. The tricks change every year; the accounting does not.

> [!REMEMBER]
> - Step time ≈ max(FLOPs/peak, bytes/bandwidth, comm/link bandwidth) + overhead.
> - Use dense peak numbers, and measure achieved FLOP/s and bytes/s rather than "utilisation".
> - Every technique in this track moves work from one budget to another.

### Check yourself
- Name the four budgets that bound any GPU step. :: Compute (FLOPs / peak), memory (bytes / HBM bandwidth), communication (bytes / link bandwidth), and overhead (time not overlapped with any of them).
- Why is a single-user decode step of a 70B model memory-bound? :: It streams 140 GB of weights to do only ~140 GFLOP, about 1 FLOP per byte, far below the ~295 FLOP/byte an H100 needs to be compute-bound.
- Why is nvidia-smi utilisation a poor performance metric? :: It reports the fraction of time any kernel is running, not how much of the compute or bandwidth that kernel uses.
- What is the H100 SXM dense bf16 peak, and what is the 1,979 number? :: About 989 TFLOP/s dense; 1,979 is the 2:4 structured-sparsity figure.

### Flashcards
- First-order step time model :: \( t \approx \max(F/\pi, B/\beta, C/\beta_{net}) + t_{overhead} \).
- H100 SXM headline numbers (datasheet) :: 989 TFLOP/s dense bf16, 1,979 dense fp8, 80 GB HBM3 at 3.35 TB/s, 900 GB/s NVLink.
- Optimisation in one sentence :: Move work from the slowest budget to a faster one: fewer bytes per FLOP, fewer FLOPs per token, more overlap, less overhead.
- Dense vs sparse peak :: Sparse peaks assume 2:4 structured sparsity and are 2× dense; estimates should use dense.
- Single-user 70B decode on 4×H100 :: ~10 ms per token from memory time vs ~0.035 ms of compute: memory-bound by ~300×.

# GPU architecture: SMs, warps, tensor cores and the memory hierarchy
<!-- mins: 16 | tags: gpu, cuda, hardware, tensor cores, memory hierarchy -->

> [!TLDR]
> A GPU is ~100+ independent processors (**SMs**), each juggling dozens of 32-thread **warps** so that while one warp waits for memory another computes. Nearly all deep-learning FLOPs run on **tensor cores**, matrix-multiply units that are ~15× faster than the ordinary cores. Memory is a steep pyramid: kilobytes of registers and shared memory per SM, tens of megabytes of L2, tens to hundreds of gigabytes of HBM.

## The problem

A CPU core spends most of its transistors making one thread fast: branch predictors, deep caches, out-of-order execution. That is wasted on deep learning, which is the same multiply-add repeated billions of times on independent data.

GPUs spend those transistors on arithmetic units and on keeping thousands of threads in flight. The price: a single thread is slow, memory is far away, and performance depends entirely on whether you feed the arithmetic units fast enough.

## The intuition

> [!ANALOGY]
> An SM is a workshop with 4 foremen (warp schedulers). Each foreman has a queue of crews (warps) of 32 workers who always do the same step together. When a crew waits for parts from the warehouse (HBM), the foreman instantly switches to another crew that is ready. The workshop stays busy only if there are enough crews waiting in line.

```diagram
{"type":"flow","title":"Inside an H100 (SXM5)","gap":[172,96],"nodes":[
 {"id":"gpu","label":"GPU: 132 SMs","sub":"50 MB L2 shared by all","col":1,"row":0},
 {"id":"hbm","label":"HBM3 80 GB","sub":"3.35 TB/s","kind":"store","col":0,"row":0},
 {"id":"nv","label":"NVLink 4","sub":"900 GB/s total","kind":"external","col":2,"row":0},
 {"id":"sm","label":"One SM","sub":"4 sub-partitions","col":1,"row":1,"hl":true},
 {"id":"smem","label":"L1 / shared memory","sub":"256 KB per SM","kind":"cache","col":0,"row":1},
 {"id":"rf","label":"Register file","sub":"64K x 32-bit = 256 KB","kind":"cache","col":2,"row":1},
 {"id":"tc","label":"4 tensor cores","sub":"matrix multiply-add","col":0.5,"row":2},
 {"id":"cc","label":"128 FP32 cores","sub":"elementwise, exp","col":1.5,"row":2}],
 "edges":[{"from":"hbm","to":"gpu","dir":"both"},{"from":"gpu","to":"nv","dir":"both"},{"from":"gpu","to":"sm"},
 {"from":"smem","to":"sm","dir":"both"},{"from":"rf","to":"sm","dir":"both"},{"from":"sm","to":"tc"},{"from":"sm","to":"cc"}],
 "caption":"Work is scheduled onto SMs; each SM's registers and shared memory are private and fast, HBM is shared and slow."}
```

## How it works

### Threads, warps, blocks, SMs

You write a kernel as code for one **thread**. Threads are grouped into **blocks** (up to 1,024 threads); a block always runs on one SM and its threads can share that SM's shared memory and synchronise with `__syncthreads()`.

The hardware executes threads in **warps** of 32 that issue the same instruction together (SIMT: single instruction, multiple threads). If threads in a warp take different branches, the warp runs both paths with some threads masked off (**divergence**).

An H100 SM holds up to 64 resident warps (2,048 threads). Each of its 4 sub-partitions has a warp scheduler that can issue an instruction from a ready warp every cycle, switching warps for free because each warp's registers stay resident.

### Tensor cores

Tensor cores execute a small matrix multiply-accumulate \( D = AB + C \) per instruction on tiles (for example 16×8×16 per warp-level `mma` in bf16), accumulating in fp32. On H100 SXM they deliver about 989 TFLOP/s dense bf16 versus about 67 TFLOP/s for fp32 on the ordinary CUDA cores (NVIDIA datasheet).

> [!KEY]
> Only matrix multiplies get the 989. Softmax, layer norm, GELU, residual adds and the `exp` in attention run on the slow path. A model's non-matmul ops are a small share of FLOPs but can dominate time, because they move bytes without doing much math.

Hopper added **warpgroup** MMA (`wgmma`, 4 warps = 128 threads issue one large asynchronous MMA reading operands straight from shared memory) and the **Tensor Memory Accelerator** (TMA), a copy engine that moves tiles between HBM and shared memory without occupying threads. Blackwell (2024–25) adds 5th-generation tensor cores with their own on-SM **tensor memory** and native fp4.

### The memory hierarchy

```diagram
{"type":"stack","title":"H100 SXM memory hierarchy (fast and small at top)","layers":[
 {"label":"Registers","sub":"256 KB/SM","tag":"fast","hl":true},
 {"label":"L1 / shared (SRAM)","sub":"256 KB/SM"},
 {"label":"L2 cache","sub":"50 MB"},
 {"label":"HBM3","sub":"80 GB, 3.35 TB/s"},
 {"label":"Peer GPUs (NVLink)","sub":"900 GB/s total"},
 {"label":"CPU RAM (PCIe 5)","sub":"~64 GB/s/dir","tag":"slow"}],
 "side":[{"label":"per SM","from":0,"to":1},{"label":"chip","from":2,"to":2},{"label":"off chip","from":3,"to":5}],
 "caption":"Each step down is roughly an order of magnitude more capacity and less bandwidth per byte."}
```

```diagram
{"type":"bars","title":"Approximate bandwidth, H100 SXM (log scale)","unit":"TB/s","log":true,"width":220,"items":[
 {"label":"Shared mem (all SMs)","value":31,"note":"derived"},
 {"label":"L2 cache","value":6.5,"note":"measured"},
 {"label":"HBM3","value":3.35,"hl":true,"note":"spec"},
 {"label":"NVLink (1 dir)","value":0.45},
 {"label":"PCIe 5 x16 (1 dir)","value":0.064},
 {"label":"IB NDR port","value":0.05}],
 "caption":"Shared memory: 32 banks x 4 B per clock per SM x 132 SMs x ~1.8 GHz. L2: third-party microbenchmarks report roughly 5.5–7 TB/s; NVIDIA does not publish it."}
```

Shared memory is software-managed SRAM: your kernel explicitly loads tiles into it and reuses them. That reuse is the core trick of every fast kernel (tiled matmul, FlashAttention).

## Worked example: how much must be in flight?

Little's law: data in flight = bandwidth × latency. HBM latency is several hundred nanoseconds; take about 600 ns as an order-of-magnitude figure.

To sustain 3.35 TB/s you need \( 3.35\text{e12} \times 600\text{e-9} \approx 2 \) MB of outstanding loads, about 15 KB per SM. One warp loading 16 bytes per thread has 512 B in flight, so each SM needs roughly 30 such warps' worth of outstanding loads, or fewer warps each issuing several independent loads.

That is why GPUs need many resident warps (**occupancy**) or deep asynchronous pipelines (TMA, `cp.async`): latency is hidden by parallelism, not removed.

## In code

> [!TRY] Query your own GPU
> ```cpp
> // Build: nvcc -o props props.cu
> #include <cstdio>
> #include <cuda_runtime.h>
>
> int main() {
>     cudaDeviceProp p;
>     cudaGetDeviceProperties(&p, 0);
>     int memClockKHz = 0, busWidth = 0;
>     cudaDeviceGetAttribute(&memClockKHz, cudaDevAttrMemoryClockRate, 0);
>     cudaDeviceGetAttribute(&busWidth, cudaDevAttrGlobalMemoryBusWidth, 0);
>     // double data rate: bytes/s = 2 * clock * bus width / 8 (approximate for GDDR6/HBM)
>     double bw = 2.0 * memClockKHz * 1e3 * (busWidth / 8) / 1e9;
>     printf("%s (compute capability %d.%d)\n", p.name, p.major, p.minor);
>     printf("SMs: %d | warp size: %d | max threads per SM: %d\n",
>            p.multiProcessorCount, p.warpSize, p.maxThreadsPerMultiProcessor);
>     printf("registers per SM: %d (32-bit) | shared mem per SM: %zu KB | L2: %d MB\n",
>            p.regsPerMultiprocessor, p.sharedMemPerMultiprocessor / 1024, p.l2CacheSize >> 20);
>     printf("global memory: %.1f GB | theoretical bandwidth: %.0f GB/s\n",
>            p.totalGlobalMem / 1e9, bw);
> }
> ```
> On an RTX 3050 Ti laptop GPU (tested, CUDA 12.9) this prints 20 SMs, 1,536 threads per SM, 65,536 registers, 100 KB shared memory per SM, 2 MB L2, ~176 GB/s. An H100 SXM reports 132 SMs, 2,048 threads per SM, 228 KB shared, 50 MB L2.

## Pitfalls

> [!PITFALL] Thinking "more threads = more speed"
> Threads beyond what an SM can hold just wait in line. And each thread's registers come out of a fixed 64K-register file: a kernel using 128 registers per thread can only keep 512 threads (16 warps) resident per SM.

> [!PITFALL] Forgetting that "GPU memory" is not one thing
> "It fits in GPU memory" (HBM) and "it fits on chip" (SRAM, tens of MB total) are different worlds. FlashAttention exists because the attention matrix fits in HBM but traffic to HBM is the bottleneck.

> [!DEEP] What changed from Ampere to Hopper to Blackwell (and why kernel writers care)
> - **A100 (Ampere, 2020):** 108 SMs, 312 TFLOP/s dense bf16, 40 MB L2, up to 164 KB shared memory per SM, ~2 TB/s HBM2e (80 GB SXM). Introduced `cp.async` (asynchronous global→shared copies) and bf16/tf32 tensor cores.
> - **H100 (Hopper, 2022):** 132 SMs (SXM5), ~989 TFLOP/s dense bf16, ~1,979 dense fp8, 50 MB L2, 228 KB shared per SM, **thread block clusters** (blocks on neighbouring SMs can read each other's shared memory, "distributed shared memory"), **TMA** and **wgmma**. Fast Hopper kernels are *warp-specialised*: producer warps issue TMA loads while consumer warpgroups issue async MMAs, a software pipeline inside one SM.
> - **B200 (Blackwell, 2024–25):** two dies acting as one GPU, ~2.25 PFLOP/s dense bf16, ~4.5 dense fp8, ~9 dense fp4, 180 GB HBM3e at ~8 TB/s (HGX figures vary 7.7–8), NVLink 5 at 1.8 TB/s. 5th-gen tensor cores (`tcgen05`) accumulate into dedicated tensor memory instead of registers, freeing registers for the softmax-style work around the matmul.
> - **Rubin (detailed at CES and in NVIDIA's technical blog, 2026):** NVIDIA quotes 224 SMs, 288 GB HBM4 at up to 22 TB/s, up to 50 PFLOP/s NVFP4 inference, NVLink 6 at 3.6 TB/s per GPU. Treat these as vendor claims until independent benchmarks are available.
>
> The pattern across generations: tensor-core FLOPs grow faster than HBM bandwidth, so the ridge point (FLOPs per byte needed to be compute-bound) keeps rising, and more of the code you write must be about moving data cleverly.

> [!REMEMBER]
> - SM = independent processor; warp = 32 threads in lockstep; block = threads sharing one SM's shared memory.
> - Tensor cores do the matmuls at ~15× the speed of everything else; non-matmul ops are bandwidth problems.
> - Registers and shared memory are KB per SM; L2 is tens of MB; HBM is tens of GB at a few TB/s.

### Check yourself
- What is a warp and why does branch divergence cost time? :: 32 threads that issue one instruction together; if they branch differently the warp executes each path in turn with some lanes masked off.
- Why does an SM keep many warps resident? :: To hide memory latency: when one warp stalls on a load, the scheduler switches to a ready warp at no cost.
- Roughly how fast are H100 tensor cores versus its FP32 cores? :: About 989 TFLOP/s dense bf16 versus about 67 TFLOP/s fp32, roughly 15×.
- What do TMA and wgmma add on Hopper? :: TMA is a hardware copy engine for tiles between HBM and shared memory; wgmma lets a 128-thread warpgroup issue large asynchronous MMAs from shared memory.
- How does register usage limit occupancy? :: Registers per SM are fixed (64K); more registers per thread means fewer threads can be resident.

### Flashcards
- SM :: Streaming multiprocessor: an independent processor with its own warp schedulers, registers, shared memory and tensor cores (132 on H100 SXM).
- Warp :: 32 threads executing in lockstep (SIMT); the unit of scheduling on an SM.
- Shared memory :: Software-managed on-chip SRAM per SM (up to 228 KB on H100), shared by a thread block; ~10× HBM bandwidth.
- H100 SXM memory sizes :: 256 KB registers per SM, 256 KB L1/shared per SM, 50 MB L2, 80 GB HBM3 at 3.35 TB/s.
- Little's law for GPUs :: Bytes in flight = bandwidth × latency; ~2 MB outstanding needed to saturate H100 HBM.
- Warp specialisation :: Producer warps issue async loads (TMA) while consumer warpgroups do MMAs: a pipeline inside one SM.
- B200 headline numbers :: ~2.25 PFLOP/s dense bf16, ~4.5 dense fp8, ~9 dense fp4, 180 GB HBM3e at ~8 TB/s, NVLink 5 at 1.8 TB/s.

# The three regimes: compute-bound, memory-bound, overhead-bound
<!-- mins: 12 | tags: performance, gpu, overhead, bandwidth -->

> [!TLDR]
> Any piece of GPU work is slow for one of three reasons: the math units are saturated (**compute-bound**), the data cannot arrive fast enough (**memory-bound**), or the GPU sits idle waiting for the CPU to tell it what to do (**overhead-bound**). Each regime has a different cure, and applying the wrong one does nothing. The framing is Horace He's *Making Deep Learning Go Brrrr From First Principles* (2022).

## The problem

Someone says "the model is slow, let's use fp8". If the step is overhead-bound (tiny kernels launched from Python), fp8 halves a cost that was not the bottleneck and the step time does not move.

So before optimising, you must classify. The classification is cheap: it needs FLOPs, bytes and a measured time.

## The intuition

> [!ANALOGY]
> A factory (GPU) receives raw material by truck (memory bandwidth) and instructions by fax from head office (the CPU and Python). If the machines run flat out, buy faster machines (compute-bound). If the machines wait for trucks, ship less material or reuse it (memory-bound). If the machines wait for faxes, send fewer, bigger orders (overhead-bound).

```diagram
{"type":"compare","title":"Three regimes, three different cures","cols":[
 {"title":"Compute-bound","points":["Big matmuls, long-sequence attention","Tensor cores near peak","Cure: lower precision (fp8), better kernels, fewer FLOPs"],"verdict":"Faster math"},
 {"title":"Memory-bound","points":["Elementwise ops, norms, softmax, decode GEMV","HBM bandwidth near peak","Cure: fusion, tiling, batching, quantised weights"],"verdict":"Fewer bytes","hl":true},
 {"title":"Overhead-bound","points":["Tiny tensors, small batch, Python loops","GPU idle between kernels","Cure: CUDA graphs, torch.compile, bigger ops"],"verdict":"Fewer launches"}]}
```

## How it works

### Compute-bound

Time is set by \( F / \pi_{\text{achieved}} \). Only matmuls (and convolutions) run on tensor cores, so a well-designed transformer step spends most of its *time* in matmuls only if everything else is fused away.

### Memory-bound

Time is set by \( B / \beta \). An elementwise op on \( n \) bf16 values reads and writes about \( 4n \) bytes and does a handful of FLOPs per element. Its arithmetic intensity is far below the hardware's ridge point.

> [!KEY] Elementwise FLOPs are almost free
> H100's CUDA cores do about 67 TFLOP/s fp32; HBM moves 3.35 TB/s. A unary bf16 op moves 4 bytes per element, so it stays memory-bound until it does about \( 67\text{e12} \times 4 / 3.35\text{e12} \approx 80 \) FLOPs per element. Fusing GELU, bias add, dropout and a residual into one kernel costs the same time as the read and write alone.

### Overhead-bound

Every PyTorch op passes through the Python interpreter, the dispatcher and a kernel launch: several microseconds of CPU time. The GPU runs asynchronously, so as long as the CPU queues kernels faster than the GPU finishes them, overhead is hidden. When kernels are tiny, the queue drains and the GPU idles.

$$
t_{\text{op}} \approx \max\!\left(t_{\text{launch}},\; \frac{F}{\pi},\; \frac{B}{\beta}\right)
$$

Here \( t_{\text{launch}} \) is the CPU-side cost to issue the op (a few microseconds), \( F \) and \( B \) are the op's FLOPs and bytes, and \( \pi, \beta \) are peak compute and bandwidth.

```diagram
{"type":"plot","title":"Elementwise bf16 add on H100: time vs size (log-log)","x":[2,10],"y":[0,4],"xlabel":"log10(elements)","ylabel":"log10(time in us)","series":[
 {"label":"max(5 us launch, bytes / 3.35 TB/s)","fn":"log10(max(5, 6*pow(10,x)/3.35e6))"}],
 "marks":[{"x":6.45,"label":"crossover ~2.8M elements"},{"y":0.7,"label":"overhead floor"}],
 "caption":"Below a few million elements, the op costs the same no matter how small: you are paying for the launch, not the work."}
```

## Worked example

**GELU on a (8192, 8192) bf16 activation, H100 SXM.** Bytes: read 134 MB, write 134 MB, total 268 MB, so memory time is \( 268\text{e6} / 3.35\text{e12} \approx 80 \) µs. FLOPs: about 10 per element (tanh approximation) on 67 M elements is 0.67 GFLOP, so compute time is \( 0.67\text{e9}/67\text{e12} \approx 10 \) µs. Memory-bound by 8×.

**The same GELU fused into the preceding matmul's epilogue** (applied to the output tile while it is still in registers) costs zero extra bytes: the 80 µs disappears.

**Bias add on a (1, 4096) vector** moves 24 KB: \( 24\text{e3}/3.35\text{e12} \approx 7 \) ns of memory time. But launching it costs about 5 µs. Overhead-bound by ~700×.

## In code

> [!TRY] See the overhead floor on your CPU (NumPy, tested)
> ```python
> import time
> import numpy as np
>
> # Overhead-bound vs bandwidth-bound on a CPU: per-call cost is flat until the data gets big.
> for n in (1, 1_000, 100_000, 10_000_000):
>     a = np.ones(n, dtype=np.float32)
>     b = np.ones(n, dtype=np.float32)
>     out = np.empty_like(a)
>     reps = max(3, 2_000_000 // n)
>     t0 = time.perf_counter()
>     for _ in range(reps):
>         np.add(a, b, out=out)                # 1 FLOP and 12 bytes of traffic per element
>     dt = (time.perf_counter() - t0) / reps
>     print(f"n={n:>10,d}: {dt * 1e6:9.2f} us per call, {12 * n / dt / 1e9:6.2f} GB/s effective")
> ```
> On a laptop (tested): n=1 and n=1,000 both take ~1 µs (pure overhead); n=100,000 reaches tens of GB/s (cache-resident); n=10 M falls to a few GB/s (DRAM-bound). Exact numbers vary with the machine and its load, but the three regimes show up in four lines of output.

> [!CODE] Timing GPU code correctly in PyTorch
> ```python
> import torch
> x = torch.randn(8192, 8192, device="cuda", dtype=torch.bfloat16)
> for _ in range(3):
>     torch.nn.functional.gelu(x)              # warm-up: first calls pay allocation/autotune costs
> start, end = torch.cuda.Event(enable_timing=True), torch.cuda.Event(enable_timing=True)
> start.record()
> for _ in range(100):
>     torch.nn.functional.gelu(x)
> end.record()
> torch.cuda.synchronize()                     # kernels are async: without this you time the launch only
> ms = start.elapsed_time(end) / 100
> print(f"{ms * 1e3:.0f} us, {2 * x.numel() * 2 / (ms / 1e3) / 1e12:.2f} TB/s achieved")
> ```
> Compare the achieved TB/s with the datasheet bandwidth. Close to it means memory-bound and already efficient; far below means something else (overhead, poor access pattern) is in the way.

## Pitfalls

> [!PITFALL] Timing without synchronisation
> `time.time()` around a CUDA op measures how long it took to *enqueue* the kernel. Always synchronise, or use CUDA events.

> [!PITFALL] Optimising FLOPs in a memory-bound op
> Rewriting a softmax to use fewer `exp` calls does nothing if the kernel is limited by reading the input. Count bytes first.

> [!DEEP] The diagnostic experiments experts run
> 1. **Scale the batch.** If doubling the batch barely changes step time, you were overhead-bound (or latency-bound). If time doubles, you are bandwidth- or compute-bound.
> 2. **Compare against the roofline per kernel.** Achieved bytes/s near peak = memory-bound and done; achieved FLOP/s near peak = compute-bound and done. Both low = a bad kernel or a latency problem (too few blocks to fill 132 SMs, called a *wave quantisation* or *tail effect* issue).
> 3. **Look at the CPU side of a trace.** If the CPU timeline is solid and the GPU timeline has gaps, you are overhead-bound. The fixes, in order: remove host syncs (`.item()`, `.cpu()`, printing tensors, data-dependent Python control flow), then torch.compile, then CUDA graphs.
> 4. **Beware latency-bound, a fourth sub-case.** A kernel can be neither bandwidth- nor compute-saturated because it has too little parallelism: a decode-time GEMV with batch 1 on a small layer may launch only a few dozen blocks. Split-K and stream-K decompositions exist to create more parallel work.
>
> Horace He's rule of thumb (2022): a model in eager PyTorch with small ops can easily be 2–10× overhead-bound; the same model compiled and graph-captured often becomes memory-bound, and only then do kernel-level optimisations pay off.

> [!REMEMBER]
> - Classify before optimising: compute, memory or overhead.
> - Elementwise ops are memory-bound up to ~80 FLOPs per element on H100, so fusing them is nearly free.
> - Kernels smaller than a few microseconds of work are overhead-bound; batch them, compile them, or graph-capture them.

### Check yourself
- What cures a memory-bound op, and why does fp8 math not? :: Moving fewer bytes (fusion, reuse, smaller storage formats); faster math does not help when the units are waiting for data.
- How do you detect overhead-bound execution from a trace? :: The CPU timeline is busy while the GPU timeline shows gaps between short kernels.
- Why is fusing several elementwise ops nearly free? :: They are memory-bound; once data is in registers, extra FLOPs (up to ~80 per element on H100) cost no extra time.
- A (1, 4096) bias add: which regime and why? :: Overhead-bound: it moves ~24 KB (nanoseconds of memory time) but launching it costs microseconds.

### Flashcards
- Three regimes (Horace He, 2022) :: Compute-bound (tensor cores busy), memory-bound (waiting for HBM), overhead-bound (GPU idle waiting for the CPU).
- Cure for overhead-bound :: Fewer, bigger launches: remove host syncs, torch.compile, CUDA graphs, larger batches.
- Cure for memory-bound :: Fewer bytes: fusion, tiling, batching (reuse), lower-precision storage.
- Kernel launch overhead (order of magnitude) :: A few microseconds of CPU time per op through Python and the framework.
- Elementwise "free FLOPs" on H100 :: ~67 TFLOP/s fp32 ÷ 3.35 TB/s × 4 B/element ≈ 80 FLOPs per element before compute matters.
- Correct GPU timing :: Warm up, then time with CUDA events and synchronise; host timers alone measure only kernel launches.

# The roofline model and arithmetic intensity
<!-- mins: 15 | tags: roofline, arithmetic intensity, matmul, performance -->

> [!TLDR]
> **Arithmetic intensity** is FLOPs per byte moved. The **roofline** says attainable throughput is the smaller of peak compute and bandwidth × intensity. On an H100 the crossover (**ridge point**) is about 295 FLOP/byte in bf16, so anything doing fewer FLOPs per byte is memory-bound. A matmul's intensity grows with its smallest dimension, which is why batch size decides whether LLM inference is cheap.

## The problem

"Is this kernel fast?" has no answer without a reference. 400 TFLOP/s is excellent for attention and terrible for a large matmul; 2 TFLOP/s is terrible for a matmul and perfect for a vector add.

The roofline gives each kernel its own ceiling, computed from two numbers you can count on paper.

## The intuition

Picture a graph: x-axis is FLOPs per byte, y-axis is FLOP/s. A slanted line (bandwidth × intensity) rises from the left and hits a flat ceiling (peak compute). Your kernel sits under that roof; its distance to the roof is your remaining headroom.

```diagram
{"type":"plot","title":"Roofline, H100 SXM bf16 (log-log)","x":[-1,4],"y":[-0.5,3.3],"xlabel":"log10(arithmetic intensity, FLOP/byte)","ylabel":"log10(TFLOP/s)","series":[
 {"label":"H100: min(989, 3.35 x I)","fn":"min(log10(989), log10(3.35)+x)"},
 {"label":"A100: min(312, 2.04 x I)","fn":"min(log10(312), log10(2.039)+x)","style":"dashed"}],
 "marks":[{"x":2.47,"label":"ridge ~295"},{"at":[-0.78,-0.25],"label":"x+y"},{"at":[0,0.52],"label":"decode B=1"},{"at":[1.8,2.32],"label":"decode B=64"},{"at":[3.14,2.99],"label":"4096^3 matmul"}],
 "caption":"Left of the ridge you are paid by bandwidth; right of it by compute. Batching slides decode to the right."}
```

## How it works

$$
I = \frac{F}{B}, \qquad P_{\text{attainable}} = \min(\pi,\; \beta \cdot I), \qquad I^{*} = \frac{\pi}{\beta}
$$

\( I \) is arithmetic intensity (FLOPs \( F \) per byte \( B \) of HBM traffic), \( \pi \) is peak FLOP/s, \( \beta \) is memory bandwidth, and \( I^{*} \) is the ridge point. The model is from Williams, Waterman and Patterson, *Roofline: An Insightful Visual Performance Model for Multicore Architectures* (CACM, 2009).

Ridge points (dense, datasheet numbers): A100 SXM bf16 \( 312/2.04 \approx 153 \); H100 SXM bf16 \( 989/3.35 \approx 295 \), fp8 \( 1979/3.35 \approx 590 \); B200 bf16 \( \approx 2250/8 \approx 280 \). Compute keeps outgrowing bandwidth, so the ridge stays high or rises.

> [!MATH] Arithmetic intensity of a matmul
> For \( C_{M\times N} = A_{M\times K} B_{K\times N} \) in a format with \( b \) bytes per element, ideal traffic reads \( A \) and \( B \) once and writes \( C \) once:
> $$ I = \frac{2MNK}{b\,(MK + KN + MN)} $$
> Square, bf16 (\( b=2 \)): \( I = 2n^3/(6n^2) = n/3 \). Compute-bound once \( n/3 > 295 \), i.e. \( n \gtrsim 900 \).
> Weights times a batch of tokens (\( M = \) tokens \( \ll K, N \)): the \( KN \) weight term dominates, so \( I \approx 2MKN / (2KN) = M \). **Intensity ≈ number of tokens sharing each weight read.**

> [!KEY]
> To be compute-bound on H100 in bf16, each weight byte loaded from HBM must be used by roughly 300 tokens. Training batches have millions of tokens: compute-bound. A decode step with 8 users has 8: deeply memory-bound.

## Worked example

| Kernel (bf16, H100) | FLOPs / bytes | I | Attainable | Bound |
|---|---|---|---|---|
| `x + y` | 1 / 6 per element | 0.17 | 0.56 TFLOP/s | memory |
| Decode GEMV, batch 1, 8192×8192 | \( 1.34\text{e8} / 1.34\text{e8} \) | 1.0 | 3.3 TFLOP/s | memory |
| Decode, batch 64 | | 63 | 211 TFLOP/s | memory |
| Decode, batch 512 | | 455 | 989 TFLOP/s | compute |
| Matmul 4096³ | \( 1.37\text{e11} / 1.0\text{e8} \) | 1365 | 989 TFLOP/s | compute |

The batch-512 row is why serving systems fight so hard to batch requests: the same weights, read once, now produce 512 tokens' worth of work at full tensor-core speed.

## In code

> [!TRY] Roofline calculator (tested)
> ```python
> PEAK = 989e12   # H100 SXM dense BF16 tensor-core FLOP/s (NVIDIA datasheet)
> BW = 3.35e12    # H100 SXM HBM3 bandwidth, bytes/s
>
> def matmul_ai(M, N, K, b=2):
>     flops = 2 * M * N * K                  # one multiply + one add per (m, n, k)
>     bytes_moved = b * (M * K + K * N + M * N)  # read A and B once, write C once (ideal reuse)
>     return flops / bytes_moved
>
> def attainable(ai):
>     return min(PEAK, BW * ai)              # the roofline: min(compute roof, memory slope)
>
> print(f"ridge = {PEAK / BW:.0f} FLOP/byte")
> cases = {
>     "x + y (bf16)": 1 / 6,                 # 1 FLOP per element; read 2 B + 2 B, write 2 B
>     "matmul 4096^3": matmul_ai(4096, 4096, 4096),
>     "decode GEMV B=1": matmul_ai(1, 8192, 8192),
>     "decode B=64": matmul_ai(64, 8192, 8192),
>     "decode B=512": matmul_ai(512, 8192, 8192),
> }
> for name, ai in cases.items():
>     perf = attainable(ai)
>     bound = "compute" if perf >= PEAK else "memory"
>     print(f"{name:16s} AI={ai:8.1f}  attainable={perf / 1e12:6.1f} TFLOP/s  ({bound}-bound)")
> ```
> Output: ridge = 295; the rows of the table above. Try `b=1` (fp8 weights): the decode intensities double.

## Pitfalls

> [!PITFALL] Using the wrong roof
> Elementwise ops cannot use tensor cores, so their compute roof is ~67 TFLOP/s fp32, not 989. Attention's softmax uses the special-function unit for `exp`, which has a far lower roof still (see FlashAttention-3).

> [!PITFALL] Counting bytes that never reach HBM
> The roofline uses traffic to the level you are modelling. If a tile is reused from shared memory or L2, it is not HBM traffic. A naive matmul's "bytes" depend on cache behaviour, which is why the ideal formula (each matrix touched once) is a lower bound.

> [!DEEP] Hierarchical rooflines, tile intensity and what kernels really achieve
> - **One roof per memory level.** You can draw a roofline for L2 (~6.5 TB/s measured) and shared memory (~31 TB/s aggregate). A kernel is limited by whichever level it saturates first. Nsight Compute's roofline chart plots exactly this.
> - **Tile intensity.** Inside a matmul kernel, a block computing a \( T_m \times T_n \) output tile streams \( T_m \times T_k \) and \( T_k \times T_n \) operand tiles from HBM per step: intensity \( \approx 2T_mT_n T_k / (2T_k(T_m+T_n)) = T_mT_n/(T_m+T_n) \) FLOP/byte in bf16. A 128×128 tile gives 64; 128×256 gives 85. That is below the 295 ridge, so tiles alone do not make the kernel compute-bound from HBM: the 50 MB L2 cache absorbs most of the re-reads, which is why kernels order their tile traversal for L2 reuse ("swizzling" or grouped ordering).
> - **Realistic ceilings.** cuBLAS bf16 GEMMs on H100 typically reach roughly 600–800 TFLOP/s on large shapes (60–80% of the 989 spec); boost clocks drop under sustained tensor-core load (power limits), so 100% is never seen. Use ~70% as a planning number for big matmuls.
> - **Shapes matter.** Dimensions that are not multiples of the tile size (or of 8/16 for tensor-core alignment) waste work; a grid of tiles that does not divide evenly across 132 SMs leaves a partial last "wave". Choosing vocab size 50,304 instead of 50,257 (a multiple of 64) is a well-known nanoGPT speedup for this reason.

> [!REMEMBER]
> - Attainable FLOP/s = min(peak, bandwidth × FLOPs-per-byte).
> - H100 bf16 ridge ≈ 295 FLOP/byte; A100 ≈ 153; fp8 doubles the ridge.
> - Matmul intensity ≈ the smallest dimension; for weights × tokens it is the number of tokens per weight read.

### Check yourself
- Write the roofline formula and define the ridge point. :: \( P = \min(\pi, \beta I) \); the ridge \( I^* = \pi/\beta \) is the intensity where memory and compute limits meet.
- What is the arithmetic intensity of a square bf16 matmul of size n? :: \( n/3 \) FLOP/byte (2n³ FLOPs over 6n² bytes).
- Why is a batch-1 decode step memory-bound on any modern GPU? :: Each weight is used for one token, so intensity is ~1 FLOP/byte (bf16), hundreds of times below the ridge.
- About how many tokens per weight read does H100 bf16 need to be compute-bound? :: About 300 (the ridge point, 989/3.35 ≈ 295).
- Why are matmul kernels written to traverse tiles in a grouped order? :: To reuse operand tiles from the L2 cache, since a single tile's intensity is below the HBM ridge point.

### Flashcards
- Arithmetic intensity :: FLOPs performed per byte moved to/from memory.
- Roofline formula :: \( P_{attainable} = \min(\pi, \beta \cdot I) \) (Williams, Waterman, Patterson, CACM 2009).
- Ridge points (bf16, dense) :: A100 ≈ 153, H100 ≈ 295, B200 ≈ 280 FLOP/byte; H100 fp8 ≈ 590.
- Matmul intensity :: \( 2MNK / (b(MK+KN+MN)) \); ≈ M (tokens) when M ≪ K, N in bf16.
- Square bf16 matmul intensity :: \( n/3 \) FLOP/byte; compute-bound on H100 above n ≈ 900.
- Tile intensity of a T_m × T_n output tile (bf16) :: \( T_mT_n/(T_m+T_n) \) FLOP/byte, e.g. 64 for 128×128.
- Planning efficiency for large GEMMs :: Roughly 60–80% of datasheet peak; use ~70%.

# The CUDA programming model: grids, blocks, threads and coalescing
<!-- mins: 18 | tags: cuda, gpu, kernels, coalescing, occupancy -->

> [!TLDR]
> In CUDA you write a function (a **kernel**) for one thread and launch it over a **grid** of **blocks** of threads. Blocks are scheduled onto SMs; threads in a block share fast shared memory; threads run 32 at a time as **warps**. Two rules decide most of your performance: neighbouring threads must touch neighbouring addresses (**coalescing**), and each SM must hold enough warps to hide memory latency (**occupancy**).

## The problem

A GPU has ~100 SMs and each wants ~1,000–2,000 threads in flight. You cannot create and manage 200,000 threads by hand. You need a way to say "do this to every element" that the hardware can schedule without you.

You also need control. Deep-learning kernels are fast only when they reuse data on chip, and that needs threads that cooperate: share a tile, wait for each other, split work in a known pattern.

## The intuition

> [!ANALOGY]
> A grid is a whole exam hall; blocks are tables of students; a warp is a row of 32 students who must all write the same line at the same time. Each table has its own whiteboard (shared memory) that only that table can see. The invigilator (the hardware) seats tables wherever a free spot appears, in any order.

```diagram
{"type":"flow","title":"Software hierarchy mapped onto hardware","gap":[168,92],"nodes":[
 {"id":"grid","label":"Grid","sub":"all blocks of one launch","col":0,"row":0},
 {"id":"blk","label":"Block","sub":"up to 1,024 threads","col":0,"row":1,"hl":true},
 {"id":"warp","label":"Warp","sub":"32 threads, one instruction","col":0,"row":2},
 {"id":"gpu","label":"Whole GPU","sub":"HBM + L2","col":2,"row":0},
 {"id":"sm","label":"One SM","sub":"shared memory, registers","col":2,"row":1},
 {"id":"sched","label":"Warp scheduler","sub":"4 per SM","col":2,"row":2}],
 "edges":[{"from":"grid","to":"blk"},{"from":"blk","to":"warp"},
 {"from":"grid","to":"gpu","label":"runs on","style":"dashed"},{"from":"blk","to":"sm","label":"pinned to one","hl":true},
 {"from":"warp","to":"sched","label":"issued by","style":"dashed"}],
 "caption":"A block never splits across SMs, which is why only threads in the same block can share memory and synchronise."}
```

## How it works

### Launching a kernel

`kernel<<<blocks, threadsPerBlock>>>(args)` launches `blocks × threadsPerBlock` threads. Inside, each thread computes who it is from built-in variables:

$$
i = \texttt{blockIdx.x} \cdot \texttt{blockDim.x} + \texttt{threadIdx.x}
$$

Here `blockIdx.x` is the block's index in the grid, `blockDim.x` is threads per block, and `threadIdx.x` is the thread's index inside its block, so \( i \) is a unique global index. Grids and blocks can be 1-D, 2-D or 3-D (`dim3`), which is convenient for matrices.

The launch is **asynchronous**: the CPU queues it and moves on. Blocks can run in any order and must not depend on each other, which is what lets the same program scale from 20 SMs to 132.

### Where variables live

| Space | Declared as | Scope | Speed |
|---|---|---|---|
| Registers | local scalars | one thread | fastest |
| Shared memory | `__shared__` | one block | ~20–30 cycles |
| Global (HBM) | `cudaMalloc` pointer | whole grid | hundreds of cycles |
| Local | register spills, big local arrays | one thread, but stored in HBM | slow; avoid |

### Coalescing

When a warp executes a load, the hardware gathers the 32 addresses and fetches the 32-byte **sectors** that contain them. If thread \( t \) reads element \( t \), 32 floats = 128 bytes = 4 sectors: every byte fetched is used. If thread \( t \) reads element \( 8t \), each thread hits a different sector: 8× more bytes move for the same useful data.

```diagram
{"type":"array","title":"Which 32-byte sector does each thread hit? (8 of 32 lanes shown)","rows":[
 {"label":"thread","cells":[0,1,2,3,4,5,6,7]},
 {"label":"float index","cells":[0,1,2,3,4,5,6,7]},
 {"label":"sector","cells":[0,0,0,0,0,0,0,0],"ok":[0,1,2,3,4,5,6,7]}],
 "note":"Stride 1: eight 4-byte loads fall in one 32-byte sector. 100% of fetched bytes are useful.",
 "steps":[
  {"note":"Stride 1: eight 4-byte loads fall in one 32-byte sector. 100% of fetched bytes are useful."},
  {"rows":[{"label":"thread","cells":[0,1,2,3,4,5,6,7]},{"label":"float index","cells":[0,2,4,6,8,10,12,14]},{"label":"sector","cells":[0,0,0,0,1,1,1,1],"hl":[4,5,6,7]}],"note":"Stride 2: the same eight loads now span two sectors. Half the fetched bytes are wasted."},
  {"rows":[{"label":"thread","cells":[0,1,2,3,4,5,6,7]},{"label":"float index","cells":[0,8,16,24,32,40,48,56]},{"label":"sector","cells":[0,1,2,3,4,5,6,7],"bad":[0,1,2,3,4,5,6,7]}],"note":"Stride 8: every thread touches its own sector. 8x the traffic for the same 32 useful bytes."}]}
```

### Occupancy and latency hiding

**Occupancy** is resident warps divided by the SM's maximum (64 on H100). It is capped by whichever resource runs out first:

$$
\text{blocks per SM} = \min\!\left(\left\lfloor \frac{R_{SM}}{r\,T} \right\rfloor,\; \left\lfloor \frac{S_{SM}}{s} \right\rfloor,\; \left\lfloor \frac{T_{SM}}{T} \right\rfloor,\; B_{max}\right)
$$

\( R_{SM} \) is registers per SM (65,536), \( r \) registers per thread, \( T \) threads per block, \( S_{SM} \) shared memory per SM (up to 228 KB on H100), \( s \) shared memory per block (plus ~1 KB the runtime reserves per block), \( T_{SM} \) the thread limit (2,048) and \( B_{max} \) the block limit (32).

Resident warps matter because a warp that issues a load waits hundreds of cycles. The scheduler fills that wait with other warps' instructions.

```diagram
{"type":"timeline","title":"Latency hiding: one warp vs four","width":440,"lanes":["W0","SM issue"],"unit":"x100 cycles","max":8,"tick":1,
 "spans":[{"lane":"W0","start":0,"end":1,"label":"math"},{"lane":"W0","start":1,"end":4,"label":"wait HBM","kind":"idle"},{"lane":"W0","start":4,"end":5,"label":"math"},{"lane":"W0","start":5,"end":8,"label":"wait","kind":"idle"},
  {"lane":"SM issue","start":0,"end":1,"label":"W0"},{"lane":"SM issue","start":1,"end":4,"label":"idle","kind":"bubble"},{"lane":"SM issue","start":4,"end":5,"label":"W0"},{"lane":"SM issue","start":5,"end":8,"label":"idle","kind":"bubble"}],
 "steps":[
  {"note":"One resident warp: the SM issues work 25% of the time and idles while the load is in flight."},
  {"lanes":["W0","W1","W2","W3","SM issue"],"spans":[
   {"lane":"W0","start":0,"end":1,"label":"math"},{"lane":"W0","start":1,"end":4,"label":"wait","kind":"idle"},{"lane":"W0","start":4,"end":5,"label":"math"},{"lane":"W0","start":5,"end":8,"label":"wait","kind":"idle"},
   {"lane":"W1","start":1,"end":2,"label":"math"},{"lane":"W1","start":2,"end":5,"label":"wait","kind":"idle"},{"lane":"W1","start":5,"end":6,"label":"math"},{"lane":"W1","start":6,"end":8,"label":"wait","kind":"idle"},
   {"lane":"W2","start":2,"end":3,"label":"math"},{"lane":"W2","start":3,"end":6,"label":"wait","kind":"idle"},{"lane":"W2","start":6,"end":7,"label":"math"},{"lane":"W2","start":7,"end":8,"label":"wait","kind":"idle"},
   {"lane":"W3","start":3,"end":4,"label":"math"},{"lane":"W3","start":4,"end":7,"label":"wait","kind":"idle"},{"lane":"W3","start":7,"end":8,"label":"math"},
   {"lane":"SM issue","start":0,"end":1,"label":"W0"},{"lane":"SM issue","start":1,"end":2,"label":"W1"},{"lane":"SM issue","start":2,"end":3,"label":"W2"},{"lane":"SM issue","start":3,"end":4,"label":"W3"},
   {"lane":"SM issue","start":4,"end":5,"label":"W0"},{"lane":"SM issue","start":5,"end":6,"label":"W1"},{"lane":"SM issue","start":6,"end":7,"label":"W2"},{"lane":"SM issue","start":7,"end":8,"label":"W3","hl":true}],
   "note":"Four warps, each 1 unit of math per 3 units of waiting: the SM is busy every cycle. Latency is hidden, not removed."}]}
```

## Worked example: occupancy of a real kernel on H100

A kernel uses 256 threads per block, 64 registers per thread and 32 KB of shared memory per block.

- Registers: \( 65{,}536 / (64 \times 256) = 4 \) blocks.
- Shared memory: \( 228 / (32 + 1) = 6.9 \to 6 \) blocks.
- Threads: \( 2{,}048 / 256 = 8 \) blocks.

The minimum is 4 blocks = 1,024 threads = 32 warps, so occupancy is \( 32/64 = 50\% \). Registers are the limiter: cutting to 32 registers per thread (if the compiler can do it without spilling) would allow 6 blocks (75%), now limited by shared memory.

Is 50% bad? Not necessarily. A matmul kernel keeps big tiles in registers on purpose and hides latency with asynchronous copies instead of more warps. Occupancy is a means, not a goal.

## In code

> [!CODE] A complete CUDA program (tested with CUDA 12.9 on an RTX 3050 Ti laptop GPU)
> ```cpp
> // Build: nvcc -O3 -o vecadd vecadd.cu
> #include <cstdio>
> #include <vector>
> #include <cuda_runtime.h>
>
> // One thread per element. blockIdx/blockDim/threadIdx are built-in coordinates.
> __global__ void add(const float* x, const float* y, float* out, int n) {
>     int i = blockIdx.x * blockDim.x + threadIdx.x;   // this thread's global index
>     if (i < n) out[i] = x[i] + y[i];                 // the last block may stick out past n
> }
>
> int main() {
>     const int n = 1 << 24;                            // 16 M elements
>     const size_t bytes = n * sizeof(float);
>     std::vector<float> hx(n, 1.0f), hy(n, 2.0f), hout(n);
>     float *x, *y, *out;                               // device (HBM) pointers
>     cudaMalloc(&x, bytes); cudaMalloc(&y, bytes); cudaMalloc(&out, bytes);
>     cudaMemcpy(x, hx.data(), bytes, cudaMemcpyHostToDevice);
>     cudaMemcpy(y, hy.data(), bytes, cudaMemcpyHostToDevice);
>
>     const int threads = 256;                          // a multiple of 32 (the warp size)
>     const int blocks = (n + threads - 1) / threads;   // ceil(n / threads) = 65,536 blocks
>     add<<<blocks, threads>>>(x, y, out, n);           // asynchronous: returns immediately
>     cudaError_t err = cudaGetLastError();             // catches bad launch configurations
>     cudaMemcpy(hout.data(), out, bytes, cudaMemcpyDeviceToHost);  // waits for the kernel
>     printf("launch: %s | out[0]=%.1f out[n-1]=%.1f\n", cudaGetErrorString(err), hout[0], hout[n - 1]);
>     cudaFree(x); cudaFree(y); cudaFree(out);
> }
> ```
> Prints `launch: no error | out[0]=3.0 out[n-1]=3.0`. The `if (i < n)` guard is not optional: 65,536 × 256 happens to equal \( n \) here, but for any other size the last block would write out of bounds.

> [!TRY] Measure coalescing yourself
> ```cpp
> // Thread i copies element (i * stride) % n: same work, different access pattern.
> __global__ void strided_copy(const float* __restrict__ in, float* __restrict__ out, int n, int stride) {
>     int i = blockIdx.x * blockDim.x + threadIdx.x;
>     if (i < n) {
>         int j = (int)(((long long)i * stride) % n);
>         out[j] = in[j];
>     }
> }
> // Time it with cudaEvent_t for stride = 1, 2, 4, 8, 32 on a 64 M-float buffer;
> // report effective GB/s = 2 * n * 4 bytes / time.
> ```
> Measured on the RTX 3050 Ti laptop GPU (176 GB/s theoretical): stride 1 → 161 GB/s, 2 → 74, 4 → 36, 8 → 17.5, 32 → 14 GB/s. Throughput halves each time the stride doubles, exactly as the sector picture predicts, until every thread already has its own sector.

## Pitfalls

> [!PITFALL] Forgetting that launches are asynchronous
> A kernel that faults reports the error on the *next* synchronising call, which may be far away in your code. Check `cudaGetLastError()` after launches while developing, and use `compute-sanitizer` to find out-of-bounds accesses.

> [!PITFALL] Block sizes that are not multiples of 32
> A block of 100 threads occupies 4 warps (128 lanes); 28 lanes do nothing on every instruction. Use 128, 256 or 512 unless you have a reason.

> [!PITFALL] Chasing 100% occupancy
> Occupancy only needs to be high enough to hide latency. The fastest matmul and attention kernels often run at 12–25% occupancy, using registers for big tiles and asynchronous copies for latency hiding (Volkov, *Better Performance at Lower Occupancy*, GTC 2010).

> [!DEEP] What experienced CUDA programmers keep in their heads
> - **Shared memory banks.** Shared memory has 32 banks of 4 bytes. If two lanes of a warp hit different addresses in the same bank, the accesses serialise (a *bank conflict*); the same address is a free broadcast. Reading a column of a `[32][32]` float tile is a 32-way conflict; padding to `[32][33]` shifts each row by one bank and removes it.
> - **Vectorised loads.** `float4` / 16-byte loads move four times the data per instruction and reduce instruction pressure; aligned 16-byte accesses are the norm in bandwidth-bound kernels.
> - **Grid-stride loops.** `for (i = idx; i < n; i += gridDim.x * blockDim.x)` lets a fixed-size grid (for example 4 blocks per SM) cover any \( n \), amortising per-block setup and making the kernel reusable.
> - **Warp-level primitives.** `__shfl_down_sync` exchanges registers between lanes without shared memory: a warp sum reduction takes 5 shuffles (\( \log_2 32 \)). Reductions in softmax and layer norm are built from these.
> - **Independent thread scheduling (Volta onward).** Each thread has its own program counter, so code that assumed implicit warp lockstep ("warp-synchronous programming") is unsafe. Use the `_sync` intrinsics with explicit masks.
> - **Streams.** Kernels in the same stream run in order; different streams may overlap. Training frameworks put NCCL communication on separate streams so it overlaps compute.
> - **Thread block clusters (Hopper).** Up to 8 (16 with opt-in) blocks on neighbouring SMs can read each other's shared memory (distributed shared memory) and synchronise as a group, letting one tile load be multicast to several SMs.

> [!REMEMBER]
> - Global index = blockIdx × blockDim + threadIdx; always guard with `if (i < n)`.
> - Coalesced = consecutive lanes touch consecutive addresses; strided access multiplies traffic.
> - Occupancy is limited by registers, shared memory and thread count; it hides latency but is not the goal.

### Check yourself
- Why can threads in the same block share memory but threads in different blocks cannot? :: A block is pinned to one SM and shared memory is per-SM; different blocks may run on different SMs at different times.
- A warp reads `x[8*t]` for lane t. How much more traffic than `x[t]`? :: About 8×: each lane touches its own 32-byte sector instead of 8 lanes sharing one.
- A kernel uses 128 registers per thread with 256-thread blocks. Max blocks per H100 SM from registers? :: \( 65{,}536 / (128 \times 256) = 2 \) blocks, i.e. 16 warps or 25% occupancy.
- Why must CUDA blocks be independent? :: The hardware schedules blocks in any order on any SM, which is what lets the same kernel scale across GPUs with different SM counts.
- What is a shared-memory bank conflict and a standard fix? :: Different lanes hitting different addresses in the same 4-byte bank serialise; padding the tile row by one element spreads them across banks.

### Flashcards
- Kernel launch syntax :: `kernel<<<blocks, threadsPerBlock>>>(args)`; asynchronous with respect to the CPU.
- Global thread index (1-D) :: `blockIdx.x * blockDim.x + threadIdx.x`.
- Coalescing :: A warp's 32 accesses are served by as few 32-byte sectors as possible; consecutive lanes should touch consecutive addresses.
- Occupancy :: Resident warps / max warps per SM; limited by registers, shared memory, threads and block count.
- H100 SM limits :: 65,536 registers, up to 228 KB shared memory, 2,048 threads (64 warps), 32 blocks.
- Local memory :: Per-thread storage for register spills, physically in HBM: slow.
- Warp shuffle :: `__shfl_*_sync` moves values between lanes' registers; a warp reduction takes log2(32) = 5 steps.
- Measured coalescing (RTX 3050 Ti) :: Stride 1: 161 GB/s; stride 8: 17.5 GB/s for the same useful bytes.

# Shared-memory tiling: building a fast matmul kernel
<!-- mins: 18 | tags: cuda, matmul, tiling, shared memory, registers -->

> [!TLDR]
> A naive matmul kernel fetches every input element from memory \( N \) times. **Tiling** loads a tile into shared memory once and lets a whole block reuse it, cutting global traffic by the tile size; **register tiling** then lets each thread reuse values from shared memory many times. On a laptop GPU these two ideas take a kernel from 0.4 to 3.1 TFLOP/s, about 60% of cuBLAS. Every fast GPU kernel, FlashAttention included, is this pattern.

## The problem

For \( C = AB \) with \( N \times N \) matrices, the naive kernel gives each thread one output and loops over \( k \): it loads a row of \( A \) and a column of \( B \), so \( 2N \) loads for \( 2N \) FLOPs. Each value is fetched \( N \) times across the grid.

In fp32 that is 2 FLOPs per 8 bytes: an arithmetic intensity of 0.25, a thousand times below the ridge point. Caches help a little; they cannot fix an algorithm that asks for the same data \( N \) times.

## The intuition

> [!ANALOGY]
> Building a wall from bricks stored in a far warehouse: you would not walk to the warehouse for every brick. You bring a wheelbarrow of bricks (a tile) to the site (shared memory), and the whole crew (the block) uses them before the next trip. Then each bricklayer keeps a few bricks in their hands (registers) to avoid even the walk to the wheelbarrow.

```diagram
{"type":"matrix","title":"One block computes the top-left 2x2 tile of C","items":[
 {"label":"A","values":[[1,2,0,1],[0,1,2,1],[1,0,1,0],[2,1,0,1]],"hl":[[0,0],[0,1],[1,0],[1,1]]},
 {"label":"B","values":[[1,0,2,1],[0,1,1,0],[1,1,0,2],[0,2,1,1]],"hl":[[0,0],[0,1],[1,0],[1,1]]},
 {"label":"C tile (0,0)","values":[[1,2],[0,1]],"hl":[[0,0],[0,1],[1,0],[1,1]]}],"ops":["×","="],
 "caption":"Each loaded A and B tile is used by every thread of the block: tile size T means T-fold reuse.",
 "steps":[
  {"note":"k-tile 0: the block loads A[0:2, 0:2] and B[0:2, 0:2] into shared memory. Partial C tile = [[1,2],[0,1]]."},
  {"items":[
   {"label":"A","values":[[1,2,0,1],[0,1,2,1],[1,0,1,0],[2,1,0,1]],"hl":[[0,2],[0,3],[1,2],[1,3]]},
   {"label":"B","values":[[1,0,2,1],[0,1,1,0],[1,1,0,2],[0,2,1,1]],"hl":[[2,0],[2,1],[3,0],[3,1]]},
   {"label":"C tile (0,0)","values":[[1,4],[2,5]],"hl":[[0,0],[0,1],[1,0],[1,1]]}],
   "note":"k-tile 1: slide along K. A[0:2, 2:4] times B[2:4, 0:2] = [[0,2],[2,4]] is added. The C tile [[1,4],[2,5]] is done and written once."},
  {"items":[
   {"label":"A","values":[[1,2,0,1],[0,1,2,1],[1,0,1,0],[2,1,0,1]],"hl":[[0,0],[0,1],[1,0],[1,1]]},
   {"label":"B","values":[[1,0,2,1],[0,1,1,0],[1,1,0,2],[0,2,1,1]],"hl":[[0,2],[0,3],[1,2],[1,3]]},
   {"label":"C tile (0,1)","values":[[4,1],[1,0]],"hl":[[0,0],[0,1],[1,0],[1,1]]}],
   "note":"Meanwhile another block computes C tile (0,1), here after its first k-tile. It needs the SAME A tiles: if both blocks run at once, the second read is an L2 hit, not HBM traffic."}]}
```

## How it works

### Level 1: shared-memory tiling

Each block owns a \( T \times T \) output tile. It walks along \( K \) in steps of \( T \): all threads cooperatively load one \( T \times T \) tile of \( A \) and one of \( B \) into shared memory (coalesced), call `__syncthreads()`, then each thread does \( T \) multiply-adds from shared memory.

Global loads per output element drop from \( 2N \) to \( 2N/T \):

$$
\text{global loads} = \frac{N^2}{T^2}\ \text{blocks} \times \frac{N}{T}\ \text{k-steps} \times 2T^2 = \frac{2N^3}{T}
$$

so intensity against global memory grows by a factor of \( T \) (here \( N \) is the matrix size and \( T \) the tile size).

### Level 2: register tiling

The shared-memory kernel still does 2 shared-memory loads per multiply-add (`As[ty][k]` and `Bs[k][tx]`). Shared memory delivers 128 bytes per clock per SM, i.e. 32 floats, enough for only 16 FMAs per clock against 128 FP32 lanes on an Ampere SM. That kernel is capped near 12% of peak by shared-memory bandwidth.

The fix is one level further down: each thread computes a \( T_M \times T_N \) sub-tile (say 8×8) held in registers. Per \( k \) step it loads 8 values of \( A \) and 8 of \( B \) from shared memory into registers and does 64 FMAs: an outer product. That is 4 FMAs per shared load instead of 0.5.

### Level 3: tensor cores and pipelines

Production kernels add a warp-level tile mapped to tensor-core instructions (`mma` / `wgmma`), and **double buffering**: while computing on tile \( k \), asynchronously load tile \( k+1 \) (`cp.async` on Ampere, TMA on Hopper). The hierarchy is HBM → shared memory (block tile) → registers (warp and thread tiles) → tensor cores.

> [!KEY]
> Every level of the memory hierarchy gets its own tile, sized so the level above is not the bottleneck. Writing a fast kernel is choosing those tile sizes under register and shared-memory limits.

## Worked example: four kernels, one problem

2048 × 2048 × 2048 fp32 SGEMM (17.2 GFLOP), measured on an RTX 3050 Ti laptop GPU, CUDA 12.9, average of 10 runs after a warm-up:

```diagram
{"type":"bars","title":"SGEMM 2048^3 on RTX 3050 Ti laptop (measured)","unit":"GFLOP/s","width":240,"items":[
 {"label":"Naive","value":416,"note":"41.3 ms"},
 {"label":"Shared-mem tile 32","value":610,"note":"28.1 ms"},
 {"label":"+ 8x8 register tile","value":3139,"note":"5.5 ms","hl":true},
 {"label":"cuBLAS","value":5325,"note":"3.2 ms"}],
 "caption":"Shared memory alone gives 1.5x; register tiling gives another 5x. The last 1.7x is cuBLAS-level engineering."}
```

Why did shared-memory tiling alone help so little? The naive kernel already got substantial reuse from the L1 and L2 caches, and the tiled kernel hit the shared-memory bandwidth ceiling computed above. Register tiling removed that ceiling.

The NumPy model of tiling confirms the traffic arithmetic: for \( N = 256 \), tiles of 4, 16 and 64 cut global loads by exactly 4×, 16× and 64×.

## In code

> [!CODE] The shared-memory tiled kernel
> ```cpp
> #define TILE 32
> __global__ void matmul_tiled(const float* A, const float* B, float* C, int N) {
>     __shared__ float As[TILE][TILE];
>     __shared__ float Bs[TILE][TILE];
>     int tx = threadIdx.x, ty = threadIdx.y;
>     int row = blockIdx.y * TILE + ty;
>     int col = blockIdx.x * TILE + tx;
>     float acc = 0.f;                                   // lives in a register
>     for (int t = 0; t < N; t += TILE) {
>         // cooperative, coalesced loads: consecutive tx -> consecutive addresses
>         As[ty][tx] = (row < N && t + tx < N) ? A[row * N + t + tx] : 0.f;
>         Bs[ty][tx] = (t + ty < N && col < N) ? B[(t + ty) * N + col] : 0.f;
>         __syncthreads();                               // tile fully loaded before use
>         #pragma unroll
>         for (int k = 0; k < TILE; ++k) acc += As[ty][k] * Bs[k][tx];
>         __syncthreads();                               // everyone done before overwrite
>     }
>     if (row < N && col < N) C[row * N + col] = acc;
> }
> // launch: dim3 block(TILE, TILE), grid(ceil(N/TILE), ceil(N/TILE))
> ```
> `As[ty][k]` is the same address for all lanes of a warp (a broadcast) and `Bs[k][tx]` hits 32 different banks: no bank conflicts.

> [!CODE] The register-tiled inner loop (128×128 block tile, 256 threads, 8×8 per thread)
> ```cpp
> float acc[8][8] = {};                    // 64 accumulators per thread, all in registers
> float a[8], b[8];
> for (int k = 0; k < BK; ++k) {          // BK = 8 columns of the shared-memory tile
>     for (int i = 0; i < 8; ++i) a[i] = As[k][tRow * 8 + i];   // A tile stored k-major
>     for (int j = 0; j < 8; ++j) b[j] = Bs[k][tCol * 8 + j];
>     for (int i = 0; i < 8; ++i)
>         for (int j = 0; j < 8; ++j)
>             acc[i][j] += a[i] * b[j];   // outer product: 64 FMAs for 16 shared loads
> }
> ```
> With `#pragma unroll` everywhere, `acc`, `a` and `b` become 80 named registers. If you index them with runtime values the compiler spills them to local memory and the kernel collapses.

> [!TRY] Count the traffic in NumPy (tested)
> ```python
> import numpy as np
>
> def tiled_matmul(A, B, T):
>     """Blocked matmul that counts how many elements are read from 'global memory'."""
>     M, K = A.shape
>     _, N = B.shape
>     C = np.zeros((M, N), dtype=np.float32)
>     loads = 0
>     for i in range(0, M, T):              # one "thread block" per (i, j) output tile
>         for j in range(0, N, T):
>             acc = np.zeros((T, T), dtype=np.float32)   # lives in registers
>             for k in range(0, K, T):
>                 a = A[i:i+T, k:k+T]       # (T, T) tile -> "shared memory"
>                 b = B[k:k+T, j:j+T]       # (T, T) tile -> "shared memory"
>                 loads += a.size + b.size
>                 acc += a @ b              # every loaded element is reused T times
>             C[i:i+T, j:j+T] = acc
>     return C, loads
>
> rng = np.random.default_rng(0)
> A = rng.standard_normal((256, 256)).astype(np.float32)
> B = rng.standard_normal((256, 256)).astype(np.float32)
> for T in (4, 16, 64):
>     C, loads = tiled_matmul(A, B, T)
>     assert np.allclose(C, A @ B, atol=1e-3)
>     print(f"T={T:3d}: {loads:>10,d} loads ({2 * 256**3 / loads:.0f}x fewer than naive)")
> ```
> Output: 4×, 16×, 64× fewer loads. Then ask: what stops us using \( T = 256 \)? (Shared memory: two 256×256 fp32 tiles are 512 KB.)

## Pitfalls

> [!PITFALL] Missing the second `__syncthreads()`
> Without it, a fast warp starts loading the next tile while a slow warp is still reading the current one. The result is wrong only sometimes, which makes it a nightmare to debug.

> [!PITFALL] Writing your own GEMM for production
> cuBLAS, cuBLASLt and CUTLASS are tuned per architecture and shape. Write kernels to fuse things the libraries cannot (custom epilogues, attention variants, quantised formats), not to beat cuBLAS on a plain matmul.

> [!DEEP] How production GEMMs on Hopper and Blackwell are organised
> - **Tile shapes.** A typical Hopper bf16 GEMM uses a 128×256 (or 128×128) block tile with \( K \)-step 64, executed by two consumer warpgroups issuing `wgmma` and one producer warp issuing TMA loads into a 3–5 stage circular buffer of shared-memory tiles. Accumulators live in registers (Hopper) or in on-SM tensor memory (Blackwell `tcgen05`).
> - **Swizzled layouts.** Tiles are stored in shared memory with an XOR-swizzled layout so that both the TMA writes and the tensor-core reads are bank-conflict-free; CuTe (part of CUTLASS 3) exists largely to make these layouts composable.
> - **Persistent kernels and tile schedulers.** Instead of one block per tile, launch one block per SM and loop over tiles, overlapping one tile's epilogue with the next tile's loads. Stream-K splits the \( K \) loop across SMs to remove the half-empty last wave when the tile count does not divide the SM count.
> - **Epilogue fusion.** Bias, activation, residual add, scaling and even FP8 quantisation of the output are applied to the accumulator tile in registers before the single write to HBM. This is where most custom-kernel wins come from.
> - **Learning path.** Simon Boehm's *How to Optimize a CUDA Matmul Kernel for cuBLAS-like Performance: a Worklog* (2022) walks the same staircase in fp32 up to ~90%+ of cuBLAS; the CUTLASS examples and the ThunderKittens library (Hazy Research, 2024) show the tensor-core versions.

> [!REMEMBER]
> - Tiling into shared memory divides global traffic by the tile size.
> - Register tiling (each thread computes a small outer product) removes the shared-memory bandwidth ceiling.
> - Real kernels add tensor cores, asynchronous multi-stage loads and fused epilogues on top of the same idea.

### Check yourself
- Why does a naive matmul have such low arithmetic intensity? :: Each output element reloads a full row and column, so every input value is fetched N times: about 2 FLOPs per 8 bytes in fp32.
- By how much does T×T shared-memory tiling reduce global loads? :: By a factor of T: total loads go from 2N³ to 2N³/T.
- Why was the shared-memory-only kernel just 1.5× faster than naive in the measurement? :: It needs 2 shared-memory loads per FMA and hits the shared-memory bandwidth ceiling; the naive kernel also already benefited from L1/L2 caching.
- What does register tiling change? :: Each thread computes a T_M×T_N sub-tile as an outer product, so each shared-memory value feeds many FMAs (64 FMAs per 16 loads for 8×8).
- What is double buffering in a GEMM kernel? :: Loading tile k+1 asynchronously into a second shared-memory buffer while computing on tile k, so load latency overlaps math.

### Flashcards
- Shared-memory tiling traffic :: Global loads fall from 2N³ to 2N³/T for tile size T.
- Register tiling :: Each thread accumulates a small tile (e.g. 8×8) in registers via outer products, raising FMAs per shared-memory load from 0.5 to 4.
- Why `__syncthreads()` twice per k-step :: First so the tile is fully loaded before use; second so nobody overwrites it while others still read.
- Measured SGEMM staircase (RTX 3050 Ti) :: Naive 0.42, shared tile 0.61, register tile 3.1, cuBLAS 5.3 TFLOP/s.
- Epilogue fusion :: Applying bias, activation, residual or quantisation to the accumulator in registers before the single write to HBM.
- Stream-K :: Splitting the K loop across SMs so the last partial wave of tiles does not leave SMs idle.
- GEMM memory hierarchy :: HBM → shared memory (block tile) → registers (warp/thread tile) → tensor cores.

# Triton: writing fused GPU kernels in Python
<!-- mins: 17 | tags: triton, kernels, fusion, softmax, matmul -->

> [!TLDR]
> **Triton** (Tillet, Kung and Cox, MAPL 2019; open-sourced by OpenAI in 2021) lets you write a GPU kernel as a Python function that operates on **blocks** of data instead of single threads. The compiler handles coalescing, shared memory, warp layout and tensor-core instructions. You get within reach of hand-written CUDA for fused, memory-bound ops in a few dozen lines, which is why `torch.compile` generates Triton.

## The problem

Most of a transformer's non-matmul time goes to small memory-bound ops: softmax, norms, activations, rotary embeddings, loss. Each one, run separately, reads and writes HBM. Fusing them needs a custom kernel.

Writing that kernel in CUDA means managing thread indices, shared memory, `__syncthreads()`, bank conflicts and vector widths. That is days of work per op, and it must be redone for each GPU generation.

## The intuition

> [!ANALOGY]
> CUDA is directing each of 256 workers individually. Triton is directing teams: "this team takes rows 0–63, loads them, takes the max, writes the result". The team leader (the compiler) decides how the work is split among the workers.

```diagram
{"type":"compare","title":"What you manage vs what the compiler manages","cols":[
 {"title":"CUDA C++","points":["You: thread indices, warps","You: shared memory, syncs","You: coalescing, bank conflicts","You: tensor-core fragments, pipelining"],"verdict":"Full control, slow to write"},
 {"title":"Triton","points":["You: one program per block of data","You: block sizes, masks, the math","Compiler: threads, shared memory, layouts","Compiler: tensor cores, software pipelining"],"verdict":"Most of the speed, fast to write","hl":true}]}
```

## How it works

A Triton kernel is a function decorated with `@triton.jit`. You launch a 1-D to 3-D grid of **program instances**; each gets `tl.program_id(axis)` and works on a whole block of elements at once.

- `tl.arange(0, BLOCK)` creates a vector of offsets; `BLOCK` must be a compile-time constant (`tl.constexpr`) and a power of two.
- `tl.load(ptr + offsets, mask=...)` loads a block; the mask handles edges, replacing CUDA's `if (i < n)`.
- Reductions (`tl.max`, `tl.sum`) and `tl.dot` (a block matmul that maps to tensor cores) work on whole blocks.
- `num_warps` (threads per program) and `num_stages` (depth of the software pipeline for loads in loops) are tuning knobs, usually chosen by `@triton.autotune` over a list of configs.

> [!KEY]
> In Triton, a program instance is the unit you think in, and its data lives in registers or shared memory, never in HBM between operations. Anything you compute inside one program is fused for free.

### Grouped ordering for matmul

A matmul kernel launches one program per output tile. If programs run in row-major order, the first wave touches one row of \( A \) panels but many \( B \) panels. Launching tiles in groups of `GROUP_M` rows makes concurrently running programs share both \( A \) and \( B \) panels, so more loads hit L2.

```diagram
{"type":"matrix","title":"Launch order of a 6x6 grid of C tiles","items":[
 {"label":"row-major","values":[[0,1,2,3,4,5],[6,7,8,9,10,11],[12,13,14,15,16,17],[18,19,20,21,22,23],[24,25,26,27,28,29],[30,31,32,33,34,35]],"hl":[[0,0],[0,1],[0,2],[0,3],[0,4],[0,5],[1,0],[1,1],[1,2]]},
 {"label":"grouped, GROUP_M = 3","values":[[0,3,6,9,12,15],[1,4,7,10,13,16],[2,5,8,11,14,17],[18,21,24,27,30,33],[19,22,25,28,31,34],[20,23,26,29,32,35]],"hl":[[0,0],[0,1],[0,2],[1,0],[1,1],[1,2],[2,0],[2,1],[2,2]]}],
 "caption":"First 9 programs: row-major needs 2 A panels + 6 B panels; grouped needs 3 + 3. Fewer distinct panels in flight = more L2 hits."}
```

## Worked example: fused softmax

Softmax of an \( M \times N \) matrix done as separate PyTorch ops (max, subtract, exp, sum, divide) reads the data 5 times and writes it 3 times. A fused kernel loads each row once into registers, computes everything there, and writes once: \( 8/2 = 4\times \) less traffic. Since softmax is memory-bound, the prediction is a 4× speedup.

Measured on an RTX 3050 Ti laptop GPU (176 GB/s theoretical), fp16, 8192 × 4096, Triton 3.4, PyTorch 2.14:

| Version | Time | Effective bandwidth (ideal bytes / time) |
|---|---|---|
| Five eager PyTorch ops | 3,494 µs | 38 GB/s |
| `torch.softmax` (one library kernel) | 1,627 µs | 83 GB/s |
| Triton fused kernel below | 875 µs | 153 GB/s (87% of peak) |

The eager/fused ratio is 3.99×: the byte-counting prediction was right. (That the library kernel was slower than 20 lines of Triton on this laptop is a single-machine result; on data-center GPUs PyTorch's softmax is close to bandwidth-bound too.)

## In code

> [!CODE] Fused row softmax (tested: max error vs PyTorch 2e-5)
> ```python
> import torch
> import triton
> import triton.language as tl
>
> @triton.jit
> def softmax_kernel(x_ptr, y_ptr, n_cols, stride_x, stride_y, BLOCK: tl.constexpr):
>     row = tl.program_id(0)                               # one program instance per row
>     cols = tl.arange(0, BLOCK)                           # BLOCK >= n_cols, a power of two
>     mask = cols < n_cols
>     x = tl.load(x_ptr + row * stride_x + cols, mask=mask, other=-float("inf"))  # 1 read
>     x = x.to(tl.float32)                                 # do the math in fp32
>     x = x - tl.max(x, axis=0)                            # subtract row max for stability
>     num = tl.exp(x)
>     y = num / tl.sum(num, axis=0)
>     tl.store(y_ptr + row * stride_y + cols, y.to(y_ptr.dtype.element_ty), mask=mask)  # 1 write
>
> def softmax(x):                                          # x: (M, N) on the GPU
>     n_rows, n_cols = x.shape
>     y = torch.empty_like(x)
>     softmax_kernel[(n_rows,)](x, y, n_cols, x.stride(0), y.stride(0),
>                               BLOCK=triton.next_power_of_2(n_cols))
>     return y
> ```
> Padding lanes load `-inf`, so they contribute \( e^{-\infty} = 0 \) to the sum. This version needs a whole row to fit in registers; for rows of 100k+ elements you loop over chunks with an online softmax (next-but-one lesson).

> [!CODE] Matmul with tensor cores and grouped ordering (tested: 13.9 TFLOP/s fp16 at 2048³ vs 12.0 for cuBLAS on the laptop)
> ```python
> @triton.jit
> def matmul_kernel(a_ptr, b_ptr, c_ptr, M, N, K, sam, sak, sbk, sbn, scm, scn,
>                   BM: tl.constexpr, BN: tl.constexpr, BK: tl.constexpr, GROUP_M: tl.constexpr):
>     pid = tl.program_id(0)
>     n_m, n_n = tl.cdiv(M, BM), tl.cdiv(N, BN)
>     group = pid // (GROUP_M * n_n)                       # which band of GROUP_M tile-rows
>     first_m = group * GROUP_M
>     gsize = min(n_m - first_m, GROUP_M)
>     pid_m = first_m + (pid % (GROUP_M * n_n)) % gsize    # walk down the band first...
>     pid_n = (pid % (GROUP_M * n_n)) // gsize             # ...then across
>     rm = pid_m * BM + tl.arange(0, BM)
>     rn = pid_n * BN + tl.arange(0, BN)
>     rk = tl.arange(0, BK)
>     a_ptrs = a_ptr + rm[:, None] * sam + rk[None, :] * sak    # (BM, BK) block of pointers
>     b_ptrs = b_ptr + rk[:, None] * sbk + rn[None, :] * sbn    # (BK, BN)
>     acc = tl.zeros((BM, BN), dtype=tl.float32)               # fp32 accumulator in registers
>     for k in range(0, tl.cdiv(K, BK)):
>         a = tl.load(a_ptrs, mask=(rm[:, None] < M) & (rk[None, :] < K - k * BK), other=0.0)
>         b = tl.load(b_ptrs, mask=(rk[:, None] < K - k * BK) & (rn[None, :] < N), other=0.0)
>         acc = tl.dot(a, b, acc)                               # tensor-core MMA
>         a_ptrs += BK * sak
>         b_ptrs += BK * sbk
>     tl.store(c_ptr + rm[:, None] * scm + rn[None, :] * scn, acc.to(tl.float16),
>              mask=(rm[:, None] < M) & (rn[None, :] < N))
> # launch: grid = (cdiv(M, 64) * cdiv(N, 64),); BM=BN=64, BK=32, GROUP_M=8
> ```
> Notice what is missing: no shared-memory declarations, no syncs, no `mma` fragments. `tl.dot` on fp16 blocks becomes tensor-core instructions, and the compiler pipelines the loads across loop iterations.

## Pitfalls

> [!PITFALL] Block sizes are compile-time constants
> Every distinct `BLOCK` (and every autotune config) is a separate compilation. Passing a new power of two per call can trigger recompilation; first-call latency of seconds is normal.

> [!PITFALL] Forgetting masks
> An unmasked `tl.load` at a ragged edge reads out of bounds. It may return garbage silently instead of crashing.

> [!PITFALL] Benchmarking without warm-up
> The first call includes JIT compilation and autotuning. Use `triton.testing.do_bench`, or warm up and time with CUDA events as in the earlier lesson.

> [!DEEP] What happens under `@triton.jit`, and where Triton stops
> - **Compilation pipeline.** Python AST → Triton IR (block-level SSA) → TritonGPU IR, where each block tensor gets a *layout* (which thread and register holds which element: blocked, MMA, shared) → LLVM IR → PTX → cubin. Layout conversions between, say, a coalesced load layout and a tensor-core operand layout become shared-memory round-trips; reading the TritonGPU IR (`MLIR_ENABLE_DUMP=1`) shows where they happen.
> - **Pipelining.** `num_stages` makes the compiler issue loads for iteration \( k+s \) while computing iteration \( k \), using `cp.async` on Ampere and TMA on Hopper.
> - **Where Triton is weaker.** Explicit warp specialisation, fine-grained control of register allocation, cluster-level features and the newest Blackwell tensor-memory instructions arrived later and with less control than in CUDA/CUTLASS. FlashAttention-3 was written in CUTLASS for this reason.
> - **The 2024–2026 kernel-language landscape.** CUTLASS 3/CuTe (C++) and the CuTe Python DSL (2025); ThunderKittens (Hazy Research, 2024), a tile-based C++ library; TileLang (2025); Gluon (2025), a lower-level Triton dialect exposing layouts; Pallas for JAX on TPUs and GPUs. They trade abstraction for control along the same axis.
> - **In the wild.** PyTorch's TorchInductor emits Triton for most fused pointwise and reduction kernels; Liger Kernel (LinkedIn, 2024) ships Triton kernels for RMSNorm, RoPE, SwiGLU and fused linear-cross-entropy, which avoids materialising the (tokens × vocab) logits tensor during training.

> [!REMEMBER]
> - Triton programs operate on blocks; masks replace bounds checks; `tl.dot` uses tensor cores.
> - Fusing a memory-bound chain into one program cuts traffic by the number of passes it removes (softmax: 4×, measured 4.0×).
> - Grouped tile ordering raises L2 reuse in matmul; `num_warps`/`num_stages` and autotuning do the rest.

### Check yourself
- What is a Triton "program instance"? :: One instance of the kernel launched over the grid, identified by `tl.program_id`, that processes a whole block of elements.
- Why does unfused softmax move about 4× the ideal bytes? :: Separate max, subtract, exp, sum and divide kernels read the matrix 5 times and write it 3 times versus 1 read and 1 write fused.
- What replaces CUDA's `if (i < n)` in Triton? :: A boolean mask passed to `tl.load` / `tl.store`, with an `other` value for masked lanes.
- Why launch matmul tiles in grouped order? :: Concurrent programs then share fewer distinct A and B panels, so more operand loads hit in L2.
- Why was FlashAttention-3 written in CUTLASS rather than Triton? :: It needs explicit warp specialisation and fine control of Hopper TMA/wgmma pipelines, which Triton exposed less directly.

### Flashcards
- Triton (Tillet et al., 2019) :: Python DSL and compiler for block-level GPU programs; handles threads, shared memory, coalescing and tensor cores.
- `tl.constexpr` :: Compile-time constant parameter (block sizes); each value compiles a separate kernel.
- `num_stages` :: Software-pipeline depth: how many loop iterations of loads are in flight ahead of compute.
- `tl.dot` :: Block matrix multiply that lowers to tensor-core MMA instructions.
- Fused softmax measured :: 875 µs fused vs 3,494 µs for five eager ops: 4.0×, matching the 8-vs-2 passes prediction.
- Triton masks :: Per-lane booleans on loads and stores that handle ragged edges; `other=` fills masked loads.
- Who emits Triton automatically? :: TorchInductor, the backend of `torch.compile`, for fused pointwise and reduction kernels.

# Kernel fusion, torch.compile and CUDA graphs
<!-- mins: 16 | tags: fusion, torch.compile, cuda graphs, overhead, compilers -->

> [!TLDR]
> **Fusion** merges a chain of memory-bound ops into one kernel so intermediates stay in registers: the cure for memory-bound code. **CUDA graphs** record a sequence of kernel launches once and replay it with a single launch: the cure for overhead-bound code. **`torch.compile`** (PyTorch 2, 2023) does both automatically: it captures your Python into a graph, fuses ops into generated Triton kernels and can wrap the result in CUDA graphs.

## The problem

Eager PyTorch runs one op at a time. For each op, Python dispatches, the framework picks a kernel, the CPU launches it, and the kernel reads its inputs from HBM and writes its outputs back.

That costs twice. Every intermediate tensor makes a round trip to HBM (memory-bound waste), and every op costs microseconds of CPU time (overhead-bound waste). Small models and small batches suffer most from the second; big activations from the first.

## The intuition

```diagram
{"type":"timeline","title":"Four tiny ops: eager vs CUDA graph vs fused","width":440,"lanes":["CPU","GPU"],"unit":"us","max":24,"tick":4,
 "spans":[{"lane":"CPU","start":0,"end":5,"label":"launch 1"},{"lane":"CPU","start":5,"end":10,"label":"launch 2"},{"lane":"CPU","start":10,"end":15,"label":"launch 3"},{"lane":"CPU","start":15,"end":20,"label":"launch 4"},
  {"lane":"GPU","start":5,"end":7,"label":"k1"},{"lane":"GPU","start":7,"end":10,"label":"idle","kind":"idle"},{"lane":"GPU","start":10,"end":12,"label":"k2"},{"lane":"GPU","start":12,"end":15,"label":"idle","kind":"idle"},{"lane":"GPU","start":15,"end":17,"label":"k3"},{"lane":"GPU","start":17,"end":20,"label":"idle","kind":"idle"},{"lane":"GPU","start":20,"end":22,"label":"k4"}],
 "steps":[
  {"note":"Eager: each kernel takes 2 us but each launch costs 5 us of CPU time. The GPU idles 60% of the time: overhead-bound."},
  {"spans":[{"lane":"CPU","start":0,"end":5,"label":"graph launch"},{"lane":"GPU","start":5,"end":7,"label":"k1"},{"lane":"GPU","start":7,"end":9,"label":"k2"},{"lane":"GPU","start":9,"end":11,"label":"k3"},{"lane":"GPU","start":11,"end":13,"label":"k4","hl":true}],"note":"CUDA graph: one launch replays all four kernels back to back. Same kernels, same HBM traffic, no CPU gaps."},
  {"spans":[{"lane":"CPU","start":0,"end":5,"label":"launch"},{"lane":"GPU","start":5,"end":7.5,"label":"fused k","hl":true}],"note":"Fused: one kernel reads inputs once and writes once. Removes both the launches and the intermediate HBM round trips."}]}
```

> [!ANALOGY]
> Eager mode is a chef who walks to the fridge after every step of a recipe. A CUDA graph is handing the chef the whole recipe at once (no waiting for the next instruction). Fusion is doing every step on the same chopping board without putting things back in the fridge in between.

## How it works

### Fusion

For a chain of \( k \) elementwise ops on a tensor of \( n \) elements with \( b \) bytes each:

$$
B_{\text{unfused}} \approx 2kbn, \qquad B_{\text{fused}} \approx 2bn
$$

Each unfused op reads and writes the whole tensor (\( 2bn \)); fused, only the first read and last write touch HBM. On H100 a (4096, 8192) bf16 tensor is 67 MB; a 6-op chain moves 805 MB (~240 µs) unfused versus 134 MB (~40 µs) fused.

What fuses easily: pointwise ops with each other; pointwise ops into a following reduction (softmax, norms); pointwise **epilogues** into a preceding matmul. What does not fuse without a new algorithm: two matmuls with a softmax between them. That one needed FlashAttention.

### torch.compile

```diagram
{"type":"flow","title":"What torch.compile does","gap":[172,88],"nodes":[
 {"id":"py","label":"Your Python","sub":"nn.Module","col":0,"row":0},
 {"id":"dyn","label":"TorchDynamo","sub":"bytecode -> FX graph","col":1,"row":0},
 {"id":"guard","label":"Guards","sub":"shapes, dtypes","kind":"note","col":2,"row":0},
 {"id":"aot","label":"AOTAutograd","sub":"forward + backward graph","col":1,"row":1},
 {"id":"ind","label":"TorchInductor","sub":"fusion, scheduling","col":1,"row":2,"hl":true},
 {"id":"tri","label":"Triton kernels","sub":"+ cuBLAS / attention calls","kind":"tensor","col":2,"row":2},
 {"id":"cg","label":"CUDA graphs","sub":"mode=reduce-overhead","kind":"external","col":0,"row":2}],
 "edges":[{"from":"py","to":"dyn"},{"from":"dyn","to":"guard","style":"dashed"},{"from":"dyn","to":"aot"},{"from":"aot","to":"ind"},{"from":"ind","to":"tri"},{"from":"ind","to":"cg","style":"dashed"}],
 "caption":"Dynamo captures, AOTAutograd builds the joint graph, Inductor fuses and generates code; guards decide when to recompile."}
```

1. **TorchDynamo** intercepts Python bytecode, records PyTorch ops into an FX graph, and installs **guards** (assumptions about shapes, dtypes, Python values). Code it cannot trace causes a **graph break**: the graph is split and Python runs in between.
2. **AOTAutograd** traces the backward pass ahead of time, giving one joint graph so the backward can be optimised too.
3. **TorchInductor** decomposes ops into primitives, decides which to fuse, and generates Triton kernels (C++/OpenMP on CPU). Matmuls usually go to cuBLAS; `max-autotune` also benchmarks Triton GEMM templates with fused epilogues.

Modes: `default` (fusion), `reduce-overhead` (adds CUDA graphs), `max-autotune` (adds kernel autotuning; slow compile). Reference: Ansel et al., *PyTorch 2: Faster Machine Learning Through Dynamic Python Bytecode Transformation and Graph Compilation* (ASPLOS 2024).

### CUDA graphs

A CUDA graph records kernels, their arguments and dependencies during a **capture**, then **replays** them with one launch. The price is rigidity: shapes, memory addresses and the sequence of kernels are frozen. Inputs must be copied into the captured ("static") buffers, and anything that syncs with the CPU is illegal during capture.

## Worked example: measured on a laptop GPU

RTX 3050 Ti laptop GPU, PyTorch 2.14, fp16:

- **Fusion.** `gelu(x + bias) * 0.5 + residual` on a (4096, 8192) tensor: eager 3,870 µs, compiled 1,275 µs. Eager runs 4 kernels making 9 tensor-sized passes; fused makes 3 (read `x`, read `residual`, write). Predicted 3×; measured 3.04×. The compiled kernel reaches 158 GB/s of 176 GB/s theoretical.
- **CUDA graphs.** A 20-layer, 256-wide MLP at batch 1 (40 tiny kernels): eager 2,268 µs per forward, graph replay 81 µs: 28× faster without changing a single kernel. Windows laptop drivers have unusually high launch overhead; on Linux servers eager launches cost a few µs each and the gain is smaller but still large for small batches.

## In code

> [!CODE] torch.compile and manual CUDA-graph capture (tested)
> ```python
> import torch
> import torch.nn.functional as F
>
> def bias_gelu_residual(x, bias, res):         # 4 ops in eager mode = 4 kernels, 9 passes over HBM
>     h = F.gelu(x + bias, approximate="tanh")
>     return h * 0.5 + res
>
> x = torch.randn(4096, 8192, device="cuda", dtype=torch.float16)   # (T, C)
> res = torch.randn_like(x)                                          # (T, C)
> bias = torch.randn(8192, device="cuda", dtype=torch.float16)       # (C,)
> fused = torch.compile(bias_gelu_residual)     # first call compiles (seconds); later calls are fast
> out = fused(x, bias, res)                     # one generated Triton kernel, 3 passes over HBM
>
> # CUDA graph for an overhead-bound model: warm up, capture once, replay many times
> layers = [torch.nn.Linear(256, 256).cuda().half() for _ in range(20)]
> def tiny_forward(t):
>     for lin in layers:
>         t = torch.relu(lin(t))
>     return t
>
> with torch.no_grad():
>     static_in = torch.randn(1, 256, device="cuda", dtype=torch.float16)
>     tiny_forward(static_in)                   # init cuBLAS on the default stream (needed on our test box)
>     s = torch.cuda.Stream()
>     s.wait_stream(torch.cuda.current_stream())
>     with torch.cuda.stream(s):                # warm-up on a side stream (allocations, cuBLAS init)
>         for _ in range(3):
>             tiny_forward(static_in)
>     torch.cuda.current_stream().wait_stream(s)
>     g = torch.cuda.CUDAGraph()
>     with torch.cuda.graph(g):                 # records kernels; nothing really runs yet
>         static_out = tiny_forward(static_in)
>     new_input = torch.randn(1, 256, device="cuda", dtype=torch.float16)
>     static_in.copy_(new_input)                # feed data by writing INTO the captured buffer
>     g.replay()                                # one launch; result appears in static_out
> ```
> `torch.compile(model, mode="reduce-overhead")` does the capture and buffer management for you.

> [!TRY] Predict, then measure
> Before running, predict the eager/compiled ratio for `x * 2 + 1` (2 ops) and for a 6-op chain, using the passes formula. Then time both with CUDA events. If the ratio comes out lower than predicted, check whether eager PyTorch already fused part of it (some ops, such as `addcmul`, are single kernels).

## Pitfalls

> [!PITFALL] Graph breaks hide in innocent code
> `print(tensor)`, `.item()`, `.tolist()`, data-dependent `if tensor.sum() > 0:`, and unsupported third-party calls split the graph. Each break costs fusion opportunities and launches. Find them with `TORCH_LOGS="graph_breaks"` or `torch._dynamo.explain(fn)(*args)`.

> [!PITFALL] Recompilation storms
> Guards specialise on shapes. A new sequence length can trigger a recompile; after a few, Dynamo marks the dimension dynamic. Variable-length inputs should be padded to a few buckets or marked dynamic up front (`torch._dynamo.mark_dynamic`).

> [!PITFALL] Stale CUDA-graph outputs
> Replays write into the same output buffers. If you keep a reference to the last output and replay again, your "old" result silently changes. Clone what you need to keep.

> [!DEEP] What compilers do that hand-fusion forgets
> - **Rematerialisation.** AOTAutograd's partitioner solves a min-cut problem over the joint graph: it prefers to *recompute* cheap pointwise ops in the backward pass rather than save their outputs, because saving costs a write now and a read later, while recomputing costs only FLOPs that are nearly free in memory-bound code (Horace He's partitioner design, 2022). The result can use less memory *and* run faster.
> - **Fusion boundaries.** Inductor fuses pointwise into pointwise, pointwise into reductions, and (with templates) epilogues into matmuls. It will not restructure algorithms: attention is pattern-matched to a FlashAttention kernel rather than derived.
> - **CUDA graphs in serving.** Decode steps are tiny and identical in shape, so inference engines (vLLM, SGLang, TensorRT-LLM) capture one graph per batch-size bucket and pad the live batch up to the nearest bucket. Attention with variable KV lengths is handled by writing metadata into static buffers, or by "piecewise" graphs that leave attention outside the captured region.
> - **Megakernels.** The logical end of fusion: one persistent kernel runs an entire forward pass, with SMs pulling instructions from an on-GPU queue and no launches at all between layers. Hazy Research's *Look Ma, No Bubbles!* (2025) reported large latency gains for batch-1 Llama-1B decoding this way. It trades enormous engineering effort for the last microseconds.
> - **Deployment.** `torch.export` plus AOTInductor compiles a model ahead of time into a shared library, removing Python and compile latency from the serving path.

> [!REMEMBER]
> - Fusion fixes memory-bound chains: traffic falls from about 2kbn to 2bn bytes for k elementwise ops.
> - CUDA graphs fix overhead-bound launch sequences, at the cost of static shapes and buffers.
> - torch.compile = Dynamo (capture + guards) → AOTAutograd (joint graph) → Inductor (fusion, Triton); watch for graph breaks and recompiles.

### Check yourself
- Which problem does fusion solve and which does a CUDA graph solve? :: Fusion removes intermediate HBM traffic (memory-bound); a CUDA graph removes per-launch CPU overhead (overhead-bound).
- Predict the speedup of fusing `gelu(x + b) * 0.5 + r` and explain. :: About 3×: unfused makes ~9 tensor passes (4 kernels), fused makes 3 (read x, read r, write).
- Name three things that cause a Dynamo graph break. :: Printing a tensor, `.item()`/`.tolist()`, data-dependent Python control flow (also unsupported external calls).
- Why must inputs be copied into static buffers for CUDA-graph replay? :: The captured kernels have fixed pointer arguments; replay reads whatever is at those addresses.
- Why might a compiler recompute an activation instead of saving it? :: For cheap pointwise ops, recomputation costs nearly-free FLOPs while saving costs an HBM write plus a later read and memory.

### Flashcards
- Fusion traffic rule :: k unfused elementwise ops move ~2kbn bytes; fused moves ~2bn.
- CUDA graph :: A captured sequence of kernel launches replayed with one launch; shapes and addresses are frozen.
- torch.compile stack :: TorchDynamo (bytecode capture, guards) → AOTAutograd (joint fwd/bwd graph) → TorchInductor (fusion, Triton codegen).
- `mode="reduce-overhead"` :: torch.compile mode that wraps compiled graphs in CUDA graphs.
- Graph break :: A point where Dynamo cannot trace, so the graph splits and Python runs between pieces.
- Measured fusion (laptop) :: bias+GELU+scale+residual: 3,870 µs eager vs 1,275 µs compiled (3.0×, predicted 3×).
- Measured CUDA graph (laptop) :: 40 tiny kernels: 2,268 µs eager vs 81 µs replay.
- Min-cut rematerialisation :: AOTAutograd recomputes cheap ops in backward rather than storing them, saving memory and bandwidth.

# Numerics: fp32, tf32, bf16, fp16, fp8 and fp4
<!-- mins: 18 | tags: numerics, mixed precision, bf16, fp8, fp4, quantization -->

> [!TLDR]
> Fewer bits per number means more FLOP/s per tensor core and fewer bytes per weight: each halving roughly doubles both. The cost is **range** (exponent bits: overflow and underflow) and **precision** (mantissa bits: rounding error). Modern training runs matmuls in bf16 or fp8 with fp32 accumulation and fp32 master weights; inference increasingly uses fp8 and block-scaled 4-bit formats (MXFP4, NVFP4).

## The problem

An H100 does ~67 TFLOP/s in fp32 on CUDA cores, ~495 in tf32, ~989 in bf16 and ~1,979 in fp8 on tensor cores (dense, datasheet). A B200 adds ~9 PFLOP/s dense fp4. Precision is the biggest single lever on speed.

But a training run is billions of additions of small updates to large weights. Lose too many bits and updates vanish; lose range and gradients underflow to zero or activations overflow to infinity. You need to know exactly which numbers can tolerate which format.

## The intuition

A floating-point number is \( \pm\, \text{mantissa} \times 2^{\text{exponent}} \). Exponent bits set **how big and how small** you can go; mantissa bits set **how finely** you can step between neighbours.

```diagram
{"type":"stack","title":"Formats: sign | exponent | mantissa bits","layers":[
 {"label":"fp32","sub":"1|8|23  max 3e38  eps 1e-7"},
 {"label":"tf32","sub":"1|8|10  tensor-core input only"},
 {"label":"bf16","sub":"1|8|7  max 3e38  eps 8e-3","hl":true},
 {"label":"fp16","sub":"1|5|10  max 65,504  eps 1e-3"},
 {"label":"fp8 E4M3","sub":"1|4|3  max 448"},
 {"label":"fp8 E5M2","sub":"1|5|2  max 57,344"},
 {"label":"fp4 E2M1","sub":"1|2|1  max 6"}],
 "side":[{"label":"training masters","from":0,"to":0},{"label":"16-bit compute","from":2,"to":3},{"label":"block-scaled","from":4,"to":6}],
 "caption":"bf16 keeps fp32's exponent (range) and gives up mantissa; fp16 does the opposite. eps = gap between 1 and the next number."}
```

> [!ANALOGY]
> Exponent bits are the zoom level of a map; mantissa bits are the number of grid lines on the screen. bf16 can zoom out to the whole planet but shows a coarse grid; fp16 shows a fine grid but cannot zoom out past a continent.

## How it works

### Rounding error and swamping

A format with \( m \) mantissa bits has relative spacing \( \varepsilon = 2^{-m} \) near 1 (often called machine epsilon). Adding \( \delta \) to \( w \) does nothing when \( |\delta| < \varepsilon |w| / 2 \): the update is **swamped**.

$$
\text{fl}(w + \delta) = w \quad \text{whenever} \quad |\delta| < \tfrac{1}{2}\,\varepsilon\,|w|
$$

Here \( \text{fl}(\cdot) \) is "round to the nearest representable number". In bf16 (\( \varepsilon = 2^{-7} \approx 0.0078 \)) an update of 0.001 to a weight of 1.0 is lost every time. That is why optimisers keep an **fp32 master copy** of weights and apply updates there.

### Mixed-precision training recipe

1. Keep fp32 master weights and fp32 optimizer state (Adam's \( m, v \)).
2. Cast weights to bf16 for the forward and backward matmuls; tensor cores accumulate in fp32 internally.
3. Keep numerically sensitive ops in fp32: softmax, norms, loss, reductions.
4. With fp16 (not bf16) you also need **loss scaling**: multiply the loss by \( S \) (e.g. 65,536) so small gradients do not underflow below fp16's smallest subnormal (\( \approx 6 \times 10^{-8} \)), then divide by \( S \) before the update; lower \( S \) whenever an inf/NaN appears (Micikevicius et al., *Mixed Precision Training*, ICLR 2018).

bf16 has fp32's range, so it rarely needs loss scaling: that is the main reason it won for training.

### Block scaling for 8 and 4 bits

fp8 and fp4 have so little range that every tensor (or block) carries a **scale**: store \( q = \text{round}(x / s) \) and reconstruct \( x \approx s\,q \). The finer the blocks, the better outliers are contained.

- **Per-tensor fp8** (Transformer Engine, 2022): E4M3 for forward tensors, E5M2 for gradients, scales from a history of recent max values ("delayed scaling").
- **Fine-grained fp8** (DeepSeek-V3, 2024): E4M3 everywhere, one scale per 1×128 activation tile and per 128×128 weight block, partial sums promoted to fp32 every 128 elements because the H800's fp8 tensor-core accumulation keeps only ~14 bits.
- **MXFP8 / MXFP4** (OCP Microscaling spec, 2023): blocks of 32 values sharing a power-of-two (E8M0) scale. Blackwell tensor cores apply the scales natively.
- **NVFP4** (NVIDIA, 2025): E2M1 values in blocks of 16 with an E4M3 (non-power-of-two) scale plus one fp32 scale per tensor: about 4.5 bits per value.

```diagram
{"type":"array","title":"Quantising one block to fp4 (E2M1) with a shared scale","rows":[
 {"label":"x","cells":[0.1,-0.7,2.3,0.04,1.2,-3.1,0.6,0.25],"hl":[5]}],
 "note":"A block of 8 values. Its absolute max is 3.1, and E2M1's max is 6, so the scale is s = 3.1 / 6 = 0.517.",
 "steps":[
  {"note":"A block of 8 values. Its absolute max is 3.1, and E2M1's max is 6, so the scale is s = 3.1 / 6 = 0.517."},
  {"rows":[{"label":"x / s","cells":[0.19,-1.35,4.45,0.08,2.32,-6.0,1.16,0.48],"hl":[5]}],"note":"Divide by the scale. The largest value maps exactly to -6, the edge of the fp4 range."},
  {"rows":[{"label":"q (fp4)","cells":[0,-1.5,4,0,2,-6,1,0.5],"bad":[0,3]}],"note":"Round to the nearest E2M1 value: only 0, 0.5, 1, 1.5, 2, 3, 4, 6 exist. Small values 0.1 and 0.04 collapse to 0."},
  {"rows":[{"label":"s * q","cells":[0,-0.78,2.07,0,1.03,-3.1,0.52,0.26],"ok":[5]}],"note":"Dequantised. Relative error of the block is 7.9%; one outlier sets the scale for everyone, which is why smaller blocks help."}]}
```

## Worked example

From the NumPy experiment below (all tested):

- `bf16(1/3) = 0.333984375`: bf16 holds only about 3 significant decimal digits.
- Starting at 1.0 and adding 0.001 one thousand times with round-to-nearest in bf16 gives **1.0**: every update is swamped. **Stochastic rounding** (round up with probability proportional to the distance) gives **2.06**, close to the true 2.0, because rounding errors average out.
- A gradient of \( 10^{-8} \) becomes 0 in fp16; scaled by 1,024 first, it survives (\( 1.0012 \times 10^{-8} \) after unscaling).
- `fp16(70000) = inf`: fp16 overflows at 65,504, which is why fp16 activations can blow up where bf16 would not.

Memory of a 70B-parameter model's weights: fp32 280 GB, bf16 140 GB, fp8 70 GB, NVFP4 about \( 70 \times 10^9 \times 4.5 / 8 \approx 39 \) GB.

## In code

> [!TRY] Rounding, swamping and underflow in NumPy (tested)
> ```python
> import numpy as np
>
> def to_bf16(x, stochastic=False, rng=None):
>     """Round float32 -> bfloat16 (kept in a float32 container) by editing the bits."""
>     b = np.asarray(x, dtype=np.float32).view(np.uint32).astype(np.uint64)
>     if stochastic:
>         b = b + rng.integers(0, 1 << 16, size=b.shape, dtype=np.uint64)  # random carry into bit 16
>     else:
>         b = b + 0x7FFF + ((b >> 16) & 1)                  # round to nearest, ties to even
>     return (b & 0xFFFF0000).astype(np.uint32).view(np.float32)  # keep sign, 8 exp, 7 mantissa bits
>
> rng = np.random.default_rng(0)
> print("bf16(1/3) =", to_bf16(np.float32(1 / 3)))          # 0.33398438
> w_rn = w_sr = np.float32(1.0)
> for _ in range(1000):                                      # 1000 updates of +0.001 each
>     w_rn = to_bf16(w_rn + np.float32(0.001))               # spacing at 1.0 is 2^-7 = 0.0078
>     w_sr = to_bf16(w_sr + np.float32(0.001), stochastic=True, rng=rng)
> print("round-to-nearest:", float(w_rn), " stochastic:", float(w_sr), " exact: 2.0")
> print("fp16(1e-8) =", np.float16(1e-8), "| scaled by 1024 then unscaled:", float(np.float16(1e-8 * 1024)) / 1024)
> ```

> [!CODE] Mixed precision in PyTorch (tested on PyTorch 2.14)
> ```python
> import torch
> model = torch.nn.Sequential(torch.nn.Linear(512, 2048), torch.nn.GELU(), torch.nn.Linear(2048, 512)).cuda()
> opt = torch.optim.AdamW(model.parameters(), lr=1e-3)   # parameters and Adam state stay fp32
> x = torch.randn(64, 512, device="cuda")                 # (B, C)
>
> with torch.autocast(device_type="cuda", dtype=torch.bfloat16):
>     y = model(x)                                        # matmuls run in bf16, output (B, C) bf16
>     loss = y.float().pow(2).mean()                      # reduce in fp32
> loss.backward()                                         # grads land in the fp32 .grad tensors
> opt.step(); opt.zero_grad(set_to_none=True)
>
> # fp16 needs dynamic loss scaling:
> scaler = torch.amp.GradScaler("cuda")
> with torch.autocast(device_type="cuda", dtype=torch.float16):
>     loss = model(x).float().pow(2).mean()
> scaler.scale(loss).backward()                           # gradients of (S * loss)
> scaler.step(opt)                                        # unscales; skips the step on inf/NaN
> scaler.update()                                         # grows or shrinks S
> ```
> `torch.backends.cuda.matmul.allow_tf32` defaults to `False` (fp32 matmuls are true fp32); `torch.set_float32_matmul_precision("high")` opts into tf32 for a large free speedup on fp32 code.

## Pitfalls

> [!PITFALL] Keeping master weights in bf16
> Pure-bf16 training without fp32 masters (or stochastic rounding, or Kahan-compensated updates) silently stalls as the learning rate decays: updates fall below half a bf16 step and are swamped.

> [!PITFALL] Assuming fp8 means "1 byte everywhere"
> fp8 training typically keeps master weights, optimizer state, norms, softmax, the embedding and the output head in higher precision. The speedup comes from the big matmuls only.

> [!PITFALL] Comparing results bit-for-bit across kernels
> Floating-point addition is not associative. A different tile size, split-K or batch size changes the summation order and therefore the last bits, even with the same weights.

> [!DEEP] What practitioners know about low precision
> - **Accumulation precision is the hidden variable.** Tensor cores multiply low-precision inputs but accumulate at higher precision; how high, and for how many terms, decides accuracy. DeepSeek-V3's periodic promotion to fp32 (every 128 elements of \( K \)) exists because long fp8 dot products lost accuracy otherwise.
> - **Scales are data too.** E8M0 (power-of-two) scales are exact to apply but coarse: a block max of 3.1 must map to a scale of 0.5 or 1, wasting part of the fp4 grid. NVFP4's E4M3 scales fit the block max closely; that, plus 16-value blocks, is why NVIDIA reports it more accurate than MXFP4.
> - **Outliers drive everything.** LLM activations have a few channels with values 10–100× the rest. Per-tensor scaling lets them crush the resolution of every other value. Remedies: finer blocks, rotating the space with Hadamard transforms before quantising (used in FlashAttention-3's fp8 path and QuaRot-style quantisation), or moving the outliers into the weights (SmoothQuant, a later lesson).
> - **fp4 training is now real but delicate.** NVIDIA's *Pretraining Large Language Models with NVFP4* (2025) trained a 12B model on 10T tokens with NVFP4 matmuls, using random Hadamard transforms on some tensors, 2D block scaling for weights, stochastic rounding on gradients, and some layers kept in higher precision.
> - **Determinism.** Even at temperature 0, LLM inference can return different outputs for the same prompt because the server's batch size changes kernel reduction orders. Thinking Machines' *Defeating Nondeterminism in LLM Inference* (Horace He et al., 2025) showed that making kernels **batch-invariant** (fixed reduction strategy regardless of batch) removes it, at some speed cost.
> - **Where precision hides in a transformer.** Logit soft-capping, attention logits for long contexts, RMSNorm's variance and the final softmax over a 100k+ vocabulary are the usual fp32 islands.

> [!REMEMBER]
> - Exponent bits = range (overflow/underflow); mantissa bits = precision (rounding, swamping).
> - Train with bf16 matmuls, fp32 accumulation, fp32 master weights and optimizer; fp16 additionally needs loss scaling.
> - 8- and 4-bit formats only work with scales; smaller blocks (MX: 32, NVFP4: 16) contain outliers better.

### Check yourself
- Why does bf16 rarely need loss scaling while fp16 does? :: bf16 has 8 exponent bits like fp32, so small gradients do not underflow; fp16 has 5 and underflows below ~6e-8.
- Why are fp32 master weights needed? :: Updates smaller than half a bf16 step (relative ~0.4%) are swamped when added to a bf16 weight; fp32 keeps them.
- What does stochastic rounding fix? :: It makes rounding unbiased in expectation, so many tiny updates accumulate correctly instead of vanishing.
- How does NVFP4 differ from MXFP4? :: Blocks of 16 (vs 32) with an E4M3 fractional scale (vs a power-of-two E8M0 scale), plus a per-tensor fp32 scale.
- Why did DeepSeek-V3 promote fp8 partial sums to fp32 every 128 elements? :: The H800's fp8 tensor-core accumulation keeps only about 14 bits, so long dot products lost accuracy.

### Flashcards
- bf16 layout :: 1 sign, 8 exponent, 7 mantissa bits; fp32 range, eps 2^-7 ≈ 0.0078.
- fp16 layout and limits :: 1/5/10 bits; max 65,504; smallest subnormal ≈ 6e-8.
- fp8 E4M3 vs E5M2 :: E4M3: max 448, more precision (forward); E5M2: max 57,344, more range (gradients).
- fp4 E2M1 values :: ±{0, 0.5, 1, 1.5, 2, 3, 4, 6}.
- H100 SXM dense tensor throughput :: tf32 ~495, bf16/fp16 ~989, fp8 ~1,979 TFLOP/s.
- Loss scaling :: Multiply loss by S before backward so fp16 gradients do not underflow; unscale before the update; adjust S on overflow.
- Swamping :: \( w + \delta \) rounds back to \( w \) when \( |\delta| \) is below half the format's spacing at \( w \).
- Batch invariance :: Kernels whose reduction order does not depend on batch size, making LLM inference deterministic.

# FlashAttention 1, 2, 3 (and 4): attention without the N×N matrix
<!-- mins: 22 | tags: flashattention, attention, online softmax, tiling, kernels -->

> [!TLDR]
> Standard attention writes an \( N \times N \) score matrix to HBM, reads it back for softmax, writes the probabilities, and reads them again: quadratic memory traffic for an operation whose inputs are linear in \( N \). FlashAttention (Dao et al., 2022) tiles Q, K and V through on-chip SRAM and uses an **online softmax** so the \( N \times N \) matrix never exists in HBM. Same math, exact result, \( O(N) \) memory, and attention turns from memory-bound to compute-bound. Versions 2, 3 and 4 are the same algorithm re-fitted to Ampere, Hopper and Blackwell.

## The problem

Attention for one head is \( O = \operatorname{softmax}(QK^\top/\sqrt{d})\,V \) with \( Q, K, V \in \mathbb{R}^{N \times d} \). A naive implementation runs three kernels: a matmul that writes \( S = QK^\top \) (size \( N^2 \)), a softmax that reads \( S \) and writes \( P \) (size \( N^2 \)), and a matmul that reads \( P \).

For \( N = 8192 \) and \( d = 128 \) in fp16, \( S \) alone is 128 MiB per head. The inputs and output together are only 8 MiB. The softmax in the middle does a handful of FLOPs per byte, so the whole thing is memory-bound, and the \( N^2 \) buffers cap the context length you can fit.

## The intuition

Softmax looks like it needs the whole row at once: you divide by the sum of all exponentials, and for stability you subtract the row max first. The trick is that both the max and the sum can be maintained **incrementally**, and anything you computed under an old max can be corrected later by multiplying by \( e^{m_{\text{old}} - m_{\text{new}}} \).

> [!ANALOGY]
> You are averaging exam scores that arrive in envelopes, but each envelope's scores are written "relative to the best score seen so far". When a better score turns up, you do not re-read the old envelopes: you rescale your running total once by the difference. FlashAttention does exactly this with exponentials.

So a thread block can hold one block of queries in SRAM, stream blocks of K and V past it, and keep three small running quantities per query row: the max \( m \), the denominator \( l \), and an unnormalised output \( \tilde{O} \).

```diagram
{"type":"matrix","title":"Causal attention, 4×4 tiles: one thread block owns query tile Q2","rows":["Q0","Q1","Q2","Q3"],"cols":["K0","K1","K2","K3"],
 "values":[["·",null,null,null],["·","·",null,null],["·","·","·",null],["·","·","·","·"]],"hl":[[2,0]],
 "steps":[
  {"values":[["·",null,null,null],["·","·",null,null],["SRAM","·","·",null],["·","·","·","·"]],"hl":[[2,0]],"note":"Load Q2 once into SRAM. Load K0, V0; compute the 128×128 score tile, update m, l and Õ for every row of Q2."},
  {"values":[["·",null,null,null],["·","·",null,null],["done","SRAM","·",null],["·","·","·","·"]],"hl":[[2,1]],"note":"K1, V1 replace K0, V0 in SRAM. If a row's max grows, its old l and Õ are rescaled by exp(m_old - m_new)."},
  {"values":[["·",null,null,null],["·","·",null,null],["done","done","SRAM",null],["·","·","·","·"]],"hl":[[2,2]],"note":"Diagonal tile: apply the causal mask inside the tile. Tiles above the diagonal (blank) are skipped entirely: causal attention does about half the work."},
  {"values":[["·",null,null,null],["·","·",null,null],["done","done","done",null],["·","·","·","·"]],"hl":[],"note":"Divide Õ by l once and write O2 (N/4 × d) to HBM, plus the logsumexp m + log l for the backward pass. No N×N tensor was ever written."}]
}
```

## How it works

### Online softmax, derived

> [!MATH] Merging two partial softmaxes
> Split one row of scores into blocks. After processing blocks \( 1..j-1 \) we hold \( m \) (max so far), \( l = \sum_k e^{s_k - m} \) and \( \tilde{o} = \sum_k e^{s_k - m} v_k \), where the sums run over all keys seen so far. A new block brings scores \( s^{(j)} \) and values \( V_j \):
>
> $$
> m' = \max\!\big(m,\ \max_k s^{(j)}_k\big), \qquad
> l' = e^{m - m'}\, l + \sum_k e^{s^{(j)}_k - m'}, \qquad
> \tilde{o}' = e^{m - m'}\, \tilde{o} + \sum_k e^{s^{(j)}_k - m'}\, v^{(j)}_k
> $$
>
> Multiplying the old sums by \( e^{m - m'} \) turns every old term \( e^{s_k - m} \) into \( e^{s_k - m'} \), so the invariant "sums are relative to the current max" holds after every block. At the end, \( o = \tilde{o} / l \) is exactly \( \sum_k \operatorname{softmax}(s)_k\, v_k \). Nothing is approximated.

Here \( s_k \) is the scaled score \( q \cdot k_k / \sqrt{d} \) of one query against key \( k \), \( v_k \) the matching value row, \( m \) the running max (subtracting it keeps every exponent \( \le 0 \), so nothing overflows), \( l \) the running softmax denominator and \( \tilde{o} \) the running output before normalisation. This is the "online normaliser" idea of Milakov and Gimelshein (2018), carried one step further to the output.

```diagram
{"type":"array","title":"Online softmax for one query row, two blocks of two keys","rows":[{"label":"scores s","cells":[2,1,5,3]},{"label":"values v","cells":[10,20,30,40]}],
 "window":{"row":0,"from":0,"to":1,"label":"block 1"},
 "note":"Block 1: m = 2, l = e^0 + e^-1 = 1.368, Õ = 10 + 20·0.368 = 17.36.",
 "steps":[
  {"window":{"row":0,"from":0,"to":1,"label":"block 1"},"note":"Block 1: m = 2, l = e^0 + e^-1 = 1.368, Õ = 10 + 20·0.368 = 17.36."},
  {"window":{"row":0,"from":2,"to":3,"label":"block 2"},"note":"Block 2 has max 5, so m' = 5 and the old sums are rescaled by e^(2-5) = 0.0498: l = 0.068 + 1 + e^-2 = 1.203."},
  {"window":{"row":0,"from":2,"to":3,"label":"block 2"},"note":"Õ = 17.36·0.0498 + 30·1 + 40·0.135 = 36.28."},
  {"rows":[{"label":"scores s","cells":[2,1,5,3],"ok":[2]},{"label":"values v","cells":[10,20,30,40]}],"window":null,"note":"Output = 36.28 / 1.203 = 30.145, identical to the full softmax-weighted average. Block 1 was never revisited."}]}
```

### The algorithm (FlashAttention-2 loop order)

For each query tile \( Q_i \) (one thread block, in parallel across tiles, heads and batch):

1. Load \( Q_i \) (\( B_r \times d \)) into SRAM; set \( m = -\infty \), \( l = 0 \), \( \tilde{O} = 0 \).
2. For each key/value tile \( j \): load \( K_j, V_j \) (\( B_c \times d \)); compute \( S = Q_i K_j^\top / \sqrt{d} \) on tensor cores; update \( m, l, \tilde{O} \) with the formulas above using \( \tilde{O} \mathrel{+}= P V_j \) as a second matmul.
3. Write \( O_i = \tilde{O} / l \) and the **logsumexp** \( L_i = m + \log l \) to HBM.

The backward pass needs \( P \), which was never stored. It **recomputes** each tile as \( P = \exp(S - L) \) from \( Q, K \) and the saved \( L \). That is extra FLOPs, but FLOPs are cheap and HBM bytes are not, so it is still faster than reading a stored \( P \).

### Why it is faster: IO complexity

Count HBM traffic with SRAM size \( M \) (bytes of on-chip memory per SM):

$$
\text{standard: } \Theta(Nd + N^2) \qquad \text{FlashAttention: } \Theta\!\left(\frac{N^2 d^2}{M}\right)
$$

For typical \( d \) of 64–128 and \( M \) of ~100–228 KB, \( d^2/M \) is much less than 1, so FlashAttention moves many times fewer bytes (Dao et al., *FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness*, NeurIPS 2022; the paper also proves no exact algorithm can do asymptotically better for all \( M \)). Memory use drops from \( O(N^2) \) to \( O(N) \).

### Version history: same math, new hardware

| Version | Year | Hardware focus | What changed |
|---|---|---|---|
| FA1 | 2022 | A100 | Tiling + online softmax + recompute in backward. Outer loop over K/V tiles. |
| FA2 | 2023 | A100 | Outer loop over **Q** tiles (no cross-block writes), parallel over sequence, fewer non-matmul FLOPs (normalise once at the end), better warp split. About 2× FA1. |
| FA3 | 2024 | H100 | Asynchronous TMA loads + `wgmma`, **warp specialisation** (producer warps load, consumer warpgroups compute), **ping-pong** so one warpgroup's softmax hides under another's matmul, fp8 path. Up to ~740 TFLOP/s fp16 (~75% of peak). |
| FA4 | 2026 | B200 | Exponential becomes the bottleneck: part of `exp2` emulated with a cubic polynomial on FMA units, **conditional rescaling** (skip the rescale unless the max grows enough), tensor-memory pipelines. Up to ~1,613 TFLOP/s bf16 (~71%). |

```diagram
{"type":"timeline","title":"FA3 ping-pong: two warpgroups share the tensor cores","width":420,"lanes":["Warpgroup 1","Warpgroup 2"],"unit":"","max":8,"tick":1,"spans":[
 {"lane":"Warpgroup 1","start":0,"end":2,"label":"GEMMs","kind":"work"},
 {"lane":"Warpgroup 1","start":2,"end":3,"label":"softmax","kind":"comm"},
 {"lane":"Warpgroup 1","start":3,"end":4,"label":"wait","kind":"idle"},
 {"lane":"Warpgroup 1","start":4,"end":6,"label":"GEMMs","kind":"work","hl":true},
 {"lane":"Warpgroup 1","start":6,"end":7,"label":"softmax","kind":"comm"},
 {"lane":"Warpgroup 2","start":0,"end":1,"label":"softmax","kind":"comm"},
 {"lane":"Warpgroup 2","start":1,"end":2,"label":"wait","kind":"idle"},
 {"lane":"Warpgroup 2","start":2,"end":4,"label":"GEMMs","kind":"work"},
 {"lane":"Warpgroup 2","start":4,"end":5,"label":"softmax","kind":"comm"},
 {"lane":"Warpgroup 2","start":6,"end":8,"label":"GEMMs","kind":"work"}],
 "caption":"Matmul spans never overlap each other and never leave a gap: the tensor cores stay busy while the other warpgroup does its exponentials."}
```

## Worked example

**Bytes, one head, \( N = 8192 \), \( d = 128 \), fp16, H100 (989 TFLOP/s, 3.35 TB/s):**

- FLOPs: two matmuls of \( 2N^2 d \) each, \( 4N^2d = 34.4 \) GFLOP: 35 µs at peak.
- Naive traffic: write \( S \), read \( S \), write \( P \), read \( P \): \( 4 \times 128 \) MiB = 512 MiB: about 160 µs. Memory-bound by ~4.6×, before counting masking and dropout kernels.
- FlashAttention traffic from HBM: \( Q, K, V, O \) once (8 MiB) plus K/V re-reads per query tile, much of which the 50 MB L2 absorbs. The kernel becomes compute-bound, and the real limit is how well softmax is hidden under the matmuls.

**Measured on an RTX 3050 Ti laptop GPU** (PyTorch 2.5.1, fp16, causal, \( B=1, H=8, N=4096, d=64 \)), code below:

| Implementation | Time | Peak memory |
|---|---|---|
| Naive (3 kernels, explicit mask) | 21.8 ms | 812 MiB |
| PyTorch `MATH` backend | 49.2 ms | 1,788 MiB |
| `EFFICIENT_ATTENTION` backend (tiled, online softmax) | **1.50 ms** | **32 MiB** |

The Windows wheel ships without the FlashAttention backend, but the memory-efficient backend (from xFormers, after Rabe and Staats, *Self-attention Does Not Need O(n²) Memory*, 2021) uses the same tiling and online-softmax idea: 14.5× faster and 25× less memory.

## In code

> [!TRY] FlashAttention in 25 lines of NumPy (tested: max error 7e-16)
> ```python
> import numpy as np
>
> def attention_naive(Q, K, V):
>     S = Q @ K.T / np.sqrt(Q.shape[1])            # (N, N): the matrix FlashAttention never stores
>     P = np.exp(S - S.max(axis=1, keepdims=True))
>     return (P / P.sum(axis=1, keepdims=True)) @ V
>
> def attention_flash(Q, K, V, Br=16, Bc=16):
>     N, d = Q.shape
>     O = np.zeros_like(Q)
>     for i in range(0, N, Br):                    # one query tile = one thread block on a GPU
>         q = Q[i:i+Br] / np.sqrt(d)               # (Br, d) stays in SRAM
>         m = np.full(len(q), -np.inf)             # running row max
>         l = np.zeros(len(q))                     # running denominator
>         acc = np.zeros((len(q), d))              # running unnormalised output
>         for j in range(0, N, Bc):                # stream K/V tiles
>             s = q @ K[j:j+Bc].T                  # (Br, Bc) scores for this tile only
>             m_new = np.maximum(m, s.max(axis=1))
>             p = np.exp(s - m_new[:, None])
>             scale = np.exp(m - m_new)            # fix up everything accumulated under the old max
>             l = l * scale + p.sum(axis=1)
>             acc = acc * scale[:, None] + p @ V[j:j+Bc]
>             m = m_new
>         O[i:i+Br] = acc / l[:, None]             # normalise once (the FA2 trick)
>     return O
>
> rng = np.random.default_rng(0)
> Q, K, V = (rng.standard_normal((128, 32)) for _ in range(3))
> print("max |diff| =", np.abs(attention_naive(Q, K, V) - attention_flash(Q, K, V)).max())
> ```
> Then add a causal mask: skip tiles with `j > i + Br - 1` and mask inside the diagonal tile.

> [!CODE] Choosing the kernel in PyTorch (tested on a 3050 Ti)
> ```python
> import torch, torch.nn.functional as F
> from torch.nn.attention import sdpa_kernel, SDPBackend
> q, k, v = (torch.randn(1, 8, 4096, 64, device="cuda", dtype=torch.float16) for _ in range(3))  # (B, H, N, d)
>
> with sdpa_kernel(SDPBackend.EFFICIENT_ATTENTION):      # or FLASH_ATTENTION / CUDNN_ATTENTION on Linux
>     out = F.scaled_dot_product_attention(q, k, v, is_causal=True)   # (B, H, N, d), no (N, N) tensor
>
> s = (q @ k.transpose(-2, -1)) / 64 ** 0.5             # (B, H, N, N): 256 MiB in fp16 at N = 4096
> mask = torch.triu(torch.ones(4096, 4096, dtype=torch.bool, device="cuda"), 1)
> ref = torch.softmax(s.masked_fill(mask, float("-inf")), dim=-1) @ v
> print((out - ref).abs().max())                         # ~2e-3: fp16 rounding, not an approximation
> ```
> `is_causal=True` lets the kernel skip whole tiles; passing an explicit boolean mask instead often forces a slower backend.

## Pitfalls

> [!PITFALL] "FlashAttention is an approximation"
> It is exact up to floating-point reordering. Sparse and linear attention are approximations; FlashAttention computes the same softmax with a different summation order.

> [!PITFALL] Expecting a speedup at decode time from the same kernel
> During decode there is one query per sequence, so a query tile is mostly empty and parallelism over Q tiles vanishes. Decode needs **split-KV** kernels (Flash-Decoding, 2023): split the keys across thread blocks, then merge partial \( (m, l, \tilde{o}) \) triples with the same rescaling rule.

> [!PITFALL] Custom masks and biases silently fall back
> ALiBi, arbitrary masks, or unusual head dimensions can push PyTorch to the math backend with \( O(N^2) \) memory. Check which backend runs (profile it), or use FlexAttention, which compiles score modifications into a fused Triton kernel.

> [!DEEP] What experts know about attention kernels
> - **The merge rule is associative.** Any two partial results \( (m_a, l_a, \tilde{o}_a) \) and \( (m_b, l_b, \tilde{o}_b) \) combine as \( m = \max(m_a, m_b) \), \( l = e^{m_a - m} l_a + e^{m_b - m} l_b \), and likewise for \( \tilde{o} \). That single fact powers Flash-Decoding (split over keys within a GPU), ring attention (split over keys across GPUs), and cascade/shared-prefix attention in serving systems.
> - **Arithmetic intensity is set by the query tile.** Each K/V byte loaded into SRAM is used against \( B_r \) query rows, so intensity from the SRAM's point of view is about \( B_r \) FLOPs per byte. With \( B_r = 128 \) that is below the H100 ridge of ~295 from HBM alone; the kernel stays compute-bound because thread blocks of the same head run concurrently and share K/V tiles through L2. Bigger \( B_r \) needs more registers for \( \tilde{O} \): this is the central tuning tension.
> - **The exponential is the hidden bottleneck.** The FA3 paper notes that for \( d = 128 \) the forward pass has 512× more matmul FLOPs than exponentials, but the SFU exponential throughput on H100 is ~256× lower than tensor-core throughput, so exponentials could take half as long as the matmuls if not overlapped. Blackwell doubled tensor throughput without doubling the SFUs, which is why FA4 computes some exponentials with polynomials on the FMA units and skips rescaling when the max barely moves (a rescale is only needed for numerical safety, so a stale max within a threshold is fine as long as the final normalisation uses the same max).
> - **FP8 attention needs outlier control.** FA3's fp8 path uses block quantisation and "incoherent processing": multiply Q and K by the same random orthogonal (Hadamard) matrix, which leaves \( QK^\top \) unchanged but spreads outliers across channels. The paper reports 2.6× lower error than per-tensor fp8.
> - **Backward is harder than forward.** It needs \( dQ, dK, dV \) and parallelises over K/V tiles, with \( dQ \) accumulated across tiles via atomics or a separate pass. It also needs \( D_i = \text{rowsum}(dO_i \circ O_i) \) precomputed. Backward FLOPs are ~2.5× forward (five matmuls instead of two, counting recompute).
> - **GQA/MQA** share K/V across query heads; good kernels pack the query heads of a group into one tile so each K/V tile is loaded once per group, multiplying the intensity.
> - **Variable-length batches** are handled by packing sequences end to end with cumulative offsets (`cu_seqlens`) instead of padding; this is what every serving system feeds the kernel.

> [!REMEMBER]
> - Online softmax: keep (max, denominator, unnormalised output) and rescale by \( e^{m_{old} - m_{new}} \); merging is exact and associative.
> - FlashAttention never writes the \( N \times N \) matrix: \( O(N) \) memory, far fewer HBM bytes, recompute \( P \) in the backward from the saved logsumexp.
> - FA2 = better parallelism, FA3 = Hopper asynchrony and ping-pong, FA4 = Blackwell's exponential bottleneck; decode needs split-KV.

### Check yourself
- Why does naive attention become memory-bound? :: It writes and re-reads N×N score and probability matrices whose elementwise softmax does only a few FLOPs per byte, while inputs and outputs are only O(Nd).
- What three running quantities does each query row keep, and how is the past corrected when the max grows? :: Max m, denominator l and unnormalised output Õ; multiply l and Õ by exp(m_old − m_new).
- How does the backward pass get P without storing it? :: It recomputes each tile as exp(S − L) from Q, K and the saved per-row logsumexp L = m + log l.
- Why does decode need Flash-Decoding rather than the training kernel? :: With one query per sequence there is no parallelism over query tiles, so the keys are split across thread blocks and partial (m, l, Õ) results are merged.
- What problem does FA3's ping-pong scheduling solve? :: It overlaps one warpgroup's softmax (slow exponentials) with another warpgroup's matmuls so the tensor cores never wait.

### Flashcards
- Online softmax update :: \( m' = \max(m, \max s) \), \( l' = e^{m-m'} l + \sum e^{s-m'} \), \( \tilde{o}' = e^{m-m'} \tilde{o} + \sum e^{s-m'} v \); output \( \tilde{o}/l \).
- FlashAttention HBM accesses vs standard :: \( \Theta(N^2 d^2 / M) \) vs \( \Theta(Nd + N^2) \), with M = SRAM size.
- What FA saves for the backward pass :: The output O and the per-row logsumexp L; P is recomputed tile by tile.
- FA2's main changes :: Outer loop over query tiles, parallel over sequence length, normalise once at the end, fewer non-matmul FLOPs.
- FA3 headline (H100) :: Warp specialisation, TMA + wgmma asynchrony, ping-pong; up to ~740 TFLOP/s fp16 (~75%) and ~1.2 PFLOP/s fp8.
- FA4 headline (B200) :: Polynomial exp emulation, conditional rescaling; up to ~1,613 TFLOP/s bf16 (~71%).
- Flash-Decoding :: Split the KV sequence across thread blocks for a single query, then merge partial softmax states.
