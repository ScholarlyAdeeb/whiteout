"""Shared local and API Gateway HTTP API v2 GET handler."""
import json
import time
from threading import Lock
from urllib.parse import parse_qs
from http.client import HTTPException
from urllib.error import HTTPError
from inference import classifier
from live import plan, PLACES


def response(status, data):
    return dict(statusCode=status, headers={"Content-Type":"application/json; charset=utf-8",
                "Cache-Control":"no-store"},body=json.dumps(data,allow_nan=False,separators=(",",":")))


CACHE_SECONDS = 15*60
CACHE_LIMIT = 256
_cache = {}
_cache_lock = Lock()


def cached_plan(origin, destination, departure, day):
    """Reuse identical route answers within one minute so repeat requests don't hit OSRM/Open-Meteo."""
    now = time.monotonic()
    key = (origin.strip().casefold(), destination.strip().casefold(), departure, day, int(time.time()//60))
    with _cache_lock:
        hit = _cache.get(key)
        if hit and now - hit[0] < CACHE_SECONDS:
            return json.loads(hit[1])
    data = plan(origin, destination, departure, day)
    with _cache_lock:
        if len(_cache) >= CACHE_LIMIT:
            for stale in sorted(_cache, key=lambda k: _cache[k][0])[:CACHE_LIMIT//4]:
                del _cache[stale]
        _cache[key] = (now, json.dumps(data, allow_nan=False))
    return data


def handle(path, query=""):
    try:
        if path=="/api/health":
            return response(200,{"status":"ok","ml_enabled":classifier() is not None})
        if path=="/api/places":
            return response(200,{"places":list(PLACES)})
        args = {k:v[0] for k,v in parse_qs(query,max_num_fields=10).items()}
        if path=="/api/history":
            from archive_check import replay, palam_check
            day=args.get("date")
            if not day:
                return response(400,{"error":"Provide date as YYYY-MM-DD or palam."})
            return response(200,palam_check() if day=="palam" else replay(day))
        if path!="/api/route":
            return response(404,{"error":"Unknown endpoint"})
        if not all(args.get(k,"").strip() for k in ("origin","destination")):
            return response(400,{"error":"Origin and destination required."})
        data=cached_plan(args["origin"],args["destination"],args.get("departure","05:00"),args.get("date"))
        data["timezone"]="Asia/Kolkata"
        data["slot_minutes"]=15
        data["visibility_source"]="Open-Meteo forecast"
        return response(200,data)
    except HTTPError as exc:
        return response(503 if exc.code==429 else 502,{"error":"Upstream service unavailable. Retry later."})
    except (OSError,HTTPException,KeyError,TypeError,IndexError,json.JSONDecodeError):
        return response(502,{"error":"Weather, station or routing service unavailable."})
    except ValueError as exc:
        return response(400,{"error":str(exc)})


def lambda_handler(event,context):
    http=event["requestContext"]["http"]
    if http["method"]!="GET":
        return response(405,{"error":"GET required"})
    return handle(event["rawPath"],event.get("rawQueryString",""))
