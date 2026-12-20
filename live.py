"""Whiteout route analysis and React launcher."""
import os
os.environ.setdefault("OMP_NUM_THREADS","1")
import json
from datetime import datetime, timedelta, timezone
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from inference import attach
from conditions import annotate
from concurrent.futures import ThreadPoolExecutor
from whiteout import DEPARTURES, Segment, readings
import prior
from area import cached
from urllib.parse import urlsplit

IST = timezone(timedelta(hours=5, minutes=30))
ROAD = "https://router.project-osrm.org/route/v1/driving/77.209,28.614;78.008,27.177"
WEATHER = "https://api.open-meteo.com/v1/forecast"


def fetch(url, **params):
    request = Request(url + "?" + urlencode(params), headers={"User-Agent": "WhiteoutPrototype/0.1"})
    with urlopen(request, timeout=10) as response:
        return json.load(response)


def samples(route, lines=None):
    """Group OSRM edges into 5 km stretches, preserving distance and time."""
    coords = route["geometry"]["coordinates"]
    annotations = route["legs"][0]["annotation"]
    line = [coords[0][::-1]]
    distance = seconds = 0
    edges = zip(coords[:-1], coords[1:], annotations["distance"], annotations["duration"], strict=True)
    for (x, y), (xx, yy), length, duration in edges:
        if not length:
            seconds += duration
            continue
        used = 0
        while used < length:
            take = min(length - used, 5000 - distance)
            fraction = (used + take / 2) / length
            point = (y + (yy-y)*fraction, x + (xx-x)*fraction)
            if not distance:
                group = []
            group.append((distance + take, point))
            seconds += duration * take / length
            distance += take
            used += take
            line.append([y+(yy-y)*used/length,x+(xx-x)*used/length])
            if distance >= 5000:
                if lines is not None:
                    lines.append(line)
                line = [line[-1]]
                yield distance / 1000, seconds / 60, next(p for end,p in group if end >= distance/2)
                distance = seconds = 0
    if distance:
        if lines is not None:
            lines.append(line)
        yield distance / 1000, seconds / 60, next(p for end,p in group if end >= distance/2)


def journey(start, get=fetch, *, map_data=None, road=ROAD):
    data = get(road, alternatives=2 if map_data is not None else "false", overview="full", geometries="geojson", annotations="distance,duration")
    return analyse_routes(start, data, get, map_data)


def analyse_routes(start, data, get, map_data):
    if not data.get("routes"):
        raise ValueError("No driving route returned")
    if map_data is not None:
        distances = [w.get("distance") for w in data.get("waypoints",[])]
        if any(d is not None and d > 1000 for d in distances):
            raise ValueError("An endpoint is over 1 km from the routed road. Pick a point closer to a road.")
        map_data["snap_m"] = distances
        map_data["others"] = data["routes"][1:3]
    return analyse(start, data["routes"][0], get, map_data)


def analyse(start, path, get, map_data):
    if get is fetch:
        extra = [point for alt in (map_data or {}).get("others",[])
                 for _,_,point in samples(alt)]
        get = cached(fetch,extra)
    trends = [[] for _ in range(len(DEPARTURES))]
    lines = []
    parts = list(samples(path,lines))
    if not parts:
        raise ValueError("Empty route")
    if map_data is not None:
        map_data["line"] = [[y,x] for x,y in path["geometry"]["coordinates"]]
        map_data["lines"] = lines
        map_data["points"] = [p for _,_,p in parts]
    result = []
    fields = ["relative_humidity_2m","temperature_2m","dew_point_2m","weather_code","wind_speed_10m","pressure_msl","cloud_cover","pm2_5","pm10"]
    layers = {key:[[] for _ in range(len(DEPARTURES))] for key in fields}
    elapsed = start.minute
    anchor = start.replace(minute=30,second=0,microsecond=0).astimezone(timezone.utc)
    stamps = [(anchor+timedelta(hours=i)).strftime("%Y-%m-%dT%H:%M") for i in range(48)]
    for offset in range(0, len(parts), 50):
        batch = parts[offset:offset+50]
        params = dict(latitude=",".join(str(p[0]) for _,_,p in batch),
                      longitude=",".join(str(p[1]) for _,_,p in batch),
                      timezone="GMT", start_date=(anchor-timedelta(hours=6)).date(), end_date=(anchor+timedelta(hours=47)).date())
        with ThreadPoolExecutor(max_workers=2) as pool:
            weather = pool.submit(get, WEATHER, hourly="visibility,"+",".join(fields[:-2]), **params)
            air = [{} for _ in batch]
            if map_data is not None:
                try:
                    data = get("https://air-quality-api.open-meteo.com/v1/air-quality",
                               hourly="pm2_5,pm10", **params)
                    data = [data] if isinstance(data,dict) else data
                    if len(data)==len(batch):
                        air = data
                except (OSError,ValueError,TypeError):
                    pass
            locations = weather.result()
        if isinstance(locations, dict):
            locations = [locations]
        for (km, minutes, _), location, aq in zip(batch, locations, air, strict=True):
            hourly = location["hourly"]
            values = dict(zip(hourly["time"], hourly["visibility"], strict=True))
            result.append(Segment(km, minutes, tuple(values.get(t) for t in stamps), first_sample_minute=30))
            history = dict(zip(hourly["time"], zip(*(hourly.get(k,[]) for k in prior.FIELDS))))
            hours = [int((elapsed+minutes/2+delay)//60) for delay in DEPARTURES]
            by_hour = {}
            for h in set(hours):
                utc = anchor+timedelta(hours=h)
                local = utc.astimezone(IST)
                by_hour[h] = prior.features(history,utc,local) if local.month in (11,12,1,2) and h<len(stamps) else None
            for slot,h in enumerate(hours):
                trends[slot].append(by_hour[h])
            for key in fields:
                source = aq.get("hourly",{}) if key.startswith("pm") else hourly
                table = dict(zip(source.get("time",[]),source.get(key,[])))
                for slot,h in enumerate(hours):
                    layers[key][slot].append(table.get(stamps[h]) if h<len(stamps) else None)
            elapsed += minutes
    if map_data is not None:
        map_data["layers"] = layers
        map_data["_trend"] = trends
    return result


PLACES = {
    "Panipat": (29.39,76.97), "Karnal": (29.69,76.99), "Ambala": (30.38,76.78),
    "Sonipat": (28.99,77.02), "Kurukshetra": (29.97,76.88),
    "Delhi": (28.614,77.209), "Agra": (27.177,78.008),
    "Jaipur": (26.9124,75.7873), "Chandigarh": (30.7333,76.7794),
    "Lucknow": (26.8467,80.9462), "Noida": (28.5355,77.391),
    "Gurugram": (28.4595,77.0266), "Dehradun": (30.3165,78.0322),
    "Amritsar": (31.634,74.8723), "Meerut": (28.9845,77.7064),
    "Kanpur": (26.4499,80.3319), "Mathura": (27.4924,77.6737)
}


def nearby(lat,lon):
    from math import cos,radians,hypot
    distance,name=min((111*hypot(lat-y,(lon-x)*cos(radians(lat))),name)
                      for name,(y,x) in PLACES.items())
    return name if distance<=15 else None


def resolve(query, get=fetch):
    name = query.strip()
    if not 2 <= len(name) <= 80:
        raise ValueError("Enter a city or latitude, longitude.")
    for city, coords in PLACES.items():
        if name.casefold() == city.casefold():
            return city, coords
    if "," in name:
        try:
            lat, lon = map(float, name.split(","))
        except ValueError:
            raise ValueError("Use a city name alone or latitude, longitude.")
        if not (6 <= lat <= 38 and 68 <= lon <= 98):
            raise ValueError("Enter coordinates in the India region.")
        return f"{lat:.6f}, {lon:.6f}", (lat, lon)
    result = get("https://geocoding-api.open-meteo.com/v1/search",
                 name=name, countryCode="IN", count=10, language="en")
    matches = [r for r in result.get("results", [])
               if r.get("country_code") == "IN" and r["name"].casefold() == name.casefold()]
    if len(matches) != 1:
        raise ValueError(f"Could not uniquely match {name}. Use latitude, longitude instead.")
    row = matches[0]
    return row["name"], (row["latitude"], row["longitude"])


def profile(route, minute=0):
    return dict(durations=[s.minutes for s in route], km=[s.km for s in route], minutes=sum(s.minutes for s in route),
                rows=[[v for _, v in readings(route, delay+minute)] for delay in DEPARTURES])


def effective(option):
    """Visibility used for ranking: the airport-trained estimate where it exists, else the forecast.
    The estimate is already capped at the forecast, so this can only make a stretch look foggier."""
    estimate = option["layers"].get("estimate")
    if not estimate:
        return option["rows"]
    return [[f if e is None else e for f, e in zip(row, guess, strict=True)]
            for row, guess in zip(option["rows"], estimate, strict=True)]


def recommend(options):
    scores = []
    for index, option in enumerate(options):
        for slot, row in enumerate(option.get("effective", option["rows"])):
            if not row or None in row:
                continue
            low = sum(k for k,v in zip(option["km"],row,strict=True) if v < 200)
            scores.append((round(low,6), option["minutes"] + slot*15, slot, index))
    if not scores:
        return None
    low, arrival, slot, index = min(scores)
    return dict(index=index, slot=slot, low=low, arrival=round(arrival))


def plan(origin="Delhi", destination="Agra", departure="05:00", day=None):
    origin, a = resolve(origin)
    destination, b = resolve(destination)
    if a == b:
        raise ValueError("Choose two different places.")
    host = os.getenv("WHITEOUT_OSRM_URL","https://router.project-osrm.org").rstrip("/")
    amazon = os.getenv("WHITEOUT_ROUTER") == "amazon"
    sam_demo = os.getenv("AWS_SAM_LOCAL") == "true" and os.getenv("WHITEOUT_ENV") == "local"
    if not amazon and not sam_demo and (os.getenv("AWS_LAMBDA_FUNCTION_NAME") or os.getenv("WHITEOUT_ENV")=="production"):
        if not urlsplit(host).hostname or urlsplit(host).hostname.rstrip(".")=="router.project-osrm.org":
            raise ValueError("Configure WHITEOUT_OSRM_URL for production routing.")
    road = host + "/route/v1/driving" + f"/{a[1]},{a[0]};{b[1]},{b[0]}"
    now = datetime.now(IST)
    clock = datetime.strptime(departure, "%H:%M")
    start = now.replace(hour=clock.hour, minute=clock.minute, second=0, microsecond=0)
    if day:
        requested = datetime.strptime(day,"%Y-%m-%d").date()
        start = datetime.combine(requested,clock.time(),tzinfo=IST)
        if start <= now or requested > now.date()+timedelta(days=1):
            raise ValueError("Choose a future time today or tomorrow in IST.")
    elif start <= now:
        start += timedelta(days=1)
    dashboard = {"origin":origin,"destination":destination,"places":list(PLACES),"date": str(start.date()), "rows": []}
    if amazon:
        from amazon_routes import directions
        dashboard["router"] = "Amazon Location Service"
        route = analyse_routes(start, directions(a,b,start), fetch, dashboard)
    else:
        dashboard["router"] = "OSRM"
        route = journey(start, map_data=dashboard, road=road)
    paths = dashboard.pop("others", [])
    dashboard.update(profile(route,start.minute))
    dashboard["start"] = start.hour*60 + start.minute
    def alternative(path):
        extra = {}
        segments = analyse(start, path, fetch, extra)
        extra.update(profile(segments,start.minute))
        return extra
    # Alternatives are independent; fetch them concurrently to stay inside gateway time limits.
    with ThreadPoolExecutor(max_workers=max(1,len(paths))) as pool:
        options = [dashboard, *pool.map(alternative, paths)]
    for option in options:
        if "layers" in option:
            attach(option,start)
            annotate(option,start)
            option["effective"] = effective(option)
            prior.annotate(option)
            option["nearby"] = [nearby(*point) for point in option.get("points",[])]
    dashboard["best"] = recommend(options)
    dashboard["alternatives"] = options[1:]
    return dashboard


if __name__ == "__main__":
    from serve import serve
    serve()
