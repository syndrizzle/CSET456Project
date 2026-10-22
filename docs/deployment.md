# Cloudflare commit previews

## Target and model

Worker: `pipelens`. Account: Sahils Account (`fd45c2fd4ed792bf5ec776fae6b64d5d`), selected by the user. Next.js runs through OpenNext on Cloudflare Workers. This project does not use Pages or static export.

Use the pinned project-local Wrangler 4.151.3. `wrangler preview` creates an isolated named branch Preview with a moving branch URL and a unique deployment URL per upload. This avoids promoting preview commits to production. The command is currently an open beta; configuration and limitations may change. No persistence or GitHub secrets are bound to previews in this milestone.

References verified on 2026-10-22: [OpenNext setup](https://opennext.js.org/cloudflare/get-started), [Cloudflare Preview setup](https://developers.cloudflare.com/workers/previews/get-started/), [Preview CI examples](https://developers.cloudflare.com/workers/previews/examples/), [Previews versus version URLs](https://developers.cloudflare.com/workers/previews/compare-workflows/).

## Local development and runtime verification

```sh
bun install --frozen-lockfile
bun run dev                    # Next.js, localhost:3000
bun run check                  # includes generated Cloudflare/Next types
bun run preview                # build and serve in workerd, localhost:8787
```

If a Worker build already exists, `bun run preview:serve` skips rebuilding. `bun run build:worker` creates `.open-next/`. Generated output, local Wrangler state, environment files and `cloudflare-env.d.ts` are ignored. Generate binding types with `bun run cf:typegen`; `bun run typecheck` does this automatically. `/api/health` returns service status and the non-secret `PIPELENS_COMMIT` injected by the deployment script from Git HEAD; local emulation returns a null commit. Preview version metadata did not expose `--tag`, so health verification uses this explicit variable while deployments are still tagged for Cloudflare history.

## Deploy a committed revision locally

```sh
bunx wrangler login            # only if local OAuth is not already authenticated
git status                     # commit reviewed changes first
bun run deploy:preview
```

The command runs checks and builds the Worker before uploading. `scripts/deploy-preview.mjs` rejects a dirty working tree, derives a stable branch preview name plus a hash to avoid slug collisions, and tags the deployment with the actual Git HEAD. It passes arguments without shell interpolation, then checks the unique deployment's health/commit and homepage. It prints branch and unique deployment URLs. Repeating on the same branch updates its preview; older commit deployments retain unique URLs.

Optional explicit preview name: `PIPELENS_PREVIEW_NAME=demo bun run deploy:preview`. Names are validated. No production deployment script or custom domain is configured.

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

Push the commits when ready. The repository has no earlier remote history; this session creates local commits without assuming permission to push. No hosted Actions run is claimed until the workflow executes on GitHub. Use `gh run list --repo syndrizzle/CSET456Project` and inspect the run summary for preview links after pushing.

## Troubleshooting and cleanup

- A local Next.js build passing does not prove Worker compatibility. Test `bun run preview` and `/api/health`.
- If the deployment succeeds but the smoke check fails, inspect that deployment in Cloudflare and its logs before retrying. A retry creates another deployment under the same named Preview.
- Inspect local authentication with `bunx wrangler whoami`. Never print credential config files or tokens.
- After a branch is finished, delete its named Preview with `bunx wrangler preview delete --name <preview-name> --skip-confirmation`. Automatic cleanup is deferred until a PR workflow is needed.
- Production deployments, Docker packaging, container scanning and historical data storage remain later milestones.

## Verification status

Local lint/type checks and 33 domain tests passed. OpenNext built successfully and the workerd homepage and `/api/health` returned HTTP 200. The first hosted preview served the homepage, but exposed missing preview version-metadata binding and progress text before Wrangler's JSON output. Those are corrected explicitly in config and a regression-tested output parser. Hosted verification will be recorded after the corrected commit is uploaded. Automatic GitHub Actions deployment remains unverified until its token is configured and commits are pushed.
