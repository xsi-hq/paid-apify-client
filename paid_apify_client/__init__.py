"""Python client for the 22 public paid XSI-Ai Apify Actors."""

from __future__ import annotations

import json
import os
import urllib.error
import urllib.parse
import urllib.request

ALLOWED_ACTORS = (
    "pdf-to-markdown",
    "sitemap-url-extractor",
    "ats-jobs-api",
    "tech-stack-detector",
    "domain-rdap-checker",
    "website-brand-kit",
    "saas-pricing-page-extractor",
    "official-company-registries",
    "agent-readiness-audit",
    "web-bot-auth-identity-monitor",
    "mcp-remote-conformance-interop-qa",
    "erc8004-agent-registration-validator",
    "agents-md-validator",
    "agent-skills-discovery",
    "mcp-server-card-validator",
    "oauth-protected-resource-validator",
    "c2pa-ai-disclosure-validator",
    "x402-payment-requirements-verifier",
    "agent-tool-schema-linter",
    "mcp-tool-change-monitor",
    "openapi-spec-finder-diff",
    "federal-register-ecfr-for-agents",
)

REJECTED_ACTORS = (
    "ai-visibility-tracker",
    "google-ads-transparency",
    "ad-signals-clay",
    "website-screenshot-api",
)


def run_actor(slug, input=None, max_total_charge_usd=1, base_url="https://api.apify.com"):
    if not isinstance(slug, str) or slug in REJECTED_ACTORS or slug not in ALLOWED_ACTORS:
        raise ValueError(f"Actor is not an allowed paid XSI-Ai Actor: {slug}")
    token = os.environ.get("APIFY_TOKEN")
    if not token:
        raise RuntimeError("APIFY_TOKEN is required. The buyer supplies their own Apify token.")
    if not isinstance(max_total_charge_usd, (int, float)) or isinstance(max_total_charge_usd, bool) or max_total_charge_usd <= 0:
        raise ValueError("max_total_charge_usd must be a positive number")
    query = urllib.parse.urlencode({"maxTotalChargeUsd": max_total_charge_usd})
    url = f"{base_url.rstrip('/')}/v2/acts/xsi~{urllib.parse.quote(slug)}/run-sync-get-dataset-items?{query}"
    body = json.dumps({} if input is None else input).encode("utf-8")
    request = urllib.request.Request(
        url,
        data=body,
        method="POST",
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
        },
    )
    try:
        with urllib.request.urlopen(request) as response:
            raw = response.read().decode("utf-8")
    except urllib.error.HTTPError as error:
        raw = error.read().decode("utf-8", "replace")
        raise RuntimeError(f"Apify request failed with HTTP {error.code}: {raw}") from error
    return json.loads(raw) if raw else None
