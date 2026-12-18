"""Evaluate prior-day estimates at instrumented road sites. No airport substitutions."""
import csv,json,sys
from collections import defaultdict
from datetime import datetime,timedelta,timezone
from math import isfinite
from live import IST,fetch
from prior import FIELDS,features,predict,bundle
from prior_data import API


def records(rows):
    sites={}
    seen=set()
    for r in rows:
        site=r["road_id"].strip()
        lat,lon,obs=map(float,(r["lat"],r["lon"],r["observed_m"]))
        t=datetime.fromisoformat(r["valid_time"])
        if not (site and r["source"].strip() and t.tzinfo and 6<=lat<=38 and 68<=lon<=98
                and isfinite(obs) and obs>=0):
            raise ValueError("Missing provenance, offset or invalid road measurement")
        if sites.setdefault(site,(lat,lon))!=(lat,lon):
            raise ValueError("Use one road_id per sensor")
        t=t.astimezone(timezone.utc)
        hour=(t+timedelta(minutes=30)).replace(minute=0,second=0,microsecond=0)
        local=hour.astimezone(IST)
        if abs(t-hour)>timedelta(minutes=15) or local.month not in (11,12,1,2):
            raise ValueError("Require winter observations within 15 minutes of UTC hour")
        if (site,hour) in seen:
            raise ValueError("Duplicate road hour")
        seen.add((site,hour))
        yield site,lat,lon,hour,obs


def score(pairs):
    out={"n":len(pairs)}
    if pairs:
        out["mae_m"]=round(sum(abs(y-p) for y,p in pairs)/len(pairs),1)
        for limit in (200,1000):
            hits=sum(y<limit and p<limit for y,p in pairs)
            events=sum(y<limit for y,p in pairs)
            out[str(limit)]=dict(hits=hits,misses=events-hits,
                false_alarms=sum(y>=limit and p<limit for y,p in pairs),
                recall=hits/events if events else None)
    return out


def ranked(rows):
    """Use only archived inputs captured before each roadside reading."""
    from conditions import model,vector,WEATHER,in_training_window
    from math import expm1
    rows=list(rows)
    pack=model()
    if not rows or not pack:
        raise ValueError("Missing ranked weights or observations")
    x=[]
    refs=[]
    for r,(site,_,_,hour,y) in zip(rows,records(rows),strict=True):
        issued=datetime.fromisoformat(r["issued_at"])
        local=hour.astimezone(IST)
        if (not in_training_window(local) or not issued.tzinfo or issued>=min(hour,datetime.fromisoformat(r["valid_time"]))
                or not r["forecast_source"].strip() or datetime.fromisoformat(r["forecast_time"])!=hour):
            raise ValueError("Require matching winter morning forecast issued before observation")
        values={k:float(r[k]) for k in WEATHER if r.get(k)}
        if not all(k in values for k in WEATHER[:-2]) or values["visibility"]<0 or not all(map(isfinite,values.values())):
            raise ValueError("Invalid forecast inputs")
        x.append(vector(values,local.hour))
        refs.append((site,y,values["visibility"]))
    pairs=defaultdict(list)
    for (site,y,raw),q in zip(refs,zip(*(m.predict(x) for m in pack["visibility"])),strict=True):
        median=q[0] if "bands" in pack else sorted(q)[1]  # banded artifacts hold only the median model
        pairs[site].append((y,min(raw,max(0,round(expm1(median))))))
    return dict(model="morning ranking",sites={s:score(p) for s,p in pairs.items()},
                overall=score([item for group in pairs.values() for item in group]),
                raw=score([(y,v) for _,y,v in refs]))


def evaluate(rows):
    groups=defaultdict(list)
    for site,lat,lon,t,obs in records(rows):
        groups[site,lat,lon,t.date()].append((t,obs))
    pack=bundle()
    if not groups or not pack:
        raise ValueError("Need road measurements and approved prior-day weights")
    pairs=defaultdict(list)
    missing=0
    for (site,lat,lon,day),reports in groups.items():
        data=fetch(API,latitude=lat,longitude=lon,start_date=day-timedelta(days=1),
                   end_date=day,timezone="GMT",hourly=",".join(k+"_previous_day1" for k in FIELDS))["hourly"]
        table=dict(zip(data["time"],zip(*(data[k+"_previous_day1"] for k in FIELDS),strict=True),strict=True))
        for t,obs in reports:
            x=features(table,t,t.astimezone(IST))
            if x is None:
                missing+=1
                continue
            pairs[site].append((obs,next(predict(pack,[x]))[1]))
    return dict(model="prior-day median",missing=missing,sites={s:score(p) for s,p in pairs.items()},
                overall=score([item for group in pairs.values() for item in group]))


if __name__=="__main__":
    with open(sys.argv[1],encoding="utf-8-sig",newline="") as f:
        method=ranked if "--ranked" in sys.argv else evaluate
        print(json.dumps(method(csv.DictReader(f)),indent=2))
