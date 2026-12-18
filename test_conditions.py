from datetime import datetime
from math import log1p, isnan
from unittest import TestCase
from unittest.mock import Mock, patch

from conditions import FEATURES, annotate, rule_cause, vector
from live import IST, effective, recommend

WINTER_MORNING = datetime(2026, 12, 20, 6, tzinfo=IST)
SUMMER = datetime(2026, 7, 20, 6, tzinfo=IST)


def route(forecast=(5000, 300)):
    layers = {k: [[v, v]] for k, v in dict(temperature_2m=10, relative_humidity_2m=99, dew_point_2m=9.8,
                                           wind_speed_10m=3, pressure_msl=1018, cloud_cover=20,
                                           pm2_5=150, pm10=200).items()}
    return dict(rows=[list(forecast)], durations=[10, 10], km=[5, 5], minutes=20, layers=layers)


def trained(cause="fog", metres=(80, 150, 400)):
    visibility = [Mock(**{"predict.side_effect": lambda x, m=m: [log1p(m)]*len(x)}) for m in metres]
    return dict(cause=Mock(**{"predict.side_effect": lambda x: [cause]*len(x)}), visibility=visibility)


class Rule(TestCase):
    def test_saturated_calm_air_is_fog(self):
        self.assertEqual(rule_cause(dict(relative_humidity_2m=99, temperature_2m=8, dew_point_2m=7.8, wind_speed_10m=4)), "fog")

    def test_windy_saturated_air_is_mist(self):
        self.assertEqual(rule_cause(dict(relative_humidity_2m=98, temperature_2m=8, dew_point_2m=7.8, wind_speed_10m=25)), "mist")

    def test_dry_polluted_air_is_smog(self):
        self.assertEqual(rule_cause(dict(relative_humidity_2m=60, temperature_2m=15, dew_point_2m=7, pm2_5=180)), "smog")
        self.assertEqual(rule_cause(dict(relative_humidity_2m=60, temperature_2m=15, dew_point_2m=7, pm2_5=40)), "clear")

    def test_vector_keeps_missing_pm_as_nan(self):
        v = vector(dict(visibility=500, temperature_2m=10, dew_point_2m=8), 6)
        self.assertEqual(len(v), len(FEATURES))
        self.assertTrue(isnan(v[FEATURES.index("pm2_5")]))
        self.assertEqual(v[-1], 2)


class Annotate(TestCase):
    def test_estimate_never_clearer_than_forecast(self):
        r = route()
        with patch("conditions.model", return_value=trained()):
            annotate(r, WINTER_MORNING)
        self.assertEqual(r["layers"]["cause"], [["fog", "fog"]])
        self.assertEqual(r["layers"]["estimate"], [[150, 150]])
        self.assertEqual(r["layers"]["upper"], [[400, 400]])  # preserve the upper tail

    def test_rule_outside_training_window(self):
        r = route()
        with patch("conditions.model", return_value=trained("smog")):
            annotate(r, SUMMER)
        self.assertEqual(r["layers"]["cause"], [["fog", "fog"]])
        self.assertEqual(r["layers"]["estimate"], [[None, None]])

    def test_without_model(self):
        r = route()
        with patch("conditions.model", return_value=None):
            annotate(r, WINTER_MORNING)
        self.assertEqual(r["condition_method"], "physical rule")
        self.assertEqual(r["layers"]["cause"], [["fog", "fog"]])


class Ranking(TestCase):
    def test_estimate_drives_ranking(self):
        # Forecast says A is clear; the estimate says A has 5 km of dense fog, so B wins.
        a = dict(km=[5], minutes=60, rows=[[5000]], layers=dict(estimate=[[120]]))
        b = dict(km=[5], minutes=70, rows=[[800]], layers=dict(estimate=[[None]]))
        for option in (a, b):
            option["effective"] = effective(option)
        self.assertEqual(a["effective"], [[120]])
        self.assertEqual(b["effective"], [[800]])
        self.assertEqual(recommend([a, b])["index"], 1)


class BandedRange(TestCase):
    BANDS = dict(edges=[200, 500, 1000, 2000], low=[-9, -3, -2, -1, -.5], high=[2.8, 1.5, 1, .7, .5], level=.9)

    def banded(self, median):
        return dict(cause=Mock(**{"predict.side_effect": lambda x: ["mist"]*len(x)}),
                    visibility=[Mock(**{"predict.side_effect": lambda x: [log1p(median)]*len(x)})],
                    bands=self.BANDS)

    def test_band_edges_match_numpy_digitize(self):
        import numpy as np
        from conditions import band_range
        for v in (0, 199, 200, 999, 1000, 1999, 2000, 5000):
            k = int(np.digitize(v, self.BANDS["edges"]))
            lo, _ = band_range(v, self.BANDS)
            self.assertAlmostEqual(lo, max(0.0, (1+v)*np.exp(self.BANDS["low"][k])-1))

    def test_clear_air_lower_bound_is_not_zero(self):
        r = route(forecast=(5000, 5000))
        with patch("conditions.model", return_value=self.banded(3000)):
            annotate(r, WINTER_MORNING)
        lo, est, hi = (r["layers"][k][0][0] for k in ("lower", "estimate", "upper"))
        self.assertEqual(est, 3000)
        self.assertGreater(lo, 1500)
        self.assertGreater(hi, est)

    def test_range_follows_forecast_cap(self):
        r = route(forecast=(300, 300))
        with patch("conditions.model", return_value=self.banded(3000)):
            annotate(r, WINTER_MORNING)
        lo, est, hi = (r["layers"][k][0][0] for k in ("lower", "estimate", "upper"))
        self.assertEqual(est, 300)  # capped at the forecast, and the band is chosen from 300 m
        self.assertLessEqual(lo, est)
        self.assertLess(hi, 2000)
