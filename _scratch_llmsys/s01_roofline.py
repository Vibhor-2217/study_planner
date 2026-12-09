PEAK = 989e12   # H100 SXM dense BF16 tensor-core FLOP/s (NVIDIA datasheet)
BW = 3.35e12    # H100 SXM HBM3 bandwidth, bytes/s

def matmul_ai(M, N, K, b=2):
    flops = 2 * M * N * K                  # one multiply + one add per (m, n, k)
    bytes_moved = b * (M * K + K * N + M * N)  # read A and B once, write C once (ideal reuse)
    return flops / bytes_moved

def attainable(ai):
    return min(PEAK, BW * ai)              # the roofline: min(compute roof, memory slope)

print(f"ridge = {PEAK / BW:.0f} FLOP/byte")
cases = {
    "x + y (bf16)": 1 / 6,                 # 1 FLOP per element; read 2 B + 2 B, write 2 B
    "matmul 4096^3": matmul_ai(4096, 4096, 4096),
    "decode GEMV B=1": matmul_ai(1, 8192, 8192),
    "decode B=64": matmul_ai(64, 8192, 8192),
    "decode B=512": matmul_ai(512, 8192, 8192),
}
for name, ai in cases.items():
    perf = attainable(ai)
    bound = "compute" if perf >= PEAK else "memory"
    print(f"{name:16s} AI={ai:8.1f}  attainable={perf / 1e12:6.1f} TFLOP/s  ({bound}-bound)")
