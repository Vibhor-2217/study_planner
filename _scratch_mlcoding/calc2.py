import numpy as np
X = np.array([[1,1],[1.5,2],[2,1.2],[6,5],[7,6],[6.5,4.8],[2.5,2.2]], float)
C = np.array([[1,1],[2,1.2]])
for it in range(4):
    D = ((X[:,None]-C[None])**2).sum(-1); lab = D.argmin(1)
    print("C", C.round(2).tolist(), "labels", lab.tolist(), "inertia", D.min(1).sum().round(2))
    C = np.array([X[lab==j].mean(0) for j in range(2)])
