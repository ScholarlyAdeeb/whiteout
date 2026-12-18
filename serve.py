"""Serve only the generated dashboard on a loopback address."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
import re
import webbrowser
from urllib.parse import parse_qs, urlsplit


class Dashboard(BaseHTTPRequestHandler):
    def do_GET(self):
        path = urlsplit(self.path).path
        if path in ("/", "/preview","/preview/") or path.startswith("/assets/"):
            dist = Path(__file__).with_name("frontend") / "dist"
            asset = dist / "index.html"
            if path.startswith("/assets/"):
                if not re.fullmatch(r"/assets/[a-zA-Z0-9_-]+[.](js|css)",path):
                    self.send_error(404)
                    return
                asset = dist / path[1:]
            if not asset.is_file():
                self.send_error(404)
                return
            content = asset.read_bytes()
            self.send_response(200)
            self.send_header("Content-Type",{".js":"text/javascript",".css":"text/css",".html":"text/html"}[asset.suffix])
            self.send_header("Content-Length",str(len(content)))
            # Hashed bundles never change; the page must be rechecked so a rebuild shows up.
            self.send_header("Cache-Control","public, max-age=31536000, immutable" if asset.suffix in (".js",".css") else "no-cache")
            self.end_headers()
            self.wfile.write(content)
            return
        if urlsplit(self.path).path.startswith("/api/"):
            from api import handle
            target = urlsplit(self.path)
            result = handle(target.path,target.query)
            self.send_response(result["statusCode"])
            for key,value in result["headers"].items():
                self.send_header(key,value)
            self.end_headers()
            self.wfile.write(result["body"].encode())
            return
        if urlsplit(self.path).path == "/history":
            from archive_check import replay, palam_check
            try:
                value = parse_qs(urlsplit(self.path).query)["date"][0]
                body = json.dumps(palam_check() if value=="palam" else replay(value)).encode()
            except (OSError, ValueError, KeyError, TypeError):
                self.send_error(400, "Archive unavailable")
                return
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(body)
            return
        if self.path == "/favicon.ico":
            self.send_response(204)
            self.end_headers()
            return
        self.send_error(404)


def serve(start_path=""):
    with ThreadingHTTPServer(("127.0.0.1", 0), Dashboard) as server:
        url = f"http://127.0.0.1:{server.server_port}/{start_path}"
        print(f"Whiteout: {url}  (Ctrl+C to stop)")
        webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    import sys
    serve("preview" if "--preview" in sys.argv else "")
