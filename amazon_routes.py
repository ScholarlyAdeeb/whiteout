"""Amazon Location Routes v2 adapter for Whiteout's edge sampler."""
from functools import lru_cache
from math import asin, cos, radians, sin, sqrt


@lru_cache(maxsize=1)
def client():
    import boto3
    from botocore.config import Config
    return boto3.client("geo-routes", config=Config(connect_timeout=2, read_timeout=6,
                        retries={"total_max_attempts": 2}))


def metres(a, b):
    x, y = map(radians, a)
    u, v = map(radians, b)
    h = sin((v-y)/2)**2 + cos(y)*cos(v)*sin((u-x)/2)**2
    return 12742000 * asin(sqrt(min(1, h)))


def convert(route):
    legs = route["Legs"]
    if len(legs) != 1 or "VehicleLegDetails" not in legs[0]:
        raise ValueError("Choose a continuous driving route without ferry legs.")
    leg = legs[0]
    points = [p[:2] for p in leg["Geometry"]["LineString"]]
    spans = leg["VehicleLegDetails"]["Spans"]
    offsets = [s.get("GeometryOffset", 0) for s in spans] + [len(points)-1]
    if not spans or offsets[0] != 0 or len(points) < 2:
        raise ValueError("Incomplete Amazon Location geometry.")
    distances, durations = [], []
    for span, i, j in zip(spans, offsets[:-1], offsets[1:], strict=True):
        if not 0 <= i < j < len(points):
            raise ValueError("Invalid Amazon Location span.")
        lengths = [metres(points[k], points[k+1]) for k in range(i, j)]
        total = sum(lengths)
        if not total or span["Distance"] < 0 or span["Duration"] < 0:
            raise ValueError("Invalid Amazon Location distance or duration.")
        for length in lengths:
            distances.append(span["Distance"] * length / total)
            durations.append(span["Duration"] * length / total)
    return {"geometry":{"coordinates":points},
            "legs":[{"annotation":{"distance":distances,"duration":durations}}]}


def directions(a, b, start):
    from botocore.exceptions import BotoCoreError, ClientError
    origin, destination = list(reversed(a)), list(reversed(b))
    try:
        result = client().calculate_routes(
            Origin=origin, Destination=destination, DepartureTime=start.isoformat(timespec="milliseconds"),
            TravelMode="Car", MaxAlternatives=2, LegGeometryFormat="Simple",
            SpanAdditionalFeatures=["FunctionalClassification","Distance","Duration"])
    except (BotoCoreError, ClientError) as exc:
        raise OSError("Amazon Location unavailable") from exc
    paths = []
    for route in result["Routes"]:
        try:
            path = convert(route)
        except ValueError:
            continue
        coords = path["geometry"]["coordinates"]
        gaps = [metres(origin, coords[0]), metres(destination, coords[-1])]
        if max(gaps) <= 1000:
            paths.append((path, gaps))
    if not paths:
        raise ValueError("No supported driving route within 1 km of both pins.")
    return {"routes":[p for p,_ in paths], "waypoints":[{"distance":d} for d in paths[0][1]]}
