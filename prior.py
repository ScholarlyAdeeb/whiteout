"""Prior-day features shared between training and inference."""
from datetime import timedelta
from functools import lru_cache
from pathlib import Path
from math import isfinite,expm1
from inference import load

FIELDS=("temperature_2m","relative_humidity_2m","wind_speed_10m","dew_point_2m","pressure_msl","cloud_cover")
TARGET=Path(__file__).parent/"experiments"/"stitched"/"prior.joblib"


def features(table,utc,local):
    def sample(h):
        return table.get((utc-timedelta(hours=h)).strftime("%Y-%m-%dT%H:%M"))
    now,three,six=map(sample,[0,3,6])
    if not all(row and all(v is not None and isfinite(v) for v in row) for row in (now,three,six)):
        return None
    return [*now,local.hour,local.month,now[0]-now[3],
            *(now[i]-row[i] for row in (three,six) for i in range(3))]


@lru_cache(maxsize=1)
def bundle():
    return load(TARGET)


def predict(pack,x):
    from threadpoolctl import threadpool_limits
    with threadpool_limits(limits=1):
        quantiles=[m.predict(x) for m in pack["models"]]
        labels=pack["classifier"].predict(x)
    for values,label in zip(zip(*quantiles),labels):
        low,mid,high=sorted(max(0,round(expm1(v))) for v in values)
        delta=pack["delta"]
        yield max(0,low-delta),mid,high+delta,str(label)


def annotate(route):
    rows=route.pop("_trend",[])
    unique=list(dict.fromkeys(tuple(x) for row in rows for x in row if x))
    if not unique or not (pack:=bundle()):
        return
    predictions=dict(zip(unique,predict(pack,unique),strict=True))
    for k,key in enumerate(("trendLow","trend","trendHigh","trendCause")):
        route["layers"][key]=[[predictions[tuple(x)][k] if x else None for x in row] for row in rows]
