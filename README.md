# Tracebench · AI-assisted web and API testing

[Explore the regression report](https://tracebench-355.vercel.app/) · [Test suite](src/tests) · [CI workflow](.github/workflows/regression.yml)

![Recorded Playwright run and selector validation panel](preview.webp)

Tracebench checks a local login flow and a users API with Playwright and TypeScript. It also tests how a browser test can recover when a selector changes. The public dashboard replays a saved run. Filter cases by suite, inspect timing, export selected results as JSON or compare unique, duplicate and missing selectors.

## Run locally

Use Node.js 24 and npm. No API token is needed for the suite.

```sh
npm ci
npx playwright install --with-deps chromium
npx tsc --noEmit
npm test
node scripts/snapshot.mjs
npx playwright show-report
```

For Windows, use `npx playwright install chromium`. To use an existing browser, set CHROMIUM_PATH to its executable. The test runner starts a disposable HTTP fixture on 127.0.0.1:43172. The fixture does not persist mutations or implement production authentication. Run `python -m http.server 8080 --bind 127.0.0.1 --directory demo` to view the saved dashboard locally.

## What the 37 tests cover

| Area | Cases | Examples |
| --- | ---: | --- |
| Users API | 24 | Pagination limits, response values, invalid payloads, missing records, conflicts |
| Browser | 5 | Successful navigation, invalid credentials, required fields |
| Recovery | 5 | Unique, duplicate, hidden, unknown and missing candidates |
| Router contract | 3 | Response parsing, empty output and rate limiting |

The router tests use stub responses. Recovery tests exercise a real Chromium DOM with a deterministic suggestion. The standalone Selenium example and Postman collection are separate from these totals. Timing belongs to one run and varies across machines.

## Optional model integration

The wrapper in [selfHealingLocator.ts](src/self-healing/selfHealingLocator.ts) uses the original locator first. After a timeout it offers the Hugging Face chat router a description and a bounded list of test IDs. Only a suggested candidate that matches one visible element is accepted. The caller must still assert the intended behavior.

Use only a controlled synthetic page. Copy .env.example to .env, set HF_MODEL to an available chat model and HUGGINGFACE_API_KEY to a fresh scoped token. The model call can incur provider charges. The regression suite never calls the live provider. Rotate any previously published credentials.

## Continuous integration and publishing

The workflow splits the suite over two jobs on pushes and pull requests and uploads each HTML report for seven days. Generate a snapshot from a full local run, never from just one shard. Publish only the demo directory as a static site. The Vercel deployment is a snapshot and must be redeployed to display a new run.
