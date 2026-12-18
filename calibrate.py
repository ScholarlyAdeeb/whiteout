"""Fit the operational winter-morning model and its visibility range without touching the evaluation winter.

Range: a single median model plus per-band split-conformal residuals. A direct 5th-percentile model collapsed
to 0 m everywhere (6% of airport reports are exactly 0 m), so the range is learnt from out-of-fold median
errors instead, separately for each predicted-visibility band. Folds are grouped by calendar day so
neighbouring hours never sit on both sides of a split.
"""
import json
from datetime import datetime

import joblib
import numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier, HistGradientBoostingRegressor
from sklearn.model_selection import GroupKFold
from threadpoolctl import threadpool_limits

from conditions import BAND_EDGES, band_range, vector
from conditions_train import STITCHED, load

ALPHA = .10  # 90% range
ARGS = dict(max_iter=300, learning_rate=.05, max_depth=4, min_samples_leaf=30, random_state=42)


def median_model():
    return HistGradientBoostingRegressor(loss="quantile", quantile=.5, **ARGS)


def capped(model, x):
    """Median in metres, never clearer than the forecast (column 0)."""
    return np.minimum(np.maximum(np.expm1(model.predict(x)), 0), x[:, 0])


def bands(predicted, observed, alpha=ALPHA):
    """Per band of predicted visibility: log-space residual quantiles with the finite-sample correction."""
    low, high = [], []
    which = np.digitize(predicted, BAND_EDGES)
    for k in range(len(BAND_EDGES)+1):
        r = np.log1p(observed[which == k]) - np.log1p(predicted[which == k])
        n = len(r)
        if n < 30:
            raise ValueError(f"Only {n} calibration rows in visibility band {k}")
        low.append(float(np.quantile(r, np.floor((n+1)*alpha/2)/n)))
        high.append(float(np.quantile(r, min(1, np.ceil((n+1)*(1-alpha/2))/n))))
    return dict(edges=list(BAND_EDGES), low=low, high=high, level=1-alpha)


def run(year):
    rows = load()
    x = np.array([vector(r, r["hour"]) for r in rows])
    truth = np.array([r["observed_m"] for r in rows])
    labels = np.array([r["label"] for r in rows])
    days = np.array([datetime.fromisoformat(r["ist"]).toordinal() for r in rows])
    test = np.array([r["winter"] == str(year) for r in rows])
    if any(int(r["winter"]) > year for r in rows) or not test.any():
        raise ValueError("Rebuild enriched.csv for this winter")
    train = ~test
    # Cause classifier keeps a held-back calibration slice to report per-class precision.
    cal = train & np.array([r["winter"] == str(year-1) for r in rows]) & (days % 5 == 0)
    clf = HistGradientBoostingClassifier(class_weight="balanced", **ARGS).fit(x[train & ~cal], labels[train & ~cal])

    xt, yt = x[train], truth[train]
    oof = np.zeros(len(yt))
    for a, b in GroupKFold(5).split(xt, groups=days[train]):
        oof[b] = capped(median_model().fit(xt[a], np.log1p(yt[a])), xt[b])
    spread = bands(oof, yt)
    median = median_model().fit(xt, np.log1p(yt))

    mid = capped(median, x[test])
    lo, hi = np.array([band_range(m, spread) for m in mid]).T
    t = truth[test]
    inside = (lo <= t) & (t <= hi)
    which = np.digitize(mid, BAND_EDGES)
    cause = clf.predict(x)
    precision = {str(k): round(float((labels[cal & (cause == k)] == k).mean()), 3)
                 if (cal & (cause == k)).sum() >= 20 else None for k in set(labels)}
    stats = dict(fit=int(train.sum()), cal=int(cal.sum()), test=int(test.sum()), level=spread["level"],
                 method="per-band split conformal on out-of-fold median errors",
                 precision=precision, after=float(inside.mean()),
                 by_band={f"{k}": [int((which == k).sum()), round(float(inside[which == k].mean()), 3)]
                          for k in range(len(BAND_EDGES)+1) if (which == k).any()},
                 median_width=float(np.median(hi-lo)), lower_zero_share=float((lo < 1).mean()),
                 mae=float(np.abs(mid-t).mean()))
    for limit in [200, 1000]:
        a, p = t < limit, mid < limit
        stats[str(limit)] = [int((a & p).sum()), int((~a & p).sum()), int((a & ~p).sum())]
    print(json.dumps(stats, indent=2))
    joblib.dump(dict(cause=clf, visibility=[median], bands=spread, precision=precision),
                STITCHED/"morning.joblib", compress=3)
    (STITCHED/"morning.json").write_text(json.dumps(stats, indent=2))


if __name__ == "__main__":
    import sys
    with threadpool_limits(limits=1):
        run(int(sys.argv[1]) if len(sys.argv) > 1 else 2026)
