import numpy as np

def gelu(x):
    return 0.5 * x * (1 + np.tanh(0.7978845608 * (x + 0.044715 * x**3)))

rng = np.random.default_rng(0)
T, d, ff, tp = 8, 16, 64, 4                    # tokens, model width, MLP width, tensor-parallel degree
X = rng.standard_normal((T, d))                # (T, d) replicated on every GPU
W1 = rng.standard_normal((d, ff))              # (d, ff)
W2 = rng.standard_normal((ff, d))              # (ff, d)
reference = gelu(X @ W1) @ W2                  # (T, d) single-GPU result

W1_shards = np.split(W1, tp, axis=1)           # column parallel: GPU i gets (d, ff/tp)
W2_shards = np.split(W2, tp, axis=0)           # row parallel:    GPU i gets (ff/tp, d)
partials = []
for i in range(tp):                            # each loop iteration = one GPU, no communication
    H_i = gelu(X @ W1_shards[i])               # (T, ff/tp): GELU is elementwise, so it is safe on a column slice
    partials.append(H_i @ W2_shards[i])        # (T, d) partial sum
Y = sum(partials)                              # the single all-reduce of the MLP block
print("max |diff| =", np.abs(Y - reference).max())

# The wrong way: row-split W1 would need GELU(sum of partials), which != sum of GELU(partials)
wrong = sum(gelu(X[:, s] @ W1[s]) for s in np.split(np.arange(d), tp)) @ W2
print("row-split-first error =", np.abs(wrong - reference).max())
