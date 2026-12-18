"""Fail review on degradation. The workflow never updates deployed weights."""
import json,sys
from pathlib import Path

def recall(scores):
    hits,_,misses=scores["200"]
    if not hits+misses:
        raise ValueError("No dense events")
    return hits/(hits+misses)

def check(old,new,coverage):
    return (new["mae"]<=old["mae"] and recall(new)>=recall(old)
            and new[coverage]>=min(.90,old[coverage]))

if __name__=="__main__":
    def read(path):
        return json.loads(Path(path).read_text())
    base=read(sys.argv[2])
    current=read("experiments/stitched/morning.json")
    old=read("experiments/stitched/prior-scores.json")["groups"]
    new=read(f"experiments/candidate-{int(sys.argv[1])}/scores.json")["groups"]
    if (old.keys()-new.keys() or current["test"]<.8*base["test"]
        or new["all"]["n"]<.8*old["all"]["n"]
        or not check(base,current,"after") or not check(old["all"],new["all"],"coverage")):
        raise SystemExit("Winter regression or missing coverage. Review both candidate reports.")
