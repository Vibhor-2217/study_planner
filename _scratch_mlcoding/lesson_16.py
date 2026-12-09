import numpy as np

class Adam:
    """Adam / AdamW over a dict of float arrays, updated in place (PyTorch semantics)."""
    def __init__(self, params, lr=1e-3, betas=(0.9, 0.999), eps=1e-8, weight_decay=0.0, decoupled=True):
        self.params, self.lr, self.eps = params, lr, eps
        self.b1, self.b2 = betas
        self.wd, self.decoupled = weight_decay, decoupled
        self.m = {k: np.zeros_like(v) for k, v in params.items()}   # first moment, same shapes
        self.v = {k: np.zeros_like(v) for k, v in params.items()}   # second moment
        self.t = 0

    def step(self, grads):
        self.t += 1                                                 # before bias correction
        bc1, bc2 = 1 - self.b1 ** self.t, 1 - self.b2 ** self.t
        for k, p in self.params.items():
            g = grads[k]
            if self.wd and not self.decoupled:
                g = g + self.wd * p                                 # classic L2: goes through the scaling
            self.m[k] = self.b1 * self.m[k] + (1 - self.b1) * g
            self.v[k] = self.b2 * self.v[k] + (1 - self.b2) * g * g
            m_hat, v_hat = self.m[k] / bc1, self.v[k] / bc2
            if self.wd and self.decoupled:
                p *= 1 - self.lr * self.wd                          # AdamW: decay the weight directly
            p -= self.lr * m_hat / (np.sqrt(v_hat) + self.eps)      # in place: caller's arrays change

# 1. Constant gradient: each step moves by lr (m_hat = g, v_hat = g^2 exactly).
p = {"w": np.array([1.0, -2.0])}
opt = Adam(p, lr=0.1)
for _ in range(2):
    opt.step({"w": np.array([0.5, -3.0])})
np.testing.assert_allclose(p["w"], [0.8, -1.8], atol=1e-7)

# 2. AdamW vs Adam + L2 on the first step (lr = 0.1, decay 0.1, w = 1, g = 0.5).
pw = {"w": np.array([1.0])}
Adam(pw, lr=0.1, weight_decay=0.1, decoupled=True).step({"w": np.array([0.5])})
pl = {"w": np.array([1.0])}
Adam(pl, lr=0.1, weight_decay=0.1, decoupled=False).step({"w": np.array([0.5])})
np.testing.assert_allclose(pw["w"], [0.89], atol=1e-7)     # 1*(1 - 0.01) - 0.1
np.testing.assert_allclose(pl["w"], [0.90], atol=1e-7)     # the L2 term was normalized away

# 3. Invariance to gradient scale (up to eps): x1000 gradients give the same trajectory.
def run(scale):
    q = {"x": np.array([3.0, -1.0])}
    o = Adam(q, lr=0.05)
    for _ in range(100):
        o.step({"x": scale * 2 * (q["x"] - np.array([1.0, 2.0]))})
    return q["x"]
np.testing.assert_allclose(run(1.0), run(1000.0), atol=1e-6)

# 4. Converges on an ill-conditioned quadratic f = 0.5 * sum(a * (x - c)^2).
a, c = np.array([1.0, 100.0]), np.array([1.0, -2.0])
q = {"x": np.array([5.0, 5.0])}
opt = Adam(q, lr=0.02)
for _ in range(3000):
    opt.step({"x": a * (q["x"] - c)})
assert np.max(np.abs(q["x"] - c)) < 1e-2, q["x"]
print("Adam/AdamW: hand values, decoupling, scale invariance, convergence ok", q["x"].round(4))