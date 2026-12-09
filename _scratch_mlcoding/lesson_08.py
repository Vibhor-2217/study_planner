import numpy as np

def pca(X, k):
    """X (n, d) -> Z (n, k), components (k, d), explained_var (k,), ratio (k,), mean (d,)."""
    n = X.shape[0]
    mean = X.mean(axis=0)                                   # (d,)
    Xc = X - mean                                           # (n, d) PCA is about spread around the mean
    U, S, Vt = np.linalg.svd(Xc, full_matrices=False)       # (n, r), (r,), (r, d)
    signs = np.sign(Vt[np.arange(len(Vt)), np.abs(Vt).argmax(1)])   # (r,) sign of largest entry
    Vt = Vt * signs[:, None]                                # deterministic orientation
    components = Vt[:k]                                     # (k, d) orthonormal rows
    Z = Xc @ components.T                                   # (n, k)
    var = S ** 2 / (n - 1)                                  # (r,) sample variance along each direction
    return Z, components, var[:k], var[:k] / var.sum(), mean

def pca_reconstruct(Z, components, mean):
    """Z (n, k), components (k, d), mean (d,) -> (n, d)."""
    return Z @ components + mean

rng = np.random.default_rng(0)
n, d = 300, 4
A = rng.normal(size=(d, d))
X = rng.normal(size=(n, d)) @ A + np.array([1.0, -2.0, 3.0, 0.5])    # correlated, off-center

Z, comps, var, ratio, mean = pca(X, 2)
assert Z.shape == (n, 2) and comps.shape == (2, d)
np.testing.assert_allclose(comps @ comps.T, np.eye(2), atol=1e-12)  # orthonormal rows

# Reference: eigendecomposition of the sample covariance.
evals, evecs = np.linalg.eigh(np.cov(X, rowvar=False))              # ascending order
np.testing.assert_allclose(var, evals[::-1][:2], rtol=1e-10)
np.testing.assert_allclose(np.abs(np.sum(comps * evecs[:, ::-1][:, :2].T, 1)), 1.0, atol=1e-10)  # same up to sign

# Projected coordinates are uncorrelated, with the explained variances on the diagonal.
np.testing.assert_allclose(np.cov(Z, rowvar=False), np.diag(var), atol=1e-9)

# Reconstruction: exact with k = d; with k < d the squared error = discarded singular values squared.
Zf, cf, *_ , mf = pca(X, d)
np.testing.assert_allclose(pca_reconstruct(Zf, cf, mf), X, atol=1e-10)
S = np.linalg.svd(X - X.mean(0), compute_uv=False)
err = np.sum((X - pca_reconstruct(Z, comps, mean)) ** 2)
np.testing.assert_allclose(err, np.sum(S[2:] ** 2), rtol=1e-10)

# Points on a line: one component explains everything.
t = rng.normal(size=50)
_, c1, _, r1, _ = pca(np.c_[t, 2 * t, -t], 1)
assert r1[0] > 1 - 1e-12
print("explained variance ratio:", ratio.round(3))