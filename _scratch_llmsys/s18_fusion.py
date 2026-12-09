def chain_bytes(n, ops, bytes_per=2, fused=False):
    """HBM bytes for a chain of `ops` unary elementwise ops on n elements."""
    if fused:
        return 2 * n * bytes_per                 # read input once, write output once
    return ops * 2 * n * bytes_per               # every op reads and writes the full tensor

n = 4096 * 8192                                  # a (4096, 8192) bf16 activation
for ops in (1, 3, 6):
    u, f = chain_bytes(n, ops), chain_bytes(n, ops, fused=True)
    print(f"{ops} ops: unfused {u / 1e6:5.0f} MB ({u / 3.35e12 * 1e6:4.0f} us)  "
          f"fused {f / 1e6:4.0f} MB ({f / 3.35e12 * 1e6:3.0f} us)  -> {u / f:.0f}x less traffic")
