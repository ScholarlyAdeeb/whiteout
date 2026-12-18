import unittest
from unittest.mock import patch, MagicMock
from pathlib import Path
from tempfile import TemporaryDirectory
import station_data as s


class Downloads(unittest.TestCase):
    def test_noaa(self):
        data = b"STATION,DATE,VIS\n42181099999,2025-01-04T00:00:00,\"000050,1,N,1\"\n42181099999,2025-01-04T01:00:00,\"999999,1,N,1\""
        self.assertEqual(s.parse(data, True),[dict(station="VIDP",valid="2025-01-04 00:00",metres=50)])

    def test_reset_and_cache(self):
        response=MagicMock()
        response.__enter__.return_value.read.return_value=b"station,valid,vsby\nVIDP,2025-01-04 00:00,0"
        with TemporaryDirectory() as tmp, patch.object(s,"CACHE",Path(tmp)), patch.object(s,"sleep"), patch.object(s,"urlopen",side_effect=[ConnectionResetError(10054,"reset"),response]) as get:
            for _ in range(2):
                self.assertEqual(s.download("test.csv",s.IEM)[0]["vsby"],"0")
            self.assertEqual(get.call_count,2)

    def test_switch(self):
        with patch.object(s,"download",side_effect=[[1],ValueError("reset"),[2]]) as get:
            self.assertEqual(s.reports(),[2])
            self.assertEqual(get.call_args.args[1],s.NOAA)

    def test_rate_limit(self):
        from urllib.error import HTTPError
        error = HTTPError(s.IEM,429,"slow down",{"Retry-After":"42"},None)
        response=MagicMock()
        response.__enter__.return_value.read.return_value=b"station,valid,vsby\nVICG,2025-01-04 00:00,1"
        with TemporaryDirectory() as folder, patch.object(s,"CACHE",Path(folder)), patch.object(s,"_next_iem",0), patch.object(s,"monotonic",return_value=10), patch.object(s,"sleep") as wait, patch.object(s,"urlopen",side_effect=[error,response]):
            self.assertEqual(s.download("retry.csv",s.IEM,station="VICG")[0]["station"],"VICG")
            wait.assert_called_once_with(42)
