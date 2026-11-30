# Cloudflare deployments

## Target and model

The `rill` Worker in Sahils Account (`fd45c2fd4ed792bf5ec776fae6b64d5d`) serves production on [rill.sahil.lol](https://rill.sahil.lol). Wrangler provisions the exact Custom Domain and exposes isolated previews on `workers.dev`. Next.js runs through OpenNext on Cloudflare Workers. [Cloudflare Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/).

Use the pinned project-local Wrangler 4.151.3. `wrangler preview` creates an isolated named branch Preview with a moving branch URL and a unique deployment URL per upload. This avoids promoting preview commits to production. The command is currently an open beta; configuration and limitations may change. No persistence or GitHub secrets are bound to previews in this milestone.

References verified on 2026-10-22: [OpenNext setup](https://opennext.js.org/cloudflare/get-started), [Cloudflare Preview setup](https://developers.cloudflare.com/workers/previews/get-started/), [Preview CI examples](https://developers.cloudflare.com/workers/previews/examples/), [Previews versus version URLs](https://developers.cloudflare.com/workers/previews/compare-workflows/).

## Local development and runtime verification

```sh
bun install --frozen-lockfile
bun run dev                    # Next.js, localhost:3000
bun run check                  # includes generated Cloudflare/Next types
bun run preview                # build and serve in workerd, localhost:8787
```

If a Worker build already exists, `bun run preview:serve` skips rebuilding. `bun run build:worker` creates `.open-next/`. Generated output, local Wrangler state, environment files and `cloudflare-env.d.ts` are ignored. Generate binding types with `bun run cf:typegen`; `bun run typecheck` does this automatically. `/api/health` returns service status and the non-secret `RILL_COMMIT` injected by the deployment script from Git HEAD; local emulation returns a null commit. Preview version metadata did not expose `--tag`, so health verification uses this explicit variable while deployments are still tagged for Cloudflare history.

## Deploy a committed revision locally

```sh
bunx wrangler login            # only if local OAuth is not already authenticated
git status                     # commit reviewed changes first
bun run deploy:preview
```

The command runs checks and builds the Worker before uploading. `scripts/deploy-preview.mjs` rejects a dirty working tree, derives a stable branch preview name plus a hash to avoid slug collisions, and tags the deployment with the actual Git HEAD. It passes arguments without shell interpolation, then checks the unique deployment's health/commit and homepage. It prints branch and unique deployment URLs. Repeating on the same branch updates its preview; older commit deployments retain unique URLs.

Optional explicit preview name: `RILL_PREVIEW_NAME=demo bun run deploy:preview`. Names are validated.

## Production deploys, logs, and variables

```sh
bun run deploy:production
bunx wrangler tail rill
```

The production script uses `wrangler deploy --no-autoconfig --strict` to upload the checked OpenNext artifact from a clean checkout. It tags the deployment and confirms `/api/health` has the expected `RILL_COMMIT` and `RILL_ENVIRONMENT`. The production hostname uses the `production` binding and branch previews use `preview`. Copy `.dev.vars.example` to `.dev.vars` for the `development` binding locally. Add the optional `GITHUB_TOKEN` only as a Worker secret or in ignored local configuration. It authenticates the app’s public GitHub data requests.

Workers Logs stores invocation logs and runtime errors. View them under **Workers & Pages → rill → Observability** or use `wrangler tail rill` for a live stream. [Workers Logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/).

## Automatic GitHub Actions production deploys

The `production` job runs on `main` after `checks`, downloads the checked Worker artifact, and records the result in the GitHub **production** environment. The environment accepts only `main`. Give an API token **Workers Scripts Edit** on Sahils Account and **Workers Routes Edit** plus **Zone Read** for `sahil.lol`. Set the environment secret and repository variable with:

```sh
gh secret set CLOUDFLARE_API_TOKEN --env production --repo syndrizzle/CSET456Project
gh variable set CLOUDFLARE_PRODUCTION_ENABLED --body true --repo syndrizzle/CSET456Project
```

GitHub encrypts the deployment token and passes it to Wrangler for the production job. The optional preview job uses a separate repository secret. [GitHub deployment environments](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments).

## Automatic GitHub Actions previews

The workflow in `.github/workflows/ci.yml` runs lint, generated types, TypeScript, domain tests and the OpenNext build. The preview job depends on successful checks and downloads that exact workflow's Worker artifact. It deploys trusted pushes or same-repository PRs and writes URLs to the run's job summary. Fork PRs get checks only. It does not post PR comments.

Two one-time repository settings are required before automatic uploads can run:

1. Create a Cloudflare API token for **Sahils Account** with Workers Scripts edit permission, following the linked Preview CI documentation. Keep it account-scoped. Local Wrangler OAuth is not a persistent GitHub Actions credential.
2. Store it privately, then enable the preview job:

```sh
gh secret set CLOUDFLARE_API_TOKEN --repo syndrizzle/CSET456Project
gh variable set CLOUDFLARE_PREVIEWS_ENABLED --body true --repo syndrizzle/CSET456Project
```

The first command prompts privately for the token; do not paste it into chat, a command argument, a tracked file, or a workflow. The account ID is already in Wrangler config and is not a secret. The preview feature flag is disabled until explicitly enabled so checks do not pretend deployment is configured when credentials are absent.

After an authorized push, use `gh run list --repo syndrizzle/CSET456Project` and inspect the run summary for preview links. The live integration was verified against an existing Actions run from an earlier revision.

## Troubleshooting and cleanup

- A local Next.js build passing does not prove Worker compatibility. Test `bun run preview` and `/api/health`.
- If the deployment succeeds but the smoke check fails, inspect that deployment in Cloudflare and its logs before retrying. A retry creates another deployment under the same named Preview.
- Inspect local authentication with `bunx wrangler whoami`. Never print credential config files or tokens.
- Keep `keep_names: false` in Wrangler config. Otherwise esbuild can inject `__name` helpers into next-themes' serialized inline script, breaking the initial theme only in the Worker build. Verify browser console errors and stored-theme reloads after deployment. See [OpenNext's explanation](https://opennext.js.org/cloudflare/howtos/keep_names).
- After a branch is finished, delete its named Preview with `bunx wrangler preview delete --name <preview-name> --skip-confirmation`. Automatic cleanup is deferred until a PR workflow is needed.
- Docker packaging, container scanning and historical data storage remain later milestones.

## Verification status

### Graph theme update on 2026-11-30

- The branch preview moved to `2c41136ccd93418bc456a017696d33034f3d04ac`. The homepage and exact-commit health checks passed. Browser checks in both local workerd and the hosted deployment verified the canvas and frame colors, matching arrows and edges, footer credit, keyboard focus, fit and zoom, connection toggling, and stored themes at 1280px and 390px. [Verified graph deployment](https://75bae69c-rill.syndrizzle.workers.dev).

### rill live workspace on 2026-11-30

- The initial live workspace preview reported `8a6d17a3a02512503e96534720cb75ade8833d19` in `/api/health`. Both URLs were checked at deployment. [Branch preview](https://main-0d6e4079-rill.syndrizzle.workers.dev) · [Verified commit deployment](https://1dad4d77-rill.syndrizzle.workers.dev).
- The hosted desktop flow loaded the project’s live CI run and matched two jobs to the recorded workflow YAML. It displayed one verified dependency, preserved the preview job’s skipped outcome, linked to the job’s GitHub logs, and retained the selected job on refresh. [GitHub Actions run](https://github.com/syndrizzle/CSET456Project/actions/runs/39763786652/attempts/1).
- Lint, binding and route types, TypeScript, all 74 tests, and the OpenNext Worker build passed. The browser checks covered desktop at 1280px and touch at 390px, keyboard focus and selection, graph controls, theme restoration, and synthetic slow, empty and failed responses. Final local and hosted checks found no page overflow or browser exceptions. Local workerd returned the exact commit and handled GitHub’s real anonymous rate limit with HTTP 429.
- The manual preview used local Wrangler OAuth. A read-only GitHub check found neither `CLOUDFLARE_API_TOKEN` nor `CLOUDFLARE_PREVIEWS_ENABLED`. Automatic CI uploads still require those settings.

### PipeLens foundation on 2026-10-22

- Lint with zero warnings, generated Cloudflare/Next types and TypeScript passed.
- All 40 Vitest cases passed: 33 pipeline-domain cases and 7 deployment-parser cases.
- Next.js and OpenNext production builds passed. Wrangler dry-run measured about 1.14 MiB compressed; local startup profiling completed (local timing is not a Cloudflare production guarantee).
- Local workerd homepage and dynamic health route returned HTTP 200. A fresh built-Worker browser tab showed no console errors or failed requests.
- Hosted preview upload and the automated homepage/health/commit smoke check passed for `dae34c9b5207ae2183fcdcbe40e7df95f92553b3`.
- [Verified commit deployment](https://7c445980-pipelens.syndrizzle.workers.dev) and [moving main-branch preview](https://main-0d6e4079-pipelens.syndrizzle.workers.dev) were live at verification. `/api/health` reported the verified SHA for the commit deployment. The active-run fixture was also checked in the hosted browser.
- GitHub repository secret/variable name lists were empty. Automatic Actions deployment is configured but awaits the API token, enable flag and a push. No remote Actions run is claimed.

The first hosted upload exposed progress text before Wrangler's JSON and missing preview metadata. Regression tests cover the parser fix. Explicit preview bindings and the Git-HEAD commit variable fix the health check; no failed check was treated as a successful deployment verification. Earlier uploads remain in the same branch Preview's history.

The shadcn cleanup and theme-initialization fix were verified on hosted commit `72d57788f657ba456db8b4a5f07a27c9947b7f43`: [commit preview](https://99779a85-pipelens.syndrizzle.workers.dev). All 40 tests, lint, generated types, TypeScript and OpenNext build passed. Both local workerd and the hosted app passed fresh-browser interaction checks, a stored-dark-theme reload, and a 390px viewport check with no clipping, page overflow or browser exceptions. This caught and fixed the next-themes inline-script issue that HTTP health checks alone could not detect.
