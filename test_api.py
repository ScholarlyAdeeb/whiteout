import json
import unittest
from unittest.mock import patch
from http.client import HTTPConnection
from threading import Thread
from serve import ThreadingHTTPServer,Dashboard
from api import handle,lambda_handler


class Backend(unittest.TestCase):
    def test_invalid(self):
        for q in ["", "origin=Delhi&destination=Delhi","origin=Delhi&destination=Agra&date=2000-01-01"]:
            self.assertEqual(handle("/api/route",q)["statusCode"],400)

    def test_gateway(self):
        event={"requestContext":{"http":{"method":"GET"}},"rawPath":"/api/route",
               "rawQueryString":"origin=Delhi&destination=Agra&departure=04%3A15"}
        with patch("api.plan",return_value={"rows":[]}) as mock:
            result=lambda_handler(event,None)
            mock.assert_called_once_with("Delhi","Agra","04:15",None)
            self.assertEqual(json.loads(result["body"])["slot_minutes"],15)
        with patch("api.plan") as mock:
            lambda_handler(event,None)
            mock.assert_not_called()
        import api
        api._cache.clear()
        with patch("api.plan",side_effect=TimeoutError()):
            self.assertEqual(lambda_handler(event,None)["statusCode"],502)

    def test_http(self):
        with ThreadingHTTPServer(("127.0.0.1",0),Dashboard) as server:
            thread=Thread(target=server.handle_request,daemon=True)
            thread.start()
            conn=HTTPConnection(*server.server_address,timeout=5)
            conn.request("GET","/api/places")
            with conn.getresponse() as result:
                self.assertIn("Delhi",json.load(result)["places"])
            conn.close()
            thread.join(5)
