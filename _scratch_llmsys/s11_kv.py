def kv_bytes_per_token(layers, kv_heads, head_dim, bytes_per=2):
    return 2 * layers * kv_heads * head_dim * bytes_per    # 2 = one K and one V vector per layer per head

n_gpu, hbm, bw = 4, 80e9, 3.35e12              # 4x H100 SXM with tensor parallelism
weights = 70e9 * 2                             # Llama-3-70B-class model in bf16 = 140 GB
per_tok = kv_bytes_per_token(layers=80, kv_heads=8, head_dim=128)   # GQA: 8 KV heads
print(f"KV per token = {per_tok / 1024:.0f} KiB")

for batch, ctx in [(1, 8192), (32, 8192), (64, 32768)]:
    kv = batch * ctx * per_tok
    if weights + kv > 0.9 * n_gpu * hbm:       # leave ~10% for activations and the runtime
        print(f"batch={batch:3d} ctx={ctx:6d}: KV={kv / 1e9:6.1f} GB -> does not fit in {n_gpu * hbm / 1e9:.0f} GB")
        continue
    step = (weights + kv) / (n_gpu * bw)       # lower bound: each decode step streams weights + KV once
    print(f"batch={batch:3d} ctx={ctx:6d}: KV={kv / 1e9:6.1f} GB  step >= {step * 1e3:5.1f} ms"
          f"  -> {1 / step:4.0f} tok/s per user, {batch / step:6.0f} tok/s total")
