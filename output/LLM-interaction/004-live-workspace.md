# Interaction 4 — Build and verify the live pipeline workspace

- On 2026-11-30, the user asked to start with a plan, improve the visual design, make the app functional, flag manual intervention, and make incremental commits.
- The tool was T3 Code through the Codex harness with gpt-6.2-sol and high reasoning effort.
- Accepted the public repository flow from the supplied architecture. Added GitHub run history, exact-attempt jobs, a responsive graph, step and timing inspection, and GitHub links. Kept a labelled demo for trying the interface. Retained the supplied shadcn preset and used its generated input, alert and skeleton.
- Restricted edge rendering to static job definitions verified against the run’s workflow SHA. Unsupported or ambiguous definitions still display the jobs. Chose explicit refresh for live job snapshots and exposed the latest attempt reported for each run.
- Patched Next.js within the supported OpenNext range after checking adapter compatibility. Browser and Worker tests exposed a graph hydration mismatch, competing focus styles, and a Fetch redirect option workerd rejects. Fixed each and reran the relevant checks.
- Code commits were `76e250e` for the GitHub data layer, `14b87a8` for the dependency patch, `baa1dad` for the workspace, `1982cd8` for visible keyboard focus, and `8a6d17a` for Worker-compatible redirects.
- Lint, type checks, 74 tests, and the OpenNext build passed. The hosted preview verified the actual project run, its skipped job and its YAML-backed edge. Rate-limit, slow-response, pagination and empty-state browser probes used labelled test data. [Deployment and browser verification](../../docs/deployment.md#rill-live-workspace-on-2026-11-30).
