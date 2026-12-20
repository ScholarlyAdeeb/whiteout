import unittest
from datetime import datetime
from live import IST, journey, ROAD, WEATHER
from whiteout import compare

START = datetime(2026, 12, 19, 5, tzinfo=IST)


class Pipeline(unittest.TestCase):
    def test_next_day_departure(self):
        from live import profile, recommend
        from whiteout import Segment
        # Start at 23:45 IST. The final departure must use tomorrow's data.
        route = profile([Segment(5, 10, (100,)*24 + (800,), 30)], 45)
        self.assertEqual(route["rows"][92], [100])
        self.assertEqual(route["rows"][93], [800])
        self.assertEqual(route["rows"][96], [800])
        self.assertEqual(recommend([route])["slot"], 93)
        route["rows"] = [[100] for _ in range(96)] + [[800]]
        self.assertEqual(recommend([route])["arrival"], 1450)

    def test_route_to_forecast(self):
        def get(url, **params):
            if url == ROAD:
                return {"routes": [{"geometry": {"coordinates": [[77,28],[77.1,28]]},
                                    "legs": [{"annotation": {"distance":[7500],"duration":[3600]}}]}]}
            self.assertEqual(url, WEATHER)
            self.assertEqual(params["latitude"], "28.0,28.0")
            return [{"hourly":{"time":["2026-12-19T00:00"],"visibility":[100]}},
                    {"hourly":{"time":["2026-12-19T00:00"],"visibility":[300]}}]
        route = journey(START, get)
        self.assertEqual([s.minutes for s in route], [40,20])
        self.assertEqual(compare(route)[0], (0,5,0))
        self.assertEqual(compare(route)[-1], (1440,0,7.5))

    def test_no_route(self):
        with self.assertRaises(ValueError):
            journey(START, lambda *a, **kw: {"routes":[]})

class Places(unittest.TestCase):
    def test_presets_and_coordinates(self):
        from live import resolve
        self.assertEqual(resolve(" jaipur ")[1], (26.9124,75.7873))
        self.assertEqual(resolve("28.6, 77.2")[1], (28.6,77.2))

    def test_ambiguous(self):
        from live import resolve
        row = dict(name="Rampur", country_code="IN")
        with self.assertRaises(ValueError):
            resolve("Rampur", lambda *a,**kw: {"results":[row,row]})

    def test_custom_route(self):
        from live import plan, Segment
        from unittest.mock import patch
        import contextlib, io
        with patch("live.journey", return_value=[Segment(5,5,(100,)*8)]) as trip, contextlib.redirect_stdout(io.StringIO()):
            page = plan("Jaipur","Chandigarh")
        self.assertTrue(trip.call_args.kwargs["road"].endswith("/75.7873,26.9124;76.7794,30.7333"))
        self.assertEqual(page["origin"], "Jaipur")

class Ranking(unittest.TestCase):
    def test_wait_and_alternative(self):
        from live import recommend
        a = dict(km=[5], minutes=60, rows=[[100],[400]])
        b = dict(km=[5], minutes=70, rows=[[300],[None]])
        self.assertEqual(recommend([a])["slot"],1)
        self.assertEqual(recommend([a,b])["index"],1)
        self.assertIsNone(recommend([dict(km=[5], minutes=1, rows=[[None]])]))

    def test_midnight(self):
        from live import profile, Segment
        self.assertEqual(profile([Segment(2,30,(300,100))])["rows"][4],[100])
