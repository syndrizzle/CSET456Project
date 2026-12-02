# Design decisions

These are implementation notes and history. The sole assessment architecture is the user-supplied [System Architecture Document](../output/Assessment-2.md), which supersedes the initial generated draft. Its UI stack entry uses shadcn/ui in accordance with the user's explicit correction to the pasted HeroUI entry.

## 2026-10-22: GitHub Actions first

Use GitHub's execution engine and REST API. Building an execution engine or supporting several providers would dilute the assessed feature. The first complete feature is public repository -> recent run -> jobs -> step details.

## 2026-10-22: Next.js, Bun, shadcn/ui, React Flow

Follow the user's Next.js shadcn initialization command with preset `b5aH1J7aQE` and pointer cursors. Use TypeScript, Tailwind, and React Flow. Keep data transformation separate from UI so tests can explain its behavior. Use Vitest for domain tests. A Vite client plus a separate Worker API is a reasonable alternative but adds another interface/deployment for this initial scope.

## 2026-10-22: Cloudflare Workers and OpenNext

Next.js server routes require a server runtime. Use OpenNext on Workers rather than a static Pages export or the legacy next-on-pages adapter. Pin compatible package versions in the lockfile and verify a Workers-runtime build. Keep persistence out of the first deliverable; local SQLite would not provide durable storage in a Worker. Consider D1 only when historical snapshots are a demonstrated requirement.

## 2026-10-22: Dependency provenance

Never infer `needs` from the jobs response. Initially accept an explicit dependency map for a controlled workflow, or display unconnected jobs when no map is known. General workflow YAML parsing, matrix expansion, reusable workflows, and dynamic names need a separately tested design.

## 2026-10-22: Incremental delivery

Commit the architecture first, scaffold second, then domain logic/tests and deployment. Keep the initial session focused on a trustworthy foundation. Do not rush the whole final application or pretend the student has independently written requirements.

## 2026-10-22: Verified scaffold and version selection

Ran the user's exact preset command with only `--name pipelens --no-monorepo --cwd <temporary-directory>` added so the generator could not overwrite the already committed assessment documents or initialize nested Git history. Copied the generated app into this repository, preserving the original repository and instructions. The preset resolves to Base UI / base-luma, mauve, Hugeicons, Public Sans, Roboto Slab headings, and pointer cursors.

The generated Next.js 16.4.0 falls outside OpenNext 1.20.13's current peer range (`>=15.5.28 <16 || >=16.4.1`), verified using npm package metadata. Updated Next.js and eslint-config-next to 16.4.2. Runtime dependencies and build tools are pinned/locked. The global Wrangler is older than current preview support, so deployment commands must use the project-local dependency.

## 2026-10-22: Isolated commit previews, separate production

Use current Cloudflare Worker Previews (`wrangler preview`, project-local Wrangler 4.151.3) instead of old version-URL aliases. A named branch Preview has a stable URL and each upload gets a unique deployment URL, preserving commit reviewability without promoting production. Require clean source, tag the actual commit, and smoke-test the deployed Worker. CI builds once and deploys that artifact only after checks. GitHub CI uses its own account-scoped API token; local OAuth remains local. See `docs/deployment.md` for verified references and setup.

## 2026-11-30 — Public Actions data and dependency provenance

The server checks repository visibility before loading run history or jobs. Both API routes accept only GitHub repository identifiers and positive numeric pagination or attempt values. The client uses GitHub's public API by default. An optional server-side token can raise request limits.

Job requests identify an exact run attempt and page through available jobs up to the domain's 500-job limit. For push, scheduled and manually dispatched runs in the same public repository, rill can read the workflow at the reported SHA. It requires unique static names, a complete match with the API jobs and a valid dependency graph. Pull request events, matrix jobs, reusable workflows, dynamic names and incomplete or unavailable YAML leave jobs unconnected. GitHub still provides job and step outcomes for those runs.

## 2026-12-01: Workspace redesign

The first workspace read as an unfinished prototype: it opened on demo fixtures, the run history was too narrow and wrapped every line, and job details sat below the fold. At the user's request the demo was removed and the interface rebuilt from generated shadcn primitives (Empty, InputGroup, Sheet, ScrollArea, Kbd, Spinner) without custom component styling.

The app now opens on a centred repository search. A loaded repository becomes a three-pane workspace: run history, the selected run with its jobs graph or list, and the selected job's steps. Narrow screens move the history into a sheet and stack the rest. The URL records the repository and run so views can be shared and navigated with the browser history. Motion is limited to entrances, skeleton replacement and graph camera moves; frequent selections stay instant.

## 2026-12-02: Product performance

rill stopped being a demo: the home page is a repository search, and the workspace is built for repeated, everyday use. Measured against production (rill.sahil.lol, from a ~180 ms RTT connection; Lighthouse 12 with its default simulated throttling):

| Measure | Before | After |
| --- | --- | --- |
| Home JS transferred (gzip) | 330 KB | 172 KB |
| `/api/github/runs` and `/jobs`, repeat requests | 1.0–1.3 s | ~0.18 s (one round trip, edge cache hit) |
| Deep link: runs and job details visible | ~2.6 s after load, 7.4 s to the graph | in the first paint (~0.7–1.0 s), graph ~0.5 s later |
| Switching to a hovered run | network request | ~55 ms, no request |
| Lighthouse home, mobile / desktop | 75 / 79 | 99 / 96 |
| Lighthouse deep link, mobile / desktop | 78 / 88 | 83 / 91 |

What made the difference, in order of impact: Workers Cache API for GitHub reads with lifetimes by mutability; parallel visibility, history and job requests; deep links rendered on the server (inline when cached, streamed otherwise); zod and the GitHub client kept out of the browser; the workspace, tooltips and React Flow moved out of the home bundle; CSS inlined into the HTML (with a Worker fix for Next's doctype ordering); and removing page entrance animations that delayed Largest Contentful Paint.

Deep-link mobile Lighthouse is limited by HTML size: the page carries the first runs and jobs both as markup and as React data. That is the cost of showing real content in the first paint and was accepted.

Product additions in the same work: a job timeline, status filters for run history, live updates for unfinished runs, run prefetch on hover, keyboard navigation in lists, an installable web app manifest and icons, and branded not-found and error pages.

## 2026-12-03: What-if simulator

The viva asked what rill does that the GitHub Actions UI does not. GitHub shows the graph and how long each job took, but not which job actually decides when a run ends, how much faster the run would be if a given job were faster, or where effort is wasted on jobs with slack. The What if view answers "which job should I spend time optimizing?".

Model (`lib/pipeline/simulate.ts`): from the verified dependency graph, each job becomes ready when its last dependency finishes, waits as long as it actually waited for a runner, then runs for its observed or edited duration. With no edits the replay reproduces every observed job end time exactly. Concurrency limits, shared caches and runner contention are not modelled, and the view is unavailable for unfinished runs, re-runs and runs without verified dependencies.

Real complex workflows use matrices, which rill previously could not map. The resolver now maps matrix jobs and skipped reusable-workflow calls under strict one-to-one rules, which verifies astral-sh/ruff's CI: 51 jobs, 65 dependency edges.

Validation on real runs (astral-sh/ruff `ci.yaml`, five consecutive successful pushes to main on 2026-12-02): model run A, give it run B's job durations, predict B's run time and compare with what B actually took.

| A → B | Predicted | Actual | Error | Assuming no change |
| --- | --- | --- | --- | --- |
| 46924475506 → 46912630267 | 13m 9s | 13m 5s | +4 s (0.5%) | off by 152 s |
| 46912630267 → 46899514707 | 10m 19s | 10m 20s | −1 s (0.2%) | off by 165 s |
| 46899514707 → 46897885834 | 10m 17s | 10m 17s | 0 s | off by 3 s |
| 46897885834 → 46891639705 | 10m 10s | 10m 8s | +2 s (0.3%) | off by 9 s |

So run structure and runner waits are stable enough between runs for the model to predict a run's length from its job durations to within a few seconds. This checks the model's assumptions; it does not prove the effect of a particular optimisation, because GitHub data cannot tell rill how a job will behave after a change.

On run 46924475506 the critical path was Determine changes → benchmarks instrumented ty (build) → benchmarks instrumented ty (simulation: constraint_set-2). Making the 6m 34s benchmark job instant saves only 26 s, because other benchmark jobs finish close behind it; the 3m 18s build job is worth up to 2m 6s, after which cargo fuzz build (7m 51s) becomes the bottleneck. That kind of answer is what the GitHub UI does not give.
