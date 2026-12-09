# LLM systems: the map of the territory
<!-- mins: 10 | tags: gpu, ml systems, overview, map -->

> [!TLDR]
> Every ML-systems question reduces to four budgets: **FLOPs** (tensor-core math), **bytes** (memory traffic), **communication** (bytes between chips) and **overhead** (time spent not doing either). This track teaches you to estimate each from first principles, then shows how kernels, parallelism schemes and serving systems trade one budget for another.

> [!DEF] Graphics processing unit (GPU)
> A processor built from many simple cores that run the same instructions on different data in parallel, plus its own on-board memory; it gives far more arithmetic per second than a CPU on regular, parallel work such as matrix multiplication.

> [!DEF] Kernel (GPU kernel)
> A single function that the CPU launches to run on the GPU, executed by thousands of threads in parallel; a model's forward pass is a sequence of many kernel launches (matmuls, norms, attention, and so on).

> [!DEF] Tensor core
> A specialised unit inside each GPU compute block that performs a small matrix multiply-accumulate in one instruction, in low-precision formats such as bf16 or fp8; it provides almost all of a modern GPU's advertised FLOP/s.

> [!DEF] High-bandwidth memory (HBM)
> The GPU's main memory: stacked DRAM chips sitting next to the processor that hold weights, activations and the KV cache, with very high but finite bandwidth (about 3.35 TB/s on an H100 SXM).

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

> [!DEF] Floating-point operation (FLOP)
> One arithmetic operation, an add or a multiply, on floating-point numbers. FLOPs count the work a step needs; FLOP/s (per second) measures how fast hardware can do it.
> *Example:* multiplying an \( m\times k \) matrix by a \( k\times n \) matrix takes \( 2mkn \) FLOPs.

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

> [!DEF] Decode step
> One iteration of text generation in which the model, given everything so far, produces exactly one new token per sequence; generating a 500-token reply takes 500 decode steps.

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

> [!DEF] Streaming multiprocessor (SM)
> One of the GPU's ~100+ independent processors, each with its own warp schedulers, registers, shared memory and tensor cores; a kernel's thread blocks are distributed across the SMs.
> *Example:* an H100 SXM has 132 SMs.

> [!DEF] Warp
> A group of 32 GPU threads that the hardware schedules together and that execute the same instruction at the same time on different data; it is the basic unit of execution on an SM.

> [!DEF] Shared memory
> A small, very fast on-chip memory (SRAM, static RAM built into the chip) inside each SM, managed explicitly by the kernel's code and shared by the threads of one block; fast kernels load data tiles into it once and reuse them many times.

> [!DEF] Memory hierarchy
> The layered set of memories a processor uses, from tiny and very fast (registers, on-chip SRAM) through medium (cache) to large and slow (HBM, then other GPUs and CPU RAM); each level down holds more but delivers fewer bytes per second.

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

> [!DEF] Little's law
> A rule from queueing theory: the average number of items in a system equals their arrival rate times how long each stays. For memory it means bytes in flight = bandwidth × latency.

Little's law: data in flight = bandwidth × latency. HBM latency is several hundred nanoseconds; take about 600 ns as an order-of-magnitude figure.

To sustain 3.35 TB/s you need \( 3.35\text{e12} \times 600\text{e-9} \approx 2 \) MB of outstanding loads, about 15 KB per SM. One warp loading 16 bytes per thread has 512 B in flight, so each SM needs roughly 30 such warps' worth of outstanding loads, or fewer warps each issuing several independent loads.

> [!DEF] Occupancy
> The number of warps resident on an SM compared with the maximum it can hold; higher occupancy gives the scheduler more ready warps to switch to while others wait on memory.
> *Example:* 32 resident warps on an H100 SM (maximum 64) is 50% occupancy.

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

> [!DEF] Compute-bound
> Describes work whose running time is set by how fast the arithmetic units (tensor cores) can do the math; making data arrive faster would not speed it up, only faster or fewer FLOPs would.

> [!DEF] Memory-bound (bandwidth-bound)
> Describes work whose running time is set by how fast data can be moved between HBM and the processor; the arithmetic units spend much of their time waiting, so only moving fewer bytes helps.

> [!DEF] Overhead-bound
> Describes work whose running time is dominated by fixed costs outside the GPU's math and memory traffic, typically the CPU-side time to issue each kernel, so the GPU sits idle between tiny kernels.

> [!DEF] Kernel launch overhead
> The fixed CPU-side time, typically a few microseconds through Python and a framework like PyTorch, needed to issue one kernel to the GPU, paid no matter how little work the kernel does.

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

> [!DEF] Arithmetic intensity
> The number of FLOPs a piece of work performs per byte it moves to or from memory; low intensity means the work is limited by bandwidth, high intensity means it can keep the math units busy.
> *Example:* adding two bf16 vectors does 1 FLOP per 6 bytes, an intensity of about 0.17.

Time is set by \( B / \beta \). An elementwise op on \( n \) bf16 values reads and writes about \( 4n \) bytes and does a handful of FLOPs per element. Its arithmetic intensity is far below the hardware's ridge point.

> [!DEF] Kernel fusion
> Combining several operations that would each be a separate kernel into one kernel, so intermediate results stay in registers or shared memory instead of being written to HBM and read back.
> *Example:* bias add, GELU and a residual add done in one pass over the data.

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

> [!DEF] Roofline model
> A simple performance model that bounds the speed of a piece of work by the smaller of two ceilings: the hardware's peak FLOP/s, and its memory bandwidth multiplied by the work's arithmetic intensity.

> [!DEF] Ridge point
> The arithmetic intensity at which a chip's bandwidth ceiling meets its compute ceiling, equal to peak FLOP/s divided by bandwidth; work below it is memory-bound, work above it can be compute-bound.
> *Example:* H100 SXM in bf16: 989 TFLOP/s ÷ 3.35 TB/s ≈ 295 FLOP/byte.

> [!DEF] General matrix multiply (GEMM)
> The standard dense matrix-multiplication routine \( C = AB \) (optionally scaled and added to an existing C); almost all of a transformer's FLOPs are GEMMs.

> [!DEF] Matrix-vector multiply (GEMV)
> A GEMM in which one operand is a single vector, so every weight is read once to do only two FLOPs; batch-1 decoding of an LLM is a chain of GEMVs.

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

> [!DEF] Tile (tiling)
> A small rectangular sub-block of a matrix that a GPU thread block loads into fast on-chip memory and works on as a unit; tiling a matmul lets each loaded value be reused many times before it is evicted.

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

> [!DEF] CUDA
> NVIDIA's programming platform for its GPUs: an extension of C++ in which you write kernels as code for a single thread, plus a runtime library for allocating GPU memory, copying data and launching kernels.

> [!DEF] Thread block (block)
> A group of up to 1,024 GPU threads from one kernel launch that always runs on a single SM, so its threads can share that SM's shared memory and wait for each other at barriers.

> [!DEF] Grid
> The full set of thread blocks created by one kernel launch; blocks in a grid may run in any order and on any SM, so they must not depend on each other.

> [!DEF] Memory coalescing
> The hardware combining the 32 memory accesses of a warp into as few memory transactions as possible; it works best when neighbouring threads read neighbouring addresses, so that every fetched byte is used.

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

> [!DEF] Register tiling
> A kernel technique in which each thread computes a small block of outputs (for example 8×8) held in its own registers, so every value it loads from shared memory is reused for many multiply-adds.

> [!DEF] Fused multiply-add (FMA)
> A single hardware instruction that computes \( a \times b + c \) with one rounding step; it counts as 2 FLOPs and is the basic step of every matrix multiplication.

> [!DEF] Double buffering
> Using two buffers so that the next tile of data is loaded into one while the processor computes on the other, hiding memory latency behind computation; with more buffers it is called a multi-stage pipeline.

> [!DEF] cuBLAS
> NVIDIA's library of tuned linear-algebra kernels (GEMM and related routines) for its GPUs; it is the performance reference that hand-written matmul kernels are compared against.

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

> [!DEF] Bank conflict (shared memory)
> A slowdown that happens when two or more threads of a warp access different addresses that fall in the same one of shared memory's 32 banks, forcing those accesses to be served one after another instead of in parallel.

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

> [!DEF] Triton
> A Python-embedded language and compiler for writing GPU kernels in which you program operations on whole blocks of data rather than individual threads, and the compiler decides thread layout, shared-memory use, coalescing and tensor-core instructions.

> [!DEF] Program instance (Triton)
> One copy of a Triton kernel launched over the grid, identified by `tl.program_id`, that processes one block of data; it plays the role a whole CUDA thread block plays.

> [!DEF] Autotuning
> Automatically benchmarking a kernel under several candidate settings (block sizes, number of warps, pipeline depth) on the actual input shapes and hardware, then keeping the fastest.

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

> [!DEF] L2 cache
> A hardware-managed on-chip cache shared by all SMs of a GPU (50 MB on H100), sitting between the SMs and HBM; data that is read again while still in L2 does not cost HBM bandwidth.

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

> [!DEF] Eager mode (eager execution)
> PyTorch's default way of running code: each operation is dispatched and launched as its own kernel the moment Python reaches it, with no view of the operations that come next.

> [!DEF] CUDA graph
> A recording of a fixed sequence of GPU kernel launches, with their arguments and memory addresses, that can be replayed later with a single launch, removing per-kernel CPU launch overhead.

> [!DEF] torch.compile
> PyTorch 2's compiler entry point: it captures the Python model into a graph of operations, fuses and generates optimised kernels (mostly Triton) for it, and optionally wraps the result in CUDA graphs.

> [!DEF] Graph break
> A point in the code that torch.compile cannot capture into its graph, such as printing a tensor or branching on a tensor's value, so the graph is split there and ordinary Python runs in between.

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

> [!DEF] Rematerialisation (recomputation)
> Recomputing an intermediate value during the backward pass instead of storing it from the forward pass, trading extra FLOPs for less memory and memory traffic.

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

> [!DEF] Floating-point format
> A way of storing real numbers in a fixed number of bits as sign × mantissa × 2^exponent: the exponent bits decide how large and how small a number can be (range), and the mantissa bits decide how finely nearby values can be told apart (precision).

> [!DEF] Brain floating point (bf16)
> A 16-bit floating-point format with 8 exponent bits and 7 mantissa bits: the same range as 32-bit float (fp32) but only about 3 significant decimal digits, which makes it the default format for training matmuls.

> [!DEF] Mixed-precision training
> Training in which the big matrix multiplications run in a low-precision format (bf16, fp16 or fp8) for speed, while weights' master copies, optimiser state and numerically sensitive operations stay in fp32.

> [!DEF] Block scaling (microscaling)
> Storing a tensor in a very low-precision format by splitting it into small blocks (for example 16 or 32 values) and giving each block its own scale factor, so the block's values can use the format's full range and one outlier only affects its own block.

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

> [!DEF] Loss scaling
> Multiplying the loss by a large factor before the backward pass so that small fp16 gradients do not round down to zero, then dividing the gradients by the same factor before the optimiser update.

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

> [!DEF] Stochastic rounding
> Rounding a value up or down at random, with the probability of rounding towards each neighbour proportional to how close the value is to it, so rounding errors cancel out on average instead of always going the same way.
> *Example:* 1.3 rounds to 1 with probability 0.7 and to 2 with probability 0.3.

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

> [!DEF] Scaled dot-product attention
> The core operation of a transformer layer: each query vector is compared with every key vector by a dot product divided by \( \sqrt{d} \), the scores are turned into weights with a softmax, and the output is the weighted average of the value vectors.

> [!DEF] FlashAttention
> A family of exact attention kernels that process queries, keys and values in tiles held in on-chip SRAM and combine the tiles with an online softmax, so the full sequence-by-sequence score matrix is never written to HBM.

> [!DEF] Online softmax
> A way of computing a softmax (and a softmax-weighted sum) in a single pass over blocks of input, by keeping a running maximum and running sum and rescaling what was accumulated whenever the maximum increases; the result is exact.

> [!DEF] IO complexity
> The number of bytes an algorithm moves between slow memory (HBM) and fast memory (on-chip SRAM), as a function of input size and fast-memory size; for memory-bound kernels it predicts running time better than the FLOP count.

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

> [!DEF] Logsumexp (LSE)
> The log of the sum of exponentials of a row of scores, \( \log \sum_k e^{s_k} \), computed stably as \( m + \log l \) using the row maximum m; it is the softmax's log-normaliser, enough to rebuild any softmax probability later as \( e^{s_k - \text{LSE}} \).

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

> [!DEF] Warp specialisation
> A kernel design in which different warps of the same thread block are given different jobs, typically "producer" warps that only load data and "consumer" warps that only compute, so loading and math proceed at the same time.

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

# Collectives: all-reduce, all-gather, reduce-scatter, all-to-all and the wires underneath
<!-- mins: 20 | tags: nccl, collectives, all-reduce, nvlink, infiniband, distributed -->

> [!TLDR]
> Every parallelism scheme is a choice of which **collective** to run and when. Four primitives cover almost everything: **all-reduce** (sum and share, used by data parallelism), **reduce-scatter** and **all-gather** (its two halves, used by ZeRO/FSDP and sequence parallelism) and **all-to-all** (shuffle, used by experts and Ulysses). Their cost is a latency term plus bytes divided by the slowest link, and the ring algorithm makes the bytes term almost independent of the number of GPUs.

> [!DEF] Collective (collective communication)
> A communication operation in which every GPU of a group takes part at the same time with a fixed pattern, such as summing everyone's data or giving everyone a copy of everyone's data, rather than one sender talking to one receiver.

> [!DEF] All-reduce
> A collective in which each GPU starts with its own tensor of the same shape and ends with the element-wise sum (or another reduction) of all of them.
> *Example:* four GPUs holding gradients 1, 2, 3, 4 all end up holding 10.

> [!DEF] Reduce-scatter
> A collective that sums the GPUs' tensors element-wise but leaves each GPU holding only its own 1/n slice of the result.

> [!DEF] All-gather
> A collective in which each GPU starts with one slice of a tensor and ends with the full tensor made of everyone's slices.

## The problem

After a backward pass, each of \( n \) data-parallel GPUs holds a different gradient for the same weights. They need the **sum**. The obvious design, everyone sends to one "parameter server" which adds and sends back, makes that one machine receive \( (n-1) \) full gradients: its link is the bottleneck and it gets worse with every GPU you add.

You also need to know which links your bytes travel on. Inside a server GPUs talk over NVLink at hundreds of GB/s; between servers they talk over InfiniBand or Ethernet at ~50 GB/s per NIC. A plan that ignores this is off by an order of magnitude.

## The intuition

> [!ANALOGY]
> A bucket brigade. Instead of everyone running to one well, people stand in a circle and pass buckets to their neighbour. Every pair of hands is busy all the time, and adding people adds hands as well as buckets.

The **ring all-reduce** cuts each GPU's gradient into \( n \) chunks. In the first \( n-1 \) steps every GPU sends one chunk to its right neighbour, which adds it to its own copy: a **reduce-scatter**. Now each GPU owns one fully summed chunk. In the next \( n-1 \) steps they pass the finished chunks around: an **all-gather**.

```diagram
{"type":"matrix","title":"Ring all-reduce on 4 GPUs (rows) with 4 chunks (columns)","rows":["GPU0","GPU1","GPU2","GPU3"],"cols":["c0","c1","c2","c3"],"scale":"heat","values":[[1,1,1,1],[2,2,2,2],[3,3,3,3],[4,4,4,4]],"steps":[{"values":[[1,1,1,1],[2,2,2,2],[3,3,3,3],[4,4,4,4]],"hl":[],"note":"Start: GPU r holds the value r+1 in each of its 4 chunks. Goal: every chunk on every GPU = 1+2+3+4 = 10."},{"values":[[1,1,1,5],[3,2,2,2],[3,5,3,3],[4,4,7,4]],"hl":[[1,0],[2,1],[3,2],[0,3]],"note":"Reduce-scatter 1/3: each GPU sends one chunk to its right neighbour (GPU3 wraps to GPU0), which adds it. Every link is busy."},{"values":[[1,1,8,5],[3,2,2,7],[6,5,3,3],[4,9,7,4]],"hl":[[1,3],[2,0],[3,1],[0,2]],"note":"Reduce-scatter 2/3: each GPU sends one chunk to its right neighbour, which adds it. Partial sums grow by one term per step."},{"values":[[1,10,8,5],[3,2,10,7],[6,5,3,10],[10,9,7,4]],"hl":[[1,2],[2,3],[3,0],[0,1]],"note":"Reduce-scatter done after n-1 = 3 steps: each GPU owns one fully summed chunk (10). Stopping here IS the reduce-scatter collective."},{"values":[[10,10,8,5],[3,10,10,7],[6,5,10,10],[10,9,7,10]],"hl":[[1,1],[2,2],[3,3],[0,0]],"note":"All-gather 1/3: each GPU forwards a finished chunk to its right neighbour, which overwrites its stale copy."},{"values":[[10,10,8,10],[10,10,10,7],[6,10,10,10],[10,9,10,10]],"hl":[[1,0],[2,1],[3,2],[0,3]],"note":"All-gather 2/3: more finished chunks propagate around the ring."},{"values":[[10,10,10,10],[10,10,10,10],[10,10,10,10],[10,10,10,10]],"hl":[[1,3],[2,0],[3,1],[0,2]],"note":"Done after 2(n-1) = 6 steps. Each GPU sent 6 chunks of size S/4, that is 2(n-1)/n × S bytes: almost 2S no matter how large n is."}]}
```

## How it works

### The primitives

> [!DEF] All-to-all
> A collective in which every GPU splits its data into n blocks, one per destination, and sends a different block to each other GPU, so each ends up with the blocks addressed to it; it is a full shuffle.

Let \( S \) be the size of the full (unsharded) tensor and \( n \) the number of ranks.

| Collective | Before | After | Bytes sent per rank (ring) | Used by |
|---|---|---|---|---|
| All-reduce | each has a full \( x_r \) | each has \( \sum_r x_r \) | \( 2\frac{n-1}{n} S \) | DDP gradients, tensor-parallel layer outputs |
| Reduce-scatter | each has a full \( x_r \) | rank \( r \) has shard \( r \) of \( \sum x \) | \( \frac{n-1}{n} S \) | ZeRO-2/3 gradients, sequence parallelism |
| All-gather | each has shard \( r \) | each has all shards | \( \frac{n-1}{n} S \) | ZeRO-3/FSDP parameters, sequence parallelism |
| All-to-all | rank \( r \) has \( n \) blocks, one per destination | rank \( r \) has block \( r \) from everyone | \( \frac{n-1}{n} S \) | expert parallelism, Ulysses |
| Broadcast / reduce | one root | one root | \( \approx S \) | initialisation, checkpoints |

> [!KEY]
> All-reduce = reduce-scatter + all-gather. Every sharding scheme in the next lessons exploits that identity: do the reduce-scatter now, keep only your shard, and postpone (or skip) the all-gather until someone needs the full tensor.

### The alpha-beta cost model

$$
t \;\approx\; \underbrace{k\,\alpha}_{\text{latency}} \;+\; \underbrace{\frac{b}{\beta}}_{\text{bandwidth}}
$$

Here \( k \) is the number of sequential communication steps, \( \alpha \) the fixed cost per step (software, kernel launch and link latency, a few µs), \( b \) the bytes each rank sends over its bottleneck link and \( \beta \) that link's bandwidth. For ring all-reduce \( k = 2(n-1) \) and \( b = 2\frac{n-1}{n}S \).

Large messages (gradients, hundreds of MB) are **bandwidth-dominated**: ring is optimal, and the time barely changes from 8 to 8,000 GPUs. Small messages (a tensor-parallel activation of a few MB, or a decode step's few KB) are **latency-dominated**: \( 2(n-1) \) steps hurt. NCCL therefore also has **tree** algorithms. Its **double binary tree** (NCCL 2.4, 2019) uses two complementary trees, each carrying half the data, so every rank sends and receives at nearly full bandwidth while the step count grows like \( \log_2 n \) instead of \( n \).

### The wires

> [!DEF] NVLink
> NVIDIA's high-bandwidth direct link between GPUs, usually inside one server through NVSwitch chips, giving each H100 about 450 GB/s in each direction to the other GPUs, roughly 9× a network card.

> [!DEF] InfiniBand (IB)
> A low-latency networking technology used to connect servers in GPU clusters, with network cards (NICs) of typically 400 Gb/s (50 GB/s) each; it supports RDMA, meaning a GPU's memory can be read or written over the network without involving the remote CPU.

```diagram
{"type":"bars","title":"Per-GPU bandwidth, one direction (H100 SXM class, approx.)","unit":"GB/s","log":true,"items":[
 {"label":"HBM3 (local)","value":3350},
 {"label":"NVLink 4","value":450,"hl":true},
 {"label":"PCIe 5 x16","value":64},
 {"label":"IB NDR 400G NIC","value":50}],
 "caption":"Leaving the server costs ~9× in bandwidth versus NVLink: plans put the chattiest parallelism inside the NVLink domain."}
```

- **NVLink + NVSwitch** connect the 8 GPUs of an HGX/DGX H100 all-to-all at ~450 GB/s per direction per GPU. Blackwell's NVLink 5 doubles that to 1.8 TB/s bidirectional, and **GB200 NVL72** puts 72 GPUs in one NVLink domain.
- **InfiniBand or RoCE Ethernet** connect servers. A typical H100 server has one 400 Gb/s NIC per GPU (8 per node), wired in a **rail-optimised** fat tree: GPU \( i \) of every node shares a leaf switch ("rail" \( i \)).
- **NCCL** (NVIDIA Collective Communications Library) picks ring or tree, splits the work into parallel **channels** (each a ring or tree running on a few SMs), and routes across NVLink, PCIe and NICs.

## Worked example

**All-reduce the bf16 gradients of a 7B model** (\( S = 14 \) GB).

1. **One node, 8 GPUs over NVLink.** Bytes per GPU \( = 2 \cdot \tfrac{7}{8} \cdot 14 = 24.5 \) GB. At a bus bandwidth of ~450 GB/s (what nccl-tests typically reports on HGX H100): \( 24.5 / 450 \approx 54 \) ms.
2. **16 nodes, 128 GPUs.** Each node must push \( 2 \cdot \tfrac{127}{128} \cdot 14 \approx 27.8 \) GB across its NICs (each ring crosses the node boundary once; NCCL runs 8 rings, one per NIC). Eight 400 Gb/s NICs give 400 GB/s per node: \( 27.8 / 400 \approx 70 \) ms at line rate, ~80 ms in practice.
3. **Is that a problem?** With a 4M-token global batch, each GPU processes 32,768 tokens: \( 6 \times 7\text{B} \times 32{,}768 \approx 1.4 \times 10^{15} \) FLOP, about 3.5 s at 40% of 989 TFLOP/s. Communication is ~2% of the step and overlaps with the backward pass. Data parallelism for a 7B model is cheap; the trouble starts when per-GPU batches shrink or tensors must be exchanged every layer.

**Latency floor.** A flat ring over 1,024 GPUs has 2,046 sequential steps. At ~5 µs each, that is ~10 ms before a single byte of bandwidth is counted: fine for a gradient bucket, fatal for a per-layer activation. Hence trees and hierarchical algorithms at scale.

## In code

> [!TRY] Ring all-reduce in NumPy (tested): verify the 2(n−1)/n factor
> ```python
> import numpy as np
>
> def ring_allreduce(xs):
>     n = len(xs)
>     chunks = [np.array_split(x.astype(np.float64), n) for x in xs]   # each rank splits into n chunks
>     sent = 0
>     for step in range(n - 1):            # reduce-scatter: rank r ends owning chunk (r+1) % n
>         msgs = [(r, (r - step) % n, chunks[r][(r - step) % n].copy()) for r in range(n)]
>         for r, c, data in msgs:          # all ranks send to their right neighbour simultaneously
>             chunks[(r + 1) % n][c] += data
>             sent += data.size
>     for step in range(n - 1):            # all-gather: circulate the finished chunks
>         msgs = [(r, (r + 1 - step) % n, chunks[r][(r + 1 - step) % n].copy()) for r in range(n)]
>         for r, c, data in msgs:
>             chunks[(r + 1) % n][c] = data
>             sent += data.size
>     return [np.concatenate(c) for c in chunks], sent / n
>
> rng = np.random.default_rng(0)
> n, S = 4, 1_000_000
> xs = [rng.standard_normal(S) for _ in range(n)]
> out, per_rank = ring_allreduce(xs)
> assert all(np.allclose(o, sum(xs)) for o in out)
> print(f"elements sent per rank = {per_rank:,.0f}; theory 2(n-1)/n * S = {2 * (n - 1) / n * S:,.0f}")   # 1,500,000
> ```
> Try \( n = 64 \): the per-rank traffic approaches \( 2S \) and stops growing.

> [!CODE] Real collectives with torch.distributed (tested on CPU with gloo, 4 processes)
> ```python
> import os, torch, torch.distributed as dist, torch.multiprocessing as mp
>
> def worker(rank, world):
>     dist.init_process_group("gloo", init_method="tcp://127.0.0.1:29512", rank=rank, world_size=world)
>     g = torch.full((8,), float(rank + 1))          # this rank's "gradient"
>     dist.all_reduce(g, op=dist.ReduceOp.SUM)       # every rank now holds 1+2+3+4 = 10
>     shard = torch.full((2,), float(rank))          # this rank's parameter shard
>     full = [torch.empty(2) for _ in range(world)]
>     dist.all_gather(full, shard)                   # every rank now holds [0,0,1,1,2,2,3,3]
>     if rank == 0:
>         print(g[:2].tolist(), torch.cat(full).tolist())
>     dist.destroy_process_group()
>
> if __name__ == "__main__":
>     os.environ.setdefault("USE_LIBUV", "0")        # needed by some Windows builds
>     mp.spawn(worker, args=(4,), nprocs=4)
> ```
> On GPUs use `backend="nccl"` and the fused-buffer forms `dist.reduce_scatter_tensor` and `dist.all_gather_into_tensor`. On this laptop, a 16 MB all-reduce over loopback TCP took ~46 ms (about 0.5 GB/s bus bandwidth), roughly 1,000× slower than NVLink: the same code, wildly different wires.

## Pitfalls

> [!PITFALL] Confusing algorithm bandwidth with bus bandwidth
> nccl-tests prints `algbw` = \( S / t \) and `busbw` = algbw × \( 2(n-1)/n \) for all-reduce. Compare **busbw** with the link speed; algbw understates how hard the links are working, by almost 2× for a large all-reduce.

> [!PITFALL] Mismatched collectives hang forever
> Every rank must call the same collectives in the same order with the same shapes. A rank that skips one (for example inside `if loss > x:`) deadlocks the job with no error. Set `NCCL_DEBUG=INFO` and a timeout, and check `TORCH_NCCL_TRACE_BUFFER_SIZE` flight-recorder dumps.

> [!PITFALL] Forgetting that communication uses SMs
> NCCL kernels run on the GPU's SMs and compete with your compute kernels for SMs and memory bandwidth. "Free" overlap is never quite free; DeepSeek-V3 reports dedicating 20 of the H800's 132 SMs to communication.

> [!DEEP] What experts know about collectives
> - **Lower bound.** Any all-reduce must move at least \( 2\frac{n-1}{n}S \) bytes through some rank's link (each rank must send its contribution out and receive the result in), so ring is bandwidth-optimal. Only **in-network reduction** beats it: NVLink SHARP (NVLS, on NVSwitch 3) and InfiniBand SHARP sum the data inside the switch, so each GPU sends \( S \) and receives \( S \) once, roughly halving traffic.
> - **Hierarchical thinking.** At scale, plan collectives in two levels: inside the NVLink domain (fast, all-to-all) and across the network (slow, rail-aligned). A cross-node all-reduce is equivalent to an intra-node reduce-scatter, a cross-node all-reduce of \( 1/8 \) of the data per GPU on its own rail, then an intra-node all-gather. That is why the per-node NIC total, not a single NIC, sets cross-node bus bandwidth.
> - **All-to-all is the hard one.** Every rank sends a distinct block to every other rank, so it stresses the network's **bisection bandwidth**, not just neighbour links, and cannot use ring tricks. Experts (MoE) are placed to keep all-to-all inside NVLink when possible; DeepSeek's DeepEP library writes custom NVLink + RDMA kernels for it.
> - **Overlap is a scheduling problem.** DDP buckets gradients (~25 MB by default) and launches each bucket's all-reduce as soon as its gradients are ready, on a separate CUDA stream. FSDP prefetches the next layer's all-gather during the current layer's compute. Both need the communication stream to be fed early and the compute kernels to leave SMs free.
> - **Message size and protocol.** NCCL switches protocols by size: LL and LL128 (low-latency, flag-in-data) for small messages, Simple for large ones. Small-message performance is dominated by these protocol and launch costs, not bandwidth.
> - **Topology surprises.** PCIe-only servers (no NVLink) route GPU-to-GPU traffic through the CPU root complex at a fraction of NVLink speed. `nvidia-smi topo -m` shows the matrix; run nccl-tests before trusting any cluster.

> [!REMEMBER]
> - All-reduce = reduce-scatter + all-gather; ring moves \( 2\frac{n-1}{n}S \) bytes per rank, almost independent of \( n \).
> - Cost = steps × latency + bytes / bottleneck bandwidth: rings win on big messages, trees on small ones.
> - NVLink (~450 GB/s per direction per GPU on H100) is ~9× a 400G NIC: keep chatty traffic inside the node.

### Check yourself
- Why does the ring all-reduce scale better than a parameter server? :: Every link carries the same 2(n−1)/n × S bytes in parallel, so no single node's link grows with n; a parameter server receives (n−1)·S.
- Which collective does each of DDP, FSDP and MoE rely on? :: DDP: all-reduce of gradients; FSDP: all-gather parameters and reduce-scatter gradients; MoE: all-to-all for token dispatch and combine.
- When is a tree all-reduce better than a ring? :: For small, latency-dominated messages or very many ranks, since its step count grows like log n instead of n.
- What is bus bandwidth in nccl-tests? :: Algorithm bandwidth S/t scaled by the collective's traffic factor (2(n−1)/n for all-reduce), so it can be compared with the link speed.
- How long does all-reducing 14 GB of gradients take on one 8×H100 node? :: About 2·7/8·14 = 24.5 GB per GPU at ~450 GB/s, roughly 55 ms.

### Flashcards
- Ring all-reduce bytes per rank :: \( 2\frac{n-1}{n}S \) in \( 2(n-1) \) steps.
- Reduce-scatter / all-gather bytes per rank :: \( \frac{n-1}{n}S \) each; together they make an all-reduce.
- Alpha-beta model :: \( t \approx k\alpha + b/\beta \): steps times latency plus bytes over bottleneck bandwidth.
- NVLink 4 (H100) :: ~900 GB/s bidirectional per GPU (~450 each way) via NVSwitch; NVLink 5 (B200) 1.8 TB/s.
- InfiniBand NDR NIC :: 400 Gb/s = 50 GB/s per direction; typically one per GPU, rail-optimised.
- NCCL double binary tree :: Two complementary trees each carrying half the data: near-full bandwidth with log-depth latency.
- In-network reduction :: NVLS / IB SHARP sum inside the switch, roughly halving all-reduce traffic.

# Data parallelism, ZeRO 1–3 and FSDP: the memory math of training
<!-- mins: 22 | tags: data parallel, zero, fsdp, memory, activation checkpointing -->

> [!TLDR]
> Training with Adam in mixed precision costs about **16 bytes per parameter** before a single activation is stored, so a 7B model needs 112 GB and does not fit on an 80 GB GPU. Plain data parallelism (DDP) replicates all of it on every GPU. **ZeRO** (Rajbhandari et al., 2019) removes the redundancy in three stages: shard the optimizer state, then the gradients, then the parameters themselves (stage 3, which PyTorch calls **FSDP**). Activations are the other half of the bill, and **activation checkpointing** trades compute for them.

> [!DEF] Data parallelism (DP)
> Training with several GPUs that each hold a full copy of the model, process a different slice of every batch, and sum their gradients with an all-reduce so all copies take the identical update; PyTorch's version is DistributedDataParallel (DDP).

> [!DEF] Model state
> Everything that must persist per parameter between training steps: the weights, their gradients and the optimiser state (for Adam, fp32 master weights plus two moving averages), about 16 bytes per parameter in mixed precision.

> [!DEF] Zero Redundancy Optimizer (ZeRO)
> A family of data-parallel training methods that remove duplicate copies of model state across GPUs: stage 1 shards (splits 1/N per GPU) the optimiser state, stage 2 also the gradients, stage 3 also the parameters, gathering pieces only when needed.

> [!DEF] Fully Sharded Data Parallel (FSDP)
> PyTorch's implementation of ZeRO stage 3: each GPU stores only its shard of every parameter, all-gathers a layer's full parameters just before using it, frees them afterwards, and reduce-scatters the gradients.

## The problem

Data parallelism is the simplest way to use \( N \) GPUs: every GPU holds the whole model, processes a different slice of the batch, and the gradients are all-reduced so every replica takes the same step. It scales compute beautifully. But it divides **nothing** about memory by \( N \): every GPU stores the same weights, the same gradients and the same optimizer state.

For a 70B model that is 1.1 TB of model state per GPU. No GPU has that, so you need a way to split the model state across GPUs without giving up the simplicity of data parallelism.

## The intuition

> [!ANALOGY]
> Sixty-four people studying the same 64-volume encyclopedia. DDP buys every person the whole set. ZeRO gives each person one volume and a rule: when you need a page you do not own, borrow it from its owner, read it, and give it back.

Where the 16 bytes per parameter go:

```diagram
{"type":"stack","title":"Model state per parameter, mixed-precision Adam","layers":[
 {"label":"bf16 parameters","sub":"2 B","tag":"Ψ"},
 {"label":"bf16 gradients","sub":"2 B"},
 {"label":"fp32 master weights","sub":"4 B","hl":true},
 {"label":"Adam momentum m (fp32)","sub":"4 B","hl":true},
 {"label":"Adam variance v (fp32)","sub":"4 B","hl":true}],
 "side":[{"label":"ZeRO-3 shards","from":0,"to":0},{"label":"ZeRO-2 shards","from":1,"to":1},{"label":"ZeRO-1 shards (K = 12 B)","from":2,"to":4}],
 "caption":"Three quarters of the bill is optimizer state that is only touched once per step: the cheapest thing to shard."}
```

## How it works

### The four configurations

Let \( \Psi \) be the parameter count, \( N \) the data-parallel degree and \( K = 12 \) the optimizer bytes per parameter. Per-GPU model-state memory:

$$
\underbrace{(2 + 2 + K)\Psi}_{\text{DDP}} \;\to\;
\underbrace{4\Psi + \tfrac{K\Psi}{N}}_{\text{ZeRO-1}} \;\to\;
\underbrace{2\Psi + \tfrac{(2+K)\Psi}{N}}_{\text{ZeRO-2}} \;\to\;
\underbrace{\tfrac{(4+K)\Psi}{N}}_{\text{ZeRO-3 / FSDP}}
$$

The first 2 is bf16 parameters, the second 2 is bf16 gradients, \( K \) is fp32 master weights plus Adam's two moments.

- **ZeRO-1 (shard optimizer state).** Replace the gradient all-reduce with a **reduce-scatter**: GPU \( r \) receives the summed gradient for its \( 1/N \) slice only, runs Adam on that slice, then an **all-gather** of the updated bf16 parameters restores the full copy everywhere. Since all-reduce = reduce-scatter + all-gather, communication is the **same** as DDP.
- **ZeRO-2 (+ shard gradients).** Each gradient bucket is reduce-scattered as soon as it is ready, and the non-owned part is freed immediately. Still the same communication.
- **ZeRO-3 / FSDP (+ shard parameters).** Each GPU stores only its \( 1/N \) of the parameters. Before a layer runs (forward and again in backward) the layer's parameters are **all-gathered**, used, and freed. Gradients are reduce-scattered. Communication rises to about **1.5× DDP**: two all-gathers plus one reduce-scatter of \( \Psi \) values instead of one all-reduce (which counts as two).

```diagram
{"type":"timeline","title":"FSDP, 3 layers: communication runs one layer ahead","width":430,"lanes":["Compute","Comm"],"max":20,"tick":2,"spans":[
 {"lane":"Comm","start":0,"end":1,"label":"AG1","kind":"comm"},
 {"lane":"Compute","start":0,"end":1,"label":"","kind":"idle"},
 {"lane":"Compute","start":1,"end":3,"label":"F1","kind":"work"},
 {"lane":"Comm","start":1,"end":2,"label":"AG2","kind":"comm"},
 {"lane":"Compute","start":3,"end":5,"label":"F2","kind":"work"},
 {"lane":"Comm","start":3,"end":4,"label":"AG3","kind":"comm"},
 {"lane":"Compute","start":5,"end":7,"label":"F3","kind":"work"},
 {"lane":"Compute","start":7,"end":11,"label":"B3","kind":"work"},
 {"lane":"Comm","start":7,"end":8,"label":"AG2","kind":"comm"},
 {"lane":"Comm","start":11,"end":12,"label":"RS3","kind":"comm","hl":true},
 {"lane":"Comm","start":12,"end":13,"label":"AG1","kind":"comm"},
 {"lane":"Compute","start":11,"end":15,"label":"B2","kind":"work"},
 {"lane":"Comm","start":15,"end":16,"label":"RS2","kind":"comm"},
 {"lane":"Compute","start":15,"end":19,"label":"B1","kind":"work"},
 {"lane":"Comm","start":19,"end":20,"label":"RS1","kind":"comm"}],
 "caption":"AG = all-gather a layer's parameters, RS = reduce-scatter its gradients. Only the first all-gather and the last reduce-scatter are exposed."}
```

### Activations: the other half

> [!DEF] Activations (stored activations)
> The intermediate tensors a layer produces in the forward pass that are kept in memory because the backward pass needs them to compute gradients; their size grows with batch size and sequence length.

Parameters are only half the memory. During the forward pass every layer stashes intermediate tensors for the backward pass. For a standard transformer layer in 16-bit precision (Korthikanti et al., *Reducing Activation Recomputation in Large Transformer Models*, 2022):

$$
M_{\text{act}} \approx s\,b\,h\left(34 + \frac{5\,a\,s}{h}\right) \text{ bytes per layer}
$$

Here \( s \) is the sequence length, \( b \) the micro-batch size, \( h \) the hidden size and \( a \) the number of attention heads. The \( 5as/h \) term is the stored attention matrix; FlashAttention removes it, leaving about \( 34\,sbh \).

> [!DEF] Activation checkpointing (gradient checkpointing)
> Saving only a few tensors (typically each layer's input) during the forward pass and recomputing the rest of a layer's activations during the backward pass, trading about one extra forward pass of compute for a large memory saving.

**Activation checkpointing** (Chen et al., *Training Deep Nets with Sublinear Memory Cost*, 2016) stores only each layer's input (\( 2sbh \) bytes) and re-runs the layer's forward during backward. Cost: one extra forward, so training FLOPs rise from \( 6\Psi \) to about \( 8\Psi \) per token (+33%). **Selective** checkpointing recomputes only the cheap-to-recompute, expensive-to-store parts.

## Worked example

**The ZeRO paper's example** (\( \Psi = 7.5\text{B} \), \( N = 64 \), from the code below): DDP 120 GB per GPU, ZeRO-1 31.4 GB, ZeRO-2 16.6 GB, ZeRO-3 1.9 GB.

```diagram
{"type":"bars","title":"7.5B model, 64 GPUs: model state per GPU","unit":"GB","items":[
 {"label":"DDP","value":120},{"label":"ZeRO-1","value":31.4},{"label":"ZeRO-2","value":16.6},{"label":"ZeRO-3","value":1.9,"hl":true}],
 "caption":"ZeRO-1 gets most of the win for free; ZeRO-3 trades extra all-gathers for the rest."}
```

**A 70B model on 64 H100s (8 nodes), sequence 8,192, micro-batch 1, \( h = 8192 \), 80 layers:**

1. Model state with ZeRO-3: \( 16 \times 70\text{B} / 64 = 17.5 \) GB.
2. Activations without checkpointing, with FlashAttention: \( 34 \times 8192 \times 8192 \times 80 \approx 183 \) GB. Does not fit.
3. With full checkpointing: stored inputs \( 2 \times 8192 \times 8192 \times 80 \approx 10.7 \) GB, plus one layer's full activations during its recompute, \( 34 \times 8192^2 \approx 2.3 \) GB.
4. Gathered parameters: one layer in bf16 is \( 140\text{ GB}/80 = 1.75 \) GB; with one layer prefetched, ~3.5 GB.
5. Total ≈ 17.5 + 10.7 + 2.3 + 3.5 ≈ **34 GB**, leaving room for fragmentation, NCCL buffers and logits (a 128k-vocabulary output in fp32 for 8,192 tokens is another 4 GB: logits are a classic surprise).

**When does ZeRO-3 communication hide under compute?** Per step each GPU moves about \( 3 \times 2\Psi \) bytes (two all-gathers and a reduce-scatter in bf16) and computes \( 6\Psi T \) FLOPs on its \( T \) tokens. Overlap needs compute time ≥ communication time:

$$
\frac{6\Psi T}{\pi} \ge \frac{6\Psi}{\beta} \quad\Longleftrightarrow\quad T \ge \frac{\pi}{\beta}
$$

with \( \pi \) the achieved FLOP/s and \( \beta \) the per-GPU bus bandwidth. With \( \pi \approx 500 \) TFLOP/s and \( \beta \approx 400 \) GB/s across nodes (8 NICs per node shared by 8 GPUs' rings), \( T \ge 1{,}250 \) tokens per GPU per step. The parameter count cancels: FSDP's limit is a **minimum per-GPU batch**, the same conclusion *How to Scale Your Model* (Austin et al., 2025) reaches for TPUs.

## In code

> [!TRY] ZeRO memory calculator (tested)
> ```python
> def zero_memory_gb(params, n_gpus, k=12):
>     """Per-GPU model-state bytes, mixed-precision Adam: 2 B params + 2 B grads + k B optimizer."""
>     P, N = params, n_gpus
>     stages = {
>         "DDP (no sharding)": 2 * P + 2 * P + k * P,
>         "ZeRO-1 (shard optimizer)": 2 * P + 2 * P + k * P / N,
>         "ZeRO-2 (+ shard grads)": 2 * P + (2 + k) * P / N,
>         "ZeRO-3 / FSDP (+ shard params)": (2 + 2 + k) * P / N,
>     }
>     return {name: b / 1e9 for name, b in stages.items()}
>
> for name, gb in zero_memory_gb(7.5e9, 64).items():    # the ZeRO paper's example
>     print(f"{name:32s} {gb:6.1f} GB per GPU")            # 120.0, 31.4, 16.6, 1.9
> print("70B on 64 GPUs, ZeRO-3:", zero_memory_gb(70e9, 64)["ZeRO-3 / FSDP (+ shard params)"], "GB")  # 17.5
> ```
> Extend it with the activation formula and a `checkpoint=True` flag, and find the largest micro-batch that fits in 80 GB.

> [!CODE] FSDP2 in PyTorch (tested on CPU with 4 gloo processes)
> ```python
> import torch, torch.nn as nn
> from torch.distributed.fsdp import fully_shard   # FSDP2: per-parameter sharding via DTensor
>
> # inside each rank, after dist.init_process_group(...)
> model = nn.Sequential(*[nn.Linear(256, 256) for _ in range(4)])
> for layer in model:
>     fully_shard(layer)            # unit of all-gather / free: one layer at a time
> fully_shard(model)                # root wrap for any leftover parameters
> opt = torch.optim.AdamW(model.parameters(), lr=1e-3)   # Adam state is allocated per shard only
>
> loss = model(torch.randn(8, 256)).pow(2).mean()        # (B, C): forward all-gathers each layer
> loss.backward()                                        # backward re-gathers, then reduce-scatters grads
> opt.step()
> print(model[0].weight.shape, model[0].weight.to_local().shape)   # (256, 256) global, (64, 256) local
> ```
> Wrapping granularity is the main knob: one unit per transformer block is standard. Wrapping only the root gathers the whole model at once and saves nothing at peak.

## Pitfalls

> [!PITFALL] Forgetting that ZeRO-1 and ZeRO-2 are "free"
> They cost no extra communication over DDP. If you are using DDP and memory is tight, ZeRO-1 is almost always the right first move.

> [!PITFALL] Using ZeRO-3 across a slow network with tiny per-GPU batches
> At very large scale the per-GPU batch shrinks below \( \pi/\beta \) and the all-gathers become exposed. Use **HSDP** (hybrid sharding): shard within a node or a group of nodes, replicate (DDP) across groups.

> [!PITFALL] Measuring memory with `nvidia-smi`
> The caching allocator holds freed blocks, so `nvidia-smi` shows reserved memory. Use `torch.cuda.max_memory_allocated()` and the memory snapshot tool (`torch.cuda.memory._record_memory_history`) to see what actually lives at the peak.

> [!DEEP] What experts know about sharded data parallelism
> - **Where the peak is.** Peak memory usually occurs at the start of the backward pass: all activations are stashed, the loss and logits are alive, and the first gradients are being produced. Logits for large vocabularies are often the single biggest tensor; fused or chunked cross-entropy kernels avoid materialising them in fp32.
> - **Mixed-precision policy is a sharding decision.** FSDP keeps sharded fp32 master parameters, all-gathers in bf16 (`MixedPrecisionPolicy(param_dtype=torch.bfloat16)`), and can reduce gradients in bf16 or fp32. Reducing in bf16 halves reduce-scatter traffic but sums \( N \) rounded values; many large runs reduce in fp32.
> - **ZeRO variants.** ZeRO-Offload and ZeRO-Infinity (2021) move optimizer state and even parameters to CPU memory or NVMe; useful for fine-tuning on few GPUs, rarely for pretraining. ZeRO++ (2023) quantises all-gathered weights to int8 and keeps a secondary copy of parameters within each node to cut cross-node traffic.
> - **FSDP1 vs FSDP2.** FSDP1 flattened every wrapped module's parameters into one `FlatParameter`, which made per-parameter features (freezing, different dtypes, optimizers that need full tensors) awkward. FSDP2 (introduced in PyTorch 2.4) shards each parameter along dim 0 as a `DTensor`, composes with tensor parallelism on the same `DeviceMesh`, and avoids `recordStream` memory surprises.
> - **The communication/compute condition generalises.** Every sharding scheme has a condition of the form "local work per byte communicated ≥ hardware FLOP/s per byte/s of link". For FSDP the local work is the per-GPU token count; for tensor parallelism it is the hidden size divided by the TP degree (next lesson).
> - **Optimizers change the bill.** Adam's two moments are what make \( K = 12 \). Adafactor, 8-bit Adam (bitsandbytes) and Muon-style optimizers reduce or change optimizer state; Muon also needs full matrices for its orthogonalisation step, which complicates ZeRO-style sharding.

> [!REMEMBER]
> - Mixed-precision Adam costs 16 bytes per parameter: 2 params + 2 grads + 12 optimizer (master, m, v).
> - ZeRO-1/2 shard optimizer state and gradients at no extra communication; ZeRO-3/FSDP shards parameters for ~1.5× DDP traffic.
> - Activations ≈ 34·s·b·h bytes per layer with FlashAttention; checkpointing cuts them to 2·s·b·h for ~33% more compute.

### Check yourself
- Why does ZeRO-1 not increase communication over DDP? :: DDP's all-reduce is a reduce-scatter plus an all-gather; ZeRO-1 does the same two collectives, just with the optimizer step in between on each GPU's shard.
- Per-GPU model-state memory for a 70B model with ZeRO-3 on 64 GPUs? :: 16 × 70e9 / 64 = 17.5 GB.
- What does activation checkpointing store, and what does it cost? :: Only each layer's input (about 2sbh bytes); the layer is re-run in backward, raising training compute from ~6Ψ to ~8Ψ FLOPs per token.
- What condition makes ZeRO-3 communication hideable? :: Tokens per GPU per step T ≥ π/β (achieved FLOP/s over per-GPU bus bandwidth), about a thousand-plus tokens on H100 clusters.
- What is HSDP and when do you use it? :: Shard parameters within a node or group, replicate across groups; use it when full-cluster all-gathers over the network would be exposed.

### Flashcards
- Mixed-precision Adam bytes per parameter :: 16: bf16 weights 2, bf16 grads 2, fp32 master 4, m 4, v 4.
- ZeRO stages :: 1 = shard optimizer state, 2 = + gradients, 3 = + parameters (FSDP).
- ZeRO-3 communication :: ~1.5× DDP: all-gather params in forward and backward, reduce-scatter grads.
- Activation memory per layer (Korthikanti 2022) :: \( sbh(34 + 5as/h) \) bytes in 16-bit; the 5as/h attention term vanishes with FlashAttention.
- Activation checkpointing cost :: +1 forward pass: ~8Ψ instead of 6Ψ FLOPs per token.
- FSDP overlap condition :: Per-GPU tokens per step \( T \ge \pi/\beta \).
- FSDP2 :: `fully_shard`: per-parameter dim-0 sharding with DTensor, composable with TP on a DeviceMesh.

# Tensor parallelism: Megatron's column and row splits
<!-- mins: 20 | tags: tensor parallel, megatron, sequence parallel, model parallel -->

> [!TLDR]
> Tensor parallelism (TP) splits every weight matrix of a layer across GPUs so each GPU does \( 1/t \) of every matmul. Megatron-LM (Shoeybi et al., 2019) found the split that needs only **one all-reduce per MLP and one per attention block** in the forward pass: split the first matrix by columns, the second by rows. TP cuts per-GPU weights, activations and latency, but it communicates every layer, so it lives inside the fast NVLink domain, typically with \( t \le 8 \).

> [!DEF] Tensor parallelism (TP)
> Splitting each weight matrix of a layer across several GPUs so that every GPU computes a slice of every matrix multiplication, with collectives combining the slices; all GPUs work on the same tokens at the same time.

> [!DEF] Column-parallel linear layer
> A linear layer whose weight matrix is split by output columns across GPUs, so each GPU produces a different slice of the output features and no communication is needed to compute them.

> [!DEF] Row-parallel linear layer
> A linear layer whose weight matrix is split by input rows across GPUs, so each GPU produces a full-size partial result and an all-reduce adds the partial results together.

> [!DEF] Sequence parallelism (Megatron)
> An addition to tensor parallelism that splits the layers between tensor-parallel regions (norms, dropout, residual adds) along the sequence dimension, so their activations are not duplicated on every GPU.

## The problem

Data parallelism and ZeRO split the **batch**; every GPU still runs the whole layer. That fails when:

- one layer's weights or activations are too big for one GPU even after ZeRO (huge hidden sizes, long sequences);
- you need lower **latency** per token at inference, which only splitting the work of each layer can give;
- the per-GPU batch would be too small for FSDP's communication to hide (the \( T \ge \pi/\beta \) condition from the previous lesson).

So you split inside the matmul. The question is how to split so that communication is rare.

## The intuition

A matmul \( Y = XA \) can be split two ways. Split \( A \) by **columns** and each GPU computes a slice of the output columns with no communication. Split \( A \) by **rows** (and \( X \) by matching columns) and each GPU computes a full-size **partial sum** that must be added up.

The Megatron trick is to chain them: column split first (outputs stay sharded, so an elementwise GELU can run locally on the shard), then row split, whose partial sums are added by one all-reduce.

```diagram
{"type":"flow","title":"Megatron MLP with t = 2: one all-reduce","gap":[180,90],"nodes":[
 {"id":"x","label":"X","sub":"replicated (T, h)","kind":"tensor","col":0,"row":0.5},
 {"id":"g0","label":"GPU0: GELU(X A₀) B₀","sub":"A₀: h × 4h/2","col":1,"row":0},
 {"id":"g1","label":"GPU1: GELU(X A₁) B₁","sub":"B₁: 4h/2 × h","col":1,"row":1},
 {"id":"ar","label":"Σ","kind":"op","col":2,"row":0.5,"hl":true},
 {"id":"y","label":"Y","sub":"(T, h) on both","kind":"tensor","col":2,"row":1.4}],
 "edges":[{"from":"x","to":"g0"},{"from":"x","to":"g1"},{"from":"g0","to":"ar","label":"partial"},{"from":"g1","to":"ar","label":"partial"},{"from":"ar","to":"y","label":"all-reduce","hl":true}],
 "caption":"A is split by columns, B by rows. The only communication is summing the two partial outputs."}
```

> [!ANALOGY]
> Two accountants split a ledger by columns: each totals different accounts with no need to talk. At the end-of-year summary, each has a partial balance sheet, and they add them once.

## How it works

### The MLP

With \( A = [A_1, \dots, A_t] \) split by columns and \( B = [B_1; \dots; B_t] \) split by rows:

$$
Y = \operatorname{GELU}(XA)\,B = \sum_{i=1}^{t} \operatorname{GELU}(X A_i)\, B_i
$$

Here \( X \) is the \( (T \times h) \) input on every GPU (\( T \) tokens, hidden size \( h \)), \( A_i \) is GPU \( i \)'s \( h \times 4h/t \) column slice, and \( B_i \) its \( 4h/t \times h \) row slice. The equality holds because GELU is elementwise: it acts on each column independently. Splitting \( A \) by rows instead would require \( \operatorname{GELU}(\sum_i X_i A_i) \), which is not \( \sum_i \operatorname{GELU}(X_i A_i) \), forcing an all-reduce **before** the GELU as well.

### Attention

Heads are independent, so split them: GPU \( i \) owns \( a/t \) heads, i.e. a column slice of \( W_Q, W_K, W_V \), and computes attention for its heads with no communication. The output projection \( W_O \) is split by rows, and one all-reduce sums the partial outputs. Same pattern, one all-reduce.

### Forward and backward: the f and g operators

Megatron names two conjugate operators. **f** is identity in forward and all-reduce in backward (placed where a replicated input enters a column-parallel matmul: each GPU's input gradient is partial). **g** is all-reduce in forward and identity in backward (after the row-parallel matmul). Per transformer layer: **2 all-reduces forward, 2 backward**, each of size \( T \times h \).

### Sequence parallelism: fixing the replicated parts

Between the TP regions sit LayerNorm, dropout and the residual add. Under plain TP these run on the full \( (T, h) \) tensor on every GPU: redundant compute and, worse, \( t \) copies of their activations. **Sequence parallelism** (Korthikanti et al., 2022) shards those regions along the sequence and replaces each all-reduce with a reduce-scatter (into sequence shards) followed later by an all-gather (back to full sequence before the next TP matmul). Same bytes, since all-reduce = reduce-scatter + all-gather, and activation memory per layer drops to about \( 34\,sbh/t \).

```diagram
{"type":"stack","title":"One layer with TP + sequence parallelism","layers":[
 {"label":"reduce-scatter → sequence shards","sub":"comm","tag":"out"},
 {"label":"MLP: column-parallel A, row-parallel B","sub":"h/t per GPU","hl":true},
 {"label":"all-gather ← sequence shards","sub":"comm"},
 {"label":"LayerNorm, dropout, residual","sub":"T/t tokens per GPU"},
 {"label":"reduce-scatter → sequence shards","sub":"comm"},
 {"label":"Attention: a/t heads per GPU","sub":"QKV column, W_O row","hl":true},
 {"label":"all-gather ← sequence shards","sub":"comm"},
 {"label":"LayerNorm on T/t tokens","sub":"","tag":"in"}],
 "caption":"Tensor-parallel regions alternate with sequence-parallel regions; nothing is ever fully replicated."}
```

### When does TP pay for itself?

Per layer and forward pass, each GPU does about \( 24\,T h^2 / t \) FLOPs (QKV, output projection and a 4h MLP; attention scores excluded) and moves about two all-reduces of \( 2Th \) bytes, roughly \( 8Th \) bytes for large \( t \). Compute hides communication when

$$
\frac{24\,T h^2}{t\,\pi} \;\ge\; \frac{8\,T h}{\beta}
\quad\Longleftrightarrow\quad
\frac{h}{t} \;\ge\; \frac{\pi}{3\beta}
$$

with \( \pi \) the peak FLOP/s and \( \beta \) the bus bandwidth. The token count cancels: TP is limited by how thin you slice the hidden dimension, not by batch. On H100 over NVLink (\( \beta \approx 450 \) GB/s) the right side is about 730; over a 50 GB/s NIC it is about 6,600. So \( h = 8192 \) allows \( t \approx 8 \) inside a node and essentially no TP across nodes. (*How to Scale Your Model* derives the same kind of condition for TPUs.)

## Worked example

**One Llama-70B-sized layer (\( h = 8192 \)), 8,192 tokens, TP = 8 on one H100 node** (bf16, approximate dense FLOP count):

1. FLOPs per layer: \( 24 \times 8192 \times 8192^2 \approx 13.2 \) TFLOP; per GPU 1.65 TFLOP: **1.67 ms** at peak, ~3 ms at a realistic 55%.
2. Each all-reduce is \( 2Th = 2 \times 8192 \times 8192 \) bytes = 134 MB; ring traffic per GPU \( 2 \cdot \tfrac{7}{8} \cdot 134 = 235 \) MB. Two all-reduces at ~450 GB/s: **1.04 ms**.
3. Ratio ≈ 1.6 at peak, consistent with \( (h/t)/730 = 1024/730 \approx 1.4 \). Communication is about a third of the layer time if nothing overlaps.

That is why production TP implementations overlap the collectives with the matmuls (splitting each GEMM into chunks and pipelining the communication, as in Transformer Engine's TP-comm-overlap and PyTorch's async TP), and why TP rarely goes beyond one NVLink domain.

## In code

> [!TRY] Column then row split in NumPy (tested: matches to 2e-14; the wrong split errs by ~42)
> ```python
> import numpy as np
>
> def gelu(x):
>     return 0.5 * x * (1 + np.tanh(0.7978845608 * (x + 0.044715 * x**3)))
>
> rng = np.random.default_rng(0)
> T, d, ff, tp = 8, 16, 64, 4
> X = rng.standard_normal((T, d))                # (T, d) replicated on every GPU
> W1 = rng.standard_normal((d, ff))              # (d, ff)
> W2 = rng.standard_normal((ff, d))              # (ff, d)
> reference = gelu(X @ W1) @ W2                  # (T, d) single-GPU answer
>
> W1_shards = np.split(W1, tp, axis=1)           # column parallel: (d, ff/tp) each
> W2_shards = np.split(W2, tp, axis=0)           # row parallel:    (ff/tp, d) each
> partials = [gelu(X @ W1_shards[i]) @ W2_shards[i] for i in range(tp)]   # (T, d) each, no comm
> Y = sum(partials)                              # the one all-reduce
> print("max |diff| =", np.abs(Y - reference).max())
>
> wrong = sum(gelu(X[:, s] @ W1[s]) for s in np.split(np.arange(d), tp)) @ W2   # row-split W1 first
> print("row-split-first error =", np.abs(wrong - reference).max())
> ```

> [!CODE] PyTorch DTensor tensor parallelism (tested on CPU, 4 gloo ranks)
> ```python
> import torch, torch.nn as nn
> from torch.distributed.device_mesh import init_device_mesh
> from torch.distributed.tensor.parallel import parallelize_module, ColwiseParallel, RowwiseParallel
>
> class MLP(nn.Module):
>     def __init__(self, d=64, ff=256):
>         super().__init__()
>         self.up, self.down = nn.Linear(d, ff, bias=False), nn.Linear(ff, d, bias=False)
>     def forward(self, x):                                  # (T, d)
>         return self.down(nn.functional.gelu(self.up(x)))   # (T, d)
>
> mesh = init_device_mesh("cuda", (8,), mesh_dim_names=("tp",))   # "cpu" + gloo also works for testing
> mlp = MLP()
> parallelize_module(mlp, mesh, {"up": ColwiseParallel(), "down": RowwiseParallel()})
> # up.weight (ff, d) is sharded on dim 0 -> local (ff/8, d); down.weight (d, ff) on dim 1 -> (d, ff/8)
> y = mlp(torch.randn(8, 64))                                # one all-reduce inside RowwiseParallel
> ```
> Note `nn.Linear` stores weights as (out, in), so "column-parallel" shards the weight's dim 0. For sequence parallelism, pass `SequenceParallel()` for the norms and `input_layouts`/`output_layouts` with `Shard(1)`.

## Pitfalls

> [!PITFALL] Stretching TP across nodes
> The \( h/t \ge \pi/(3\beta) \) condition fails by ~10× over InfiniBand. Cross-node model splitting is the job of pipeline parallelism, not TP.

> [!PITFALL] Forgetting that TP shrinks every matmul
> With \( t = 8 \) and \( h = 8192 \), each GPU's GEMMs have a 1,024-wide dimension. Small batches then make the GEMMs too small to reach peak, on top of the communication cost: TP efficiency falls faster than the formula suggests.

> [!PITFALL] Head counts that do not divide
> TP over attention needs the number of query heads, and for GQA the number of KV heads, divisible by \( t \). With 8 KV heads and \( t = 16 \), KV heads must be replicated, wasting memory and bandwidth at inference.

> [!DEEP] What experts know about tensor parallelism
> - **Inference is where TP shines.** At decode time the batch is small and latency matters: TP splits every weight read across \( t \) GPUs' HBM bandwidth, so per-token latency drops nearly by \( t \) until the all-reduce latency (a few to tens of µs per layer, twice per layer) dominates. Custom one-shot and two-shot all-reduce kernels over NVLink (as in TensorRT-LLM, vLLM and SGLang) exist because NCCL's latency for KB-sized messages was too high.
> - **Async TP / collective matmul.** Split the all-gather + GEMM into \( t \) pieces: while computing with the shard you have, receive the next one. PyTorch's async TP and the TPU "collective matmul" (described in *How to Scale Your Model*) hide most of the communication when each piece is still big enough to be compute-bound.
> - **2D and 3D TP.** Splitting both dimensions of the weight (Optimus, Tesseract, 2021) cuts per-GPU communication from \( O(Th) \) to \( O(Th/\sqrt{t}) \), but the bookkeeping is heavy; in practice large GPU runs cap TP at 8 and use other axes.
> - **Vocabulary parallelism.** The embedding and output head (a \( h \times V \) matrix with \( V \) ≈ 128k–256k) are split by vocabulary; the softmax cross-entropy is computed with all-reduces of the per-shard max and sum (the online-softmax merge again), so full logits are never gathered.
> - **Megatron's numbers.** Megatron-LM (2019) trained an 8.3B model with 8-way TP (and 64-way DP) on 512 V100s at 15.1 PFLOP/s, 76% scaling efficiency; the 2021 paper (Narayanan et al., SC21) combined TP, PP and DP to reach 502 PFLOP/s on 3,072 A100s for a 1T-parameter model, 52% of peak.

> [!REMEMBER]
> - Column-split the first matmul, row-split the second: one all-reduce per MLP and one per attention block per pass.
> - Sequence parallelism turns those all-reduces into reduce-scatter + all-gather and removes replicated activations.
> - TP is compute-bound only if \( h/t \gtrsim \pi/(3\beta) \): keep it inside NVLink, usually \( t \le 8 \).

### Check yourself
- Why must the first MLP matrix be split by columns rather than rows? :: Column splits keep outputs sharded by feature so the elementwise GELU can run locally; a row split yields partial sums that must be all-reduced before the nonlinearity.
- How many all-reduces does a Megatron transformer layer need in forward and backward? :: Two in forward (after attention and after MLP) and two in backward.
- What does sequence parallelism add to TP? :: It shards LayerNorm/dropout/residual regions along the sequence, replacing each all-reduce by reduce-scatter + all-gather, cutting activation memory by t at the same communication volume.
- Why is TP usually limited to one node? :: Its communication per layer scales with T·h while compute scales with T·h²/t, needing h/t ≥ π/(3β); with ~9× less bandwidth across nodes the condition fails.
- How does TP help decode latency? :: Each GPU reads only 1/t of the weights per token, so the memory-bound step time drops roughly by t, until all-reduce latency dominates.

### Flashcards
- Megatron MLP split :: First linear column-parallel, GELU local, second linear row-parallel, one all-reduce.
- Megatron attention split :: Heads split across GPUs (QKV column-parallel), output projection row-parallel, one all-reduce.
- f and g operators :: f: identity forward, all-reduce backward; g: all-reduce forward, identity backward.
- TP compute/communication condition :: \( h/t \ge \pi/(3\beta) \): ~730 on H100 NVLink, ~6,600 over a 400G NIC.
- Sequence parallelism (Korthikanti 2022) :: Shard non-TP regions along the sequence; all-reduce becomes reduce-scatter + all-gather; activations ÷ t.
- Megatron 2021 headline :: 1T parameters on 3,072 A100s at 502 PFLOP/s (52% of peak) with TP + PP + DP.

# Pipeline parallelism: GPipe, 1F1B, interleaving and the bubble
<!-- mins: 20 | tags: pipeline parallel, gpipe, 1f1b, bubble, zero bubble, dualpipe -->

> [!TLDR]
> Pipeline parallelism (PP) puts consecutive groups of layers on different GPUs and streams **micro-batches** through them like an assembly line. It communicates only activations at stage boundaries, point to point, so it works across slow inter-node links where tensor parallelism cannot. Its cost is the **bubble**: time at the start and end of each step when stages sit idle, a fraction \( \frac{p-1}{m+p-1} \) for \( p \) stages and \( m \) micro-batches. GPipe (2018) introduced micro-batching, 1F1B (PipeDream, 2019) bounded activation memory, and interleaving, zero-bubble and DualPipe schedules shrink the bubble further.

> [!DEF] Pipeline parallelism (PP)
> Splitting a model's layers into consecutive stages on different GPUs and passing activations from stage to stage, with several micro-batches in flight at once so that different stages work on different micro-batches at the same time.

> [!DEF] Micro-batch
> A small slice of a training step's batch that is processed as one unit through the model (or pipeline); gradients from all micro-batches of a step are accumulated before the single optimiser update.

> [!DEF] Pipeline bubble
> The idle time in a pipeline-parallel step when some stages have no work, while the pipeline fills at the start and drains at the end; with p stages and m micro-batches it is a fraction \( (p-1)/(m+p-1) \) of the step.

> [!DEF] One-forward-one-backward schedule (1F1B)
> A pipeline schedule in which, after a short warm-up, each stage alternates one micro-batch's forward pass with another's backward pass, so it never stores activations for more than about p micro-batches at once.

## The problem

A 70B model in bf16 is 140 GB of weights alone; with TP limited to one 8-GPU node, you still may need to split the model across nodes. TP across nodes fails the \( h/t \ge \pi/(3\beta) \) test by about 10×.

Splitting by **layers** instead needs far less communication: only the activation tensor at each stage boundary, once per micro-batch, forward and backward. The catch is sequential dependency: stage 2 cannot start a micro-batch until stage 1 has finished it.

## The intuition

> [!ANALOGY]
> A car assembly line with four stations. With one car, three stations always wait. Split the work into many cars (micro-batches) and every station is busy except while the line fills up in the morning and drains in the evening. Those fill and drain periods are the bubble.

```diagram
{"type":"timeline","title":"4 stages, 4 micro-batches: forward = 1 unit, backward = 2","width":440,"lanes":["GPU0","GPU1","GPU2","GPU3"],"max":21,"tick":3,"spans":[{"lane":"GPU0","start":0,"end":1,"label":"F1","kind":"work"},{"lane":"GPU0","start":1,"end":2,"label":"F2","kind":"work"},{"lane":"GPU0","start":2,"end":3,"label":"F3","kind":"work"},{"lane":"GPU0","start":3,"end":4,"label":"F4","kind":"work"},{"lane":"GPU0","start":4,"end":13,"label":"","kind":"bubble"},{"lane":"GPU0","start":13,"end":15,"label":"B4","kind":"comm"},{"lane":"GPU0","start":15,"end":17,"label":"B3","kind":"comm"},{"lane":"GPU0","start":17,"end":19,"label":"B2","kind":"comm"},{"lane":"GPU0","start":19,"end":21,"label":"B1","kind":"comm"},
{"lane":"GPU1","start":0,"end":1,"label":"","kind":"bubble"},{"lane":"GPU1","start":1,"end":2,"label":"F1","kind":"work"},{"lane":"GPU1","start":2,"end":3,"label":"F2","kind":"work"},{"lane":"GPU1","start":3,"end":4,"label":"F3","kind":"work"},{"lane":"GPU1","start":4,"end":5,"label":"F4","kind":"work"},{"lane":"GPU1","start":5,"end":11,"label":"","kind":"bubble"},{"lane":"GPU1","start":11,"end":13,"label":"B4","kind":"comm"},{"lane":"GPU1","start":13,"end":15,"label":"B3","kind":"comm"},{"lane":"GPU1","start":15,"end":17,"label":"B2","kind":"comm"},{"lane":"GPU1","start":17,"end":19,"label":"B1","kind":"comm"},{"lane":"GPU1","start":19,"end":21,"label":"","kind":"bubble"},{"lane":"GPU2","start":0,"end":2,"label":"","kind":"bubble"},{"lane":"GPU2","start":2,"end":3,"label":"F1","kind":"work"},{"lane":"GPU2","start":3,"end":4,"label":"F2","kind":"work"},{"lane":"GPU2","start":4,"end":5,"label":"F3","kind":"work"},{"lane":"GPU2","start":5,"end":6,"label":"F4","kind":"work"},{"lane":"GPU2","start":6,"end":9,"label":"","kind":"bubble"},{"lane":"GPU2","start":9,"end":11,"label":"B4","kind":"comm"},{"lane":"GPU2","start":11,"end":13,"label":"B3","kind":"comm"},{"lane":"GPU2","start":13,"end":15,"label":"B2","kind":"comm"},{"lane":"GPU2","start":15,"end":17,"label":"B1","kind":"comm"},{"lane":"GPU2","start":17,"end":21,"label":"","kind":"bubble"},{"lane":"GPU3","start":0,"end":3,"label":"","kind":"bubble"},{"lane":"GPU3","start":3,"end":4,"label":"F1","kind":"work"},{"lane":"GPU3","start":4,"end":5,"label":"F2","kind":"work"},{"lane":"GPU3","start":5,"end":6,"label":"F3","kind":"work"},{"lane":"GPU3","start":6,"end":7,"label":"F4","kind":"work"},{"lane":"GPU3","start":7,"end":9,"label":"B4","kind":"comm"},{"lane":"GPU3","start":9,"end":11,"label":"B3","kind":"comm"},{"lane":"GPU3","start":11,"end":13,"label":"B2","kind":"comm"},{"lane":"GPU3","start":13,"end":15,"label":"B1","kind":"comm"},{"lane":"GPU3","start":15,"end":21,"label":"","kind":"bubble"}],"steps":[{"spans":[{"lane":"GPU0","start":0,"end":1,"label":"F1","kind":"work"},{"lane":"GPU0","start":1,"end":2,"label":"F2","kind":"work"},{"lane":"GPU0","start":2,"end":3,"label":"F3","kind":"work"},{"lane":"GPU0","start":3,"end":4,"label":"F4","kind":"work"},{"lane":"GPU0","start":4,"end":13,"label":"","kind":"bubble"},{"lane":"GPU0","start":13,"end":15,"label":"B4","kind":"comm"},{"lane":"GPU0","start":15,"end":17,"label":"B3","kind":"comm"},{"lane":"GPU0","start":17,"end":19,"label":"B2","kind":"comm"},{"lane":"GPU0","start":19,"end":21,"label":"B1","kind":"comm"},{"lane":"GPU1","start":0,"end":1,"label":"","kind":"bubble"},{"lane":"GPU1","start":1,"end":2,"label":"F1","kind":"work"},{"lane":"GPU1","start":2,"end":3,"label":"F2","kind":"work"},{"lane":"GPU1","start":3,"end":4,"label":"F3","kind":"work"},{"lane":"GPU1","start":4,"end":5,"label":"F4","kind":"work"},{"lane":"GPU1","start":5,"end":11,"label":"","kind":"bubble"},{"lane":"GPU1","start":11,"end":13,"label":"B4","kind":"comm"},{"lane":"GPU1","start":13,"end":15,"label":"B3","kind":"comm"},{"lane":"GPU1","start":15,"end":17,"label":"B2","kind":"comm"},{"lane":"GPU1","start":17,"end":19,"label":"B1","kind":"comm"},{"lane":"GPU1","start":19,"end":21,"label":"","kind":"bubble"},{"lane":"GPU2","start":0,"end":2,"label":"","kind":"bubble"},{"lane":"GPU2","start":2,"end":3,"label":"F1","kind":"work"},{"lane":"GPU2","start":3,"end":4,"label":"F2","kind":"work"},{"lane":"GPU2","start":4,"end":5,"label":"F3","kind":"work"},{"lane":"GPU2","start":5,"end":6,"label":"F4","kind":"work"},{"lane":"GPU2","start":6,"end":9,"label":"","kind":"bubble"},{"lane":"GPU2","start":9,"end":11,"label":"B4","kind":"comm"},{"lane":"GPU2","start":11,"end":13,"label":"B3","kind":"comm"},{"lane":"GPU2","start":13,"end":15,"label":"B2","kind":"comm"},{"lane":"GPU2","start":15,"end":17,"label":"B1","kind":"comm"},{"lane":"GPU2","start":17,"end":21,"label":"","kind":"bubble"},{"lane":"GPU3","start":0,"end":3,"label":"","kind":"bubble"},{"lane":"GPU3","start":3,"end":4,"label":"F1","kind":"work"},{"lane":"GPU3","start":4,"end":5,"label":"F2","kind":"work"},{"lane":"GPU3","start":5,"end":6,"label":"F3","kind":"work"},{"lane":"GPU3","start":6,"end":7,"label":"F4","kind":"work"},{"lane":"GPU3","start":7,"end":9,"label":"B4","kind":"comm"},{"lane":"GPU3","start":9,"end":11,"label":"B3","kind":"comm"},{"lane":"GPU3","start":11,"end":13,"label":"B2","kind":"comm"},{"lane":"GPU3","start":13,"end":15,"label":"B1","kind":"comm"},{"lane":"GPU3","start":15,"end":21,"label":"","kind":"bubble"}],"note":"GPipe: all forwards, then all backwards. Each GPU is busy 12 of 21 units: bubble = (p-1)/(m+p-1) = 3/7 = 43%. Every stage stashes all 4 micro-batches' activations."},{"spans":[{"lane":"GPU0","start":0,"end":1,"label":"F1","kind":"work"},{"lane":"GPU0","start":1,"end":2,"label":"F2","kind":"work"},{"lane":"GPU0","start":2,"end":3,"label":"F3","kind":"work"},{"lane":"GPU0","start":3,"end":4,"label":"F4","kind":"work"},{"lane":"GPU0","start":4,"end":10,"label":"","kind":"bubble"},{"lane":"GPU0","start":10,"end":12,"label":"B1","kind":"comm"},{"lane":"GPU0","start":12,"end":13,"label":"","kind":"bubble"},{"lane":"GPU0","start":13,"end":15,"label":"B2","kind":"comm"},{"lane":"GPU0","start":15,"end":16,"label":"","kind":"bubble"},{"lane":"GPU0","start":16,"end":18,"label":"B3","kind":"comm"},{"lane":"GPU0","start":18,"end":19,"label":"","kind":"bubble"},{"lane":"GPU0","start":19,"end":21,"label":"B4","kind":"comm"},{"lane":"GPU1","start":0,"end":1,"label":"","kind":"bubble"},{"lane":"GPU1","start":1,"end":2,"label":"F1","kind":"work"},{"lane":"GPU1","start":2,"end":3,"label":"F2","kind":"work"},{"lane":"GPU1","start":3,"end":4,"label":"F3","kind":"work"},{"lane":"GPU1","start":4,"end":8,"label":"","kind":"bubble"},{"lane":"GPU1","start":8,"end":10,"label":"B1","kind":"comm"},{"lane":"GPU1","start":10,"end":11,"label":"F4","kind":"work"},{"lane":"GPU1","start":11,"end":13,"label":"B2","kind":"comm"},{"lane":"GPU1","start":13,"end":14,"label":"","kind":"bubble"},{"lane":"GPU1","start":14,"end":16,"label":"B3","kind":"comm"},{"lane":"GPU1","start":16,"end":17,"label":"","kind":"bubble"},{"lane":"GPU1","start":17,"end":19,"label":"B4","kind":"comm"},{"lane":"GPU1","start":19,"end":21,"label":"","kind":"bubble"},{"lane":"GPU2","start":0,"end":2,"label":"","kind":"bubble"},{"lane":"GPU2","start":2,"end":3,"label":"F1","kind":"work"},{"lane":"GPU2","start":3,"end":4,"label":"F2","kind":"work"},{"lane":"GPU2","start":4,"end":6,"label":"","kind":"bubble"},{"lane":"GPU2","start":6,"end":8,"label":"B1","kind":"comm"},{"lane":"GPU2","start":8,"end":9,"label":"F3","kind":"work"},{"lane":"GPU2","start":9,"end":11,"label":"B2","kind":"comm"},{"lane":"GPU2","start":11,"end":12,"label":"F4","kind":"work"},{"lane":"GPU2","start":12,"end":14,"label":"B3","kind":"comm"},{"lane":"GPU2","start":14,"end":15,"label":"","kind":"bubble"},{"lane":"GPU2","start":15,"end":17,"label":"B4","kind":"comm"},{"lane":"GPU2","start":17,"end":21,"label":"","kind":"bubble"},{"lane":"GPU3","start":0,"end":3,"label":"","kind":"bubble"},{"lane":"GPU3","start":3,"end":4,"label":"F1","kind":"work"},{"lane":"GPU3","start":4,"end":6,"label":"B1","kind":"comm"},{"lane":"GPU3","start":6,"end":7,"label":"F2","kind":"work"},{"lane":"GPU3","start":7,"end":9,"label":"B2","kind":"comm"},{"lane":"GPU3","start":9,"end":10,"label":"F3","kind":"work"},{"lane":"GPU3","start":10,"end":12,"label":"B3","kind":"comm"},{"lane":"GPU3","start":12,"end":13,"label":"F4","kind":"work"},{"lane":"GPU3","start":13,"end":15,"label":"B4","kind":"comm"},{"lane":"GPU3","start":15,"end":21,"label":"","kind":"bubble"}],"note":"1F1B: after p-1-s warm-up forwards, each stage alternates one forward, one backward. Same 21 units and same 43% bubble, but a stage never holds more than p = 4 micro-batches, however large m gets."}],"caption":"Bubbles shrink only by raising m (more micro-batches) or by interleaving; 1F1B fixes memory, not the bubble."}
```

## How it works

### GPipe: micro-batches and the bubble

GPipe (Huang et al., *GPipe: Efficient Training of Giant Neural Networks using Pipeline Parallelism*, 2018) splits the global batch into \( m \) micro-batches, runs all forwards through the \( p \) stages, then all backwards, and accumulates gradients so the update is identical to a non-pipelined step. If each stage takes \( t_f + t_b \) per micro-batch, the step takes \( (m + p - 1)(t_f + t_b) \) instead of the ideal \( m(t_f + t_b) \):

$$
\text{bubble fraction} = \frac{p-1}{m+p-1} \qquad\text{(idle time / total time)}
$$

Here \( p \) is the number of pipeline stages and \( m \) the number of micro-batches per step. Making \( m \gg p \) makes the bubble small, but GPipe stashes activations for all \( m \) micro-batches at once, so memory grows with \( m \).

### 1F1B: same bubble, bounded memory

PipeDream-Flush's **one-forward-one-backward** schedule (Narayanan et al., 2019; used by Megatron) lets stage \( s \) run \( p - 1 - s \) warm-up forwards, then alternate one forward with one backward. Each backward frees a micro-batch's activations as soon as possible, so a stage holds at most \( p \) micro-batches regardless of \( m \). The bubble is unchanged; the memory problem is solved, so you can now raise \( m \).

### Interleaved 1F1B: smaller bubble, more messages

Megatron's 2021 paper gives each GPU \( v \) non-contiguous chunks of layers (GPU 0 gets layers 1–5 and 41–45, and so on). A micro-batch visits each GPU \( v \) times, each visit \( v \) times shorter, so the fill and drain shrink by \( v \):

$$
\text{bubble fraction} \approx \frac{p-1}{v\,m + p - 1}
$$

at the cost of \( v \) times more point-to-point messages.

### Zero bubble and DualPipe

- **Zero Bubble Pipeline Parallelism** (Qi et al., 2023): split each backward into **B** (gradient w.r.t. the input, needed by the previous stage right away) and **W** (gradient w.r.t. the weights, needed only at the optimizer step). Delaying W fills the bubbles; with the right schedule the bubble approaches zero at the cost of some extra memory.
- **DualPipe** (DeepSeek-V3, 2024): feed micro-batches from both ends of the pipeline at once and overlap one micro-batch's computation with another's expert-parallel all-to-all, because DeepSeek-V3's cross-node expert traffic was about as long as its compute.

### What is communicated

Each stage boundary sends one activation tensor of \( b \cdot s \cdot h \) values per micro-batch forward and one gradient of the same size backward, point to point. That is tiny compared with TP's per-layer all-reduces, which is why PP is the axis that crosses nodes.

## Worked example

**70B model, 80 layers, \( h = 8192 \), \( p = 8 \) stages of 10 layers, micro-batch of 1 sequence of 8,192 tokens.**

1. With \( m = 32 \) micro-batches per step: bubble \( = 7/(32+7) \approx 18\% \).
2. Interleaved with \( v = 5 \) (2 layers per chunk): \( 7/(160 + 7) \approx 4.2\% \).
3. Boundary traffic: \( 8192 \times 8192 \times 2 \) bytes = 134 MB per micro-batch per direction. Over a 50 GB/s NIC: ~2.7 ms.
4. Compute per stage per micro-batch (forward, no TP): \( 10 \times 24 \times 8192 \times 8192^2 \approx 132 \) TFLOP, ~270 ms at 50% of 989 TFLOP/s. Point-to-point traffic is ~1% of compute even across nodes. With \( v = 5 \) it is 5× more messages, still small.
5. But \( m = 32 \) micro-batches × 8,192 tokens = 262k tokens per pipeline replica per step. The pipeline needs **many micro-batches**, which competes with data parallelism for the global batch: this tension shapes every 3D-parallel plan (two lessons ahead).

## In code

> [!TRY] Pipeline schedule simulator (tested): GPipe vs 1F1B
> ```python
> def simulate(p, m, schedule, tf=1, tb=2):
>     """Event-driven pipeline: returns makespan, bubble fraction, peak stashed micro-batches."""
>     ops = []
>     for s in range(p):
>         if schedule == "gpipe":                     # all forwards, then all backwards
>             seq = [("F", i) for i in range(m)] + [("B", i) for i in reversed(range(m))]
>         else:                                       # 1F1B: warm-up forwards, then alternate
>             warm = min(p - s - 1, m)
>             seq = [("F", i) for i in range(warm)]
>             f, b = warm, 0
>             while b < m:
>                 if f < m:
>                     seq.append(("F", f)); f += 1
>                 seq.append(("B", b)); b += 1
>         ops.append(seq)
>     done, clock, idx, live, peak = {}, [0] * p, [0] * p, [0] * p, [0] * p
>     while any(idx[s] < len(ops[s]) for s in range(p)):
>         for s in range(p):
>             if idx[s] == len(ops[s]):
>                 continue
>             kind, mb = ops[s][idx[s]]
>             dep = ("F", s - 1, mb) if kind == "F" else (("B", s + 1, mb) if s < p - 1 else ("F", s, mb))
>             if kind == "F" and s == 0:
>                 dep = None
>             if dep is not None and dep not in done:
>                 continue                            # wait for the neighbouring stage
>             start = max(clock[s], done.get(dep, 0))
>             clock[s] = start + (tf if kind == "F" else tb)
>             done[(kind, s, mb)] = clock[s]
>             live[s] += 1 if kind == "F" else -1     # activations stashed until the backward
>             peak[s] = max(peak[s], live[s])
>             idx[s] += 1
>     makespan = max(clock)
>     return makespan, 1 - m * (tf + tb) / makespan, max(peak)
>
> for sched in ("gpipe", "1f1b"):
>     for m in (4, 16):
>         T, bubble, peak = simulate(4, m, sched)
>         print(f"{sched:5s} m={m:2d}: time={T}  bubble={bubble:.0%}  peak stash={peak}")
> # gpipe m=4: 21, 43%, 4 | gpipe m=16: 57, 16%, 16 | 1f1b m=4: 21, 43%, 4 | 1f1b m=16: 57, 16%, 4
> ```
> Extend it with a `W` op that can be deferred (zero-bubble) and watch the bubble fall.

> [!CODE] PyTorch's pipelining API (sketch; one process per stage on GPUs)
> ```python
> import torch
> from torch.distributed.pipelining import pipeline, SplitPoint, Schedule1F1B
>
> # model: an nn.Module whose blocks live in model.layers; x: one micro-batch (b, s) of token ids
> pipe = pipeline(model, mb_args=(x,), split_spec={f"layers.{i * 10}": SplitPoint.BEGINNING for i in range(1, 8)})
> stage = pipe.build_stage(rank, device=torch.device("cuda", rank))   # this rank's 10 layers
> schedule = Schedule1F1B(stage, n_microbatches=32, loss_fn=loss_fn)
> if rank == 0:
>     schedule.step(global_batch)          # rank 0 feeds inputs; the batch is split into 32 micro-batches
> elif rank == 7:
>     schedule.step(target=labels)         # the last rank computes the loss
> else:
>     schedule.step()
> ```
> Not run here (needs 8 GPUs). Megatron-Core, DeepSpeed and TorchTitan expose the same schedules with `pipeline_model_parallel_size` and `virtual_pipeline_model_parallel_size` knobs.

## Pitfalls

> [!PITFALL] Unbalanced stages
> The pipeline runs at the speed of its slowest stage. The first stage also holds the embedding and the last holds the output head and loss (a 128k-vocabulary matmul is like several layers): give those stages fewer transformer layers.

> [!PITFALL] Assuming 1F1B shrinks the bubble
> It does not. It bounds activation memory to \( p \) micro-batches, which lets you raise \( m \), and that is what shrinks the bubble.

> [!PITFALL] Using PP for inference latency
> Pipelining improves throughput, not the latency of a single request: a token still passes through every stage in sequence. For latency, use TP.

> [!DEEP] What experts know about pipelines
> - **The bubble formula assumes equal stages and free communication.** Real pipelines add point-to-point latency at each hop and suffer from the slowest stage; measure per-stage timing in a trace rather than trusting the formula.
> - **Memory asymmetry under 1F1B.** Stage 0 stashes \( p \) micro-batches, the last stage only 1. Some schedules rebalance by recomputing activations only on early stages or by giving early stages fewer layers.
> - **Zero bubble's costs.** Deferring W means holding the activations and output gradients W needs, and the optimizer step must wait for all W ops; ZB-V and related schedules trade memory against bubble explicitly. Synchronisation for gradient clipping and NaN checks across stages also needs care, since it introduces a global dependency.
> - **Cross-node all-to-all changed the design.** DeepSeek-V3's DualPipe exists because MoE dispatch/combine made communication as long as compute; the schedule's real goal is overlapping one micro-batch's all-to-all with another's computation, and reducing the bubble is a bonus.
> - **PP and data parallelism trade the same batch.** Global batch \( = \) DP degree × \( m \) × micro-batch size. Bigger \( m \) means a smaller bubble but forces smaller DP or a bigger global batch; past the critical batch size, bigger batches waste tokens. Llama 3 (2024) reported tuning its schedule to allow flexible \( m \) and to balance the first and last stages.
> - **Asynchronous pipelines** (PipeDream's weight stashing, 2019) remove the flush at the end of each step but make updates use stale weights; large-scale LLM training stays synchronous for reproducibility.

> [!REMEMBER]
> - Bubble fraction \( = (p-1)/(m+p-1) \); shrink it with more micro-batches or interleaving (\( \approx (p-1)/(vm+p-1) \)).
> - 1F1B keeps the bubble but caps stashed activations at \( p \) micro-batches.
> - PP sends only boundary activations point to point, so it is the parallelism axis that crosses slow links.

### Check yourself
- What is the GPipe bubble fraction for p = 8 and m = 32? :: (8−1)/(32+8−1) = 7/39 ≈ 18%.
- What does 1F1B improve over GPipe? :: Peak activation memory: at most p micro-batches stashed per stage instead of m; the bubble is the same.
- How does interleaving reduce the bubble, and what does it cost? :: Each GPU holds v smaller chunks, so fill and drain are v times shorter; it costs v times more point-to-point messages.
- What is the key idea of zero-bubble pipelines? :: Split backward into input-gradient (B, urgent) and weight-gradient (W, deferrable) work and schedule W into the bubbles.
- Why can PP cross nodes when TP cannot? :: PP sends one activation tensor per micro-batch per boundary, point to point; TP all-reduces activations twice per layer per pass.

### Flashcards
- Pipeline bubble fraction :: \( (p-1)/(m+p-1) \) for p stages and m micro-batches.
- Interleaved 1F1B bubble :: \( \approx (p-1)/(vm+p-1) \) with v chunks per GPU; v× more p2p messages.
- 1F1B :: Warm up with p−1−s forwards, then alternate F and B; at most p micro-batches stashed.
- GPipe (Huang et al., 2018) :: Micro-batching with synchronous gradient accumulation; stashes all m micro-batches.
- Zero Bubble PP (Qi et al., 2023) :: Split backward into B and W; defer W to fill bubbles.
- DualPipe (DeepSeek-V3, 2024) :: Bidirectional pipeline that overlaps computation with MoE all-to-all.

# Sequence and context parallelism: ring attention, Ulysses and long context
<!-- mins: 18 | tags: context parallel, ring attention, ulysses, long context, sequence parallel -->

> [!TLDR]
> At 128k+ tokens a single sequence's activations no longer fit on one GPU, and attention's \( O(s^2) \) FLOPs dominate the step. **Context parallelism** (CP) splits the sequence itself across GPUs for every operation. Per-token ops (MLP, norms) need no communication; attention does, and there are three ways to supply it: **ring attention** (rotate K/V blocks around a ring, merge with online softmax), **Ulysses** (all-to-all from sequence shards to head shards and back), and **all-gather K/V** (cheap with grouped-query attention, used by Llama 3).

> [!DEF] Context parallelism (CP)
> Splitting a single long sequence across GPUs, each holding a contiguous (or interleaved) chunk of tokens for every layer; only attention needs communication, because it is the one operation that mixes information across tokens.

> [!DEF] Ring attention
> A context-parallel attention algorithm in which each GPU keeps its own chunk of queries while the key/value chunks are passed around a ring of GPUs; partial results are combined with the online-softmax rule, giving exact attention.

> [!DEF] DeepSpeed-Ulysses
> A context-parallel attention method that uses an all-to-all to switch each GPU from holding all heads for part of the sequence to holding the whole sequence for a subset of heads, runs ordinary attention locally, then switches back.

> [!DEF] Zig-zag chunking
> A way of assigning sequence chunks to GPUs for causal attention: cut the sequence into 2n chunks and give GPU r chunk r and chunk 2n−1−r, pairing a cheap early chunk with an expensive late one so every GPU gets equal work.

## The problem

Megatron's sequence parallelism (previous lessons) shards only the LayerNorm/dropout regions; inside attention every TP rank still sees the full sequence. At 131,072 tokens and \( h = 8192 \), one layer's stored activations are about \( 34 \times 131072 \times 8192 \approx 36 \) GB even with FlashAttention: impossible to hold for 80 layers.

FLOPs shift too. Per token, training costs roughly \( 6N \) FLOPs for the weights plus about \( 12\,L\,h\,s \) for attention scores (\( L \) layers, hidden size \( h \), context \( s \), before causal savings). For a 70B model at \( s = 131{,}072 \): \( 6N = 0.42 \) TFLOP, attention \( \approx 1.03 \) TFLOP. Attention is now the majority of the work, and it is the one op that mixes tokens.

## The intuition

Split the sequence into \( n \) chunks, one per GPU. Queries stay home; keys and values travel. Each GPU computes attention of its queries against whichever K/V chunk it currently holds, then passes that chunk along, exactly like the ring all-reduce passes gradient chunks. The online-softmax merge from the FlashAttention lesson makes the order irrelevant.

```diagram
{"type":"matrix","title":"Ring attention: GPU r owns query chunk Qr; K/V chunks rotate","rows":["GPU0 (Q0)","GPU1 (Q1)","GPU2 (Q2)","GPU3 (Q3)"],"cols":["KV0","KV1","KV2","KV3"],"values":[["now","?","?","?"],["?","now","?","?"],["?","?","now","?"],["?","?","?","now"]],"hl":[[0,0],[1,1],[2,2],[3,3]],"steps":[{"values":[["now","?","?","?"],["?","now","?","?"],["?","?","now","?"],["?","?","?","now"]],"hl":[[0,0],[1,1],[2,2],[3,3]],"note":"Step 1: each GPU computes its own Q chunk against the K/V chunk it already holds, and at the same time sends that K/V chunk to its right neighbour."},{"values":[["done","?","?","now"],["now","done","?","?"],["?","now","done","?"],["?","?","now","done"]],"hl":[[0,3],[1,0],[2,1],[3,2]],"note":"Step 2: every GPU now holds its left neighbour's K/V chunk. Fold it into the running (max, denominator, output) with the online-softmax rule."},{"values":[["done","?","now","done"],["done","done","?","now"],["now","done","done","?"],["?","now","done","done"]],"hl":[[0,2],[1,3],[2,0],[3,1]],"note":"Step 3: K/V keeps circulating. Compute on one chunk overlaps the transfer of the next, so communication is hidden if a chunk's compute is longer than its transfer."},{"values":[["done","now","done","done"],["done","done","now","done"],["done","done","done","now"],["now","done","done","done"]],"hl":[[0,1],[1,2],[2,3],[3,0]],"note":"Step 4: after n steps every Q chunk has met every K/V chunk. Normalise and done: exact attention, and no GPU ever held more than 2 K/V chunks."}]}
```

> [!ANALOGY]
> A speed-dating evening. Each table (GPU) keeps its own guests (queries); the visitors (K/V chunks) move one table to the right every round. After \( n \) rounds everyone has met everyone, and nobody had to fit the whole room at one table.

## How it works

### Ring attention

Ring attention (Liu, Zaharia and Abbeel, *Ring Attention with Blockwise Transformers for Near-Infinite Context*, 2023): with \( n \) devices and chunk length \( c = s/n \), each device holds \( Q_r, K_r, V_r \). For \( n \) steps: compute blockwise attention of \( Q_r \) against the held \( (K, V) \), update \( (m, l, \tilde{O}) \), and send \( (K, V) \) to the next device while receiving the previous one's. Memory per device is \( O(c) \), and the result is exact.

**When is the transfer hidden?** Per step, a device does \( 4c^2 h \) FLOPs (two matmuls over all heads) and sends \( 2\,c\,h_{kv} \) values of K and V (\( 4\,c\,h_{kv} \) bytes in bf16), where \( h_{kv} \) is the total K/V width (\( h \) for standard multi-head attention, less with GQA). Overlap needs

$$
\frac{4c^2 h}{\pi} \ge \frac{4\,c\,h_{kv}}{\beta}
\quad\Longleftrightarrow\quad
c \;\ge\; \frac{\pi}{\beta}\cdot\frac{h_{kv}}{h}
$$

with \( \pi \) the FLOP/s and \( \beta \) the link bandwidth. For H100 over a 400G NIC, \( \pi/\beta \approx 20{,}000 \); with 8 KV heads out of 64 (\( h_{kv}/h = 1/8 \)), chunks of ~2,500 tokens or more hide the ring even across nodes.

### Causal load balance: zig-zag

With causal masking, the GPU holding the last chunk attends to everything and the GPU with the first chunk to almost nothing. Fix: cut the sequence into \( 2n \) chunks and give GPU \( r \) chunks \( r \) and \( 2n-1-r \), pairing a cheap early chunk with an expensive late one.

```diagram
{"type":"bars","title":"Causal attention work per GPU (n = 4, units of chunk pairs)","items":[
 {"label":"contiguous: GPU0","value":2},{"label":"contiguous: GPU3","value":14},
 {"label":"zig-zag: every GPU","value":8,"hl":true}],
 "caption":"Contiguous chunks make the last GPU do 7× the work of the first; zig-zag makes all equal (8, 8, 8, 8)."}
```

### DeepSpeed-Ulysses: switch to head parallelism for attention

Ulysses (Jacobs et al., 2023) does an **all-to-all** before attention: each GPU trades its sequence shard of all heads for the full sequence of \( a/n \) heads. Attention then runs locally with any kernel (FlashAttention as is), and a second all-to-all switches back. Per-GPU traffic is \( O(s\,h/n) \), constant as you scale \( n \) with \( s \), but \( n \) cannot exceed the number of heads (KV heads, with GQA, unless they are replicated).

### All-gather K/V (Llama 3)

> [!DEF] Grouped-query attention (GQA)
> An attention variant in which several query heads share one key head and one value head, so far fewer keys and values must be stored and moved per token, with quality close to full multi-head attention.
> *Example:* Llama 3 70B has 64 query heads but 8 key/value heads.

With GQA, K and V are small (Llama 3 70B: 8 KV heads × 128 = 1,024 wide vs \( h = 8192 \)), so simply **all-gathering** K and V for each layer costs little. Llama 3 (Meta, *The Llama 3 Herd of Models*, 2024) does this with zig-zag chunks, accepting exposed communication because it is small relative to long-context attention compute; it also handles document masks that ring schedules find awkward.

| Method | Communication | Limit | Kernel |
|---|---|---|---|
| Ring attention | p2p, K/V chunks, overlapped | chunk long enough to hide transfer | blockwise, custom merge |
| Ulysses | 2 all-to-alls of Q/K/V/O | \( n \le \) number of heads | any attention kernel |
| All-gather K/V | all-gather K,V per layer | memory for full K,V | any, masks easy |

## Worked example

**Llama 3 405B long-context stage**: 16,384 H100s, TP 8, CP 16, PP 16, DP 8, sequence 131,072, reported MFU 38% (vs 41% at 8k context with CP 1).

Per CP rank: \( c = 131072/16 = 8192 \) tokens. For a 70B-shaped layer (\( h = 8192 \), \( h_{kv} = 1024 \)):

1. Attention FLOPs per ring step: \( 4 \times 8192^2 \times 8192 \approx 2.2 \) TFLOP, about 2.2 ms at peak (TP splits both compute and K/V by 8, so the ratio is unchanged).
2. K/V chunk to move: \( 2 \times 8192 \times 1024 \times 2 \) bytes = 33.5 MB: 0.67 ms at 50 GB/s.
3. Compute ≥ transfer by ~3×: ring attention hides cross-node communication at this chunk size. Halve the chunk to 4k and the margin drops to ~1.6×; with full multi-head K/V (\( h_{kv} = h \)) it would already be exposed.

## In code

> [!TRY] Ring attention in NumPy (tested: max error 6e-16 against full attention)
> ```python
> import numpy as np
>
> def full_attention(Q, K, V):
>     S = Q @ K.T / np.sqrt(Q.shape[1])
>     P = np.exp(S - S.max(axis=1, keepdims=True))
>     return (P / P.sum(axis=1, keepdims=True)) @ V
>
> def ring_attention(Q, K, V, n_dev):
>     d = Q.shape[1]
>     Qs, Ks, Vs = (np.array_split(t, n_dev) for t in (Q, K, V))   # device r owns chunk r
>     m = [np.full(len(q), -np.inf) for q in Qs]
>     l = [np.zeros(len(q)) for q in Qs]
>     acc = [np.zeros_like(q) for q in Qs]
>     kv = list(zip(Ks, Vs))                     # kv[r] = K/V chunk currently held by device r
>     for step in range(n_dev):
>         for r in range(n_dev):                 # all devices compute in parallel
>             k, v = kv[r]
>             s = Qs[r] @ k.T / np.sqrt(d)       # (c, c) scores against the visiting chunk
>             m_new = np.maximum(m[r], s.max(axis=1))
>             p = np.exp(s - m_new[:, None])
>             corr = np.exp(m[r] - m_new)        # online-softmax rescale
>             l[r] = l[r] * corr + p.sum(axis=1)
>             acc[r] = acc[r] * corr[:, None] + p @ v
>             m[r] = m_new
>         kv = [kv[(r - 1) % n_dev] for r in range(n_dev)]   # pass K/V to the right neighbour
>     return np.concatenate([a / li[:, None] for a, li in zip(acc, l)])
>
> rng = np.random.default_rng(0)
> Q, K, V = (rng.standard_normal((64, 16)) for _ in range(3))
> print("max |diff| =", np.abs(ring_attention(Q, K, V, n_dev=4) - full_attention(Q, K, V)).max())
> ```
> Add a causal mask with zig-zag chunk assignment and count tile pairs per device: contiguous gives 2, 6, 10, 14; zig-zag gives 8, 8, 8, 8.

> [!CODE] Where context parallelism lives in practice
> ```python
> # TorchTitan / PyTorch experimental CP: shard buffers along the sequence dim, SDPA becomes ring attention
> from torch.distributed.tensor.experimental import context_parallel
> with context_parallel(cp_mesh, buffers=[tokens, labels, rope_cache], buffer_seq_dims=[1, 1, 0]):
>     loss = model(tokens, labels)     # every F.scaled_dot_product_attention inside runs as ring attention
> # Megatron-Core: --context-parallel-size 16 (ring via Transformer Engine); DeepSpeed: Ulysses all-to-all
> ```
> Sketch, not run here: it needs a CUDA mesh. The API is experimental and its arguments change between releases.

## Pitfalls

> [!PITFALL] Forgetting position information
> When a GPU holds tokens 40,960–49,151, its RoPE angles must use those absolute positions, and with zig-zag the two chunks are far apart. Shard the position ids (or the RoPE cache) along with the tokens.

> [!PITFALL] Document masks in packed sequences
> Long-context training packs many documents into one sequence with a block-diagonal mask. A naive ring visits K/V chunks that are entirely masked, wasting steps; all-gather or mask-aware schedules skip them.

> [!PITFALL] Using CP when the context is short
> Below the \( c \ge (\pi/\beta)(h_{kv}/h) \) threshold, ring steps are communication-bound. At 4k–8k contexts, use TP's sequence parallelism and leave CP at 1.

> [!DEEP] What experts know about long-context parallelism
> - **CP composes with everything.** CP shards tokens; weights are replicated across CP ranks, so FSDP usually shards over the combined DP × CP group to avoid storing them \( n \) times.
> - **Ulysses + ring hybrids.** USP (unified sequence parallelism, 2024) runs Ulysses within a node (fast all-to-all, up to the head count) and ring attention across nodes, combining Ulysses' kernel freedom with ring's unlimited scaling.
> - **Inference uses it too.** Prefill of a 1M-token prompt is a training-shaped forward pass; serving systems apply CP to prefill so time-to-first-token scales down with GPUs. Decode with a huge KV cache instead splits the KV cache across GPUs and merges partial softmax states (Flash-Decoding across devices).
> - **The backward ring.** The backward pass needs \( dK, dV \) for each chunk to be accumulated where that chunk lives, so gradients for K/V travel around the ring too: twice the forward's traffic, and the overlap condition must hold for it as well.
> - **Striped attention** (Brandon et al., 2023) assigns tokens round-robin (token \( i \) to device \( i \bmod n \)) for causal balance; zig-zag achieves the same with contiguous chunks that suit FlashAttention's tiling better.

> [!REMEMBER]
> - CP splits the sequence for every op; only attention communicates.
> - Ring attention rotates K/V and merges with online softmax; it hides when chunk length \( c \gtrsim (\pi/\beta)(h_{kv}/h) \).
> - Use zig-zag chunking for causal balance; Ulysses trades sequence shards for head shards with all-to-all and is capped by head count.

### Check yourself
- Why does long context make attention the dominant cost? :: Attention FLOPs per token grow like 12·L·h·s, linearly in context, while weight FLOPs stay at 6N; at 128k tokens attention exceeds the weights' cost for a 70B model.
- What does each GPU send in ring attention, and how is correctness preserved? :: Its current K/V chunk to the next GPU; partial results are merged with the online-softmax rescaling, which is exact and order-independent.
- Why does zig-zag chunking balance causal attention? :: Each GPU gets one early (cheap) and one late (expensive) chunk, so masked work is equal across GPUs.
- What limits Ulysses? :: The CP degree cannot exceed the number of attention heads (KV heads with GQA) because attention is re-sharded by heads.
- Why is all-gathering K/V reasonable for Llama 3? :: GQA makes K/V 8× narrower than the hidden state, so gathering them is cheap relative to long-context attention compute.

### Flashcards
- Context parallelism :: Shard the sequence across GPUs for all ops; attention exchanges K/V (ring, all-gather) or re-shards by heads (Ulysses).
- Ring attention overlap condition :: Chunk length \( c \ge (\pi/\beta)(h_{kv}/h) \).
- Zig-zag chunks :: 2n chunks; GPU r gets chunks r and 2n−1−r to balance causal work.
- DeepSpeed-Ulysses :: All-to-all sequence→head shards, local attention, all-to-all back; degree ≤ head count.
- Llama 3 405B long-context config :: TP8 × CP16 × PP16 × DP8 on 16,384 H100s, 131k context, 38% MFU.
- Attention FLOPs per token (training) :: ≈ 12·L·h·s on top of 6N for the weights (before causal savings).

# Expert parallelism: mixture-of-experts and the all-to-all
<!-- mins: 18 | tags: moe, expert parallel, all-to-all, routing, load balancing -->

> [!TLDR]
> A mixture-of-experts (MoE) layer replaces one big MLP with \( E \) smaller expert MLPs and a **router** that sends each token to its top-\( k \). Parameters grow by \( E/k \) while FLOPs per token stay roughly fixed: DeepSeek-V3 has 671B parameters but activates 37B per token. **Expert parallelism** (EP) places different experts on different GPUs, so every MoE layer needs two **all-to-all** exchanges (dispatch tokens to their experts, combine results back). The engineering is about three things: all-to-all bandwidth, load balance across experts, and keeping per-expert matmuls big enough to be efficient.

> [!DEF] Mixture-of-Experts (MoE)
> A layer design with many parallel expert networks (usually small MLPs) of which each token uses only a few, chosen by a learned router; the model stores many parameters but spends compute on only a fraction of them per token.

> [!DEF] Router (gating network)
> The small learned layer in an MoE block that scores every expert for each token, selects the top-k, and provides the weights used to mix those experts' outputs.

> [!DEF] Active parameters
> In an MoE model, the parameters actually used for one token (shared layers plus the selected experts), as opposed to all stored parameters; FLOPs follow active parameters, memory follows total.
> *Example:* DeepSeek-V3 stores 671B parameters but activates about 37B per token.

> [!DEF] Expert parallelism (EP)
> Placing different experts of an MoE layer on different GPUs, so tokens must be sent to the GPUs holding their chosen experts (dispatch) and the results sent back (combine), each with an all-to-all.

## The problem

Dense scaling makes every token pay for every parameter. MoE breaks that link: knowledge lives in many experts, but each token consults only a few. Switch Transformer (Fedus et al., 2021) and GShard (Lepikhin et al., 2020) showed this gives better quality per FLOP; Mixtral 8×7B (2023) and DeepSeek-V3 (2024) made it mainstream.

The systems cost: 671B parameters do not fit on one GPU, and the tokens that need expert 200 are scattered across every GPU in the job. They must physically travel to the GPU holding expert 200 and come back, twice per MoE layer per pass.

## The intuition

> [!ANALOGY]
> A hospital. A triage nurse (the router) looks at each patient (token) and sends them to two specialists (top-2 experts). Specialists sit in different buildings (GPUs). Every hour, all buildings exchange patients at once (all-to-all dispatch), treat them, and send them back with notes (combine). A famous specialist with a queue out the door (hot expert) slows everybody down.

```diagram
{"type":"flow","title":"One MoE layer with expert parallelism","gap":[175,90],"nodes":[
 {"id":"t","label":"Tokens on GPU r","sub":"(T, h)","kind":"tensor","col":0,"row":0},
 {"id":"r","label":"Router","sub":"top-k of E logits","col":0,"row":1},
 {"id":"d","label":"All-to-all dispatch","sub":"tokens → expert's GPU","col":1,"row":1,"hl":true},
 {"id":"e","label":"Local experts","sub":"grouped GEMM","col":2,"row":1},
 {"id":"c","label":"All-to-all combine","sub":"results → home GPU","col":2,"row":0},
 {"id":"o","label":"Σ gate × output","kind":"op","col":1,"row":0}],
 "edges":[{"from":"t","to":"r"},{"from":"r","to":"d"},{"from":"d","to":"e"},{"from":"e","to":"c"},{"from":"c","to":"o"}],
 "caption":"Two all-to-alls bracket the expert computation in the forward pass, and two more in the backward."}
```

## How it works

### Routing

For token \( x \), the router computes scores \( g = \operatorname{softmax}(x W_r) \in \mathbb{R}^E \) (some models use sigmoid), keeps the top-\( k \), and outputs

$$
y = \sum_{i \in \text{TopK}(g)} g_i \, \text{Expert}_i(x)
$$

Here \( W_r \) is the \( h \times E \) router matrix, \( g_i \) the gate weight of expert \( i \) and \( \text{Expert}_i \) a small MLP. Only \( k \) experts run per token, so FLOPs scale with \( k \), parameters with \( E \).

### Capacity, dropping and balance

> [!DEF] Capacity factor
> A multiplier on the average number of tokens per expert that sets the size of each expert's fixed buffer; tokens that arrive after an expert's buffer is full are dropped from that expert.

Experts process fixed-size buffers for efficient batched matmuls. With \( T \) tokens per group and capacity factor \( C \):

$$
\text{capacity per expert} = C \cdot \frac{T\,k}{E}
$$

Tokens routed to a full expert are **dropped** (they skip the layer through the residual connection). \( C = 1.0 \)–\( 1.25 \) is common; larger \( C \) wastes compute on padding.

To keep load even, Switch Transformer adds an auxiliary loss \( \alpha E \sum_i f_i P_i \), where \( f_i \) is the fraction of tokens sent to expert \( i \) and \( P_i \) the mean router probability for it. DeepSeek-V3 instead adds a per-expert **bias** to the routing scores (used only for selection, not for the gate weights) and nudges it up or down after each step depending on whether the expert was under- or over-loaded: "auxiliary-loss-free" balancing.

> [!DEF] Grouped GEMM
> A single kernel that performs many independent matrix multiplications of different sizes at once, such as one per expert with however many tokens each expert received, avoiding padding and per-matmul launches.

**Dropless** MoE (MegaBlocks, Gale et al., 2022) avoids capacity entirely: tokens are sorted by expert and run through a **grouped GEMM** with variable-size groups, so nothing is dropped or padded.

### The all-to-all

With EP degree \( n \), each GPU holds \( E/n \) experts. Dispatch sends each token's \( h \)-vector to the GPUs owning its \( k \) experts: about \( T k h \) values per GPU, a fraction \( (n-1)/n \) of which leaves the GPU. Combine sends the same amount back. Unlike all-reduce, every pair of GPUs exchanges a different, data-dependent amount, so the network's bisection bandwidth and the hottest destination decide the time.

```diagram
{"type":"matrix","title":"Simulated send matrix: token copies from GPU (row) to GPU (column)","rows":["GPU0","GPU1","GPU2","GPU3"],"cols":["→0","→1","→2","→3"],"scale":"heat",
 "values":[[57,23,25,23],[53,25,31,19],[52,27,22,27],[43,28,28,29]],"hl":[[0,0],[1,0],[2,0],[3,0]],
 "caption":"From the simulation below: one popular expert on GPU0 makes column 0 twice as heavy as the others. The all-to-all finishes when GPU0's incoming traffic does."}
```

## Worked example

**Simulated imbalance** (code below): 4 GPUs × 64 tokens, 8 experts (2 per GPU), top-2, capacity factor 1.25, expert 0 biased to be popular. Tokens per expert: 154, 51, 46, 57, 62, 44, 44, 54 against a capacity of 80: **74 of 512 token copies (14.5%) are dropped**, all from expert 0, and GPU0 receives 205 copies while the average is 128.

**A DeepSeek-V3-shaped layer** (\( h = 7168 \), expert width 2,048, top-8 routed + 1 shared expert, EP across nodes over 50 GB/s NICs). Per token, forward:

1. Expert FLOPs: \( 9 \times 6 \times 7168 \times 2048 \approx 0.79 \) GFLOP (three matrices per SwiGLU expert, 2 FLOPs per multiply-add). At 50% of H100-class fp8 peak (~990 TFLOP/s achieved): ~0.8 µs per token.
2. Communication with node-limited routing (each token goes to at most 4 nodes; NVLink fans it out within a node): dispatch \( 4 \times 7168 \) bytes in fp8 plus combine \( 4 \times 7168 \times 2 \) bytes in bf16 ≈ 86 KB, ~1.7 µs per token at 50 GB/s.
3. Communication is the same order as the expert compute, which matches DeepSeek's reported ~1:1 computation-to-communication ratio and explains why they built DualPipe to overlap them and custom all-to-all kernels (DeepEP) to use IB and NVLink at full speed.

## In code

> [!TRY] Routing, the all-to-all send matrix and capacity drops in NumPy (tested)
> ```python
> import numpy as np
>
> rng = np.random.default_rng(0)
> n_dev, experts_per_dev, top_k = 4, 2, 2
> E = n_dev * experts_per_dev                       # 8 experts; expert e lives on device e // 2
> tokens_per_dev, capacity_factor = 64, 1.25
>
> logits = rng.standard_normal((n_dev, tokens_per_dev, E))  # (devices, T, E) router scores
> logits[..., 0] += 1.0                             # expert 0 is popular: realistic imbalance
> choice = np.argsort(-logits, axis=-1)[..., :top_k]        # (devices, T, k) chosen experts
>
> send = np.zeros((n_dev, n_dev), dtype=int)        # send[i, j] = copies device i ships to device j
> for i in range(n_dev):
>     for e in choice[i].ravel():
>         send[i, e // experts_per_dev] += 1
> print("all-to-all send matrix:\n", send)
>
> load = np.bincount(choice.ravel(), minlength=E)   # copies routed to each expert
> capacity = int(capacity_factor * n_dev * tokens_per_dev * top_k / E)
> dropped = np.maximum(load - capacity, 0).sum()
> print("tokens per expert:", load, "| capacity:", capacity, f"| dropped: {dropped} ({dropped / load.sum():.1%})")
> ```
> Remove the `+= 1.0` bias and see how much random imbalance alone drops at \( C = 1.0 \).

> [!CODE] Dispatch and combine with `all_to_all_single` (tested on CPU, 4 gloo ranks)
> ```python
> import torch, torch.distributed as dist
> # inside each rank: x (T, h) tokens, logits (T, E) router scores, E_per experts per rank
> w, e = logits.softmax(-1).topk(k, dim=-1)                # (T, k) gate weights, expert ids
> dest = (e // E_per).flatten()                            # (T*k,) destination rank of each copy
> order = dest.argsort(stable=True)                        # group copies by destination
> send = x.repeat_interleave(k, dim=0)[order]              # (T*k, h)
> send_counts = torch.bincount(dest, minlength=world)
> recv_counts = torch.empty_like(send_counts)
> dist.all_to_all_single(recv_counts, send_counts)         # 1. tell everyone how much is coming
> recv = torch.empty(int(recv_counts.sum()), x.shape[1])
> dist.all_to_all_single(recv, send, recv_counts.tolist(), send_counts.tolist())   # 2. dispatch
> y = run_local_experts(recv)                              # grouped GEMM over this rank's experts
> back = torch.empty_like(send)
> dist.all_to_all_single(back, y, send_counts.tolist(), recv_counts.tolist())      # 3. combine
> out = torch.zeros_like(back); out[order] = back          # undo the sort
> out = (out.view(-1, k, x.shape[1]) * w.unsqueeze(-1)).sum(1)                    # (T, h)
> ```
> The count exchange is a hidden synchronisation: the CPU must know the sizes before allocating `recv`. Production kernels (DeepEP, Triton-distributed, NVSHMEM-based) avoid that host round trip.

## Pitfalls

> [!PITFALL] Counting MoE FLOPs with total parameters
> Use **active** parameters: DeepSeek-V3's training FLOPs per token are about \( 6 \times 37\text{B} \), not \( 6 \times 671\text{B} \). But memory, checkpoint size and weight-loading time at inference scale with **total** parameters.

> [!PITFALL] Tiny per-expert batches
> With many experts and small batches, each expert sees a handful of tokens and its GEMM becomes memory-bound (weights read for little work). EP degree, batch size and \( k/E \) must keep tokens per expert in the hundreds or more; this is why MoE inference wants large batches.

> [!PITFALL] Ignoring routing at inference
> Production traffic can route very differently from training data. A hot expert at serving time makes one GPU the bottleneck for the entire batch; systems replicate hot experts (DeepSeek's "redundant experts", EPLB) to rebalance.

> [!DEEP] What experts know about MoE systems
> - **Node-limited routing.** DeepSeek-V3 restricts each token to experts on at most 4 nodes, so IB traffic per token is bounded; a token's data crosses IB once per destination node and is forwarded over NVLink to the right GPUs. Topology-aware routing is a model-architecture decision made for systems reasons.
> - **Fine-grained and shared experts.** DeepSeekMoE splits experts into many small ones (256 routed, width 2,048) plus an always-on shared expert. More, smaller experts give the router more combinations, but make each GEMM smaller and the all-to-all more fragmented.
> - **EP composes with others.** Typical layouts: attention uses TP or DP, MoE layers use EP across the same GPUs (so the "DP" dimension of attention becomes the "EP" dimension of experts), plus PP across nodes. For DeepSeek-V3 prefill serving, the report describes TP4 + sequence parallelism with DP8 for attention and EP32 for the MoE part.
> - **Precision of the dispatch.** Sending activations in fp8 (with per-block scales) halves dispatch bytes; combine usually stays bf16 because it is summed.
> - **Training stability.** Router logits are kept in fp32; router z-loss (ST-MoE, 2022) penalises large logits; expert collapse (a few experts winning everything early) is prevented by the balance loss or bias.
> - **Capacity at inference.** Serving systems run dropless: dropping changes outputs. Load imbalance therefore turns directly into latency, which is why expert placement and replication are online optimisation problems in large MoE deployments.

> [!REMEMBER]
> - MoE: parameters scale with \( E \), FLOPs with \( k \); count compute with active parameters, memory with total.
> - EP needs an all-to-all to dispatch and another to combine, per MoE layer, per pass; their cost is set by the hottest GPU and the bisection bandwidth.
> - Balance (aux loss or bias), capacity or dropless grouped GEMM, and big enough per-expert batches decide efficiency.

### Check yourself
- Why does MoE increase parameters without increasing FLOPs per token? :: Each token runs only its top-k of E experts, so compute scales with k while parameters scale with E.
- What collective does expert parallelism need and why is it harder than all-reduce? :: All-to-all (dispatch and combine); each pair of GPUs exchanges a different, data-dependent amount, stressing bisection bandwidth and the hottest receiver.
- What is the capacity factor, and what happens when an expert overflows? :: A multiplier on the average per-expert load (C·T·k/E) that sizes expert buffers; overflow tokens are dropped and pass through the residual.
- How does DeepSeek-V3 balance experts without an auxiliary loss? :: A per-expert bias is added to routing scores for selection only and adjusted after each step against observed load.
- Which parameter count do you use for training FLOPs of an MoE? :: Active parameters (e.g., 37B for DeepSeek-V3), with 6 FLOPs per active parameter per token.

### Flashcards
- MoE output :: \( y = \sum_{i \in \text{TopK}} g_i \,\text{Expert}_i(x) \).
- Expert capacity :: \( C \cdot T k / E \); overflow is dropped (or use dropless grouped GEMM).
- Switch load-balance loss :: \( \alpha E \sum_i f_i P_i \) with token fraction \( f_i \) and mean router probability \( P_i \).
- DeepSeek-V3 MoE shape :: 671B total, 37B active, 256 routed + 1 shared expert, top-8, node-limited to 4 nodes.
- EP communication :: Two all-to-alls per MoE layer per pass: dispatch and combine.
- MegaBlocks (2022) :: Dropless MoE using block-sparse / grouped GEMM over variable-size expert groups.
- Why MoE serving needs big batches :: So each expert's GEMM sees enough tokens to be compute-bound rather than weight-bandwidth-bound.

# Putting it together: 3D/4D parallelism for a 70B model, and MFU
<!-- mins: 22 | tags: 3d parallelism, 4d parallelism, mfu, planning, device mesh -->

> [!TLDR]
> Real training runs combine the axes: **TP** inside the NVLink domain, **CP** when sequences are long, **PP** across nodes, and **DP/FSDP** over everything that is left (plus **EP** for MoE layers). Each axis has a condition under which its communication hides, and they all draw on the same global batch. Planning means choosing degrees that fit memory, keep each axis on links fast enough for it, and leave enough micro-batches for the pipeline. The scorecard is **MFU**: useful model FLOPs per second divided by peak. Large dense runs report roughly 38–43% (Llama 3 405B).

> [!DEF] 3D parallelism (4D parallelism)
> Combining data, tensor and pipeline parallelism in one training job, with each GPU belonging to one group along each axis; adding context (or expert) parallelism as a further axis is called 4D (or 5D).

> [!DEF] Device mesh
> A multi-dimensional arrangement of a job's GPUs in which each dimension is one parallelism axis (for example dp × pp × tp), so that the GPUs along any one dimension form a communication group.
> *Example:* 1,024 GPUs as a 32 × 4 × 8 mesh: 32-way DP, 4-way PP, 8-way TP.

> [!DEF] Model FLOPs utilisation (MFU)
> The FLOPs per second a training (or inference) job usefully spends on the model's required math, divided by the hardware's dense peak FLOPs per second; it ignores recomputation, so it cannot be inflated by doing extra work.

> [!DEF] Hardware FLOPs utilisation (HFU)
> Like MFU but counting every FLOP the hardware actually executes, including recomputation such as activation checkpointing; HFU is always at least MFU.

## The problem

You have 1,024 H100s (128 nodes of 8) and a 70B dense model to pretrain with 8k-token sequences and a 4M-token global batch. There are dozens of ways to factor 1,024 into TP × PP × DP (× CP), and they differ in memory per GPU, communication exposure, pipeline bubble and kernel efficiency. You need to pick one before burning a million GPU-hours.

## The intuition

Match each parallelism axis to the level of the hardware hierarchy whose bandwidth it needs: the chattiest axis gets the fastest wires.

```diagram
{"type":"stack","title":"Mapping axes onto the cluster (outermost first)","layers":[
 {"label":"DP / FSDP (ZeRO-1)","sub":"once per step, overlapped","tag":"slowest"},
 {"label":"PP","sub":"boundary activations, p2p"},
 {"label":"CP","sub":"K/V per layer (long context only)"},
 {"label":"TP + sequence parallel","sub":"4 all-reduces per layer","hl":true,"tag":"fastest"}],
 "side":[{"label":"InfiniBand / Ethernet","from":0,"to":1},{"label":"either","from":2,"to":2},{"label":"NVLink","from":3,"to":3}],
 "caption":"Communication frequency rises from top to bottom, so does the bandwidth it is given."}
```

> [!ANALOGY]
> Organising a large company: people who talk every minute share an office (TP inside a node), teams that hand off work daily share a floor (PP across neighbouring nodes), and divisions that sync once a quarter can be in different cities (DP).

## How it works

### The constraints, collected

| Axis | Divides | Communicates | Hides when |
|---|---|---|---|
| DP / FSDP | batch (and model state) | gradients, parameters | tokens per GPU \( T \ge \pi/\beta \) |
| TP (+SP) | every weight matrix | activations, 4× per layer | \( h/t \ge \pi/(3\beta) \): stay in NVLink |
| PP | layers | boundary activations | many micro-batches: bubble \( \frac{p-1}{vm+p-1} \) |
| CP | sequence | K/V chunks | chunk \( c \ge (\pi/\beta)(h_{kv}/h) \) |
| EP | experts | all-to-all tokens | per-expert batches large, topology-aware routing |

And one shared budget:

$$
B_{\text{global}} = \text{DP} \times m \times b_{\mu} \times s
$$

where \( B_{\text{global}} \) is tokens per step, DP the data-parallel degree, \( m \) micro-batches per pipeline, \( b_\mu \) sequences per micro-batch and \( s \) the sequence length. The global batch is set by optimisation (too large wastes tokens), so DP and \( m \) compete.

### A planning procedure

1. **TP** = smallest degree that makes one layer's weights and activations comfortable; at most the NVLink domain (8 on HGX, more on NVL72).
2. **CP** = 1 unless sequences are long enough that activations do not fit; then the smallest degree that fits.
3. **PP** = smallest degree such that \( \text{weights} / (\text{TP} \times \text{PP}) \) plus optimizer shards plus activations fit; pick layers per stage that divide evenly; use interleaving.
4. **DP** = what is left. Use ZeRO-1 always; move to FSDP/ZeRO-3 if memory still does not fit.
5. Check \( m = B_{\text{global}} / (\text{DP} \cdot b_\mu \cdot s) \gg p \). If not, lower PP (or raise the batch if optimisation allows).
6. Estimate the step time, then **benchmark the top two or three candidates**: kernel shapes and stragglers are not in the formulas.

### MFU and HFU

**Model FLOPs Utilisation** (Chowdhery et al., *PaLM*, 2022):

$$
\text{MFU} = \frac{\text{tokens/s} \times F_{\text{token}}}{N_{\text{GPU}} \times \pi_{\text{peak}}},
\qquad F_{\text{token}} \approx 6N + 12\,L\,h\,s
$$

Here \( N \) is the (active) parameter count, \( L \) the layer count, \( h \) the hidden size, \( s \) the sequence length (the second term is attention's score and value matmuls, forward + backward) and \( \pi_{\text{peak}} \) the dense peak per GPU. MFU counts only the FLOPs the model needs; **HFU** (hardware FLOPs utilisation) also counts recomputation, so HFU ≥ MFU. Quote MFU: it cannot be inflated by doing extra work.

## Worked example: 70B on 1,024 H100s

Model: \( N = 70\text{B} \), \( L = 80 \), \( h = 8192 \), \( s = 8192 \), global batch \( 4 \times 2^{20} \) tokens (512 sequences).

**Plan: TP 8 × PP 4 × DP 32** (TP inside each node; 4 nodes form one pipeline; 32 pipelines).

1. **Micro-batches.** Each DP replica gets 512/32 = 16 sequences, so \( m = 16 \) with \( b_\mu = 1 \). Plain 1F1B bubble: \( 3/19 = 16\% \). Interleaved with \( v = 5 \) (4 layers per chunk): \( 3/83 = 3.6\% \).
2. **Memory per GPU.** Parameters per GPU \( 70\text{B}/32 = 2.19\text{B} \): bf16 weights + grads 8.8 GB, ZeRO-1 optimizer \( 12 \times 2.19\text{B}/32 = 0.8 \) GB. Activations with SP: \( 34 \times 8192 \times 8192 / 8 \approx 285 \) MB per layer per micro-batch × 20 layers × ~4 stashed ≈ 23 GB. Total ≈ 33 GB: fits in 80 GB without recomputation.
3. **FLOPs.** \( F_{\text{token}} = 6 \times 70\text{B} + 12 \times 80 \times 8192 \times 8192 = 0.42 + 0.064 \) TFLOP; per step \( 2.0 \times 10^{18} \). At 100% of 989 TFLOP/s on 1,024 GPUs: **2.01 s**.
4. **The budget** (assumptions in the code: kernels at 65% of peak, memory-bound ops +14%, half the TP traffic overlapped):

```diagram
{"type":"bars","title":"Estimated step time budget, TP8 × PP4 × DP32","unit":"s","items":[
 {"label":"Ideal (100% of peak)","value":2.01},
 {"label":"Kernel inefficiency","value":1.08},
 {"label":"Memory-bound ops","value":0.43},
 {"label":"Exposed TP comm","value":0.33,"hl":true},
 {"label":"Pipeline bubble","value":0.14},
 {"label":"Exposed DP comm","value":0.04}],
 "caption":"Sum ≈ 4.0 s per step: MFU = 2.01 / 4.04 ≈ 50%. Kernel efficiency, not communication, is the biggest single loss."}
```

5. **Result.** About 1,014 tokens/s/GPU, **MFU ≈ 50%**, 2T tokens in ~22 days. Large published runs land lower (Llama 3 405B: 430 TFLOP/s/GPU, 43%, on 8,192 GPUs; 38% at 16,384 GPUs with 131k context) because scale adds stragglers, failures, synchronisation and less favourable shapes.
6. **Alternatives.** TP 8 × PP 8 × DP 16 gives the same estimate with half the optimizer memory; TP 4 × PP 8 halves TP traffic but doubles activations and the bubble. The model calls them close, so you benchmark.

**Measuring instead of estimating.** If the job logs 800 tokens/s/GPU: \( 800 \times 0.484 \times 10^{12} / 989 \times 10^{12} \approx 39\% \) MFU.

## In code

> [!TRY] A 3D-parallel planner (tested)
> ```python
> def plan(N=70e9, L=80, h=8192, seq=8192, gpus=1024, tp=8, pp=4, v=5, global_tokens=4 * 2**20,
>          peak=989e12, nvlink=450e9, nic=50e9, kernel_eff=0.65, membound_frac=0.14, tp_overlap=0.5):
>     dp = gpus // (tp * pp)                                   # what is left becomes data parallel
>     m = global_tokens // seq // dp                           # micro-batches per replica (1 sequence each)
>     bubble = (pp - 1) / (v * m + pp - 1)                     # interleaved 1F1B
>     p_local = N / (tp * pp)                                  # parameters held by one GPU
>     states = 4 * p_local + 12 * p_local / dp                 # bf16 params + grads, ZeRO-1 optimizer
>     acts = 34 * seq * h / tp * (L / pp) * pp                 # TP+SP activations, ~pp micro-batches stashed
>     f_tok = 6 * N + 12 * L * h * seq                         # model FLOPs per token incl. attention
>     ideal = global_tokens * f_tok / (gpus * peak)
>     compute = ideal / kernel_eff                             # matmul + attention kernels
>     membound = membound_frac * compute                       # norms, activations, RoPE, optimizer
>     tp_bytes = 4 * 2 * (tp - 1) / tp * 2 * seq * h * (L / pp) * m   # 4 all-reduces per layer per micro-batch
>     tp_exposed = tp_bytes / nvlink * (1 - tp_overlap)
>     dp_bytes = 2 * (dp - 1) / dp * 2 * p_local               # reduce-scatter + all-gather, bf16
>     dp_exposed = 0.25 * dp_bytes / nic                       # mostly hidden under the backward
>     busy = compute + membound + tp_exposed
>     step = busy / (1 - bubble) + dp_exposed
>     tok_s_gpu = global_tokens / step / gpus
>     print(f"TP={tp} PP={pp} DP={dp} m={m} bubble={bubble:.1%} | {states / 1e9:.1f} GB states + {acts / 1e9:.1f} GB acts"
>           f" | step {step:.2f}s, {tok_s_gpu:,.0f} tok/s/GPU, MFU {tok_s_gpu * f_tok / peak:.0%}")
>
> plan()                  # TP=8 PP=4 DP=32 m=16 bubble=3.6% | 9.6 GB + 22.8 GB | step 4.04s, 1,014 tok/s/GPU, MFU 50%
> plan(tp=8, pp=8)        # DP=16 m=32 bubble=4.2% | 5.2 GB + 22.8 GB | MFU 50%
> plan(tp=4, pp=8)        # bubble 8.0% | 9.6 GB + 45.6 GB | MFU 50%
> ```
> Try `gpus=8192`: DP grows, \( m \) drops to 2, and the bubble explodes. That is the scale wall that pushes large runs to bigger global batches, CP, or fewer pipeline stages.

> [!CODE] Declaring the mesh in PyTorch (sketch, as in TorchTitan)
> ```python
> from torch.distributed.device_mesh import init_device_mesh
> mesh = init_device_mesh("cuda", (32, 4, 8), mesh_dim_names=("dp", "pp", "tp"))   # 1,024 ranks
> tp_mesh, dp_mesh = mesh["tp"], mesh["dp"]     # innermost dim = adjacent ranks = same node
> # parallelize_module(block, tp_mesh, plan)    # Megatron splits inside the node
> # fully_shard(block, mesh=dp_mesh)            # FSDP/ZeRO across replicas
> # PipelineStage(..., group=mesh["pp"].get_group())
> ```
> The order of mesh dimensions decides which ranks share a node: put TP last so its ranks are consecutive (same server).

## Pitfalls

> [!PITFALL] Getting the mesh order wrong
> If TP ranks land on different nodes because the mesh dimensions are permuted, the all-reduces silently go over InfiniBand and throughput falls several-fold with no error message.

> [!PITFALL] Quoting MFU with the wrong peak or FLOP count
> Use the dense peak for the dtype actually used (bf16: 989 on H100, not the 1,979 sparse figure), count active parameters for MoE, and include or explicitly exclude attention FLOPs.

> [!PITFALL] Optimising MFU instead of time-to-quality
> A bigger global batch raises MFU (more micro-batches, smaller bubble) but past the critical batch size it needs more tokens to reach the same loss. The goal is wall-clock to a target loss, not utilisation.

> [!DEEP] What experts know about planning at scale
> - **Goodput.** At 10k+ GPUs, failures are routine: Meta reported 419 unexpected interruptions over a 54-day Llama 3 405B snapshot, most from hardware (GPUs and HBM). Effective training time depends on checkpoint speed (asynchronous, sharded checkpoints), fast restart, and hot spares, not just MFU.
> - **Stragglers and synchronisation.** Every collective waits for the slowest rank. One GPU throttled by heat or a slow NIC lowers the whole job's MFU; fleet tooling flags outliers from per-rank step timings.
> - **Kernel shapes.** TP shrinks GEMM dimensions; some sizes hit tile quantisation (dimensions not divisible by 128 waste tensor-core work) or wave quantisation (number of tiles not a multiple of the SM count). Hidden sizes and vocabulary sizes are often padded to multiples of 128 or 256 for this reason.
> - **fp8 changes the balance.** fp8 matmuls halve compute time, so communication and memory-bound ops become a larger fraction, and MFU against the fp8 peak is usually lower than bf16 MFU even when the run is faster. Reports should say which peak they use.
> - **MoE plans differ.** DeepSeek-V3 used PP16 × EP64 × ZeRO-1 DP with no TP at all, because its memory optimisations made TP unnecessary and EP traffic dominated; MoE layouts are driven by all-to-all bandwidth rather than all-reduce bandwidth.
> - **Bigger NVLink domains change the rules.** On GB200 NVL72, 72 GPUs share NVLink, so TP/EP/CP groups larger than 8 become viable and PP can shrink. Plans are tied to the topology they were made for.

> [!REMEMBER]
> - TP inside NVLink, CP for long context, PP across nodes, DP/FSDP outermost; EP for MoE layers.
> - Global batch = DP × micro-batches × micro-batch size × sequence: DP and pipeline depth compete for it.
> - MFU = tokens/s × (6N + 12·L·h·s) / (GPUs × dense peak); good dense runs land around 40–50%.

### Check yourself
- Why is TP placed on the innermost (fastest) mesh dimension? :: It all-reduces activations four times per layer per micro-batch, so it needs NVLink bandwidth; other axes communicate far less often.
- In the 70B plan, why does PP = 4 with 16 micro-batches still give a small bubble? :: Interleaving with v = 5 chunks per GPU gives (p−1)/(vm+p−1) = 3/83 ≈ 3.6%.
- How do you compute MFU from a measured throughput? :: tokens/s per GPU × FLOPs per token (6N + 12·L·h·s) ÷ dense peak FLOP/s per GPU.
- What is the difference between MFU and HFU? :: HFU also counts recomputed FLOPs (e.g., activation checkpointing), so HFU ≥ MFU; MFU counts only the model's required FLOPs.
- What happens to a fixed-batch plan as the GPU count grows 8×? :: DP grows, micro-batches per pipeline shrink, the bubble grows, and FSDP/DP per-GPU batches fall below their overlap thresholds.

### Flashcards
- Axis-to-hardware mapping :: TP (and EP/CP when possible) inside NVLink; PP across nodes; DP/FSDP outermost.
- Global batch identity :: \( B = \text{DP} \times m \times b_\mu \times s \) tokens.
- MFU (PaLM, 2022) :: Achieved model FLOP/s ÷ peak; FLOPs per token ≈ 6N + 12·L·h·s.
- Llama 3 405B MFU :: 43% (8,192 GPUs, 8k context), 41% (16,384 GPUs), 38% (16,384 GPUs, 131k context with CP16).
- 70B on 1,024 H100s, TP8×PP4×DP32 (estimate) :: ~33 GB per GPU, 3.6% bubble (v = 5), ~4 s per 4M-token step, ~50% MFU.
- Planning order :: TP ≤ node, CP only if needed, PP to fit memory, DP for the rest; check m ≫ p; benchmark finalists.

# Inference fundamentals: prefill vs decode, the roofline, and KV-cache math
<!-- mins: 20 | tags: inference, prefill, decode, kv cache, roofline, gqa, mla -->

> [!TLDR]
> Generating text has two phases with opposite bottlenecks. **Prefill** processes the whole prompt in parallel: big matmuls, **compute-bound**, sets time-to-first-token. **Decode** produces one token per sequence per step: every weight is read for a handful of FLOPs, **memory-bound**, sets the time per output token. Batching many sequences fixes decode's weight-reading cost, but each sequence's **KV cache** must still be read every step and is never shared, so KV size (set by layers, KV heads and precision) becomes the real limit on batch size and throughput.

> [!DEF] Prefill
> The first phase of serving a request: one forward pass over all prompt tokens in parallel, which fills the KV cache and produces the first output token; it is compute-bound for prompts longer than a few hundred tokens.

> [!DEF] Key-value cache (KV cache)
> GPU memory holding the attention keys and values of every token processed so far, for every layer, so each decode step computes keys and values only for the new token; it grows by one token per sequence per step.

> [!DEF] Time to first token (TTFT)
> The latency from a request's arrival to its first output token: time spent queueing plus the prefill pass.

> [!DEF] Time per output token (TPOT)
> The average time between consecutive output tokens of one request after the first, essentially the duration of one decode step; also called inter-token latency (ITL).

## The problem

A chat request has a 2,000-token prompt and a 500-token answer. The first token arrives after one forward pass over 2,000 tokens; each later token needs a full forward pass for a single new token, 500 times in a row. Those 500 passes cannot be parallelised within the request, because each token depends on the previous one.

If you size and price an inference deployment with training intuitions (FLOPs per token), you will be off by one to two orders of magnitude for decode. You need the inference roofline.

## The intuition

```diagram
{"type":"timeline","title":"One request: one prefill, then many small decode steps","width":420,"lanes":["GPU work"],"max":14,"tick":2,"unit":"time",
 "spans":[{"lane":"GPU work","start":0,"end":5,"label":"prefill 2,000 tok","kind":"work","hl":true},
  {"lane":"GPU work","start":5,"end":6,"label":"t1","kind":"comm"},{"lane":"GPU work","start":6,"end":7,"label":"t2","kind":"comm"},
  {"lane":"GPU work","start":7,"end":8,"label":"t3","kind":"comm"},{"lane":"GPU work","start":8,"end":9,"label":"t4","kind":"comm"},
  {"lane":"GPU work","start":9,"end":10,"label":"t5","kind":"comm"},{"lane":"GPU work","start":10,"end":11,"label":"t6","kind":"comm"},
  {"lane":"GPU work","start":11,"end":12,"label":"t7","kind":"comm"},{"lane":"GPU work","start":12,"end":13,"label":"t8","kind":"comm"}],
 "markers":[{"at":5,"label":"TTFT"}],
 "caption":"Prefill does 2,000 tokens of work in one pass; each decode step does 1 token of work yet costs almost as much time as reading all the weights."}
```

> [!ANALOGY]
> A library with one copier. Prefill is photocopying a whole book: the copier runs flat out. Decode is a patron who asks for one page, reads it, then asks for the next. Each trip to the stacks (reading weights from HBM) costs the same whether you fetch one page or thirty, so you serve thirty patrons per trip: that is batching.

## How it works

### Arithmetic intensity of a decode step

For a dense model with \( N \) parameters in 16-bit precision, one decode step for a batch of \( B \) sequences does about \( 2NB \) FLOPs (one multiply-add per weight per sequence) and must read \( 2N \) bytes of weights:

$$
I_{\text{weights}} = \frac{2NB}{2N} = B \ \text{FLOP/byte}
$$

The H100's ridge point is about \( 989 \times 10^{12} / 3.35 \times 10^{12} \approx 295 \) FLOP/byte. So below a batch of roughly 300, the matmuls are memory-bound: step time is flat in \( B \), and extra sequences are almost free.

### The KV cache

Attention for the new token needs the keys and values of every previous token. Recomputing them would cost a full prefill per step, so they are cached. Per token:

$$
\text{KV bytes per token} = 2 \times L \times H_{kv} \times d_{\text{head}} \times b
$$

Here 2 counts K and V, \( L \) is the number of layers, \( H_{kv} \) the number of key/value heads, \( d_{\text{head}} \) the head dimension and \( b \) bytes per value. Unlike weights, each sequence's KV is read only by that sequence: its arithmetic intensity is about \( H_q/H_{kv} \) FLOP/byte (the GQA group size), always far below the ridge. A decode step's lower bound is therefore

$$
t_{\text{step}} \;\ge\; \frac{2N + B \cdot \bar{s} \cdot \text{KV}_{\text{tok}}}{\beta}
$$

with \( \bar{s} \) the average context length and \( \beta \) HBM bandwidth (summed across GPUs under TP). The weight term is shared by the batch; the KV term grows with it.

> [!DEF] Multi-head latent attention (MLA)
> DeepSeek's attention variant that caches one small compressed vector per token instead of full per-head keys and values, and reconstructs keys and values from it when attending; it shrinks the KV cache well below grouped-query attention.

```diagram
{"type":"bars","title":"KV cache per token (bf16)","unit":"KiB","items":[
 {"label":"Llama 2 7B (MHA)","value":512},
 {"label":"Llama 3 8B (GQA)","value":128},
 {"label":"Llama 3 70B (GQA)","value":320,"hl":true},
 {"label":"70B if MHA (64 heads)","value":2560},
 {"label":"DeepSeek-V3 (MLA)","value":69}],
 "caption":"Grouped-query attention cuts KV 8× versus multi-head; MLA compresses it further into a shared latent."}
```

### Prefill is compute-bound

A prompt of \( P \) tokens costs about \( 2NP \) FLOPs plus attention, with the same \( 2N \) bytes of weights: intensity \( \approx P \). Any prompt longer than a few hundred tokens is compute-bound, so time-to-first-token \( \approx 2NP / (\pi \cdot \text{MFU}) \).

### The metrics

- **TTFT** (time to first token): queueing + prefill.
- **TPOT / ITL** (time per output token, inter-token latency): one decode step, which depends on everyone else in the batch.
- **Throughput**: output tokens per second per GPU, the number that sets cost.

## Worked example

**Measured on an RTX 3050 Ti laptop GPU** (fp16, one \( 4096 \times 16384 \) weight, 128 MiB):

| Tokens B | Time | Achieved | Bandwidth |
|---|---|---|---|
| 1 | 973 µs | 0.14 TFLOP/s | 138 GB/s |
| 32 | 973 µs | 4.4 TFLOP/s | 139 GB/s |
| 128 | 1,655 µs | 10.4 TFLOP/s | 84 GB/s |
| 2,048 | 18,665 µs | 14.7 TFLOP/s | 12 GB/s |

From 1 to 32 tokens the time does not move: 32 sequences decode for the price of one. Past the laptop's ridge (~80 FLOP/byte) the matmul turns compute-bound and time grows linearly.

**Llama-3-70B-class model on 4× H100 with TP** (bf16 weights 140 GB, KV 320 KiB per token, from the code below; bounds assume full bandwidth):

1. Batch 1, 8k context: KV 2.7 GB; step ≥ 10.6 ms: **94 tokens/s** for one user.
2. Batch 32, 8k context: KV 86 GB; step ≥ 16.9 ms: 59 tokens/s per user, **1,898 tokens/s** total. 32× the users for 1.6× the latency.
3. Batch 64, 32k context: KV 687 GB: does not fit in 320 GB. KV memory, not compute, caps the batch.
4. Prefill of an 8k prompt: \( 2 \times 70\text{B} \times 8192 \approx 1.15 \) PFLOP; on 4 GPUs at 60% of peak: ~0.5 s TTFT.

## In code

> [!TRY] Decode step bounds from KV math (tested)
> ```python
> def kv_bytes_per_token(layers, kv_heads, head_dim, bytes_per=2):
>     return 2 * layers * kv_heads * head_dim * bytes_per    # K and V, every layer, every KV head
>
> n_gpu, hbm, bw = 4, 80e9, 3.35e12              # 4x H100 SXM with tensor parallelism
> weights = 70e9 * 2                             # 70B model in bf16 = 140 GB
> per_tok = kv_bytes_per_token(layers=80, kv_heads=8, head_dim=128)   # GQA: 8 KV heads
> print(f"KV per token = {per_tok / 1024:.0f} KiB")                    # 320 KiB
>
> for batch, ctx in [(1, 8192), (32, 8192), (64, 32768)]:
>     kv = batch * ctx * per_tok
>     if weights + kv > 0.9 * n_gpu * hbm:       # keep ~10% for activations and the runtime
>         print(f"batch={batch} ctx={ctx}: KV={kv / 1e9:.1f} GB -> does not fit")
>         continue
>     step = (weights + kv) / (n_gpu * bw)       # every step streams weights + all KV once
>     print(f"batch={batch} ctx={ctx}: KV={kv / 1e9:.1f} GB, step >= {step * 1e3:.1f} ms, "
>           f"{1 / step:.0f} tok/s per user, {batch / step:.0f} tok/s total")
> ```
> Swap in `kv_heads=64` (no GQA) or `bytes_per=1` (fp8 KV) and watch the maximum batch move.

> [!CODE] The decode roofline on your own GPU (PyTorch, measured above)
> ```python
> import torch
> d = 4096
> W = torch.randn(d, 4 * d, device="cuda", dtype=torch.float16)      # (d, 4d): 128 MiB of weights
> for B in (1, 8, 32, 128, 512, 2048):
>     x = torch.randn(B, d, device="cuda", dtype=torch.float16)        # (B, d): B sequences' tokens
>     for _ in range(5): x @ W                                         # warm up
>     s, e = torch.cuda.Event(enable_timing=True), torch.cuda.Event(enable_timing=True)
>     s.record()
>     for _ in range(50): x @ W
>     e.record(); torch.cuda.synchronize()
>     t = s.elapsed_time(e) / 50 / 1e3                                 # seconds per matmul
>     print(f"B={B:5d}: {t * 1e6:8.1f} us, {2 * B * d * 4 * d / t / 1e12:5.2f} TFLOP/s")
> ```

## Pitfalls

> [!PITFALL] Using training FLOPs to size inference
> \( 2N \) FLOPs per token says a 70B model on 4 H100s could make ~28,000 tokens/s. A single stream gets about 94, roughly 1/300 of that, because decode is bandwidth-bound. Always compute both the FLOP bound and the byte bound.

> [!PITFALL] Forgetting that KV grows during generation
> A request's KV grows by one token per step. Admitting requests by prompt length only leads to running out of KV memory mid-generation and preempting requests (next lesson).

> [!PITFALL] Assuming batching makes attention efficient
> Batching amortises weight reads, not KV reads. At long contexts the KV term dominates step time and per-token latency rises with batch even though the matmuls are still cheap.

> [!DEEP] What experts know about inference performance
> - **Shrinking KV is an architecture lever.** Multi-query attention (Shazeer, 2019) shares one K/V head; GQA (Ainslie et al., 2023) shares one per group; MLA (DeepSeek-V2, 2024) caches a low-rank latent and absorbs the up-projection into the query and output matrices at inference; sliding-window and hybrid attention/state-space layers bound KV growth. Each multiplies the feasible batch.
> - **Decode attention is a GEMV per sequence.** With GQA group size \( g \), the \( g \) query heads sharing one KV head can be processed together, giving intensity \( \approx g \); MLA's absorbed form raises it further, which is part of why FlashMLA-style kernels approach compute limits.
> - **Batch sizing has a sweet spot.** Throughput rises with \( B \) until either KV memory runs out or per-token latency exceeds the SLO. The operating point is chosen by SLO (e.g., p99 TPOT ≤ 50 ms), not by peak throughput.
> - **TP for latency, DP for throughput.** TP divides the weight term by \( t \) (lower latency) but adds two all-reduces per layer per step; replicas (DP) scale throughput linearly with no communication. Large MoE deployments add EP so each GPU holds only some experts.
> - **Overheads matter at decode.** A decode step of a small model is a few ms of many tiny kernels; CPU scheduling, Python and launch overhead can rival GPU time. Serving engines capture decode in CUDA graphs per batch size and overlap CPU scheduling of step \( n+1 \) with GPU execution of step \( n \).
> - **Sampling is not free.** Top-p sampling over a 128k–256k vocabulary needs a sort or a selection over the logits for every sequence every step; engines use fused sampling kernels to avoid it becoming visible.

> [!REMEMBER]
> - Prefill: intensity ≈ prompt length, compute-bound, sets TTFT. Decode: intensity ≈ batch size for weights, memory-bound, sets TPOT.
> - KV bytes per token = 2 · L · H_kv · d_head · bytes; Llama 3 70B ≈ 320 KiB in bf16.
> - Decode step ≥ (weights + batch × context × KV per token) / bandwidth: batching amortises weights, never KV.

### Check yourself
- Why is decode memory-bound at small batch? :: Each step reads all weights (2N bytes) to do 2N·B FLOPs, an intensity of about B FLOP/byte, far below the ~295 ridge of an H100.
- What is the KV cache size per token for Llama 3 70B in bf16? :: 2 × 80 layers × 8 KV heads × 128 × 2 bytes = 327,680 bytes ≈ 320 KiB.
- Why does batching not help attention's memory traffic in decode? :: Each sequence's KV cache is used only by that sequence, so its bytes are not shared across the batch.
- What sets time-to-first-token, and which regime is it in? :: Queueing plus the prefill forward pass over the prompt; compute-bound for prompts beyond a few hundred tokens.
- What limits batch size in long-context serving? :: KV-cache memory: weights + batch × context × KV-per-token must fit in HBM.

### Flashcards
- Decode arithmetic intensity (weights) :: ≈ batch size B FLOP/byte (2NB FLOPs over 2N bytes in 16-bit).
- KV bytes per token :: \( 2 \cdot L \cdot H_{kv} \cdot d_{head} \cdot b \).
- Decode step lower bound :: \( (2N + B \bar{s}\,\text{KV}_{tok}) / \beta \).
- TTFT vs TPOT :: TTFT = queue + prefill (compute-bound); TPOT = one decode step (memory-bound).
- GQA / MQA / MLA :: Share K/V across query-head groups / all heads / cache a compressed latent: all shrink KV.
- Measured laptop GEMV vs GEMM :: 1 and 32 tokens both take ~973 µs on a 3050 Ti: decode batching is nearly free below the ridge.
- 70B on 4×H100, batch 1, 8k ctx :: ≥ 10.6 ms per step, ~94 tokens/s for one user.

# Serving systems: continuous batching, PagedAttention, RadixAttention, chunked prefill and disaggregation
<!-- mins: 24 | tags: serving, vllm, sglang, pagedattention, continuous batching, chunked prefill, disaggregation -->

> [!TLDR]
> An LLM server's job is to keep the decode batch as large as memory and latency targets allow. Five ideas do most of the work: **continuous batching** (admit and retire requests every step, Orca 2022), **PagedAttention** (store KV in fixed-size blocks with a block table, vLLM 2023), **prefix caching / RadixAttention** (reuse KV for shared prompt prefixes, SGLang 2023), **chunked prefill** (split long prompts and mix them into decode steps, Sarathi-Serve 2024), and **prefill/decode disaggregation** (separate GPU pools for the two phases, DistServe and Splitwise 2024).

> [!DEF] Continuous batching (iteration-level batching)
> A serving scheduler that re-forms the batch at every decode step, removing finished sequences and admitting waiting ones immediately, instead of waiting for a whole batch of requests to finish.

> [!DEF] PagedAttention
> vLLM's way of storing the KV cache in small fixed-size blocks placed anywhere in a shared memory pool, with a per-sequence block table that maps logical positions to physical blocks, like virtual memory pages in an operating system.

> [!DEF] Prefix caching
> Keeping the KV cache of already-processed token prefixes (such as a shared system prompt) after a request ends, so later requests that start with the same tokens skip recomputing them; SGLang's RadixAttention organises these prefixes in a radix tree.

> [!DEF] Chunked prefill
> Splitting a long prompt's prefill into chunks and mixing each chunk into ordinary decode steps under a fixed per-step token budget, so a long prompt never freezes decoding for other users.

## The problem

Requests arrive at random times, with prompts from 10 to 100,000 tokens and output lengths nobody knows in advance. The previous lesson showed that throughput comes from large decode batches and that KV memory caps the batch.

Naive servers waste both. **Static batching** waits for the longest request in a batch before starting new ones. **Contiguous KV allocation** reserves memory for the maximum possible length of every request. **Recomputing shared prompts** (the same system prompt on every request) wastes prefill compute. And a long prefill arriving mid-stream freezes every decoding user for hundreds of milliseconds.

## The intuition

```diagram
{"type":"timeline","title":"8 requests, 4 batch slots: static vs continuous batching","width":420,"lanes":["slot 1","slot 2","slot 3","slot 4"],"max":11,"tick":1,"unit":"decode steps","spans":[{"lane":"slot 1","start":0,"end":3,"label":"R1","kind":"work"},{"lane":"slot 1","start":3,"end":7,"label":"","kind":"bubble"},{"lane":"slot 2","start":0,"end":7,"label":"R2","kind":"work"},{"lane":"slot 3","start":0,"end":2,"label":"R3","kind":"work"},{"lane":"slot 3","start":2,"end":7,"label":"","kind":"bubble"},{"lane":"slot 4","start":0,"end":5,"label":"R4","kind":"work"},{"lane":"slot 4","start":5,"end":7,"label":"","kind":"bubble"},{"lane":"slot 1","start":7,"end":11,"label":"R5","kind":"work"},{"lane":"slot 2","start":7,"end":9,"label":"R6","kind":"work"},{"lane":"slot 2","start":9,"end":11,"label":"","kind":"bubble"},{"lane":"slot 3","start":7,"end":10,"label":"R7","kind":"work"},{"lane":"slot 3","start":10,"end":11,"label":"","kind":"bubble"},{"lane":"slot 4","start":7,"end":10,"label":"R8","kind":"work"},{"lane":"slot 4","start":10,"end":11,"label":"","kind":"bubble"}],"steps":[{"spans":[{"lane":"slot 1","start":0,"end":3,"label":"R1","kind":"work"},{"lane":"slot 1","start":3,"end":7,"label":"","kind":"bubble"},{"lane":"slot 2","start":0,"end":7,"label":"R2","kind":"work"},{"lane":"slot 3","start":0,"end":2,"label":"R3","kind":"work"},{"lane":"slot 3","start":2,"end":7,"label":"","kind":"bubble"},{"lane":"slot 4","start":0,"end":5,"label":"R4","kind":"work"},{"lane":"slot 4","start":5,"end":7,"label":"","kind":"bubble"},{"lane":"slot 1","start":7,"end":11,"label":"R5","kind":"work"},{"lane":"slot 2","start":7,"end":9,"label":"R6","kind":"work"},{"lane":"slot 2","start":9,"end":11,"label":"","kind":"bubble"},{"lane":"slot 3","start":7,"end":10,"label":"R7","kind":"work"},{"lane":"slot 3","start":10,"end":11,"label":"","kind":"bubble"},{"lane":"slot 4","start":7,"end":10,"label":"R8","kind":"work"},{"lane":"slot 4","start":10,"end":11,"label":"","kind":"bubble"}],"note":"Static batching: R1-R4 run together until the longest (R2, 7 steps) finishes; finished slots sit idle (bubbles) and R5-R8 wait in the queue. Done at step 11."},{"spans":[{"lane":"slot 1","start":0,"end":3,"label":"R1","kind":"work"},{"lane":"slot 2","start":0,"end":7,"label":"R2","kind":"work"},{"lane":"slot 3","start":0,"end":2,"label":"R3","kind":"work"},{"lane":"slot 4","start":0,"end":5,"label":"R4","kind":"work"},{"lane":"slot 3","start":2,"end":6,"label":"R5","kind":"work"},{"lane":"slot 1","start":3,"end":5,"label":"R6","kind":"work"},{"lane":"slot 1","start":5,"end":8,"label":"R7","kind":"work"},{"lane":"slot 4","start":5,"end":8,"label":"R8","kind":"work"},{"lane":"slot 2","start":7,"end":8,"label":"","kind":"idle"},{"lane":"slot 3","start":6,"end":8,"label":"","kind":"idle"}],"note":"Continuous (iteration-level) batching: a slot is refilled the step after its request finishes. Same work, done at step 8, and new requests start sooner (better TTFT)."}]}
```

> [!ANALOGY]
> Static batching is a tour bus that leaves only when full and returns only when the last passenger is done sightseeing. Continuous batching is a metro: people board and leave at every stop, and the train never waits for one slow passenger.

## How it works

### 1. Continuous batching

Orca (Yu et al., OSDI 2022) schedules at the granularity of one **iteration** (one decode step) rather than one request. Before each step the scheduler removes finished sequences and admits waiting ones if KV memory allows. Because attention is per-sequence, sequences of different lengths can share a step; only the matmuls are batched, over the concatenated tokens.

### 2. PagedAttention: virtual memory for the KV cache

vLLM (Kwon et al., *Efficient Memory Management for Large Language Model Serving with PagedAttention*, SOSP 2023) splits each sequence's KV into **blocks** of a fixed number of tokens (16 by default) placed anywhere in a preallocated pool. A per-sequence **block table** maps logical blocks to physical blocks, and the attention kernel follows the table.

```diagram
{"type":"array","title":"Block tables map each sequence onto a shared pool (16 tokens per block)","rows":[
 {"label":"table A","cells":[7,1,3]},
 {"label":"GPU pool","cells":["·","A1","·","A2","·","·","·","A0"],"hl":[7,1,3]}],
 "note":"Sequence A (40-token prompt) needs 3 blocks. Its table maps logical blocks 0, 1, 2 to physical blocks 7, 1, 3: anywhere in memory, nothing reserved in advance.",
 "steps":[
  {"note":"Sequence A (40-token prompt) needs 3 blocks. Its table maps logical blocks 0, 1, 2 to physical blocks 7, 1, 3: anywhere in memory, nothing reserved in advance."},
  {"rows":[{"label":"table A","cells":[7,1,3,5],"hl":[3]},{"label":"GPU pool","cells":["·","A1","·","A2","·","A3","·","A0"],"hl":[5]}],"note":"After 8 generated tokens block 2 is full; the next token takes one more block (5). Waste is at most one partly filled block per sequence."},
  {"rows":[{"label":"table A","cells":[7,1,3,5]},{"label":"table B","cells":[7,1,4],"ok":[0,1]},{"label":"GPU pool","cells":["·","A1","·","A2","B2","A3","·","A0"],"ok":[7,1],"hl":[4]}],"note":"Sequence B starts with the same 32-token system prompt, so its table points at A's blocks 7 and 1 (reference count 2). Only its tail block 4 is new."},
  {"rows":[{"label":"table B","cells":[7,1,4]},{"label":"GPU pool","cells":["·","A1","·","·","B2","·","·","A0"],"ok":[7,1],"dim":[3,5]}],"note":"A finishes: blocks 3 and 5 return to the free list; 7 and 1 survive because B still uses them. Prefix caching keeps them even after B ends, in case a later request matches."}]}
```

Consequences: memory waste drops from most of the reservation to under one block per sequence; blocks can be **shared** with reference counts and copy-on-write (parallel sampling, beam search, common prefixes); and the scheduler can **preempt** a sequence by freeing (and later recomputing) or swapping its blocks when memory runs out. The paper reports 2–4× throughput over FasterTransformer and Orca at the same latency.

### 3. Prefix caching and RadixAttention

Many requests share prefixes: system prompts, few-shot examples, earlier turns of a chat, the same document with different questions. SGLang (Zheng et al., 2023; NeurIPS 2024) keeps finished requests' KV in a **radix tree** keyed by token sequences, evicting least-recently-used leaves when memory is needed. A new request walks the tree, reuses the longest cached prefix, and prefills only the rest. The paper reports up to 6.4× higher throughput on prefix-heavy workloads. vLLM's automatic prefix caching does the same with a hash of each full block's tokens (and everything before it).

```diagram
{"type":"tree","title":"A radix tree of cached KV","root":{"label":"(root)","children":[
 {"label":"system prompt S","id":"s","children":[
  {"label":"S + 5-shot examples","id":"f","children":[{"label":"question 1"},{"label":"question 2"}]},
  {"label":"S + chat turn 1","id":"c","children":[{"label":"turn 2"}]}]}]},
 "hl":["s"],"caption":"Every request below 'system prompt S' reuses its KV; only the suffixes below it need prefill. LRU evicts leaves first, so shared ancestors live longest."}
```

### 4. Chunked prefill

A 30,000-token prompt prefilled in one step can take seconds, and every decoding user stalls for that long. Sarathi-Serve (Agrawal et al., OSDI 2024) sets a **token budget** per step (say 512–2,048 tokens), splits prefills into chunks, and builds each step from all ongoing decode tokens plus as much prefill as fits. Decode steps are memory-bound and leave compute idle; prefill chunks fill that idle compute nearly for free, and inter-token latency stays bounded. The cost: a long prompt's TTFT rises a little, since its chunks re-read the growing KV.

### 5. Disaggregated prefill and decode

> [!DEF] Service-level objective (SLO)
> A target that a service promises to meet for a measured quantity, usually a latency percentile, such as "99% of requests get their first token within 2 seconds".

> [!DEF] Disaggregated serving (prefill/decode disaggregation)
> Running the prefill phase and the decode phase of LLM requests on separate pools of GPUs, transferring each request's KV cache from a prefill GPU to a decode GPU, so each pool can be sized and configured for its own bottleneck.

Prefill wants compute and is judged on TTFT; decode wants memory bandwidth and capacity and is judged on TPOT. On the same GPUs they interfere. **DistServe** (Zhong et al., OSDI 2024) and **Splitwise** (Patel et al., ISCA 2024) run them on separate pools: prefill GPUs compute the prompt's KV and ship it to a decode GPU over NVLink or RDMA. Each pool can use its own parallelism and batch size and be scaled independently to meet its SLO. **Mooncake** (Moonshot AI, 2024) adds a cluster-wide KV store in CPU memory and SSD so caches outlive GPUs.

## Worked example

**Memory and scheduling, simulated** (code below; 200 requests, prompts 50–500 tokens, long-tailed outputs averaging ~200, 2,048 max length):

1. KV slots actually needed: 104,294. Contiguous reservation for 2,048 tokens per request: 409,600: **75% wasted**. Paged with 16-token blocks: 105,712: **1.3% wasted**. Roughly 3.9× more requests fit in the same memory.
2. Decode iterations at batch 32: static batching 6,756, continuous batching 2,802: **2.4× fewer steps** for the same tokens, before counting the larger batch that paging allows.

**Cost of disaggregation.** A 2,000-token prompt for a Llama-3-70B-class model carries \( 2000 \times 320 \) KiB ≈ 625 MiB of KV. Over a 50 GB/s RDMA link that is ~13 ms, small beside a several-hundred-ms prefill, and it can be streamed layer by layer while prefill continues.

## In code

> [!TRY] Why paging and continuous batching win (tested)
> ```python
> import numpy as np
>
> rng = np.random.default_rng(0)
> n_req, max_len, block = 200, 2048, 16
> prompt = rng.integers(50, 500, n_req)            # prompt lengths
> output = rng.geometric(1 / 200, n_req)           # output lengths: unknown in advance, long-tailed
> used = prompt + np.minimum(output, max_len - prompt)
>
> contig = n_req * max_len                         # reserve max_len slots per request
> paged = (np.ceil(used / block) * block).sum()    # round each request up to whole blocks
> print(f"used {used.sum():,} | contiguous {contig:,} ({1 - used.sum() / contig:.0%} wasted)"
>       f" | paged {int(paged):,} ({1 - used.sum() / paged:.1%} wasted)")
>
> def static_steps(lengths, B):                    # each batch runs until its longest member ends
>     return sum(max(lengths[i:i + B]) for i in range(0, len(lengths), B))
>
> def continuous_steps(lengths, B):
>     queue, slots, steps = list(lengths), [], 0
>     while queue or slots:
>         while queue and len(slots) < B:          # refill free slots every iteration
>             slots.append(queue.pop(0))
>         steps += 1
>         slots = [s - 1 for s in slots if s > 1]
>     return steps
>
> out = list(np.minimum(output, max_len))
> print("decode iterations at batch 32: static", static_steps(out, 32), "continuous", continuous_steps(out, 32))
> ```
> Add a token budget per step and a long prompt arriving at step 100, and compare the worst inter-token gap with and without chunking.

> [!CODE] Turning the features on in vLLM (not run here: needs a Linux GPU server)
> ```python
> from vllm import LLM, SamplingParams
> llm = LLM(
>     model="meta-llama/Llama-3.1-70B-Instruct",
>     tensor_parallel_size=4,             # TP across 4 GPUs: weights and KV split by heads
>     gpu_memory_utilization=0.90,        # everything not used by weights becomes the KV block pool
>     enable_prefix_caching=True,         # hash-based block reuse for shared prefixes
>     enable_chunked_prefill=True,        # mix prefill chunks into decode steps...
>     max_num_batched_tokens=2048,        # ...under this per-step token budget
>     kv_cache_dtype="fp8",               # halve KV bytes per token
> )
> outs = llm.generate(["Explain PagedAttention."] * 64, SamplingParams(max_tokens=256))
> ```
> The equivalent server is `vllm serve <model> --tensor-parallel-size 4 ...`; SGLang's is `python -m sglang.launch_server` with radix caching on by default.

## Pitfalls

> [!PITFALL] Measuring throughput without latency
> A server can always raise throughput by batching more and letting TPOT grow. Report throughput **at an SLO** (for example p99 TPOT ≤ 50 ms and p99 TTFT ≤ 2 s), measured with a realistic arrival process, not a closed loop that fires the next request instantly.

> [!PITFALL] Prefix caching that never hits
> Cache keys are exact token prefixes. Putting a timestamp or user id at the start of the system prompt makes every request unique. Put variable content at the end.

> [!PITFALL] Preemption storms
> Admitting too many requests on optimistic output-length guesses leads to repeated preemption and recomputation when KV runs out. Watch the preemption counter; leave headroom.

> [!DEEP] What experts know about serving engines
> - **The scheduler is the product.** Each step it chooses which decodes run, which prefill chunks join, what to preempt and what to evict, under memory and SLO constraints. Policies (FCFS, priority, fairness across tenants, prefix-aware routing across replicas) matter as much as kernels.
> - **CPU overhead is real.** Building block tables, sampling and detokenising for hundreds of sequences per step can rival a few-ms GPU step. Modern engines overlap step \( n+1 \)'s scheduling with step \( n \)'s execution, run sampling on the GPU, and capture decode steps in CUDA graphs bucketed by batch size.
> - **Page size trade-off.** Bigger blocks mean fewer table entries and more efficient kernels but more internal waste and coarser sharing; SGLang uses one-token pages in its radix tree, vLLM defaults to 16 tokens. FlashInfer (2024–2025) provides attention kernels for arbitrary page layouts.
> - **Cache-aware routing.** With many replicas, sending a request to the replica that already holds its prefix (consistent hashing on the prefix, or a global index) turns prefix caching from a per-GPU into a fleet-wide win; this is a key part of systems like Mooncake and the llm-d / Dynamo style KV-aware routers.
> - **Disaggregation is not always better.** It costs KV transfers, two pools to size, and lower utilisation when the prefill/decode ratio shifts. With chunked prefill, colocated serving is competitive for many workloads; disaggregation wins when TTFT and TPOT SLOs are both tight and prompts are long.
> - **Structured outputs.** Constrained decoding (JSON schemas, grammars) masks invalid tokens every step; compressed finite-state machines (SGLang) and grammar engines (XGrammar, 2024) keep that mask computation off the critical path.

> [!REMEMBER]
> - Continuous batching schedules per decode step; PagedAttention stores KV in blocks with a block table, cutting waste to under one block per sequence.
> - Prefix caching / RadixAttention reuse KV for shared prefixes; chunked prefill bounds inter-token latency by mixing prompt chunks into decode steps.
> - Disaggregation separates compute-bound prefill from bandwidth-bound decode, paying a KV transfer to meet both SLOs.

### Check yourself
- What does continuous batching change compared with static batching? :: It admits and retires requests every decode iteration, so slots never wait for the longest request in a batch.
- How does PagedAttention reduce KV waste? :: KV is allocated in small fixed-size blocks on demand via a per-sequence block table, so only the last partial block is wasted instead of a max-length reservation.
- What does RadixAttention cache and how does it evict? :: KV for token prefixes in a radix tree shared across requests; it evicts least-recently-used leaves first so shared ancestors survive.
- What problem does chunked prefill solve? :: Long prefills stalling all decoding users; splitting them into chunks within a per-step token budget bounds inter-token latency and uses decode's idle compute.
- Why disaggregate prefill and decode, and what does it cost? :: They have opposite bottlenecks and SLOs and interfere when colocated; separate pools can be tuned independently at the cost of transferring KV between them.

### Flashcards
- Orca (OSDI 2022) :: Iteration-level (continuous) batching: schedule every decode step.
- vLLM / PagedAttention (SOSP 2023) :: KV in fixed-size blocks with block tables; near-zero waste, sharing, preemption; 2–4× throughput.
- SGLang RadixAttention :: LRU radix tree of KV keyed by token prefixes; up to 6.4× throughput on prefix-heavy workloads.
- Sarathi-Serve (OSDI 2024) :: Chunked prefill with a per-step token budget: stall-free decoding.
- DistServe / Splitwise (2024) :: Separate prefill and decode GPU pools; transfer KV; scale each for its SLO.
- KV transfer for disaggregation (70B, 2k prompt) :: ~625 MiB, ~13 ms at 50 GB/s.
- Simulated KV waste :: Contiguous max-length reservation 75% vs 16-token pages 1.3%.

# Speculative decoding: draft models, Medusa, EAGLE and the acceptance math
<!-- mins: 20 | tags: speculative decoding, medusa, eagle, mtp, inference latency -->

> [!TLDR]
> A decode step reads all the weights to produce one token per sequence, leaving the tensor cores mostly idle. **Speculative decoding** spends that idle compute: a cheap drafter guesses \( \gamma \) tokens, the big model checks all of them in **one** forward pass, and a rejection-sampling rule decides which drafts to keep so that the output follows exactly the big model's distribution. With per-token acceptance rate \( \alpha \), each target pass yields \( \frac{1-\alpha^{\gamma+1}}{1-\alpha} \) tokens on average. Drafters range from a small separate model (Leviathan et al. and Chen et al., 2023) to extra heads (Medusa, 2024) to feature-level draft layers (EAGLE 1–3, 2024–2025).

> [!DEF] Speculative decoding
> An inference speed-up in which a cheap drafter proposes several next tokens and the large target model checks them all in one forward pass, keeping the drafts that pass an acceptance test; the output distribution is exactly the target model's.

> [!DEF] Drafter (draft model)
> The cheap component that proposes tokens in speculative decoding: a small separate model, extra prediction heads on the target, a light layer reading the target's hidden states, or simple n-gram lookup.

> [!DEF] Acceptance rate (α)
> In speculative decoding, the probability that a single drafted token is accepted by the target model; it equals the overlap \( \sum_x \min(p(x), q(x)) \) of the target's and drafter's next-token distributions.

## The problem

Single-stream decode of a large model runs at a few percent of peak FLOP/s, because reading the weights takes far longer than using them. Verifying 5 tokens costs about the same as producing 1: the weights are read once either way, and 5 tokens of compute still fit far below the ridge.

But tokens are sequential: you cannot compute token \( t+2 \) without token \( t+1 \). The trick is to **guess** future tokens cheaply and then **verify** the guesses in parallel.

## The intuition

> [!ANALOGY]
> A junior writer drafts the next sentence; the senior editor reads the whole draft in one sitting, keeps the words they would have written themselves, crosses out the first one they disagree with, writes their own word there, and hands it back. The editor's time per sitting barely depends on the draft's length, so every accepted word is a free word.

```diagram
{"type":"array","title":"One speculative step: draft 4, verify in one target pass","rows":[
 {"label":"draft (q)","cells":["the","cat","sat","on","·"]}],
 "note":"The drafter proposes 4 tokens autoregressively: cheap, because the drafter is small.",
 "steps":[
  {"note":"The drafter proposes 4 tokens autoregressively: cheap, because the drafter is small."},
  {"rows":[{"label":"draft (q)","cells":["the","cat","sat","on","·"],"ok":[0,1,2]},{"label":"target p","cells":["✓","✓","✓","?","?"]}],"note":"The target runs ONE forward pass over the prefix plus all 4 drafts, giving its distribution at 5 positions. 'the', 'cat', 'sat' pass the test u < p(x)/q(x)."},
  {"rows":[{"label":"draft (q)","cells":["the","cat","sat","on","·"],"ok":[0,1,2],"bad":[3]},{"label":"output","cells":["the","cat","sat","down","·"],"ok":[0,1,2],"hl":[3]}],"note":"'on' fails the test. Replace it with a sample from the residual max(0, p - q): here 'down'. Everything after the rejection is discarded."},
  {"rows":[{"label":"output","cells":["the","cat","sat","down","·"],"ok":[0,1,2,3]}],"note":"4 tokens from one target pass instead of 1. Had all 4 drafts been accepted, the 5th position's distribution gives a bonus token: γ + 1 tokens."}]}
```

## How it works

### The acceptance rule (speculative sampling)

At each drafted position, with target distribution \( p \) and draft distribution \( q \) over the vocabulary, for drafted token \( x \sim q \):

1. Accept \( x \) with probability \( \min\!\big(1, \tfrac{p(x)}{q(x)}\big) \).
2. If rejected, sample a replacement from \( p'(x) = \dfrac{\max(0,\ p(x) - q(x))}{\sum_y \max(0,\ p(y) - q(y))} \) and stop.
3. If all \( \gamma \) drafts are accepted, sample one bonus token from the target's next distribution.

> [!MATH] Why the output is exactly \( p \)
> The probability of emitting \( x \) is "drafted and accepted" plus "some rejection, then resampled to \( x \)":
>
> $$
> q(x)\min\!\Big(1, \frac{p(x)}{q(x)}\Big) + \Big(1 - \sum_y \min(p(y), q(y))\Big)\, p'(x) = \min(p(x), q(x)) + \max(0, p(x) - q(x)) = p(x)
> $$
>
> The rejection probability \( 1 - \sum_y \min(p, q) \) equals \( \sum_y \max(0, p - q) \), the normaliser of \( p' \), so the two terms combine exactly. (Leviathan, Kalman and Matias, *Fast Inference from Transformers via Speculative Decoding*, ICML 2023; Chen et al., *Accelerating Large Language Model Decoding with Speculative Sampling*, DeepMind 2023.)

With greedy decoding the rule reduces to "accept while the draft equals the target's argmax".

### How many tokens per target pass

> [!DEF] Total variation distance (TV)
> A measure of how different two probability distributions are: half the sum of the absolute differences of their probabilities, from 0 (identical) to 1 (no overlap); it is the largest difference in probability they can assign to any event.

The per-token acceptance probability is \( \alpha = \sum_x \min(p(x), q(x)) = 1 - \mathrm{TV}(p, q) \), one minus the total-variation distance. Treating positions as independent, the number of accepted drafts before the first rejection is geometric, capped at \( \gamma \), plus one token (correction or bonus):

$$
\mathbb{E}[\text{tokens per target pass}] = \frac{1 - \alpha^{\gamma+1}}{1 - \alpha}
\qquad
\text{speedup} \approx \frac{1 - \alpha^{\gamma+1}}{(1 - \alpha)(1 + \gamma c)}
$$

Here \( \gamma \) is the number of drafted tokens and \( c \) the cost of one draft step relative to one target step. The speedup assumes the verify pass costs the same as a normal decode step, which holds while \( B(\gamma + 1) \) tokens stay below the ridge.

```diagram
{"type":"plot","title":"Expected tokens per target pass","x":[0,0.95],"y":[1,7],"xlabel":"acceptance rate α","ylabel":"tokens","series":[
 {"label":"γ = 2","fn":"(1 - x**3) / (1 - x)"},
 {"label":"γ = 4","fn":"(1 - x**5) / (1 - x)"},
 {"label":"γ = 8","fn":"(1 - x**9) / (1 - x)","style":"dashed"}],
 "marks":[{"at":[0.8,3.36],"label":"α=0.8, γ=4: 3.36"}],
 "caption":"Longer drafts only pay off when α is high: at α = 0.6 going from 4 to 8 drafts adds almost nothing."}
```

### Where drafts come from

- **Separate small model** from the same family (e.g., 1B drafting for 70B): simple, needs a matching tokenizer, adds memory and its own KV cache.
- **N-gram / prompt lookup**: copy continuations of n-grams that already appear in the prompt. Free, and strong for code editing, retrieval and summarisation, where outputs repeat inputs.
- **Medusa** (Cai et al., 2024): extra decoding heads on the target's last hidden state predict tokens \( t+2, t+3, \dots \) in parallel; the top candidates form a **tree**, verified in one pass with a tree-shaped attention mask. Medusa-1 (frozen backbone) reports over 2.2× speedup, Medusa-2 (joint fine-tuning) 2.3–3.6×.
- **EAGLE** (Li et al., 2024): a single small transformer layer drafts autoregressively at the **feature** level, taking the target's top-layer hidden states plus the token sampled one step ahead, which removes much of the drafter's uncertainty. **EAGLE-2** grows the draft tree dynamically by the drafter's confidence. **EAGLE-3** (2025) drops the feature-prediction loss, fuses low, middle and high-layer features, and trains on its own outputs ("training-time test"); it reports up to 6.5× speedup at batch 1, about 1.4× over EAGLE-2, and +38% throughput at batch 64 in SGLang.
- **Multi-token prediction heads** trained with the model: DeepSeek-V3's MTP module, reused as a drafter, reports 85–90% acceptance of the second token and about 1.8× tokens per second.

## Worked example

**Choosing \( \gamma \)** with drafter cost \( c = 0.05 \):

| α | γ = 2 | γ = 4 | γ = 6 | γ = 8 |
|---|---|---|---|---|
| 0.6 | 1.96 tok, 1.78× | 2.31 tok, 1.92× | 2.43 tok, 1.87× | 2.47 tok, 1.77× |
| 0.8 | 2.44 tok, 2.22× | 3.36 tok, 2.80× | 3.95 tok, 3.04× | 4.33 tok, 3.09× |
| 0.9 | 2.71 tok, 2.46× | 4.10 tok, 3.41× | 5.22 tok, 4.01× | 6.13 tok, 4.38× |

The best \( \gamma \) rises with \( \alpha \): about 4 at \( \alpha = 0.6 \), 7–8 at 0.8, more at 0.9. Real systems adapt \( \gamma \) (or the tree) per step.

**Simulation check** (code below): target \( p = [0.5, 0.3, 0.15, 0.05] \), draft \( q = [0.4, 0.4, 0.1, 0.1] \), so \( \alpha = 0.4 + 0.3 + 0.1 + 0.05 = 0.85 \). With \( \gamma = 4 \): simulated 3.705 tokens per pass vs formula 3.709, and the emitted token frequencies are [0.501, 0.301, 0.149, 0.049]: the target distribution, as the proof promised.

**Batch interaction.** At batch 64 with \( \gamma = 4 \), verification processes 320 tokens per step: past the H100's ~295 ridge, verification is no longer free, and rejected drafts become wasted compute. Speculation is a latency tool that fades at high throughput; servers enable it for small batches or tune \( \gamma \) by load.

## In code

> [!TRY] Speculative sampling preserves the target distribution (tested)
> ```python
> import numpy as np
>
> def expected_tokens(alpha, gamma):
>     return (1 - alpha ** (gamma + 1)) / (1 - alpha)
>
> def speculative_step(p, q, gamma, rng):
>     out = []
>     for _ in range(gamma):
>         x = rng.choice(len(q), p=q)                    # draft proposes x ~ q
>         if rng.random() < min(1.0, p[x] / q[x]):       # accept with prob min(1, p/q)
>             out.append(x)
>         else:                                          # reject: resample from the residual
>             r = np.maximum(p - q, 0)
>             out.append(rng.choice(len(p), p=r / r.sum()))
>             return out
>     out.append(rng.choice(len(p), p=p))                # all accepted: bonus token from the target
>     return out
>
> rng = np.random.default_rng(0)
> p = np.array([0.5, 0.3, 0.15, 0.05])                   # target model
> q = np.array([0.4, 0.4, 0.1, 0.1])                     # cheaper, slightly wrong draft
> alpha = np.minimum(p, q).sum()                         # 0.85 = 1 - total variation distance
> rounds = [speculative_step(p, q, 4, rng) for _ in range(20000)]
> emitted = np.concatenate(rounds)
> print(f"alpha={alpha:.2f}: simulated {np.mean([len(r) for r in rounds]):.3f} tokens/pass,"
>       f" formula {expected_tokens(alpha, 4):.3f}")
> print("empirical:", np.round(np.bincount(emitted, minlength=4) / len(emitted), 3), "target:", p)
> ```
> Make \( q \) worse (for example uniform) and confirm that \( \alpha \) falls but the output distribution stays exactly \( p \).

> [!CODE] Greedy verification in PyTorch: one pass, many tokens (tested with a toy target)
> ```python
> import torch
>
> @torch.no_grad()
> def verify_greedy(target, prefix, draft):            # prefix (1, T), draft (1, g) token ids
>     seq = torch.cat([prefix, draft], dim=1)           # (1, T + g)
>     logits = target(seq).logits                       # (1, T + g, V): one forward for all positions
>     pred = logits[:, prefix.shape[1] - 1:, :].argmax(-1)   # (1, g + 1): target's choice at each slot
>     match = (pred[:, :-1] == draft).int().cumprod(dim=1)   # 1 until the first mismatch
>     n = int(match.sum())                              # accepted draft tokens
>     return torch.cat([draft[:, :n], pred[:, n:n + 1]], dim=1)   # accepted + one correction/bonus
> ```
> A real engine reuses the KV cache for the prefix (only \( g \) new positions are computed) and rolls back the KV entries of rejected tokens.

## Pitfalls

> [!PITFALL] Measuring acceptance on the wrong data
> \( \alpha \) depends on the task and the sampling temperature: drafts match code and templated text well and creative sampling poorly. Measure on your production traffic, at your temperature.

> [!PITFALL] Ignoring the KV-cache bookkeeping
> Rejected tokens leave KV entries behind in both target and drafter. Engines must roll them back (or overwrite them); with paged KV and trees this is where most implementation bugs live.

> [!PITFALL] Expecting speedups at large batch
> Once the verify pass is compute-bound, every rejected draft costs real FLOPs. Speculation can then lower throughput (the EAGLE-3 paper shows the original EAGLE dropping below 1× at batch 24).

> [!DEEP] What experts know about speculative decoding
> - **The independence assumption is optimistic.** Acceptance is correlated across positions (easy stretches and hard stretches), and later positions are harder because the drafter conditions on its own guesses. EAGLE-3's "training-time test" trains the drafter on its own rollouts precisely to keep late-position acceptance high.
> - **Trees beat chains.** With a budget of \( k \) verify tokens, a tree of candidates (several options at early positions) yields more expected accepted tokens than one chain of length \( k \), because the first positions matter most. Tree attention masks let one pass verify all branches; dynamic trees (EAGLE-2) spend the budget where the drafter is uncertain.
> - **Typical acceptance.** Medusa-2 also proposes accepting any candidate with target probability above an entropy-dependent threshold. This is faster but no longer exactly preserves the target distribution: a quality trade-off, unlike standard speculative sampling.
> - **Lossless at temperature 0 needs care.** Batched verification changes kernel reduction orders, so the verifier's argmax can differ in the last bits from non-speculative decoding (the batch-invariance problem from the numerics lesson); bitwise reproducibility needs batch-invariant kernels.
> - **Self-speculation.** Layer-skipping drafts (LayerSkip, 2024; early-exit), MTP heads and EAGLE-style heads avoid a second model; they share the target's KV and weights in memory, which matters on memory-limited servers.
> - **Systems view.** Speculation converts spare FLOPs into lower latency. It composes with quantisation (fewer weight bytes per step) and with continuous batching, but the scheduler must account for variable tokens per sequence per step.

> [!REMEMBER]
> - Draft cheaply, verify \( \gamma \) tokens in one target pass, accept with \( \min(1, p/q) \), resample from \( \max(0, p-q) \): the output distribution is exactly the target's.
> - Tokens per pass \( = (1-\alpha^{\gamma+1})/(1-\alpha) \) with \( \alpha = \sum \min(p, q) \).
> - It is a latency tool for memory-bound decode; the benefit shrinks as batch size pushes verification past the ridge.

### Check yourself
- Why is verifying γ drafted tokens about as cheap as generating one? :: Decode is memory-bound: the weights are read once per forward either way, and γ+1 tokens of compute stay far below the ridge at small batch.
- What is the acceptance rule and why is it lossless? :: Accept with min(1, p/q), else resample from normalised max(0, p−q); the two cases sum to exactly p(x).
- Expected tokens per target pass for α = 0.8 and γ = 4? :: (1 − 0.8^5)/(1 − 0.8) ≈ 3.36.
- How does EAGLE's drafter differ from a separate small model? :: It is a lightweight layer that drafts from the target's own hidden features (plus the next token), so it is far more accurate per FLOP and shares the target's context.
- Why does speculative decoding help less at large batch? :: Verification of B(γ+1) tokens becomes compute-bound, so rejected drafts waste real compute instead of free idle cycles.

### Flashcards
- Speculative sampling acceptance :: Accept draft x with prob \( \min(1, p(x)/q(x)) \); on rejection sample from \( \max(0, p-q) \) normalised.
- Acceptance rate α :: \( \sum_x \min(p(x), q(x)) = 1 - \mathrm{TV}(p, q) \).
- Tokens per target pass :: \( (1-\alpha^{\gamma+1})/(1-\alpha) \).
- Speedup with draft cost c :: \( \frac{1-\alpha^{\gamma+1}}{(1-\alpha)(1+\gamma c)} \).
- Medusa (2024) :: Extra heads predict several future tokens; tree attention verifies candidates; 2.2× (frozen) to 2.3–3.6× (joint).
- EAGLE-3 (2025) :: Feature-fusion drafter trained with training-time test; up to 6.5× at batch 1, ~1.4× over EAGLE-2.
- DeepSeek-V3 MTP as drafter :: 85–90% acceptance of the second token, ~1.8× tokens per second.

# Quantization in depth: GPTQ, AWQ, SmoothQuant, FP8 and KV-cache quantization
<!-- mins: 24 | tags: quantization, gptq, awq, smoothquant, fp8, int4, kv cache -->

> [!TLDR]
> Quantization stores numbers in fewer bits: \( q = \operatorname{round}(x/s) \) with a scale \( s \) per tensor, channel, group or block. **Weight-only** 4-bit quantization (W4A16) cuts the bytes a memory-bound decode step must read by ~4×; **weight + activation** quantization (W8A8 in int8 or fp8, W4A4 in fp4) also uses faster tensor cores, helping compute-bound prefill and large batches; **KV-cache** quantization raises the batch that fits. The hard part is outliers. **GPTQ** (2022) fixes rounding error with second-order error feedback, **AWQ** (2023) protects salient weight channels by rescaling, and **SmoothQuant** (2022) moves activation outliers into the weights.

> [!DEF] Quantization
> Storing (and optionally computing with) numbers in a low-bit format such as int8, int4 or fp8, by dividing each value by a scale factor and rounding; the original value is approximately recovered by multiplying back by the scale.

> [!DEF] Quantization granularity
> How many values share one scale factor: one per tensor, per output channel, per group of 32-128 consecutive values, or per block; finer granularity means smaller error but more scale storage.

> [!DEF] Post-training quantization (PTQ)
> Quantizing an already-trained model using only a small calibration dataset and no further training, as GPTQ, AWQ and SmoothQuant do; the alternative, quantization-aware training (QAT), simulates rounding during training.

> [!DEF] Activation outlier
> A feature channel whose activation values are 10-100× larger than the rest, which appears consistently in LLMs above a few billion parameters and forces a coarse quantization scale on every value that shares its scale.

## The problem

From the inference lesson: a decode step costs about (weight bytes + KV bytes) / bandwidth. Halve the bytes and you nearly halve the step at small batch. A 70B model at 4 bits (~37 GB with group scales) fits on one 80 GB GPU instead of needing two to four.

Naive rounding fails at low bit-widths. LLMs develop a few **outlier** features (activation channels 10–100× larger than the rest, appearing around 6.7B parameters, as LLM.int8() documented in 2022). One outlier sets the scale for its whole group and crushes every other value to a handful of levels.

## The intuition

> [!ANALOGY]
> Measuring a room where one wall is 50 m away and everything else is within 1 m, using a ruler with 255 marks. If the ruler must reach 50 m, each mark is 40 cm and your furniture all measures "0 or 1". Either use a separate ruler for the far wall (per-channel scales, mixed precision), or redraw the room so the far wall is closer and the furniture larger (SmoothQuant, rotations).

```diagram
{"type":"matrix","title":"SmoothQuant on 4 tokens × 4 channels (channel 2 is an outlier)","rows":["t0","t1","t2","t3"],"cols":["c0","c1","c2","c3"],"scale":"heat","digits":2,
 "values":[[0.5,-1.0,40,0.2],[1.2,0.3,-35,-0.6],[-0.8,0.9,52,0.4],[0.1,-0.5,-44,1.0]],"hl":[[0,2],[1,2],[2,2],[3,2]],
 "steps":[
  {"values":[[0.5,-1.0,40,0.2],[1.2,0.3,-35,-0.6],[-0.8,0.9,52,0.4],[0.1,-0.5,-44,1.0]],"hl":[[0,2],[1,2],[2,2],[3,2]],"note":"Activations X. Channel 2 holds values up to 52; everything else is within ±1.2."},
  {"values":[[0.41,-0.82,40.13,0],[1.23,0.41,-34.8,-0.41],[-0.82,0.82,52,0.41],[0,-0.41,-43.81,0.82]],"hl":[[0,3],[3,0],[1,1]],"note":"Per-tensor int8: step = 52/127 = 0.41. Small entries snap to 0 or ±0.41: 17% average error on the normal channels."},
  {"values":[[0.41,-0.77,1.75,0.17],[0.98,0.23,-1.53,-0.5],[-0.65,0.7,2.28,0.33],[0.08,-0.39,-1.93,0.84]],"hl":[[2,2]],"note":"Smooth: divide channel j by s_j = sqrt(max|X_j| / max|W_j|) (22.8 for channel 2, about 1.2 elsewhere). Max is now 2.28, step 0.018: error on normal channels falls to 1%."},
  {"values":[[0.41,-0.77,1.75,0.17],[0.98,0.23,-1.53,-0.5],[-0.65,0.7,2.28,0.33],[0.08,-0.39,-1.93,0.84]],"hl":[],"note":"Multiply row j of W by the same s_j, so (X / s)(s W) = X W exactly. W's channel-2 max grows from 0.1 to 2.28: both sides now quantise comfortably."}]}
```

## How it works

### The basic quantizer

Symmetric \( b \)-bit quantization of a group of values \( x \):

$$
s = \frac{\max |x|}{2^{b-1} - 1}, \qquad q = \operatorname{clamp}\!\big(\operatorname{round}(x / s),\, -(2^{b-1}-1),\, 2^{b-1}-1\big), \qquad \hat{x} = s\,q
$$

Here \( s \) is the scale, \( q \) the stored integer and \( \hat{x} \) the dequantised value. Rounding error is roughly uniform with standard deviation \( s/\sqrt{12} \), so error is proportional to the group's maximum: **granularity** (per-tensor → per-output-channel → per-group of 64–128 inputs → per-block) is the first lever. Asymmetric quantization adds a zero-point \( z \) to cover ranges not centred on zero.

### What to quantize

| Scheme | Stored | Compute | Helps |
|---|---|---|---|
| W8A16 / W4A16 (weight-only) | int8/int4 weights + group scales | dequantise to bf16 in the kernel, bf16 matmul | memory-bound decode, model fits on fewer GPUs |
| W8A8 int8 / fp8 | 8-bit weights and activations | int8 / fp8 tensor cores (2× bf16 on H100) | compute-bound prefill, large batches |
| W4A4 (NVFP4, MXFP4) | 4-bit both, block scales | fp4 tensor cores (Blackwell) | everything, if accuracy holds |
| KV cache fp8 / int4 / int2 | quantised K and V | dequantise inside attention | bigger batch, longer context |

### GPTQ: rounding with error feedback

> [!DEF] Calibration data
> A small sample of typical inputs (often a few hundred sequences) run through a model to record activation statistics, which post-training quantization methods use to choose scales or correct rounding errors.

> [!DEF] Hessian (of a layer's error)
> The matrix of second derivatives of a loss with respect to the weights; for a linear layer's squared output error it equals \( 2XX^\top \), and it tells how strongly errors in one weight interact with errors in another.

GPTQ (Frantar et al., *GPTQ: Accurate Post-Training Quantization for Generative Pre-trained Transformers*, 2022) minimises each layer's **output** error on calibration inputs \( X \), not the weight error:

$$
\min_{\hat W} \; \big\lVert W X - \hat{W} X \big\rVert_2^2
$$

It quantises one input column at a time. When column \( i \) is rounded with error \( \delta_i \), the remaining unquantised columns are adjusted to compensate, using the inverse Hessian \( H^{-1} \) with \( H = 2XX^\top \):

$$
W_{:, j} \leftarrow W_{:, j} - \frac{\delta_i}{[H^{-1}]_{ii}}\,[H^{-1}]_{ij} \quad \text{for } j > i
$$

This is the Optimal Brain Surgeon update (Hassibi and Stork, 1993) applied greedily in a fixed column order, with batched updates and a Cholesky factorisation to make it fast: the paper quantises 175B-parameter models to 3–4 bits in about 4 GPU-hours.

### AWQ: protect the channels that matter

AWQ (Lin et al., *AWQ: Activation-aware Weight Quantization*, 2023; MLSys 2024 best paper) observes that keeping just ~1% of weights in high precision, chosen by **activation** magnitude, recovers most of the accuracy. Mixed precision is awkward in kernels, so instead it multiplies salient input channels of \( W \) by \( s > 1 \) before quantising and divides the matching activations by \( s \) at runtime (folded into the previous op). Larger weights get relatively smaller rounding error. The scales \( s = s_X^{\alpha} \) are found by a small grid search over \( \alpha \) on calibration data; no backpropagation or reconstruction.

### SmoothQuant: make activations quantisable

For W8A8, activations must be quantised too, per token at runtime, and outlier channels ruin that. SmoothQuant (Xiao et al., 2022; ICML 2023) rescales each input channel \( j \):

$$
\hat{X} = X \operatorname{diag}(s)^{-1}, \quad \hat{W} = \operatorname{diag}(s)\,W, \qquad s_j = \frac{\max|X_j|^{\alpha}}{\max|W_j|^{1-\alpha}}
$$

with \( \alpha \approx 0.5 \) splitting the difficulty between both sides. The product \( \hat{X}\hat{W} = XW \) is unchanged, and \( s \) is folded into the preceding LayerNorm offline.

### FP8 and KV-cache quantization

- **FP8 (E4M3) W8A8** with per-channel weight scales and per-token activation scales is close to lossless for most LLMs and doubles tensor-core throughput on Hopper; it is the default "safe" production quantization in 2025–2026.
- **KV cache**: fp8 KV halves bytes per token with little loss. Going lower needs structure: KIVI (Liu et al., 2024) found **keys** have outlier **channels** (quantise per channel) while **values** do not (quantise per token), reaching 2-bit KV with small quality loss.

## Worked example

**Output error of one layer**, from the simulation below (64×128 weights, correlated inputs with 4 outlier channels; relative error of \( \hat W X \)):

```diagram
{"type":"bars","title":"int4 weight quantization: relative output error","items":[
 {"label":"per-tensor RTN","value":0.160},{"label":"per-row RTN","value":0.118},
 {"label":"group-32 RTN","value":0.096},{"label":"GPTQ, per-row","value":0.055,"hl":true}],
 "caption":"Finer scales help; error feedback (GPTQ) helps more, even with coarser per-row scales."}
```

- int8 is easy (0.9% per-tensor, 0.3% with GPTQ); int3 is hard (38% per-tensor, 13% with GPTQ).
- W8A8 with per-tensor int8 activations: 4.1% error; after SmoothQuant: 1.4%.

**Decode speed.** A 70B model in int4 with group-128 fp16 scales is about \( 70\text{B} \times 4.125/8 \approx 36 \) GB. One H100 reads it in ~11 ms: roughly the single-stream speed that bf16 needed four GPUs for, ignoring dequantisation overhead and KV traffic.

## In code

> [!TRY] RTN vs GPTQ vs SmoothQuant in NumPy (tested)
> ```python
> import numpy as np
>
> def quant(w, bits, axis=None, group=None):
>     """Symmetric round-to-nearest with absmax scales per tensor, per row (axis=1) or per group."""
>     qmax = 2 ** (bits - 1) - 1
>     if group:
>         g = w.reshape(w.shape[0], -1, group)
>         s = np.abs(g).max(axis=-1, keepdims=True) / qmax
>         return (np.round(g / s).clip(-qmax, qmax) * s).reshape(w.shape)
>     s = np.abs(w).max(axis=axis, keepdims=axis is not None) / qmax
>     return np.round(w / s).clip(-qmax, qmax) * s
>
> def gptq(W, X, bits, damp=0.01):
>     """Quantise columns in order; push each column's error onto later columns via H^-1, H = X X^T."""
>     W = W.copy()
>     H = X @ X.T
>     H += damp * np.mean(np.diag(H)) * np.eye(len(H))     # dampening for stability
>     Hinv = np.linalg.inv(H)
>     Q = np.zeros_like(W)
>     qmax = 2 ** (bits - 1) - 1
>     s = np.abs(W).max(axis=1) / qmax                      # per-row scale fixed up front
>     for i in range(W.shape[1]):
>         Q[:, i] = np.round(W[:, i] / s).clip(-qmax, qmax) * s
>         err = (W[:, i] - Q[:, i]) / Hinv[i, i]
>         W[:, i + 1:] -= np.outer(err, Hinv[i, i + 1:])    # compensate with the remaining weights
>         Hinv -= np.outer(Hinv[:, i], Hinv[i, :]) / Hinv[i, i]   # remove column i from the problem
>     return Q
>
> rng = np.random.default_rng(0)
> W = rng.standard_normal((64, 128)) * 0.02                 # (d_out, d_in)
> X = rng.standard_normal((128, 128)) @ rng.standard_normal((128, 512)) / np.sqrt(128)  # (d_in, n)
> X[:4] *= 20                                               # 4 outlier input channels
> ref = W @ X
> err = lambda Wq: np.linalg.norm(Wq @ X - ref) / np.linalg.norm(ref)
> for bits in (8, 4, 3):
>     print(f"int{bits}: tensor {err(quant(W, bits)):.4f} row {err(quant(W, bits, axis=1)):.4f} "
>           f"g32 {err(quant(W, bits, group=32)):.4f} GPTQ {err(gptq(W, X, bits)):.4f}")
>
> sm = np.sqrt(np.abs(X).max(axis=1) / np.abs(W).max(axis=0))   # SmoothQuant, alpha = 0.5
> Xs, Ws = X / sm[:, None], W * sm[None, :]                     # Ws @ Xs == W @ X
> plain = np.linalg.norm(W @ quant(X, 8) - ref) / np.linalg.norm(ref)
> smooth = np.linalg.norm(quant(Ws, 8, axis=1) @ quant(Xs, 8) - ref) / np.linalg.norm(ref)
> print(f"W8A8 per-tensor activations: plain {plain:.4f}, smoothed {smooth:.4f}")
> ```

> [!CODE] Packing int4 weights with group scales in PyTorch (tested on CPU)
> ```python
> import torch
>
> def quantize_int4_grouped(w, group=128):                   # w: (out, in) as in nn.Linear
>     out_f, in_f = w.shape
>     g = w.reshape(out_f, in_f // group, group)             # (out, in/group, group)
>     scale = g.abs().amax(-1, keepdim=True).clamp(min=1e-8) / 7
>     q = torch.clamp(torch.round(g / scale), -7, 7).to(torch.int8) + 8   # 1..15 fits a nibble
>     q = q.reshape(out_f, in_f).to(torch.uint8)
>     packed = q[:, 0::2] | (q[:, 1::2] << 4)                # (out, in/2): two weights per byte
>     return packed, scale.squeeze(-1).half()                # (out, in/group) fp16 scales
>
> w = torch.randn(4096, 4096) * 0.02
> packed, scale = quantize_int4_grouped(w)
> print(8 * (packed.numel() + 2 * scale.numel()) / w.numel(), "bits per weight")   # 4.125
> ```
> A W4A16 kernel (Marlin, Machete, or a Triton kernel) loads `packed` and `scale` tiles, unpacks and dequantises in registers, and feeds bf16 tensor cores: 4× fewer HBM bytes for the weights. On random Gaussian weights this RTN quantizer gives ~12% relative output error; GPTQ or AWQ would cut that substantially.

## Pitfalls

> [!PITFALL] Judging a quantised model by perplexity alone
> Perplexity hides failures on long context, math, code and tool calling. Evaluate on the tasks you serve, including long generations where errors compound.

> [!PITFALL] Expecting W4A16 to speed up prefill or big batches
> Weight-only quantization saves bytes, not FLOPs; once the matmul is compute-bound (prefill, batch beyond the ridge), dequantisation overhead can make it slower than bf16. For throughput at large batch, use W8A8 fp8 or fp4 tensor cores.

> [!PITFALL] Calibration data mismatch
> GPTQ, AWQ and SmoothQuant depend on calibration activations. Calibrating on generic web text and serving code or another language shifts the outlier pattern; use data that looks like production traffic.

> [!DEEP] What experts know about quantization
> - **Outliers are a structural property.** Massive activations concentrate in a few channels (often tied to specific tokens like the first token or delimiters) and are partly an artefact of attention sinks and normalisation. Methods either isolate them (LLM.int8() mixed precision, per-channel scales), migrate them (SmoothQuant, AWQ), or rotate them away: QuaRot (2024) and SpinQuant (2024) multiply by (learned or Hadamard) orthogonal matrices that leave the network's function unchanged but spread outliers evenly, enabling W4A4KV4.
> - **GPTQ's column order matters.** Quantising columns in order of decreasing Hessian diagonal ("act-order") helps accuracy but scatters group boundaries, complicating fast kernels; many deployments use act-order with static groups or skip it.
> - **Group size is a bits trade.** Group-128 with fp16 scales adds 0.125 bits per weight; group-32 adds 0.5. MX and NVFP4 formats standardise this trade in hardware (32 and 16 values per scale).
> - **Quantization-aware training (QAT)** simulates rounding in the forward pass and uses straight-through gradients; it recovers more accuracy than post-training methods at 4 bits and below, and several 2025 open-weight releases ship QAT-trained int4 or fp4 checkpoints.
> - **Kernels decide whether bits become speed.** A W4A16 GEMV must dequantise without becoming compute-bound on the unpacking, keep the weight tiles in a layout that coalesces, and overlap loads with math. Marlin (2024) reached near-ideal ~4× decode speedups at small batch on A100 by doing exactly this.
> - **KV quantization interacts with attention numerics.** Keys feed a softmax whose sensitivity grows with context length; per-channel key scales, keeping a recent window in full precision, and fp8 rather than int formats are common safety measures.

> [!REMEMBER]
> - \( q = \operatorname{round}(x/s) \); error scales with the group's maximum, so granularity and outlier handling decide accuracy.
> - Weight-only int4 speeds memory-bound decode; W8A8 fp8/int8 and fp4 speed compute-bound work; KV quantization raises capacity.
> - GPTQ = second-order error feedback; AWQ = scale salient channels chosen by activations; SmoothQuant = move activation outliers into weights.

### Check yourself
- Why does weight-only 4-bit quantization speed up decode but not prefill? :: Decode is memory-bound, so 4× fewer weight bytes cuts step time; prefill is compute-bound and still runs bf16 matmuls after dequantisation.
- What objective does GPTQ minimise and how does it reduce error? :: The layer output error ‖WX − ŴX‖² on calibration data; it quantises columns sequentially and updates the remaining columns using the inverse Hessian to compensate each rounding error.
- How does AWQ protect salient weights without mixed precision? :: It scales up the input channels with large activations before quantising (and scales the activations down), reducing their relative rounding error.
- What problem does SmoothQuant solve? :: Activation outlier channels that make per-token int8 activation quantization lossy; it divides activations and multiplies weights per channel so both become easy to quantise.
- How does KIVI quantise keys and values differently? :: Keys per channel (they have outlier channels) and values per token.

### Flashcards
- Symmetric quantizer :: \( s = \max|x|/(2^{b-1}-1) \), \( q = \operatorname{round}(x/s) \), \( \hat{x} = sq \).
- GPTQ (Frantar et al., 2022) :: Column-wise quantization with OBS-style inverse-Hessian error feedback; 175B models in ~4 GPU-hours.
- AWQ (Lin et al., 2023) :: Activation-aware per-channel scaling protects ~1% salient weights; no backprop.
- SmoothQuant (Xiao et al., 2022) :: \( s_j = \max|X_j|^\alpha / \max|W_j|^{1-\alpha} \); migrate outliers from activations to weights for W8A8.
- LLM.int8() (Dettmers et al., 2022) :: Keep outlier feature dimensions in fp16, the rest in int8.
- W4A16 vs W8A8 :: Weight-only saves bytes (decode); weight+activation also uses low-precision tensor cores (prefill, big batch).
- KIVI (2024) :: 2-bit KV cache: keys per-channel, values per-token.
- int4 group-128 bits per weight :: 4 + 16/128 = 4.125.

# Profiling: PyTorch profiler, Nsight Systems, Nsight Compute and reading traces
<!-- mins: 20 | tags: profiling, nsight, pytorch profiler, traces, performance debugging -->

> [!TLDR]
> Performance work is a loop: **estimate** (roofline, MFU), **measure** (a trace), **explain the gap**, fix the biggest item, repeat. Use tools from coarse to fine: step timers and MFU tell you *whether* there is a problem; the **PyTorch profiler** and **Nsight Systems** timelines tell you *where* time goes (which kernels, gaps, syncs, exposed communication); **Nsight Compute** tells you *why* one kernel is slow (memory vs compute throughput, occupancy, stalls). Every kernel ends up on the roofline: a fraction of peak FLOP/s or of peak bandwidth.

> [!DEF] Profiler
> A tool that records where a program spends its time (and often memory) while it runs, per function, per operation or per GPU kernel, so you can find what to optimise instead of guessing.

> [!DEF] Trace (timeline)
> A time-ordered recording of events, such as CPU function calls, kernel launches, GPU kernels, memory copies and communication, drawn as bars on parallel lanes so you can see what ran when and where the gaps are.

> [!DEF] Nsight Systems
> NVIDIA's low-overhead whole-program profiler that produces a timeline of CPU threads, CUDA API calls, GPU kernels, memory copies, NCCL communication and user-marked ranges across all streams and GPUs.

> [!DEF] Nsight Compute
> NVIDIA's kernel-level profiler that replays a single GPU kernel many times while reading hardware counters, reporting how close it comes to peak compute and memory throughput and why it stalls.

## The problem

A training step takes 4 s and your estimate says 2.8 s. The missing 1.2 s could be a slow kernel, many tiny kernels, the CPU not launching fast enough, a hidden `.item()` synchronisation, a collective that did not overlap, a data loader stall, or one straggler GPU. Each has a different fix, and guessing wrong costs days.

## The intuition

```diagram
{"type":"stack","title":"Profiling tools, coarse to fine","layers":[
 {"label":"Step time, tokens/s, MFU","sub":"is there a gap?","tag":"coarse"},
 {"label":"PyTorch profiler / HTA","sub":"ops, kernels, memory, per rank"},
 {"label":"Nsight Systems timeline","sub":"CPU, CUDA API, kernels, NCCL, NVTX","hl":true},
 {"label":"Nsight Compute","sub":"one kernel: SOL %, roofline, stalls","tag":"fine"}],
 "caption":"Go down a level only when the level above has told you where to look."}
```

> [!ANALOGY]
> A doctor does not start with an MRI. Temperature and pulse first (step time, MFU), then a blood panel (op-level profile), then imaging of the suspect organ (timeline), and only then a biopsy (per-kernel counters).

A timeline has two lanes that matter most: the **CPU thread** that launches work and the **GPU stream** that executes it. Their relationship tells you the regime.

```diagram
{"type":"timeline","title":"Reading a trace: who waits for whom?","width":420,"lanes":["CPU launch","GPU stream"],"max":12,"tick":1,"spans":[
 {"lane":"CPU launch","start":0,"end":1,"label":"L1","kind":"comm"},{"lane":"CPU launch","start":1,"end":2,"label":"L2","kind":"comm"},{"lane":"CPU launch","start":2,"end":3,"label":"L3","kind":"comm"},{"lane":"CPU launch","start":3,"end":12,"label":"waits (queue full / sync)","kind":"idle"},
 {"lane":"GPU stream","start":0.5,"end":4.5,"label":"K1 GEMM","kind":"work"},{"lane":"GPU stream","start":4.5,"end":8.5,"label":"K2 GEMM","kind":"work"},{"lane":"GPU stream","start":8.5,"end":12,"label":"K3","kind":"work"}],
 "steps":[
  {"note":"GPU-bound: the CPU launches far ahead and the GPU runs kernels back to back. Speed up the kernels (or do less work); the CPU is not the problem."},
  {"spans":[
   {"lane":"CPU launch","start":0,"end":2,"label":"L1","kind":"comm"},{"lane":"CPU launch","start":2,"end":4,"label":"L2","kind":"comm"},{"lane":"CPU launch","start":4,"end":6,"label":"L3","kind":"comm"},{"lane":"CPU launch","start":6,"end":8,"label":"L4","kind":"comm"},{"lane":"CPU launch","start":8,"end":10,"label":"L5","kind":"comm"},{"lane":"CPU launch","start":10,"end":12,"label":"L6","kind":"comm"},
   {"lane":"GPU stream","start":1.5,"end":2.3,"label":"","kind":"work"},{"lane":"GPU stream","start":2.3,"end":3.5,"label":"","kind":"bubble"},{"lane":"GPU stream","start":3.5,"end":4.3,"label":"","kind":"work"},{"lane":"GPU stream","start":4.3,"end":5.5,"label":"","kind":"bubble"},{"lane":"GPU stream","start":5.5,"end":6.3,"label":"","kind":"work"},{"lane":"GPU stream","start":6.3,"end":7.5,"label":"","kind":"bubble"},{"lane":"GPU stream","start":7.5,"end":8.3,"label":"","kind":"work"},{"lane":"GPU stream","start":8.3,"end":9.5,"label":"","kind":"bubble"},{"lane":"GPU stream","start":9.5,"end":10.3,"label":"","kind":"work"},{"lane":"GPU stream","start":10.3,"end":11.5,"label":"","kind":"bubble"}],
   "note":"Overhead-bound: each kernel finishes before the CPU has launched the next, so the GPU idles in gaps. Fix with fusion, torch.compile, or CUDA graphs, not faster kernels."},
  {"spans":[
   {"lane":"CPU launch","start":0,"end":1,"label":"L1","kind":"comm"},{"lane":"CPU launch","start":1,"end":5,"label":".item() sync","kind":"idle","hl":true},{"lane":"CPU launch","start":5,"end":6,"label":"L2","kind":"comm"},{"lane":"CPU launch","start":6,"end":7,"label":"L3","kind":"comm"},
   {"lane":"GPU stream","start":0.5,"end":5,"label":"K1","kind":"work"},{"lane":"GPU stream","start":5,"end":5.5,"label":"","kind":"bubble"},{"lane":"GPU stream","start":5.5,"end":9.5,"label":"K2","kind":"work"},{"lane":"GPU stream","start":9.5,"end":12,"label":"K3","kind":"work"}],
   "note":"A synchronisation (.item(), printing a tensor, a data-dependent shape) makes the CPU wait for the GPU, then the GPU waits for the next launch: a gap appears at every sync."}]}
```

## How it works

### Level 1: is there a gap?

Time steps with CUDA events or after `torch.cuda.synchronize()` (CUDA is asynchronous: a Python timer around a launch measures the launch, not the kernel). Convert to tokens/s and **MFU** and compare with your estimate. Skip the first iterations: they include compilation, cuBLAS autotuning, lazy module loading and allocator warm-up.

### Level 2: the PyTorch profiler

`torch.profiler` records CPU ops, the CUDA kernels each op launched, tensor shapes and memory, and exports a Chrome/Perfetto trace. Sort by **self CUDA time** to see where GPU time goes; read the trace to see gaps. **Holistic Trace Analysis** (HTA, Meta) aggregates traces from many ranks: temporal breakdown (compute / communication / idle), communication-computation overlap, and kernel statistics per rank, which is how stragglers and exposed collectives are found in distributed jobs. `torch.cuda.memory._record_memory_history()` plus the memory visualiser shows what is alive at the peak.

### Level 3: Nsight Systems

`nsys profile` records the whole process with low overhead: CPU threads and their CUDA API calls, every kernel and memcpy on every stream, NCCL kernels, and **NVTX** ranges you add (`torch.cuda.nvtx.range_push("step")`). Use it to see overlap across streams, launch latency, synchronisation and multi-GPU behaviour, and to get per-kernel time summaries (`--stats=true`).

### Level 4: Nsight Compute

`ncu` replays one kernel many times while reading hardware counters. Its "Speed of Light" section gives achieved compute and memory throughput as a percentage of peak, which places the kernel on the roofline. Deeper sections show occupancy, warp stall reasons (waiting on memory, barriers, the math pipe), shared-memory bank conflicts, L2 hit rate and uncoalesced accesses. Expect 10–100× slowdowns while profiling: target specific kernels with `-k` and `-c`.

### What to look for in any trace

| Symptom in the trace | Likely cause | Typical fix |
|---|---|---|
| Gaps between short kernels | launch / Python overhead | fusion, `torch.compile`, CUDA graphs |
| `cudaStreamSynchronize` / `.item()` mid-step | host sync | remove syncs, keep values on GPU |
| Big elementwise / norm kernels | memory-bound ops | fusion (compile, custom Triton) |
| GEMMs far below peak | bad shapes, fp32, small tiles | pad to multiples of 64–128, bf16/fp8, bigger batch |
| NCCL kernel not overlapping compute | exposed communication | bucket sizes, prefetch, overlap settings |
| One rank's step longer than others | straggler, imbalance | per-rank comparison (HTA), fix the hardware or data |

## Worked example: a profiled MLP block

**Nsight Systems on an RTX 3050 Ti laptop GPU** (PyTorch 2.5.1, fp16): LayerNorm → Linear(1024→4096) → GELU → Linear(4096→1024), input \( 8 \times 512 \) tokens, forward + backward, 8 steps (code below).

1. **GEMMs are 82% of kernel time** (4 GEMM kernels, ~2.6 ms each). One forward GEMM is \( 2 \times 4096 \times 1024 \times 4096 = 34.4 \) GFLOP in 2.62 ms: **13.1 TFLOP/s**, close to the ~15 TFLOP/s this GPU reached in the inference lesson's GEMM benchmark. Kernel names tell you the path: `ampere_fp16_s1688gemm...` and `cutlass_80_tensorop_f16_s16816gemm...` are tensor-core kernels.
2. **GELU forward takes 408 µs** for \( 8 \times 512 \times 4096 \) halves: read + write 67 MB, so **~165 GB/s**, about 94% of the GPU's ~176 GB/s. It is at its roof; the only fix is not doing the round trip, i.e. fusing GELU into the first GEMM's epilogue. GELU backward (606 µs, 3.2%) is the same story.
3. The `.float().pow(2).mean()` loss adds casts, a `pow`, a `mul` and reductions: about 6% of kernel time for a line of Python. Fusion again.
4. CPU side: `cudaLaunchKernel` median ~30 µs on this Windows laptop (Linux servers are typically a few µs). With 2.6 ms GEMMs the CPU keeps up easily; the GPU is the bottleneck.

**Verdict**: GPU-bound, GEMMs near their achievable peak, ~10–15% in memory-bound epilogues that compile or a fused kernel would remove. A faster GEMM library would not help much; fewer bytes would.

## In code

> [!TRY] Put a measured kernel on the roofline (tested)
> ```python
> def diagnose(name, ms, flops, bytes_moved, peak_flops=989e12, peak_bw=3.35e12, launch_us=5):
>     """Classify one measured kernel: compute-bound, memory-bound or overhead-bound."""
>     t = ms / 1e3
>     ideal = max(flops / peak_flops, bytes_moved / peak_bw)       # roofline time
>     if t < 3 * launch_us * 1e-6:
>         verdict = "overhead-bound: fuse it or capture a CUDA graph"
>     elif flops / peak_flops >= bytes_moved / peak_bw:
>         verdict = f"compute-bound, {flops / t / peak_flops:.0%} of peak FLOP/s"
>     else:
>         verdict = f"memory-bound, {bytes_moved / t / peak_bw:.0%} of peak bandwidth"
>     print(f"{name:10s} {ms * 1e3:8.1f} us (roofline {ideal * 1e6:7.1f} us) -> {verdict}")
>
> N = 8192
> diagnose("matmul", 1.60, 2 * N**3, 3 * N * N * 2)              # bf16 8192^3 GEMM on H100: 69% of peak
> diagnose("layernorm", 0.22, 8 * 16384 * N, 2 * 16384 * N * 2)  # memory-bound, 73% of bandwidth
> diagnose("tiny add", 0.004, 4096, 3 * 4096 * 2)                # overhead-bound
> # Laptop numbers from the worked example (peak ~15 TFLOP/s measured, 176 GB/s):
> diagnose("gelu", 0.408, 8 * 512 * 4096 * 8, 2 * 8 * 512 * 4096 * 2, peak_flops=15e12, peak_bw=176e9)
> ```

> [!CODE] Profiling a training step (tested on an RTX 3050 Ti)
> ```python
> import torch, torch.nn as nn
> from torch.profiler import profile, ProfilerActivity, record_function
>
> d = 1024
> model = nn.Sequential(nn.LayerNorm(d), nn.Linear(d, 4 * d), nn.GELU(), nn.Linear(4 * d, d)).cuda().half()
> x = torch.randn(8, 512, d, device="cuda", dtype=torch.half, requires_grad=True)   # (B, T, C)
>
> def step():
>     torch.cuda.nvtx.range_push("step")             # shows up as a named range in Nsight Systems
>     model(x).float().pow(2).mean().backward()
>     torch.cuda.nvtx.range_pop()
>
> for _ in range(3): step()                          # warm up before measuring
> torch.cuda.synchronize()
> with profile(activities=[ProfilerActivity.CPU, ProfilerActivity.CUDA], record_shapes=True) as prof:
>     for _ in range(5):
>         with record_function("train_step"):
>             step()
>     torch.cuda.synchronize()
> print(prof.key_averages().table(sort_by="self_cuda_time_total", row_limit=10))
> prof.export_chrome_trace("trace.json")             # open in https://ui.perfetto.dev
> ```
> From a shell (both run here for the worked example, except `ncu`):
> `nsys profile -t cuda,nvtx --stats=true -o rep python train.py` for the timeline and kernel summary;
> `ncu --set full -k regex:gemm -c 1 python train.py` for one GEMM's counters (needs GPU performance-counter permissions).

## Pitfalls

> [!PITFALL] Timing asynchronous code with a CPU timer
> `t0 = time.time(); y = model(x); print(time.time() - t0)` measures how long it took to *queue* the kernels. Synchronise first, or use CUDA events.

> [!PITFALL] Profiling the first iterations
> They contain compilation, autotuning, lazy loading and allocator growth. Use a profiler `schedule(wait, warmup, active)` or skip the first steps.

> [!PITFALL] Trusting a profile with the profiler's overhead in it
> Shape recording, stack collection and memory profiling slow the CPU side and can turn a GPU-bound program into an apparently overhead-bound one. Profile with minimal options first, then add detail for a narrower window.

> [!DEEP] What experts know about performance investigations
> - **Always compare with a bound.** "This kernel takes 400 µs" means nothing; "this kernel moves 67 MB in 400 µs, over 90% of peak bandwidth" means "stop optimising it; remove it". Every line of a profile should be converted to a fraction of compute or bandwidth peak.
> - **Distributed traces need alignment.** Ranks' clocks differ; HTA and Nsight's multi-report views align on collectives. Look at the *slowest* rank for each collective: the others' NCCL kernels appear long only because they are waiting.
> - **NCCL kernel time is not bandwidth.** A long `ncclKernel` can be mostly waiting for a peer. Compare its duration with bytes / bus bandwidth to separate slow links from late peers.
> - **Clocks and power.** Datacenter GPUs throttle under power or thermal limits; large GEMMs on H100 often run below boost clock. Lock clocks (`nvidia-smi -lgc`) for microbenchmarks and record clocks in production traces before blaming a kernel.
> - **Continuous profiling.** Large fleets sample traces from production jobs (e.g., a few steps every N minutes) and alert on regressions in MFU, exposed communication, or step-time variance; one-off profiling misses intermittent problems such as a degrading NIC.
> - **Compiler-generated code.** For `torch.compile`, `TORCH_LOGS=output_code` prints the generated Triton kernels and `tlparse` summarises graph breaks and recompilations; profile names like `triton_poi_fused_...` map back to those kernels.

> [!REMEMBER]
> - Estimate first, then measure; convert every measured kernel to a fraction of peak FLOP/s or bandwidth.
> - PyTorch profiler / Nsight Systems answer *where*; Nsight Compute answers *why* for one kernel.
> - Gaps mean overhead or syncs, long elementwise kernels mean missed fusion, long NCCL kernels may mean a late peer.

### Check yourself
- Why can a Python timer around a CUDA call be wrong? :: CUDA launches are asynchronous; the timer measures queuing unless you synchronise or use CUDA events.
- What does a trace with gaps between short GPU kernels indicate? :: The GPU is overhead-bound: the CPU cannot launch kernels fast enough; fuse, compile or use CUDA graphs.
- What does Nsight Compute's Speed of Light section tell you? :: Achieved compute and memory throughput as a percentage of peak, placing the kernel on the roofline.
- The profiled GELU kernel moved 67 MB in 408 µs on a 176 GB/s GPU. What should you do? :: It runs at ~94% of bandwidth, so it cannot get much faster; eliminate the round trip by fusing GELU into the GEMM epilogue.
- What is HTA used for? :: Analysing traces from many ranks: compute/communication/idle breakdowns, overlap and stragglers in distributed training.

### Flashcards
- Profiling ladder :: Step time & MFU → PyTorch profiler / HTA → Nsight Systems timeline → Nsight Compute per kernel.
- Nsight Systems :: Low-overhead timeline of CPU threads, CUDA API, kernels, memcpy, NCCL and NVTX ranges.
- Nsight Compute :: Kernel replay with hardware counters: SOL %, roofline, occupancy, stall reasons.
- Three trace patterns :: Back-to-back kernels (GPU-bound), gaps between short kernels (overhead-bound), gaps at syncs (host synchronisation).
- Measured 3050 Ti MLP profile :: GEMMs 82% of kernel time at ~13 TFLOP/s; GELU at ~165 GB/s (~94% of bandwidth).
- Timing CUDA correctly :: Warm up, then CUDA events or synchronize before reading a CPU clock.

# Cost and capacity planning: from GPU-hours to dollars per million tokens
<!-- mins: 20 | tags: cost, capacity planning, serving economics, tokens per dollar, training budget -->

> [!TLDR]
> The price of a token is GPU dollars per second divided by tokens per second, corrected for how busy the GPUs really are. Everything from the previous lessons feeds that ratio: decode throughput (bandwidth and batch), prefill throughput (FLOPs and MFU), KV memory (maximum batch), and utilisation over the day. Output tokens cost several times more than input tokens because decode is memory-bound and prefill is compute-bound. Capacity planning runs the same model backwards: from peak demand and SLOs to the number of GPUs.

> [!DEF] GPU-hour
> One GPU used for one hour; the standard unit for renting accelerators and for stating training or serving budgets.
> *Example:* 1,024 GPUs running for 21 days use about 516,000 GPU-hours.

> [!DEF] Cost per million tokens
> The serving cost of generating (or reading) one million tokens: the price of a GPU-hour divided by the tokens one GPU produces in an hour, adjusted for the fraction of paid time the GPU actually spends serving.

> [!DEF] Utilisation (serving)
> The average fraction of paid GPU time that is spent serving traffic at the planned rate; daily traffic peaks and headroom for spikes typically keep it between 30% and 70%.

> [!DEF] Capacity planning
> Working out how much hardware a service needs: converting forecast peak demand and latency targets into tokens per second, then into busy GPUs, then adding headroom and redundancy to get the number of replicas to provision.

## The problem

Someone asks: "What will it cost per million tokens to serve our 70B model, and how many GPUs do we need for launch?" Or: "Can we afford to pretrain a 70B model on 2T tokens?" A systems engineer should answer within a factor of two in ten minutes, before any benchmark, and then know which benchmark would tighten the estimate.

## The intuition

```diagram
{"type":"flow","title":"The cost chain","gap":[175,88],"nodes":[
 {"id":"hw","label":"$ per GPU-hour","sub":"contract, region","col":0,"row":0},
 {"id":"tps","label":"tokens/s per GPU","sub":"roofline + batch","col":1,"row":0,"hl":true},
 {"id":"u","label":"utilisation","sub":"traffic shape","col":0,"row":1},
 {"id":"c","label":"$ per 1M tokens","kind":"note","col":2,"row":0.5},
 {"id":"slo","label":"latency SLO","sub":"caps batch","col":1,"row":1}],
 "edges":[{"from":"hw","to":"c"},{"from":"tps","to":"c","hl":true},{"from":"u","to":"c"},{"from":"slo","to":"tps","label":"limits"}],
 "caption":"Hardware price is negotiated once; tokens per second per GPU is where engineering moves the number."}
```

> [!ANALOGY]
> A taxi company's cost per passenger-kilometre: the car's hourly cost, divided by passengers carried per hour, divided by the fraction of the day it is actually driving someone. Bigger cars (batching) lower the cost per passenger until the detours (latency) become unacceptable.

## How it works

### The cost formula

$$
\frac{\$}{10^6\ \text{tokens}} = \frac{p_{\text{GPU}}}{3600 \cdot r \cdot u} \times 10^6
$$

Here \( p_{\text{GPU}} \) is the price per GPU-hour, \( r \) the tokens per second one GPU produces at the target SLO, and \( u \) the average utilisation (the fraction of paid time spent serving at that rate, typically 30–70% for interactive traffic with daily peaks).

### Throughput per GPU, from first principles

**Decode** (memory-bound, from the inference lesson), for a replica of \( n \) GPUs serving batch \( B \) at average context \( \bar s \):

$$
t_{\text{step}} \approx \frac{W + B\,\bar{s}\,\text{KV}_{\text{tok}}}{n\,\beta\,\eta}, \qquad r_{\text{decode}} = \frac{B}{n\,t_{\text{step}}}
$$

where \( W \) is weight bytes, \( \beta \) HBM bandwidth per GPU and \( \eta \) the achieved fraction of it (0.5–0.8).

**Prefill** (compute-bound):

$$
r_{\text{prefill}} \approx \frac{\pi \cdot \text{MFU}}{2N}
$$

with \( N \) the active parameter count and \( \pi \) the dense peak in the serving precision.

### Capacity, backwards

1. Peak demand in tokens/s: requests/s × (input tokens, output tokens).
2. GPU-seconds per second: \( \text{out}/r_{\text{decode}} + \text{in}/r_{\text{prefill}} \).
3. Check concurrency with **Little's law**: in-flight requests = arrival rate × time in system. That sets the batch and the KV memory you must hold.
4. Add headroom (target 60–70% of capacity at peak), round up to whole replicas, and add redundancy across failure domains.

## Worked example: Llama-3-70B-class model on H100s

**Assumptions** (adjust to your contract): FP8 weights (70 GB) and FP8 KV cache (160 KiB per token), one replica = 8 × H100 SXM, 60% of HBM bandwidth achieved, average context 4,096, **$4 per GPU-hour** (December 2026 market rates for H100 SXM span roughly $2–3 at neoclouds to $6–12 on-demand at hyperscalers), 50% average utilisation.

**Output tokens (decode)**, from the code below:

```diagram
{"type":"bars","title":"$ per 1M output tokens vs batch size","unit":"$","log":true,"items":[
 {"label":"B=1 (228 tok/s/user)","value":78.13},
 {"label":"B=8 (213 tok/s/user)","value":10.42},
 {"label":"B=32 (176 tok/s/user)","value":3.16},
 {"label":"B=128 (103 tok/s/user)","value":1.35,"hl":true},
 {"label":"B=256 (67 tok/s/user)","value":1.04}],
 "caption":"Batching cuts cost 58× from batch 1 to 128 while per-user speed halves; the SLO decides where to stop."}
```

At batch 128: step 9.7 ms, 103 tokens/s per user, 1,650 tokens/s per GPU: \( 4 / (1650 \times 3600 \times 0.5) \times 10^6 \approx \$1.35 \) per million output tokens.

**Input tokens (prefill).** FP8 dense peak ~1,979 TFLOP/s at 50% MFU: \( 0.5 \times 1979 \times 10^{12} / (2 \times 70 \times 10^9) \approx 7{,}070 \) tokens/s per GPU: about **$0.31 per million input tokens**, ~4× cheaper than output. That ratio is why API price lists charge more for output, and why prefix caching (which skips prefill) is offered as a discount.

**Capacity for launch.** Peak 2,000 requests/min, 1,500 input + 400 output tokens each:

1. Output: \( 33.3 \times 400 = 13{,}333 \) tokens/s ÷ 1,650 = 8.1 GPUs. Input: \( 33.3 \times 1500 = 50{,}000 \) tokens/s ÷ 7,070 = 7.1 GPUs. Total ≈ 15.2 GPUs busy at peak.
2. With 65% headroom target: \( 15.2 / 0.65 \approx 23 \) GPUs → **3 replicas of 8**.
3. Little's law: time in system ≈ 0.5 s TTFT + 400 × 9.7 ms ≈ 4.4 s, so ~146 requests in flight, about 49 per replica. Each replica therefore runs at batch ~49 (steps of ~6.4 ms), not 128: the spare capacity shows up as lower latency, and it is what absorbs a spike, since a replica can grow its batch toward 128 before TPOT reaches its limit. KV: ~146 × 1,700 average tokens × 160 KiB ≈ 41 GB across the fleet: fits.

Note the logic: 1,650 tokens/s per GPU is the throughput at the **largest batch the SLO allows**, which defines a replica's maximum sustainable load. Sizing with it and then adding headroom is correct; dividing demand by the throughput at whatever batch happens to occur is circular, because that batch itself depends on the number of replicas.

**A training budget.** 70B dense on 2T tokens: \( 6 \times 70\text{B} \times 2\text{T} = 8.4 \times 10^{23} \) FLOPs. At 45% MFU on bf16 H100s: \( 8.4 \times 10^{23} / (989 \times 10^{12} \times 0.45) \approx 1.9 \times 10^9 \) GPU-seconds = **524k GPU-hours**: ~21 days on 1,024 GPUs, about $1.6M at $3 per GPU-hour before failures, restarts, ablations and evaluation (often another 1.5–3×).

## In code

> [!TRY] A serving cost model (tested)
> ```python
> def decode_tokens_per_s(n_gpu, bw, weight_bytes, kv_per_tok, batch, avg_ctx, bw_eff=0.6):
>     """Memory-bound decode: each step streams the weights once plus every sequence's KV cache."""
>     step_s = (weight_bytes + batch * avg_ctx * kv_per_tok) / (n_gpu * bw * bw_eff)
>     return batch / step_s, step_s
>
> def dollars_per_million(tokens_per_s_per_gpu, gpu_hour=4.0, utilisation=0.5):
>     return gpu_hour / (tokens_per_s_per_gpu * 3600 * utilisation) * 1e6
>
> kv_fp8 = 2 * 80 * 8 * 128 * 1                     # Llama-3-70B KV per token with FP8 KV cache (bytes)
> for batch in (1, 8, 32, 128, 256):
>     tps, step = decode_tokens_per_s(8, 3.35e12, 70e9, kv_fp8, batch=batch, avg_ctx=4096)
>     per_gpu = tps / 8
>     print(f"batch {batch:3d}: step {step * 1e3:5.1f} ms, {1 / step:4.0f} tok/s/user, "
>           f"{per_gpu:6,.0f} tok/s/GPU, ${dollars_per_million(per_gpu):6.2f} per 1M output tokens")
>
> prefill = 0.5 * 1979e12 / (2 * 70e9)              # FP8 peak x MFU / FLOPs per token
> print(f"prefill {prefill:,.0f} tok/s/GPU, ${dollars_per_million(prefill):.2f} per 1M input tokens")
> ```
> Add a latency SLO (for example TPOT ≤ 40 ms) and return the cheapest batch that meets it; then try a 4-GPU replica and an 8B model.

> [!CODE] Capacity check with Little's law
> ```python
> req_per_s, inp, out = 2000 / 60, 1500, 400
> gpu_s_per_s = req_per_s * out / 1650 + req_per_s * inp / 7070   # decode at the SLO-limited batch + prefill
> gpus = gpu_s_per_s / 0.65                                       # keep 35% headroom at peak
> latency = 0.5 + out * 0.0097                                    # TTFT + output tokens x TPOT
> in_flight = req_per_s * latency                                 # Little's law: L = lambda * W
> print(f"{gpu_s_per_s:.1f} busy GPUs -> provision {gpus:.0f}; {in_flight:.0f} requests in flight")
> ```

## Pitfalls

> [!PITFALL] Pricing at peak throughput and 100% utilisation
> Interactive traffic has daily peaks; capacity sized for the peak sits half idle at night. Use measured or forecast average utilisation, or fill troughs with batch jobs (offline evaluation, synthetic data, discounted batch APIs).

> [!PITFALL] Ignoring prompt length
> Long-context workloads (RAG, agents, codebases) have 10–100× more input than output tokens. Prefill then dominates cost and TTFT, and prefix caching hit rate becomes the most important number.

> [!PITFALL] Comparing GPUs by FLOPs for decode
> Decode cost per token scales with **bytes per second per dollar** (and HBM capacity for batch), not FLOP/s per dollar. A GPU with 2× FLOPs and the same bandwidth barely changes decode cost.

> [!DEEP] What experts know about inference economics
> - **Quantization is a price cut.** FP8 halves weight and KV bytes versus bf16, roughly doubling decode throughput per GPU at the same batch, and doubles prefill FLOP/s; FP4 on Blackwell halves them again. Most of the 2023–2026 drop in token prices came from such per-GPU throughput gains plus speculative decoding and batching, not cheaper GPUs.
> - **MoE economics.** Compute per token follows active parameters, but memory follows total parameters, so MoE models need many GPUs per replica (large EP) and large batches to keep experts busy. At scale they are cheap per token; at low traffic they are expensive, because the minimum replica is big.
> - **Disaggregation and heterogeneity.** Prefill pools want FLOP/s per dollar; decode pools want bandwidth and memory per dollar. Separate pools can use different GPU types or parallelism and be scaled to the input/output mix.
> - **Energy.** An H100 SXM draws up to ~700 W; an 8-GPU server ~10 kW with cooling. At $0.10 per kWh that is ~$1 per server-hour against ~$24–80 per server-hour of rental, so energy is a small share of cost for renters but the binding constraint for builders (data-centre power, not chips, limited many 2025–2026 deployments). Tokens per joule is the long-run metric.
> - **Reliability overhead.** Replicas across zones, spare capacity for failures and rolling upgrades, and load-balancer headroom commonly add 20–50% to the raw GPU count.
> - **Training versus serving.** A frontier model's training run is a one-off cost; serving cost scales with usage and, for popular models, exceeds training cost within months. That is why labs invest heavily in inference efficiency and why serving-time cost shapes architecture choices (GQA/MLA, MoE, multi-token prediction).

> [!REMEMBER]
> - $ per 1M tokens = GPU-hour price / (3600 × tokens/s per GPU × utilisation) × 10⁶.
> - Decode throughput comes from bandwidth and batch (bounded by KV memory and SLO); prefill throughput from FLOPs × MFU; output tokens cost several times input tokens.
> - Capacity: demand in tokens/s → GPU-seconds per second → headroom → replicas; check concurrency and KV with Little's law.

### Check yourself
- Why are output tokens priced higher than input tokens? :: Decode is memory-bound (one weight read per step for B tokens) while prefill is compute-bound (thousands of tokens per weight read), so a GPU produces far fewer output tokens per second.
- Estimate $ per 1M output tokens at 1,650 tokens/s per GPU, $4/GPU-hour, 50% utilisation. :: 4 / (1650 × 3600 × 0.5) × 10⁶ ≈ $1.35.
- How many GPU-hours to train a 70B dense model on 2T tokens at 45% MFU on H100? :: 6 × 70e9 × 2e12 / (989e12 × 0.45) / 3600 ≈ 524k GPU-hours.
- What does Little's law give you in capacity planning? :: The number of requests in flight (arrival rate × time in system), which sets the batch and KV memory needed.
- Why is decode cost tied to memory bandwidth rather than FLOPs? :: Each decode step's time is dominated by reading weights and KV from HBM, so tokens per second scale with bytes per second.

### Flashcards
- Cost per 1M tokens :: \( p_{GPU} / (3600 \cdot r \cdot u) \times 10^6 \).
- Decode throughput per GPU :: \( B / (n\,t_{step}) \) with \( t_{step} \approx (W + B\bar{s}\,\text{KV}_{tok})/(n\beta\eta) \).
- Prefill throughput per GPU :: \( \pi \cdot \text{MFU} / (2N) \): ~7,000 tok/s for 70B in FP8 on H100 at 50% MFU.
- 70B FP8 on 8×H100, batch 128 :: ~9.7 ms step, ~103 tok/s per user, ~1,650 tok/s per GPU, ~$1.35 per 1M output tokens at $4/h and 50% utilisation.
- Training compute rule :: FLOPs ≈ 6 × params × tokens; GPU-hours = FLOPs / (peak × MFU × 3600).
- Little's law :: In-flight requests = arrival rate × time in system.

# LLM systems rapid-fire: questions you will get in the room
<!-- mins: 18 | tags: review, rapid-fire, interview, gpu, kernels, parallelism, inference, serving -->

> [!TLDR]
> A review deck for the whole track: one-line answers to the questions that come up in infra interviews and design reviews at GPU, model and inference companies, plus a ten-line calculator that reproduces the track's key numbers. Answer each out loud in under 30 seconds before reading the answer; the lesson in brackets is where to go back if you cannot.

> [!DEF] Bottleneck (binding bound)
> The one resource, among compute, memory bandwidth, communication and launch overhead, whose limit sets how fast a piece of work runs; speeding up any other resource leaves the time unchanged.
> *Example:* a batch-1 decode step of a 70B model is bound by HBM bandwidth, so faster tensor cores would not help.

## How to use this lesson

Cover the answer, say yours, then compare. A strong systems answer has three parts: the **bound** (compute, memory, communication or overhead), **one number** that shows the bound, and **the fix** that moves work to a cheaper budget.

```diagram
{"type":"mindmap","width":520,"center":"Recall","branches":[
 {"label":"Hardware model","items":["989 TFLOP/s, 3.35 TB/s","Ridge ≈ 295","NVLink 450 GB/s","NIC 50 GB/s"]},
 {"label":"Kernels","items":["Tiling, fusion","Online softmax","Triton, compile","CUDA graphs"]},
 {"label":"Numerics","items":["bf16 + fp32 master","fp8 block scales","NVFP4 16-blocks"]},
 {"label":"Training scale","items":["16 B/param","2(n−1)/n·S","h/t ≥ π/3β","(p−1)/(m+p−1)"],"hl":true},
 {"label":"Inference","items":["Decode ≈ B FLOP/B","KV = 2·L·Hkv·d·b","Paged KV","Speculation"]},
 {"label":"Money","items":["MFU 40–50%","$/1M = p/(3600·r·u)","6·N·D"]}]}
```

> [!ANALOGY]
> This is the pre-flight checklist, not the manual. You already know the material; under pressure, short spoken recall beats re-reading.

## The questions

**Hardware and the performance model**
- **What bounds any GPU step?** \( t \approx \max(F/\pi, B/\beta, C/\beta_{net}) + t_{\text{overhead}} \): compute, memory, communication, overhead. [Map]
- **H100 SXM numbers to know?** ~989 TFLOP/s dense bf16 (1,979 fp8), 3.35 TB/s HBM3, 80 GB, 132 SMs, 50 MB L2, NVLink ~900 GB/s bidirectional. [GPU architecture]
- **What is the ridge point and its H100 value?** \( \pi/\beta \): about 295 FLOP/byte in bf16; below it a kernel is memory-bound. [Roofline]
- **Why does a GPU keep many warps resident?** To hide memory latency: when one warp stalls, another issues; bytes in flight = bandwidth × latency. [GPU architecture]
- **Intensity of a square bf16 matmul?** \( n/3 \) FLOP/byte, so compute-bound above \( n \approx 900 \) on H100. [Roofline]
- **How do you tell overhead-bound from a trace?** CPU busy launching, GPU showing gaps between short kernels. [Three regimes; Profiling]

**Kernels and compilers**
- **What does coalescing mean?** A warp's 32 accesses should hit consecutive addresses so they are served by few 32-byte sectors; strided access multiplies traffic. [CUDA model]
- **Why tile a matmul?** Each tile loaded into shared memory is reused \( T \) times, cutting global traffic by \( T \); register tiling raises reuse again. [Tiling]
- **Why is fusing elementwise ops nearly free?** They are memory-bound; extra FLOPs on data already in registers cost nothing until ~80 FLOPs per element on H100. [Three regimes; Fusion]
- **What does Triton abstract away?** Per-thread indexing: you write block-level operations on tiles; the compiler handles coalescing, shared memory and tensor-core instructions. [Triton]
- **`torch.compile` in one line?** Dynamo captures Python into a graph with guards, Inductor fuses ops into generated Triton kernels; `reduce-overhead` adds CUDA graphs. [Fusion]
- **When do CUDA graphs help?** When the GPU waits on launches (small batches, decode); they replay a recorded kernel sequence with one launch. Static shapes and addresses required. [Fusion]

**Numerics**
- **Why bf16 over fp16 for training?** Same 8 exponent bits as fp32, so no gradient underflow and rarely any loss scaling; fp16 has only 5. [Numerics]
- **Why fp32 master weights?** Updates smaller than half a bf16 step (relative ~0.4%) are swamped; fp32 keeps them. [Numerics]
- **How does fp8 or fp4 keep accuracy?** Scales per tensor or per block (MXFP8/MXFP4: 32 values, NVFP4: 16 values with an E4M3 scale) and higher-precision accumulation. [Numerics]

**Attention and FlashAttention**
- **Online softmax update?** Keep \( m, l, \tilde{o} \); on a new block rescale old sums by \( e^{m - m'} \); output \( \tilde{o}/l \). Exact and associative. [FlashAttention]
- **Why is FlashAttention faster if it does more FLOPs in backward?** It never writes the \( N \times N \) matrix to HBM; recomputing \( P \) from the logsumexp is cheaper than reading it. [FlashAttention]
- **What changed in FA2, FA3, FA4?** FA2: Q-outer loop, sequence parallelism; FA3: Hopper async TMA/wgmma, warp specialisation, ping-pong, fp8 (~740 TFLOP/s); FA4: Blackwell exponential bottleneck, polynomial exp, conditional rescaling (~1,613 TFLOP/s). [FlashAttention]

**Collectives and parallelism**
- **Ring all-reduce bytes per GPU?** \( 2\frac{n-1}{n}S \), nearly independent of \( n \); it is reduce-scatter + all-gather. [Collectives]
- **Training memory per parameter?** 16 bytes for mixed-precision Adam (2 + 2 + 12); ZeRO-1/2/3 shard optimizer, gradients, parameters; ZeRO-3 costs ~1.5× DDP traffic. [ZeRO/FSDP]
- **When does FSDP communication hide?** Tokens per GPU per step \( T \ge \pi/\beta \): about a thousand-plus on H100 clusters. [ZeRO/FSDP]
- **Megatron TP split?** Column-parallel first matmul, row-parallel second, one all-reduce per MLP and per attention block per pass; hide condition \( h/t \ge \pi/(3\beta) \), so stay inside NVLink. [Tensor parallelism]
- **Pipeline bubble?** \( (p-1)/(m+p-1) \); 1F1B bounds memory to \( p \) micro-batches; interleaving divides the bubble by about \( v \). [Pipeline]
- **How does ring attention stay exact?** K/V chunks rotate around devices; each merges partial softmax states with the online rule; zig-zag chunking balances causal work. [Context parallelism]
- **What does expert parallelism communicate?** Two all-to-alls per MoE layer per pass (dispatch, combine); cost set by the hottest receiver and bisection bandwidth. [Expert parallelism]
- **How do you lay out a 70B run on 1,024 H100s?** TP 8 in-node, PP 4 across nodes with interleaving, DP 32 with ZeRO-1: ~33 GB/GPU, ~3.6% bubble, ~50% MFU estimated. [3D parallelism]
- **Define MFU.** tokens/s × (6N + 12·L·h·s) ÷ (GPUs × dense peak); Llama 3 405B reported 38–43%. [3D parallelism]

**Inference and serving**
- **Prefill vs decode?** Prefill: intensity ≈ prompt length, compute-bound, sets TTFT. Decode: intensity ≈ batch for weights, memory-bound, sets TPOT. [Inference fundamentals]
- **KV cache per token for Llama 3 70B?** \( 2 \cdot 80 \cdot 8 \cdot 128 \cdot 2 \) B = 320 KiB in bf16; batching amortises weights, never KV. [Inference fundamentals]
- **What are PagedAttention and continuous batching?** KV in fixed blocks with per-sequence block tables (near-zero waste, sharing); scheduling admits and retires requests every decode step. [Serving systems]
- **Why chunked prefill, and why disaggregate?** Chunking bounds inter-token latency by mixing prompt chunks into decode steps; disaggregation separates compute-bound prefill from bandwidth-bound decode at the cost of a KV transfer. [Serving systems]
- **Speculative decoding in one line?** Draft \( \gamma \) tokens cheaply, verify in one target pass with \( \min(1, p/q) \) acceptance and residual resampling: exact distribution, \( (1-\alpha^{\gamma+1})/(1-\alpha) \) tokens per pass. [Speculative decoding]
- **W4A16 vs W8A8?** Weight-only saves bytes (decode); weight + activation uses low-precision tensor cores (prefill, big batches). GPTQ = error feedback, AWQ = salient-channel scaling, SmoothQuant = move outliers into weights. [Quantization]

**Measurement and money**
- **First three things in a performance investigation?** Compare measured step time with the estimate; take a trace and classify gaps vs long kernels; put the top kernels on the roofline. [Profiling]
- **Why do output tokens cost more than input tokens?** A GPU decodes ~1–2k tokens/s at a reasonable SLO but prefills ~7k+; same GPU price. [Cost and capacity]
- **Training budget for 70B on 2T tokens?** \( 6ND = 8.4 \times 10^{23} \) FLOPs; ~524k H100-hours at 45% MFU. [Cost and capacity]

## Worked example: the whole track in ten lines

> [!TRY] Back-of-envelope calculator (tested)
> ```python
> PEAK, BW, NVL, NIC = 989e12, 3.35e12, 450e9, 50e9     # H100: bf16 FLOP/s, HBM, NVLink, 400G NIC (B/s)
>
> ridge = PEAK / BW                                       # FLOP/byte where the two limits meet
> kv_tok = 2 * 80 * 8 * 128 * 2                           # Llama-3-70B KV bytes per token (bf16)
> decode_ms = (140e9 + 32 * 8192 * kv_tok) / (4 * BW) * 1e3   # 4 GPUs, batch 32, 8k context
> zero3_gb = 16 * 70e9 / 64 / 1e9                         # 70B, mixed-precision Adam, 64 GPUs
> ring_gb = 2 * 7 / 8 * 14                                # all-reduce 14 GB of grads on 8 GPUs
> bubble = 7 / (32 + 7)                                   # 8 stages, 32 micro-batches
> tp_ok = 8192 / 8 >= PEAK / (3 * NVL)                    # TP=8 at h=8192 over NVLink
> spec = (1 - 0.8 ** 5) / (1 - 0.8)                       # alpha 0.8, 4 drafted tokens
> mfu = 800 * (6 * 70e9 + 12 * 80 * 8192 * 8192) / PEAK   # 800 tok/s/GPU, 70B, 8k context
> usd = 4.0 / (1650 * 3600 * 0.5) * 1e6                   # $4/GPU-h, 1,650 tok/s/GPU, 50% busy
>
> print(f"ridge {ridge:.0f} | KV {kv_tok / 1024:.0f} KiB | decode {decode_ms:.1f} ms | ZeRO-3 {zero3_gb:.1f} GB")
> print(f"ring {ring_gb:.1f} GB | bubble {bubble:.0%} | TP8 ok {tp_ok} | spec {spec:.2f} | MFU {mfu:.0%} | ${usd:.2f}/1M")
> # ridge 295 | KV 320 KiB | decode 16.9 ms | ZeRO-3 17.5 GB
> # ring 24.5 GB | bubble 18% | TP8 ok True | spec 3.36 | MFU 39% | $1.35/1M
> ```
> Change one assumption at a time (B200 bandwidth, fp8 KV, TP 16, α = 0.6) and predict the direction of every output before running it.

## Pitfalls

> [!PITFALL] Answering with a technique before naming the bound
> "Use FlashAttention" or "add TP" is not an answer until you have said which budget is binding and by how much. Interviewers listen for the bound first.

> [!PITFALL] Mixing sparse and dense peaks, or bits and bytes
> 1,979 TFLOP/s is H100 fp8 dense but bf16 *sparse*; 400 Gb/s is 50 GB/s. Half of all back-of-envelope errors are units.

> [!DEEP] How to answer open-ended infra questions
> - **"Why is this slow?"** Estimate the ideal time from FLOPs and bytes, compare with the measurement, then walk down the profiling ladder. Name what you would measure next and what result would change your mind.
> - **"Design training for model X on cluster Y."** Memory per parameter → minimum model-parallel degree → map TP/CP/PP/DP onto the topology → check the three hide conditions (\( T \ge \pi/\beta \), \( h/t \ge \pi/3\beta \), \( m \gg p \)) → estimate MFU and wall-clock → list failure handling (checkpoints, restarts, stragglers).
> - **"Design serving for model X at Y QPS."** Weights and KV per token → replica size → max batch from memory and SLO → decode and prefill throughput → replicas with headroom → features (paged KV, prefix caching, chunked prefill, speculation, quantization) ranked by expected gain on this traffic.
> - **"What changes on Blackwell / NVL72?"** Twice the tensor throughput per GPU, ~2.4× bandwidth, native fp4, and a 72-GPU NVLink domain: ridge points stay similar, exponentials and memory-bound epilogues matter more, and TP/EP groups can grow beyond 8.
> - **Show calibration.** Say which numbers are datasheet, which are measured, and which are assumptions (MFU, utilisation, price). Ranges with reasons beat false precision.

> [!REMEMBER]
> - Bound first, number second, fix third.
> - Five formulas cover most questions: roofline \( \min(\pi, \beta I) \), ring \( 2\frac{n-1}{n}S \), bubble \( \frac{p-1}{m+p-1} \), KV \( 2LH_{kv}d\,b \), cost \( p/(3600\,r\,u) \).
> - Every technique moves work from the binding budget to a cheaper one.

### Check yourself
- In one sentence each: why is decode memory-bound and prefill compute-bound? :: Decode reads every weight for about B tokens (intensity ≈ B, below the ~295 ridge); prefill uses each weight for the whole prompt (intensity ≈ prompt length).
- Give the three conditions under which DP/FSDP, TP and PP communication is hidden. :: Tokens per GPU T ≥ π/β; h/t ≥ π/(3β); micro-batches m ≫ stages p (small bubble).
- What is the per-GPU model state of a 70B model with ZeRO-3 on 64 GPUs, and the ring all-reduce traffic for 14 GB on 8 GPUs? :: 17.5 GB; 24.5 GB per GPU.
- Name the serving techniques that raise batch size, and the one that converts idle compute into lower latency. :: Paged KV, prefix caching, KV/weight quantization and GQA/MLA raise batch; speculative decoding spends idle compute for latency.
- How do you compute MFU, and what range is good for large dense runs? :: tokens/s × (6N + 12·L·h·s) ÷ (GPUs × dense peak); roughly 40–50%.

### Flashcards
- Four budgets :: FLOPs/peak, bytes/HBM bandwidth, comm bytes/link bandwidth, overhead.
- H100 ridge (bf16) :: ≈ 295 FLOP/byte (989 TFLOP/s ÷ 3.35 TB/s).
- Five systems formulas :: \( \min(\pi,\beta I) \); \( 2\frac{n-1}{n}S \); \( \frac{p-1}{m+p-1} \); \( 2LH_{kv}d\,b \); \( p/(3600\,r\,u) \).
- Hide conditions :: FSDP \( T \ge \pi/\beta \); TP \( h/t \ge \pi/3\beta \); PP \( m \gg p \); CP \( c \ge (\pi/\beta)(h_{kv}/h) \).
- Answer template :: Bound, one number, the fix (which budget it moves work to).
- Track's reference numbers :: 320 KiB KV/token (70B), 17.5 GB ZeRO-3 (70B/64), 18% bubble (p=8, m=32), 3.36 tokens/pass (α=0.8, γ=4), ~$1.35/1M output tokens.
