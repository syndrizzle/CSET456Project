# Assessment 2: PipeLens

AI-assisted architecture draft, 2026-10-22. Student review and submission status remain outstanding. Filename follows the source PDF exactly.

## Title and description

**PipeLens - GitHub Actions CI/CD Pipeline Execution Visualizer.** A web app that reads real workflow executions, visualizes jobs and known dependencies, and exposes step status, duration, and links for debugging. It does not execute pipelines.

## Architecture and major components

Browser (Next.js/React, shadcn/ui, React Flow) -> same-origin Next.js Route Handlers -> GitHub REST API. Route handlers validate input and normalize external responses. Pure domain functions transform validated job data and an optional verified dependency map into graph data. Cloudflare Workers runs the Next.js application through OpenNext.

UI: repository input, run picker, graph, selected-job step panel, loading/empty/error states. Logic: repository validation, GitHub client, runtime schemas, status/duration conversion, graph layout and edge provenance. Data: GitHub is the initial source of truth; no persistent database. Later history may use Cloudflare D1 (SQLite).

## Minimal four-day deliverable

1. Foundation: instructions, assessment records, requested shadcn scaffold, domain model and tests, deployable Worker and CI checks.
2. Public GitHub integration: validated repository input, recent runs and jobs, typed error handling and boundary tests.
3. Interactive graph: real jobs, selection and step details, explicit dependency map for a controlled workflow, unknown-dependency disclosure for other workflows.
4. Verify the complete flow, capture real successful/failed execution evidence, document a reproducible demonstration and limitations.

These are proposed work sessions, not backdated calendar claims. The initial session implements the foundation; later items are tracked independently.

## Users and benefit

Developers/students inspect a run's failures and timing; the instructor can follow a complete source-to-visualization flow and assess architecture, tests, DevOps practices, and design reasoning.

## Component interfaces

- Repository parser: `string -> { owner, repo }` or validation error. Accept `owner/repo` initially.
- Runs route (planned): `GET /api/github/runs?repository=owner/repo -> { runs }` or `{ error: { code, message } }` with appropriate HTTP status.
- Jobs route (planned): `GET /api/github/jobs?repository=owner/repo&runId=ID -> { jobs, dependencySource }` or typed error.
- GitHub client (planned): validated owner/repo and run ID -> validated GitHub responses. Credentials remain server-side, never sent by the client.
- Graph transformer: validated jobs plus optional verified job-ID dependencies -> nodes/edges and dependency availability. Preserve provider status/conclusion, step data, and nullable duration.
- Selected-job panel: node/job ID -> step list, timing, conclusion and a GitHub URL.
- Deployment: locked source -> lint/typecheck/tests -> OpenNext build -> Cloudflare preview URL. Production deployment is separate.

## Stack and external tools

TypeScript, Next.js App Router, React, Bun, Tailwind CSS, shadcn/ui preset `b5aH1J7aQE`, `@xyflow/react`, Vitest, GitHub REST API, GitHub Actions, OpenNext, Wrangler, Cloudflare Workers. Database: none initially. Docker packaging and image scanning are later assessed DevOps work, not part of the initial scaffold.

## Acceptance criteria and limits

Foundation must pass lint/typecheck/domain tests, build for Cloudflare, and provide a documented preview command. The full first deliverable must retrieve real public execution data, inspect job steps, distinguish failed/skipped/running/queued states, use honest durations, and handle invalid/empty/rate-limited/failed responses. No invented dependencies or live statuses. Controlled dependencies are explicit; arbitrary YAML, matrix mapping, persistence, private repositories and AI log diagnosis are deferred.

## Verification plan

Domain tests cover success/failure/skipped/cancelled/unknown status, absent/in-progress/invalid timing, branch/parallel dependencies, missing dependency references, cycles, and deterministic output. Integration tests will cover malformed input, empty responses, GitHub failure/rate limits, and pagination boundaries. Smoke-test both Next.js and workerd and record only observed results in the README and interaction record.
