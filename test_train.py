import unittest
from unittest.mock import patch
from pathlib import Path
from tempfile import TemporaryDirectory
import train


class WinterData(unittest.TestCase):
    def test_utc_and_lead(self):
        hourly = {k+"_previous_day1":[300,400] for k in train.FIELDS}
        hourly["time"]=["2024-11-30T23:00","2024-12-01T00:00"]
        rows=[dict(valid="2024-11-30 23:00",vsby="0.1")]
        with TemporaryDirectory() as folder, patch.object(train,"CACHE",Path(folder)), patch.object(train,"fetch",return_value={"hourly":hourly}), patch.object(train,"download",side_effect=[rows]+[[]]*20) as get:
            data=train.block("VIJP",2025,"24h")
            self.assertEqual(len(data),1)
            self.assertEqual(data[0][:3],("VIJP","2024-12-01T04:30:00+05:30",2025))
            self.assertAlmostEqual(data[0][3],160.9344)
            self.assertEqual(get.call_args.kwargs["station"],"VIJP")
