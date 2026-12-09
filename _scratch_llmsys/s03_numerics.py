import numpy as np

def to_bf16(x, stochastic=False, rng=None):
    """Round float32 -> bfloat16 (kept in a float32 container) by editing the bits."""
    b = np.asarray(x, dtype=np.float32).view(np.uint32).astype(np.uint64)
    if stochastic:
        b = b + rng.integers(0, 1 << 16, size=b.shape, dtype=np.uint64)        # random carry into bit 16
    else:
        b = b + 0x7FFF + ((b >> 16) & 1)                        # round to nearest, ties to even
    return (b & 0xFFFF0000).astype(np.uint32).view(np.float32)  # keep sign, 8 exp, 7 mantissa bits

rng = np.random.default_rng(0)
print("bf16(1/3) =", to_bf16(np.float32(1 / 3)))                # 0.333984375: only ~3 decimal digits
w_rn = np.float32(1.0)
w_sr = np.float32(1.0)
for _ in range(1000):                                          # 1000 updates of +0.001 each
    w_rn = to_bf16(w_rn + np.float32(0.001))                   # spacing at 1.0 is 2^-7 = 0.0078
    w_sr = to_bf16(w_sr + np.float32(0.001), stochastic=True, rng=rng)
print("round-to-nearest:", float(w_rn), " stochastic:", float(w_sr), " exact: 2.0")

g = np.float32(1e-8)                                           # a tiny gradient
print("fp16(1e-8) =", np.float16(g), "| fp16(1e-8 * 1024) / 1024 =", float(np.float16(g * 1024)) / 1024)
with np.errstate(over="ignore"):
    print("fp16 max =", float(np.finfo(np.float16).max), "| fp16(70000) =", np.float16(70000.0))
