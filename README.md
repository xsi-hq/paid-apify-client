# paid-apify-client

Small Node client for the 22 public paid XSI-Ai Apify Actors.

Install from GitHub. No npm account is required:

```bash
npm install github:xsi-hq/paid-apify-client
```

The buyer supplies their own Apify token in `APIFY_TOKEN`. The buyer pays on Apify. No Base USDC wallet is required.

- Apify profile: https://apify.com/xsi
- Public catalog page: https://xsi-hq.github.io/paid-apify-catalog/
- Public site: https://xsi-ai.com

```js
import { runActor } from "paid-apify-client";

const items = await runActor("pdf-to-markdown", { /* Actor input */ });
```

The client calls `POST https://api.apify.com/v2/acts/xsi~<slug>/run-sync-get-dataset-items` with `maxTotalChargeUsd`, default `1`.

Only the 22 Actors in the public catalog are allowed. These paused Actors are rejected: `ai-visibility-tracker`, `google-ads-transparency`, `ad-signals-clay`, `website-screenshot-api`.

## License

MIT. Copyright (c) 2026 xsi.
