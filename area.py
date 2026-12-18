"""Share weather cells between route samples and alternatives for 15 minutes."""
from collections import OrderedDict
from threading import Lock
from time import monotonic

_cache=OrderedDict()
_lock=Lock()
_providers={}


def cell_for(point):
    return tuple(round(float(v)*20)/20 for v in point)


def cached(fetch, extra=()):
    def read(url,latitude,longitude,**params):
        cells=[cell_for(pair)
               for pair in zip(latitude.split(","),longitude.split(","),strict=True)]
        prefix=(url,tuple(sorted(params.items())))
        with _lock:
            provider=_providers.setdefault(url,Lock())
        with provider:
            now=monotonic()
            hits={}
            with _lock:
                for cell in cells:
                    entry=_cache.get((prefix,cell))
                    if entry and now-entry[0]<900:
                        hits[cell]=entry[1]
            missing=list(dict.fromkeys(c for c in cells if c not in hits))
            if missing:
                # Fill spare batch capacity with the alternatives' cells.
                for point in extra:
                    if len(missing)>=50:
                        break
                    cell=cell_for(point)
                    if cell in missing or cell in hits:
                        continue
                    with _lock:
                        entry=_cache.get((prefix,cell))
                    if not entry or now-entry[0]>=900:
                        missing.append(cell)
                lat,lon=zip(*missing)
                data=fetch(url,latitude=",".join(map(str,lat)),longitude=",".join(map(str,lon)),**params)
                batch=dict(zip(missing,[data] if isinstance(data,dict) else data,strict=True))
                if any("hourly" not in item for item in batch.values()):
                    raise ValueError("Missing hourly weather")
                hits.update(batch)
                with _lock:
                    for cell,item in batch.items():
                        _cache[prefix,cell]=(now,item)
                    while len(_cache)>1024:
                        _cache.popitem(last=False)
            return [hits[c] for c in cells]
    return read
