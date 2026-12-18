"""What is cutting visibility along the route (fog, mist or smog) and how far you can see.

Trained on airport METAR reports (FG fog, BR mist, HZ/FU haze and smoke) joined to Open-Meteo weather and
CAMS particulates. Fitted and scored by calibrate.py; held-out scores in experiments/stitched/morning.json.
"""
from datetime import timedelta
from functools import lru_cache
from bisect import bisect_right
from math import expm1, isfinite, log1p, nan

from inference import MODEL, load

CAUSES = ("fog", "mist", "smog", "clear")
FEATURES = ("visibility", "temperature_2m", "relative_humidity_2m", "dew_point_2m", "wind_speed_10m",
            "pressure_msl", "cloud_cover", "pm2_5", "pm10", "hour", "spread")
WEATHER = FEATURES[:-2]
BAND_EDGES = (200, 500, 1000, 2000)  # metres; the range is calibrated separately inside each band


def band_range(estimate, bands):
    """Calibrated (low, high) metres around a median estimate, from calibrate.py's per-band log residuals."""
    k = bisect_right(bands["edges"], estimate)  # same banding as numpy.digitize
    base = log1p(estimate)
    return max(0.0, expm1(base + bands["low"][k])), expm1(base + bands["high"][k])


def number(value):
    return float(value) if isinstance(value, (int, float)) and isfinite(value) else nan


def vector(values, hour):
    """values maps WEATHER names to numbers or None. Missing PM stays NaN; the models handle it."""
    row = [number(values.get(k)) for k in WEATHER]
    return [*row, float(hour), row[1] - row[3]]


def rule_cause(values):
    """Physical fallback when the model can't be used. Saturated air means droplets; dry air with heavy
    particulates means smog. Thresholds follow WMO practice (fog/mist need near-saturation) and India's
    'very poor' PM2.5 band."""
    rh, t, td = (number(values.get(k)) for k in ("relative_humidity_2m", "temperature_2m", "dew_point_2m"))
    wind, pm = number(values.get("wind_speed_10m")), number(values.get("pm2_5"))
    spread = t - td
    if (rh >= 97 or spread <= .5) and not wind > 15:
        return "fog"
    if rh >= 90 or spread <= 1.5:
        return "mist"
    if pm >= 90:
        return "smog"
    return "clear"


@lru_cache(maxsize=1)
def model():
    return load(MODEL.with_name("morning.joblib"))


def in_training_window(at):
    return at.month in (12, 1, 2) and 4 <= at.hour < 10


def annotate(route, start):
    """Fill route["layers"]: cause, and visibility low/estimate/high in metres, per departure slot and stretch.

    The estimate never reports clearer air than the forecast: forecasts miss fog far more often than they
    invent it. Outside the Dec-Feb 04:00-09:59 IST training window only the physical rule is used."""
    layers, rows = route["layers"], route["rows"]
    blank = lambda: [[None for _ in row] for row in rows]
    layers["cause"], layers["lower"], layers["estimate"], layers["upper"] = blank(), blank(), blank(), blank()
    layers["precision"] = blank()
    trained = model()
    cells, vectors = [], []
    for i, row in enumerate(rows):
        elapsed = 0
        for j, duration in enumerate(route["durations"]):
            at = start + timedelta(minutes=i*15 + elapsed + duration/2)
            elapsed += duration
            values = {k: layers[k][i][j] for k in WEATHER if k in layers}
            values["visibility"] = row[j]
            if row[j] is None:
                continue
            if trained and in_training_window(at):
                cells.append((i, j))
                vectors.append(vector(values, at.hour))
            else:
                layers["cause"][i][j] = rule_cause(values)
    route["condition_method"] = "airport-trained model with physical fallback" if trained else "physical rule"
    if not cells:
        return
    causes = trained["cause"].predict(vectors)
    medians = trained["visibility"][0].predict(vectors) if "bands" in trained else None
    quantiles = None if "bands" in trained else list(zip(*(m.predict(vectors) for m in trained["visibility"])))
    for n, ((i, j), cause) in enumerate(zip(cells, causes, strict=True)):
        layers["cause"][i][j] = str(cause)
        layers["precision"][i][j] = trained.get("precision", {}).get(str(cause))
        forecast = rows[i][j]
        if quantiles is None:
            estimate = min(max(0.0, expm1(medians[n])), forecast)
            lo, hi = band_range(estimate, trained["bands"])
        else:  # older three-quantile artifacts
            lo, mid, hi = sorted(max(0, round(expm1(v))) for v in quantiles[n])
            delta = trained.get("delta", 0)
            estimate, lo, hi = min(mid, forecast), max(0, min(lo, forecast)-delta), hi+delta
        layers["estimate"][i][j] = round(estimate)
        layers["lower"][i][j] = round(min(lo, estimate))
        layers["upper"][i][j] = round(max(hi, estimate))
