"""Winter visibility quantiles. Train on 2024/25 winter labels, report 2026 separately."""
import csv
from datetime import datetime
from pathlib import Path
import joblib
import numpy as np
from sklearn.ensemble import GradientBoostingRegressor
from inference import FEATURES

ROOT = Path(__file__).parent / "experiments" / "stitched"


def train():
    with (ROOT/"matched.csv").open() as f:
        rows = list(csv.DictReader(f))
    x = np.array([[float(r[k]) for k in ("visibility",*FEATURES)]+
                  [datetime.fromisoformat(r["ist"]).hour,float(r["temperature_2m"])-float(r["dew_point_2m"])]
                  for r in rows])
    year = np.array([int(r["winter"]) for r in rows])
    y = np.array([float(r["observed_m"]) for r in rows])
    test = year == 2026
    fit = year < 2026
    sites = np.array([r["site"] for r in rows])[test]
    models = [GradientBoostingRegressor(loss="quantile",alpha=q,n_estimators=120,
              learning_rate=.055,max_depth=3,min_samples_leaf=25,random_state=42)
              .fit(x[fit], y[fit]) for q in (.1,.5,.9)]
    lo,mid,hi = np.sort([model.predict(x[test]) for model in models],axis=0)
    truth = y[test]
    raw = x[test,0]
    baseline = np.full_like(raw,np.median(y[fit]))
    with (ROOT/"regression.csv").open("w",newline="") as file:
        writer = csv.writer(file)
        writer.writerow("group count raw_mae constant_mae ml_mae interval_coverage interval_width".split())
        groups={"all":test[test],**{s:sites==s for s in sorted(set(sites))},"dense":truth<200,"low":truth<1000}
        for label,mask in groups.items():
            if not mask.any(): continue
            errors=[round(float(np.abs(pred-truth)[mask].mean()),1) for pred in (raw,baseline,mid)]
            row=[label,int(mask.sum()),*errors,round(float(((lo<=truth)&(truth<=hi))[mask].mean()),3),
                 round(float((hi-lo)[mask].mean()),1)]
            print(*row)
            writer.writerow(row)
    for level in (200,1000):
        print(level, "hits",sum((mid<level)&(truth<level)),"misses",sum((mid>=level)&(truth<level)),
              "false",sum((mid<level)&(truth>=level)))
    joblib.dump(models,ROOT/"visibility-quantiles.joblib",compress=3)


if __name__=="__main__":
    train()
