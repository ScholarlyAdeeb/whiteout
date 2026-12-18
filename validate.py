"""Independent January 2025 morning check. Uses UTC joins to avoid half-hour ambiguity."""
import csv
from pathlib import Path
from datetime import datetime, timezone, timedelta
from station_data import reports
from live import IST, fetch


def pairs(hourly, reports):
    observations = {}
    for row in reports:
        if row.get("station","VIDP") != "VIDP":
            continue
        try:
            t = datetime.strptime(row["valid"][:16], "%Y-%m-%d %H:%M").replace(tzinfo=timezone.utc)
            m = row["metres"] if "metres" in row else float(row["vsby"]) * 1609.344
        except (ValueError, KeyError, TypeError):
            continue
        hour = (t+timedelta(minutes=30)).replace(minute=0)
        delta = abs((t-hour).total_seconds())
        if delta <= 900 and 0 <= m < float("inf"):
            candidate = (delta,t,m)
            observations[hour] = min(candidate, observations.get(hour,candidate))
    for key,v in zip(hourly["time"],hourly["visibility"],strict=True):
        hour = datetime.fromisoformat(key).replace(tzinfo=timezone.utc)
        local = hour.astimezone(IST)
        if local.strftime("%Y-%m") != "2025-01" or not 4 <= local.hour < 10:
            continue
        if hour in observations and isinstance(v,(int,float)) and 0 <= v < float("inf"):
            _,stamp,m = observations[hour]
            yield local,stamp.astimezone(IST),m,v


def run():
    model = fetch("https://historical-forecast-api.open-meteo.com/v1/forecast",
                  latitude=28.5667, longitude=77.1167, timezone="GMT",
                  start_date="2024-12-31",end_date="2025-01-31",hourly="visibility")
    print("Model grid:",model["latitude"],model["longitude"],model["hourly_units"]["visibility"])
    rows = list(pairs(model["hourly"],reports()))
    if not rows:
        raise ValueError("No matched VIDP reports. No conclusions available.")
    print(f"Jan 2025 VIDP 04:30-09:30 IST: {len(rows)}/186 paired hours")
    print("24,140 m repeated in",sum(v==24140 for _,_,_,v in rows),"pairs")
    with (Path(__file__).parent/"vidp_jan2025.csv").open("w",newline="") as out:
        writer=csv.writer(out)
        writer.writerow(["model_ist","report_ist","station_m_approx","model_m"])
        writer.writerows(rows)
    for name,group in [("All",rows),("Excluding Jan 4",[r for r in rows if r[0].day!=4])]:
        for threshold in (200,1000):
            observed=[r for r in group if r[2]<threshold]
            missed=sum(r[3]>=threshold for r in observed)
            false=sum(r[3]<threshold<=r[2] for r in group)
            print(f"{name} <{threshold} m: {len(observed)} observed hours on {len(set(r[0].date() for r in observed))} days, {missed} misses, {false} false alarms among {len(group)-len(observed)} other hours")
    print("Station reporting precision and rounding can affect borderline reports. See vidp_jan2025.csv.")


if __name__ == "__main__":
    try:
        run()
    except (OSError,ValueError,KeyError) as exc:
        raise SystemExit(f"Archive check unavailable: {exc}")
