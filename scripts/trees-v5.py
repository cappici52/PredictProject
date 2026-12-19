"""Generate out-of-sample digit rankings keyed by previous draw date."""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / ".v5-python"))
import numpy as np
from sklearn.ensemble import RandomForestClassifier
import xgboost as xgb

draws = json.load(sys.stdin)
first_prize = "--first-prize" in sys.argv
x = np.array([list(map(int, d["last2"] + d["first"])) for d in draws])
y = np.array([list(map(int, d["first" if first_prize else "last2"])) for d in draws])
output = {}
for start in range(30, len(draws) + 1, 24):
    # Feature row i-1 predicts draw i. No labels from this block are used.
    train = x[:start-1]
    future = x[start-1:start+23]
    probabilities = {"forest": [], "xgb": []}
    for pos in range(6 if first_prize else 2):
        target = y[1:start, pos]
        rf = RandomForestClassifier(n_estimators=48, max_depth=4,
                                    min_samples_leaf=5, random_state=51, n_jobs=1)
        rf.fit(train, target)
        probs = np.full((len(future), 10), 0.001)
        probs[:, rf.classes_] += rf.predict_proba(future)
        probabilities["forest"].append(probs)
        model = xgb.train(dict(objective="multi:softprob", num_class=10, max_depth=2,
                               eta=0.1, min_child_weight=2, nthread=1, seed=51),
                          xgb.DMatrix(train, label=target, nthread=1), num_boost_round=12)
        probabilities["xgb"].append(model.inplace_predict(future))
    for offset in range(len(future)):
        if first_prize:
            output[draws[start+offset-1]["date"]] = {
                name: [np.round(p[offset].astype(float) / p[offset].sum(), 8).tolist()
                       for p in positions] for name, positions in probabilities.items()
            }
            continue
        row = {}
        for name, (tens, units) in probabilities.items():
            scores = np.outer(tens[offset], units[offset]).ravel()
            row[name] = [] if np.ptp(scores) < 1e-12 else [
                f"{k:02d}" for k in np.argsort(-scores, kind="stable")[:10]]
        output[draws[start+offset-1]["date"]] = row
json.dump(output, sys.stdout)
