import numpy as np
np.set_printoptions(precision=3, suppress=True)
# attention example
Q = np.array([[1.,0],[0,1],[1,1]]); K = np.array([[1.,0],[0,1],[1,1]]); 
S = Q@K.T/np.sqrt(2); print("scores\n", S)
M = np.where(np.tril(np.ones((3,3),bool)), S, -np.inf)
W = np.exp(M - M.max(1,keepdims=True)); W/=W.sum(1,keepdims=True); print("weights\n", W)
# sampling bars
logits = np.array([2.0, 1.5, 1.0, 0.5, 0.0, -1.0])
def sm(z): z=z-z.max(); e=np.exp(z); return e/e.sum()
p = sm(logits); print("p", p)
pt = sm(logits/0.7); print("T=0.7", pt)
z = logits/0.7; kth=np.sort(z)[-4]; z2=np.where(z<kth,-np.inf,z); pk=sm(z2); print("topk4", pk)
order=np.argsort(-pk); ps=pk[order]; before=np.cumsum(ps)-ps; keep=before<0.8; print("before",before, keep)
pp = np.where(np.isin(np.arange(6), order[keep]), pk, 0); pp/=pp.sum(); print("topp0.8", pp)
# rope cos heat
inv = 10000.0 ** (-np.arange(0,8,2)/8); ang = np.outer(np.arange(8), inv); print("inv", inv); print(np.cos(ang))
# PCA example
rng = np.random.default_rng(3)
t = rng.normal(0, 2, 12); X = np.c_[t, 0.5*t + rng.normal(0, 0.4, 12)] + [3, 2]
print(np.round(X,2).tolist())
mu = X.mean(0); U,Sv,Vt = np.linalg.svd(X-mu, full_matrices=False); print("mu", mu, "Vt", Vt, "var", Sv**2/11, (Sv**2/(Sv**2).sum()))
