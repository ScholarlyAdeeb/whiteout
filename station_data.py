"""Resumable VIDP downloads for the January 2025 comparison."""
import csv
from datetime import date, timedelta
from http.client import HTTPException
from io import StringIO
from pathlib import Path
from time import sleep, monotonic, time
from email.utils import parsedate_to_datetime
from urllib.parse import urlencode
from urllib.request import Request, urlopen

CACHE = Path(__file__).parent / ".weather-cache"
IEM = "https://mesonet.agron.iastate.edu/cgi-bin/request/asos.py?"
NOAA = "https://www.ncei.noaa.gov/data/global-hourly/access/2025/42181099999.csv"


def noaa_rows(records):
    for row in records:
        if row["STATION"] != "42181099999" or not row["DATE"].startswith("2025-01"):
            continue
        fields = row["VIS"].split(",")
        if len(fields)<2 or fields[1] not in {"0","1","4","5"} or not fields[0].isdigit():
            continue
        metres = int(fields[0])
        if metres < 999999:
            yield dict(station="VIDP", valid=row["DATE"][:16].replace("T"," "), metres=metres)


def parse(raw, noaa, station="VIDP"):
    reader = csv.DictReader(StringIO(raw.decode("utf-8-sig")))
    required = {"STATION","DATE","VIS"} if noaa else {"station","valid","vsby"}
    if not required.issubset(reader.fieldnames or []):
        raise ValueError("Unexpected archive response, missing CSV headers")
    rows = list(noaa_rows(reader)) if noaa else [r for r in reader if r["station"]==station]
    if not rows:
        raise ValueError(f"No {station} records")
    return rows


_next_iem = 0.0


def retry_delay(exc, attempt):
    header = (getattr(exc, "headers", None) or {}).get("Retry-After", "")
    try:
        seconds = int(header)
    except ValueError:
        try:
            seconds = parsedate_to_datetime(header).timestamp() - time()
        except (TypeError, ValueError, OverflowError):
            seconds = 30 * 2**attempt
    return max(5, seconds)


def download(name, url, noaa=False, station="VIDP"):
    global _next_iem
    CACHE.mkdir(exist_ok=True)
    path = CACHE / name
    if path.exists():
        try:
            return parse(path.read_bytes(),noaa,station)
        except (ValueError,KeyError,TypeError,AttributeError):
            print("Invalid cache; downloading",name)
    for attempt in range(3):
        try:
            if url.startswith(IEM):
                wait = _next_iem - monotonic()
                if wait > 0:
                    sleep(wait)
                _next_iem = monotonic() + 5
            print("Fetching",name,"attempt",attempt+1,flush=True)
            with urlopen(Request(url, headers={"User-Agent":"Whiteout/0.1 (VIDP forecast validation)"}),timeout=25) as response:
                raw = response.read()
            rows = parse(raw,noaa,station)
            tmp = path.with_suffix(".tmp")
            tmp.write_bytes(raw)
            tmp.replace(path)
            return rows
        except (OSError,HTTPException,ValueError,KeyError,TypeError,AttributeError) as exc:
            print(name,exc)
            if getattr(exc,"code",None)==429 and url.startswith(IEM):
                delay = retry_delay(exc, attempt)
                _next_iem = monotonic() + delay
                if attempt < 2:
                    print(f"Rate limited. Waiting {delay:.0f}s before retry.",flush=True)
                    continue
            if attempt==2 or getattr(exc,"code",None) in (400,401,403,404,429):
                raise ValueError(f"{name} unavailable: {exc}") from exc
            sleep(2**attempt)


def reports():
    rows = []
    start,stop = date(2024,12,31),date(2025,2,1)
    try:
        while start < stop:
            end = min(stop,start+timedelta(days=7))
            params = dict(station="VIDP",network="IN__ASOS",data="vsby",tz="Etc/UTC",
                          year1=start.year,month1=start.month,day1=start.day,
                          year2=end.year,month2=end.month,day2=end.day,
                          format="onlycomma",latlon="no",elev="no",missing="M")
            rows.extend(download(f"iem-{start}.csv",IEM+urlencode(params)))
            start = end
        print("Source: IEM VIDP, miles converted to metres")
        return rows
    except ValueError as exc:
        print(exc,"Trying NOAA Global Hourly for the entire comparison.")
        print("NOAA starts Jan 1 UTC; Jan 1 04:30 IST will be missing.")
        return download("noaa-2025.csv",NOAA,True)
