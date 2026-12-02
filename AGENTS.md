# rill project instructions

Read this file before changing the project. These instructions apply to the whole repository.

## Purpose and scope
- Build rill: a GitHub Actions CI/CD execution visualizer, not a pipeline execution engine.
- Work incrementally. Explain each milestone, verify it, and make small meaningful commits. Do not backdate commits or manufacture assessment evidence.
- Use Next.js App Router, TypeScript, Bun, Tailwind CSS, shadcn/ui preset `b5aH1J7aQE` with `--pointer`, and React Flow (`@xyflow/react`). Preserve the supplied preset.
- Target Cloudflare Workers through OpenNext. Verify adapter/framework compatibility before upgrading. Do not switch to static export: server-side GitHub access is needed.
- Public repositories first. Never expose a GitHub token to the browser or place secrets in source, logs, fixtures, or `NEXT_PUBLIC_*` variables.

## Assessment obligations
- Use only the user-supplied System Architecture Document in `output/Assessment-2.md` for the assessment architecture. It supersedes our initial AI-authored draft. Original PDFs remain in `docs/references/` as background, not competing architecture documents.
- Assessment 1 requires an independently written report BEFORE the AI-polished report. Do not author or label AI writing as the student's independent work.
- The initial architecture was committed before implementation. Keep only `output/Assessment-2.md` as the assessment document; do not recreate the misspelled duplicate or competing drafts.
- Record the first five real project LLM interactions in `output/LLM-interaction/`; never invent missing interactions. Record tool/model, accepted/modified/rejected suggestions, and verification.
- Keep README learnings and this file current. The guidelines require commits on multiple days; only real work on those days counts.

## Data correctness
- Keep GitHub status and conclusion separate. Preserve failed, skipped, cancelled, queued, running, and unknown outcomes.
- Jobs API responses do not contain `needs`. Never infer dependencies from response order, names, or timestamps.
- Only render dependency edges from an explicit verified mapping or workflow YAML at the run's commit. If unavailable, disclose that limitation and show unconnected jobs.
- Do not claim a skipped job was caused by a failure without evidence. Conditions and cancellation also cause skips.
- Matrix jobs are mapped (static names with values appended, or names built only from `${{ matrix.* }}`), as are skipped reusable-workflow calls; see `lib/github/dependencies.ts` and its tests. Every execution job must match exactly one definition and every definition at least one job, or no edges are drawn. Reusable workflows that ran, other expressions in names, and reruns remain explicit scope limits.
- Test transformations with normal, boundary, malformed-input, and failure cases. Fixtures must be labelled; never present them as live executions.

## Workflow and verification
- Use `bun install --frozen-lockfile` for reproducibility. Commit one Bun lockfile; do not mix package managers.
- Before a code commit, run the relevant checks. Before deployment, run lint, type checks, unit tests, and the OpenNext Worker build; smoke-test in the Workers runtime as well as Next development.
- CI must gate deployment on successful checks. Preview deployments must not move production traffic.
- Cloudflare account: Sahils Account (`fd45c2fd4ed792bf5ec776fae6b64d5d`), selected by the user. Do not deploy to other accounts.
- No pushes, PRs, or production releases unless requested. Local commits and project preview configuration/deployments are authorized in the initial request.
- Add durable discoveries/corrections here in the same commit as the change. Keep detailed evidence and historical notes in `docs/`, linked below; do not turn this file into a raw transcript.

## Learned constraints
- The project name is lowercase `rill`. Use it for the app, package and Worker. Historical deployment URLs and interaction records use the name in effect at the time.
- The repository began empty on 2026-10-22; no prior assessments or implementation were present. Their submission status is unknown.
- Assessment 2 deadline is 2026-09-28; Assessment 3 is 2026-10-06 with a 2026-10-08 demo. Do not claim current compliance or rewrite these dates.
- Read `output/Assessment-2.md` for the agreed architecture and scope. `docs/decisions.md` is engineering history, not a replacement assessment document.
- The requested preset resolves to `base-luma`, mauve, Hugeicons, Public Sans, Roboto Slab headings, and pointer buttons; it uses Base UI, not Radix. Use Base UI's `render` composition API when adding shadcn components.
- User preference: use generated shadcn components and their default preset variants wherever possible. Do not add component color, border, radius, shadow, padding or typography overrides. Tailwind classes outside primitives are for layout/dimensions only. Preserve the existing font definitions and theme tokens.
- Use `@hugeicons/react` with `@hugeicons/core-free-icons` for every UI icon, including graph zoom/fit controls. Do not use React Flow's stock Controls icons, another icon library or hand-drawn SVG icons.
- Keep product UI free of course names, development milestone banners, next-step roadmaps and motivational filler. The user removed the demo: the app opens on a centred repository search with real public suggestions. If fixtures ever return to the UI, label them concisely.
- Keep the workspace focused on state/composition. Graph behavior, controls, nodes, status, job selection and details have separate components under `components/pipeline/`; do not rebuild one large component.
- Layout: header with the logo optically centred (home shows the brand in the hero instead), run history as a full-height card on `lg+` and a Sheet below it, run summary across the top, then jobs (Graph/List tabs) beside job details on `xl+`. Details match the jobs card height and scroll internally. Verify desktop, tablet and phone widths plus long names before changing it.
- Status colour comes only from Badge variants: failure `destructive`, running `default` with Spinner, success `secondary`, everything else `outline`. Lists use the compact icon badge; summaries show the label.
- Workspace location is shareable as `/?repo=owner/name&run=id`. The server page parses `searchParams` (so `/` is dynamic) and the hook keeps it in sync with `history.pushState/replaceState`; back/forward reload that location. Recent repositories live only in `localStorage`.
- OpenNext 1.20.13 requires Next.js `>=15.5.28 <16 || >=16.4.1`. Next.js and eslint-config-next are pinned to 16.4.6 after a security advisory on 16.4.2. Use project-local Wrangler 4.151.3.
- `toPipelineGraph` accepts at most 500 jobs and a complete execution-ID dependency map with source provenance. It rejects cycles, duplicate IDs and missing references. Workflow job keys/display names must be resolved before calling it.
- The GitHub client checks public repository visibility, requests jobs by exact run attempt and reads additional job pages up to 500. Workflow edges require the same repository and SHA plus a one-to-one match between static YAML job names and execution jobs. Unverifiable workflows still return job details.
- workerd accepts Fetch redirect modes `follow` and `manual`. The GitHub client uses `manual` and rejects redirects explicitly to keep credentials on the original API request.
- Domain tests use an explicit clock; missing/invalid/negative timing stays unknown. Skipped jobs do not claim runtime. `bun run check` runs lint, Next route type generation, TypeScript and Vitest.
- The workspace supports public GitHub Actions runs. Live jobs and timings are snapshots until refreshed. The run list offers the latest attempt reported for each run. Run duration uses `run_started_at`/`updated_at` only while the list status still matches the jobs snapshot.
- React Flow 12.12.0 has no `onNodeKeyDown` prop, and node `domAttributes` excludes event handlers. Keyboard inspection is delegated from the graph container; verify against installed types instead of adding unsafe casts.
- React Flow's initial color mode must match its server markup. Apply the stored theme after hydration and verify both system dark mode and stored-theme reloads.
- Style the graph library through the scoped token mappings in `components/pipeline/pipeline-graph.css`. The jobs card footer credits React Flow.
- With controlled nodes and no `onNodesChange`, React Flow never sets `nodesInitialized` and `fitView()` promises called after mount do not resolve. Keep the `fitView` prop (legible `minZoom` 0.75) and let `InitialView` read store measurements next frame to pan wide graphs to their first jobs.
- Performance budget: the home page ships only React, Next and the search (~170 KB gzipped JS, measured from the built Worker). Keep zod, yaml and the GitHub client server-only: client code imports runtime helpers from `lib/pipeline/state.ts` and only types from `lib/pipeline/model.ts`. Tooltips (floating-ui) and React Flow ship in the workspace chunk, which the home page loads only when idle, so deep links fetch React Flow in the first wave.
- GitHub reads are cached in the Workers Cache API (`lib/github/cache.ts`): repository visibility 10 min, run history 15 s, unfinished attempts 4 s, completed attempts 1 day. `fresh=1` (Refresh, Check for new runs) bypasses it. Visibility is still verified before any parallel history or job data is returned. The browser keeps a per-session request cache (`lib/request-cache.ts`) and prefetches a run on 120 ms hover intent or focus.
- Deep links stream their first runs and jobs from `app/page.tsx` as promise props inside Suspense, so content arrives in the HTML before hydration. Promises from the server are React thenables whose `.then` returns nothing: wrap them in `Promise.resolve` before chaining.
- Lazy modules that are already loaded render synchronously (`Workspace` in `pipeline-workspace.tsx`) to avoid React's ~300 ms Suspense reveal throttle, but hydration must still render what the server did (the next/dynamic wrapper; `client-graph.tsx` renders a skeleton until hydrated). Getting this wrong shows up only as an intermittent React #418 in production builds; test deep links repeatedly.
- Jobs have three views: Graph, List and Timeline (`lib/pipeline/timeline.ts`, tested). Timeline bars use Badge `default`, or `destructive` for failures, sized with inline percentages; jobs without a valid start get no bar. On phones the bar wraps under the name.
- rill is installable: `app/manifest.ts`, `app/icon.svg`, `app/apple-icon.png` and `public/icons/*` are generated from the Hugeicons logo (`WorkflowSquare02Icon`) on the dark card colour. Regenerate them from that icon rather than drawing new artwork. `theme-color` follows the page background in both themes.
- Workspace grids need explicit `grid-cols-[minmax(0,1fr)]` below their breakpoints; an implicit auto track let long run titles push phones into horizontal scroll.
- `experimental.inlineCss` is on (mobile Lighthouse 79 to 94), but Next 16.4.6 then emits the nomodule polyfill script before `<!DOCTYPE html>`, which puts the page in quirks mode. `worker.mjs` wraps the OpenNext Worker and `lib/worker/doctype.ts` (tested) moves that script into `<head>` as the HTML streams. The deployment smoke check rejects any homepage that does not start with the doctype. Drop both workarounds once Next fixes the ordering.
- Run history can be filtered by GitHub status (failed, running, succeeded, cancelled; `lib/github/run-filter.ts`). The filter is part of the URL (`&status=`), the server cache key and the client cache key; invalid values are rejected by the API and ignored in URLs.
- `app/not-found.tsx` and `app/error.tsx` share `components/page-state.tsx`. This Next version passes `retry`, not `reset`, to error boundaries.
- The What if view (`lib/pipeline/simulate.ts`, tested) replays a finished, first-attempt run with verified dependencies: each job becomes ready when its last dependency ends, keeps its observed runner wait, then runs for its observed or edited duration. With no edits it reproduces the observed timing exactly. It reports the critical path (drawn bold in the graph), the most each job could save and its slack. It never runs on unverified dependencies, unfinished runs or re-runs. Validated on real astral-sh/ruff CI runs: see `docs/decisions.md`.
- Unfinished runs refresh themselves while the tab is visible (jobs every 5 s, history every 20 s). Timestamps in local time carry `suppressHydrationWarning` because the server renders in UTC.
- Animate only where it explains something: a short fade when jobs replace their skeleton and graph camera moves (instant under reduced motion). Page entrances were removed because they delayed Largest Contentful Paint. Run and job selection stay instant.
- Cloudflare branch previews use `wrangler preview` and the `previews` block, not `versions upload --preview-alias`. See `docs/deployment.md`. Use `bun run deploy:preview` on a clean committed tree; it runs checks/build and tags/smoke-tests the actual commit.
- Production uses the `rill.sahil.lol` Worker Custom Domain. `bun run deploy:production` checks, builds and deploys a clean revision with Wrangler. The smoke check verifies both Git HEAD and the environment binding. GitHub production uploads are limited to checked `main` commits and use the `production` environment secret.
- The deployment smoke check requires the homepage to server-render the repository search (`aria-label="Public GitHub repository"`). Update `lib/deployment/verify-deployment.mjs` in the same commit if that markup changes; the redesign's first CI deploy succeeded but failed this check on a stale marker.
- Deploy the checked OpenNext artifact with Wrangler `--no-autoconfig`. Wrangler 4.151.3's automatic handoff can misparse the commit tag as an entry point.
- Preview CI requires the repository secret `CLOUDFLARE_API_TOKEN` and variable `CLOUDFLARE_PREVIEWS_ENABLED=true`. Local OAuth is not an Actions credential. Do not export or repurpose the local OAuth token as a CI secret. Never enable secret-bearing deployments for fork PRs.
- Cloudflare binding/runtime types are generated and ignored (over 16,000 lines); `bun run typecheck` regenerates them before TypeScript. Build output is ignored by ESLint/Prettier/TypeScript.
- Hosted deployment revealed that empty `previews: {}` does not inherit the version-metadata binding. Declare `previews.version_metadata` and preview observability explicitly; local workerd alone does not verify preview binding inheritance.
- Wrangler 4.151.3 can print asset progress before its `--json` result. Parse the final Preview object through the tested `lib/deployment/preview-output.mjs`; do not JSON.parse the entire stdout. Print deployment URLs before the smoke check so failures remain inspectable.
- Hosted Previews did not expose `--tag` through Worker version metadata. The deployment script also injects the non-secret `RILL_COMMIT` variable from actual Git HEAD, and health checks that exact value. Do not weaken the smoke check to accept a missing commit.
- Set Wrangler `keep_names: false`: its esbuild name helpers otherwise leak into next-themes' serialized inline script and cause `__name is not defined` only in Worker builds. Verify the hosted page's console and initial stored theme, not just HTTP health or Next development. Official explanation: https://opennext.js.org/cloudflare/howtos/keep_names.
- Hosted foundation commit `dae34c9` passed exact-commit/homepage smoke checks on 2026-10-22. See `docs/deployment.md` for current preview evidence and GitHub Actions credential setup.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
