"""Train candidates without silently replacing approved weights."""
import csv,json,sys,math
from datetime import datetime,timezone
from pathlib import Path
import joblib
import numpy as np
from sklearn.ensemble import HistGradientBoostingRegressor, HistGradientBoostingClassifier
from threadpoolctl import threadpool_limits
from prior import features,predict
from prior_data import weeks,weather,IST,SITES,CACHE,cause


def records(year):
    for site in SITES:
        if not (CACHE/f"prior-{site}-{year}.json").exists():continue
        table=weather(site,year)
        seen=set()
        for _,_,path in weeks(site,year):
            if not path.exists():continue
            with path.open() as f:
                for r in csv.DictReader(f):
                    if r["station"]!=site or r["valid"] in seen:continue
                    try:
                        t=datetime.strptime(r["valid"][:16],"%Y-%m-%d %H:%M").replace(tzinfo=timezone.utc)
                        obs=float(r["vsby"])*1609.344
                    except (ValueError,TypeError):continue
                    local=t.astimezone(IST)
                    if t.minute or local.month not in (11,12,1,2) or not 0<=obs<math.inf:continue
                    x=features(table,t,local)
                    if x is None:continue
                    seen.add(r["valid"])
                    label=cause(r["wxcodes"] or "")
                    yield site,local,x,obs,label if label in ("fog","mist","smog") else "other"


def correction(truth,lo,hi):
    scores=np.maximum(lo-truth,truth-hi)
    k=math.ceil(.90*(len(scores)+1))
    if k>len(scores):raise ValueError("Insufficient calibration data")
    return max(0,math.ceil(float(np.sort(scores)[k-1])))


def main(year):
    out=Path("experiments")/f"candidate-{year}"
    out.mkdir(exist_ok=True,parents=True)
    train=list(records(year-1))
    test=list(records(year))
    if not train or not test:raise ValueError("Missing weather or observations")
    allrows=train+test
    x=np.array([r[2] for r in allrows])
    y=np.array([r[3] for r in allrows])
    labels=np.array([r[4] for r in allrows])
    cal=np.array([r[1].date().toordinal()%5==0 for r in train]+[False]*len(test))
    hold=np.arange(len(x))>=len(train)
    fit=~(hold|cal)
    print("Fit / calibration / test",fit.sum(),cal.sum(),hold.sum())
    if min(fit.sum(),cal.sum(),hold.sum())<100:raise ValueError("Insufficient records")
    def models(cols):
        return [HistGradientBoostingRegressor(loss="quantile",quantile=q,max_iter=110,max_depth=5,
            min_samples_leaf=30,learning_rate=.07,random_state=42).fit(x[fit,:cols],np.log1p(y[fit])) for q in (.05,.5,.95)]
    pack=dict(models=models(None),classifier=HistGradientBoostingClassifier(max_iter=120,max_depth=5,
        learning_rate=.07,random_state=42).fit(x[fit],labels[fit]),delta=0)
    lo,mid,hi,cls=map(np.array,zip(*predict(pack,x[cal])))
    sites=np.array([r[0] for r in allrows])[cal]
    masks=[sites==s for s in set(sites)]
    pack["delta"]=max(correction(y[cal][m],lo[m],hi[m]) for m in masks if sum(m)>=30)
    pack["precision"]={k:round(float((labels[cal][cls==k]==k).mean()),3) if sum(cls==k)>=30 else None for k in set(labels)}
    lo,mid,hi,cls=map(np.array,zip(*predict(pack,x[hold])))
    initial=np.sort([np.maximum(0,np.rint(np.expm1(m.predict(x[hold])))) for m in pack["models"]],axis=0)
    plain=np.expm1(models(9)[1].predict(x[hold,:9]))
    truth=y[hold]
    delta=pack["delta"]
    results={"year":year,"fit":int(fit.sum()),"calibration":int(cal.sum()),"padding_m":delta,"groups":{}}
    groups={"all":np.ones(len(test),bool),"November":[r[1].month==11 for r in test],
            "evening":[r[1].hour>=18 for r in test],"morning":[4<=r[1].hour<10 for r in test],
            **{k:[r[0]==k for r in test] for k in SITES}}
    for name,mask in groups.items():
        if not any(mask):continue
        def avg(a):return round(float(np.mean(a[mask])),4)
        stats=dict(n=int(sum(mask)),mae=avg(abs(truth-mid)),no_history_mae=avg(abs(truth-plain)),
            coverage=avg((lo<=truth)&(truth<=hi)),before=avg((initial[0]<=truth)&(truth<=initial[2])),
            width=avg(hi-lo),cause_accuracy=avg(cls==labels[hold]))
        for limit in (200,1000):
            actual=truth[mask]<limit
            flagged=mid[mask]<limit
            stats[str(limit)]=[int(sum(actual&flagged)),int(sum(~actual&flagged)),int(sum(actual&~flagged))]
        print(name,stats)
        results["groups"][name]=stats
    pack["metrics"]=results
    print("Calibration label precision",pack["precision"])
    joblib.dump(pack,out/"prior.joblib",compress=3)
    (out/"scores.json").write_text(json.dumps(results,indent=2))

if __name__=="__main__":
    with threadpool_limits(limits=1): main(int(sys.argv[1]))
