import unittest
from whiteout import Segment, exposure, compare


class TestExposure(unittest.TestCase):
    def test_arrival_time(self):
        route = [Segment(10, 40, (100, 300)), Segment(20, 40, (100, 300))]
        self.assertEqual(exposure(route, 0), (10, 0))

    def test_missing(self):
        self.assertEqual(exposure([Segment(10, 10, (None,))], 0), (0, 10))

    def test_boundary(self):
        rows = compare([Segment(10, 10, (200,))])
        self.assertEqual(len(rows), 97)
        self.assertEqual(rows[0], (0, 0, 0))
        self.assertEqual(rows[-1], (1440, 0, 10))
