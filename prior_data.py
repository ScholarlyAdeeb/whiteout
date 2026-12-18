"""Build prior-day training rows from matched UTC weather and airport reports."""
import json,sys
from datetime import datetime,date,timedelta,timezone
from urllib.parse import urlencode
from prior import FIELDS
from live import fetch,IST
from station_data import IEM, CACHE, download
from train import SITES
from enrich import cause


API="https://previous-runs-api.open-meteo.com/v1/forecast"
def weather(site,year):
    cache=CACHE/f"prior-{site}-{year}.json"
    if cache.exists(): return json.loads(cache.read_text())
    lat,lon=SITES[site]
    data=fetch(API,latitude=lat,longitude=lon,start_date=date(year-1,10,31),end_date=date(year,2,28 if year%4 else 29),
               timezone="GMT",hourly=",".join(k+"_previous_day1" for k in FIELDS))["hourly"]
    table={t:[data[k+"_previous_day1"][i] for k in FIELDS] for i,t in enumerate(data["time"])}
    if not any(None not in v for v in table.values()): raise ValueError("no complete weather")
    cache.write_text(json.dumps(table))
    return table

def weeks(site,year):
    for a,stop in [(date(year-1,10,31),date(year-1,11,30)),(date(year-1,11,30),date(year,3,1))]:
        while a<stop:
            b=min(stop,a+timedelta(days=7))
            yield a,b,CACHE/f"wx-{site}-{a}.csv"
            a=b

def collect(year):
    CACHE.mkdir(exist_ok=True)
    for site in SITES:
        for y in (year-1,year):
            try: print(site,y,len(weather(site,y)),flush=True)
            except Exception as e: print(site,y,e,flush=True)
    for site in SITES:
        for y in (year-1,year):
            if not (CACHE/f"prior-{site}-{y}.json").exists():continue
            for a,b,path in weeks(site,y):
                if path.exists(): continue
                args=dict(station=site,network="IN__ASOS",data=["vsby","wxcodes"],tz="Etc/UTC",
                          year1=a.year,month1=a.month,day1=a.day,year2=b.year,month2=b.month,day2=b.day,
                          format="onlycomma",latlon="no",elev="no",missing="M")
                try: download(path.name,IEM+urlencode(args,doseq=True),station=site)
                except ValueError as e:
                    print(e,flush=True)
                    if '429' in str(e):return

if __name__=="__main__":collect(int(sys.argv[1]))
