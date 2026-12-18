"""Research only. Run python train.py or python train.py --pilot."""
import argparse
import csv
import json
import math
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlencode
from live import fetch, IST
from station_data import CACHE, IEM, download
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import confusion_matrix, precision_recall_fscore_support
import joblib

ROOT = Path(__file__).parent
SITES = {"VIDP":(28.5667,77.1167), "VICG":(30.6735,76.7885),
         "VILK":(26.7619,80.8893), "VIJP":(26.8242,75.8122), "VIAR":(31.7096,74.7973)}
FIELDS = ["visibility","temperature_2m","relative_humidity_2m","dew_point_2m",
          "wind_speed_10m","pressure_msl","cloud_cover"]


def block(site, winter, lead):
    start,end = date(winter-1,12,1),date(winter,3,1)
    lat,lon = SITES[site]
    CACHE.mkdir(exist_ok=True)
    cache = CACHE / f"{site}-{winter}-{lead}.json"
    keys = [k + ("_previous_day1" if lead=="24h" else "") for k in FIELDS]
    if cache.exists():
        hourly = json.loads(cache.read_text())
    else:
        host = "previous-runs" if lead=="24h" else "historical-forecast"
        hourly = fetch(f"https://{host}-api.open-meteo.com/v1/forecast",
                       latitude=lat,longitude=lon,start_date=start-timedelta(days=1),
                       end_date=end-timedelta(days=1),timezone="GMT",hourly=",".join(keys))["hourly"]
        if any(not any(v is not None for v in hourly[k]) for k in keys):
            raise ValueError("missing forecast field")
        tmp = cache.with_suffix(".tmp")
        tmp.write_text(json.dumps(hourly))
        tmp.replace(cache)
    observations = {}
    a = start-timedelta(days=1)
    while a < end:
        b = min(end,a+timedelta(days=7))
        args = dict(station=site,network="IN__ASOS",data="vsby",tz="Etc/UTC",year1=a.year,
                    month1=a.month,day1=a.day,year2=b.year,month2=b.month,day2=b.day,
                    format="onlycomma",latlon="no",elev="no",missing="M")
        for row in download(f"{site}-{a}-{b}.csv",IEM+urlencode(args),station=site):
            try:
                m = float(row["vsby"])*1609.344
                if 0 <= m < math.inf:
                    observations[row["valid"][:16]] = m
            except (ValueError,TypeError):
                continue
        a = b
    result = []
    for t,*values in zip(hourly["time"],*(hourly[k] for k in keys),strict=True):
        local = datetime.fromisoformat(t).replace(tzinfo=timezone.utc).astimezone(IST)
        obs = observations.get(t.replace("T"," "))
        if start <= local.date() < end and 4 <= local.hour < 10 and obs is not None and None not in values:
            result.append((site,local.isoformat(),winter,obs,*values))
    return result


def evaluate(train,test,threshold,out):
    def x(row):
        features = list(row[4:])+[datetime.fromisoformat(row[1]).hour]
        if len(row)>5:
            features.append(row[5]-row[7])
        return features
    labels = [int(r[3]<threshold) for r in train]
    if len(set(labels))<2:
        raise ValueError("training requires both visibility classes")
    models = {"logistic":make_pipeline(StandardScaler(),LogisticRegression(class_weight="balanced")),
              "forest":RandomForestClassifier(n_estimators=150,min_samples_leaf=10,
                                              class_weight="balanced",random_state=42)}
    predictions = {"raw":[int(r[4]<threshold) for r in test],
                   "always_alert":[1]*len(test)}
    for name,model in models.items():
        model.fit(list(map(x,train)),labels)
        predictions[name]=model.predict(list(map(x,test))).tolist()
        joblib.dump(model,out/f"{name}-{threshold}.joblib")
    scores = []
    for site in ["ALL"]+sorted(set(r[0] for r in test)):
        idx = [i for i,r in enumerate(test) if site=="ALL" or r[0]==site]
        actual = [int(test[i][3]<threshold) for i in idx]
        for name,y in predictions.items():
            pred = [y[i] for i in idx]
            tn,fp,fn,tp = confusion_matrix(actual,pred,labels=[0,1]).ravel()
            p,r,f,_=precision_recall_fscore_support(actual,pred,average="binary",zero_division=float("nan"))
            scores.append([site,threshold,name,len(idx),tp,fp,fn,tn,p,r,f])
            if site=="ALL":
                print(f"{threshold} m {name:12} hits={tp} false={fp} misses={fn} precision={p:.1%} recall={r:.1%} F1={f:.3f}")
    return scores


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--pilot",action="store_true")
    parser.add_argument("--lead",choices=["24h","stitched"],default="24h")
    parser.add_argument("--year",type=int,default=2026)
    args=parser.parse_args()
    mode="pilot" if args.pilot else args.lead
    out=ROOT/"experiments"/mode
    out.mkdir(parents=True,exist_ok=True)
    if args.pilot:
        pilot = ROOT/"vidp_jan2025.csv"
        if not pilot.is_file():
            raise SystemExit("Missing vidp_jan2025.csv. Run python validate.py first to generate it.")
        with pilot.open() as source:
            rows=[("VIDP",r["model_ist"],2025,float(r["station_m_approx"]),float(r["model_m"]))
                  for r in csv.DictReader(source)]
        split=lambda r: datetime.fromisoformat(r[1]).day<=20
        print("Exploratory Delhi only. Jan 1-20 train, Jan 21-31 test. Raw visibility + hour.")
    else:
        rows=[]
        years=range(args.year-(1 if mode=="24h" else 2),args.year+1)
        for site in SITES:
            group=[]
            for year in years:
                try:
                    data=block(site,year,mode)
                    print(site,year,len(data),"matched hours",flush=True)
                    if not data:
                        raise ValueError("no matching hours")
                    group.extend(data)
                except (OSError,ValueError,KeyError,TypeError) as error:
                    print("Excluding",site,year,error)
                    break
            else:
                rows.extend(group)
        split=lambda r:r[2]<args.year
    train=[r for r in rows if split(r)]
    test=[r for r in rows if not split(r)]
    if not train or not test:
        raise SystemExit("Insufficient paired data. No evaluation produced.")
    print(mode,"train",len(train),"test",len(test),sorted(set(r[0] for r in rows)))
    with (out/"matched.csv").open("w",newline="") as file:
        writer=csv.writer(file)
        writer.writerow(["site","ist","winter","observed_m"]+(FIELDS[:1] if args.pilot else FIELDS))
        writer.writerows(rows)
    with (out/"metrics.csv").open("w",newline="") as file:
        writer=csv.writer(file)
        writer.writerow("site threshold model n tp fp fn tn precision recall f1".split())
        for limit in [200,1000]:
            writer.writerows(evaluate(train,test,limit,out))


if __name__=="__main__":
    main()
