# rill

Inspect public GitHub Actions runs, job dependencies, and execution steps.

[Open the rill preview](https://main-0d6e4079-rill.syndrizzle.workers.dev).

## Open a pipeline

1. Enter a public GitHub repository as `owner/repo` or paste its repository URL.
2. Select a workflow run. Use the history controls to browse older runs.
3. Select a job in the graph or job list to see its status, conclusion, duration, and steps. Open **GitHub logs** for the job's full output.
4. Use **Refresh jobs** for an updated snapshot of the selected attempt. Load the repository again to pick up new runs or attempts.

The workspace opens with labelled fixture data so you can try failed, successful, and active runs before entering a repository.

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
- Connections require static job names that match every execution job to workflow YAML at the run's commit. Pull requests, matrix jobs, reusable workflows, dynamic names, and YAML that cannot be verified still show jobs and steps without connections.
- Run history is paginated and offers the latest attempt reported for each run. The API loads up to 500 jobs per attempt. Active timings are snapshots and update when you refresh.
- rill reads public Actions data. GitHub Actions executes the workflows and hosts their logs.

## Cloudflare previews

```sh
bun run deploy:preview
```

Run this on a clean committed tree. The script checks the code, builds the Worker, and validates the preview's homepage and exact commit. The CI workflow gates preview uploads on successful checks. Automatic uploads use the repository secret `CLOUDFLARE_API_TOKEN` and variable `CLOUDFLARE_PREVIEWS_ENABLED=true`. [Deployment instructions and verification](docs/deployment.md).

## Project records

- [System Architecture Document](output/Assessment-2.md)
- [Engineering decisions](docs/decisions.md)
- [Real LLM interaction records](output/LLM-interaction/README.md)
- [Repository instructions and durable lessons](AGENTS.md)

The assessment requires an independent student report before any AI-polished version, the architecture committed before implementation, and meaningful work across multiple days. Submission status is unknown. Keep evidence tied to actual actions, commits, and checks.
