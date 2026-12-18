"""Research only. Train the fog/mist/smog classifier and the visibility model on experiments/stitched/enriched.csv.

Train on winters 2024-25, score on the held-out 2026 winter. Run python enrich.py first.
Writes experiments/stitched/conditions.joblib and conditions-metrics.csv.
"""
import csv
from datetime import datetime

import joblib
import numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier, HistGradientBoostingRegressor
from sklearn.metrics import classification_report, confusion_matrix

from conditions import CAUSES, FEATURES, rule_cause, vector
from train import ROOT

STITCHED = ROOT / "experiments" / "stitched"


def load():
    with (STITCHED / "enriched.csv").open() as f:
        rows = list(csv.DictReader(f))
    for r in rows:
        r["hour"] = datetime.fromisoformat(r["ist"]).hour
        for k in ("visibility", "temperature_2m", "relative_humidity_2m", "dew_point_2m", "wind_speed_10m",
                  "pressure_msl", "cloud_cover", "pm2_5", "pm10", "observed_m"):
            r[k] = float(r[k]) if r[k] not in ("", None) else None
        r["label"] = {"fog": "fog", "mist": "mist", "smog": "smog"}.get(r["cause"], "clear")
    return rows


def detection(name, predicted, truth, out):
    for level in (200, 1000):
        p, t = predicted < level, truth < level
        tp, fp, fn = int((p & t).sum()), int((p & ~t).sum()), int((~p & t).sum())
        precision = tp/(tp+fp) if tp+fp else float("nan")
        recall = tp/(tp+fn) if tp+fn else float("nan")
        f1 = 2*precision*recall/(precision+recall) if precision+recall else float("nan")
        mae = float(np.abs(predicted-truth).mean())
        print(f"{name:22} <{level:4} m  hits={tp:4} false={fp:4} misses={fn:4} "
              f"precision={precision:.1%} recall={recall:.1%} F1={f1:.3f}  MAE={mae:.0f} m")
        out.append(["visibility", name, level, tp, fp, fn, round(precision, 3), round(recall, 3), round(f1, 3), round(mae)])


def main():
    rows = load()
    x = np.array([vector(r, r["hour"]) for r in rows], dtype=float)
    winter = np.array([int(r["winter"]) for r in rows])
    fit, test = winter < 2026, winter == 2026
    y = np.array([r["label"] for r in rows])
    observed = np.array([r["observed_m"] for r in rows])
    print("rows", len(rows), "train", fit.sum(), "test", test.sum())
    print("labels", {c: int((y == c).sum()) for c in CAUSES})
    print("PM available", f"{np.isfinite(x[:, FEATURES.index('pm2_5')]).mean():.0%}")
    metrics = []

    # Cause of reduced visibility
    cause = HistGradientBoostingClassifier(max_iter=300, learning_rate=.05, max_depth=4, min_samples_leaf=30,
                                           class_weight="balanced", random_state=42).fit(x[fit], y[fit])
    for name, pred in (("rule", np.array([rule_cause(r) for r, t in zip(rows, test) if t])),
                       ("model", cause.predict(x[test]))):
        print(f"\nCause, {name} (2026 held out)")
        print(classification_report(y[test], pred, labels=list(CAUSES), zero_division=0, digits=3))
        print(confusion_matrix(y[test], pred, labels=list(CAUSES)))
        for c in CAUSES:
            tp = int(((pred == c) & (y[test] == c)).sum())
            metrics.append(["cause", name, c, tp, int(((pred == c) & (y[test] != c)).sum()),
                            int(((pred != c) & (y[test] == c)).sum()), "", "", "", ""])

    # Visibility. Learn log metres so dense fog errors aren't swamped by clear-air errors.
    def quantile(q, cols):
        return HistGradientBoostingRegressor(loss="quantile", quantile=q, max_iter=300, learning_rate=.05,
                                             max_depth=4, min_samples_leaf=30, random_state=42
                                             ).fit(x[fit][:, cols], np.log1p(observed[fit]))
    every = list(range(len(FEATURES)))
    no_pm = [i for i, f in enumerate(FEATURES) if not f.startswith("pm")]
    print("\nVisibility (2026 held out)")
    truth = observed[test]
    detection("raw forecast", x[test, 0], truth, metrics)
    old = joblib.load(STITCHED / "visibility-quantiles.joblib")
    legacy = x[test][:, [FEATURES.index(f) for f in ("visibility", "temperature_2m", "relative_humidity_2m",
                                                        "dew_point_2m", "wind_speed_10m", "pressure_msl",
                                                        "cloud_cover", "hour", "spread")]]
    detection("current ML median", np.sort([m.predict(legacy) for m in old], axis=0)[1], truth, metrics)
    for name, cols in (("new, no PM", no_pm), ("new, with PM", every)):
        median = np.expm1(quantile(.5, cols).predict(x[test][:, cols]))
        detection(name+" median", median, truth, metrics)
    models = [quantile(q, every) for q in (.05, .5, .95)]
    lo, mid, hi = np.sort([np.expm1(m.predict(x[test])) for m in models], axis=0)
    print(f"90% interval coverage {((lo <= truth) & (truth <= hi)).mean():.1%}, median width {np.median(hi-lo):.0f} m")
    # Never report clearer than the forecast says: the forecast misses fog, it rarely invents it.
    detection("min(forecast, new)", np.minimum(x[test, 0], mid), truth, metrics)

    # Final artifacts are refit on every winter so 2026 isn't wasted in production.
    every_rows = np.ones(len(rows), bool)
    final = dict(
        cause=HistGradientBoostingClassifier(max_iter=300, learning_rate=.05, max_depth=4, min_samples_leaf=30,
                                             class_weight="balanced", random_state=42).fit(x, y),
        visibility=[HistGradientBoostingRegressor(loss="quantile", quantile=q, max_iter=300, learning_rate=.05,
                                                  max_depth=4, min_samples_leaf=30, random_state=42
                                                  ).fit(x[every_rows], np.log1p(observed)) for q in (.05, .5, .95)],
        features=FEATURES, trained_on="VIDP VICG VILK VIJP VIAR winters 2024-2026, Dec-Feb 04:00-09:59 IST")
    joblib.dump(final, STITCHED / "conditions.joblib", compress=3)
    with (STITCHED / "conditions-metrics.csv").open("w", newline="") as f:
        w = csv.writer(f)
        w.writerow("task model class_or_metres hits false misses precision recall f1 mae_m".split())
        w.writerows(metrics)


if __name__ == "__main__":
    main()
