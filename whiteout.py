"""Whiteout prototype. Segment forecasts are hourly, starting at 05:00 IST."""
from dataclasses import dataclass

DEPARTURES = range(0, 24 * 60 + 1, 15)


@dataclass(frozen=True)
class Segment:
    km: float
    minutes: float
    visibility: tuple[float | None, ...]
    first_sample_minute: int = 0


def readings(route, delay):
    """Sample the nearest hourly forecast at each segment's midpoint."""
    elapsed = delay
    for segment in route:
        hour = int((elapsed + segment.minutes / 2 + 30 - segment.first_sample_minute) // 60)
        values = segment.visibility
        metres = values[hour] if 0 <= hour < len(values) else None
        yield segment, metres
        elapsed += segment.minutes


def exposure(route, delay, threshold=200):
    low = unknown = 0
    for segment, metres in readings(route, delay):
        if metres is None:
            unknown += segment.km
        elif metres < threshold:
            low += segment.km
    return low, unknown


def compare(route):
    return [(delay, *exposure(route, delay)) for delay in DEPARTURES]


if __name__ == "__main__":
    print("Delhi to Agra | SYNTHETIC scenario | IST | visibility below 200 m")
    route = [
        Segment(40, 45, (300, 250, 400, 500, 650, 800, 900, 950)),
        Segment(60, 50, (100, 80, 150, 260, 400, 500, 800, 950)),
        Segment(65, 55, (80, 90, 120, 250, 400, 550, 800, 950)),
        Segment(55, 50, (150, 100, 100, 180, 190, 350, 800, 950)),
    ]
    rows = compare(route)
    for delay, low, unknown in rows:
        print(f"{5+delay//60:02}:{delay%60:02}   {low:3} km low visibility   {unknown} km unknown")
