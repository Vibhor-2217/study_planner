def simulate(p, m, schedule, tf=1, tb=2):
    """Event-driven pipeline simulation. Returns makespan, bubble fraction, peak stashed activations.
    p stages, m micro-batches, forward takes tf, backward takes tb time units."""
    ops = []
    for s in range(p):
        if schedule == "gpipe":                     # all forwards, then all backwards
            seq = [("F", i) for i in range(m)] + [("B", i) for i in reversed(range(m))]
        else:                                       # 1F1B: warm-up forwards, then alternate
            warm = min(p - s - 1, m)
            seq = [("F", i) for i in range(warm)]
            f, b = warm, 0
            while b < m:
                if f < m:
                    seq.append(("F", f)); f += 1
                seq.append(("B", b)); b += 1
        ops.append(seq)
    done = {}                                       # (kind, stage, mb) -> finish time
    clock = [0] * p
    idx = [0] * p
    peak = [0] * p
    live = [0] * p
    while any(idx[s] < len(ops[s]) for s in range(p)):
        progressed = False
        for s in range(p):
            if idx[s] == len(ops[s]):
                continue
            kind, mb = ops[s][idx[s]]
            dep = ("F", s - 1, mb) if kind == "F" else (("B", s + 1, mb) if s < p - 1 else ("F", s, mb))
            if kind == "F" and s == 0:
                dep = None
            if dep is not None and dep not in done:
                continue                            # wait for the neighbour stage
            start = max(clock[s], done.get(dep, 0))
            clock[s] = start + (tf if kind == "F" else tb)
            done[(kind, s, mb)] = clock[s]
            live[s] += 1 if kind == "F" else -1     # activations stashed until the backward
            peak[s] = max(peak[s], live[s])
            idx[s] += 1
            progressed = True
        assert progressed, "deadlock"
    makespan = max(clock)
    busy = m * (tf + tb)
    return makespan, 1 - busy / makespan, max(peak)

for sched in ("gpipe", "1f1b"):
    for m in (4, 16):
        T, bubble, peak = simulate(4, m, sched)
        print(f"{sched:5s} p=4 m={m:2d}: time={T:3d}  bubble={bubble:.0%}  peak stashed micro-batches={peak}"
              f"  theory (p-1)/(m+p-1)={(3) / (m + 3):.0%}")
