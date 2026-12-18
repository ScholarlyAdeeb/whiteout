"""Build and evaluate winter candidates in an isolated local working directory."""
import argparse
from datetime import date
from pathlib import Path
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parent


def run(year, offline):
    target = ROOT/"experiments"/f"review-{year}"
    report = target/"experiments"/"stitched"
    report.mkdir(parents=True, exist_ok=True)
    for source in ROOT.glob("*.py"):
        shutil.copy2(source, target)
    old = ROOT/"experiments"/"stitched"
    shutil.copy2(old/"morning.json", target/"baseline.json")
    shutil.copy2(old/"prior-scores.json", report)
    cache = target/".weather-cache"
    cache.mkdir(exist_ok=True)
    for source in (ROOT/".weather-cache").glob("prior-*.json"):
        shutil.copy2(source, cache)
    for source in (ROOT/".weather-cache").glob("wx-*.csv"):
        shutil.copy2(source, cache)

    def execute(*args):
        subprocess.run([sys.executable,*args], cwd=target, check=True)

    if offline:
        shutil.copy2(old/"enriched.csv", report)
    else:
        execute("prior_data.py", str(year))
        execute("train.py", "--lead", "stitched", "--year", str(year))
        execute("enrich.py")
    execute("calibrate.py", str(year))
    execute("fit_prior.py", str(year))
    execute("compare_winter.py", str(year), "baseline.json")
    print("Review candidates in", target/"experiments")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    today = date.today()
    parser.add_argument("--year", type=int, default=today.year-int(today.month<3))
    parser.add_argument("--offline", action="store_true")
    run(**vars(parser.parse_args()))
