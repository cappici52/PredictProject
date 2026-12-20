"""Frozen V7.7 diagnostic. All scan maxima are calibrated under iid uniform digits."""
from pathlib import Path
from itertools import combinations
import json
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / ".v5-python"))
import numpy as np

RUNS = 100_000
SEED = 7701
KINDS = ("chi", "lag", "change", "fourier", "mi")


def hist(x, bins):
    offsets = np.arange(len(x))[:, None] * bins
    return np.bincount((x + offsets).ravel(), minlength=len(x)*bins).reshape(-1, bins)


def information(x, y):
    n = x.shape[1]
    counts = hist(10*x+y, 100).reshape(-1, 10, 10)
    def term(a):
        return (a*np.log(np.maximum(a, 1))).reshape(len(x), -1).sum(axis=1)
    return np.log(n)+(term(counts)-term(counts.sum(1))-term(counts.sum(2)))/n


def features(x):
    n = x.shape[1]
    totals = hist(x, 10)
    chi = ((totals-n/10)**2).sum(axis=1)/(n/10)
    centered = x-x.mean(axis=1, keepdims=True)
    # Zero padding avoids wrapping the last observation onto the first.
    fft = np.fft.rfft(centered, n=2*n)
    energy = np.abs(fft)**2
    ac = np.fft.irfft(energy, n=2*n)[:, 1:51]
    ac /= np.maximum((centered**2).sum(axis=1, keepdims=True), 1e-12)
    # Common frequencies k/100 cycles per draw, k=2..50, in both windows.
    power = energy[:, np.arange(2, 51)*(2*n//100)]/(8.25*n)
    power[:, -1] *= .5
    # Compare category distributions on both sides of every 5% boundary.
    cuts = np.arange(2, 19)*n//20
    left = np.zeros_like(totals)
    change = []
    last = 0
    for k in cuts:
        left += hist(x[:, last:k], 10)
        residual = left-k/n*totals
        change.append((residual**2).sum(axis=1)*10*n/(k*(n-k)))
        last = k
    return chi, ac, np.stack(change, axis=1), power


def simulate(n, rng, runs):
    out = np.empty((runs, 5))
    for i in range(0, runs, 512):
        size = min(512, runs-i)
        x, y = rng.integers(0, 10, (2, size, n), dtype=np.int16)
        chi, ac, change, power = features(x)
        out[i:i+size] = np.column_stack((chi, np.abs(ac).max(1), change.max(1),
                                        power.max(1), information(x, y)))
    return out


def window(draws, rng, runs, previous=None):
    x = np.array([list(map(int, d["first"])) for d in draws]).T
    chi, ac, change, power = features(x)
    pairs = list(combinations(range(6), 2))
    mi = information(x[[a for a, b in pairs]], x[[b for a, b in pairs]])
    null = simulate(len(draws), rng, runs)
    rows = []
    def add(kind, pos, value, **details):
        exceed = np.count_nonzero(null[:, KINDS.index(kind)] >= value-1e-10)
        rows.append(dict(kind=kind, pos=pos, value=float(value),
                         p=(1+int(exceed))/(runs+1), **details))
    for p in range(6):
        j = int(np.argmax(np.abs(ac[p])))
        k = int(np.argmax(change[p]))
        f = int(np.argmax(power[p]))
        add("chi", [p], chi[p], counts=hist(x[p:p+1], 10)[0].tolist())
        add("lag", [p], abs(ac[p, j]), lag=j+1, signed=float(ac[p, j]))
        if previous:
            lag = previous["rows"][4*p+1]["lag"]
            rows[-1]["originalLagValue"] = float(ac[p, lag-1])
        add("change", [p], change[p, k], date=draws[(k+2)*len(draws)//20]["date"])
        add("fourier", [p], power[p, f], frequency=f+2)
        if previous:
            frequency = previous["rows"][4*p+3]["frequency"]
            rows[-1]["originalPower"] = float(power[p, frequency-2])
    for (a, b), v in zip(pairs, mi):
        add("mi", [a, b], v)
    return dict(n=len(draws), start=draws[0]["date"], end=draws[-1]["date"], rows=rows)


def adjust(rows):
    # Holm's step-down correction over both windows together.
    running = 0
    for i, row in enumerate(sorted(rows, key=lambda r: r["p"])):
        running = max(running, (len(rows)-i)*row["p"])
        row["adjusted"] = min(1, running)


def audit(draws, runs=RUNS):
    if len(draws) != 500 or any(len(d["first"]) != 6 or not d["first"].isdigit()
            or (i and draws[i-1]["date"] >= d["date"]) for i, d in enumerate(draws)):
        raise ValueError("Expected 500 dated six-digit draws in chronological order")
    rng = np.random.default_rng(SEED)
    discovery = window(draws[:400], rng, runs)
    check = window(draws[400:], rng, runs, discovery)
    adjust(discovery["rows"]+check["rows"])
    return dict(policy="V7.7-01", seed=SEED, runs=runs, discovery=discovery, check=check)


if __name__ == "__main__":
    archive = ROOT/"data"/"archive77.json"
    frozen = [dict(date=d, first=f) for d, f in json.loads(archive.read_text(encoding="utf8"))]
    result = audit(frozen)
    for name in ("discovery", "check"):
        rows = result[name]["rows"]
        print(name, len(rows), min(rows, key=lambda r:r["p"]), flush=True)
    (ROOT/"data"/"audit77.json").write_text(json.dumps(result, indent=2)+"\n", encoding="utf8")
