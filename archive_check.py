"""Delhi VIDP daily replay. Match each model hour to one nearby station report."""
import csv
from datetime import date, datetime, timedelta, timezone
from io import StringIO
from urllib.parse import urlencode
from functools import lru_cache
from threading import Lock
from time import monotonic, sleep
from urllib.request import Request, urlopen
from live import IST, fetch


def compare_day(day, hourly, reports):
    observations = {}
    for row in reports:
        try:
            stamp = datetime.strptime(row["valid"][:16], "%Y-%m-%d %H:%M")
            local = stamp.replace(tzinfo=timezone.utc).astimezone(IST)
            metres = round(float(row["vsby"]) * 1609.344)
        except (KeyError, TypeError, ValueError, OverflowError):
            continue
        if local.date() != day or metres < 0:
            continue
        hour = (local + timedelta(minutes=30)).replace(minute=0)
        delta = abs((hour-local).total_seconds())
        if delta <= 900 and hour.date()==day:
            key = hour.strftime("%Y-%m-%dT%H:%M")
            item = (delta,local,metres)
            observations[key] = min(item, observations.get(key,item))
    lines = ["IST    Report IST   VIDP (m)   Model (m)   Model minus report (m)"]
    errors = []
    for key, value in zip(hourly["time"],hourly["visibility"],strict=True):
        if key not in observations or value is None:
            continue
        _, stamp, metres = observations[key]
        errors.append(value-metres)
        lines.append(f"{key[-5:]}     {stamp:%H:%M}     {metres:7}      {value:6.0f}        {value-metres:+7.0f}")
    summary = (f"{len(errors)} pairs · Mean absolute difference {sum(map(abs,errors))/len(errors):.0f} m"
               if errors else "No matched observations available")
    return dict(summary=f"{day} · {summary} · IEM VIDP within 15 min of Open-Meteo model hours. Airport only. Low visibility alone cannot identify fog.",
                report="\n".join(lines))


IEM_GAP = 5  # seconds between IEM requests, matching station_data
_iem_lock = Lock()
_iem_next = 0.0


def iem_reports(url):
    """Serialise and space out IEM calls so the public endpoint can't flood the archive."""
    global _iem_next
    with _iem_lock:
        wait = _iem_next - monotonic()
        if wait > 0:
            sleep(wait)
        _iem_next = monotonic() + IEM_GAP
        request = Request(url, headers={"User-Agent": "Whiteout/0.1 (VIDP replay)"})
        with urlopen(request, timeout=25) as response:
            return response.read().decode("utf8")


def replay(value):
    day = date.fromisoformat(value)
    if not date(2022,1,1) <= day < datetime.now(IST).date():
        raise ValueError("Choose a past date since 2022")
    return _replay(day)


@lru_cache(maxsize=128)
def _replay(day):
    """Past days never change, so each is fetched at most once per process. Failures aren't cached."""
    model = fetch("https://historical-forecast-api.open-meteo.com/v1/forecast",
                  latitude=28.5667, longitude=77.1167, timezone="Asia/Kolkata",
                  start_date=day, end_date=day, hourly="visibility")
    first, last = day-timedelta(days=1), day+timedelta(days=1)
    params = dict(station="VIDP", network="IN__ASOS", data="vsby", tz="Etc/UTC",
                  year1=first.year, month1=first.month, day1=first.day,
                  year2=last.year, month2=last.month, day2=last.day,
                  format="onlycomma", latlon="no", elev="no", missing="M")
    raw = iem_reports("https://mesonet.agron.iastate.edu/cgi-bin/request/asos.py?"+urlencode(params))
    return compare_day(day,model["hourly"],csv.DictReader(StringIO(raw)))


_palam = None


def palam_check(get=fetch):
    """Cached after the first successful model fetch; failures retry next time."""
    global _palam
    if get is fetch and _palam:
        return _palam
    result = _palam_check(get)
    if get is fetch and "No score" not in result["summary"]:
        _palam = result
    return result


def _palam_check(get):
    """IMD release 04.01.2025, Palam. One event, not a calibration set."""
    day = "2025-01-04"
    try:
        hourly = get("https://historical-forecast-api.open-meteo.com/v1/forecast",
                     latitude=28.5667, longitude=77.1167, timezone="Asia/Kolkata",
                     start_date=day, end_date=day, hourly="visibility")["hourly"]
        model = dict(zip(hourly["time"], hourly["visibility"], strict=True))
    except (OSError, ValueError, TypeError, KeyError):
        model = {}
    lines = ["IST     IMD (m)   Model (m)   Below 200 m detected?"]
    errors = []
    missed = 0
    for hour in range(4, 10):
        clock = f"{hour:02}:00"
        actual = 0 if hour < 9 else 50
        value = model.get(day+"T"+clock)
        if isinstance(value, (int,float)) and 0 <= value < float("inf"):
            errors.append(value-actual)
            missed += value >= 200
            verdict = "Miss" if value >= 200 else "Yes"
            display = f"{value:.0f}"
        else:
            display, verdict = "-", "Unavailable"
        lines.append(f"{clock}   {actual:7}   {display:>9}   {verdict}")
    score = (f"{missed} misses in {len(errors)} matched hours. Mean model minus IMD: {sum(errors)/len(errors):+.0f} m."
             if errors else "Model unavailable. No score.")
    return dict(summary=f"Palam, 4 Jan 2025 IST. {score} One fog event only. Archive lead time may differ from a next-day forecast.",
                report="\n".join(lines))


if __name__ == "__main__":
    result = palam_check()
    print(result["summary"], result["report"], sep="\n")
