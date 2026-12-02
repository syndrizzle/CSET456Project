# rill

Inspect public GitHub Actions runs, job dependencies, and execution steps.

[Open rill](https://rill.sahil.lol) · [Branch preview](https://main-0d6e4079-rill.syndrizzle.workers.dev).

## Open a pipeline

1. Enter a public GitHub repository as `owner/repo`, paste its URL, or pick a suggestion. Recently opened repositories are remembered in this browser only.
2. Select a workflow run from the history panel (the sidebar button on smaller screens). Filter by failed, running, succeeded or cancelled runs, page through older ones, or check for new ones.
3. Select a job in the graph, list or timeline to see its status, conclusion, duration and steps. Open **Logs** for the job's full output on GitHub.
4. Open **What if** on a finished run to see its critical path, which jobs would actually make the run faster, and how much. Change a job's duration to see when the run would have ended and what becomes the new bottleneck.
5. Runs that are still going update on their own while the tab is open. **Refresh** fetches a new snapshot at any time.

The address bar always reflects the open repository and run (`/?repo=owner/name&run=id`), so links can be shared and the back button works. Press `/` to change repository and `D` to toggle the theme.

## Local development

Use Node.js 24.21.0 and Bun 1.4.0.

```sh
bun install --frozen-lockfile
bun run dev
```

Open http://localhost:3000. Public repositories work without credentials. If you hit GitHub's unauthenticated rate limit, add an optional `GITHUB_TOKEN` with public read access to your local `.dev.vars` using [the example](.dev.vars.example). Keep the credential server-side.

```sh
bun run check            # lint, generated types, TypeScript, and tests
bun run build:worker     # Next.js and OpenNext Worker build
bun run preview:serve    # serve the built Worker at localhost:8787
```

Next.js 16.4.6 runs through OpenNext on Cloudflare Workers. The UI uses the supplied shadcn `base-luma` preset, Hugeicons and React Flow.

## Data and scope

- GitHub supplies workflow runs, job status and conclusion, step timing, and links to logs. A skipped job can have several causes. Its outcome alone gives no reason for the skip.
- Connections require every execution job to match exactly one job in the workflow YAML at the run's commit. Matrix jobs and skipped reusable-workflow calls are supported. Pull requests, reusable workflows that ran, names using non-matrix expressions, and YAML that cannot be verified still show jobs and steps without connections.
- What if replays the run with the same runner waits and only `needs` between jobs. It does not model concurrency limits, shared caches or runner contention, and it does not run on unfinished runs, re-runs or runs without verified connections.
- Run history is paginated and offers the latest attempt reported for each run. The API loads up to 500 jobs per attempt. Active timings are snapshots that refresh every few seconds while the run is open. GitHub responses are cached briefly at the edge (finished attempts for a day), so repeated views are fast and light on rate limits.
- rill reads public Actions data. GitHub Actions executes the workflows and hosts their logs.

## Cloudflare deployments

```sh
bun run deploy:preview
bun run deploy:production
```

Run either command on a clean committed tree. Both check the code, build the Worker, and validate the deployed homepage, commit and environment. GitHub Actions gates production deployment on successful checks and the `production` environment. [Deployment instructions and verification](docs/deployment.md).

## Project records

- [System Architecture Document](output/Assessment-2.md)
- [Engineering decisions](docs/decisions.md)
- [Real LLM interaction records](output/LLM-interaction/README.md)
- [Repository instructions and durable lessons](AGENTS.md)

The assessment requires an independent student report before any AI-polished version, the architecture committed before implementation, and meaningful work across multiple days. Submission status is unknown. Keep evidence tied to actual actions, commits, and checks.
