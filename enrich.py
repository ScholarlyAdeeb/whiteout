"""Research only. Add METAR weather codes and CAMS particulates to experiments/stitched/matched.csv.

METAR present weather is the ground truth for cause: FG fog, BR mist, HZ haze, FU smoke, DU/SA dust.
Run python enrich.py after python train.py --lead stitched.
"""
import csv
import json
from datetime import date, datetime, timedelta, timezone
from urllib.parse import urlencode

from live import fetch
from station_data import CACHE, IEM, download
from train import ROOT, SITES

STITCHED = ROOT / "experiments" / "stitched"
AIR = "https://air-quality-api.open-meteo.com/v1/air-quality"


def metar(site, winter):
    """UTC hour -> (minutes from the hour, raw report) for the report nearest each hour, within 15 min."""
    start, stop = date(winter-1, 11, 30), date(winter, 3, 1)
    reports = []
    while start < stop:  # IEM resets whole-winter requests; 7-day chunks are reliable
        end = min(stop, start + timedelta(days=7))
        args = dict(station=site, network="IN__ASOS", data=["vsby", "wxcodes"], tz="Etc/UTC",
                    year1=start.year, month1=start.month, day1=start.day,
                    year2=end.year, month2=end.month, day2=end.day,
                    format="onlycomma", latlon="no", elev="no", missing="M")
        reports += download(f"wx-{site}-{start}.csv", IEM + urlencode(args, doseq=True), station=site)
        start = end
    best = {}
    for row in reports:
        try:
            t = datetime.strptime(row["valid"][:16], "%Y-%m-%d %H:%M")
        except (KeyError, ValueError):
            continue
        hour = (t + timedelta(minutes=30)).replace(minute=0)
        delta = abs((t - hour).total_seconds())
        if delta <= 900:
            item = (delta, (row.get("wxcodes") or "").replace("M", "").strip())
            best[hour] = min(item, best.get(hour, item))
    return {h: codes for h, (_, codes) in best.items()}


def particulates(site, winter):
    lat, lon = SITES[site]
    cache = CACHE / f"air-{site}-{winter}.json"
    if cache.exists():
        hourly = json.loads(cache.read_text())
    else:
        hourly = fetch(AIR, latitude=lat, longitude=lon, hourly="pm2_5,pm10", timezone="GMT",
                       start_date=date(winter-1, 11, 30), end_date=date(winter, 3, 1))["hourly"]
        cache.write_text(json.dumps(hourly))
    return {datetime.fromisoformat(t): (p25, p10)
            for t, p25, p10 in zip(hourly["time"], hourly["pm2_5"], hourly["pm10"], strict=True)}


def cause(codes):
    """Collapse METAR present weather into one label. Fog outranks the others when reported together."""
    tokens = codes.replace("+", "").replace("-", "").split()
    if any("FG" in t for t in tokens):
        return "fog"
    if "BR" in tokens:
        return "mist"
    if any(t in ("FU", "HZ") for t in tokens):
        return "smog"
    if any(t in ("DU", "SA", "BLDU", "BLSA") for t in tokens):
        return "dust"
    return "none" if not tokens else "other"


def main():
    with (STITCHED / "matched.csv").open() as f:
        rows = list(csv.DictReader(f))
    lookups = {}
    for site, winter in sorted({(r["site"], int(r["winter"])) for r in rows}):
        lookups[site, winter] = metar(site, winter), particulates(site, winter)
        print(site, winter, "ok", flush=True)
    out = []
    for r in rows:
        hour = datetime.fromisoformat(r["ist"]).astimezone(timezone.utc).replace(tzinfo=None)
        wx, air = lookups[r["site"], int(r["winter"])]
        if hour not in wx:
            continue
        p25, p10 = air.get(hour, (None, None))
        out.append({**r, "wxcodes": wx[hour], "cause": cause(wx[hour]),
                    "pm2_5": "" if p25 is None else p25, "pm10": "" if p10 is None else p10})
    with (STITCHED / "enriched.csv").open("w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=list(out[0]))
        writer.writeheader()
        writer.writerows(out)
    print(len(out), "of", len(rows), "rows enriched")


if __name__ == "__main__":
    main()
