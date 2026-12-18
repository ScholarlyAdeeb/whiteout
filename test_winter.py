import unittest
from datetime import datetime,timedelta,timezone
from unittest.mock import Mock,patch
from area import cached
from road_eval import records,score,ranked
from live import nearby,plan
from prior import features,annotate
from fit_prior import correction
import numpy as np


class Winter(unittest.TestCase):
    def test_cells(self):
        get=Mock(return_value={"hourly":{"time":[]}})
        read=cached(get)
        a=read("fixture",latitude="28,28.01",longitude="77,77.01")
        self.assertEqual(a,[get.return_value]*2)
        read("fixture",latitude="28",longitude="77")
        self.assertEqual(get.call_count,1)
        read("fixture",latitude="28",longitude="77",hourly="other")
        self.assertEqual(get.call_count,2)

    def test_alternative_prefetch(self):
        get=Mock(return_value=[{"hourly":{"time":[n]}} for n in range(43)])
        read=cached(get, [(28,77.1),(28,81.1),(28,81.2)])
        main=read("alternatives",latitude=",".join(["28"]*41),
                  longitude=",".join(str(77+i/10) for i in range(41)))
        other=cached(get)("alternatives",latitude="28,28,28",longitude="81.2,77.1,81.1")
        self.assertEqual(len(main),41)
        self.assertEqual([x["hourly"]["time"][0] for x in other],[42,1,41])
        self.assertEqual(get.call_count,1)

    def test_history(self):
        t=datetime(2026,1,1,2,tzinfo=timezone.utc)
        table={(t-timedelta(hours=i)).strftime("%Y-%m-%dT%H:%M"):[i]*6 for i in [0,3,6]}
        x=features(table,t,t)
        self.assertEqual(x[-6:],[-3]*3+[-6]*3)
        route={"layers":{},"effective":[[100]],"_trend":[[x]]}
        annotate(route)
        self.assertEqual(route["effective"],[[100]])
        self.assertLessEqual(route["layers"]["trendLow"][0][0],route["layers"]["trend"][0][0])
        table.popitem()
        self.assertIsNone(features(table,t,t))

    def test_road(self):
        r=dict(road_id="fixture",source="test",lat=29,lon=77,valid_time="2025-12-31T05:30+05:30",observed_m=0)
        self.assertEqual(len(list(records([r]))),1)
        with self.assertRaises(ValueError):list(records([r,r]))
        with self.assertRaises(ValueError):list(records([{**r,"source":""}]))
        self.assertEqual(score([(0,200),(200,100)])["200"]["misses"],1)
        self.assertEqual(nearby(29.39,76.97),"Panipat")
        self.assertIsNone(nearby(11,76))

    def test_paired_forecast(self):
        row=dict(road_id="fixture",source="test",lat=29,lon=77,valid_time="2025-12-31T05:30+05:30",
                 observed_m=100,issued_at="2025-12-30T00:00Z",forecast_source="fixture",
                 forecast_time="2025-12-31T00:00Z",visibility=2000,temperature_2m=7,
                 relative_humidity_2m=99,dew_point_2m=6.9,wind_speed_10m=2,pressure_msl=1000,cloud_cover=50)
        self.assertEqual(ranked([row])["raw"]["200"]["misses"],1)
        with self.assertRaises(ValueError):ranked([{**row,"issued_at":row["forecast_time"]}])

    def test_conformal(self):
        self.assertEqual(correction(np.arange(10),np.zeros(10),np.zeros(10)),9)

    @patch.dict("os.environ",WHITEOUT_ENV="production",WHITEOUT_OSRM_URL="https://router.project-osrm.org")
    def test_demo_rejected(self):
        with self.assertRaisesRegex(ValueError,"WHITEOUT_OSRM_URL"):plan()
