import time
import numpy as np

# Overhead-bound vs bandwidth-bound on a CPU: per-call cost is flat until the data gets big.
for n in (1, 1_000, 100_000, 10_000_000):
    a = np.ones(n, dtype=np.float32)
    b = np.ones(n, dtype=np.float32)
    out = np.empty_like(a)
    reps = max(3, 2_000_000 // n)
    t0 = time.perf_counter()
    for _ in range(reps):
        np.add(a, b, out=out)                # 1 FLOP and 12 bytes of traffic per element
    dt = (time.perf_counter() - t0) / reps
    print(f"n={n:>10,d}: {dt * 1e6:9.2f} us per call, {12 * n / dt / 1e9:6.2f} GB/s effective")
