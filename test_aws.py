from datetime import datetime
import json
import unittest
from unittest.mock import patch
import boto3
from botocore.stub import Stubber, ANY
import amazon_routes as aws
from aws_app import handler
from live import IST, samples
import api


def event(path):
    return {"requestContext":{"http":{"method":"GET"}}, "rawPath":path}


def example():
    a, b = [77.209,28.614], [77.391,28.5355]
    details = {k:[] for k in ("AfterTravelSteps","Incidents","Notices","PassThroughWaypoints",
                               "Tolls","TollSystems","TravelSteps","TruckRoadTypes","Zones")}
    details.update(TruckRoadTypes=["1"], Departure={"Place":{"Position":a}},Arrival={"Place":{"Position":b}},
                   Spans=[{"GeometryOffset":0,"Distance":12000,"Duration":800},
                          {"GeometryOffset":2,"Distance":6500,"Duration":500}])
    leg = {"Geometry":{"LineString":[a,[77.25,28.60],[77.32,28.57],b]},
           "TravelMode":"Car","Type":"Vehicle","VehicleLegDetails":details}
    return {"LegGeometryFormat":"Simple","Notices":[],"PricingBucket":"fixture",
            "Routes":[{"Legs":[leg],"MajorRoadLabels":[]}]}


class Amazon(unittest.TestCase):
    @patch.dict("os.environ", WHITEOUT_ENV="local", WHITEOUT_ROUTER="osrm",
                AWS_LAMBDA_FUNCTION_NAME="Planner", AWS_SAM_LOCAL="true",
                WHITEOUT_OSRM_URL="https://router.project-osrm.org")
    def test_demo_router_only_in_local_sam(self):
        from live import plan
        with patch("live.journey", side_effect=RuntimeError("OSRM selected")) as route:
            with self.assertRaisesRegex(RuntimeError, "OSRM selected"):
                plan()
            route.assert_called_once()
        with patch.dict("os.environ", AWS_SAM_LOCAL="false"):
            with self.assertRaisesRegex(ValueError, "WHITEOUT_OSRM_URL"):
                plan()

    def test_sampler(self):
        stretches=list(samples(aws.convert(example()["Routes"][0])))
        self.assertAlmostEqual(sum(k for k,_,_ in stretches),18.5)
        self.assertAlmostEqual(sum(t for _,t,_ in stretches),1300/60)
        self.assertEqual(len(stretches),4)

    def test_invalid_geometry(self):
        route=example()["Routes"][0]
        route["Legs"][0]["VehicleLegDetails"]["Spans"][1]["GeometryOffset"]=8
        with self.assertRaises(ValueError):
            aws.convert(route)

    @patch.dict("os.environ",WHITEOUT_ROUTER="amazon",AWS_LAMBDA_FUNCTION_NAME="fixture")
    def test_gateway(self):
        sdk=boto3.client("geo-routes",region_name="us-east-1",
                         aws_access_key_id="fixture",aws_secret_access_key="fixture")
        expected=dict(Origin=[77.209,28.614],Destination=[77.391,28.5355],
                      TravelMode="Car",DepartureTime=ANY,MaxAlternatives=2,
                      LegGeometryFormat="Simple",
                      SpanAdditionalFeatures=["FunctionalClassification","Distance","Duration"])
        api._cache.clear()
        self.addCleanup(api._cache.clear)
        def weather(url,**params):
            from datetime import timedelta
            start=datetime.combine(params["start_date"],datetime.min.time())
            times=[(start+timedelta(hours=i)).strftime("%Y-%m-%dT%H:%M") for i in range(120)]
            hourly={"time":times,**{key:[1000 if key=="visibility" else 10]*120
                                     for key in params["hourly"].split(",")}}
            return [{"hourly":hourly} for _ in params["latitude"].split(",")]
        with Stubber(sdk) as stub, patch.object(aws,"client",return_value=sdk), patch("live.fetch",weather):
            stub.add_response("calculate_routes",example(),expected)
            request=event("/api/route")
            request["rawQueryString"]="origin=Delhi&destination=Noida&departure=05%3A00"
            result=handler(request,None)
            stub.assert_no_pending_responses()
        self.assertEqual(result["statusCode"],200)
        data=json.loads(result["body"])
        self.assertEqual(data["router"],"Amazon Location Service")
        self.assertEqual(len(data["rows"]),97)
        self.assertTrue(all(len(layer)==97 for layer in data["layers"].values()))
        self.assertIsNotNone(data["best"])

    def test_boundaries(self):
        self.assertEqual(handler(event("/assets/../api.py"),None)["statusCode"],404)
        self.assertEqual(handler(event("/api/places"),None)["statusCode"],200)
