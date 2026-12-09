from unittest.mock import MagicMock
_m = MagicMock()
def subplots(nrows=1, ncols=1, **k):
    import numpy as np
    if nrows * ncols == 1: return MagicMock(), MagicMock()
    return MagicMock(), [MagicMock() for _ in range(nrows * ncols)]
def __getattr__(name): return getattr(_m, name)
