import numpy as np

def tiled_matmul(A, B, T):
    """Blocked matmul that counts how many elements are read from 'global memory'."""
    M, K = A.shape
    _, N = B.shape
    C = np.zeros((M, N), dtype=np.float32)
    loads = 0
    for i in range(0, M, T):              # one "thread block" per (i, j) output tile
        for j in range(0, N, T):
            acc = np.zeros((T, T), dtype=np.float32)   # lives in registers
            for k in range(0, K, T):
                a = A[i:i+T, k:k+T]       # (T, T) tile -> "shared memory"
                b = B[k:k+T, j:j+T]       # (T, T) tile -> "shared memory"
                loads += a.size + b.size
                acc += a @ b              # every loaded element is reused T times
            C[i:i+T, j:j+T] = acc
    return C, loads

rng = np.random.default_rng(0)
M = N = K = 256
A = rng.standard_normal((M, K)).astype(np.float32)
B = rng.standard_normal((K, N)).astype(np.float32)
naive_loads = 2 * M * N * K               # each output reads a full row and a full column
for T in (4, 16, 64):
    C, loads = tiled_matmul(A, B, T)
    assert np.allclose(C, A @ B, atol=1e-3)
    print(f"T={T:3d}: global loads = {loads:>10,d}  ({naive_loads / loads:.0f}x fewer than naive)")
