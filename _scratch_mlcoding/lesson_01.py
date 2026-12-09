import numpy as np

def check(name, got, want, atol=1e-8):
    """Tiny test helper: shape must match exactly, values within atol."""
    got, want = np.asarray(got, float), np.asarray(want, float)
    assert got.shape == want.shape, f"{name}: shape {got.shape} != {want.shape}"
    err = np.max(np.abs(got - want)) if got.size else 0.0
    assert err <= atol, f"{name}: max abs err {err:.2e}"
    print(f"ok  {name}  (max err {err:.1e})")

def cosine_sim_loop(A, B):
    """Slow reference: obviously correct, used only in tests."""
    S = np.zeros((len(A), len(B)))
    for i in range(len(A)):
        for j in range(len(B)):
            na, nb = np.linalg.norm(A[i]), np.linalg.norm(B[j])
            S[i, j] = 0.0 if na == 0 or nb == 0 else A[i] @ B[j] / (na * nb)
    return S

def cosine_sim(A, B, eps=1e-12):
    """A (n, d), B (m, d) -> S (n, m) with S[i, j] = cos(A[i], B[j])."""
    assert A.ndim == 2 and B.ndim == 2 and A.shape[1] == B.shape[1]
    An = A / np.maximum(np.linalg.norm(A, axis=1, keepdims=True), eps)  # (n, d); eps guards zero rows
    Bn = B / np.maximum(np.linalg.norm(B, axis=1, keepdims=True), eps)  # (m, d)
    return An @ Bn.T                                                      # (n, m)

A = np.array([[1.0, 0.0], [1.0, 1.0]])               # (2, 2)
B = np.array([[0.0, 2.0], [3.0, 0.0], [0.0, 0.0]])   # (3, 2): n != m catches a transposed result
s = 1 / np.sqrt(2)
check("hand example", cosine_sim(A, B), [[0, 1, 0], [s, s, 0]])   # zero row -> 0, not NaN

rng = np.random.default_rng(0)
A, B = rng.normal(size=(5, 4)), rng.normal(size=(7, 4))
check("vs loop reference", cosine_sim(A, B), cosine_sim_loop(A, B), atol=1e-12)
check("self-similarity diagonal", np.diag(cosine_sim(A, A)), np.ones(5), atol=1e-12)