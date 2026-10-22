# Design decisions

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
