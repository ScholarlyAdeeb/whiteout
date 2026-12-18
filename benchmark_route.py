"""Run once per process for cold, weather-cache and result-cache timings."""
import argparse
import json
from time import perf_counter, sleep
from unittest.mock import patch
from urllib.parse import urlsplit, parse_qs
import live
import api


def measure(origin, destination, departure):
    calls = []
    original = live.urlopen

    def timed(request, **kwargs):
        start = perf_counter()
        url = urlsplit(request.full_url)
        count = len(parse_qs(url.query).get("latitude", [""])[0].split(","))
        status = "failed"
        try:
            response = original(request, **kwargs)
            status = response.status
            return response
        finally:
            calls.append(dict(host=url.hostname, locations=count, status=status,
                              headers_s=round(perf_counter()-start, 3)))

    with patch.object(live, "urlopen", timed):
        for name in ("cold", "area_cache", "plan_cache"):
            if name == "area_cache":
                sleep(1.1)
                api._cache.clear()
            calls.clear()
            start = perf_counter()
            try:
                data = api.cached_plan(origin, destination, departure, None)
                payload = json.dumps(data, allow_nan=False)
                print(json.dumps(dict(stage=name, seconds=round(perf_counter()-start, 3),
                                      calls=calls, samples=len(data["km"]), bytes=len(payload),
                                      complete=data["best"] is not None)), flush=True)
            except Exception as error:
                print(json.dumps(dict(stage=name, seconds=round(perf_counter()-start, 3),
                                      calls=calls, error=type(error).__name__)), flush=True)
                return False
    return True


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("origin")
    parser.add_argument("destination")
    parser.add_argument("--departure", default="05:00")
    args = parser.parse_args()
    raise SystemExit(0 if measure(**vars(args)) else 1)
