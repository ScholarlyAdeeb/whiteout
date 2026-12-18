import unittest
from datetime import datetime
from live import analyse, profile, IST
from archive_check import compare_day

start = datetime(2026,1,2,4,25,tzinfo=IST)


class Atmosphere(unittest.TestCase):
    def test_time_alignment_and_partial_failure(self):
        path = dict(geometry=dict(coordinates=[[77,28],[77.01,28]]),
                    legs=[dict(annotation=dict(distance=[1000],duration=[1200]))])
        for fail in (True,False):
            def get(url, **params):
                if fail and "air-quality" in url:
                    raise OSError()
                return dict(hourly=dict(time=["2026-01-01T23:00","2026-01-02T00:00"],
                                        visibility=[120,350],pm2_5=[20,80],weather_code=[45,0]))
            data = {}
            segments = analyse(start,path,get,data)
            rows = profile(segments,start.minute)["rows"]
            self.assertEqual(rows[0],[120])
            self.assertEqual(rows[1],[120])
            self.assertEqual(rows[2],[350])
            self.assertEqual(data["layers"]["pm2_5"][0],[None if fail else 20])
            self.assertEqual(data["layers"]["weather_code"][0],[45])

    def test_utc_rollover(self):
        result = compare_day(start.date(),dict(time=["2026-01-02T04:00"],visibility=[200]),
                             [dict(valid="2026-01-01 22:30",vsby="0.1")])
        self.assertIn("39 m",result["summary"])

    def test_event(self):
        from archive_check import palam_check
        def stub(*args, **kwargs):
            return dict(hourly=dict(time=["2025-01-04T04:00","2025-01-04T08:00","2025-01-04T09:00"],
                                    visibility=[200,None,50]))
        self.assertIn("1 misses in 2",palam_check(stub)["summary"])
        self.assertIn("No score",palam_check(lambda *a,**kw:{})["summary"])

    def test_month_utc(self):
        from validate import pairs
        model=dict(time=["2024-12-31T23:00","2025-01-01T00:00"],visibility=[24140,120])
        reports=[dict(valid="2024-12-31 22:55",vsby="0.1"),
                 dict(valid="2024-12-31 23:00",vsby="0"),
                 dict(valid="2025-01-01 00:16",vsby="1")]
        rows=list(pairs(model,reports))
        self.assertEqual(len(rows),1)
        self.assertEqual(rows[0][0].strftime("%d %H:%M"),"01 04:30")
        self.assertEqual(rows[0][2:],(0,24140))
