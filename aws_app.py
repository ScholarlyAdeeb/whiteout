"""Same-origin React and JSON handler for API Gateway HTTP API payload v2."""
from pathlib import Path
import re
from api import lambda_handler, response

DIST = Path(__file__).parent / "frontend" / "dist"


def handler(event, context):
    path = event["rawPath"]
    if event["requestContext"]["http"]["method"] != "GET":
        return response(405, {"error":"GET required"})
    if path.startswith("/api/"):
        result = lambda_handler(event, context)
        if len(result["body"].encode()) > 5_500_000:
            return response(413, {"error":"Choose a shorter route."})
        return result
    if path == "/":
        file, mime, cache = DIST/"index.html", "text/html", "no-cache"
    elif re.fullmatch(r"/assets/[a-zA-Z0-9_-]+[.](css|js)", path):
        file = DIST/path[1:]
        mime = "text/css" if path.endswith(".css") else "text/javascript"
        cache = "public,max-age=31536000,immutable"
    else:
        return response(404, {"error":"Unknown path"})
    if not file.is_file():
        return response(404, {"error":"Missing asset"})
    return {"statusCode":200, "headers":{"Content-Type":mime+"; charset=utf-8",
            "Cache-Control":cache,"X-Content-Type-Options":"nosniff"},
            "body":file.read_text(encoding="utf8")}
