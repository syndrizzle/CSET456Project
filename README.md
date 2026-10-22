# PipeLens

A GitHub Actions CI/CD pipeline execution visualizer for CSET456. It observes runs, jobs, steps, timing, and failures; GitHub Actions executes the workflows.

## Development approach

Build one understandable feature at a time, test it, and keep meaningful commits. The first deliverable is a repository-to-run-to-job view with explicit dependency provenance and step details. Use the [user-supplied System Architecture Document](output/Assessment-2.md) as the sole assessment architecture.

## Assessment records

- [System Architecture Document](output/Assessment-2.md)
- [Design decisions](docs/decisions.md)
- [Real LLM interaction records](output/LLM-interaction/README.md)
- [Instructions and durable lessons for future agents](AGENTS.md)

Assessment 1's independent report must be written by the student before an AI-polished version. None is supplied or claimed here. Submission status needs to be established with the instructor; the dates in the supplied guidelines have passed.

## Learnings

- The jobs API is execution data, not a dependency graph. Dependencies need verified configuration at the run's commit.
- A job can be skipped for several reasons; status alone does not prove an upstream failure caused it.
- The assessment requires the architecture document to be committed before implementation, CI during development, meaningful tests, and an honest history of work across multiple days.
- A deployment of the visualizer and the pipelines being visualized are separate concerns.
- Use the supplied shadcn preset directly: generated component styles and variants, existing fonts, and Hugeicons for every UI icon. Keep additional classes limited to page layout and graph dimensions.
- Keep course details and development roadmaps in documentation. The product UI uses concise task-related text and an honest fixture disclosure.

## Local setup

Use Node.js 24 (`.node-version`) and Bun 1.4.0. Install the locked dependencies and start Next.js:

```sh
bun install --frozen-lockfile
bun run dev
```

Open http://localhost:3000. Current foundation uses Next.js 16.4.2 / React 19.3.0 and the exact user-selected shadcn preset: Base UI `base-luma`, mauve, Hugeicons, Public Sans and Roboto Slab. Dependencies also include React Flow, Zod, Vitest, OpenNext and project-local Wrangler for the following commits.

Checks verified for the initial scaffold: `bun run lint --max-warnings 0`, `bun run typecheck`, `bun run build`.

## Cloudflare previews

Configured for Sahils Account using OpenNext and Cloudflare Workers. Full commands, CI setup, credential requirements and troubleshooting are in [deployment instructions](docs/deployment.md).

```sh
bun run preview          # local Cloudflare runtime on localhost:8787
bun run deploy:preview   # checks + Worker build + commit-tagged branch preview
```

Commit changes before deploying a preview. The CI workflow builds on every push/PR and has a gated preview job. Automatic uploads need the GitHub repository secret `CLOUDFLARE_API_TOKEN` and variable `CLOUDFLARE_PREVIEWS_ENABLED=true`; local Wrangler login alone is not sufficient for GitHub Actions. No commits have been pushed by this session yet.

Live app: [branch preview](https://main-0d6e4079-pipelens.syndrizzle.workers.dev). [Verified commit `72d5778`](https://99779a85-pipelens.syndrizzle.workers.dev) includes the shadcn refactor and theme-initialization fix. Hosted checks passed for homepage, server health, exact commit, all UI interactions and stored-theme reloads, with no browser errors. The UI still uses explicitly labelled synthetic data; it does not yet fetch GitHub runs.

## Pipeline model

`lib/pipeline/model.ts` validates jobs with Zod, preserves raw provider statuses/conclusions and steps, calculates nullable durations, and creates graph nodes. An optional complete dependency map uses execution job IDs and an explicit source; without it, nodes have no edges. A topological layout preserves parallel branches and joins. Cycles, duplicate IDs, missing references and incomplete maps fail explicitly.

```sh
bun run check       # lint, generated bindings/route types, TypeScript, 40 tests
bun run test:watch
```

The CI workflow checks pushes and pull requests with the same pinned Node/Bun versions and lockfile. It is configured locally; no remote CI run is claimed until these commits are pushed.

## Current interactive milestone

The workspace demonstrates failed, successful and active fixture snapshots with a React Flow graph, zoom/pan, selectable jobs and a step inspector. It has explicit fixture disclosures and an option to hide the dependency map. Jobs can also be selected from buttons or by focusing a graph node and pressing Enter/Space. Theme controls preserve the supplied light/dark palette. Live repository input and GitHub integration are the next milestone.

The workspace composes small components under `components/pipeline/`: graph, controls, node, status, job list and job details. Cards, badges, tabs, toggles, job rows, button groups and tooltips use unmodified shadcn defaults. Graph controls use Hugeicons instead of React Flow's stock icons. `app/globals.css` contains the preset only; the custom status palette and component skins were removed.

Verified in the collaborative browser: scenario states, 4 edges with the map and 0 without it, graph selection and keyboard inspection, theme switching, and no page overflow at 390px. Lint, TypeScript, all 33 domain tests and the Next.js production build pass.

The shadcn refactor passes all 40 tests, lint, TypeScript and the OpenNext Worker build. Headless Chromium checks also verified footer removal, all scenarios, job/keyboard selection, dependency toggle, Hugeicons zoom/fit controls, theme switching, and a 390px layout without header clipping or page overflow. This browser fallback was used after two shared-preview snapshot timeouts and an unavailable alternate browser connector.

## Next commit-sized milestones

1. Validate public `owner/repo` input and add a server-side GitHub client with bounded requests and typed API errors.
2. Fetch recent runs and the selected run's jobs, covering invalid input, empty data, rate limits, timeouts and pagination in tests.
3. Replace fixture mode with real execution data; preserve fixture mode as an explicit development aid. Show unconnected jobs until dependency provenance is verified.
4. Use this repository's real Actions workflow as a controlled dependency example, then record successful/failed runs and step inspection for the assessed end-to-end feature.

Later milestones remain separate: general YAML/matrix dependency resolution, refresh, history, Docker packaging, scanning, and production demonstration. Continue honest multi-day commits and real interaction records.
