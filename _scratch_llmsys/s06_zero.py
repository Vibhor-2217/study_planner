def zero_memory_gb(params, n_gpus, k=12):
    """Per-GPU bytes for model states with mixed-precision Adam (ZeRO paper, Rajbhandari et al. 2019).
    2 B bf16/fp16 params + 2 B grads + k B optimizer (fp32 master weights, momentum, variance = 12 B)."""
    P, N = params, n_gpus
    stages = {
        "DDP (no sharding)": 2 * P + 2 * P + k * P,
        "ZeRO-1 (shard optimizer)": 2 * P + 2 * P + k * P / N,
        "ZeRO-2 (+ shard grads)": 2 * P + (2 + k) * P / N,
        "ZeRO-3 / FSDP (+ shard params)": (2 + 2 + k) * P / N,
    }
    return {name: b / 1e9 for name, b in stages.items()}

for name, gb in zero_memory_gb(7.5e9, 64).items():      # the paper's Figure 1 example
    print(f"{name:32s} {gb:6.1f} GB per GPU")
print("70B on 64 GPUs, ZeRO-3:", round(zero_memory_gb(70e9, 64)["ZeRO-3 / FSDP (+ shard params)"], 1), "GB")
