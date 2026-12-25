import json
import os
import threading
import unittest
from http.server import BaseHTTPRequestHandler, HTTPServer

from paid_apify_client import ALLOWED_ACTORS, REJECTED_ACTORS, run_actor


class Handler(BaseHTTPRequestHandler):
    calls = []

    def do_POST(self):
        length = int(self.headers.get("Content-Length", "0"))
        body = self.rfile.read(length).decode("utf-8")
        Handler.calls.append({
            "path": self.path,
            "auth": self.headers.get("Authorization"),
            "body": body,
        })
        payload = json.dumps([{"ok": True}]).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def log_message(self, format, *args):
        return


class ClientTests(unittest.TestCase):
    def setUp(self):
        Handler.calls = []
        self.server = HTTPServer(("127.0.0.1", 0), Handler)
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        self.base_url = f"http://127.0.0.1:{self.server.server_address[1]}"
        self.previous = os.environ.get("APIFY_TOKEN")

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        if self.previous is None:
            os.environ.pop("APIFY_TOKEN", None)
        else:
            os.environ["APIFY_TOKEN"] = self.previous

    def test_allowed_list(self):
        self.assertEqual(len(ALLOWED_ACTORS), 22)
        self.assertEqual(
            REJECTED_ACTORS,
            (
                "ai-visibility-tracker",
                "google-ads-transparency",
                "ad-signals-clay",
                "website-screenshot-api",
            ),
        )

    def test_posts_with_default_cap(self):
        os.environ["APIFY_TOKEN"] = "mock-token"
        result = run_actor("pdf-to-markdown", {"url": "https://example.com/a.pdf"}, base_url=self.base_url)
        self.assertEqual(result, [{"ok": True}])
        self.assertEqual(len(Handler.calls), 1)
        self.assertEqual(
            Handler.calls[0]["path"],
            "/v2/acts/xsi~pdf-to-markdown/run-sync-get-dataset-items?maxTotalChargeUsd=1",
        )
        self.assertEqual(Handler.calls[0]["auth"], "Bearer mock-token")
        self.assertEqual(json.loads(Handler.calls[0]["body"]), {"url": "https://example.com/a.pdf"})

    def test_explicit_cap(self):
        os.environ["APIFY_TOKEN"] = "mock-token"
        run_actor("domain-rdap-checker", {}, max_total_charge_usd=0.5, base_url=self.base_url)
        self.assertEqual(
            Handler.calls[0]["path"],
            "/v2/acts/xsi~domain-rdap-checker/run-sync-get-dataset-items?maxTotalChargeUsd=0.5",
        )

    def test_rejects_paused_before_request(self):
        os.environ["APIFY_TOKEN"] = "mock-token"
        for slug in list(REJECTED_ACTORS) + ["not-a-real-actor"]:
            with self.assertRaises(ValueError):
                run_actor(slug, {}, base_url=self.base_url)
        self.assertEqual(Handler.calls, [])

    def test_requires_token(self):
        os.environ.pop("APIFY_TOKEN", None)
        with self.assertRaises(RuntimeError):
            run_actor("pdf-to-markdown", {}, base_url=self.base_url)
        self.assertEqual(Handler.calls, [])


if __name__ == "__main__":
    unittest.main()
