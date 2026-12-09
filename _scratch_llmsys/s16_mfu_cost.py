def mfu(params, tokens_per_s_per_gpu, peak, layers=0, d_model=0, seq=0):
    """Model FLOPs Utilisation (PaLM, Chowdhery et al. 2022): useful model FLOPs / peak FLOPs.
    6N per token for forward + backward of the weights, plus attention's 12 * L * d * seq term."""
    flops_per_token = 6 * params + 12 * layers * d_model * seq
    return tokens_per_s_per_gpu * flops_per_token / peak

# Llama-3-70B-like: 80 layers, d_model 8192, sequence 8192, measured 800 tokens/s/GPU on H100 (bf16 dense peak)
print(f"MFU = {mfu(70e9, 800, 989e12, layers=80, d_model=8192, seq=8192):.1%}")

def decode_tokens_per_s(n_gpu, bw, weight_bytes, kv_per_tok, batch, avg_ctx, bw_eff=0.6):
    """Memory-bound decode: each step streams the weights once plus every sequence's KV cache."""
    step_s = (weight_bytes + batch * avg_ctx * kv_per_tok) / (n_gpu * bw * bw_eff)
    return batch / step_s, step_s

kv_fp8 = 2 * 80 * 8 * 128 * 1                    # Llama-3-70B KV per token with an FP8 KV cache
tps, step = decode_tokens_per_s(8, 3.35e12, 70e9, kv_fp8, batch=128, avg_ctx=4096)
per_gpu = tps / 8
cost = 4.00 / (per_gpu * 3600 * 0.5) * 1e6       # $4 per GPU-hour, 50% average utilisation
print(f"step {step * 1e3:.1f} ms, {1 / step:.0f} tok/s per user, {per_gpu:,.0f} tok/s per GPU, ${cost:.2f} per 1M output tokens")
