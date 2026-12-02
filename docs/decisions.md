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
