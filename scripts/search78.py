"""Nested rolling model search. All feature rows for target t stop at t-2."""
import os
os.environ["OPENBLAS_NUM_THREADS"] = "1"
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / ".v5-python"))
import numpy as np

METHODS = ["window78", "select78", "genetic78", "bayes78", "neural78", "stack78"]
WINDOWS = [12, 24, 48, 96, 192]
P = np.arange(6)
D = np.arange(10)


def bases(y, t):
    # t is the zero-based target index, so t-1 is intentionally excluded.
    hist = y[:t-1]
    tables = []
    for width in WINDOWS+[len(hist)]:
        block = hist[-width:]
        tables.append(((block[:, :, None] == D).sum(0)+40)/(len(block)+400))
    same = hist[:-2] == hist[-1]
    hits = ((hist[2:, :, None] == D) & same[:, :, None]).sum(0)
    tables.append((hits+40)/(same.sum(0)[:, None]+400))
    freq = (hist[-48:, :, None] == D).sum(0)
    z = (freq-4.8)/np.sqrt(4.32)
    lift = 1+.025*np.sign(z)*np.clip(np.abs(z)-1, 0, 3)
    tables.append(lift/lift.sum(1, keepdims=True))
    return np.array(tables)


def loss(q, y):
    return -np.log(q[np.arange(len(y))[:, None], P, y]).mean()


def genetic(x, y):
    rng = np.random.default_rng(781)
    pool = rng.dirichlet(np.ones(x.shape[1]), 18)
    observed = x[np.arange(len(y))[:, None], :, P, y].reshape(-1, x.shape[1])
    for _ in range(7):
        order = np.argsort(-np.log(observed @ pool.T).mean(0))
        elite = pool[order[:4]]
        kids = elite[rng.integers(4, size=(14, 2))].mean(1)
        kids = .83*kids+.17*rng.dirichlet(np.ones(x.shape[1]), 14)
        pool = np.vstack((elite, kids))
    return elite[0]


def bayesian(x, y):
    # Gaussian process lower confidence bound on window and shrinkage.
    grid = np.array([(i, s) for i in range(6) for s in range(1, 11)])
    coords = grid/[5, 9]
    kernel = np.exp(-((coords[:, None]-coords)**2).sum(2)/.18)
    seen, values = [], []
    for j in range(12):
        if j < 3:
            idx = [0, 29, 54][j]
        else:
            k = kernel[np.ix_(seen, seen)]+np.eye(j)*1e-5
            a = np.linalg.solve(k, kernel[seen])
            mean = a.T @ ((values-np.mean(values))/(np.std(values)+1e-9))
            sd = np.sqrt(np.maximum(0, 1-(a*kernel[seen]).sum(0)))
            acquisition = mean-1.5*sd
            acquisition[seen] = np.inf
            idx = int(acquisition.argmin())
        i, strength = grid[idx]
        values.append(loss(.1+(x[:, i]-.1)*strength/10, y))
        seen.append(idx)
    return grid[seen[int(np.argmin(values))]]


def neural(x, y, test):
    # One shared hidden layer scores each candidate digit, normalized per position.
    features = lambda a: (a.transpose(0, 2, 3, 1)-.1)*50
    train = features(x)
    rng = np.random.default_rng(782)
    w = rng.normal(0, .15, (x.shape[1], 6))
    v = np.zeros(6)
    target = np.eye(10)[y]
    def forward(inputs):
        hidden = np.tanh(inputs @ w)
        logits = hidden @ v
        out = np.exp(logits-logits.max(-1, keepdims=True))
        return hidden, out/out.sum(-1, keepdims=True)
    for _ in range(25):
        hidden, prob = forward(train)
        grad = (prob-target)/y.size
        back = grad[..., None]*v*(1-hidden**2)
        w -= .35*(train.reshape(-1, len(w)).T @ back.reshape(-1, 6)+.01*w)
        v -= .35*((hidden*grad[..., None]).sum((0, 1, 2))+.01*v)
    return forward(features(test))[1]


def candidates(x, y, test):
    losses = np.array([loss(x[:, i], y) for i in range(x.shape[1])])
    best = losses[:6].argmin()
    selected = losses.argsort()[:3]
    weights = genetic(x, y)
    window, strength = bayesian(x, y)
    return np.stack([test[:, best], test[:, selected].mean(1),
                     np.einsum('bmij,m->bij', test, weights),
                     .1+(test[:, window]-.1)*strength/10,
                     neural(x, y, test)], axis=1)


def nested(x, y, test):
    # Three inner validation blocks. Meta-learner sees only out-of-fold predictions.
    blocks = []
    for start in range(len(y)-72, len(y), 24):
        blocks.append(candidates(x[:start-1], y[:start-1], x[start:start+24]))
    oof = np.concatenate(blocks)
    actual = oof[np.arange(72)[:, None], :, P, y[-72:]].reshape(-1, 5)
    weights = np.full(5, .2)
    for _ in range(40):
        grad = (actual/(actual @ weights)[:, None]).mean(0)
        weights *= np.exp(8*(grad-1))
        weights /= weights.sum()
    # Choose the deployable rule only inside the outer training period.
    losses = np.array([loss(oof[:, i], y[-72:]) for i in range(5)])
    final = candidates(x, y, test)
    stack = np.einsum('bmij,m->bij', final, weights)
    return np.concatenate([final, stack[:, None]], axis=1), int(losses.argmin()), weights


def search(numbers, extra):
    y = np.array([list(map(int, number)) for number in numbers])
    # The caller withholds its newest outcome. Include next draw in output.
    x = np.stack([bases(y, t) for t in range(60, len(y)+2)])
    output = []
    for t in range(extra+70, len(y)+2, 24):
        start = t-60
        predictions, choice, weights = nested(x[:start-1], y[60:t-1], x[start:start+24])
        for tables in predictions:
            output.append(dict(groups=tables.tolist(), choice=METHODS[choice], weights=weights.tolist()))
    return output


if __name__ == '__main__':
    data = json.load(sys.stdin)
    json.dump(search(data["numbers"], data["extra"]), sys.stdout, allow_nan=False)
