#!/usr/bin/env bash
set -euo pipefail

PORT="${1:-5500}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "Serving CV locally (no-cache) at http://localhost:${PORT}"
echo "Press Ctrl+C to stop."

exec python3 - "$PORT" "$SCRIPT_DIR" <<'PY'
import functools
import http.server
import sys

port = int(sys.argv[1])
directory = sys.argv[2]

class NoCacheHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()

class ReusableThreadingHTTPServer(http.server.ThreadingHTTPServer):
    allow_reuse_address = True

handler = functools.partial(NoCacheHTTPRequestHandler, directory=directory)

with ReusableThreadingHTTPServer(("127.0.0.1", port), handler) as httpd:
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped local server.")
PY
