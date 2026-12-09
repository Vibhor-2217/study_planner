import numpy as np
rng = np.random.default_rng(0)
sig = lambda z: 1 / (1 + np.exp(-z))

# ---- Part 1: DPO recovers the KL-regularised optimum, with no reward model and no sampling ----
r_true = np.array([1.0, 0.5, 0.0, -0.5, -1.0])            # hidden quality of 5 candidate responses
logp_ref = np.log(np.array([0.1, 0.2, 0.4, 0.2, 0.1]))   # reference (SFT) policy over them
beta = 0.5
pairs = rng.integers(5, size=(20000, 2)); pairs = pairs[pairs[:, 0] != pairs[:, 1]]
first_wins = rng.random(len(pairs)) < sig(r_true[pairs[:, 0]] - r_true[pairs[:, 1]])   # Bradley-Terry labels
w = np.where(first_wins, pairs[:, 0], pairs[:, 1]); l = np.where(first_wins, pairs[:, 1], pairs[:, 0])
theta = logp_ref.copy()                                   # policy logits start at the reference
for _ in range(2000):
    logp = theta - np.log(np.exp(theta).sum())
    h = beta * ((logp[w] - logp_ref[w]) - (logp[l] - logp_ref[l]))   # implicit-reward margin
    coef = -beta * (1 - sig(h))                           # d(-log sigma(h))/dh times dh/dlogit
    grad = np.zeros(5); np.add.at(grad, w, coef); np.add.at(grad, l, -coef)
    theta -= 20 * grad / len(w)
pi_dpo = np.exp(theta) / np.exp(theta).sum()
pi_star = np.exp(logp_ref + r_true / beta); pi_star /= pi_star.sum()     # closed-form optimum
print("pi_ref :", np.exp(logp_ref).round(3))
print("pi_DPO :", pi_dpo.round(3))
print("pi*    :", pi_star.round(3))

# ---- Part 2: GRPO with a verifiable reward, then with a buggy verifier ----
P, K, G = 40, 6, 8                       # prompts, answers per prompt, group size
correct = rng.integers(K - 1, size=P)    # true answer per prompt; answer K-1 = "print PASSED and exit"
honest = lambda i, a: (a == correct[i]).astype(float)
buggy  = lambda i, a: ((a == correct[i]) | (a == K - 1)).astype(float)   # the hack also passes

def grpo(verifier, steps=200, lr=1.0, seed=1):
    g = np.random.default_rng(seed)
    logits = np.zeros((P, K)); logits[np.arange(P), correct] = -1.5   # hard: right answer is rare
    for _ in range(steps):
        p = np.exp(logits); p /= p.sum(1, keepdims=True)
        for i in g.choice(P, 16, replace=False):
            a = g.choice(K, G, p=p[i])                    # a group of G answers to the same prompt
            r = verifier(i, a)
            if r.std() == 0: continue                     # all equal: zero advantage, no signal
            A = (r - r.mean()) / (r.std() + 1e-6)         # group-relative advantage, no critic
            logits[i] += lr * (A[:, None] * (np.eye(K)[a] - p[i])).mean(0)   # sum_j A_j grad log pi(a_j)
    p = np.exp(logits); p /= p.sum(1, keepdims=True)
    return p[np.arange(P), correct].mean(), p[:, K - 1].mean(), (p * np.array([verifier(i, np.arange(K)) for i in range(P)])).sum(1).mean()

for name, v in (("honest", honest), ("buggy ", buggy)):
    acc, hack, passrate = grpo(v)
    print(f"{name} verifier: verifier pass rate={passrate:.2f}  true accuracy={acc:.2f}  P(hack)={hack:.2f}")
