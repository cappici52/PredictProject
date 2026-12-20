"""Two-step forecasts: input ends at the penultimate draw. Index i predicts draw i."""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / ".v5-python"))
import numpy as np
from sklearn.ensemble import RandomForestClassifier
import xgboost as xgb

y = np.array([list(map(int, number)) for number in json.load(sys.stdin)])
# Features for target i use only i-2, i-3 and i-4, including changes across positions.
x = np.array([np.concatenate([y[i-2], y[i-3], y[i-4], (y[i-2]-y[i-3]) % 10,
                              (y[i-2]-np.roll(y[i-2], 1)) % 10])
              for i in range(4, len(y)+2)])
result = []
for start in range(70, len(y)+2, 24):
    # At the start of the block, labels through start-2 are available.
    train = x[:start-5]
    test = x[start-4:start-4+24]
    forest, boost = [], []
    for p in range(6):
        target = y[4:start-1, p]
        rf = RandomForestClassifier(n_estimators=32, max_depth=3, min_samples_leaf=8,
                                    random_state=76+p, n_jobs=1).fit(train, target)
        pred = np.zeros((len(test), 10))
        pred[:, rf.classes_] = rf.predict_proba(test)
        forest.append(pred)
        model = xgb.train(dict(objective="multi:softprob", num_class=10, max_depth=2,
                               eta=.08, min_child_weight=2, nthread=1, seed=76+p),
                          xgb.DMatrix(train, label=target, nthread=1), num_boost_round=10)
        boost.append(model.inplace_predict(test))
    # Fixed shrinkage to uniform for small training samples.
    for a, b in zip(np.stack(forest, axis=1), np.stack(boost, axis=1)):
        result.append([(.09 + .1 * z.astype(float) / z.sum(axis=1, keepdims=True)).tolist()
                       for z in (a, b)])
json.dump(result, sys.stdout)
