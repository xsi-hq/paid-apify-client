const ALLOWED_ACTORS = Object.freeze([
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
  "federal-register-ecfr-for-agents"
]);

const REJECTED_ACTORS = Object.freeze([
  "ai-visibility-tracker",
  "google-ads-transparency",
  "ad-signals-clay",
  "website-screenshot-api",
]);

export { ALLOWED_ACTORS, REJECTED_ACTORS };

export async function runActor(slug, input = {}, options = {}) {
  if (typeof slug !== "string" || REJECTED_ACTORS.includes(slug) || !ALLOWED_ACTORS.includes(slug)) {
    throw new Error(`Actor is not an allowed paid XSI-Ai Actor: ${slug}`);
  }
  const token = process.env.APIFY_TOKEN;
  if (!token) {
    throw new Error("APIFY_TOKEN is required. The buyer supplies their own Apify token.");
  }
  const maxTotalChargeUsd = options.maxTotalChargeUsd ?? 1;
  if (!(typeof maxTotalChargeUsd === "number" && Number.isFinite(maxTotalChargeUsd) && maxTotalChargeUsd > 0)) {
    throw new Error("maxTotalChargeUsd must be a positive number");
  }
  const baseUrl = options.baseUrl ?? "https://api.apify.com";
  const url = new URL(`/v2/acts/xsi~${encodeURIComponent(slug)}/run-sync-get-dataset-items`, baseUrl);
  url.searchParams.set("maxTotalChargeUsd", String(maxTotalChargeUsd));
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input ?? {}),
  });
  const text = await response.text();
  let data = text;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!response.ok) {
    const error = new Error(`Apify request failed with HTTP ${response.status}`);
    error.status = response.status;
    error.body = data;
    throw error;
  }
  return data;
}
