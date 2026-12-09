def diagnose(name, ms, flops, bytes_moved, peak_flops=989e12, peak_bw=3.35e12, launch_us=5):
    """Place one measured kernel on the roofline and name its regime."""
    t = ms / 1e3
    achieved_f, achieved_bw = flops / t, bytes_moved / t
    ideal = max(flops / peak_flops, bytes_moved / peak_bw)      # roofline time
    if t < 3 * launch_us * 1e-6:
        verdict = "overhead-bound: too small to matter alone; fuse it or capture a CUDA graph"
    elif flops / peak_flops >= bytes_moved / peak_bw:
        verdict = f"compute-bound, {achieved_f / peak_flops:.0%} of peak FLOP/s"
    else:
        verdict = f"memory-bound, {achieved_bw / peak_bw:.0%} of peak bandwidth"
    print(f"{name:12s} {ms * 1e3:8.1f} us  roofline {ideal * 1e6:8.1f} us  -> {verdict}")

N = 8192
diagnose("matmul", 1.60, 2 * N**3, 3 * N * N * 2)              # bf16 8192^3 GEMM
diagnose("layernorm", 0.22, 8 * 16384 * N, 2 * 16384 * N * 2)  # read + write a (16384, 8192) bf16 tensor
diagnose("tiny add", 0.004, 4096, 3 * 4096 * 2)
