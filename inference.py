"""Experimental airport-trained below-1-km flag. Never changes the route ranking (conditions.py does)."""
from functools import lru_cache
from pathlib import Path
from datetime import timedelta
from math import isfinite
import hashlib
import logging

MODEL = Path(__file__).parent/"experiments"/"stitched"/"forest-1000.joblib"
FEATURES = ("temperature_2m","relative_humidity_2m","dew_point_2m",
            "wind_speed_10m","pressure_msl","cloud_cover")
# joblib files are pickles and run code on load. Only load files matching these hashes.
# After retraining (train.py / regression.py / conditions_train.py), update with: sha256sum experiments/stitched/<file>
TRUSTED = {
    "morning.joblib": "0bd4a6da6c125e7a5cd88eb4f27402f318bfedb5cabd15382f8cb25c3c717beb",
    "prior.joblib": "498d93a4b1c295f583d9a5dba2ac8f1b7dedb8ad4efe82a368d69bfbdfeb2ec6",
    "forest-1000.joblib": "defd5423eb173a66fa35e15b6440182fe6a7e32e352deaced3994b6059d69821",
    "visibility-quantiles.joblib": "1c5300467f9cd0b03606fcda2c52c444c13f1b34b730da41df3997bd7262a327",
    "conditions.joblib": "dc18b0e98d483763b871714d3d1ef18a2e8cd79b44bd64b7eafc32de59b1d55b",
}


def load(path):
    if not path.is_file():
        return None
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    if digest != TRUSTED.get(path.name):
        logging.error("Refusing to load %s: sha256 %s is not trusted", path.name, digest)
        return None
    import joblib
    return joblib.load(path)


@lru_cache(maxsize=1)
def classifier():
    return load(MODEL)


@lru_cache(maxsize=1)
def regressors():
    return load(MODEL.with_name("visibility-quantiles.joblib"))


def estimate(route, pending):
    if not pending:
        return
    try:
        models = regressors()
        if not models:
            return
        values = [model.predict(list(pending)) for model in models]
        for positions, predictions in zip(pending.values(),zip(*values,strict=True),strict=True):
            if not all(isfinite(v) for v in predictions):
                continue
            for name, prediction in zip(("lower","estimate","upper"),sorted(predictions),strict=True):
                for i,j in positions:
                    route["layers"][name][i][j] = max(0,round(float(prediction)))
    except Exception:
        logging.exception("Visibility estimate unavailable")


def attach(route, start):
    rows = route["rows"]
    flags = [[None for _ in row] for row in rows]
    route["layers"]["ml"] = flags
    for name in ("lower","estimate","upper"):
        route["layers"][name] = [[None for _ in row] for row in rows]
    pending = {}
    for i,row in enumerate(rows):
        elapsed = 0
        for j,duration in enumerate(route["durations"]):
            at = start + timedelta(minutes=i*15+elapsed+duration/2)
            elapsed += duration
            if at.month not in (12,1,2) or not 4 <= at.hour < 10:
                continue
            values = [row[j]] + [route["layers"][key][i][j] for key in FEATURES]
            if any(v is None or not isfinite(v) for v in values):
                continue
            vector = (*values,at.hour,values[1]-values[3])
            pending.setdefault(vector,[]).append((i,j))
    if pending:
        try:
            model = classifier()
            if model is None:
                return
            predictions = model.predict(list(pending))
        except Exception:
            logging.exception("Experimental inference unavailable")
            return
        for locations, flag in zip(pending.values(),predictions,strict=True):
            for i,j in locations:
                flags[i][j] = int(flag)
