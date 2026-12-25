import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { runActor, ALLOWED_ACTORS, REJECTED_ACTORS } from "../src/index.js";

function startMock(handler) {
  const server = http.createServer(handler);
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

test("allows exactly the 22 catalog actors", () => {
  assert.equal(ALLOWED_ACTORS.length, 22);
  assert.deepEqual(REJECTED_ACTORS, [
    "ai-visibility-tracker",
    "google-ads-transparency",
    "ad-signals-clay",
    "website-screenshot-api",
  ]);
});

test("posts to the sync dataset endpoint with default spend cap and env token", async () => {
  const seen = [];
  const { server, baseUrl } = await startMock((req, res) => {
    let body = "";
    req.on("data", (chunk) => { body += chunk; });
    req.on("end", () => {
      seen.push({ method: req.method, url: req.url, auth: req.headers.authorization, body });
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify([{ ok: true }]));
    });
  });
  const previous = process.env.APIFY_TOKEN;
  process.env.APIFY_TOKEN = "mock-token";
  try {
    const result = await runActor("pdf-to-markdown", { url: "https://example.com/a.pdf" }, { baseUrl });
    assert.deepEqual(result, [{ ok: true }]);
    assert.equal(seen.length, 1);
    assert.equal(seen[0].method, "POST");
    assert.equal(seen[0].url, "/v2/acts/xsi~pdf-to-markdown/run-sync-get-dataset-items?maxTotalChargeUsd=1");
    assert.equal(seen[0].auth, "Bearer mock-token");
    assert.deepEqual(JSON.parse(seen[0].body), { url: "https://example.com/a.pdf" });
  } finally {
    if (previous === undefined) delete process.env.APIFY_TOKEN;
    else process.env.APIFY_TOKEN = previous;
    server.close();
  }
});

test("honors an explicit maxTotalChargeUsd", async () => {
  let url = "";
  const { server, baseUrl } = await startMock((req, res) => {
    url = req.url;
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end("[]");
  });
  const previous = process.env.APIFY_TOKEN;
  process.env.APIFY_TOKEN = "mock-token";
  try {
    await runActor("domain-rdap-checker", {}, { baseUrl, maxTotalChargeUsd: 0.5 });
    assert.equal(url, "/v2/acts/xsi~domain-rdap-checker/run-sync-get-dataset-items?maxTotalChargeUsd=0.5");
  } finally {
    if (previous === undefined) delete process.env.APIFY_TOKEN;
    else process.env.APIFY_TOKEN = previous;
    server.close();
  }
});

test("rejects paused and unknown actors before any request", async () => {
  let calls = 0;
  const { server, baseUrl } = await startMock((req, res) => {
    calls += 1;
    res.end("[]");
  });
  const previous = process.env.APIFY_TOKEN;
  process.env.APIFY_TOKEN = "mock-token";
  try {
    for (const slug of [...REJECTED_ACTORS, "not-a-real-actor"]) {
      await assert.rejects(() => runActor(slug, {}, { baseUrl }), /not an allowed paid XSI-Ai Actor/);
    }
    assert.equal(calls, 0);
  } finally {
    if (previous === undefined) delete process.env.APIFY_TOKEN;
    else process.env.APIFY_TOKEN = previous;
    server.close();
  }
});

test("requires APIFY_TOKEN and does not call the network without it", async () => {
  let calls = 0;
  const { server, baseUrl } = await startMock((req, res) => {
    calls += 1;
    res.end("[]");
  });
  const previous = process.env.APIFY_TOKEN;
  delete process.env.APIFY_TOKEN;
  try {
    await assert.rejects(() => runActor("pdf-to-markdown", {}, { baseUrl }), /APIFY_TOKEN is required/);
    assert.equal(calls, 0);
  } finally {
    if (previous === undefined) delete process.env.APIFY_TOKEN;
    else process.env.APIFY_TOKEN = previous;
    server.close();
  }
});
