"""Compare cutoffs chosen on winter 2025, with 2026 used for reporting only."""
import csv
from datetime import datetime
from pathlib import Path
import numpy as np
from sklearn.ensemble import RandomForestClassifier, HistGradientBoostingClassifier
from sklearn.metrics import confusion_matrix, precision_recall_fscore_support
from threadpoolctl import threadpool_limits
from train import FIELDS


def choose(y, score):
    # Maximise validation F1 over a fixed grid, favour higher recall on ties.
    def f1(cut):
        pos = score >= cut
        return 2 * (pos & y).sum() / max(1, pos.sum()+y.sum())
    return max(range(5,96),key=lambda n:f1(n/100))/100


def run():
    root=Path(__file__).parent/"experiments"/"stitched"
    with (root/"matched.csv").open() as f:
        rows=list(csv.DictReader(f))
    winter=np.array([int(r["winter"]) for r in rows])
    observed=np.array([float(r["observed_m"]) for r in rows])
    x=np.array([[float(r[k]) for k in FIELDS]+[datetime.fromisoformat(r["ist"]).hour,
        float(r["temperature_2m"])-float(r["dew_point_2m"])] for r in rows])
    train,val,test=[winter==i for i in (2024,2025,2026)]
    print("Winter counts",train.sum(),val.sum(),test.sum())
    with (root/"thresholds.csv").open("w",newline="") as out:
        w=csv.writer(out)
        w.writerow("metres model cutoff hits false_alarms misses precision recall f1".split())
        for limit in [200,1000]:
            y=observed<limit
            def report(name,cut,pred):
                tn,fp,fn,tp=confusion_matrix(y[test],pred,labels=[0,1]).ravel()
                p,r,f,_=precision_recall_fscore_support(y[test],pred,average="binary",zero_division=0)
                row=[limit,name,cut,tp,fp,fn,round(p,3),round(r,3),round(f,3)]
                print(*row)
                w.writerow(row)
            report("raw","-",x[test,0]<limit)
            for name,model in [
                ("forest",RandomForestClassifier(n_estimators=150,min_samples_leaf=10,class_weight="balanced",random_state=42)),
                ("boost",HistGradientBoostingClassifier(max_leaf_nodes=15,max_iter=100,early_stopping=False,random_state=42))]:
                model.fit(x[train],y[train])
                cut=choose(y[val],model.predict_proba(x[val])[:,1])
                model.fit(x[train|val],y[train|val])
                score=model.predict_proba(x[test])[:,1]
                for c in sorted({0.5,cut}):
                    report(name,c,score>=c)


if __name__=="__main__":
    with threadpool_limits(limits=1):
        run()
